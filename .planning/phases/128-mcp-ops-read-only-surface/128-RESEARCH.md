# Phase 128: MCP Ops Read-Only Surface — Research

**Researched:** 2026-11-30
**Domain:** MCP tool surface extension (capability inheritance for ops reads) in gr8r (Node ESM, node:test harness, zero new npm deps)
**Confidence:** HIGH — every coordinate below was read from source this session; file:line cited throughout. Line numbers in 128-CONTEXT.md had drifted (mcp.js was edited by phases 126/127); the CURRENT line numbers are given here.

## User Constraints (from CONTEXT.md, binding)

- **D-128-1**: Backup tools (`list_backup_runs`, `get_backup_status`, `verify_backup_checksum`) byte-mirror `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` — any composition difference IS a defect. Governance tools (`list_governance_findings`, `list_group_mappings`) refuse unless `isInstanceAdmin` AND `SUPER_ACCESS` truthy at boot — deliberately STRICTER than REST (`/api/governance` GET guard is `isInstanceAdmin` alone). This divergence is a DOCUMENTED FEATURE, not a defect. `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}` loads in `authenticate` per call, DIRECT, no caching (D-14).
- **D-128-2**: `list_governance_findings` = derived projection of the group-mappings rows (same query as the GET), flagging dangling (`ws_exists=0`/`ws_archived=1`), orphan (`live_members=0`), kind/team_id inconsistency. Findings tool returns findings only, NOT the full dump.
- **D-128-3**: Backup payloads carry the frozen D-19 fields only (filename, whole-archive sha256, stage, scope, startedAt) — never filesystem paths, destination credentials, or archive bytes; history cap 50; `verify_backup_checksum` takes runId, reads sidecar info only.
- **D-128-4**: New `test/mcp-ops.test.mjs`; caps orthogonal to key scope (both read- and write-scope keys reach ops reads via the USER's instance_roles); every ops call lands `audit_log` — reads AND refusals included (actor = key owner, target = queried resource).
- **Anti-goals**: no writes, no restore, no `psk_ops_`, no schema/migration, no caching of `ctx.caps`.

**Phase requirements:** OPS-01..05 (see 128-CONTEXT.md; full text verified in REQUIREMENTS.md:62-66).

---

## 1. authenticate insertion point (OPS-01)

**Current resolution chain** — `mcp.js` `authenticate(req)`, now at **mcp.js:187-203** (CONTEXT said 130-136; drift from phases 126/127):

1. `:188-189` — Bearer token regex; missing → 401.
2. `:190-191` — `db.get('select * from api_keys where key_hash = ?', [sha256hex(token)])`; missing/revoked → 401.
3. `:192` — `row.expires_at <= now()` → 401.
4. `:193` — `db.get('select * from users where id = ?', [row.user_id])`.
5. `:194` — workspace row; `:195` — membership row; `:196` — all three present else 401.
6. `:199-201` — throttled last-used stamp (one write/min).
7. `:202` — returns `{ key: row, user, ws, membership, scope: validKeyScope(row.scope) || 'read' }`.

**Insertion point:** between step 5 and the last-used stamp (i.e. after `:196`, before `:199`). Build:

```js
const instanceAdmin = user.is_instance_admin === 1;
const roleRows = await db.all('select role from instance_roles where user_id = ?', [user.id]); // EXACT server.js:6469 query
const caps = capabilitiesFor(instanceAdmin, roleRows.map(r => r.role)); // roles.js — pure module, safe to import
return { key: row, user, ws, membership, scope: ..., caps: {
  BACKUP_MANAGE: caps.includes(CAP.BACKUP_MANAGE),
  RESTORE_USE: caps.includes(CAP.RESTORE_USE),
  isInstanceAdmin: instanceAdmin,
  SUPER_ACCESS: deps.superAccess === true,
} };
```

`ctx` is assigned straight from `auth` (`const ctx = auth;` at **mcp.js:2620**), so `ctx.caps` rides for free once `authenticate` returns it. `handle()` at mcp.js:2614-2640 does auth → session/key checks → `tooMany` rate limit — **no change needed** to the rate-limit or audit plumbing: the caps are already inside `ctx` before any tool dispatch.

**Zero schema/key-type impact — proven by reading the full flow:** `authenticate` reads `api_keys`, `users`, `workspaces`, `memberships` only; the added query reads the **existing** `instance_roles` table (created Phase 85, `server.js` runSchema — verified present at server.js:6469 usage). No new key type: the prefix check is `API_KEY_PREFIX = 'psk_live_'` (mcp.js:156) and `generateApiKey` (mcp.js:162-165) is untouched. `validKeyScope` (mcp.js:172) is untouched — scopes stay `['read','write']`. OPS-01 holds with zero migration.

**D-14 discipline:** the caps query runs inside `authenticate`, which runs on EVERY request (`handle()` first line, mcp.js:2615) — no session-cache shortcut exists for caps (the session Map caches `ctx` but a scope change drops sessions; note the sessions Map stores the ctx object — verify during implementation whether a cached session ctx would survive a mid-session `instance_roles` revocation. The session entry stores `{ ctx, scope }` (mcp.js:183-184) and `handle` only invalidates on **scope** change (mcp.js:2631-2633). **TRAP: a revocation mid-session would NOT invalidate a live session's cached ctx.caps.** Two compliant options: (a) re-compute caps per tools/call (cheap — one `db.all` + pure fn), or (b) treat an instance-role change as a scope change and drop the session. Recommend (a): refresh `ctx.caps` on every `tools/call` after session lookup. This satisfies "revocation latency = one call".)

## 2. The no-import wall — how SUPER_ACCESS reaches mcp.js

**Import direction (verified):** `server.js:65` imports `createMcp` FROM `mcp.js`; mcp.js has **zero** imports from server.js — enforced by the factory pattern documented at mcp.js:174-179:

```js
/* createMcp(deps) keeps this file free of imports from server.js (no circular deps).
   server.js passes its primitives once at boot */
export function createMcp(deps) {
  const { db, now, uid, clientIp, logInfo, logWarn, tooMany, maxBody, ROLE_RANK } = deps;
```

Call site: **server.js:14287** — `const MCP = createMcp({ db: mcpDb, now, uid, clientIp, logInfo, logWarn, tooMany, maxBody: MAX_BODY, ROLE_RANK });` (the `db` dep is itself the forwarding-stub pattern at server.js:14271-14285 — proof that server.js-owned values are routinely injected through deps).

**SUPER_ACCESS const:** server.js:189-199 — strict token discipline, unset defaults `true`, any other token → `null` sentinel. Boot-refuse at **server.js:293-297** (before listen, via main().catch).

**Recommendation — option (a): pass `superAccess` as a createMcp dep.** Add one line to server.js:14287: `superAccess: SUPER_ACCESS`. Rationale:

- It IS the existing pattern (`db`, `maxBody`, `ROLE_RANK` are all server.js-owned constants injected exactly this way). Option (c) (exported config object) adds a second mechanism where one suffices; option (b) (re-read `process.env.SUPER_ACCESS` in mcp.js) duplicates the sentinel logic — a second copy of the boot-refuse discipline that can drift (Pitfall: a future change to the default or token rules updating one copy only).
- **Boot-refuse parity question answered:** mcp.js needs NO check of its own. mcp.js is a library module — it never "boots"; it is instantiated only by server.js (server.js:14287 is the sole call site, verified). server.js already boot-refuses on invalid SUPER_ACCESS (:293-297) before listen, so no MCP route is ever reachable with an invalid flag. A `superAccess === null` would be a programming error, not an attack surface. The kill-switch fixture (SC-2 "governance reads refuse unless SUPER_ACCESS truthy at boot") is proven by booting the server with `SUPER_ACCESS: 'false'` env and asserting refusals — same mechanics as WORKSPACE_CREATION test suites.
- **D-128-1 byte-mirror obligation on the backup side is unaffected** by this choice: backup gates read `ctx.caps.BACKUP_MANAGE`, computed via `capabilitiesFor` — the flag never enters that path.
- The same dep channel also solves the second hidden wall (see §4): `getRunState` for `get_backup_status`.

## 3. Capability funnel (roles.js)

**roles.js is a pure module, importable by mcp.js cleanly** — verified from its header comment (roles.js:1-12): "Pure server-side module … no process.env reads; DB access is injected by the caller (server.js hasInstanceRole passes the rows in — never imported here)". It imports nothing from server.js. mcp.js currently imports only `node:` modules + nothing else of the repo (verified: no repo-internal imports in mcp.js) — adding `import { CAP, capabilitiesFor } from './roles.js'` introduces the first repo-internal import into mcp.js, which is safe (roles.js has no dependency chain) but must be stated in the plan since it's a first.

**Signatures (verbatim from roles.js):**
- `roles.js:24` — `export const CAP = Object.freeze({ BACKUP_MANAGE: 'backup_manage', RESTORE_USE: 'restore_use', ARCHIVE_READ: 'archive_read', INSTANCE_ROLES_MANAGE: 'instance_roles_manage' })`
- `roles.js:65-75` — `export function capabilitiesFor(isInstanceAdmin, roles)` — D-12 short-circuit: `if (isInstanceAdmin) return [...ALL_CAPS];` else union of `ROLE_CAPS[role]` arrays; unknown slugs contribute nothing, never throws.
- `roles.js:47-53` — `ROLE_CAPS = { backup_operator: [CAP.BACKUP_MANAGE], restore_operator: [CAP.RESTORE_USE] }`.

**server.js:6469 query shape to replicate exactly** (inside `userCapabilities`, server.js:6467-6473):

```sql
select role from instance_roles where user_id = ?
```

REST route usage is `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` (e.g. server.js:10967, 10970) which resolves via `userCapabilities` (:6467) → `capabilitiesFor` (:6471). The MCP mirror must call `capabilitiesFor(isInstanceAdmin, rows.map(r => r.role))` and test `CAP` membership — never test role slugs directly (D-09).

## 4. Backup data surface (OPS-03)

### get_backup_status — mirror of GET /api/backup/runs/current (server.js:10956-10988, verified verbatim)

The REST route: guard `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` → else keyed 403 `backupRoleRequired`; then reads **in-memory run state** via `getRunState()` (imported from backup-engine.js at server.js:89):

- No run → `{ stage: 'idle' }`.
- Payload frozen D-19: `{ scope: { kind, id ?? null }, stage, startedAt: new Date(rs.startedAt).toISOString() }`.
- `stage === 'uploading'` adds `partsDone` / `partsTotal` (D-88-5).
- `stage === 'done'` adds `filename` + `sha256`.

**No-import wall #2:** `getRunState` is a server.js-scoped import (server.js:89). mcp.js cannot reach it. **Recommendation: add a `getRunState` dep to the createMcp call** (server.js:14287), same channel as `superAccess`. D-128-1's byte-mirror obligation applies to the GATE (`hasInstanceRole(CAP.BACKUP_MANAGE)`), not to the transport of the snapshot fn — passing the real `getRunState` through deps preserves byte-identical payload semantics.

**D-19-safe field names for get_backup_status (verbatim from :10974-10988):** `stage`, `scope.kind`, `scope.id`, `startedAt`, `partsDone` (uploading only), `partsTotal` (uploading only, nullable), `filename` (done only), `sha256` (done only). The MCP tool should return exactly this object.

### list_backup_runs — mirror of GET /api/backup/runs (server.js:10998-11177)

REST guards (`:10999-11002`): `hasInstanceRole(CAP.BACKUP_MANAGE) || hasInstanceRole(CAP.RESTORE_USE)` — **note: history is readable by BOTH operator roles**, unlike status (BACKUP_MANAGE only). The byte-mirror must replicate this OR-composition for the history tool. Cap 50 (`limit = min(max(parseInt(limitRaw ?? '50'),1),200)` at :11044-11046 — REST default 50; D-128-3 fixes MCP at 50).

**D-19-safe run-row field names** — the `backup_runs` table (server.js:894-912, verbatim): `id, task_id, scope, trigger, status, started_at, finished_at, duration_ms, size_bytes, sha256, filename, error, uploaded` (+ Phase 88 additions `ftp_uploaded, smb_uploaded, remote_pruned, checksum_ok, checksum_checked_at, missing_blob_count, gfs_bucket`).

**TRAP — the whitelist, not the blacklist:** REST history returns essentially the whole row plus derived `location`/`label`. Under D-128-3 the MCP tool must carry a FROZEN SAFE subset. Recommended safe fields (needed to identify runs and verify): `id, taskId, scope (parsed {kind, id}), trigger, status, startedAt (ISO), finishedAt, durationMs, sizeBytes, sha256, filename, createdAt, checksumOk, checksumCheckedAt`. **NEVER expose:** `error` string? — REST exposes it client-side; D-128-3 says "no filesystem paths, destination credentials, archive bytes". Error strings may embed destination detail — safest call: **omit `error`** (or sanitize: flag-only `failed: true` already carried by `status`). **Omit:** `uploaded, ftp_uploaded, smb_uploaded` (destination-mirror truth = destination info), `gfs_bucket`, `remote_pruned`, `missing_blob_count`, and REST's derived `location`/`label` (label embeds `instanceSlug()` + bucket — destination data). The payload-assertion test (SC-3) greps responses for path shapes (`/`, `s3://`, `ftp`, `smb`) and destination-credential key names.

Note `scope` is stored as JSON text; parse server-side, return `{kind, id}` only. REST does per-run fail-closed visibility for workspace/project scopes (superAccess-union or live membership, :11050-11081) — the instance-tier MCP caller holds BACKUP_MANAGE; simplest byte-mirror: replicate the `visible()` logic too, or (defensible, must be stated in plan) note that D-128-3 pins data SHAPE and the GATE; per-run scope visibility is the REST parity question to settle at plan time — recommend replicating `visible()` verbatim via deps-injected helpers, since a BACKUP_MANAGE holder is already an operator; but the owner's hardening posture favors fail-closed. **Flag for planner as the one open gray zone.**

### verify_backup_checksum — REST is POST /api/backup/verify-checksum (server.js:12211-12300)

REST mechanics: throttle `verifychecksum|<uid>` 10/15min → gate `BACKUP_MANAGE || RESTORE_USE` → runId regex `^[A-Za-z0-9_-]{1,64}$` → row lookup (`select id, task_id, sha256, filename, uploaded, ftp_uploaded, smb_uploaded from backup_runs where id = ?`) → **re-hash the archive** (local file via `sha256AndSize(localPath)`, or staged-fetch from S3/FTP/SMB mirrors) → compare vs stored `sha256` → BOTH outcomes persist `checksum_ok` + `checksum_checked_at` on the run row; response carries only `{ ok, checkedAt }`; a mismatch is a RESULT (200, ok:false), never a refusal.

**MCP contract per D-128-3: "takes a runId and reads the sha256 sidecar only."** The MCP tool must NOT re-hash (no archive bytes, no filesystem access from the tool). Design: runId regex (same allow-list — blocks `../etc/passwd`), row lookup for `sha256, filename, checksum_ok, checksum_checked_at, status`, then either (i) re-hash via a deps-injected hash primitive (uses server.js's existing machinery — but that touches archive bytes server-side; the AGENT never sees them, which is what D-128-3 actually forbids: "never archive bytes reach the agent"), or (ii) pure sidecar read: return `{ runId, filename, sha256, checksumOk, checksumCheckedAt }` and perform a fresh local re-hash only if the archive exists — mirror the REST `ok` semantics without exposing bytes. **Recommendation:** deps-inject the minimal verify primitive `verifyChecksum(runId) → { ok: boolean|null, checkedAt }` that internally reuses `sha256AndSize` on the local file only (never the S3/FTP/SMB ladder — remote fetch belongs to REST), persists `checksum_ok`/`checksum_checked_at` identically, and never returns paths. Test patterns to copy: `test/backup-checksum.test.mjs` (verified: refusal rows persist no result `:137`, unmodified archive → `{ok:true, checkedAt}` with `checksum_ok=1` `:146`).

**Sidecar mechanics reference:** sidecar = `<filename>.sha256` beside the archive in backupsDir; deletion order sidecar-first (server.js:4357, :4599); written at export, uploaded to destinations as the integrity stamp (server.js:422 comment). The MCP tool never touches the file path — only the row's `sha256` column.

## 5. Governance data surface (OPS-04)

### Row shape — GET /api/governance/group-mappings (server.js:9554-9607, verified)

Guard chain `:9556-9558`: sameOrigin → requireUser → `if (!isInstanceAdmin(operator)) return fail(403, 'operatorOnly', ...)` — **isInstanceAdmin ALONE; SUPER_ACCESS not consulted for governance reads in REST** (that's the D-128-1 divergence the owner hardened in MCP). Note: NO `sameOrigin`/CSRF applies to MCP (bearer-auth route family).

Query `:9559-9571` (verbatim shape to replicate — one query, LEFT JOIN, correlated count with EXACT equality `provenance = 'group:' || gm.group_guid`, never LIKE):

```sql
select gm.id, gm.group_guid, gm.workspace_id, gm.role, gm.kind, gm.label,
       gm.team_id, gm.created_at, gm.updated_at,
       w.name as workspace_name, w.slug as workspace_slug,
       w.id is not null as ws_exists, w.archived as ws_archived,
       (select count(*) from memberships mm
          where mm.workspace_id = gm.workspace_id
            and mm.provenance = 'group:' || gm.group_guid) as live_members
  from group_mappings gm
  left join workspaces w on w.id = gm.workspace_id
 order by gm.created_at desc
```

Projection `:9573-9607`: adds server-side `teamName` resolution via `docTeamNames(wr.doc)` (:9575-9583; fn defined **server.js:4843-4849** — parses `JSON.parse(doc).data.teams` into `Map<teamId, name>`, one doc parse per distinct live workspace with team_id; NO json_extract for pg parity). Output fields (camelCase, verbatim list): `id, groupGuid, workspaceId, workspaceName (null if dead), workspaceSlug (null if dead), role, kind, teamId ?? null, teamName ?? null, teamMissing, label (raw), createdAt, updatedAt, dead, deadReason ('workspace-deleted'|'workspace-archived'|null), liveMembers`. `dead = !ws_exists || ws_archived === 1`. MCP mirrors this EXACT shape (D-128-3: same data scope as REST, limit 200).

`docTeamNames` is a tiny pure fn (server.js:4843) — **duplicate it in mcp.js is NOT needed**: it only reads `doc` which mcp.js already loads via its own `loadDoc`. Either re-implement the 5-line pure fn in mcp.js (house precedent: mcp.js hand-mirrors constants, see `MCP_DEFAULT_PREFS` comment mcp.js:125-128) or deps-inject; recommend hand-mirror with a comment citing server.js:4843 (keeps mcp.js's no-import-of-server.js wall while matching the established constant-mirror discipline).

### Findings projection (D-128-2) — derived, from the SAME rows

Rules (each verified against source semantics):

1. **Dangling** — `dead === true`: `ws_exists = 0` → `deadReason 'workspace-deleted'`; `ws_archived === 1` → `'workspace-archived'`. (Source: projection `:9600-9602`.)
2. **Orphan** — `live_members === 0` (count of memberships with exact-equality provenance; team rows never enter the count — Pitfall 4 note at :9574).
3. **kind/team_id inconsistency** — valid combos today (verified: `group_mappings` DDL server.js:799-812: `kind check in ('workspace','operator')`, `team_id` nullable, "references the doc's teams[] whitelist (no FK, checked at write time)"; the ONLY insert path writes `kind: 'workspace'` with optional teamId, server.js:9508-9524). Therefore inconsistent rows are:
   - `team_id IS NOT NULL` but `teamMissing === true` (team not in live workspace doc teams) — already computed by the GET projection;
   - `kind = 'operator'` with any `team_id` (dormant kind — currently unreachable via the insert path; defensive projection rule only);
   - `ws_archived` workspace with `team_id` (team resolution is only attempted for live workspaces, :9575 — an archived ws + team_id can never resolve).
   
   Findings tool returns the findings list with underlying row fields (`id, groupGuid, workspaceId, kind, teamId, reason` + the specific evidence field: `deadReason` / `liveMembers` / `teamMissing`), NOT the full dump.

## 6. Audit discipline (OPS-05)

**Existing write path (verified):** `audit(ctx, ip, action, targetName)` at **mcp.js:241-253** — inserts into `audit_log` (actor_id = `ctx.user.id` — the key OWNER, target_id = `ctx.key.id`, action, ip, workspace_id = `ctx.ws.id`, snapshot name/email columns). Success path: after `tool.run` returns, `await audit(ctx, ip, `mcp.${name}`, `mcp:${name}`)` (mcp.js:2599). Refusal path: an error thrown with `err.mcpToolError = true` (helper at mcp.js:317) is caught at mcp.js:2602-2605 → `await audit(ctx, ip, `mcp.${name}.error`, `mcp:${name}`)` and returned as a JSON-RPC `isError` result.

**What's needed for SC-5:**
- Success audit rows for the 5 ops tools: **free** — the existing post-run audit covers reads.
- Refusal audit rows: **free IF refusals are thrown via the mcpToolError helper** (capability-refusal error object). Each refusal should carry a distinguishable action, e.g. `mcp.list_group_mappings.error` — the target argument should name the queried resource (for `verify_backup_checksum` and `get_backup_status`, pass the runId as targetName so "target = the queried resource" holds; the default `mcp:${name}` target is acceptable for unfiltered list tools, but SC-5's wording favors per-resource targets where an id exists).
- **Do NOT** add a pre-dispatch audit or bypass the helper — refusal-in-tool == one audit row automatically. Verify in implementation that the audit target for refusal cases includes the queried runId/resource (the current refusal audit hardcodes target `mcp:${name}` — mcp.js:2604 — so a small change to pass the tool-declared target through the error object may be needed; flag for planner).

## 7. Test host design (test/mcp-ops.test.mjs, new file)

**Fixture patterns to copy (verified):**
- `test/helpers/server.mjs:48` — `startServer({ dataDir, env })`: spawns a real server.js per suite, per-call env merged over BASE_ENV (`{...process.env, ...BASE_ENV, PORT, DATA_DIR, ...env, DB_PATH}`) — **so `SUPER_ACCESS: 'false'` is passed per startServer call** for the boot-flag matrix; BASE_ENV (:24-33) contains WORKSPACE_CREATION/SEED_DATA=false/ADMIN creds; `stop()` SIGTERMs and cleans the temp dir.
- `withDb(dbPath, fn)` (helpers/server.mjs:176) — direct DatabaseSync writes for seeding (`instance_roles` rows, `backup_runs` rows, doc patches) — exactly the pattern used at test/mcp.test.mjs:106-115 (doc patch) and backup-checksum.test.mjs:48 (run-row assertion).
- Key creation: POST `/api/keys` via the logged-in owner session (test/mcp.test.mjs:108-115, `createKey` helper) → raw `psk_live_` key returned once.
- MCP RPC helpers: `handshake(key)`, `rpc(key, method, params)` from test/mcp.test.mjs — copy or extract to the new file (dedicated file per D-128-4, so duplicate the ~40-line helpers rather than share).
- **Seeding `instance_roles`:** `withDb(server.dbPath, db => db.prepare("insert into instance_roles (id, user_id, role, created_at, created_by) values (?,?,?,?,?)").run(...))` — role values constrained to `backup_operator|restore_operator` (roles.js:47 CHECK parity). Grant/revoke mid-suite = delete the row, then assert next call reflects it (D-14 fixture).
- **Seeding `backup_runs`:** direct insert with the column set from server.js:894-912 (status CHECK values: running/succeeded/failed/upload_failed/interrupted/skipped_overlap/deleted; trigger CHECK manual/scheduled). For verify tests, copy backup-checksum.test.mjs's approach (real file in backupsDir + row with matching sha256).
- **Seeding group_mappings + memberships:** insert `group_mappings` rows directly (kind 'workspace' only via real paths is the REST reality, but direct seed may plant 'operator' rows to test the defensive finding rule); memberships with `provenance = 'group:<guid>'` to control `live_members`; archive/delete workspaces via doc patch or SQL to control `ws_exists`/`ws_archived`.
- **is_instance_admin seeding:** `users.is_instance_admin` is a column (server.js:494); the ADMIN_EMAIL owner is the natural admin — verify whether owner@test.local gets `is_instance_admin=1` at boot (server.js:3977 queries it); if not, `withDb` patch the users row. Member/non-admin users: created via invite/join flow (test/mcp.test.mjs:900 pattern) or direct SQL.

**Fixture matrix (ROADMAP SC-2/SC-4):** {admin(is_instance_admin=1), member(instance_roles: backup_operator), non-admin(plain user)} × {SUPER_ACCESS 'true', 'false'} on the 5 tools + REST parity spot-checks. Plus: boot-flag kill-switch (server with SUPER_ACCESS='false': governance refused even for admin; backup tools still work — proving the kill-switch gates governance only), boot-refuse fixture (invalid SUPER_ACCESS token, e.g. `'yes'` → server exits before ready; assert `startServer` throws "server did not start"), backup mirror matrix (admin × caps {BACKUP_MANAGE, RESTORE_USE, none} on status vs history vs checksum — status=BACKUP_MANAGE only, history/checksum=both roles), revocation latency fixture (grant → call OK → revoke → next call refused, same session).

**tools/list same-commit discipline:** the assertion at **test/mcp.test.mjs:156-205** is a full `assert.deepEqual(names, [...])` over the ENTIRE sorted tool list (per-file, exhaustive — verified) — **it must gain the 5 new names in the same commit**, or the baseline suite goes red. Count: 56 existing + 5 = 61 (corrected post-127: the 37 figure predates phases 126/127 landing ~19 tools).

---

## Trap list (planner: turn into verification steps)

1. **No-import wall ×2** — mcp.js must never import server.js; `SUPER_ACCESS` AND `getRunState` both arrive as `createMcp` deps (extend server.js:14287 call site). mcp.js's first repo-internal import becomes `roles.js` (pure, no chain) — the only one allowed.
2. **Caps per-call, NOT cached** — session ctx is cached in the sessions Map and only invalidated on scope change (mcp.js:2631-2633); a mid-session `instance_roles` revocation must still apply on the next tool call → recompute caps per tools/call (or drop session on role change).
3. **D-19 field whitelist enforced by construction** — build the response objects field-by-field (never spread the row, never `...pub`). The payload-assertion test greps for paths/credentials/destination fields (`uploaded`, `ftp_uploaded`, `smb_uploaded`, `gfs_bucket`, `location`, `error`, `label`).
4. **History gate composition** — history/checksum gate is `BACKUP_MANAGE || RESTORE_USE`; status gate is `BACKUP_MANAGE` alone. Mirroring the wrong one breaks byte-parity either way.
5. **Findings derived, not duplicated** — one query, projection in JS; findings tool returns findings only; group-mappings tool returns the full dump. No second query.
6. **Audit on refusals** — refusals must be thrown via the mcpToolError helper to land audit rows; verify the target field carries the queried resource (may need to thread targetName through the refusal error).
7. **tools/list same-commit** — test/mcp.test.mjs:160 deepEqual needs the +5 names or the suite is red at that commit.
8. **Byte-mirror is one-directional** — REST governance GET is `isInstanceAdmin` alone; MCP is `isInstanceAdmin AND SUPER_ACCESS` (D-128-1 DOCUMENTED DIVERGENCE — document in tool description/test comments, never "fix" it).
9. **Pin discipline** — no new logActivity verbs, no new UI strings → data-a/data-v/verbs pins unmoved; no i18n keys (tool descriptions are English-only wire text).

## Suggested task breakdown

1. **Tracer task** — deps change (server.js:14287: `superAccess`, `getRunState`), `authenticate` caps insertion (mcp.js:196), roles.js import, `get_backup_status` tool end-to-end + its tests (gate matrix + D-19 payload assertion + audit row). Proves the whole chain.
2. **Backup trio** — `list_backup_runs` (OR-gate, cap 50, whitelisted fields, per-run visibility decision from §4) + `verify_backup_checksum` (runId regex, row lookup, deps-injected verify primitive, result-not-refusal semantics) + tests incl. reusing backup-checksum patterns.
3. **Governance pair + findings** — `list_group_mappings` (query replica + docTeamNames mirror, cap 200) + `list_governance_findings` (projection rules) + hardened-gate tests + REST-divergence documentation.
4. **Audit + matrix** — refusal audit target threading, full {admin,member,non-admin}×{true,false} matrix, revocation-latency fixture, boot-refuse fixture, tools/list +5 same-commit, baseline suite run.

## Open Questions (gray zone carried to planner)

1. **Per-run visibility on `list_backup_runs`** — REST applies fail-closed per-row `visible()` for workspace/project scopes; D-128-3 pins data shape + gate but not row-level visibility. Recommend replicating `visible()` verbatim (deps-inject `membershipOf` + scope parsing) — byte-mirror posture; confirm at plan review.

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | ADMIN_EMAIL owner gets `is_instance_admin=1` at boot in the test harness | §7 | fixture matrix mis-seeded; mitigation: withDb patch |
| A2 | `error` column omission from MCP run rows is D-128-3-compliant (error strings may embed destination detail) | §4 | owner may want error surfaced; safe default is omit |
| A3 | Line numbers will not drift further before planning | all | planner should re-grep before final task file:line pins (FMT-08 discipline) |
