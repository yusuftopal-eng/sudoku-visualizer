import { box, col, row, type Grid } from './grid.ts';
import type { Outcome, Step } from './steps.ts';

/**
 * Knuth's Algorithm X with Dancing Links. Sudoku becomes an exact-cover problem with 324 constraints
 * (each cell filled, each digit once per row, column and box) and 729 options (digit v in cell i).
 * Covering and uncovering columns is O(1) pointer surgery, and always branching on the constraint with
 * the fewest remaining options makes it extremely fast even on puzzles designed to defeat humans.
 */
export function* dlx(grid: Grid): Generator<Step, Outcome, void> {
  const stats = { steps: 0, guesses: 0, backtracks: 0 };
  const COLS = 324;
  // Node arrays; node 0 is the root, 1..324 are column headers.
  const L: number[] = [];
  const R: number[] = [];
  const U: number[] = [];
  const D: number[] = [];
  const C: number[] = [];
  const option: number[] = []; // node → option id (cell * 9 + digit - 1)
  const size = new Array<number>(COLS + 1).fill(0);

  for (let i = 0; i <= COLS; i++) {
    L[i] = i - 1;
    R[i] = i + 1;
    U[i] = D[i] = C[i] = i;
    option[i] = -1;
  }
  L[0] = COLS;
  R[COLS] = 0;

  const rowStart: number[] = [];
  for (let cell = 0; cell < 81; cell++) {
    for (let v = 1; v <= 9; v++) {
      const cols = [
        1 + cell,
        1 + 81 + row(cell) * 9 + v - 1,
        1 + 162 + col(cell) * 9 + v - 1,
        1 + 243 + box(cell) * 9 + v - 1,
      ];
      let first = -1;
      for (const c of cols) {
        const n = L.length;
        C[n] = c;
        option[n] = cell * 9 + v - 1;
        // Insert at the bottom of column c.
        U[n] = U[c]!;
        D[n] = c;
        D[U[c]!] = n;
        U[c] = n;
        size[c]!++;
        if (first < 0) {
          first = n;
          L[n] = R[n] = n;
        } else {
          L[n] = L[first]!;
          R[n] = first;
          R[L[first]!] = n;
          L[first] = n;
        }
      }
      rowStart[cell * 9 + v - 1] = first;
    }
  }

  const cover = (c: number) => {
    R[L[c]!] = R[c]!;
    L[R[c]!] = L[c]!;
    for (let i = D[c]!; i !== c; i = D[i]!) {
      for (let j = R[i]!; j !== i; j = R[j]!) {
        D[U[j]!] = D[j]!;
        U[D[j]!] = U[j]!;
        size[C[j]!]!--;
      }
    }
  };
  const uncover = (c: number) => {
    for (let i = U[c]!; i !== c; i = U[i]!) {
      for (let j = L[i]!; j !== i; j = L[j]!) {
        size[C[j]!]!++;
        D[U[j]!] = j;
        U[D[j]!] = j;
      }
    }
    R[L[c]!] = c;
    L[R[c]!] = c;
  };
  const selectRow = (r: number) => {
    for (let j = R[r]!; j !== r; j = R[j]!) cover(C[j]!);
  };
  const unselectRow = (r: number) => {
    for (let j = L[r]!; j !== r; j = L[j]!) uncover(C[j]!);
  };

  // Givens are part of every solution: select their rows up front.
  for (let cell = 0; cell < 81; cell++) {
    const v = grid[cell]!;
    if (!v) continue;
    const r = rowStart[cell * 9 + v - 1]!;
    if (R[L[C[r]!]!] !== C[r]) return { solved: false, grid, stats }; // column already covered: givens conflict
    cover(C[r]!);
    selectRow(r);
  }

  function* search(): Generator<Step, boolean, void> {
    if (R[0] === 0) return true;
    let c = R[0]!;
    for (let j = R[c]!; j !== 0; j = R[j]!) if (size[j]! < size[c]!) c = j;
    if (size[c] === 0) return false;
    const forced = size[c] === 1; // only one option: a deduction, not a guess
    cover(c);
    for (let r = D[c]!; r !== c; r = D[r]!) {
      const opt = option[r]!;
      const cell = Math.floor(opt / 9);
      grid[cell] = (opt % 9) + 1;
      stats.steps++;
      if (!forced) stats.guesses++;
      yield forced
        ? { kind: 'deduce', cell, value: grid[cell]!, reason: 'naked-single' }
        : { kind: 'try', cell, value: grid[cell]! };
      selectRow(r);
      if (yield* search()) return true;
      unselectRow(r);
      grid[cell] = 0;
      stats.backtracks++;
      yield { kind: 'undo', cell };
    }
    uncover(c);
    return false;
  }

  const solved = yield* search();
  return { solved, grid, stats };
}
