import { test, expect, contentServer, drill, streak } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC' });

async function openAt(page, iso) {
  await page.clock.setSystemTime(new Date(iso));
  await page.reload();
  await expect(page.locator('.hero h1')).toBeVisible();
}

test('streak: consecutive days, across midnight, and a skipped day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T23:58:00Z') });
  await contentServer().install(page);
  await page.goto('/');
  await drill(page, true); // day 1, two minutes before midnight
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(1);

  await openAt(page, '2026-12-11T00:02:00Z'); // just after midnight: streak alive, daily drill available again
  expect(await streak(page)).toBe(1);
  await expect(page.locator('[data-act=daily]').first()).toContainText('Start daily drill');
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(2);

  await openAt(page, '2026-12-14T09:00:00Z'); // skipped 12th and 13th: streak shows 0
  expect(await streak(page)).toBe(0);
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(1);
  await expect(page.locator('.stat').nth(2).locator('b')).toHaveText('2'); // best streak is kept
});
