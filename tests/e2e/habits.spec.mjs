import { test, expect, contentServer, drill, streak } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const seed = (page, state) => page.addInitScript(s => {
  if (!sessionStorage.getItem('seeded')) { localStorage.setItem('datadrill.v1', s); sessionStorage.setItem('seeded', '1'); }
}, JSON.stringify({ schemaVersion: 2, rev: 5, cards: {}, xp: 0, best: 0, days: {}, daily: null, since: '2026-12-01', lastBackup: null, streak: 0, last: null, ...state }));
const stored = page => page.evaluate(() => JSON.parse(localStorage['datadrill.v1']));
const open = async (page, ids, at = '2026-12-10T09:00:00Z') => {
  await page.clock.install({ time: new Date(at) });
  await contentServer(ids).install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toBeVisible();
};
const seven = ['m1', 'o1', 'a1', 'n1', 't1', 'r1']; // six fixture questions, so a goal of 5 is reachable

test('the streak grows only when the daily goal is met', async ({ page }) => {
  await open(page, seven);
  await expect(page.locator('.goal')).toContainText('0/5');
  await page.locator('[data-act=quick]').click(); // three questions: below the goal
  for (let i = 0; i < 3; i++) { await answerAny(page); }
  await page.locator('[data-act=home]').click();
  await expect(page.locator('.goal')).toContainText('3/5');
  expect(await streak(page)).toBe(0);
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(1);
  await expect(page.locator('.goal')).toContainText('goal met');
});

test('a seven-day streak earns a freeze, at most two are held', async ({ page }) => {
  await seed(page, { streak: 6, best: 6, last: '2026-12-09' });
  await open(page, seven);
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  expect(await streak(page)).toBe(7);
  await expect(page.locator('.streak em')).toHaveText('❄ 1 freeze');
  await seed(page, {});
  expect((await stored(page)).freeze.have).toBe(1);
});

test('a missed day uses a freeze, keeps the streak and marks the calendar', async ({ page }) => {
  await seed(page, { streak: 9, best: 9, last: '2026-12-08', freeze: { have: 1, used: [] } }); // 9 Dec was missed
  await open(page, seven);
  expect(await streak(page)).toBe(9);
  const s = await stored(page);
  expect(s.freeze).toEqual({ have: 0, used: ['2026-12-09'] });
  await expect(page.locator('.heat i.frz')).toHaveCount(1);
});

test('without enough freezes the streak ends, and nothing else is lost', async ({ page }) => {
  await seed(page, { streak: 9, best: 9, xp: 500, last: '2026-12-07', freeze: { have: 1, used: [] } }); // two missed days
  await open(page, seven);
  expect(await streak(page)).toBe(0);
  const s = await stored(page);
  expect(s.freeze.have).toBe(1); // not wasted
  expect(s.best).toBe(9);
  expect(s.xp).toBe(500);
});

test('existing progress without goal or freeze data keeps its streak', async ({ page }) => {
  await seed(page, { streak: 4, best: 4, last: '2026-12-09' });
  await open(page, seven);
  expect(await streak(page)).toBe(4);
  const s = await stored(page);
  expect(s.goal).toBe(5);
  expect(s.freeze).toEqual({ have: 0, used: [] });
});

test('goal and hide-streak settings apply and persist', async ({ page }) => {
  await open(page, seven);
  await page.locator('[data-act=settings]').click();
  await page.locator('[data-act=goal][data-n="3"]').click();
  await expect(page.locator('[data-act=goal][data-n="3"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#pHide').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toBeHidden();
  await expect(page.locator('.streak')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.goal')).toContainText('0/3');
  await expect(page.locator('.streak')).toHaveCount(0);
});

test('the app badge shows due cards only after opting in', async ({ page }) => {
  await page.addInitScript(() => {
    window.badges = [];
    navigator.setAppBadge = async n => { window.badges.push(n); };
    navigator.clearAppBadge = async () => { window.badges.push(0); };
  });
  const card = { b: 1, n: 1, ok: 1, due: 1 }; // long overdue
  await seed(page, { cards: { m1: card, o1: card } });
  await open(page, seven);
  expect(await page.evaluate(() => window.badges.at(-1))).toBe(0);
  await page.locator('[data-act=settings]').click();
  await page.locator('#pBadge').check();
  await expect.poll(() => page.evaluate(() => window.badges.at(-1))).toBe(2);
  await page.locator('#pBadge').uncheck();
  await expect.poll(() => page.evaluate(() => window.badges.at(-1))).toBe(0);
});

test('the main button offers the daily drill, then reviews or extra practice', async ({ page }) => {
  await open(page, seven);
  await expect(page.locator('.btn.go')).toContainText('Start daily drill');
  await expect(page.locator('.est')).toHaveText(/^\d+ cards? due$/);
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  await expect(page.locator('.btn.go')).toContainText('Practice');
  await expect(page.locator('[data-act=daily]')).toHaveText('Daily again');
});

test('360 px: home and settings sheet have no horizontal scroll', async ({ page }) => {
  await seed(page, { streak: 120, best: 120, xp: 99999, last: '2026-12-09', freeze: { have: 2, used: ['2026-12-01'] } });
  await open(page, seven);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await over()).toBeLessThanOrEqual(0);
  await page.locator('details.dom summary').first().click();
  expect(await over()).toBeLessThanOrEqual(0);
  await page.locator('[data-act=settings]').click();
  const sheet = await page.locator('.sheet').evaluate(e => e.scrollWidth - e.clientWidth);
  expect(sheet).toBeLessThanOrEqual(0);
});

// answer whatever fixture question is on screen, then move on
async function answerAny(page) {
  const { answer } = await import('./helpers.mjs');
  await answer(page, true);
  await page.locator('button[data-act=next]').click();
}
