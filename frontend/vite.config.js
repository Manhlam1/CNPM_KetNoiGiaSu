import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { VitePWA } from 'vite-plugin-pwa';

// Dev server ở cổng 5173; /api, /uploads, /socket.io được proxy sang backend 9090
// nên frontend gọi API cùng origin, không lo CORS.
const BACKEND = process.env.VITE_BACKEND_URL || 'http://localhost:9090';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: cài được lên màn hình chính, mở nhanh, nhận thông báo đẩy (service worker ở src/sw.js)
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false, // tự đăng ký trong src/lib/pwa.js
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'TutorHub - Tìm gia sư, học xong mới trả',
        short_name: 'TutorHub',
        description: 'Tìm gia sư theo môn, khu vực, mức giá. Học xong bạn xác nhận, gia sư mới nhận tiền.',
        lang: 'vi',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        background_color: '#fcfdff',
        theme_color: '#4a3aa6',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
      // Bật cả khi chạy npm run dev để thử thông báo đẩy trên localhost
      devOptions: { enabled: true, type: 'module', navigateFallback: 'index.html' },
    }),
  ],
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
