---
phase: 136-screenshot-pipeline
plan: 02
subsystem: wiki-screenshot-pipeline
tags: [playwright, manifest, pure-data, node-test, selectors, annotations, npm-scripts]

# Dependency graph
requires:
  - phase: 136-screenshot-pipeline (136-01)
    provides: the <figure>/<figcaption> legend contract the corpus will carry under each PNG
provides:
  - scripts/wiki-screenshots.manifest.mjs — frozen VIEWPORT (1440×900 @ DPR 2) and SHOTS[12], import-free
  - Twelve capture declarations with WEB-keyed routes, declarative click/fill steps and numbered targets
  - test/wiki-screenshots.test.mjs — static contract (completeness, routes, targets, selector vocabulary, steps, purity, npm wiring)
  - npm run wiki:screenshots entry point, provably outside npm test
affects: [136-03 (orchestrator consumes SHOTS/VIEWPORT), 136-04 (phase-gate fence imports SHOTS), 136-05 (EN/FR legends derive from target labels), 136-06 (review record)]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 3949
  tasks: 3
  commits: 3
  plan_head_before: e13565db4dd9d10c4cc1fc4244605b01085ccb70
  plan_head_after: e9eba9e3423e007b8a8d388564e7a770245d2b17

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Manifest as inert data: zero imports, frozen exports, so npm test can police captures without a browser (D-08)"
    - "Declarative capture steps ({ click, waitFor } / { fill, value }) — every Playwright call stays in the orchestrator"
    - "Selector vocabulary enforced by a positive attribute whitelist, not a negative test-id substring check"

key-files:
  created:
    - scripts/wiki-screenshots.manifest.mjs
    - test/wiki-screenshots.test.mjs
  modified:
    - package.json

key-decisions:
  - "The twelve slugs are asserted as an explicit literal array, so a dropped or renamed capture fails loudly instead of shrinking the suite's scope"
  - "Selector vocabulary is a positive whitelist (data-a/data-in/data-r/data-sec/data-tab/data-v/data-k/data-id) — an invented hook fails, which is what Pitfall 8 asks for"
  - "Purity is proven by scanning the manifest source for import/require(, not by trusting the file's comment"
  - "Legend labels were authored here for the entries the plan did not spell out (settings, teams, notifications, webhooks, API keys, TFA); 136-05 translates these, it does not invent new wording"
  - "REQUIREMENTS.md left untouched: WIKI-10's deliverable is the script (136-03) and WIKI-11's annotation half lands in 136-04/05 — same precedent as 136-01"

patterns-established:
  - "assertSelector() in the suite is the single gate for every selector — targets, waitFor and step selectors all pass through it"

requirements-completed: [] # WIKI-10 closes with 136-03 (the script); WIKI-11 spans 136-01/02/04/05
requirements-partial: [WIKI-10, WIKI-11]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Twelve captures declared as inert, language-keyed data with real selectors and numbered annotation targets"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#completeness: exactly the twelve declared captures, each in English"
        status: pass
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#targets: 2–4 numbered, labelled boxes with real selectors"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every declared selector belongs to the attribute vocabulary the app actually emits"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#selector vocabulary: only the attributes the app emits"
        status: pass
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#route discipline: workspace placeholder and project KEY, never an id"
        status: pass
    human_judgment: false
  - id: D3
    description: "npm run wiki:screenshots exists and npm test provably never reaches the capture pipeline"
    requirement: WIKI-10
    verification:
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#npm run wiki:screenshots is wired, and npm test never runs it"
        status: pass
      - kind: unit
        ref: "test/wiki-screenshots.test.mjs#purity: the manifest has no imports, so npm test never loads a browser"
        status: pass
    human_judgment: false

# Metrics
duration: 17min
completed: 2026-12-01
status: complete
---

# Phase 136 Plan 02: Screenshot Manifest Summary

