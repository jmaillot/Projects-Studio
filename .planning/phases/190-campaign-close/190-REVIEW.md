---
phase: 190-campaign-close
reviewed: 2026-12-17T11:55:11Z
depth: standard
files_reviewed: 21
files_reviewed_list:
  - mcp.js
  - package-lock.json
  - package.json
  - server.js
  - src/actions/actions.js
  - src/core/backup-visibility.js
  - src/core/push.js
  - test/backup-checksum.test.mjs
  - test/backup-download.test.mjs
  - test/backup-rotation-preview.test.mjs
  - test/backup-routes.test.mjs
  - test/backup-scheduler.test.mjs
  - test/browser-push.test.mjs
  - test/mcp-ops.test.mjs
  - test/membership.test.mjs
  - test/push-email-hygiene.test.mjs
  - test/release-identity.test.mjs
  - test/restore-source-param.test.mjs
  - test/settings-client.test.mjs
  - test/webhook-ssrf.test.mjs
  - webhook-ssrf.js
findings:
  critical: 2
  warning: 3
  info: 2
  total: 7
status: issues_found
---

# Phase 190: Code Review Report

**Reviewed:** 2026-12-17T11:55:11Z
**Depth:** standard
**Files Reviewed:** 21
**Status:** issues_found

## Summary

Phase 190 is a campaign-close / review-fix sweep (F15 last-owner TOCTOU, F17 backup-run visibility predicate, 188 WR-01/02/03, D-08 push pending state, release identity sync). The changes are mostly disciplined and well pinned by tests (source-slice contract cells, pipelined-socket race cells, red-first static contracts). Two claimed closures do not fully hold:

1. **F17 is closed on the seven planned surfaces, but not on all `backup_runs` readers.** The MCP `get_backup_status` tool — the byte-mirror of `GET /api/backup/runs/current` — was not updated with the shared visibility predicate, leaving a cross-workspace metadata leak through MCP. The REST restore list/preview/download routes also still use the old instance-tier-only filter.
2. **F15 is only closed on SQLite.** The new in-transaction guard does not take any row lock on PostgreSQL (unlike the push-subscription route which locks `users ... for update`), so two concurrent owner departures/demotions under READ COMMITTED still both pass the count and can orphan the workspace; `updateDoc` inside those transactions also bypasses the tx scope on pg.

Additional findings: the rewritten IPv6 deny-list in `webhook-ssrf.js` still allows IPv4-translated (`::ffff:0:0:0/96`), Teredo (`2001::/32`) and local-use NAT64 (`64:ff9b:1::/48`) addresses; legacy task history computes GFS `keptPosition` over unfiltered succeeded runs; `pushTest` has a null guard that does not cover its own `el.dataset.id` read.

## Critical Issues

### CR-01: MCP `get_backup_status` omits the shared per-run visibility predicate (F17 parity gap)

**File:** `mcp.js:3201-3224`
**Issue:** The REST run-state route `GET /api/backup/runs/current` (server.js:12581-12595) was updated with `backupRunVisible(..., instanceTier: 'operator')` so that a `BACKUP_MANAGE` holder without membership in a workspace/project receives the keyed `{ stage: 'idle' }` payload instead of foreign run state. The MCP tool `get_backup_status` — documented as the byte-mirror of that route ("D-128-1 byte-mirror") — still returns `rs.scope.{kind,id}`, `stage`, `startedAt`, and on `done` the `filename` and `sha256` to any `BACKUP_MANAGE` holder with no visibility check. Any backup operator who is not a member of the workspace/project a run belongs to can read the in-flight/completed run's scope id, archive filename and whole-archive digest over MCP, which is exactly the F17 class of cross-tenant metadata disclosure the phase claims closed.
**Fix:**
```js
// mcp.js get_backup_status run(ctx)
const rs = getRunState();
if (!rs) return { stage: 'idle' };
if (
  !(await backupRunVisible(
    { kind: rs.scope.kind, id: rs.scope.id ?? null },
    {
      db,
      membershipOf,
      isInstanceAdmin: u => !!(u && u.is_instance_admin === 1),
      user: ctx.user,
      superAccess: ctx.superAccess ?? (ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS),
      instanceTier: 'operator',
    },
  ))
) {
  return { stage: 'idle' }; // same keyed idle payload as REST /current
}
```

### CR-02: F15 last-owner guard is still racy on PostgreSQL — no row lock, and the guard branches on stale pre-tx roles

