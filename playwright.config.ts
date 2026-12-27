import { defineConfig, devices } from '@playwright/test';

// Set PORT when another process already uses this one.
const PORT = Number(process.env.PORT ?? 47813);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /layout|accessibility/ },
  ],
  webServer: {
    // --ignore-lock keeps the server in the foreground, so Playwright can stop it.
    command: `npm run preview -- --port ${PORT} --host 127.0.0.1 --ignore-lock`,
    url: `http://127.0.0.1:${PORT}/istanbul`,
    reuseExistingServer: false,
  },
});
