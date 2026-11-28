---
phase: 115-lint-exit-zero
plan: 01
subsystem: lint
tags: [lint, dead-code, housekeeping, zero-behavior-change]
requires: ["114-01 (baseline 2836/0, lint census post-114)"]
provides: ["lint exit 0 standing gate (all 88 census errors fixed)", "verified-deleted dead sha256File duplicate", "D-12-annotated source-scrape pins"]
affects: [export/, server.js, src/, test/]
tech-stack:
  added: []
  patterns: ["catch { /* stays null */ } catch-body emptying", "repo void _x rest-omit precedent", "{n} regex quantifiers on source-scrape pins"]
key-files:
  created: []
  modified: [export/backup.js, export/restore.js, export/ftp.js, export/s3.js, export/smb.js, server.js, src/pages/backup.js, src/actions/actions.js, src/pages/mappings.js, src/pages/settings.js, 24 test files]
decisions:
  - "restore.js repairFromSnapshot dirs param dropped WITH the dead 4th arg at all 9 call sites (param never read)"
  - "server.js:3148 rest-omit destructure uses the repo's existing void _x precedent (server.js:10639) instead of any eslint-disable"
  - "Two drifted source-scrape pins updated + D-12 annotated same-commit (tzPreselect import pin, tick capture-locals pin)"
metrics:
  duration: ~75 min
  completed: 2026-11-28
  tasks: 3
status: complete
actuals:
  tokens: 32000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: b14a76da16e8606c66e346284a8fb5939382fcfb
plan_head_after: 6b8b7532cd04cd6ebc6fa226cfa3a9d00a1bf9c1
---

# Phase 115 Plan 01: Lint Exit 0 Summary

**All 88 eslint errors fixed repo-wide with zero behavior change — `npx eslint .` exits 0; full suite 2836 tests / 0 failures; pins 635/94/64/86 unchanged.**

## Census → Fixed Mapping (88/88)

| Area | Census | Fixed | Commits |
|------|--------|-------|---------|
| export/backup.js | 3 | 3 | aa65f634 |
| export/ftp.js | 2 | 2 | aa65f634 |
| export/restore.js | 10 | 10 | aa65f634 |
| export/s3.js | 2 | 2 | aa65f634 |
| export/smb.js | 2 | 2 | aa65f634 |
| server.js | 12 | 12 | aa65f634 |
| src/actions/actions.js | 2 | 4 (cascade: backupPrevRunId/backupNowRunId orphaned by backupFinishedArrived removal) | 6b8b7532 |
| src/pages/backup.js | 4 | 4 | 6b8b7532 |
| src/pages/mappings.js | 1 | 1 (`ns` — census said annotations.js, live eslint said mappings.js:223) | 6b8b7532 |
| src/pages/settings.js | 1 | 1 | 6b8b7532 |
| test/*.mjs + helpers | ~50 | 51 (incl. client-surfaces + backup-history-client pin fallout) | 6b8b7532 |
| **Total** | **88** | **89 lines-of-error sites** (2 cascade orphans + 2 pin updates beyond census) | |

## The 3 Need-a-Look Verifications (evidence also in commit aa65f634)

1. **restore.js:1544 `dirs` param** — grep: body never reads it; all 9 call sites (1714/1764/2163/2242/2287/2879/2962/3010 pre-edit) passed a dead 4th arg. Dropped param + args same commit.
2. **backup.js:317 `sha256File`** — grep: zero references (live copy restore.js:648 used at 1222/1761/2236/2956); `crypto`/`fs` remain used elsewhere in backup.js → imports kept, function only deleted.
3. **smb.js:725 `SMB2_HDR_FLAGS_REPLY`** — grep: only the definition line; siblings :726-728 untouched.

## Gate Results

- **Lint:** `npx eslint .` → **exit 0** (was 88 errors). Standing proof.
- **Suite:** `npm test` → **2836 tests / 2805 pass / 0 fail / 31 skipped** (2 consecutive full runs, both 0 fail — better than the [0, ≤1 transient] gate; zero documented failures, zero contention sightings).
- **Pins:** data-a 635 / data-v 94 / data-r 64 / verbs 86 — **unchanged** (assertions in i18n-shell:349 / i18n-toast:301 et al. pass inside the full run). No pin shift to annotate.

## Diff Audit (zero behavior change proof)

Every hunk in both commits classified; **all fall inside the plan's allowed classes**:

| Class | Sites |
|-------|-------|
| (a) unused binding/import/param removal | 62 no-unused-vars + 2 cascade orphans |
| (b) catch-body emptying (`catch {`) | server.js ×6 (scope ×5, liveProject), backup.js:804 skipped, ftp.js:473/608, s3.js:390, backup.js:463 |
| (c) dead-assignment drop (dead initializer / write-only state) | backup.js:228 mtime, restore.js twin `snapshot` ×2, smb.js:262 trailing `off +=`, smb-mock treeConnected |
| (d) `{n}` regex quantifier (semantics-verified) | 13 no-regex-spaces (ftp-wiring ×5 incl. twin regex, smb-wiring ×3, governance-console ×5) + 2 tolerant-form pin regexes |
| (e) `\/` escape removal | s3.js:66 (1) |
| (f) verified deletions (3 need-a-look) | restore.js dirs param+args, backup.js sha256File, smb.js SMB2_HDR_FLAGS_REPLY |
| Pin annotation (D-12, same commit as shift) | backup-history-client: tzPreselect-import pin + tick capture-locals pin → doesNotMatch with v3.10 comment |

**Violations: 0. Reverts: 0.**

## Deviations from Plan

1. **[Rule 3 — blocking] Two source-scrape pins asserted lint-dead code; updated same-commit with D-12 annotations:**
   - test/client-surfaces.test.mjs:243 scraped `const runNowCard = \w+ => {` — now tolerates the paramless form `(?:\w+ |\(\) )?`.
   - test/backup-history-client.test.mjs:71 pinned backup.js's dead `tzPreselect` import; :417-419 pinned the tick's dead capture locals (backupPrevStage/backupPrevRunId/backupFinishedArrived — write-only since UAT round-9 retired the invalidation). Both rewritten as absence-pins with v3.10 annotation comments, amended into 6b8b7532 (same-commit rule).
2. **[Rule 1 — bug] Cascade orphans beyond the census:** removing `backupFinishedArrived` (census anchor) orphaned `backupPrevRunId`/`backupNowRunId`; both deleted (zero readers). Same class (a).
3. **Census drift:** `ns` lives in src/pages/mappings.js:223, not src/annotations.js (plan pre-authorized re-deriving from live eslint output).
4. **server.js:3148 `_wsId`/`_logoUrl`** — rest-omit destructure can't be "deleted"; used the repo's existing `void _x` precedent (server.js:10639) rather than an eslint-disable (zero behavior change, matches house style).

## Verification Commands (with results)

- `npx eslint .` → exit 0 ("LINT_EXIT_0_REPOWIDE")
- `npm test` ×2 → 2836/2805/0/31 both runs
- touched-cluster suites: smb/ftp/governance 108/108 pass; 13 other touched files 165 pass / 0 fail / 4 skipped; client-surfaces 13/13; backup-history-client + settings-tz-combobox 37/37
- `node --test test/catalogue.test.mjs` → 27/27 (pin catalogue green)

## Self-Check: PASSED

- Commits aa65f634, 6b8b7532 exist on main (git log verified).
- LINT-01 + LINT-02 satisfied; no stubs introduced (only dead code removed); no new npm deps; zero eslint-disable comments.
