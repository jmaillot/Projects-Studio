---
phase: 167-integrated-qualification-ledger-closure
plan: 12
subsystem: testing
tags: [qualification, requalification, wal-02, lane-runner, proof-gate, pg-contrast, seal-supersession, redaction-audit]

# Dependency graph
requires:
  - phase: 167-07/167-08 (lane-runner, proof-gate, sealed pg-contrast.mjs)
    provides: the slot executor + per-lane gate bars + the dual-engine contrast tool (declaration-first, env-only DSN, --audit-redaction)
  - phase: 167-DECISION-Q3 (owner, route-a-six-runs)
    provides: the predeclared six-run contrast table (4 pg->sqlite, 2 sqlite->pg) — Runs: 6, fixed before the first launch
  - phase: 161 (sealed WAL recipe) + 165 (budgets.pgContrastRuns: 6, assertRedacted idiom)
    provides: the recipe strings replayed verbatim and the D-08 honesty contract
provides:
  - WAL-02 lane requalified: 80/80 first-attempt slots in four cohorts of 20 (SQLite/WAL-SEQ, SQLite/WAL-PAIR, PG/WAL-SEQ, PG/WAL-PAIR) at candidate 43b7792a8149572878bdfe273e71f3d73686e2cf, proof-gate PASS all bars (--require-20-first-attempt --require-no-retries --require-selector-verified --require-raw-logs --require-ledger-separation)
  - D-08 satisfied: the predeclared six-run dual-engine contrast batch RAN at candidate 85c66bdd6e0db0dd68c428e7245a710e438004b4 — 6/6 observed, exitCode 0, every run outcome=normal with freshReaderSawCommittedRow=true, rollbackControlClean=true, heldReader.afterTxEnd=1
  - Supersession chain closed at 7 owner-ratified supersessions (b67af54f → c41da990 → 06436207 → 98c1bf81 → eec70750 → 43b7792a → 85c66bdd); one-shot refusal re-asserted at each re-seal
  - Q12 rulings ratified and executed: (a) pg-contrast --run <k> per-run selector (default invocation byte-identical), (c) redaction-audit scope = the contrast batch's own artifacts + uuid harness-id allowlist declared in the manifest
  - pg-contrast --run regression tests (test/qualify-contrast.test.mjs g–k), full qualify suite green (3541 tests / 3507 pass / 0 fail / 34 skipped), lint exit 0, format:check exit 0
affects: [167-13 (cross-lane audit — two candidates named below), 167-14/167-15 (ledger closure)]

# Actuals
actuals:
  tokens: 54000
  tasks: 3
  commits: 9
plan_head_before: f4d7176371acbd86f9932062632e738ae3f6a631
plan_head_after: 4281eced

