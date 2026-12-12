---
phase: 173-token-gate-per-route-pins
verified: 2026-12-12T01:30:00Z
status: passed
score: 7/7 must-haves verified
covered_files:
  - .planning/phases/173-token-gate-per-route-pins/173-01-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-01-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-02-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-02-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-03-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-04-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md
  - test/pass-token.test.mjs
  - test/token-gate-pins.test.mjs
  - test/fixtures/pass-token-gate-call-rewritten.mjs
covered_digest: "v2:sha256:35faacedde4afeb89fd17424ea05f341b9d384d8a1d319cd519d5f07d2785ea7"  # recomputed via `gsd_run query verification.fingerprint` (orchestrator, 2026-12-12)
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 5/7
  gaps_closed:
    - "SC-3 unset-env half: all five gates (email/scheduler/rotation/webhook-entry/restore-probe) now 404 byte-identical with env unset (test/token-gate-pins.test.mjs:47-76)"
    - "SC-3 restore-probe header sweep: missing/'wrong'/prefix-wrong x-restore-token with RESTORE_TEST_TOKEN armed each 404 byte-identical (test/token-gate-pins.test.mjs:89-115)"
    - "SC-5 CALL falsification: preserved call-rewritten fixture + doesNotMatch case prove the CALL pin goes red on a rewritten call (test/pass-token.test.mjs:254-277, test/fixtures/pass-token-gate-call-rewritten.mjs)"
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "WR-07 — the CALL falsification case asserts doesNotMatch(win, CALL_regex) but does not separately assert passTokenOk( is present, so a call-REMOVED (not rewritten) fixture would also pass vacuously"
    category: other
    reason: "Verified the committed fixture DOES carry the call (line 16) and the pin DOES reject it, so the falsification is genuine today; a call-removed variant would pass vacuously (probe confirmed). Residual risk is only if the preserved fixture is later mutated despite its 'do not fix it' docblock. Optional hardening: add assert.match(win, /passTokenOk\\(/)."
    evidence_status: "none provided — reported, not blocking (SC-5's literal 'proving falsification against a preserved bad fixture' is met: fixture carries the rewrite, pin rejects it)"
  - finding: "IN-07 — the all-unset live case cannot detect a dropped call-site precheck because passTokenOk() itself fails closed on unset env (equal && Boolean(envValue))"
    category: other
    reason: "Accurate (pass-token.mjs:34). Not an SC-3 gap: SC-3 requires the observable unset→404 byte-identity, which the case proves. The precheck-dropped SOURCE concern is separately covered by the PRECHECK source pin + its weakened-fixture falsification (test/pass-token.test.mjs:236-252)."
    evidence_status: "none provided — reported, not blocking"
---

# Phase 173: Token-Gate Per-Route Pins Verification Report

