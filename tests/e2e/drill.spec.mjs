import { test, expect, Q, contentServer, answer, drill, streak, seenCount } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC' });

test('daily drill: all questions, done screen, XP and streak', async ({ page }) => {
  await contentServer().install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toHaveText('Daily Data Drill');
  expect(await streak(page)).toBe(0);
  const seen = await drill(page, true);
  expect(seen.map(q => q.id).sort()).toEqual(['a1', 'm1', 'o1']);
  await expect(page.locator('.done .big')).toHaveText('3/3');
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(1);
  await expect(page.locator('.lvl small')).toContainText(/^[1-9]\d* XP/);
  expect(await seenCount(page)).toBe('3/3');
});

test('every format renders, grades wrong and right answers, shows explanation and source', async ({ page }) => {
  await contentServer().install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 3; i++) {
    const q = await answer(page, false);
    await expect(page.locator('.fb.bad strong')).toHaveText('Not quite');
    await expect(page.locator('.fb p:not(.look)')).toContainText(q.x);
    const link = page.locator('.fb a');
    await expect(link).toHaveAttribute('href', q.source_url);
    await expect(link).toContainText(q.source_title);
    if (q.format === 'ord') await expect(page.locator('.fb ol li')).toHaveText(q.it); // shows the correct order
    if (q.format === 'mat') await expect(page.locator('.mrow .fix')).not.toHaveCount(0);
    await page.locator('button[data-act=next]').click();
  }
  await expect(page.locator('.done .big')).toHaveText('0/3');
  await page.locator('[data-act=retry]').click(); // retry the missed ones
  for (let i = 0; i < 3; i++) {
    await answer(page, true);
    await expect(page.locator('.fb.ok strong')).toHaveText('Correct');
    await page.locator('button[data-act=next]').click();
  }
  await expect(page.locator('.done .big')).toHaveText('3/3');
});

test('check is disabled until an answer is complete', async ({ page }) => {
  await contentServer(['o1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await expect(page.locator('button[data-act=check]').last()).toBeDisabled();
  await page.locator('button[data-act=pick]').first().click();
  await expect(page.locator('button[data-act=check]').last()).toBeDisabled();
});
