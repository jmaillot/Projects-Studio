---
gsd_state_version: "1.0"
milestone: v3.22
milestone_name: Wiki UX Gaps & Flake Chase
current_phase: 153
current_phase_name: Close-Out Gate & Release Publication
status: held_publication_red
stopped_at: Phase 153 plan 03 executed the approved atomic push (feefd23b main + annotated v3.22) — tag run green, main run RED on D-89 CI recurrence; CLOSURE HELD
last_updated: "2026-12-06T10:20:00.000Z"
last_activity: 2026-12-06
last_activity_desc: Phase 153 plan 03 — one atomic push executed at feefd23b (provenance proven: digest sha256:4b1e1a45…, OCI revision == candidate); main-push run red on D-89 recurrence; closure held per D-07
state_head: 7370404904f3574a09d13dac3ead2b0666a2b8f7
progress:
  total_phases: 6
  completed_phases: 0
  total_plans: 8
  completed_plans: 8
  percent: 0
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.22 Wiki UX Gaps & Flake Chase (started 2026-12-05) — Phases 148-153
- **Current focus:** v3.22 roadmap created (6 phases, 6/6 requirements mapped) — next step `/gsd-plan-phase 148`; phases 148-151 are parallel-safe (disjoint file sets), 152 gates on both diagnoses, 153 is the close-out gate

## Current Position

Phase: 153 (Close-Out Gate & Release Publication) — PUBLICATION EXECUTED, CLOSURE HELD
Plan: 153-03 push executed (release refs live at feefd23b); main-run CI red blocks close-out (2/3 plans done, 03 held open)
Status: HELD — tag run 47635835715 fully green (incl. docker-publish, digest sha256:4b1e1a45…, OCI revision == candidate); main run 47635835842 build FAILED on D-89 site under CI load (1 fail, footer 3384/3350/1/0/33); no rerun/retag/force; PROJECT/ROADMAP baseline sync + audit routing deferred until both runs green
Last activity: 2026-12-06 — Phase 153 plan 03: atomic push 09:57:22Z exit 0; publication side effects disclosed and preserved; phase open pending owner decision on D-89 CI recurrence

## Performance Metrics

- Suite baseline: 3371 tests / 3339 pass / 0 fail / 32 skipped (improved-only sync at Phase 147 close-out, `f326fde1`; prior record 3368/0/32 retained in history)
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
| Phase 148 P01 | 35m | 3 tasks | 6 files |
| Phase 148 P02 | 25m | 2 tasks | 4 files |
| Phase 149 P01 | 13 min | 3 tasks | 2 files |
| Phase 150 P01 | 25m | 3 tasks | 2 files |
| Phase 150 P02 | 20m | 2 tasks | 2 files |
| Phase 151 P01 | 25min | 2 tasks | 1 files |
| Phase 151 P02 | 40min | 3 tasks | 4 files |
| Phase 151 P01 | 25min | 2 tasks | 1 files |
| Phase 152 P01 | 21min | 2 tasks | 2 files |
| Phase 153 P01 | ~16min | 2 tasks | 6 files |
| Phase 153 P02 | ~6min | 2 tasks | 1 files |

## Requirements Coverage (6/6 mapped)

