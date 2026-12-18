---
phase: "191"
slug: "postgresql-transaction-semantics"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-18"
---

# Phase 191 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` test script |
| **Quick run command** | `node --test test/db-adapter.test.mjs test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs` |
| **Full suite command** | `npm test` (default, zero live-PG dependency) — plus live-PG verdict suite: `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` |
| **Estimated runtime** | ~180s default `npm test`; ~30–60s live-PG suite including disposable container boot/teardown |

---

## Sampling Rate

- **After every task commit:** Run the quick run command (default suite subset; no Docker).
- **After every plan wave:** Run `npm test` (must stay green and skip live-PG cleanly) and `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` (live container boots/tears down).
- **Before `/gsd-verify-work`:** Full suite must be green; live-PG NV1/NV6 suite green with red-first evidence captured.
- **Max feedback latency:** 180 seconds (default quick suite; live-PG suite on wave/phase gate).

---

## Per-Task Verification Map

> Task IDs are finalized by the planner; rows below bind each phase requirement/behavior to its automated verification. Update the Task ID column when plans land.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 191-01-T1 | 191-01 | 1 | NV1 | T-191-01 | Mid-`db.tx` throw rolls back every module-level facade write on live pg (row absent after rejection, matching SQLite control) | integration (live PG, adapter) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ✅ | ✅ green |
| 191-01-T2 | 191-01 | 1 | NV1 | T-191-02 | Concurrent tx bodies do not interleave/leak: module-level facade write inside an open tx is invisible to another connection until commit, rolled back on throw | integration (live PG, adapter, barrier) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ✅ | ✅ green |
| 191-02-T1 | 191-02 | 2 | NV6 | T-191-03 | Concurrent same-revision doc PUTs on live pg: exactly one 200 winner + one 409 `workspaceChanged`; no lost update; no stale-snapshot deletion of winner's task; stored revision = R+1 | integration (live PG, HTTP) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ✅ | ✅ green |
| 191-02-T2 | 191-02 | 2 | NV6 | T-191-04 | Stale revision predicate: stale writer affects 0 rows, 409 returns fresh revision; `syncTaskFts`/webhooks/email claims skipped for loser | integration (live PG, HTTP/DB assertions) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ✅ | ✅ green |
| 191-01-T2 | 191-01 | 2 | NV6 | T-191-05 | Rollback consistency: doc update + `syncTaskFts(scope, ...)` in one tx, forced throw → `workspaces.doc` unchanged and `task_search_projection` has no rows for the workspace | integration (live PG, adapter) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ✅ | ✅ green |
| — | — | 1 | NV1/NV6 | — | Regression: SQLite tx serialization + rollback control remains green | unit | `node --test test/db-adapter.test.mjs` | ✅ | ✅ green |
| — | — | 1 | NV1/NV6 | — | Regression: static tx-scope pins (IN-03/IN-06), server.js static audit, runtime dependency pin | static | `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/db-adapter.test.mjs` | ✅ | ✅ green |
| — | — | 2 | NV1/NV6 | — | Regression: default `npm test` performs zero Docker/live-PG activity and exits 0 | suite | `npm test` | ✅ | ✅ green |
| — | — | 2 | NV1/NV6 | — | Regression: opt-in pg matrix smoke on the same live container (optional) | integration (live PG, opt-in) | `POSTGRES_TEST_URL=... node --test test/pg-matrix.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/helpers/pg-live.mjs` — disposable `postgres:17-alpine` container boot on loopback via Docker, `pg` readiness probe with deadline, unique name, `finally` teardown; lazy/gated, zero Docker activity on import or when env gate absent; reuse `freePort()` and `dropPgSchema()`.
- [x] `test/pg-tx-semantics.test.mjs` — NV1/NV6 live-PG tests listed in the map, each behind `maybe = gate ? test : test.skip` (default `npm test` skips with exit 0); named red-first test cases; never print DSNs.
- [x] Red-first evidence capture workflow: run the new live suite against the unfixed tree and record failing output for NV1 and NV6 before applying fixes; rerun green after.
- [x] Optional static regression pin: source check that `pgGet`/`pgAll`/`pgRun` consult the ambient client and/or that the doc-PUT UPDATE carries `and revision = ?` (live tests are the primary proof).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Accepted-risk verdict rationale (fallback only if Docker unavailable at execution) | NV1/NV6 | Requires observed environment/runtime evidence | Run the bounded observation script from NEEDS-VALIDATION.md against a loopback PG and record observed outputs; confirm no `needs-validation` lead remains. |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-18

---

## Validation Audit 2026-12-18

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

All NV1/NV6 requirements are covered by the live-PG suite (`PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs`, 7/7 pass) and the static/db-adapter regression suites; the live-PG UAT backstop cells were exercised against a disposable `postgres:17-alpine` container (5/5 pass). No manual-only gaps remain.
