---
phase: "146"
slug: "playwright-wiki-fence-oidc-getter-cleanup"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-04"
---

# Phase 146 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (unit/contract) + @playwright/test (e2e fence) |
| **Config file** | `playwright.config.*` (shared — plan-time decision whether an `e2e/wiki.playwright.config.mjs` is needed) |
| **Quick run command** | `node --test test/api-config-doc-contract.test.mjs test/oidc-docs.test.mjs` |
| **Full suite command** | `npm test` (includes 10× zero-retry wiki fence loop) |
| **Estimated runtime** | ~90 seconds (dominated by the Playwright fence) |

---

## Sampling Rate

- **After every task commit:** Run quick run command (OIDC doc-contract byte-pins must stay green)
- **After every plan wave:** Run full suite command
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 90 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 146-01-01 | 01 | 1 | WIKI-02 | — | N/A | e2e | Playwright wiki fence spec run | ❌ W0 | ⬜ pending |
| 146-01-02 | 01 | 1 | WIKI-02 | — | N/A | e2e stability | 10× consecutive fence run at retries=0 | ❌ W0 | ⬜ pending |
| 146-01-03 | 01 | 1 | OIDC-01 | — | N/A | grep + contract | grep for `oidcMode` consumers; `node --test test/api-config-doc-contract.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `e2e/wiki.spec.mjs` — Playwright fence spec (created by the phase itself; stubs first if fixture scaffolding lags)
- [ ] Disposable EN-only fixture source root (cleaned up on success, failure, AND interruption — researcher noted this must be an explicit success criterion)

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| (none) | — | — | — |

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
