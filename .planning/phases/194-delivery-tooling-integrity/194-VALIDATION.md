---
phase: "194"
slug: "delivery-tooling-integrity"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| 194-01-T1, 194-01-T2 | 194-01 | 1 | NV4 | T-194-01, T-194-03 | Gate refuses a drifted / untracked / mismatched-tree working tree before running children or writing a green row; `--seal` read-only seam; argv-array git calls, 40-hex validation | unit + structural | `node --test test/nv4-gate-tree-binding.test.mjs` | ✅ | ✅ green |
| 194-01-T2 | 194-01 | 1 | NV4 | T-194-03 | Existing gate tooling exit-code pins (64-hex → 2, fabricated-SHA + archive → 2, usage → 2) remain green; archive `167-SEAL.json` untouched | existing pins | `node --test test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs` | ✅ | ✅ green |
| 194-02-T1, 194-02-T2 | 194-02 | 1 | NV7 | T-194-02, T-194-05 | Concurrent webhook delivery pass cannot re-claim / double-send an in-flight delivery; first claimant's outcome write applied; bounded test-only `delayMs` knob | integration (delayed fetch stub) + source pins | `node --test test/nv7-webhook-overlap.test.mjs` | ✅ | ✅ green |
| 194-02-T2 | 194-02 | 1 | NV7 | T-194-02, T-194-05 | Existing webhook delivery, token-gate, and pass-token suites stay green | existing pins | `node --test test/webhook-delivery.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | ✅ | ✅ green |
| 194-01-T2, 194-02-T2 | 194-01, 194-02 | 1 | NV4/NV7 | T-194-SC | No dependency/package change; lint, format, and production build exit 0 | build/static gate | `npm run lint && npm run format:check && npm run build` | ✅ | ✅ green |
| 194-05-T1, 194-05-T2 | 194-05 | 1 | NV4 | T-194-10, T-194-11 | Config-independent untracked drift (`--untracked-files=normal`), index-flag refusal (`ls-files -v` lowercase/`S`), `MILESTONES_ROOT` archive write guard, documented gitignored trust boundary | unit (temp git repos) + structural pins | `node --test test/nv4-gate-tree-binding.test.mjs test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs` | ✅ | ✅ green |
| 194-05-T2 | 194-05 | 1 | NV4 | T-194-SC | No archive/dependency/out-of-scope change; lint, format, build exit 0 | build/static gate | `npm run lint && npm run format:check && npm run build` | ✅ | ✅ green |
| 194-06-T1, 194-06-T2 | 194-06 | 1 | NV7 | T-194-12, T-194-13 | Test-send route enqueue/read/`atMs`/`deliverWebhook`/outcome read in ONE `serializeWebhookWork` unit; queued-pass-ahead regression; 500 enqueue-failure preserved; route-slice pins | integration (delayed stub) + source pins | `node --test test/nv7-webhook-overlap.test.mjs test/webhook-delivery.test.mjs test/webhook-routes.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | ✅ | ✅ green |
| 194-06-T2 | 194-06 | 1 | NV7 | T-194-SC | No DDL/lease/dependency change; lint, format, build exit 0 | build/static gate | `npm run lint && npm run format:check && npm run build` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/nv4-gate-tree-binding.test.mjs` — NEW: exercises the exported NV4 binding helper against temp git repos + structural source pin; committed red-first (`07327825`) before the gate fix (`9d38c8ec`).
- [x] `test/nv7-webhook-overlap.test.mjs` — NEW: delayed-stub concurrent-pass regression (plus 500-delayed outcome cell); committed red-first (`a00ad930`) before the serializer (`c8a18c3b`).
- [x] `webhookTestFetch` `delayMs` knob (`server.js`) — test-only harness step committed before the serializer so the red run showed the actual double-send.
- [x] Gap-closure cells in `test/nv4-gate-tree-binding.test.mjs` (194-05) committed red-first (`835e4009`) before the gate fix (`033c2ac4`) — config-hidden untracked, assume-unchanged/skip-worktree, sibling-milestone archive cells.
- [x] Gap-closure cell in `test/nv7-webhook-overlap.test.mjs` (194-06) committed red-first (`37285ba5`) before the route serialization fix (`160096a3`) — queued pass ahead of the test-send route.

*No shared-fixture or framework install needed — existing harness (`test/helpers/server.mjs`) covers both suites.*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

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

All NV4/NV7 requirements are covered by the new suites (`test/nv4-gate-tree-binding.test.mjs`, `test/nv7-webhook-overlap.test.mjs`) and the existing gate-tooling/webhook pin suites — targeted run today: `node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/qualify-gate-tools.test.mjs test/webhook-delivery.test.mjs` → 109/109 pass, exit 0. Full `npm test` ran 3903 tests: 3861 pass, 41 skipped, 1 pre-existing unrelated failure (`test/release-identity.test.mjs` CHANGELOG relative link to `.planning/v3.30-MILESTONE-AUDIT.md`, documented carve-out per Q1). `npm run lint`, `npm run format:check`, and `npm run build` exit 0. No manual-only gaps remain.

---

## Validation Audit 2026-12-19

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Gap-closure plans 194-05 (NV4) and 194-06 (NV7) executed red-first and re-audited: all tasks in both plans have automated coverage in the new cells plus structural pins (`test/nv4-gate-tree-binding.test.mjs` 18/18, `test/nv7-webhook-overlap.test.mjs` 9/9 in the gap-closure re-review; plan gates 194-05 115/115 and 194-06 62/62 targeted). `npm run build` exit 0; `npm run lint` / `npm run format:check` exit 0 per both plan summaries; post-merge `npm test` 3917 tests / 3875 pass / 41 skipped / 1 pre-existing unrelated failure (`test/release-identity.test.mjs` CHANGELOG relative link to `.planning/v3.30-MILESTONE-AUDIT.md`, documented carve-out). No manual-only gaps remain.
