import { defineConfig } from 'vite';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

// GitHub Pages serves this project at /crypto-lab-syndrome-hints/ (the repo
// name). Keep this in sync with the repo / deploy URL.
export default defineConfig({
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'syndrome-hints-python-kit.zip', prefix: 'syndrome-hints-python-kit' }),
  ],
  base: '/crypto-lab-syndrome-hints/',
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});
