# Phase 185: MCP Residual Gates - Pattern Map

**Mapped:** 2026-12-15
**Files analyzed:** 9 source/test/doc surfaces (6 modified, 1 new test file, 1 conditional test edit, 5 locale catalogues counted as one loop)
**Analogs found:** 9 / 9 (one file — the new test suite — has no exact prior file, but a direct template: `test/mcp-gates.test.mjs`)

All analog paths below were verified git-tracked (`git ls-files -- <path>` non-empty). No mirror paths.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `mcp.js` — `authenticate()` (MED-01 archived gate, MED-03 slim select) | service (auth funnel) | request-response | `mcp.js:341-358` + REST parity oracle `server.js:7406-7453` (`requireWorkspace`) | exact |
| `mcp.js` — `list_activity` / `list_notifications` / `list_labels` (MED-02) | service (tool projection) | transform | `mcp.js:601-612` (`readableProjectIds`/`visibleTasks`) + `server.js:2056-2057` (`redactDoc` predicate) | exact |
| `mcp.js` — `dispatch` `initialize` + constants (MED-03 session cap, `API_KEY_MAX_PER_USER` export) | service (session registry) | event-driven (registry) | `mcp.js:3433-3461`, `mcp.js:166-184` (key constants/exports) | role-match |
| `server.js` — import + `POST /api/keys` per-user active-key cap | route handler | CRUD | `server.js:65` (import) + `server.js:9542-9579` (`POST /api/keys` guards) | exact |
| `src/locales/{en,fr,es,de,nl}.json` — `err.tooManyKeys` | config (i18n catalogue) | — | `err.keyLabelRequired` / `err.invalidExpiry` entries (`src/locales/en.json:1871-1874` + fr/es/de/nl) | exact |
| `test/mcp-residual-gates.test.mjs` (NEW) | test (integration) | request-response | `test/mcp-gates.test.mjs` (full model) + `test/governance.test.mjs:135-175` (operator archive cell) + `test/mcp.test.mjs:25-158` (handshake helpers) | exact (template) |
| `test/mcp.test.mjs` (conditional: only if `API_KEY_MAX_PER_USER = 20`) | test (integration) | request-response | `createKey` helper `test/mcp.test.mjs:155-158` + revocation idiom `test/mcp.test.mjs:1414-1419` | role-match |
| `docs/MCP.md` | config/docs | — | `docs/MCP.md:1316-1346` (§6 Errors + §7 Implementation notes), intros at `:8-12`, `:44-60` | exact |
| `docs/wiki/{en,fr}/mcp-connect-agent.md` + `docs/wiki/{en,fr}/mcp-command-manual.md` | config/docs | — | each other (EN/FR lockstep) — error tables at EN `mcp-command-manual.md:1195-1205`, FR `:1217-1227`; limits line at `mcp-connect-agent.md:21` | exact |

> **Discovery beyond RESEARCH.md:** adding a new server error code `tooManyKeys` via `fail(res, 409, 'tooManyKeys', ...)` **requires** locale entries. `test/error-codes.test.mjs` statically extracts every `fail(res, <n>, '<code>')` from `server.js` and asserts `en['err.<code>']` and `fr['err.<code>']` are non-empty strings (lines 18-32). The derived catalogue check (`test/i18n-core-features.test.mjs:236-260`) enforces `es/de/nl ⊆ en` and `en ⊆ fr`, and repo convention (comment in the same test, D-12) is all 5 catalogues in the same commit. The client resolves API codes through `tErr(code, …)` → `err.${code}` (`src/core/i18n.js:247-251`, used at `src/core/api.js:103`; the API-keys card toast is `src/actions/actions.js:2797` `toast(tErr(res))`). This is a mandatory file the research did not list.

## Pattern Assignments

### `mcp.js` — `authenticate()` (MED-01 archived gate + MED-03 slim workspace row)

**Analog (same file):** `mcp.js:341-358`
**Parity oracle:** `server.js:7431-7446` (`requireWorkspace`)

**Imports/exports context** — `mcp.js` imports `node:` built-ins only; no server.js import (circular-dep ban documented at `mcp.js:186-189`). Do NOT add an import.

