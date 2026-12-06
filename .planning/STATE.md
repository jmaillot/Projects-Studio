---
gsd_state_version: "1.0"
milestone: v3.22
milestone_name: Wiki UX Gaps & Flake Chase
status: Awaiting next milestone
stopped_at: Phase 153 complete, ready to plan Phase 148
last_updated: "2026-12-06T12:46:46.662Z"
last_activity: 2026-12-06
last_activity_desc: Milestone v3.22 completed and archived
state_head: 777496e81a34c62661e0a2128d229e314a574a46
progress:
  total_phases: 6
  completed_phases: 6
  total_plans: 11
  completed_plans: 11
  percent: 100
current_phase: 148
current_phase_name: Wiki UX — Search Empty State & 404 Breadcrumb
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** None — v3.22 shipped 2026-12-06 (tag v3.22 → feefd23b); see .planning/PROJECT.md (updated 2026-12-06)
- **Current focus:** Planning next milestone via `/gsd-new-milestone` — standing candidates: four routed transient flakes (suite-stabilization chase), D-89 retained item (probe seam repaired post-audit, commit 40d7655a; awaiting next occurrence), upload isolation `isolated-result-unknown`, Phase 147 WAL watch; seeds dormant

## Current Position

Phase: Milestone v3.22 complete
Plan: —
Status: Awaiting next milestone
Last activity: 2026-12-06 — Milestone v3.22 completed and archived

## Performance Metrics

- Suite baseline: **3384 tests / 3351 pass / 0 fail / 33 skipped** (local qualifying run at the v3.22 candidate `feefd23b`, exit 0; 33 = 32 + the named intentional default-off `GSD_WAL_TRACE` harness skip per D-01; prior record 3371/3339/0/32 at v3.21 close, `f326fde1`) — CI main-push run footer 3384/3350/**1**/0/33 is the owner-accepted environment-class D-89 recurrence, documented retained, not a baseline change
- Zero new runtime dependencies · zero DDL · zero pin moves (milestone-wide constraints)
- Pins: data-a 634 / data-v 96 / data-r 64 / verbs 86 [v3.22 close-out: data-v corrected 95 → 96 — the candidate-read pin is authoritative (153-EVIDENCE §4c: `assert.equal(v, 96, 'data-v sites')`); no pin/test expectation moved in the milestone diff]
- Lint/format: already verified green on current tree (research, 2026-12-04) — HYG-01 is verify-and-record, not fix work; re-verified green at the v3.22 candidate (153-EVIDENCE §4a, exit 0)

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
| Phase 153 P03 | ~80min | 3 tasks | 4 files |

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
- [Phase 153]: owner accepted the D-89 CI-load recurrence at publication as environment-class evidence ("Accept & close out", verbatim) — finding stays diagnosed-and-retained (four hypotheses unresolved, poll contract 3/0 + 1/2, terminal bundle → @jmaillot), upload isolation stays `isolated-result-unknown`; publication closure rests on the tag-run green (47635835715) + digest/OCI provenance; remote refs final

### Blockers

None. [v3.22 153-03 hold RESOLVED 2026-12-06: owner accepted the D-89 CI-load recurrence (main run 47635835842 attempt 1, `pollDb` 60 s timeout at `test/restore-instance.test.mjs:617`) as environment-class evidence — closure released, close-out executed. The finding stays RETAINED (never relabeled fixed); next terminal bundle still routes to @jmaillot; original record: release refs + image published at candidate `feefd23b` (annotated `v3.22` `4ae56f19`, GHCR `sha256:4b1e1a45…`, OCI revision == candidate); no rerun/retag/force/cleanup was performed at any point.]

### Watch items

