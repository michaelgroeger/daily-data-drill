import fs from 'node:fs';
import { test, expect, contentServer, drill, seenCount, answer } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC' });

const state = page => page.evaluate(() => { const s = JSON.parse(localStorage['datadrill.v1']); return { cards: s.cards, xp: s.xp, streak: s.streak, best: s.best, last: s.last, days: s.days }; });

test('export, reset, import restores identical progress', async ({ page }) => {
  await contentServer().install(page);
  await page.goto('/');
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  const before = await state(page);
  expect(Object.keys(before.cards)).toHaveLength(3);

  await page.locator('[data-act=settings]').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act=dl]').click()]);
  const text = fs.readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(text)).toMatchObject({ schemaVersion: 2, app: 'daily-data-drill' });

  await page.locator('[data-act=reset]').click();
  await page.locator('[data-act=reset]').click();
  await expect(page.locator('.stat b').first()).toHaveText('0/3');
  expect((await state(page)).cards).toEqual({});

  await expect(page.locator('.sheet')).toBeVisible(); // the sheet stays open after a reset
  await page.locator('#imp').fill(text);
  await page.locator('[data-act=imp]').click();
  await expect(page.locator('#msg')).toContainText('Restored 3 cards');
  expect(await seenCount(page)).toBe('3/3');
  expect(await state(page)).toEqual(before);
});

test('a broken backup is rejected and nothing changes', async ({ page }) => {
  await contentServer().install(page);
  await page.goto('/');
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  const before = await state(page);
  await page.locator('[data-act=settings]').click();
  await page.locator('#imp').fill(JSON.stringify({ schemaVersion: 2, state: { cards: { m1: { b: 99, n: 1, ok: 1, due: 1 } }, xp: 1, streak: 0, best: 0, days: {} } }));
  await page.locator('[data-act=imp]').click();
  await expect(page.locator('#msg')).toContainText('damaged');
  expect(await state(page)).toEqual(before);
});

test('the open-book flag in the review log survives export and import', async ({ page }) => {
  await contentServer(['m1']).install(page);
  await page.context().route('https://example.org/**', r => r.fulfill({ contentType: 'text/html', body: 'ok' }));
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.locator('.qc .read a').click()]);
  await tab.close();
  await answer(page, true);
  await page.locator('button[data-act=next]').click();
  await page.locator('[data-act=home]').click();

  await page.locator('[data-act=settings]').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act=dl]').click()]);
  const text = fs.readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(text).log[0]).toMatchObject({ id: 'm1', peek: 1 });

  await page.locator('[data-act=reset]').click();
  await page.locator('[data-act=reset]').click();
  await expect(page.locator('.stat b').first()).toHaveText('0/1'); // wait for the reset to finish
  await page.locator('#imp').fill(text);
  await page.locator('[data-act=imp]').click();
  await expect(page.locator('#msg')).toContainText('Restored 1 cards and 1 reviews');
  const log = await page.evaluate(() => new Promise(res => { const r = indexedDB.open('datadrill'); r.onsuccess = () => { const g = r.result.transaction('log').objectStore('log').getAll(); g.onsuccess = () => res(g.result); }; }));
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ id: 'm1', ok: 1, peek: 1 });
});
