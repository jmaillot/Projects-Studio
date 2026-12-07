---
phase: 163-flk-04-restore-lock-lifecycle
plan: 01
subsystem: diagnostics/evidence-rig
tags: [flk-04, fail-first, flake-evidence, restore-lock, 156-harness-reuse]
requires:
  - "Phase 156 diagnostics harness (milestone, reused as-is per D-07)"
  - "Sealed 160 CONTRACTS §FLK-04 (candidate pin 7a6eb2a4, fail-first qualification)"
  - "Reopened FLK-04 budget ruling (2026-12-06, via 159-LEDGER)"
provides:
  - "Phase 163 diagnostics harness (capture-lock.mjs + driver.mjs + reader-preload.mjs) with D-09 token-identity capture schema"
  - "Sealed 163-EVIDENCE-MANIFEST.jsonl (3 identity-complete clean-release rows + honest-negative budget-exhausted row + diagnosis seal)"
  - "163-DIAGNOSIS.md — sealed gate note over 163-02/163-03 (gate CLOSED)"
affects:
  - "163-02 / 163-03 (gated: no product-byte edit authorized by this evidence)"
tech-stack:
  added: []
  patterns: ["156 boundary-capture harness reuse (D-07)", "append-only intent/outcome budget ledger (P4/P5)", "identity-complete-or-invalid manifest bar (D-09)", "sha256 seal row pinning diagnosis bytes (D-08)"]
key-files:
  created:
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/reader-preload.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/capture-attempts.jsonl
    - .planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md
  modified: []
decisions:
  - "D-09 identity field names (planner Discretion): runIdToken / claimCas / committedRelease / actual882Read / inProcessCompletion on the joined row, enforced by requireIdentityComplete()"
  - "Qualifying red := TAP red at :882 AND classification 'late' (the RESEARCH fact-2 target shape)"
  - "Observer-fault launches consume slots honestly (P4) — no rerun manufactured after the chase-scratch defect"
  - "Gate stays CLOSED on the honest negative — 163-02/163-03 blocked pending an owner ruling (fresh budget or predeclared alternative capture shape)"
metrics:
  duration: "single session (2026-12-08)"
  completed: "2026-12-08"
status: complete
actuals:
  tokens: 17000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: f61ca76a3aa7bc16812e6b657ccea849975c9146
plan_head_after: 0138d6e7cd1d2f9a81e1c7138106f211c5719db0
estimate:
  tokens: 70000
  tasks: 3
---

# Phase 163 Plan 01: Fail-First Evidence Rig (FLK-04) Summary

**One-liner:** 156 boundary-capture harness extended with D-09 token-identity fields; the reopened FLK-04 budget ran to honest exhaustion (30/30 traced isolated slots, zero `:882` reds — all observed lifecycles `clean-release`) and a sha256-sealed diagnosis note now GATES 163-02/163-03 in the CLOSED state.

## What shipped

- **Diagnostics trio** (`.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/`): capture-lock.mjs (156 adapter copy — classification vocabulary + redaction guard byte-identical, verified by diff; added the D-09 identity block + `requireIdentityComplete()`), reader-preload.mjs (verbatim 156 copy, both SQLite statement planes), driver.mjs (163 driver: baseline-integrity refusal on dirty product bytes AND candidate-pin drift, passive-first reference run, append-only intent/outcome budget ledger, chase loop with per-attempt scratch + circuit breaker, `seal-diagnosis`, `audit diagnosis`).
- **Evidence** (`evidence/`): capture-attempts.jsonl (30 slots, every launch intent-before/outcome-after, P4 first-attempt outcomes retained); 163-EVIDENCE-MANIFEST.jsonl sealed with the diagnosis sha256 as line 1.
- **163-DIAGNOSIS.md**: sealed gate note — SC1 discrimination (late/ineffective/foreign/invisible) mapped byte-aligned to the frozen 156 vocabulary; three verbatim root-cause surfaces (server.js:6940-6947 userId CAS · export/restore.js:1879-1892 + :2122 finish-then-release · :1917-1923 silent best-effort catch); identity-complete joins of 3 `clean-release` rows; budget 30/30 slots, 1/2 session-cycles.

## Verify results