# Tech tracking
tech-stack:
  added: []
  patterns: [replicate-the-procedure-not-the-identity, assert-then-append durable rows, supersede-never-rewrite seal chain, minimal-selector-with-byte-identical-default (Q11 --slot-start pattern, reused by Q12 --run), per-run-vehicle = per-slot/per-run disposable container + readiness gate]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-wal02.jsonl (80 proof rows, four cohorts of 20)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/wal-02/{SQLite,PG}-WAL-{SEQ,PAIR}/<1..20>/ raw logs per slot
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/contrast.jsonl (6 declaration rows + 6 observation rows + 6 per-invocation summary rows, all keyed to 85c66bdd)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/contrast-run-0{1..6}.{runs,out}.jsonl
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL-superseded-{eec70750,43b7792a}.json (prior seals preserved byte-exact)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/superseded/{wal02-sqlite-full-cohort-label-attempt-1, wal02-eec70750-attempt/, contrast-shared-container-attempt-1, contrast-selective-probe-attempt-1}/
  modified:
    - scripts/qualify/lane-runner.mjs (Q11 --slot-start offset)
    - scripts/qualify/pg-contrast.mjs (Q12 (a) --run <k> selector)
    - test/qualify-runner.test.mjs (Q11 regression), test/qualify-contrast.test.mjs (Q12 regression g–k)
    - .planning/…/evidence/167-SEAL.json (supersessions #6, #7), 167-EVIDENCE-MANIFEST.jsonl (provenance rows)

key-decisions:
  - Q3 Route A (owner-ratified, predeclared): six dual-engine contrast runs aligned with 165's budget; the table in 167-DECISION-Q3.md was fixed BEFORE the first launch and never extended.
  - Q10/Q11 Route 1 (owner-ratified): per-slot fresh containers are the PG cohort vehicle — lane-runner --slot-start offset added (gate untouched, default byte-identical); WAL-02 re-run so every final row keys to the post-fix candidate (supersession #6).
  - Q12 (a) (owner-ratified): pg-contrast --run <k> selector — exactly run k executes and exactly ONE declaration row is appended per invocation, so six per-container invocations yield exactly the predeclared 6-row shape; default invocation byte-identical; the DSN gate applies to the selected run only (sqlite-source runs observed directly, no container) (supersession #7).
  - Q12 (c) (owner-ratified): redaction-audit scope = the contrast batch's own artifacts (contrast.jsonl + its run logs), plus an allowlist: uuid-shaped taskId and upload target values inside WAL/FLK-06 raw trace rows are declared harness identifiers, not credentials; the sealed audit byte is NOT edited; the DSN-leak grep remains the credential gate for all evidence.

# Deviations from Plan

Beyond the owner-ratified decision chain, two executor self-caught errors were superseded verbatim (established Rule-1 precedent, both retained under evidence/superseded/ with manifest provenance rows):
1. Cohort-label shape error on the first SQLite re-run (9e527b28) — re-run with the plan's exact --cohort flags.
2. Contrast shared-container attempt (69a9bea7) — runs 2–4 fixture-collided before any probe; superseded, structural blockers reported to owner → Q12.
3. Contrast selective-probe attempt (4281eced commit message + manifest row): the container readiness gate (in-container pg_isready) passed before Postgres actually accepted queries on the mapped host port; the sealed probe honestly recorded runs 1–4 not-exercisable. Superseded verbatim; clean re-run used a select-1 gate (node+pg retry loop against the mapped DSN) before each pg-source invocation.

**Dual-candidate record (honest, per Q12 instruction):** WAL-02's 80 rows were produced at candidate 43b7792a8149572878bdfe273e71f3d73686e2cf (the seal at their execution time — proof-gate PASS at that candidate). The contrast batch ran at the NEW candidate 85c66bdd6e0db0dd68c428e7245a710e438004b4, because supersession #7's fix commit necessarily moved the seal AFTER the WAL rows existed (Q11 precedent: rows keyed to the seal of their own execution window; every supersession re-seal has moved the candidate). Both candidates are named here, in the manifest provenance rows, and in every row's own candidate field; 167-13's cross-lane audit is the plan that governs whether a single-candidate re-key is required — flagged here for it, not silently reconciled.

# Supersession ledger (7 total, all owner-ratified)

| # | Decision | Fix commit | Superseded seal |
|---|----------|-----------|-----------------|
| 1 | Q5 Route A | b67af54f | 167-SEAL-superseded-b67af54f.json |
| 2 | Q6 Route A | c41da990 | 167-SEAL-superseded-c41da990.json |
| 3 | Q7 Route A | 06436207 | 167-SEAL-superseded-06436207.json |
| 4 | Q8 Option 1 | 98c1bf81 | 167-SEAL-superseded-98c1bf81.json |
| 5 | Q9 Route A | eec70750 | 167-SEAL-superseded-eec70750.json |
| 6 | Q11 Route 1 (--slot-start) | 43b7792a | 167-SEAL-superseded-eec70750.json (re-sealed at 43b7792a) |
| 7 | Q12 (a)+(c) (--run selector + audit scope/allowlist) | 85c66bdd | 167-SEAL-superseded-43b7792a.json — live seal now pins 85c66bdd6e0db0dd68c428e7245a710e438004b4, drift clean, one-shot refusal re-asserted (exit 1) |

# Verification (executed, with results)

- `seal-candidate --verify-drift` → exit 0 before each batch and after every re-seal (43b7792a, then 85c66bdd)
- WAL-02: LANE_BATCH_OK 80/80 first-attempt across four cohorts of 20; `proof-gate --lane wal-02 … --require-20-first-attempt --require-no-retries --require-selector-verified --require-raw-logs --require-ledger-separation` → PROOF_GATE_OK at 43b7792a
- Contrast batch: `pg-contrast.mjs --run k` ×6 (runs 1–4 pg->sqlite, each under its OWN fresh postgres:17-alpine container with select-1 readiness gate; runs 5–6 sqlite->pg, no container) → 6 declaration rows + 6 observation rows, declared=6 observed=6 na=0 (CONTRAST_OK), every run exitCode 0, outcome=normal, freshReaderSawCommittedRow=true, rollbackControlClean=true, heldReader.afterTxEnd=1
- Q12(c) audit verdicts: scoped `--audit-redaction` over contrast.jsonl + its 6 run logs → exit 0 (7 files, 0 hits); DSN-leak grep over the ENTIRE evidence tree → 0 files; full-tree audit → exit 1 with 490 uuid-kind hits, 0 dsn hits — all 490 adjudicated as harness taskId/upload-target identifiers under the owner-ratified allowlist (manifest row `167-supersession-7-q12c-redaction-audit-scope`)
- pg-contrast probe failed with no DSN in a test out-dir → honest not-exercisable rows with reasons, exit 0 (D-08 path re-exercised)
- Full qualify suite: 3541 tests / 3507 pass / 0 fail / 34 skipped; lint exit 0; format:check exit 0

# Known Stubs

None — every artifact is produced by the sealed tools at a recorded candidate; no placeholder or unwired output exists in this plan's files.

# Self-Check: PASSED
