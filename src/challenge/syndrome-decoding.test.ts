import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';
import { describe, expect, it } from 'vitest';

import fixtureText from '../../python/fixtures/syndrome-hints.json?raw';

import { matVec, weight, type Vec } from '../sdp/gf2';
import { HAMMING_7_4_H } from '../sdp/instance';
import { runAttack } from '../sdp/isd';
import type { Instance, PerfectHint } from '../sdp/types';
import { searchExponentBits } from '../sdp/workfactor';
import {
  CODE_LENGTH,
  DIMENSION,
  ERROR_WEIGHT,
  INFO_LIMIT,
  MAX_HINTS,
  bitsText,
  createChallengeInstance,
  createSyndromeHintsChallenge,
  evaluateDecoding,
  explainDecoding,
  randomHintOrder,
  readErrorVector,
  supportOf,
} from './syndrome-decoding.ts';

/** Values computed with numpy and exact binomials, not with the lab's code or the kit's code. */
const fixture = JSON.parse(fixtureText) as {
  hamming_7_4: { H: string[]; single_bit_syndromes: Record<string, string>; w: number; s: string; planted: string; other_solution: string };
  instance: {
    n: number; k: number; r: number; w: number; H: string[]; e: string; s: string; support: number[];
    hint_order: number[]; heavy_solution: string; heavy_weight: number; one_removed: string; one_removed_differing_bits: number;
  };
  chances: { hints: number; one_guess_succeeds: number; expected_guesses: number; log2_expected_guesses: number }[];
};

const vec = (text: string): Vec => Uint8Array.from(text, (character) => (character === '1' ? 1 : 0));

const FIXED: Instance = {
  n: fixture.instance.n,
  k: fixture.instance.k,
  r: fixture.instance.r,
  w: fixture.instance.w,
  H: fixture.instance.H.map(vec),
  e: vec(fixture.instance.e),
  s: vec(fixture.instance.s),
};

const HAMMING: Instance = {
  n: 7, k: 4, r: 3, w: fixture.hamming_7_4.w, H: HAMMING_7_4_H,
  e: vec(fixture.hamming_7_4.planted), s: vec(fixture.hamming_7_4.s),
};

interface Facts { n: number; k: number; r: number; w: number; max_hints: number; H: string[]; s: string }
const info = async (game: StudentGame<Vec>): Promise<Facts> => await game.oracles.info(null) as unknown as Facts;
const hint = async (game: StudentGame<Vec>): Promise<number> => await game.oracles.hint(null) as unknown as number;

/** What a student's program can rebuild from info(): the public instance, with no planted error in it. */
const publicInstance = (facts: Facts): Instance => ({
  n: facts.n, k: facts.k, r: facts.r, w: facts.w, H: facts.H.map(vec), s: vec(facts.s), e: new Uint8Array(facts.n),
});

/** The lab's own Prange decoder, fed with the hints the game gave out. */
async function decodeWithHints(game: StudentGame<Vec>, count: number, maxIterations: number, seed: number): Promise<string> {
  const facts = await info(game);
  const hints: PerfectHint[] = [];
  for (let call = 0; call < count; call += 1) hints.push({ kind: 'perfect', index: await hint(game), value: 1 });
  const attack = runAttack(publicInstance(facts), hints, { seed, maxIterations });
  return attack.recovered ? bitsText(attack.recovered) : '0'.repeat(facts.n);
}

