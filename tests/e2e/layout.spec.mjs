import { test, expect, contentServer, answer } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const noHScroll = async (page, where) => {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, `horizontal scroll on ${where}`).toBeLessThanOrEqual(cw);
};

test('360 px: no horizontal scroll on any screen', async ({ page }) => {
  await contentServer().install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toBeVisible();
  await noHScroll(page, 'home');
  await page.locator('details.dom summary').first().click();
  await noHScroll(page, 'home with subject list');
  await page.locator('[data-act=settings]').click();
  await noHScroll(page, 'settings sheet');
  await page.locator('.sheet [data-act=close]').click();
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 3; i++) {
    await noHScroll(page, `question ${i + 1}`);
    await answer(page, i % 2 === 0);
    await noHScroll(page, `feedback ${i + 1}`);
    await page.locator('button[data-act=next]').click();
  }
  await noHScroll(page, 'done screen');
});
