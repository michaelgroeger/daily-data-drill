import { test, expect, contentServer, drill, seenCount } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC' });

test('progress survives a content update (one question added, one retired)', async ({ page }) => {
  const server = contentServer(['m1', 'o1', 'a1']);
  await server.install(page);
  await page.goto('/');
  await drill(page, true);
  await page.locator('[data-act=home]').click();
  expect(await seenCount(page)).toBe('3/3');

  server.ids = ['m1', 'o1', 'a1', 'n1'];
  server.retired.add('a1');
  await page.reload(); // launch syncs the new manifest
  await expect(page.locator('#toast')).toContainText('1 new question in Databricks & lakehouse');
  await expect(page.locator('.foot')).toContainText('3 questions'); // m1, o1, n1
  expect(await seenCount(page)).toBe('2/3'); // a1 left the queue; m1 and o1 keep their history
  const kept = await page.evaluate(() => Object.keys(JSON.parse(localStorage['lakedrill.v1']).cards).sort());
  expect(kept).toEqual(['a1', 'm1', 'o1']);
});

test('a failed download never leaves a half-updated set', async ({ page }) => {
  const server = contentServer(['m1', 'o1', 'a1']);
  await server.install(page);
  await page.goto('/');
  await expect(page.locator('.foot')).toContainText('3 questions');
  server.ids = ['m1', 'o1', 'a1', 'n1'];
  const good = server.files;
  server.files = () => { const f = good(); f['databricks/delta.json'].sha256 = '0'.repeat(64); return f; }; // manifest lies about the checksum
  await page.reload();
  await expect(page.locator('.foot')).toContainText('3 questions');
  await expect(page.locator('#toast')).toHaveCount(0);
});
