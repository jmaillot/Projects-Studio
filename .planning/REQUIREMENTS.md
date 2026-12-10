# Milestone v3.24 Requirements — Close Everything by Fixing

*Defined: 2026-12-07 · Source: ledger inventory + `.planning/research/` (SUMMARY.md et al.) · Owner decision 2026-12-07 consumes the sealed keep-open/reopening triggers on FLK-03/FLK-06/D89-01/WAL-02.*

**House standard (applies to every fix requirement):** matched fail-first evidence → correction at the identified cause → 20/20 first-attempt proof slots (no retries, no masking) → clean ordinary gate on the integrated candidate. Sealed v3.23 evidence is verified at its original ref; new dispositions are appended, never rewritten. Test-only fixes are gated on unchanged product bytes (exact-SHA attestation).

## Flake Fixes

- [x] **FLAKE-01**: FLK-03 (groups-config-api EADDRINUSE :35055) is fixed root-cause — port-ownership mechanism corrected with matched fail-first evidence, 20/20 no-retry proof slots, and the fix credited only on the same-signature failure identity (traced Phase 149 raw logs admissible as historical evidence) — **TERMINAL-HONEST AMENDMENT (2026-12-09, owner decisions D-01/D-03):** no root-cause fix was made, staged, or credited — Phase 162 closed Branch B as a **terminal bounded negative** (17/17 sealed cells first-attempt, ~1465 cumulative boots across two intact-control campaigns, zero same-signature reds — sampling evidence of rarity, never proof of absence), and the sealed verbatim reopening trigger was CONSUMED by owner decision 2026-12-09; the requirement closes on this dated terminal disposition, with the proof record at [162-DISPOSITION.md](phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md) (diagnosis sha256 `5224a2792fcbdbf4e5d62682abb40c83b20dfc05fd4caf73d5b1e40e128c551d`) and the v3.24 terminal row in 167-DISPOSITION-LEDGER.md §FLK-03
- [x] **FLAKE-02**: FLK-04 (restore-overwrite :882 restore_lock) is fixed — the reopened budget routed here by the 2026-12-06 ruling is executed to a root-cause fix with one durable lock owner per restore attempt, fail-first evidence, and 20/20 proof; NOT another keep-open adjudication *(Phase 163 executed to root-cause: verification **29/29 PASSED** (22 phase-contract + 7 gap-closure truths); fail-first discharged by sealed owner rulings Amendments 1–4; fix identity `79d67c6a`→`f3649fc5`, lineage head `04cbe727`; heartbeat-attributed liveness shipped (163-05: holder-checked `claimed_at` CAS, mark-first + heartbeat-gated release, 30s reaper); requalification lane **20/20 first-attempt, proof-gate PASS all bars** at the integrated candidate (167-13/11, `evidence/proof-flk04.jsonl`); integration seam verified live in the v3.24 milestone audit — server semantics byte-unchanged since the proof verdict)*
- [x] **FLAKE-03**: FLK-06 (upload 413 same-SHA divergence) is fixed root-cause — the local-vs-CI divergence mechanism is captured and corrected (pending-cleanup vs failed-cleanup vs writer ordering distinguished), with fail-first evidence and 20/20 proof

## Environment & Architecture

- [x] **ENV-01**: D89-01 (restore-instance pollDb timeout under CI load) is fixed — diagnosis against the unchanged baseline first (v3.23 obtained no mechanism), measuring temp storage/quota conditions, then a correction at the identified cause (may touch CI infra or TMPDIR policy; `pollDb` deadlines and predicates are preserved, not relaxed) *(BLOCKED: 165-03 sealed the diagnosis with verdict `indistinguishable-with-this-bundle` — budget-exhausted campaign, no `full`+`repairedSeamPass` ci-dispatch bundle ever captured; SC1/SC2/SC3 all OPEN, no correction authorised, no A/B built; owner must extend the watch budget, authorise an induced capture (D-06), or carry the gap. 165-04 cannot run without a sealed candidate.)* — MARKED COMPLETE BY 165-06 (gap-closure): SC1's venue-and-retention bar was mechanically satisfied by the instrument's own credit gate — 165-05's classifier fix re-graded six retained ci-dispatch bundles to full at venue ci-dispatch (165-REGRADE), and 165-06 made retention structural and spent the single owner-authorized re-capture (run 48244914334, honest negative no-bundle/named-case-not-failing — the divergence did not reproduce at the fixed classifier). The requirement's own gate now reads COMPLETE; the causal question stays governed by `reopenTriggerD89`, and the honest-negative outcome is recorded in 165-RECAPTURE.md. — **TERMINAL-HONEST AMENDMENT (2026-12-09, sealed at close):** D89-01 closes **terminal-unmet** — SC1–SC4 close UNMET on the sealed honest negative (the single owner-authorized CI re-capture slot, run 48244914334: the named D89 case PASSED on the real runner at the fixed classifier, `no-bundle`/`named-case-not-failing`, SC1 explicitly NOT credited, nothing re-labelled), and the sealed trigger `reopenTriggerD89` was CONSUMED by owner decision 2026-12-09; the lane is audit-only in the v3.24 proof (slots:0, no causality claimed), recorded in 165-RECAPTURE.md and 167-DISPOSITION-LEDGER.md §D89-01
- [x] **ENV-02**: WAL-02 (db-adapter WAL-visibility quirk) is fixed at the adapter seam — fresh independent post-commit reads proven on SQLite AND PostgreSQL (transaction-local read-your-writes, fresh visibility, held snapshots, rollback verified separately per engine); no checkpoint-as-barrier; checkpointing only at a physical file publication boundary if evidence demands it; zero-DDL relaxation only if honestly required and flagged at plan-phase