| Phase | Requirements |
|-------|--------------|
| 148 | WUX-01, WUX-02 |
| 149 | FLK-01 |
| 150 | FLK-02 (diagnostic half) |
| 151 | STO-01 |
| 152 | STO-02, FLK-02 (fix half) |
| 153 | (integration gate — validates all six) |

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
- [Phase 148]: Search copy lives in SEARCH_COPY {en,fr} in-file catalogue; src/wiki/search.js added to i18n-scan EXCLUDED_FILES (wiki decoupled-catalogue discipline)
- [Phase 148]: 404 crumbHomeLabel is an explicit renderPage opt threaded only from wikiNotFoundPage (no || fallback); wikiNotFoundPage slug param defaulted
- [Phase 149]: T2 determinism via capture-then-replay with exact step-identity assert; T2b N+1 contrast; x20 harness selector '^T2:|^T2b:' (regex '^T2:' alone misses T2b)
- [Phase 150]: D-89: probeRow optional config captures raw run rows in fork bundles (predicate-filtered read alone hides status/stage)
- [Phase 150]: D-89 diagnosis: honest non-reproduction under D-07 protocol (1 natural + 10 isolated + 3 concurrency-2, all green); red retained, not fixed
- [Phase 151]: 151-01: harness written as one file; tracer+driver share commit d7f2dc1b
- [Phase 151]: STO-01 VERDICT REFUTED: 40 faithful-replay attempts non-reproducing; STO-02 collapses to no-adapter-change; 147 watch item in deferred-items
- [Phase 152]: STO-02 recorded "no adapter change required" (152-DISPOSITION.md): D-05 fresh-tree control 5/5 immediate visibility on 4ca6e874; historical accounting 44 rows / 40 faithful attempts / zero reproductions (4 earlier controls) — conflicting totals not propagated
- [Phase 152]: FLK-02 diagnosed-and-retained: four hypotheses UNRESOLVED (no capture in Phase 150), poll contract 3/0 + 1/2 intact, D-89 item live, next terminal bundle escalates to @jmaillot; upload-transient isolation gap explicitly undocumented, handed to Phase 153
- [Phase 152]: Phase 153 handoff: intentional default-off WAL skip is the 33rd suite skip — reconcile ≤32 gate against actual npm test enumeration before sign-off
- [Phase 153]: wiki parity baseline = peeled v3.21.5 f326fde1 (not the pre-145 pin); semantic version-exempt lock gate replaced 145's raw cmp; first compare FAIL diagnosed as comparator crumb-splice omission (not a candidate delta) — comparator fixed, baseline capture immutable, re-run green
- [Phase 153]: candidate pins are authoritative — data-a 634 / data-v 96 / data-r 64 / verbs 86 (STATE's data-v 95 prose stale); zero DDL/adapter/storage paths in the milestone diff; dependency maps + version-exempt lock deep-equal f326fde1

### Blockers

- **Phase 153 closure HELD (2026-12-06, 153-03):** release refs + image published at candidate `feefd23b` (annotated `v3.22`, GHCR `sha256:4b1e1a45…`, OCI revision == candidate), but the main-push CI run 47635835842 attempt 1 is red — `build`/`npm test` 1 fail = retained D-89 site recurring under CI load (`pollDb` 60 s timeout, `test/restore-instance.test.mjs:617`; footer 3384/3350/1/0/33). D-07 hard-holds on red: no rerun/retag/force/cleanup; 153-03-03 baseline sync + audit routing deferred until a publication attempt achieves both green runs. Owner decision required on the D-89 CI recurrence (next terminal bundle → @jmaillot).

### Watch items

- Flake root causes: group-mappings throttle-clock hypothesis RESOLVED in 147-01 (throttle innocent — wrong-child readiness proven; see 147-PATCH-EVIDENCE.md); backup-scheduler overlap cause PROVEN in 147-02 (cross-connection WAL-visibility lag — see 147-BACKUP-EVIDENCE.md; adapter-level fix DEFERRED, owner decision). Both fixes ×20-isolated-proven green in 147-03 (147-GATES-EVIDENCE.md)
- `switcherTarget` contract choice (prefixed vs slug-or-null) is a Phase 145 plan-time decision — wiki-i18n's 13 rows are the blast radius
- Environment: `/tmp` fills with stale `projects-*` fixture dirs and can make backup-scheduler fail spuriously; note for any gate run
- Phase 146 runs two file-disjoint items (e2e/wiki vs src/core/api.js) in one phase — checker should confirm disjointness at planning

## Session Continuity

**Last session:** 2026-12-06T09:28:00.000Z
**Stopped at:** Phase 153 plan 03 — approved atomic push executed at feefd23b; tag run green, main run RED (D-89 CI recurrence); closure held per D-07/D-08
**Resume file:** .planning/phases/153-close-out-gate-release-publication/153-03-SUMMARY.md

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| deferred_items | 146/deferred-items.md: backup-scheduler:171 flake + stale baseline — RESOLVED by Phase 147 (root-caused WAL-visibility lag, ×20 proof; baseline synced 3371/0/32); superseded note added to entry | resolved-by-147 | 2026-12-05 | v3.21 |
| deferred_items | 147/deferred-items.md: D-89 restore-instance pollDb timeout flake — owner decision: chase next milestone | acknowledged | 2026-12-05 | v3.21 |
| deferred_items | 147/deferred-items.md: db-adapter node:sqlite WAL-visibility quirk (architectural, owner decision) | acknowledged | 2026-12-05 | v3.21 |
| seeds | SEED-261203-7kp (start/stop timer) | dormant | 2026-12-05 | v3.21 |
| uat_gaps | 143/143-UAT.md (archived v3.19) | passed-with-findings | 2026-12-05 | v3.21 |
