# Phase 143: Time Tracking — Core - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Per-task minute logging on tasks AND subtasks (server-written `timeEntries` riding the subtasks embedded-array pattern), with a subtree rollup served by ONE shared "effective minutes" helper. Deliverables: log-time popover in the task drawer (presets + custom + date + note) for tasks and subtask rows; own-entries list in the drawer with edit/delete per policy; Time column in the table view (subtree-inclusive); faint time chip on board cards and list rows (>0 only, opens drawer time section); a project-scoped Time tab (entries list, per-member and per-label/status rollups, date-range filter, per-project xlsx export via the existing `@office-kit/xlsx` server path); activity entries on log/edit/delete (no notifications, not in digest); server-enforced validation (24h cap, no future dates, workspace-tz "today"); full ×5-locale i18n + a11y keys.

NOT in this phase: start/stop timer (SEED-261203-7kp), MCP time tools (SEED-261203-09i), workspace-level Time page, dashboard widgets, iCal feed.

</domain>

<decisions>
## Implementation Decisions

### Entry edit/delete policy
- **D-01:** Members edit/delete only their OWN entries; admin+ (ROLE_RANK ≥ admin) edits/deletes anyone's. Every change writes an activity entry.
- **D-02:** Logging is member+ (ROLE_RANK ≥ member); viewers see rollups and the Time tab read-only.

### Logging UI surface
- **D-03:** Logging lives ONLY in the task drawer — a "Log time" field/pill opening a popover (Blocked-by popover pattern). Board cards, list rows, and table display totals only in phase 1.
- **D-04:** Popover = preset buttons (15m / 30m / 1h / 2h) + custom minutes input + optional date picker (defaults to today in workspace tz) + optional note. One popover, one submit.
- **D-05:** Subtask rows in the drawer checklist get the same log affordance — same popover, same rules (subtree rollup needs leaf data).

### Rollup display contract
- **D-06:** Table Time column shows subtree-inclusive minutes (the rollup). Own minutes visible in the drawer.
- **D-07:** Drawer shows the own-entries list (editable per D-01) + one "Total incl. subtasks" line computed by the SHARED effective-minutes helper — never re-derived per surface. Double-count discipline: rollups sum leaves (or own+subtree as two explicit figures), never parent+children naively.

### Time tab shape
- **D-08:** Time reporting is a PROJECT TAB (not a workspace page) — a deliberate deviation from the exploration note's D1 workspace ambition; cross-project questions answered by visiting projects or via export.
- **D-09:** Tab content: entries list + per-member and per-label/status rollups for this project + date-range filter.
- **D-10:** Per-project xlsx export (existing `@office-kit/xlsx` server export path), exporting the filtered entries.

### Duration formatting
- **D-11:** Durations render as "1h 30m" / "45m" / "2h" (hours+minutes, no seconds) via ONE shared formatter used by column, drawer, tab — and later MCP output.

### Activity & notifications
- **D-12:** Log/edit/delete write activity entries ("logged 30m on X" — "set repeat on" verb precedent) but send NO notifications. Calm-by-default.
- **D-13:** Time entries stay OUT of the daily digest — digest remains due-dates + notifications only; the activity feed carries the record.

### Validation rules
- **D-14:** Entry validation (server-enforced refusal keys + light client pre-checks per Phase 102 D-08 precedent): minutes integer > 0 and ≤ 1440 (24h) per entry; date = today-or-earlier; note ≤ 500 chars.
- **D-15:** Logging allowed on tasks in ANY status (including done) — real hours land after completion; archived project refuses via existing archived semantics.
- **D-16:** "Today" resolves per-actor in the member's own timezone (per-member `tz` via tz.js `localParts` — the same engine due dates use; the workspace-tz model was removed in Phase 44) — date default and no-future rule both use it.

### Entry list interactions
- **D-17:** Correcting an own entry reopens the log popover pre-filled (same presets/custom/date/note); submit updates in place. Admins see others' entries read-only in the list; admin edit happens through the same popover.
- **D-18:** Entry delete = two-click staged confirm on the row (D-90 governance-revoke pattern, honest copy). No modal, no undo toast.

### Card/list display
- **D-19:** Board card + list row show a faint time chip ("2h 15m", shared formatter, house chip styling) only when subtree minutes > 0; zero shows nothing.
- **D-20:** The time chip opens the task drawer focused on the time section.
- **D-21:** Full i18n key inventory at write time (popover labels, presets, verbs, totals line, tab labels, rollup headers, refusal keys, empty states) ×5 locales same-commit (en/fr/es/de/nl) + a11y labels (house `a11y.*` pattern).

