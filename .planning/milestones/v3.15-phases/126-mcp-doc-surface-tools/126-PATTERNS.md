# Phase 126: MCP Doc-Surface Tools - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 10 tools (0 new files — all live in the existing `TOOLS` registry in `mcp.js`)
**Analogs found:** 10 / 10 (registry entries); 2 flagged as needing NEW patterns beyond pure analogs

All paths verified git-tracked (`git ls-files`): `mcp.js`, `server.js`, `src/core/templates.js`, `test/mcp.test.mjs`.

## File Classification

Zero new files. All 10 tools are new **entries inside the existing `const TOOLS = { … }` object** (`mcp.js:545`, closing `};` at `mcp.js:1916` — after `list_comments`). Each entry follows the exact registry shape:

```js
// mcp.js:591-594 — entry shape (read tool)
get_project: {
  description: '...',
  schema: { ... },        // hand-rolled rule shape, validateArgs (mcp.js:1927) consumes it
  run: async (ctx, a) => { ... },
},
// mcp.js:619-622 — entry shape (write tool): adds write: true
create_project: {
  description: '...',
  write: true,
  schema: { ... },
  run: async (ctx, a) => { ... },
},
```

No other code needs touching: `toolDefs()` (mcp.js:1918), `validateArgs` (mcp.js:1927), dispatch/audit (mcp.js:2041-2063) iterate `TOOLS` generically. Note `inputSchema` on the wire is always the empty stub (mcp.js:1922) — the description is the contract.

## Pattern Assignments

### Group 1 — Read-only doc tools: `list_templates`, `list_views`, `get_prefs`

**Analog:** `list_labels` (mcp.js:1303-1319) and `list_notifications` (mcp.js:1651-1680)

**Registry shape** (mcp.js:1303-1318):
```js
list_labels: {
  description: 'The workspace label catalog with per-label task counts. ...',
  schema: {},                       // no args → empty object
  run: async ctx => {
    const doc = await loadDoc(ctx.ws);
    ...
    return { labels: ..., other };
  },
},
```

**Tiny-arg read shape** (mcp.js:1651-1662) — when args exist, still read-only (no `write: true`, no `canWrite`):
```js
list_notifications: {
  description: '...',
  schema: { unreadOnly: { t: 'b' }, limit: { t: 'n', min: 1, max: 100, def: 30 } },
  run: async (ctx, a) => {
    const doc = await loadDoc(ctx.ws);
    const rows = (Array.isArray(doc?.data?.notifs) ? doc.data.notifs : [])
      .filter(n => n && typeof n.to === 'string')
      ...
    return { total: rows.length, notifications: rows };
  },
},
```

**Response envelope convention:** workspace-scoped read tools return flat objects, most commonly `{ workspace: { id, name, slug }, … }` (whoami, mcp.js:579-588) or `{ total, <rows> }` for lists (mcp.js:1678, mcp.js:1700). Use `{ total, templates: rows }` / `{ total, views: rows }` / `{ prefs: { … } }`.

**Key sources for each tool:**
- `list_templates` → read `doc.data.templates[]` (D-02 shape documented at src/core/templates.js:11-21: `{ id, kind, name, icon, color, body, position, createdBy, createdAt, updatedAt }`). No visibility filter exists for templates — the doc read is the whole surface.
- `list_views` → **NOT in the doc.** Views live in the `saved_views` SQL table keyed `(workspace_id, user_id, key, name)` (server.js:682-691). Named views: rows with `name != ''`; live state: sentinel `name = ''` (server.js:7763, 7786). mcp.js already does direct `db.get`/`db.all` elsewhere (authenticate mcp.js:130-135, canReadProject mcp.js:284) — the direct-SQL pattern is licensed inside mcp.js. `run_view`/`list_views` must scope `user_id` from `ctx.user.id` (see server.js:7786: `select name, blob, schema_version from saved_views where workspace_id = ? and user_id = ? and key = ? and name != ''`).
- `get_prefs` → **NOT in the doc either.** Workspace-level doc prefs (permCreate/defaultPrivate) ride `doc.prefs` (server.js:2309-2321), but per-user notification prefs live in `user_notif_prefs` table (server.js:650-653) with `NOTIF_PREF_DEFAULTS` (server.js:2417-2430). Decide which "prefs" the tool exposes; the per-user one needs `db.get('select prefs from user_notif_prefs where workspace_id = ? and user_id = ?', [ctx.ws.id, ctx.user.id])` + JSON.parse + defaults-fill, mirroring `getStoredNotifPrefs` (server.js:2432-2445).

