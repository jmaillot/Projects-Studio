---
phase: 190-campaign-close
plan: 18
subsystem: backup-restore + sso-group-sync
tags: [cr-05, in-06, tx-scope, restore-visibility, red-first]
requires:
  - 190-15 (IN-05 visibility predicate precedent)
  - 190-16 (IN-03 tx-scope static cell precedent)
provides:
  - initiator own-run visibility allowance on restore /current + /runs
  - scope-threaded SSO group-sync tx bodies (stale removal, livePair upsert, operator promotion)
affects: []
tech-stack:
  added: []
  patterns:
    - route-local initiator allowance (r.created_by === user.id || backupRunVisible(...))
    - db.tx(async scope => ...) scope-threading with scope.run for paired writes
key-files:
  created: []
  modified:
    - server.js
    - test/restore-routes.test.mjs
    - test/tx-scope-residual.test.mjs
decisions:
  - own-run visibility is route-local to the two restore readers; backupRunVisible / src/core/backup-visibility.js left unchanged
  - only the three IN-06 SSO tx bodies changed; single-write audit txs and all other db.tx bodies untouched
metrics:
  duration: ~35 min
  completed: 2026-12-17T19:46:54Z
status: complete
actuals:
  tokens: 19600
  tasks: 2
  commits: 2
---

# Phase 190 Plan 18: CR-05 restore own-run visibility + IN-06 SSO group-sync tx-scope residuals Summary

Closed the two round-2 review residuals: restore `/current` and `/runs` now keep an initiator's own run visible despite a foreign stored source scope (`r.created_by === user.id ||` allowance, `created_by` added to the `/current` select), and the three SSO group-sync `db.tx` bodies (stale `team_members` removal, `livePair` upsert, operator promotion) thread the tx scope (`scope.run`, 2 each) so paired writes are atomic on PostgreSQL. Both fixes are pinned red-first: a CR-05 behavioral cell in `test/restore-routes.test.mjs` and an IN-06 static slice cell in `test/tx-scope-residual.test.mjs`.

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1 (tracer, CR-05) | `37078efc` | `server.js`, `test/restore-routes.test.mjs` |
| 2 (auto, IN-06) | `e933b549` | `server.js`, `test/tx-scope-residual.test.mjs` |

## New test cells (exact names)

- `CR-05: restore /current and /runs keep the initiator's own run visible when its stored scope is foreign` — `test/restore-routes.test.mjs` (between the IN-05 cell and the 89-04 cap cell)
- `IN-06: SSO group-sync sibling tx bodies thread the tx scope (stale removal, livePair upsert, operator promotion)` — `test/tx-scope-residual.test.mjs` (after the IN-03 cell)

## RED→GREEN evidence

Task 1 (CR-05):
- RED: `node --test test/restore-routes.test.mjs` → 24 tests, 23 pass, 1 fail — `AssertionError: the initiator's own foreign-scope run is served (not idle) ...` with `actual: { idle: true }`; all pre-existing cells (incl. IN-05 + 89-04 cap) green.
- GREEN: `node --test test/restore-routes.test.mjs test/restore-created-by.test.mjs` → 30 tests, 30 pass, 0 fail.
- Source gate: `restore own-run visibility gate verified`.

Task 2 (IN-06):
- RED: `node --test test/tx-scope-residual.test.mjs` → 2 tests, 1 pass, 1 fail — `AssertionError: stale team_members removal: tx opens with a scoped callback — IN-06` (no-arg `db.tx(async () => {` + `await db.run(` pre-fix); IN-03 cell green.
- GREEN: `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs test/groups-sso.test.mjs` → 75 tests, 75 pass, 0 fail.
- Source gate: `SSO tx-scope gate verified`.
- Prettier: `npx prettier --check server.js test/restore-routes.test.mjs test/tx-scope-residual.test.mjs` → clean (Task 1 formatting drift fixed with `--write` before commit; re-ran suites green post-format).

## server.js anchors/ranges changed

- `GET /api/backup/restore/current` (anchor `if (pathname === '/api/backup/restore/current' && method === 'GET')`, ~13621-13662): select now includes `created_by`; loop predicate `if (r.created_by === user.id || (await backupRunVisible(r.scope, visDeps)))`. Payload `{ runId, stage, startedAt, finalName }`, gates and `{ idle: true }` fallback unchanged.
- `GET /api/backup/restore/runs` (anchor `if (pathname === '/api/backup/restore/runs' && method === 'GET')`, ~13664-13703): filter loop `for (const r of rows) if (r.created_by === user.id || (await backupRunVisible(r.scope, visDeps))) visible.push(r);`. Projection, left join, `limit 50`, parsed-scope map unchanged.
- SSO stale `team_members` removal tx (anchor `for (const r of stale) {`, ~8509-8523): `await db.tx(async scope => {` + 2× `scope.run` (`group_team_removed` preserved).
- SSO `livePair` upsert tx (anchor `for (const { teamId, guid } of livePair.values()) {`, ~8525-8550): scoped opener, `const wrote = await scope.run(`, `if (wrote.changes > 0)` audit via `scope.run` (`group_team_granted` preserved).
- SSO operator-promotion tx (anchor `if (operatorFlag && row.is_instance_admin !== 1) {`, ~8727-8735): scoped opener, `update users set is_instance_admin` + `operator_promoted` audit via `scope.run`.
- Untouched by design: the single-write audit txs in the same SSO loop, all other `db.tx` bodies, and `src/core/backup-visibility.js`.

## Deviations from Plan

Minor mechanical deviation (no rule triggered): the executor's initial Task 2 edits misjudged the livePair block indentation (Read line-number prefix offset) and needed smaller per-statement edits; the final diff matches the plan exactly. Task 1 required `npx prettier --write` on the two touched files after the first edit pass introduced formatting drift (baseline was prettier-clean); suites and gate re-run green post-format.

Otherwise: None — plan executed as written. RED was observed for both new cells before their fixes landed.

## Known Stubs

None.

## Threat Flags

None — no new trust surface; the changes close T-190-36 (own-run visibility allowance scoped to `created_by === user.id`, non-creators still locked out — proven by the `thirdOp` cell) and T-190-37 (paired SSO writes now atomic via the tx scope) as planned.

## Self-Check: PASSED

- `server.js`, `test/restore-routes.test.mjs`, `test/tx-scope-residual.test.mjs` exist and are committed (`37078efc`, `e933b549`).
- No modifications outside plan scope (`git diff --stat 5bcad98c..HEAD`: 3 files, +194/−14).
- No push, no tags (per plan prohibitions — reserved for 190-17/orchestrator).
