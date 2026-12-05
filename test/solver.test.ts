import { describe, expect, it } from 'vitest';

import {
  conflicts,
  countSolutions,
  format,
  generate,
  isComplete,
  parse,
  rate,
  runToEnd,
  SOLVERS,
  type Grid,
  type Step,
} from '../src/solver/index.ts';

const EASY = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
// A 17-clue puzzle (the minimum possible), hard for naive search.
const HARD = '000000010400000000020000000000050407008000300001090000300400200050100000000806000';
const BROKEN = '55..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';

const keepsGivens = (puzzle: Grid, solved: Grid) => puzzle.every((v, i) => v === 0 || solved[i] === v);

describe('grid', () => {
  it('parses and formats, ignoring separators', () => {
    const g = parse(EASY.replace(/(.{9})/g, '$1\n'));
    expect(format(g)).toBe(EASY);
    expect(() => parse('123')).toThrow(/81/);
    expect(() => parse('x'.repeat(81))).toThrow(/Geçersiz/);
  });

  it('finds conflicting cells', () => {
    expect(conflicts(parse(EASY)).size).toBe(0);
    expect([...conflicts(parse(BROKEN))].sort((a, b) => a - b)).toEqual([0, 1]);
  });
});

const MEDIUM = format(generate(3, 'zor'));

describe.each(Object.entries(SOLVERS))('%s', (key, { solve }) => {
  // Naive backtracking needs tens of millions of steps on the 17-clue puzzle — that is the point of the comparison.
  const puzzles =
    key === 'backtracking'
      ? [
          ['easy', EASY],
          ['generated hard', MEDIUM],
        ]
      : [
          ['easy', EASY],
          ['generated hard', MEDIUM],
          ['17 clues', HARD],
        ];
  it.each(puzzles)('solves the %s puzzle', (_name, text) => {
    const puzzle = parse(text);
    const out = runToEnd(solve, puzzle);
    expect(out.solved).toBe(true);
    expect(isComplete(out.grid)).toBe(true);
    expect(keepsGivens(puzzle, out.grid)).toBe(true);
  });

  it('reports failure on a contradictory puzzle', () => {
    expect(runToEnd(solve, parse(BROKEN)).solved).toBe(false);
  });

  it('emits steps that replay to the final grid (what the animation relies on)', () => {
    const puzzle = parse(EASY);
    const board = puzzle.slice();
    const it = solve(puzzle.slice());
    let r = it.next();
    while (!r.done) {
      const step = r.value as Step;
      if (step.kind === 'undo') {
        expect(puzzle[step.cell]).toBe(0); // never erases a given
        board[step.cell] = 0;
      } else board[step.cell] = step.value;
      r = it.next();
    }
    expect(format(board)).toBe(format(r.value.grid));
  });
});

it('smarter solvers need far fewer steps on hard puzzles', () => {
  const p = parse(MEDIUM);
  const naive = runToEnd(SOLVERS.backtracking!.solve, p).stats;
  const prop = runToEnd(SOLVERS.propagation!.solve, p).stats;
  const dancing = runToEnd(SOLVERS.dlx!.solve, p).stats;
  expect(prop.guesses * 10).toBeLessThan(naive.guesses);
  expect(dancing.guesses * 10).toBeLessThan(naive.guesses);
});

describe('generator', () => {
  it.each(['kolay', 'orta', 'zor'] as const)('creates a unique-solution %s puzzle reproducibly', (level) => {
    const a = generate(7, level);
    expect(format(generate(7, level))).toBe(format(a));
    expect(countSolutions(a)).toBe(1);
    expect(conflicts(a).size).toBe(0);
    const clues = a.filter((v) => v).length;
    expect(clues).toBeLessThanOrEqual({ kolay: 38, orta: 30, zor: 24 }[level] + 6);
  });

  it('rates puzzles by guessing needed', () => {
    expect(rate(parse(EASY))).toBe('kolay');
    expect(countSolutions(new Uint8Array(81), 3)).toBe(3);
  });
});