**File:** `server.js:14480-14590` (leave tx `14491`, DELETE tx `14531`, PATCH tx `14565`)
**Issue:** The three member-route transactions moved `ownerCount` into `scope.get(...)`, which serializes writers on SQLite (single connection + in-process `sqliteTx` queue). On PostgreSQL (`db-adapter.mjs:733-753`, `pgTx`, default READ COMMITTED) the `select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?` takes **no lock** on the workspace row or on any membership row. Two concurrent owner departures/demotions each see the other owner still present, both pass the count, and both commit → zero owners remain, orphaning the workspace. This is the exact invariant the F15 fix claims to restore. The push-subscription route added in the same phase explicitly recognized the pg need for `select 1 from users where id = ? for update` (server.js:9199-9202); the F15 txs have no equivalent. In addition, the guard decision still branches on the pre-tx role snapshots (`ctx.membership.role` for leave, `row.role` fetched before the tx for DELETE/PATCH) — a target concurrently promoted to/demoted from owner inside the race window bypasses or over-applies the guard even if a lock were added. The new F15 tests (`test/membership.test.mjs`) run only against SQLite and only pin the SQL source shape, so they cannot catch this.
**Fix:** Lock a serialization anchor at the top of each member tx on pg (the row every concurrent member mutation touches), and re-read the actor/target membership roles inside the tx:
```js
await db.tx(async scope => {
  if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);
  const actor = await scope.get('select * from memberships where workspace_id = ? and user_id = ?', [ctx.ws.id, ctx.user.id]);
  if (!actor) throw Object.assign(new Error('notAMember'), { code: 'notAMember' });
  if (actor.role === 'owner') {
    const n = (await scope.get(
      "select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?",
      [ctx.ws.id, ctx.user.id],
    )).n;
    if (n === 0) throw Object.assign(new Error('lastOwnerLeaves'), { code: 'lastOwnerLeaves' });
  }
  ...
});
```
Apply the same lock + in-tx role re-read to the DELETE and PATCH transactions.

## Warnings

### WR-01: `updateDoc` inside the F15 transactions escapes the transaction scope on PostgreSQL

**File:** `server.js:6278-6296` (definition), called at `server.js:14501`, `server.js:14541`, `server.js:14577`
**Issue:** All three F15 transactions call `await updateDoc(ctx.ws.id, ...)`, and `updateDoc` uses the module-level `db.get`/`db.run` (not the `scope` handed to the tx callback). On SQLite this happens to land inside `begin immediate` because the adapter uses the same connection; on PostgreSQL the doc read and `update workspaces set doc = ...` execute on a different pooled connection, outside the checked-out tx client. Consequences: (a) the membership removal and the doc roster rewrite are not atomic — if the tx later fails to commit, the doc has already stripped the member while the membership row survives (and vice versa the doc write can fail after the membership tx would have committed); (b) `MCP.emit(workspaceId, 'workspace-changed')` fires before any commit; (c) this directly contradicts the tx comment at server.js:14485-14488 ("Only scope.get/scope.run statements run inside the tx body"). The same pattern exists on the pre-existing phase-49 MCP-site tx (server.js:8555/8566), so it is not newly introduced, but this phase added three more call sites relying on it for atomicity.
**Fix:** Thread the tx scope into `updateDoc`, e.g. `updateDoc(workspaceId, edit, { bumpRevision = true, scope = db } = {})` and use `scope.get` / `scope.run` internally; move `MCP.emit` after the outer `db.tx` resolves (or pass a post-commit hook). Call `updateDoc(..., { scope })` from the leave/DELETE/PATCH txs.

### WR-02: Residual F17-class visibility gaps remain in restore surfaces

**File:** `server.js:12937-12958`, `server.js:13648-13676`, `server.js:13828-13856` (and `server.js:12398`)
**Issue:** `GET /api/backup/restore/backups` still filters rows with the old instance-tier-only logic (`isInstanceAdmin(user) ? listed : listed.filter(r => s?.kind !== 'instance')`), and the restore preview/download/stat routes (`scope?.kind === 'instance' && !isInstanceAdmin(user)`) likewise only gate the instance tier. A `RESTORE_USE` / `BACKUP_MANAGE` holder with no membership in a workspace/project can still list foreign workspace/project backup metadata here and fetch preview data or archive bytes for a foreign workspace/project run by `runId`. Plan 190-03 explicitly scoped F17 to seven surfaces, so this is a scoped-out residual rather than a regression, but the milestone audit disposition ("F17 … fixed" / "zero confirmed findings open") overstates coverage: the named finding (`backup-runs-visible-predicate-omitted-on-non-list-readers`) literally covers these non-list readers. Either apply `backupRunVisible` here (workspace/project rows requiring membership or super-access, with the documented operator-relied behavior explicitly preserved if intentional) or record the operator-wide restore scope as an accepted, documented boundary rather than a closed finding.
**Fix:** Apply the shared predicate on the restore list and on the row-fetch points of preview/download/stat, joining the existing keyed refusal (e.g. `restoreArchiveMissing`/`backupDownloadAdminOnly`) so no existence oracle is introduced:
```js
if (!(await backupRunVisible(row.scope, {
  db, membershipOf, isInstanceAdmin, user,
  superAccess: isInstanceAdmin(user) && SUPER_ACCESS,
  instanceTier: 'operator',
}))) {
  await auditBackupTask(user, 'restore_refused:restoreArchiveMissing');
  return fail(res, 404, 'restoreArchiveMissing', 'That backup archive is gone from both destinations');
}
```

