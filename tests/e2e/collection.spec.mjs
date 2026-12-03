import { test, expect, Q, contentServer, answer, drill, streak } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const stored = page => page.evaluate(() => JSON.parse(localStorage['datadrill.v1']));
const seed = (page, state) => page.addInitScript(s => {
  if (!sessionStorage.getItem('seeded')) { localStorage.setItem('datadrill.v1', s); sessionStorage.setItem('seeded', '1'); }
}, JSON.stringify({ schemaVersion: 2, rev: 5, cards: {}, xp: 0, best: 0, days: {}, daily: null, since: '2026-12-01', lastBackup: null, streak: 0, last: null, ...state }));
const ids = ['m1', 'o1', 'a1', 't1', 'r1', 'n1'];
const open = async (page, list = ids, at = '2026-12-10T09:00:00Z') => {
  await page.clock.install({ time: new Date(at) });
  await contentServer(list).install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toBeVisible();
};
const home = page => page.locator('[data-act=home]').click();

test('achievements unlock from learning behaviour and are listed with dates', async ({ page }) => {
  await open(page, ['t1', 'r1', 'm1']);
  await drill(page, true);
  const s = await stored(page);
  expect(Object.keys(s.ach)).toEqual(expect.arrayContaining(['recall', 'typed', 'perfect', 'units']));
  await home(page);
  await page.locator('[data-act=settings]').click();
  await expect(page.locator('.achs li')).toHaveCount(19);
  await expect(page.locator('.achs li.got b').first()).toContainText('★');
  await expect(page.locator('.achs li.got small').first()).toHaveText('2026-12-10');
});

test('the achievement notice never blocks the buttons and is not repeated', async ({ page }) => {
  await open(page, ['t1']);
  await page.locator('[data-act=quick]').click();
  await answer(page, true);
  await expect(page.locator('#achtoast')).toContainText('chievement');
  await page.locator('[data-act=next]').click(); // clickable while the notice shows
  await home(page);
  await page.locator('#achtoast').waitFor({ state: 'detached' }).catch(() => {});
  await page.reload();
  await expect(page.locator('#achtoast')).toHaveCount(0);
});

test('a wager is kept after seven further goal days and pays once', async ({ page }) => {
  await seed(page, { streak: 8, best: 8, last: '2026-12-09', xp: 10, wager: { base: 2 } });
  await open(page);
  await expect(page.locator('.wager')).toContainText('6 of 7');
  await drill(page, true);
  const s = await stored(page);
  expect(s.wager).toBeNull();
  expect(s.ach.wager).toBe('2026-12-10');
  expect(s.xp).toBeGreaterThanOrEqual(110);
  await home(page);
  await expect(page.locator('[data-act=wager]')).toContainText('Commit to 7 days');
});

test('committing shows progress; a broken streak ends the wager without taking anything', async ({ page }) => {
  await seed(page, { streak: 3, best: 3, last: '2026-12-09', xp: 50 });
  await open(page);
  await page.locator('[data-act=wager]').click();
  await expect(page.locator('.wager')).toContainText('0 of 7');
  expect((await stored(page)).wager).toEqual({ base: 3 });
  await page.clock.setSystemTime(new Date('2026-12-14T09:00:00Z'));
  await page.reload();
  expect(await streak(page)).toBe(0);
  const s = await stored(page);
  expect(s.wager).toBeNull();
  expect(s.xp).toBe(50);
  await expect(page.locator('[data-act=wager]')).toBeVisible();
});

test('hiding the streak also hides the wager', async ({ page }) => {
  await seed(page, { prefs: { hideStreak: true } });
  await open(page);
  await expect(page.locator('[data-act=wager]')).toHaveCount(0);
});

test('fixing a miss the next day unlocks the comeback achievement', async ({ page }) => {
  await seed(page, { cards: { m1: { b: 0, n: 1, ok: 0, due: 1, miss: '2026-12-09' } } });
  await open(page, ['m1']);
  await page.locator('[data-act=quick]').click();
  await answer(page, true);
  const s = await stored(page);
  expect(s.ach.comeback1).toBe('2026-12-10');
  expect(s.stat.comebacks).toBe(1);
});

test('habits compare the last four weeks with the four before', async ({ page }) => {
  await open(page, ['m1', 'o1', 'a1']);
  await drill(page, true);
  await home(page);
  await page.locator('[data-act=settings]').click();
  const rows = page.locator('#habits tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText('0.3'); // one active day in four weeks
  await expect(rows.nth(2).locator('td').first()).toHaveText('3');
});

test('old progress without achievement data loads and a bad backup is rejected', async ({ page }) => {
  await seed(page, { streak: 4, best: 31, last: '2026-12-09' });
  await open(page);
  expect((await stored(page)).ach.streak30).toBe('2026-12-10');
  await page.locator('[data-act=settings]').click();
  await page.locator('#imp').fill(JSON.stringify({ schemaVersion: 2, state: { cards: {}, xp: 0, streak: 0, best: 0, days: {}, ach: [1] } }));
  await page.locator('[data-act=imp]').click();
  await expect(page.locator('#msg')).toContainText('achievement data');
});

test('360 px: wager, achievements and habits fit', async ({ page }) => {
  await seed(page, { wager: { base: 0 }, streak: 3, best: 120, last: '2026-12-09' });
  await open(page);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await over()).toBeLessThanOrEqual(0);
  await page.locator('[data-act=settings]').click();
  expect(await page.locator('.sheet').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});
