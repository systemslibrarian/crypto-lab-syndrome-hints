/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/syndrome-decoding.ts';
export const testFile = 'src/challenge/syndrome-decoding.test.ts';

const contract = 'pins the sizes, the hint budget and what info() discloses';
const fixture = 'reproduces the numpy fixture and the Hamming [7,4] answers with the lab’s functions';
const fresh = 'is won with hints and the lab’s Prange decoder, and lost by the same decoder without hints';
const newGame = 'makes a new instance and a new hint order for every game';
const conditions = 'needs the syndrome and the weight bound, each on its own';
const words = 'names the first thing that went wrong in plain words';
const errors = 'stops the game on a malformed answer, an argument, a 19th hint or a 5th info call';
const record = 'records the decision and the hints used after the game';

export const mutations = [
  // The sizes and limits that the page states.
  { name: 'a longer code than the page says', owner: contract,
    before: 'export const CODE_LENGTH = 200;', after: 'export const CODE_LENGTH = 201;' },
  { name: 'a larger dimension than the page says', owner: contract,
    before: 'export const DIMENSION = 100;', after: 'export const DIMENSION = 101;' },
  { name: 'a heavier error than the page says', owner: contract,
    before: 'export const ERROR_WEIGHT = 22;', after: 'export const ERROR_WEIGHT = 23;' },
  { name: 'one more hint than the page says', owner: contract,
    before: 'export const MAX_HINTS = 18;', after: 'export const MAX_HINTS = 19;' },
  { name: 'one more free info call than the page says', owner: contract,
    before: 'export const INFO_LIMIT = 4;', after: 'export const INFO_LIMIT = 5;' },
  { name: 'the hint budget is not enforced', owner: errors,
    before: 'budget: MAX_HINTS,', after: 'budget: MAX_HINTS + 1,' },
  { name: 'the info limit is not enforced', owner: errors,
    before: 'publicLimit: INFO_LIMIT,', after: 'publicLimit: INFO_LIMIT + 1,' },
  { name: 'hints are not counted', owner: errors,
    before: 'counted: true,', after: 'counted: false,' },

  // What info() and hint() disclose.
  { name: 'info() also shows the planted error', owner: contract,
    before: '    s: bitsText(instance.s),\n', after: '    s: bitsText(instance.s),\n    e: bitsText(instance.e),\n' },
  { name: 'info() states the wrong weight', owner: contract,
    before: '    w: instance.w,\n    max_hints: MAX_HINTS,', after: '    w: instance.w - 1,\n    max_hints: MAX_HINTS,' },
  { name: 'info() states the wrong hint budget', owner: contract,
    before: '    max_hints: MAX_HINTS,\n    H:', after: '    max_hints: MAX_HINTS + 1,\n    H:' },
  { name: 'info() states the wrong number of rows', owner: contract,
    before: '    r: instance.r,\n', after: '    r: instance.r + 1,\n' },
  { name: 'texts are written with the positions backwards', owner: contract,
    before: "return Array.from(vector, (bit) => (bit === 1 ? '1' : '0')).join('');", after: "return Array.from(vector, (bit) => (bit === 1 ? '1' : '0')).reverse().join('');" },
  { name: 'info() drops a row of H', owner: contract,
    before: 'H: instance.H.map((row) => bitsText(row)),', after: 'H: instance.H.slice(1).map((row) => bitsText(row)),' },
  { name: 'info() gives the syndrome of the zero vector', owner: contract,
    before: '    s: bitsText(instance.s),\n', after: '    s: bitsText(matVec(instance.H, new Uint8Array(instance.n))),\n' },
  { name: 'a hint repeats the same position', owner: contract,
    before: 'hintsUsed += 1;', after: '' },
  { name: 'the support is read wrongly', owner: fixture,
    before: 'if (bit === 1) positions.push(position);', after: 'positions.push(position);' },

  // Fresh randomness in every game.
  { name: 'every game draws the same H', owner: newGame,
    before: 'const bytes = globalThis.crypto.getRandomValues(new Uint8Array(Math.ceil(length / 8)));', after: 'const bytes = new Uint8Array(Math.ceil(length / 8)).fill(0xa5);' },
  { name: 'one random bit fills eight positions of H', owner: newGame,
    before: '(bytes[position >> 3]! >> (position & 7)) & 1', after: 'bytes[position >> 3]! & 1' },
  { name: 'the planted error is always the same positions', owner: newGame,
    before: 'const pick = randomBelow(index + 1);', after: 'const pick = index;' },
  { name: 'hints come in increasing order', owner: newGame,
    before: 'const other = randomBelow(index + 1);', after: 'const other = index;' },

  // The win conditions, each removed or loosened on its own.
  { name: 'the syndrome is not checked', owner: conditions,
    before: 'const syndromeMatches = equal(syndrome, instance.s);', after: 'const syndromeMatches = true;' },
  { name: 'the weight is not checked', owner: conditions,
    before: 'const weightWithinBound = ones <= instance.w;', after: 'const weightWithinBound = true;' },
  { name: 'weight exactly w is refused', owner: conditions,
    before: 'const weightWithinBound = ones <= instance.w;', after: 'const weightWithinBound = ones < instance.w;' },
  { name: 'the syndrome is dropped from the win', owner: conditions,
    before: 'won: syndromeMatches && weightWithinBound,', after: 'won: weightWithinBound,' },
  { name: 'the weight is dropped from the win', owner: conditions,
    before: 'won: syndromeMatches && weightWithinBound,', after: 'won: syndromeMatches,' },
  { name: 'a lost game is reported as a win', owner: fresh,
    before: 'won: result.won,', after: 'won: result.won || result.weightWithinBound,' },

  // The words the student reads.
  { name: 'the differing bits are counted wrongly', owner: words,
    before: 'if (bit !== instance.s[index]) differingBits += 1;', after: 'if (bit === instance.s[index]) differingBits += 1;' },
  { name: 'every winning vector is called the planted one', owner: words,
    before: 'isPlanted: equal(vector, instance.e),', after: 'isPlanted: true,' },
  { name: 'the win title states the budget, not the hints used', owner: words,
    before: 'title: `Decoded using ${hintsUsed} of ${MAX_HINTS} hints`,', after: 'title: `Decoded using ${MAX_HINTS} of ${MAX_HINTS} hints`,' },
  { name: 'a loss states the budget, not the hints used', owner: words,
    before: 'const used = `You used ${hintsUsed} of the ${MAX_HINTS} hints.`;', after: 'const used = `You used ${MAX_HINTS} of the ${MAX_HINTS} hints.`;' },
  { name: 'the weight limit is stated wrongly', owner: words,
    before: 'and the limit is ${instance.w}.', after: 'and the limit is ${instance.r}.' },

  // Malformed answers and calls are errors, never losses or wins.
  { name: 'bytes are accepted as an answer', owner: errors,
    before: 'if (raw instanceof Uint8Array) {\n', after: 'if (raw instanceof Uint8Array) return raw;\n  if (raw instanceof Uint8Array) {\n' },
  { name: 'a list is joined into text', owner: errors,
    before: 'if (Array.isArray(raw)) {', after: "if (Array.isArray(raw)) raw = raw.join('');\n  if (Array.isArray(raw)) {" },
  { name: 'a short answer is accepted', owner: errors,
    before: 'if (characters.length !== length) {', after: 'if (characters.length > length) {' },
  { name: 'other characters count as 0', owner: errors,
    before: "if (character !== '0' && character !== '1') {", after: 'if (false) {' },
  { name: 'the answer is read with the wrong length', owner: errors,
    before: 'readErrorVector(raw, instance.n),', after: 'readErrorVector(raw, instance.n - 1),' },
  { name: 'info() accepts an argument', owner: errors,
    before: "noArgument(argument, 'info');", after: '' },
  { name: 'hint() accepts an argument', owner: errors,
    before: "noArgument(argument, 'hint');", after: '' },
  { name: 'a call with nothing between the parentheses ([] on the wire) is refused', owner: errors,
    before: '(Array.isArray(argument) && argument.length === 0)', after: 'false' },
  { name: 'a falsy argument such as 0 counts as no argument', owner: errors,
    before: 'const empty = argument === null || argument === undefined ||', after: 'const empty = !argument ||' },
  { name: 'characters are counted in UTF-16 units, not as Python counts them', owner: errors,
    before: 'const characters = Array.from(raw);', after: "const characters = raw.split('');" },

  // The post-game record.
  { name: 'the record states the budget as the hints used', owner: record,
    before: 'hints_used: hintsUsed,', after: 'hints_used: MAX_HINTS,' },
  { name: 'the record states the wrong weight', owner: record,
    before: 'returned_weight: result.weight,', after: 'returned_weight: instance.w,' },
  { name: 'the record leaves out the planted positions', owner: record,
    before: 'planted_positions: supportOf(instance.e),', after: 'planted_positions: [],' },
];
