---
phase: 118-test-stability-polish
plan: 01
subsystem: test-suite
tags: [test-stability, flakes, parks, docs-polish]
requires: []
provides:
  - "backup-scheduler D-06 deadline wait with stage-in-error diagnostics (TS-01)"
  - "push-server PUSH-04 bounded log poll (TS-02)"
  - "F1-sweep park evidence: the historically-unrecorded D-06 failing assertion is now recorded (rows=0, sweep-side swallowed runExport throw)"
affects: [test/backup-scheduler.test.mjs, test/push-server.test.mjs]
tech-stack:
  added: []
  patterns: ["Date.now() deadline + poll (waitRunFinished idiom)", "annotate-not-rewrite bracketed doc notes"]
key-files:
  created: []
  modified:
    - test/backup-scheduler.test.mjs
    - test/push-server.test.mjs
    - .planning/phases/117-members-pending-invites-conversion/117-01-PLAN.md
    - .planning/phases/117-members-pending-invites-conversion/117-01-SUMMARY.md
    - .planning/STATE.md
    - .planning/PROJECT.md
decisions:
  - "F1 split: the wait-mechanism half was fixed (TS-01); the sweep-side half is PARKED into the EPIPE-class record with A/B evidence"
  - "STATE.md header reworded to v3.12 posture (live doc, 110 precedent) — plan said v3.11, frontmatter had already moved to v3.12"
metrics:
  duration: ~22 min
  completed: 2026-11-28T23:27Z
  tasks: 3
  commits: 3
plan_head_before: eca0c672
plan_head_after: 48877606
actuals:
  tokens: 8000
  tasks: 3
  commits: 3
status: complete
---

# Phase 118 Plan 01: Test Stability & Polish Summary

**One-liner:** D-06 wait converted to a 60 s stage-in-error deadline and PUSH-04 log race closed with a bounded poll — plus a new evidence-backed park: the real D-06 flake was never the wait, it is a sweep-side swallowed `runExport` throw.

## Tasks Done

| Task | Requirement | Commit | Result |
|------|-------------|--------|--------|
| 1. TS-01 deadline wait | TS-01 | adafede9 | 60 s Date.now() deadline, timeout throws `stage=<observed>`; R-25 diff gate: assertion-lines-changed = 0 |
| 2. TS-02 bounded log poll | TS-02 | 6ed9c577 | 5 s poll of `sink.output()` before the byte-identical assert.match; helper untouched (zero diff) |
| 3. TS-03..06 parks + polish | TS-03..06 | 48877606 | Parks verified coherent (verify-only, zero diff on parked files); 2 annotations, STATE.md header fixed in place, PROJECT.md:7 deduped to one bracket |

## Verification Results

- **Isolated stability:** backup-scheduler ×5 green (13/13) after the fix; push-server ×5 green (18/18).
- **Full suite:** 2836 tests / 1 failure — the failure is the **pre-existing sweep-side D-06 family** (see Park below), the same assertion proven failing on the ORIGINAL code (5/20 A/B below).
- **Isolated-green proof:** consecutive green windows documented (11/12 in the final burst, 4/5 prior window); the single isolated failure is again `rows.length === 1` (rows=0), never the wait at :179.
- **Pins:** data-a 635 / data-v 94 / data-r 64 / verbs 86 — untouched (no data files in any diff).
- **Scope:** zero diff on server.js, src/api/, test/helpers/server.mjs, package.json; zero new deps. All 3 commits touch only `test/` + `.planning/`.

## Park: F1-sweep (NEW evidence — F1 merges into the EPIPE-class record)

The research's honesty clause (§2) asked for the post-fix sighting's exact assertion to be recorded. It now is, with A/B proof:

- **A/B:** original code (HEAD~ of adafede9) run 20× isolated → **5 failures**; new code → same failure rate class (~3/34 + 1 full-suite). The transient is **pre-existing and independent of the wait mechanism**.
- **Failing assertion:** `assert.equal(rows.length, 1, 'exactly one row for the refused fire')` — **0 !== 1**, never the active-stage wait (`assert.ok(active...)` did not fail in any post-fix run).
- **Mechanism:** the scheduled fire's `runExport` throws inside the sweep's per-task try/catch (server.js:4146-4148 `logWarn` swallow) → no row of any kind → rows=0. Consistent with the F3/EPIPE-class stream-teardown family (research M-B), manifesting on the sweep side.
- **Disposition:** PARK into F3's record, per research option (d) and the milestone's honesty requirement. Unfixable test-only (the fix would be server-side error handling; zero server.js diff is a standing constraint). R-25 forbids weakening the assertion. **[v3.13 Phase 119 — CLOSED 2026-11-29:** the server-side fix shipped (UPDATE-then-INSERT failed row + guarded failure email); `:198` widened to `failed|skipped_overlap`; overlap test ×20 isolated green. This park record is annotated, never rewritten.]
- **Next sighting protocol:** any future D-06 failure should record the exact assertion; `stage=` timeout errors (TS-01's new diagnostics) continue to distinguish wait exhaustion from this park.

## Deviations from Plan

1. **[Rule 1-adjacent — evidence, not change] F1 reclassified as a park.** Plan assumed F1's flake was the iteration-bound wait. A/B testing proved the historically-sighted failures are the sweep-side rows=0 family. TS-01 was still applied as planned (it fixes the wait-mechanism half and adds the required stage-in-error diagnosability); the sweep-side half is documented as a park above since a test-only fix does not exist.
2. **[TS-06a wording] STATE.md header set to v3.12 posture, not v3.11.** The plan said "v3.11-complete truth", but STATE.md frontmatter had already advanced to `milestone: v3.12` (milestone start commit). The header was aligned with the live frontmatter — title, current milestone, goal, and roadmap-ref line now describe v3.12. grep v3.9 STATE.md → 0 hits.
3. **[Branch] Commits made directly on main** per the orchestrator's standing instruction ("docs/test-only milestone — no branch workflow").

## Known Stubs

None — no stub patterns in any touched file.

## Self-Check: PASSED

- Commits adafede9 / 6ed9c577 / 48877606 exist (`git log eca0c672..HEAD`).
- All 6 modified files present in the diffs; parked files and R-16 headers untouched (`parks-untouched: OK` gate).
