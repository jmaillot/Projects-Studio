---
phase: "187"
slug: "auth-surfaces"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-15"
reconciled: "2026-12-15 — task IDs reconciled to plans 187-01/02/03 (waves 1/2/3, sequential on shared server.js)"
---

# Phase 187 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (`node --test`) |
| **Config file** | none — individual `test/*.test.mjs` suites |
| **Quick run command** | `node --test test/login-throttle.test.mjs test/bootstrap-stamp.test.mjs test/recovery-hash.test.mjs` (new suites; names per 187-RESEARCH.md) |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds (full suite baseline: 3654 tests, exit 0) |

---

## Sampling Rate

- **After every task commit:** Run the new phase-187 test suites (`node --test` on the three new regression files)
- **After every plan wave:** Run `npm test` (full suite must stay green — no regressions in auth-adjacent suites)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 187-01-T1 | 01 | 1 | MED-05 | T-187-01 | Red-first throttle regression: varied-email flood exhausts shared IP budget (fails pre-fix) | unit/integration | `node --test --test-reporter=tap test/login-throttle.test.mjs` | ❌ W0 | ✅ green |
| 187-01-T2 | 01 | 1 | MED-05 | T-187-01/T-187-02 | Two-stage throttle live: `login-ip\|` + `login-acct\|` keys, both cleared on success, 2FA clears neither | unit/integration | `node --test test/login-throttle.test.mjs` | ❌ W0 | ✅ green |
| 187-02-T1 | 02 | 2 | MED-06 | T-187-03 | Red-first boot refusal: password-only ADMIN_EMAIL not stamped (fails pre-fix) | unit/integration | `node --test --test-reporter=tap test/bootstrap-stamp.test.mjs` | ❌ W0 | ✅ green |
| 187-02-T2 | 02 | 2 | MED-06 | T-187-03 | Gate live: refusal names reason (D-114 fallback), OIDC-linked match stamped, boot continues | unit/integration | `node --test test/bootstrap-stamp.test.mjs` | ❌ W0 | ✅ green |
| 187-03-T1 | 03 | 3 | LOW-04 | T-187-04 | Red-first: hashRecoveryCode scrypt$ format, per-code salt uniqueness, legacy sha256 verify (fails pre-fix) | unit | `node --test --test-reporter=tap test/recovery-hash.test.mjs` | ❌ W0 | ✅ green |
| 187-03-T2 | 03 | 3 | LOW-04 | T-187-04/T-187-05 | Rotation inserts salted; burn by row id with `used_at IS NULL`; tfa-* suites green | unit/integration | `node --test test/recovery-hash.test.mjs test/tfa-login.test.mjs test/tfa-recovery-regen.test.mjs test/tfa-enrollment.test.mjs` | ⚠️ 1 new + 3 existing | ✅ green |
| 187-03-T3 | 03 | 3 | SEC-08 | — | Full-suite phase gate | full suite | `npm test` + `npm run format:check` | ✅ | ✅ green |
| 187-04-T1 | 04 | 4 | MED-05 | — | MAJ-01: unknown email locks like a known one — hashed-email stage-2 key `login-acct\|h:<sha256(email)>`, oracle-free stage 2 (`MAJ-01` cell) | integration | `node --test test/login-throttle.test.mjs` | ✅ | ✅ green |
| 187-04-T2 | 04 | 4 | MED-05 | — | MAJ-04/MIN-04: success clears ONLY the account key; IP budget is failure-consumed (`MAJ-04` cell) | integration | `node --test test/login-throttle.test.mjs` | ✅ | ✅ green |
| 187-04-T3 | 04 | 4 | MED-05 | — | MAJ-02: account lock is a non-extendable 5-min cooldown, distinct from the 15-min IP window (`MAJ-02` cell) | integration | `node --test test/login-throttle.test.mjs` | ✅ | ✅ green |
| 187-04-T4 | 04 | 4 | MED-05 | — | MAJ-03: stage-1 IP budget 50/15min — co-tenant logs in after another account burns 10 failures (`MAJ-03` cell) | integration | `node --test test/login-throttle.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*NOTE: task IDs reconciled to plans 187-01/02/03/04 (187-01: 2 tasks, 187-02: 2 tasks, 187-03: 3 tasks; gap closure 187-04: 4 rows added below).*

---

## Wave 0 Requirements

- [x] `test/login-throttle.test.mjs` — red-first regression: varying `email` per attempt must NOT reset/bypass throttle; 2FA challenge branch must clear neither counter (D-68)
- [x] `test/bootstrap-stamp.test.mjs` — red-first regression: operator stamp refused without verified identity, refusal reason surfaced, boot continues (D-04)
- [x] `test/recovery-hash.test.mjs` — red-first regression: per-code salt + race-safe burn by row id with `used_at IS NULL`; legacy sha256 rows verifiable via timing-safe compare

*All three suites must FAIL before the fix (red-first) and PASS after, matching the project's red-first discipline from Phase 186.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Armed-boot operator verification gate UX | MED-06 | Live boot flow with real OIDC provider | Boot an instance without a verified identity; observe refusal message and continued startup |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (phase 190 campaign-close reconciliation)

---

## Validation Audit 2026-12-16

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audit context: state A — VALIDATION.md was seeded at plan time with all seven map rows `⬜ pending`, the provisional-ID NOTE in place and Wave 0/Sign-Off boxes unticked. After execution of plans 187-01/02/03 and the 187-04 gap closure (MAJ-01..04 + MIN-04), the targeted suites `node --test test/login-throttle.test.mjs test/bootstrap-stamp.test.mjs test/recovery-hash.test.mjs` ran green (19 tests / 19 pass / 0 fail, exit 0) during the phase-190 campaign-close reconciliation; the verified cells `MAJ-01`..`MAJ-04`, `MED-05a`, `MED-06a/b/c`, `D-05`/`D-06` and `2FA-challenge` were grep-confirmed present. Full-suite baseline note: `npm test` ran 3809 tests / 3775 pass / 0 fail / 34 skipped at the phase-189 gate, and the phase suites stay green on the current tree. All per-task statuses flipped to `✅ green`, four `187-04-T1..T4` gap-closure rows appended, the provisional NOTE replaced with the reconciled plans note, Wave 0 and Sign-Off boxes ticked, frontmatter flipped to validated.
