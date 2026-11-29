import { expect } from '@playwright/test';

export const API = process.env.E2E_API_URL || 'http://localhost:9090/api';
export const PASSWORD = '123456';
export const ACCOUNTS = {
  student: 'hocvien@tutorhub.vn',
  tutor: 'giasu@tutorhub.vn',
  admin: 'admin@tutorhub.vn',
};

/** Đăng nhập qua giao diện */
export async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/app/);
}

/** Lấy token qua API (dùng cho bước tua thời gian, không cần thao tác giao diện) */
export async function apiToken(request, email) {
  const res = await request.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return (body.data ?? body).token;
}

export async function api(request, token, method, path, data) {
  const res = await request.fetch(`${API}${path}`, { method, data, headers: { authorization: `Bearer ${token}` } });
  expect(res.ok(), `${method} ${path} -> ${res.status()}`).toBeTruthy();
  const body = await res.json();
  return body.data ?? body;
}

/** Đọc số tiền dạng "1.234.000đ" thành số */
export const parseMoney = (s) => Number(String(s).replace(/[^\d-]/g, ''));
