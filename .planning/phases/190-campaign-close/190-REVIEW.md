---
phase: 190-campaign-close
reviewed: 2026-12-17T17:48:06Z
depth: standard
files_reviewed: 18
files_reviewed_list:
  - CHANGELOG.md
  - mcp.js
  - package.json
  - server.js
  - src/actions/actions.js
  - webhook-ssrf.js
  - test/backup-download.test.mjs
  - test/backup-routes.test.mjs
  - test/backup-scheduler.test.mjs
  - test/mcp-ops.test.mjs
  - test/membership.test.mjs
  - test/release-identity.test.mjs
  - test/restore-preview.test.mjs
  - test/restore-source-param.test.mjs
  - test/restore-source-resolution.test.mjs
  - test/restore-stat.test.mjs
  - test/settings-client.test.mjs
  - test/webhook-ssrf.test.mjs
findings:
  critical: 2
  warning: 1
  info: 3
  total: 6
status: issues_found
---

# Phase 190: Code Review Report

**Reviewed:** 2026-12-17T17:48:06Z
**Depth:** standard
**Files Reviewed:** 18
**Status:** issues_found

## Summary

Reviewed the phase-190 gap-closure diff since `ddf4ca2d` (plans 190-09..190-14, HEAD `be422444`, release `v3.30.1`): F15 member-route transactions, `updateDoc` scope/emit, F17 per-run visibility on the MCP status tool and the four restore surfaces, IPv6 SSRF deny-list extensions, `pushTest` id guard, task-history `keptPosition` filtering, and the matching regression cells and 3.30.1 release identity.

Prior review findings — verified in code, not taken on trust from the SUMMARY/DISPOSITION files:
- **CR-01 (fixed):** `get_backup_status` (`mcp.js:3201-3236`) now runs `backupRunVisible({ kind, id }, visDeps)` with `instanceTier: 'operator'` and returns the keyed `{ stage: 'idle' }` payload; the shared predicate is imported at `mcp.js:53` and `membershipOf` is wired in the tool deps.
- **CR-02 / WR-01 (fixed as specified, but introduced two new defects — see CR-03 and CR-04):** leave/DELETE/PATCH now take the pg workspace-row lock, re-read memberships in-tx, call `updateDoc(..., { scope, emit: false })` and emit `MCP.emit` once after the outer tx resolves. The in-tx actor handling is incomplete and regresses super-access.
- **WR-02 (fixed):** list, preview, download and stat routes all filter rows through `backupRunVisible` before source validation/location resolution with keyed audit + identical missing-row 404 envelopes; `scope` is selected on all four queries.
- **WR-03 (fixed):** `deniedIp` adds IPv4-translated `::ffff:0:0:0/96`, Teredo `2001::/32` and local-use NAT64 `64:ff9b:1::/48`; `v6Hextets` handles embedded-IPv4 tails; the tested deny/allow matrix behaves as claimed.
- **IN-01 (fixed):** `pushTest` extracts `el?.dataset?.id`, returns early on falsy id, and passes the guarded id to `sendTestPush`.
- **IN-02 (fixed):** task-history `succeededAsc` selects `scope` and is filtered through the same `visibleRows` closure feeding `gfsKeptPositions`.

New defects: the CR-02 in-tx actor re-read neither re-enforces the `admin` minimum role (concurrent-demotion authorization bypass, CR-03) nor preserves the instance-admin super-access synthetic actor (deterministic 404 regression on member PATCH/DELETE, CR-04). The role validation gate also accepts `Object.prototype` keys such as `'constructor'` and returns an unkeyed 500 (WR-04). Release identity (`CHANGELOG.md` 3.30.1, `package.json` 3.30.1, tag `v3.30.1`) is consistent.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-03: In-tx actor re-read drops the `admin` minimum-role gate — concurrently demoted admin still authorizes member DELETE/PATCH

