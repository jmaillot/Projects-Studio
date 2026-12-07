# Requirements — Milestone v3.23 Leftovers Sweep — Transient Chase & Retained Items

**Goal:** Fix every carried item from v3.21/v3.22 — nothing left at milestone close. Every item ends in a fix with evidence, not a deferral.

**Constraints (carried):** zero new runtime dependencies · zero DDL · zero pin moves · zero retry masking · zero assertion weakening · protocol locked per v3.12/v3.13/v3.22 discipline.

## v3.23 Requirements

### Flake Root-Cause Chase

- [ ] **FLK-03**: groups-config-api EADDRINUSE :35055 transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 149)
- [ ] **FLK-04**: restore-overwrite :882 restore_lock transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 150) *(156-03: not fixed — route owner-review, keep-open; reopened budget routed to a subsequent session-cycle)*
- [x] **FLK-05**: restore-overwrite :1003 outbox-claims transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 151) *(156-03: qualified at 67670df1 — red diag-c1-FLK-05-iso-26-2649779, green clean, 20/20 no-retry, gate 116/116 live-matrix; CLOSURE_AUDIT_OK)*
- [ ] **FLK-06**: uploadTooLarge 413 same-SHA CI divergence is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 151) *(157-03: not fixed — route-blocked under owner keep-open DEC-157-02-FLK-06; zero reds in 31/31 bounded slots, zero proof credit; reopening trigger recorded; stays open, Phase 159 ledger entry)*
- [x] **FLK-07**: every fix carries a per-signature evidence file (experiment matrix, cause class, confidence, evidence links); zero retry masking, zero assertion weakening; first-attempt CI reds preserved, never relabeled

### Retained-Item Dispositions

- [x] **D89-01**: D-89 (restore-instance pollDb 60s timeout) is resolved via the repaired `asReaderApi` terminal probe (commit 40d7655a): a discriminating capture identifies the failing mechanism and a fix ships with red-before/green-after + ×20 proof — the retained disposition ends this milestone with the item fixed or owner-adjudicated closed with a documented reopening trigger
- [x] **WAL-02**: Phase 147 WAL watch item is closed with a scoped replay under `GSD_WAL_TRACE=1`, an explicit final decision, and either a fix (if the replay reproduces the visibility defect) or a documented permanent disposition with reopening trigger

### Upload Isolation Verdict

- [x] **UPL-01**: `isolated-result-unknown` reaches a definite verdict — reproduced & isolated with the isolation mechanism identified and addressed, or honestly non-reproducing with evidence — recorded separately from FLK-06 root cause *(157-02: closed not reproduced in 30 isolated attempts — D-15 negative path; independent of FLK-06)*

### Qualification & Ledger

- [x] **QLG-01**: disposition ledger with all cause classes, confidence, evidence links, fix SHAs, owners, and reopening triggers; owner-reviewed at close
- [x] **QLG-02**: integrated qualification on the unchanged ordinary gate (baseline 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0); zero new flakes introduced by the fixes; first-attempt CI reds preserved *(159-03: qualified at 7a6eb2a4 — hygiene repaired, A2 full clean exit 0 3384/3351/0/33, skips exact, proof 20/20, lint/format/build green; technical qualification only — v3.23 close HELD pending joint owner review)*

## Future Requirements (deferred)

- Targeted repeat-run CI job (only if runner fidelity blocks diagnosis)
- CI flake dashboard / quarantine automation

## Out of Scope

- Any new product features; dormant seeds (SEED-261203-7kp, SEED-261119-f3w)
- db-adapter WAL architectural changes (STO-02 closed: no adapter change required — WAL-02 closure must not re-litigate this)
- New runtime dependencies, DDL, or pin moves

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FLK-03 | Phase 155 | Pending |
| FLK-04 | Phase 156 | Keep-open (owner-review — not fixed, reopened budget routed to a later cycle) |
| FLK-05 | Phase 156 | Complete (qualified at 67670df1; Phase 159 re-qualifies the exact SHA) |
| FLK-06 | Phase 157 | Keep-open (owner-review — not fixed, DEC-157-02-FLK-06; zero proof credit; reopening trigger recorded) |
| FLK-07 | Phase 154 | Complete |
| D89-01 | Phase 158 | Complete |
| WAL-02 | Phase 158 | Complete |
| UPL-01 | Phase 157 | Complete (not reproduced in 30 isolated attempts — D-15 negative path; independent of FLK-06) |
| QLG-01 | Phase 159 | Complete |
| QLG-02 | Phase 159 | Complete (159-03: qualified at 7a6eb2a4 — technical qualification; milestone close HELD pending joint owner review) |
