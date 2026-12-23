import { addNativeKitNotice } from "./native-kit-notice";
import 'crypto-lab-hidden-bit/experiments/style.css';
import {
  mountStudentWorkspace,
  type StudentExercise,
  type StudentWorkspace,
} from 'crypto-lab-hidden-bit/experiments';

import decodeSolution from '../python/solutions/decode_with_hints.py?raw';
import decodeStarter from '../python/starters/decode_with_hints.py?raw';
import {
  CODE_LENGTH,
  DIMENSION,
  ERROR_WEIGHT,
  INFO_LIMIT,
  MAX_HINTS,
  createSyndromeHintsChallenge,
} from './challenge/syndrome-decoding.ts';
import type { Vec } from './sdp/gf2';

/** The shared panel can also run JavaScript. This lab offers Python only, so this is never shown. */
const UNUSED_JAVASCRIPT = 'async function attack() { return ""; }';

const ROWS = CODE_LENGTH - DIMENSION;

const RECOVERY_SUCCESS = `Success is the share of fresh games you won. A game counts as won when your vector gives H·e = s and has at most ${ERROR_WEIGHT} ones, with at most ${MAX_HINTS} hints. Any such vector counts. The result is about this lab’s small random instances. It says nothing about the security of Classic McEliece or HQC.`;

const API_HINT = `def recover(oracle) -> str. oracle.info() returns a dictionary with n, k, r, w, max_hints, H and s. H is a list of ${ROWS} texts of ${CODE_LENGTH} characters 0 and 1: character j of row i is H[i][j]. s is one text of ${ROWS} characters. oracle.hint() returns one position where the planted error vector e has a 1: a number from 0 to ${CODE_LENGTH - 1}, never the same one twice. Call both with nothing between the parentheses.`;

/** The shared quick reference says that recover() returns bytes. Here it returns text. */
export const QUICK_REFERENCE = `In this lab, <code>recover(oracle)</code> returns one text of ${CODE_LENGTH} characters <code>0</code> and <code>1</code>, for example <code>return "".join(bits)</code>. Character j is position j of your error vector.`;

const READING = [
  { href: 'https://doi.org/10.1007/3-540-45961-8_25', label: 'Lee and Brickell (EUROCRYPT ’88): guessing positions that hold no error' },
  { href: 'https://doi.org/10.1007/978-3-030-98365-9_4', label: 'Horlemann, Puchinger, Renner, Schamberger and Wachter-Zeh: Information-Set Decoding with Hints' },
];

export const decodeWithHints: StudentExercise<Vec> = {
  id: 'decode-with-hints',
  label: 'Decode with as few hints as you can',
  description:
    'Information-set decoding guesses which columns of H hold the error. Each perfect hint takes one error position out of the search, so fewer guesses are needed.',
  inputHint:
    `Return one text string of exactly ${CODE_LENGTH} characters, each 0 or 1. Character j is 1 when your vector has a 1 at position j, in the same order as the columns of H.`,
  apiHint: API_HINT,
  metric: { kind: 'recovery', explanation: RECOVERY_SUCCESS },
  card: {
    construction:
      `A random parity-check matrix H over GF(2) (all sums are taken mod 2) with r = ${ROWS} rows and n = ${CODE_LENGTH} columns, a planted error vector e with exactly w = ${ERROR_WEIGHT} ones, and its syndrome s = H·e. Every game draws H and e with the browser’s cryptographic random generator, and the lab’s own functions compute s and check your answer. The size is larger than the example above, so that a search without hints almost never finishes in time.`,
    game:
      `You receive H and s. Each call of oracle.hint() gives you one position where e has a 1. Return a vector with H·e = s and at most ${ERROR_WEIGHT} ones. The title of each result says how many hints you used.`,
    budget: `Reading the instance is free, up to ${INFO_LIMIT} times. You may ask for at most ${MAX_HINTS} hints per game, and you return one answer per game.`,
    predict:
      `Before you run anything, work out the chance that one guess of ${ROWS} columns holds every unknown error position, once with no hints and once with ${MAX_HINTS} hints. How many guesses do you expect in each case?`,
    notes: [
      'A Python number can hold a whole row of H: bit j of the number is column j. The operator ^ adds two rows over GF(2).',
    ],
    links: READING,
  },
  starter: UNUSED_JAVASCRIPT,
  python: { starter: decodeStarter, apiHint: API_HINT },
  worked: {
    source: UNUSED_JAVASCRIPT,
    pythonSource: decodeSolution,
    title: 'Move each hint into s, then guess information sets',
    prediction: `Every fresh game is won: 100% success, with ${MAX_HINTS} hints and about 11 guesses per game on average.`,
    explanation:
      `A hint says that e has a 1 at position j. The program adds column j of H to s and drops that column from the search, so one fewer error position is unknown. One guess puts the remaining columns in a random order, takes the first ${ROWS} that are independent, and solves H·e = s on them by elimination, with every other position set to 0. It succeeds when every unknown error position is among those ${ROWS} columns. With h hints that happens with chance C(${ROWS}, ${ERROR_WEIGHT} − h) / C(${CODE_LENGTH} − h, ${ERROR_WEIGHT} − h), where C(a, b) is the number of ways to choose b things out of a: about 1 in 15 million with no hints and about 1 in 11 with ${MAX_HINTS}. The program asks for hints until the chance that all 150 of its guesses fail is below 1 in 100,000. Here that takes ${MAX_HINTS} hints. A decoder that leaks nothing gives no hints, and then the same 150 guesses almost never succeed. Any decoder counts in this game. With all ${MAX_HINTS} hints, even a search through all pairs of the remaining columns finds the last ${ERROR_WEIGHT - MAX_HINTS} positions. With fewer hints that search grows much faster than information-set decoding does.`,
  },
  createGame: () => createSyndromeHintsChallenge(),
};

