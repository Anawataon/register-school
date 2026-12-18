import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:8080',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: /api\.spec\.js/ },
    { name: 'chromium', testMatch: /frontend\.spec\.js/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', testMatch: /frontend\.spec\.js/, use: { ...devices['Pixel 7'] } },
  ],
});
