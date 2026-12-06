# CLAUDE.md

Guidance for Claude working in this repository.

## What this is

Daily Data Drill (formerly Lakehouse Daily) is the owner's personal, offline-first practice app (a static PWA on GitHub Pages, installed on a phone). It exists to keep the owner sharp and up to date, and to extend their knowledge of:

- data management (DAMA-DMBOK), from an engineering-management point of view **and** with real technical depth
- data engineering and Databricks, system design, time series (storing, processing, analysing)
- SQL and Python, including coding tasks

## What the owner likes

- **Correct content above all.** Check facts against primary sources; verify code answers by running them.
- **Clear questions:** a concrete situation, then a full question. Every symbol, table and abbreviation defined.
- **Releases and versions,** with the version visible in the app so they can confirm which state they are on.
- **Issue → PR → their review and merge.** Work an issue until its PR is open.
- Engagement features that make them want to practise, built on how learning works.
- Plain reports: what changed for them, what was and was not tested.
- Care with cost: they work on a usage budget.
- Being able to open a question's source before answering, to study it first and then answer based on it (#63).

## What the owner dislikes

- **Shaking, jumping or replaying animation** when answering.
- **Vague questions** ("Best way to xyz?") and **undefined terms** (a `<T>` that is never explained).
- Being told something is done or merged when it is not.
- A **time estimate** for the daily drill: "I do not think it is necessary."

Add to these two lists whenever the owner gives new feedback. Record what they said, not what you guess.

## How to work

### At the start of a session
1. `git checkout main && git pull`, then `gh pr list` and `gh issue list`. Do not trust remembered state; if the owner says they merged something, check.
2. Read the **Unreleased** section of `CHANGELOG.md`.

### Doing a task
- Branch from `main`. **Do not stack PRs** on other branches: a stack here once merged into the wrong base and never reached `main`.
- One issue or phase per PR. Do not merge; the owner merges.
- Releases only when asked or when you proposed one and they agreed: `npm run release -- patch|minor`, branch `release/vX.Y.Z`, PR. Merging publishes it. Pages serves `main`, so merged work is live before it is released.
- When asked only for content, do not change app code. Report bugs or missing features as issues written so another model can implement them.
- Do not add dependencies or a build step to the app. `index.html` stays self-contained; `package.json` is only for tooling.

### Checks before a PR
- `npm run build` (stamps the manifest, version and build id), `npm run validate`, `npm run links` for content, `npm run e2e` for app changes (locally: `PW_CHANNEL=chrome npm run e2e`).
- For visual changes, take screenshots at 360 px width and look at them.
- Add a `CHANGELOG.md` line under Unreleased. Follow [CONTRIBUTING.md](CONTRIBUTING.md) for content.

### Known pitfalls
- Parallel PRs conflict in the generated stamps (`index.html`, `sw.js`, `content/manifest.json`): take `main`'s side, then `npm run build`.
- Git can auto-merge `CHANGELOG.md` **wrongly**, filing new entries under a released version. Always check it after a merge.
- `gh pr edit` can fail on this repo; use `gh api -X PATCH repos/{owner}/{repo}/pulls/N`.
- "Closes #1 and #2" only closes #1. Write "Closes #1, closes #2".
- The link check does not notice JavaScript redirects.

### Never
- Rename the storage names (`datadrill.v1` in localStorage, IndexedDB `datadrill`) without a migration: saved progress would be lost.
- Commit anything from `files/` (reference books, ignored by git) or copy their text or figures.
- Reuse or change a question id, or delete a question (retire it).
- Lose the owner's progress: new state fields need defaults in `fresh()`, a merge in `upgrade()` and validation in `parseBackup()`.
- Raise the content schema without thinking about installed apps: they sync new content before they update their code.

## Design rules for the app

Mobile first (360 px), offline, no tracking. Calm motion that respects "reduce motion". No guilt messages, no fake urgency, nothing earned is ever taken away, every session has a clear end.

## When reviewing a pull request

Check in this order: wrong or unsupported answers; unclear wording or undefined terms; changed or reused ids; lost progress or broken backups; offline and service-worker behaviour; missing manifest stamp or changelog line; third-party requests or secrets. Skip style nitpicks.