## Hardening

- [x] **HARD-01**: IN-01 — the `void SERVER_PATCH_TEMPLATE` suppress-pattern is removed from the Phase 156 evidence driver, with any behavior it suppressed now handled explicitly *(166-02: in-place removal behind D-02 guard, historical referent comment; 4204172e)*
- [x] **HARD-02**: IN-02 — `let claimsEligible` uninitialized-read in server.js is hardened (definite assignment or explicit initialization), with the claims-eligibility behavior unchanged *(166-01: total-expression awaited IIFE, no bare default; e7e71a9a)*
- [x] **HARD-03**: Timing-safe compares are applied to the 5 pre-existing internal routes identified in the Phase 132 review — one fixed-size comparison pattern (no secret-dependent prechecks, no length-leaking fallback), preserving each route's rejection behavior *(166-01: passTokenOk sha256+timingSafeEqual helper, all 5 routes; e681ec0c, a32fa6c4)*

## Carried Debt

- [x] **DEBT-01**: MAIL_REPLY_TO verified as implemented in mailer.js (Reply-To header actually read) — DEPLOY.md §mailer documents it accurately, and the docker-compose.yml image tag is corrected (the staling pin convention replaced by `:latest`, per D-07)
- [x] **DEBT-02**: The inert `api.oidcMode` client getter removal is verified at the release candidate (researchers report it already removed — verify, do not reimplement)
- [x] **DEBT-03**: SEED-261130-oidc-token-auth-modes frontmatter status is corrected from `planned-next` to shipped (v3.16), and any other stale seed statuses are reconciled

## Integrated Qualification

- [x] **QUAL-01**: The full ordinary gate is clean on the final integrated candidate — suite baseline re-frozen at the gate row's OBSERVED figures (owner decision D-05, 2026-12-09): tests 3528 / pass 3494 / fail 0 / skipped 34, exit 0, measured at the gate's sealed candidate `c41da990…` (167-10, [167-GATE.md](phases/167-integrated-qualification-ledger-closure/167-GATE.md), multiset digest `7b68e6aa…`, allowance +2/−1 all named); the sealed final candidate is `20881f734c6c086a0aecdd8c4ed31097d238c17d` (supersession #9) with the non-planning tree drift-verified across the owner-authorized supersession chain; lint/format/build green, D-06 attestation EMPTY (zero new flake signatures)
- [x] **QUAL-02**: The disposition ledger closes with every scoped item at a terminal honest disposition with exact-SHA (or sealed-digest) proof — no item left open (owner decision D-01, 2026-12-09, amending the earlier "every scoped item marked `fixed`" bar: a bounded negative or a terminal-unmet honest negative is a valid terminal, never softened into a promise) — no keep-open rows remain from the v3.23 Known Gaps list; the record is [167-DISPOSITION-LEDGER.md](phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md) (eight terminal rows, every figure sourced from the gate row, the proof verdict or the ledger); the WAL-02 standing watch, the D89-01 sealed trigger and the FLK-03 reopening trigger are all CONSUMED by owner decision recorded in the ledger

## Future Requirements (deferred)

- SEED-261203-7kp start/stop timer — trigger NOT met (needs logged-usage evidence); stays dormant
- SEED-261119-f3w domain admission rules — already implemented in v3.0; no further work
- `restore-probe` timing-safe scoping (Stack research flagged a separate owner decision) — candidate for a later milestone

## Out of Scope

- Reintroducing retry masking, assertion weakening, or sleep-based waits under any circumstance
- Rewriting or re-sealing v3.23 historical evidence (append-only dispositions only)
- New product features (this milestone is closure-only)
- Schema/DDL changes unless ENV-02 evidence honestly requires them (must be flagged at plan-phase and owner-approved)

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FLAKE-01 | Phase 162 | Closed terminal-honest (2026-12-09, D-01/D-03): bounded negative carried, reopening trigger consumed, no root-cause fix credited — proof: 162-DISPOSITION.md + 167-DISPOSITION-LEDGER.md §FLK-03 |
| FLAKE-02 | Phase 163 | Complete (163 verification 29/29 PASSED; fail-first via sealed Amendments 1–4; 167 flk-04 requal 20/20 proof-gate PASS; heartbeat liveness shipped at 163-05) |
| FLAKE-03 | Phase 164 | Complete |
| ENV-01 | Phase 165 | COMPLETE (165-06 gap-closure: SC1 credit gate mechanically satisfied — 165-05 re-grade fixed classifier + 165-06 structural retention + single authorized re-capture honest negative; causal question governed by reopenTriggerD89, recorded in 165-RECAPTURE.md) |
| ENV-02 | Phase 161 | Complete |
| HARD-01 | Phase 166 | Complete (166-02) |
| HARD-02 | Phase 166 | Complete (166-01) |
| HARD-03 | Phase 166 | Complete (166-01) |
| DEBT-01 | Phase 166 | Complete (166-03) |
| DEBT-02 | Phase 166 | Complete (166-03) |
| DEBT-03 | Phase 166 | Complete (166-03) |
| QUAL-01 | Phase 167 | Complete |
| QUAL-02 | Phase 167 | Complete |

*Coverage: 13/13 v1 requirements mapped — no orphans, no duplicates. Phase 160 (Evidence Intake & Baseline Freeze) carries no dedicated requirement; it serves all fix lanes and starts the ENV-01/ENV-02 diagnosis early per research.*
