---
phase: 167-integrated-qualification-ledger-closure
plan: 10
subsystem: testing
tags: [qualification, gate, seal, skip-multiset, append-only-ledger, node-test]

# Dependency graph
requires:
  - phase: 167-05/07 (seal-candidate + gate instruments)
    provides: one-shot seal writer, ordinary-gate tooling with skip-multiset + D-06 attestation
  - phase: 160-evidence-intake-baseline-freeze
    provides: sealed 33-name skip reference (d5dc5eee…)
  - phase: 163-flk-04-restore-lock-lifecycle
    provides: the two shape-specific pg matrix skip cells (04cbe727)
provides:
  - Owner decisions Q4 (D-06 substitution amendment) and the Q5/Q6 supersession chain, recorded in the ledger
  - 167-SEAL.json at the final non-planning commit c41da990… (8 executed-input digests, drift clean, one-shot)
  - Real gate run at the sealed SHA — 3528/3494/0/34, exit 0, D-06 EMPTY — with raw outputs retained
  - skip-allowance.txt as the honest -1/+2 named substitution vs the sealed 33-name reference
  - 167-GATE.md attempt receipt + gate row in 167-EVIDENCE-MANIFEST.jsonl (append-only, ledger-verified)
affects: [167-11, 167-12, 167-14, 167-15 (lane rows pin candidateSha c41da990…; QUAL-01 re-frozen figures 3528/3494/34)]

# Actuals
actuals:
  tokens: 56000
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns: [supersede-never-rewrite seal chain (preserve byte-exact + append provenance row), name-collision guard for string-literal extraction]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/167-GATE.md
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL.json
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL-superseded-b67af54f.json
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/gate-raw/ (8 raw files)
  modified:
    - test/qualify-audit.test.mjs (test-name only)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-EVIDENCE-MANIFEST.jsonl

key-decisions:
  - "Q4 Route A (owner): D-06 amended to the named substitution — frozen 33-name reference never rewritten; deltas named in skip-allowance.txt"
  - "Q6 Route A (owner): instrument-name collision (a test NAME containing the literal '# SKIP' made the sealed extraction nondeterministic) fixed name-only; the seal superseded once more per the Q5 procedure; false-positive allowance line removed"

patterns-established:
  - "Supersession procedure: preserve the old seal byte-exact as 167-SEAL-superseded-<sha>.json, retain its manifest row, append a supersedes provenance row, re-assert one-shot refusal + drift"
  - "A string-literal test NAME must never contain a token the sealed extraction greps for ('# SKIP') — name-collision makes instrument output nondeterministic"

requirements-completed: [QUAL-01]

coverage:
  - id: D1
    description: "One-shot candidate seal at the phase's final non-planning commit (c41da990…) with drift proof and one-shot refusal re-asserted"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-tooling.test.mjs (seal one-shot + drift contract)"
        status: pass
      - kind: other
        ref: "node scripts/qualify/seal-candidate.mjs --verify-drift → exit 0; second write refused (exit 1)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Real ordinary gate green at the sealed SHA: lint/format:check/build/test all exit 0, observed 3528/3494/0/34, skip multiset equals the named -1/+2 allowance, D-06 attestation EMPTY"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "node scripts/qualify/gate.mjs --run --allowance evidence/skip-allowance.txt --candidate c41da990… → exit 0; gate row + 167-GATE.md + gate-raw/ retained"
        status: pass
    human_judgment: false
  - id: D3
    description: "Skip-allowance.txt reconciles as the honest substitution vs the sealed 33-name reference: -1 retired 89-02 cell, +2 163-05 shape-specific cells, all named verbatim from the live source"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "grep verbatim-name check vs test/pg-matrix.test.mjs:404,462 and skip-multiset-33.txt:29; gate delta reconciliation ADDED 2 / REMOVED 1"
        status: pass
    human_judgment: false

# Metrics
duration: ~75min (plan session incl. Q5/Q6 owner gates + 9min gate)
completed: 2026-12-09
status: complete
---

# Phase 167 Plan 10: Integrated Qualification — SEAL + ordinary gate Summary

**One-shot seal at candidate c41da990… (final non-planning commit), real gate green at that exact SHA — 3528/3494/0/34, skip multiset equal to the named −1/+2 substitution allowance, D-06 attestation EMPTY.**

## Performance

- **Duration:** ~75 min (including Q5/Q6 owner-gate round trips and the ~9 min gate run)
- **Started:** 2026-12-09T14:11Z (Q4 recording) — Q6 continuation resumed 2026-12-09T16:36Z
- **Completed:** 2026-12-09T16:49Z
- **Tasks:** 3 (checkpoint Q4 + seal + gate; Q5/Q6 supersessions recorded in-ledger)
- **Files modified:** 13 (see commit 8ec080b3)

