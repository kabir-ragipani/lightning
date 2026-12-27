import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Multi-page build:
//   /                  -> redirect to console
//   /apps/console/     -> laptop console (homepage + game)
//   /apps/controller/  -> phone controller
// Static game/assets are copied into dist by scripts/copy-static.mjs so the
// 92 MB game bundle is never processed by the bundler.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        console: resolve(__dirname, 'apps/console/index.html'),
        controller: resolve(__dirname, 'apps/controller/index.html'),
      },
    },
  },
  server: { host: true },
});
