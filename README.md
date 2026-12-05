# Sudoku Solver Visualizer

[![CI / Pages](https://github.com/yusuftopal-eng/sudoku-visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/yusuftopal-eng/sudoku-visualizer/actions/workflows/ci.yml)
![Vue 3](https://img.shields.io/badge/Vue-3-42b883)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![License](https://img.shields.io/badge/license-MIT-green)

Watch three Sudoku algorithms solve the same puzzle step by step, and compare how much work each one does.

**Live:** https://yusuftopal-eng.github.io/sudoku-visualizer/

![Backtracking mid-solve and the comparison table](docs/light.png)

<details><summary>Dark mode</summary>

![Dark mode](docs/dark.png)

</details>

## The algorithms

| Algorithm                       | Idea                                                                                                                                                                                                   | Generated hard puzzle*        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| **Backtracking**                | Fill cells in order, try 1–9, undo on a dead end.                                                                                                                                                      | 158,273 steps · 165 ms        |
| **Constraint propagation**      | Solve like a person: fill _naked singles_ (one candidate left) and _hidden singles_ (a digit with one place in a row/column/box); guess only when stuck, on the cell with the fewest candidates (MRV). | 131 steps · 10 guesses        |
| **Dancing Links (Algorithm X)** | Knuth's exact-cover search: 324 constraints × 729 options in a doubly linked structure where covering/uncovering is O(1); always branch on the most constrained column.                                | 116 steps · 10 guesses · 3 ms |

\*seed 3, 24 clues. On the 17-clue puzzle (the fewest clues a uniquely solvable Sudoku can have) plain
backtracking needs more than 50 million steps, while the other two finish in under 70.
Run `npm run compare` to reproduce the numbers.

## How the visualisation works

Every solver is a TypeScript **generator** that `yield`s each action (`try`, `deduce`, `undo`) and returns the final
grid. The UI pulls _n_ steps per animation frame (1 to 10,000, logarithmic slider), so the same code powers
slow-motion playback, single-stepping and instant solving. The comparison runs all three to completion in a
**Web Worker**, keeping the page responsive even when backtracking takes millions of steps.

Tests replay every emitted step onto an empty board and check it ends identical to the solver's result — the
animation can never show something the algorithm didn't do.

## Features

- Step / play / pause / reset, adjustable speed, live counters (steps, guesses, undos).
- Colour-coded board: guesses, logical deductions, undone cells, current cell.
- Puzzle generator with guaranteed unique solutions (seeded, three difficulty levels), presets, or paste your own
  (81 characters; validated for conflicts).
- Light/dark mode, keyboard accessible, responsive.

## Development

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 21 tests: parsing, each solver on easy/hard/contradictory puzzles, step replay, generator uniqueness
npm run compare   # benchmark table in the terminal
npm run lint && npm run build
```

```
src/solver/   grid.ts · backtracking.ts · propagation.ts · dlx.ts · generate.ts   (framework-free, tested)
src/          App.vue, components/SudokuBoard.vue, usePlayer.ts (animation), worker.ts (comparison)
```

---

## Türkçe özet

Üç Sudoku çözme algoritmasını (geri izleme, kısıt yayılımı, Dancing Links) aynı bulmaca üzerinde adım adım izleyip
karşılaştırabileceğiniz bir web uygulaması. Algoritmalar TypeScript üreteç fonksiyonları olarak yazıldı; arayüz her karede
istenen sayıda adımı çekiyor. Karşılaştırma Web Worker'da çalıştığı için sayfa donmuyor. Tek çözümlü bulmaca üretici, hazır
bulmacalar ve kendi bulmacanızı yapıştırma özelliği var. Vue 3 ile yapıldı, GitHub Pages'te yayında.

## License

MIT
