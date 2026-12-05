import { backtracking } from './backtracking.ts';
import { dlx } from './dlx.ts';
import { propagation } from './propagation.ts';
import type { Solver } from './steps.ts';

export * from './grid.ts';
export * from './steps.ts';
export { generate, countSolutions, rate, type Difficulty } from './generate.ts';

export const SOLVERS: Record<string, { name: string; description: string; solve: Solver }> = {
  backtracking: {
    name: 'Geri izleme',
    description: 'Hücreleri sırayla doldurur, 1–9 dener, çıkmazda geri döner. Basit ama çok deneme yapar.',
    solve: backtracking,
  },
  propagation: {
    name: 'Kısıt yayılımı',
    description:
      'İnsan gibi çözer: tek adaylı hücreleri ve bir birimde tek yere gidebilen rakamları doldurur, takılınca en az adaylı hücrede tahmin eder.',
    solve: propagation,
  },
  dlx: {
    name: 'Dancing Links (Algoritma X)',
    description:
      'Bulmacayı 324 kısıtlı bir tam örtü problemine çevirir; her adımda en az seçeneği kalan kısıtı dallandırır. Çok hızlıdır.',
    solve: dlx,
  },
};
