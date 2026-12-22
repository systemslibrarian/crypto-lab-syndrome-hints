"""Checks for the take-home kit. Run from this folder's parent: python3 -m unittest discover -s tests"""

import contextlib
import io
import json
import random
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True

import oracle  # noqa: E402
import run_game  # noqa: E402

FIXTURE = json.loads((ROOT / "fixtures" / "syndrome-hints.json").read_text(encoding="utf-8"))
SOLUTION = ROOT / "solutions" / "decode_with_hints.py"
STARTER = ROOT / "starters" / "decode_with_hints.py"
EXERCISE = "decode-with-hints"


def fixture_instance():
    item = FIXTURE["instance"]
    rows = [oracle.from_text(row) for row in item["H"]]
    return oracle.Instance(item["n"], item["k"], item["r"], item["w"], rows, oracle.from_text(item["e"]), oracle.from_text(item["s"]))


def hamming_instance():
    item = FIXTURE["hamming_7_4"]
    rows = [oracle.from_text(row) for row in item["H"]]
    return oracle.Instance(7, 4, 3, item["w"], rows, oracle.from_text(item["planted"]), oracle.from_text(item["s"]))


def solution_module():
    namespace = {"__name__": "solution"}
    exec(compile(SOLUTION.read_text(encoding="utf-8"), str(SOLUTION), "exec"), namespace)
    return namespace


def control_program():
    """The worked solution without its idea: no hints, the same 150 guesses."""
    source = SOLUTION.read_text(encoding="utf-8")
    changed = source.replace("known.append(oracle.hint())", "break")
    assert changed != source
    namespace = {"__name__": "__student__"}
    exec(compile(changed, "control.py", "exec"), namespace)
    return namespace["recover"]


class FixtureTests(unittest.TestCase):
    def test_numpy_syndromes_and_hamming_answers_are_reproduced(self):
        instance = fixture_instance()
        item = FIXTURE["instance"]
        self.assertEqual(oracle.to_text(oracle.syndrome_of(instance.rows, instance.error), 100), item["s"])
        self.assertEqual(oracle.positions(instance.error), item["support"])
        heavy = oracle.from_text(item["heavy_solution"])
        self.assertEqual(oracle.syndrome_of(instance.rows, heavy), instance.syndrome)
        self.assertEqual(bin(heavy).count("1"), item["heavy_weight"])

        hamming = hamming_instance()
        for position, syndrome in FIXTURE["hamming_7_4"]["single_bit_syndromes"].items():
            self.assertEqual(oracle.to_text(oracle.syndrome_of(hamming.rows, 1 << (int(position) - 1)), 3), syndrome)

    def test_the_chance_of_one_guess_matches_the_fixture(self):
        chance = solution_module()["chance"]
        for row in FIXTURE["chances"]:
            h = row["hints"]
            self.assertAlmostEqual(chance(200 - h, 100, 22 - h) / row["one_guess_succeeds"], 1.0, places=9)


