---
phase: "122"
slug: "reformat-pre-flight-carve-outs-scanner-e2e-gate-repair"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 122 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), `--test-concurrency=2` (frozen) |
| **Config file** | none (glob `test/*.test.mjs`) |
| **Quick run command** | `node --test test/i18n-scan.test.mjs` |
| **Full suite command** | `npm test` (baseline 2829 / 0 documented failures) |
| **Estimated runtime** | ~20 s quick · ~5 min full · ~15–20 min e2e (D-122-14 budget) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/i18n-scan.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 122-01-xx | 01 | 1 | CAR-01 | — | N/A | shell | `npx prettier --check public/sw.js src/lib/timezones.js docs README.md` | ✅ | ⬜ pending |
| 122-01-xx | 01 | 1 | CAR-02 | — | N/A | unit | `node --test test/sw-contract.test.mjs` | ✅ | ⬜ pending |
| 122-01-xx | 01 | 1 | CAR-03 | — | N/A | unit-adjacent | `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` | ✅ (bash) | ⬜ pending |
| 122-01-xx | 01 | 1 | CAR-04 | — | N/A | unit | `node --test test/oidc-docs.test.mjs` | ✅ | ⬜ pending |
| 122-0x-xx | 0x | x | SCN-01/02 | — | N/A | unit | `node --test test/i18n-scan.test.mjs` (extend, D-122-15) | ✅ | ⬜ pending |
| 122-0x-xx | 0x | x | SCN-03 | — | N/A | unit | scanner CLI tests + `cat test/fixtures/i18n-pending.json` (must stay empty) | ✅ | ⬜ pending |
| 122-0x-xx | 0x | x | E2E-01..03 | — | N/A | e2e | `npm run e2e` (155 executed / 149 pass / 6 known) | ✅ (after repair) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — existing infrastructure covers all requirements; the only new test is the SCN-02 regression case inside the existing suite (D-122-15).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Pretend `--write` no-op over carve-out paths | CAR-01 | Proof is a clean `git status --short`, recorded in notes/ (D-122-12 measure-first) | run `npx prettier --write` over the four paths; verify status empty |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20 s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
