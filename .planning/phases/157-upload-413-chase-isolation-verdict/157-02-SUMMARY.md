---
phase: 157-upload-413-chase-isolation-verdict
plan: "02"
subsystem: diagnostics/evidence
tags: [upload-413, flk-06, upl-01, evidence-protocol, diagnosis, isolation, budget-exhaustion, owner-decision]
requires:
  - .planning/phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md (frozen predeclaration + 31-slot manifest)
  - .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs (157-01 sealed verbs + capture.patch 450ffd57…)
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md
  - anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537
provides:
  - Full-budget verdict input: 31/31 slots consumed serially, 30/30 isolated eligible passes + C2-L01 loaded eligible pass (3384/3351/0/33 exit 0), zero reds, zero proof credit
  - driver.mjs audit-diagnosis / audit-diagnosis --decisions (sealed read-only route + decision audits)
  - 157-ROUTE.md §Plan 157-02 (budget execution, overlap witness, CI/local difference, derived routes, machine route-state block, DEC-157-02-FLK-06)
  - UPL-01.md closed: not reproduced in 30 isolated attempts (D-15 negative path, intake preserved)
  - FLK-06.md owner-reviewed keep-open (DEC-157-02-FLK-06, @jmaillot, verbatim reopening trigger, NOT-FIXED, zero proof credit)
affects: [157-03 (closure/verdict: FLK-06 stays open — audit-closure must reflect the keep-open state; no fix/proof batch exists to close)]
tech-stack:
  added: []
  patterns: [Phase-155 driver discipline (append-only JSONL ledgers, intent→raw→interpretation, private scratch 0700, sealed read-only audits, stdlib-only), derived-state-vs-declared-state audit joining, raw-scratch overlap witnessing keyed by raw stdout digest]
key-files:
  created:
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/diagnosis-C1-I02.json … diagnosis-C2-I15.json + diagnosis-C2-L01.json (31 slot consumption markers)
  modified:
    - .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs (added audit-diagnosis / --decisions; diagnose path untouched)
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/attempts.jsonl (60 → 100 rows, append-only)
    - .planning/phases/157-upload-413-chase-isolation-verdict/evidence/calibration.jsonl (post-extension controls row)
    - .planning/phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md (§Plan 157-02 appended; predeclaration untouched)
    - .planning/phases/157-upload-413-chase-isolation-verdict/157-HISTORICAL.md (§9 appended; §1–§8 untouched)
    - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md (closed — D-15)
    - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md (keep-open supplement appended; intake preserved)
decisions:
  - Budget executed exactly as frozen: all 31 slots serial (C1-I01 from wave 1 → C1-I15 → C2-L01 → C2-I15), zero refusals/replacements/post-stop rows; stop state = budget-exhaustion (zero reds captured; passes never disprove)
  - UPL-01 → closed `not reproduced in 30 isolated attempts` (D-03 bar met in full: 30 selector-confirmed clean isolated slots + validly completed loaded slot; D-15 negative path, no owner approval needed)
  - FLK-06 → no fix route (no comparable captured cleanup red + determinate mechanism) AND no exception route (D-04 bar unmet — the historical lifecycle discriminator never ran); cause class not-yet-declared
  - Owner decision DEC-157-02-FLK-06 (@jmaillot, 2026-12-06T21:21:29Z): KEEP OPEN with verbatim reopening trigger (historical lifecycle data or comparable stage-identified anchor red in a separately authorized reopened cycle); NOT-FIXED, zero proof credit
  - C2-L01 timestamp basis recorded honestly INVALID under full-suite concurrency (47 inversions) — determinate lifecycle claims suppressed; eligibility unaffected (TAP/stage/teardown clean)
metrics:
  duration: ~36 min wall (2026-12-06T20:46:37Z → 21:22Z, incl. the owner-review checkpoint pause); active execution ~14 min (14 isolated + 535 s loaded + 15 isolated + audits)
  completed: 2026-12-06
  tasks: 2
  files: 38
status: complete
actuals:
  tokens: 95754 # chars/4 over the realized diff (383018 chars, 4540785d..78fbe73f)
  tasks: 2
  commits: 2 # measured: git rev-list --count 4540785d..HEAD
plan_head_before: 4540785d726c914f9f423eb145ab01c104b32352
plan_head_after: 78fbe73f5f3694171f6ba463624197d0c4756eb3
---

# Phase 157 Plan 02: Upload 413 Chase — Full-Budget Verdict, Separate Routes, Owner Decision Summary

**One-liner:** Executed the frozen 31-slot diagnosis budget to exhaustion with **zero reds captured** (30/30 isolated eligible passes + a CI-load-shaped loaded replay pass at 3384/3351/0/33), closing **UPL-01 as `not reproduced in 30 isolated attempts`** (D-15) while **FLK-06 went to immediate owner review and was kept open by @jmaillot** (DEC-157-02-FLK-06) with a verbatim reopening trigger — NOT-FIXED, zero proof credit.

## What Was Built (capture IDs)

