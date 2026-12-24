import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode single` packs the whole world into one HTML file that opens with a double click, no server needed.
/** Shown with the speed numbers, so they can be matched to the code that made them. */
const made = () => { try { return execSync('git log -1 --format="%h, %cd" --date=format:"%d %b %H:%M"').toString().trim(); } catch { return 'unknown'; } };

export default defineConfig(({ mode }) => ({
  base: './', define: { __MADE__: JSON.stringify(made()) },
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 1500 },
}));
