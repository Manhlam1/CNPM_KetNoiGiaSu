import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// Dev server ở cổng 5173; /api, /uploads, /socket.io được proxy sang backend 9090
// nên frontend gọi API cùng origin, không lo CORS.
const BACKEND = process.env.VITE_BACKEND_URL || 'http://localhost:9090';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "@/..." trỏ tới src/ — shadcn/ui dùng alias này
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  // Vitest: npm test (chạy một lần) / npm run test:watch
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': BACKEND,
      '/uploads': BACKEND,
      '/socket.io': { target: BACKEND, ws: true },
    },
  },
  preview: {
    port: 5173,
    proxy: {
      '/api': BACKEND,
      '/uploads': BACKEND,
      '/socket.io': { target: BACKEND, ws: true },
    },
  },
});