| Slot group | What | Outcome |
|---|---|---|
| `C1-I02`…`C1-I15` (14 isolated, cycle 1) | exact named case, private anchor tree + hashed passive overlay | 14/14 ELIGIBLE passes (~5.68 s each; `# tests 1`, no-leftover with full unlink witnesses, child joined, basis ties-present) |
| `C2-L01` (loaded replay, cycle 2) | frozen tracked expansion of 227 `test/*.test.mjs`, no name filter | ELIGIBLE pass — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0, 534.96 s**; named case green under full-suite load; companion overlap witnessed (2 companion server-child boots inside the named-case 542 ms window; witness keyed to raw stdout digest `8a1e34d8…`) |
| `C2-I01`…`C2-I15` (15 isolated, cycle 2) | same shape as cycle 1 | 15/15 ELIGIBLE passes |
| `audit-diagnosis` / `--decisions` (driver extension) | sealed read-only audits | derive both route states independently from the ledger and join them to the declared machine block; adversarial controls (early negative, misattributed loaded/other-stage reds, overlap gaps, post-stop rows, unapproved exceptions, anonymous/pending approvals) |

Ledger: `evidence/attempts.jsonl` grew 60 → 100 rows, append-only, intent → raw → interpretation per slot; 31 immutable slot markers `evidence/diagnosis-*.json`.

## Verification (all pass)

- `driver.mjs audit-diagnosis` → **`DIAGNOSIS_AUDIT_OK`** consumed=31/31 refusals=0 isolatedEligible=30/30 loadedEligible=yes isolatedPasses=30 isolatedOtherStageReds=0 loadedReds=0 stop=budget-exhausted matchedRed=none mechanismClaimed=false flk-06-route=owner-review upl-01-verdict=not-reproduced-in-30-isolated-attempts declarations-joined=true zero-proof-credit=true
- `driver.mjs audit-diagnosis --decisions` (after DEC-157-02-FLK-06) → **`DECISIONS_AUDIT_OK`** … decisions=1 zero-proof-credit=true (before the decision it correctly printed FAILED/pending — never OK for a pending review)
- `driver.mjs controls` (post-extension regression) → `CONTROLS_OK` (49 controls; spawns=0; attempt rows written=0)
- `node --check driver.mjs` — syntax validated before any post-edit diagnose launch (applied during the C2-L01 window; C1 results above all predate the extension, C2-I… all postdate it — both audited identically)
- `audit-calibration` was NOT re-run as a wave-2 gate: it is Plan 157-01's exit gate asserting exactly-one-consumed-slot (`C1-I01`), a state wave 2 intentionally extends beyond; its wave-1 `CALIBRATION_AUDIT_OK` stands as recorded in 157-01-SUMMARY.md.

## Route States (derived → declared → owner-adjudicated)

- **UPL-01 → `not reproduced in 30 isolated attempts`** — closed via the D-15 negative path in [UPL-01.md](../../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md) (status line + appended dated record; intake text byte-unchanged). Conditions, selector confirmations, loaded-slot validity and links recorded per D-03. No decision requested (supported route).
- **FLK-06 → `owner-review` → owner keep-open** — recorded in [157-ROUTE.md](157-ROUTE.md) §"Owner decisions" as `decision: DEC-157-02-FLK-06 | 2026-12-06T21:21:29Z | owner: @jmaillot | choice: keep-open | reopening-trigger: "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."` with **explicit NOT-FIXED, zero proof credit**, fix route unavailable, exception route unavailable (D-04 bar unmet — the historical lifecycle discriminator never ran), cause class **not-yet-declared**. Mirrored on [FLK-06.md](../../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md) (dated supplement, intake preserved) and [157-HISTORICAL.md](157-HISTORICAL.md) §9.

## Deviations from Plan

None — plan executed exactly as written. No capture-patch/predeclaration/condition change, no counted-slot change, no retry masking, no assertion weakening, no installs/pin moves, no live-product-tree modification; the sealed route manifest and historical red are untouched (appends only). Two honesty notes (not deviations): the C2-L01 joined timestamp basis is INVALID under full-suite concurrency and is recorded as such (determinate claims suppressed); audit-calibration is intentionally not re-run as a wave-2 gate (scope note above).

## Known Stubs

None. `audit-fix-step` / `audit-closure` remain sealed for Plan 157-03 (documented future work per the phase plan). Note for 157-03: FLK-06 is **kept open** — the closure audit must reflect the keep-open state; there is no fix candidate, no proof batch and no exception to close, and the reopening trigger governs any future cycle.

## Threat Model Compliance

- **T-157-04** (stop/verdict tampering): serial slot guards (no replacement/rerun/post-stop rows), single immutable reservation digest, refusal/stop accounting derived per kind, `audit-diagnosis` rejects post-stop intents and unaccounted slots.
- **T-157-05** (fix/exception authorization): joined causal evidence required for any fix route (absent → owner-review); exception requires validated historical discriminator coverage (absent → unavailable); UPL-01 kept fully independent of FLK-06 — an owner signature could not and did not alter the verdicts; decisions audited for attribution (@jmaillot), date, and reopening trigger.
- **T-157-SC** (installs): zero installs, zero pin moves — node_modules derived by symlink under verified manifest parity per attempt.

## Self-Check: PASSED

- Files: driver.mjs, attempts.jsonl (100 rows), calibration.jsonl, 31 diagnosis-*.json, 157-ROUTE.md, 157-HISTORICAL.md, UPL-01.md, FLK-06.md — all present and committed.
- Commits verified: `1b4e8a6c` (task 157-02-01), `78fbe73f` (task 157-02-02) in `git log`.
- Audits re-run at close: DIAGNOSIS_AUDIT_OK + DECISIONS_AUDIT_OK (exit 0 both).
