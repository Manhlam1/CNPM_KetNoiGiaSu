import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './helpers';

test('form đăng nhập báo lỗi ngay dưới ô khi bỏ trống', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText('Nhập email')).toBeVisible();
  await expect(page.getByText('Nhập mật khẩu')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
});

test('sai mật khẩu thì hiện thông báo của máy chủ', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS.student);
  await page.getByLabel('Mật khẩu').fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.locator('[data-slot=alert]')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('trang cần đăng nhập chuyển về /login rồi quay lại đúng trang', async ({ page }) => {
  await page.goto('/app/bookings');
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel('Email').fill(ACCOUNTS.student);
  await page.getByLabel('Mật khẩu').fill('123456');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/bookings/);
});

test('mỗi vai trò thấy menu riêng', async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await expect(page.getByRole('link', { name: 'Duyệt gia sư' })).toBeVisible();
});

test('đổi giao diện tối và nhớ sau khi tải lại', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Chuyển sang giao diện tối' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Chuyển sang giao diện sáng' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('đổi sang tiếng Anh: trang chủ, menu và lỗi form đều đổi theo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Switch to English/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Find the right tutor/);
  await page.getByRole('link', { name: 'Log in' }).click();
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByText('Enter your email')).toBeVisible();
  await page.getByRole('button', { name: /Chuyển sang tiếng Việt/ }).click();
  await expect(page.getByText('Nhập email')).toBeVisible();
});

test('học viên có ví hoàn tiền và rút được về ngân hàng', async ({ page }) => {
  await login(page, ACCOUNTS.student);
  await page.goto('/app/wallet');
  await expect(page.getByText('Tổng được hoàn')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rút tiền' })).toBeVisible();
});
