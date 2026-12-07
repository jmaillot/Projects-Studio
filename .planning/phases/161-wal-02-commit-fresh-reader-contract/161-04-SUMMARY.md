---
phase: 161-wal-02-commit-fresh-reader-contract
plan: 04
subsystem: wal-trace-harness-pg-backend
tags: [wal-02, pg-backend, engine-parameterization, verdict-parity, dsn-hygiene, baseline-drift-guard]
requires:
  - 161-EVIDENCE-MANIFEST.jsonl (append-only manifest, prior rows untouched)
  - Plan 03 fix attestation (kind=attestation row — fix SHA consumed by Plan 05)
  - Plan 01 owner approval: local Docker postgres as disposable non-matrix PG vehicle
provides:
  - test/wal-visibility-trace.test.mjs engine-parameterized (GSD_WAL_TRACE_BACKEND sqlite|pg) with identical Step A-E discipline (D-12)
  - pg 4-facet verdicts (transaction-local, fresh visibility, held snapshot, rollback) as separate per-engine verdicts (D-13)
  - verdict/identity classification factored + unit-tested (5 parity tests, always-on, no I/O)
  - kind=harness subtype=attestation (engine=pg) row + hash-linked dev-run artifacts under evidence/pg/dev-run-01
  - kind=harness subtype=guard row (final harness sha256 180be22b) — Plan 05 gate input
affects: [161-05]
tech-stack:
  added: []
  patterns: [engine-parameterized-branch-inside-runOnce, child-env-secret-dsn, repo-anchored-pg-resolution, per-facet-separate-verdicts, identity-complete-strict-bar]
key-files:
  created:
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/pg/dev-run-01/{run.jsonl,stdout.tap,stderr.txt}
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-04-SUMMARY.md
  modified:
    - test/wal-visibility-trace.test.mjs (pg backend branch + factored verdict logic + unit tests, +405/-52)
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl (31 → 33 rows)
decisions:
  - "Engine parameterization enters inside runOnce (BACKEND knob, sqlite default byte-identical); the JSONL driver stays engine-agnostic per PATTERNS"
  - "pg DSN hygiene: GSD_WAL_TRACE_PG_URL parent env → DB_URL (server child) / WAL_TRACE_PG_DSN (probe children) as env secrets only; repo-anchored pg resolution via createRequire(ROOT); grep-verified absent from harness + artifacts"
  - "pg Step E records notApplicable with no command; held facet REPEATABLE READ READ ONLY pinned pre-READY; rollback control uses the specific writer-own-read sentinel (never any-error)"
  - "Deviation [Rule 3]: pg instance-roles grant API fails 22003 (epoch-ms into int4 granted_at, server.js:865) — server.js outside D-27 allowlist, so the pg branch grants backup_operator via direct fixture insert in the disposable DB, disclosed per-run in record.pgFixtureDeviations and in the manifest row"
  - "Deviation [Rule 1]: plan Tests 1-2 polarity was inverted vs the sealed bar (419-424: !freshReaderSawCommittedRow => reproduced) — tests corrected to the sealed operands; sealed bar governs per D-11"
metrics:
  duration: ~35 min wall clock (pg dev run ~9.5 s; two failed pre-attempt launches before the scored first attempt, disclosed)
  completed: "2026-12-07T19:04:00Z"
status: complete
commits: 4
plan_head_before: babd1aa8d405f8bf729084695778b8c67fb4cb8e
plan_head_after: b451f183
actuals:
  tokens: 62000
  tasks: 3
  commits: 4
---

# Phase 161 Plan 04: Engine-Parameterized Trace Harness + PG Backend Summary

One harness, two backends: `GSD_WAL_TRACE_BACKEND` (sqlite default | pg) carries the identical Step A-E discipline onto PostgreSQL with 4 separate facet verdicts, proven end-to-end by one labeled dev run against the owner-approved disposable PG — parity logic unit-tested before any proof slot.

## Tasks Completed

| Task | Type | Commit | Description |
| ---- | ---- | ------ | ----------- |
| 1 | tracer | 2f919cc5 | Engine parameterization + pg backend branch + one pg-mode dev run (D-12) |
| 2 | tdd | 8344bd99 (RED) / b73b2dc7 (GREEN) | Verdict parity + identity bar unit tests (D-13/D-25) |
| 3 | auto | b451f183 | Baseline-drift guard + teardown/final attestation (subtype=guard) |

