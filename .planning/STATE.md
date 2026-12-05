---
gsd_state_version: "1.0"
milestone: v3.21
milestone_name: Stabilization & Debt Clearing
current_phase: 147
current_phase_name: CI Stabilization & Green-Baseline Close-out
status: executing
stopped_at: Completed 147-04-PLAN.md
last_updated: "2026-12-05T13:55:00.000Z"
last_activity: 2026-12-05
last_activity_desc: Phase 147 plan 04 executed (approved publication — main 680cb4c7 + tag v3.21.5→f326fde1; exact-SHA tag CI 5/5 green incl. GHCR docker-publish + French catalogue smoke; red docs-only main-tip run retained un-rerun per D-10 for owner adjudication)
state_head: b60c7f9e
progress:
  total_phases: 3
  completed_phases: 1
  total_plans: 7
  completed_plans: 4
  percent: 57
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.21 Stabilization & Debt Clearing (started 2026-12-04) — Phases 145-147
- **Current focus:** Phase 145 — Wiki Render Debt (`switcherTarget` dedupe), ready to plan

## Current Position

Phase: 147 (CI Stabilization & Green-Baseline Close-out) — COMPLETE (verified PASSED, published)
Plan: 4 of 4
Status: Phase 147 complete — owner adjudication resolved (D-89 red → chase next milestone), v3.21.5 published, awaiting UAT / milestone close
Last activity: 2026-12-05 — phase verified PASSED (14/14 must-haves, CI-01+HYG-01 satisfied); publication approved: main pushed to 680cb4c7, tag v3.21.5→f326fde1, GHCR docker-publish green with FR-catalogue smoke; D-89 poll-family red adjudicated to deferred-items

Progress: [██████████] 100%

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
| Phase 147 P01 | 22m | 2 tasks | 3 files |
| Phase 147 P02 | 36m | 2 tasks | 4 files |
| Phase 147 P03 | 42m | 3 tasks | 7 files |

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
- [Phase 147]: PATCH ladder flake root cause PROVEN (147-PATCH-EVIDENCE.md): harness adopts a foreign child's /api/config answer (freePort probe-release window, adoption at elapsed=4ms with no owned listen output) → 409 accountExists at signup + `no such table` on the fixture DB — two failure points, one mechanism. Throttle Map is process-local; NO throttle defect (D-02 held, server.js byte-identical). Fix is test-only: readiness requires the spawned child's own successful listen output (3789ff34)
- [Phase 147]: backup overlap flake root cause PROVEN (147-BACKUP-EVIDENCE.md, Task 2 addendum): NOT disk-full, NOT a missing recorder (Phase 119 writer intact) — a committed skipped_overlap INSERT stays invisible to OTHER processes' sqlite connections until the writer connection checkpoints (reader PASSIVE log:0 vs writer FULL log:4, same instant). Overlap now deterministic (hold/release S3 sink, task-before-run ordering, future-window clock); row + next_run_at asserted via server API surfaces. server.js/db-adapter/export byte-identical to HEAD (D-02/D-08 held) (85428fa9)
- [Phase 147]: D-09 bar MET (147-GATES-EVIDENCE.md, SHA cad92698): PATCH ladder selector 20/20 green AND backup manual-overlap selector 20/20 green (40 named outcomes, zero flakes, zero retries), joint two-file run at concurrency 2 = 43/43 exit 0; D-10: tfa-multi-factor T2 never fired — deferral unchanged (e6830570)
- [Phase 147]: release candidate 3.21.5 staged LOCALLY (cad92698) — coordinated version-only bump across package.json, both package-lock fields, CHANGELOG heading, release-identity test; no tag, no push; publication is 147-04's blocking-human checkpoint. v3.21.5 confirmed unused locally and on origin before selection

### Blockers

- None.

### Watch items

- Flake root causes: group-mappings throttle-clock hypothesis RESOLVED in 147-01 (throttle innocent — wrong-child readiness proven; see 147-PATCH-EVIDENCE.md); backup-scheduler overlap cause PROVEN in 147-02 (cross-connection WAL-visibility lag — see 147-BACKUP-EVIDENCE.md; adapter-level fix DEFERRED, owner decision). Both fixes ×20-isolated-proven green in 147-03 (147-GATES-EVIDENCE.md)
- `switcherTarget` contract choice (prefixed vs slug-or-null) is a Phase 145 plan-time decision — wiki-i18n's 13 rows are the blast radius
- Environment: `/tmp` fills with stale `projects-*` fixture dirs and can make backup-scheduler fail spuriously; note for any gate run
- Phase 146 runs two file-disjoint items (e2e/wiki vs src/core/api.js) in one phase — checker should confirm disjointness at planning

## Session Continuity

**Last session:** 2026-12-05T13:05:00.000Z
**Stopped at:** Completed 147-04-PLAN.md
**Resume file:** None — Phase 147 all plans executed; publication done (main `680cb4c7`, tag `v3.21.5`→`f326fde1`, GHCR published). Open item: retained main-tip CI red (D-89 pollDb timeout flake on docs-only commit, identical bytes green at tag run) awaits owner adjudication.
