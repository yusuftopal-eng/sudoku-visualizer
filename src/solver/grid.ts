/** A board is 81 cells in row-major order; 0 means empty. */
export type Grid = Uint8Array;

export const row = (i: number) => Math.floor(i / 9);
export const col = (i: number) => i % 9;
export const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);

/** For every cell, the 20 other cells that share its row, column or box. */
export const PEERS: readonly number[][] = Array.from({ length: 81 }, (_, i) => {
  const peers = new Set<number>();
  for (let j = 0; j < 81; j++)
    if (j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))) peers.add(j);
  return [...peers];
});

/** The 27 units (9 rows, 9 columns, 9 boxes), each as 9 cell indexes. */
export const UNITS: readonly number[][] = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) =>
    Array.from({ length: 9 }, (_, k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)),
  ),
];

/** Accepts 81 characters of digits and 0 . _ for blanks; whitespace and separators are ignored. */
export function parse(text: string): Grid {
  const chars = text.replace(/[\s|+-]/g, '');
  if (chars.length !== 81) throw new Error(`Bulmaca 81 hücre olmalı, ${chars.length} bulundu`);
  const grid = new Uint8Array(81);
  for (let i = 0; i < 81; i++) {
    const ch = chars[i]!;
    if (/[1-9]/.test(ch)) grid[i] = Number(ch);
    else if (!/[0._]/.test(ch)) throw new Error(`Geçersiz karakter: "${ch}"`);
  }
  return grid;
}

export const format = (g: Grid) => Array.from(g, (v) => (v ? String(v) : '.')).join('');

/** Indexes of cells that conflict with a peer (same digit twice in a row, column or box). */
export function conflicts(g: Grid): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 81; i++) {
    if (!g[i]) continue;
    for (const p of PEERS[i]!) if (g[p] === g[i]) bad.add(i);
  }
  return bad;
}

export const isComplete = (g: Grid) => g.every((v) => v !== 0) && conflicts(g).size === 0;

export function canPlace(g: Grid, i: number, v: number): boolean {
  for (const p of PEERS[i]!) if (g[p] === v) return false;
  return true;
}
