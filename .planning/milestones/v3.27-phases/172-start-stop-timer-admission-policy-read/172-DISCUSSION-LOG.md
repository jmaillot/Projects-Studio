# Phase 172: Start/Stop Timer & Admission Policy Read - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-11
**Phase:** 172-Start/Stop Timer & Admission Policy Read
**Areas discussed:** Timer UX, Switch semantics, Note on entry, Bar placement, Abandoned timer, Adm GET shape, Route shape

---

## Timer UX

| Option | Description | Selected |
|--------|-------------|----------|
| Row button + fixed bar | ▶/⏹ on each task row + slim bar (task name + elapsed) docked in the workspace shell; reuses task-row and chip patterns (src/components/time-chip.js) | ✓ |
| Time-tab-centric | Controls in the Time tab or dedicated panel; task rows show only a running indicator | |
| Floating pill overlay | Floating pill following the user across routes within the workspace (Toggl/Harvest style) | |

**User's choice:** Row button + fixed bar
**Notes:** — (recommended option accepted)

---

## Switch semantics

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-switch, no confirm | Starting B while A runs silently stops A (one entry written) and starts B — one click, no dialog | ✓ |
| Confirm dialog first | Ask "stop A and start B?" before moving the timer | |
| Refuse until stopped | Refuse with a message telling the user to stop A first | |

**User's choice:** Auto-switch, no confirm
**Notes:** Server's explicit-switch semantics are the contract; the UI never asks.

---

## Note on entry

| Option | Description | Selected |
|--------|-------------|----------|
| Empty note | Entry note empty — the task carries context; user edits later in the Time tab | ✓ |
| Prefilled time range | Note prefilled like "Timer: 14:32–15:07" | |
| Prompt for note on stop | Small optional-note prompt before writing the entry (adds a click per stop) | |

**User's choice:** Empty note
**Notes:** Rollups stay clean; provenance lives in the task, not the entry.

---

## Bar placement

| Option | Description | Selected |
|--------|-------------|----------|
| Bottom-docked bar | Slim bar at the bottom of the workspace view — always visible within the workspace, unobtrusive | ✓ |
| Header bar | Pinned under the workspace header — more prominent | |
| Sidebar-only | Running indicator inside the sidebar's task list only — no separate bar | |

**User's choice:** Bottom-docked bar
**Notes:**

---

## Abandoned timer

| Option | Description | Selected |
|--------|-------------|----------|
| Discard + flag | Boot sweep stops it as `abandoned`, no entry written; flagged note on the task row | ✓ |
| Keep entry, clamped | Sweep writes the entry anyway, clamped to the cap | |

**User's choice:** Discard + flag
**Notes:** Lost time preferred over a silently wrong 24h entry.

---

## Adm GET shape

| Option | Description | Selected |
|--------|-------------|----------|
| Verbatim lists | Booleans + the two resolved lists as plain arrays (wildcard sentinel as-is); admin-only so auditing the exact policy is the point | ✓ |
| Counts only | Booleans + counts, never exposes actual domains | |
| Per-door booleans only | Shape without values (enabled/inherited/allowAll per door) | |

**User's choice:** Verbatim lists
**Notes:** Refusal copy elsewhere stays generic; exposure is admin-only and deliberate.

---

## Route shape

| Option | Description | Selected |
|--------|-------------|----------|
| Admin-namespaced route | e.g. GET /api/admin/admission-policy; existing instance-admin guard pattern; test pins 403/404 + payload shape | ✓ |
| Single generic route | GET /api/policy with role-based filtering inside | |

**User's choice:** Admin-namespaced route
**Notes:**

---

## the agent's Discretion

- Exact admission-GET route name (within admin namespace)
- Exact `time_timers` DDL beyond required columns + partial unique index (dual-engine mirror non-negotiable)
- Bottom-bar markup/styling per existing shell patterns
- Timer MCP tools stay deferred (tools/list pin stays 64)

## Deferred Ideas

None — discussion stayed within phase scope.