| Gate | Result |
|---|---|
| Task 1 `capture --single --require-identity-fields` | ✅ PASS (slots 2 & 3 identity-complete; re-run at the tracer feedback gate) |
| Task 1 verify chain (driver + tracked bytes + diagnosis-sha clause) | ✅ PASS (sha clause satisfied once Task 3 landed — see Deviation 4) |
| Task 2 seal clause (`.[0].kind=="seal"`, sha256 match) | ✅ PASS — seal `1b53abed21480cd6dadd12a5f97de68a50269a738e3b119752370da635834af8` |
| Task 2 zero-FLK-05 clause (SC3) | ✅ PASS — zero FLK-05 rows |
| **Task 2 qualifying clause** (`qualifying==true` FLK-04 row) | ❌ **FAIL — honest negative**: the qualifying red was never captured (30/30 budget exhausted, zero TAP reds). This is the plan's predeclared budget-exhaustion path (D-07: never relax/extend). **Checkpoint to owner required — the D-08 gate stays CLOSED.** |
| Task 3 `audit diagnosis --require-gated --budget-check` | ✅ PASS (`DIAGNOSIS_AUDIT_OK … budget=30/30 slots`) |

## The honest outcome (why the gate is CLOSED)

29/29 completed traced runs were TAP-green at the exact named case; the three observer-valid lifecycles all classified `clean-release` (release CAS committed before the actual `:882` read; done↔release land within the same millisecond in-process). The window the flake needs (finish-then-release, export/restore.js:1879-1892) closed before the isolated reader arrived 30/30 times — consistent with the 156 indeterminates (30/30 clean) and with the historical red originating under **full-suite load** (150-full-suite.log), not the isolated traced shape. The isolated traced shape may be structurally unable to reproduce the red; that is itself diagnostic signal for the owner's next ruling (e.g. a predeclared traced full-suite-load replay).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] capture-lock identity block ReferenceError**
- **Found during:** Task 1 (first traced run)
- **Issue:** `runIdToken: routeRunIdDigest` referenced a non-existent local (the 156 local is `routeRunId`) — driver crashed post-run during the join
- **Fix:** corrected to `routeRunId`
- **Files:** diagnostics/capture-lock.mjs · **Commit:** 0cce8338
- **Evidence cost:** slot 1 recorded honestly as a `harness-fault` outcome row (launch ran, join crashed)

**2. [Rule 1 - Bug] chase shared-scratch contamination + stale budget counter**
- **Found during:** Task 2 chase
- **Issue:** all chase iterations shared one rawDir → events/samples files accumulated across attempts → 27 identity-mismatch refusals; a stale in-loop ledger read kept labeling every slot `4` and let the loop run to the cap under a faulty observer
- **Fix:** per-attempt private `mkdtemp` scratch, budget re-read from the append-only ledger every iteration, 3-consecutive-refusal observer-fault circuit breaker
- **Files:** diagnostics/driver.mjs · **Commit:** e151d756
- **Evidence cost:** slots 4–30 consumed honestly as observer-fault refusals (TAP outcomes recorded per-run at capture time, all green — red detection never depended on the join plane; zero reds masked)

**3. [Rule 1 - Bug] inverted parse-shape check in seal/audit**
- **Found during:** Task 3 sealing
- **Issue:** `readJsonl` returns an array on success; seal/audit treated array as "corrupt line"
- **Fix:** inverted the checks
- **Files:** diagnostics/driver.mjs · **Commit:** 0138d6e7

### Plan-ordering deviation (documented, not a code fix)

**4. Seal/verify circularity** — Task 1's `<verify>` embeds a sha256-of-163-DIAGNOSIS.md clause and Task 2's seal clause pins the same note, but the note is Task 3's deliverable. Resolution: the operative capture gates ran at their tasks (Task 1 + tracer re-run); the seal row and the full verify chains were executed once the note existed (Task 3) and all pass at final HEAD. Task 3's done-criterion ("is sealed in the manifest (Task 2 verification)") anticipated exactly this ordering.

**5. Evidence artifacts committed with their producing task** — the plan's file lists named the trio / manifest / note; the append-only ledger and manifest rows are the tasks' own outputs and were committed alongside them for atomicity.

## Auth gates

None.

## Known Stubs

None — diagnosis-side only; no product bytes touched (verified: `git status --porcelain server.js export/restore.js test/restore-overwrite.test.mjs` empty at every capture run; final tree clean on product paths).

## Budget ledger (D-07)

**30/30 slots · 1/2 session-cycles · exhausted — never extended mid-plan.** Any further chase requires an owner ruling (fresh budget or a predeclared alternative capture shape) recorded as an append-only amendment to 163-DIAGNOSIS.md.

## Self-Check: PASSED

- All 6 created files present on disk (checked).
- All 3 task commits present (`0cce8338`, `e151d756`, `0138d6e7`).
- Manifest seal sha256 matches the on-disk diagnosis note exactly (`1b53abed…4af8`).
- Commit count measured from the persisted ledger: 3 (`f61ca76a..0138d6e7`).
