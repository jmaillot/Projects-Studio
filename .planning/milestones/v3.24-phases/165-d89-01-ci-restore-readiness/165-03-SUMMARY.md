---
phase: 165-d89-01-ci-restore-readiness
plan: 03
subsystem: d89-diagnostics-ci
tags: [d89, diagnosis-seal, gated-branch, no-correction-authorized, ab-not-authorized, budget-exhausted, honest-blocked]
requires: ["165-01 sealed diagnostics rig", "165-02 campaign evidence (6 CI + 6 hunt slots, budget-exhausted row)", "160-CONTRACTS §D89-01"]
provides:
  - "165-DIAGNOSIS.md sealed gate note (manifest line-1 seal, sha256 fbf0c7bd…, verdict indistinguishable-with-this-bundle, gates 165-04)"
  - "driver verbs: seal-diagnosis, audit diagnosis (--require-gated/--require-sections/--require-mechanism-verdict/--budget-check/--require-full-bundle), qualify --stage green"
  - "165-EVIDENCE-MANIFEST.jsonl with sealedKind=diagnosis line-1 seal"
  - "designed BLOCKED branch rows: no-correction-authorized (SC2 OPEN) + ab-not-authorized (SC3 OPEN), each verdictRef-cited"
affects: ["165-04 (release tag + proof dispatch + retirement — BLOCKED on owner decision; no candidate exists)"]
tech-stack:
  added: []
  patterns: ["line-1 prepend seal with append-only amendment chain", "bundle-ref resolution audit (budget-exhausted unique-match semantics)", "verdict-gated branch recording (record verb, redaction-asserted)"]
key-files:
  created:
    - .planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/165-EVIDENCE-MANIFEST.jsonl
  modified:
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl
decisions:
  - "Verdict indistinguishable-with-this-bundle: no full+repairedSeamPass ci-dispatch bundle exists (best is D89W-05 degraded), so --require-full-bundle semantics forbid any causal verdict; Bundle ref resolves to the budget-exhausted row"
  - "Seal prepends to manifest line 1; audit diagnosis reads seals[0] as the latest seal (amendments chain forward)"
  - "Task 2 branch: no-correction-authorized, SC2 OPEN — escalation recorded with the three owner options; owner decision 'carry OPEN' accepted at the orchestrator checkpoint"
  - "Task 3 branch: ab-not-authorized, SC3 OPEN — d89-ab.yml never created, zero dispatches/arm rows/fix-green rows, 20 proof slots untouched"
metrics:
  duration: "~4 min (start 2026-12-08T20:22:37Z, last commit 2026-12-08T20:25:53Z UTC)"
  completed: "2026-12-08"
  tasks: 3
status: complete
actuals:
  tokens: 11105   # chars/4 over the realized diff (44419 chars, 5 files, +471/−4)
  tasks: 3
  commits: 3
plan_head_before: d5aa941425e9fd1965bf37bc48303265fb345f14
plan_head_after: 52464003593dee33721e1fd14da8b0d1926d5319
commits: 3
---

# Phase 165 Plan 03: Diagnosis Seal + Verdict-Gated Branches Summary

**Sealed 165-DIAGNOSIS.md with verdict `indistinguishable-with-this-bundle` and took both designed BLOCKED branches: no correction authorized (SC2 OPEN), no A/B authorized (SC3 OPEN) — SC1 stays OPEN per the budget-exhausted campaign.**

## What shipped

- **Task 1 — sealed diagnosis note.** 165-DIAGNOSIS.md (six `SECTION:` anchors: signature, chronology, hypothesis, mechanism, non-borrowing, budget) over the entire campaign evidence: D89W-05 (CI run 48146345960, grade `degraded`, `repairedSeamPass:false`, both legs present-null) cited verbatim as the best-ever bundle; all 6 CI dispatches + 6 local hunts tabulated; H-A…H-F discriminator table with honest per-row verdicts (H-E excluded, H-F shape observed but `partially`, H-C leaned against, H-A/H-B/H-D not distinguishable); mechanism verdict `indistinguishable-with-this-bundle` with `Bundle ref: budget-exhausted`. Sealed as manifest line 1 (`sealedKind: diagnosis`, sha256 `fbf0c7bd…`). Driver gained `seal-diagnosis`, `audit diagnosis` (gated/sections/verdict/budget/full-bundle flags), and `qualify --stage green`.
- **Task 2 — no-correction-authorized row** appended to d89-attempts.jsonl via the `record` verb (`sc2Status: OPEN`, verdictRef citing the sealed note sha + verdict, escalation with the three owner options).
- **Task 3 — ab-not-authorized row** appended (`sc3Status: OPEN`, reason "the sealed diagnosis authorised no correction — nothing to contrast"). No `d89-ab.yml` created, zero dispatches, zero arm rows, zero `fix-green` rows; `qualification.jsonl` still nonexistent (20 proof slots intact).

