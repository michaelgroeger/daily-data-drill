// Shared helpers for the content scripts.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
export const CONTENT = path.join(ROOT, 'content');
export const readJSON = p => JSON.parse(fs.readFileSync(p, 'utf8'));

export function contentFiles() {
  const out = [];
  for (const d of fs.readdirSync(CONTENT, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort())
    for (const f of fs.readdirSync(path.join(CONTENT, d)).filter(f => f.endsWith('.json')).sort())
      out.push({ rel: `${d}/${f}`, dir: d, file: f, data: readJSON(path.join(CONTENT, d, f)) });
  return out;
}
export const loadUnits = () => readJSON(path.join(CONTENT, 'units.json'));
