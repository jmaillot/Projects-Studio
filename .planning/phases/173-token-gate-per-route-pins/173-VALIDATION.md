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

- **After every task commit:** Run that task's own `<automated>` (per-task rows above). From wave 3 onward the live suite
  exists, so `node --test test/pass-token.test.mjs test/token-gate-pins.test.mjs` is valid; in waves 1–2 `test/token-gate-pins.test.mjs`
  only exists after 173-01-01, so earlier tasks run `node --test test/pass-token.test.mjs` alone.
- **After every plan wave:** Run `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs; echo "suite_exit=$?"`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 173-01-01 | 01 | 1 | PIN-01 | T-173-01, T-173-02, T-173-03 | Tracer: reminder-pass source window (precheck + call, two distinct messages) + live no-oracle 404 + pass-runs | source-static + integration | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 11$' && node --test test/token-gate-pins.test.mjs` | ❌ W0 | ⬜ pending |
| 173-01-02 | 01 | 1 | PIN-01 | T-173-02 | Falsification: weakened fixture (precheck dropped) makes the PRECHECK predicate go red | fixture | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 12$'` | ❌ W0 | ⬜ pending |
| 173-01-03 | 01 | 1 | PIN-01 | T-173-03 | Window helper is brace-bounded: starts at opener brace, ends at route close, excludes next route opener | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 13$'` | ❌ W0 | ⬜ pending |
| 173-02-01 | 02 | 2 | PIN-01 | T-173-04 | Named window cases for email-pass / backup-scheduler-pass / backup-rotation-pass (+ reminder), route-named messages | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 16$'` | ✅ | ⬜ pending |
| 173-02-02 | 02 | 2 | PIN-01 | T-173-05 | Fifth case: restore-probe deliberate plain `!==` present, `passTokenOk(` absent, 4+1 coverage stated | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 17$'` | ✅ | ⬜ pending |
| 173-02-03 | 02 | 2 | PIN-01 | T-173-06 | Reflow-tolerance witness: window regex matches a wrapped-but-intact guard | fixture | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 18$'` | ✅ | ⬜ pending |
| 173-03-01 | 03 | 3 | PIN-01 | T-173-07, T-173-09 | Per-route live 404 byte-identity + non-vacuous pass-runs (email/scheduler/rotation-seeded/webhook entry guard) | integration | `node --test test/token-gate-pins.test.mjs \| grep -qE '^ℹ pass ([4-9]\|[1-9][0-9]+)$'` | ✅ | ⬜ pending |
| 173-03-02 | 03 | 3 | PIN-01 | T-173-08 | Cross-route isolation matrix + backup-pair coupling + rotation independence (all-tokens server) | integration | `node --test test/token-gate-pins.test.mjs \| grep -qE '^ℹ pass ([5-9]\|[1-9][0-9]+)$'` | ✅ | ⬜ pending |
| 173-03-03 | 03 | 3 | PIN-01 | T-173-10 | Per-file case deltas + predicted/observed quadruple; observed `suite_exit` recorded, delivery not gated on suite verdict | documentation + full-gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs > /tmp/gsd-173-full.log 2>&1; echo "suite_exit=$?"; test -f .planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/token-gate-pins.test.mjs` — created by the 173-01-01 tracer (it IS the live-gate suite; not a separate stub); grown by 173-03-01/02
- [ ] Extend `test/pass-token.test.mjs` — per-route named window cases (SC-1, SC-4), baseline 10 → expected 18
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
