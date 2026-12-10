---
phase: 167-integrated-qualification-ledger-closure
plan: 11
subsystem: testing
tags: [qualification, requalification, lane-runner, proof-gate, load-liveness, seal-supersession]

# Dependency graph
requires:
  - phase: 167-07 (lane-runner + proof-gate instruments)
    provides: the three-lane slot executor, the per-lane gate bars, the seal-candidate one-shot writer
  - phase: 164-flk-06-upload-completion-cleanup
    provides: the instrumentation vehicle (upload-preload.mjs via NODE_OPTIONS=--import) and the load PROCEDURE (cmdCaptureProofLoad) — replicated, never edited
  - phase: 163-flk-04-restore-lock-lifecycle
    provides: the sealed CASE_LOCK selector and exactArgv shape
provides:
  - Owner decisions Q7 (40-hex candidate validation), Q8 (assert-then-append rows), Q9 (proof-load emission) — sealed in the ledger's supersession chain
  - The supersession chain closed at 5 owner-ratified supersessions (b67af54f → c41da990 → 06436207 → 98c1bf81 → eec70750)
  - lane-runner flk-06 post-batch load-liveness step — 164's load PROCEDURE, not 164's identity checks (Q9 Route A)
  - FLK-04 20/20 + FLK-06 20/20 (+1 proof-load row) requalification cohorts `167-requal-flk04` / `167-requal-flk06`, all keyed to candidateSha eec70750…
  - Both proof gates PASS all bars including --require-load-liveness for flk-06; 164 pins.json byte-unchanged
affects: [167-12 (WAL batch), 167-13 (per-slot audit), 167-14/167-15 (ledger closure at candidateSha eec70750…)]

# Actuals
actuals:
  tokens: 39357
  tasks: 2
  commits: 4
plan_head_before: 47edaadb
plan_head_after: c20e6fe4

# Tech tracking
tech-stack:
  added: []
  patterns: [replicate-the-procedure-not-the-identity (Q9), assert-then-append durable rows (Q8), supersede-never-rewrite seal chain]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk04.jsonl (61 rows: session/intent/outcome, 20 slots)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk06.jsonl (41 rows: proof-intent/proof-outcome ×20 + proof-load ×1)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/flk-04/167-requal-flk04/<1..20>/attempt-stdout.tap
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/flk-06/167-requal-flk06/<1..20>/{attempt-stdout.tap,events-proof.jsonl}
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL-superseded-98c1bf81.json
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/superseded/proof-flk04-98c1bf81.jsonl
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/superseded/proof-flk06-98c1bf81-refused-no-proof-load.jsonl
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/superseded/{flk-04,flk-06}-raw-logs-98c1bf81/
  modified:
    - scripts/qualify/lane-runner.mjs (Q7 candidate regex; Q8 assert-then-append; Q9 buildFlk06LoadRow + runFlk06LoadLiveness)
    - test/qualify-runner.test.mjs (Q7 triplet, Q8 round-trip, Q9 load-liveness regression)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL.json (supersession #5, candidate eec70750)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-EVIDENCE-MANIFEST.jsonl (3 provenance rows)

key-decisions:
  - Q7 Route A (owner-ratified): sealed tools accepted only 64-hex candidates while the seal contract records a 40-hex git SHA — validation widened to {40,64}, nothing else loosened (supersession #3).
  - Q8 Option 1 (owner-ratified): durable-row call sites wrote [assertRedacted({...})] — the boolean-true rows bug; fixed to assert-then-append at all six call sites (supersession #4).
  - Q9 Route A (owner-ratified): lane-runner lacked the proof-load emission required by flk-06's --require-load-liveness bar; the 164 load PROCEDURE was replicated into a post-batch step WITHOUT 164's identity checks (those are 164-sealed), plus a regression test; both lanes re-run so every final proof row carries the same final candidate SHA (supersession #5).

# Deviations from Plan

None beyond the owner-ratified decision chain. The plan's Task 1 (flk-04 at 98c1bf81) ran gate-green at that candidate; Task 2's flk-06 batch produced 20/20 real rows but was honestly refused by --require-load-liveness (no proof-load emission existed). Q9 authorized the instrument extension + supersession #5 + a FULL re-run of both lanes; the final ledger keys every row to eec70750, not 98c1bf81 — the 98c1bf81 artifacts are retained verbatim under evidence/superseded/ with manifest provenance rows (honest record, never summed into the cohorts).

# Supersession ledger (5 total, all owner-ratified)

| # | Decision | Fix commit | Superseded seal |
|---|----------|-----------|-----------------|
| 1 | Q5 Route A | b67af54f | 167-SEAL-superseded-b67af54f.json |
| 2 | Q6 Route A | c41da990 | 167-SEAL-superseded-c41da990.json |
| 3 | Q7 Route A | 06436207 | 167-SEAL-superseded-06436207.json |
| 4 | Q8 Option 1 | 98c1bf81 | 167-SEAL-superseded-98c1bf81.json (prior seal row sha256 51fe82f0…) |
| 5 | Q9 Route A | eec70750 | 167-SEAL.json now pins eec707502b7daab63f198622f4b128ac3c55d989, drift clean, one-shot refusal re-asserted (exit 1) |

# Verification (executed, with results)

- `node scripts/qualify/seal-candidate.mjs --verify-drift` → exit 0 at eec70750 (before each batch)
- `node .planning/phases/164-…/driver.mjs selftest preload` → SELFTEST_OK both runs (rows appended to 164's capture-attempts.jsonl by the sealed driver itself — precedent 47edaadb)
- FLK-04 batch: LANE_BATCH_OK 20/20, cohort 167-requal-flk04, first-attempt, tap tests 1/pass 1/fail 0 per slot
- FLK-06 batch: LANE_BATCH_OK 20/20, cohort 167-requal-flk06, instrumented, missingStages empty, fixContractOrderHolds true per slot; PROOF_LOAD_OK (4+1 watched keyed 413, absence after read, health answered, survivors 0)
- `proof-gate --lane flk-04 … --require-20-first-attempt --require-no-retries --require-selector-verified --require-tap-single-case --require-raw-logs` → PROOF_GATE_OK
- `proof-gate --lane flk-06 … + --require-load-liveness` → PROOF_GATE_OK
- `git diff --exit-code -- .planning/phases/164-…/pins.json` → clean (164 identity untouched)
- Full qualify suites: 3533 tests / 3499 pass / 0 fail / 34 skipped; lint exit 0; format:check exit 0

# Self-Check: PASSED

All four commits (eec70750, ce93f157, 6c643389, c20e6fe4) present in git log; seal, superseded seal, both proof row files, superseded batch records and the flk-06 slot-20 raw dir exist on disk; proof-flk06.jsonl carries exactly one `proof-load` row.
