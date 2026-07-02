import { defineConfig } from '@playwright/test';

// E2E smoke: chạy trên bản build production (vite preview).
// API DMS không có ở môi trường test → các tab hiển thị empty state; test chỉ
// khẳng định shell render + điều hướng 9 tab không crash (không phụ thuộc backend).
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'npm run local',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
