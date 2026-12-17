---
phase: 190-campaign-close
plan: 190-03
subsystem: backup
tags: [backup, security, visibility, f17, fail-closed, mcp, rest]
requires: []
provides:
  - "Shared fail-closed per-run backup visibility predicate (src/core/backup-visibility.js: parseRunScope + backupRunVisible) wired into every backup_runs reader/mutator — REST unified ?all=1, legacy manual/task history, /current, rotation-preview, REST verify-checksum, MCP list_backup_runs, MCP verify_backup_checksum"
affects: [server.js, mcp.js]
tech-stack:
  added: []
  patterns: ["deps-injected pure predicate module (no server.js/mcp.js imports — no circular dep)", "instanceTier posture stated at each call site ('admin' for metadata history, 'operator' for gated surfaces)", "red-first TDD cells per surface"]
key-files:
  created:
    - src/core/backup-visibility.js
  modified:
    - server.js
    - mcp.js
    - test/backup-scheduler.test.mjs
    - test/backup-download.test.mjs
    - test/backup-checksum.test.mjs
    - test/backup-rotation-preview.test.mjs
    - test/backup-routes.test.mjs
    - test/mcp-ops.test.mjs
decisions:
  - "instanceTier parameter keeps each surface's pre-existing instance-scope posture explicit: history metadata views stay instance-admin-only (WR-02/WR-04), /current + rotation-preview + both verify surfaces + MCP list ride the operator gate"
  - "verify refusal joins the missing-filename guard (keyed restoreArchiveMissing / toolError 'gone from both destinations' + audit) BEFORE any write — no existence oracle"
  - "rotation-preview filters rows through the predicate BEFORE the noRuns check and derives the newest-verified exclusion anchor from the VISIBLE list (T-87-07 preserved)"
  - "MCP list_backup_runs drops its verbatim visible() replica for the shared predicate — parity by construction"
metrics:
  duration: ~25 min
  completed: 2026-12-17
status: complete
plan_head_before: 221253238599d2a4f4137c66a63c68f2b9ca4656
plan_head_after: 8b9b3555c8457bccca18e499bef2400bdd83e3e5
commits: 6
actuals:
  tokens: 108000
  tasks: 3
  commits: 6
---

# Phase 190 Plan 03: Shared Backup Visibility Predicate (F17) Summary

**One-liner:** One fail-closed per-run backup visibility predicate (`src/core/backup-visibility.js`) now guards every backup_runs reader/mutator — REST unified `?all=1` + legacy history, `/current`, rotation-preview, REST verify-checksum, MCP `list_backup_runs` + `verify_backup_checksum` — closing audit finding F17 (foreign-workspace/unparseable-scope run metadata leaks and foreign checksum writes).

## What Was Built

- **`src/core/backup-visibility.js`** (new): `parseRunScope(raw)` (string → JSON, object pass-through, else null) + `async backupRunVisible(scopeOrRaw, deps)` with injected deps `{ db, membershipOf, isInstanceAdmin, user, superAccess, instanceTier = 'admin' }`. Semantics mirror the unified-list predicate verbatim: fail-closed parse, kind-less → invisible, instance rides the caller's tier, workspace needs live membership or super-access, project needs super-access or a membership in a workspace whose stored doc contains the project id, any other kind → invisible. Dropped, never error'd (T-92-01 posture).
- **server.js**: unified `?all=1` inline `visible()` closure and the instance-rows-only `legacyVisibleRows` (THE F17 leak) replaced by the shared predicate through one `runVisDeps` (`instanceTier: 'admin'` pins WR-02/WR-04); `/current` answers the keyed `{ stage: 'idle' }` payload to a non-member operator; rotation-preview filters rows before the `noRuns` check and derives `newestVerifiedId` from the visible list; REST verify-checksum selects `scope` and refuses invisibly-keyed before any write.
- **mcp.js**: `list_backup_runs` drops its verbatim `visible()` replica for the shared predicate; `verify_backup_checksum` selects `scope` and throws the keyed toolError before `verifyChecksum`.
- **Golden legacy snapshot + WR-02/WR-04 pins** (`test/backup-routes.test.mjs`) byte-identical — untouched.

