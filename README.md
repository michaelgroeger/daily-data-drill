# Lakehouse Daily

Offline daily practice for Databricks, OLAP and lakehouse questions. A static PWA: no backend, no build step, no tracking.

## Install on your phone (once, ~3 minutes)

A home-screen app that works offline needs to be served over HTTPS once. GitHub Pages is the simplest option:

1. Create a new GitHub repo (e.g. `lakehouse-daily`) and upload all files in this folder to it.
2. Repo → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)` → Save.
3. Open `https://<your-user>.github.io/lakehouse-daily/` on your phone.
   - iPhone (Safari): Share → Add to Home Screen.
   - Android (Chrome): ⋮ → Install app.
4. Open it once from the home screen while online. From then on it works in airplane mode.

Other options: Netlify Drop (drag the folder onto app.netlify.com/drop) or Cloudflare Pages work the same way.

## How it works

- **Daily drill (5):** today's question (same all day), plus up to 3 reviews that are due, filled with new questions.
- **Spaced repetition:** a correct answer moves a card up a box (review after 1, 2, 4, 8, 16, 32 days); a miss sends it back to box 0 and it is due again today. "Mastered" = box 3 or higher.
- **XP & levels:** 5 + 5 × difficulty per correct answer, plus up to +10 combo bonus. Levels go Landing zone → Bronze → Silver → Gold → Serving layer → Platform engineer → Lakehouse architect → Principal.
- **Streak:** goes up on any day you answer at least one question.
- **Formats:** multiple choice, put-in-order, and matching.
- **Keyboard:** 1–4 to pick, Enter to check/next, Esc to go home.
- **Progress** is stored on the device in IndexedDB (with a localStorage mirror), plus an append-only review log and a snapshot of each day's starting state (last 7 kept). The app asks the browser for persistent storage; "Backup & storage" shows the result, space used, last backup and lets you restore a snapshot. After 14 days without a backup the home screen shows a one-line reminder. Use "Copy progress" or "Download file" to back up or move progress to another device; restoring validates the backup first and keeps the previous progress as a safety snapshot.

## Adding your own questions

Questions live in `content/<domain>/<unit>.json` (schema: `content/schema.json`, units and domains: `content/units.json`). Each file is `{domain, unit, questions:[...]}`.

```json
{"id":"my1","domain":"databricks","unit":"delta","format":"mcq","difficulty":2,
 "q":"Question?","o":["Correct answer first","Wrong","Wrong","Wrong"],
 "x":"Why (explanation).",
 "source_url":"https://docs.databricks.com/...","source_title":"Docs: topic","verified_at":"2026-12-02"}
```

- `format`: `mcq` (`o`, first option is correct, shuffled on screen), `ord` (`it`, items in correct order) or `mat` (`p`, `[left, right]` pairs). Optional `code` shows a code block.
- A question needs `source_url`, `source_title` and `verified_at`, or `"draft": true` (counts as unfinished).
- Ids are stable forever: never reuse or change one, progress is keyed on it. Set `"retired": true` instead of deleting.

After editing, run `node scripts/build-manifest.mjs` and **bump `VERSION` in `sw.js`** so installed copies pick up the change. They update the next time the app is opened online, and use the new version from the launch after that.

## Files

- `index.html` – the app (UI and logic)
- `content/` – question files, `schema.json`, `units.json`, generated `manifest.json`
- `scripts/build-manifest.mjs` – regenerates `content/manifest.json`
- `scripts/validate.mjs`, `scripts/coverage.mjs`, `scripts/check-links.mjs` – content checks that CI runs (`npm ci` first); `coverage` shows progress against the v1.0 targets
- `sw.js` – service worker for offline caching
- `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` – install metadata
