---
phase: 190-campaign-close
plan: 11
subsystem: mcp-backup-ops + backup-history
tags: [cr-01, in-02, f17, mcp, kept-position, visibility, gap-closure]
requires:
  - Shared fail-closed per-run visibility predicate (src/core/backup-visibility.js, 190-03)
  - REST /api/backup/runs/current F17 mirror (server.js:12586-12600)
  - Legacy task-history visibleRows/historyChrome closures (server.js:12764-12782)
  - gfsKeptPositions/assignGfsBuckets (server.js:5669, export/gfs.js)
provides:
  - MCP get_backup_status per-run visibility check (list-tool visDeps shape, instanceTier 'operator', keyed idle payload)
  - Legacy task-history succeededAsc filtered through visibleRows before gfsKeptPositions (badge math over visible runs only)
  - Red-first regression cells: CR-01 foreign-run idle + source-slice pin (mcp-ops), IN-02 keptPosition shift (backup-scheduler)
affects: []
tech-stack:
  added: []
  patterns:
    - "Byte-mirror posture: the MCP tool replicates REST /current's predicate call shape (keyed idle payload, drop-never-error) — no new audit action for the hidden case"
    - "Source-slice static pin (get_backup_status: { → list_backup_runs: {) beside the behavioral cell, settings-client idiom"
key-files:
  created: []
  modified:
    - mcp.js
    - server.js
    - test/mcp-ops.test.mjs
    - test/backup-scheduler.test.mjs
decisions:
  - "IN-02 fixture carries an older HIDDEN foreign anchor run: assignGfsBuckets hands the task's first-of-year run the yearly bucket, so the plan's two-run fixture left the visible run unshiftable in yearly (observed false GREEN pre-fix); with the anchor the visible run sits in the daily bucket and the shift reproduces (2 !== 1) while the plan's ['kp-own'] rows assertion is preserved verbatim"
  - "get_backup_status visDeps uses ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS (the list_backup_runs shape verified in tree), not the review snippet's ctx.superAccess fallback — the plan's frontmatter truth pins the exact call shape"
  - "server.js prettier churn on an unrelated 190-09 block (PATCH-tx updateDoc reformat) was reverted to HEAD bytes: pre-existing format drift is owned by the phase gate, not this plan's diff"
metrics:
  duration: 13 min
  completed: 2026-12-17
status: complete
estimate:
  tokens: 52000
  tasks: 2
actuals:
  tokens: 2800
  tasks: 2
  commits: 2
plan_head_before: 5e05967a
plan_head_after: 513f0a8f
---

# Phase 190 Plan 11: CR-01 MCP status visibility + IN-02 keptPosition filter Summary

**One-liner:** MCP `get_backup_status` now enforces the shared `backupRunVisible` predicate (list-tool visDeps shape, `instanceTier: 'operator'`) and answers the byte-identical `{ stage: 'idle' }` payload to a non-member operator while a foreign run is the current run state, and the legacy task-history `succeededAsc` badge input selects `scope` and runs through the existing `visibleRows` closure before `gfsKeptPositions` — hidden foreign/unparseable succeeded runs can no longer shift a visible run's `keptPosition` badge.

**Fix commits:** `4c58448c` (task 1, tracer: CR-01 MCP visibility + red-first cell), `513f0a8f` (task 2: IN-02 keptPosition filter + red-first cell).

**New test cell names + red-first observations:**

- Task 1 — `CR-01: get_backup_status answers idle to a non-member operator while a foreign-workspace run is the run state` (test/mcp-ops.test.mjs:1548, child server `projects-mcp-ops-gap-*`): RED 35 pass / 1 fail — pre-fix leak observed verbatim: `{"scope":{"kind":"workspace","id":"ws-190-foreign"},"stage":"archiving","startedAt":...}` vs expected `{ stage: 'idle' }`. GREEN post-fix.
- Task 2 — `IN-02: a hidden foreign succeeded run never shifts a visible run’s keptPosition` (test/backup-scheduler.test.mjs:620): RED 14 pass / 1 fail — `AssertionError: the visible run’s keptPosition is unchanged … 2 !== 1` pre-fix. GREEN post-fix.

