import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [vue()],
  test: { include: ['test/**/*.test.ts'], environment: 'jsdom', benchmark: { include: ['test/**/*.bench.ts'] } },
});
