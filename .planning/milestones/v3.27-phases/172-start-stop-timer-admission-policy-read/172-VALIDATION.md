---
phase: "172"
slug: "start-stop-timer-admission-policy-read"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: false
wave_0_complete: true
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
| 172-01-01 | 01 | 1 | TIMER-01, TIMER-02 | T-172-01 / T-172-02 / T-172-05 | Unique-violation catch (not read-then-insert); one ordinary entry via scoped tx; Phase 143 ack contract | integration + HTTP | `node --test test/time-timer.test.mjs` | ✅ | ✅ green |
| 172-01-02 | 01 | 1 | TIMER-01, TIMER-02 | T-172-02 / T-172-04 | Concurrent double-start yields one row; PUT-while-running neither conflicts nor deletes timer | integration (dual-engine) | `node --test test/time-timer.test.mjs test/db-adapter.test.mjs` | ✅ | ✅ green |
| 172-01-03 | 01 | 1 | TIMER-04 | T-172-03 | Abandoned timer auto-stopped by boot sweep, no entry written | integration + wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ✅ green |
| 172-02-01 | 02 | 2 | TIMER-03, TIMER-04 | T-172-06 / T-172-08 | Stop adopts revision (adoptRevision); data-a ids in TIME_ACTIONS; ×5 locales | client + i18n pins | `node --test test/time-timer-client.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` | ✅ | ✅ green |
| 172-02-02 | 02 | 2 | TIMER-04 | T-172-07 | Derived elapsed, single text-node tick, route teardown, hidden-tab pause, workspace scoping | client | `node --test test/time-timer-client.test.mjs` | ✅ | ⚠️ green-with-caveat (source pins green; tick/hidden-tab/live-flow behavior manual-only — see below) |
| 172-02-03 | 02 | 2 | TIMER-04 | T-172-06 | Abandoned-timer flagged note; ×5 key presence | client + wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ✅ green |
| 172-03-01 | 03 | 2 | ADM-02 | T-172-09 / T-172-10 / T-172-11 | 404 anonymous / keyed 403 non-admin; payload booleans + domain lists only; /api/config untouched | integration (authz) | `node --test test/admission-policy.test.mjs` | ✅ | ✅ green |
| 172-03-02 | 03 | 2 | ADM-02 | T-172-SC | Custody re-check; no installs introduced | wave gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Validation Audit 2026-12-12

Adversarial audit of the Per-Task Verification Map against the live suite (read-only targeted runs; SEALED MILESTONE v3.27.0 — zero non-.planning bytes moved).

| Task ID | Requirement | Existing Test Evidence | Classification |
|---------|-------------|------------------------|----------------|
| 172-01-01 | TIMER-01, TIMER-02 | test/time-timer.test.mjs — case (b) one ordinary entry via scoped tx + Phase 143 ack, (c)-(f) rounding/cap/midnight, (g)(i) idempotent start / explicit switch, (x) archived close; targeted run 2026-12-12: 56 pass / 0 fail (timer + admission + client combined) | COVERED |
| 172-01-02 | TIMER-01, TIMER-02 | cases (j)(l) concurrent double-start via isUniqueViolation → exactly one open row, (k) doc-PUT while running neither conflicts nor deletes; db-adapter mirror parity green | COVERED |
| 172-01-03 | TIMER-04 | cases (m)(n) boot sweep auto-abandon, no entry, (v) abandoned-row retirement on successful start; suite-wide gate backstop: 3648/3614/0/34 at candidate da66fe9e, all legs exit 0 | COVERED |
| 172-02-01 | TIMER-03, TIMER-04 | adoptRevision pin (truth 12), TIME_ACTIONS frozen-set pins (truth 9); i18n-shell / i18n-toast / i18n-core-features ×5 key parity, 0 dead keys (`timerKept` grep = 0, truth 19); run 2026-12-12: 98 pass + 1 skip / 0 fail | COVERED |
| 172-02-02 | TIMER-04 | Source pins green (no accumulator, no render() in tick, go() teardown pin 0-vs-1 stops, workspace scoping) but NO executable test runs the interval + DOM: per-second text-node tick, hidden-tab pause/resume, and live reload/deep-link flows are behavior-unverified (VERIFICATION truths 10-11; human items 1-2) | PARTIAL |
| 172-02-03 | TIMER-04 | Executable reconcile pin (client :584-612) clearing/rebuilding the abandoned registry on hydrate (truth 26); ×5 key presence pins; full-suite gate backstop | COVERED |
| 172-03-01 | ADM-02 | test/admission-policy.test.mjs: 9 tests — keyed 404 anonymous, keyed 403 non-admin, exact payload shape `{signup,invite}` + email negative scan, wildcard verbatim `['*']`, deny-all empty-list, coexisting doors, /api/config custody (D-06); run 2026-12-12 green | COVERED |
| 172-03-02 | ADM-02 | D-06 custody pin green + full-suite gate (3648/3614/0/34 at da66fe9e, exit 0) — no installs introduced since seal | COVERED |

**Requirement roll-up:** TIMER-01 COVERED · TIMER-02 COVERED · TIMER-03 COVERED · ADM-02 COVERED · TIMER-04 PARTIAL (client tick/hidden-tab/live-flow behavior is source-pinned only).

**Verdict:** `nyquist_compliant: false` — not because a test failed, but because task 172-02-02's hard behavioral edge (real per-second DOM tick, hidden-tab pause, live in-browser reload/deep-link/tab-switch flows) cannot be covered by executable tests without breaking the v3.27.0 byte freeze. The suite-wide gate (3648/3614/0/34, all legs exit 0 at da66fe9e) is cited as backstop; targeted runs on 2026-12-12 confirmed the phase suites still green. The residual items are already recorded in Manual-Only Verifications above — no post-seal cleanup candidate beyond those rows.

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

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter *(remains false: 172-02-02 PARTIAL — DOM-tick/hidden-tab/live-flow edge is manual-only under the v3.27.0 byte freeze)*

**Approval:** validated 2026-12-12 (audit — 7/8 tasks COVERED, 1 PARTIAL, 0 MISSING; manual-only rows are the residual, no new post-seal cleanup candidates)
