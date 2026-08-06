import { defineConfig } from 'vite';
import { resolve } from 'path';

/** Базовый путь для GitHub Pages: https://abudkina.github.io/b2b-roi-pricing-calculator/ */
const repoBase = '/b2b-roi-pricing-calculator/';

export default defineConfig(({ command }) => ({
  root: '.',
  // В dev оставляем '/', в production — путь репозитория на GitHub Pages
  base: command === 'serve' ? '/' : repoBase,
  publicDir: 'public',
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        cases: resolve(__dirname, 'cases.html'),
      },
    },
  },
  worker: {
    format: 'es',
  },
  server: {
    port: 5173,
    open: false,
  },
}));
