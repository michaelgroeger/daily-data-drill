// Validates all content. Exit code 1 on any problem. Used by CI (.github/workflows/content.yml).
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { CONTENT, ROOT, contentFiles, loadUnits, readJSON } from './lib.mjs';
import { build } from './build.mjs';

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validateSchema = ajv.compile(readJSON(path.join(CONTENT, 'schema.json')));
const units = loadUnits();
const retired = new Set(fs.readFileSync(path.join(CONTENT, 'retired-ids.txt'), 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')));
const today = new Date().toISOString().slice(0, 10);
const seen = new Map();
let total = 0;

for (const f of contentFiles()) {
  if (!validateSchema(f.data)) {
    for (const e of validateSchema.errors) err(f.rel, `schema ${e.instancePath || '/'} ${e.message}`);
    continue;
  }
  const { domain, unit, questions } = f.data;
  if (domain !== f.dir) err(f.rel, `domain "${domain}" does not match its folder "${f.dir}"`);
  if (f.file !== `${unit}.json`) err(f.rel, `file name must be ${unit}.json`);
  if (!units.domains[domain]?.units?.[unit]) err(f.rel, `unit "${domain}/${unit}" is not in units.json`);
  for (const q of questions) {
    const w = `${f.rel} ${q.id}`;
    total++;
    if (seen.has(q.id)) err(w, `duplicate id (also in ${seen.get(q.id)})`);
    seen.set(q.id, f.rel);
    if (retired.has(q.id) && !q.retired) err(w, 'id is listed in retired-ids.txt and may not be reused');
    if (q.retired && !retired.has(q.id)) err(w, 'retired question: add its id to content/retired-ids.txt');
    if (q.domain !== domain || q.unit !== unit) err(w, `domain/unit (${q.domain}/${q.unit}) differ from the file (${domain}/${unit})`);
    if (q.x.length < 60) err(w, `explanation x is ${q.x.length} chars, needs at least 60`);
    if (!/[?:.]$/.test(q.q.trim())) err(w, 'question q must end with ?, : or .');
    // A question states the situation and asks a full question; no trailing fragments such as "Best fix?" or "Use:".
    if (/(^|[.?!]\s+)(Best|Fix|Use|Where|Fastest|Most|This is an?|It is)\b[^.?!]{0,30}[?:]$/.test(q.q.trim())) err(w, 'question ends in a fragment (e.g. "Best fix?"): describe the situation and ask a full question');
    const texts = [q.q, q.x, q.answer || '', ...(q.o || []), ...(q.it || []), ...(q.p || []).flat()];
    if (texts.some(t => (t.match(/`/g) || []).length % 2)) err(w, 'unmatched backtick: inline code is written as `code`');
    if (q.format === 'mcq') {
      const norm = q.o.map(s => s.trim().toLowerCase());
      if (new Set(norm).size !== norm.length) err(w, 'duplicate mcq options');
    }
    if (q.format === 'ord') {
      const norm = q.it.map(s => s.trim().toLowerCase());
      if (new Set(norm).size !== norm.length) err(w, 'duplicate ord items');
    }
    if (q.format === 'mat') {
      const right = q.p.map(p => p[1].trim().toLowerCase());
      if (new Set(right).size !== right.length) err(w, 'matching: right-hand sides must be unique');
    }
    if (q.format === 'out') {
      if (!q.code) err(w, 'out: needs a code snippet');
      if (new Set(q.a.map(s => s.trim())).size !== q.a.length) err(w, 'out: duplicate accepted answers');
      if (q.a[0].split('\n').length > 6) err(w, 'out: keep the expected output to 6 lines or fewer so it can be typed on a phone');
    }
    if (q.verified_at && q.verified_at > today) err(w, `verified_at ${q.verified_at} is in the future`);
    if (q.verified_at && Number.isNaN(Date.parse(q.verified_at))) err(w, 'verified_at is not a real date');
  }
}

// Stamped files (manifest, app version/build in index.html, service-worker cache name) must be up to date
try {
  const r = build({ write: false });
  for (const [f, text] of Object.entries(r.out))
    if (fs.readFileSync(path.join(ROOT, f), 'utf8') !== text) err(f, 'out of date: run `npm run build` and commit');
} catch (e) { err('build', e.message); }

// Version and changelog
const version = readJSON(path.join(ROOT, 'package.json')).version;
const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
if (!/^## \[Unreleased\]/m.test(changelog)) err('CHANGELOG.md', 'missing "## [Unreleased]" section');
if (!new RegExp(`^## \\[${version.replace(/\./g, '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}`, 'm').test(changelog)) err('CHANGELOG.md', `no section "## [${version}] - YYYY-MM-DD" for the current version (run \`npm run release -- <patch|minor|major>\`)`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n` + errors.map(e => ' ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${total} questions in ${contentFiles().length} files are valid`);
