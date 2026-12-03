import { test, expect, Q, contentServer } from './helpers.mjs';

test.use({ serviceWorkers: 'block', timezoneId: 'UTC', viewport: { width: 360, height: 740 } });

const open = async page => {
  await contentServer(['md1']).install(page);
  await page.goto('/');
  await page.locator('[data-act=daily]').first().click();
};

test('code is rendered and highlighted, and question text cannot inject HTML', async ({ page }) => {
  await open(page);
  await expect(page.locator('.qc h3 code.il')).toHaveText('total()');
  await expect(page.locator('.qc h3')).toContainText('<img src=x onerror=alert(1)>'); // shown as text
  await expect(page.locator('.qc img')).toHaveCount(0);
  const block = page.locator('.qc pre code');
  expect(await block.innerText()).toBe(Q.md1.code); // highlighting changes no characters
  await expect(block.locator('.tk')).toContainText(['SELECT', 'FROM', 'WHERE', 'LIMIT']);
  await expect(block.locator('.tc')).toHaveText('-- rows');
  await expect(block.locator('.ts')).toHaveText("'x'");
  await expect(block.locator('.tf')).toHaveText('count');
});

test('code lines keep their indentation and explanations show blocks and bold', async ({ page }) => {
  await open(page);
  const line = page.locator('button[data-act=pick]', { hasText: 'return s' }).locator('code');
  expect(await line.evaluate(e => e.textContent)).toBe('    return s');
  expect(await line.evaluate(e => getComputedStyle(e).whiteSpace)).toBe('pre-wrap');
  for (const t of ['def total', 's = 0', 'return s']) await page.locator('button[data-act=pick]', { hasText: t }).click();
  await page.locator('button[data-act=check]').last().click();
  const fb = page.locator('.fb');
  await expect(fb.locator('pre code .tk')).toContainText(['def', 'return']);
  await expect(fb.locator('strong', { hasText: 'much' })).toHaveCount(1);
  await expect(fb).toContainText('2 ** 3 ** 2 stays as written');
  expect(await fb.innerText()).not.toContain('`');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
