# 155-HISTORICAL.md — Phase 149 first observation, preserved offline before code

Created by Plan 155-01 task 155-01-01 (2026-12-06), before any diagnostic code was
written. This is the offline archive reconstruction required by 155-RESEARCH.md
§Architecture Patterns pattern 1 and PROTOCOL.md P4 (`not recorded in cited archive`
never backfilled from replay). Citations are repo-relative; no raw output is copied.

## Provenance roles (kept distinct)

| Role | Coordinate | Notes |
|---|---|---|
| Frozen milestone baseline (anchor) | `91f0fc8f17d33a61ff33d4a0232fbc09da882537` | main at v3.23 start (parent of `7da3673a`, peeled `v3.22.1`). Unchanged baseline for every chase. |
| Ordinary-gate comparison reference (imported) | `feefd23bc89e2b1f714a3b557de7074cfdb407f3` | archived Phase 153 [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — 3384/3351/0/33, exit 0, measured at feefd23b in Phase 153, **not** on 91f0fc8f. Comparison target only. |
| Historical red (first attempt, immutable) | Phase 149 / Plan 01, local full-suite run, 2026-12-05 | No SHA, ref, or CI event. Attributed by phase context only. |
| Corroborating observation (NOT the first red) | Phase 149 / Plan 01, §3 of [149-T2-EVIDENCE.md](../../../v3.22-phases/149-t2-deterministic-replay-stabilization/149-T2-EVIDENCE.md) | Second observation of the same signature in the same run window: 3383/3350/1/32, exit 1. Same-signature contention-class evidence, separately attributed. |

## Discriminator timeline fields applied to the historical red

Same field set the live capture (diagnostics/capture.mjs) produces, applied offline:

| Field | Value | Source |
|---|---|---|
| Case identity | `test/groups-config-api.test.mjs:195` — `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)` | [FLK-03.md](../../../v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md) Baseline Signature |
| Symptom | `EADDRINUSE 127.0.0.1:35055` — loopback bind collision | FLK-03.md; 149-T2-EVIDENCE.md §3 |
| Conditions | full suite `test/*.test.mjs` at concurrency 2; isolated file 8/8 exit 0 | FLK-03.md; 149-T2-EVIDENCE.md §3 |
| Boot ordinal (first boot vs reboot) | **not recorded in cited archive** — the case boots then reboots the SAME database; the archive does not record which boot collided, or whether a sibling file's server was involved | FLK-03.md Provenance (ambiguity preserved, not guessed) |
| Failing stage inside the case | **not recorded in cited archive** | FLK-03.md Provenance |
| Listener PID / owner process | **not recorded in cited archive** | absent from all linked records (searched, below) |
| Socket inode / cookie | **not recorded in cited archive** | absent from all linked records |
| Contender identity (sibling/external) | **not recorded in cited archive** | absent from all linked records |
| SHA / ref / CI event of the red run | **not recorded in cited archive** | FLK-03.md Provenance (CI not applicable; local run) |
| Run/job ID | **not recorded in cited archive** — local run, no CI | FLK-03.md Provenance |
| Precursor probe events (freePort assign/close) | **not recorded in cited archive** | no capture existed at Phase 149 |
| Stop/signals/exit edges of the colliding child | **not recorded in cited archive** | no capture existed at Phase 149 |

## Archive search performed (2026-12-06)

Linked records searched for raw trace ownership fields (PID, inode, cookie, boot
ordinal, contender identity): [FLK-03.md](../../../v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md),
[149 deferred-items.md](../../../v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md)
(out-of-scope discovery #1), [149-T2-EVIDENCE.md §3](../../../v3.22-phases/149-t2-deterministic-replay-stabilization/149-T2-EVIDENCE.md),
[152-RESEARCH.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md) +
[152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md)
(transient-watch ledger row 1), [153-EVIDENCE.md](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md).

**Result: none of the linked records carries owner identity data.** No raw
Phase 149 run log, CI artifact or kernel sample is available locally. Per the
task action, the original raw logs were requested from @jmaillot; as of this
file's creation none have been provided. The recovery path remains open through
the 155-02-02 checkpoint option `provide-historical-trace` — any recovered
artifact must have independently verifiable source provenance, and the
indeterminate classification below stays in place until then.

## Offline classification: **indeterminate**

Incomplete attribution — no historical owner or stage data exists — so the
historical red is classified **indeterminate**, never a captured historical
identity and never a disproved leak. Per 155-RESEARCH.md and PROTOCOL.md P4:
missing fields stay `not recorded in cited archive`; nothing is inferred from
replay. Any remaining historical-identity acceptance gap must be resolved
explicitly by the owner (@jmaillot) — it is not silently deemed satisfied.

## distinctions preserved

- The Phase 149 §3 run is **corroboration of the same contention class**, not a
  second first-attempt red; the first-attempt status belongs to the deferred-items
  entry only.
- The 8/8 isolated-file pass is a file-level test-count denominator, not green
  proof under PROTOCOL.md P2.
- The Phase 153 gate numbers are a pre-chase comparison target at feefd23b, not a
  measurement of the anchor or of this phase.
