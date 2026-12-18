---
phase: "194"
slug: "delivery-tooling-integrity"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-18"
---

# Phase 194 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` test script |
| **Quick run command** | `node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), then `npm run lint && npm run format:check && npm run build` |
| **Estimated runtime** | ~180s default `npm test`; ~5–20s targeted quick run |

---

## Sampling Rate

- **After every task commit:** Run the focused named test file(s) for the task (`node --test test/nv4-gate-tree-binding.test.mjs` / `node --test test/nv7-webhook-overlap.test.mjs`) plus any touched existing suite (`test/qualify-gate-tools.test.mjs`, `test/webhook-delivery.test.mjs`).
- **After every plan wave:** Run `node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/qualify-gate-tools.test.mjs test/webhook-delivery.test.mjs` and `npm run format:check`.
- **Before `/gsd-verify-work`:** Full `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` must exit 0.
- **Max feedback latency:** 180 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 194-01-01 | 01 | 1 | NV4 | T-194-01 | Gate refuses a drifted / untracked / mismatched-tree working tree before running children or writing a green row | unit + structural | `node --test test/nv4-gate-tree-binding.test.mjs` | ❌ W0 | ⬜ pending |
| 194-02-01 | 02 | 1 | NV7 | T-194-02 | Concurrent webhook delivery pass cannot re-claim / double-send an in-flight delivery; first claimant's outcome write applied | integration (delayed fetch stub) | `node --test test/nv7-webhook-overlap.test.mjs` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/nv4-gate-tree-binding.test.mjs` — NEW: exercises the exported NV4 binding helper against temp git repos + structural source pin; must fail red without the gate fix without invoking `gateMain` into `runGateCommands`.
- [ ] `test/nv7-webhook-overlap.test.mjs` — NEW: delayed-stub concurrent-pass regression (plus 500-delayed outcome cell); uses `startServer` + `withDb` + route trigger helpers copied from `test/webhook-delivery.test.mjs`.
- [ ] `webhookTestFetch` `delayMs` knob (`server.js`) — test-only harness step committed before the serializer so the red run shows the actual double-send.

*No shared-fixture or framework install needed — existing harness (`test/helpers/server.mjs`) covers both suites.*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 180s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
