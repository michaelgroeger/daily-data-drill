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

// #63: the source can be opened before answering; such an answer is open book.
const reviewLog = page => page.evaluate(() => new Promise((res, rej) => {
  const r = indexedDB.open('datadrill');
  r.onerror = () => rej(r.error);
  r.onsuccess = () => { const g = r.result.transaction('log').objectStore('log').getAll(); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error); };
}));
const stored = page => page.evaluate(() => JSON.parse(localStorage['datadrill.v1']));
const peek = async (page, q) => {
  await page.context().route('https://example.org/**', r => r.fulfill({ contentType: 'text/html', body: '<title>docs</title>' }));
  const link = page.locator('.qc .read a');
  await expect(link).toHaveAttribute('href', q.source_url);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toContainText('Read first: ' + q.source_title);
  const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await tab.close();
  await expect(page.locator('.qc .read small')).toContainText('Open book');
};

test('the source link shows before answering and the answer is logged as open book', async ({ page }) => {
  await contentServer(['m1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await peek(page, Q.m1);
  await expect(page.locator('button[data-act=check][data-conf]')).toHaveCount(0); // no "how sure" question
  await answer(page, true);
  await expect(page.locator('.fb.ok strong')).toHaveText('Correct');
  await expect(page.locator('.fb a')).toHaveAttribute('href', Q.m1.source_url); // the link after Check stays
  await expect(page.locator('.qc .read')).toHaveCount(0);
  const s = await stored(page);
  expect(s.cards.m1.b).toBe(1);
  expect(s.cal).toEqual([]); // not counted for calibration
  const log = await reviewLog(page);
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ id: 'm1', ok: 1, peek: 1 });
  expect(log[0].conf).toBeUndefined();
});

test('without peeking, no peek flag and the confidence question stays', async ({ page }) => {
  await contentServer(['m1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await expect(page.locator('button[data-act=check][data-conf]')).toHaveCount(2);
  await answer(page, true);
  const log = await reviewLog(page);
  expect(log[0].peek).toBeUndefined();
});

test('a question without a source has no read-first link', async ({ page }) => {
  await contentServer(['ns1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await expect(page.locator('.qc h3')).toHaveText(Q.ns1.q);
  await expect(page.locator('.qc .read')).toHaveCount(0);
});

test('a correct open-book answer does not move the card up', async ({ page }) => {
  await contentServer(['r1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await peek(page, Q.r1);
  await page.locator('button[data-act=reveal]').click();
  await page.locator('button[data-act=rate][data-r="4"]').click(); // Easy would move a new card to box 2
  expect((await stored(page)).cards.r1.b).toBe(1);
  expect((await reviewLog(page))[0]).toMatchObject({ id: 'r1', ok: 1, r: 4, peek: 1 });
});

test('a wrong open-book answer resets the card as usual', async ({ page }) => {
  await contentServer(['m1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
  await peek(page, Q.m1);
  await answer(page, false);
  await expect(page.locator('.fb.bad .look')).toHaveCount(0);
  expect((await stored(page)).cards.m1.b).toBe(0);
});
