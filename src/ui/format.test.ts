import { expect, it } from 'vitest';
import { candidateReadout } from './format';

it('reports verification independently of the iteration count', () => {
  expect(candidateReadout(true, 0)).toBe('Verified candidate · 0 search iterations');
  expect(candidateReadout(false, 0)).toBe('No verified candidate in this run · 0 search iterations');
  expect(candidateReadout(true, 1)).toBe('Verified candidate · 1 search iteration');
});