class JudgeTests(unittest.TestCase):
    def test_each_check_matters_on_its_own(self):
        instance, item = fixture_instance(), FIXTURE["instance"]

        def title(text, inst=instance, hints=18):
            return oracle.judge(oracle.read_answer(text, inst.n), inst, hints).title

        self.assertEqual(title(item["e"]), "Decoded using 18 of 18 hints")
        self.assertEqual(title(item["heavy_solution"], hints=7), "H·e matches, but the weight is too high")
        self.assertEqual(title(item["one_removed"]), "H·e does not match the syndrome")
        self.assertEqual(title("0" * 200), "H·e does not match the syndrome")
        self.assertEqual(title("1" * 200), "H·e does not match the syndrome")

        hamming = hamming_instance()
        other = oracle.judge(oracle.from_text(FIXTURE["hamming_7_4"]["other_solution"]), hamming, 0)
        self.assertTrue(other.won)
        self.assertIn("is not the planted error vector, but it passes the same two checks, so it counts", other.detail)
        self.assertEqual(title("1110100", hamming), "H·e matches, but the weight is too high")

    def test_the_words_are_the_words_of_the_page(self):
        instance, item = fixture_instance(), FIXTURE["instance"]
        missed = oracle.judge(oracle.from_text(item["one_removed"]), instance, 5)
        self.assertEqual(missed.detail, f"{item['one_removed_differing_bits']} of the 100 syndrome bits differ. Your vector has weight 21. You used 5 of the 18 hints.")
        one = oracle.judge(oracle.from_text("1000000"), hamming_instance(), 1)
        self.assertEqual(one.detail, "1 of the 3 syndrome bits differs. Your vector has weight 1. You used 1 of the 18 hints.")
        heavy = oracle.judge(oracle.from_text(item["heavy_solution"]), instance, 7)
        self.assertEqual(heavy.detail, f"Your vector has weight {item['heavy_weight']}, and the limit is 22. Any 100 independent columns of H give some solution of H·e = s. The hard part is a solution with at most 22 ones. You used 7 of the 18 hints.")
        won = oracle.judge(instance.error, instance, 18)
        self.assertEqual(won.detail, "H·e equals the syndrome s, and the weight is 22, within the limit of 22. This is the planted error vector.")


class GameTests(unittest.TestCase):
    def test_info_gives_the_public_instance_only(self):
        facts = oracle.Game(EXERCISE, fixture_instance()).info()
        self.assertEqual(set(facts), {"n", "k", "r", "w", "max_hints", "H", "s"})
        self.assertEqual((facts["n"], facts["k"], facts["r"], facts["w"], facts["max_hints"]), (200, 100, 100, 22, 18))
        self.assertEqual((facts["H"], facts["s"]), (FIXTURE["instance"]["H"], FIXTURE["instance"]["s"]))
        self.assertNotIn(FIXTURE["instance"]["e"], json.dumps(facts))

    def test_every_game_is_new_and_hints_are_new_planted_positions(self):
        first, second = oracle.create_game(EXERCISE), oracle.create_game(EXERCISE)
        self.assertNotEqual(first.info()["H"], second.info()["H"])
        self.assertNotEqual(first._instance.error, second._instance.error)
        planted = oracle.positions(first._instance.error)
        self.assertEqual(len(planted), 22)
        hints = [first.hint() for _ in range(oracle.MAX_HINTS)]
        self.assertEqual(len(set(hints)), 18)
        self.assertTrue(set(hints) <= set(planted))
        self.assertNotEqual(hints, planted[:18])  # a random order, not increasing (fails 1 time in 22!/4!)
        orders = [[oracle.Game(EXERCISE, fixture_instance()).hint() for _ in range(3)] for _ in range(2)]
        self.assertNotEqual(orders[0], orders[1])

    def test_wrong_answers_arguments_and_extra_calls_stop_the_game(self):
        game = oracle.Game(EXERCISE, fixture_instance())
        e = FIXTURE["instance"]["e"]
        for wrong, kind, words in (
            (e.encode(), TypeError, "returned bytes"),
            (list(e), TypeError, "returned a list"),
            (tuple(e), TypeError, "returned a list"),
            (7, TypeError, "one text string (str) of 200 characters"),
            (None, TypeError, "one text string (str) of 200 characters"),
            (e[1:], ValueError, "yours has 199"),
            (e + "0", ValueError, "yours has 201"),
            ("01010" + "2" + "0" * 194, ValueError, 'Character 5 of your answer is "2"'),
            ("0" * 199 + "\N{GRINNING FACE}", ValueError, "Character 199"),
        ):
            with self.assertRaises(kind) as caught:
                game.finish(wrong)
            self.assertIn(words, str(caught.exception))

        with self.assertRaises(TypeError):
            oracle.Game(EXERCISE, fixture_instance()).info("everything")
        for wrong in ((3,), (0,), ("",), (None, None), ({},)):
            with self.assertRaises(TypeError):
                oracle.Game(EXERCISE, fixture_instance()).hint(*wrong)
        # The page receives hint(None) as null and hint([]) or hint(()) as an empty list, as for hint(): no argument.
        order = FIXTURE["instance"]["hint_order"]
        lenient = oracle.Game(EXERCISE, fixture_instance(), order)
        self.assertEqual([lenient.hint(None), lenient.hint([]), lenient.hint(())], order[:3])
        self.assertEqual(lenient.info(None)["s"], FIXTURE["instance"]["s"])
        self.assertTrue(lenient.finish(FIXTURE["instance"]["heavy_solution"]).detail.endswith("You used 3 of the 18 hints."))
        greedy = oracle.Game(EXERCISE, fixture_instance())
        for _ in range(oracle.MAX_HINTS):
            greedy.hint()
        with self.assertRaisesRegex(RuntimeError, "Over budget: this game allows 18 oracle calls"):
            greedy.hint()
        curious = oracle.Game(EXERCISE, fixture_instance())
        for _ in range(oracle.INFO_LIMIT):
            curious.info()
        with self.assertRaisesRegex(RuntimeError, "at most 4 calls"):
            curious.info()

    def test_the_program_sees_only_info_and_hint_and_the_first_broken_rule_counts(self):
        game = oracle.Game(EXERCISE, fixture_instance())
        seen, errors = run_game.open_oracle(game)
        self.assertEqual(sorted(name for name in dir(type(seen)) if not name.startswith("_")), ["hint", "info"])
        for _ in range(oracle.MAX_HINTS):
            seen.hint()
        with self.assertRaises(RuntimeError):
            seen.hint()
        with self.assertRaises(RuntimeError):
            seen.info()  # still the first error, even though info() itself would be allowed
        self.assertEqual(len(errors), 1)


