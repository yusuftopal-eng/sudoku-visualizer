import { type Grid } from './grid.ts';
import { propagation } from './propagation.ts';
import { runToEnd } from './steps.ts';

export type Difficulty = 'kolay' | 'orta' | 'zor';

/** Seeded PRNG (mulberry32) so a puzzle can be shared by its seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Counts solutions, stopping at `limit` — enough to check uniqueness. */
export function countSolutions(g: Grid, limit = 2): number {
  const grid = g.slice();
  let count = 0;
  const empty = (): number => {
    let best = -1;
    let bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      let n = 0;
      for (let v = 1; v <= 9; v++) if (ok(i, v)) n++;
      if (n < bestN) [best, bestN] = [i, n];
      if (n === 0) break;
    }
    return best;
  };
  const ok = (i: number, v: number) => {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const br = r - (r % 3);
    const bc = c - (c % 3);
    for (let k = 0; k < 9; k++) {
      if (grid[r * 9 + k] === v || grid[k * 9 + c] === v) return false;
      if (grid[(br + Math.floor(k / 3)) * 9 + bc + (k % 3)] === v) return false;
    }
    return true;
  };
  const walk = () => {
    if (count >= limit) return;
    const i = empty();
    if (i === -1) {
      count++;
      return;
    }
    for (let v = 1; v <= 9; v++) {
      if (!ok(i, v)) continue;
      grid[i] = v;
      walk();
      grid[i] = 0;
      if (count >= limit) return;
    }
  };
  walk();
  return count;
}

/** Rates a puzzle by how much guessing the human-style solver needs. */
export function rate(g: Grid): Difficulty {
  const { stats } = runToEnd(propagation, g);
  if (stats.guesses === 0) return 'kolay';
  return stats.guesses <= 3 ? 'orta' : 'zor';
}

/**
 * Builds a random full grid, then removes clues in random order as long as the solution stays unique.
 * Fewer target clues give harder puzzles.
 */
export function generate(seed: number, difficulty: Difficulty = 'orta'): Grid {
  const rand = rng(seed);
  const target = { kolay: 38, orta: 30, zor: 24 }[difficulty];
  const solved = new Uint8Array(81);
  // Fill with randomised backtracking.
  const fill = (i: number): boolean => {
    if (i === 81) return true;
    for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand)) {
      solved[i] = v;
      if (countSolutionsPartialOk(solved, i) && fill(i + 1)) return true;
    }
    solved[i] = 0;
    return false;
  };
  fill(0);
  const puzzle = solved.slice();
  let clues = 81;
  for (const i of shuffle([...Array(81).keys()], rand)) {
    if (clues <= target) break;
    const keep = puzzle[i]!;
    puzzle[i] = 0;
    if (countSolutions(puzzle) !== 1) puzzle[i] = keep;
    else clues--;
  }
  return puzzle;
}

/** Whether the digit just placed at index i is consistent with earlier cells. */
function countSolutionsPartialOk(g: Grid, i: number): boolean {
  const v = g[i];
  const r = Math.floor(i / 9);
  const c = i % 9;
  for (let j = 0; j < i; j++) {
    if (g[j] !== v) continue;
    const rj = Math.floor(j / 9);
    const cj = j % 9;
    if (rj === r || cj === c || (Math.floor(rj / 3) === Math.floor(r / 3) && Math.floor(cj / 3) === Math.floor(c / 3)))
      return false;
  }
  return true;
}
