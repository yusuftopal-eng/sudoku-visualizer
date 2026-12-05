import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';

import { SOLVERS, type Grid, type Outcome, type Stats, type Step } from './solver/index.ts';

export type CellMark = 'try' | 'deduce' | 'undo';

/**
 * Drives a solver generator frame by frame: `speed` steps per animation frame (1 = watch every move,
 * thousands = fast-forward). The board is a plain array copy so Vue only re-renders once per frame.
 */
export function usePlayer() {
  const puzzle = shallowRef<Grid>(new Uint8Array(81));
  const board = shallowRef<number[]>(Array(81).fill(0));
  const marks = shallowRef<Map<number, CellMark>>(new Map());
  const current = ref<number | null>(null);
  const solverKey = ref<keyof typeof SOLVERS>('propagation');
  const speed = ref(20);
  const playing = ref(false);
  const stats = ref<Stats>({ steps: 0, guesses: 0, backtracks: 0 });
  const result = ref<Outcome | null>(null);
  const elapsed = ref(0);

  let gen: Generator<Step, Outcome, void> | null = null;
  let grid: number[] = [];
  let raf = 0;
  let started = 0;

  const reset = (p: Grid = puzzle.value) => {
    stop();
    puzzle.value = p;
    grid = Array.from(p);
    board.value = grid.slice();
    marks.value = new Map();
    current.value = null;
    stats.value = { steps: 0, guesses: 0, backtracks: 0 };
    result.value = null;
    elapsed.value = 0;
    gen = SOLVERS[solverKey.value]!.solve(p.slice());
  };

  const advance = (n: number) => {
    if (!gen) return;
    const m = new Map(marks.value);
    for (let i = 0; i < n; i++) {
      const r = gen.next();
      if (r.done) {
        result.value = r.value;
        gen = null;
        stop();
        break;
      }
      const s = r.value;
      current.value = s.cell;
      if (s.kind === 'undo') {
        grid[s.cell] = 0;
        m.set(s.cell, 'undo');
        stats.value.backtracks++;
      } else {
        grid[s.cell] = s.value;
        m.set(s.cell, s.kind);
        stats.value.steps++;
        if (s.kind === 'try') stats.value.guesses++;
      }
    }
    board.value = grid.slice();
    marks.value = m;
    stats.value = { ...stats.value };
  };

  const frame = () => {
    advance(speed.value);
    elapsed.value = performance.now() - started;
    if (playing.value) raf = requestAnimationFrame(frame);
  };

  const play = () => {
    if (!gen) reset();
    playing.value = true;
    started = performance.now() - elapsed.value;
    raf = requestAnimationFrame(frame);
  };

  function stop() {
    playing.value = false;
    cancelAnimationFrame(raf);
  }

  const step = () => {
    stop();
    if (!gen && !result.value) reset();
    advance(1);
  };

  onBeforeUnmount(stop);

  const finished = computed(() => result.value !== null);
  return {
    puzzle,
    board,
    marks,
    current,
    solverKey,
    speed,
    playing,
    stats,
    result,
    finished,
    elapsed,
    reset,
    play,
    stop,
    step,
  };
}
