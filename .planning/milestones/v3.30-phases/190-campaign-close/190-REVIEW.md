---
phase: 190-campaign-close
reviewed: 2026-12-17T19:28:26Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - server.js
  - test/membership.test.mjs
  - test/restore-routes.test.mjs
  - test/super-access.test.mjs
  - test/tx-scope-residual.test.mjs
findings:
  critical: 1
  warning: 0
  info: 1
  total: 2
status: issues_found
---

# Phase 190: Code Review Report

**Reviewed:** 2026-12-17T19:28:26Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Incremental round-3 review since `b14148c6` (plans 190-15 / 190-16, HEAD `9117997e`): the five listed source files (`server.js` + four test files). Every one of the six round-2 open findings was verified in the actual source, not taken on trust from the 190-15/190-16 SUMMARY or the DISPOSITION:

- **CR-03 (verified fixed):** DELETE (`server.js:14676-14681`) and PATCH (`server.js:14734-14750`) recompute `actorRole` from the fresh in-tx `aRow` (owner fallback for the synthetic operator) and both enforce `roleRank(actorRole) < ROLE_RANK.admin` → keyed `adminOnly`, mapped to 403 at `14692` / `14781`. All later in-tx gates (`ownerManagedRoles`, `ownerTransferOnly`) branch on the fresh `actorRole`; zero `roleRank(aRow.role)` remain.
- **CR-04 (verified fixed):** leave (`14613-14625`), DELETE (`14676-14678`) and PATCH (`14734-14737`) synthesize the super-access owner actor when `aRow`/`actor` is absent and the caller is an instance admin with `SUPER_ACCESS`; non-operators without a membership row still throw keyed `notAMember`. Leave keeps the no-op strip via `stripMember(doc, actor?.member_id ?? null, ctx.user.id)` and the owner-count gate on `actorRole`. Behavioural cells in `test/super-access.test.mjs` pass.
- **WR-04 (verified fixed):** pre-tx `Object.hasOwn(ROLE_RANK, nextRole)` (`14706`), in-tx `Object.hasOwn(ROLE_RANK, freshNextRole)` throw mapped to 400 `unknownRole` (`14744`, `14782`), and `Object.hasOwn(ROLE_LABEL, freshNextRole)` guarding the doc label write (`14770`). `{role:'constructor'}` / `{role:'__proto__'}` return 400 `unknownRole` in the new test.
- **IN-03 (verified fixed):** all five listed tx bodies thread `scope`: reminder claim (`3621-3644`, `scope.run` returning `{changes}` read as `r.changes`, scoped `updateDoc` with `emit:false`, post-commit `MCP.emit` after the `if (!claimed) continue` guard), group-sync removal (`8576-8600`, three `scope.run` incl. audit insert, scoped stripMember, post-tx emit before `continue`), and the three project routes (`15370-15392`, `15425-15448`, `15480-15503`, scoped `updateDoc`, post-catch emit before `logInfo`). `emitWebhookEvent`/`queueNotifEmails` remain the documented out-of-scope residual inside the reminder tx.
- **IN-04 (verified fixed):** three behavioural cells added to `test/super-access.test.mjs` (operator PATCH/DELETE with no memberships row, operator leave no-op, prototype-key role refusal) plus the static contract cell in `test/membership.test.mjs` pinning the synthetic fallback, two admin-rank guards, two `adminOnly` throws/mappings and the `Object.hasOwn` checks.
- **IN-05 (implemented as specified, but the implementation introduces a new regression — see CR-05):** `/current` (`13621-13654`) scans running rows newest-first and returns the first `backupRunVisible` row with operator tier; `/runs` (`13656-13695`) drops invisible rows before the parsed-scope projection; role gates and payload shapes are unchanged and the 89-04 cap fixture was updated. The predicate, however, is keyed on `restore_runs.scope`, which is the **source** archive scope rather than the restore target for `import_new` and project-scope overwrites.

Prior fixed findings (CR-01, CR-02, WR-01, WR-02, WR-03, IN-01, IN-02) remain as recorded in 190-REVIEW-DISPOSITION.md and were not regressed by these diffs.