## Verify results (all green at commit time)

- Task 1: `seal-diagnosis` idempotent; `audit diagnosis --require-gated --require-sections … --require-mechanism-verdict --budget-check --require-full-bundle` → `DIAGNOSIS_AUDIT_OK`; manifest-line-1 jq assertion true; all six section markers + verdict + bundle-ref greps green; `audit contract` → `CONTRACT_OK timeout60000: instance=3 routes=0 / tick40: instance=1 routes=2`; protected-path `git status --porcelain` EMPTY.
- Task 2: `audit diagnosis` + `audit contract` + `audit ci --require-build-uninstrumented` green; both jq branch gates true; clean product paths.
- Task 3: `audit contract` green; no d89-ab.yml; exactly one `ab-not-authorized` with `sc3Status:"OPEN"`; zero `fix-green` rows; clean product paths.
- Driver health: `selftest classify` 7/7, `controls` OK (0 spawns, 0 campaign rows, 6 negatives), `audit budget --require-declaration` OK (6/6/18/20/6), driver.test.mjs 9/9 pass.

## Success criteria outcome (honest)

| SC | Status | Why |
|---|---|---|
| SC1 | **OPEN** | Budget-exhausted campaign; no `full`+`repairedSeamPass` ci-dispatch bundle ever captured (best: degraded D89W-05). Sealed in the diagnosis. |
| SC2 | **OPEN** | Sealed verdict authorises no correction → `no-correction-authorized` row recorded (designed branch, per plan semantics). |
| SC3 | **OPEN** | No correction → no A/B candidate exists → `ab-not-authorized` row recorded; d89-ab.yml never built (designed branch). |

ENV-01 in REQUIREMENTS.md is **NOT marked achieved** — the requirement's honest state is updated to reflect SC1/SC2/SC3 all OPEN.

## Escalation (BLOCKED → owner)

The sealed note and both branch rows record the three owner options: **(1)** extend the watch budget, **(2)** authorise an induced capture (D-06, explicit owner authorisation required), **(3)** carry the gap honestly. Per the orchestrator checkpoint decision, option **(3) carry OPEN** was taken for this plan; **165-04 is BLOCKED** on a sealed candidate that does not exist — it cannot run a proof dispatch or release tag for a fix that was never authorised.

## Deviations from Plan

**1. [Rule 3 - Blocking] Implemented missing driver verbs `seal-diagnosis` / `audit diagnosis` (+ `qualify --stage green`)**
- **Found during:** Task 1
- **Issue:** The plan's verify chain invokes verbs that did not exist in driver.mjs.
- **Fix:** Implemented per plan spec, mirroring the 164 diagnosis-gate precedent (REQUIRED_SECTIONS adapted to the 165 hypothesis shape; `--require-full-bundle` resolves `Bundle ref:` mechanically — `budget-exhausted` unique-match, runId, or slotId).
- **Files modified:** diagnostics/driver.mjs
- **Commit:** e8b66703

**2. [Rule 1 - Bug] Audit-side fixes during bring-up**
- Verdict regex captured trailing `**` emphasis → non-greedy capture with emphasis strip.
- `Bundle ref:` regex anchored at column 0 and the note wrapped the line in backticks → regex tolerant + note carries the plain `Bundle ref: budget-exhausted` line (an edit after the first seal, handled as an amendment-chain reset — see note below).
- `audit diagnosis` read `seals.at(-1)` but `seal-diagnosis` PREPENDS line 1 → audit now reads `seals[0]`.
- **Pre-commit seal reset:** the note's Bundle-ref edit happened between the first seal and the first commit; the not-yet-committed manifest was reset (rm) and re-sealed once over the final bytes so the committed state carries exactly one `sealedKind: diagnosis` seal over the committed sha256. No sealed state was ever committed and then invalidated; the append-only amendment discipline applies from the committed seal onward.
- **Files modified:** diagnostics/driver.mjs, 165-DIAGNOSIS.md, evidence/165-EVIDENCE-MANIFEST.jsonl
- **Commit:** e8b66703

## Known Stubs

None. All three branches are designed BLOCKED outcomes recorded as real ledger rows, not placeholders; the driver verbs are fully implemented and exercised.

## Threat Flags

None — no new network endpoints, auth paths, file access patterns, or schema changes at trust boundaries. All work is `.planning/`-side evidence and diagnostics tooling; zero product bytes touched (verified at every task).

## Self-Check: PASSED

- 165-DIAGNOSIS.md FOUND; 165-EVIDENCE-MANIFEST.jsonl FOUND (line 1 = seal, sha256 matches committed note bytes).
- Commits FOUND: e8b66703, c3ea0d52, 52464003 (3 commits from plan base d5aa9414).
- All task verify chains exited 0 at commit time (transcripts above).