### the agent's Discretion
- Exact storage field naming on the task doc (`timeEntries` shape/id minting) following the subtasks normalization pattern.
- Popover/drawer markup details following the `prop()`/pill-button house patterns.
- Time tab page structure following existing project-tab conventions.
- Refusal key names (existing keys reused where they fit, e.g. `tooManyAttempts`).
- Whether the shared effective-minutes helper lives client-side, server-side, or both (one definition of the arithmetic, wherever it lands).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Exploration decisions (origin of D1–D4)
- `.planning/notes/time-tracking-exploration.md` — the four upstream design decisions + codebase anchors; CONTEXT.md supersedes where it rules (notably D-08: project tab, not workspace page)

### Data-model precedents
- `server.js` — `normalizeTaskAssignees` recursion over `t.subtasks` (:1641 area): the embedded-array normalize pattern `timeEntries` must follow
- `server.js` — `ROLE_RANK` (:394): viewer/member/admin/owner gating
- `db-adapter.mjs` — task-doc persistence (SQLite/Postgres dual path, no migration needed)

### UI patterns to copy
- `src/overlays/drawer.js` — `prop()` field pattern, deps pill button (:103 area) — where the Log time field slots in
- `src/overlays/popovers.js` — deps popover with task search (:193) + `RECUR` vocabulary (:37) — popover + stored-value-vocabulary precedents
- `src/views/table.js` — declarative column defs, deps column (:21, :54) — where the Time column slots in
- `src/views/timeline.js` — subtree traversal over `t.deps` (:133) — tree-walking precedent for subtree rollup
- `src/actions/actions.js` — recurrence clone-on-complete (:245) — the client-side action pattern AND the cautionary tale (D-04 of the exploration note: server-side writes only)

### Gating & i18n doctrine
- Phase 102 CONTEXT.md (`.planning/milestones/v3.6-phases/102-mappings-spa-entra-id-mappings-page/102-CONTEXT.md`) — D-08 light client pre-checks, D-09 keyed refusal toasts, ×5-locale same-commit doctrine, staged inline-confirm copy rules
- `src/locales/*.json` (en/fr/es/de/nl) — key namespaces (`page.field.*`, `popover.*`, `a11y.*`, `toast.*`)
- `tz.js` — workspace-timezone engine for D-16
- `package.json` — `@office-kit/xlsx` dependency (export path)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Subtasks embedded-array pattern (normalize-in-place, checksum'd) — `timeEntries` rides the same storage shape, no migration
- Deps popover (drawer) — the exact interaction template for the log popover (search/picker → this presets+custom form)
- D-90 staged inline-confirm (governance revoke) — entry delete interaction
- `RECUR` vocabulary pattern — preset list constants with i18n keys
- `@office-kit/xlsx` — already a server dependency (export)
- tz.js — workspace-timezone resolution for date default/validation
- Table column registry + board-card chip styles — Time column and card chip land in existing systems

### Established Patterns
- ×5 locales same-commit for every new key (en/fr/es/de/nl)
- Server-enforced validation with keyed refusal errors; light client pre-checks only (drift-avoidance)
- Activity entries as the audit trail (verb-past-tense strings like "set repeat on")
- Viewer read-only vs member+ mutation gating via ROLE_RANK
- Lazy chunk popovers (65-04 registry pattern) if the log popover grows large

### Integration Points
- Task drawer (`src/overlays/drawer.js`) — Log time field + entries list + totals line
- Table view (`src/views/table.js`) — Time column
- Board/list renderers — time chip
- Project tab system — Time tab
- Server routes — time entry CRUD + project time report + xlsx export
- Activity feed — log/edit/delete verbs

</code_context>

<specifics>
## Specific Ideas

- The shared "effective minutes" helper is THE load-bearing artifact: one definition of subtree-inclusive minutes used by table column, drawer total, card chip, and Time tab. The planner must make it a named, testable unit — not inline arithmetic.
- Honest copy discipline for delete confirm and validation refusals (Phase 102 precedent).
- "Calm, structured" positioning: no notification noise from logging (D-12/D-13), quiet chips (D-19).

</specifics>

<deferred>
## Deferred Ideas

- Workspace-level Time page (cross-project rollups in one place) — revisit if per-project tabs prove insufficient for the insight goal
- Dashboard widgets (e.g. "this month" cards on Home)
- iCal/calendar feed (separate cheap phase candidate)
- Start/stop timer — SEED-261203-7kp (trigger: compliance-gap evidence)
- MCP time tools (`log_time`, `task_time`, `workspace_time_report`) — SEED-261203-09i (trigger: when this phase ships)

None of these were folded; all stay in seeds/deferred.

</deferred>

---

*Phase: 143-time-tracking-core*
*Context gathered: 2026-12-03*
