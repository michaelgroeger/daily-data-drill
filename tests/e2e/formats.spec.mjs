import { test, expect, Q, contentServer, answer } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC' });

const start = async (page, ids) => {
  await contentServer(ids).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
};
const card = (page, id) => page.evaluate(i => JSON.parse(localStorage['lakedrill.v1']).cards[i], id);
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('typed output: check needs text, spacing and smart quotes are forgiven, Enter checks', async ({ page }) => {
  await start(page, ['t1']);
  const input = page.locator('#ans');
  await expect(page.locator('button[data-act=check]').last()).toBeDisabled();
  await input.fill('  [1,2]   a b ');
  await input.press('Enter');
  await expect(page.locator('.fb.ok strong')).toHaveText('Correct');
  expect((await card(page, 't1')).b).toBe(1);
});

test('typed output: a wrong answer shows the expected output; case matters', async ({ page }) => {
  await start(page, ['t1']);
  await page.locator('#ans').fill('[1, 2] A B');
  await page.locator('button[data-act=check]').last().click();
  await expect(page.locator('.fb.bad pre')).toHaveText(Q.t1.a[0]);
  await expect(page.locator('.fb p').last()).toContainText(Q.t1.x);
  expect((await card(page, 't1')).b).toBe(0);
});

test('recall: nothing is revealed early, then four ratings schedule the card', async ({ page }) => {
  await start(page, ['r1']);
  await expect(page.locator('.model')).toHaveCount(0);
  await expect(page.locator('button[data-act=rate]')).toHaveCount(0);
  await page.locator('#ans').fill('my own words\nsecond line');
  await page.locator('button[data-act=reveal]').click();
  await expect(page.locator('.model p')).toHaveText(Q.r1.answer);
  await expect(page.locator('#ans')).toHaveValue('my own words\nsecond line');
  await expect(page.locator('button[data-act=rate]')).toHaveText(['Again', 'Hard', 'Good', 'Easy']);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.locator('button[data-act=rate][data-r="4"]').click(); // Easy: two boxes up
  await expect(page.locator('.fb.ok')).toBeVisible();
  expect((await card(page, 'r1')).b).toBe(2);
});

for (const [rating, box] of [[1, 0], [2, 1], [3, 1]]) {
  test(`recall rating ${rating} puts a new card in box ${box}, keyboard works`, async ({ page }) => {
    await start(page, ['r1']);
    await page.locator('button[data-act=reveal]').click();
    await page.locator('h3').click(); // move focus off the textarea
    await page.keyboard.press(String(rating));
    await expect(page.locator('.fb')).toBeVisible();
    expect((await card(page, 'r1')).b).toBe(box);
  });
}

test('recall: Enter activates the focused rating button', async ({ page }) => {
  await start(page, ['r1']);
  await page.locator('button[data-act=reveal]').click();
  await page.locator('button[data-act=rate][data-r="3"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.fb.ok')).toBeVisible();
  expect((await card(page, 'r1')).b).toBe(1);
});

test('a mixed drill with the new formats finishes and counts correctly', async ({ page }) => {
  await start(page, ['t1', 'r1', 'm1']);
  for (let i = 0; i < 3; i++) {
    await answer(page, true);
    await page.locator('button[data-act=next]').click();
  }
  await expect(page.locator('.done .big')).toHaveText('3/3');
});

test('content from a newer schema than the app knows is ignored', async ({ page }) => {
  const server = contentServer(['m1']);
  await server.install(page);
  await page.goto('/');
  await expect(page.locator('.foot')).toContainText('1 questions');
  server.ids = ['m1', 'o1'];
  server.schema = 99;
  await page.reload();
  await expect(page.locator('.foot')).toContainText('1 questions');
});
