// Stamps everything that depends on the content or the app version. Run after any change: npm run build
//   1. content/manifest.json   file list with count + sha256, version = hash of all content
//   2. index.html              `const APP={version,build}` line (shown in the app footer)
//   3. sw.js                   cache name `datadrill-<version>-<build>` so phones fetch a fresh copy
// version = package.json "version" (the single source). build = 8 hex chars over the version, the app code
// (index.html without its stamp line), the web manifest and the content hash. Any change to the app or the
// content therefore changes the build id, which is what you see on the phone.
// CI (`npm run validate`) fails when these files are not up to date.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, CONTENT, readJSON } from './lib.mjs';

const sha = (b, n) => crypto.createHash('sha256').update(b).digest('hex').slice(0, n);
const STAMP = /^const APP=\{.*\};\/\/@stamp$/m;
const SW_VERSION = /^const VERSION = '.*';$/m;

export function build({ write = true } = {}) {
  // 1. content manifest
  const files = [];
  for (const d of fs.readdirSync(CONTENT, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort()) {
    for (const f of fs.readdirSync(path.join(CONTENT, d)).filter(f => f.endsWith('.json')).sort()) {
      const buf = fs.readFileSync(path.join(CONTENT, d, f));
      files.push({ path: `${d}/${f}`, count: JSON.parse(buf).questions.length, sha256: sha(buf, 64) });
    }
  }
  const units = fs.readFileSync(path.join(CONTENT, 'units.json'));
  const contentHash = sha(files.map(f => f.sha256).join('') + sha(units, 64), 12);
  const manifest = JSON.stringify({ schema: 3, version: contentHash, units: 'units.json', files }, null, 1) + '\n';

  // 2. + 3. app version and build id
  const version = readJSON(path.join(ROOT, 'package.json')).version;
  if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error(`package.json version "${version}" is not x.y.z`);
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (!STAMP.test(html)) throw new Error('index.html is missing the `const APP={...};//@stamp` line');
  const code = html.replace(STAMP, '//@stamp');
  const webmanifest = fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8');
  const build = sha(version + '\n' + code + '\n' + webmanifest + '\n' + contentHash, 8);
  html = html.replace(STAMP, `const APP={version:'${version}',build:'${build}'};//@stamp`);
  let sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  if (!SW_VERSION.test(sw)) throw new Error("sw.js is missing the `const VERSION = '...';` line");
  sw = sw.replace(SW_VERSION, `const VERSION = 'datadrill-${version}-${build}';`);

  const out = { 'content/manifest.json': manifest, 'index.html': html, 'sw.js': sw };
  if (write) for (const [f, text] of Object.entries(out)) fs.writeFileSync(path.join(ROOT, f), text);
  return { out, version, build, contentHash, count: files.reduce((n, f) => n + f.count, 0), nFiles: files.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = build();
  console.log(`v${r.version} build ${r.build} · content ${r.contentHash}: ${r.nFiles} files, ${r.count} questions`);
}