**Current `authenticate` core** (`mcp.js:341-358`):
```js
async function authenticate(req) {
  const m = /^Bearer\s+(.+)$/i.exec(String(req.headers['authorization'] || ''));
  if (!m) return { status: 401, code: 'mcpUnauthorized', message: 'Missing bearer token' };
  const row = await db.get('select * from api_keys where key_hash = ?', [sha256hex(m[1].trim())]);
  if (!row || row.revoked_at) return { status: 401, code: 'mcpUnauthorized', message: 'Invalid or revoked API key' };
  if (row.expires_at <= now()) return { status: 401, code: 'mcpUnauthorized', message: 'API key expired' };
  const user = await db.get('select * from users where id = ?', [row.user_id]);
  const ws = await db.get('select * from workspaces where id = ?', [row.workspace_id]);
  const membership = await db.get('select * from memberships where workspace_id = ? and user_id = ?', [row.workspace_id, row.user_id]);
  if (!user || !ws || !membership) return { status: 401, code: 'mcpUnauthorized', message: 'API key no longer valid' };
  const caps = await computeCaps(user);
  if (!row.last_used_at || row.last_used_at < now() - 60_000) {
    await db.run('update api_keys set last_used_at = ? where id = ?', [now(), row.id]);
  }
  return { key: row, user, ws, membership, scope: validKeyScope(row.scope) || 'read', caps };
}
```

**REST parity oracle** (`server.js:7431-7446`):
```js
if (!ws || !membership) {
  fail(res, 404, 'workspaceNotFound', 'Workspace not found');
  return null;
}
if (ws.archived === 1 && !isOperator) {
  fail(res, 403, 'workspaceArchived', 'This workspace is archived');
  return null;
}
```
Order rule (Pitfall 5): keep the existing 401 `'API key no longer valid'` FIRST, then add after it:
```js
if (ws.archived === 1) return { status: 403, code: 'mcpWorkspaceArchived', message: 'This workspace is archived' };
```
and change the workspace select to the five-column limited select (Pitfall 6 — must include `archived`):
```js
const ws = await db.get('select id, slug, name, color, archived from workspaces where id = ?', [row.workspace_id]);
```
Columns verified in schema `server.js:590-602` (with `adapterEnsureColumn('workspaces','archived',...)` at `server.js:1110`); only `.id/.name/.slug/.color` are read in `mcp.js` (`deliver`/`emit`/`audit` use `ctx.ws.id`/`ctx.key.id`/`ctx.user` at `mcp.js:257, 283, 245, 255, 403`).

**Error writer shape** (`mcp.js:360-366`) — the 403 comes out as `HTTP 403 {"error":"This workspace is archived","code":"mcpWorkspaceArchived"}`:
```js
function fail(res, status, code, message) {
  if (!res.headersSent) {
    const payload = JSON.stringify({ error: message, code });
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(payload);
  } else res.end();
}
```
`handle()` calls `authenticate` before any protocol work (`mcp.js:3556-3560`), so one check freezes POST initialize/tools, DELETE, GET SSE and delivery.

---

### `mcp.js` — `list_activity`, `list_notifications`, `list_labels` (MED-02)

**Analog (same file):** visibility funnel `mcp.js:601-612` (`readableProjectIds` / `visibleTasks`)
**Parity oracle:** `server.js:1974-1978` (`hiddenTaskIds`) and `server.js:2056-2057` (`redactDoc` two-term row predicate)

```js
// mcp.js:601-612 — the ONLY visibility funnel the MCP read tools use
async function readableProjectIds(ctx, doc) {
  const ok = new Set();
  for (const p of projectsOf(doc)) {
    if (!p.archived && (await canReadProject(ctx, p))) ok.add(p.id);
  }
  return ok;
}
async function visibleTasks(ctx, doc) {
  const ok = await readableProjectIds(ctx, doc);
  return tasksOf(doc).filter(t => !t.archived && ok.has(t.project));
}
```

