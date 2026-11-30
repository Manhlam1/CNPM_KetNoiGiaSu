/**
 * Integration test cho các lớp bảo mật (30/11/2026):
 *  - Giới hạn số lần đăng nhập (429 TOO_MANY_REQUESTS), tính theo IP + email
 *  - Header bảo mật từ helmet
 *  - Đổi mật khẩu: token cũ hết hiệu lực, token mới vẫn dùng được
 *  - Upload file giả mạo ảnh bị từ chối
 */
process.env.RATE_LIMIT_ENABLED = 'true';
process.env.RATE_LIMIT_AUTH_PER_MINUTE = '3';
process.env.RATE_LIMIT_GLOBAL_PER_MINUTE = '1000';

import sharp from 'sharp';
import { Role } from '../src/common/enums';
import { createApp, createUser, Ctx, login } from './helpers';

let ctx: Ctx;

beforeAll(async () => {
  ctx = await createApp();
});

afterAll(async () => {
  await ctx?.app.close();
});

it('đăng nhập sai quá 3 lần/phút với cùng email thì bị chặn 429; email khác không bị ảnh hưởng', async () => {
  const u = await createUser(ctx, Role.STUDENT);
  for (let i = 0; i < 3; i++) {
    await ctx.http().post('/api/auth/login').send({ email: u.email, password: 'sai-mat-khau' }).expect(401);
  }
  const blocked = await ctx.http().post('/api/auth/login').send({ email: u.email, password: '123456' }).expect(429);
  expect(blocked.body.errorCode).toBe('TOO_MANY_REQUESTS');
  expect(blocked.body.message).toMatch(/thử lại sau \d+ giây/);

  const other = await createUser(ctx, Role.STUDENT);
  await ctx.http().post('/api/auth/login').send({ email: other.email, password: '123456' }).expect(200);
});

it('trả header bảo mật của helmet, không lộ X-Powered-By', async () => {
  const res = await ctx.http().get('/api/policies').expect(200);
  expect(res.headers['x-content-type-options']).toBe('nosniff');
  expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(res.headers['x-powered-by']).toBeUndefined();
});

it('đổi mật khẩu: token cũ bị thu hồi, token mới trả về vẫn dùng được', async () => {
  const u = await createUser(ctx, Role.STUDENT);
  const oldToken = await login(ctx, u.email);
  const res = await ctx
    .http()
    .put('/api/me/password')
    .set('Authorization', `Bearer ${oldToken}`)
    .send({ oldPassword: '123456', newPassword: 'matkhaumoi1' })
    .expect(200);
  const newToken = res.body.data.token;
  expect(newToken).toBeTruthy();

  const revoked = await ctx.http().get('/api/me').set('Authorization', `Bearer ${oldToken}`).expect(401);
  expect(revoked.body.errorCode).toBe('TOKEN_REVOKED');
  await ctx.http().get('/api/me').set('Authorization', `Bearer ${newToken}`).expect(200);
});

it('upload ảnh đại diện giả (HTML đổi đuôi .jpg) bị từ chối; ảnh thật thì nhận', async () => {
  const u = await createUser(ctx, Role.STUDENT);
  const token = await login(ctx, u.email);
  const bad = await ctx
    .http()
    .post('/api/me/avatar')
    .set('Authorization', `Bearer ${token}`)
    .attach('file', Buffer.from('<html><script>alert(1)</script></html>'), { filename: 'avatar.jpg', contentType: 'image/jpeg' })
    .expect(400);
  expect(bad.body.errorCode).toBe('INVALID_FILE');

  const png = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#d2402b' } }).png().toBuffer();
  const ok = await ctx
    .http()
    .post('/api/me/avatar')
    .set('Authorization', `Bearer ${token}`)
    .attach('file', png, { filename: 'a.png', contentType: 'image/png' })
    .expect(201);
  expect(ok.body.data.avatarUrl).toMatch(/\.webp$/);
});
