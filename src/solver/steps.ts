import type { Grid } from './grid.ts';

/** One visible action of a solver, used to animate it. */
export type Step =
  | { kind: 'try'; cell: number; value: number }
  | { kind: 'deduce'; cell: number; value: number; reason: 'naked-single' | 'hidden-single' }
  | { kind: 'undo'; cell: number };

export interface Stats {
  steps: number;
  guesses: number;
  backtracks: number;
}

export interface Outcome {
  solved: boolean;
  grid: Grid;
  stats: Stats;
}

export type Solver = (grid: Grid) => Generator<Step, Outcome, void>;

/** Runs a solver to the end without animation. */
export function runToEnd(solver: Solver, grid: Grid, maxSteps = 5_000_000): Outcome {
  const it = solver(grid.slice());
  for (let i = 0; i < maxSteps; i++) {
    const r = it.next();
    if (r.done) return r.value;
  }
  throw new Error('step limit exceeded');
}