- Flake root causes: group-mappings throttle-clock hypothesis RESOLVED in 147-01 (throttle innocent — wrong-child readiness proven; see 147-PATCH-EVIDENCE.md); backup-scheduler overlap cause PROVEN in 147-02 (cross-connection WAL-visibility lag — see 147-BACKUP-EVIDENCE.md; adapter-level fix DEFERRED, owner decision). Both fixes ×20-isolated-proven green in 147-03 (147-GATES-EVIDENCE.md)
- `switcherTarget` contract choice (prefixed vs slug-or-null) is a Phase 145 plan-time decision — wiki-i18n's 13 rows are the blast radius
- Environment: `/tmp` fills with stale `projects-*` fixture dirs and can make backup-scheduler fail spuriously; note for any gate run
- Phase 146 runs two file-disjoint items (e2e/wiki vs src/core/api.js) in one phase — checker should confirm disjointness at planning

## Session Continuity

**Last session:** 2026-12-06T11:05:00.000Z
**Stopped at:** Phase 153 complete, ready to plan Phase 148
**Resume file:** None — next step for the orchestrator: `/gsd-audit-milestone v3.22` (post-publication audit per D-14; supply `153-EVIDENCE.md`, run URLs 47635835715 / 47635835842, digest `sha256:4b1e1a45…`)

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| deferred_items | 150/deferred-items.md: D-89 hypothesis table (4 rows: producer/observer/identity/WAL-invisibility) — UNRESOLVED by design pending a discriminating capture; 2026-12-06 captures recorded (CI 47635835842 degraded legs, induced smoke post-repair fully discriminating); observer-error downgraded unlikely-during-poll | acknowledged-resolved-by-decision (stays live until capture) | 2026-12-06 | v3.22 |
| deferred_items | 150/deferred-items.md: D-89 retained item — first live occurrence captured (degraded probe legs); `asReaderApi` seam repair shipped + smoke-proven same-day; RETAINED, NOT FIXED — next occurrence's bundle routes to @jmaillot | acknowledged-resolved (repair shipped, retained) | 2026-12-06 | v3.22 |
| deferred_items | 150/deferred-items.md: pollDb helper unification — DECIDED: still two copies, no third appeared, decision stands | acknowledged-resolved-by-decision | 2026-12-06 | v3.22 |
| deferred_items | 150/deferred-items.md: restore-overwrite:882 restore_lock transient — ROUTED to next milestone's suite-stabilization chase (v3.12/147 protocol) | acknowledged-routed | 2026-12-06 | v3.22 |
| deferred_items | 149/deferred-items.md: groups-config-api EADDRINUSE :35055 transient — ROUTED to next milestone's suite-stabilization chase | acknowledged-routed | 2026-12-06 | v3.22 |
| deferred_items | 151/deferred-items.md: restore-overwrite:1003 outbox-claims transient — ROUTED to next milestone's suite-stabilization chase | acknowledged-routed | 2026-12-06 | v3.22 |
| deferred_items | 151/deferred-items.md: WAL-visibility watch item — DECIDED: standing gated harness + watch condition is the final disposition | acknowledged-resolved-by-decision | 2026-12-06 | v3.22 |
| deferred_items | 151/deferred-items.md: uploadTooLarge 413 same-SHA CI transient — ROUTED to next milestone's suite-stabilization chase | acknowledged-routed | 2026-12-06 | v3.22 |
| deferred_items | 146/deferred-items.md: backup-scheduler:171 flake + stale baseline — RESOLVED by Phase 147 (root-caused WAL-visibility lag, ×20 proof; baseline synced 3371/0/32); superseded note added to entry | resolved-by-147 | 2026-12-05 | v3.21 |
| deferred_items | 147/deferred-items.md: D-89 restore-instance pollDb timeout flake — owner decision: chase next milestone | acknowledged | 2026-12-05 | v3.21 |
| deferred_items | 147/deferred-items.md: db-adapter node:sqlite WAL-visibility quirk (architectural, owner decision) | acknowledged | 2026-12-05 | v3.21 |
| seeds | SEED-261203-7kp (start/stop timer) | dormant | 2026-12-05 | v3.21 |
| uat_gaps | 143/143-UAT.md (archived v3.19) | passed-with-findings | 2026-12-05 | v3.21 |

## Operator Next Steps

- Start the next milestone with /gsd-new-milestone
