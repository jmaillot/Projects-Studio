---
phase: 170-integrated-qualification-gate-closure
plan: 03
subsystem: qualification-gate
tags: [gate-run, evidence-manifest, integrity-proof, append-only, qual-01]

requires:
  - phase: 170-integrated-qualification-gate-closure
    provides: 170-01/170-02 candidate tree (clean at HEAD), `evidence/skip-allowance.txt` (170-02 task 2)
provides:
  - One gate row at candidate `d7421c6733882569bd1b23b94895f5e13d1dfead` — exitCode 0, allGreen true, D-06 EMPTY, digest `7b68e6aa…`, allowance 2/1, refrozen 3576/3542/34
  - Sealed 167 evidence integrity proof: 1,273-file pre/post listings byte-identical (`cmp` silent, aggregate `1bfb3fbc…`)
  - Raw captures (4 stdout + 4 stderr) under `evidence/gate-raw/<candidateSha>/` and the rendered `170-GATE.md` receipt
affects: [170-04 (decision doc), 170-06 (tagging), 167-10 (re-freeze judge)]

actuals:
  tokens: 21000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Instrument-only evidence: gate row, raw captures and receipt written exclusively by `scripts/qualify/gate.mjs` with explicit --out/--manifest/--receipt targets"
    - "Integrity proof by byte-level `cmp` of sha256sum listings, not aggregate comparison"

key-files:
  created:
    - .planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.sha256
    - .planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.post.sha256
    - .planning/phases/170-integrated-qualification-gate-closure/evidence/170-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/170-integrated-qualification-gate-closure/evidence/gate-raw/d7421c6733882569bd1b23b94895f5e13d1dfead/ (8 files)
    - .planning/phases/170-integrated-qualification-gate-closure/170-GATE.md
    - .planning/phases/170-integrated-qualification-gate-closure/170-03-SUMMARY.md
  modified: []

key-decisions:
  - "Row keyed to candidate `d7421c6733…` (HEAD at gate time, includes the pre-state digest commit d7421c67) — every later command reuses that SHA verbatim"
  - "D-06 attestation EMPTY — the run showed zero failure marks and zero cancellations; attestation claimed only when supported"
  - "Receipt cosmetic staleness left in place deliberately: title hardcoded `# 167-GATE …` and the skip-reference line prints the pre-archive path (RESEARCH § Anti-Patterns)"

duration: ~12 min (gate run ~10 min)
completed: 2026-12-10
status: complete
---

# Phase 170 Plan 03: Integrated Qualification Gate Run and Sealed-Evidence Integrity Proof Summary

**One honest gate row recorded at candidate `d7421c6733…` — 3576/3542/0/34, all four commands exit 0, D-06 EMPTY — and the sealed 167 evidence tree proven byte-identical across the run (1,273 files, pre/post `cmp` silent, nothing written under `.planning/milestones/`).**

## Performance

- **Duration:** ~12 min (gate run ~10 min, uninterrupted)
- **Completed:** 2026-12-10
- **Tasks:** 3
- **Files created:** 6 artifacts (evidence set + this SUMMARY)

## Task Commits

1. **Task 1: pre-state — preflight clean, sealed digest, candidate pin** - `d7421c67` (chore)
2. **Task 2+3: gate row, raw captures, receipt, post-state integrity proof** - `ace92eb3` (chore) — committed together under the plan's prescribed message "record the integrated gate row and the sealed-evidence integrity proof"

## Observed Figures (verbatim from the instrument row)

| Figure | Value |
|---|---|
| candidateSha | `d7421c6733882569bd1b23b94895f5e13d1dfead` |
| tests / pass / fail / skip | **3576 / 3542 / 0 / 34** |
| exitCode / allGreen | 0 / true |
| d06Attestation | `EMPTY` (zero failure marks, zero cancellations — claimed only when supported) |
| skipMultisetDigest | `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` |
| allowance | `{ added: 2, removed: 1 }` — reconciled by the instrument, not by hand |
| refrozen | `{ tests: 3576, pass: 3542, skip: 34 }` (mirrors the observed footer) |
| rawDigests | 8 entries |
| hygiene | lint=exit 0, formatCheck=exit 0, build=exit 0, test=exit 0 |

