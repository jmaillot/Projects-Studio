# Milestone v3.26 Requirements — Fix the Candidates

*Defined: 2026-12-10 · Source: v3.24 closeout candidates (PROJECT.md Next Milestone Goals) — REVIEW.md IN-02..07 (info-severity), the webhook test-route inline compare flagged at 166, and the broken-windows ledger (19 open entries).*

**House standard (applies to every fix requirement):** fix at the identified cause with a small regression test proving it; no retry masking; no assertion weakening; the ordinary gate stays clean on the integrated candidate (baseline **3528 tests / 3494 pass / 0 fail / 34 skipped**, exit 0, skip multiset with the named allowance — re-frozen at QUAL-01, D-05). The phase-167 seal is historical: product and instrument bytes may change freely, but sealed evidence under `.planning/milestones/v3.24-phases/167-*/evidence/` remains append-only and untouched. The qualify-instrument regression suite is **84 cases** in `test/qualify-gate-tools.test.mjs` (145 across the five `test/qualify-*.test.mjs` suites), including the 10 `REVIEW-01..06` cases and 13 `FIX-168` cases, and must stay green.

## Review Info Items (scripts/qualify)

- [x] **REVIEW-01**: IN-02 — `proof-gate.mjs` `bars.noRetries` dead knob resolved: `--require-no-retries` either removed from the CLI/usage or documented as a no-op accepted-by-design flag, with the header text and behavior made consistent
- [x] **REVIEW-02**: IN-03 — `lane-runner.mjs` `assertRedacted` calls in `runLane` guarded like the load-liveness row: a redaction violation mid-batch produces the honest-stop path (report, exit 1, retained rows) instead of an unhandled rejection with partial rows
- [x] **REVIEW-03**: IN-04 — `lane-runner.mjs` `executeSlot` closes parent-side stdout/stderr fds (no per-slot descriptor leak over a long runner process)
- [x] **REVIEW-04**: IN-05 — `gate.mjs` and `pg-contrast.mjs` spawn commands carry bounded `timeout` values, and a SIGTERM result is recorded honestly as a red/timeout row instead of hanging forever
- [x] **REVIEW-05**: IN-06 — `audit-sc1.mjs` `evaluateCausality` returns the registry's `witness` text and the report renders it (the witness vocabulary appears once, not the cause twice)
- [x] **REVIEW-06**: IN-07 — `audit-sc1.mjs` `parseArgs` rejects a value starting with `--` (mirrors the other instrument parsers; malformed input fails fast with a clear message)

## Hardening

- [x] **HARD-01**: The webhook test route's inline token compare (`server.js:9512`, `req.headers['x-webhook-token'] === process.env.WEBHOOK_TEST_TOKEN`) uses the fixed-size timing-safe `passTokenOk` helper — rejection behavior preserved (HARD-03 pattern from 166-01)

## Ledger Hygiene

- [x] **WINDOWS-01**: Every open broken-windows entry (19 rows: 1–15, 17–20) reaches a terminal adjudication — `fixed` (code fixed this milestone or verifiably superseded) or `waived` (owner-ratified reason recorded) — the table is regenerated from the fenced JSON source of truth and `gsd_run windows status` reports `open_count` consistent with the adjudications; no row is silently dropped

## Integrated Qualification

- [x] **QUAL-01**: The ordinary gate is clean on the final integrated candidate — re-frozen at the observed figures **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0**, with the skip multiset digest unchanged from the sealed 167 reference (`7b68e6aa…`) and the named allowance still reconciling (+2 / −1), lint/format/build green, and the qualify-instrument regression suite passes with new cases for each REVIEW-01..06 fix. The suite is honestly composed: **84 cases** in `test/qualify-gate-tools.test.mjs` (145 across the five `test/qualify-*.test.mjs` suites) — re-frozen per `170-DECISION-Q1.md` (D-05), whose record also keeps the derivation of the superseded `122` figure (the five-suite total at tag `v3.25.9`).

## Future Requirements (deferred)

- SEED-261203-7kp start/stop timer — trigger NOT met (needs logged-usage evidence); stays dormant
- FLK-03 / D89-01 — terminal-honest negatives carried from v3.24; reopen only via fresh owner decision or a new same-signature red

## Out of Scope

- Any change to sealed v3.24 evidence bytes (append-only history)
- New product features
- Retry masking, assertion weakening, or sleep-based waits under any circumstance
- Re-opening the FLK-03/D89-01 bounded negatives without fresh owner input

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REVIEW-01..06 | Phase 168 | Complete |
| HARD-01 | Phase 169 | Complete |
| WINDOWS-01 | Phase 169 | Complete |
| QUAL-01 | Phase 170 | Complete |
