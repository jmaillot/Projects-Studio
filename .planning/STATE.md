---
gsd_state_version: "1.0"
milestone: v3.26
milestone_name: Fix the Candidates
current_phase: 168
current_phase_name: Qualify-Instrument Review Fixes
status: planning
stopped_at: Phase 168 context gathered
last_updated: "2026-12-10T07:41:26.582Z"
last_activity: 2026-12-10
last_activity_desc: v3.26 roadmap created (phases 168–170, requirements REVIEW-01..06 / HARD-01 / WINDOWS-01 / QUAL-01 mapped, 9/9 coverage)
state_head: 8e6f1602189c39f0b83ff36b08b15c65e1270ceb
progress:
  total_phases: 3
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-10)

**Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace — hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres.
**Current focus:** Milestone v3.26 "Fix the Candidates" — Phase 168 Qualify-Instrument Review Fixes

## Current Position

Phase: 168 of 170 (Qualify-Instrument Review Fixes)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-12-10 — v3.26 roadmap created (phases 168–170, requirements REVIEW-01..06 / HARD-01 / WINDOWS-01 / QUAL-01 mapped, 9/9 coverage)

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0 (this milestone)
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 168 | 0 | — | — |
| 169 | 0 | — | — |
| 170 | 0 | — | — |

## Accumulated Context

### Decisions

- Milestone baseline carried from v3.24 (D-05 re-freeze): ordinary gate **3528 tests / 3494 pass / 0 fail / 34 skipped, exit 0** (skip multiset with named allowance)
- QUAL-01 is integrated gate closure — it lives as Phase 170, not spread across fix phases
- Phases 168 and 169 are independent (disjoint surfaces: scripts/qualify vs server.js + ledger) and may execute in parallel

### Pending Todos

None yet.

### Blockers/Concerns

- Sealed v3.24 evidence under `.planning/milestones/v3.24-phases/167-*/evidence/` is append-only — any product/instrument byte change is fine, evidence bytes are not
- Broken-windows ledger (`.planning/WINDOWS.md`, 19 open rows: 1–14, 17–20): edit the fenced JSON first, then regenerate the table — the CLI writer refuses when table/JSON drift exists
- Every REVIEW-01..06 fix must add a named case in `test/qualify-gate-tools.test.mjs` (122 cases, must stay green)
- House standard: no retry masking, no assertion weakening, no sleep-based waits

## Deferred Items

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| Seed | SEED-261203-7kp (start/stop timer) | Dormant — trigger NOT met | v3.24 | v3.26+ |
| Terminal negative | FLK-03 (EADDRINUSE :35055) | Bounded negative — reopen via fresh same-signature red | v3.24 | — |
| Terminal negative | D89-01 | Terminal-unmet — reopen needs fresh owner decision | v3.24 | — |

## Session Continuity

Last session: 2026-12-10T07:41:26.563Z
Stopped at: Phase 168 context gathered
Resume file: .planning/phases/168-qualify-instrument-review-fixes/168-CONTEXT.md
