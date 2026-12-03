# Contributing content

How to add or change questions. The app is `index.html`; the questions are JSON files under `content/`.

## Workflow

1. Branch from an up-to-date `main`.
2. Edit `content/<domain>/<unit>.json`. **At most about 25 new or changed questions per PR**, so review stays doable on a phone.
3. `npm ci` (first time), then `npm run build && npm run validate && npm run links`.
4. Add a line under **Unreleased** in `CHANGELOG.md`.
5. Open a PR against `main` and fill in the checklist.

## Question format

Each file is `{ "domain", "unit", "questions": [...] }`. The full schema is [`content/schema.json`](content/schema.json); domains and units are in [`content/units.json`](content/units.json).

| Field | Notes |
|---|---|
| `id` | Letters then digits, no hyphen. Stable forever: progress is keyed on it. Never reuse or renumber. |
| `domain`, `unit` | Must match the file and exist in `units.json`. |
| `format` | `mcq`, `ord`, `mat`, `out` or `recall` (below). |
| `difficulty` | 1, 2 or 3. |
| `q`, `code` | The question; `code` is an optional snippet. |
| `x` | Explanation, at least 60 characters: why the answer is right and why the tempting one is wrong. |
| `source_url`, `source_title`, `verified_at` | Required unless `draft` is `true`. |
| `valid_for`, `changed_recently` | For version-specific or recently changed facts. |

| Format | Extra field |
|---|---|
| `mcq` | `o`: 3 to 5 options, **the first is correct** (shuffled on screen) |
| `ord` | `it`: at least 3 items in the correct order |
| `mat` | `p`: at least 3 `[left, right]` pairs, right sides unique |
| `out` | `code`, and `a`: accepted typed answers (first is shown on a miss), at most 6 lines |
| `recall` | `answer`: the model answer shown before self-rating |

### Id prefixes

Use the prefix already used in the unit and take the next free number.

| Domain | Prefixes |
|---|---|
| Databricks & lakehouse | `d` (Delta), `s` (Spark), `p` (performance), `st` (streaming), `u` (Unity Catalog), `l` (architecture), `o` (OLAP), `f` (formats) |
| PostgreSQL & SQL | `pg`; coding `pgc`, typed results `sqo` |
| Python | `py`; coding `pyc`, typed output `pyo` |
| System design | `sd` |
| Data management (DAMA) | `dm` |
| Time series | `ts` |
| Recall questions (any domain) | `rec` |

## Writing the question

- **Situation first, then a full question.** "A nightly job … sometimes runs twice and creates duplicates. Which change fixes this?", not "Best way to avoid duplicates?" or "Fix?".
- **Define everything you use:** symbols (`T`, `N`, `R`), placeholders (`$1`, `____`), tables, columns, variables and abbreviations.
- A reader who knows the topic must understand the question **without looking at the options**.
- Exactly one option is defensibly correct. Wrong options are real misconceptions, not nonsense.
- Do not duplicate an existing question. Search first: `grep -ri "<key term>" content/`.

## Markup

All text fields except `code`, `a` and the source fields understand a small Markdown subset:

- `` `inline code` `` for identifiers, calls, SQL keywords and any answer that is code. SQL and Python are highlighted automatically (the subject decides; elsewhere the content does).
- ```` ```sql ```` or ```` ```python ```` fenced blocks in explanations and model answers.
- `**bold**`.

A put-in-order line that is code goes entirely in backticks, which keeps its indentation. Options of a matching question are shown without backticks (a drop-down cannot style them). Do not put backticks in `code` or in typed answers `a`.

## Sourcing rules

- `source_url` must be a **primary source**: official documentation (postgresql.org, docs.python.org, peps.python.org, docs.databricks.com, docs.delta.io, spark.apache.org, kafka.apache.org), the original paper or book, or an established engineering source (AWS Builders' Library, Google SRE book, Jepsen, use-the-index-luke.com, modern-sql.com, engineering blogs such as Stripe, Discord or Cloudflare). No Medium or SEO blogs, no AI summaries, no community forum as the only source.
- Deep-link to the section that states the fact. **Open the page and confirm the fact is there** before setting `verified_at`. If you could not, set `"draft": true` instead.
- Evergreen facts link to the current docs; version-specific facts link to a pinned version and set `valid_for`.
- **Code questions:** produce every output by running the code. Say in the PR what it ran on.
- **Books:** write in your own words. Never copy text or figures into this repository. Cite chapter and section in `source_title`.

## Retiring a question

Never delete one. Set `"retired": true` and add its id to `content/retired-ids.txt`. It leaves the queue and keeps its history.

## Releases

See "Versions and releases" in the [README](README.md).
