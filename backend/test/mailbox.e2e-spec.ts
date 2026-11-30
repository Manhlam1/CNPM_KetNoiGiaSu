/**
 * Hộp thư demo (/api/dev/mails) không được lộ mã OTP / mã đặt lại mật khẩu cho người lạ.
 * README mục 14, phần 7.
 */
import { JwtService } from '@nestjs/jwt';
import { Role } from '../src/common/enums';
import { auth, createApp, createUser, Ctx, login, student } from './helpers';

let ctx: Ctx;

beforeAll(async () => {
  ctx = await createApp();
});

afterAll(async () => {
  await ctx?.app.close();
});

const mails = (q: Record<string, string> = {}, token?: string) => {
  const r = ctx.http().get('/api/dev/mails').query(q);
  return token ? r.set(auth(token)) : r;
};

async function register(email: string) {
  const r = await ctx.http().post('/api/auth/register').send({ email, password: '123456', fullName: 'Người mới', role: 'STUDENT' }).expect(201);
  return r.body.data.mailboxTicket as string;
}

describe('Hộp thư demo', () => {
  it('chưa đăng nhập, không có vé: không xem được gì', async () => {
    const r = await mails().expect(401);
    expect(r.body.errorCode).toBe('MAILBOX_TICKET_REQUIRED');
    await mails({ ticket: 'abc.def.ghi' }).expect(401);
  });

  it('người vừa đăng ký: vé chỉ mở đúng mã OTP đăng ký của email mình, xác thực được', async () => {
    const a = `hopthu-a-${Date.now()}@test.vn`;
    const b = `hopthu-b-${Date.now()}@test.vn`;
    const ticketA = await register(a);
    await register(b);
    expect(ticketA).toBeTruthy();
    const r = await mails({ ticket: ticketA }).expect(200);
    expect(r.body.data.scope).toBe('TICKET');
    expect(r.body.data.items).toHaveLength(1);
    expect(r.body.data.items.every((m: any) => m.to === a && m.purpose === 'REGISTER')).toBe(true);
    const code = r.body.data.items[0].body.match(/\d{6}/)[0];
    await ctx.http().post('/api/auth/verify-otp').send({ email: a, code }).expect(200);
  });

  it('không ai chưa đăng nhập xem được mã đặt lại mật khẩu (kể cả có vé của chính email đó)', async () => {
    const admin = await createUser(ctx, Role.ADMIN, 'Admin');
    await ctx.http().post('/api/auth/forgot-password').send({ email: admin.email }).expect(200);
    // Vé không phát cho quên mật khẩu
    const f = await ctx.http().post('/api/auth/forgot-password').send({ email: `x${Date.now()}@test.vn` }).expect(200);
    expect(f.body.data.mailboxTicket).toBeUndefined();
    // Tự ký vé cho email admin bằng khóa đăng nhập (đoán sai khóa) -> bị từ chối
    const forged = ctx.app.get(JwtService).sign({ purpose: 'mailbox', email: admin.email });
    await mails({ ticket: forged }).expect(401);
    // Vé thật của một email khác không mở được thư của admin
    const ticket = await register(`hopthu-c-${Date.now()}@test.vn`);
    const r = await mails({ ticket }).expect(200);
    expect(r.body.data.items.some((m: any) => m.to === admin.email)).toBe(false);
  });

  it('vé không dùng được như token đăng nhập', async () => {
    const ticket = await register(`hopthu-d-${Date.now()}@test.vn`);
    await ctx.http().get('/api/auth/me').set(auth(ticket)).expect(401);
  });

  it('người đã đăng nhập chỉ thấy thư của mình; admin thấy tất cả', async () => {
    const st = await student(ctx);
    await ctx.http().post('/api/auth/forgot-password').send({ email: st.user.email }).expect(200);
    const own = await mails({}, st.token).expect(200);
    expect(own.body.data.scope).toBe('OWN');
    expect(own.body.data.items.length).toBeGreaterThan(0);
    expect(own.body.data.items.every((m: any) => m.to === st.user.email)).toBe(true);

    const admin = await createUser(ctx, Role.ADMIN, 'Admin');
    const all = await mails({}, await login(ctx, admin.email)).expect(200);
    expect(all.body.data.scope).toBe('ALL');
    expect(all.body.data.items.some((m: any) => m.to === st.user.email && m.purpose === 'RESET_PASSWORD')).toBe(true);
  });

  it('tắt chế độ demo: hộp thư đóng, thư không được lưu, đăng ký không trả vé', async () => {
    process.env.DEMO_MODE = 'false';
    try {
      const email = `hopthu-off-${Date.now()}@test.vn`;
      const r = await ctx.http().post('/api/auth/register').send({ email, password: '123456', fullName: 'Người mới', role: 'STUDENT' }).expect(201);
      expect(r.body.data.mailboxTicket).toBeUndefined();
      const admin = await createUser(ctx, Role.ADMIN, 'Admin');
      const res = await mails({}, await login(ctx, admin.email)).expect(403);
      expect(res.body.errorCode).toBe('MAILBOX_DISABLED');
      const rows = await ctx.ds.query('SELECT COUNT(*) n FROM dev_mails WHERE toEmail = ?', [email]);
      expect(Number(rows[0].n)).toBe(0);
    } finally {
      process.env.DEMO_MODE = 'true';
    }
  });
});