### WR-03: IPv6 deny-list accepts IPv4-translated, Teredo and local-use NAT64 shapes

**File:** `webhook-ssrf.js:80-92`
**Issue:** The rewritten numeric parser correctly blocks IPv4-mapped (`::ffff:a.b.c.d`), IPv4-compatible (`::/96`), NAT64 `64:ff9b::/96`, ULA, link/site-local, 6to4 and multicast, and verified against `ssrfOk` with an injected lookup:
- `::ffff:0:10.0.0.1` (IPv4-translated `::ffff:0:0:0/96`, hextets `0:0:0:0:ffff:0:a00:1`) → allowed, because `embeddedV4` requires `h[4] === 0 && (h[5] === 0 || h[5] === 0xffff)` and misses `h[4] === 0xffff && h[5] === 0`;
- `2001::1` (Teredo `2001::/32`, which embeds an IPv4 endpoint) → allowed;
- `64:ff9b:1::a00:1` (local-use NAT64 `64:ff9b:1::/48`, RFC 8215) → allowed.

These are the same "alternate spelling of denied IPv4 space" class WR-03 claims to close; `::ffff:0:10.0.0.1` in particular is a mapped-equivalent target that a stack supporting IPv4-translated addresses (or a NAT64/Teredo relay) may route to a private IPv4.
**Fix:**
```js
const embeddedV4 =
  (h[0] === 0 && h[1] === 0 && h[2] === 0 && (h[3] === 0 && h[4] === 0 && (h[5] === 0 || h[5] === 0xffff))) ||
  (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0xffff && h[5] === 0) ||
  (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0);
// ...and in the prefix deny list:
(h[0] === 0x2001 && h[1] === 0) || // Teredo 2001::/32
(h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 1) || // local-use NAT64 64:ff9b:1::/48
```
Add matching cases to `test/webhook-ssrf.test.mjs`.

## Info

### IN-01: `pushTest` null guard does not cover its own `el.dataset.id` read

**File:** `src/actions/actions.js:2792-2798`
**Issue:** The new pending-state wrapper writes `const btn = el || null;` and guards `btn.disabled`, but immediately calls `m.sendTestPush(el.dataset.id)` unguarded. The click delegation (`src/actions/events.js:17-31`) always supplies an element today, so this is not reachable via the UI, but the defensive guard is inconsistent with the unguarded dereference (same shape in `pushEnableConfirm`, except it never reads `el` directly). If any future caller invokes `A.pushTest()` programmatically it throws inside the try and the finally restores a null-agnostic `btn`.
**Fix:** `const id = el?.dataset?.id; if (!id) return;` before the try, or use `const btn = el; ... m.sendTestPush(el?.dataset.id)`.

### IN-02: Legacy task history computes `keptPosition` from unfiltered succeeded runs

**File:** `server.js:12797-12804`
**Issue:** `succeededAsc` (used by `gfsKeptPositions(task, succeededAsc)`) is read without the new `visibleRows` / `backupRunVisible` filter, while the rows it badges are filtered. Hidden (foreign workspace/project-scope) succeeded runs for the same `task_id` still shift the retained positions, so a visible run's `keptPosition` badge (and whether it carries a badge at all) depends on rows the caller is not allowed to see — a small side channel and an internally inconsistent projection after the F17 fix.
**Fix:** Filter `succeededAsc` with the same predicate before calling `gfsKeptPositions`:
```js
const succeededAsc = (await visibleRows(await db.all(
  "select id, scope, created_at from backup_runs where task_id = ? and status = 'succeeded' order by created_at asc, id asc",
  [taskId],
)));
```

---

_Reviewed: 2026-12-17T11:55:11Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