**Deviation from the research prediction: NONE.** The observed quadruple 3576/3542/0/34 matches the predicted `{tests:3576, pass:3542, skip:34}` exactly — no substitution and no 170-DECISION-Q1 entry needed.

## Skip Reconciliation

34 observed skips against the 33-name archived reference: +2 (the two pg-matrix 163-05 additions named in the allowance) / −1 (the pg 89-02 removal named in the allowance), digest-identical to the sealed 167 gate row. Reconciled by `scripts/qualify/gate.mjs` via the copy-forwarded allowance file — never by a hand-rolled comparison.

## Integrity Proof

- Pre listing: `.planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.sha256` — 1,273 lines, aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18` (matches the research/plan-time measurement)
- Post listing: `evidence/sealed-167-evidence.post.sha256` — 1,273 lines, same aggregate
- `cmp` pre vs post: **silent** (byte-identical, not merely aggregate-equal)
- `git status --porcelain .planning/milestones/`: empty; `git status --porcelain -- . ':!.planning'`: empty after the evidence commit; `git diff --stat <candidateSha> HEAD -- . ':!.planning'`: empty — no non-planning drift since the measured candidate
- Preflight: `preflightProblems(process.env)` returned `[]` before the run (instrument's own predicate)

## Receipt Note (cosmetic staleness, deliberately not fixed)

`170-GATE.md` renders the four-command attempt table (all `exit 0`), the skip reconciliation (+2 / −1 against the 33-name reference) and the D-06 **EMPTY** section, plus the re-frozen baseline 3576/3542/34 beside the observed footer. Known cosmetic staleness intentionally left: the title is hardcoded `# 167-GATE — ordinary-gate attempt receipt` and the skip-reference line prints the pre-archive path (RESEARCH § Anti-Patterns — cosmetic edits to instrument output would violate append-only discipline).

## Deviations from Plan

None — plan executed exactly as written. (One execution nuance: the task-1 digest listing uses full repo-root paths, matching the aggregate measured at plan time; an intermediate path-stripped variant produced a different aggregate and was replaced before verification.)

## Known Stubs

None — all artifacts are instrument-written; no verify was skipped.

## Verification Evidence

- `PREFLIGHT_CLEAN` (instrument predicate) · pre-state aggregate `1bfb3fbc…` over 1,273 lines
- Gate run: `GATE_EXIT=0` — "verdict recorded — 3576/3542/0/34, multiset digest 7b68e6aa…, D-06 EMPTY, hygiene lint/formatCheck/build/test = exit 0"
- `GATE_RUN_OK 3576 3542 0 34` (exactly 1 gate row at the candidate; 4 stdout + 4 stderr raw files)
- `GATE_ROW_OK 3576 3542 0 34 7b68e6aa` (full key-set judge: exitCode/allGreen/d06/digest/allowance/refrozen/rawDigests/hygiene)
- `cmp` pre/post: silent · both `git status` probes empty · `git diff --stat <CAND> HEAD -- . ':!.planning'` empty

## Next Phase Readiness

- 167-10's re-freeze judge can key off the row at `d7421c6733…`; the `cmp` witness pair must stay silent for the rest of the milestone.
- 170-04 (decision doc) has no observed-vs-predicted deviation to record.
- 170-06 may tag: the row's candidateSha names HEAD-at-gate-time; any later non-`.planning` commit changes HEAD and breaks the diff witness (expected, documented).

---
*Phase: 170-integrated-qualification-gate-closure*
*Completed: 2026-12-10*

## Self-Check: PASSED

Commits `d7421c67` and `ace92eb3` found in `git log`; all six evidence artifacts exist on disk; no row edits or re-runs performed; STATE.md/ROADMAP.md untouched (orchestrator-owned).
