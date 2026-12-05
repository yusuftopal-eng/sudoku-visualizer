import { canPlace, type Grid } from './grid.ts';
import type { Outcome, Step } from './steps.ts';

/**
 * Plain depth-first backtracking: fill cells left to right, top to bottom, trying 1–9 in order.
 * Simple and always correct, but it explores many dead ends — the baseline to compare against.
 */
export function* backtracking(grid: Grid): Generator<Step, Outcome, void> {
  const stats = { steps: 0, guesses: 0, backtracks: 0 };
  const empty = [...grid.keys()].filter((i) => grid[i] === 0);

  function* solve(k: number): Generator<Step, boolean, void> {
    if (k === empty.length) return true;
    const cell = empty[k]!;
    for (let v = 1; v <= 9; v++) {
      if (!canPlace(grid, cell, v)) continue;
      grid[cell] = v;
      stats.steps++;
      stats.guesses++;
      yield { kind: 'try', cell, value: v };
      if (yield* solve(k + 1)) return true;
      grid[cell] = 0;
      stats.backtracks++;
      yield { kind: 'undo', cell };
    }
    return false;
  }

  const solved = yield* solve(0);
  return { solved, grid, stats };
}
