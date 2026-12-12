---
gsd_state_version: "1.0"
milestone: v3.27
milestone_name: Everything Carried
current_phase: 175
current_phase_name: Integrated Gate Re-Freeze & Release
status: complete
stopped_at: Phase 175 sealed — MILESTONES/STATE/ROADMAP closed against the gate row (tag follows in the release task)
last_updated: "2026-12-12T12:44:00Z"
last_activity: 2026-12-12
last_activity_desc: Phase 175 executed — gate re-frozen (3648/3614/0/34, predicted == observed), sealed tree proven byte-identical, records sealed
state_head: c47fae71828e013a84449ca72913bce893996617
progress:
  total_phases: 5
  completed_phases: 5
  total_plans: 22
  completed_plans: 22
  percent: 100
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-10)

**Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace — hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres.
**Current focus:** Phase 175 — Integrated Gate Re-Freeze & Release

## Current Position

Phase: 175 (Integrated Gate Re-Freeze & Release) — COMPLETE
Plan: 3 of 3
Status: Milestone v3.27 sealed — release task tags `v3.27.0` (see 175-RELEASE.md)
Last activity: 2026-12-12 — Phase 175 executed — gate re-frozen, records sealed

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**
- Total plans completed: 22 (this milestone)
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 171 | 1 | 1 | ~35 min |
| 172 | 10 | - | - |
| 173 | 4 | - | - |
| 174 | 4 | - | - |
| 175 | 3 | 3 | - |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 171 P01 | 40 min | 5 tasks | 11 files |
| Phase 172 P04 | ~17 min | 3 tasks | 2 files |
| Phase 172 P05 | 12m | 2 tasks | 2 files |
| Phase 172 P06 | 12m | 2 tasks | 12 files |
| Phase 172 P07 | ~20 min | 2 tasks | 9 files |
| Phase 172 P08 | ~40 min | 3 tasks | 5 files |
| Phase 172 P09 | ~10 min | 2 tasks | 2 files |
| Phase 172 P10 | 14 min | 3 tasks | 8 files |
| Phase 173 P01 | 3 min | 3 tasks | 3 files |
| Phase 173 P02 | 3 min | 3 tasks | 2 files |
| Phase 173 P03 | 14 min | 3 tasks | 1 files |
| Phase 174 P01 | 3 min | 3 tasks | 4 files |
| Phase 174 P03 | ~10 min | 3 tasks | 4 files |
| Phase 174 P04 | ~8 min | 2 tasks | 2 files |

## Accumulated Context

### Decisions

