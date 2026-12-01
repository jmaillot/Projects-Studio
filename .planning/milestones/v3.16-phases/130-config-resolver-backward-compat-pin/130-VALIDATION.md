---
phase: "130"
slug: "config-resolver-backward-compat-pin"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 130 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), Node v24.21.0 |
| **Config file** | none — glob convention `test/*.test.mjs` |
| **Quick run command** | `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) |
| **Estimated runtime** | ~30 seconds (full suite) |

---

## Sampling Rate

- **After every task commit:** Run quick command (new/changed test files)
- **After every plan wave:** Run `npm test` (full suite; `test/dependencies.test.mjs` guards the zero-dependency invariant)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 130-01-01 | 01 | 0 | OIDC-02 | — | secret-mode token POST body byte-identical (pinned before dispatch changes) | golden e2e | byte-pin test against unchanged code (D-130-11 sequencing) | ❌ W0 | ⬜ pending |
| 130-xx-xx | 01 | 1 | OIDC-01 | — | pkce mode derived when no credential vars set | unit/e2e | `node --test test/oidc-sso.test.mjs` (matrix row 723 flipped) | ✅ (update) | ⬜ pending |
| 130-xx-xx | 01 | 1 | OIDC-04 | — | `*_FILE` variants resolve same as inline values | unit | new resolver test file | ❌ W0 | ⬜ pending |
| 130-xx-xx | 01 | 1 | OIDC-05 | T-130-01 | ambiguity refuses at boot: secret+cert / cert-no-key / inline+_FILE | unit | new resolver test file (direct resolver call) | ❌ W0 | ⬜ pending |
| 130-xx-xx | 01 | 1 | OIDC-06 | — | legacy secret config boots identically after upgrade | e2e | `node --test test/oidc-sso.test.mjs` (existing secret-mode suite) | ✅ | ⬜ pending |
| 130-xx-xx | 01 | 1 | OIDC-07 | T-130-02 | `oidc: mode=pkce\|secret\|cert` logged; no credential content in log | unit | new resolver test file | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Golden byte-pin test — first task, must be green on unchanged code (D-130-11)
- [ ] Resolver unit test file — `*_FILE` resolution, ambiguity refusal, mode derivation, log shape
- [ ] `test/helpers/oidc-idp.mjs` raw-body recording (behavior-neutral addition)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real IdP PKCE login (success criterion 1) | OIDC-01 | Requires a live OIDC provider with SSO redirect | Configure a self-hosted instance with no credential env vars, complete browser SSO login, confirm session established |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
