"""The Syndrome Hints game: decode one syndrome-decoding instance with as few hints as you can.

Every game makes a new random parity-check matrix H (100 rows, 200 columns, entries 0 or 1),
plants a new error vector e with exactly 22 ones, and gives you H and the syndrome s = H·e.
You may ask for perfect hints: each hint is one position where e has a 1. You win when the
vector you return satisfies H·e = s and has at most 22 ones.

This file is a separate Python version of the game on the page. It uses only the Python
standard library.
"""

import random
import secrets
from collections import namedtuple

EXERCISES = ("decode-with-hints",)
N, K, W = 200, 100, 22
R = N - K
MAX_HINTS = 18
INFO_LIMIT = 4

# rows[i] holds row i of H: bit j of the number is H[i][j]. error and syndrome are numbers too:
# bit j of error is e_j, and bit i of syndrome is s_i.
Instance = namedtuple("Instance", "n k r w rows error syndrome")
Result = namedtuple("Result", "won title detail")


def parity(number):
    return bin(number).count("1") & 1


def syndrome_of(rows, vector):
    """H·x over GF(2): bit i is the parity of the positions where row i and x both have a 1."""
    return sum(parity(row & vector) << i for i, row in enumerate(rows))


def to_text(number, length):
    """Character j is "1" when bit j of the number is 1."""
    return "".join("1" if number >> j & 1 else "0" for j in range(length))


def from_text(text):
    """The reverse of to_text."""
    return sum(1 << j for j, character in enumerate(text) if character == "1")


def make_instance():
    """A new random H, a new planted error with exactly W ones, and its syndrome."""
    rows = [secrets.randbits(N) for _ in range(R)]
    error = sum(1 << j for j in random.SystemRandom().sample(range(N), W))
    return Instance(N, K, R, W, rows, error, syndrome_of(rows, error))


def only(arguments):
    """One argument arrives as itself, any other number of arguments as a list. The page does the same."""
    return arguments[0] if len(arguments) == 1 else list(arguments)


def positions(number):
    return [j for j in range(number.bit_length()) if number >> j & 1]


def public_facts(instance):
    return {
        "n": instance.n,
        "k": instance.k,
        "r": instance.r,
        "w": instance.w,
        "max_hints": MAX_HINTS,
        "H": [to_text(row, instance.n) for row in instance.rows],
        "s": to_text(instance.syndrome, instance.r),
    }


def read_answer(answer, length=N):
    """Check the returned text in the same order as the page, and turn it into a number."""
    if isinstance(answer, bytes):
        raise TypeError(f"recover(oracle) must return text (str), but it returned bytes. Return the {length} characters 0 and 1 as one string.")
    if isinstance(answer, (list, tuple)):
        raise TypeError(f'recover(oracle) returned a list. Turn it into one text string of {length} characters 0 and 1, for example with "".join(...).')
    if not isinstance(answer, str):
        raise TypeError(f"recover(oracle) must return the error vector as one text string (str) of {length} characters, each 0 or 1.")
    if len(answer) != length:
        raise ValueError(f"The error vector must have exactly {length} characters, one for each column of H, but yours has {len(answer)}.")
    for position, character in enumerate(answer):
        if character not in ("0", "1"):
            raise ValueError(f'Character {position} of your answer is "{character}". Use only the characters 0 and 1.')
    return from_text(answer)


def judge(vector, instance, hints_used):
    """Both checks of the page, and the same words."""
    ones = bin(vector).count("1")
    differing = bin(syndrome_of(instance.rows, vector) ^ instance.syndrome).count("1")
    used = f"You used {hints_used} of the {MAX_HINTS} hints."
    if differing == 0 and ones <= instance.w:
        same = ("This is the planted error vector." if vector == instance.error
                else "This is not the planted error vector, but it passes the same two checks, so it counts.")
        return Result(True, f"Decoded using {hints_used} of {MAX_HINTS} hints",
                      f"H·e equals the syndrome s, and the weight is {ones}, within the limit of {instance.w}. {same}")
    if differing:
        verb = "differs" if differing == 1 else "differ"
        return Result(False, "H·e does not match the syndrome",
                      f"{differing} of the {instance.r} syndrome bits {verb}. Your vector has weight {ones}. {used}")
    return Result(False, "H·e matches, but the weight is too high",
                  f"Your vector has weight {ones}, and the limit is {instance.w}. Any {instance.r} independent columns of H "
                  f"give some solution of H·e = s. The hard part is a solution with at most {instance.w} ones. {used}")


class Game:
    """One fresh game. Your program receives this object as `oracle`."""

    def __init__(self, exercise, instance=None, hint_order=None):
        if exercise not in EXERCISES:
            raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
        self._instance = instance or make_instance()
        if hint_order is None:
            hint_order = positions(self._instance.error)
            random.SystemRandom().shuffle(hint_order)
        self._order = list(hint_order)
        self._facts = public_facts(self._instance)
        self._info_calls = 0
        self._hint_calls = 0
        self._hints_used = 0

    def info(self, *arguments):
        """The public instance: n, k, r, w, max_hints, H (r texts of n characters) and s."""
        self._info_calls += 1
        if self._info_calls > INFO_LIMIT:
            raise RuntimeError(f"This game allows at most {INFO_LIMIT} calls to its public helper oracles.")
        if only(arguments) not in (None, [], ()):
            raise TypeError("Call oracle.info() with nothing between the parentheses.")
        return {**self._facts, "H": list(self._facts["H"])}

    def hint(self, *arguments):
        """One position where the planted error has a 1, never the same one twice."""
        self._hint_calls += 1
        if self._hint_calls > MAX_HINTS:
            raise RuntimeError(f"Over budget: this game allows {MAX_HINTS} oracle calls, and your program made call number "
                               f"{self._hint_calls} (oracle.hint). The game ends as an error, never a win.")
        if only(arguments) not in (None, [], ()):
            raise TypeError("Call oracle.hint() with nothing between the parentheses.")
        position = self._order[self._hints_used]
        self._hints_used += 1
        return position

    def finish(self, answer):
        return judge(read_answer(answer, self._instance.n), self._instance, self._hints_used)


def create_game(exercise):
    return Game(exercise)
