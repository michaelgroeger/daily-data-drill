import { test, expect, Q, contentServer, answer } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const stored = page => page.evaluate(() => JSON.parse(localStorage['lakedrill.v1']));
const seed = (page, state) => page.addInitScript(s => {
  if (!sessionStorage.getItem('seeded')) { localStorage.setItem('lakedrill.v1', s); sessionStorage.setItem('seeded', '1'); }
}, JSON.stringify({ schemaVersion: 2, rev: 5, cards: {}, xp: 0, best: 0, days: {}, daily: null, since: '2026-12-01', lastBackup: null, streak: 0, last: null, ...state }));
const open = async (page, ids = ['m1', 'o1', 'a1']) => {
  await page.clock.install({ time: new Date('2026-12-10T09:00:00Z') });
  await contentServer(ids).install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toBeVisible();
};
const quick = page => page.locator('[data-act=quick]').first().click();
const wrong = async (page, conf) => {
  await page.locator('button[data-act=sel]', { hasText: Q.m1.o[1] }).click();
  await page.locator(`button[data-act=check][data-conf=${conf}]`).click();
};
const right = async (page, conf) => {
  await page.locator('button[data-act=sel]', { hasText: Q.m1.o[0] }).click();
  await page.locator(`button[data-act=check][data-conf=${conf}]`).click();
};

test('two check buttons record confidence; sure and right earns a bonus', async ({ page }) => {
  await open(page, ['m1']);
  await quick(page);
  await expect(page.locator('button[data-act=check]')).toHaveCount(2);
  await expect(page.locator('button[data-conf=sure]')).toBeDisabled();
  await right(page, 'sure');
  await expect(page.locator('.fb .xp')).toHaveText('+13 XP'); // 10 for a level-1 card + 3
  expect((await stored(page)).cal).toEqual([1]);
});

test('wrong but sure is highlighted without blame; wrong and unsure is not', async ({ page }) => {
  await open(page, ['m1']);
  await quick(page);
  await wrong(page, 'sure');
  await expect(page.locator('.fb.surewrong .look')).toContainText('worth a second look');
  expect((await stored(page)).cal).toEqual([0]);
  await page.locator('[data-act=next]').click();
  await page.locator('[data-act=home]').click();
  await quick(page);
  await wrong(page, 'unsure');
  await expect(page.locator('.fb.bad')).toBeVisible();
  await expect(page.locator('.fb.surewrong')).toHaveCount(0);
  expect((await stored(page)).cal).toEqual([0]); // unsure answers do not count towards calibration
});

test('a miss comes back first the next day with double XP, then is cleared', async ({ page }) => {
  await open(page);
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 3; i++) {
    const text = await page.locator('.qc h3').innerText();
    await answer(page, text.trim() !== Q.m1.q); // miss only m1
    await page.locator('[data-act=next]').click();
  }
  expect((await stored(page)).cards.m1.miss).toBe('2026-12-10');
  await page.clock.setSystemTime(new Date('2026-12-11T09:00:00Z'));
  await page.reload();
  await page.locator('[data-act=daily]').first().click();
  await expect(page.locator('.qc h3')).toHaveText(Q.m1.q);
  await expect(page.locator('.chip.back')).toHaveText('Comeback · double XP');
  await right(page, 'unsure');
  await expect(page.locator('.fb .xp')).toHaveText('+20 XP');
  expect((await stored(page)).cards.m1.miss).toBeUndefined();
});

test('a retry on the same day does not clear the comeback', async ({ page }) => {
  await open(page, ['m1']);
  await quick(page);
  await wrong(page, 'unsure');
  await page.locator('[data-act=next]').click();
  await page.locator('[data-act=retry]').click();
  await expect(page.locator('.chip.back')).toHaveCount(0);
  await right(page, 'unsure');
  expect((await stored(page)).cards.m1.miss).toBe('2026-12-10');
});

test('a note after a miss is saved and offered, collapsed, next time', async ({ page }) => {
  await open(page, ['m1']);
  await quick(page);
  await wrong(page, 'unsure');
  const note = page.locator('#note');
  await note.fill('I mixed it up with <b>the other</b> one');
  await note.press('Enter'); // must not jump to the next screen
  await expect(page.locator('.fb')).toBeVisible();
  await page.locator('[data-act=next]').click();
  await page.locator('[data-act=home]').click();
  await quick(page);
  await expect(page.locator('.mynote p')).toBeHidden(); // collapsed so it does not give the answer away
  await page.locator('.mynote summary').click();
  await expect(page.locator('.mynote p')).toHaveText('I mixed it up with <b>the other</b> one'); // shown as text, not HTML
});

test('keyboard Enter still checks; the setting restores a single Check button', async ({ page }) => {
  await open(page, ['m1']);
  await quick(page);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.fb')).toBeVisible();
  expect((await stored(page)).cal).toEqual([]);
  await page.locator('[data-act=quit]').click();
  await page.locator('[data-act=settings]').click();
  await page.locator('#pConf').uncheck();
  await page.keyboard.press('Escape');
  await quick(page);
  await expect(page.locator('button[data-act=check]')).toHaveText('Check');
});

test('calibration appears on the home screen after ten sure answers', async ({ page }) => {
  await seed(page, { cal: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0] });
  await open(page);
  await expect(page.locator('.bestline', { hasText: 'sure' })).toContainText('right 80 % of the time (last 10)');
});

test('360 px: confidence buttons, highlighted feedback and note field fit', async ({ page }) => {
  await open(page, ['m1']);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await quick(page);
  expect(await over()).toBeLessThanOrEqual(0);
  await wrong(page, 'sure');
  await page.locator('#note').fill('x'.repeat(200));
  expect(await over()).toBeLessThanOrEqual(0);
});
