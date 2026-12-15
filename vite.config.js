import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Local development: the PHP API runs separately (see README) and Vite forwards /api to it.
const API = process.env.PCS_API || 'http://127.0.0.1:8091'; // ~/pcs-dev/start-preview.sh

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API, changeOrigin: false },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // React and the router are shared by every page. The blog editor (TipTap) stays out of this file so visitors never download it.
        manualChunks: (id) => (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)\//.test(id) ? 'vendor' : undefined),
      },
    },
  },
});
