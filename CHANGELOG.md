# Changelog

All notable changes to Daily Data Drill (called Lakehouse Daily up to 0.7.0). Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions follow [Semantic Versioning](https://semver.org/) while below 1.0:

- **0.MINOR.0**: new feature or behaviour change in the app (new screen, storage change, new format).
- **0.x.PATCH**: content-only changes (questions, sources, fixes) and small bug fixes.
- **1.0.0**: the release checklist in [#21](https://github.com/michaelgroeger/daily-data-drill/issues/21) is green.

Write user-visible changes under **Unreleased** in every PR that touches the app or the content (CI checks this).
To cut a release: `npm run release -- patch|minor|major`, open a PR; merging it tags and publishes the release.
The version and build id are shown at the bottom of the home screen.

## [Unreleased]

### Added
- A "Read first" link to the question's source on the question card, so you can study the source before you answer. An answer given after opening it counts as open book: a correct one keeps the card where it is instead of moving it up, the "How sure are you?" question is skipped, and the review log marks it (`peek`).

### Removed
- The time estimate ("about X min") on the home screen. The number of due cards stays.

## [0.9.0] - 2026-12-03

### Added
- Code is now formatted and highlighted: SQL and Python snippets, code answers, inline names in questions and explanations (a small built-in Markdown subset: inline code, fenced blocks, bold).

### Fixed
- Put-the-lines-in-order coding tasks keep their indentation.

## [0.8.0] - 2026-12-03

### Changed
- The app is now called **Daily Data Drill** and lives at https://michaelgroeger.github.io/daily-data-drill/ (the old address no longer works). Install it again from the new address.
- Storage was renamed with the app, so progress starts fresh. To keep it, make a backup in the old app and restore it in the new one.
- The offline cache only removes this app's own old versions, not other caches on the same site.
- 65 questions reworded so they describe a situation and ask a full question, and define the symbols, tables and columns they use (for example the `T` in the generic-function question, and R, W and N in the quorum questions). Ids and correct answers are unchanged, so progress carries over.
- Vibration is now off unless you switch it on, and is a single short pulse. The content check rejects questions that end in fragments such as "Best fix?".

### Fixed
- The question card no longer shakes after a wrong answer, and no longer replays its slide-in on every tap.

## [0.7.0] - 2026-12-03

### Added
- 19 achievements for learning behaviour (recall, typed answers, comebacks, mastery, calibration, habits, backups), listed with their dates in Settings.
- 7-day wager: commit from the home screen; after seven further goal days it pays 100 XP. If the streak breaks it just ends; nothing is taken away.
- "Your habits" in Settings: active days, session length, answers per day, reviews on time and review accuracy, last four weeks against the four before (from this device only).
- "Not sure" / "Sure" check buttons (can be switched off): sure and correct earns 3 bonus XP, sure and wrong highlights the explanation, and the home screen shows how often "sure" was right.
- Comeback round: cards missed on an earlier day come first in the daily drill, reviews and Quick 3, with double XP when answered correctly.
- "Why was it tempting?" note after a miss, offered (collapsed) the next time the card appears.

## [0.6.0] - 2026-12-03

### Added
- Session feel: a pulse on correct answers and a small shake on misses, a combo meter that turns into a flame, optional vibration (not on iPhone) and sound (off by default).
- The daily drill ends with a "boss" question of difficulty 3 (when one is due or new) with bonus XP.
- Results screen: new personal bests, a "done for today" line, a teaser for tomorrow's question, "Keep the momentum: 3 more", confetti for a perfect run, and a level-up card.

### Added
- Daily goal (3, 5, 10 or 20 questions) with a filling goal tank, and streak freezes: one is earned every 7 streak days (at most 2) and covers a missed day automatically; covered days are blue in the calendar.
- A single main button that offers the daily drill, then due reviews, then extra practice, with an estimated time from your own answer speed; a "Quick 3" mode.
- Optional due-card badge on the app icon (updates while the app is open; iPhone needs notification permission, no notifications are sent).
- Settings sheet (goal, hide streak, badge, backup, version, storage, snapshots).

### Changed
- The streak now grows on days when the daily goal is reached, not after any single answer. Existing streaks carry over.
- Redesigned home screen: subjects as cards with mastery rings in bronze, silver and gold.

## [0.5.0] - 2026-12-03

### Added
- Typed-answer questions (`out`): type what a Python snippet prints or a SQL query returns. Indentation, spacing around punctuation and phone "smart quotes" are forgiven; case is not. A miss shows the expected output. 12 questions, every answer produced by running the code.
- Recall questions (`recall`): answer in your own words, reveal the model answer and rate yourself Again, Hard, Good or Easy; the rating sets when the card returns. 12 questions across all six subjects.
- The review log records the self-rating, for later use by FSRS.

### Changed
- Content schema is now version 3. An app that has not updated yet ignores the new content until it has, instead of breaking on question types it does not know.

## [0.4.2] - 2026-12-03

### Changed
- PostgreSQL and Python decks: the remaining 83 `draft` questions were checked against their primary source pages and are now verified; six point at a better source. No answers changed.

## [0.4.1] - 2026-12-03

### Changed
- Time series deck: 25 of 26 questions checked against primary sources and no longer `draft`. Corrections: the sensor-layout answer now matches the documented "long/medium" layout, the event-time question is now about event versus processing time, and two unsupported version claims were removed. `ts26` (seasonal baselines for alerting) stays `draft`.
- Data management (DAMA) deck: 29 of 30 questions checked against DAMA-DMBOK2 (2017) chapters and public sources and no longer `draft`. Corrections: the data lifecycle order (disposal branches from store and maintain; "enhance" was missing), the master data hub approaches (registry, transaction hub, consolidated), the data quality activity order, and the stewardship roles, document types and glossary/dictionary/lineage matchings now follow the book's terms. `dm15` stays `draft`.

## [0.4.0] - 2026-12-03

### Added
- Data management (DAMA) deck: 30 questions on the DMBOK framework and governance roles, data quality, metadata, architecture and modeling, and master data, security and lifecycle. Written for an engineering-manager view; marked `draft` until checked against DMBOK2.
- Time series engineering deck: 26 questions on storing (partitioning, BRIN, layouts, retention, compression), processing (windows, late data, gap filling, as-of joins, time zones, idempotent ingestion) and analysing (moving averages, percentiles, counters, time-weighted averages, backtesting). Marked `draft` until each source is checked.
- SQL coding tasks (14) and Python coding tasks (16): read-the-query and what-does-this-print questions plus put-the-lines-in-order tasks. Every result was produced by running the code (Python 3.14; SQLite for standard SQL).

### Changed
- Reviewed all existing questions and answers for correctness. One explanation was outdated and is fixed: `py42` now reflects that Spark 4.2 moves plain Python UDF data in Arrow batches by default.

## [0.3.0] - 2026-12-03

### Added
- System design deck: 40 sourced questions in 8 units, with 28 % ordering and matching questions (reliability patterns, SRE and observability, caching, partitioning and quorums, consistency and consensus, messaging and streaming, estimation and latency numbers, data-platform design). Sources include the AWS Builders' Library, Google SRE book, Raft paper, Jepsen, Kafka docs, the System Design Primer and the Discord engineering blog.

## [0.2.0] - 2026-12-03

Second release: content sync, 87 audited Databricks questions, end-to-end tests and a fix that matters for fresh installs.

### Added
- End-to-end tests (Playwright) on every PR: daily drill, all question formats, offline use, content updates, backup round trip, streak across midnight and skipped days, no horizontal scroll at 360 px, no console errors.
- Content sync: on launch (and when returning to the app) the app checks `content/manifest.json` online, downloads only the files whose checksum changed, verifies their sha256 and stores the complete new set in IndexedDB in one write. A toast reports what arrived ("12 new questions in PostgreSQL & SQL"). Offline, or if anything fails, the last good set keeps working.
- *Check for updates* now also checks for new questions.

### Changed
- The service worker serves `content/` network-first (cache only as the offline fallback), so question updates no longer wait for an app update.
- Retired questions leave the queue but keep their history.
- Audited and sourced 87 of the 93 Databricks and lakehouse questions: each now links to its primary source (docs, specs, Kimball Group, original articles) with a `verified_at` date instead of a Google search. Corrections include: UNDROP recovery window is 7 days by default, Delta checkpoint-frequency claim removed (undocumented), Delta Sharing is now called OpenSharing in the Databricks docs, DLT is now Lakeflow pipelines and AUTO CDC is not available in open-source Spark Declarative Pipelines, approx_count_distinct defaults to 5 % error, file-size guidance matches the autotuned 256 MB to 1 GB targets, Databricks AQE broadcast threshold (30 MB) vs open-source 10 MB, Photon limitations, Spark 4.2 Arrow-optimized Python UDFs, UniForm no longer claims Hudi support. Six questions stay `draft` until a primary source is found.

### Fixed
- The service worker was never registered on a fresh install: the app starts asynchronously (IndexedDB and content load first), so the `load` event had already fired before the registration code ran. Existing installs kept working, but a new install would not have worked offline. Found by the new end-to-end test.

## [0.1.0] - 2026-12-02

First versioned release. Everything built so far:

### Added
- Offline practice PWA: daily drill, spaced repetition (Leitner boxes), XP, levels, streaks; multiple choice, ordering and matching questions.
- 198 questions in three domains: Databricks & lakehouse (93), PostgreSQL & SQL (54), Python (51). 22 are sourced and verified, the rest are marked `draft` until audited.
- Content schema v2: questions as JSON files under `content/<domain>/<unit>.json` with `schema.json`, `units.json` and a generated `manifest.json`. "Go deeper" opens the question's source.
- Progress durability: IndexedDB storage with a localStorage mirror, append-only review log, persistent-storage request, a snapshot of each day's starting state (last 7), backup reminder after 14 days, validated import/restore with an undo copy.
- Version and build id on the home screen, an update banner when a new version has been installed, and a "Check for updates" button.
- CI: content validation, coverage report, source link check (weekly scan opens a `link-rot` issue), Claude Code PR review.
- Release process: this changelog, `npm run release`, and an automatic GitHub release when a version bump merges.
