// Compares the solvers on the same puzzles: node --experimental-strip-types scripts/compare.ts
import { generate, parse, runToEnd, SOLVERS, type Grid } from '../src/solver/index.ts';

const puzzles: [string, Grid][] = [
  ['Üretilen kolay', generate(11, 'kolay')],
  ['Üretilen zor', generate(3, 'zor')],
  ['17 ipuçlu', parse('000000010400000000020000000000050407008000300001090000300400200050100000000806000')],
];

const rows: string[][] = [['Bulmaca', 'Çözücü', 'Adım', 'Tahmin', 'Geri dönüş', 'Süre (ms)']];
for (const [label, grid] of puzzles) {
  for (const [key, s] of Object.entries(SOLVERS)) {
    const t0 = performance.now();
    try {
      const { stats } = runToEnd(s.solve, grid, 50_000_000);
      rows.push([
        label,
        key,
        String(stats.steps),
        String(stats.guesses),
        String(stats.backtracks),
        (performance.now() - t0).toFixed(1),
      ]);
    } catch {
      rows.push([label, key, '> 50M', '', '', (performance.now() - t0).toFixed(0)]);
    }
  }
}
const widths = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
for (const r of rows) console.log('| ' + r.map((c, i) => c.padEnd(widths[i]!)).join(' | ') + ' |');
