// Hộp thư demo không lộ mã OTP cho người lạ (README mục 14, phần 7)
import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './helpers';

test('người lạ mở hộp thư demo không thấy thư nào', async ({ page }) => {
  await page.goto('/dev/mailbox');
  await expect(page.getByText('Hãy đăng nhập, hoặc mở hộp thư từ trang nhập mã sau khi đăng ký')).toBeVisible();
  await expect(page.locator('li')).toHaveCount(0);
});

test('đăng ký xong: hộp thư chỉ hiện mã OTP của email vừa đăng ký, nhập mã là vào được', async ({ page }) => {
  const email = `e2e-${Date.now()}@test.vn`;
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill('Học viên E2E');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456');
  await page.getByLabel('Nhập lại mật khẩu').fill('123456');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL(/\/verify-otp/);

  await page.goto('/dev/mailbox');
  await expect(page.getByTestId('mailbox-scope')).toContainText(email);
  const items = page.locator('li');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText(`Gửi tới ${email}`);
  const code = ((await items.first().textContent()) || '').match(/\b\d{6}\b/)?.[0];
  expect(code).toBeTruthy();

  await page.goto(`/verify-otp?email=${encodeURIComponent(email)}`);
  await page.getByLabel('Mã OTP').fill(/** @type {string} */ (code));
  await page.getByRole('button', { name: /Xác thực/ }).click();
  await expect(page).toHaveURL(/\/app/);
});

test('admin thấy toàn bộ hộp thư', async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await page.goto('/dev/mailbox');
  await expect(page.getByTestId('mailbox-scope')).toContainText('quản trị viên');
});