**File:** `server.js:14626-14630` (DELETE) and `server.js:14672-14684` (PATCH)
**Issue:** `requireWorkspace(req, res, slug, 'admin')` (`server.js:14594`) is the only place the `admin` rank is enforced. Inside both transactions the freshly read actor row is checked only for existence (`if (!aRow) throw notAMember`) and then used solely for the owner-tier `ownerManagedRoles` and `ownerTransferOnly` gates. `roleRank(aRow.role) >= ROLE_RANK.admin` is never re-checked. Because the pre-tx awaits (`requireWorkspace`, target lookup, `readJson`) yield the event loop, an owner can PATCH the actor from `admin` to `member`/`viewer` and commit before the actor's request enters its transaction; the actor's tx then reads the fresh demoted role (`aRow.role = 'member'`), passes the owner-tier checks whenever the target is `< admin`, and proceeds:
- DELETE (`14628`): a demoted `member`/`viewer` removes another `member`/`viewer` from the workspace (`delete from memberships` + `stripMember`).
- PATCH (`14679-14682`): a demoted `member`/`viewer` changes another `member`/`viewer`'s role or title, and can promote them to `admin` (`freshNextRole === 'owner'` is the only role-specific refusal, so `admin`/`member`/`viewer` pass).
This is reachable on both backends: SQLite serializes transactions on the adapter mutex and pg serializes on the workspace-row lock, but the demotion commits first and the second tx then trusts the fresh-but-insufficient role. The new static cell (`test/membership.test.mjs:576`) counts lock/re-read literals and does not catch the missing rank check.
**Fix:** Re-enforce the `admin` rank on the fresh actor row in both transactions and map a keyed refusal in each catch block (DELETE at `14636-14641`, PATCH at `14709-14715`):
```js
// DELETE and PATCH, immediately after the aRow re-read, before ownerManagedRoles:
if (roleRank(aRow.role) < ROLE_RANK.admin) {
  throw Object.assign(new Error('adminOnly'), { code: 'adminOnly' });
}
```
```js
// both catch blocks:
if (err?.code === 'adminOnly') return fail(res, 403, 'adminOnly', 'Only workspace admins can do that');
```
Use the fresh `aRow.role` (or the synthetic `actorRole` from CR-04) in every later gate (`ownerManagedRoles` at `14628`/`14679`, `ownerTransferOnly` at `14682`).

### CR-04: In-tx actor lookup requires a real `memberships` row — breaks instance-admin super-access on member PATCH/DELETE

**File:** `server.js:14626-14627` and `server.js:14672-14673` (catches at `14638`, `14711`)
**Issue:** `requireWorkspace` synthesizes an owner membership (`role: 'owner'`, `member_id: null`, no DB row) for an instance admin with `SUPER_ACCESS` (`server.js:7883-7892`, owner-ratified "operator = owner inside"). Before this diff the member routes used `ctx.membership.role` / `ctx.membership.member_id`, so super-access member management worked. After the CR-02 change, both transactions look up only `select * from memberships where workspace_id = ? and user_id = ?` for `ctx.user.id` and throw `notAMember` when it is absent. An instance admin therefore receives `404 {"code":"notAMember","error":"That person is not a member of this workspace"}` for a target who is a workspace member.
Reproduced against an isolated server (`startServer({})`): bootstrap admin (`owner@test.local`, `isInstanceAdmin: true`) + workspace created by a plain user + `PATCH /api/workspaces/<slug>/members/<owner-user-id>` with `{ "role": "owner" }` returns `404 notAMember` (it succeeded pre-diff via the synthetic owner). DELETE behaves identically. The leave route (`server.js:14569-14570`) also now returns `404 notAMember` when a super-access operator calls `/leave`; that is arguably acceptable but is a behavior change and should be pinned deliberately. No existing cell covers super-access member mutations (`test/super-access.test.mjs` only exercises entry, doc PUT, visibility and archive).
**Fix:** Treat a missing actor row as the super-access synthetic owner when the caller is an instance admin with `SUPER_ACCESS` on an active workspace (`requireWorkspace` already refused archived workspaces for the synthetic actor at `admin` rank):
```js
// DELETE and PATCH, replacing the `if (!aRow) throw notAMember` line:
const isSuper = !aRow && isInstanceAdmin(ctx.user) && SUPER_ACCESS;
if (!aRow && !isSuper) throw Object.assign(new Error('notAMember'), { code: 'notAMember' });
const actorRole = aRow ? aRow.role : 'owner';
```
Then use `actorRole` in the admin-rank check (CR-03), `ownerManagedRoles` and `ownerTransferOnly`. For the leave route, either synthesize the same way (deleting 0 rows and stripping by `userId`) or keep the 404 with an explicit comment/test pinning that an operator cannot "leave" a workspace they never joined. Add a behavioral cell: instance-admin PATCH/DELETE on a foreign workspace target with no memberships row for the admin.

## Warnings

### WR-04: Role validation accepts `Object.prototype` keys (`role: "constructor"`) and fails with an unkeyed 500

