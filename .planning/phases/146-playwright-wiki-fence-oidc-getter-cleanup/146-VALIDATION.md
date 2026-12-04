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
| **Config file** | `e2e/wiki.playwright.config.mjs` (dedicated; shared suite excludes the wiki spec) |
| **Quick wiki command** | `npm run e2e:wiki -- --smoke` (fresh build required) |
| **Quick OIDC command** | `node --test --test-name-pattern='anonymous /api/config carries the boot-derived oidcMode' test/oidc-sso.test.mjs` |
| **Full checks** | `npm run build`, `npm run e2e:wiki` (10× at retries=0), and `npm test` (separate unit suite) |
| **Estimated runtime** | Smoke and wire checks provide quick feedback; full gates measured during execution. |

---

## Sampling Rate

- **Per task:** Run the matching plan's checks before proceeding; verify tracer before adding cases.
- **Wave 1:** Run wiki stability, lifecycle probes, and unchanged wiki corpus tests.
- **Before `/gsd-verify-work`:** Run fresh build, wiki stability and unit baseline on combined committed source.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 146-01-01 | 01 | 1 | WIKI-02 | T-146-01, T-146-02 | Anonymous real HTTP and isolated boot | e2e | `npm run build && npm run e2e:wiki -- --smoke`; suite collection checks | ❌ W0 | ⬜ pending |
| 146-01-02 | 01 | 1 | WIKI-02 | T-146-01 through T-146-03 | Public contract and disposable fixture lifecycle | e2e stability | `npm run e2e:wiki`; lifecycle probes as defined in Plan 01; `node --test test/wiki-*.test.mjs` | ❌ W0 | ⬜ pending |
| 146-02-01 | 02 | 2 | OIDC-01 | T-146-04, T-146-05 | Unchanged anonymous config and sign-in UI | census + contract | Client census and no-diff guard; quick OIDC command; `node --test test/oidc-byte-pin.test.mjs test/oidc-docs.test.mjs test/oidc-gates.test.mjs` | ✅ | ⬜ pending |
| 146-02-02 | 02 | 2 | OIDC-01, WIKI-02 | T-146-04, T-146-05 | Rebuilt source with unchanged contracts and suite baseline | integrated gate | `npm run build && npm run e2e:wiki`; `npm test`; scoped diff/lint/format as defined in Plan 02 | ✅ after Wave 1 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `e2e/wiki.spec.mjs` and dedicated config/runner — created and run against the real server in Plan 01's tracer task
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
- [ ] Smoke and gate times recorded; slow full gates do not replace tracer verification
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
