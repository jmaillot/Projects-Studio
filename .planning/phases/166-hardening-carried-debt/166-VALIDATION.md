---
phase: "166"
slug: "hardening-carried-debt"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-08"
---

# Phase 166 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), flags on the npm `test` script |
| **Config file** | none — flags on the npm `test` script [VERIFIED: package.json:19-24] |
| **Quick run command** | `node --test test/restore-overwrite.test.mjs test/email-outbox.test.mjs test/compose-config.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~minutes (suite baseline: 3389 passing per Phase 161 Plan 05 authorized +5) |

---

## Sampling Rate

- **After every task commit:** Quick run command for the touched test files
- **After every plan wave:** Run `npm test` (hold-or-improve baseline: 3389/3351/0/33 per STATE.md)
- **Before `/gsd-verify-work`:** Full suite green + `npm run lint` + `npm run format` clean
- **Max feedback latency:** ~120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| {N}-xx-xx | — | 0 | HARD-03 | T-166-01 | passTokenOk: equal digests true, different false, undefined/empty header false, fixed output size | unit | `node --test <passTokenOk test file>` | ❌ W0 | ⬜ pending |
| {N}-xx-xx | — | — | HARD-02 | — | claimsEligible definite assignment, restore_alert assertions hold | unit (existing) | `node --test test/restore-overwrite.test.mjs test/email-outbox.test.mjs` | ✅ | ⬜ pending |
| {N}-xx-xx | — | — | HARD-03 | T-166-01 | 5 routes: correct token passes, wrong/missing token 404, unset env 404 | integration (existing) | `node --test test/backup-scheduler.test.mjs test/reminder*.test.mjs` | ✅ | ⬜ pending |
| {N}-xx-xx | — | — | DEBT-01 | — | MAIL_REPLY_TO configured→header present, unset→absent, invalid→refused | unit | `node --test test/email-outbox.test.mjs` | ❌ W0 | ⬜ pending |
| {N}-xx-xx | — | — | DEBT-01 | — | compose `:latest` tag switch + compose-config assertion | unit | `node --test test/compose-config.test.mjs` | ✅ | ⬜ pending |
| {N}-xx-xx | — | — | HARD-01 | — | driver still parseable after suppress-pattern removal | smoke | `node --check <156 driver.mjs path>` | n/a (one-liner) | ⬜ pending |
| {N}-xx-xx | — | — | DEBT-02 | — | oidcMode census clean | verify-only | `git grep -n -w oidcMode -- src test` | n/a | ⬜ pending |
| {N}-xx-xx | — | — | DEBT-03 | — | seed statuses reconciled (SEED-261130 + sweep) | verify-only | `head -6 .planning/seeds/*.md` | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Unit test for the D-04 helper (`passTokenOk`): equal digests true, different false, undefined/empty header false, fixed output size — in an existing or new small test file
- [ ] MAIL_REPLY_TO behavior test (configured → Reply-To header present; unset → absent; invalid → refused) — fits `test/email-outbox.test.mjs` or a mailer-focused file
- [ ] Compose tag assertion: confirm `test/compose-config.test.mjs` whole-file scope before the `:latest` switch

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| oidcMode census at release candidate | DEBT-02 | Verify-only sweep, result recorded in SUMMARY | `git grep -n -w oidcMode -- src test` (+ `e2e/` pathspec guarded if absent) |
| Seed status sweep | DEBT-03 | Ledger-state reconciliation, no runtime behavior | `head -6 .planning/seeds/*.md` and record consistency |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
