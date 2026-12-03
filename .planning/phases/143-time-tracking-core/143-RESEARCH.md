# Phase 143: Time Tracking — Core - Research

**Researched:** 2026-12-03
**Domain:** Server-persisted per-task minute logging inside a whole-document-PUT SPA (embedded-array storage, subtree rollup, popover UI, project tab, xlsx export)
**Confidence:** HIGH (all claims verified against the live codebase this session; file:line given for every anchor)

## Summary

Projects Studio has **no per-route task API** for content: tasks, comments, files, activity, subtasks — everything rides **one whole-document PUT** (`PUT /api/workspaces/:slug`, server.js:12631) that runs `mergeClientDoc` (server.js:2039) with per-list normalize passes and per-item permission gates. There are **dedicated routes only** for non-doc things (auth, members, webhooks, export, backups). Time entries therefore have two viable homes, and the codebase has already answered this: **embedded arrays on the task doc** (`subtasks[]`, `assignees[]`) with a **normalize-in-place whitelist pass** in `mergeClientDoc` + `docForClient`, plus a **shared DOM-free helper module** (`src/core/subtree.js`, zero imports, consumed by BOTH the server funnel and the client bundle). `timeEntries` should ride exactly this pattern — no migration (docs are stored whole in db-adapter SQLite/Postgres), and no new npm dependency.

