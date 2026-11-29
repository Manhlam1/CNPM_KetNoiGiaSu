import { createECDH, randomBytes } from 'crypto';
import * as webpush from 'web-push';
import { PushService } from './push.service';

// Không gọi mạng thật: thay hàm gửi, giữ nguyên phần sinh khóa/mã hóa của web-push
jest.mock('web-push', () => ({ ...jest.requireActual('web-push'), sendNotification: jest.fn() }));
const sendMock = webpush.sendNotification as jest.Mock;

/** Khóa của một "trình duyệt" giả: p256dh là khóa công khai ECDH P-256, auth là 16 byte ngẫu nhiên */
function browserKeys() {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') };
}

function makeService(rows: any[]) {
  const repo: any = {
    findBy: jest.fn(async ({ userId }) => rows.filter((r) => r.userId === userId)),
    delete: jest.fn(async () => ({})),
  };
  const store = new Map<string, string>();
  const configs: any = { getRaw: (k: string) => store.get(k), setRaw: async (k: string, v: string) => void store.set(k, v) };
  return { svc: new PushService(repo, configs), repo, store };
}

describe('PushService', () => {
  beforeEach(() => sendMock.mockReset());

  it('tự sinh khóa VAPID một lần và lưu lại, lần khởi động sau dùng lại', async () => {
    const { svc, store, repo } = makeService([]);
    await svc.onModuleInit();
    const key = svc.getPublicKey().publicKey;
    expect(key).toHaveLength(87);
    expect(store.size).toBe(2);
    const again = new PushService(repo, { getRaw: (k: string) => store.get(k), setRaw: jest.fn() } as any);
    await again.onModuleInit();
    expect(again.getPublicKey().publicKey).toBe(key);
  });

  it('nội dung được mã hóa aes128gcm và ký VAPID đúng chuẩn Web Push', async () => {
    const send = sendMock.mockResolvedValue({ statusCode: 201 });
    const sub = { id: 1, userId: 7, endpoint: 'https://push.example.com/abc', ...browserKeys() };
    const { svc: s2 } = makeService([sub]);
    await s2.onModuleInit();
    await expect(s2.sendToUser(7, { title: 'Có buổi học mới', body: 'BK-000001', link: '/app/bookings/1' })).resolves.toBe(1);
    const [target, payload] = send.mock.calls[0];
    expect(target).toEqual({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } });
    expect(JSON.parse(payload as string)).toMatchObject({ title: 'Có buổi học mới', link: '/app/bookings/1' });

    // Kiểm tra phần mã hóa thật (không gửi mạng): web-push dựng request đầy đủ
    const req = webpush.generateRequestDetails(target as any, payload as string);
    expect(req.headers['Content-Encoding']).toBe('aes128gcm');
    expect(String(req.headers.Authorization)).toMatch(/^vapid t=.+, k=.+/);
    expect((req.body as Buffer).length).toBeGreaterThan((payload as string).length);
  });

  it('thiết bị đã hủy đăng ký (410) thì xóa khỏi DB, lỗi khác không ném ra ngoài', async () => {
    const { svc, repo } = makeService([
      { id: 9, userId: 7, endpoint: 'https://push.example.com/gone', ...browserKeys() },
      { id: 10, userId: 7, endpoint: 'https://push.example.com/down', ...browserKeys() },
    ]);
    await svc.onModuleInit();
    sendMock
      .mockRejectedValueOnce(Object.assign(new Error('Gone'), { statusCode: 410 }))
      .mockRejectedValueOnce(Object.assign(new Error('Timeout'), { statusCode: 500 }));
    await expect(svc.sendToUser(7, { title: 'x' })).resolves.toBe(2);
    expect(repo.delete).toHaveBeenCalledTimes(1);
    expect(repo.delete).toHaveBeenCalledWith({ id: 9 });
  });
});