**File:** `server.js:14649` (validation) and `server.js:14677-14682` (in-tx recompute)
**Issue:** `if (!(nextRole in ROLE_RANK))` uses the `in` operator on an object literal (`ROLE_RANK` at `server.js:424`, ordinary prototype), so `'constructor' in ROLE_RANK` and `'__proto__' in ROLE_RANK` are true. `nextRole` is lowercased, so `'constructor'` reaches the gate unchanged and passes; the PATCH tx trusts that enum check (plan comment "enum already validated pre-tx") and executes `update memberships set role = 'constructor'` at `server.js:14692`, which violates the `role in ('owner','admin','member','viewer')` CHECK constraint and surfaces an unkeyed 500. Reproduced: `PATCH .../members/<userId>` with `{ "role": "constructor" }` → `500 {"error":"Internal server error","code":"ERR_SQLITE_ERROR"}`. `roleRank('constructor')` / `ROLE_LABEL['constructor']` also resolve prototype members (truthy function), so any path that used `roleRank(body.role)` before a DB write would be worse than a 500.
**Fix:** Use own-property tests and re-validate the fresh value inside the tx:
```js
// line 14649:
if (!Object.hasOwn(ROLE_RANK, nextRole)) return fail(res, 400, 'unknownRole', 'Unknown role');
// inside tx, after freshNextRole is computed:
if (!Object.hasOwn(ROLE_RANK, freshNextRole)) throw Object.assign(new Error('unknownRole'), { code: 'unknownRole' });
// PATCH catch:
if (err?.code === 'unknownRole') return fail(res, 400, 'unknownRole', 'Unknown role');
```
Also guard `ROLE_LABEL[freshNextRole]` with `Object.hasOwn(ROLE_LABEL, freshNextRole)` (or use `roleRank(nextRole) > 0`) and add a regression cell for `{ role: 'constructor' }` → 400 `unknownRole`.

## Info

### IN-03: Pre-existing WR-01-class residual — other `db.tx` bodies still call module-level `db`/default-scope `updateDoc`

**File:** `server.js:3621-3630` (reminder claim), `server.js:8569-8572` (group-sync removal), `server.js:15301-15302`, `15350-15351`, `15399-15400` (project flag routes); `db-adapter.mjs:733-753`
**Issue:** `pgTx` only exposes the checked-out client through the `scope` argument; module-level `db.get`/`db.run` (and `updateDoc` with its default `scope = db`) run on the pool outside the transaction (`db-adapter.mjs:792-795` documents this Pitfall 2). These pre-existing callers still use the pattern the F15 fix removed, so their transactions are not atomic on PostgreSQL. Not introduced by this diff and outside the plan's member-route scope, recorded for follow-up.
**Fix:** Thread `scope` into `updateDoc` (and replace module `db.run` with `scope.run`) in these tx bodies, or route them through a tx-aware helper, as was done for the three F15 routes.

### IN-04: New F15 static contract cell is literal-count only and stayed green over CR-03/CR-04

**File:** `test/membership.test.mjs:576`
**Issue:** The new cell slices `server.js` and counts `for update`, re-read SQL, `{ scope, emit: false }` and `MCP.emit` occurrences. It does not assert that the fresh actor rank is re-checked against `ROLE_RANK.admin`, and no test exercises the instance-admin super-access member PATCH/DELETE path, so both critical defects above passed the suite. The assertion is also brittle to comment/format edits (counts match substrings anywhere in the slice).
**Fix:** Add behavioral cells rather than more source counting: (a) instance-admin (no membership row) PATCH/DELETE on a foreign workspace member expects 200; (b) source/behavior pin that DELETE/PATCH reject with `403 adminOnly` when the in-tx actor row is below `admin` (e.g., simulate by a demotion between `requireWorkspace` and the tx, or pin the exact `roleRank(aRow.role) < ROLE_RANK.admin` guard + `adminOnly` mapping).

### IN-05: Pre-existing F17-class residual in `restore_runs` readers (`/current`, `/runs`)

**File:** `server.js:13612-13657`
**Issue:** Both routes are gated only by `CAP.RESTORE_USE` and read `restore_runs` instance-wide. `/api/backup/restore/runs` returns each row with its parsed `scope` (foreign workspace/project id), `final_name`, `archive_name`, `snapshot_run_id`, `error` and `created_by_name`; `/current` returns the newest running row's id/stage/final name. A restore operator with no membership in the affected workspace/project can read foreign restore-run metadata — the same class as the F17 `backup_runs` gaps this phase closed. Not touched by plan 190-12 (scope was the four backup-run restore surfaces).
**Fix:** If workspace-scoped restore runs are workspace data, apply the shared per-run visibility predicate to these two routes (`backupRunVisible(r.scope, { db, membershipOf, isInstanceAdmin, user, superAccess: isInstanceAdmin(user) && SUPER_ACCESS, instanceTier: 'operator' })`, dropping invisible rows on `/runs` and answering `{ idle: true }` on `/current` when the running row is invisible), or document explicitly that restore history is an instance-operator-only view and add a test pinning that decision.

---

_Reviewed: 2026-12-17T17:48:06Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