```js
// server.js:1974-1978 — hiddenTasks semantics (task's stored project)
function hiddenTaskIds(doc, hiddenProjects) {
  const seen = new Set();
  for (const t of doc?.data?.tasks || []) if (t?.id && hiddenProjects.has(t.project)) seen.add(t.id);
  return seen;
}
// server.js:2056-2057 — the exact two-term predicate to mirror per row
data.activity = Array.isArray(data.activity) ? data.activity.filter(a => !hiddenProjects.has(a.project) && !hiddenTasks.has(a.task)) : data.activity;
data.notifs = Array.isArray(data.notifs) ? data.notifs.filter(n => !hiddenProjects.has(n.project) && !hiddenTasks.has(n.task)) : data.notifs;
```

**Current tools:**

`list_labels` (`mcp.js:1749-1770`, loop at `1758-1764`):
```js
for (const t of tasksOf(doc)) {
  if (t.archived) continue;
  for (const l of Array.isArray(t.labels) ? t.labels : []) {
    if (l in counts) counts[l]++;
    else other++;
  }
}
```
→ swap source to `for (const t of await visibleTasks(ctx, doc))` (no `t.archived` skip needed).

`list_notifications` (`mcp.js:2594-2623`, rows at `2602-2605`):
```js
const rows = (Array.isArray(doc?.data?.notifs) ? doc.data.notifs : [])
  .filter(n => n && typeof n.to === 'string')
  .filter(n => !a.unreadOnly || !n.read)
  .slice(0, a.limit ?? 30)
  .map(n => ({ ... }));
```

`list_activity` (`mcp.js:2624-2645`, rows at `2632`):
```js
const rows = (Array.isArray(doc?.data?.activity) ? doc.data.activity : []).slice(0, a.limit ?? 30).map(e => ({ ... }));
```

**Required insertion pattern** (Pitfall 3 — BEFORE `.slice`, two terms, task→project map from `tasksOf(doc)` which both tools already build at `mcp.js:2600/2630`):
```js
const doc = await loadDoc(ctx.ws);
const ok = await readableProjectIds(ctx, doc);
const taskProject = new Map(tasksOf(doc).map(t => [t.id, t.project]));
const visibleRow = r => {
  if (!r) return false;
  if (r.project != null && !ok.has(r.project)) return false;
  if (r.task != null) {
    const pid = taskProject.get(r.task);
    if (pid != null && !ok.has(pid)) return false;
  }
  return true;
};
// then rawRows.filter(visibleRow) BEFORE existing filters/slice
```
Do **not** change `canReadProject` (`mcp.js:572-575` admin bypass) — pinned drift (`test/mcp.test.mjs:1367-1376`). Pin the member actor `m_plain`.

---

### `mcp.js` — `dispatch` initialize cap + exported key cap constant (MED-03)

**Analog (same file):** JSON-RPC helper `mcp.js:3425-3431`; initialize branch `mcp.js:3433-3461`; reply writer `handle` `mcp.js:3601-3610`; key constants `mcp.js:168-184`.

**Exports block** (`mcp.js:168-170`) — add the new constant here:
```js
export const API_KEY_PREFIX = 'psk_live_';
export const API_KEY_DAYS = [30, 90, 365]; // expiry is mandatory — no permanent keys
export const API_KEY_SCOPES = ['read', 'write'];
```
Add `export const API_KEY_MAX_PER_USER = <20|64>;` (Pitfall 2 decision) and a module-local `const MAX_SESSIONS_PER_KEY = 32;` (< 60/min rate limit, Pitfall 1).

**Current initialize branch** (`mcp.js:3435-3461`):
```js
if (method === 'initialize') {
  const session = crypto.randomUUID();
  sessions.set(session, { ctx, scope: ctx.scope, res: null, subscribed: false, queue: [], lastActivity: Date.now() });
  return { status: 200, session, body: jsonRpcResult(id, { ... }) };
}
```
`sessions` Map declared at `mcp.js:212`; removals only at idle sweep `mcp.js:300-317`, DELETE `mcp.js:3612-3630`, scope-drop `mcp.js:3573-3586`; `sessions.size` never read today.

