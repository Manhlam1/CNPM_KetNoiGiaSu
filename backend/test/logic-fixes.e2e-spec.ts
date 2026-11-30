/**
 * Các lỗi nghiệp vụ sửa ngày 2026-11-30 (README mục 14, phần 6):
 *  - học viên không giữ quá N buổi chưa thanh toán, không đặt 2 buổi trùng giờ
 *  - khóa gia sư -> buổi sắp tới được hoàn 100%, buổi chưa trả tiền bị hủy
 *  - học viên rút được tiền được hoàn
 *  - lần thanh toán bỏ dở chuyển EXPIRED nhưng vẫn nhận tiền tới muộn (rồi tự hoàn)
 *  - thống kê trạng thái lọc đúng cả học viên lẫn gia sư
 */
import { BookingStatus, PaymentStatus, Role } from '../src/common/enums';
import { BookingsService } from '../src/modules/m3-booking/bookings.service';
import { Payment } from '../src/modules/m4-payment/entities/payment.entity';
import { WalletService } from '../src/modules/m4-payment/wallet.service';
import { approvedTutor, auth, createApp, createUser, Ctx, login, student } from './helpers';

let ctx: Ctx;
let wallets: WalletService;

beforeAll(async () => {
  ctx = await createApp();
  wallets = ctx.app.get(WalletService);
});

afterAll(async () => {
  await ctx?.app.close();
});

afterEach(async () => {
  expect((await wallets.checkInvariants()).ok).toBe(true);
});

const book = (token: string, slotId: number) => ctx.http().post('/api/bookings').set(auth(token)).send({ slotId });

async function bookAndPay(token: string, slotId: number) {
  const b = await book(token, slotId).expect(201);
  const pay = await ctx.http().post(`/api/payments/bookings/${b.body.data.id}`).set(auth(token)).send({}).expect(201);
  await ctx.http().post(`/api/payments/mock/${pay.body.data.txnRef}/complete`).set(auth(token)).send({ success: true }).expect(200);
  return b.body.data.id as number;
}

const detail = async (token: string, id: number) => (await ctx.http().get(`/api/bookings/${id}`).set(auth(token)).expect(200)).body.data;

describe('Giới hạn đặt lịch của học viên', () => {
  it('giữ tối đa 3 buổi chưa thanh toán; buổi thứ 4 bị chặn, hủy bớt thì đặt tiếp được', async () => {
    const st = await student(ctx);
    const tutors = [];
    for (let i = 0; i < 4; i++) tutors.push(await approvedTutor(ctx, { inDays: 3 + i }));
    const held = [];
    for (let i = 0; i < 3; i++) held.push((await book(st.token, tutors[i].slotId).expect(201)).body.data.id);
    const r = await book(st.token, tutors[3].slotId).expect(400);
    expect(r.body.errorCode).toBe('TOO_MANY_HOLDS');
    await ctx.http().post(`/api/bookings/${held[0]}/cancel`).set(auth(st.token)).send({}).expect(200);
    await book(st.token, tutors[3].slotId).expect(201);
  });

  it('không đặt được 2 buổi trùng giờ với 2 gia sư khác nhau', async () => {
    const st = await student(ctx);
    const a = await approvedTutor(ctx, { inDays: 8 });
    const b = await approvedTutor(ctx, { inDays: 8, startTime: '20:00', endTime: '22:00' });
    await bookAndPay(st.token, a.slotId);
    const r = await book(st.token, b.slotId).expect(409);
    expect(r.body.errorCode).toBe('STUDENT_TIME_CLASH');
    // Học viên khác vẫn đặt bình thường
    const other = await student(ctx);
    await book(other.token, b.slotId).expect(201);
  });
});

