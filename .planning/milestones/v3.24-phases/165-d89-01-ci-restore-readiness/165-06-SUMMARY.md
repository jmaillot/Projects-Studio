---
phase: 165-d89-01-ci-restore-readiness
plan: 06
subsystem: diagnostics-evidence
tags: [d89, ci-recapture, retention, sc1, honest-negative]
requires: [165-05 classifier fix, sealed 165-03 diagnosis, 165-02 CI venue rig]
provides: [structural TAP retention in capture ci, import-ci --recapture re-derivation, RECAPTURE_SLOTS/D89R-01 slot + guard, committed run 48244914334 artifact, 165-RECAPTURE.md honest negative, ENV-01 marked complete]
affects: [SC1 status (OPEN, honest negative), reopenTriggerD89 governance]
tech-stack:
  added: []
  patterns: [re-derive-dont-trust, durable-dispatch-marker-before-consumption, honest-negative-burned-slot]
key-files:
  created:
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/recapture/D89R-01-authorization.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/recapture/D89R-01-dispatch.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/48244914334/report.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/48244914334/stdout.tap
    - .planning/phases/165-d89-01-ci-restore-readiness/165-RECAPTURE.md
    - .planning/phases/165-d89-01-ci-restore-readiness/165-06-SUMMARY.md
  modified:
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.test.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
    - .github/workflows/ci.yml
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl
    - .planning/REQUIREMENTS.md
    - .planning/STATE.md
decisions:
  - "ENV-01 marked complete on the instrument's own mechanical credit gate; SC1 stays OPEN on the honest negative; causal question governed by reopenTriggerD89"
  - "The single owner-authorized re-capture slot D89R-01 was spent exactly once with a durable pre-download dispatch marker pushed to branch d89-recapture; budget sealed at 6/6/18/20/6, never extended"
  - "Import refusal on a bundle-less report recorded as one recapture-retention-failure row (reason import-refused) — never a fabricated classification"
metrics:
  duration: 35m
  completed: 2026-12-09
status: complete
actuals:
  tokens: 204000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 78795ad3d97b247ad2db49d83175c031e2bc344f
plan_head_after: f782b7a50100ed161cea63da86e22e035ebff194
---

# Phase 165 Plan 06: Gap Closure — Retention, Re-Derivation, and the One Authorized Re-Capture Summary

**One-liner:** Closed the Gap-3 retention defect structurally (grade re-derivable from committed bytes via `import-ci --recapture` re-derivation), declared and spent the single owner-authorized CI re-capture slot D89R-01 (run 48244914334 — honest negative: the named D89 case passed at the fixed classifier, no bundle emitted), and marked ENV-01 complete on the instrument's own credit gate.

## What Was Done

- **Task 1 (d9d955f8, TDD):** RED→GREEN→REFACTOR. `cmdCaptureCI` now persists the sanitized bundle (`dbPath` → `sha256:` digest), `bundleEmittedPayloadSha256`, `tapSha256` and a raw TAP copy beside `report.json`; five new pure helpers (`sanitizeBundleForPersistence`, `verifyRetainedCapture`, `recaptureSlotSpec`, `recaptureGuardProblems`, `isCreditableRow`) with five fixtures (15/15 pass); `import-ci --recapture` re-derives the classification from the retained TAP and refuses on any digest/classification drift; `RECAPTURE_SLOTS = [D89R-01]` mirrored into the resealed manifest (driverSha256 recomputed); single `recapture-authorization` row with `maxDispatches: 1` appended before any dispatch. Eslint: driver 7 pre-existing errors, test 1 — baselines held.
- **Task 2 (ea0aa7ae):** `allowlist-deviation` disclosure row appended BEFORE the edit; fifth artifact path retains the raw `stdout.tap` as a single-basename member; slot input description names both slot families; `build`/`e2e`/`docker-build` byte-identical to HEAD, `d89-diagnosis` still dispatch-gated, prettier + `audit ci` green.
- **Task 3 (193c7200 + f782b7a5, irreversible slot spend):** pushed `ea0aa7ae` to branch `d89-recapture`, dispatched `ci.yml -f slot=D89R-01` → run **48244914334** (workflow_dispatch, headSha matched). Durable `recapture-dispatch` marker written, committed and pushed to the branch BEFORE any polling/download. Run completed (conclusion failure — expected). Artifact downloaded and committed; TAP normalised from `raw/D89R-01/stdout.tap` to `evidence/ci/48244914334/stdout.tap` (sha256 `91f6f288…` matches `report.tapSha256` — the retention fix worked). The named D89 case **PASSED** on the real runner (`namedSeen: true, namedFailed: false`, suite 3426/3391/1) → grade `no-bundle` / `named-case-not-failing`, no bundle emitted. Import correctly refused (no payload bytes); one `recapture-retention-failure` row (`reason: import-refused`) records the burned slot. `165-RECAPTURE.md` records the honest negative; SC1 stays OPEN on evidence grounds, not missing bytes.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] ENV-01 mark-complete via direct edit**
- **Found during:** state updates
- **Issue:** `requirements mark-complete ENV-01` returned `not_found` (REQUIREMENTS.md uses the legacy checkbox format without a machine-parseable traceability anchor for the ID)
- **Fix:** marked ENV-01 checkbox + traceability row directly with an explanatory completion note carrying the 165-05/165-06 evidence chain
- **Files modified:** .planning/REQUIREMENTS.md
- **Commit:** final docs commit