**Observed test counts (post-fix):** `node --test test/mcp-ops.test.mjs` → tests 36 / pass 36 / fail 0 / skipped 0 (35 existing + 1 new; re-run twice — tracer feedback gate). `node --test test/backup-scheduler.test.mjs` → tests 15 / pass 15 / fail 0 / skipped 0 (14 existing + 1 new). Prettier-clean on mcp.js + both test files; eslint clean on all four touched files. The plan's two-run keptPosition fixture passed pre-fix (false GREEN — GFS first-of-year yearly precedence); the fixture was corrected (older hidden foreign anchor) before the RED was observed, per the deviation below.

## What Was Done

### Task 1 — MCP `get_backup_status` enforces the shared per-run visibility predicate (tracer, commit 4c58448c)

- `test/mcp-ops.test.mjs` (end of file) — new child-server cell mirroring the backup-routes F17 `/current` cell: own `startServer({ dataDir })` (isolating the in-memory run state from the shared suite's idle assertions); boot admin signs up `ops-gap190@test.local`, grants `backup_operator` via `POST /api/auth/operator/instance-roles`, inserts a boot-workspace membership (API-key authorization only); a foreign workspace row `ws-190-foreign` is inserted via `withDb` (the trigger's scope-existence check reads the workspaces table); the user logs in, creates a read key on the boot workspace, triggers `POST /api/backup/runs` with `{ scope: { kind: 'workspace', id: 'ws-190-foreign' } }` (200 — the claim is synchronous and the state survives completion, so the leak window is deterministic); `handshake(key, srv.base)` + `callTool(key, 'get_backup_status', {}, gapSid, srv.base)` must `deepEqual` `{ stage: 'idle' }`. A static source-slice pin (mcp.js from `get_backup_status: {` to `list_backup_runs: {`) asserts `backupRunVisible(` and `instanceTier: 'operator'`. `finally` stops the child and removes the dataDir.
- `mcp.js:3211-3224` — after `const rs = getRunState(); if (!rs) return { stage: 'idle' };`, the tool builds the list-tool visDeps shape (`{ db, membershipOf, isInstanceAdmin: u => !!(u && u.is_instance_admin === 1), user: ctx.user, superAccess: ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS, instanceTier: 'operator' }`) and returns the byte-identical `{ stage: 'idle' }` when `backupRunVisible({ kind: rs.scope.kind, id: rs.scope.id ?? null }, visDeps)` is false — the REST `/current` byte-mirror (server.js:12592-12600), drop-never-error, no new audit action. The BACKUP_MANAGE gate, D-19 field whitelist and payload construction below are untouched; `list_backup_runs` / `verify_backup_checksum` untouched; `src/core/backup-visibility.js` untouched.

### Task 2 — Legacy task history computes keptPosition over visible succeeded runs only (commit 513f0a8f)

- `test/backup-scheduler.test.mjs` (directly after the F17 task-history cell) — new cell: `makeBackupOp` + `grantBootMembership`; one instance-scope task; a hidden OLDER foreign anchor run (`kp-foreign-old`, `ws_foreign`) claims the yearly bucket so the visible run `kp-own` lands in the DAILY bucket; `before` fixture sanity = 1; a NEWER foreign succeeded run `kp-foreign` is planted; the same GET must return ids exactly `['kp-own']` and `keptPosition.position` equal to `before`. Server stopped in `finally`.
- `server.js:12803-12812` — the legacy task-history `succeededAsc` query now selects `scope` (`select id, scope, created_at from backup_runs where task_id = ? and status = 'succeeded' order by created_at asc, id asc`) and is wrapped in the existing `visibleRows` closure (the same predicate the rows pass through, defined just above at 12764); `const kept = succeededAsc.length ? gfsKeptPositions(task, succeededAsc) : null;` unchanged. Short comment notes hidden succeeded runs never shift visible badges. The manual branch, `historyChrome` scope-stripping and payload projection are untouched (`assignGfsBuckets` reads only `id`/`created_at`; the extra `scope` column is filter-input only).

