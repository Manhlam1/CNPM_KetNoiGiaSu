// Kịch bản demo chính trong README mục 4: tìm gia sư -> đặt buổi -> thanh toán -> tua giờ
// -> học viên xác nhận + đánh giá -> gia sư nhận tiền -> admin thấy sổ sách khớp.
import { expect, test } from '@playwright/test';
import { ACCOUNTS, api, apiToken, login, parseMoney } from './helpers';

test.describe.configure({ mode: 'serial' });

let bookingId;
let balanceBefore;
let tutorProfileId;

test.afterAll(async ({ request }) => {
  const admin = await apiToken(request, ACCOUNTS.admin);
  await api(request, admin, 'POST', '/admin/demo/reset-clock');
});

test('gia sư: ghi lại số dư ví trước khi dạy', async ({ request }) => {
  const tutor = await apiToken(request, ACCOUNTS.tutor);
  balanceBefore = (await api(request, tutor, 'GET', '/wallets/me')).balance;
  tutorProfileId = (await api(request, tutor, 'GET', '/tutor-profile')).id;
  expect(typeof balanceBefore).toBe('number');
});

test('học viên tìm gia sư, giữ chỗ và thanh toán', async ({ page }) => {
  await login(page, ACCOUNTS.student);
  await page.goto('/tutors');
  await expect(page.locator('a[href^="/tutors/"]').first()).toBeVisible();
  // Mở đúng hồ sơ của tài khoản gia sư mẫu để bước sau kiểm tra được ví của gia sư này
  await page.goto(`/tutors/${tutorProfileId}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.getByRole('tab', { name: 'Lịch trống' }).click();
  // Chọn khung giờ trống đầu tiên; tuần này hết chỗ thì sang tuần sau
  const slot = page.locator('button[aria-pressed]:not([disabled])');
  for (let i = 0; i < 4 && (await slot.count()) === 0; i++) await page.getByRole('button', { name: 'Tuần sau' }).click();
  await slot.first().click();
  await page.getByLabel('Môn học').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Giữ chỗ và thanh toán' }).click();

  await expect(page).toHaveURL(/\/payment\//);
  await page.getByRole('button', { name: 'Thanh toán thành công' }).click();
  await expect(page).toHaveURL(/bookingId=(\d+)/);
  bookingId = Number(new URL(page.url()).searchParams.get('bookingId'));
  // Trang kết quả đọc trạng thái thật từ backend
  await expect(page.getByRole('heading', { name: 'Thanh toán thành công' })).toBeVisible();
  await page.goto(`/payment/result?bookingId=${bookingId}&status=failed`);
  await expect(page.getByRole('heading', { name: 'Thanh toán thành công' })).toBeVisible();

  await page.goto(`/app/bookings/${bookingId}`);
  await expect(page.getByText('Đã thanh toán').first()).toBeVisible();
});

test('admin tua thời gian qua giờ kết thúc buổi học', async ({ request }) => {
  const student = await apiToken(request, ACCOUNTS.student);
  const admin = await apiToken(request, ACCOUNTS.admin);
  const b = await api(request, student, 'GET', `/bookings/${bookingId}`);
  const clock = await api(request, admin, 'GET', '/admin/demo/clock');
  const now = new Date(clock.now ?? clock.serverNow ?? Date.now()).getTime();
  const hours = Math.ceil((new Date(b.endAt).getTime() - now) / 3_600_000) + 1;
  await api(request, admin, 'POST', '/admin/demo/time-travel', { hours });
  const after = await api(request, student, 'GET', `/bookings/${bookingId}`);
  expect(after.status).toBe('AWAITING_CONFIRMATION');
});

test('học viên xác nhận hoàn tất và chấm điểm', async ({ page }) => {
  await login(page, ACCOUNTS.student);
  await page.goto(`/app/bookings/${bookingId}`);
  await page.getByRole('button', { name: 'Xác nhận hoàn tất' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Xác nhận/ })
    .last()
    .click();
  await expect(page.getByText('Hoàn tất').first()).toBeVisible();

  await page.getByRole('radio', { name: '5' }).click();
  await page.getByLabel('Nhận xét').fill('Cô giảng dễ hiểu, kiểm thử tự động.');
  await page.getByRole('button', { name: 'Gửi đánh giá' }).click();
  await expect(page.getByText('Đánh giá của bạn')).toBeVisible();
});

test('gia sư thấy số dư ví tăng', async ({ page }) => {
  await login(page, ACCOUNTS.tutor);
  await page.goto('/app/wallet');
  const stat = page.getByText('Số dư rút được').locator('..');
  await expect.poll(async () => parseMoney(await stat.textContent())).toBeGreaterThan(balanceBefore);
});

test('admin: sổ sách dòng tiền vẫn khớp', async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await page.goto('/app/admin/finance');
  await expect(page.getByText(/^Sổ sách khớp/)).toBeVisible();
});