**Cap pattern** (self-healing per-key count, per `e.ctx.key.id`; 429 JSON-RPC body — Pitfall 1 & Open Question 3):
```js
let owned = 0;
for (const [, e] of sessions) if (e.ctx.key.id === ctx.key.id) owned += 1;
if (owned >= MAX_SESSIONS_PER_KEY) {
  return { status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') };
}
```
`jsonRpcError` (`mcp.js:3429-3431`): `return { jsonrpc: '2.0', id, error: { code, message } };`
Delivery path (`mcp.js:3606-3610`) writes `reply.status`/`reply.body` and only sets `mcp-session-id` when `reply.session` exists — the refusal returns no session header automatically. Note this differs in body shape from the rate-limit 429 (`fail()` `{error, code:'mcpTooManyRequests'}`, `mcp.js:3563`).

---

### `server.js` — import + `POST /api/keys` per-user active-key cap (MED-03)

**Analog:** the route's own guard chain `server.js:9542-9579`, and the import line `server.js:65`.

**Import line** (`server.js:65`):
```js
import { createMcp, generateApiKey, API_KEY_DAYS, validKeyDays, validKeyScope } from './mcp.js';
```
→ add `API_KEY_MAX_PER_USER`.

**Current route guard chain** (`server.js:9542-9558`):
```js
if (pathname === '/api/keys' && method === 'POST') {
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  const user = await requireUser(req, res);
  if (!user) return;
  const body = await readJson(req);
  const label = String(body?.label || '').trim().slice(0, 60);
  if (!label) return fail(res, 400, 'keyLabelRequired', 'Enter a label for this key');
  const scope = validKeyScope(String(body?.scope || ''));
  if (!scope) return fail(res, 400, 'invalidScope', 'Scope must be read or write');
  const days = validKeyDays(body?.days);
  if (!days) return fail(res, 400, 'invalidExpiry', `Expiry must be one of: ${API_KEY_DAYS.join(', ')} days`);
  const wsId = String(body?.workspaceId || '');
  const membership = await membershipOf(wsId, user.id);
  if (!membership) return fail(res, 403, 'notAMember', 'You are not a member of that workspace');
```
Insert the cap check **after** the membership check (Pitfall 6/anti-pattern: validation 400 and membership 403 must stay first):
```js
const liveKeys = await db.get('select count(*) as n from api_keys where user_id = ? and revoked_at is null and expires_at > ?', [user.id, now()]);
if (liveKeys.n >= API_KEY_MAX_PER_USER) return fail(res, 409, 'tooManyKeys', `At most ${API_KEY_MAX_PER_USER} active API keys per account`);
```
`fail()` in server.js (`server.js:7097-7099`): `return json(res, status, { error: message, code, ...extra });`
Index `api_keys_user on api_keys(user_id)` exists (`server.js:756`); columns exist (`server.js:743-755`); `now` is in scope (used at `9568`).

⚠️ This new `fail(res, 409, 'tooManyKeys', …)` literal is consumed by `test/error-codes.test.mjs` — the locale entries below are mandatory.

---

### `src/locales/{en,fr,es,de,nl}.json` — `err.tooManyKeys` (mandatory, discovered)

**Analog:** existing `/api/keys` codes at `src/locales/en.json:1871-1874` (all five catalogues carry them at corresponding lines, e.g. `fr.json:1871`, `es.json:1871`, `de.json:1871`, `nl.json:1871`):
```json
"err.keyLabelRequired": "Enter a label for this key",
"err.invalidScope": "Scope must be read or write",
"err.invalidExpiry": "Choose a validity period for this key",
"err.keyNotFound": "API key not found",
```
Add `"err.tooManyKeys"` to all 5 catalogues in the same commit (EN + FR mandatory by `test/error-codes.test.mjs:19-26`; `es/de/nl ⊆ en` and `en ⊆ fr` by `test/i18n-core-features.test.mjs:245-252`; all-5 is the documented convention `D-12`). Client wiring already exists: `tErr(code, params, raw)` → `err.${code}` at `src/core/i18n.js:247-251`; consumed at `src/core/api.js:103`; the API-keys card at `src/actions/actions.js:2795-2799` (`toast(tErr(res))`). No source code edit needed in `src/`.

---

### `test/mcp-residual-gates.test.mjs` (NEW — red-first integration suite)

