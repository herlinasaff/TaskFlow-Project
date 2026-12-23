// Konfigurasi Vite Multi-Halaman & Proksi API
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        auth: fileURLToPath(new URL('./html/auth.html', import.meta.url)),
        dashboard: fileURLToPath(new URL('./html/dashboard.html', import.meta.url)),
      },
    },
  },
});
