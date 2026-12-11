---
phase: "172"
slug: "start-stop-timer-admission-policy-read"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-11"
---

# Phase 172 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (`node --test`, .mjs test files) |
| **Config file** | none — package.json test script |
| **Quick run command** | `node --test test/db-adapter.test.mjs test/time-entry-policy.test.mjs` |
| **Full suite command** | `npm test` (node --test test/) — baseline 3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0 |
| **Estimated runtime** | ~60–120 seconds (full suite) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/db-adapter.test.mjs test/time-entry-policy.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green (exit 0, 0 fail, skip allowance unchanged unless Phase 175 reconciles it)
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 172-01-01 | 01 | 1 | TIMER-01 | T-172-01 | Partial unique index enforces one open row per (workspace, user) on both engines; unique-violation catch, not read-then-insert | integration (sqlite + pg) | `node --test test/db-adapter.test.mjs` | ✅ | ⬜ pending |
| 172-01-02 | 01 | 1 | TIMER-02 | — | Stop writes exactly one ordinary entry via scope-scoped tx; floor-1 rounding; 1440-cap refusal | unit + integration | `node --test test/time-entry-policy.test.mjs` | ✅ | ⬜ pending |
| 172-02-01 | 02 | 2 | TIMER-03 | — | Stop ack carries timeChanges/revision with adoptRevision semantics; concurrent PUT does not 409 or delete timer row | integration | `npm test` | ✅ | ⬜ pending |
| 172-02-02 | 02 | 2 | TIMER-04 | — | SPA timer bar: elapsed from started_at, per-second text-node update, route teardown, hidden-tab pause | browser/manual + unit | `npm test` | ✅ | ⬜ pending |
| 172-03-01 | 03 | 3 | TIMER-01/TIMER-02 | — | TIME_ACTIONS set extended with legacy pin counts byte-stable; keys ×5 locales in one commit | unit (i18n-shell) | `node --test test/i18n-shell.test.mjs` | ✅ | ⬜ pending |
| 172-03-02 | 03 | 3 | ADM-02 | T-172-02 | Admission policy GET: 403/404 for non-instance-admins; payload = booleans/domain lists only, never email, never anonymous /api/config | integration (authz) | `npm test` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements — node:test harness, mirror-sync test (`test/db-adapter.test.mjs:244`), i18n-shell pins, and the frozen 3576-test baseline are all in place.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Running-timer bar visual behavior (per-second tick, route teardown, hidden-tab pause) | TIMER-04 | Live DOM timing is browser-only | Start a timer, confirm bar ticks per second without a full render(); navigate away and confirm teardown; hide tab ≥60s and confirm pause/resume on return |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
