import { expect, test } from '@playwright/test';
import { API } from './helpers';

test('có manifest, biểu tượng và service worker để cài như ứng dụng', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await (await request.get(new URL(href, page.url()).href)).json();
  expect(manifest).toMatchObject({ short_name: 'TutorHub', display: 'standalone', start_url: '/app' });
  expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const icon of manifest.icons) expect((await request.get(new URL(icon.src, page.url()).href)).ok()).toBeTruthy();

  const sw = await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL);
  expect(sw).toBeTruthy();
});

test('backend cung cấp khóa VAPID cho thông báo đẩy', async ({ request }) => {
  const res = await request.get(`${API}/push/public-key`);
  const { data } = await res.json();
  expect(data.publicKey).toMatch(/^[A-Za-z0-9_-]{87}$/);
});
