# Changelog

All notable changes to Lakehouse Daily. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions follow [Semantic Versioning](https://semver.org/) while below 1.0:

- **0.MINOR.0**: new feature or behaviour change in the app (new screen, storage change, new format).
- **0.x.PATCH**: content-only changes (questions, sources, fixes) and small bug fixes.
- **1.0.0**: the release checklist in [#21](https://github.com/michaelgroeger/lakehouse-daily/issues/21) is green.

Write user-visible changes under **Unreleased** in every PR that touches the app or the content (CI checks this).
To cut a release: `npm run release -- patch|minor|major`, open a PR; merging it tags and publishes the release.
The version and build id are shown at the bottom of the home screen.

## [Unreleased]

### Added
- System design deck, part 1: 20 sourced questions on reliability patterns, SRE and observability, caching, and partitioning, hashing and quorums (AWS Builders' Library, Google SRE book, Redis and Cassandra docs, Fowler).
- System design deck, part 2: 20 sourced questions on consistency and consensus (Raft, Jepsen, CAP and PACELC), messaging and streaming (Kafka, transactional outbox), estimation and latency numbers, and data-platform design (Kreps, Discord, Debezium). Together with part 1 the deck has 40 questions in 8 units.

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