**Twelve captures declared as frozen, import-free data — 1440×900 DPR-2 viewport, WEB-keyed routes, numbered annotation targets taken verbatim from the verified selector inventory — with a static contract suite and a `npm run wiki:screenshots` entry point that `npm test` provably cannot reach.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-01T21:52:17Z
- **Completed:** 2026-12-01T22:09:08Z
- **Tasks:** 3
- **Files modified:** 3 (2 created, 1 modified)

## Accomplishments

- `scripts/wiki-screenshots.manifest.mjs` exports two frozen values and nothing else: `VIEWPORT` (`1440×900`, `deviceScaleFactor: 2` — D-09) and `SHOTS`, the twelve captures in a fixed order. Zero imports, zero side effects, so the file is loadable by `node --test` without ever touching Playwright (D-08).
- The twelve slugs are final and match the asset basenames: the eight user-guide screens (`projects-and-views`, `tasks`, `settings`, `search-command-palette`, `templates`, `members-roles`, `teams`, `notifications-inbox`) plus the four operator screens `deploy-webhooks`, `deploy-backups-restore`, `mcp-connect-agent` and `deploy-key-custody-totp` (D-15).
- Every entry carries `lang: 'en'` (D-07, keyed by language from day one), a `{slug}` route on the project **key** `WEB`, declarative `steps`, a settling `waitFor`, and 2–4 numbered targets whose `n` is the badge number the corpus legend will reuse (D-05).
- The non-default screens are reached the way a user reaches them — declarative clicks, no invented endpoints: palette via `.topsearch`, templates via `[data-sec="templates"]` → new → fill `#tpl-title` → save, webhooks via project settings → `[data-v="webhooks"]`, API keys via `[data-sec="apikeys"]`, TFA via `[data-sec="tfa"]`.
- `test/wiki-screenshots.test.mjs` grew from the tracer to eight static contracts: completeness against an explicit slug literal, route discipline (no `p1`-style id segment), 2–4 ordered numbered targets with labels, the emitted-attribute whitelist, declarative step shape, source-level import purity, and the npm wiring.
- `npm run wiki:screenshots` → `node scripts/wiki-screenshots.mjs`, placed after `seed:json`; `dependencies` untouched, so the phase gate's byte-equality fence still passes.

## Task Commits

1. **Task 1: One manifest entry, end to end (tracer)** — `c3a4ebc8` (feat)
2. **Task 2: The remaining eleven captures plus the full static contract** — `f21d95e9` (feat)
3. **Task 3: Wire `npm run wiki:screenshots` and pin it out of `npm test`** — `e9eba9e3` (chore)

**Plan metadata:** committed with the summary commit (docs).

## Files Created/Modified

- `scripts/wiki-screenshots.manifest.mjs` — the whole capture inventory as data: `VIEWPORT`, `SHOTS` (12 entries), each entry `{ lang, slug, route, steps, waitFor, targets }`, everything frozen.
- `test/wiki-screenshots.test.mjs` — 8 tests: tracer shape, completeness, route discipline, targets, selector vocabulary, steps, purity, npm wiring. `assertSelector()` is the single gate every selector passes through.
- `package.json` — one added line: `"wiki:screenshots": "node scripts/wiki-screenshots.mjs"`.

## Decisions Made

- **Slug completeness is an explicit literal array** rather than a derived count. A capture deleted from the manifest then fails with the missing name instead of silently reducing what the suite covers.
- **Selector vocabulary is a positive whitelist.** `[data-testid="…"]` would pass a bare "contains no test-id" substring check only if it were written that way; the whitelist rejects any attribute outside `data-a/data-in/data-r/data-sec/data-tab/data-v/data-k/data-id` by name, which is the failure mode Pitfall 8 describes.
- **Purity is scanned from source**, not asserted from the comment: no `import` statement, no dynamic `import()`, no `require(`. That is the mechanical guarantee behind "npm test never loads a browser".
- **Labels were authored for the entries the plan left as bare `(n)`**: `settings` (Workspace settings / Appearance / Language), `teams` (A team card / New team / Member and project counts), `notifications-inbox` (All and unread filters / Mark all as read / A notification row), `deploy-webhooks` (Webhooks tab / The endpoint URL / Save the hook), `mcp-connect-agent` (API keys section / Create a key / An existing key — only its prefix is shown), `deploy-key-custody-totp` (Two-factor section / Turn on two-factor). 136-05 translates these into the EN/FR legends; it should not invent different wording.
- **`REQUIREMENTS.md` deliberately untouched.** WIKI-10's deliverable is the script (136-03) and WIKI-11's annotation half lands in 136-04/05, so nothing closes here — the same call 136-01 made, and the project ticks requirement boxes at milestone end.

