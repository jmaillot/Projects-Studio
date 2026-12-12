---
phase: "173"
slug: "token-gate-per-route-pins"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| 173-01-01 | 01 | 1 | PIN-01 | T-173-01, T-173-02, T-173-03 | Tracer: reminder-pass source window (precheck + call, two distinct messages) + live no-oracle 404 + pass-runs | source-static + integration | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 11$' && node --test test/token-gate-pins.test.mjs` | ❌ W0 | ✅ green |
| 173-01-02 | 01 | 1 | PIN-01 | T-173-02 | Falsification: weakened fixture (precheck dropped) makes the PRECHECK predicate go red | fixture | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 12$'` | ❌ W0 | ✅ green |
| 173-01-03 | 01 | 1 | PIN-01 | T-173-03 | Window helper is brace-bounded: starts at opener brace, ends at route close, excludes next route opener | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 13$'` | ❌ W0 | ✅ green |
| 173-02-01 | 02 | 2 | PIN-01 | T-173-04 | Named window cases for email-pass / backup-scheduler-pass / backup-rotation-pass (+ reminder), route-named messages | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 16$'` | ✅ | ✅ green |
| 173-02-02 | 02 | 2 | PIN-01 | T-173-05 | Fifth case: restore-probe deliberate plain `!==` present, `passTokenOk(` absent, 4+1 coverage stated | source-static | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 17$'` | ✅ | ✅ green |
| 173-02-03 | 02 | 2 | PIN-01 | T-173-06 | Reflow-tolerance witness: window regex matches a wrapped-but-intact guard | fixture | `node --test test/pass-token.test.mjs \| grep -q '^ℹ pass 18$'` | ✅ | ✅ green |
| 173-03-01 | 03 | 3 | PIN-01 | T-173-07, T-173-09 | Per-route live 404 byte-identity + non-vacuous pass-runs (email/scheduler/rotation-seeded/webhook entry guard) | integration | `node --test test/token-gate-pins.test.mjs \| grep -qE '^ℹ pass ([4-9]\|[1-9][0-9]+)$'` | ✅ | ✅ green |
| 173-03-02 | 03 | 3 | PIN-01 | T-173-08 | Cross-route isolation matrix + backup-pair coupling + rotation independence (all-tokens server) | integration | `node --test test/token-gate-pins.test.mjs \| grep -qE '^ℹ pass ([5-9]\|[1-9][0-9]+)$'` | ✅ | ✅ green |
| 173-03-03 | 03 | 3 | PIN-01 | T-173-10 | Per-file case deltas + predicted/observed quadruple; observed `suite_exit` recorded, delivery not gated on suite verdict | documentation + full-gate | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs > /tmp/gsd-173-full.log 2>&1; echo "suite_exit=$?"; test -f .planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md` | ✅ | ✅ green |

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

---

## Validation Audit 2026-12-12

**Auditor:** gsd-nyquist-auditor (adversarial audit of the Per-Task Verification Map against the existing suite)
**Milestone state:** SEALED (product tree tagged v3.27.0, byte-frozen) — zero non-.planning bytes written; no test generation. Per constraint, every row cross-referenced to existing tests and re-executed read-only; the Manual-Only carve-out below records the post-seal rationale.
**Requirement audited:** PIN-01 (only requirement mapped to Phase 173; declared by plans 173-01…173-04, marked Complete in REQUIREMENTS.md).

### Read-only re-execution (this session)

| Suite | Command | Observed |
|-------|---------|----------|
| Source tier | `node --test test/pass-token.test.mjs` | ℹ tests 19 / pass 19 / fail 0 / skipped 0 — exit 0 (~0.14 s) |
| Live tier | `node --test test/token-gate-pins.test.mjs` | ℹ tests 7 / pass 7 / fail 0 / skipped 0 — exit 0 (~8.2 s) |

### Row-by-row classification (COVERED / PARTIAL / MISSING)

| Task ID | Verify-block behavior demanded | Existing test evidence (byte-checked this session) | Class |
|---------|-------------------------------|-----------------------------------------------------|-------|
| 173-01-01 | Reminder named source case (precheck + call, two distinct messages); live no-oracle 404; pass-runs | `test/pass-token.test.mjs:162-174` (two route-named failure messages: PRECHECK MISSING / CALL WRAPPED OR REWRITTEN); live tier `test/token-gate-pins.test.mjs` (no-oracle 404 + reminder pass-runs) | **COVERED** |
| 173-01-02 | PRECHECK falsification: precheck-dropped fixture goes red | `test/pass-token.test.mjs:236-252` vs preserved `test/fixtures/pass-token-gate-weakened.mjs` (assert.doesNotMatch) | **COVERED** |
| 173-01-03 | routeWindow brace-bounded: opener brace → route close, excludes next opener, throws on bogus path | `test/pass-token.test.mjs:306-323` (boundary guard + assert.throws) | **COVERED** |
| 173-02-01 | Named window cases for email/scheduler/rotation (+ reminder) with route-named messages | `test/pass-token.test.mjs:186-206` PASS_ROUTES loop, route-labeled messages | **COVERED** |
| 173-02-02 | Fifth case: plain `!==` present, `passTokenOk(` absent, 4+1 arithmetic | `test/pass-token.test.mjs:222-234`; 4+1 comment at `:208-220` | **COVERED** — automated half; the wording-quality half remains under the Manual-Only entry below (unchanged, justified) |
| 173-02-03 | Reflow witness: window regex matches wrapped-but-intact guard a line regex would miss | `test/pass-token.test.mjs:279-304` vs `test/fixtures/pass-token-gate-wrapped.mjs` (positive match + strict single-line non-match) | **COVERED** |
| 173-03-01 | Per-route live: unset→byte-identical 404, bad-header→same, correct→non-vacuous pass (email purged/calls; scheduler fired===0; rotation seeded scanned≥1; webhook claimed/calls) | `test/token-gate-pins.test.mjs` — all-unset byte-identity server `:47-76`, bad-header sweeps `:156-168`, pass-runs `:173-197`, `:210-244` (rotation asserts real deleted rows) | **COVERED** (observed pass 7 ≥ 4; grep threshold `[4-9]` still matches the evolved count) |
| 173-03-02 | Isolation matrix + backup-pair coupling + rotation independence + restore-probe lockRow 200 / bare-body 404 | `test/token-gate-pins.test.mjs:256-379` — off-diagonal cells byte-identical 404; backup pair shared token `:338-344`; rotation independent `:328-334`; restore-probe pass/unlock-deny pair | **COVERED** |
| 173-03-03 | Per-file deltas + predicted/observed quadruple + observed_suite_exit recorded, summary exists | `173-03-SUMMARY.md:116-120` (predicted 3645/3611/0/34, observed identical, suite_exit=0), refreshed in `173-04-SUMMARY.md:123-129` (3648/3614/0/34, predicted == observed: yes, suite_exit=0); both summary files exist on disk | **COVERED** — artifact-based (documentation verify gates on summary existence, which holds); full-suite quadruple confirmed by the verifier's own run this milestone |

**Verdict: 9/9 rows COVERED, 0 PARTIAL, 0 MISSING.** PIN-01 is satisfied by the two-tier suite (19 source + 7 live cases, all green, re-executed above).

### Map staleness notes (bookkeeping, not coverage gaps)

1. The map's per-task grep counts (`pass 11`…`pass 18`) are frozen at each task's *intermediate* state; the final file has 19 source cases (18 + the 173-04 CALL-falsification case) and 7 live cases. The literal historical commands no longer match today's file; the rows are marked green on behavioral coverage verified via the current suite. If a future milestone re-runs map commands verbatim, use the post-173-04 equivalents: `node --test test/pass-token.test.mjs` (expect `pass 19`) and `node --test test/token-gate-pins.test.mjs` (expect `pass 7`).
2. Advisories WR-07 (CALL falsification lacks call-presence assert) and IN-07 (all-unset live case blind to dropped precheck) stand as recorded in 173-VERIFICATION.md — residual-risk notes, not gaps; the committed fixture carries the call and the PRECHECK source pin + weakened fixture separately covers the precheck concern.

### Manual-Only Verifications (post-seal)

| Behavior | Requirement | Why Manual | Reason recorded per constraint |
|----------|-------------|------------|-------------------------------|
| Fifth-case doc comment quality (4+1 coverage statement wording) | PIN-01 (SC-2) | Documentation-quality judgment, not automatable | post-seal byte freeze — candidate for next-milestone cleanup |
| Advisory WR-07 optional hardening: add `assert.match(win, /passTokenOk\(/)` to the CALL falsification case | PIN-01 (SC-5, residual-risk only) | Would require modifying a sealed test file | post-seal byte freeze — candidate for next-milestone cleanup |

### Sign-off

- [x] All tasks have automated verify with existing, passing tests
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 artifacts all exist (`test/token-gate-pins.test.mjs`, extended `test/pass-token.test.mjs`)
- [x] No watch-mode flags
- [x] Feedback latency < 30 s (source tier 0.14 s; live tier 8.2 s)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated — 2026-12-12, 9/9 map rows COVERED against a re-executed read-only suite (19+7, exit 0 both).