## Verification

- Red-first per task: task 1 observed RED (foreign scope id + stage leaked over MCP) with all 35 existing cells passing; task 2 observed RED (2 !== 1 badge shift) with all 14 existing cells passing — both after the fixture correction documented below.
- Post-fix: mcp-ops 36/36, backup-scheduler 15/15; task 1's verify re-run end-to-end after commit (tracer feedback gate) — 36/36 again.
- `<fails_when>` criteria checked: post-fix `get_backup_status` returns the keyed idle payload for the foreign run and the source slice carries both pinned literals; the foreign run ids (`kp-foreign`, `kp-foreign-old`) never appear in the history rows and the visible run's position never moves; no existing cell regressed in either suite.
- Prohibitions honored: gate/payload/whitelist shapes byte-preserved; no keyed error on the hidden case; no new audit action; `historyChrome`/manual branch untouched; no files outside the plan's four touched.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] IN-02 fixture correction: added an older hidden foreign anchor run**
- **Found during:** Task 2 (the plan's fixture as written passed pre-fix — false GREEN)
- **Issue:** `assignGfsBuckets` hands a task's FIRST-of-year run the `yearly` bucket (export/gfs.js:56-71). With only `kp-own` (T) and `kp-foreign` (T+50s) seeded, the visible run held `yearly` position 1 and the hidden newer run landed in a different (`daily`) bucket — no shift was observable, so the red-first requirement could not be met as specified.
- **Fix:** seeded an older hidden foreign anchor (`kp-foreign-old` at T, `ws_foreign`) before `kp-own` (T+10s), pushing the visible run into the `daily` bucket where the planted newer foreign run CAN shift it. The anchor stays hidden, so the plan's `['kp-own']` rows assertion and `before = 1` fixture sanity hold verbatim; RED (2 !== 1) then observed pre-fix.
- **Files modified:** test/backup-scheduler.test.mjs (cell comment + one extra seedRun)
- **Commit:** 513f0a8f

### Observations (no action taken)

- `prettier --write server.js` (needed for the new `visibleRows` wrapping) also reformatted an unrelated pre-existing block (190-09's PATCH-tx `updateDoc` call at server.js:14634) — reverted to HEAD bytes so this plan's diff stays scoped; note that `server.js` at HEAD already fails `prettier --check` (pre-existing since 190-09, owned by the phase-level format gate).
- mcp.js needed the same prettier pass for the multi-line visDeps object; no unrelated hunks were touched there.

## Threat Model Mitigations Applied

- **T-190-20** (Information Disclosure, `get_backup_status`, critical): shared predicate enforced with the list-tool visDeps shape and `instanceTier: 'operator'`; byte-identical keyed idle payload when invisible; red-first foreign-run cell + source-slice pin.
- **T-190-21** (Information Disclosure / Side channel, legacy `succeededAsc`, medium): `scope` selected and the badge input filtered through `visibleRows` before `gfsKeptPositions`; red-first keptPosition cell.
- **T-190-SC** (Tampering, package installs, high): no package installs or dependency changes — disposition met by inaction.

## Self-Check: PASSED

- All four modified files verified present and committed; `git diff --stat 5e05967a..HEAD` shows exactly mcp.js, server.js, test/mcp-ops.test.mjs, test/backup-scheduler.test.mjs (no other source/test/planning files touched — `.planning/STATE.md` carries the orchestrator's pre-existing modification, left unstaged).
- Commits verified in `git log`: 4c58448c, 513f0a8f (2 commits, measured `git rev-list --count 5e05967a..HEAD`).
- Post-commit deletion check: no tracked-file deletions in either commit; no untracked files left behind.
