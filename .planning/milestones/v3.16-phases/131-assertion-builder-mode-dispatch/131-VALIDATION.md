---
phase: "131"
slug: "assertion-builder-mode-dispatch"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 131 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test built-in runner (Node 24, zero new deps) |
| **Config file** | none — suites are self-contained .mjs files |
| **Quick run command** | `node --test test/oidc-assertion.test.mjs test/oidc-config.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | <30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/oidc-assertion.test.mjs test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 131-01-01 | 01 | 1 | OIDC-09 / OIDC-03 | T-131-02 / T-131-03 | PS256 PSS signing, byte-exact golden JWT | golden + unit | `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs` | ❌ W0 | ⬜ pending |
| 131-01-02 | 01 | 1 | OIDC-09 / OIDC-03 | T-131-02 / T-131-01 | exp=now+600, fresh jti, invalid PEM throws | unit | `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs test/oidc-config.test.mjs` | ❌ W0 | ⬜ pending |
| 131-02-01 | 02 | 2 | OIDC-10 / OIDC-03 | T-131-04+ | boot cert pipeline, SPKI pairing, x5t on config | unit | `node --test test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs` | ✅ | ⬜ pending |
| 131-02-02 | 02 | 2 | OIDC-10 | T-131-04+ | refusal matrix with `oidc: cert config — ` prefix | unit | `node --test test/oidc-config.test.mjs test/oidc-assertion.test.mjs` | ✅ | ⬜ pending |
| 131-02-03 | 02 | 2 | OIDC-10 | — | `\n`-escape PEM parity, SECRET unchanged | unit | `node --test … && npm test` (see 131-02-PLAN) | ✅ | ⬜ pending |
| 131-03-01 | 03 | 3 | OIDC-03 / OIDC-09 | T-131-02 | cert dispatch + CERT_GOLDEN wire pin | wire-pin | `node --test test/oidc-byte-pin.test.mjs` | ✅ | ⬜ pending |
| 131-03-02 | 03 | 3 | OIDC-03 / OIDC-09 | T-131-02 / T-131-05+ | mock IdP verifies PS256, seen-jti replay Set | integration | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs` | ✅ | ⬜ pending |
| 131-03-03 | 03 | 3 | OIDC-03 / OIDC-09 / OIDC-10 | all | cert e2e row + replay 400 onto generic marker | e2e | `node --test … && npm test` (see 131-03-PLAN) | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/fixtures/oidc-client-test.crt` + `oidc-client-test.key` — openssl-generated 2048-bit RSA pair (Plan 01 Task 1 includes exact commands)
- [ ] `test/fixtures/oidc-client-wrong.key` — mismatched key for pairing/refusal tests
- [ ] `test/oidc-assertion.test.mjs` — created in Plan 01 Task 1

*No framework install needed: node:test is built in (zero-dep invariant).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| openssl signature corroboration of golden JWT | OIDC-09 | one-time dev-time cross-check with external tool | `openssl dgst -sha256 -verify` with fixture pubkey, `-sigopt rsa_padding_mode:pss -sigopt rsa_pss_saltlen:digest`; record in 131-01 SUMMARY |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify with `<fails_when>` (filled this pass)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (fixtures + assertion suite)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter (set by validate-phase §6)

**Approval:** approved 2026-11-30 (plan-phase checker revision pass)
