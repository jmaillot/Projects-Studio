---
phase: 121
plan: 03
subsystem: planning-docs, test-hygiene
tags: [archive-hygiene, park-classification, annotate-not-rewrite]
requires: [121-01, 121-02]
provides: [PROJECT.md dispositions, 121-PARK-VERDICTS.md, corrected KNOWN FLAKE headers, PARK-01 answer (no 121.1)]
affects: [122 (SCN-01..03), 124 (reformat), 125 (closure rows)]
tech-stack:
  added: []
  patterns: [annotate-in-place (A1/D-119-6), classification-before-measurement]
key-files:
  created:
    - .planning/phases/121-release-identity-archive-hygiene-park-classification/121-PARK-VERDICTS.md
  modified:
    - .planning/PROJECT.md
    - test/backup-routes.test.mjs
    - test/governance.test.mjs
    - test/locale-registry-fixture.test.mjs
decisions:
  - "All three parks classified chemin déterministe: non — no INSERTED phase 121.1; Phase 122 proceeds directly"
  - "Governance header inconsistency stated honestly: recorded :242 is inside the test at :197; the quoted 'operator-workspaces-members' name belongs to the test at :253"
metrics:
  duration: ~35 min
  completed: 2026-11-29
  tasks: 3
  commits: 3
  plan_head_before: c1fd3563
  plan_head_after: d74b6b0e
actuals:
  tokens: 29000
  tasks: 3
  commits: 3
status: complete
---

# Phase 121 Plan 03: PROJECT.md Purge & Park Classification Summary

Dead PROJECT.md backlog entries purged with one-line dispositions; three R-16 parks classified read-only with verdicts in the phase dir + KNOWN FLAKE headers — zero product code churn proven.

## What Was Done

**Task 1 — PROJECT.md purge (a269a00d).** Annotate-in-place per research A1: the bundled
"Older backlog" line (v3.3 shipped record) replaced by one `Disposition:` line (56-02 closed
v3.2 · chip-input superseded by v3.13 `.pk` rows · Phase 57 grep-verified dangling); the
"Open backlog item: Phase 999.1" line replaced by its dangling disposition (promoted to
Phase 69, closed in v2.6 — grep re-verified against .planning/ and docs/ before writing).
Historical shipped-milestone prose untouched. Two `^Disposition:` lines (verify gate = ≥2).

**Task 2 — park classification (c416a705).** Read-only code reads against the final tree
(archive + purge commits confirmed in first). All three verdicts: **chemin déterministe: non
— absence documentée — fermeture documentée en 125**:
- backup-routes: route catch honest at server.js:10971-10977 (keyed 400/413, logWarn + keyed
  500) — no silent swallow; real test at :534.
- governance: db.tx at server.js:12136; rollback discipline pinned at db-adapter.mjs:636-671
  (sqliteTx + pgTx both rethrow) — failures surface as non-200.
- locale-registry-fixture: scan deterministic (i18n-scan.mjs `main` returns 0/1); contention,
  not code; scripts/i18n-scan.mjs untouched.
**PARK-01 answered: no INSERTED phase 121.1 required; Phase 122 proceeds directly.**

**Task 3 — header corrections (d74b6b0e).** Comment-only edits: backup-routes header now
cites :534 (stale ~:508) with governance cross-refs corrected to :197 + :253 name-mismatch
note; governance header rewritten honestly (:242 is inside the test starting :197; the quoted
name belongs to :253); locale-registry header now cites the scan-gate test at :161. Each
header carries a one-line VERDICT in the locked `chemin déterministe` shape.

## Verification Results

- Dead-entry greps → 0 / 0; `^Disposition:` count = 2 ✓
- 121-PARK-VERDICTS.md: exactly 3 "chemin déterministe" verdicts, each with file:line or
  documented absence + disposition ✓
- `git diff --exit-code src server.js` → exit 0 at Tasks 1-3 and phase end ✓
- Scoped parked-file drift guard (server.js, src, src/api in the header commit) → 0 ✓
- `git rev-parse v3.13` → 3f58550c… unchanged ✓
- `npm test` → 2830 tests / 0 documented failures ✓ (2830 = 2829 baseline + the
  release-identity guard test added by Plan 01). One transient sighting of
  backup-scheduler.test.mjs:197 ("exactly one row for the refused fire", 0 !== 1) under
  full-suite load in a file this plan never touched; isolated rerun 13/13 green; second full
  run 0 failures — consistent with the documented contention family, not a regression.

## Deviations from Plan

None — plan executed as written. (The npm-test transient above is a documented pre-existing
family behavior, out of scope per the plan's own contention records; no code was touched.)

## Self-Check: PASSED

- a269a00d, c416a705, d74b6b0e all in `git log` ✓
- 121-PARK-VERDICTS.md exists ✓; three headers edited ✓; PROJECT.md dispositions present ✓
- Zero product code churn re-confirmed post-commit ✓
