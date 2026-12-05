import { PEERS, UNITS, type Grid } from './grid.ts';
import type { Outcome, Step } from './steps.ts';

const ALL = 0x3fe; // bits 1..9
const bit = (v: number) => 1 << v;
const popcount = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
const lowestValue = (m: number) => 31 - Math.clz32(m & -m);

/**
 * Constraint propagation with search, as a person would solve it:
 * keep the candidates of every cell, fill *naked singles* (a cell with one candidate) and *hidden singles*
 * (a digit with one possible place in a unit), and only guess when stuck — choosing the cell with the
 * fewest candidates (MRV heuristic). Every guess level remembers what it filled so it can undo exactly that.
 */
export function* propagation(grid: Grid): Generator<Step, Outcome, void> {
  const stats = { steps: 0, guesses: 0, backtracks: 0 };

  const candidates = (g: Grid, i: number) => {
    let m = ALL;
    for (const p of PEERS[i]!) if (g[p]) m &= ~bit(g[p]!);
    return m;
  };

  /** Fills singles until none are left. Returns the filled cells, or null on a contradiction. */
  function* propagate(filled: number[]): Generator<Step, number[] | null, void> {
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < 81; i++) {
        if (grid[i]) continue;
        const m = candidates(grid, i);
        if (m === 0) return null;
        if (popcount(m) === 1) {
          grid[i] = lowestValue(m);
          filled.push(i);
          stats.steps++;
          yield { kind: 'deduce', cell: i, value: grid[i]!, reason: 'naked-single' };
          changed = true;
        }
      }
      for (const unit of UNITS) {
        for (let v = 1; v <= 9; v++) {
          let place = -1;
          let count = 0;
          let present = false;
          for (const i of unit) {
            if (grid[i] === v) present = true;
            else if (!grid[i] && candidates(grid, i) & bit(v)) {
              count++;
              place = i;
            }
          }
          if (present) continue;
          if (count === 0) return null;
          if (count === 1) {
            grid[place] = v;
            filled.push(place);
            stats.steps++;
            yield { kind: 'deduce', cell: place, value: v, reason: 'hidden-single' };
            changed = true;
          }
        }
      }
    }
    return filled;
  }

  function* undo(cells: number[]): Generator<Step, void, void> {
    for (let k = cells.length - 1; k >= 0; k--) {
      grid[cells[k]!] = 0;
      yield { kind: 'undo', cell: cells[k]! };
    }
  }

  function* solve(): Generator<Step, boolean, void> {
    const filled: number[] = [];
    if (!(yield* propagate(filled))) {
      yield* undo(filled); // a contradiction can surface after some singles were already placed
      return false;
    }
    // Pick the empty cell with the fewest candidates.
    let best = -1;
    let bestCount = 10;
    for (let i = 0; i < 81 && bestCount > 2; i++) {
      if (grid[i]) continue;
      const n = popcount(candidates(grid, i));
      if (n < bestCount) [best, bestCount] = [i, n];
    }
    if (best === -1) return true;
    let m = candidates(grid, best);
    while (m) {
      const v = lowestValue(m);
      m &= m - 1;
      grid[best] = v;
      stats.steps++;
      stats.guesses++;
      yield { kind: 'try', cell: best, value: v };
      if (yield* solve()) return true;
      grid[best] = 0;
      stats.backtracks++;
      yield { kind: 'undo', cell: best };
    }
    yield* undo(filled);
    return false;
  }

  // A contradiction found by the first propagation means the puzzle itself is invalid.
  const solved = yield* solve();
  return { solved, grid, stats };
}