describe('Admin khóa tài khoản', () => {
  it('khóa gia sư: buổi đã trả tiền sắp tới được hoàn 100% vào ví học viên', async () => {
    const admin = await createUser(ctx, Role.ADMIN, 'Admin');
    const adminToken = await login(ctx, admin.email);
    const tutor = await approvedTutor(ctx, { inDays: 9 });
    const st = await student(ctx);
    const paidId = await bookAndPay(st.token, tutor.slotId);

    await ctx.http().patch(`/api/admin/users/${tutor.user.id}/lock`).set(auth(adminToken)).expect(200);

    const b = await detail(st.token, paidId);
    expect(b.status).toBe(BookingStatus.CANCELLED);
    expect(b.refundAmount).toBe(400_000);
    const sw = (await ctx.http().get('/api/wallets/me').set(auth(st.token)).expect(200)).body.data;
    expect(sw.balance).toBe(400_000);
  });

  it('khóa học viên: các buổi đang giữ chỗ được nhả slot', async () => {
    const admin = await createUser(ctx, Role.ADMIN, 'Admin');
    const adminToken = await login(ctx, admin.email);
    const tutor = await approvedTutor(ctx, { inDays: 10 });
    const st = await student(ctx);
    const id = (await book(st.token, tutor.slotId).expect(201)).body.data.id;
    await ctx.http().patch(`/api/admin/users/${st.user.id}/lock`).set(auth(adminToken)).expect(200);
    const b = await ctx.http().get(`/api/bookings/${id}`).set(auth(tutor.token)).expect(200);
    expect(b.body.data.status).toBe(BookingStatus.CANCELLED);
    const slots = await ctx.http().get(`/api/tutors/${tutor.profile.id}/slots`).expect(200);
    expect(slots.body.data.some((s: any) => s.id === tutor.slotId)).toBe(true);
  });
});

describe('Ví học viên', () => {
  it('tiền được hoàn rút về ngân hàng được', async () => {
    const tutor = await approvedTutor(ctx, { inDays: 11 });
    const st = await student(ctx);
    const id = await bookAndPay(st.token, tutor.slotId);
    await ctx.http().post(`/api/bookings/${id}/cancel`).set(auth(st.token)).send({}).expect(200); // trước 24h -> hoàn 100%
    await ctx
      .http()
      .post('/api/withdrawals')
      .set(auth(st.token))
      .send({ amount: 300_000, bankName: 'VCB', bankAccount: '0123456789', accountHolder: 'NGUYEN VAN A' })
      .expect(201);
    const sw = (await ctx.http().get('/api/wallets/me').set(auth(st.token)).expect(200)).body.data;
    expect(sw.balance).toBe(100_000);
    expect(sw.pendingWithdrawal).toBe(300_000);
    const mine = await ctx.http().get('/api/withdrawals/me').set(auth(st.token)).expect(200);
    expect(mine.body.data.items).toHaveLength(1);
  });
});

describe('Lần thanh toán bỏ dở', () => {
  it('bấm thanh toán 2 lần, trả bằng lần sau -> lần đầu EXPIRED; tiền lần đầu tới muộn vẫn được ghi nhận và tự hoàn', async () => {
    const tutor = await approvedTutor(ctx, { inDays: 12 });
    const st = await student(ctx);
    const id = (await book(st.token, tutor.slotId).expect(201)).body.data.id;
    const first = (await ctx.http().post(`/api/payments/bookings/${id}`).set(auth(st.token)).send({}).expect(201)).body.data;
    const second = (await ctx.http().post(`/api/payments/bookings/${id}`).set(auth(st.token)).send({}).expect(201)).body.data;
    await ctx.http().post(`/api/payments/mock/${second.txnRef}/complete`).set(auth(st.token)).send({ success: true }).expect(200);
    const p1 = await ctx.ds.getRepository(Payment).findOneByOrFail({ txnRef: first.txnRef });
    expect(p1.status).toBe(PaymentStatus.EXPIRED);
    const late = await ctx.http().post(`/api/payments/mock/${first.txnRef}/complete`).set(auth(st.token)).send({ success: true }).expect(200);
    expect(late.body.data.status).toBe('REFUNDED');
    expect((await detail(st.token, id)).status).toBe(BookingStatus.CONFIRMED);
  });
});

describe('Thống kê trạng thái', () => {
  it('lọc cả học viên lẫn gia sư thì giữ cả hai điều kiện', async () => {
    const tutor = await approvedTutor(ctx, { inDays: 13 });
    const st = await student(ctx);
    await book(st.token, tutor.slotId).expect(201);
    const svc = ctx.app.get(BookingsService);
    expect((await svc.statusCounts({ studentId: st.user.id, tutorUserId: tutor.user.id })).PENDING_PAYMENT).toBe(1);
    const stranger = await student(ctx);
    expect((await svc.statusCounts({ studentId: stranger.user.id, tutorUserId: tutor.user.id })).PENDING_PAYMENT).toBe(0);
  });
});
