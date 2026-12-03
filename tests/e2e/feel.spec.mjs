import { test, expect, Q, contentServer, answer, drill } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const ids = ['m1', 'o1', 'a1', 't1', 'r1', 'b3', 'n1'];
const stored = page => page.evaluate(() => JSON.parse(localStorage['lakedrill.v1']));
const seed = (page, state) => page.addInitScript(s => {
  if (!sessionStorage.getItem('seeded')) { localStorage.setItem('lakedrill.v1', s); sessionStorage.setItem('seeded', '1'); }
}, JSON.stringify({ schemaVersion: 2, rev: 5, cards: {}, xp: 0, best: 0, days: {}, daily: null, since: '2026-12-01', lastBackup: null, streak: 0, last: null, ...state }));
const open = async (page, list = ids) => {
  await page.clock.install({ time: new Date('2026-12-10T09:00:00Z') });
  await contentServer(list).install(page);
  await page.goto('/');
  await expect(page.locator('.hero h1')).toBeVisible();
};
const next = page => page.locator('button[data-act=next]').click();

test('the daily drill ends with a difficulty-3 boss that gives bonus XP', async ({ page }) => {
  await open(page);
  await page.locator('[data-act=daily]').first().click();
  const seen = [];
  for (;;) {
    const boss = await page.locator('.qc.boss').count();
    const q = await answer(page, true);
    seen.push({ id: q.id, boss });
    await next(page);
    if (await page.locator('.done').count()) break;
  }
  expect(seen.filter(s => s.boss)).toHaveLength(1);
  expect(seen.at(-1)).toEqual({ id: 'b3', boss: 1 });
});

test('combo grows into a flame and momentum offers three more without auto-starting', async ({ page }) => {
  await open(page);
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 5; i++) {
    await answer(page, true);
    if (i === 2) await expect(page.locator('.combo.f1')).toHaveText('🔥×3');
    await next(page);
  }
  const more = page.locator('.done ~ div [data-act=quick]');
  await expect(more).toHaveText('Keep the momentum: 3 more');
  await expect(page.locator('.qc')).toHaveCount(0);
  await expect(page.locator('.goalmet')).toBeVisible();
});

test('a perfect run shows new bests and stores them', async ({ page }) => {
  await open(page);
  await drill(page, true);
  await expect(page.locator('.newbest').first()).toContainText('New best combo ×5');
  expect((await stored(page)).bests.combo).toBe(5);
});

test('tomorrow teaser matches the question shown tomorrow', async ({ page }) => {
  await open(page);
  await drill(page, true);
  const teaser = await page.locator('.tease').innerText();
  const promised = (await stored(page)).next;
  expect(promised.d).toBe('2026-12-11');
  expect(teaser).toContain('Delta Lake');
  await page.clock.setSystemTime(new Date('2026-12-11T09:00:00Z'));
  await page.reload();
  await expect(page.locator('.qprev .q')).toHaveText(Q[promised.id].q);
});

test('level up shows a card that can be dismissed', async ({ page }) => {
  await seed(page, { xp: 95 });
  await open(page);
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 5; i++) { await answer(page, true); await next(page); }
  await expect(page.locator('.levelup h2')).toHaveText('Bronze');
  await page.locator('[data-act=lvok]').click();
  await expect(page.locator('.levelup')).toHaveCount(0);
  await expect(page.locator('.done .big')).toHaveText('5/5');
});

test('keyboard: Enter on the level card dismisses it', async ({ page }) => {
  await seed(page, { xp: 95 });
  await open(page);
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 5; i++) { await answer(page, true); await next(page); }
  await expect(page.locator('[data-act=lvok]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.levelup')).toHaveCount(0);
  await expect(page.locator('.done .big')).toHaveText('5/5');
});

test('vibration and sound are off until chosen in Settings', async ({ page }) => {
  await page.addInitScript(() => {
    window.buzzed = []; window.tones = 0;
    navigator.vibrate = p => { window.buzzed.push(p); return true; };
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { createOscillator() { window.tones++; return super.createOscillator(); } };
  });
  await seed(page, { prefs: { haptics: true } }); // the old default-on value no longer counts
  await open(page, ['m1', 'o1', 'a1']);
  await page.locator('[data-act=daily]').first().click();
  await answer(page, true);
  expect(await page.evaluate(() => [window.buzzed, window.tones])).toEqual([[], 0]);
  await page.locator('[data-act=quit]').click();
  await page.locator('[data-act=settings]').click();
  await page.locator('#pHaptics').check();
  await page.locator('#pSound').check();
  await page.keyboard.press('Escape');
  await page.locator('[data-act=quick]').click();
  const before = await page.evaluate(() => window.buzzed.length);
  await answer(page, false);
  expect(await page.evaluate(() => window.buzzed.slice(-1))).toEqual([25]);
  expect(await page.evaluate(() => window.buzzed.length)).toBe(before + 1);
});

test('the card does not move: no shake on a miss, no replayed slide-in on taps', async ({ page }) => {
  await open(page, ['m1', 'o1', 'a1']);
  await page.locator('[data-act=daily]').first().click();
  const card = page.locator('.qc');
  const anim = () => card.evaluate(e => getComputedStyle(e).animationName);
  expect(await anim()).toBe('enter'); // a new question slides in once
  const tap = page.locator('button[data-act=sel], button[data-act=pick]').first();
  if (await tap.count()) { await tap.click(); expect(await anim()).toBe('none'); }
  else { await page.locator('select[data-act=mat]').first().selectOption({ index: 1 }); }
  await page.locator('[data-act=quit]').click();
  await page.locator('[data-act=daily]').first().click();
  await answer(page, false);
  expect(await anim()).toBe('none');
});

test('reduced motion: no confetti and no animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, ['m1', 'o1', 'a1']);
  await page.locator('[data-act=daily]').first().click();
  expect(await page.locator('.qc').evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  for (let i = 0; i < 3; i++) { await answer(page, true); await next(page); }
  await expect(page.locator('canvas.confetti')).toHaveCount(0);
});

test('360 px: boss, done screen and level card do not scroll sideways', async ({ page }) => {
  await seed(page, { xp: 95 });
  await open(page);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.locator('[data-act=daily]').first().click();
  for (let i = 0; i < 5; i++) { expect(await over()).toBeLessThanOrEqual(0); await answer(page, i !== 1); await next(page); }
  await expect(page.locator('.levelup')).toBeVisible();
  expect(await over()).toBeLessThanOrEqual(0);
});
