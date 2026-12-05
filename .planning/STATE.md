---
gsd_state_version: "1.0"
milestone: v3.21
milestone_name: Stabilization & Debt Clearing
current_phase: 147
current_phase_name: ci-stabilization-green-baseline-close-out
status: executing
stopped_at: Phase 147 context gathered
last_updated: "2026-12-05T10:58:11.036Z"
last_activity: 2026-12-05
last_activity_desc: Phase 146 complete, transitioned to Phase 147
state_head: c1063443582e94e44038effe74f66ae951af0c27
progress:
  total_phases: 3
  completed_phases: 1
  total_plans: 7
  completed_plans: 3
  percent: 33
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.21 Stabilization & Debt Clearing (started 2026-12-04) — Phases 145-147
- **Current focus:** Phase 145 — Wiki Render Debt (`switcherTarget` dedupe), ready to plan

## Current Position

Phase: 147 (ci-stabilization-green-baseline-close-out) — READY TO EXECUTE
Plan: Not started
Status: Ready to execute
Last activity: 2026-12-05 — Phase 146 complete, transitioned to Phase 147

Progress: [███░░░░░░░] 33%

## Performance Metrics

- Suite baseline: 3368 tests / 3336 pass / 0 fail / 32 skipped (must hold or improve; the 3 documented CI flakes are pre-existing)
- Zero new runtime dependencies · zero DDL · zero pin moves (milestone-wide constraints)
- Pins: data-a 634 / data-v 95 / data-r 64 / verbs 86
- Lint/format: already verified green on current tree (research, 2026-12-04) — HYG-01 is verify-and-record, not fix work

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 145 P01 | 6m39s | 3 tasks | 6 files |
| Phase 146 P01 | ~40m | 2 tasks | 6 files |
| Phase 146 P02 | ~35m | 2 tasks | 1 files |

## Requirements Coverage (5/5 mapped)

| Phase | Requirements |
|-------|--------------|
| 145 | WIKI-01 |
| 146 | WIKI-02, OIDC-01 |
| 147 | CI-01, HYG-01 |

## Accumulated Context

### Decisions

- Owner deferred this milestone: wiki search empty state, 404 breadcrumb fix, tfa-multi-factor T2, backup-scheduler overlap, start/stop timer (SEED-261203-7kp — trigger not met)
- `switcherTarget` may only be DEDUPED (wire the tested helper), never deleted — it is the canonical tested form of the locked "missing slug → disabled" security rule
- OIDC-01 removes the CLIENT `api.oidcMode` getter only; the server `/api/config` oidc field is byte-pinned and stays; wiring it to UI re-litigates a closed v3.16 ruling (out of scope)
- HYG-01 is verify-and-record: lint debt already discharged (v3.20 executor + v3.21.1 format fix); deliverable is evidence + annotate-not-rewrite on stale PROJECT.md/MILESTONES.md records
- Wiki fence lands AFTER Phase 145 so it fences fixed behavior; 10× green at retries=0 required — must not become the 4th CI flake
- CI-01 follows the v3.12/v3.13 protocol: root-cause with evidence first, bounded waits/deterministic sequencing, ×20 isolated proof; no retry masking
- 146-01: Playwright 1.65 handles SIGINT only — the wiki runner translates every received interrupt into SIGINT for the CLI and propagates the received signal's own exit status (130/143); discovered live by the SIGTERM lifecycle probe
- [Phase 146]: D-06/D-07: dead client oidcMode state/getter/ingest removed from src/core/api.js; /api/config field untouched; 137-SSO-AUDIT annotated-not-rewritten (5bb863d1)
- [Phase 146]: npm test composition at phase-start anchor is 3370 tests (ROADMAP 3368 baseline stale); backup-scheduler:171 flaky under full-suite load — reported, not fixed, logged deferred + WINDOWS

### Blockers

- None.

### Watch items

- Flake root causes are hypotheses: the group-mappings throttle-clock question needs server-side verification before fixing (Phase 147 research flag)
- `switcherTarget` contract choice (prefixed vs slug-or-null) is a Phase 145 plan-time decision — wiki-i18n's 13 rows are the blast radius
- Environment: `/tmp` fills with stale `projects-*` fixture dirs and can make backup-scheduler fail spuriously; note for any gate run
- Phase 146 runs two file-disjoint items (e2e/wiki vs src/core/api.js) in one phase — checker should confirm disjointness at planning

## Session Continuity

**Last session:** 2026-12-05T09:30:54.149Z
**Stopped at:** Phase 147 context gathered
**Resume file:** .planning/phases/147-ci-stabilization-green-baseline-close-out/147-CONTEXT.md
- **Next:** execute 146-02 (OIDC getter removal)
