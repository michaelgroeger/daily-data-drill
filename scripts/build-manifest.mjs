// Writes content/manifest.json: the list of content files the app loads, with count + sha256 per file.
// Run: node scripts/build-manifest.mjs   (CI will run it too, see issue #3)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'content');
const files = [];
for (const d of fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort()) {
  for (const f of fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.json')).sort()) {
    const buf = fs.readFileSync(path.join(root, d, f));
    files.push({ path: `${d}/${f}`, count: JSON.parse(buf).questions.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
  }
}
const hash = crypto.createHash('sha256').update(files.map(f => f.sha256).join('')).digest('hex').slice(0, 12);
const manifest = { schema: 2, version: hash, units: 'units.json', files };
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`manifest ${hash}: ${files.length} files, ${files.reduce((n, f) => n + f.count, 0)} questions`);
