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
| 172-01-01 | 01 | 1 | TIMER-01, TIMER-02 | T-172-01 / T-172-02 / T-172-05 | Unique-violation catch (not read-then-insert); one ordinary entry via scoped tx; Phase 143 ack contract | integration + HTTP | `node --test test/time-timer.test.mjs` | ✅ | ⬜ pending |
| 172-01-02 | 01 | 1 | TIMER-01, TIMER-02 | T-172-02 / T-172-04 | Concurrent double-start yields one row; PUT-while-running neither conflicts nor deletes timer | integration (dual-engine) | `node --test test/time-timer.test.mjs test/db-adapter.test.mjs` | ✅ | ⬜ pending |
| 172-01-03 | 01 | 1 | TIMER-04 | T-172-03 | Abandoned timer auto-stopped by boot sweep, no entry written | integration + wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ⬜ pending |
| 172-02-01 | 02 | 2 | TIMER-03, TIMER-04 | T-172-06 / T-172-08 | Stop adopts revision (adoptRevision); data-a ids in TIME_ACTIONS; ×5 locales | client + i18n pins | `node --test test/time-timer-client.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` | ✅ | ⬜ pending |
| 172-02-02 | 02 | 2 | TIMER-04 | T-172-07 | Derived elapsed, single text-node tick, route teardown, hidden-tab pause, workspace scoping | client | `node --test test/time-timer-client.test.mjs` | ✅ | ⬜ pending |
| 172-02-03 | 02 | 2 | TIMER-04 | T-172-06 | Abandoned-timer flagged note; ×5 key presence | client + wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ⬜ pending |
| 172-03-01 | 03 | 2 | ADM-02 | T-172-09 / T-172-10 / T-172-11 | 404 anonymous / keyed 403 non-admin; payload booleans + domain lists only; /api/config untouched | integration (authz) | `node --test test/admission-policy.test.mjs` | ✅ | ⬜ pending |
| 172-03-02 | 03 | 2 | ADM-02 | T-172-SC | Custody re-check; no installs introduced | wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ⬜ pending |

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
