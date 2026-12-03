---
phase: "138"
slug: "cert-mode-aud-injection"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| 138-01-01 | 01 | 1 | FLOW-02 | — | assertion `aud` correct per mode; no credential/URL leakage in throws | unit (golden byte-pin) | `node --test test/oidc-assertion.test.mjs` | ✅ | ✅ green |
| 138-01-02 | 01 | 1 | FLOW-02 | — | CERT_GOLDEN wire body unchanged (entra mode) | unit (wire pin) | `node --test test/oidc-byte-pin.test.mjs` (the golden's actual home; originally listed as oidc-sso) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Existing infrastructure covers all phase requirements — goldens and helpers already exist in test/oidc-assertion.test.mjs and test/oidc-sso.test.mjs; new vectors append to the existing files.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| *(none — the grep gate below was automated by the Phase 142 Nyquist backfill)* | — | — | — |

> The former manual row ("grep-verify no hardcoded entra audience remains in the builder body") is now automated: `test/oidc-assertion.test.mjs` closes with a grep-gate test pinning exactly one `oauth2/v2.0/token` occurrence in oidc.js — readConfig only, never the builder.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03 (Phase 142 Task 4 / D-12 Nyquist backfill — inline audit; nested subagent dispatch unavailable, workflow executed by the executor)

## Validation Audit 2026-12-03 (Phase 142 Task 4 / D-12 backfill)

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Evidence at promotion time: test/oidc-assertion.test.mjs 11/11; test/oidc-byte-pin.test.mjs 9/9 (CERT_GOLDEN); full suite 3208/3176/0/32.
