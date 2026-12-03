import { defineConfig, devices } from '@playwright/test';

// Locally you can reuse your installed Chrome: PW_CHANNEL=chrome npm run e2e
const channel = process.env.PW_CHANNEL || undefined;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', ...devices['Pixel 5'], channel, viewport: { width: 360, height: 740 } },
  webServer: { command: 'node scripts/serve.mjs 4173', url: 'http://127.0.0.1:4173/index.html', reuseExistingServer: !process.env.CI },
});
