import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.CIRN_LIVE_BASE_URL ?? 'https://cirn.iliadis.net',
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
    channel: 'chrome'
  },
  projects: [{ name: 'chromium-live', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }]
});
