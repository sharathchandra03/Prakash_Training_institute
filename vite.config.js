import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local development: the PHP API runs separately (see README) and Vite forwards /api to it.
const API = process.env.PCS_API || 'http://127.0.0.1:8091'; // ~/pcs-dev/start-preview.sh

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API, changeOrigin: false },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
      },
    },
  },
});
