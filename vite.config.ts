import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

// Builds three entry points into dist/:
//   newtab.html  – the new tab page
//   popup.html   – the toolbar popup (quick save)
//   background.js – the service worker (right-click menu, shortcut, backups)
export default defineConfig({
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome110',
    modulePreload: false,
    rollupOptions: {
      input: {
        newtab: resolve(here, 'newtab.html'),
        popup: resolve(here, 'popup.html'),
        background: resolve(here, 'src/background.ts'),
      },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