class ProgramTests(unittest.TestCase):
    def test_the_solution_wins_and_the_control_and_starter_do_not(self):
        start = run_game.load_program(SOLUTION)
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            for _ in range(3):
                self.assertTrue(run_game.play(start(), EXERCISE).won)
            control = run_game.play(control_program(), EXERCISE)
            starter = run_game.play(run_game.load_program(STARTER)(), EXERCISE)
        self.assertEqual((control.won, control.title), (False, "H·e does not match the syndrome"))
        self.assertEqual((starter.won, starter.title), (False, "H·e does not match the syndrome"))
        self.assertIn("18 hints: one guess succeeds with chance 0.0887, about 1 time in 11", printed.getvalue())
        self.assertIn("0 hints: one guess succeeds with chance 6.52e-08, about 1 time in 15347928", printed.getvalue())

    def test_measured_guesses_agree_with_the_hypergeometric_chance(self):
        """60 instances with 18 hints: about 11.3 guesses each on average (standard error about 1.4)."""
        tools = solution_module()
        rng = random.Random(2026)
        total = 0
        for _ in range(60):
            instance = oracle.make_instance()
            known = oracle.positions(instance.error)[:18]
            rows = [row | (instance.syndrome >> i & 1) << 200 for i, row in enumerate(instance.rows)]
            for j in known:
                rows = [x ^ (1 << 200) if x >> j & 1 else x for x in rows]
            columns = [j for j in range(200) if j not in known]
            for tries in range(1, 1000):
                rng.shuffle(columns)
                found = tools["one_guess"](rows, columns, 200, 4)
                if found is not None:
                    self.assertEqual(sorted(found + known), oracle.positions(instance.error))
                    total += tries
                    break
        expected = 1 / tools["chance"](182, 100, 4)
        self.assertLess(abs(total / 60 - expected), 6, (total / 60, expected))

    def test_the_command_line_picks_the_exercise_and_counts(self):
        for path, line in ((SOLUTION, "decode-with-hints: 1/1 wins"), (STARTER, "decode-with-hints: 0/1 wins")):
            command = [sys.executable, "-B", str(ROOT / "run_game.py"), str(path), "--trials", "1"]
            done = subprocess.run(command, capture_output=True, text=True, check=True)
            self.assertIn(line, done.stdout)


if __name__ == "__main__":
    unittest.main()