## Deviations from Plan

None — plan executed exactly as written. The only in-task adjustment was Prettier reformatting the new test file (one long `assert.ok` call) before its commit, which is what the format gate requires.

## Issues Encountered

- **One flake in an unrelated suite.** The first full `npm test` run reported `test/backup-scheduler.test.mjs` → "89-05 overwrite route (BKRST-03)" failing (`0 !== 1`) under `--test-concurrency=2`. It passes 13/13 in isolation (`node --test test/backup-scheduler.test.mjs`) and the immediately following full run was green (3079 tests / 3047 pass / 0 fail / 32 skipped). Nothing in this plan touches the backup scheduler; recorded here so a future reader does not treat it as plan damage.
- `npm run wiki:screenshots` currently fails by design: `scripts/wiki-screenshots.mjs` is 136-03's deliverable. Task 3 wires and pins the entry point only.

## Threat Flags

None beyond the plan's register. The manifest is the new surface T-136-04/T-136-06 already cover: selectors are repo-owned data passed to a CSS parser, and the whitelist test rejects anything outside `[data-*]`/`#id`/`.class`. No credential, key or webhook URL is declared here (T-136-05).

## Known Stubs

None.

## Verification

```
node --test test/wiki-screenshots.test.mjs
→ tests 8, pass 8, fail 0

node --test test/wiki-phase-gate.test.mjs
→ tests 21, pass 21, fail 0   (dependency fence intact: dependencies byte-equal to HEAD)

node -e "...scripts['wiki:screenshots']... "
→ wired: node scripts/wiki-screenshots.mjs

npx prettier --check package.json scripts/wiki-screenshots.manifest.mjs test/wiki-screenshots.test.mjs → all clean
npx eslint scripts/wiki-screenshots.manifest.mjs test/wiki-screenshots.test.mjs → 0 problems

npm test → tests 3079, pass 3047, fail 0, skipped 32   (baseline 3071 + the 8 new)
```

`git diff --stat e13565db..HEAD` lists only `package.json`, `scripts/wiki-screenshots.manifest.mjs`, `test/wiki-screenshots.test.mjs` (322 insertions, 0 deletions).

## Next Phase Readiness

- **136-03** imports `{ SHOTS, VIEWPORT }` and owns every Playwright call: `{slug}` substitution from `GET /api/auth/me`, the declarative steps, `waitFor`, then one `boundingBox()` measurement per target. `steps` and `targets` are already in capture order.
- **136-04**'s manifest-completeness fence can import `SHOTS` from `npm test` — proven inert by the purity test. `docs/wiki/assets/` is still `.gitkeep`-only, so the phase-135 fence remains green until the first PNG lands in that same commit.
- **136-05** writes the EN/FR legends from the target labels recorded here; the numbering is already fixed at 1..n per page.
- No blocker. The one caveat worth carrying: the manifest says nothing about fixtures — 136-03 must create the API-key row **before** the `mcp-connect-agent` capture, or `[data-a="apiKeyAskCreate"]` renders alone in the empty state and target 3 (`.perm-t tbody tr`) has nothing to box.

---

*Phase: 136-screenshot-pipeline*
*Completed: 2026-12-01*

## Self-Check: PASSED

- `scripts/wiki-screenshots.manifest.mjs` and `test/wiki-screenshots.test.mjs` exist; `package.json` carries the new script.
- All three task commits exist: `c3a4ebc8`, `f21d95e9`, `e9eba9e3`.
- Measured commits: `git rev-list --count e13565db..e9eba9e3` = 3 (the metadata commit `58a34f44` sits on top).
