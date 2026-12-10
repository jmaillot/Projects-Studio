---
phase: "169"
slug: "webhook-hardening-broken-windows-disposition"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-10"
---

# Phase 169 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (builtin) + `node:assert/strict`; Node v24.21.0 |
| **Config file** | none — suite is invoked by glob from `package.json` |
| **Quick run command** | `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Estimated runtime** | ~5 seconds (quick) / ~2 minutes (full) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green + `gsd_run windows status` shows `open_count: 0`
- **Max feedback latency:** ~120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 169-01-01 | 01 | 1 | HARD-01 | T-169-01 / — | Token compare through `passTokenOk` with env precheck preserved | integration (real server + SQLite, zero network) | `node --test test/webhook-routes.test.mjs` | ✅ (new case added) | ⬜ pending |
| 169-01-02 | 01 | 1 | HARD-01 | — | Every `passTokenOk(` call site keeps the env-existence precheck | structural unit | `node --test test/pass-token.test.mjs` | ✅ (must stay green, now 6 sites) | ⬜ pending |
| 169-02-01 | 02 | 1 | WINDOWS-01 | — | Ledger drift repaired; all open rows terminal; counters consistent | tool-level verification | `gsd_run windows status` → `open 0 / waived 6 / fixed 14 / total 20` + drift predicate `true` | ✅ (no file to add) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — `test/webhook-routes.test.mjs`, `test/pass-token.test.mjs`, `test/helpers/server.mjs` (`startServer` env injection, `withDb`) all exist and are green at HEAD. No new framework or fixture is needed.

---

## Manual-Only Verifications

*All phase behaviors have automated verification.* (Owner ratification of `waived` rows is a planning-time decision recorded in the ledger JSON, not an execution-time check.)

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
