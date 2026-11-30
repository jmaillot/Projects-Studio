# Phase 126: MCP Doc-Surface Tools — Research

**Researched:** 2026-11-30
**Domain:** mcp.js tool surface extension over the existing workspace doc / saved_views / notifs data
**Confidence:** HIGH (all findings verified by direct read of the cited files this session)

<user_constraints>
## User Constraints (from CONTEXT.md — ALL binding)

### Locked Decisions
- **D-126-1** — `run_view` returns the stored `viewOf()` blob exactly as saved (no server-side interpretation, no resolved tasks) plus a `describe` object enumerating the supported view keys. The `readableProjectIds` re-check applies to the blob's project references — out-of-visibility projects are redacted from the response, never executed.
- **D-126-2** — `get_prefs` is READ-ONLY (DEFAULT_PREFS ∩ doc.prefs merge for the key owner). No write-shaped prefs tool ships — no per-user server-side data owner exists and none is created.
- **D-126-3** — labels: lazy materialization on first write. First `create_label`/`update_label` materializes `doc.data.labels` (copy of MCP_LABELS constant + delta). Reads stay dual-shape: table present → table; absent → constant fallback. No boot-time migration.
- **D-126-4** — notifications write `doc.data.notifs` WITHOUT `logActivity`. **The `verbs 86` pin does not move; no new `act.verb.*` locale keys.**
- **D-126-5** — exactly 10 tools, verbatim names: `list_templates`, `create_task_from_template`, `create_project_from_template`, `list_views`, `run_view`, `create_label`, `update_label`, `mark_notification_read`, `send_notification`, `get_prefs`. Hand-rolled mini-schema (s/n/enum/arr/nullable), no zod.
- **D-126-6** — `create_label`/`update_label` require write scope + role ≥ admin (same gate shape as `update_workspace`). Member-role and read-scope keys refused.

### the agent's Discretion
*(none stated — implementation details below are recommendations within the locked decisions)*

### Deferred Ideas (OUT OF SCOPE)
*(none)*
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TPL-01 | list_templates — id, name, target kind, compact shape summary | `sanitizeTemplate` whitelist shape (templates.js:101-119); `doc.templates[]` already normalized in every read/write funnel |
| TPL-02 | create_task_from_template — one tx, one activity entry, D-14 silence | reuse `instantiateTemplate` task branch + `create_task` writeDoc pattern (mcp.js:1374-1381) |
| TPL-03 | create_project_from_template — key prefix identical to create_project | reuse create_project key derivation (mcp.js:630-650) + `instantiateTemplate` project branch; template bodies carry embedded task tree with offset dates |
| VW-01 | list_views — key owner only | `saved_views` PK (server.js:681-689), scoped by `ctx.user.id` |
| VW-02 | run_view — blob verbatim + describe | `VIEW_BLOB_KEYS` whitelist (server.js:2399, src/core/savedViews.js:18) drives `describe` |
| VW-03 | private-project non-leak through view scope | `readableProjectIds` (mcp.js:296-303) re-check on `filters[].v` project ids |
| LBL-01/02 | create_label/update_label, admin-gated, lazy materialization, rename re-points tasks[] | `doc.data` accepts new keys (applyDoc passes doc.data through, store.js:296-301); rename re-point rides the single writeDoc tx |
| LBL-03 | admin gate, pin reconciliation | `update_workspace` gate (mcp.js:1236-1237); **no pin moves expected** per D-126-4/non-goals |
| NTF-01 | mark_notification_read — self-scope only | `to` carries member_id space (notifyMembers, store.js:443-466; list_notifications resolution mcp.js:1660-1662) |
| NTF-02 | send_notification — live membership, honest attribution | `resolveMembership` (mcp.js:349-370); `by` = ctx.membership.member_id |
| NTF-03 | no activity entry / no new verb | D-126-4 — do not call logActivity; zero locale keys |
| PREF-01 | get_prefs read-only | DEFAULT_PREFS (store.js:10-20); doc.prefs merge |
</phase_requirements>

## Summary

