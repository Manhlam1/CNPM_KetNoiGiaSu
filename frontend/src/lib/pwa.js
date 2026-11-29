// Đăng ký service worker + tiện ích thông báo đẩy (Web Push) phía trình duyệt
import { registerSW } from 'virtual:pwa-register';
import { http } from '../api/client';

/** Gọi một lần lúc khởi động (main.jsx). Bản mới tự cập nhật ở lần tải trang sau. */
export function setupPWA() {
  if ('serviceWorker' in navigator) registerSW({ immediate: true });
}

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;

/** Khóa VAPID dạng base64url -> Uint8Array cho pushManager.subscribe */
export function urlBase64ToUint8Array(base64) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const registration = () => navigator.serviceWorker.ready;

/** Thiết bị này đã bật thông báo đẩy cho tài khoản đang đăng nhập chưa */
export async function pushStatus() {
  if (!pushSupported()) return { supported: false, enabled: false, permission: 'unsupported' };
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return { supported: true, enabled: false, permission: Notification.permission };
  const s = await http.get('/push/status', { endpoint: sub.endpoint });
  return { supported: true, enabled: s.thisDevice, permission: Notification.permission };
}

export async function enablePush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    const err = new Error('Trình duyệt đang chặn thông báo của TutorHub. Hãy cho phép trong phần cài đặt trang web rồi thử lại.');
    err.code = 'PERMISSION_DENIED';
    throw err;
  }
  const reg = await registration();
  const { publicKey } = await http.get('/push/public-key');
  let sub = await reg.pushManager.getSubscription();
  // Khóa máy chủ đổi (vd. reset DB) thì đăng ký cũ không dùng được nữa
  if (sub && sub.options?.applicationServerKey) {
    const old = btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    if (old !== publicKey) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
  await http.post('/push/subscribe', sub.toJSON());
}

export async function disablePush() {
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return;
  await http.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}
