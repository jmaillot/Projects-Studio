---
phase: "179"
slug: "backup-scope-filtering"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-14"
---

# Phase 179 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (built-in), `--test-concurrency=2`, `--test-timeout=120000` [VERIFIED: package.json `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`] |
| **Config file** | none — flags inline in `package.json`; 238 `test/*.test.mjs` files present |
| **Quick run command** | `node --test test/backup-export.test.mjs test/restore-import.test.mjs` |
| **Full suite command** | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| **Estimated runtime** | writer+restore subset ~seconds; full suite per carried baseline (3654 tests) — minutes |
| **Carried baseline (v3.28 close)** | 3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0 [VERIFIED: .planning/STATE.md:42] |

---

## Sampling Rate

- **After every task commit:** the touched file(s) only — `node --test test/backup-export.test.mjs` for the writer task, `node --test test/restore-import.test.mjs` for the pin-flip task
- **After every plan wave:** `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — compare against the carried baseline; expect a small positive delta from the new cases and **no new skips**
- **Before `/gsd-verify-work`:** full suite must be green (exit 0, 0 fail) + the falsifiability procedure re-run once + `npm run lint` and `npm run format:check` clean
- **Max feedback latency:** seconds for per-task sampling

---

## Per-Task Verification Map

Task IDs are assigned by the planner; the SC→test map below is the contract every task row must honor.

| SC | Behavior | Test Type | Automated Command | File Exists | Status |
|----|----------|-----------|-------------------|-------------|--------|
| SC1 | workspace + project archives: 4 data tables, no `*.ndjson` for any of the 8 credential tables anywhere in the tar | unit (in-process writer + host tar) | `node --test test/backup-export.test.mjs` | ✅ file exists, ❌ case is new (Wave 0) | ⬜ pending |
| SC1 (unit seam) | `tablesForScope('instance').length === 22`, `…('workspace').every(data)`, `…('galaxy')` throws `/unknown scope kind/` | unit (pure) | `node --test test/backup-export.test.mjs` | ❌ new case | ⬜ pending |
| SC2 | instance archive manifest === `TABLES` verbatim (22, order included) | unit | `node --test test/backup-export.test.mjs` | ❌ new case (moved from `:119`) | ⬜ pending |
| SC3 (import) | a post-fix workspace archive imports as-new `ok:true`, doc content intact | integration | `node --test test/restore-import.test.mjs` | ✅ existing cases, ❌ 3 assertions re-pinned | ⬜ pending |
| SC3 (overwrite) | a post-fix workspace and project archive overwrites `ok:true` | integration | `node --test test/restore-overwrite.test.mjs` | ✅ existing — must stay green untouched | ⬜ pending |
| SC3 (named e2e) | export → preview → import → restored | integration (**substituted** — see Wave 0) | `node --test test/restore-import.test.mjs` | ✅ substituted home — fullcycle file is env-gated skip in default CI (PATTERNS Hand-Off Note 3); restore-overwrite suite (40 real `runExport` archives) co-covers SC3 | ⬜ pending |
| SC4 | the pin fails pre-fix, passes post-fix | falsifiability | manual procedure (see Manual-Only) | — | ⬜ pending |
| (compat) | a pre-fix 22-table workspace archive still imports | integration | `node --test test/restore-import.test.mjs` | ❌ new case (research Open Question 2) | ⬜ pending |
| (unchanged) | dual-engine manifest parity | opt-in | `node --test test/pg-matrix.test.mjs` | ✅ existing — asserts equality only, unaffected | ⬜ pending |
| (unchanged) | S3/FTP/SMB upload wiring | unit | `node --test test/backup-{s3,ftp,smb}-wiring.test.mjs` | ✅ existing — content-agnostic | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/backup-export.test.mjs` — **rewrite**: `:119` 22-table assertion moves to the instance case; project-scope case asserts 4 data tables
- [ ] `test/backup-export.test.mjs` — **new**: SC1 workspace pin (+ project twin), the `tablesForScope` unit pin, the SC2 instance-verbatim pin, and a tar-entry assertion (`manifest.json` + exactly 4 `<table>.ndjson` + scoped blobs)
- [ ] `test/restore-import.test.mjs` — **re-pin**: `:335-337`, `:564-566`, `:590-597` to the new skip-report contract; keep every negative row-count assertion
- [x] ~~`test/backup-restore-fullcycle-e2e.test.mjs` — new named export→import criterion-3 case~~ **SUBSTITUTED** (checker advisory 2, accepted): the file is `test.skip` unless `POSTGRES_TEST_URL && MINIO_TEST_URL` (`:54-57`), so a case there proves nothing in the default gate (PATTERNS Hand-Off Note 3). The named export→import case lives in `test/restore-import.test.mjs`; `test/restore-overwrite.test.mjs` (40 cases minting real `runExport` archives) co-covers SC3 unchanged.
- [ ] `test/restore-import.test.mjs` — **new (recommended)**: pre-fix-shape compatibility case (research Open Question 2)
- No framework install, no shared-fixture work — `test/backup-export.test.mjs`'s `DATA_DIR` + `freshDb()` harness (`:20-79`) already provides everything

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| SC4 falsifiability: the new manifest-content pin fails against pre-fix `runExport` | SEC-01 | Requires reverting the production hunk; cannot run both shapes in one suite pass | Revert the `:815` hunk (restore the unconditional `TABLES` iteration), run the SC1 case, observe red, re-apply the fix, observe green |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s per-task sampling
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
