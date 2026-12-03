// Checks every source_url in content/**. Usage:
// Exit 1 if any link is broken (404/410, DNS failure, 5xx after retry).
// Warnings (never fail): 403/429 (docs sites that block bots), timeouts, redirects (update the URL to the final location)
// and #anchors that are not in the page's HTML (some sites add anchors with JavaScript, so check those by hand).
import fs from 'node:fs';
import { contentFiles } from './lib.mjs';

const args = process.argv.slice(2);
const opt = n => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const reportPath = opt('--report');
const TIMEOUT = 20000, CONCURRENCY = 6;

const byUrl = new Map(); // url (no fragment) -> question ids
const frags = new Map(); // url (no fragment) -> Set of #fragments to verify
for (const f of contentFiles())
  for (const q of f.data.questions)
    if (q.source_url && !q.retired) {
      const [u, frag] = q.source_url.split('#');
      if (frag) (frags.get(u) ?? frags.set(u, new Set()).get(u)).add(frag);
      (byUrl.get(u) ?? byUrl.set(u, []).get(u)).push(q.id);
    }

const norm = u => u.replace(/\/+$/, '').replace(/^http:/, 'https:');
async function once(url, method) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    return await fetch(url, { method, redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; daily-data-drill-linkcheck)', accept: 'text/html,*/*' } });
  } finally { clearTimeout(t); }
}
async function check(url) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let res = await once(url, 'HEAD');
      if (res.status >= 400) res = await once(url, 'GET'); // many sites reject HEAD
      const s = res.status;
      if (s >= 200 && s < 300) {
        if (norm(res.url) !== norm(url)) return { level: 'warn', msg: `redirects to ${res.url}` };
        const want = [...(frags.get(url) ?? [])];
        if (want.length) { // anchors: make sure each #fragment exists on the page
          const html = await (await once(url, 'GET')).text();
          const missing = want.filter(f => !html.includes(`id="${f}"`) && !html.includes(`name="${f}"`));
          if (missing.length) return { level: 'warn', msg: `page loads but anchor(s) not found: #${missing.join(', #')}` };
        }
        return { level: 'ok' };
      }
      if (s === 403 || s === 429) return { level: 'warn', msg: `HTTP ${s} (site blocks bots, check by hand)` };
      if (s === 404 || s === 410) return { level: 'fail', msg: `HTTP ${s}` };
      lastErr = `HTTP ${s}`;
    } catch (e) {
      const code = e.cause?.code || e.name;
      if (code === 'ENOTFOUND') return { level: 'fail', msg: 'DNS lookup failed' };
      lastErr = code === 'AbortError' ? 'timeout' : String(code || e.message);
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  return /^HTTP 5/.test(lastErr) ? { level: 'fail', msg: lastErr } : { level: 'warn', msg: `${lastErr} (could not reach, try again)` };
}

const urls = [...byUrl.keys()];
const results = new Array(urls.length);
let next = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < urls.length) { const i = next++; results[i] = { url: urls[i], ...(await check(urls[i])) }; }
}));

const fails = results.filter(r => r.level === 'fail'), warns = results.filter(r => r.level === 'warn');
const line = r => `- ${r.url}: ${r.msg} (${byUrl.get(r.url).join(', ')})`;
const md = [
  `## Link check: ${urls.length} unique source URLs`, '',
  `${fails.length} broken, ${warns.length} warnings, ${results.length - fails.length - warns.length} ok.`, '',
  ...(fails.length ? ['### Broken (fix or replace)', ...fails.map(line), ''] : []),
  ...(warns.length ? ['### Warnings', ...warns.map(line), ''] : []),
].join('\n');
console.log(md);
if (reportPath) fs.writeFileSync(reportPath, md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(fails.length ? 1 : 0);
