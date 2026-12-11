---
phase: "173"
slug: "token-gate-per-route-pins"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-11"
---

# Phase 173 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (Node built-in test runner) |
| **Config file** | none — project standard `node --test test/*.test.mjs` |
| **Quick run command** | `node --test test/pass-token.test.mjs` |
| **Full suite command** | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"` |
| **Estimated runtime** | ~source pins 0.12 s; live gate cases ~6–30 s (one `startServer` spawn per env-shape group, measured 5.5 s each); full suite baseline ~3632 tests |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/pass-token.test.mjs test/token-gate-pins.test.mjs`
- **After every plan wave:** Run `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| {N}-01-01 | 01 | 1 | PIN-01 | — | Source pins: every `passTokenOk` call site has a brace-bounded window case (precheck-dropped vs call-wrapped discriminated) | source-static | `node --test test/pass-token.test.mjs` | ❌ W0 | ⬜ pending |
| {N}-01-02 | 01 | 1 | PIN-01 | — | Live gate cases: unset env → byte-identical 404; wrong/prefix-suffix header → same 404; correct token → pass runs | integration | `node --test test/token-gate-pins.test.mjs` | ❌ W0 | ⬜ pending |
| {N}-01-03 | 01 | 1 | PIN-01 | — | Cross-route isolation: `x-reminder-token` cannot open email/backup routes and vice versa; shared `BACKUP_TEST_TOKEN` pair keeps rotation independently reachable | integration | `node --test test/token-gate-pins.test.mjs` | ❌ W0 | ⬜ pending |
| {N}-01-04 | 01 | 1 | PIN-01 | — | Falsification proof: pin shapes fail against preserved bad fixture (`test/fixtures/pass-token-old-compare.mjs` pattern) | fixture | `node --test test/pass-token.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/token-gate-pins.test.mjs` — stubs for live gate cases (SC-3, SC-5 isolation)
- [ ] Extend `test/pass-token.test.mjs` — per-route named window cases (SC-1, SC-4)
- [ ] No framework install needed — Node built-ins only

*Existing infrastructure covers the falsification fixture pattern (`test/fixtures/pass-token-old-compare.mjs`).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Fifth case wording documents `restore-probe` deliberate outlier against the 4+1 shape | PIN-01 (SC-2) | Documentation quality judgment, not automatable | Read the case's doc comment; confirm it states the milestone coverage and why the plain `!==` stays |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
