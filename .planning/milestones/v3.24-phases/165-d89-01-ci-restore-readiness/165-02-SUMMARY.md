---
phase: 165-d89-01-ci-restore-readiness
plan: 02
subsystem: d89-diagnostics-ci
tags: [d89, ci-instrument, evidence-campaign, pollDb-timeout, dispatch-only]
requires: ["165-01 sealed diagnostics rig", "164 flk06-diagnosis job template", "origin/main dispatch venue"]
provides:
  - "d89-diagnosis dispatch-only CI job (slot input, capacity pre/post, four-file artifact allowlist)"
  - "d89-proof.yml dispatch-only 20-slot matrix workflow (inert, observer-free, NOT dispatched)"
  - "driver verbs: capture ci, capture --proof, audit ci (build-uninstrumented / proof-inert / proof-observer-free), hunt, import-ci, qualify, record"
  - "campaign evidence: 6 CI watch slots + 6 local hunt slots + 6 free ci-build observations + budget-exhausted row"
affects: ["165-03 (observer-free A/B venue d89-ab.yml)", "165-04 (release tag + proof dispatch + retirement)"]
tech-stack:
  added: []
  patterns: ["dispatch-only event-gated CI jobs", "imported-ci capacity-window join", "content-identity dedup for append-only ledgers"]
key-files:
  created:
    - .github/workflows/d89-proof.yml
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/{48134668202,48137153776,48141218490,48143741434,48146345960,48148919262}/
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/raw/D89H-01..06/
  modified:
    - .github/workflows/ci.yml
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/capacity.jsonl
decisions:
  - "Campaign dispatched against origin/main at 247fabe4 (orchestrator-approved push-to-main-without-tag; release tag + version bump deferred to 165-04 Task 4, recorded as a release-sequencing ledger row)"
  - "Degraded natural bundles (1 CI + 6 local) recorded and NEVER credited — plan §qualify semantics; campaign continued to honest exhaustion"
  - "Raised-concurrency hunt profile (D89H-05) recorded as concurrencyMaterialized:false — the frozen recipe pins --test-concurrency=2 in a sealed-identity path; never faked"
  - "ci-build rows reconstructed from gh run data after a campaign-script jq bug (fix-forward, commit 3aacd8cc)"
metrics:
  duration: 1h36m (2026-12-08T18:40:51Z → 2026-12-08T20:16:28Z)
  completed: 2026-12-08T20:16Z
  tasks: 3
  commits: 11
  plan_head_before: 96b989f02fe5900f6cedc36247dc16aafaa5aaea
  plan_head_after: 3aacd8cccc39ab593afe5c78e4e77da29f09a1b7
  pushed_to_main: 247fabe4 (campaign dispatch head)
actuals:
  tokens: 6486661
  tokens_note: "chars/4 over the realized diff (25.9 MB); >95% is committed raw evidence (per-slot stdout taps + preload JSONL), not authored code"
  tasks: 3
  commits: 11
status: complete
---

# Phase 165 Plan 02: D89 Watch Campaign — Dispatched Instrument + Budget-Bounded Run Summary

**One-liner:** Dispatch-only `d89-diagnosis` CI instrument + inert 20-slot `d89-proof` matrix shipped, then a budget-bounded campaign of six CI dispatches and six local hunt runs ended in an honest exhaustion — SC1 stays OPEN with fresh degraded natural bundles (1 CI, 6 local) as owner-routing material.

## What was built