### Group 2 — Write doc tools: `create_task_from_template`, `create_project_from_template`, `create_label`, `update_label`, `send_notification`

**Analog:** `create_task` (mcp.js:1320-1383), `create_project` (mcp.js:619-693), `update_project` (mcp.js:695-756)

**The write-tool skeleton** (mcp.js:1337-1381):
```js
run: async (ctx, a) => {
  canWrite(ctx);                                  // gate, ALWAYS first (mcp.js:1980-1983)
  const doc = await loadDoc(ctx.ws);              // pre-read for lookups/visibility
  const proj = await findVisibleProjectRef(ctx, a.project, doc);  // visibility gate
  const t = now();
  const task = { id: uid('t'), ... };             // build the row OUTSIDE the tx
  await writeDoc(ctx.ws, async d => {             // ONE tx: find live row, mutate, audit
    d.data.tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
    d.data.tasks.push(task);
    logActivity(d, ctx, 'created', task, {});     // verb reuse, mcp.js:468-479
  });
  return { created: true, task: await taskOut(ctx, task, doc) };
},
```

**canWrite gate** (mcp.js:1980-1983) — copy verbatim as the first line of every write run:
```js
const canWrite = ctx => {
  if (ctx.scope !== 'write') throw toolError('This API key is read-only. ...');
  if ((ROLE_RANK[ctx.membership.role] || 0) < ROLE_RANK.member) throw toolError('Viewers cannot modify this workspace. ...');
};
```

**writeDoc is the funnel — templates already face the sink** (mcp.js:234-248): every `writeDoc` call already runs `normalizeTemplatesData(doc.data, () => uid('s'))` inside the transaction and rolls back on reject. Template-instantiation tools therefore get the sanitizer for free IF they mutate the doc via `writeDoc` — never write templates outside it.

**Template instantiation must route through the pure funnel** (src/core/templates.js:342-450):
- `instantiateTemplate(tmpl, uidFactory, today, keyFn)` (templates.js:342-371) — pure builder; returns `{ project, tasks }` or `{ project: null, tasks: [row] }`. `keyFn` is injected (needs D()-aware makeKey — build it from `create_task`'s key derivation, mcp.js:1346-1352, or replicate server's makeKey).
- `landInstantiation(data, kind, built, opts)` (templates.js:374-425) — pure landing: pushes tasks/projects, sets `p.lead/p.members/p.seq = 200`, unshifts `projOrder`, writes `createdProject`/`created` activity rows. Call it INSIDE `writeDoc`'s edit with `opts = { now: now(), me: ctx.membership.member_id, ... }` so MCP-created template instances land identically to client ones (key/seq semantics: first task key `<key>-201`).
- The resolution flow: `list_templates`-style pre-read for the tmpl id → `findVisibleProjectRef` for task-template target project → `writeDoc(d => landInstantiation(d.data, kind, built, opts))`.

**logActivity verb reuse** — reuse existing machine verbs verbatim, never invent new ones (mcp.js:1379 `'created'`, mcp.js:690 `'createdProject'`). For `update_label`, the closest verb precedent is `updatedLabelsOn` (mcp.js:1431). Activity rows land via the `logActivity` helper (mcp.js:468-479) — `{ id: uid('a'), by: member_id, verb, task, project, at, extra }`.

**update_tool analog** (`update_project`, mcp.js:710-755): lookup inside the tx (`projectsOf(d).find(...)`), `throw toolError` when absent (mcp.js:714-715), per-field `if (a.x !== undefined)` mutation, build a result object INSIDE the tx, return `{ updated: true, ... }` after.