## Accomplishments

- Q4 owner decision recorded (Route A): D-06 amended to the named substitution; the frozen 33-name reference stays byte-identical as the v3.23 comparison anchor.
- Q5 (instrument-fix candidate) and Q6 (name-collision fix) supersessions executed per the owner-sanctioned procedure: old seals preserved byte-exact, provenance rows appended, one-shot refusal + drift re-asserted each time. Final seal at **c41da9907b2050ca326ab3185ecbe36376e22472**.
- The extraction nondeterminism was eliminated at its root: `test/qualify-audit.test.mjs:312` renamed name-only (no assertion edits) so no test NAME contains the literal `# SKIP` that the sealed extraction greps for.
- The real gate ran at the sealed SHA and is green: lint/format:check/build/test all exit 0, observed **3528 tests / 3494 pass / 0 fail / 34 skipped**, multiset digest `7b68e6aa…` equal to the cleaned allowance (ADDED 2 / REMOVED 1, all named verbatim), D-06 attestation **EMPTY**.
- Ledger append-only verified (verify-ledger ok, 4 rows, redaction clean, sealed prefix byte-identical).

## Task Commits

1. **Task 1: Owner decision Q4** - `b96dc47c` (docs) — pre-continuation
2. **Task 2: Seal + supersessions** - `06cabc66`, `b67af54f` + `738f76fc` (Q5), `c41da990` (Q6 rename) — final non-planning commit is `c41da990`
3. **Task 3: Gate run + evidence** - `8ec080b3` (fix)

**Plan metadata:** (this commit) docs(167-10): complete plan

## Files Created/Modified

- `test/qualify-audit.test.mjs` — test renamed `refusal (b): a SKIP marker line for the named case` (name-only)
- `evidence/skip-allowance.txt` — false-positive disclosure removed; honest −1/+2 substitution, all names verbatim
- `evidence/167-SEAL.json` — one-shot seal at c41da990 (8 digests, missingInputs [])
- `evidence/167-SEAL-superseded-b67af54f.json` — prior seal preserved byte-exact
- `evidence/167-EVIDENCE-MANIFEST.jsonl` — supersession row (Q6) + gate row appended (append-only)
- `evidence/gate-raw/*` — 8 raw gate outputs (lint/formatCheck/build/test × stdout/stderr)
- `167-GATE.md` — attempt receipt, skip reconciliation, hygiene table, D-06 EMPTY, re-frozen figures

## Decisions Made

- Q4 Route A (owner): named substitution allowance.
- Q6 Route A (owner, this continuation): rename the shadowing test rather than allow a nondeterministic allowance entry; supersede the seal once more per the Q5 procedure (never rewritten, preserved byte-exact).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Instrument-name collision made the sealed skip extraction nondeterministic**
- **Found during:** first gate run (Q6, escalated to owner)
- **Issue:** a string-literal test NAME contained the literal `# SKIP`; the sealed extraction (grep `# SKIP`) matched the name itself, so the extracted skip name varied per run and no static allowance could match it
- **Fix:** name-only rename + allowance cleanup + one seal supersession (owner-sanctioned Q6 Route A)
- **Files modified:** test/qualify-audit.test.mjs, evidence/skip-allowance.txt, evidence/167-SEAL.json (+ superseded copy), manifest
- **Verification:** suite green post-rename; gate run deterministic — GATE_EXIT 0 at c41da990
- **Committed in:** c41da990 (rename) + 8ec080b3 (evidence)

---

**Total deviations:** 1 auto-fixed (Rule 1), owner-routed as Q6 Route A
**Impact on plan:** Necessary for determinism; no scope creep, no assertion edits.

## Issues Encountered

- First gate attempt failed on the name collision — root-caused to the test name, escalated to owner (Q6), fixed as above. No retry masking: the second gate ran at a NEW sealed candidate.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Lanes (167-11/167-12) pin `candidateSha` c41da990…; drift guard re-asserted.
- Re-frozen figures for the QUAL-01 amendment in 167-15: **tests 3528 / pass 3494 / skip 34**; allowance wording = the Q4 amended substitution.
- Gate row + D-06 EMPTY available as the 167-14 aggregate-proof input.

---

## Self-Check: PASSED

All SUMMARY artifacts verified present on disk and in git history (SUMMARY, 167-GATE.md, 167-SEAL.json, all six commits b96dc47c…8ec080b3).

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*
