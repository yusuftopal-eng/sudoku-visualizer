/// <reference lib="webworker" />
import { runToEnd, SOLVERS } from './solver/index.ts';

export interface CompareRow {
  key: string;
  steps: number | null;
  guesses: number;
  backtracks: number;
  ms: number;
}

// Runs every solver to completion off the main thread so the page stays responsive.
self.onmessage = (e: MessageEvent<{ cells: number[]; limit: number }>) => {
  const grid = Uint8Array.from(e.data.cells);
  const rows: CompareRow[] = [];
  for (const [key, s] of Object.entries(SOLVERS)) {
    const t0 = performance.now();
    try {
      const { stats } = runToEnd(s.solve, grid, e.data.limit);
      rows.push({
        key,
        steps: stats.steps,
        guesses: stats.guesses,
        backtracks: stats.backtracks,
        ms: performance.now() - t0,
      });
    } catch {
      rows.push({ key, steps: null, guesses: 0, backtracks: 0, ms: performance.now() - t0 });
    }
    self.postMessage({ type: 'row', row: rows.at(-1) });
  }
  self.postMessage({ type: 'done' });
};
