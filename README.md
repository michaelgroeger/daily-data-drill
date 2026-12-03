# Daily Data Drill

Offline daily practice for data management, data engineering, Databricks, system design, time series, SQL and Python. A static PWA: no backend, no build step, no tracking.

## Install on your phone (once, ~3 minutes)

A home-screen app that works offline needs to be served over HTTPS once. GitHub Pages is the simplest option:

1. Create a new GitHub repo (e.g. `daily-data-drill`) and upload all files in this folder to it.
2. Repo → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)` → Save.
3. Open `https://michaelgroeger.github.io/daily-data-drill/` on your phone.
   - iPhone (Safari): Share → Add to Home Screen.
   - Android (Chrome): ⋮ → Install app.
4. Open it once from the home screen while online. From then on it works in airplane mode.

Other options: Netlify Drop (drag the folder onto app.netlify.com/drop) or Cloudflare Pages work the same way.

## Moving from the old address (Lakehouse Daily)

The old address stopped working when the repository was renamed, but an installed copy still opens from its offline cache.

1. In the **old** app, make a backup: Settings → Download file.
2. Open https://michaelgroeger.github.io/daily-data-drill/ in Chrome (or Safari) and install it.
3. Check your streak and XP. If they are missing (iPhone keeps each installed app separately), use Settings → Restore.
4. Remove the old icon. **Do not tick "also delete data"** when Android asks: both apps share the same stored progress.

## How it works

- **Daily drill (5):** today's question (same all day), plus up to 3 reviews that are due, filled with new questions.
- **Spaced repetition:** a correct answer moves a card up a box (review after 1, 2, 4, 8, 16, 32 days); a miss sends it back to box 0 and it is due again today. "Mastered" = box 3 or higher.
- **XP & levels:** 5 + 5 × difficulty per correct answer, plus up to +10 combo bonus. Levels go Landing zone → Bronze → Silver → Gold → Serving layer → Platform engineer → Lakehouse architect → Principal.
- **Streak and daily goal:** the streak goes up on days when you reach the daily goal (default 5, set in Settings). Every 7 streak days earns a freeze (at most 2) that covers a missed day automatically. The streak can be hidden.
- **Achievements and wager:** 19 achievements for learning behaviour, and an optional 7-day wager (+100 XP; nothing is lost if it ends). Settings also shows your habits over the last 4 weeks versus the 4 before. Everything stays on the device.
- **Formats:** multiple choice, put-in-order, matching, typed output (type what code prints or returns) and recall (answer freely, reveal, rate yourself Again / Hard / Good / Easy: Again resets the card, Hard keeps its box, Good moves up one, Easy two).
- **Keyboard:** 1–4 to pick (or to rate a recall card), Enter to check/next, Esc to go home.
- **Progress** is stored on the device in IndexedDB (with a localStorage mirror), plus an append-only review log and a snapshot of each day's starting state (last 7 kept). The app asks the browser for persistent storage; Settings shows the result, space used, last backup and lets you restore a snapshot. After 14 days without a backup the home screen shows a one-line reminder. In Settings, use "Copy progress" or "Download file" to back up or move progress to another device; restoring validates the backup first and keeps the previous progress as a safety snapshot.

## Adding your own questions

Questions live in `content/<domain>/<unit>.json` (schema: `content/schema.json`, units and domains: `content/units.json`). Each file is `{domain, unit, questions:[...]}`.

```json
{"id":"my1","domain":"databricks","unit":"delta","format":"mcq","difficulty":2,
 "q":"Question?","o":["Correct answer first","Wrong","Wrong","Wrong"],
 "x":"Why (explanation).",
 "source_url":"https://docs.databricks.com/...","source_title":"Docs: topic","verified_at":"2026-12-02"}
```

- `format`: `mcq` (`o`, first option is correct, shuffled on screen), `ord` (`it`, items in correct order) `mat` (`p`, `[left, right]` pairs), `out` (`code` plus `a`, the accepted typed answers, first one shown on a miss; produce it by running the code) or `recall` (`answer`, the model answer). Optional `code` shows a code block.
- **Wording:** describe the situation first (what you have, the constraint), then ask a full question: "Given …, which … would you use?", not "Best way to …?" or "Fix?". Define every symbol, table, column and abbreviation the question or an option uses (`T`, `N`, `R`, `$1`). A reader who knows the topic should understand the question without seeing the options.
- A question needs `source_url`, `source_title` and `verified_at`, or `"draft": true` (counts as unfinished).
- Ids are stable forever: never reuse or change one, progress is keyed on it. Set `"retired": true` instead of deleting.

After editing, run `npm run build` (stamps the manifest, the version/build id and the service-worker cache name; CI fails if you forget) and add a line to `CHANGELOG.md` under **Unreleased**. Installed copies update the next time the app is opened online; a banner offers a reload once the new version is installed.

## How content updates reach the phone

Merging a content PR deploys it with GitHub Pages (usually within a minute or two; the CDN can lag up to ~10 minutes). The app compares `content/manifest.json` on launch and when you return to it, fetches only changed files, checks their sha256 and swaps the whole set in one IndexedDB write, then shows a toast. If a download fails or a checksum does not match, the previous set stays in use and it tries again next time. App code changes (`index.html`) still arrive as a new app version with the reload banner.

## Tests

`npm run validate` checks the content, `npm run e2e` runs the end-to-end tests (Playwright; first time: `npx playwright install chromium`, or reuse your Chrome with `PW_CHANNEL=chrome npm run e2e`). The e2e tests use a small mocked content set, so they do not break when questions change; the offline test uses the real service worker and real content. CI runs both on every PR.

## Contributing

Content rules (question format, wording, sources, ids) are in [CONTRIBUTING.md](CONTRIBUTING.md). [CLAUDE.md](CLAUDE.md) guides Claude sessions.

## Versions and releases

- The app version (`v0.1.0`) lives in `package.json`; the home screen footer and *Settings* show **version, build id and content id**, e.g. `v0.1.0 · build 7711cba2 · content 97b8820`. The build id changes with any change to the app or content, so it tells you exactly which state your phone runs. *Check for updates* in *Settings* forces a check.
- Every user-visible change goes under **Unreleased** in `CHANGELOG.md` (CI enforces it for PRs touching the app or content; label `skip-changelog` to bypass).
- To release: `npm run release -- patch|minor|major` (moves Unreleased to the new version, bumps `package.json`, rebuilds), commit on a `release/vX.Y.Z` branch, open a PR. When it merges, `release.yml` tags `vX.Y.Z` and creates a GitHub release with the notes and a zip of the deployable files.
- **Roll back:** revert the PR on `main`, or restore the files of an older release zip, and run `npm run build`; phones pick up the older build on the next online launch.
- GitHub Pages serves `main`, so a merged change is live even before it is released; the release marks a tested state.

## Files

- `index.html` – the app (UI and logic)
- `content/` – question files, `schema.json`, `units.json`, generated `manifest.json`
- `scripts/build.mjs` – stamps `content/manifest.json`, the version/build id in `index.html` and the cache name in `sw.js`
- `scripts/validate.mjs`, `scripts/coverage.mjs`, `scripts/check-links.mjs` – content checks that CI runs (`npm ci` first); `coverage` shows progress against the v1.0 targets
- `sw.js` – service worker for offline caching
- `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` – install metadata
