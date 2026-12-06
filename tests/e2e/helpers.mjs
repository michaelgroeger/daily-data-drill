// Shared helpers: a tiny fixture content set (served via page.route, so tests are deterministic),
// answer helpers per question format, and a console-error guard.
import crypto from 'node:crypto';
import { test as base, expect } from '@playwright/test';

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const src = { source_url: 'https://example.org/doc', source_title: 'Example docs', verified_at: '2026-12-01' };
const base_q = { domain: 'databricks', unit: 'delta', difficulty: 1, ...src };

export const Q = {
  m1: { ...base_q, id: 'm1', format: 'mcq', q: 'Which option is right?', o: ['Right answer', 'Wrong one', 'Wrong two', 'Wrong three'], x: 'Explanation of why the right answer is right and the others are not.' },
  o1: { ...base_q, id: 'o1', format: 'ord', q: 'Put the steps in order.', it: ['First step', 'Second step', 'Third step'], x: 'Explanation of the order of the three steps given in this question.' },
  a1: { ...base_q, id: 'a1', format: 'mat', q: 'Match each term.', p: [['Alpha', 'first letter'], ['Beta', 'second letter'], ['Gamma', 'third letter']], x: 'Explanation of which term belongs to which description in this question.' },
  t1: { ...base_q, id: 't1', format: 'out', q: 'What does this print?', code: 'print([1, 2], "a b")', a: ['[1, 2] a b'], x: 'Explanation of what the snippet prints and why the spacing looks like this.' },
  r1: { ...base_q, id: 'r1', format: 'recall', q: 'Explain why a transaction log gives atomic commits.', answer: 'A commit is a single new log file, so readers see either all of it or none of it.', x: 'Explanation that supports the model answer given for this recall question.' },
  b3: { ...base_q, difficulty: 3, id: 'b3', format: 'mcq', q: 'Which option solves the hard one?', o: ['Hard right', 'Hard wrong', 'Also wrong', 'Wrong again'], x: 'Explanation for the difficult question that serves as the boss in tests.' },
  md1: { ...base_q, id: 'md1', format: 'ord', q: 'Order these lines of `total()` and ignore <img src=x onerror=alert(1)>?', code: 'SELECT count(*) -- rows\nFROM t WHERE a = \'x\' LIMIT 10;', it: ['`def total(xs):`', '`    s = 0  # start`', '`    return s`'], x: 'Use `sum()` instead of a loop.\n\n```python\ndef total(xs):\n    return sum(xs)\n```\nIt is **much** clearer, and 2 ** 3 ** 2 stays as written.' },
  ns1: { ...base_q, source_url: undefined, source_title: undefined, id: 'ns1', format: 'mcq', q: 'A question that has no source link?', o: ['Plain right', 'Plain wrong', 'Plain other', 'Plain last'], x: 'Explanation for the question that has no source link at all.' },
  n1: { ...base_q, id: 'n1', format: 'mcq', q: 'A question added in a later content version?', o: ['Added answer', 'Other a', 'Other b', 'Other c'], x: 'Explanation for the question that arrives with a content update later.' },
};
const units = { domains: { databricks: { title: 'Databricks & lakehouse', units: { delta: { title: 'Delta Lake', card: '' } } } } };

/** A mutable fake content server: set `server.questions` and call page.reload()/syncing. */
export function contentServer(ids = ['m1', 'o1', 'a1']) {
  const server = { ids, schema: 2, retired: new Set() };
  server.files = () => {
    const questions = server.ids.map(id => ({ ...Q[id], ...(server.retired.has(id) ? { retired: true } : {}) }));
    const text = JSON.stringify({ domain: 'databricks', unit: 'delta', questions });
    return { 'databricks/delta.json': { text, count: questions.length, sha256: sha(text) } };
  };
  server.manifest = () => {
    const f = server.files();
    const files = Object.entries(f).map(([p, v]) => ({ path: p, count: v.count, sha256: v.sha256 }));
    const unitsText = JSON.stringify(units);
    return JSON.stringify({ schema: server.schema, version: sha(files.map(x => x.sha256).join('') + unitsText).slice(0, 12), units: 'units.json', files });
  };
  server.install = async page => {
    await page.route('**/content/**', route => {
      const p = new URL(route.request().url()).pathname.replace(/^.*\/content\//, '');
      const body = p === 'manifest.json' ? server.manifest() : p === 'units.json' ? JSON.stringify(units) : server.files()[p]?.text;
      return body ? route.fulfill({ contentType: 'application/json', body }) : route.fulfill({ status: 404, body: 'nope' });
    });
  };
  return server;
}

/** Test with a console-error guard and no service worker (so page.route sees every request). */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await use(page);
    expect(errors, 'console errors').toEqual([]);
  },
});
export { expect };

const cur = async page => {
  const text = (await page.locator('.qc h3').innerText()).trim();
  const q = Object.values(Q).find(x => x.q === text);
  if (!q) throw new Error('unknown question on screen: ' + text);
  return q;
};
/** Answer the question on screen correctly or wrongly, press Check. Returns the question. */
export async function answer(page, right) {
  const q = await cur(page);
  if (q.format === 'out') await page.locator('#ans').fill(right ? q.a[0] : 'something else');
  if (q.format === 'recall') { // self-graded: reveal, then rate Good or Again
    await page.locator('button[data-act=reveal]').click();
    await page.locator(`button[data-act=rate][data-r="${right ? 3 : 1}"]`).click();
    return q;
  }
  if (q.format === 'mcq') await page.locator('button[data-act=sel]', { hasText: right ? q.o[0] : q.o[1] }).first().click();
  if (q.format === 'ord') {
    const order = right ? q.it : [...q.it].reverse();
    for (const item of order) await page.locator('button[data-act=pick]', { hasText: item }).click();
  }
  if (q.format === 'mat') {
    const rights = q.p.map(p => p[1]);
    for (let i = 0; i < q.p.length; i++) await page.locator('select[data-act=mat]').nth(i).selectOption({ label: right ? rights[i] : rights[(i + 1) % rights.length] });
  }
  await page.locator('button[data-act=check]').last().click();
  return q;
}
/** Run a whole drill from the home screen. Returns the answered questions. */
export async function drill(page, right = true, start = 'daily') {
  await page.locator(`[data-act=${start}]`).first().click();
  const seen = [];
  for (;;) {
    seen.push(await answer(page, right));
    await page.locator('button[data-act=next]').click();
    if (await page.locator('.done').count()) {
      const card = page.locator('[data-act=lvok]');
      if (await card.count()) await card.click(); // dismiss a level-up card
      return seen;
    }
  }
}
export const home = page => page.locator('[data-act=home]').click();
export const streak = async page => Number(await page.locator('.streak b').innerText());
export const seenCount = async page => (await page.locator('.stat b').first().innerText()).trim();
