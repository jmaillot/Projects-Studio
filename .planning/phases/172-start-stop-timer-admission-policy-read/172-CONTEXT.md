# Phase 172: Start/Stop Timer & Admission Policy Read - Context

**Gathered:** 2026-12-11
**Status:** Ready for planning

<domain>
## Phase Boundary

The milestone's only product-code wave: a server-authoritative start/stop timer that persists outside the workspace doc, lands as one ordinary time entry on stop, drives a row-level start/stop control plus a bottom-docked running bar in the SPA — plus an instance-admin GET that exposes the effective admission policy as booleans + the two verbatim domain lists. Nothing else in the product moves; every reader (Time tab, `project-time.js` rollups, `task_time`, `workspace_time_report`, xlsx export) stays untouched.

</domain>

<decisions>
## Implementation Decisions

### Timer UX (SPA)
- **D-01:** Row button + fixed bar — a small start/stop button on each task row, and a slim running-timer bar (task name + elapsed) docked at the **bottom** of the workspace view. Reuses the existing task-row and chip patterns (`src/components/time-chip.js` precedent). the existing task-row and chip patterns (`src/components/time-chip.js` precedent). The bar is visible only within the workspace where the timer started, is torn down on route change, and pauses its per-second text-node update when the tab is hidden (success criterion 4). Elapsed derives from `started_at` — never accumulated from ticks.
- **D-02:** Auto-switch, no confirm — starting a timer on task B while A runs silently stops A (one entry written through the normal stop path) and starts B. One click, no dialog. The server's explicit-switch semantics (success criterion 1) are the contract; the UI never asks.

### Time entry content
- **D-03:** Empty note — the stop-written entry's note field is empty. The task itself carries the context; the user edits the entry later in the Time tab if wanted. No prefill, no prompt on stop.

### Abandoned timers (boot sweep)
- **D-04:** Discard + flag — a timer abandoned past the 1440-minute cap is auto-stopped by the existing boot sweep as `abandoned` with **no time entry written**. The task row shows a small flagged note (e.g. "timer discarded — ran past 24h") the next time the user sees the task. No `heartbeat` column.

### ADM-02 payload and route
- **D-05:** Verbatim lists — the effective admission policy GET returns booleans plus the two resolved domain lists as plain arrays (e.g. `["company.com"]`), including the wildcard sentinel as-is when allow-all. Refusal copy elsewhere stays generic; this endpoint is admin-only, so exposing the configured lists to instance admins is intended (auditing the exact policy is the point).
- **D-06:** Admin-namespaced route — the GET lives at an admin-namespaced path (planner picks the exact name, e.g. `GET /api/admin/admission-policy`), authz enforced by the existing instance-admin guard pattern, with a test pinning 403/404 for non-instance-admins and the payload shape (booleans + two arrays, never an email, never via `/api/config`).

### Agent's Discretion
- Exact route name/path for the admission GET (within the admin-namespace constraint).
- Exact DDL shape of `time_timers` columns beyond the required `(workspace_id, user_id, task_id, started_at)` + partial unique index (planner/researcher choose; dual-engine mirror is non-negotiable).
- Exact bottom-bar markup/styling, following the app's existing shell patterns and the ×5-locale key rules.
- Timer MCP tools stay deferred (tools/list pin stays 64 — STATE.md carried decision).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/ROADMAP.md` §Phase 172 — goal, dependencies, the five success criteria (SC1..SC5)
- `.planning/REQUIREMENTS.md` TIMER-01..TIMER-04, ADM-02 — full requirement text
- `.planning/STATE.md` — carried decisions: pins sequenced AFTER this phase; ADM-02 rides the product wave; dual-engine discipline (new DDL in both `server.js` `SCHEMA` and `db-adapter.mjs` `SQLITE_SCHEMA`; every epoch column in `PG_EPOCH_COLUMNS`)
- `.planning/phases/171-carried-work-discharge-annotate/171-VERIFICATION.md` — the byte-free baseline this wave is the sole mover of product bytes against

### Code (evidence/integration targets)
- `server.js` — `SCHEMA`, `PG_EPOCH_COLUMNS` (registered epoch columns at :809-1029), the scope-scoped `db.tx` write pattern, the doc-PUT ack contract (`timeChanges`/`revision`, Phase 143 block at :13280-13288), boot sweep wiring, `/api/config` exposure rules (:238-253), instance-admin guard usage
- `db-adapter.mjs` — `SQLITE_SCHEMA` mirror, dual-engine contract
- `src/core/project-time.js` — the rollup reader the stop-entry must feed with zero changes
- `src/components/time-chip.js` — the existing chip pattern the row button reuses
- `test/helpers/time-machine-pins.mjs` — the frozen `TIME_ACTIONS` set new timer action ids must join
- `test/i18n-shell.test.mjs` / `test/i18n-toast.test.mjs` — the ×5-locale key rules and the verb-triple pin (new keys land ×5 locales in the same commit)
- `.planning/seeds/SEED-261203-7kp` (deferred item surfaced early — the seed that spawned TIMER-01..04)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Task-row components + `src/components/time-chip.js` chip pattern — the row-level start/stop control mirrors this.
- The scope-scoped `db.tx` pattern (`server.js:2102`, `:3253`…) — the stop entry must ride it, never `updateDoc`.
- The Phase 143 doc-PUT ack contract (`timeChanges`/`revision`, `adoptRevision` semantics, `server.js:13280-13288`) — the stop response reuses it verbatim so the SPA's next debounced PUT does not 409.
- The existing boot sweep — the abandoned-timer auto-stop extends it; no heartbeat column.
- `/api/config` boolean-exposure precedent (:238-253) — shows what must NOT be widened for ADM-02; the new GET is a separate admin-namespaced route.

### Established Patterns
- Dual-engine DDL mirror: every new table lands in both `server.js` `SCHEMA` and `db-adapter.mjs` `SQLITE_SCHEMA`; every epoch column registered in `PG_EPOCH_COLUMNS`.
- Partial unique index for at-most-one-open-row per (workspace, user); concurrent second start resolved by unique-violation catch, never read-then-insert.
- ×5-locale key rule: new i18n keys land in all five catalogues in the same commit; the frozen `TIME_ACTIONS` set gains the timer action ids with legacy pin counts byte-stable.

### Integration Points
- Stop → one ordinary time entry `{minutes, date, note}` → appears in the Time tab, `project-time.js` rollups, `task_time`, `workspace_time_report`, xlsx export with **zero changes to those readers**.
- Stop response ack → SPA doc PUT debounce (no 409-freeze); a client PUT while a timer runs neither conflicts nor deletes the timer row.
- Boot sweep → abandoned timers past 1440 min → `abandoned` status, flagged note on the task row, no entry.
- New GET → instance-admin authz guard; test pins 403/404 + payload shape.

</code_context>

<specifics>
## Specific Ideas

- The owner chose auto-switch deliberately (one click, no confirm) — the server's explicit-switch semantics are the single source of truth; the UI is a thin layer over it.
- Empty note is deliberate: provenance lives in the task, not the entry; rollups stay clean.
- The abandoned-timer decision is discard-with-flag: lost time is preferred over a silently wrong 24h entry.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 172-Start/Stop Timer & Admission Policy Read*
*Context gathered: 2026-12-11*
