---
phase: 157-upload-413-chase-isolation-verdict
plan: "01"
subsystem: diagnostics/evidence
tags: [upload-413, flk-06, upl-01, evidence-protocol, diagnosis, isolation]
requires:
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md
  - anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537
provides:
  - 157-HISTORICAL.md (immutable provenance: red/green CI coordinates, verified raw-log hashes, stage bounds)
  - 157-ROUTE.md (sealed predeclaration: 15+1+15 slot manifest, exact argv, eligibility + discriminator freeze)
  - diagnostics/driver.mjs (diagnose / audit-calibration / controls / history / compare-historical)
  - diagnostics/capture.patch (passive, semantics-preserving overlay, sha 450ffd57…)
  - evidence/attempts.jsonl + evidence/diagnosis-C1-I01.json (one eligible C1-I01 observation)
  - evidence/calibration.jsonl (control rows)
affects: [157-02 (loaded replay C2-L01/C2-I…), 157-03 (closure/verdict)]
tech-stack:
  added: []
  patterns: [Phase-155 driver discipline (append-only JSONL ledgers, intent→raw→interpretation, private scratch 0700, sealed read-only audit verbs, stdlib-only)]
key-files:
  created:
    - .planning/phases/157-upload-413-chase-isolation-verdict/157-HISTORICAL.md
    - .planning/phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md
    - .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs
    - .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/capture.patch
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/attempts.jsonl
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/calibration.jsonl
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/diagnosis-C1-I01.json
  modified: []
decisions:
  - C1-I01 verdict input: one ELIGIBLE observation — named case PASS at anchor bytes (exact unskipped TAP, tests=1, no-leftover with full unlink witnesses, child joined) — zero proof credit, diagnosis budget only
  - Infrastructure launches (boot ERR_MODULE_NOT_FOUND) and capture-invalid launches (teardown attestation) do NOT consume slots; they are preserved rows and C1-I01 stays first-in-line
  - Greens never disprove (frozen criteria): the C1-I01 pass is non-manifestation under frozen local conditions, not disproof of the historical mechanism
  - node_modules derived into the private anchor tree by symlink (package.json+lock byte-identical anchor↔HEAD) — no install, no pin move (T-157-SC)
  - The same-SHA tag green (run 47573795731) is provenance only (P4/D-04); CI and anchor coordinates never conflated (C27 control)
metrics:
  duration: ~20 min (2026-12-06T20:22:35Z → 20:42:5xZ)
  completed: 2026-12-06
  tasks: 2
  files: 7
status: complete
actuals:
  tokens: 38059 # chars/4 over the realized diff (152234 chars)
  tasks: 2
  commits: 2 # measured: git rev-list --count 60d7c2bc..HEAD
plan_head_before: 60d7c2bced9f0b4bf2e3276c14776263e7d71941
plan_head_after: 360d0c4629f023b828ae81b22d49d861bacbf958
---

# Phase 157 Plan 01: Upload 413 Chase — Provenance, Sealed Route, and First-Slot Verdict Input Summary

**One-liner:** Preserved the historical CI red/green provenance with byte-verified hashes, sealed a 31-slot diagnosis predeclaration, and executed exactly one real unchanged-source invocation (C1-I01) at anchor `91f0fc8f…` — the named 413 case **passed** locally (eligible observation, zero proof credit), which does **not** disprove the historical cleanup-stage red.

## What Was Built (capture IDs)

| Capture ID | What | Outcome |
|---|---|---|
| **C1-I01** (cycle 1, isolated, tracer-reserved first slot) | exact named case in a private detached anchor tree + hashed passive overlay | **ELIGIBLE observation: PASS** — `ok 1 - uploadTooLarge 413: …`, `# tests 1`, exit 0, 5682 ms; stage `pass@health-ok`; discriminator `no-leftover` (unlink invoked + clean callback + writer-open witnessed); child joined by port; basis `ties-present`; teardown clean |

Non-observing launches on C1-I01 (all preserved in `attempts.jsonl`, append-only, non-consuming):

1. **Launch 1 — infrastructure**: boot failure, `ERR_MODULE_NOT_FOUND` (`@office-kit/xlsx`) — the detached worktree had no `node_modules`. Never an upload red.
2. **Launch 2 — capture-invalid**: the named case PASSED but teardown attestation failed (`?? node_modules` symlink) → ineligible, preserved.
3. **Launch 3 — eligible**: after symlink cleanup fix, full eligible pass (above).

## Verification (all pass)

