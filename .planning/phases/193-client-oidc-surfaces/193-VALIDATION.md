---
phase: "193"
slug: "client-oidc-surfaces"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-18"
---

# Phase 193 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` test script |
| **Quick run command** | `node --test test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), then `npm run lint && npm run format:check && npm run build` |
| **Estimated runtime** | ~180s default `npm test`; ~5–20s targeted quick run |

---

## Sampling Rate

- **After every task commit:** Run the focused named test file(s) for the task (`node --test test/nv3-member-color.test.mjs` / `node --test test/nv8-oidc-redirect.test.mjs`) plus any touched existing suite.
- **After every plan wave:** Run `node --test test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/oidc-docs.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/notif-email-link.test.mjs` and `npm run format:check`.
- **Before `/gsd-verify-work`:** Full `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` must exit 0.
- **Max feedback latency:** 180 seconds.

---

## Per-Task Verification Map

> Task IDs are finalized by the planner; rows below bind each phase requirement/behavior to its automated verification. Update the Task ID column when plans land.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 193-01-T1 | 193-01 | 1 | NV3 | T-193-01 | Admin doc PUT with malicious member `c` stores/serves a safe 6-hex colour; payload absent from stored doc | integration (real server + SQLite) | `node --test test/nv3-member-color.test.mjs` | ✅ | ✅ green |
| 193-01-T1 | 193-01 | 1 | NV3 | T-193-01 | Pre-poisoned stored doc is healed on GET (read funnel) | integration (raw DB seed + GET) | `node --test test/nv3-member-color.test.mjs` | ✅ | ✅ green |
| 193-01-T1 | 193-01 | 1 | NV3 | T-193-01 | Client `av()` emits no attribute breakout/markup for malicious `c` and escapes initials | unit (real browser module import) | `node --test test/nv3-member-color.test.mjs` | ✅ | ✅ green |
| 193-02-T1 | 193-02 | 2 | NV8 | T-193-02 | `OIDC_ENABLED=true` without `APP_URL` refuses boot (exit 1, stderr names both vars) | integration (spawnSync + harness reject) | `node --test test/nv8-oidc-redirect.test.mjs` | ✅ | ✅ green |
| 193-02-T1 | 193-02 | 2 | NV8 | T-193-02 | With `APP_URL` set, forged `Host`/`x-forwarded-host` does not appear in authorize `redirect_uri` | integration (real server, Entra tenant mode) | `node --test test/nv8-oidc-redirect.test.mjs` | ✅ | ✅ green |
| 193-02-T2 | 193-02 | 2 | NV8 | T-193-02 | Existing OIDC flows stay green with `APP_URL` set | integration (existing suites) | `node --test test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs` | ✅ | ✅ green |
| 193-03-T3 | 193-03 | 1 | NV8 | T-193-03 | `.env.example` + `DEPLOY.md` + wiki pins still pass after docs edits | doc/static | `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/notif-email-link.test.mjs` | ✅ | ✅ green |
| 193-01-T1, 193-01-T2 | 193-01 | 1 | NV3 | T-193-01 | `helpers.js` stays i18n-clean; no new `data-a`/`data-v` sites | unit pins | `node --test test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs` | ✅ | ✅ green |
| 193-01-T2, 193-02-T2 | 193-01, 193-02 | 2 | NV3/NV8 | T-193-01, T-193-02 | Production build (i18n scan + vite build) exits 0 with edited `server.js` and bundled `src/ui/helpers.js` | build gate (ROADMAP SC4) | `npm run build` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/nv3-member-color.test.mjs` — NEW; covers NV3 server write normalisation, server read-heal, and client `av()` output (must be RED on HEAD).
- [x] `test/nv8-oidc-redirect.test.mjs` — NEW; covers NV8 boot refusal without `APP_URL` and forged-host positive control (must be RED on HEAD).
- [x] Existing OIDC suites (`test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`) need `APP_URL` in their env helpers in the same wave as the boot gate.
- [x] No framework install needed (`node:test` built in); no shared fixture changes expected.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Accepted-risk verdict rationale (fallback only if a fix is rejected) | NV3/NV8 | Requires observed environment/runtime evidence | Re-run the bounded observation from NEEDS-VALIDATION.md (NV3 stored member colour render sink; NV8 forged-Host OIDC start) and record observed outputs; confirm no `needs-validation` lead remains. |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-18

---

## Validation Audit 2026-12-18

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

All NV3/NV8 requirements are covered by the new suites (`test/nv3-member-color.test.mjs`, `test/nv8-oidc-redirect.test.mjs`) and the existing OIDC/doc/i18n pin suites — targeted run today: 13/13 + 109/109 + 112/112 pass; full `npm test` 3845/3887 pass with 1 pre-existing unrelated failure (`test/release-identity.test.mjs` CHANGELOG relative link); `npm run build` exits 0. No manual-only gaps remain.