## Red-First Observations (measured, per cell)

| Cell (test file) | Pre-fix (RED) | Post-fix (GREEN) | Red commit | Fix commit |
| --- | --- | --- | --- | --- |
| Task history hides foreign-workspace + unparseable-scope rows (backup-scheduler) | `['f17-broken','f17-foreign','f17-own']` — both leaks present | `['f17-own']` | `ea542430` | `d3ce327b` |
| Manual history hides foreign-workspace row (backup-download) | foreign row present | row dropped | `ea542430` | `d3ce327b` |
| REST verify refuses foreign/unparseable, no checksum write (backup-checksum) | `200` where `404` expected | 404 keyed + audit, `checksum_ok` null | `c9363cc2` | `57e24c0e` |
| Rotation-preview hides foreign/unparseable runs (backup-rotation-preview) | rows bucketed + projected (`groups`, total 0 projected) | `{ noRuns: true }`, rows untouched | `c9363cc2` | `57e24c0e` |
| `/current` idle to non-member operator (backup-routes) | run state disclosed (`collecting` + scope) | `{ stage: 'idle' }` | `c9363cc2` | `57e24c0e` |
| MCP verify refuses foreign/unparseable, no checksum write (mcp-ops) | `ok:false` RESULT written (`checksum_ok=0`) | keyed toolError, no write | `fbb00433` | `8b9b3555` |

## Verification (all commands from the plan, run and passing)

- `node --test --test-name-pattern='F17|WR-02|WR-04|golden legacy|taskId=manual|history read|all=1' test/backup-scheduler.test.mjs test/backup-download.test.mjs test/backup-routes.test.mjs` → 13 pass / 0 fail (tracer gate re-run end-to-end after Task 1, and re-run after Tasks 2–3).
- `node --test test/backup-checksum.test.mjs test/backup-rotation-preview.test.mjs test/backup-routes.test.mjs` → 36 tests, 34 pass / 0 fail / 2 skipped (env-gated MinIO).
- `node --test test/mcp-ops.test.mjs` → 35 pass / 0 fail (both full-file and `--test-name-pattern='F17'` isolated).
- Extended sweep (not required by the plan): `backup-scheduler + backup-download + mcp.test.mjs + backup-restore.test.mjs` → 170 tests, 167 pass / 0 fail / 3 skipped (env-gated).
- Prettier + ESLint clean on every touched file at each commit.
- Formal `tdd-red-evidence` gate not applicable (plan `type: execute`, `tdd_mode: false`); red measurements recorded in the table above.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Test bug] MCP F17 cell was cross-cell digest-coupled**
- **Found during:** Task 3 GREEN verify
- **Issue:** the cell's happy-tier assertion re-verified `run_verify`, whose archive the PRIOR cell leaves tampered — full-file runs failed (`ok:false`) while isolated pattern runs failed differently (`run_verify` not seeded under name filtering).
- **Fix:** the cell now seeds a self-contained instance-scope run (`run_f17_own`) with its own archive + matching digest — a pure visibility pin.
- **Files modified:** test/mcp-ops.test.mjs
- **Commit:** 8b9b3555

### Out-of-scope observations (logged, not fixed)
- `server.js:12915` doc comment on the restore read surface still references the retired `legacyVisibleRows` name (comment-only staleness; behavior untouched — that surface was not in F17 scope).

## Threat Model Notes (T-190-05/06/07)

- T-190-05 (predicate injection parity): both surfaces consume the SAME module; deps injected, no server.js import in mcp.js.
- T-190-06 (refusal-before-write): REST + MCP verify refuse keyed BEFORE `verifyChecksum`/any `checksum_ok` write; cells pin `checksum_ok`/`checksum_checked_at` remain null.
- T-190-07 (no existence oracle): the visibility refusal joins the missing-filename guard — one keyed response, indistinguishable for missing vs invisible.

## Known Stubs

None.

## Self-Check: PASSED
