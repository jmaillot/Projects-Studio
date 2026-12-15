---
phase: "187"
slug: "auth-surfaces"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 187-01-T1 | 01 | 1 | MED-05 | T-187-01 | Red-first throttle regression: varied-email flood exhausts shared IP budget (fails pre-fix) | unit/integration | `node --test --test-reporter=tap test/login-throttle.test.mjs` | ❌ W0 | ⬜ pending |
| 187-01-T2 | 01 | 1 | MED-05 | T-187-01/T-187-02 | Two-stage throttle live: `login-ip\|` + `login-acct\|` keys, both cleared on success, 2FA clears neither | unit/integration | `node --test test/login-throttle.test.mjs` | ❌ W0 | ⬜ pending |
| 187-02-T1 | 02 | 2 | MED-06 | T-187-03 | Red-first boot refusal: password-only ADMIN_EMAIL not stamped (fails pre-fix) | unit/integration | `node --test --test-reporter=tap test/bootstrap-stamp.test.mjs` | ❌ W0 | ⬜ pending |
| 187-02-T2 | 02 | 2 | MED-06 | T-187-03 | Gate live: refusal names reason (D-114 fallback), OIDC-linked match stamped, boot continues | unit/integration | `node --test test/bootstrap-stamp.test.mjs` | ❌ W0 | ⬜ pending |
| 187-03-T1 | 03 | 3 | LOW-04 | T-187-04 | Red-first: hashRecoveryCode scrypt$ format, per-code salt uniqueness, legacy sha256 verify (fails pre-fix) | unit | `node --test --test-reporter=tap test/recovery-hash.test.mjs` | ❌ W0 | ⬜ pending |
| 187-03-T2 | 03 | 3 | LOW-04 | T-187-04/T-187-05 | Rotation inserts salted; burn by row id with `used_at IS NULL`; tfa-* suites green | unit/integration | `node --test test/recovery-hash.test.mjs test/tfa-login.test.mjs test/tfa-recovery-regen.test.mjs test/tfa-enrollment.test.mjs` | ⚠️ 1 new + 3 existing | ⬜ pending |
| 187-03-T3 | 03 | 3 | SEC-08 | — | Full-suite phase gate | full suite | `npm test` + `npm run format:check` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*NOTE: task IDs above are provisional until PLAN.md files exist — the planner must reconcile this map with actual task IDs.*

---

## Wave 0 Requirements

- [ ] `test/login-throttle.test.mjs` — red-first regression: varying `email` per attempt must NOT reset/bypass throttle; 2FA challenge branch must clear neither counter (D-68)
- [ ] `test/bootstrap-stamp.test.mjs` — red-first regression: operator stamp refused without verified identity, refusal reason surfaced, boot continues (D-04)
- [ ] `test/recovery-hash.test.mjs` — red-first regression: per-code salt + race-safe burn by row id with `used_at IS NULL`; legacy sha256 rows verifiable via timing-safe compare

*All three suites must FAIL before the fix (red-first) and PASS after, matching the project's red-first discipline from Phase 186.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Armed-boot operator verification gate UX | MED-06 | Live boot flow with real OIDC provider | Boot an instance without a verified identity; observe refusal message and continued startup |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