All ten tools land in the existing frozen `TOOLS` registry (mcp.js:545+) as standard entries: `{ description, write?, schema, run(ctx, a) }`. Every write tool uses the one writeDoc transaction (mcp.js:209-255) — which already runs `normalizeTemplatesData` on every write, so any template edit is gated for free. The trickiest shapes are already solved in-repo: template instantiation has a pure, store-free builder pair (`instantiateTemplate` / `landInstantiation`, src/core/templates.js:342-440) the MCP tools can reuse inside writeDoc; view blobs are whitelisted by `VIEW_BLOB_KEYS`; notifs have an established row contract with `to` in **member_id** space (not user_id — trap #1).

The only genuinely new data shape is `doc.data.labels` (D-126-3): doc.data is a pass-through object that already carries novel keys (`templates`, `savedViews`, `activity`, `teams`), so lazy materialization is safe; the dual-shape reader is a 3-line helper. The email/push fan-out does NOT fire for MCP writes (it lives only in the doc-PUT route diff, server.js:12519-12558) — so MCP-authored notifications are silent (no email/push), which matches "no suppression needed" but must be stated as an honest behavior.

**Primary recommendation:** land the tools in four ordered plans — (1) read-only trio (`list_views`, `run_view`, `get_prefs`), (2) labels (`create_label`, `update_label`, extend `list_labels`), (3) templates (read + two instantiators), (4) notifications — each with its JSON-RPC fixtures in test/mcp.test.mjs.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| list/instantiate templates | API/Backend (mcp.js) | — | doc.templates[] lives in the workspace doc; the funnel already runs in writeDoc |
| list/run saved views | API/Backend (mcp.js) | DB (saved_views rows) | rows are server-side SQL, never in the doc |
| label catalog read/write | API/Backend (mcp.js) | doc.data.labels | workspace vocabulary, doc-shaped |
| notification read/send | API/Backend (mcp.js) | doc.data.notifs | rows live in the flat workspace doc |
| prefs read | API/Backend (mcp.js) | doc.prefs | workspace-doc-shaped |

## Standard Stack

No new dependencies (D-12, milestone constraint). Everything reuses in-repo modules:

| Module | Purpose | Where |
|--------|---------|-------|
| `mcp.js` TOOLS registry | all 10 tool entries | mcp.js:545+ (registry closes ~:1898) |
| `writeDoc(ws, edit)` | the ONE write transaction (also gates templates + syncs FTS) | mcp.js:209-255 |
| `normalizeTemplatesData` | template funnel sink, already wired into writeDoc | mcp.js:36, mcp.js:234-249; src/core/templates.js:157+ |
| `instantiateTemplate` / `landInstantiation` | pure builders for TPL-02/03 | src/core/templates.js:342-440 |
| `canReadProject` / `readableProjectIds` | visibility re-checks | mcp.js:275-303 |
| `resolveMembership` | live-membership resolution for send_notification | mcp.js:349-370 |
| `canWrite` + `ROLE_RANK` | write-scope gate | mcp.js:1980-1983 |
| `update_workspace` gate pattern | admin gate to copy for labels | mcp.js:1235-1237 |
| `db.all/get/run` + `saved_views` | view rows | server.js:681-689 |
| `sanitizeViewBlob` / `VIEW_BLOB_KEYS` | blob whitelist | server.js:2399-2414; src/core/savedViews.js:18-32 |

## Architecture Patterns

### Pattern 1: read tool (no `write: true`)
```js
list_views: {
  description: '...',
  schema: {},
  run: async ctx => { const doc = await loadDoc(ctx.ws); ... },
},
```
### Pattern 2: write tool (single writeDoc tx, one logActivity)
```js
run: async (ctx, a) => {
  canWrite(ctx);
  const doc = await loadDoc(ctx.ws);
  const proj = await findVisibleProjectRef(ctx, a.project, doc);
  const task = {...};
  await writeDoc(ctx.ws, async d => { d.data.tasks.push(task); logActivity(d, ctx, 'created', task, {}); });
  return { created: true, ... };
},
```
Source: mcp.js:1320-1382 (create_task — the canonical template for TPL-02).

### Pattern 3: admin gate (labels — D-126-6)
Copy verbatim from update_workspace (mcp.js:1235-1237):
```js
canWrite(ctx);
if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can ...');
```

### Anti-Patterns to Avoid
- **Calling logActivity from notification tools** — violates D-126-4 (pin move).
- **Matching `n.to` against `ctx.user.id`** — `to` is member_id space (trap #1, below).
- **Interpreting a view blob server-side** — D-126-1 forbids it; return blob + describe.
- **A second template validator** — normalizeTemplatesData already runs inside writeDoc (mcp.js:234-249); instantiating must NOT bypass it, and must not re-validate.
- **Boot-time labels migration** — D-126-3 forbids it; lazy only.

## Per-Requirement Implementation Coordinates

### 1. Templates (TPL-01..03)

**Record shape** — `sanitizeTemplate` builds exactly `[VERIFIED: src/core/templates.js:101-119]`:
```
{ id, kind ('task'|'project'), name, icon, color, body, fav, position, createdBy, createdAt, updatedAt }
```
- Task body whitelist (templates.js:49-63): `title / notes / priority / subtasks` (subtask entries: `id, parentId, position, title, done, note` + optional numeric `dueOffsetDays`).
- Project body whitelist (templates.js:82-93): `name / description / status / teams / tasks[]` where each task entry = task body + `dueOffsetDays` + `startOffsetDays`. **No milestones, no assignees, no labels anywhere (D-14 sanitizer silence).**

**normalizeTemplatesData contract** [VERIFIED: src/core/templates.js:121-200 + mcp.js:234-249]: runs on EVERY doc write (MCP writeDoc included, inside the tx) and every doc read (`normalizeTemplatesData(out.data, uid, { gate: false })`, server.js:1573). It whitelists, validates embedded subtask trees wholesale (gate on writes), heals, and renumbers positions. `mcp.js` imports it at :37 and calls it in writeDoc at :234-249 — so **the MCP write path already gates templates; the tools only need to produce/consume records, never validate**.

**list_templates**: `loadDoc` → filter `doc.templates` (already normalized) → map to `{ id, kind, name, icon?, color?, summary }`. Compact shape summary suggestion: task kind → `title + n subtasks`; project kind → `n embedded tasks, m subtasks`. No schema args.

**create_task_from_template**:
- Schema: `{ template: {t:'s',req:true}, project: {t:'s',req:true}, due: {t:'s',re:DUE_RE}, position: {t:'enum',values:['top','bottom'],def:'bottom'} }` (allow overriding/anchoring the due date; template carries `dueOffsetDays` on subtasks only — the top-level task has no due field, per sanitizeTaskBody above).
- Resolution: find the template by id in `doc.templates` (404 as toolError if absent or kind !== 'task'); project via `findVisibleProjectRef` (mcp.js:319-323) + `canWrite(ctx)`.
- Build: reuse `instantiateTemplate(tmpl, uidFactory, today, null)` — the task branch (templates.js:342-346) returns `{ project: null, tasks: [row] }`. `buildTaskRow` produces the full task row (offset dates resolved against `today`).
- Land: inside ONE writeDoc — push the row, set `project = proj.id`, derive key `${proj.key}-${i}` (same loop as create_task mcp.js:1346-1352), compute `order` from max/min (mcp.js:1342-1345), then `logActivity(d, ctx, 'created', task, {})` — verb `'created'`, same as create_task (mcp.js:1379). One tx, one entry. D-14 rule enforced by the sanitizer's silence: instantiateTemplate only copies whitelisted fields.
- Alternative: reuse `landInstantiation(data, 'task', built, { me: ctx.membership.member_id, ... })` (templates.js:424-440) — it lands + writes the `'created'` activity row itself. It is pure and store-free. **Recommended: reuse `landInstantiation`** for byte-parity with the UI path (its key fallback `<key>-<seq>` and order semantics match the client); pass `project: proj.id` in opts.

**create_project_from_template**:
- Resolution: template kind must be 'project'.
- Two options: (a) `canWrite(ctx)` + writeDoc in which you run the create_project project-row construction (key derivation mcp.js:630-650: letters from name, candidates 4/3/5 chars, `PRJ`/`PRJn` fallback, uniqueness against `used` set) and then instantiate the embedded task tree; (b) **recommended**: call the same helpers — derive key with the exact algorithm above, then `instantiateTemplate(tmpl, uidFactory, today, keyFn)` project branch (templates.js:348-377) builds `{ project, tasks }` with `p.key = keyFn(name)` — pass a keyFn that wraps the derivation — then land both in ONE writeDoc: push project (+ `projOrder.unshift(p.id)` per mcp.js:676-679, required for the Projects page), push tasks with keys `<p.key>-<seq>` (landInstantiation does exactly this: `p.seq` seeds 200, first task key `<key>-201`, templates.js:410-420), one `logActivity(d, ctx, 'createdProject', null, {}, project.id)` (mcp.js:680).
- **Milestones:** template bodies cannot carry milestones (D-14) — the new project starts with `milestones: []`. TPL-03's "milestone payload" phrasing in REQUIREMENTS is satisfied by the template's *structure* payload (tasks/subtasks/offsets); do NOT invent a milestone mapping. If the phase checker objects, this is a REQUIREMENTS wording note, not a data gap.
- Labels on embedded tasks: none (D-14). The new tasks carry `labels: []`.
- Lead/members: mirror landInstantiation (`p.lead = me; p.members = [me]`) or create_project's `private && lead` members logic (mcp.js:667). Recommend landInstantiation's shape for parity, but pass through `private`/`start`/`due` overrides only if the schema decides to expose them — keep the schema minimal: `{ template: req, name?: override, key?: explicit prefix }`.

### 2. Saved views (VW-01..03)

**Table** [VERIFIED: server.js:681-689]:
```
create table if not exists saved_views (
  workspace_id text not null, user_id text not null, key text not null,
  name text not null, blob text not null, schema_version integer not null,
  primary key (workspace_id, user_id, key, name));
```
Two row kinds: the **live sentinel row** (`name = ''`, one per (ws,user,key)) and **named rows** (`name != ''`, only for keys in `NAMED_VIEW_KEYS = new Set(['tasks','mytasks'])`, server.js:2405-2410; cap 20, blob ≤ 2048 bytes, name ≤ 100 chars).

**Blob whitelist** [VERIFIED: server.js:2399 / src/core/savedViews.js:18]:
`const VIEW_BLOB_KEYS = ['filters', 'sort', 'group', 'hidden', 'colW', 'showDone'];`
Unknown keys intersect away silently on every read/write (sanitizeViewBlob). The transient free-text `q` and `_`-prefixed keys are never stored.

**Blob contents** (viewOf defaults, src/shell/view-engine.js:91-104): `filters` is an array of `{ f, op, v }` entries; `f ∈ { status, assignee, priority, due, project, labels, created, updated, title }` (view-engine.js:1-52 FIELD opts + matchF :96-121); `op ∈ {'is','not'}` (pushed at src/actions/actions.js:1496); `v` is an array of ids/sentinels (`'none'` for unassigned, `'overdue'|'today'|'week'|'later'|'nodate'` for due, member ids for assignee, **project ids** for project, label ids for labels, `'1'|'7'|'30'` for created/updated). `sort`/`group` are keys, `hidden` a column-id array, `colW` a map, `showDone` boolean.

**REST read path** (list/get): `viewsBody(wsId, userId, key)` server.js:7762-7810 — reads sentinel row, lenient-normalizes it (GET is non-idempotent: it writes back the sanitized blob, IN-03), then named rows for the two named keys. The MCP tools must NOT replicate the write-back (read-only tools; the lenient read is enough — parse + sanitizeViewBlob).

**list_views** (schema `{}`): query
`select key, name, blob, schema_version from saved_views where workspace_id = ? and user_id = ?` scoped to **`ctx.user.id`** (the API key owner — D-KEY-SCOPE: one key = one user on one workspace; the workspace boundary never loosens). Include both the sentinel rows (`name === ''` → label "live state") and named rows. Return `{ key, name, updatedAt? }`-style summaries (no blob) — blob rides run_view only.

**run_view** (D-126-1): schema `{ key: {t:'s',req:true}, name: {t:'s'} }`. Read the row (name default `''` → sentinel). Parse blob → `sanitizeViewBlob` → return `{ view: { key, name, blob }, describe: {...} }` where describe enumerates the supported keys verbatim: `filters` (with the field list from view-engine FIELD opts: status, assignee, priority, due, project, labels, created, updated, title), `sort`, `group`, `hidden`, `colW`, `showDone`. **No interpretation, no task resolution.**

**VW-03 redaction (the one blob mutation D-126-1 sanctions):** walk `blob.filters` and for every entry with `f === 'project'`, intersect `entry.v` against `await readableProjectIds(ctx, doc)` (mcp.js:296-303 — the admin/owner exemption at :276 `if ((ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin) return true;` applies, i.e. admins see everything). Out-of-visibility project ids are removed from the `v` arrays (and an emptied filter entry either dropped or kept with `v: []` — matchF treats empty `v` as pass-through, view-engine.js:97, so dropping the entry is cleaner and honest). Also check `group === 'project'`: that's a grouping choice, not a leak — no redaction needed. `sort`, `hidden`, `colW` carry no project references. Do NOT redact label ids or assignee ids (label ids are workspace vocabulary, assignee ids are member ids the roster already exposes — but note assignee ids of members the key owner can't see via private projects are still just member ids; roster is workspace-wide, so leaving them is consistent with list_members behavior).

**Trap:** `key` here is the view table key (`tasks`/`mytasks`), NOT a project key — validate against the known key families (tasks, mytasks + whatever project-scoped keys the UI uses; NAMED_VIEW_KEYS restricts named rows to tasks/mytasks, server.js:2405-2410 — a `name` argument on any other key family must be refused, mirroring the PUT rejection).

### 3. Labels (LBL-01..03) — D-126-3 lazy materialization

**Constant** [VERIFIED: mcp.js:65-85]: `MCP_LABELS` = 20 entries: `'design','frontend','backend','research','content','bug','qa','growth','assessment','preparation','migration','validation','identity','email','licensing','network','security','backup','documentation','vendor'` (mirrors src/core/constants.js LABELS ids).

**Current validation:** there is NONE. `create_task`/`update_task`/`create_tasks` accept `labels: { t:'arr', maxLen:10, itemMax:40 }` and store the strings verbatim (mcp.js:1331/1361, 1369-1371, 1880) — no catalog check today. `list_labels` (mcp.js:1303-1317) reads only the constant and counts task usage into `counts[l]` + `other` for unknown ids. **A created custom label will land in `other` until list_labels is extended (part of this phase).**

**doc.data accepts new keys — confirmed** [VERIFIED: src/core/store.js:296-301]: `applyDoc` does `if (doc.data) S.data = doc.data;` then re-arrays known keys (`recentSearches`, `savedViews`, `templates`) — unknown keys pass through untouched to `S.data`, so a `doc.data.labels` array hydrates into the client harmlessly. Also, writeDoc round-trips the whole parsed doc (JSON.parse → edit → JSON.stringify), so any new `doc.data.*` key survives writes.

**Design (D-126-3):**
- Reader helper (place near MCP_LABELS in mcp.js):
  ```js
  const labelsCatalog = doc => (Array.isArray(doc?.data?.labels) && doc.data.labels.length ? doc.data.labels : MCP_LABELS);
  ```
  …but note the dual-shape contract precisely: table present → table (even if it's a copy of the constant + delta); absent → constant. Decide the table row shape: simplest honest shape is an array of **strings** (label ids) — matching what `t.labels[]` stores — or objects `{ id, name, color }`. **Open item for planner**: the UI constants.js LABELS carries `{id, name, c}` objects; if the goal is eventual UI-editable labels, prefer `doc.data.labels = [{ id, name, color? }]`-shaped objects, with `labelsCatalog` mapping both shapes. Recommended: objects, so `update_label` has a name/color to change; the constant fallback maps `MCP_LABELS.map(id => ({ id, name: id }))` or re-uses constants.js LABELS (import into mcp.js? mcp.js currently hand-mirrors constants — keep the existing hand-mirror discipline and shape the fallback as `{ id, name: id }`).
- **create_label** (admin gate per D-126-6): schema `{ id: {t:'s',req:true,max:40}, name?, color? }`. Inside writeDoc: if `d.data.labels` absent → materialize it as the constant fallback (copy) + push the new label; if present → push. Uniqueness check against the effective catalog. **No logActivity** unless the planner wants one — labels are vocabulary, not activity; recommend no entry (avoid inventing verbs; D-126-4's zero-verb posture extends here naturally — but note this is a labels decision, not a pinned one; LBL's data-a/data-v mover is voided per CONTEXT non-goals, so no pin move).
- **update_label** (admin gate): schema `{ id: {t:'s',req:true}, name?, color?, newId? }`. **Rename re-point:** if `newId` (or the rename changes the id), inside the SAME writeDoc: rewrite every `t.labels[]` entry equal to the old id across `d.data.tasks` (each task's `labels` array, plus optionally subtasks — tasks only; subtasks don't carry labels per mcpStripMember's shape :362-395). Renaming id is optional; simplest contract: rename = change display name (id immutable) → **no re-point needed**. The REQUIREMENTS wording ("rename re-points task labels[] references") implies id-level rename support — implement `newId` re-point in the same tx to satisfy SC-3 literally.
- **list_labels extension:** switch `counts` seeding from `MCP_LABELS.map(l => [l,0])` to the catalog (`labelsCatalog(doc)`), keep `other`.
- **Not persisted anywhere else:** labels appear in view blob `filters[].v` (label ids) — a renamed label id leaves stale ids in saved view blobs. Note it; out of scope to re-point blobs (they're per-user UI state), but document it.

### 4. Notifications (NTF-01..03) — the traps

**Row contract** — client `notifyMembers` push [VERIFIED: src/core/store.js:455-465]:
```
{ id: uid('n'), to, type, by: n.by ?? null, task: n.task ?? null, project: n.project ?? null,
  snippet: n.snippet || '', status: n.status ?? null, at: now, read: false }
```
Server reminder shape (server.js:2901-2924) adds `key` (i18n machine key), `vars`, and duplicate `ts` (`ts` kept "only for existing test assertions"). **MCP-authored rows: omit `key`/`vars` (honest agent text in `snippet`), include `ts` only if a test asserts it — prefer the minimal client contract.**

**TRAP #1 — `to` is member_id space, not user_id.** [VERIFIED] notifyMembers filters `d.members.some(m => m.id === to)` (store.js:449) and `myNotifs` matches `n.to === D().me` (store.js:444-445) — `D().me` is the doc member id. list_notifications resolves names via `members.find(m => m.id === n.to)` (mcp.js:1660-1662), where roster `id` = `r.member_id || prof.id` (mcp.js:432-440). Server reminders set `to: assigneeId` — assignees are member ids. **mark_notification_read must compare `n.to === ctx.membership.member_id`** (ctx.membership comes from the memberships row, mcp.js:135), NEVER `ctx.user.id`. When `membership.member_id` is null (legacy rows), refuse mutation (same posture as canReadProject's `if (!mid) return false`, mcp.js:280).

**mark_notification_read** (self-scope): schema `{ id: {t:'s',req:true} }`. writeDoc: find `d.data.notifs` row by id; refuse with the SAME generic "not found" error whether it's absent or addressed to someone else (do not leak existence of another recipient's row: `if (!n || n.to !== ctx.membership.member_id) throw toolError('Notification not found: ...')`). Set `n.read = true`, `n.readAt`? — no, don't invent fields; the contract has only `read`. No logActivity (D-126-4).

**send_notification**: schema `{ to: {t:'s',req:true}, type: {t:'enum',values:[...]}, task?, project?, snippet: {t:'s',req:true,max:500} }`. `type` enum: restrict to a small honest set — suggest `['note']` plus optionally the existing machine types (`mention`, `assign`, … as list_notifications describes: "mentions, assignments, moves" — grep the exact type strings used by notifyMembers callers before locking the enum; if uncertain, allow any short string ≤ 40 but document). Resolution: `resolveMembership(ctx, a.to)` (mcp.js:349-370) → requires a live memberships row → **dead-user refusal for free** (a stripped member has no row; resolveMembership throws `Unknown member`). Build row: `by = ctx.membership.member_id` (honest attribution — the recipient sees the key owner's member id, resolved to a name via roster), `to = resolved.member_id`, dedup/refresh: **follow notifyMembers' in-place refresh rule** [VERIFIED: store.js:450-454] — if an unread row with same `(to, type, task, by)` exists, refresh `snippet` + `at` in place instead of pushing a duplicate (owner ruling post-61 UAT). Also honor the self-skip (`if (!to || to === n.by) continue`, store.js:449) — sending to yourself is refused or no-ops; recommend a toolError ('cannot notify yourself'). No logActivity (D-126-4).

**Email/push fan-out side effect — NONE for MCP writes.** [VERIFIED] The email/webhook fan-out diffs `newNotifs` only inside the **doc-PUT route** transaction (server.js:12519-12558: `queueNotifEmails` + `enqueueWebhookDeliveries`); the reminder path fans out at server.js:2957. mcp.js's writeDoc (mcp.js:209-255) runs NO queueNotifEmails and NO enqueueWebhookDeliveries. Consequence: an MCP `send_notification` row appears in the recipient's inbox on next doc fetch but never emails/pushes/webhooks. **This is the correct honest behavior (no suppression code needed), but it must be stated in the tool description** ("delivered in-app only; no email/push") so agents don't promise email delivery. Also matches the live-membership requirement: no dead rows, no orphan emails.

### 5. Prefs (PREF-01) — D-126-2

**DEFAULT_PREFS** [VERIFIED: src/core/store.js:10-20]:
```
{ theme:'system', accent:'indigo', side:'comfortable', density:'comfortable', weekStart:1,
  dateFmt:'MMM d', tz:'(GMT-07:00) Pacific Time', motion:'system', home:'home',
  openTasks:'drawer', name:'Tanjim Islam', title:'Head of Product' }
```
Hydration: `S.prefs = Object.assign({}, DEFAULT_PREFS, saved?.prefs)` (store.js:23) — client-side. Server doc prefs: workspace-doc-shaped (`doc.prefs`), with `permCreate` and `defaultPrivate` manager-gated on the write path (server.js:2298-2318). Notification prefs are NOT here — they live in the per-user `user_notif_prefs` table (server.js:1550-1554) and are out of scope (PREF-01 is about the key owner's effective prefs; D-126-2 defines the response).

**Confirmed: prefs are workspace-global** (`doc.prefs` on the doc, shared by all members; per-user overrides are client localStorage by Phase 57/34 design). So `get_prefs` honestly returns:
```
{ prefs: { ...DEFAULT_PREFS, ...doc.prefs }, scope: 'workspace', note: 'per-user overrides live client-side; these are the workspace-effective values' }
```
Include the manager-gated keys (`permCreate`, `defaultPrivate`) when present on doc.prefs — they are the actionable agent-relevant ones (whether the key's owner may create projects / default visibility). Read-only, no schema args.

### 6. Registry integration (D-126-5)

- All 10 entries go into the `TOOLS` object literal (starts mcp.js:545 `list_projects`, closes just before `toolDefs()` at mcp.js:1899). Recommend insertion grouped: view tools near list_notifications, label tools next to list_labels (mcp.js:1303), template tools near create_task, notif tools next to list_notifications (mcp.js:1651), get_prefs near update_workspace.
- Schema mini-form (D-12) [VERIFIED: mcp.js:1889-1935 `validateArgs`]: `s`=string, `n`=integer, `enum:{values}`, `arr`, `b`=boolean, `objs` (create_tasks precedent mcp.js:1806), `req`, `max`, `re`, `nullable`, `def`. Unknown argument keys are rejected (`Unknown argument "..."`) — mirror this by NOT inventing new rule types.
- `toolDefs()` (mcp.js:1900-1905) auto-lists every TOOLS key — no separate registration. Write tools get the `(Requires a read+write API key.)` suffix automatically via `tool.write = true`.
- **Tool-count surface:** test/mcp.test.mjs:156-~180 asserts `tools/list` names with `assert.deepEqual(names, [...])` — a full alphabetical list. **The list MUST be updated in the same commit** (10 new names inserted alphabetically). There is also a read-only key path test at :296 that calls tools/list — unaffected.
- `whoami` ctx fields [VERIFIED: mcp.js:575-583]: `ctx.user.{id,name,email}`, `ctx.membership.role`, `ctx.scope`, `ctx.key.prefix`, `ctx.key.expires_at` — all available to the new tools' run(ctx) (notably `ctx.membership.member_id` for the notif self-scope and honest `by`).
- `canWrite` [VERIFIED: mcp.js:1980-1983]: scope==='write' AND role ≥ member.

### 7. Test plan

**Seeding pattern** [VERIFIED: test/mcp.test.mjs:1-105+]: `startServer`/`withDb` from ./helpers/server.mjs → `signup` owner → create workspace → seed doc via REST (doc.data.projects seeded at :105 with a real `p1` TEST project) → `POST /api/keys` for a `psk_live_` write key → `handshake(key)` (initialize + notifications/initialized, :72-84) → `callTool(key, name, args, sid)` (:86-100) parses `result.content[0].text` JSON. Second member precedent: signup → invite → accept via the REST invite path (:848-858), roster id in member_id space.

**Fixtures to add:**
1. **Cross-user views:** second user (invite/accept path) + their own API key + a saved_views row inserted for the second user (direct `db.run('insert into saved_views ...')` through withDb) → `list_views` for the key owner must NOT include it; `run_view` by id must refuse.
2. **Private project leakage:** add a private project p2 the key owner is not a member of; save a view whose `filters` include `{f:'project', op:'is', v:['p2','p1']}` → `run_view` blob must carry `v:['p1']` (or the entry dropped) and never `p2`. Admin/owner key variant proves the exemption.
3. **Dual-shape labels:** (a) unmigrated workspace → `list_labels` returns the 20 constant ids; (b) after `create_label` → `doc.data.labels` = 20 + 1, reads still resolve; (c) `update_label` with newId re-points a task's `labels:['backend']` → `['backend2']` in the same tx (verify via get_task).
4. **Gate matrix:** member-role key + read-scope key both refused on `create_label`/`update_label` (copy the scope-refusal assertion shape used for other write tools).
5. **Cross-recipient notif:** second member with a doc member id; key owner calls `mark_notification_read` on a row addressed to the second member → refused with the generic error; own row → `read:true`. `send_notification` to the second member → row visible via the second member's REST doc fetch (or list_notifications as owner shows `to`), `by` = owner member_id; dead-member `to` (stripped user) → refused; `to === self` → refused.
6. **Zero activity entries:** after notif tools run, `list_activity` length unchanged (D-126-4); `verbs 86` pin untouched (no new verb strings in the diff).
7. **Templates:** seed one task-kind + one project-kind template in doc.templates; `list_templates` shape; `create_task_from_template` → one task, one activity row verb `created`, subtasks carried with offset due dates; `create_project_from_template` → project with derived key prefix identical algorithm (name 'Kanban Test' → 'KANB'-class prefix), embedded tasks keyed `<key>-201+`, `projOrder` unshifted.

**Success criteria 1-5 → assertions:** SC-1 ↔ fixtures 7 (+ tx/activity count); SC-2 ↔ fixtures 1+2; SC-3 ↔ fixtures 3+4 (+ pin-reconciliation check); SC-4 ↔ fixture 5 (+ fan-out absence: no email outbox rows when MAILER disabled — trivially true, assert the row exists in doc only); SC-5 ↔ fixture 6 + get_prefs shape.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Template validation | second sanitizer | `normalizeTemplatesData` (already in writeDoc) | one validator, several call sites (T-66-02) |
| Task/project row building | fresh row constructors | `instantiateTemplate` + `landInstantiation` | byte-parity with UI path, offset-date math, key seq |
| Visibility | ad-hoc private checks | `canReadProject` / `readableProjectIds` | admin/owner exemption + team-link term parity |
| Membership resolution | SQL guesswork | `resolveMembership` | member_id + user_id dual resolution, dead-user refusal |
| Blob sanitization | new whitelist | `sanitizeViewBlob` semantics (replicate the 6-key intersect) | lenient-load contract |
| Args validation | new validator | existing mini-schema rule types | D-12, unknown-key rejection |

## Common Pitfalls

### Pitfall 1: `to`/`by` id space (member_id ≠ user_id)
**What:** notif rows address doc member ids; ctx.user.id is the users-table id.
**Avoid:** always `ctx.membership.member_id` for self-scope and `by`; `resolveMembership(...).member_id` for `to`. Refuse when `membership.member_id` is null.

### Pitfall 2: labels[] stored shape
**What:** task `labels` are plain string arrays of label ids (create_task stores `a.labels` verbatim, mcp.js:1361). A rename tool that assumes objects breaks.
**Avoid:** re-point by string equality; keep the catalog reader tolerant of both shapes if the table stores objects.

### Pitfall 3: email fan-out expectations
**What:** agents (and tests) may assume send_notification emails.
**Avoid:** document in-tool that delivery is in-app only; fan-out exists only on the doc-PUT route (server.js:12519-12558), not on MCP writeDoc.

### Pitfall 4: view blob project redaction being forgotten on named rows
**What:** redaction must apply to sentinel AND named rows, per-row at read time (visibility can change after the view was saved).
**Avoid:** compute `readableProjectIds` per run_view call, never cache.

### Pitfall 5: tools/list deepEqual assertion
**What:** adding 10 tools without updating test/mcp.test.mjs:156+ breaks the suite.
**Avoid:** update the alphabetical list in the same plan task as registry insertion.

### Pitfall 6: template milestones expectation
**What:** TPL-03 wording mentions "milestone payload" but D-14 strips milestones from template bodies.
**Avoid:** new project gets `milestones: []`; don't synthesize milestones. Note in plan.

## Runtime State Inventory

Not a rename/migration phase — but the runtime-state question still has one real answer:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `saved_views` rows exist per user (SQLite/Postgres); `doc.data.labels` does NOT exist yet anywhere (lazy, D-126-3) | none — read-only access to existing rows; labels materialize on first write |
| Live service config | none — verified by grep (no saved_views/labels config outside server.js schema + routes) | none |
| OS-registered state | none | none |
| Secrets/env vars | none | none |
| Build artifacts | none | none |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node:test + helpers/server.mjs | tests | ✓ | repo suite | — |
| SQLite (test) + Postgres parity via db-adapter | saved_views read | ✓ | existing | — |

No new external dependencies. **Step 2.6: no missing dependencies.**

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `doc.data.labels` row shape chosen as objects `{id,name,color?}` (vs bare strings) — planner decision | Labels | list_labels output shape churn; trivial to reshape before first ship |
| A2 | `send_notification` `type` enum values — exact machine types used by notifyMembers callers not exhaustively grepped; recommend `['note']` or a verified small set at plan time | Notifications | over/under-restrictive enum; harmless |
| A3 | `landInstantiation` reuse for MCP (its `by`/`actId` opts fit ctx) — its activity row uses `me` = member_id passed in opts; exact verb strings match ('created'/'createdProject') | Templates | divergence from UI path; cosmetic |
| A4 | View `key` families beyond tasks/mytasks (project-scoped live rows) — NAMED_VIEW_KEYS restricts named rows; sentinel rows may exist for any key the UI writes | Views | run_view accepts a key with no row → honest empty blob; acceptable |

## Open Questions (for planner)

1. **Label catalog row shape** (A1): bare strings vs `{id,name,color}` objects. Objects recommended (update_label has something to change); must be fixed before create_label ships.
2. **send_notification `type` enum** (A2): grep notifyMembers call sites for the exact type strings and either restrict to them + 'note' or free-string.
3. **create_project_from_template schema surface:** expose `name`/`key`/`private` overrides or template-only? Minimal recommended: `template` (req) + optional `name` + optional `key`.
4. **Due-date anchoring for create_task_from_template:** template carries only subtask `dueOffsetDays`; expose a `due` override arg (recommended) so offset dates anchor to the provided due rather than today.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (2832-baseline suite) |
| Config file | none needed — test/mcp.test.mjs conventions |
| Quick run command | `node --test test/mcp.test.mjs --test-concurrency=2` |
| Full suite command | repo baseline `--test-concurrency=2` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TPL-01..03 | template list/instantiate | integration (JSON-RPC) | `node --test test/mcp.test.mjs` | ❌ Wave 0 (extend existing file) |
| VW-01..03 | per-user views + redaction | integration | same | ❌ Wave 0 |
| LBL-01..03 | admin gate, dual-shape, re-point | integration | same | ❌ Wave 0 |
| NTF-01..03 | self-scope, live membership, no activity | integration | same | ❌ Wave 0 |
| PREF-01 | prefs read shape | integration | same | ❌ Wave 0 |

### Sampling Rate
- Per task commit: `node --test test/mcp.test.mjs --test-concurrency=2`
- Per wave merge: full suite green
- Phase gate: full suite green before /gsd-verify-work

### Wave 0 Gaps
- [ ] Extend `test/mcp.test.mjs` — the 10 tool names in the tools/list deepEqual (:156+) — REQUIRED before any tool lands
- [ ] Fixtures: second user + second key, private project, saved_views rows, seeded templates, doc member ids for notifs

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V4 Access Control | yes | canWrite / ROLE_RANK admin gate / self-scope notif / per-user view rows |
| V5 Input Validation | yes | hand-rolled mini-schema (unknown-key rejection), max/re bounds |
| V1 Authorization boundary | yes | key ⊂ user-rights model; workspace never loosens |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Cross-user view read | Information Disclosure | `where user_id = ctx.user.id`; cross-user fixture |
| Private project leak via view blob | Information Disclosure | readableProjectIds re-check on filters[].v |
| Notif spoofing (fake sender) | Spoofing | `by` forced to ctx.membership.member_id, never from args |
| Notif tampering across recipients | Tampering | self-scope equality check, generic not-found error |
| Dead-member notify | Elevation | resolveMembership requires live memberships row |

## Sources

### Primary (HIGH confidence — all read this session)
- mcp.js: lines 30-90 (imports, MCP_LABELS), 200-255 (writeDoc), 260-420 (visibility/resolve), 420-500 (roster/logActivity), 545-600 (registry start, whoami), 620-680 (create_project), 757-780 (add_milestone), 1225-1280 (update_workspace gate), 1303-1320 (list_labels), 1320-1480 (create_task/update_task), 1651-1680 (list_notifications), 1800-1900 (create_tasks, toolDefs), 1900-1935 (validateArgs), 1980-1983 (canWrite)
- server.js: 681-689 (saved_views), 2390-2414 (VIEW_BLOB_KEYS/sanitize), 2890-2960 (reminder shape), 5150-5160 (migrateUserViews order), 7755-7810 (viewsBody), 12515-12558 (email/webhook fan-out, doc-PUT only)
- src/core/templates.js: 1-200 (shape/funnel), 342-440 (instantiateTemplate/landInstantiation)
- src/core/store.js: 10-23 (DEFAULT_PREFS), 296-301 (doc.data pass-through), 443-466 (notifyMembers)
- src/core/savedViews.js: 13-32 (VIEW_BLOB_KEYS/sanitizeViewBlob)
- src/shell/view-engine.js: 1-130 (FIELD opts, viewOf defaults, matchF)
- src/actions/templates.js: 24-45 (saveTemplate)
- test/mcp.test.mjs: 1-105 (harness), 156+ (tools/list assertion), 848-858 (second-member fixture)

### Secondary
- REQUIREMENTS.md § v3.15; ROADMAP.md § Phase 126; CONTEXT.md (D-126-1..6)

## Metadata

**Confidence breakdown:** Standard stack HIGH (all in-repo, read directly) · Architecture HIGH (patterns copied from existing tools) · Pitfalls HIGH (id-space and fan-out verified at source)

**Research date:** 2026-11-30 · **Valid until:** 2026-12-30 (stable in-repo domain)