**2. [Rule 1 - Bug] recaptureGuardProblems initially excused same-run import rows**
- **Found during:** Task 1 TDD RED
- **Issue:** first implementation excused ALL evidence kinds by `allowRunId`; the plan requires only the `recapture-dispatch` marker to be excused — an `recapture-import`/`recapture-retention-failure` row always consumes
- **Fix:** guard rewritten so only the in-flight dispatch marker is excused; fixture D (written first) caught it
- **Files modified:** diagnostics/driver.mjs
- **Commit:** d9d955f8

**3. [Rule 3 - Blocking] STATE.md plan position re-inserted**
- **Found during:** state updates
- **Issue:** `state advance-plan` could not parse the gap-closure plan position ("Gap closure — 165-05 complete, 165-06 remaining")
- **Fix:** re-inserted `Plan: 6 of 6` at the position line; advance then declined phase-complete because the SUMMARY did not exist yet — expected ordering; position now reflects 6/6
- **Files modified:** .planning/STATE.md
- **Commit:** final docs commit

## Auth Gates

None — `gh auth status` was authenticated throughout (keyring token).

## Known Stubs

None. Every artifact committed carries real bytes; no placeholder rows.

## Threat Flags

None — no new trust surface beyond the plan's threat model; T-165-29..34 mitigations verified by the per-task verify chains.

## Honest-Negative Record (key outcome)

- **SC1: OPEN** — the named case did not fail on the real runner at the fixed classifier; no full bundle was emitted; no `qualify-verdict` red row exists (qualification.jsonl absent).
- **Slot D89R-01: spent exactly once** (run 48244914334); any second dispatch is refused by `recaptureGuardProblems` from the committed marker + retention-failure row, even from a fresh checkout of the branch tip.
- **Budget: sealed at 6/6/18/20/6** — one `budget-declaration`, six `import-ci`, six ci-dispatch `watch-outcome` rows unchanged; the re-capture is a distinct ledger class (`recapture-import` never landed; `recapture-retention-failure` is the honest record). `countedAgainstBudget: false` never became a row.
- **Causal question: governed by `reopenTriggerD89`** — no correction, no A/B, no retirement, no further dispatch.
- Gap-4 proof/contrast/retirement tooling remains deferred in `deferred-items.md` with named destination Phase 167 QUAL-01/QUAL-02.

## Self-Check: PASSED

- Created files verified on disk: `165-RECAPTURE.md`, `evidence/ci/48244914334/{report.json,stdout.tap,capacity.jsonl,events-preload.jsonl,driver-stdout.log}`, `evidence/recapture/{D89R-01-authorization.json,D89R-01-dispatch.json}` — all FOUND.
- Commits verified: d9d955f8, ea0aa7ae, 193c7200, f782b7a5 — all FOUND in `git log`.
- Task 1, 2 and 3 verify chains: all green (15/15 fixtures; eslint ≤ 7/≤ 1; driverSha256 matches on-disk driver; budget audits green; ledger counts exact; no product/test byte changed).
- Commit count measured from ledger: `git rev-list --count 78795ad3..HEAD` = 4.
