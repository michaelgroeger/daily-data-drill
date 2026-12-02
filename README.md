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
- **Progress** is stored in the browser's localStorage on that device. Use "Back up or move progress" to copy/download it and restore it on another device.

## Adding your own questions

Edit `questions.js`. Each entry needs a unique `id`, a topic key from `TOPICS`, a difficulty `lv` (1–3), the question `q`, an explanation `x` and search keywords `k`.

```js
{id:'my1',t:'mcq',tp:'delta',lv:2,q:'Question?',o:['Correct answer first','Wrong','Wrong','Wrong'],x:'Why.',k:'search words'},
{id:'my2',t:'ord',tp:'arch',lv:1,q:'Put in order',it:['First','Second','Third'],x:'Why.',k:'...'},
{id:'my3',t:'mat',tp:'olap',lv:2,q:'Match',p:[['Left A','Right A'],['Left B','Right B']],x:'Why.',k:'...'}
```

The first option of an `mcq` is always the right one; options are shuffled on screen. Optional `code:'...'` shows a code block under the question.

**After editing (or adding a question file to `ASSETS`), bump `VERSION` in `sw.js`** (e.g. `lakedrill-v2`) so installed copies pick up the change. They update the next time the app is opened online, and use the new version from the launch after that.

## Files

- `index.html` – the app (UI and logic)
- `questions.js` – Databricks & lakehouse questions (93)
- `questions-pg.js` – PostgreSQL & SQL questions (54)
- `questions-py.js` – Python questions (51)
- `sw.js` – service worker for offline caching
- `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` – install metadata
