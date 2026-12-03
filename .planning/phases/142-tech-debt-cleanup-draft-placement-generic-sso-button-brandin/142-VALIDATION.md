---
phase: "142"
slug: "tech-debt-cleanup-draft-placement-generic-sso-button-brandin"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-03"
---

# Phase 142 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (Node built-in, `.mjs` test files) |
| **Config file** | none — node:test default runner |
| **Quick run command** | `node --test test/<target>.test.mjs` |
| **Full suite command** | `node --test test/` |
| **Estimated runtime** | ~30 seconds (full suite; per-file < 2 s) |

---

## Sampling Rate

- **After every task commit:** Run the task's targeted `node --test test/<file>.test.mjs`
- **After every plan wave:** Run `node --test test/` (full suite)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 142-01-01 | 01 | 1 | W1 (draft placement) | — | N/A | gate/unit | `node --test test/wiki-validation-134.test.mjs` | ✅ | ⬜ pending |
| 142-01-02 | 01 | 1 | W2 (entra gate) | T-142-01 | Generic-mode groups never match entra-only claim pass | unit | `node --test test/groups-sso.test.mjs` + new pin test | ✅ / ❌ W0 | ⬜ pending |
| 142-01-03 | 01 | 1 | W3 (SSO button) | — | N/A | i18n/unit | `node --test test/i18n-pages.test.mjs` | ✅ | ⬜ pending |
| 142-01-04 | 01 | 1 | suite re-base (D-15) | — | N/A | full suite | `node --test test/` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Pin test for W2 (generic-mode groups never match) — new test file following `test/groups-sso.test.mjs` idioms
- [ ] `test/i18n-pages.test.mjs` oracle table update lands with the locale change (same commit)

*Existing infrastructure (node:test, 3174/0/32 baseline) covers all other phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| SSO button label renders correctly per IdP mode in the live login page | W3 | Visual rendering of HTML template with locale substitution | Load `/auth` login page with `OIDC_ISSUER_URL` set to a generic IdP; confirm label is generic (not "Continue with Microsoft"); repeat with entra issuer |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