**send_notification** — two sub-patterns:
1. Doc-row write: notifs are `doc.data.notifs[]` rows with shape `{ id, to, type, by, task, project, snippet, at, read }` (visible in list_notifications mcp.js:1659-1677; server fan-out pushes the same shape at server.js:2926). Push it inside `writeDoc`.
2. The **delivery funnel is server-side** (server.js:2612-2616, 2711-2716): per-recipient `getUserNotifPrefs` filtering, email/push side effects, ledger rows. **Pattern risk:** mcp.js cannot import server.js (no-circular rule, mcp.js:115-118). An MCP `send_notification` that only writes the doc row will deliver NO email/push. Either (a) scope the tool as "inbox row only, no email/push" and say so in the description, or (b) this needs a NEW pattern (an injected delivery hook in `deps`). Prefer (a) — flag to planner.

**syncTaskFts**: only needed when tasks change — and it already happens automatically inside `writeDoc` (mcp.js:250, `syncTaskFts(scope, ws.id, storedDoc, doc)`). `create_task_from_template` gets FTS sync for free; `create_label`/`update_label`/`send_notification` change no tasks, no action needed. Never call syncTaskFts manually.

### Group 3 — Self-scope mutation: `mark_notification_read`

**Analog:** `delete_comment` (mcp.js:1793-1807) — the ONLY existing self-scope ownership check:

```js
// mcp.js:1797-1806
run: async (ctx, a) => {
  canWrite(ctx);
  await writeDoc(ctx.ws, async d => {
    const comments = Array.isArray(d.data.comments) ? d.data.comments : [];
    const c = comments.find(x => x?.id === a.comment);
    if (!c) throw toolError(`Comment not found: ${a.comment}`);
    if (c.by !== ctx.membership.member_id) throw toolError('Only your own comments can be deleted');
    ...
  });
  return { deleted: true };
},
```

For notifications the ownership field is **`n.to`** (recipient member_id), not `n.by`:
```js
if (n.to !== ctx.membership.member_id) throw toolError('Only your own notifications can be marked read');
n.read = true;
```
Note the identity subtlety: notif rows' `to` is in member_id space (roster ids, mcp.js:1666), same space as `ctx.membership.member_id`. Also mirror list_notifications' defensive filter `n && typeof n.to === 'string'` (mcp.js:1660).

### Group 4 — Saved views read: `list_views`, `run_view`

**Analog (server side):** `saved_views` row shape (server.js:682-691) + `viewOf()` whitelist (server.js:2396-2400):
```js
// server.js:2396-2400 — the blob whitelist; run_view's blob response must carry EXACTLY these keys
const VIEW_BLOB_KEYS = ['filters', 'sort', 'group', 'hidden', 'colW', 'showDone'];
const VIEW_SCHEMA_VERSION = 1;
// server.js:2402-2407 — named views exist ONLY for these table keys, 20 max, name ≤100
const NAMED_VIEW_KEYS = new Set(['tasks', 'mytasks']);
const NAMED_VIEW_MAX = 20;
```

**How the REST side reads them** (server.js:7866-7871 — list; server.js:7763 — live sentinel):
```js
// named views per (ws, user, key):
const rows = await db.all("select name, blob, schema_version from saved_views where workspace_id = ? and user_id = ? and key = ? and name != ''", [ws.id, user.id, key]);
// live/current state: sentinel row name = ''
const liveRow = await db.get('select blob from saved_views where workspace_id = ? and user_id = ? and key = ? and name = ?', [wsId, userId, key, '']);
```
`blob` is JSON text — `run_view` should `JSON.parse` it and intersect keys to `VIEW_BLOB_KEYS` (the lenient-load rule, server.js:2393-2395 / src/core/savedViews.js:25-31). Corrupt blob → read as defaults, never 500 (server.js:7773-7775 precedent). mcp.js should keep its own local `VIEW_BLOB_KEYS` copy (mirror discipline: mcp.js never imports server.js, but DOES import src/core — **prefer importing `sanitizeViewBlob` + `VIEW_BLOB_KEYS` from `src/core/savedViews.js:14,25`**, which is the shared tracked module and avoids a third copy).

