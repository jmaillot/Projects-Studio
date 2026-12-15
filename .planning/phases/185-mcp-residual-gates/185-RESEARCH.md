# Phase 185: MCP Residual Gates — Research

**Researched:** 2026-12-15
**Domain:** MCP tool surface (`mcp.js`) — archived-workspace gate parity, aggregate read-projection redaction, session-registry memory posture + session/API-key caps
**Confidence:** HIGH — every in-repo value below was read from the live tree with `Read` this session (line numbers exact as of HEAD `7df42f56`) and quoted verbatim beside its citation. No external packages, no web sources.
**Requirements:** MED-01, MED-02, MED-03 (SEC-06) · audit findings F6 / F8 / F9 in `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` (source `bbcac375`; its line numbers are stale after phases 181/184 — all citations here use live lines).

---

<user_constraints>
## User Constraints (from CONTEXT.md)

No `*-CONTEXT.md` exists in `.planning/phases/185-mcp-residual-gates/` (discuss-phase has not run). Constraints are taken from `.planning/ROADMAP.md` § Phase 185 and `.planning/REQUIREMENTS.md` SEC-06 (same posture as phase 181 research):

### Locked Decisions (ROADMAP success criteria)

- **SC1 (MED-01):** A bearer key for a member of an archived workspace gets the same freeze behavior on MCP reads/writes as the REST funnel.
- **SC2 (MED-02):** Hidden-private-project rows are absent or redacted from `list_activity` / `list_notifications` / `list_labels` projections — redactDoc parity with the browser read path.
- **SC3 (MED-03):** The session registry no longer retains full workspace-document copies per initialize, and a session/API-key cap bounds registry growth.
- **SC4:** Named regression tests fail pre-fix and pass post-fix for each finding.
- **Milestone standing constraints (ROADMAP v3.30 + STATE v3.28/v3.29 carried + AGENTS.md):**
  - Zero new runtime dependencies; Node built-ins only (`mcp.js` imports from `node:` only).
  - Tests are `node:test` with a real spawned server + real SQLite, no mocks (`test/helpers/server.mjs`).
  - Every fix ships with a named regression test that fails without the fix and passes with it.
  - No DDL unless required (none of the three fixes needs a schema change; `api_keys` and `workspaces` carry every column used).
  - No architectural rework beyond the session-registry fix (MED-03 is owner-confirmed fix-scoped, not accept).
  - Release tagging rule: code-bearing pushes to `main` need a new tag (AGENTS.md, handled at ship time not in this phase).
- **Depends on:** Phase 181 (MCP gate alignment — same surface, `requireProjectPerm`/visibility funnels already aligned).

### the agent's Discretion

