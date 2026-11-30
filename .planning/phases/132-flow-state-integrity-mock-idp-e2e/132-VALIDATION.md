---
phase: "132"
slug: "flow-state-integrity-mock-idp-e2e"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 132 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test built-in runner (Node v24.21.0, zero new deps) |
| **Config file** | none — `node --test` convention |
| **Quick run command** | `node --test test/oidc-sso.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) |
| **Estimated runtime** | <60 seconds (e2e suites spawn servers; full suite ~2 min) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/oidc-sso.test.mjs` (plus touched suites: oidc-idp/oidc.js changes → also `node --test test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs`)
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~2 minutes

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 132-01-01 | 01 | 1 | OIDC-11 | T-132-01+ | clock-seam guard (checkpoint:decision) | checkpoint | n/a — human decision gate | n/a | ⬜ pending |
| 132-01-02 | 01 | 1 | OIDC-11 | T-132-02+ | TTL-expiry arm rejected at callback (D-132-9/10) | e2e | `node --test test/oidc-sso.test.mjs` | ✅ | ⬜ pending |
| 132-01-03 | 01 | 1 | OIDC-11 | — | single-process limitation: boot log line + DEPLOY.md note (D-132-4a/b) | doc + log | `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs && grep -c "flow state is in-memory" docs/DEPLOY.md && grep -v '^#' server.js \| grep -c "flow state in-memory"` | ✅ | ⬜ pending |
| 132-02-01 | 02 | 2 | OIDC-08 | T-132-05+ | IdP authorize capture + knob-gated rejectCodeReuse/seenCodes (D-132-3) | e2e | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs` | ✅ | ⬜ pending |
| 132-02-02 | 02 | 2 | OIDC-08 | T-132-03+ | per-mode fresh-S256 rows at full D-132-7 depth + freshness (D-132-6/7) | e2e | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs` | ✅ | ⬜ pending |
| 132-03-01 | 03 | 3 | OIDC-11 | T-132-02+ | replayed callback → sso=error, no token POST, cookie cleared (D-132-2/8); IdP code-reuse 400 | e2e | `node --test test/oidc-sso.test.mjs` | ✅ | ⬜ pending |
| 132-03-02 | 03 | 3 | OIDC-11 | T-132-04+ | TRUE process-restart mid-login → clean sso=error (D-132-5) | e2e | `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs && npm test` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Existing infrastructure covers all phase requirements — `test/oidc-sso.test.mjs`, `test/helpers/oidc-idp.mjs`, `test/helpers/server.mjs`, committed cert fixtures all exist. New content lands INSIDE existing files; no new test files required.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real multi-instance deployment behavior (flow state shared/sticky) | OIDC-11 | Requires a real multi-process deployment to observe | Deploy two instances behind a load balancer without sticky sessions; observe a login failing at callback with sso=error — the documented limitation, not a bug |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify with `<fails_when>` (filled this pass; checkpoint task exempt)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none — infra exists)
- [x] No watch-mode flags
- [x] Feedback latency < 2 min
- [ ] `nyquist_compliant: true` set in frontmatter (set by validate-phase §6)

**Approval:** approved 2026-11-30 (plan-phase checker revision pass; source: 132-RESEARCH.md Validation Architecture)
