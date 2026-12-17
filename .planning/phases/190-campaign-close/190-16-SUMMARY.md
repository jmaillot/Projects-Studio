---
phase: 190-campaign-close
plan: 16
subsystem: server-transactions + restore-visibility
tags: [in-03, in-05, tx-scope, backup-visibility, gap-closure]
requires: [db.tx scope facade, updateDoc {scope, emit} contract, backupRunVisible predicate (src/core/backup-visibility.js)]
provides: [scoped IN-03 tx bodies + post-tx emits, visibility-filtered restore /current + /runs, test/tx-scope-residual.test.mjs, IN-05 behavioral cells]
affects: [test/static-db-audit.test.mjs, test/membership.test.mjs, test/restore-created-by.test.mjs (consumers, stay green)]
tech-stack:
  added: []
  patterns: [tx-scope threading (db.tx(async scope =>) + scope.run + updateDoc {scope, emit:false} + post-tx MCP.emit), fail-closed per-run visibility predicate]
key-files:
  created: [test/tx-scope-residual.test.mjs]
  modified: [server.js, test/restore-routes.test.mjs]
decisions:
  - Residual documented, not widened: emitWebhookEvent and queueNotifEmails remain module-db fail-absent helpers inside the reminder tx (out of scope per 190-REVIEW IN-03 fix hint)
  - /current scans all running rows newest-first and picks the first VISIBLE row (limit 1 removed) instead of a blind single-row pick
  - Cap-test fixture scope literal changed from '{}' to '{"kind":"instance"}' so seeded history rows survive the fail-closed filter
metrics:
  duration: ~35 min
  completed: 2026-12-17
status: complete
actuals:
  tokens: 102500
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 7a3e7f4b
plan_head_after: bb001b69
estimate:
  tokens: 56000
  tasks: 2
---

# Phase 190 Plan 16: Gap closure round 2 — IN-03 tx-scope residuals + IN-05 restore /current & /runs visibility Summary

Threaded the transaction scope through the five remaining pre-existing `db.tx` bodies with post-commit `MCP.emit`, and applied the shared fail-closed `backupRunVisible` predicate to restore `/current` and `/runs` — closing 190-REVIEW IN-03 and IN-05 with red-first static + behavioral coverage.

## What Was Built

### Task 1 — IN-03: tx-scope threading through five tx bodies (commit aa876677, tracer)

Five transaction bodies now run every SQL write and doc edit on the checked-out tx connection and emit only after commit:

| Block | Anchor | Fix |
|---|---|---|
| Reminder claim tx | `/* T-27-03: claim + append commit together or not at all. */` (server.js ~3620) | `await db.tx(async scope => {`; `scope.run('insert or ignore into reminders_sent …')` (1 `scope.run`); `updateDoc(ws.id, d => {…}, { scope, emit: false })`; `MCP.emit(ws.id, 'workspace-changed')` after `if (!claimed) continue;` |
| Group-sync removal tx | `/* Mirror the member-DELETE route tx shape` (server.js ~8576) | scoped opener; 3× `scope.run` (memberships delete, team_members delete, audit insert); scoped `stripMember` updateDoc; `MCP.emit(wsId, 'workspace-changed')` before `continue;` |
| Project PATCH | `const wsProjectMatch = pathname.match(` (~15337) | scoped opener; `updateDoc(ctx.ws.id, …, { scope, emit: false })`; `MCP.emit(ctx.ws.id, 'workspace-changed')` after catch, before logInfo |
| Project members POST | `const wsProjectMembersMatch = pathname.match(` (~15372) | same shape |
| Project member DELETE | `const wsProjectMemberMatch = pathname.match(` (~15423) | same shape |