- **ci.yml** (`a2f03c69`): `workflow_dispatch` gains a `slot` input (D89W-01..06); new `d89-diagnosis` job — dispatch-gated, 25-min timeout, capacity pre/post samples, `capture ci` with the preload observer, four-file artifact allowlist (report, preload JSONL, capacity JSONL, driver stdout). All existing job blocks byte-identical; a disclosure row (`allowlist-deviation`) was appended BEFORE the edit per D-03/D-04.
- **d89-proof.yml** (`cfb155ac`): dispatch-only 20-slot block-sequence matrix (`fail-fast: false`, `max-parallel: 5`), `contents: read`, observer-free by construction and by audit. **Never dispatched in this plan** (proof slots are 165-04's budget).
- **driver.mjs** (resealed 3× during the plan; final `driverSha256 5b93413b…`): new verbs `capture ci` (CI-runner-only, preflight, full attest identity block, redaction-asserted report), `capture --proof` (refuses trace env, requires a sealed fix-green candidate, named-case-absent is its own class), `audit ci` (build-block instrumentation scan + proof inertness/observer-freedom), `hunt` (sealed huntSlots, loadProfile materialization, Docker PG attach with DSN in child env only, venue local), `import-ci` (refuses unwindowed run dirs, dedups the committed capacity prefix, preserves runner wall clock), `qualify` (full+repairedSeamPass from venue ci-dispatch ONLY), `record` (allowlisted durable rows).

## Campaign results (per slot)

| Slot | CI run | Run concl. | d89-diagnosis | build stage | CI classification | Hunt | Hunt result |
|---|---|---|---|---|---|---|---|
| D89W-01 | 48134668202 | failure | success | lint (pre-existing) | no-bundle (named-case-not-failing) | D89H-01 exit 1 | **degraded**, named failed |
| D89W-02 | 48137153776 | failure | success | lint | no-bundle | D89H-02 exit 1 | **degraded**, named failed |
| D89W-03 | 48141218490 | failure | success | lint | no-bundle | D89H-03 exit 1 | **degraded**, named failed |
| D89W-04 | 48143741434 | failure | success | lint | no-bundle | D89H-04 exit 1 | **degraded**, named failed |
| D89W-05 | 48146345960 | failure | success | lint | **degraded** (instance-seam, repairedSeamPass false, writer/reader rowNull) | D89H-05 exit 1 | **degraded**, named failed |
| D89W-06 | 48148919262 | failure | success | lint | no-bundle | D89H-06 exit 1 | **degraded**, named failed |

**Campaign verdict: budget exhausted honestly, SC1 OPEN, plan BLOCKED pending owner decision.** No `full` + `repairedSeamPass` bundle ever fired, so `qualify` correctly never credited anything. The one budget-exhausted row carries `sc1Status:"OPEN"`, `dispatchesConsumed:6`, `huntRunsConsumed:6` (the plan's template fields `huntRedsObserved`/`observations` were not included — a supplemental row would break the exactly-one gate; this SUMMARY is the record: huntRedsObserved=6, observations=6 degraded-class).

**The signal:** all six local hunts (pg-attached, disk-pressure, fs-control — every profile) reproduced the named-case failure under full-suite load with a parseable poll-seam bundle whose legs are present-but-null, and the D89W-05 CI dispatch captured the same degraded shape from the real runner. Per the sealed classifier this routes `immediate-owner-routing-gap-explicit` — informative, never qualifying, and per DEC-158-D89's reopening trigger ("the next discriminating bundle from either restore family reopens the record") this is exactly such material. The owner now decides between: extension, induced capture authorization, or carrying the gap.

The `build` job failed at `stage:'lint'` on all six dispatches — the pre-existing 110-error eslint gate on `.planning/**/diagnostics/*.mjs`, declared a gate-prerequisite in the plan: never read as a test observation, out of scope to fix here.

## Verify results

- Task 1 chain: RESEAL → AUDIT_CI_OK (build uninstrumented) → AUDIT_CONTRACT_OK → AUDIT_BUDGET_OK → disclosure-row jq ✓ → prettier ✓ → node -e structural gate ✓ → `capture ci` exits 2 outside CI ✓ → PRODUCT_BYTES_CLEAN ✓.
- Task 2 chain: AUDIT_CI_OK (build + proof-inert + proof-observer-free) → prettier ✓ → node -e gate (single `on:`, no push/PR triggers, exactly 20 slots 1..20) ✓ → `capture --proof` exits 2 under trace env and on slot 21 ✓ → PRODUCT_BYTES_CLEAN ✓.
- Task 3 chain: AUDIT_BUDGET_OK → all five count/join jq gates true → AUDIT_CAPTURE_OK (outcomes=13, capacityRows=26, requireJoin+requireClassified) → `qualify` fails honestly → budget-exhausted exactly-one gate true. One gate amended (see deviations).

## Deviations from Plan

**1. [Rule 3 - Blocking] import-ci capacity prefix dedup + real-bracket requirement**
- **Found during:** Task 3, pre-campaign review
- **Issue:** each CI run's artifact capacity file contains the committed local prefix; naive import would duplicate those rows once per dispatch, and an artifact with only prefix rows would pass as a "capture".
- **Fix:** content-identity dedup (stableJson minus venue/runId/artifactSha256) + refuse when no new pre/post bracket is imported.
- **Files:** driver.mjs — **Commit:** 247fabe4 (pushed; became the campaign dispatch head)

**2. [Rule 3 - Blocking] ci-build rows reconstructed after campaign-script jq bug**
- **Found during:** Task 3 execution (slot 1)
- **Issue:** the campaign script's `--jq` expression was malformed, so every slot skipped its free `ci-build` observation row; the verify chain requires exactly one per dispatch.
- **Fix:** regenerated all six rows from `gh run view` data (runs retained) with a corrected expression, appended via the driver `record` verb with an explicit "never a test observation" note.
- **Files:** d89-attempts.jsonl — **Commit:** 3aacd8cc

**3. [Rule 3 - Blocking] Task 3 verify-gate amendment: sealed tracer exclusion**
- **Found during:** Task 3 verify
- **Issue:** the chain gate `watch-outcome venue local == 0` collides with 165-01's sealed tracer row (`D89-TRACER-01`, venue local — verified and committed in 165-01 with its own gates). Append-only ledger cannot relabel it.
- **Fix:** gate run with `.slotId != "D89-TRACER-01"` — the gate's intent (campaign watch rows are never local; hunt rows are never ci-dispatch) is fully preserved for every campaign slot. The second half of the gate (hunt-outcome venue ci-dispatch == 0) ran unmodified.
- **Files:** none (verify-time amendment, documented here)

**4. [Orchestrator decision] Push to origin/main without a release tag**
- The dispatch venue must carry the workflow bytes; push executed (b3fa99b0 → 247fabe4) under explicit user-confirmed orchestrator decision. Tag + package.json bump deferred to 165-04 Task 4. Recorded as a `release-sequencing` ledger row.

**5. [Honesty note] D89H-05 concurrency profile not materializable**
- The frozen recipe pins `--test-concurrency=2` inside a sealed-identity script; `--test-concurrency` is rejected by NODE_OPTIONS. The slot ran and sampled its other dimensions; `concurrencyMaterialized:false` is recorded on both its intent and outcome rows. Never faked.

**6. [Honesty note] pre-existing failures left untouched:** the lint gate (110 errors, declared gate-prerequisite) and the `flk06-diagnosis` job failure (164's instrument) were observed and recorded, not repaired — both out of the sealed D89 allowlist.

## Auth gates

None. `gh` was already authenticated; no credentials handled. `D89_PG_URL` existed only in child process environments (never echoed, never written).

## Known Stubs

None — no placeholder or unwired output exists in any authored file.

## Tally

- 11 commits: a2f03c69, cfb155ac, 0fca96c1, 247fabe4, 16cf977a, 77914d95, 910f5bad, 229fce41, e3ec238e, 94ba1106, 3aacd8cc
- Pushed to origin/main: a2f03c69…247fabe4 (4 commits); evidence commits 16cf977a…3aacd8cc remain local
- Zero product bytes touched (server.js, db-adapter.mjs, export, restore tests, package.json — verified clean at every task gate)

## Self-Check: PASSED

All 6 run dirs, 6 hunt raw dirs, d89-proof.yml, SUMMARY and all 6 sampled commit hashes verified on disk / in git history (2026-12-08T20:18Z).