- **Cap constants.** Audit sketches `MAX_SESSIONS_PER_KEY = 64` and `API_KEY_MAX_PER_USER = 20`. Both collide with existing limits/tests — see Common Pitfalls 1 & 2 below; the planner picks the value with that analysis (recommendation: session cap **≤ 59**, e.g. `32`; key cap either `20` + a `test/mcp.test.mjs` key-revocation cleanup, or a value above the suite's ~41-live-key watermark, e.g. `64`).
- **Defense-in-depth archived gate.** Whether `writeDoc` also re-reads `archived` inside its tx (request-time gate in `authenticate` is the required parity fix; REST's `requireWorkspace` is request-time only too).
- **Test placement.** New file `test/mcp-residual-gates.test.mjs` vs cells appended to `test/mcp-gates.test.mjs`. (Recommendation: new file — MED-01 flips `workspaces.archived` on the fixture workspace, which must not leak into other cells.)
- **Error code spelling for the archived refusal.** Audit sketch: `403` + code `mcpWorkspaceArchived` (mirrors the `mcp*` prefix convention of every other MCP error code) vs the REST code `workspaceArchived` (server.js:7444).

### Deferred Ideas (OUT OF SCOPE)

- Architectural rework beyond the session-registry fix (REQUIREMENTS.md Out of Scope table).
- Any other MCP tool parity finding not in MED-01..03 (F7 was closed by Phase 181/184).
- MCP rate-limit tunables (`60/min per key`), idle-sweep knobs (`MCP_SWEEP_TICK_MS`/`MCP_SWEEP_TTL_MS`), or SSE push semantics.
- PostgreSQL-specific harness work.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-01 | MCP bearer keys lose full read/write on an archived workspace — the REST funnel freezes it for the same member; MCP enforces the same archived-workspace gate. | `authenticate()` (mcp.js:341-358) loads the full `workspaces` row but never checks `archived`; REST checks it once in `requireWorkspace` (server.js:7443-7446). One refusal in `authenticate()` freezes every MCP verb (POST initialize/tools, DELETE, GET SSE, emit-delivery) because `handle()` runs `authenticate` before any protocol work (mcp.js:3556-3561). Unarchive restores the key automatically — `authenticate` re-reads the row per request. Verified fixture/route for tests: operator route at server.js:10099-10112. |
| MED-02 | `list_activity`, `list_notifications`, `list_labels` stop disclosing hidden-private-project rows — projections run the same redaction the browser read path applies (redactDoc parity). | The three tools read the raw stored doc (mcp.js:2594-2644, 1749-1770) while the MCP visibility funnel `readableProjectIds`/`visibleTasks` already exists (mcp.js:601-612). `redactDoc`'s exact row predicates are quoted at server.js:2056-2057. Filtering must happen BEFORE `.slice(0, limit)` and must drop rows whose `task` (not only `project`) resolves to a hidden project. Admin mirror divergence is pre-existing and pinned (test/mcp.test.mjs:1367-1376) — filter through `readableProjectIds` to stay on the MCP mirror model. |
| MED-03 | The session registry stops retaining full workspace-document copies per initialize and gains a session/API-key cap — bounded memory posture, owner-confirmed fix (not accept). | `authenticate` does `select * from workspaces` (mcp.js:348) and `dispatch` stores the whole `ctx` (incl. `ctx.ws.doc`) per initialize (mcp.js:3444) with no cap. Only `ctx.ws.id/name/slug/color` are ever read in mcp.js — a slim select or `delete wsSlim.doc` removes retention. Per-key session cap in the initialize branch; per-user active-key cap in `POST /api/keys` (server.js:9542-9579). Both constants' testability collides with existing limits — see Pitfalls 1–2. |
</phase_requirements>

---

## Summary

Phase 185 closes the three MCP residuals of the v3.30 audit (F6/F8/F9) — all three live in `mcp.js` with one small `server.js` edit for the API-key cap. The fixes are small and reuse existing machinery; the **hard part is picking cap constants and test scaffolding that do not collide with already-pinned limits in the live tree**.

1. **MED-01 (archived workspace).** `authenticate()` loads the workspace row (`select * from workspaces`, mcp.js:348) and checks only existence; `ws.archived` is never consulted anywhere in `mcp.js`. REST's single funnel refuses members of an archived workspace with `403 workspaceArchived` (server.js:7443-7446). Adding one refusal after the existing 401 existence/membership check in `authenticate()` freezes every MCP request path at once — initialize, `tools/call`, `DELETE`, SSE `GET`, and push delivery — because `handle()` authenticates before any protocol work (mcp.js:3556-3560). `authenticate()` re-reads the row on every request, so **unarchive restores the same key with no re-creation**.
2. **MED-02 (raw-doc projections).** `list_activity`, `list_notifications` and `list_labels` project from the raw stored doc without the visibility set the other read tools use. The exact browser redaction rules are `redactDoc` (server.js:2041-2066): activity and notif rows drop when **`hiddenProjects.has(row.project)` OR `hiddenTasks.has(row.task)`** (server.js:2056-2057). The MCP equivalents are `readableProjectIds(ctx, doc)` and `visibleTasks(ctx, doc)` (mcp.js:601-612). Filtering must occur **before** the `limit` slice, and must handle rows that carry `task` without a `project` (or a `project` that disagrees with the task's parent) — the audit's one-line sketch `ok.has(r.project)` alone would leak task-only hidden rows. Note the pinned MCP mirror drift: admin/owner rank bypasses private visibility on MCP (`canReadProject` mcp.js:574; `MIRROR_MODEL` in the fixture) — filter via `readableProjectIds` so MCP stays internally consistent, and pin the member-actor cells (`m_plain`).
3. **MED-03 (sessions + caps).** Every `initialize` stores the request `ctx` — whose `ws` came from `select *` and therefore holds the entire `doc` string — in the module-level `sessions` Map (mcp.js:212, 3444), with no size check. No tool ever reads `ctx.ws.doc` (only `.id`, `.name`, `.slug`, `.color` are referenced); `loadDoc`/`writeDoc` re-select the doc (mcp.js:411-414, 429). Slimming `ws` (either the `authenticate` select or a `delete` on a copy before `sessions.set`) removes the per-session document retention. Two caps bound growth: a **per-key** session cap in the `initialize` branch (never global — one key must not lock out others; counts entries by `e.ctx.key.id`) and a **per-user active API-key cap** in `POST /api/keys` (exported constant in `mcp.js`, imported by `server.js:65`).

Two collisions dominate the plan: (a) the existing per-key rate limit is **60 requests/min** (mcp.js:3563) while the audit's session cap is **64** — the 65th `initialize` is rate-limited (`mcpTooManyRequests`) before the cap can ever fire inside one window; (b) `test/mcp.test.mjs` mints **~41 live keys for the single `owner` account** across one server's lifetime, so a key cap of **20** breaks that suite around line ~1047 unless the suite is changed to revoke keys or the cap is set above the watermark.

**Primary recommendation:** one plan (or two small ones) in `mcp.js` + one 3-line edit in `server.js`:
- `authenticate`: after `if (!user || !ws || !membership) return 401`, add `if (ws.archived === 1) return { status: 403, code: 'mcpWorkspaceArchived', message: 'This workspace is archived' };` and read the workspace with a column-limited select (`id, slug, name, color, archived`) so no request ever loads the doc into `ctx`.
- `list_activity` / `list_notifications`: compute `ok = await readableProjectIds(ctx, doc)` once; build a task→project map; drop rows where `(r.project && !ok.has(r.project)) || (task && !ok.has(task.project))`; then filter/slice. `list_labels`: iterate `await visibleTasks(ctx, doc)`.
- `initialize`: count sessions owned by `ctx.key.id`; refuse at `MAX_SESSIONS_PER_KEY` (recommend `32` — below the 60/min rate limit) with `{ status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') }`.
- `POST /api/keys`: after the membership check, count `api_keys where user_id = ? and revoked_at is null and expires_at > ?`; refuse at `API_KEY_MAX_PER_USER` with `fail(res, 409, 'tooManyKeys', ...)` (recommend deciding 20 + suite cleanup vs 64 — see Pitfall 2).
- New `test/mcp-residual-gates.test.mjs` (red-first) on the visibility fixture + a small dedicated server for the cap cells; update `docs/MCP.md` error table + EN/FR wiki MCP pages.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Archived-workspace freeze for MCP keys | `mcp.js` `authenticate()` | REST `requireWorkspace` (server.js:7443-7446) as parity oracle | Auth is the single choke point every MCP verb rides (handle → authenticate before dispatch); one gate covers reads, writes, SSE and delivery. |
| Visibility filtering of aggregate projections | `mcp.js` tool layer (`readableProjectIds` / `visibleTasks`) | `server.js` `redactDoc`/`hiddenFor` as parity oracle | MCP already owns a per-actor read funnel used by list/get tools; the three aggregate tools just bypassed it. |
| Session-registry memory posture | `mcp.js` registry (`sessions` Map, `dispatch` initialize) | — | The retained object is the registry entry; nothing in server.js holds session state. |
| Per-key session cap | `mcp.js` `dispatch` initialize | — | Only the registry knows the key→session relation. |
| Per-user API-key cap | `server.js` `POST /api/keys` | exported constant `API_KEY_MAX_PER_USER` in `mcp.js` | `api_keys` rows are written only in server.js; the existing key constants already live in mcp.js and are imported at server.js:65. |
| Push delivery (`emit`/`deliver`) | `mcp.js` | — | Reads `e.ctx.ws.id`, `e.ctx.key.id`, `e.ctx.user` only — must keep those fields after slimming. |

---

## Standard Stack

No new packages. Node.js ≥ 24 built-ins only (`node:crypto`, `node:fs`, `node:path`, `node:test`, `node:sqlite`). Zero runtime dependencies is a milestone constraint.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js built-ins (`node:crypto`, `node:test`, `node:sqlite`) | `>=24` (`package.json:28-30`) | UUID session ids, hashing, test runner, SQLite fixture access | Repo policy: zero runtime deps, hand-rolled server |
| `mcp.js` (`createMcp(deps)` seam) | in-repo | MCP JSON-RPC handler + tools | Single file, no import from server.js (circular-dep ban documented mcp.js:186-189) |
| `server.js` | in-repo | REST funnel (`requireWorkspace`, `redactDoc`), `POST /api/keys`, operator archive route | Single funnel for REST parity |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `test/helpers/server.mjs` (`startServer`, `login`, `signup`, `withDb`) | in-repo | Real spawned server + temp DATA_DIR | Every HTTP-level cell |
| `test/helpers/visibility-fixture.mjs` (`createVisibilityFixtureDb`, `VIS_WS`, `VIS_PASSWORD`, `MIRROR_MODEL`) | in-repo | Deterministic actor×project matrix (`VIS_WS.id = 'ws_visfix'`, `VIS_WS.slug = 'visfix'`, `VIS_PASSWORD = 'visibility-password-1'`) [VERIFIED: test/helpers/visibility-fixture.mjs:34-35] | MED-02 cells; MED-01 cells on a dedicated server |

**Installation:** none.

---

## Package Legitimacy Audit

Not applicable — this phase installs zero packages (no `npm install`, no dependency changes). All code changes are in-repo (`mcp.js`, `server.js`, tests, docs).

---

## Architecture Patterns

### System Architecture Diagram (MCP request path after the fix)

```
HTTP request to /mcp
        │
        ▼
server.js dispatch ──► MCP.handle(req, res)                      [mcp.js:3556]
        │
        ▼
authenticate(req)                                                [mcp.js:341]
   ├─ no/unknown/revoked/expired key ──► 401 mcpUnauthorized
   ├─ user/ws/membership missing      ──► 401 mcpUnauthorized ('API key no longer valid')
   ├─ ws.archived === 1               ──► 403 mcpWorkspaceArchived   ◄── MED-01 (NEW)
   └─ OK: ctx = { key, user, ws(slim: id,slug,name,color,archived), membership, scope, caps }
        │
        ▼
tooMany(`mcp|${ctx.key.id}`, 60, 60000) ──► 429 mcpTooManyRequests   [mcp.js:3563]
        │
        ▼
session entry lookup / key-binding / scope-drop / caps recompute     [mcp.js:3566-3590]
        │
        ├─ POST JSON-RPC ──► dispatch(ctx, ip, msg, sid)             [mcp.js:3433]
        │      ├─ method === 'initialize':
        │      │     owned = count(sessions where e.ctx.key.id === ctx.key.id)
        │      │     owned >= MAX_SESSIONS_PER_KEY ──► 429 JSON-RPC error  ◄── MED-03 (NEW)
        │      │     else sessions.set(sid, { ctx: { ...ctx, ws: slim }, ... })  ◄── MED-03 slim
        │      ├─ tools/call ──► tool.run(ctx, args) ──► loadDoc(ctx.ws) [re-reads doc]
        │      │       list_activity / list_notifications / list_labels:
        │      │          ok = readableProjectIds(ctx, doc)                   ◄── MED-02 (NEW)
        │      │          filter rows (project OR task's project ∉ ok) BEFORE slice
        │      └─ resources/* / prompts/*
        ├─ DELETE ──► end SSE + sessions.delete(sid)
        └─ GET (SSE) ──► entry.res = res (streams notifications only)
        │
        ▼
emit(workspaceId, kind) for subscribed sessions ──► deliver(e)         [mcp.js:243-288]
        uses e.ctx.ws.id / e.ctx.key.id / e.ctx.user (all kept in slim ctx)
```

### Pattern 1: Single auth-funnel gate (MED-01)

**What:** Put the archived check in `authenticate()` — the one function every `/mcp` request passes before protocol work.
**When to use:** Any cross-cutting freeze that must apply to readers, writers, SSE and delivery alike.
**Evidence:**
- `handle()` authenticates first: [VERIFIED: mcp.js:3556-3560]
  ```js
  async function handle(req, res) {
    /* Auth BEFORE any protocol work: no credential, no MCP handshake, no
       session oracle. Rate limit right after the key is known. */
    const auth = await authenticate(req);
    if (auth.status) return fail(res, auth.status, auth.code, auth.message);
  ```
- `authenticate()` loads the workspace but checks only existence: [VERIFIED: mcp.js:347-350]
  ```js
  const user = await db.get('select * from users where id = ?', [row.user_id]);
  const ws = await db.get('select * from workspaces where id = ?', [row.workspace_id]);
  const membership = await db.get('select * from memberships where workspace_id = ? and user_id = ?', [row.workspace_id, row.user_id]);
  if (!user || !ws || !membership) return { status: 401, code: 'mcpUnauthorized', message: 'API key no longer valid' };
  ```
- REST parity oracle: [VERIFIED: server.js:7443-7446]
  ```js
  if (ws.archived === 1 && !isOperator) {
    fail(res, 403, 'workspaceArchived', 'This workspace is archived');
    return null;
  }
  ```
  Note REST's order too: existence/membership refusal (404) comes before the archived refusal (server.js:7431-7434) — keep MCP's 401 `'API key no longer valid'` first, then the 403. The operator synthetic-viewer bypass (`isOperator`) is REST-only: MCP keys are membership-bound (`if (!user || !ws || !membership) 401`), so no operator carve-out exists or is needed (audit agrees, FINDINGS F6 strategy).
- MCP's error writer shape: [VERIFIED: mcp.js:360-366]
  ```js
  function fail(res, status, code, message) {
    if (!res.headersSent) {
      const payload = JSON.stringify({ error: message, code });
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(payload);
    } else res.end();
  }
  ```
  So the wire response is `HTTP 403 {"error":"This workspace is archived","code":"mcpWorkspaceArchived"}`. Every other MCP code is `mcp`-prefixed (`mcpUnauthorized`, `mcpSessionStale`, `mcpTooManyRequests`, `mcpInvalidRequest`; mcp.js:343, 345-346, 3560, 3563, 3585, 3598) → `mcpWorkspaceArchived` fits the convention (audit sketch value).
- Unarchive restores access with no re-creation: the row is re-selected inside `authenticate` on every request (no caching anywhere in mcp.js:341-358).

### Pattern 2: Visibility-set filter before projection (MED-02)

**What:** Compute the caller's readable project-id set once per call and apply `redactDoc`'s row predicate before resolving names and before slicing.
**When to use:** Any tool that projects workspace arrays (`activity`, `notifs`, label counts) from `loadDoc`.
**Evidence — the existing MCP funnel:** [VERIFIED: mcp.js:601-612]
```js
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
**Evidence — the browser parity oracle (`redactDoc`):** [VERIFIED: server.js:2056-2057]
```js
data.activity = Array.isArray(data.activity) ? data.activity.filter(a => !hiddenProjects.has(a.project) && !hiddenTasks.has(a.task)) : data.activity;
data.notifs = Array.isArray(data.notifs) ? data.notifs.filter(n => !hiddenProjects.has(n.project) && !hiddenTasks.has(n.task)) : data.notifs;
```
where `hiddenTasks = hiddenTaskIds(doc, hiddenProjects)` = tasks whose `t.project` is hidden ([VERIFIED: server.js:1974-1978]):
```js
function hiddenTaskIds(doc, hiddenProjects) {
  const seen = new Set();
  for (const t of doc?.data?.tasks || []) if (t?.id && hiddenProjects.has(t.project)) seen.add(t.id);
  return seen;
}
```
So the exact rule to mirror per MCP row is: drop when `(row.project != null && !ok.has(row.project))` **or** `(row.task != null && taskProject(row.task) != null && !ok.has(taskProject(row.task)))`. A row whose `task` is unknown/deleted is kept by `redactDoc` (not in `hiddenTasks`) — mirror that (do not drop unknown-task rows). Note `redactDoc` also checks `hiddenProjects.has(a.project)` when `project` is absent → false, so a projectless visible-task row stays.

**Evidence — the three tools today:**
- `list_labels` counts over **all** non-archived tasks, skipping visibility: [VERIFIED: mcp.js:1758-1764]
  ```js
  for (const t of tasksOf(doc)) {
    if (t.archived) continue;
    for (const l of Array.isArray(t.labels) ? t.labels : []) {
      if (l in counts) counts[l]++;
      else other++;
    }
  }
  ```
  `visibleTasks` already filters `!t.archived && ok.has(t.project)` — swap the loop source to `await visibleTasks(ctx, doc)` and the `if (t.archived) continue` becomes redundant.
- `list_notifications` slices raw rows: [VERIFIED: mcp.js:2602-2605]
  ```js
  const rows = (Array.isArray(doc?.data?.notifs) ? doc.data.notifs : [])
    .filter(n => n && typeof n.to === 'string')
    .filter(n => !a.unreadOnly || !n.read)
    .slice(0, a.limit ?? 30)
  ```
- `list_activity` slices raw rows: [VERIFIED: mcp.js:2632]
  ```js
  const rows = (Array.isArray(doc?.data?.activity) ? doc.data.activity : []).slice(0, a.limit ?? 30).map(e => ({
  ```
Both resolve `tasks`/`projects` maps from the raw doc (mcp.js:2600-2601, 2630-2631) — after filtering that is fine (filtered rows only resolve against readable items; names of hidden projects never surface because the row is gone).

**Admin mirror drift — do not "fix" it here:** `canReadProject` grants admin/owner rank everything ([VERIFIED: mcp.js:572-575] `if ((ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin) return true;`), while the server's doc-GET path stays access-list-gated for admins. This drift is pinned as a documented residue in `test/mcp.test.mjs:1367-1376` and `MIRROR_MODEL` in the fixture (`test/mcp.test.mjs:1284-1291`). Filtering through `readableProjectIds` keeps one MCP visibility model (the mirror); a member principal (`m_plain`) yields exact `redactDoc` parity for the hidden `p_hidden`/`t_hidden` rows. Pin the member cells; do not assert admin parity in a way that forces a visibility-model change.

### Pattern 3: Slim session context + per-key cap + per-user key cap (MED-03)

**What:** Registry entries retain no document bytes; each key is bounded to N live sessions; each user is bounded to M active API keys.
**Evidence — what the registry retains:** [VERIFIED: mcp.js:3444]
```js
sessions.set(session, { ctx, scope: ctx.scope, res: null, subscribed: false, queue: [], lastActivity: Date.now() });
```
`ctx` is the object returned by `authenticate` ([VERIFIED: mcp.js:357]):
```js
return { key: row, user, ws, membership, scope: validKeyScope(row.scope) || 'read', caps };
```
and `ws` is the full `select *` row including `doc` (mcp.js:348). `handle` recomputes `ctx.caps` per request anyway (mcp.js:3590), and `deliver` recomputes caps (`computeCaps(e.ctx.user)`, mcp.js:255).
**Evidence — no tool reads `ctx.ws.doc`:** an exhaustive grep of `ctx.ws.` in `mcp.js` finds only `.id` (31 uses), `.name` (4), `.slug` (5), `.color` (1); doc reads always re-select (`loadDoc` mcp.js:411-414 `select doc from workspaces where id = ?`; `writeDoc` mcp.js:429 same).
**Evidence — `emit`/`deliver` fields that must survive slimming:** `e.ctx.ws.id` (mcp.js:257, 283), `e.ctx.key.id` (mcp.js:245), `e.ctx.user` (`computeCaps(e.ctx.user)`, mcp.js:255), plus `audit()` reads `ctx.user.id/name/email`, `ctx.ws.id`, `ctx.key.id` (mcp.js:403) — all present on a slim `ws = { ...ws without doc }` (or a column-limited select).
**Evidence — workspaces columns available for a limited select:** [VERIFIED: server.js:590-602]
```sql
id text primary key, slug text, name text not null, color text, doc text not null,
revision integer not null default 1, created_at integer not null, updated_at integer not null,
archived integer not null default 0
```
`archived` is added by `adapterEnsureColumn('workspaces', 'archived', 'integer not null default 0')` ([VERIFIED: server.js:1110]) — so a limited select `select id, slug, name, color, archived from workspaces where id = ?` works on both fresh and migrated DBs (same columns REST uses in `requireWorkspace`'s `wsBySlug`? — check: REST selects `*`; MCP only needs these five).
**Evidence — no cap today:** `sessions.size` is never read; the only removals are the 30-min idle sweep ([VERIFIED: mcp.js:300-317]), DELETE (mcp.js:3612-3630) and scope drop (mcp.js:3573-3586). `initialize` mints a new UUID every call regardless of `sid` (mcp.js:3435-3444) — a client re-initializing with an existing session id adds another entry (each entry counts toward the cap; acceptable, fix-scoped).
**Evidence — `POST /api/keys` has no cap:** [VERIFIED: server.js:9542-9579] — guards are sameOrigin, requireUser, label/scope/days validation, `membershipOf` 403, then insert. `api_keys` columns: [VERIFIED: server.js:743-757] (`id, user_id, workspace_id, label, key_hash, prefix, scope, created_at, expires_at, last_used_at, revoked_at`; index `api_keys_user on api_keys(user_id)` already exists → the count query is indexed).
**Evidence — key exports location:** [VERIFIED: mcp.js:168-170]
```js
export const API_KEY_PREFIX = 'psk_live_';
export const API_KEY_DAYS = [30, 90, 365]; // expiry is mandatory — no permanent keys
export const API_KEY_SCOPES = ['read', 'write'];
```
and the consumer import at [VERIFIED: server.js:65]: `import { createMcp, generateApiKey, API_KEY_DAYS, validKeyDays, validKeyScope } from './mcp.js';` — extend this line with `API_KEY_MAX_PER_USER`.
**Evidence — the JSON-RPC error body helper exists:** [VERIFIED: mcp.js:3429-3431]
```js
function jsonRpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}
```
`handle`'s POST branch writes `reply.status` + JSON body and only attaches `mcp-session-id` when `reply.session` is present ([VERIFIED: mcp.js:3601-3610]):
```js
const reply = await dispatch(ctx, ip, msg, sid);
if (reply.status === 202) { res.writeHead(202, { 'Cache-Control': 'no-store' }); return res.end(); }
const payload = JSON.stringify(reply.body);
const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
if (reply.session) headers['mcp-session-id'] = reply.session;
res.writeHead(reply.status, headers);
return res.end(payload);
```
So a `{ status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') }` return from `dispatch` is delivered as HTTP 429 with a JSON-RPC error body and no session header. Note this differs in shape from the rate-limit 429 (`fail()` body `{error, code:'mcpTooManyRequests'}`) — tests must distinguish the two (`body.error?.message` vs `body.code`).

### Recommended Project Structure

```
mcp.js                                   # authenticate gate + slim ws; dispatch initialize cap; 2 tools filtered; export API_KEY_MAX_PER_USER
server.js                                # import constant; POST /api/keys per-user active-key cap (after membership check)
test/mcp-residual-gates.test.mjs         # NEW: red/green cells for MED-01, MED-02, MED-03 (real server, visibility fixture + dedicated cap server)
docs/MCP.md                              # error table: add 403 mcpWorkspaceArchived, session-cap 429 JSON-RPC error; mention API key cap
docs/wiki/en/mcp-connect-agent.md        # if the error/limits list mentions 60/min or key limits
docs/wiki/fr/mcp-connect-agent.md        # EN/FR pair kept in lockstep (repo wiki discipline)
```

### Anti-Patterns to Avoid

- **Global session cap:** would let one key exhaust the registry and lock every other client out (audit explicitly rejects; count per `e.ctx.key.id`).
- **Filtering after `.slice(0, limit)`:** would return fewer rows than the limit and let hidden rows consume the page; `redactDoc` removes first, so filter first.
- **Filtering only `row.project`:** leaks rows whose `task` is a hidden-project task but whose `project` is absent or visible (`redactDoc` drops on `hiddenTasks.has(a.task)`, server.js:2056-2057).
- **Swapping MCP visibility to `redactDoc` injection:** would make aggregate tools disagree with `get_project`/`list_projects` for admin/owner actors (documented mirror drift pinned at test/mcp.test.mjs:1367); use the MCP mirror funnel `readableProjectIds`.
- **Capping keys before validation/membership:** a 400/403 validation error must stay 400/403; put the cap check after the membership check (audit sketch position: server.js:9557).
- **Counting expired/revoked keys in the cap:** use `revoked_at is null and expires_at > now()` so revocation frees a slot (and the existing `POST /api/keys/purge-revoked` at server.js:9664 still works unchanged).
- **Returning the session cap as HTTP 200 JSON-RPC error:** audit sketch says 429; the plan/tests should pin whichever status is chosen consistently (recommend 429 matching the sketch, body shape pinned above).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Archived-workspace freeze | Per-tool `if (ws.archived)` checks or filtering each read/write tool | One check in `authenticate()` (mcp.js:341-358) | Every request path (POST/DELETE/GET SSE, tool dispatch, future tools) rides auth; per-tool gating would be fail-open for the next tool added. |
| Visibility set for projections | New predicate or re-implementing `canSeeProject` | Existing `readableProjectIds(ctx, doc)` / `visibleTasks(ctx, doc)` (mcp.js:601-612) | Same funnel the other read tools use; team-link resolution (`teamsOfMember` via `team_members`) already handled per call. |
| Task→project mapping for row filtering | Re-deriving parent project from activity `extra` | `tasksOf(doc)` map `t.id → t.project` (same map the tools already build at mcp.js:2600/2630) | Matches `hiddenTaskIds` semantics (task's stored `project`). |
| Slim session context | A serializer or storing only ids and rebuilding ctx per request | `{ ...ctx, ws: wsSlim }` (or a column-limited ws select) passed to `sessions.set` | All consumers read standard fields (`ws.id`, `key.id`, `user`, `scope`) — no consumer needs a new shape. |
| Session-count tracking | A per-key counter map kept in sync with DELETE/sweep/scope-drop | `for (const [, e] of sessions) if (e.ctx.key.id === ctx.key.id) owned += 1` at initialize | Self-healing; no counter drift; bounded by cap × keys. |
| API key active count | New column/tombstone | SQL `select count(*) as n from api_keys where user_id = ? and revoked_at is null and expires_at > ?` (indexed by `api_keys_user`, server.js:756) | Uses existing schema and revocation semantics. |
| Test visibility oracles | Hand-derived expected sets in the new test | `MIRROR_MODEL` / `VISIBILITY_MODEL` from `test/helpers/visibility-fixture.mjs` (anti-tautology contract, fixture header) | Repo rule `T-49-01`: never derive expectations from production predicates. |
| Test HTTP/server harness | A new helper module | `startServer`/`login`/`withDb` from `test/helpers/server.mjs`, helpers duplicated in-file (`D-128-4`, test/mcp-gates.test.mjs header) | Convention: per-file duplicated `mcpPost`/`rpc`/`callTool` helpers, never imported from another test file. |

**Key insight:** all three fixes are *seams that already exist* — auth funnel, visibility funnel, registry entry, key route. The audit's remediation sketches are accurate except for two details this research corrects: the task-only row leak in MED-02's sketch and the cap/rate-limit & existing-suite collisions in MED-03 (Pitfalls 1–2).

---

## Common Pitfalls

### Pitfall 1: `MAX_SESSIONS_PER_KEY = 64` is unreachable inside the per-key rate-limit window

**What goes wrong:** The audit sketch sets the cap to 64 and asserts "the 65th `initialize` on one key must be refused with 429 while another key still gets a session". The live rate limit is 60 requests per 60 s **per key**, enforced in `handle()` before dispatch: [VERIFIED: mcp.js:3563]
```js
if (tooMany(`mcp|${ctx.key.id}`, 60, 60 * 1000)) return fail(res, 429, 'mcpTooManyRequests', 'Rate limit exceeded (60 req/min per key)');
```
and `tooMany` is a fixed-window counter ([VERIFIED: server.js:7457-7467] — `attempts.set(key, { n: 1, reset: t + windowMs })`, resets when `t > row.reset`). Every `initialize` consumes a token. So requests 1–60 create 60 sessions; requests 61–65 are refused with `429 mcpTooManyRequests` before `dispatch` ever sees them. With cap 64, the session-cap refusal only fires after the window resets (≥60 s later — a slow, flaky test under the 120 s timeout, `package.json:21`).
**Why it happens:** two independent limits on the same key; the tighter one (60/min) masks the looser one (64 total) in any single-window test.
**How to avoid:** choose `MAX_SESSIONS_PER_KEY` strictly below 60 (recommended: **32**; audit's 64 can be kept only if the cap cell is an in-process `createMcp({ ..., tooMany: () => false })` harness or a two-window sleep test — both worse). With 32: 1 key × 32 `initialize` → 200; the 33rd → HTTP 429 JSON-RPC error `Too many MCP sessions for this API key`; a **second** key's `initialize` → 200 (proves per-key, not global). Total requests on key A = 33 (< 60 budget), key B = 1.
**Warning signs:** test passes only when run alone / flakes near 60 s; 61st request returns `mcpTooManyRequests` instead of the cap error.

### Pitfall 2: `API_KEY_MAX_PER_USER = 20` collides with `test/mcp.test.mjs` (~41 live keys for one account)

**What goes wrong:** `test/mcp.test.mjs` boots **one** long-lived server (`before` hook, line 160-176) and creates keys for the single `owner` account across its tests. Counting `createKey(` successful calls (excluding 400/403 validation rows): ~41 keys created by `owner` before the file ends, only two ever revoked (`Shortlived` at 484, `Revoke me` at 2536; two purged rows at 1414-1420). The 22nd creation (the 21st active) is at ~line 1047 (`TmplRoundTrip66`). A cap of 20 would make that `createKey` return **409** and break ~20 downstream tests. A cap of 32 would break around line 2211; a cap above ~41 (e.g. 64) leaves the suite untouched.
**Why it happens:** the suite predates any cap and keys have 30-90 day expiries; the cap counts all live keys for the user across workspaces.
**How to avoid:** explicit decision by the planner (both are valid, document it):
  - **(a) Keep 20** (audit number) and add a cleanup task for `test/mcp.test.mjs`: revoke keys at the end of the tests that create them (or register created keys in a per-test helper and revoke in `afterEach`), keeping the handful of cross-test shared keys (`writeKey`/`sid` globals, push fixture keys, ring keys) exempt. Cost: touches ~30 tests; risk of breaking tests that count audit rows after revocation.
  - **(b) Raise the constant** to ≥ 48 (recommend 64, symmetric with the audit's session number) and write the cap regression on a **dedicated fresh server** (creates `cap` keys via `POST /api/keys` — no throttle on that route — the `(cap+1)`th returns 409 `tooManyKeys`; revoking one frees a slot; an expired key doesn't count). Cost: zero test churn; slightly weaker bound.
  - **Do not** lower other suites' usage silently; check `test/mcp-ops.test.mjs` (≤ ~4 keys per actor), and each other suite uses its own server (verified: only `mcp.test.mjs` has a >20-key account).
**Warning signs:** `POST /api/keys` returning 409 in unrelated tests of `test/mcp.test.mjs`; failures start at `test/mcp.test.mjs:1047` when cap = 20.

### Pitfall 3: MED-02 filter must cover the `task` term and run before slicing

**What goes wrong:** Copying the audit's sketch `rawRows.filter(r => r && ok.has(r.project))` (a) drops/mishandles rows where `project` is absent (a notif/activity row with only `task`), and (b) keeps a row whose `project` is visible/absent but whose `task` belongs to a hidden project — which `redactDoc` drops via `hiddenTasks.has(row.task)` ([VERIFIED: server.js:2056-2057]). Also filtering after `.slice(0, a.limit ?? 30)` changes paging results.
**Why it happens:** the browser funnel uses two terms (hidden project id OR hidden task id); the MCP sketch only mirrored one.
**How to avoid:** build `ok = await readableProjectIds(ctx, doc)` and `taskProject = new Map(tasksOf(doc).map(t => [t.id, t.project]))` once per call; predicate:
```js
const visibleRow = r => {
  if (!r) return false;
  if (r.project != null && !ok.has(r.project)) return false;
  if (r.task != null) {
    const pid = taskProject.get(r.task);
    if (pid != null && !ok.has(pid)) return false;
  }
  return true;
};
```
then `.filter(visibleRow)` BEFORE `.slice(0, a.limit ?? 30)`. (For `list_notifications`, keep the existing `n.to` string and `unreadOnly` filters alongside.)
**Warning signs:** a row titled from `t_hidden` still appears with `project: null`; `total` cadence shifts for a limited call; hidden row consumes the `limit` slot.

### Pitfall 4: Admin/owner mirror drift is a pinned feature — don't assert browser parity for admins

**What goes wrong:** The requirement says "redactDoc parity", so a test might assert `m_admin`'s `list_activity` hides `p_sealed`/`p_hidden` rows like REST does. On MCP, `canReadProject` grants admin/owner rank everything ([VERIFIED: mcp.js:574]) — `MIRROR_MODEL.m_admin` is ALL projects — and `test/mcp.test.mjs:1367-1376` pins "mirror ROLE_RANK bypass vs access-list-gated server for admins" as documented residue. Filtering through `readableProjectIds` means `m_admin`'s projections include the rows; the member actor (`m_plain`) is where `redactDoc` parity holds exactly (and where the audit's reproduction ran).
**How to avoid:** use `m_plain` (and optionally `m_team` for the team-link cell) as the MED-02 principals; do not change `canReadProject`; note the admin residue in the SUMMARY.
**Warning signs:** a failing cell whose expected set was derived from `VISIBILITY_MODEL.m_admin` rather than `MIRROR_MODEL.m_admin`.

### Pitfall 5: Authenticate order — keep 401 before 403

**What goes wrong:** Putting the archived check before `if (!user || !ws || !membership) return 401` (as the audit sketch places it right after the `ws` load) changes the refusal for a key whose membership was removed in an archived workspace: `403 mcpWorkspaceArchived` instead of `401 'API key no longer valid'`. REST's order is existence/membership first, archived second (server.js:7431-7446).
**How to avoid:** `if (!user || !ws || !membership) return 401...` stays first; then `if (ws.archived === 1) return { status: 403, code: 'mcpWorkspaceArchived', message: 'This workspace is archived' };`.
**Warning signs:** existing tests on revoked-membership 401 shape flipping; a distinct code surface for a dead key.

### Pitfall 6: `authenticate` column-limited select — don't forget `archived`

**What goes wrong:** Slimming the select to the four cosmetic columns (`id, slug, name, color`) without `archived` makes the MED-01 check `undefined === 1` → gate silently off, or forces a second query.
**How to avoid:** select exactly `id, slug, name, color, archived` (all present in schema server.js:590-602 + ensureColumn server.js:1110). If instead keeping `select *` and slimming only at `sessions.set`, both gates still need the row's `archived` — either way verify with a unit assertion that no request path retains `doc` in a registry entry (harness: check `sessions` indirectly via cap/heap or static pin — see Validation Architecture).
**Warning signs:** `ws.archived` is `undefined`; `ctx.ws.doc` still present on entries.

### Pitfall 7: Test harness details for MED-01 and MED-02

- **Operator archive route** is `POST /api/auth/operator/workspaces/:id/(archive|unarchive)` ([VERIFIED: server.js:10099-10112]), requires `isInstanceAdmin` and is throttled **5 attempts per 15 min per operator** ([VERIFIED: server.js:10107] `tooMany(\`op-ws-archive|${operator.id}\`, 5, 15 * 60 * 1000)`). Keep archive+unarchive cycles ≤ 5 per server, or use a dedicated server per cycle.
- The visibility fixture has **no `owner@test.local` / is_instance_admin user** (`createVisibilityFixtureDb` inserts only the `USERS` map, `m_owner` etc.; fixture header) and its `workspaces` table lacks `archived` until boot's `ensureColumn` adds it (server.js:1110). For a fixture-based MED-01 server, patch the fixture DB **pre-boot** with `withDb`/`DatabaseSync`: `update users set is_instance_admin = 1 where id = 'u_owner'`, then log in as `owner@visfix.local` / `VIS_PASSWORD`. (Alternative: a plain `startServer({})` + signup/invite member like `test/governance.test.mjs`'s archive test — no fixture needed.)
- Operator session `login()` + `POST` must pass same-origin headers — the harness `client.post` does (see `test/governance.test.mjs` archive test pattern).
- Fixture doc seeds **empty** `activity: []`, `notifs: []` (fixture `visfixDoc`), and tasks `t_open` (p_open), `t_mshare` (p_membershare), `t_hidden` (p_hidden), `t_scopeproj` (p_scopeproj). Seed the MED-02 rows pre-boot (same `patchTierPerms` idiom as mcp-gates.test.mjs:125-166): one activity + one notif bound to `t_hidden`/`p_hidden` and one bound to `t_open`/`p_open`, plus one task-only (`project: null, task: 't_hidden'`) row to pin Pitfall 3, plus labels: `m_plain`'s visible task (`t_mshare`) labeled e.g. `security`, and `t_hidden` labeled `security` too — assert `m_plain`'s `list_labels` counts only the visible one (the default catalog includes `'security'`, [VERIFIED: mcp.js:116]).
- `list_labels` catalog: default constant `MCP_LABELS` ids (`security` present, mcp.js:116) — `labelsCatalog` (mcp.js:126-134) returns `{id, name}` rows; no `doc.data.labels` needed in the fixture.
- Per-key rate budget in gate tests: phase 181 kept ≤ 4 calls/key; the MED-02 cells for `m_plain` (3 tool calls + handshake) stay well under 60/min. MED-03 cap cell spends ~33 calls on key A (see Pitfall 1) — do it on a dedicated server or at the end.
- `test/mcp-gates.test.mjs` shares one server and asserts stored-doc state; do not flip `VIS_WS` archived there — use a new file.

### Pitfall 8: Error-surface docs & i18n pins

`docs/MCP.md` §6 carries the HTTP error table (`mcpUnauthorized`, `mcpSessionStale`, `mcpTooManyRequests`, `mcpInvalidRequest`, `methodNotAllowed`) and the key section; the EN/FR wiki `mcp-connect-agent` / `mcp-command-manual` pages mention the error codes and limits (`docs/wiki/{en,fr}`). Adding `mcpWorkspaceArchived`, the session-cap refusal and the API-key cap touches those lists — repo discipline keeps EN/FR pairs in lockstep (AGENTS.md global: update project docs at phase end). Add a docs task or fold into the summary task.

---

## Code Examples

Verified patterns and minimal sketches (values verified above; line numbers live).

### MED-01 — `mcp.js` authenticate (after existing 401, before caps)

```js
// mcp.js:347-351 region (exact current lines quoted in Pattern 1)
const user = await db.get('select * from users where id = ?', [row.user_id]);
const ws = await db.get('select id, slug, name, color, archived from workspaces where id = ?', [row.workspace_id]);
const membership = await db.get('select * from memberships where workspace_id = ? and user_id = ?', [row.workspace_id, row.user_id]);
if (!user || !ws || !membership) return { status: 401, code: 'mcpUnauthorized', message: 'API key no longer valid' };
if (ws.archived === 1) return { status: 403, code: 'mcpWorkspaceArchived', message: 'This workspace is archived' };
```
(The column-limited select is the MED-03 slimming: no request ever loads `doc` into `ctx.ws`.)

### MED-02 — `list_activity` / `list_notifications` / `list_labels`

```js
// list_labels (mcp.js:1753-1764 region)
const doc = await loadDoc(ctx.ws);
const catalog = labelsCatalog(doc);
const counts = Object.fromEntries(catalog.map(row => [row.id, 0]));
let other = 0;
for (const t of await visibleTasks(ctx, doc)) {          // was: tasksOf(doc), skip t.archived
  for (const l of Array.isArray(t.labels) ? t.labels : []) {
    if (l in counts) counts[l]++;
    else other++;
  }
}
```

```js
// list_notifications (mcp.js:2597-2605 region) / list_activity (mcp.js:2627-2632 region)
const doc = await loadDoc(ctx.ws);
const ok = await readableProjectIds(ctx, doc);
const allTasks = tasksOf(doc);
const taskProject = new Map(allTasks.map(t => [t.id, t.project]));
const visibleRow = r => {
  if (!r) return false;
  if (r.project != null && !ok.has(r.project)) return false;
  if (r.task != null) {
    const pid = taskProject.get(r.task);
    if (pid != null && !ok.has(pid)) return false;
  }
  return true;
};
const rows = rawRows
  .filter(visibleRow)
  /* existing filters (n.to string, unreadOnly) stay here for notifications */
  .slice(0, a.limit ?? 30)
  .map(/* unchanged projection */);
```

### MED-03 — initialize cap (`dispatch`, mcp.js:3435-3444 region)

```js
const MAX_SESSIONS_PER_KEY = 32; // keep < 60/min rate limit so the cap is reachable in one window
// in the initialize branch:
let owned = 0;
for (const [, e] of sessions) if (e.ctx.key.id === ctx.key.id) owned += 1;
if (owned >= MAX_SESSIONS_PER_KEY) {
  return { status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') };
}
const session = crypto.randomUUID();
sessions.set(session, { ctx, scope: ctx.scope, res: null, subscribed: false, queue: [], lastActivity: Date.now() });
```
Wiring note: with the limited `authenticate` select, `ctx.ws` is already slim — `sessions.set` stores it with no `doc`. If the select is kept as `select *`, delete the doc on a copy first: `const wsSlim = { ...ctx.ws }; delete wsSlim.doc;` and store `{ ...ctx, ws: wsSlim }`.

### MED-03 — per-user API key cap (`server.js` POST /api/keys, after line 9557)

```js
// mcp.js, next to API_KEY_DAYS (mcp.js:169)
export const API_KEY_MAX_PER_USER = 20; // or 64 — see Pitfall 2

// server.js:65 import gains API_KEY_MAX_PER_USER

// POST /api/keys, after `if (!membership) return fail(... notAMember ...)` (server.js:9557)
const liveKeys = await db.get('select count(*) as n from api_keys where user_id = ? and revoked_at is null and expires_at > ?', [user.id, now()]);
if (liveKeys.n >= API_KEY_MAX_PER_USER) return fail(res, 409, 'tooManyKeys', `At most ${API_KEY_MAX_PER_USER} active API keys per account`);
```

### Test cell skeletons (red-first, `test/mcp-residual-gates.test.mjs`)

```js
// MED-01 — dedicated fixture server, pre-boot: is_instance_admin on u_owner
const op = await login(server.base, 'owner@visfix.local', VIS_PASSWORD);
const member = await login(server.base, 'plain@visfix.local', VIS_PASSWORD);
const keyRes = await member.client.post('/api/keys', { label: 'arch', scope: 'write', workspaceId: VIS_WS.id, days: 30 });
const key = keyRes.data.key;
// pre-archive: initialize + list_projects succeed (control)
assert.equal((await mcpPost(key, initBody)).status, 200);
// archive once
assert.equal((await op.client.post(`/api/auth/operator/workspaces/${VIS_WS.id}/archive`)).status, 200);
// all four paths refused with 403 + mcpWorkspaceArchived
const r = await mcpPost(key, initBody); assert.equal(r.status, 403); assert.equal((await r.json()).code, 'mcpWorkspaceArchived');
// tools/call on the pre-archive session, GET SSE, DELETE also 403
// unarchive: the SAME key initializes again (no new key created)
assert.equal((await op.client.post(`/api/auth/operator/workspaces/${VIS_WS.id}/unarchive`)).status, 200);
assert.equal((await mcpPost(key, initBody)).status, 200);
```

```js
// MED-02 — fixture server; seed activity/notifs/labels pre-boot
// m_plain read key (POST /api/keys as plain@visfix.local)
const act = await callTool('m_plain', 'list_activity', { limit: 100 });
assert.ok(act.data.activity.some(a => a.task === 't_open'), 'visible row kept');
assert.ok(!act.data.activity.some(a => a.task === 't_hidden' || a.project === 'p_hidden'), 'hidden row + task-only hidden row dropped');
const notif = await callTool('m_plain', 'list_notifications', { limit: 100 });
// same assertions on notifications (snippet never surfaces)
const labels = await callTool('m_plain', 'list_labels');
const sec = labels.data.labels.find(l => l.id === 'security');
assert.equal(sec.count, 1, 'only the visible task counts — hidden task not in the tally');
// control: the same principal's get_task t_hidden answers 'Task not found: t_hidden' (already true pre-fix)
```

```js
// MED-03 session cap (dedicated plain server / owner key)
for (let i = 0; i < 32; i++) assert.equal((await mcpPost(keyA, initBody)).status, 200);
const over = await mcpPost(keyA, initBody);
assert.equal(over.status, 429);
const body = await over.json();
assert.equal(body.error.code, -32000);
assert.equal(body.error.message, 'Too many MCP sessions for this API key');
assert.equal(over.headers.get('mcp-session-id'), null, 'no session minted on refusal');
assert.equal((await mcpPost(keyB, initBody)).status, 200, 'per-key cap: another key still gets a session');
// DELETE one session on key A frees a slot (sessions.delete → owned count drops)
```

```js
// MED-03 API-key cap (fresh server, keyCap = API_KEY_MAX_PER_USER)
for (let i = 0; i < cap; i++) assert.equal((await owner.client.post('/api/keys', body)).status, 201);
const over = await owner.client.post('/api/keys', body);
assert.equal(over.status, 409); assert.equal(over.data.code, 'tooManyKeys');
// revoke one → creation succeeds again; expired (seeded) key does not count
```

### Static pins (optional, DR-slice idiom of 180/184)

- The session entry stores a workspace object without `doc` — pin structurally on `mcp.js` source (`sessions.set(session, { ctx` region and no `ws.doc` retention), or pin `authenticate`'s limited select includes `archived` and excludes `doc`. Behavioral proof of "no doc retained" via heap measurement is possible (audit run-3 measured with `node --expose-gc`) but the repo's harness has no heap procedure; a source pin + the cap cells are the project idiom (180 DR-slice, 184 IN-02 pin precedent).

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| REST-only archive freeze (`requireWorkspace`, server.js:7443) | MCP `authenticate()` must refuse archived workspaces too | Phase 185 | Same member identity frozen on every door |
| MCP aggregates read raw `doc.data.activity/notifs` and raw task labels | Projections filter through `readableProjectIds`/`visibleTasks` before slice | Phase 185 | Hidden-private rows absent from MCP reads (browser parity for members) |
| `sessions` Map stores full `ctx` with `ws.doc` per initialize | Slim `ws` (no `doc`) + per-key session cap + per-user active-key cap | Phase 185 | Memory bounded regardless of doc size; registry growth bounded |

**Deprecated/outdated:**
- Audit line numbers in `FINDINGS-DETAIL.md` (source `bbcac375`) — e.g. `mcp.js:348`, `mcp.js:3193` — map to the live lines quoted here (mcp.js:348 and mcp.js:3444); never copy the audit's line numbers into plans.
- Audit MED-02 sketch `ok.has(r.project)` — superseded by the two-term predicate (Pitfall 3).
- Audit MED-03 sketch `MAX_SESSIONS_PER_KEY = 64` + HTTP-level "65th initialize" test — superseded by Pitfall 1 (rate limit 60/min).

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | No MCP tool other than the three named reads raw `activity`/`notifs`/task labels without a visibility filter; `list_comments` resolves the task via `findVisibleTask` first (mcp.js:2902-2916, read via grep). | MED-02 | Low — scope is fixed by REQUIREMENTS; a missed tool would be a follow-up finding, not a phase regression. |
| A2 | The exact count of live `owner` keys in `test/mcp.test.mjs` (~41 at end; 21st active at ~line 1047) is derived from grep of `createKey(`/`/api/keys` call sites, not from running the suite; test order is file order (node:test default sequential within a file). | Pitfall 2 | Medium — planner should confirm by running `node --test test/mcp.test.mjs` after choosing the cap, or count the calls before deciding. |
| A3 | No other test suite creates >20 active keys for one account on one server (spot-checked: `mcp-ops`, `domain-admission`, `privacy`, `search-fts`, `visibility-team`). | Pitfall 2 | Low — `node --test` full suite catches any surprise. |
| A4 | `docs/wiki/{en,fr}` MCP pages carry the error-code/limit text and must be updated in lockstep (grep showed `mcpTooManyRequests`/`mcpSessionStale` referenced in those files); exact wording not read in full. | Pitfall 8 | Low — docs-only. |
| A5 | A pre-boot DB patch setting `users.is_instance_admin = 1` for `u_owner` is sufficient to use the operator archive route against the visibility fixture (the route checks `isInstanceAdmin(operator)`; `SUPER_ACCESS` defaults true). Reached from server.js:10109 and the archive test in `test/governance.test.mjs` (read via grep). | Pitfall 7 | Low — fallback: plain `startServer({})` + signup/invite. |

**If this table is empty:** not empty (5 assumptions listed; A2 is the one worth confirming before locking a cap constant).

---

## Open Questions (RESOLVED)

1. **`API_KEY_MAX_PER_USER` value: 20 (audit) vs 64 (no suite churn)? — RESOLVED: 64.**
   - What we know: 20 + cleanup of `test/mcp.test.mjs` (~30 tests revoke keys) vs 64 + zero churn; both satisfy SC3 ("an API-key cap bounds growth"); the requirement text does not name a number.
   - What's unclear: whether the campaign expects the audit's literal 20 (all prior phases followed sketches but adapted with documented deviations).
   - Recommendation: planner picks 20 **and budgets the `test/mcp.test.mjs` revocation cleanup** (cleaner security posture, matches audit's regression "the 21st active key must be refused"); if the plan wants a single-test phase, pick 64 and document the deviation. Record the choice in PLAN.md.
   - **Resolution:** `API_KEY_MAX_PER_USER = 64` — decided in `185-02-PLAN.md` `flagged_assumptions` ("Open Question 1 resolved — decision"); the 20 → 64 deviation (avoids ~30 tests of churn in `test/mcp.test.mjs`'s ~41 live keys) is recorded in the plan objective and must be carried into `185-02-SUMMARY.md`.

2. **Should the archived refusal also be enforced in `writeDoc` (tx-fresh re-read)? — RESOLVED: request-time gate in `authenticate` only.**
   - What we know: REST enforces at request time only (`requireWorkspace`); MCP request-time gate covers every route. A race between `authenticate` and `writeDoc` commit exists under both doors.
   - Recommendation: request-time gate in `authenticate` only (parity); note the TOCTOU as accepted in SUMMARY, or add `if (wsRow.archived === 1) throw` inside `writeDoc`'s tx if the planner wants defense-in-depth (cheap: `select doc, archived from workspaces where id = ?` already selects from the row at mcp.js:429 — just read the column).
   - **Resolution:** request-time gate only — decided in `185-01-PLAN.md` `flagged_assumptions` ("Open Question 3 resolved") and `185-02-PLAN.md` `flagged_assumptions` ("Open Question 3 resolved — decision"); `writeDoc` is untouched and the TOCTOU is recorded as accepted (REST parity).

3. **Should the session cap response be HTTP 429 + JSON-RPC error (audit sketch) or `fail()`-shaped 429 (`{error, code}`)? — RESOLVED: HTTP 429 + JSON-RPC -32000.**
   - What we know: dispatch cannot call `fail()`; returning `{ status: 429, body: jsonRpcError(...) }` works with the existing handle reply path (mcp.js:3606-3610); the rate limit uses `fail()` with `code: 'mcpTooManyRequests'`.
   - Recommendation: follow the audit sketch (HTTP 429, body `{jsonrpc, id, error: {code: -32000, message: 'Too many MCP sessions for this API key'}}`); pin the shape in the test; document in `docs/MCP.md`.
   - **Resolution:** HTTP 429 + JSON-RPC error body `-32000` with no `mcp-session-id` header — decided in `185-02-PLAN.md` must_haves/truths (session cap) and Task 1; pinned by Red-MED-03a and documented in `docs/MCP.md` §6.

4. **Which MCP tools, if any, show `ctx.ws` fields beyond the four verified (`id, name, slug, color`)?**
   - Resolved for the live tree: none (grep count quoted in Pattern 3). Keep the limited select and add a comment naming the five columns; a future tool needing another column must extend it (fail-safe: `undefined` field, not a doc leak).

---

## Environment Availability

Step 2.6: SKIPPED (no external dependencies — pure in-repo code/config/test/docs changes; Node ≥24 and the `node:test` runner are the project's own runtime, verified in `package.json:21,28-30`).

---

## Validation Architecture

`workflow.nyquist_validation` is absent from `.planning/config.json` → treated as enabled.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (Node built-in, ≥24) + `node:assert/strict` |
| Config file | none — see Wave 0 (tests are `test/*.test.mjs`, run directly) |
| Quick run command | `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`, `package.json:21`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-01 | Archived workspace → 403 `mcpWorkspaceArchived` on initialize, tools/call (pre-existing session), GET SSE, DELETE; unarchive → same key works | integration (real server, real SQLite, operator archive route) | `node --test test/mcp-residual-gates.test.mjs` | ❌ Wave 0 |
| MED-02 | `list_activity` / `list_notifications` hide hidden-project rows (project term AND task term) before slice; `list_labels` counts only `visibleTasks`; visible rows and admin mirror behaviour unchanged | integration (visibility fixture, `m_plain`/`m_team` + `m_owner` admin residue cell) | `node --test test/mcp-residual-gates.test.mjs` | ❌ Wave 0 |
| MED-03 (slim) | `authenticate`/session entry retains no `doc`; source pin on the select/slim entry | structural pin + behavior cells (cap unaffected) | `node --test test/mcp-residual-gates.test.mjs` | ❌ Wave 0 |
| MED-03 (session cap) | `MAX_SESSIONS_PER_KEY`-th+1 initialize on one key → HTTP 429 JSON-RPC error, no session header; another key still initializes; DELETE frees a slot | integration (dedicated server or end-of-file server) | `node --test test/mcp-residual-gates.test.mjs` | ❌ Wave 0 |
| MED-03 (key cap) | `(API_KEY_MAX_PER_USER)+1`th active key → 409 `tooManyKeys`; revoke frees; expired doesn't count | integration (dedicated fresh server) | `node --test test/mcp-residual-gates.test.mjs` | ❌ Wave 0 |
| SC4 replay | Red transcript against pre-fix `mcp.js`/`server.js` (named cells fail for the planned reason), then green | manual transcript in task verify | `node --test test/mcp-residual-gates.test.mjs > /tmp/opencode/p185-red.log` then green run | — |
| Regression guard | Existing MCP suites stay green (`mcp.test.mjs` key totals, parity cells, rate-limit cells) | integration | `node --test test/mcp.test.mjs test/mcp-ops.test.mjs test/mcp-gates.test.mjs` | ✅ |

### Sampling Rate

- **Per task commit:** `node --test test/mcp-residual-gates.test.mjs` (or the specific new cells)
- **Per wave merge:** `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs`
- **Phase gate:** `npm test` full suite green (baseline ~3716 tests per STATE) before `/gsd-verify-work`; `npm run lint` clean.

### Wave 0 Gaps

- [ ] `test/mcp-residual-gates.test.mjs` — new file: duplicated in-file helpers (`mcpPost`/`rpc`/`callTool`/`handshake`, D-128-4), fixture server for MED-01+MED-02 (pre-boot patch helper seeding `is_instance_admin`, `activity`, `notifs`, task labels), dedicated server for MED-03 cap cells.
- [ ] Decision + implementation for Pitfall 2: either `test/mcp.test.mjs` key-revocation cleanup (if cap 20) or cap ≥ 48/64 (no churn). Confirm with the red/green run of `test/mcp.test.mjs`.
- [ ] No framework install needed (built-in runner); no shared fixture file needed beyond the existing `test/helpers/visibility-fixture.mjs` / `server.mjs`.

---

## Security Domain

`security_enforcement` is enabled by default (absent in `.planning/config.json`).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (unchanged; MCP bearer keys as today) | — |
| V3 Session Management | partial (MCP session registry grows a per-key cap; session-termination semantics unchanged) | per-key count in `dispatch` initialize; existing DELETE/sweep/scope-drop |
| V4 Access Control | **yes** | Archived-workspace gate in `authenticate` (REST parity); projection filter via `readableProjectIds`/`visibleTasks` (hidden ≡ absent) |
| V5 Input Validation | yes (unchanged paths; `limit` schema bounds remain 1-100) | existing `validateArgs` (mcp.js) |
| V6 Cryptography | no (unchanged; key hashing as today) | — |
| V7 Error Handling & Logging | partial (refusal codes consistent: `mcpWorkspaceArchived`, JSON-RPC error; audits unchanged — the refused archived request returns before audit, like all auth refusals) | `fail()` / `jsonRpcError` shapes |
| V13 API & Resource Limits | **yes** | `MAX_SESSIONS_PER_KEY` (per key), `API_KEY_MAX_PER_USER` (per user active), existing 60/min per-key throttle |

### Known Threat Patterns for this stack (hand-rolled MCP over Node HTTP + SQLite)

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Pre-archive bearer key continues reading/writing a frozen workspace (MED-01) | Tampering / Information Disclosure | `authenticate` 403 `mcpWorkspaceArchived` when `ws.archived === 1` (every verb covered) |
| Aggregate reads leak hidden-private project activity, notification snippets, or label-count existence oracle (MED-02) | Information Disclosure | `readableProjectIds` + task-project predicate before slice; `visibleTasks` for labels |
| Memory exhaustion via repeated `initialize` retaining full doc per session / unbounded key creation (MED-03) | Denial of Service | slim `ws` (no `doc`), per-key session cap, per-user active-key cap |
| Oracle via refusal differences (archived vs missing membership) | Information Disclosure | Keep 401 `'API key no longer valid'` before 403 archived (REST order) |
| Session from another key / scope change reuse | Spoofing / Elevation | Existing `entry.ctx.key.id !== ctx.key.id` 401 and scope-drop 401 unchanged (mcp.js:3569-3586) |

---

## Sources

### Primary (HIGH confidence — in-repo, read verbatim this session)
- `mcp.js:100-189` (`api_keys` constants/exports, `labelsCatalog`, `MCP_LABELS` incl. `'security'`)
- `mcp.js:185-314` (`createMcp` deps destructure, `sessions` Map, sweep, `SWEEP_TICK_MS`/`SWEEP_TTL_MS`, `deliver`)
- `mcp.js:335-444` (`authenticate`, `fail`, `audit`, `loadDoc`, `writeDoc` tx)
- `mcp.js:540-639` (`canReadProject`, `visibleProjects`, `readableProjectIds`, `visibleTasks`, `findVisibleTask`, `findVisibleProjectRef`)
- `mcp.js:1744-1783` (`list_labels`), `mcp.js:2588-2657` (`list_notifications`, `list_activity`)
- `mcp.js:3320-3664` (`canWrite`, `requireProjectPerm`, JSON-RPC helpers, `dispatch` initialize, `handle`, POST/DELETE/GET branches)
- `server.js:58-97` (imports incl. `mcp.js` line 65), `server.js:585-619` (`workspaces`/`memberships` schema), `server.js:740-769` (`api_keys` schema)
- `server.js:1110` (`adapterEnsureColumn('workspaces','archived',...)`), `server.js:1755-1809` (`teamsOfMember`, `canSeeProject`), `server.js:1880-1979` (`hiddenFor`, `hiddenTaskIds`), `server.js:2035-2094` (`redactDoc`), `server.js:7400-7454` (`requireWorkspace` archived refusal), `server.js:7455-7476` (`tooMany`), `server.js:9536-9605` (`GET/POST/DELETE /api/keys`), `server.js:10050-10125` (operator archive/unarchive route), `server.js:16090-16134` (`createMcp` wiring)
- `test/mcp.test.mjs:95-229` (harness helpers, `createKey`, first cells), `test/mcp.test.mjs:1345-1409` (parity + documented admin divergence), `test/mcp-gates.test.mjs:1-339` (Phase 181/184 gate-suite model), `test/helpers/visibility-fixture.mjs:20-64,300-339` (fixture constants/doc shape)
- `package.json:1-40` (scripts, engines, version 3.29.4)
- `.planning/ROADMAP.md` § Phase 185, `.planning/REQUIREMENTS.md` (SEC-06 MED-01..03, Out of Scope), `.planning/STATE.md` (milestone constraints)

### Secondary (MEDIUM confidence)
- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` F6 (lines 427-488), F8 (555-612), F9 (616-704) — remediation sketches and measured evidence (3 MiB doc × 24 sessions ≈ +72 MiB heap; 60 initialize accepted then 429; `initialize` row counts) — treated as research input, not mandate; two sketch details corrected above (Pitfalls 1 & 3).

### Tertiary (LOW confidence)
- None — no web sources, no training-memory claims. Assumption A2 (key count in `test/mcp.test.mjs`) is grep-derived and marked in the Assumptions Log.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no packages; all primitives in-repo and read
- Architecture / fix surfaces: HIGH — live line quotes for every insertion point and parity oracle
- Pitfalls (cap collisions, filter predicate, test harness): HIGH for rate-limit/limit mechanics (code read verbatim); MEDIUM for exact `mcp.test.mjs` live-key watermark (grep-derived, A2)
- Docs surface: MEDIUM (A4)

**Research date:** 2026-12-15
**Valid until:** ~30 days (stable in-repo surface; re-verify line numbers if `mcp.js`/`server.js` change before planning/execution)
