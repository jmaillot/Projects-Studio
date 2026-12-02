---
phase: "138"
slug: "cert-mode-aud-injection"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-02"
---

# Phase 138 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in runner) |
| **Config file** | none — `node --test` conventions in package.json |
| **Quick run command** | `node --test test/oidc-assertion.test.mjs test/oidc-sso.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds (full suite; quick run ~3s) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/oidc-assertion.test.mjs test/oidc-sso.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds (quick run)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 138-01-01 | 01 | 1 | FLOW-02 | — | assertion `aud` correct per mode; no credential/URL leakage in throws | unit (golden byte-pin) | `node --test test/oidc-assertion.test.mjs` | ✅ | ⬜ pending |
| 138-01-02 | 01 | 1 | FLOW-02 | — | CERT_GOLDEN wire body unchanged (entra mode) | unit (wire pin) | `node --test test/oidc-sso.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Existing infrastructure covers all phase requirements — goldens and helpers already exist in test/oidc-assertion.test.mjs and test/oidc-sso.test.mjs; new vectors append to the existing files.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| grep-verify no hardcoded entra audience remains in builder body | FLOW-02 (criterion 3) | static-analysis assertion, one-liner | `grep -n "oauth2/v2.0/token" oidc.js` — the builder body (lines ~278–300) must not match; the string may live only in readConfig |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
