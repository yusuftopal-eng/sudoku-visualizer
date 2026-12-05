<script setup lang="ts">
import type { CellMark } from '../usePlayer.ts';

defineProps<{
  puzzle: Uint8Array;
  board: number[];
  marks: Map<number, CellMark>;
  current: number | null;
  conflicts?: Set<number>;
}>();
</script>

<template>
  <div class="board" role="grid" aria-label="Sudoku tahtası">
    <div
      v-for="(value, i) in board"
      :key="i"
      role="gridcell"
      class="cell"
      :class="[
        puzzle[i] ? 'given' : marks.get(i),
        {
          current: current === i && !puzzle[i],
          conflict: conflicts?.has(i),
          right: i % 9 === 2 || i % 9 === 5,
          bottom: Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5,
        },
      ]"
      :aria-label="`Satır ${Math.floor(i / 9) + 1}, sütun ${(i % 9) + 1}: ${value || 'boş'}`">
      {{ value || '' }}
    </div>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  aspect-ratio: 1;
  width: min(100%, 468px);
  border: 2px solid var(--ink);
  border-radius: 6px;
  overflow: hidden;
  background: var(--panel);
  user-select: none;
}
.cell {
  display: grid;
  place-items: center;
  font-size: clamp(16px, 4.2vw, 26px);
  font-variant-numeric: tabular-nums;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  transition: background-color 0.25s;
}
.cell:nth-child(9n) {
  border-right: 0;
}
.cell.right {
  border-right: 2px solid var(--ink);
}
.cell.bottom {
  border-bottom: 2px solid var(--ink);
}
.given {
  font-weight: 700;
  color: var(--ink);
}
.try {
  color: var(--try);
  background: var(--try-bg);
}
.deduce {
  color: var(--deduce);
  background: var(--deduce-bg);
}
.undo {
  background: var(--undo-bg);
}
.current {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
}
.conflict {
  color: #dc2626;
  background: #fee2e2;
}
</style>