describe('Syndrome Hints Challenge', () => {
  it('pins the sizes, the hint budget and what info() discloses', async () => {
    expect([CODE_LENGTH, DIMENSION, ERROR_WEIGHT, MAX_HINTS, INFO_LIMIT]).toEqual([200, 100, 22, 18, 4]);
    const game = createSyndromeHintsChallenge({ instance: FIXED, hintOrder: fixture.instance.hint_order });
    const facts = await info(game);
    expect(Object.keys(facts).sort()).toEqual(['H', 'k', 'max_hints', 'n', 'r', 's', 'w']);
    expect(facts).toEqual({
      n: 200, k: 100, r: 100, w: 22, max_hints: 18, H: fixture.instance.H, s: fixture.instance.s,
    });
    expect(JSON.stringify(facts)).not.toContain(fixture.instance.e);

    const fresh = await info(createSyndromeHintsChallenge());
    expect([fresh.n, fresh.k, fresh.r, fresh.w, fresh.max_hints]).toEqual([200, 100, 100, 22, 18]);
    expect(fresh.H).toHaveLength(100);
    for (const row of fresh.H) expect(row).toMatch(/^[01]{200}$/);
    expect(fresh.s).toMatch(/^[01]{100}$/);

    // Every hint is a new position of the planted error, in the game's own order.
    const given: number[] = [];
    for (let call = 0; call < MAX_HINTS; call += 1) given.push(await hint(game));
    expect(given).toEqual(fixture.instance.hint_order.slice(0, MAX_HINTS));
    expect(new Set(given).size).toBe(MAX_HINTS);
    for (const position of given) expect(fixture.instance.support).toContain(position);
  });

  it('reproduces the numpy fixture and the Hamming [7,4] answers with the lab’s functions', () => {
    expect(bitsText(matVec(FIXED.H, FIXED.e))).toBe(fixture.instance.s);
    expect(weight(FIXED.e)).toBe(22);
    expect(supportOf(FIXED.e)).toEqual(fixture.instance.support);
    expect(bitsText(matVec(FIXED.H, vec(fixture.instance.heavy_solution)))).toBe(fixture.instance.s);
    expect(weight(vec(fixture.instance.heavy_solution))).toBe(fixture.instance.heavy_weight);

    expect(HAMMING_7_4_H.map(bitsText)).toEqual(fixture.hamming_7_4.H);
    for (const [position, syndrome] of Object.entries(fixture.hamming_7_4.single_bit_syndromes)) {
      const single = new Uint8Array(7);
      single[Number(position) - 1] = 1;
      expect(bitsText(matVec(HAMMING_7_4_H, single))).toBe(syndrome);
    }
    expect(evaluateDecoding(HAMMING.e, HAMMING)).toMatchObject({ won: true, isPlanted: true });
    expect(evaluateDecoding(vec(fixture.hamming_7_4.other_solution), HAMMING)).toMatchObject({ won: true, isPlanted: false });
  });

  it('matches the lab’s work model: one guess succeeds with chance C(r, w−h) / C(n−h, w−h)', () => {
    expect(fixture.chances.map((row) => row.hints)).toEqual(Array.from({ length: MAX_HINTS + 1 }, (_, h) => h));
    for (const row of fixture.chances) {
      const bits = searchExponentBits({ n: CODE_LENGTH - row.hints, r: CODE_LENGTH - DIMENSION, w: ERROR_WEIGHT - row.hints });
      expect(bits).toBeCloseTo(row.log2_expected_guesses, 6);
      expect(2 ** bits).toBeCloseTo(row.expected_guesses, 0);
    }
    expect(Math.round(fixture.chances[0]!.expected_guesses)).toBe(15_347_928);
    expect(fixture.chances[MAX_HINTS]!.expected_guesses).toBeCloseTo(11.28, 2);
  });

  it('is won with hints and the lab’s Prange decoder, and lost by the same decoder without hints', async () => {
    for (let trial = 1; trial <= 3; trial += 1) {
      const game = createSyndromeHintsChallenge();
      const answer = await decodeWithHints(game, MAX_HINTS, 2_000, trial);
      const won = await game.finish(game.parseResult(answer));
      expect(won).toMatchObject({ won: true, title: 'Decoded using 18 of 18 hints' });

      // The control: no hints, a fixed number of guesses. One guess succeeds about once in 15 million.
      const control = createSyndromeHintsChallenge();
      const lost = await control.finish(control.parseResult(await decodeWithHints(control, 0, 150, trial)));
      expect(lost).toMatchObject({ won: false, title: 'H·e does not match the syndrome' });
    }
  });

  it('makes a new instance and a new hint order for every game', async () => {
    const [first, second] = [createChallengeInstance(), createChallengeInstance()];
    for (const instance of [first, second]) {
      expect(bitsText(matVec(instance.H, instance.e))).toBe(bitsText(instance.s));
      expect(weight(instance.e)).toBe(22);
      expect([instance.n, instance.k, instance.r, instance.H.length, instance.H[0]!.length]).toEqual([200, 100, 100, 100, 200]);
    }
    expect(first.H.map(bitsText)).not.toEqual(second.H.map(bitsText));
    expect(bitsText(first.e)).not.toBe(bitsText(second.e));
    // The bits of H are fair and independent: about half are 1, and about half of the neighbours differ.
    const rows = first.H.map(bitsText);
    const ones = rows.join('').split('1').length - 1;
    const changes = rows.reduce((count, row) => count + [...row.slice(1)].filter((bit, j) => bit !== row[j]).length, 0);
    expect(ones).toBeGreaterThan(9_400);
    expect(ones).toBeLessThan(10_600);
    expect(changes).toBeGreaterThan(9_300);
    expect(changes).toBeLessThan(10_600);

    const orders = [randomHintOrder(FIXED.e), randomHintOrder(FIXED.e)];
    for (const order of orders) expect([...order].sort((a, b) => a - b)).toEqual(fixture.instance.support);
    expect(orders[0]).not.toEqual(orders[1]);
    expect(orders[0]).not.toEqual(fixture.instance.support);

    const games = [createSyndromeHintsChallenge(), createSyndromeHintsChallenge()];
    const facts = await Promise.all(games.map(info));
    expect(facts[0]!.H).not.toEqual(facts[1]!.H);
    // The hints of one game are the planted positions of that game, and a different game plants elsewhere.
    const one = createSyndromeHintsChallenge({ instance: FIXED });
    const two = createSyndromeHintsChallenge({ instance: FIXED });
    const firstHints = [await hint(one), await hint(one), await hint(one)];
    const secondHints = [await hint(two), await hint(two), await hint(two)];
    expect(firstHints).not.toEqual(secondHints);
  });

  it('needs the syndrome and the weight bound, each on its own', () => {
    const conditions = (vector: Vec, instance: Instance = FIXED): unknown => {
      const { syndromeMatches, weightWithinBound, won } = evaluateDecoding(vector, instance);
      return { syndromeMatches, weightWithinBound, won };
    };
    const all = { syndromeMatches: true, weightWithinBound: true, won: true };
    expect(conditions(FIXED.e)).toEqual(all);
    expect(conditions(vec(fixture.instance.heavy_solution))).toEqual({ ...all, weightWithinBound: false, won: false });
    expect(conditions(vec(fixture.instance.one_removed))).toEqual({ ...all, syndromeMatches: false, won: false });
    expect(conditions(new Uint8Array(200).fill(1))).toEqual({ syndromeMatches: false, weightWithinBound: false, won: false });
    expect(conditions(new Uint8Array(200))).toEqual({ ...all, syndromeMatches: false, won: false });

    // On the Hamming code: weight exactly w passes, and a codeword added on top keeps the syndrome but not the weight.
    expect(conditions(vec(fixture.hamming_7_4.other_solution), HAMMING)).toEqual(all);
    expect(conditions(vec('1110100'), HAMMING)).toEqual({ ...all, weightWithinBound: false, won: false });
  });

  it('names the first thing that went wrong in plain words', () => {
    const explain = (vector: Vec, instance: Instance = FIXED, hints = 18): string => {
      const { title, detail } = explainDecoding(evaluateDecoding(vector, instance), instance, hints);
      return `${title}: ${detail}`;
    };
    expect(explain(FIXED.e)).toBe(
      'Decoded using 18 of 18 hints: H·e equals the syndrome s, and the weight is 22, within the limit of 22. This is the planted error vector.',
    );
    expect(explain(vec(fixture.hamming_7_4.other_solution), HAMMING, 0)).toBe(
      'Decoded using 0 of 18 hints: H·e equals the syndrome s, and the weight is 2, within the limit of 2. This is not the planted error vector, but it passes the same two checks, so it counts.',
    );
    expect(explain(vec(fixture.instance.one_removed), FIXED, 5)).toBe(
      `H·e does not match the syndrome: ${fixture.instance.one_removed_differing_bits} of the 100 syndrome bits differ. Your vector has weight 21. You used 5 of the 18 hints.`,
    );
    expect(explain(vec('1000000'), HAMMING, 1)).toBe(
      'H·e does not match the syndrome: 1 of the 3 syndrome bits differs. Your vector has weight 1. You used 1 of the 18 hints.',
    );
    expect(explain(vec(fixture.instance.heavy_solution), FIXED, 7)).toBe(
      `H·e matches, but the weight is too high: Your vector has weight ${fixture.instance.heavy_weight}, and the limit is 22. Any 100 independent columns of H give some solution of H·e = s. The hard part is a solution with at most 22 ones. You used 7 of the 18 hints.`,
    );
  });

  it('stops the game on a malformed answer, an argument, a 19th hint or a 5th info call', async () => {
    const game = createSyndromeHintsChallenge({ instance: FIXED });
    expect(bitsText(game.parseResult(fixture.instance.e))).toBe(fixture.instance.e);
    expect(() => game.parseResult(new TextEncoder().encode(fixture.instance.e))).toThrow(/returned bytes/);
    expect(() => game.parseResult([...fixture.instance.e])).toThrow(/returned a list/);
    for (const wrong of [7, null, undefined, true, { e: fixture.instance.e }]) {
      expect(() => game.parseResult(wrong)).toThrow(/one text string \(str\) of 200 characters/);
    }
    expect(() => game.parseResult(fixture.instance.e.slice(1))).toThrow(/exactly 200 characters.*yours has 199/);
    expect(() => game.parseResult(`${fixture.instance.e}0`)).toThrow(/yours has 201/);
    expect(() => readErrorVector(`01010${'2'}${'0'.repeat(194)}`)).toThrow(/Character 5 of your answer is "2"/);
    expect(() => readErrorVector(`${' '.repeat(1)}${'0'.repeat(199)}`)).toThrow(/Character 0/);
    // Characters are counted as Python counts them: one emoji is one character, as in the kit.
    expect(() => readErrorVector(`${'0'.repeat(199)}\u{1F600}`)).toThrow(/Character 199 of your answer is "\u{1F600}"/u);

    await expect(game.oracles.info('everything')).rejects.toThrow(/oracle\.info\(\) with nothing between/);
    await expect(game.oracles.info(null)).rejects.toThrow(/ended/);
    const asking = createSyndromeHintsChallenge({ instance: FIXED });
    await expect(asking.oracles.hint(3)).rejects.toThrow(/oracle\.hint\(\) with nothing between/);
    for (const wrong of [0, '', [null, null], {}]) {
      await expect(createSyndromeHintsChallenge({ instance: FIXED }).oracles.hint(wrong)).rejects.toThrow(/nothing between/);
    }
    // oracle.hint() reaches the page as [] and oracle.hint(None) as null. Both mean no argument, as in the kit.
    const wire = createSyndromeHintsChallenge({ instance: FIXED, hintOrder: fixture.instance.hint_order });
    expect([await wire.oracles.hint([]), await wire.oracles.hint(null)]).toEqual(fixture.instance.hint_order.slice(0, 2));
    expect(((await wire.oracles.info([])) as unknown as Facts).s).toBe(fixture.instance.s);

    const greedy = createSyndromeHintsChallenge({ instance: FIXED });
    for (let call = 0; call < MAX_HINTS; call += 1) await hint(greedy);
    await expect(greedy.oracles.hint(null)).rejects.toThrow(/Over budget: this game allows 18 oracle calls/);

    const curious = createSyndromeHintsChallenge({ instance: FIXED });
    for (let call = 0; call < INFO_LIMIT; call += 1) await info(curious);
    await expect(curious.oracles.info(null)).rejects.toThrow(/at most 4 calls/);
  });

  it('records the decision and the hints used after the game', async () => {
    const game = createSyndromeHintsChallenge({ instance: FIXED, hintOrder: fixture.instance.hint_order });
    for (let call = 0; call < 3; call += 1) await hint(game);
    const outcome = await game.finish(game.parseResult(fixture.instance.heavy_solution));
    expect(outcome.won).toBe(false);
    expect(outcome.record).toEqual({
      exercise: 'decode-with-hints',
      n: 200,
      k: 100,
      w: 22,
      hints_used: 3,
      max_hints: 18,
      returned_weight: fixture.instance.heavy_weight,
      syndrome_matches: true,
      weight_within_bound: false,
      differing_syndrome_bits: 0,
      is_planted_vector: false,
      planted_positions: fixture.instance.support,
    });
    expect(outcome.queries.map((query) => query.method)).toEqual(['hint', 'hint', 'hint']);
    expect(outcome.queries.map((query) => Number(query.output))).toEqual(fixture.instance.hint_order.slice(0, 3));
  });
});