export function mountSyndromeHintsChallenge(panel: HTMLElement): StudentWorkspace {
  panel.classList.add('student-workspace');
  return mountStudentWorkspace(panel, {
    exercises: [decodeWithHints],
    kind: 'Recover',
    level: 'Advanced',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: 'Find the planted error vector from its syndrome, and use as few perfect hints as you can.',
    intro:
      'Above, the slider leaked error positions and the solvers ran for you. Now your own Python program does the decoding. It receives a public matrix and a syndrome, may ask for hints one at a time, and decides when it has enough. Each hint makes one guess of information-set decoding between 1.9 and 2.5 times as likely to succeed.',
    rules:
      `Every game makes a new random H with ${ROWS} rows and ${CODE_LENGTH} columns, a new planted error vector e with exactly ${ERROR_WEIGHT} ones, which your program does not see, and its syndrome s = H·e. You may ask for at most ${MAX_HINTS} hints. Each hint is one position where e has a 1. The hints come in a random order, and no position comes twice. You win a game when your vector gives H·e = s and has at most ${ERROR_WEIGHT} ones. Any such vector counts, also when it is not the planted one. An exception, a wrong return type, a ${MAX_HINTS + 1}th hint, a ${INFO_LIMIT + 1}th call of info() or a timeout stops the run as an error. It is never counted as a win.`,
    runtimeHint:
      'Every game starts your program again from the beginning, with a new instance. Your Python runs inside this page, in a separate worker. A program that needs more than 4 seconds is stopped, so a program that guesses with too few hints runs out of time.',
    traceHint:
      'This shows the calls your program made: the instance it received and every hint. The planted error vector is never shown to your program.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Work out the chance that one guess succeeds after 0, 10, 16 and 18 hints, and write down how many guesses you expect each time.',
        'Write the decoder with 18 hints. Let it print how many guesses each game needed, and compare with your prediction.',
        'Lower the number of hints one at a time. Find the smallest number for which your program still wins every game within 4 seconds.',
        'Run your program with no hints and the same number of guesses. Explain the result with your numbers from the first step.',
        'Say in one sentence what a decoder must keep secret so that this attack fails.',
      ],
      handIn: 'Hand in your program, the exported results, your table from the first step and the smallest number of hints you found.',
    },
    defaultTrials: 10,
    maxTrials: 20,
    pythonKit: { href: 'syndrome-hints-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'syndrome-hints-challenge.json',
    onMount: (mounted) => {
      addNativeKitNotice(mounted);
      for (const item of mounted.querySelectorAll('#student-python-reference li')) {
        const text = item.textContent ?? '';
        if (text.includes('recover returns bytes')) item.innerHTML = QUICK_REFERENCE;
        else if (text.includes('byte format on the card')) item.remove();
      }
      // The shared panel names the box with the printed text like the section around it.
      // Screen readers list both, so give the box a name of its own.
      const printed = mounted.querySelector('#student-output');
      printed?.removeAttribute('aria-labelledby');
      printed?.setAttribute('aria-label', 'Printed text');
    },
  });
}