New static contract suite `test/tx-scope-residual.test.mjs` (`IN-03: pre-existing db.tx bodies thread the tx scope and emit after commit`) slices each block by literal anchors and pins: scoped openers, zero `await db.run(`, zero `db.tx(async () => {`, exact `scope.run(` counts (1/3/0/0/0), the scoped-updateDoc regex (prettier line-break tolerant), and post-tx `MCP.emit` ordering/counts per block.

### Task 2 — IN-05: restore reader visibility (commit bb001b69)

- `GET /api/backup/restore/current`: `limit 1` removed; scans `status = 'running'` rows `order by created_at desc` and serves the **first row passing `backupRunVisible`** with deps `{ db, membershipOf, isInstanceAdmin, user, superAccess: isInstanceAdmin(user) && SUPER_ACCESS, instanceTier: 'operator' }`; `{ idle: true }` when none visible. Payload shape unchanged.
- `GET /api/backup/restore/runs`: SQL projection, `left join users u on u.id = r.created_by` and `limit 50` unchanged; invisible rows dropped via the same predicate before the parsed-scope `JSON.parse` projection. Role gates (`sameOrigin` → `requireUser` → `CAP.RESTORE_USE` → `403 backupRoleRequired`) byte-identical.
- New behavioral cell `IN-05: restore /current and /runs apply per-run visibility — foreign and unparseable rows dropped, own and instance rows served` in `test/restore-routes.test.mjs` covering: non-member op (foreign running row invisible → idle; /runs keeps own + instance rows with parsed scope), admin (sees all three parseable rows, never the unparseable one; /current sees the foreign run), older-visible-over-newer-invisible `/current` scan, and membership-grant reveal.
- Cap test `89-04 history…` fixture scope literal updated `'{}'` → `'{"kind":"instance"}'` (only that literal; 55 rows / ids / ordering / assertions unchanged).

## RED→GREEN Evidence

- `test/tx-scope-residual.test.mjs` **RED**: `AssertionError: the reminder tx opens with a scoped callback` against the pre-fix tree. One test-side fix during GREEN bring-up (the group-sync `continue;` guard searched inside a slice that ends before the marker; moved the search to source level — no assertion weakened). **GREEN**: `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs` → 39/39 pass.
- `test/restore-routes.test.mjs` **RED**: new cell failed with `the foreign running row is invisible to a non-member operator` (`/current` returned the foreign run instead of `{ idle: true }`); all pre-existing cells passed. **GREEN**: `node --test test/restore-routes.test.mjs test/restore-created-by.test.mjs test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs` → 68/68 pass.
- Source gate: `restore-run visibility gate verified` (14/14 checks; one iteration needed — an initial comment mentioning the literal `limit 1` tripped the gate's `!cur.includes("limit 1")` and was reworded).
- Prettier: both modified sources and both test files prettier-clean (`server.js` had pre-existing non-clean formatting at HEAD; `prettier --write` touched only the edited blocks — verified by diff inspection).

## Documented Residual (intentional, per plan)

`emitWebhookEvent` and `queueNotifEmails` remain module-db fail-absent helpers inside the reminder claim tx — their internals were NOT threaded with the tx scope. 190-REVIEW IN-03's fix hint scopes the repair to `scope.run` writes and scoped `updateDoc` calls; widening their signatures/internals is out of scope for this plan and recorded here as the residual.

## Deviations from Plan

None — plan executed as written (one test-side assertion adjustment described above is a RED-bringup fix, not a scope change).

## Known Stubs

None.

## Verification

- `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs` → 39 pass, 0 fail
- `node --test test/restore-routes.test.mjs test/restore-created-by.test.mjs test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs` → 68 pass, 0 fail
- Source gate printed `restore-run visibility gate verified`
- 190-09/190-15 static counts in `test/membership.test.mjs` unchanged and green

## Self-Check: PASSED

- Commits `aa876677`, `bb001b69` exist on `main` (verified via `git log`)
- `test/tx-scope-residual.test.mjs` exists; `server.js` and `test/restore-routes.test.mjs` modified in-scope only (`git show --stat` per commit)
