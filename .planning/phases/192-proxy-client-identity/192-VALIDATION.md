---
phase: "192"
slug: "proxy-client-identity"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-18"
---

# Phase 192 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` test script |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/proxy-client-identity.test.mjs test/compose-config.test.mjs test/proxy-docs-pin.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Estimated runtime** | ~180s default `npm test`; ~10–30s targeted quick run |

---

## Sampling Rate

- **After every task commit:** Run the quick run command (`node --test` on touched test files) plus `npm run lint` for JS changes.
- **After every plan wave:** Run `npm test` (full suite, including wiki/doc pins) and `npm run format:check`.
- **Before `/gsd-verify-work`:** Full suite, `npm run lint`, `npm run format:check`, and `npm run build` must exit 0.
- **Max feedback latency:** 180 seconds.

---

## Per-Task Verification Map

> Task IDs are finalized by the planner; rows below bind each phase requirement/behavior to its automated verification. Update the Task ID column when plans land.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 192-01-T3 | 192-01 | 1 | NV2 | T-192-01 | `docker-compose.yml` resolves `TRUST_PROXY` to false by default (`${TRUST_PROXY:-false}`), explicit opt-in available | unit/config | `node --test test/compose-config.test.mjs` | ✅ | ✅ green |
| 192-03-T1, 192-03-T3 | 192-03 | 1 | NV2 | T-192-01 | `.env.example` ships `TRUST_PROXY=false`; `docs/DEPLOY.md` and EN/FR wiki proxy pages describe the new default, opt-in, and XFF overwrite obligation | doc/static | `node --test test/proxy-docs-pin.test.mjs` | ✅ | ✅ green |
| 192-01-T1 | 192-01 | 1 | NV5 | T-192-02 | Rotating left-most `X-Forwarded-For` under `TRUST_PROXY=true` cannot bypass sign-up throttle (6th attempt → 429) — named red-first test fails on HEAD | regression | `node --test test/proxy-client-identity.test.mjs` | ✅ | ✅ green |
| 192-02-T1, 192-02-T2 | 192-02 | 2 | NV5 | T-192-03 | Rotating single-value XFF cannot bypass `2fa-verify-acct` / `2fa-login-acct` companion budgets (6th submission → 429; the login test drives the account counter across two challenges because the 4th submission kills challenge 1) — named red-first test fails on HEAD | regression | `node --test test/proxy-client-identity.test.mjs` | ✅ | ✅ green |
| 192-01-T2 | 192-01 | 1 | NV5 | T-192-02 | `TRUST_PROXY_HOPS` selects the hop from the right; short chain/invalid candidate falls back to socket; invalid token boot-refuses (exit 1); empty = 1 | unit | `node --test test/proxy-client-identity.test.mjs` | ✅ | ✅ green |
| 192-01-T2, 192-02-T1, 192-02-T2 | 192-01, 192-02 | 1-2 | NV5 | T-192-02, T-192-03 | Existing single-value harnesses unchanged; HARD-05 host first-value intact; unsubscribe source pin intact | regression | `node --test test/login-throttle.test.mjs test/error-codes.test.mjs test/hardening.test.mjs test/tfa-enrollment.test.mjs test/tfa-login.test.mjs test/unsubscribe-route.test.mjs` | ✅ | ✅ green |
| 192-03-T2, 192-03-T3 | 192-03 | 1 | NV2/NV5 | T-192-04 | Wiki structure/i18n/clone-command pins stay green after doc edits | doc/static | `node --test test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/proxy-client-identity.test.mjs` — NEW; covers NV5 hop-aware rotation (signup), 2FA companion budgets (enable + login), `TRUST_PROXY_HOPS` semantics and boot-refuse.
- [x] `test/proxy-docs-pin.test.mjs` — NEW; covers NV2 doc/compose posture pins across `.env.example`, `docs/DEPLOY.md`, six wiki pages (EN/FR), Nginx XFF line.
- [x] `test/compose-config.test.mjs` — ADD parse pin for `TRUST_PROXY: ${TRUST_PROXY:-false}` (+ optional `docker compose config` rendered-value assert).
- [x] No shared fixture changes required: `test/helpers/server.mjs` `startServer({ env })` already merges `BASE_ENV`; boot-refuse spawn pattern copied from `test/creation-gate.test.mjs:107`.
- [x] Framework install: none — `node:test` built in.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Accepted-risk verdict rationale (fallback only if a fix is rejected) | NV2/NV5 | Requires observed environment/runtime evidence | Re-run the bounded observation from NEEDS-VALIDATION.md (NV2 compose rendered env; NV5 rotating-XFF throttle probe) and record observed outputs; confirm no `needs-validation` lead remains. |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-20

---

## Validation Audit 2026-12-20

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Reconciled by the v3.31 milestone debt closure: the phase contract was left `draft` after execution although every Wave 0 file exists and passes. Verified green on 2026-12-20: `test/proxy-client-identity.test.mjs` (including the WR-02/WR-03 budget-ordering regressions added in the review-debt closure), `test/proxy-docs-pin.test.mjs`, `test/compose-config.test.mjs`, plus the regression suites in the map. No manual-only gaps remain (the accepted-risk row stays a fallback only).