`run_view` scope check: views are per-user private state; `ctx.user.id` scoping means one key can only read its own views — no cross-user read exists on the REST side either.

### Group 5 — Label dual-shape: `list_templates` (done), `create_label`, `update_label`

**Current state:** labels are a FROZEN catalog. `MCP_LABELS` (mcp.js:65-86) mirrors `LABELS` in src/core/constants.js:84 (which has `{id, …}` objects; `LB` map at constants.js:229). `list_labels` (mcp.js:1303-1319) counts only catalog ids and lumps everything else into `other` — it never reads any per-workspace label store, because **none exists**: no `doc.data.labels`, no labels table (grep-verified).

**Resolution point:** `update_task` validates labels only as generic strings (schema `{ labels: { t: 'arr', maxLen: 10, itemMax: 40 } }`, mcp.js:1396) and stores them verbatim (mcp.js:1430-1433) — it does NOT check `MCP_LABELS` membership today. So "the table-over-constant resolution" has no existing precedent: if `create_label`/`update_label` introduce user-defined labels, they must invent a home for them (`doc.data.labels` is the only doc-native option, following the `doc.data.templates[]` pattern at templates.js:11-21) and `list_labels` must switch from `MCP_LABELS.map(...)` (mcp.js:1308, 1317) to reading that store — a **NEW pattern, not an analog copy**. Alternatively `create_label`/`update_label` can be rejected/deferred by the planner if the product intent is "extend the frozen catalog" — that would be a constants.js edit, not a doc mutation, and violates the doc-carry discipline. **Flag to planner: decide label storage before planning these two tools.**

### Group 6 — ctx fields available to tool handlers

**Analog:** `whoami` (mcp.js:573-590) + `authenticate` return (mcp.js:142):

```js
// mcp.js:142 — what ctx carries
return { key: row, user, ws, membership, scope: validKeyScope(row.scope) || 'read' };
```
| Field | Type / use |
|---|---|
| `ctx.key` | api_keys row — `.id` (rate-limit + audit target), `.prefix`, `.expires_at` |
| `ctx.user` | users row — `.id` (**saved_views / user_notif_prefs user_id space**), `.name`, `.email` |
| `ctx.ws` | workspaces row — `.id` (all SQL scoping), `.slug`, `.name` |
| `ctx.membership` | memberships row — `.member_id` (**doc/roster id space**: notif `to`, activity `by`, project members), `.role`, `.user_id` |
| `ctx.scope` | `'read' | 'write'` — gate via `canWrite(ctx)` only |

**The two id spaces matter:** SQL tables key on `ctx.user.id`; the doc keys on `ctx.membership.member_id`. `mark_notification_read` scopes on member_id; `list_views`/`get_prefs` scope on user.id. Mixing them is the top silent-bug risk of this phase.

### Group 7 — Tests: `test/mcp.test.mjs`

**Harness** (test/mcp.test.mjs:93-113): real server + real SQLite (`startServer({ dataDir: tempDir })` from test/helpers/server.mjs), one owner login, empty workspace seeded with project `p1`/`TEST` via direct `withDb` doc surgery (mcp.test.mjs:102-107). JSON-RPC round-trip via `rpc()` (:36) / `callTool()` (:73-87) — tool errors surface as `{ isError: true, data: '<plain text>' }`, successes as `{ isError: false, data: <parsed JSON> }`.