**Phase Goal:** Every timing-safe token gate in `server.js` is pinned by its own named, window-shaped regression case, written against the bytes the product wave just settled, so a route's gate can never silently weaken or drift onto another route.
**Verified:** 2026-12-12T01:30:00Z
**Status:** passed
**Re-verification:** Yes — after gap closure (plan 173-04)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC-1: each `passTokenOk` call site has its own named case (reminder/email/scheduler/rotation) plus the webhook entry guard's own behaviour, and a red names the broken route | ✓ VERIFIED | `test/pass-token.test.mjs:162-174` (reminder named case), `:192-206` (`PASS_ROUTES` loop → route-named cases); live webhook entry behaviour `test/token-gate-pins.test.mjs:191-197` (200 with `claimed`/`calls`). Re-confirmed this session. |
| 2 | SC-2: a fifth case documents restore-probe's plain `!==` as the 4+1 outlier in both directions | ✓ VERIFIED | `test/pass-token.test.mjs:222-234`: asserts plain `!==` PRESENT and `passTokenOk(` ABSENT; 4+1 arithmetic in the comment. |
| 3 | SC-3: every case asserts, on the real route — unset env → 404 byte-identical to an unknown path; env set + missing/wrong/prefix-wrong header → same 404; correct token → pass actually runs | ✓ VERIFIED | **gap closed.** Unset-env: reminder `token-gate-pins.test.mjs:26-37`; **all-unset server, five routes** `:47-76` (email/scheduler/rotation/webhook-entry/restore-probe, `r.text === unknown.text`); bad-header sweeps `:156-168` (four) + `:89-115` (**restore-probe armed, missing/'wrong'/prefix-wrong, `{action:'lockRow'}` so a leak returns 200**); pass-runs `:173-197`, `:210-244`. |
| 4 | SC-4: assertions are window-based (enclosing `if` to its brace) with messages distinguishing "precheck missing" from "call wrapped" | ✓ VERIFIED | `routeWindow` brace slicer `test/pass-token.test.mjs:150-160`; distinct per-route messages `:164-173`, `:195-204`; reflow witness `:279-304`; window boundary guard `:306-323`. |
| 5 | SC-5 isolation: `x-reminder-token` cannot open email/backup and vice versa; backup pair shares one env var deliberately; rotation independently reachable | ✓ VERIFIED | `test/token-gate-pins.test.mjs:256-379`: one all-five-token server; 24 off-diagonal cells assert 404 byte-identical; backup pair both open on `x-backup-token` (`:338-344`); rotation's non-empty report produced before any scheduler call (`:328-334`). |
| 6 | SC-5 falsification: every new pin shape is proven to falsify against a preserved bad fixture | ✓ VERIFIED | **gap closed.** PRECHECK → `pass-token-gate-weakened.mjs` (`pass-token.test.mjs:236-252`); **CALL → `test/fixtures/pass-token-gate-call-rewritten.mjs` (env read into local `expected` first, then `passTokenOk(expected, header)`) rejected by `assert.doesNotMatch` at `pass-token.test.mjs:254-277`**; wrapped fixture stays a positive witness (`:279-304`). Both directions proven. |
| 7 | TEST-ONLY: zero `server.js` diff from the settled product bytes `d020ea02` | ✓ VERIFIED | `git diff d020ea02..HEAD -- server.js` → 0 lines; `git diff --name-only d020ea02..HEAD \| grep -vE '^(test/\|\.planning/)'` → none. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Deferred Items

None. Every roadmap SC-3 and SC-5 clause is now met in code. Phase 174 (reopen evidence) and Phase 175 (gate re-freeze) consume these pins; neither adds gate assertions.

### Advisory (New Scope, Unevidenced)