The load-bearing artifact D-07 demands — ONE "effective minutes" definition — has a **ready-made home**: `src/core/subtree.js` already hosts the "never double-count" precedent (`rollupProgress` :266, `leafEntries` :255, both consumed by drawer :52, board kcard :16-17, store.taskProg). `effectiveMinutes(t)` belongs beside them. Double-count discipline is structurally simple here: subtasks are a **flat per-task array** (`parentId` resolves inside the same task's array, max depth 5, subtree.js:11-15), so each time entry belongs to exactly one node and the safe rollup is **own entries + all entries across the flat `subtasks[]` array** — summing per-node "subtree totals" naively is the only way to double-count, and the helper prevents it by construction.

The main surprise finding: **D-16's "workspace timezone" does not exist as a mechanism**. The shared workspace-tz model was deliberately deleted in Phase 44 (server.js:2815 comment: "the shared workspace-tz model (first-membership lookup) is deleted; per-member resolution through the resolveTz funnel (tz.js) is the only semantics"). Members each carry their own `tz` (server.js:4817-4822 — a member may write exactly their OWN tz). "Today" must resolve per-actor via `localParts(actorTz, now).date` (tz.js:45), with `resolveTz('')` → `Europe/Paris` fallback (tz.js:38). The planner should either reinterpret D-16 as "the logging member's tz" or confirm with the user — see Open Questions.

**Primary recommendation:** Embed `timeEntries: [{ id, memberId, minutes, date, note, created, updated }]` on task and subtask objects; add a `normalizeTimeEntriesData` whitelist pass + per-entry ownership/validation gate inside `mergeClientDoc` (mirroring the subtasks sink at server.js:2071-2099); put `effectiveMinutes()` in `src/core/subtree.js` and `fmtMinutes()` in `src/core/i18n.js` beside `fmtEstimate`; UI via new `prop()` row + `dsec` in drawer.js, a `logtime` case in popovers.js, a `time` column in `TCOLS`, a chip in `kcard`/`miniRow`, and a `time` entry in `ptabs()`. Zero new packages; xlsx export as a sibling route of the Phase 54 export funnel (server.js:13168-13242) reusing `buildWorkbook` from `export/xlsx.js`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
(Condensed — CONTEXT.md 143 is authoritative; D-01..D-21 all apply verbatim.)
- D-01/D-02: member+ logs; members edit/delete ONLY own entries; admin+ edits anyone's; every change writes activity; viewers read-only.
- D-03/D-04/D-05: logging ONLY in the task drawer via one popover (presets 15m/30m/1h/2h + custom minutes + optional workspace-tz-today date + optional note); subtask rows get the same affordance.
- D-06/D-07/D-11: table column shows subtree-inclusive minutes; drawer shows own entries + "Total incl. subtasks" via the SHARED effective-minutes helper; ONE shared duration formatter ("1h 30m" / "45m" / "2h").
- D-08/D-09/D-10: Time reporting is a PROJECT TAB (entries list + per-member + per-label/status rollups + date-range filter); per-project xlsx export via the existing `@office-kit/xlsx` server export path.
- D-12/D-13: activity entries on log/edit/delete, NO notifications, nothing in the digest.
- D-14: server-enforced validation — minutes integer >0 and ≤1440; date today-or-earlier; note ≤500 chars; light client pre-checks only (Phase 102 D-08 precedent).
- D-15: logging allowed on any status including done; archived project refuses via existing archived semantics.
- D-16: "today" resolves via tz.js (see Open Questions — the tz model is per-member, not per-workspace).
- D-17/D-18: edit reopens the popover pre-filled; delete is a two-click staged inline confirm (honest copy, no modal, no undo toast).
- D-19/D-20: faint chip on board cards + list rows only when subtree minutes > 0; chip opens drawer focused on the time section.
- D-21: full i18n inventory ×5 locales (en/fr/es/de/nl) same-commit + a11y keys.

### the agent's Discretion
- Exact `timeEntries` field naming / id minting (subtasks normalize pattern).
- Popover/drawer markup details (`prop()` / pill-button house patterns).
- Time tab page structure (project-tab conventions).
- Refusal key names (reuse existing keys where they fit).
- Where the shared effective-minutes helper lives (one definition, wherever it lands).

### Deferred Ideas (OUT OF SCOPE)
- Workspace-level Time page; dashboard widgets; iCal feed; start/stop timer (SEED-261203-7kp); MCP time tools (SEED-261203-09i). Do not plan any of these.
</user_constraints>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Entry storage + validation + ownership gate | Server (`mergeClientDoc` funnel) | — | House doctrine: server is the funnel of record; client gating is cosmetic (Phase 102 D-08/D-09) |
| Subtree rollup definition | Shared DOM-free module (`src/core/subtree.js`) | — | Already imported by server funnel AND client (65-01 pattern); one definition by construction |
| Duration formatting | Shared client util (`src/core/i18n.js`) | server export (own copy or import) | `fmtEstimate` precedent; server export writes its own xlsx strings |
| Log-time popover + drawer section | Client (drawer.js / popovers.js) | server (persist via doc PUT) | All logging UI is drawer-resident (D-03) |
| Table column / card chips | Client (table.js / board.js / task-list.js) | — | Display-only rollups from doc data |
| Project Time tab | Client (project.js ptabs + views/project-overview.js) | — | Matches activity/files tabs: computed client-side from the hydrated doc |
| xlsx export | Server (route + `export/xlsx.js`) | client (download trigger) | Binary generation is server-only (Phase 54 funnel) |
| Activity verbs | Client (`logAct`) persisted via doc | server mergeList | Activity rides `data.activity` in the doc (server.js:2310); verbs classified in task-list.js |

## Standard Stack

### Core — NO new packages
| Item | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| (none) | — | Everything needed exists in-repo | Subtasks pattern + `@office-kit/xlsx` already in place |

`@office-kit/xlsx` is already a dependency (package.json) and is consumed server-side at server.js:98 (`import { buildWorkbook } from './export/xlsx.js'`). **Do not add any npm package this phase.** The package-legitimacy gate therefore has nothing new to check — the only external touch is the already-shipped xlsx writer.

## Architecture Patterns

### System data flow

```
Member opens drawer → Log time pill → popover (presets/custom/date/note)
  → A.* action writes entry into task.timeEntries (client state)
  → activity row unshifted via logAct (store.js:513)
  → doc PUT /api/workspaces/:slug (whole doc, revision-checked)
       mergeClientDoc:
         normalizeTimeEntriesData  (whitelist + junk drop, in place)
         ownership gate (D-01: own-only, admin+ anyone) → hold/throw keyed refusal
         validation (minutes 1..1440, date ≤ actor-tz today, note ≤500) → drop/throw
       → stored; next GET serves entries to every surface
Read surfaces (table column, drawer total, card chip, Time tab)
  → ALL read effectiveMinutes(t) from src/core/subtree.js
Export → POST .../time-export → server builds filtered entry model → buildWorkbook → binary response
```

### Pattern 1 — Embedded-array normalize pass (THE storage pattern)
**Source:** server.js:1626-1644 (`normalizeTaskAssignees`), server.js:2092-2099 (`normalizeSubtasksData` call), and the in-place-mutation warning at src/core/subtree.js:277-291.

Tasks are stored as whole objects; `mergeList` (server.js:2005) merges them by id with **no per-field whitelist on task rows** — so a client PUT carrying `timeEntries` persists as-is unless the funnel normalizes it. Add a pass run in BOTH directions, mirroring the subtasks sink:

```js
// server.js, called like normalizeSubtasksData(next.data, uid) at :2099
function normalizeTimeEntriesData(data, uidFactory, todayFn) {
  if (!data || !Array.isArray(data.tasks)) return;
  for (const t of data.tasks) {
    if (!t || typeof t !== 'object') continue;
    normalizeNodeEntries(t, uidFactory, todayFn);
    if (Array.isArray(t.subtasks)) for (const s of t.subtasks) {
      if (s && typeof s === 'object') normalizeNodeEntries(s, uidFactory, todayFn);
    }
  }
}
```

Entry shape (discretion D-shape, following the subtasks `{id, parentId, position, title, done}` minimalism):

```js
{ id: 'a1b2c3', memberId: 'u…', minutes: 90, date: '2026-12-03', note: 'pairing', created: 1701…, updated: 1701… }
```

Rules for the normalize (all from the subtasks/assignees precedents):
- non-object entries spliced; junk minutes/date/note dropped or entry dropped wholesale (whitelist sink — unknown fields never survive, D-04 discipline);
- missing id → `uidFactory()` (server passes its `uid()`; subtask precedent subtree.js:298);
- `memberId` outside the doc roster → drop (out-of-scope strip, assignees precedent server.js:1634);
- **mutate in place, never map to fresh objects** — the whitelist trap: a task pass that rebuilds subtask objects silently strips unknown fields (subtree.js:277-291 documents this exact failure for the subtask heal).

Read side: run the same pass in `normalizeDoc`/`docForClient` (where `normalizeAssigneesData` :1601 and `normalizeSubtasksData` :1604 already run) so a stored doc that slipped past the write gate heals on read, never fails one (65-01 read-path asymmetry, server.js:1602-1611).

### Pattern 2 — Per-entry ownership gate (D-01) inside mergeClientDoc
**Source:** the per-item held-byte-identical sets (`permDeniedTasks` server.js:2136-2178) and the keyed throw precedent (`assigneeOutOfScope` server.js:2399-2403).

After normalization and before the merge, diff stored vs incoming per node: any entry whose `memberId !== actor member_id` that changed (added/edited/deleted) is refused when `ROLE_RANK[role] < ROLE_RANK.admin` (ROLE_RANK: viewer 1, member 2, admin 3, owner 4 — server.js:394). Two refusal shapes available:
- **throw keyed** (`err.code = 'timeEntryForbidden'`) — whole-PUT 400; acceptable because the log action touches one task, but it fails sibling concurrent edits in the same PUT;
- **hold byte-identical** (re-insert the stored node's array, log a refusal) — matches the Pitfall-1 doctrine at server.js:2131-2135 ("never a whole-PUT 403").

Recommendation: **hold byte-identical + refusal log line**, consistent with the 53-01 content-write gates. New/changed OWN entries that fail validation (minutes out of range, future date, note > 500) throw keyed 400 like `validateSubtree` does (server.js:2090-2096) — these are actor-authored payloads, not concurrent-edit collisions.

Viewer write protection is **automatic**: the doc PUT route is `requireWorkspace(req, res, wsMatch[1], 'member')` (server.js:12632) — viewers can never PUT the doc at all. UI affordances still need hiding (house pattern: client gating cosmetic, server authority).

### Pattern 3 — Shared subtree rollup (THE load-bearing artifact)
**Source:** src/core/subtree.js — zero-import discipline (:1-16), `leafEntries` :255, `rollupProgress` :266 (the SUB-03 "never double-count" definition), consumed by store.taskProg, drawer.js:9/52, board.js:16.

Because `subtasks[]` is FLAT per task (all descendants at any depth are entries of the one array, subtree.js:11-15), the subtree-inclusive rollup is simply:

```js
// src/core/subtree.js — add:
export function ownMinutes(node) {
  return (Array.isArray(node?.timeEntries) ? node.timeEntries : [])
    .reduce((a, e) => a + (Number.isFinite(e?.minutes) ? e.minutes : 0), 0);
}
/* The ONE effective-minutes definition (D-07): a node's own entries plus every
   entry on every subtask in the flat array. Each entry belongs to exactly one
   node, so no leaf/parent distinction is needed — summing THIS way cannot
   double-count; summing per-node subtree totals would. */
export function effectiveMinutes(node) {
  return ownMinutes(node)
    + (Array.isArray(node?.subtasks) ? node.subtasks : []).reduce((a, s) => a + ownMinutes(s), 0);
}
```

Note the deliberate contrast with `rollupProgress`: progress sums LEAVES only (a parent's done state implies its leaves'); minutes have no implication structure, so **all** entries count. Document this asymmetry in the helper's doc block so a future refactor doesn't "fix" one into the other. Server-side consumers (future MCP, export) import the same module — server.js already imports from subtree.js for the subtask funnel (comment at server.js:1655-1657: "Mutates in place via the shared DOM-free module").

### Pattern 4 — Duration formatter beside fmtEstimate
**Source:** `fmtEstimate` is exported from src/core/i18n.js (imported in table.js:3, drawer.js:6, popovers.js:8). Add:

```js
export const fmtMinutes = m => {
  if (!m || m <= 0) return '0m';
  const h = Math.floor(m / 60), r = m % 60;
  return (h ? `${h}h` : '') + (r ? (h ? ' ' : '') + `${r}m` : '');
}; // → "1h 30m" | "45m" | "2h"  (D-11)
```

(Exact key text for the "m"/"h" units can read catalogue keys `unit.minutes.short` if the house prefers; estimator precedent renders "2d" strings via `estimate.*` keys — planner discretion.)

### Pattern 5 — Log popover copying the deps popover
**Source:** src/overlays/popovers.js — `openPop` :46, type dispatch :140, deps case :189-193, RECUR vocabulary :39-45 (stored values + catalogue keys, "same treatment as the statuses"). The date popover (case 'date') supplies the date-strip/calendar pattern for the optional date; the estimate popover (:185-ish) supplies the numeric-input pattern.

Add `case 'logtime':` rendering: preset buttons `[15, 30, 60, 120]` (constant array like RECUR with keys `popover.time.preset.*`), custom minutes `<input type="number" min="1" max="1440">` (light pre-check D-14), date strip defaulting to today (see tz note below), optional note input (maxlength 500). Submit emits one action that writes the entry + `logAct` verb and closes the popover. Edit (D-17) reopens the same popover with `S.ui.pop.entryId` set; submit updates in place.

### Pattern 6 — Drawer integration
**Source:** src/overlays/drawer.js — `prop()` helper :56, the `kv` field grid :93-104 (deps row :103 is the pill-button-with-chips model), sections (`dsec`) :106-129, drawer comments/activity tabs :131-154.

- Add a `prop('timer'…)` field row **"Log time"** next to the estimate row (icon: existing `timer`; the estimate row :102 shows the pill-with-icon pattern) — pill shows `fmtMinutes(effectiveMinutes(t))` and opens `data-a="pop" data-pop="logtime"`.
- Add a `dsec` **Time** section (between Subtasks and Attachments, or after Attachments — planner discretion): header `h3` + total line (`tMsg('page.time.total', { total: fmtMinutes(effectiveMinutes(t)) })`), then the own-entries list (each row: minutes formatted, date, note, member avatar if admin viewing others', edit + staged-delete buttons).
- D-20 focus: board/list chip sets a drawer state (`S.ui.drawerSection = 'time'` or a hash fragment) so the drawer scrolls/opens on that section. Follow the `u.subOpen` state pattern (:72).
- Subtask affordance: the drawer checklist renders via `treeChecklist` (src/features/subtasks.js, lazy-loaded drawer.js:21); the subtask DETAIL view is src/features/subtask-detail.js. Both need a small log affordance per D-05 — read these files during planning; the drawer section itself only covers the top-level task.

### Pattern 7 — Table column + card chips
**Source:** src/views/table.js — `TCOLS` :12-25 (declarative, `[id, catalogueKey, width]`), `tcell` switch :26-65 (deps case :54 is the click-opens-entity model), visible-columns popover reads TCOLS (:72; popovers.js imports TCOLS :20).

- `TCOLS.push(['time', 'page.columns.time', 92])` and a `case 'time':` rendering `fmtMinutes(effectiveMinutes(t))` (or `—` at 0), `data-a="openTask"` with the time-focus hint.
- Board card: src/views/board.js `kcard` :11 — add to the `.meta` row (:29-33) a faint chip `${total > 0 ? `<span class="m faint" …>${ic('timer',12)}${fmtMinutes(total)}</span>` : ''}` (D-19: zero shows nothing), `data-a` opens drawer focused on time (D-20). The comments-count chip (:31) is the exact styling sibling.
- List row: src/components/task-list.js `miniRow` :301 — same conditional chip beside the due-date span (:313).

### Pattern 8 — Project Time tab
**Source:** src/pages/project.js — `ptabs()` :25-34 (labels read the catalogue at CALL time — a module-level translated array is a documented i18n bug, comment :21-24), tab dispatch :60-63, body functions in src/views/project-overview.js (`projOverview`, `projActivity` — client-side computed from `D()`).

- Add `['time', t('page.project.tab.time'), 'timer']` to `ptabs()`.
- Add a dispatch branch `else if (tab === 'time') body = projTime(p);` and implement `projTime` in src/views/project-overview.js (or a new src/views/project-time.js if it grows): iterate `tasksOf(p.id)` (+ their subtask arrays), collect entries within the date-range filter, render: entries list, per-member rollup, per-label and per-status rollups (D-09). Everything is available client-side from the hydrated doc — no new GET endpoint needed for the tab itself (matches the activity tab, project-overview.js:65).
- Viewers read this tab fine (doc GET serves to viewers; write refusal is PUT-level).

### Pattern 9 — xlsx export route (sibling of the Phase 54 funnel)
**Source:** server.js:13168-13242 — the whole export funnel is a marked block (`EXPORT-ROUTE-BEGIN/END`): requireWorkspace viewer → sameOrigin → body/format → docForClient (the ONLY raw-doc read) → 404 parity → `canManageProject` → generation → binary headers with `fileDisposition` + `nosniff` + `no-store` (:13229-13236). The writer map `EXPORT_FORMATS` (:13180-13184) is server-side and never request-chosen (T-54-04). `buildWorkbook` is async (:13183).

Recommended: a **new route** `POST /api/workspaces/:slug/projects/:id/time-export` (not a new format in the existing map — the existing route's model is task-export shaped via `buildExportModel` :13225). Clone the funnel verbatim; build the time model inline from the docForClient document: filtered entries (same date-range params the tab sends), columns key/task/date/member/minutes/label/status/note; `buildWorkbook` from export/xlsx.js; headers identical.

**Locale caveat [VERIFIED: server.js:13223]:** the export route resolves `const locale = ctx.user.locale === 'fr' ? 'fr' : 'en'` — the export translation channel supports en/fr ONLY. The UI i18n is ×5, but xlsx column headers via `tFor(locale, …)` will render en for es/de/nl users unless this route hardcodes a locale-neutral (English) header set or the locale negotiation is widened. Recommend English-neutral headers for export v1 and flag the decision.

### Pattern 10 — Activity verbs
**Source:** src/core/store.js:513 `logAct(verb, t, extra)` — unshifts `{ id: uid('a'), by, verb, task, project, at, extra }` into `D().activity`; persisted via the doc (server.js:2310 `mergeList` over `data.activity`). Verbs are machine camelCase keys whose display reads `act.verb.<verb>` (contract documented in test/activity-verbs.test.mjs:1-9 — "the writers store machine verbs — camelCase suffixes of their act.verb.* keys — and the render/filter layer classifies the STORED verb through one explicit table"). Render: `verbLabel` src/components/task-list.js:198, extras via `EXTRA_VARS`/`actExtraHtml` (:262-286).

Add verbs: `loggedTimeOn`, `editedTimeOn`, `removedTimeOn` with extras `{ kind: 'timeSet', value: fmtMinutes(n) }` (mirrors `act.extra.quoted` used by recurrence/completion verbs, actions.js:230). Add matching `act.verb.*` + `act.extra.timeSet` keys. D-12: call `logAct` only — **never** `notifyMembers` alongside (contrast actions.js:234 which pairs them). D-13: time verbs need no digest work — the digest reads notifications + due dates, not activity; verify the digest builder never scans `data.activity` (it doesn't — reminders/notifs are separate lists).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Subtree traversal / rollup | Custom DFS per surface | `effectiveMinutes` in subtree.js | One definition (D-07); the module is already shared server+client |
| Entry id minting | Ad-hoc ids | `uid()` server factory (normalize passes it, subtask precedent :298) | Collision-safe, consistent |
| Whole-row merge semantics | Custom conflict handling | `mergeList` + held-byte-identical sets (server.js:2005, :2136) | The funnel's existing concurrency discipline |
| xlsx generation | Any new writer | `buildWorkbook` (export/xlsx.js) | Already shipped, async-safe, headers funnel proven |
| Date "today" | Browser-local on server | `localParts(actorTz, now).date` (tz.js:45) | Per-member tz is the only semantics since Phase 44 |
| Permission rank checks | Ad-hoc role strings | `ROLE_RANK` (server.js:394) | Viewer/member/admin/owner, single source |
| Staged delete | New confirm modal | Inline staged state (see Pitfall 6) | D-18 forbids modals |

## Common Pitfalls

### Pitfall 1: Naive parent+children summing
**What goes wrong:** Summing each node's subtree total into a project/member rollup double-counts every entry under a parent.
**Why:** The rollup is subtree-inclusive by definition (D-06); composing inclusive totals compounds.
**How to avoid:** Every aggregate (Time tab per-member/per-label, project total) sums **raw entries** once — never sums `effectiveMinutes()` of multiple nodes. `effectiveMinutes` is for ONE node's display; aggregates iterate `node.timeEntries` + `subtasks[].timeEntries` flat. State this in the helper's doc block.
**Warning signs:** Per-member tab total > sum of individual member rows.

### Pitfall 2: The whitelist trap in normalize
**What goes wrong:** A normalize pass that rebuilds task/subtask objects (`map` to fresh objects) strips unknown fields from siblings — the exact failure documented at subtree.js:277-291 for the subtask heal.
**How to avoid:** Mutate in place; splice junk; never rebuild containing objects.
**Warning signs:** Fields vanishing from unrelated task fields after a save.

### Pitfall 3: "Workspace timezone" doesn't exist (D-16 reinterpretation)
**What goes wrong:** Planning against a shared workspace tz that was deleted in Phase 44 (server.js:2815-2817).
**How to avoid:** Resolve "today" from the **logging member's own `tz`** (doc member row; client: `me()?.tz`; server: look up the actor's member row in the stored doc), through `localParts()` (tz.js:45). Server fallback `resolveTz('')` → `Europe/Paris` (tz.js:28-38). Client date default should also use the member tz, not browser-local (`TODAY` in utils.js:114 is browser-local — do NOT reuse it for the entry date default when the member tz differs).
**Warning signs:** A user in UTC+8 logging at 23:30 local gets tomorrow's date, then the no-future rule refuses their own entry.

### Pitfall 4: Date string validation is lexically safe but shape-unsafe
**What goes wrong:** `'2026-13-40'` sorts fine but is not a date.
**How to avoid:** Validate `date` as `YYYY-MM-DD` (regex + `Number` part range check) in normalize; drop junk entries rather than throwing (read-side heal) but throw keyed on the actor's own authored payload (write-side).
**Warning signs:** `new Date('2026-13-40')` shenanigans in tests.

### Pitfall 5: Viewer gating leaks
**What goes wrong:** Hiding UI only via `isMemberAdmin`/role checks in one surface but not others; or assuming a dedicated route is needed for viewer protection.
**How to avoid:** Server authority is free (PUT requires `member` rank, server.js:12632). Client: gate the Log pill/edit/delete buttons on `me()` rank; leave chips/column/tab visible to viewers (D-02: viewers see rollups). Central client check: `isMemberAdmin()` (store.js:533) covers admin; plain "member+" is the default for any signed-in non-viewer — check how other member+ affordances gate (grep `role` in store.js during planning).
**Warning signs:** A viewer client PUT — it will 403 at requireWorkspace, but the UI shouldn't offer it.

### Pitfall 6: The two-click staged confirm has no shared primitive
**What goes wrong:** Searching for a reusable "two-click delete" component and finding none — comment delete is single-click (drawer.js:162), governance uses staged seg-state + confirm-phrase modals (src/pages/governance.js:119, :235, :424-426).
**How to avoid:** Build a tiny staged state (`S.ui.armDelete = { kind: 'timeEntry', id }` — first click arms with honest copy, second click commits, blur/timeout disarms), following the collapsedCols / staged-state idioms. No modal, no undo toast (D-18). Copy discipline: honest copy per Phase 102 D-09 precedent.
**Warning signs:** A modal appears → violates D-18.

### Pitfall 7: Export locale is en/fr only
**What goes wrong:** New xlsx header keys translated ×5 in locales but rendered en for es/de/nl users (server.js:13223 locale binary).
**How to avoid:** Locale-neutral English headers for export v1 (documented decision), or widen the route's locale pick — planner's call, flag in plan.

### Pitfall 8: Doc size / revision churn
**What goes wrong:** Many small entries bloat the doc; every log bumps the workspace revision and can collide with concurrent `workspaceChanged` refusals (server.js:12659-12662).
**How to avoid:** This is the existing cost model for ALL task edits (comments ride the same doc); nothing new. Note ≤500 chars (D-14) bounds per-entry size. No action beyond awareness.

### Pitfall 9: Server-side writes only — no client-only state
**What goes wrong:** Recurrence clone-on-complete (src/actions/actions.js:245-257) is the cautionary tale: client-side spawning with server-side gaps. Time entries must never exist only in client state.
**How to avoid:** The log action mutates doc state and goes through the standard save pipeline (same as every other drawer field). No local-only time store, no localStorage.

## Code Examples

### Effective minutes + formatter (the two shared units)
See Pattern 3 and Pattern 4 above — those ARE the code examples; both live in modules with existing equivalents to copy (`rollupProgress`, `fmtEstimate`).

### Ownership-gate sketch (server, inside mergeClientDoc after normalize)
```js
// diff stored vs incoming per node; actor = membership.member_id, rank = ROLE_RANK[role]
const timeDenied = new Set(); // node keys ('taskId' or 'taskId:subId') with foreign changes
for (const t of nextData.tasks || []) {
  for (const node of [t, ...(Array.isArray(t?.subtasks) ? t.subtasks : [])]) {
    if (!node?.id) continue;
    const prev = storedNodeById.get(node.id);
    const prevEntries = prev?.timeEntries || [];
    const nowEntries = node.timeEntries || [];
    const foreignChanged =
      prevEntries.some(pe => { const ne = nowEntries.find(e => e?.id === pe.id); return !ne || JSON.stringify(ne) !== JSON.stringify(pe); } && pe.memberId !== memberId) ||
      nowEntries.some(ne => ne?.memberId !== memberId && !prevEntries.find(pe => pe.id === ne?.id));
    if (foreignChanged && ROLE_RANK[role] < ROLE_RANK.admin) {
      node.timeEntries = prevEntries;   // hold stored byte-identical
      timeDenied.add(node.id);
    }
  }
}
```
(Planner refines: per-entry granularity vs per-node hold; the sketch shows the shape — diff, rank check, hold, refusal log via docFromClient's refusal channel server.js:4805-4811.)

## i18n Key Inventory (proposed — planner finalizes)

```
page.field.logTime            # drawer prop row label
page.columns.time             # table column header
page.time.section             # drawer section heading ("Time")
page.time.total               # "Total incl. subtasks: {total}" (or split: label + value key)
page.time.entryBy             # "{member} · {date}" row meta (if needed)
page.time.tab? → page.project.tab.time   # project tab label
page.time.title / page.time.subtitle     # tab header (activity-tab precedent page.activity.*)
page.time.col.date / .member / .minutes / .note / .task / .label / .status   # tab + export columns
page.time.group.member / .label / .status # rollup group headers
page.time.emptyTitle / page.time.emptyBody # empty state
page.time.range.from / .to / .all        # date-range filter labels
page.time.deleteArm                       # staged-delete honest copy ("Click again to delete this entry")
popover.logtime.title                     # "Log time"
popover.logtime.date                      # date label
popover.logtime.note                      # note label/placeholder
popover.logtime.custom                    # custom minutes placeholder
popover.logtime.submit / .update          # submit vs edit-mode button
popover.time.preset.15 / .30 / .60 / .120 # "15m"/"30m"/"1h"/"2h" (or render via fmtMinutes — planner call)
act.logTime / act.editTime / act.deleteTime
act.verb.loggedTimeOn / act.verb.editedTimeOn / act.verb.removedTimeOn
act.extra.timeSet                         # {value} rendering
err.timeEntryInvalid                      # minutes/date/note validation (or split per rule)
err.timeEntryForbidden                    # foreign-entry edit refusal (if surfaced; server-held silent otherwise)
a11y.logTime / a11y.timeTotal / a11y.deleteTimeEntry / a11y.timeChip (per-surface label with {name})
```
×5 locales (en/fr/es/de/nl) same-commit (D-21). The i18n test suites are per-module (test/i18n-overlays.test.mjs, test/i18n-pages.test.mjs, test/i18n-actions-modules.test.mjs, test/i18n-vocab.test.mjs, …) and enforce en↔fr parity plus per-module key usage (scripts/i18n-scan.mjs discipline referenced in src/lib/timezones.js:8-13) — new keys must land in the suite matching the module that renders them.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), `npm test` |
| Harness | test/helpers/server.mjs — spawns a real server.js on an ephemeral port with its own DATA_DIR; no developer DB (verified :1-47) |
| Quick run command | `node --test test/time-entries.test.mjs` (new) |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req | Behavior | Test Type | Automated Command | File Exists? |
|-----|----------|-----------|-------------------|-------------|
| Storage/normalize | whitelist, junk drop, id mint, roster strip | unit (funnel-level via mergeClientDoc export or route-level) | `node --test test/time-entries.test.mjs` | ❌ Wave 0 |
| Rollup | effectiveMinutes arithmetic, no double-count | unit | `node --test test/subtree-rollup-time.test.mjs` (or extend test/subtree-tree.test.mjs pattern) | ❌ Wave 0 |
| D-01 gate | member cannot alter foreign entries; admin can | integration (server harness) | `node --test test/time-entries.test.mjs` | ❌ Wave 0 |
| D-14 validation | minutes 1..1440, date ≤ actor-tz today, note ≤500 | integration, injectable `now` | `node --test test/time-entries.test.mjs` | ❌ Wave 0 |
| Viewer block | viewer PUT refused at requireWorkspace | integration | same file | ❌ Wave 0 |
| Export route | funnel order, format guard, binary headers | integration (clone export-route test pattern; find the Phase 54 suite via `ls test | grep -i export`) | `node --test test/time-export.test.mjs` | ❌ Wave 0 |
| Verbs contract | act.verb.* keys exist ×5, extras classified | unit (activity-verbs.test.mjs:1-9 contract) | `node --test test/activity-verbs.test.mjs` | ✅ extend |
| i18n | new keys ×5, per-module suites | unit | `npm test` i18n-* subset | ✅ extend |

### Sampling Rate
- **Per task commit:** the new test file(s) for the touched layer.
- **Per wave merge:** `npm test`.
- **Phase gate:** full suite green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `test/time-entries.test.mjs` — funnel + gates + validation (uses test/helpers/server.mjs)
- [ ] `test/time-rollup.test.mjs` — effectiveMinutes/fmtMinutes unit tests (pure, no harness)
- [ ] Locale keys in all 5 files before any UI task merges (i18n suites fail otherwise)

## Runtime State Inventory

Not a rename/migration phase — but note: **no data migration is needed** (task docs are stored whole; new `timeEntries` arrays simply appear on docs as they're saved; old docs read as empty arrays through normalize). SQLite/Postgres dual persistence handles embedded arrays transparently (db-adapter.mjs; verified by the subtasks/assignees precedent which shipped without a migration). Nothing found in stored-data/live-config/OS-state/secrets/build-artifact categories requiring action.

## Security Domain

security_enforcement not configured (absent = enabled). Applicable surface:

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V4 Access Control | yes | ROLE_RANK (server.js:394) + requireWorkspace min-role (:12632) + per-entry ownership gate (new, Pattern 2) |
| V5 Input Validation | yes | Server-side whitelist normalize + bounds checks (D-14); client pre-checks advisory only (Phase 102 D-08) |
| V7 Errors | yes | Keyed refusals through `fail()` (server.js:6364) + docFromClient refusal logging (:4805) |
| File/export safety | yes | Clone the Phase 54 funnel: sameOrigin, docForClient-only read, canManageProject, static extension/MIME map, `fileDisposition` + `nosniff` (server.js:13168-13242) |

Known threat patterns: **mass-assignment** via the doc PUT (mitigated: whitelist normalize — never trust incoming fields wholesale); **cross-tenant entry forging** (memberId spoofing — the ownership gate must derive stored ownership from STORED entries and stamp `memberId` server-side for NEW entries, never read it from the payload: a member submitting `memberId: <someone-else>` for a new entry must be coerced to their own id, the same never-trust-the-body rule as webhookValidateBody server.js:4760-4763); **xlsx injection** (formula smuggling in note text — check what buildWorkbook/export/xlsx.js already escapes for task export and reuse the same cell sanitizer).

## Environment Availability

No new external dependencies. `node`, `npm test`, and `@office-kit/xlsx` (already installed and server-imported) are the only requirements — all present.

## Open Questions

1. **D-16 tz semantics** — "workspace timezone" vs the per-member tz reality (Pitfall 3).
   - What we know: the shared workspace-tz model is deleted (server.js:2815); members carry `tz` (server.js:4817-4822); tz.js has no workspace concept.
   - Recommendation: implement per-actor tz via `localParts`; note the reinterpretation in the plan (D-16's intent — "same engine as due dates" — is satisfied; due dates don't resolve a workspace tz either, they're plain strings). Low risk, but surface it in the plan.
2. **Refusal shape for foreign-entry edits** — throw-keyed-400 vs hold-byte-identical (Pattern 2). Recommendation: hold + refusal log (funnel doctrine). Discretion area per CONTEXT.
3. **Export locale** — en/fr-only channel (Pitfall 7). Recommendation: English-neutral headers v1.
4. **Preset labels as keys vs fmtMinutes output** — "1h" from fmtMinutes equals the label; if presets render via fmtMinutes, the `popover.time.preset.*` keys may be unnecessary. Planner call.

## Sources

### Primary (HIGH confidence — all read this session)
- server.js: ROLE_RANK :394; mergeClientDoc :2039-2407 (normalize passes :2058-2108, perm gates :2136-2178, assignee guard :2399-2403, activity merge :2310); docFromClient refusals :4800-4811; fail :6364; requireWorkspace :6597; mergeList :2005; webhookValidateBody mass-assignment pattern :4760-4798; doc PUT route :12619-12668 (member min-role :12632, revision :12659, MAX_BODY :12641); export funnel :13168-13242 (EXPORT_FORMATS :13180, locale :13223); member self-tz carve-out :4817-4822; workspace-tz deletion note :2815-2817
- src/core/subtree.js: zero-import discipline :1-16; normalizeTaskSubtasks in-place rule :277-310; leafEntries :255; rollupProgress :266; depth model :46-68
- src/overlays/drawer.js: prop() :56; kv grid :93-104 (deps row :103); dsec sections :106-129; leaf counter :52; lazy chunks :18-28
- src/overlays/popovers.js: RECUR :39-45; openPop :46; type dispatch :140; deps case :189-193
- src/views/table.js: TCOLS :12-25; tcell deps case :54-55; header/catalogue pattern :9-11
- src/views/board.js: kcard :11-36 (meta row :29-33); src/components/task-list.js: miniRow :301-317; verbLabel :198; actHtml/EXTRA_VARS :262-299
- src/pages/project.js: ptabs() :25-34 (+ i18n call-time comment :21-24); dispatch :60-63
- src/views/project-overview.js: client-side tab bodies :65-77
- src/core/store.js: logAct :513; taskProg/rollup delegation :503-511; isMemberAdmin :533; roleLabel :528-531
- src/core/utils.js: TODAY browser-local :114; iso/parse/addD/diffD :115-128
- tz.js: resolveTz :28-39 (Paris fallback); localParts :45-58
- src/lib/timezones.js: generated list, i18n-scan discipline note :1-13
- src/actions/actions.js: recurrence client-side cautionary tale :245-257; notifyMembers pairing :234
- test/helpers/server.mjs: isolated-server harness :1-47; test/activity-verbs.test.mjs: verb contract :1-9; test/build-locales.test.mjs: real-build i18n contract :1-17

### Secondary
- .planning/phases/143-time-tracking-core/143-CONTEXT.md (D-01..D-21); .planning/notes/time-tracking-exploration.md (D1-D4); .planning/milestones/v3.6-phases/102-.../102-CONTEXT.md (D-08/D-09 precedents, verified :30-31)

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | D-16 "workspace tz" is best implemented as per-actor member tz | Pitfall 3, Open Q1 | Off-by-one for members whose tz ≠ the (nonexistent) workspace tz — but the alternative doesn't exist in code |
| A2 | No shared two-click staged-confirm primitive exists; a tiny local staged state is needed | Pitfall 6 | Plan allocates a small UI task that the pattern search above may have missed a helper for |
| A3 | fmtEstimate lives in src/core/i18n.js (verified by imports at table.js:3, drawer.js:6, popovers.js:8) | Pattern 4 | Trivial — planner re-verifies on read |
| A4 | Export column-header locale decision (en-neutral v1) | Pitfall 7 | Cosmetic only |

## Metadata

**Confidence breakdown:**
- Storage/server funnel: HIGH — every anchor read and quoted this session
- UI integration points: HIGH — all files read; two lazy-loaded subtask feature files (features/subtasks.js, subtask-detail.js) flagged for planning-time read, not yet read
- Pitfalls: HIGH — whitelist trap and tz model are documented in-source, not inferred

**Research date:** 2026-12-03
**Valid until:** 2027-01-02 (stable; codebase anchors unlikely to move before this phase ships)
