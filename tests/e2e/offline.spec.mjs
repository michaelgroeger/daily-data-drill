import fs from 'node:fs';
import { test, expect } from './helpers.mjs';

// Real service worker and real content here (no mocking), so this checks the shipped offline path.
test.use({ timezoneId: 'UTC' });
const total = JSON.parse(fs.readFileSync('content/manifest.json', 'utf8')).files.reduce((n, f) => n + f.count, 0);

test('first visit online, then the app and its content work offline', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.foot')).toContainText(`${total} questions`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.hero h1')).toHaveText('Lakehouse Daily');
  await expect(page.locator('.foot')).toContainText(`${total} questions`);
  await page.locator('[data-act=daily]').first().click();
  await expect(page.locator('.qc h3')).toBeVisible();
  await expect(page.locator('button[data-act=sel], button[data-act=pick], select[data-act=mat]').first()).toBeVisible();
  await page.locator('[data-act=quit]').click();
  await expect(page.locator('.hero h1')).toBeVisible();
});

test('the app shows its version', async ({ page }) => {
  await page.goto('/');
  const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  await expect(page.locator('.foot b')).toContainText(`v${version} · build `);
});