Verification runs (node v24.21.0): `node --test test/super-access.test.mjs test/membership.test.mjs test/tx-scope-residual.test.mjs` → 46 pass, 0 fail; `node --test --test-name-pattern="IN-05|89-04 history" test/restore-routes.test.mjs` → 2 pass, 0 fail; `node --test test/static-db-audit.test.mjs` → 4 pass, 0 fail.

## Prior Findings Verification

| Finding | Severity | Status | Evidence |
|---------|----------|--------|----------|
| CR-01 | critical | fixed (prior round) | `mcp.js:3201-3236` / `test/mcp-ops.test.mjs` cell; untouched by 190-15/190-16 |
| CR-02 | critical | fixed (prior round) | in-tx row lock + fresh re-reads in member/leave routes; not regressed |
| WR-01 | warning | fixed (prior round) | `updateDoc(..., { scope, emit:false })` + post-tx `MCP.emit` in the three F15 routes; not regressed |
| WR-02 | warning | fixed (prior round) | restore preview/download/stat/list visibility filter; untouched |
| WR-03 | warning | fixed (prior round) | `webhook-ssrf.js` IPv6 deny-list; untouched |
| IN-01 | info | fixed (prior round) | `pushTest` id guard; untouched |
| IN-02 | info | fixed (prior round) | task-history `keptPosition` scope filter; untouched |
| CR-03 | critical | fixed (this round) | `server.js:14676-14681`, `14692`, `14734-14750`, `14781`; fresh `actorRole` admin-rank guard + keyed `adminOnly` 403 |
| CR-04 | critical | fixed (this round) | `server.js:14613-14625` (leave), `14676-14678` (DELETE), `14734-14737` (PATCH); synthetic owner fallback on absent membership row; tested in `test/super-access.test.mjs` |
| WR-04 | warning | fixed (this round) | `server.js:14706`, `14744`, `14770`, `14782`; own-property checks pre-tx and in-tx, keyed 400 `unknownRole`; tested |
| IN-03 | info | fixed (this round) | five tx bodies thread `scope` + post-commit emits (`server.js:3621-3690`, `8576-8600`, `15370-15392`, `15425-15448`, `15480-15503`); pinned by `test/tx-scope-residual.test.mjs` |
| IN-04 | info | fixed (this round) | 3 behavioural cells in `test/super-access.test.mjs` + static contract cell in `test/membership.test.mjs:605-670` |
| IN-05 | info | implemented, regression raised as CR-05 | `server.js:13621-13695`, new cell in `test/restore-routes.test.mjs:883-1012`, cap fixture `1024`; see CR-05 |

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-05: IN-05 visibility filter is keyed on the source archive scope — an initiating restore operator's own `import_new` / project-overwrite run is hidden and `/current` reports `idle` while it runs

**File:** `server.js:13631-13646` (`/current`) and `server.js:13674-13683` (`/runs`); scope-writing sites `server.js:13248` (import_new) and `server.js:13574-13577` (overwrite)
**Issue:** `restore_runs.scope` does not always identify the restore target:

- `POST /api/backup/restore` (import_new) writes the start event with the **source backup scope** at `server.js:13248`: `scope: { kind: scope.kind, id: scope.id ?? null }` where `scope` is parsed from the `backup_runs` row (the archive's source workspace/project id). The restored workspace is created with a **fresh UUID** (`export/restore.js:871` `wsId: fresh()`, inserted at `export/restore.js:1231`) and an import_new project is remapped to a **fresh project id** (`export/restore.js:940-941`, verified by `test/restore-routes.test.mjs` "fresh project id"). The operator's new membership is in the NEW workspace id, never the source id.
- `POST /api/backup/restore/overwrite` (project scope) writes `scope: { kind: scope.kind, id: projectScope ? scope.id : targetId }` at `server.js:13574`, i.e. the source project id, while the armed target is `targetProjectId`; until the overwrite tx commits, the live target workspace doc does not contain the source project id.

The new filter in `/current` and `/runs` evaluates `backupRunVisible(r.scope, …)` against those stored ids, and the routes carry no `created_by === user.id` allowance. Consequences for a non-instance-admin restore operator who is not a member of the source scope (e.g. restoring a backup of a deleted workspace — the canonical `import_new` DR flow; or restoring a project from another workspace's archive into a workspace they own):

1. `GET /api/backup/restore/current` returns `{ idle: true }` from the very first poll while the restore is actually `running`, because `membershipOf(<source ws id>, user.id)` is null (or the source project id is absent from every visible workspace doc). The client (`src/actions/actions.js:5194-5225`) treats `idle` as "no active restore" and stops the poll timer — the operator never sees stage/progress and the UI behaves as if nothing is running (a re-trigger attempt then 409s on the lock).
2. `GET /api/backup/restore/runs` drops the row from the initiator's own history — permanently for `import_new` (the stored source id can never match the fresh restored workspace/project id), and for the whole duration plus history checks on mismatched overwrite project ids.

This is a deterministic regression introduced by the IN-05 diff: before it, `/current` returned the newest running row and `/runs` returned all rows to any `CAP.RESTORE_USE` holder. The new test (`test/restore-routes.test.mjs:892-1012`) seeds rows whose `scope.id` is the operator's own `ws-boot-190` (and a foreign `ws-foreign-190` for the negative case), so it never exercises an `import_new` run whose stored scope id is a deleted/foreign source workspace, and stays green over this defect.
**Fix:** Always treat the initiator's own run as visible (minimum change), or persist the target scope id for `import_new`/project overwrite at start. Minimum change:
```js
// GET /api/backup/restore/current — select created_by and allow the initiator
const rows = await db.all(
  "select id, scope, status, stage, final_name, started_at, created_by from restore_runs where status = 'running' order by created_at desc",
);
let row = null;
for (const r of rows) {
  if (r.created_by === user.id || (await backupRunVisible(r.scope, visDeps))) {
    row = r;
    break;
  }
}
```
```js
// GET /api/backup/restore/runs — same allowance (r.created_by is already selected)
for (const r of rows) {
  if (r.created_by === user.id || (await backupRunVisible(r.scope, visDeps))) visible.push(r);
}
```
Also add a regression cell: an `import_new` restore run whose scope id is a workspace the initiating restore operator is not a member of (e.g. deleted source id) must be served by `/current` with its running stage and listed in the initiator's `/runs`, while a *different* non-member restore operator still receives `{ idle: true }`.

## Info

### IN-06: Pre-existing sibling `db.tx` bodies in the SSO group-sync path still use module-level `db.run` (same WR-01/IN-03 class, not introduced by these diffs)

**File:** `server.js:8511-8524` (stale team_members delete + audit insert), `server.js:8526-8545` (team_members upsert + audit insert), `server.js:8728-8736` (`operator_promoted` users update + audit insert); single-write audit txs at `8419-8423`, `8471-8484`, `8613-8631`, `8663-8681`, `8697-8715`
**Issue:** IN-03 closed the five listed tx bodies, but these sibling transactions in the same SSO reconciliation loop were not in the finding's list and still call module-level `db.run` inside `db.tx(async () => { … })`. Per `db-adapter.mjs:792-795` (Pitfall 2), on PostgreSQL module-level `run()` lands on the pool **outside** the checked-out tx client, so the paired writes (team row + audit row; users update + audit row) are not atomic on pg — the removal/grant is committed even if the audit insert fails, violating the documented T-106-03 / AUD-01 same-tx guarantees. The new static test `test/tx-scope-residual.test.mjs` slices only the five repaired blocks, so this residual is unpinned. Pre-existing, not introduced by plans 190-15/190-16; recorded for follow-up.
**Fix:** Thread `scope` (`db.tx(async scope => { … await scope.run(…) })`) through these sibling bodies (single-statement audit txs can keep `db.run` but dropping the no-op `db.tx` wrapper is clearer), and extend `test/tx-scope-residual.test.mjs` with the same zero-`await db.run(` pin per sliced block.

---

_Reviewed: 2026-12-17T19:28:26Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
