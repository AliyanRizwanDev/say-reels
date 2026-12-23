import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On GitHub Pages the site is served from /<repo>/. BASE_PATH is set by the deploy workflow.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  worker: { format: 'es' },
  // the speech runtime (onnxruntime-web) is one large worker file by design
  build: { chunkSizeWarningLimit: 700 },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
});