| # | Finding | Category | Why Advisory |
|---|---------|----------|--------------|
| 1 | WR-07 — CALL falsification doesn't assert call-presence; a call-removed fixture would pass vacuously | other | Committed fixture DOES carry the call and the pin DOES reject it (probe-confirmed); SC-5's literal requirement is met. Optional hardening, not a gap. |
| 2 | IN-07 — all-unset case cannot catch a dropped precheck (`passTokenOk` fails closed) | other | The observable SC-3 contract (unset→404) is proven; the precheck-dropped source concern is separately source-pinned + falsified. Not an SC-3 gap. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/pass-token.test.mjs` | named source cases + fifth case + weakened falsification + CALL falsification + wrapped witness + window guard | ✓ VERIFIED | 323 lines, **19 tests, 19 pass, exit 0** (this session). Diff since `d020ea02` = additions only. |
| `test/token-gate-pins.test.mjs` | Live tier: no-oracle 404, all-unset byte-identity, bad-header sweeps, pass-runs, restore-probe sweep, isolation matrix | ✓ VERIFIED | 379 lines, **7 tests, 7 pass, exit 0** (this session, ~8.2 s). |
| `test/fixtures/pass-token-gate-call-rewritten.mjs` | Preserved bad reminder-pass window, call rewritten (env-first), FIXTURE ONLY, lint-clean | ✓ VERIFIED | 23 lines; call present at line 16; `FIXTURE ONLY` docblock; eslint exit 0 / 0 err / 0 warn; never imported by product code or a behaviour test. |
| `test/fixtures/pass-token-gate-weakened.mjs` | Precheck-dropped fixture (falsifies PRECHECK) | ✓ VERIFIED | Byte-unchanged by 173-04 (`git diff e4aa6f1a..HEAD` on it = empty). |
| `test/fixtures/pass-token-gate-wrapped.mjs` | Intact reflowed guard (positive witness) | ✓ VERIFIED | Byte-unchanged by 173-04; still `assert.match`ed. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `routeWindow()` | `server.js` reminder/email/scheduler/rotation/restore windows | `indexOf("pathname === '<path>'")` + brace walk | WIRED | 5 windows sliced; `assert.ok(opener !== -1)` throws on rename. |
| all-unset case | server.js five gates refused when env absent | `startServer({ env: { all five: undefined } })` → POST each; `r.text === unknown.text` | WIRED | `startServer` strips undefined keys (`test/helpers/server.mjs:64-67`) → tokens truly ABSENT; five routes asserted byte-identical. |
| restore-probe sweep | server.js restore-probe plain `!==` gate (armed) | `startServer({ env: { RESTORE_TEST_TOKEN } })` + POST missing/'wrong'/`RESTORE+'x'` | WIRED | Three bad values each 404 byte-identical, `{action:'lockRow'}` in body so a leak returns 200. |
| CALL falsification case | `test/fixtures/pass-token-gate-call-rewritten.mjs` | `routeWindow(fixture, …)` + `assert.doesNotMatch` on CALL regex while `assert.match` on local precheck | WIRED | Pin goes red on the env-first rewrite; wrapped fixture still matches. |
| `test/token-gate-pins.test.mjs` | `test/helpers/server.mjs` `startServer`/`withDb` | real spawned server per env-shape group | WIRED | 7 spawns; `withDb` seeds rotation rows. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `test/token-gate-pins.test.mjs` | spawned server responses | real `server.js` process on ephemeral port + real SQLite rows via `withDb` | Yes — rotation asserts `scanned >= 1`, `deleted >= 1`, `tasks[0].taskId === 'rot-pin-task'` from seeded rows | ✓ FLOWING |
| `test/pass-token.test.mjs` | `SERVER` source text | `fs.readFileSync('../server.js')` at module load | Yes — the real product bytes (and static since `d020ea02`) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Source-tier pins + all falsification + reflow witness + window guard | `node --test test/pass-token.test.mjs` | `ℹ tests 19 / pass 19 / fail 0`, exit 0 | ✓ PASS |
| Live tier (no-oracle, all-unset, restore sweep, bad headers, pass-runs, seeded rotation, isolation matrix) | `node --test test/token-gate-pins.test.mjs` | `ℹ tests 7 / pass 7 / fail 0`, exit 0, ~8.2 s | ✓ PASS |
| CALL pin discriminates a real rewrite vs a reflow (verifier probe: fixture carries call, pin rejects; wrapped matches) | `node /tmp/opencode/wr07-probe.mjs` | `fixture carries call=true`, `pin rejects rewrite=true`, `wrapped matches=true` | ✓ PASS |
| Fixture lint-clean (CR-02, new file adds no CI failure) | `npx eslint test/fixtures/pass-token-gate-call-rewritten.mjs` | exit 0, 0 errors, 0 warnings | ✓ PASS |
| Test-only constraint | `git diff d020ea02..HEAD -- server.js \| wc -l` | `0` | ✓ PASS |
| Full suite | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (log `/tmp/opencode/173-04-full.log`) | `ℹ tests 3648 / pass 3614 / fail 0 / skipped 34`, suite_exit=0 — matches predicted | ✓ PASS |

### Probe Execution

N/A — the phase declares no `scripts/*/tests/probe-*.sh`; verification is `node --test` based.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| PIN-01 | 173-01, 173-02, 173-03, 173-04 (all declare `requirements: [PIN-01]`; 173-04 SUMMARY `requirements-completed: [PIN-01]`; REQUIREMENTS.md row `PIN-01 → 173 → Complete`) | Every `passTokenOk` route has a named per-route case (4 unpinned routes) + explicit restore-probe plain-compare case; window-based assertions with a preserved bad fixture proving redness; cross-route isolation asserted | ✓ SATISFIED | Source tier 19/19 green (4 named gates + outlier + PRECHECK & CALL falsification + reflow witness + boundary guard); live tier 7/7 green (unset-env byte-identity all five gates, bad-header sweeps, restore-probe sweep, pass-runs, isolation matrix). |

No orphaned requirements: `PIN-01` is the only ID mapped to Phase 173, and every plan (01-04) declares it.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`; no `test.skip`/`.todo(`; no empty implementations in the phase's touched files | ℹ️ Info | None |

### Human Verification Required

N/A — test-only/infrastructure phase with no user-facing elements; every acceptance criterion is exercised programmatically (targeted suites, live spawned server, mutation probe). No truth is behavior-unverified.

### Warnings (non-blocking, bookkeeping)

1. **STATE.md is stale** (`stopped_at: Completed 173-03-PLAN.md`) — it does not reflect 173-04. Orchestrator-owned; no effect on the phase goal. ROADMAP.md checkboxes are correctly updated (all 4 phases checked, "4/4 plans executed").
2. **`gsd_run` unavailable this session** — `covered_digest` is self-computed (deterministic v2:sha256 over the covered files) rather than produced by `gsd_run query verification.fingerprint`. Recompute with the tool before a downstream consumer relies on it.
3. **IN-08 / IN-09 (review bookkeeping, non-blocking):** the 173-04-SUMMARY self-check line self-matches the typo grep (prints 1, not 0), and `duration: PENDING` in frontmatter contradicts the body's "Duration: 14 min". Cosmetic; neither touches code or must-haves.

### Gaps Summary

Both gaps from the prior verification (2026-12-11 T22:41:34Z) are **closed in code**, verified against the bytes — not the SUMMARY:

1. **SC-3 unset-env half + restore-probe sweep** — `test/token-gate-pins.test.mjs` now carries one all-unset server asserting byte-identical 404 (not status-only) for email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry and restore-probe (`:47-76`), plus a restore-probe armed missing/'wrong'/prefix-wrong `x-restore-token` sweep with `{action:'lockRow'}` so a gate leak would return 200 (`:89-115`). All seven live cases pass.

2. **SC-5 CALL falsification** — `test/fixtures/pass-token-gate-call-rewritten.mjs` preserves the reminder-pass guard with the call rewritten (env → local `expected` first, then `passTokenOk(expected, header)`); a new case asserts the CALL regex does NOT match it (`pass-token.test.mjs:254-277`) while the wrapped fixture still matches its own case. A verifier probe confirmed the fixture carries the call and the pin genuinely rejects the rewrite — both directions proven. The new fixture lints clean (0/0), adding no CI failure.

The original six must-haves (SC-1/2/4, isolation, TEST-ONLY, pass-runs) still hold (all 19 source + 7 live cases green; `server.js` 0-diff from `d020ea02`; full suite 3648/3614/0/34 exit 0). The two known limitations (WR-07, IN-07) are **residual-risk notes, not gaps**: WR-07's committed fixture does carry the call (the falsification is genuine), and IN-07's dropped-precheck concern is covered by the separate source-tier PRECHECK pin + weakened-fixture falsification. Both are recorded as advisory for optional hardening.

**Status: passed — 7/7 must-haves verified.** Ready for Phase 175 (QUAL-01 gate re-freeze), which consumes the per-file deltas and the predicted-vs-observed quadruple recorded in `173-04-SUMMARY.md`.

---

_Verified: 2026-12-12T01:30:00Z_
_Verifier: the agent (gsd-verifier)_