**Primary analog:** `test/mcp-gates.test.mjs` (whole file — best model: same fixture server, duplicated helpers, real SQLite)
**Secondary analogs:** `test/governance.test.mjs:135-175` (operator archive/unarchive round-trip), `test/mcp.test.mjs:25-158` (handshake/`callTool` helpers), `test/mcp-ops.test.mjs:39-75` (per-server `base` parameter variant if using a dedicated server for MED-03 caps).

**File header + imports** (`test/mcp-gates.test.mjs:1-24`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { login, startServer, withDb } from './helpers/server.mjs';
import { DatabaseSync } from 'node:sqlite';
import { createVisibilityFixtureDb, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';
```
Convention (D-128-4): helpers are duplicated in-file, never imported from another test file.

**Duplicated MCP helpers to copy** (`test/mcp-gates.test.mjs:30-93`): `RPC_ID`, `INIT_PARAMS`, `emailOf`, `mcpPost(key, body, session)`, `rpc(key, method, params, session)`, `callTool(mid, name, args)`, plus `storedProjects`/`auditRows` via `withDb` (`:97-115`). `mcpPost` shape:
```js
const mcpPost = async (key, body, session) =>
  fetch(`${server.base}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify(body),
  });
```

**Pre-boot fixture patch idiom** (`test/mcp-gates.test.mjs:125-166` `patchTierPerms`): open `new DatabaseSync(dbPath)`, `select doc ... where id = ?`, mutate the parsed doc, `update workspaces set doc = ? where id = ?`, `finally { db.close(); }` — called after `createVisibilityFixtureDb(tempDir)` and BEFORE `startServer({ dataDir: tempDir })` (`:168-172`). For MED-01/02 seed:
- `update users set is_instance_admin = 1 where id = 'u_owner'` (fixture DB schema has `is_instance_admin` at `test/helpers/visibility-fixture.mjs:410`; `u_owner`/`owner@visfix.local` at `:81`) so the operator route accepts it (Pitfall 7, assumption A5).
- Seed `doc.data.activity` / `doc.data.notifs` rows: visible (`p_open`/`t_open`), hidden (`p_hidden`/`t_hidden`), and task-only (`project: null, task: 't_hidden'`) — fixture currently seeds `activity: []`, `notifs: []`, tasks `t_open`, `t_mshare`, `t_hidden`, `t_scopeproj` (`test/helpers/visibility-fixture.mjs:288-296`).
- Label seed: label `t_mshare` and `t_hidden` both `security` (`MCP_LABELS` includes `'security'` at `mcp.js:116`; `labelsCatalog` at `mcp.js:126-134`).
- Fixture `workspaces` table lacks `archived` until boot `ensureColumn` (`test/helpers/visibility-fixture.mjs:449-458`, `server.js:1110`) — do not write `archived` pre-boot; archive through the operator route.

**Operator archive route** (`server.js:10099-10130`): `POST /api/auth/operator/workspaces/:id/(archive|unarchive)`, session + same-origin (`client.post` sets content-type and cookies), throttled **5 attempts / 15 min / operator** (`server.js:10107`) — keep archive+unarchive cycles ≤ 5 per server. Login pattern as in `test/governance.test.mjs:137-146` + `login(server.base, 'owner@visfix.local', VIS_PASSWORD)`. Unarchive restores the same bearer key (no new key).

**MED-01 / MED-02 cells** (research `Code Examples` lines 509-539): control pre-archive initialize + `list_projects` 200; archive → POST initialize, tools/call on pre-archive session, GET SSE, DELETE all `403` + `code === 'mcpWorkspaceArchived'`; unarchive → same key initializes 200. MED-02: `m_plain` read key, `list_activity`/`list_notifications` keep `t_open`/`p_open` rows and drop hidden + task-only hidden rows; `list_labels` `security` count === 1.

**MED-03 cap cells**: dedicated server (`startServer({})` fresh — no fixture needed) at end of file or its own server. Session cap: 32 × initialize on key A → 200; 33rd → `status 429`, `body.error.code === -32000`, `body.error.message === 'Too many MCP sessions for this API key'`, no `mcp-session-id` header; key B initialize → 200 (per-key); DELETE one session on key A frees a slot. Key cap: loop `POST /api/keys` (no throttle on that route) until cap, `(cap+1)`th → `409` + `data.code === 'tooManyKeys'`; revoke one (`DELETE /api/keys/:id`) → creation succeeds; seeded expired key does not count (insert row with `expires_at < now()` via `withDb`).

**Static pins** (optional, `mcp-gates.test.mjs:549-572` DR-slice idiom): read `mcp.js` source via `fs.readFileSync(path.join(import.meta.dirname, '..', 'mcp.js'), 'utf8')` and assert the limited select includes `archived` and excludes `doc` in the session entry.

**Landmines pinned by research:** `MAX_SESSIONS_PER_KEY` must be < 60 (rate limit `mcp.js:3563`, Pitfall 1); per-key budget across the fixture server stays ≤ 4 calls/key; `m_plain` is the MED-02 principal (admin mirror drift, Pitfall 4).

---

### `test/mcp.test.mjs` (conditional — only if `API_KEY_MAX_PER_USER = 20`)

**Analog:** in-file helpers `test/mcp.test.mjs:155-158`:
```js
const createKey = async body => {
  const res = await owner.client.post('/api/keys', body);
  return { status: res.status, data: res.data };
};
```
Revocation idiom already in the file at `test/mcp.test.mjs:1414-1419` (`owner.client.del(\`/api/keys/${gone1.id}\`)`) and the two existing revocations ("Shortlived" ~484, "Revoke me" ~2536). ~41 live `owner` keys across the single server (`before` at `160-176`) — a cap of 20 breaks from ~line 1047 (`TmplRoundTrip66`); cap 64 leaves the suite untouched (Pitfall 2, Open Question 1). If cap = 20: revoke keys at the end of tests that create them (or track per-test created ids and revoke in `afterEach`), keeping the shared cross-test keys (`writeKey`/`sid`, push fixture keys, ring keys) exempt. No other suite creates >20 keys per account.

`test/mcp-ops.test.mjs` requires no functional edits — regression guard only (run `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs`).

---

### `docs/MCP.md`

**Analog:** the file's own errors/notes sections.
- Intro limits bullet (`docs/MCP.md:8-12`): `- Limit: 60 requests/minute per key (HTTP 429 beyond that)` — add session cap / key cap mention if desired.
- §1 key section (`docs/MCP.md:44-60`): creation steps + `mcpSessionStale` sentence — mention active-key cap.
- §6 error table (`docs/MCP.md:1316-1326`):
```markdown
| Status | Code                 | Meaning                                                                |
| ------ | -------------------- | ---------------------------------------------------------------------- |
| 401    | `mcpUnauthorized`    | Key missing, unknown, revoked, expired — or a session from another key |
| 401    | `mcpSessionStale`    | The key's permissions changed — redo `initialize`                      |
| 429    | `mcpTooManyRequests` | 60 requests/minute exceeded                                            |
| 400    | `mcpInvalidRequest`  | Body not JSON / too large                                              |
| 405    | `methodNotAllowed`   | Method other than POST/DELETE                                          |
```
Add `403 mcpWorkspaceArchived` (archived workspace frozen for members, unarchive restores access) and the session-cap 429 JSON-RPC refusal (note its body is `{jsonrpc, id, error:{code:-32000, message:'Too many MCP sessions for this API key'}}`) and the `409 tooManyKeys` API-key creation cap (§7 keys note at `:1338-1340`).

---

### `docs/wiki/{en,fr}/mcp-connect-agent.md`

**Analog:** the pair itself (EN `:21`, FR `:21` limit bullet; `mcpSessionStale` sentence at EN `:48-51`, FR `:53-56`). Keep EN/FR in lockstep (header comments declare each derived from `docs/MCP.md §1–§2` — canonical is `docs/MCP.md`). `test/wiki-validation-134.test.mjs:248-304` pins tool counts in `mcp-command-manual` (no new tools → count unchanged) and `docs/MCP.md`; don't touch counts. `test/wiki-structure.test.mjs:175-177` lists these slugs.

```markdown
<!-- EN line 21 -->
- Limit: 60 requests/minute per key (HTTP 429 beyond that)
<!-- FR line 21 -->
- Limite : 60 requêtes/minute par clé (HTTP 429 au-delà)
```
(Note: these wiki pages already state 22 read / 61 tools vs `docs/MCP.md`'s 25/64 — pre-existing drift; do not opportunistically "fix" it, per out-of-scope rule.)

---

### `docs/wiki/{en,fr}/mcp-command-manual.md`

**Analog:** the error tables — EN `:1195-1205`, FR `:1217-1227`, same shape as `docs/MCP.md` §6. Add the `403 mcpWorkspaceArchived` row (and the 429 session-cap row / 409 `tooManyKeys` line) to BOTH languages in the same commit. French table formatting (`| Statut | Code | Signification |`) preserved.

## Shared Patterns

### `fail()` / error-code contract (HTML/HTTP refusal shape)
**Source:** `server.js:7097-7099` (`fail(res, status, code, message, extra)` → `json(res, status, { error: message, code, ...extra })`); `mcp.js:360-366` (`fail` variant for `/mcp`).
**Apply to:** every new `fail()` call in `server.js` and every new `authenticate` refusal in `mcp.js`.
**Catalogue rule:** any new `fail(res, <status>, '<code>', …)` in `server.js` must get `err.<code>` in `en.json` + `fr.json` (and all 5 by convention) — enforced statically by `test/error-codes.test.mjs:18-32`. MCP wire codes (`mcpWorkspaceArchived`, `mcpTooManyRequests`, …) are NOT in locales — they never reach `tErr`.

### `createMcp(deps)` no-import wall
**Source:** `mcp.js:186-189`, `createMcp` deps destructure `mcp.js:190-207`, wiring `server.js:16092-16134`.
**Apply to:** all `mcp.js` edits. Node built-ins only; no `import` from `server.js`; no new runtime deps (milestone constraint). The one server↔mcp direction is an export from `mcp.js` imported by `server.js` (`API_KEY_DAYS` precedent at `mcp.js:169` / `server.js:65`).

### Test harness conventions
**Source:** `test/helpers/server.mjs` (`startServer`, `login`, `signup`, `withDb`), `test/helpers/visibility-fixture.mjs` (`createVisibilityFixtureDb`, `VIS_WS`, `VIS_PASSWORD`, `VISIBILITY_MODEL`/`MIRROR_MODEL` anti-tautology oracle), `test/mcp-gates.test.mjs:1-193`.
**Apply to:** `test/mcp-residual-gates.test.mjs`. Real spawned server + real SQLite, no mocks; per-file duplicated helpers (D-128-4); pre-boot `DatabaseSync` doc/schema patches before `startServer`; fixture-derived expectations only from `MIRROR_MODEL`/`VISIBILITY_MODEL` (T-49-01), never from production predicates.

### Docs EN/FR lockstep
**Source:** `docs/wiki/{en,fr}/mcp-connect-agent.md` header comments (lines 9), `test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs`.
**Apply to:** all four wiki pages touched; `docs/MCP.md` is canonical and the wiki derives from it. Update docs in the same phase (or a dedicated docs task).

## No Analog Found

None. Every surface has a direct in-repo analog. The only "new artifact" is `test/mcp-residual-gates.test.mjs`, which clones the structure of `test/mcp-gates.test.mjs`.

## Metadata

**Analog search scope:** repo root (`mcp.js`, `server.js`), `test/`, `test/helpers/`, `src/locales/`, `docs/`, `docs/wiki/{en,fr}/`
**Files scanned:** ~20 targeted sections via Read (mcp.js 6 ranges; server.js 9 ranges; 4 test files; 2 helpers; 5 locale files spot-checked; docs + 4 wiki pages)
**Pattern extraction date:** 2026-12-15
**Tracked-source verification:** `git ls-files --` confirmed all named analog paths tracked (mcp.js, server.js, test/mcp-gates.test.mjs, test/mcp.test.mjs, test/mcp-ops.test.mjs, test/helpers/server.mjs, test/helpers/visibility-fixture.mjs, docs/MCP.md, docs/wiki/{en,fr}/mcp-connect-agent.md, docs/wiki/{en,fr}/mcp-command-manual.md, src/locales/*.json, test/error-codes.test.mjs, test/governance.test.mjs, test/i18n-core-features.test.mjs, src/core/i18n.js, src/core/api.js, src/actions/actions.js)