**Fixture-extension points:**
1. **Doc-seeding helpers** — copy the `seedTree`/`seedTemplates` pattern (mcp.test.mjs:~886 `seedTemplates`, and `seedTree` before :840): a `withDb` doc-surgery wrapper that plants `doc.data.<field>` and a matching `unseed…` in `finally`. Extend for: `doc.data.notifs` (seed notif rows for mark_notification_read/send_notification), `doc.data.templates` (already exists for template round-trips).
2. **Cross-user fixture** (mcp.test.mjs:848-864): real second member via `signup` → owner `POST /api/workspaces/{slug}/invites` → joiner `POST /api/invites/{token}/accept` → `createKey` for that user → `handshake(key)` for a second session. Use this to pin `mark_notification_read` rejecting another user's notif (`to !== membership.member_id`) and per-user view isolation.
3. **Private project fixture** (mcp.test.mjs:105): the seeded project object is the shape template — clone with `private: true, members: [memberId]` planted via `withDb` to test that `create_task_from_template` into a private project respects `canReadProject` (findVisibleProjectRef gate).
4. **tools/list assertion** (mcp.test.mjs:156-159): the existing test asserts the full tool-name list — **must be extended** with all 10 new names or it fails.
5. **Scope test** — precedent at :136-144 region (read-only key cannot write): new write tools need one `readKey` refusal test each group, not per tool.
6. **Audit assertion precedent** — `mcp.<name>` audit rows asserted via `withDb(server.dbPath, db => db.prepare('select * from audit_log')...)` (pattern used at :123); copy for the new tools if the phase requires audit pinning.

## Shared Patterns

### Write gate (all 5 write tools)
**Source:** mcp.js:1980-1983 (`canWrite`). First line of every write `run`. Registry entry must set `write: true` (drives the `(Requires a read+write API key.)` suffix in toolDefs, mcp.js:1921).

### Transaction + funnel (all doc writes)
**Source:** mcp.js:209-253 (`writeDoc`). Never SQL-update the doc directly; never write outside the tx callback; templates/subtrees get validate+normalize inside automatically; FTS sync automatic for task changes.

### Audit
**Source:** mcp.js:184-193 + dispatch mcp.js:2052-2058. Free — dispatch writes `mcp.<toolname>` (success) / `mcp.<toolname>.error` (toolError) rows automatically for any TOOLS entry. No per-tool audit code.

### Visibility
**Source:** mcp.js:273-329 (`canReadProject`, `findVisibleTask`, `findVisibleProjectRef`, `readableProjectIds`). Any tool touching a task/project must resolve through these, never raw doc lookup — precedent: update_task's `readableProjectIds` re-check INSIDE the tx (mcp.js:1407).

### Errors
**Source:** mcp.js:255-259 (`toolError`). All user-facing failures throw `toolError(msg)` → JSON-RPC isError with the message; anything else becomes generic 'Internal error' (mcp.js:2056-2062).

### Schema/args
**Source:** mcp.js:1927-1978 (`validateArgs`). Rule shapes: `{ t:'s', req, max, re, nullable }`, `{ t:'n', min, max, def }`, `{ t:'enum', values }`, `{ t:'b' }`, `{ t:'arr', maxLen, itemMax }`, `{ t:'objs' }`. Unknown args rejected.

## No Analog Found (NEW patterns required)

| Tool/Concern | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `list_views` / `run_view` | service | request-response | First MCP tools reading a SQL table OTHER than the doc/api_keys/memberships. Direct `db.get/db.all` is licensed (mcp.js:130,284 precedent) but the saved_views row + `ctx.user.id` scoping is a first — no analog tool. |
| `get_prefs` | service | request-response | Per-user prefs live in `user_notif_prefs` (server.js:650) not the doc; mcp.js has never read it. Mirror `getStoredNotifPrefs` (server.js:2432) by hand — cannot import server.js. |
| `create_label` / `update_label` | service | CRUD | No user-editable label store exists anywhere (MCP_LABELS is a frozen constants mirror; `update_task` doesn't even validate against it, mcp.js:1396/1430). Storage decision (doc.data.labels vs constants) is a design decision, not a pattern copy. |
| `send_notification` delivery | service | event-driven | Doc-row write is analog-covered, but the email/push/ledger fan-out (server.js:2612,2711) lives in server.js behind the no-import wall. Recommend scoping the tool as inbox-row-only. |

## Metadata

**Analog search scope:** mcp.js (full), server.js (views/prefs/notifs/labels sections), src/core/templates.js, src/core/savedViews.js, src/core/constants.js, test/mcp.test.mjs
**Files scanned:** 7
**Pattern extraction date:** 2026-11-30
