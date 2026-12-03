// Coverage report: domain x unit matrix against the v1.0 targets (issue #4).
// Usage: node scripts/coverage.mjs [--strict] [--md]   (--strict exits 1 if any row is red; --md prints Markdown)
// In CI the Markdown goes to the job summary ($GITHUB_STEP_SUMMARY).
import fs from 'node:fs';
import { contentFiles, loadUnits } from './lib.mjs';

const T = { domainMin: 40, unitMin: 4, hard: 1, mix: [0.4, 0.4, 0.2], mixTol: 0.15, nonMcq: 0.25, sourced: 1 };
const units = loadUnits();
const files = contentFiles();
const qs = files.flatMap(f => f.data.questions).filter(q => !q.retired);
const sourced = q => !q.draft && q.source_url && q.verified_at;
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

function stats(list) {
  const lv = [1, 2, 3].map(l => list.filter(q => q.difficulty === l).length);
  const oldest = list.map(q => q.verified_at).filter(Boolean).sort()[0] || '';
  return {
    n: list.length, lv,
    nonMcq: list.filter(q => q.format !== 'mcq').length,
    sourced: list.filter(sourced).length,
    drafts: list.filter(q => q.draft).length,
    valid: list.filter(q => q.valid_for).length,
    oldest,
  };
}
const mixOk = (s) => s.n > 0 && s.lv.every((c, i) => Math.abs(c / s.n - T.mix[i]) <= T.mixTol);

const rows = [];
let red = 0;
for (const [dk, d] of Object.entries(units.domains)) {
  const dl = qs.filter(q => q.domain === dk);
  const ds = stats(dl);
  const dProblems = [];
  if (ds.n < T.domainMin) dProblems.push(`${ds.n}/${T.domainMin} questions`);
  if (ds.n && !mixOk(ds)) dProblems.push('difficulty mix');
  if (ds.n && ds.nonMcq / ds.n < T.nonMcq) dProblems.push('<25% non-MCQ');
  if (ds.sourced < ds.n || !ds.n) dProblems.push(`${ds.n - ds.sourced} unsourced`);
  rows.push({ level: 'domain', name: d.title, s: ds, problems: dProblems });
  if (dProblems.length) red++;
  for (const [uk, u] of Object.entries(d.units)) {
    const us = stats(dl.filter(q => q.unit === uk));
    const p = [];
    if (us.n < T.unitMin) p.push(`${us.n}/${T.unitMin} questions`);
    if (us.lv[2] < T.hard) p.push('no difficulty-3');
    if (us.sourced < us.n) p.push(`${us.n - us.sourced} unsourced`);
    rows.push({ level: 'unit', name: u.title, s: us, problems: p });
    if (p.length) red++;
  }
}

const mark = r => (r.problems.length ? '🔴' : '🟢');
if (process.argv.includes('--md') || process.env.GITHUB_STEP_SUMMARY) {
  const md = [
    '## Content coverage', '',
    `Targets (#4): ≥${T.domainMin} questions per domain, ≥${T.unitMin} per unit with ≥${T.hard} at difficulty 3, mix ≈ 40/40/20 %, ≥25 % non-MCQ, 100 % sourced.`, '',
    '| | Domain / unit | Qs | D1/D2/D3 | non-MCQ | sourced | oldest verified | to fix |',
    '|---|---|--:|---|--:|--:|---|---|',
    ...rows.map(r => `| ${mark(r)} | ${r.level === 'domain' ? '**' + r.name + '**' : '&nbsp;&nbsp;' + r.name} | ${r.s.n} | ${r.s.lv.join('/')} | ${pct(r.s.nonMcq, r.s.n)}% | ${pct(r.s.sourced, r.s.n)}% | ${r.s.oldest || '–'} | ${r.problems.join(', ')} |`),
    '', `${red} red row(s). Version-specific questions with \`valid_for\`: ${qs.filter(q => q.valid_for).length}. Drafts: ${qs.filter(q => q.draft).length}. Formats: ${['mcq', 'ord', 'mat', 'out', 'recall'].map(k => `${k} ${qs.filter(q => q.format === k).length}`).join(', ')}.`,
  ].join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  if (process.argv.includes('--md')) console.log(md);
}
if (!process.argv.includes('--md')) {
  for (const r of rows) {
    const ind = r.level === 'domain' ? '' : '  ';
    console.log(`${mark(r)} ${ind}${r.name.padEnd(r.level === 'domain' ? 30 : 28)} ${String(r.s.n).padStart(3)} qs  D${r.s.lv.join('/')}  nonMCQ ${String(pct(r.s.nonMcq, r.s.n)).padStart(3)}%  sourced ${String(pct(r.s.sourced, r.s.n)).padStart(3)}%  ${r.problems.join(', ')}`);
  }
  console.log(`\n${red} red row(s)`);
}
if (!process.argv.includes('--md')) {
  const f = ['mcq', 'ord', 'mat', 'out', 'recall'].map(k => `${k} ${qs.filter(q => q.format === k).length}`);
  console.log(`formats: ${f.join(', ')}`);
}
if (process.argv.includes('--strict') && red) process.exit(1);
