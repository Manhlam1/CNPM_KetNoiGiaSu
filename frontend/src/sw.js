/// <reference lib="webworker" />
// ============================================================
//  Service worker của TutorHub (vite-plugin-pwa, chế độ injectManifest)
//  - Lưu sẵn vỏ ứng dụng (JS/CSS/font) để mở nhanh và vẫn mở được khi mất mạng
//  - Ảnh /uploads lưu cache (tên file không bao giờ đổi nội dung)
//  - Nhận thông báo đẩy (Web Push) và mở đúng trang khi người dùng bấm vào
// ============================================================
import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Điều hướng trong SPA trả về index.html đã lưu sẵn, trừ API và file upload
if (import.meta.env.PROD) {
  registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/api\//, /^\/uploads\//, /^\/socket\.io\//] }));
}

registerRoute(
  ({ url }) => url.pathname.startsWith('/uploads/'),
  new CacheFirst({ cacheName: 'uploads', plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 3600 })] }),
);

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'TutorHub', body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'TutorHub', {
      body: data.body || '',
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: data.tag,
      data: { link: data.link || '/app/notifications' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.link || '/app/notifications', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const same = wins.find((w) => new URL(w.url).origin === self.location.origin);
      if (same) {
        await same.focus();
        return same.navigate(url);
      }
      return self.clients.openWindow(url);
    })(),
  );
});
