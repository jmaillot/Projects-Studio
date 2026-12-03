# Phase 143: Time Tracking — Core - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-03
**Phase:** 143-time-tracking-core
**Areas discussed:** Entry edit/delete policy, Logging UI surface, Rollup display contract, Time page shape, Duration formatting, Activity & notifications, Validation rules, Entry list interactions, Card/list display, i18n scope

---

## Entry edit/delete policy

| Option | Description | Selected |
|--------|-------------|----------|
| Own + admin | Members edit/delete only their own; admins+ anyone's; activity on every change | ✓ |
| Free edit in workspace | Anyone fixes any entry — low friction, weak accountability | |
| Append-only ledger | Immutable entries, corrections via compensating entries | |

**User's choice:** Own + admin
**Notes:** Follow-up on viewer rank: member+ logs, viewers read-only (D-02).

---

## Logging UI surface

| Option | Description | Selected |
|--------|-------------|----------|
| Drawer + card + table | Log affordances on all three surfaces | |
| Drawer only | Logging lives solely in the task drawer popover | ✓ |
| Drawer + card | Drawer + board-card quick action | |

**User's choice:** Drawer only
**Notes:** Popover content: presets + custom + date + note (D-04). Subtask rows also get the affordance (D-05).

---

## Rollup display contract

| Option | Description | Selected |
|--------|-------------|----------|
| Subtree total in column | Time column shows subtree-inclusive minutes | ✓ |
| Own minutes only | Column shows task's own minutes | |
| Both values in column | "1h 30m + 4h" dual display | |

**User's choice:** Subtree total in column
**Notes:** Drawer shows own list + one subtree-total line via the shared helper (D-07).

---

## Time page shape

| Option | Description | Selected |
|--------|-------------|----------|
| Workspace page | Workspace-level Time page in the sidebar | |
| Project tab only | Time tab inside each project | ✓ |
| Both surfaces | Project tab AND workspace page | |

**User's choice:** Project tab only
**Notes:** Deliberate deviation from the exploration note's D1 workspace ambition — captured as D-08. Tab includes member + label rollups + date filter (D-09) and per-project xlsx export (D-10).

---

## Duration formatting

| Option | Description | Selected |
|--------|-------------|----------|
| 1h 30m everywhere | Compact human format via one shared formatter | ✓ |
| Raw minutes | "90" everywhere | |
| Decimal hours | Locale-aware "1,5 h" | |

**User's choice:** 1h 30m everywhere (D-11)

---

## Activity & notifications

| Option | Description | Selected |
|--------|-------------|----------|
| Activity only | Activity entries written, no notifications | ✓ |
| Activity + notify | Also ping assignees | |
| No activity at all | Entries live only on the task | |

**User's choice:** Activity only (D-12)
**Notes:** Digest follow-up: time entries stay OUT of the daily digest (D-13).

---

## Validation rules

| Option | Description | Selected |
|--------|-------------|----------|
| 24h cap, no future | ≤1440 min, today-or-earlier, note ≤500 | ✓ |
| 24h cap, future OK | Future dates allowed | |
| Minimal validation | Just >0 and sane cap | |

**User's choice:** 24h cap, no future (D-14)
**Notes:** Logging allowed on done tasks (D-15); "today" resolves in workspace tz via tz.js (D-16).

---

## Entry list interactions

| Option | Description | Selected |
|--------|-------------|----------|
| Reopen popover | Own entries reopen the popover pre-filled; admin edit via same popover | ✓ |
| Inline row edit | Click-a-field inline editing | |
| Delete-only correction | Delete + re-log only | |

**User's choice:** Reopen popover (D-17)
**Notes:** Delete = two-click staged confirm (D-90 pattern), no undo toast (D-18).

---

## Card/list display

| Option | Description | Selected |
|--------|-------------|----------|
| Chip when > 0 | Faint time chip, hidden when zero | ✓ |
| Always visible | Time slot on every card | |
| No card display | Totals only in table/drawer | |

**User's choice:** Chip when > 0 (D-19)
**Notes:** Chip opens the drawer focused on the time section (D-20). Full ×5-locale i18n + a11y inventory at write time (D-21).

---

## the agent's Discretion

- Storage field naming/shape on the task doc (subtasks-pattern)
- Popover/drawer markup details (house patterns)
- Time tab page structure (existing project-tab conventions)
- Refusal key names (reuse where they fit)
- Where the shared effective-minutes helper lives (one definition, any location)

## Deferred Ideas

- Workspace-level Time page (cross-project rollups) — revisit if tabs prove insufficient
- Dashboard widgets on Home
- iCal/calendar feed — cheap future phase candidate
- Start/stop timer — SEED-261203-7kp
- MCP time tools — SEED-261203-09i
