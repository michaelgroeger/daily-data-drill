// Release helper.
//   npm run release -- patch|minor|major|x.y.z   prepare a release: moves "Unreleased" in CHANGELOG.md to the new
//                                                version, bumps package.json, rebuilds the stamps. Then open a PR;
//                                                when it merges, CI tags vX.Y.Z and publishes the GitHub release.
//   node scripts/release.mjs notes <version>     print the changelog section of a version (used by CI)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJSON } from './lib.mjs';
import { build } from './build.mjs';

const CL = path.join(ROOT, 'CHANGELOG.md');
const section = (text, heading) => {
  const re = new RegExp(`^## \\[${heading.replace(/\./g, '\\.')}\\].*$`, 'm');
  const m = re.exec(text);
  if (!m) return null;
  const rest = text.slice(m.index + m[0].length);
  const end = rest.search(/^## \[/m);
  return (end === -1 ? rest : rest.slice(0, end)).trim();
};

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'notes') {
  const body = section(fs.readFileSync(CL, 'utf8'), arg);
  if (!body) { console.error(`No CHANGELOG section for ${arg}`); process.exit(1); }
  console.log(body);
} else if (['patch', 'minor', 'major'].includes(cmd) || /^\d+\.\d+\.\d+$/.test(cmd || '')) {
  const pkgPath = path.join(ROOT, 'package.json');
  const pkg = readJSON(pkgPath);
  const [ma, mi, pa] = pkg.version.split('.').map(Number);
  const next = /^\d/.test(cmd) ? cmd : cmd === 'major' ? `${ma + 1}.0.0` : cmd === 'minor' ? `${ma}.${mi + 1}.0` : `${ma}.${mi}.${pa + 1}`;
  let text = fs.readFileSync(CL, 'utf8');
  const unreleased = section(text, 'Unreleased');
  if (!unreleased) { console.error('CHANGELOG.md has nothing under "## [Unreleased]". Describe the changes first.'); process.exit(1); }
  const date = new Date().toISOString().slice(0, 10);
  text = text.replace(/^## \[Unreleased\]\s*$/m, `## [Unreleased]\n\n## [${next}] - ${date}\n`);
  fs.writeFileSync(CL, text);
  pkg.version = next;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  const lockPath = path.join(ROOT, 'package-lock.json');
  if (fs.existsSync(lockPath)) {
    const lock = readJSON(lockPath);
    lock.version = next;
    if (lock.packages?.['']) lock.packages[''].version = next;
    fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
  }
  const r = build();
  console.log(`Prepared v${next} (build ${r.build}). Next: git checkout -b release/v${next}; commit; open a PR. Merging it publishes the release.`);
} else {
  console.error('Usage: npm run release -- patch|minor|major|x.y.z   or   node scripts/release.mjs notes <version>');
  process.exit(1);
}