- v3.27 shape is a strict byte-stability ladder with **one** gate re-freeze: 171 closure wave moves no product bytes → 172 product wave moves all of them (timer + ADM-02 GET) → 173 test-only pins against final `server.js` bytes → 174 evidence appended at the final candidate → 175 one seal + tag
- Pins are sequenced AFTER the product wave (research §8 reverses the architecture note): the `passTokenOk` pins are source-text shaped, and Phase 172 edits `server.js`
- ADM-02 rides the product wave: it moves `data-a`/`data-v` pins, so a separate phase would buy a second re-freeze for one GET
- Carried baseline: **3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0** (v3.27 close, candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, digest `7b68e6aa…`, allowance +2/−1 `ok: true`); QUAL-01 re-froze once with predicted = observed — see 175-PREDICTION.md and the MILESTONES.md v3.27 close entry
- Deny-list admission semantics are OUT (owner decision 2026-12-10); D89-01 reopen NOT authorized (2026-12-10) — QUAL-03 records the disposition, it does not run an attempt
- Timer MCP tools explicitly deferred (tools/list pin stays 64); timer state never enters the workspace doc
- [Phase 172]: 172-05: corrected listShape tri-state mapping (null door = fail-open = allowed:true/[]; empty Set = deny-all = false/[]) — off/denyAll distinguished by the allowed boolean alone, no payload widening (D-05 literal)
- [Phase 172]: 172-06: ack merges live in `src/core/time-ack.js`, a leaf importing NOTHING — api.js never imports store.js (pinned; T-172-23); keep-retry success toasts timerKept, a no-entry stop toasts timerStoppedNoTime (WR-06); switch discard flags the PRE-switch task via runningTimerTaskId(), never the success body; verbs.length stays 88 — the +1 → 89 is 172-07's timerState GET
- [Phase 172]: 172-07: the abandoned registry RECONCILES to the 172-04 GET list (never accumulates) and clears on every successful start — coherent because the start retires the rows server-side (172-04 step 3), so the next hydrate re-derives the same cleared set
- [Phase 172]: 172-07: WR-01 closes with go()'s teardown gated on !same && !sameProject — D-01 interpreted (per WR-01 disposition) as 'leaving the project/workspace'; a same-project tab switch keeps the bar. WR-05 closes with the RAW title in the a11y.timerStart interpolation, one escape at render. verbs.length pin now 89 (= api.js call sites; timerState GET is the phase's only net-new)
- [Phase 172]: 172-08: postHydrate({ timer = true }) is the ONE prefs+timer+views entry funnel; hydrateTimerNow is the lazy .catch-guarded import('./timer.js') (WR-02). The boot branch hydrates prefs+views via postHydrate({ timer: false }) before applyDeepLink and the TIMER via hydrateTimerNow() after it (IN-06) — { timer: false } has exactly one caller. Six funnels ride postHydrate (exact-count pin); pollNotifs is forbidden from it (pin i). verbs.length stays 89.
- [Phase 172]: 172-08: the hook chain for node:module register() is LIFO — real-timer-bar-loader.mjs must be registered LAST to run FIRST and short-circuit the executable hydrate pin's graph to real modules (realServed cascade Set) before timer-go-loader's path-keyed stubs match; the WR-01 render-graph stubs are untouched.
- [Phase 172]: 172-09: an archived project refuses the timer ENTRY, not the CLOSE — timerWriteStopEntry's archived branch returns { change: null } (deleted-task precedent), the already-issued 'stopped' flip commits, no entry/no activity row; DELIBERATE semantic change replacing 172-01/172-04's keyed-400 contract (unreachable-in-practice: the throw fired after the row flip and rolled it back, leaving the row open forever). START refusal + five doc-PUT refusals byte-identical; admins still log.
- [Phase 172]: IN-02 guard narrowed from the review's hoisted normalization — the existing act-length-gated site stays authoritative so a no-activity merge never grows the doc shape — Hoisting `if (!Array.isArray(doc.activity)) doc.activity = []` would materialize activity:[] on a doc that never had the key, changing the PUT doc shape on a no-op merge
- [Phase 172]: The dead-key scanner was left unchanged for WR-01 — findDeadKeys counts the composed toast.${…} prefix as keeping the namespace alive, so dead toast keys are only findable by reading call sites — Changing the scanner is out of this plan's scope; the reason is recorded in the SUMMARY for a future scanner task
- [Phase 173]: Falsification case slices the weakened fixture through routeWindow itself (proves pin AND slicer discriminate)
- [Phase 173]: routeWindow signature is (src, path) so the same helper slices fixture text as well as server.js
- [Phase 173]: Live header sweep covers missing/wrong/prefix-wrong x-reminder-token — the timing-safe helper's fail-closed paths
- [Phase 173]: PASS_ROUTES data-driven named cases: the three remaining routes ride one array + new RegExp loop — a future route is a one-line edit
- [Phase 173]: Wrapped fixture is prettier-ignore protected — prettier (printWidth 160) collapses the reflowed call on any --write pass, which would destroy the reflow-tolerance witness
- [Phase 173]: Witness asserts discrimination (strict single-line regex doesNotMatch) instead of only commenting it
- [Phase 174]: 174-01: fresh owner authorization 'Authorize — 13-slot budget (Recommended)' recorded verbatim; SC-1 predeclaration authored pre-launch (2+11=13, byte-identical admissibility); preflight archive-clean
- [Phase 174]: FLK-03 verdict at final candidate: terminal bounded negative re-affirmed (174: 13/13 cells, 0 qualifying reds; trigger verbatim)
- [Phase 174]: D89-01 record-only disposition: 2026-12-10 decision cited + faad086c join + no attempt manufactured
- [Phase 174]: 174-04: SC-5 closed as before/after archive pair (both snapshots empty); byte-neutrality vs candidate pin 4668091a proven; no --allow-archive-write in recorded invocations; AUDIT_HUNT_OK; suite count 237 unchanged
- [Phase 175]: gate re-frozen at candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` — 3648/3614/0/34, exit 0, digest `7b68e6aa…` unchanged, allowance +2/−1 `ok: true`, D-06 EMPTY; the pre-run prediction matched on every axis; byte-identity 1,273 files / `1bfb3fbc…`; run 1 red lint/format → D-14 halt → owner-authorized assertion-neutral fix (`da66fe9e`) → run 2 green (both rows append-only in the manifest)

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

Last session: 2026-12-12T12:44:00Z
Stopped at: Phase 175 sealed — MILESTONES/STATE/ROADMAP closed against the gate row (tag follows in the release task)
Resume file: None

## Operator Next Steps

- Milestone v3.27 sealed — run `/gsd-complete-milestone` (it writes QUAL-01's REQUIREMENTS flip and PROJECT.md's shipped record, per the D-18 note in MILESTONES.md)
