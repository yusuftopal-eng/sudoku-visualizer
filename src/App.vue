<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';

import SudokuBoard from './components/SudokuBoard.vue';
import { conflicts, format, generate, parse, SOLVERS, type Difficulty } from './solver/index.ts';
import { usePlayer } from './usePlayer.ts';
import type { CompareRow } from './worker.ts';

const PRESETS: { label: string; make: () => Uint8Array }[] = [
  { label: 'Kolay (üretilmiş)', make: () => generate(11, 'kolay') },
  { label: 'Orta (üretilmiş)', make: () => generate(5, 'orta') },
  { label: 'Zor (üretilmiş)', make: () => generate(3, 'zor') },
  {
    label: '17 ipuçlu (en az ipucu)',
    make: () => parse('000000010400000000020000000000050407008000300001090000300400200050100000000806000'),
  },
];

const p = usePlayer();
const preset = ref(2);
const difficulty = ref<Difficulty>('orta');
const text = ref('');
const error = ref('');
const speedExp = ref(1.3); // slider is logarithmic: 10^x steps per frame
const compareRows = ref<CompareRow[]>([]);
const comparing = ref(false);

watch(speedExp, (x) => (p.speed.value = Math.max(1, Math.round(10 ** x))), { immediate: true });
watch(p.solverKey, () => p.reset());

const load = (grid: Uint8Array) => {
  error.value = '';
  text.value = format(grid);
  compareRows.value = [];
  p.reset(grid);
};

const loadPreset = () => load(PRESETS[preset.value]!.make());
const random = () => load(generate(Math.floor(Math.random() * 1e9), difficulty.value));
const loadText = () => {
  try {
    const g = parse(text.value);
    if (conflicts(g).size) throw new Error('Bulmacada aynı satır, sütun veya kutuda tekrar eden rakam var');
    load(g);
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
};

const clues = computed(() => p.puzzle.value.filter((v) => v).length);
const status = computed(() => {
  if (p.result.value) return p.result.value.solved ? 'Çözüldü ✓' : 'Çözüm yok — bulmaca çelişkili';
  return p.playing.value ? 'Çözülüyor…' : p.stats.value.steps ? 'Duraklatıldı' : 'Hazır';
});
const nf = new Intl.NumberFormat('tr-TR');

const compare = () => {
  comparing.value = true;
  compareRows.value = [];
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<{ type: 'row'; row: CompareRow } | { type: 'done' }>) => {
    if (e.data.type === 'row') compareRows.value = [...compareRows.value, e.data.row];
    else {
      comparing.value = false;
      worker.terminate();
    }
  };
  worker.postMessage({ cells: Array.from(p.puzzle.value), limit: 20_000_000 });
};
const maxSteps = computed(() => Math.max(1, ...compareRows.value.map((r) => r.steps ?? 20_000_000)));

onMounted(loadPreset);
</script>

<template>
  <header>
    <h1>Sudoku Çözücü Görselleştirici</h1>
    <p class="muted">Üç algoritmanın aynı bulmacayı nasıl çözdüğünü adım adım izleyin ve karşılaştırın.</p>
  </header>

  <main>
    <section class="board-col">
      <SudokuBoard :puzzle="p.puzzle.value" :board="p.board.value" :marks="p.marks.value" :current="p.current.value" />
      <ul class="legend">
        <li><span class="sw given"></span>Verilen</li>
        <li><span class="sw try"></span>Tahmin</li>
        <li><span class="sw deduce"></span>Çıkarım</li>
        <li><span class="sw undo"></span>Geri alındı</li>
      </ul>
    </section>

    <section class="side">
      <div class="card">
        <label class="field">
          Algoritma
          <select v-model="p.solverKey.value" :disabled="p.playing.value">
            <option v-for="(s, key) in SOLVERS" :key="key" :value="key">{{ s.name }}</option>
          </select>
        </label>
        <p class="muted small">{{ SOLVERS[p.solverKey.value]!.description }}</p>
        <div class="buttons">
          <button v-if="!p.playing.value" class="primary" :disabled="p.finished.value" @click="p.play">▶ Oynat</button>
          <button v-else class="primary" @click="p.stop">⏸ Duraklat</button>
          <button :disabled="p.playing.value || p.finished.value" @click="p.step">Adım</button>
          <button @click="p.reset()">Baştan</button>
        </div>
        <label class="field">
          Hız: kare başına {{ nf.format(p.speed.value) }} adım
          <input v-model.number="speedExp" type="range" min="0" max="4" step="0.1" aria-label="Hız" />
        </label>
        <dl class="stats">
          <div>
            <dt>Durum</dt>
            <dd>{{ status }}</dd>
          </div>
          <div>
            <dt>Adım</dt>
            <dd>{{ nf.format(p.stats.value.steps) }}</dd>
          </div>
          <div>
            <dt>Tahmin</dt>
            <dd>{{ nf.format(p.stats.value.guesses) }}</dd>
          </div>
          <div>
            <dt>Geri alma</dt>
            <dd>{{ nf.format(p.stats.value.backtracks) }}</dd>
          </div>
        </dl>
      </div>

      <div class="card">
        <label class="field">
          Hazır bulmaca
          <select v-model.number="preset" @change="loadPreset">
            <option v-for="(pr, i) in PRESETS" :key="i" :value="i">{{ pr.label }}</option>
          </select>
        </label>
        <div class="buttons">
          <select v-model="difficulty" aria-label="Zorluk">
            <option value="kolay">Kolay</option>
            <option value="orta">Orta</option>
            <option value="zor">Zor</option>
          </select>
          <button @click="random">Rastgele üret</button>
        </div>
        <label class="field">
          Kendi bulmacanız (81 karakter, boşluklar için 0 veya .)
          <textarea v-model="text" rows="3" spellcheck="false"></textarea>
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="buttons">
          <button @click="loadText">Yükle</button>
          <span class="muted small">{{ clues }} ipucu</span>
        </div>
      </div>
    </section>
  </main>

  <section class="card compare">
    <div class="compare-head">
      <h2>Karşılaştırma</h2>
      <button class="primary" :disabled="comparing" @click="compare">
        {{ comparing ? 'Çalışıyor…' : 'Üçünü de çalıştır' }}
      </button>
    </div>
    <table v-if="compareRows.length">
      <thead>
        <tr>
          <th>Algoritma</th>
          <th>Adım</th>
          <th>Tahmin</th>
          <th>Süre</th>
          <th class="bar-col">Adım (log ölçek)</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in compareRows" :key="r.key">
          <td>{{ SOLVERS[r.key]!.name }}</td>
          <td class="num">{{ r.steps === null ? '> 20 milyon' : nf.format(r.steps) }}</td>
          <td class="num">{{ nf.format(r.guesses) }}</td>
          <td class="num">{{ r.ms.toFixed(1) }} ms</td>
          <td class="bar-col">
            <span
              class="bar"
              :style="{ width: `${(Math.log10((r.steps ?? 2e7) + 1) / Math.log10(maxSteps + 1)) * 100}%` }"></span>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted small">Animasyonsuz, arka planda (Web Worker) çalışır; sayfa donmaz.</p>
  </section>

  <footer class="muted small">Vue 3 + TypeScript · algoritmalar üreteç fonksiyonları (generator) olarak yazıldı</footer>
</template>
