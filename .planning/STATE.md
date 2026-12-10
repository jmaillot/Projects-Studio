---
gsd_state_version: "1.0"
milestone: v3.27
milestone_name: Everything Carried
current_phase: 171
current_phase_name: Carried-Work Discharge & Annotate
status: executing
stopped_at: Phase 171 context gathered
last_updated: "2026-12-10T21:54:18.732Z"
last_activity: 2026-12-10
last_activity_desc: Milestone v3.27 roadmap created (5 phases, 13 requirement IDs mapped)
state_head: b03b8e3ffcad457cfaa2f53bade28d5faff93a23
progress:
  total_phases: 5
  completed_phases: 0
  total_plans: 1
  completed_plans: 0
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-10)

**Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace — hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres.
**Current focus:** v3.27 Everything Carried — roadmap created, Phase 171 (Carried-Work Discharge & Annotate) ready to plan

## Current Position

Phase: 171 (Carried-Work Discharge & Annotate) — READY TO EXECUTE
Plan: 0 of TBD in current phase
Status: Ready to execute
Last activity: 2026-12-10 — Milestone v3.27 roadmap created (5 phases, 13 requirement IDs mapped)

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0 (this milestone)
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 171 | TBD | — | — |
| 172 | TBD | — | — |
| 173 | TBD | — | — |
| 174 | TBD | — | — |
| 175 | TBD | — | — |

## Accumulated Context

### Decisions

- v3.27 shape is a strict byte-stability ladder with **one** gate re-freeze: 171 closure wave moves no product bytes → 172 product wave moves all of them (timer + ADM-02 GET) → 173 test-only pins against final `server.js` bytes → 174 evidence appended at the final candidate → 175 one seal + tag
- Pins are sequenced AFTER the product wave (research §8 reverses the architecture note): the `passTokenOk` pins are source-text shaped, and Phase 172 edits `server.js`
- ADM-02 rides the product wave: it moves `data-a`/`data-v` pins, so a separate phase would buy a second re-freeze for one GET
- Carried baseline: **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0** (v3.26 close, digest `7b68e6aa…`, allowance +2/−1 `ok: true`); QUAL-01 re-freezes once with predicted = observed
- Deny-list admission semantics are OUT (owner decision 2026-12-10); D89-01 reopen NOT authorized (2026-12-10) — QUAL-03 records the disposition, it does not run an attempt
- Timer MCP tools explicitly deferred (tools/list pin stays 64); timer state never enters the workspace doc

### Pending Todos

None yet.

### Blockers/Concerns

- Seal economics: any product byte or test count that moves after the seal invalidates the gate row, the 1,273-file byte-identity check and the FLK/D89 captures — Phases 173–175 are strictly serialized behind 172
- `passTokenOk` pins are line-shaped against `server.js` at prettier's 160-column width; a wrapped call reads as a security regression → window-based assertions + a preserved bad fixture (PIN-01)
- Every v3.27 qualification invocation must set `GSD_QUALIFY_EVIDENCE_ROOT` to the new phase dir (`.planning/phases/` is empty, defaults resolve into the archived tree); `--allow-archive-write` is forbidden
- Dual-engine discipline: new DDL in both `server.js` `SCHEMA` and `db-adapter.mjs` `SQLITE_SCHEMA`; every epoch column in `PG_EPOCH_COLUMNS`; the partial unique index is a first-use needing both-backend coverage
- Evidence under `.planning/milestones/` is append-only (sealed v3.24 and v3.26 trees are byte-identity targets)
- House standard: no retry masking, no assertion weakening, no sleep-based waits

## Deferred Items

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| Seed | SEED-261203-7kp (start/stop timer) | Surfaced early by owner authorization — scope = TIMER-01..04 | v3.24 | v3.27 |
| Seed | SEED-261119-f3w (domain admission) | Discharging via ADM-01 evidence walk; deny-list out of scope | v3.27 | v3.27 |
| Future | Timer MCP tools (`timer_start`/`timer_stop`) | Deferred — 64→66 tool pin move | v3.27 | v3.27+ |
| Terminal negative | FLK-03 (EADDRINUSE :35055) | Reopen attempt budgeted in Phase 174; any verdict honest | v3.24 | v3.27 |
| Terminal negative | D89-01 | Terminal-unmet; reopen NOT authorized (2026-12-10) | v3.24 | — |

## Session Continuity

Last session: 2026-12-10T21:07:58.188Z
Stopped at: Phase 171 context gathered
Resume file: .planning/phases/171-carried-work-discharge-annotate/171-CONTEXT.md

## Operator Next Steps

- Approve the roadmap, then `/gsd-plan-phase 171`
