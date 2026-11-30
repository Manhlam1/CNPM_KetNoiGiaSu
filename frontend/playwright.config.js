// Kiểm thử đầu-cuối (e2e) chạy trên trình duyệt thật với backend + MySQL thật.
// Chuẩn bị: backend chạy ở :9090 với DEMO_MODE=true và dữ liệu mẫu (npm run seed).
// Chạy: npm run e2e   (tự bật vite ở :5173 nếu chưa chạy)
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // các kịch bản dùng chung DB và đồng hồ demo nên chạy tuần tự
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