- `driver.mjs controls` → `CONTROLS_OK` (**49** controls; spawns=0; attempt rows written=0)
- `driver.mjs audit-calibration --boundary FLK-06` → `CALIBRATION_AUDIT_OK boundary=FLK-06 slot=C1-I01 outcome=one attributed pass discriminator=no-leftover preservedNonObservingLaunches=2 (infra=1 capture-invalid=1) zero-proof-credit=true`
- `driver.mjs audit-calibration` → `CALIBRATION_AUDIT_OK … historical-linked=true`
- `driver.mjs history` → both attempt coordinates + 3/3 raw-source hashes verified retained
- `driver.mjs compare-historical` → `HISTORICAL_COMPARISON_OK` (offline, no second fixture invocation)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stage-consistency map flagged legitimate witnesses**
- **Found during:** Task 157-01-01 (controls run before first launch)
- **Issue:** `STAGE_ABSENT_ON_FAIL['cleanup-assert']` wrongly required `dir-read` to be absent, and the child-join compared string ports to a number; controls failed (8 failures).
- **Fix:** absent-from-completion-marker semantics + `Number(e.port)` coercion; TAP parser generalized to `ok N -`/`not ok N -`.
- **Commit:** f8f856aa

**2. [Rule 3 - Blocking] Missing runtime artifacts in the private anchor tree**
- **Found during:** C1-I01 launch 1 (boot `ERR_MODULE_NOT_FOUND`)
- **Issue:** detached worktrees carry no `node_modules` (ignored files don't follow worktrees); the plan requires preflighting derivation without installs.
- **Fix:** `preflightNodeModules` — symlinks the main checkout's `node_modules` ONLY when `package.json`+`package-lock.json` are byte-identical anchor↔HEAD (verified: empty diff); refuses otherwise. The derived symlink is unlinked before teardown attestation.
- **Commit:** f8f856aa

**3. [Rule 1 - Bug] Infrastructure/capture-invalid launches wrongly consumed slots**
- **Found during:** C1-I01 launches 1–2
- **Issue:** any outcome row marked the slot consumed, which would make the plan's audit gate (exactly one eligible observation ON C1-I01) unsatisfiable and would let environment failures advance the serial order.
- **Fix:** only eligible observations consume; non-observing launches must sit on the first slot, keep the full intent→raw chain, and stay preserved; audit derives `capture-invalid` for pre-fix rows from their preserved raw teardown attestation (never rewritten). Added control C11 variant.
- **Commit:** f8f856aa (semantics) / 360d0c46 (audit classification of preserved pre-fix rows)

No plan-text deviations; no overlay/manifest changes after freeze; no assertion weakened; the real CI red is retained unchanged.

## Evidence Limits (frozen honesty — carried to 157-02/03)

1. The C1-I01 **pass does NOT disprove** the historical mechanism (greens never disprove); it establishes non-manifestation under frozen local conditions (node v24.21.0, local machine) only.
2. The historical excerpt yields **stage classification only** (`red@cleanup-assert`, health not reached); pending-unlink / unlink-failure / callback-before-read are NOT distinguishable from it (C28/C29 controls).
3. The same-SHA tag green (run 47573795731) is provenance only — it never relabels the red, never qualifies an attempt.
4. Timestamp ties / absent callbacks / unjoined children stay indeterminate even when captured.
5. Runtime fidelity limit: CI node v24.22.3 + CI load vs local node v24.21.0 — identical seam bytes ≠ identical schedules.

## Known Stubs

None. The usage text mentions sealed verbs for Plans 157-02/03 (`audit-diagnosis`, `audit-fix-step`, `audit-closure`) — documented future work per the phase plan, not stubs. Reserved slots C1-I02…I15 / C2-L01 / C2-I01…I15 are predeclared budget, intentionally unspent.

## Threat Model Compliance

- **T-157-01** (TAP/joins tampering): exact unskipped-case validation, byte-exact applied-diff attestation, sealed slot manifest digest, reject controls (C10/C11/C23).
- **T-157-02** (info disclosure): raw outputs in private `/tmp/opencode/phase157-raw-*` (mode 0700, non-durable); durable ledger carries only bounded sanitized excerpts (uuid filenames tokenized, ports masked).
- **T-157-03** (anchor tampering): pre/post attestation HEAD==anchor + clean diff + no untracked; exact overlay delta verified byte-identical to `capture.patch`.
- **T-157-SC** (installs): zero installs, zero pin moves — `node_modules` derived by symlink under verified manifest parity.

## Self-Check: PASSED

- All 7 created files exist and are committed (f8f856aa, 360d0c46).
- Commits verified: f8f856aa (task 157-01-01), 360d0c46 (task 157-01-02).
- Ledger: 1 frozen reservation + 4 C1-I01 rows (reservation, intent, raw, outcome) + 2 non-observing launch outcome rows — append-only, intent precedes raw precedes interpretation.
- Re-verified at close: all 8 files FOUND on disk; both commit hashes FOUND in `git log --all` (2026-12-06T20:4xZ).
