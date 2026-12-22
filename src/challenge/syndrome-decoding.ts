/**
 * Challenge game: decode one syndrome-decoding instance with as few perfect hints as you can.
 *
 * Every game makes a fresh instance of the kind the lab's makeInstance() makes: a random
 * parity-check matrix H, a planted error e with exactly w ones, and its syndrome s = H·e from the
 * lab's own matVec(). The randomness comes from the browser's cryptographic generator (see
 * createChallengeInstance for why the lab's 32-bit seed is not used here). The student's
 * program receives H and s. It may ask for perfect hints one at a time: each hint is one
 * position where e has a 1, as on the page's hint slider, but in a fresh random order. The
 * answer is judged with the lab's own matVec() and weight(): H·e must equal s, and the weight
 * must stay within the bound w. Any vector that passes both checks counts.
 */

import {
  createBudgetedGame,
  type KitJudgement,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments';

import { equal, matVec, weight, type Vec } from '../sdp/gf2';
import type { Instance } from '../sdp/types';

/** Code length n: the number of columns of H and of positions in e. */
export const CODE_LENGTH = 200;
/** Code dimension k. H has r = n − k rows. */
export const DIMENSION = 100;
/** The weight w of the planted error, and the bound a returned vector must meet. */
export const ERROR_WEIGHT = 22;
/** Counted oracle.hint() calls in one game. Call number 19 ends the game as an error. */
export const MAX_HINTS = 18;
/** `oracle.info()` is free, and a game allows this many calls. */
export const INFO_LIMIT = 4;

/** `length` uniformly random bits from the browser's cryptographic generator. */
function randomRow(length: number): Vec {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(Math.ceil(length / 8)));
  return Uint8Array.from({ length }, (_, position) => (bytes[position >> 3]! >> (position & 7)) & 1);
}

/** `w` distinct positions out of `n`, uniformly at random: the first w of a fresh Fisher–Yates shuffle. */
function randomSupport(n: number, w: number): number[] {
  const positions = Array.from({ length: n }, (_, position) => position);
  for (let index = n - 1; index > 0; index -= 1) {
    const pick = randomBelow(index + 1);
    [positions[index], positions[pick]] = [positions[pick]!, positions[index]!];
  }
  return positions.slice(0, w);
}

/**
 * One fresh instance at the Challenge's size. It has the shape of the lab's makeInstance(): a
 * uniformly random H, a uniformly random error of weight exactly w, and s = H·e from the lab's own
 * matVec(). Only the randomness differs. makeInstance() expands a 32-bit seed with mulberry32, and
 * every entry of H shows one bit of that stream. A student's Python can run JavaScript through
 * Pyodide, and a review measured a seed search there at 32 million seeds per second on one core of
 * a busy machine: about 1 game in 40 within the time limit, and more on a faster computer or with
 * several workers. The seed that reproduces H also rebuilds e, without a single hint.
 */
export function createChallengeInstance(): Instance {
  const r = CODE_LENGTH - DIMENSION;
  const H = Array.from({ length: r }, () => randomRow(CODE_LENGTH));
  const e = new Uint8Array(CODE_LENGTH);
  for (const position of randomSupport(CODE_LENGTH, ERROR_WEIGHT)) e[position] = 1;
  if (weight(e) !== ERROR_WEIGHT) throw new Error('Challenge instance: the planted error has the wrong weight.');
  return { n: CODE_LENGTH, k: DIMENSION, r, w: ERROR_WEIGHT, H, e, s: matVec(H, e) };
}

/** The positions where a vector has a 1, in increasing order. */
export function supportOf(vector: Vec): number[] {
  const positions: number[] = [];
  vector.forEach((bit, position) => {
    if (bit === 1) positions.push(position);
  });
  return positions;
}

/** Uniform random integer in [0, bound), without modulo bias. */
function randomBelow(bound: number): number {
  const limit = Math.floor(0x1_0000_0000 / bound) * bound;
  const cell = new Uint32Array(1);
  for (;;) {
    globalThis.crypto.getRandomValues(cell);
    if (cell[0]! < limit) return cell[0]! % bound;
  }
}

/** The order in which hint() reveals the planted error's positions: a fresh Fisher–Yates shuffle. */
export function randomHintOrder(planted: Vec): number[] {
  const order = supportOf(planted);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = randomBelow(index + 1);
    [order[index], order[other]] = [order[other]!, order[index]!];
  }
  return order;
}

/** A GF(2) vector as text: character j is "0" or "1" for position j. */
export function bitsText(vector: Vec): string {
  return Array.from(vector, (bit) => (bit === 1 ? '1' : '0')).join('');
}

/** What oracle.info() returns: the public instance and the rules. Never the planted error. */
export function publicFacts(instance: Instance): WireValue {
  return {
    n: instance.n,
    k: instance.k,
    r: instance.r,
    w: instance.w,
    max_hints: MAX_HINTS,
    H: instance.H.map((row) => bitsText(row)),
    s: bitsText(instance.s),
  };
}

export interface DecodingEvaluation {
  /** H·e equals the public syndrome s, bit for bit. */
  readonly syndromeMatches: boolean;
  /** The returned vector has at most w ones. */
  readonly weightWithinBound: boolean;
  readonly won: boolean;
  /** The number of ones in the returned vector. */
  readonly weight: number;
  /** How many of the r syndrome bits differ between H·e and s. */
  readonly differingBits: number;
  /** The returned vector is the planted error itself. Not a win condition. */
  readonly isPlanted: boolean;
}