## Verification Results

- Default-off quick run (TAP): `# skipped 1`, `# fail 0` — gate expression `process.env.GSD_WAL_TRACE === '1' ? test : test.skip` exactly once; registration shape unchanged (159-LEDGER rule)
- Task 1 verify: TAP skip-1 match + `jq` kind=harness engine=pg sha256 row — PASSED
- Task 2 verify (RED→GREEN): RED 5 fail / 0 pass; GREEN 5 pass / 0 fail; gated test still skipped
- Task 3 verify: gate expression count 1 + guard jq row — PASSED
- pg dev run: exit 0, outcome=normal, freshCount=1, held 0→0→1 (tx, pinned pre-READY), rollbackControlClean=true, 4 facet verdicts all green (confirmed/visible/pinned/clean), distinct backend PIDs 90/91/92, serverVersion 17.11, Step E notApplicable (no command)
- DSN hygiene: grep of evidence/pg/ + harness for DSN literal and port — clean

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] pg grant API fixture workaround**
- **Found during:** Task 1 dev run (first launch failed: grant 500, pg code 22003)
- **Issue:** `/api/auth/operator/instance-roles` writes epoch-ms into `instance_roles.granted_at`, declared `integer` (int4) in the pg schema (server.js:865) — the grant can never succeed on pg. Pre-existing pg product bug; server.js is outside the D-27 allowlist so it cannot be fixed in this lane.
- **Fix:** pg branch grants backup_operator via direct fixture insert into the disposable database (granted_at=0), disclosed per-run in `record.pgFixtureDeviations` and in the harness attestation manifest row. SQLite path unchanged.
- **Files modified:** test/wal-visibility-trace.test.mjs
- **Commit:** 2f919cc5

**2. [Rule 1 - Bug] Plan Test 1/2 polarity inverted vs the sealed bar**
- **Found during:** Task 2 GREEN (sealed-bar implementation failed the plan's Test 1 as written)
- **Issue:** Plan behavior lines said `freshReaderSawCommittedRow=false → 'normal'` and `true → 'reproduced'`, inverting the sealed bar at wal-visibility-trace.test.mjs:419-424 (`writerConfirmed && rollbackClean && !freshReaderSawCommittedRow ? 'reproduced' : 'normal'` — a fresh reader MISSING the writer-confirmed row IS the reproduction).
- **Fix:** Tests corrected to the sealed operands (missing-row + clean controls → 'reproduced'; saw-row → 'normal'). Sealed bar governs per orchestrator instruction / D-11.
- **Files modified:** test/wal-visibility-trace.test.mjs
- **Commit:** b73b2dc7

### Setup Notes (disclosed, not scored)
- Two dev-run launches failed BEFORE any test-step measurement (grant 22003; signup 409 from leftover rows in the shared disposable DB) — disposable schema reset, then the scored first attempt ran clean. Disclosed in the manifest row.

## Auth Gates
None.

## Threat Model Notes
- T-161-10 (DSN disclosure): DSN env-secret only, repo-anchored pg resolution, sanitized artifacts — verified by grep.
- T-161-11/T-161-12 (fixture tampering/interpolation): disposable dedicated DB (wal_trace_dev on an ephemeral container, removed after the run), parameterized queries, fixture IDs generated per run.
- T-161-13 (held tx leak): all parent pg clients ended in `finally`; stuck held child SIGKILLed; child clients end in their own lifecycle.
- **New surface discovered (out of allowlist, deferred):** server.js:865 pg schema declares `granted_at`/epoch-ms columns as int4 — any pg instance-role grant fails 22003. Pre-existing product bug outside D-27; NOT fixed; flagged for a future lane.

## Known Stubs
None — no placeholder data flows to UI; the `postHocCheckpoint.notApplicable` pg record is an honest per-contract verdict (D-12 Step E rule), not a stub.

## Self-Check: PASSED
- Commits verified: 2f919cc5, 8344bd99, b73b2dc7, b451f183 (all present in `git log`)
- Files verified: evidence/pg/dev-run-01 artifacts, manifest rows 32-33, harness modifications
- Disposable PG container removed after the run; no leaked credentials in committed artifacts