/** Judge one returned vector with the lab's own matVec() and weight(), each condition on its own. */
export function evaluateDecoding(vector: Vec, instance: Instance): DecodingEvaluation {
  const syndrome = matVec(instance.H, vector);
  const syndromeMatches = equal(syndrome, instance.s);
  const ones = weight(vector);
  const weightWithinBound = ones <= instance.w;
  let differingBits = 0;
  syndrome.forEach((bit, index) => {
    if (bit !== instance.s[index]) differingBits += 1;
  });
  return {
    syndromeMatches,
    weightWithinBound,
    won: syndromeMatches && weightWithinBound,
    weight: ones,
    differingBits,
    isPlanted: equal(vector, instance.e),
  };
}

/** Say what happened in plain words, naming the first condition that failed. */
export function explainDecoding(
  result: DecodingEvaluation,
  instance: Instance,
  hintsUsed: number,
): { readonly title: string; readonly detail: string } {
  const used = `You used ${hintsUsed} of the ${MAX_HINTS} hints.`;
  if (result.won) {
    return {
      title: `Decoded using ${hintsUsed} of ${MAX_HINTS} hints`,
      detail: `H·e equals the syndrome s, and the weight is ${result.weight}, within the limit of ${instance.w}. ` + (result.isPlanted
        ? 'This is the planted error vector.'
        : 'This is not the planted error vector, but it passes the same two checks, so it counts.'),
    };
  }
  if (!result.syndromeMatches) {
    return {
      title: 'H·e does not match the syndrome',
      detail: `${result.differingBits} of the ${instance.r} syndrome bits ${result.differingBits === 1 ? 'differs' : 'differ'}. Your vector has weight ${result.weight}. ${used}`,
    };
  }
  return {
    title: 'H·e matches, but the weight is too high',
    detail: `Your vector has weight ${result.weight}, and the limit is ${instance.w}. Any ${instance.r} independent columns of H give some solution of H·e = s. The hard part is a solution with at most ${instance.w} ones. ${used}`,
  };
}

/** Read the returned error vector. Anything malformed stops the game as an error. */
export function readErrorVector(raw: unknown, length: number = CODE_LENGTH): Vec {
  if (raw instanceof Uint8Array) {
    throw new Error(`recover(oracle) must return text (str), but it returned bytes. Return the ${length} characters 0 and 1 as one string.`);
  }
  if (Array.isArray(raw)) {
    throw new Error(`recover(oracle) returned a list. Turn it into one text string of ${length} characters 0 and 1, for example with "".join(...).`);
  }
  if (typeof raw !== 'string') {
    throw new Error(`recover(oracle) must return the error vector as one text string (str) of ${length} characters, each 0 or 1.`);
  }
  // Count characters as Python does (code points), so the page and the kit refuse alike.
  const characters = Array.from(raw);
  if (characters.length !== length) {
    throw new Error(`The error vector must have exactly ${length} characters, one for each column of H, but yours has ${characters.length}.`);
  }
  const vector = new Uint8Array(length);
  characters.forEach((character, position) => {
    if (character !== '0' && character !== '1') {
      throw new Error(`Character ${position} of your answer is "${character}". Use only the characters 0 and 1.`);
    }
    vector[position] = character === '1' ? 1 : 0;
  });
  return vector;
}

function noArgument(argument: unknown, method: string): void {
  const empty = argument === null || argument === undefined || (Array.isArray(argument) && argument.length === 0);
  if (!empty) throw new Error(`Call oracle.${method}() with nothing between the parentheses.`);
}

export interface SyndromeHintsOptions {
  /** A fixed instance for tests. Real games always make a new one. */
  readonly instance?: Instance;
  /** A fixed order of the planted positions for tests. Real games always shuffle. */
  readonly hintOrder?: readonly number[];
}

/** One fresh game for the browser Challenge. */
export function createSyndromeHintsChallenge(options: SyndromeHintsOptions = {}): StudentGame<Vec> {
  const instance = options.instance ?? createChallengeInstance();
  const order = options.hintOrder ? [...options.hintOrder] : randomHintOrder(instance.e);
  const facts = publicFacts(instance);
  let hintsUsed = 0;

  return createBudgetedGame<Vec>({
    budget: MAX_HINTS,
    publicLimit: INFO_LIMIT,
    methods: {
      info: {
        counted: false,
        run(argument: unknown): WireValue {
          noArgument(argument, 'info');
          return facts;
        },
      },
      hint: {
        counted: true,
        run(argument: unknown): WireValue {
          noArgument(argument, 'hint');
          const position = order[hintsUsed];
          if (position === undefined) throw new Error('No planted position is left to reveal.');
          hintsUsed += 1;
          return position;
        },
      },
    },
    parseResult: (raw: unknown) => readErrorVector(raw, instance.n),
    judge(answer: Vec): KitJudgement {
      const result = evaluateDecoding(answer, instance);
      return {
        won: result.won,
        ...explainDecoding(result, instance, hintsUsed),
        record: {
          exercise: 'decode-with-hints',
          n: instance.n,
          k: instance.k,
          w: instance.w,
          hints_used: hintsUsed,
          max_hints: MAX_HINTS,
          returned_weight: result.weight,
          syndrome_matches: result.syndromeMatches,
          weight_within_bound: result.weightWithinBound,
          differing_syndrome_bits: result.differingBits,
          is_planted_vector: result.isPlanted,
          planted_positions: supportOf(instance.e),
        },
      };
    },
  });
}
