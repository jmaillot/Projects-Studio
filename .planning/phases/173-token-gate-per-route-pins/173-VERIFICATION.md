---
phase: 173-token-gate-per-route-pins
verified: 2026-12-11T22:41:34Z
status: gaps_found
score: 5/7 must-haves verified
covered_files:
  - .planning/phases/173-token-gate-per-route-pins/173-01-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-01-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-02-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-02-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-03-PLAN.md
  - .planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md
  - test/fixtures/pass-token-gate-weakened.mjs
  - test/fixtures/pass-token-gate-wrapped.mjs
  - test/pass-token.test.mjs
  - test/token-gate-pins.test.mjs
covered_digest: "v2:sha256:b31e336d6c83fcc0dbc80ba03738b62f9389bce1708c93c91f714bbee88ba3e0"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "SC-3: every case asserts, on the real route, unset env → 404 byte-identical to an unknown path (no oracle); env set with a missing/wrong/prefix-wrong header → the same 404; env set with the correct token → the pass actually runs"
    status: failed
    reason: "Only reminder-pass has the unset-env byte-identity assertion (test/token-gate-pins.test.mjs:26-37). email-pass, backup-scheduler-pass, backup-rotation-pass and the webhook-pass entry guard are never spawned with their env UNSET, so the 'unset → byte-identical 404' third of SC-3 is unpinned for them and no other suite asserts it for email/rotation/webhook (backup-scheduler has only a status-only 404 check at test/backup-scheduler.test.mjs:156-166). restore-probe likewise has no missing/prefix-wrong header sweep with RESTORE_TEST_TOKEN set — the matrix only sends foreign tokens. 173-03-SUMMARY.md claims this work was done ('with the route's env UNSET, email-pass / backup-scheduler-pass / backup-rotation-pass / webhook-pass entry guard all 404 byte-identical') and 173-03-PLAN.md Task 1 explicitly required an 'all unset' server group; neither exists in the code."
    artifacts:
      - path: test/token-gate-pins.test.mjs
        issue: "No all-unset env-shape server; unset→byte-identical 404 is asserted only for reminder-pass (lines 26-37). The set-token server (lines 63-123) covers bad headers + pass-runs only."
    missing:
      - "One 'all-unset' live case (single startServer with REMINDER_/EMAIL_/BACKUP_/WEBHOOK_/RESTORE_TEST_TOKEN explicitly undefined) asserting, for email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry guard and restore-probe, status 404 AND body === UNKNOWN body (byte-identity, not status-only)"
      - "A missing / 'wrong' / <TOKEN>+'x' x-restore-token sweep with RESTORE_TEST_TOKEN set on restore-probe, asserting the same byte-identical 404 (currently only foreign headers from the isolation matrix are sent)"
  - truth: "SC-5 second clause: every new pin shape is proven to falsify against a preserved bad fixture (the test/fixtures/pass-token-old-compare.mjs pattern)"
    status: partial
    reason: "The PRECHECK half of the window pin is fixture-falsified by test/fixtures/pass-token-gate-weakened.mjs (pass-token.test.mjs:236-252), but the CALL-WRAPPED-OR-REWRITTEN half has no falsifying fixture — test/fixtures/pass-token-gate-wrapped.mjs is a positive reflow-tolerance witness (assert.match), not a negative proof. A verifier-side in-memory mutation probe confirmed the CALL predicate DOES go red on a rewritten call (env/header swapped) and on a dropped guard, so the predicate is sound; the committed artifact set simply lacks the preserved bad fixture SC-5 names."
    artifacts:
      - path: test/fixtures/pass-token-gate-wrapped.mjs
        issue: "Positive witness only — must remain a positive witness; the missing artifact is a separate rewritten-call fixture"
      - path: test/pass-token.test.mjs
        issue: "No case asserts the CALL-WRAPPED-OR-REWRITTEN regex goes red on a preserved bad fixture"
    missing:
      - "A preserved fixture (e.g. test/fixtures/pass-token-gate-call-rewritten.mjs) carrying the reminder-pass guard with the helper call rewritten (env first, or a plain === compare) and a case asserting the CALL-WRAPPED-OR-REWRITTEN regex does NOT match it"
---

# Phase 173: Token-Gate Per-Route Pins Verification Report

**Phase Goal:** Every timing-safe token gate in `server.js` is pinned by its own named, window-shaped regression case, written against the bytes the product wave just settled, so a route's gate can never silently weaken or drift onto another route.
**Verified:** 2026-12-11T22:41:34Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC-1: each `passTokenOk` call site has its own named case (reminder-pass, email-pass, backup-scheduler-pass, backup-rotation-pass) plus the webhook entry guard's own behaviour, and a failure names the broken route | ✓ VERIFIED | `test/pass-token.test.mjs:162-174` (reminder named case), `:186-206` (`PASS_ROUTES` loop → three route-named cases with route-named messages); live named cases `test/token-gate-pins.test.mjs:26,39,63` (reminder + webhook entry behaviour `:113-119`); carried HARD-01 `test/pass-token.test.mjs:55-87` pins both WEBHOOK_TEST_TOKEN sites (count `=== 2` + per-line precheck) |
| 2 | SC-2: a fifth case documents restore-probe's deliberate plain `!==` as the 4+1 outlier in both directions | ✓ VERIFIED | `test/pass-token.test.mjs:208-234`: comment states the 4+1 arithmetic verbatim; asserts plain `!==` PRESENT and `passTokenOk(` ABSENT |
| 3 | SC-3: every case asserts on the real route — unset env → 404 byte-identical to unknown path; env set + missing/wrong/prefix-wrong header → same 404; correct token → the pass runs | ✗ FAILED | reminder-pass full triple ✓ (`token-gate-pins.test.mjs:26-56`); email/scheduler/rotation/webhook bad-header + correct-token ✓ (`:63-123`, `:132-166`) but **no unset-env server exists for them**; restore-probe correct-token ✓ (`:282-297`) but **no missing/prefix-wrong header sweep** — see gaps |
| 4 | SC-4: assertions are window-based (enclosing if up to its brace, not one physical line) with failure messages distinguishing "precheck missing" from "call wrapped", so prettier reflow cannot masquerade as a bypass | ✓ VERIFIED | `routeWindow` brace-depth slicer `test/pass-token.test.mjs:150-160`; two distinct messages per route `:164-173`, `:195-204`; reflow-tolerance witness `:254-279` (window regexes match the wrapped fixture AND a strict single-line regex doesNotMatch it); window-boundary guard `:281-298` (starts at `{`, ends after the route's own terminal return, excludes `/api/internal/webhook-pass`, throws on a bogus path) |
| 5 | SC-5 first clause: cross-route isolation asserted — `x-reminder-token` cannot open email/backup and vice versa, backup pair shares one env var deliberately, rotation stays independently reachable | ✓ VERIFIED | `test/token-gate-pins.test.mjs:178-301`: one all-five-tokens server; off-diagonal loop sends every route's correct token at every other route (24 cells) asserting 404 byte-identical; backup pair both open on `x-backup-token` (`:260-266`); rotation's non-empty report produced BEFORE any scheduler call (`:250-256`) with `fired === 0` documented |
| 6 | SC-5 second clause: every new pin shape is proven to falsify against a preserved bad fixture | ✗ FAILED (partial) | PRECHECK pin falsified by `test/fixtures/pass-token-gate-weakened.mjs` (`pass-token.test.mjs:236-252`); the CALL-WRAPPED-OR-REWRITTEN pin has **no** falsifying fixture — the wrapped fixture is a positive witness. Verifier mutation probe proves the predicate *is* discriminating, but the committed fixture set does not meet SC-5 literally — see gaps |
| 7 | TEST-ONLY constraint: zero `server.js` diff from the settled product bytes `d020ea02` | ✓ VERIFIED | `git diff d020ea02..HEAD -- server.js` → 0 lines; `git diff --name-only d020ea02..HEAD \| grep -vE '^(test/\|\.planning/)'` → none (only `test/`, `.planning/`) |

**Score:** 5/7 truths verified (0 present-but-behavior-unverified)

### Deferred Items

None. Phase 174 (reopen evidence) and Phase 175 (gate re-freeze & release) do not add gate assertions; 175 only consumes the case deltas. The gaps above are not covered by a later phase.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/pass-token.test.mjs` | `routeWindow()` + reminder/email/scheduler/rotation named source cases + restore-probe fifth case + weakened falsification + wrapped witness + window guard | ✓ VERIFIED | 298 lines, 18 tests (10 baseline untouched — diff since `d020ea02` is additions only, 0 deletions), all green |
| `test/token-gate-pins.test.mjs` | Live-HTTP tier: no-oracle 404, pass-runs, isolation matrix | ⚠️ PARTIAL | 301 lines, 5 tests, green — but missing the all-unset group (gap 1) |
| `test/fixtures/pass-token-gate-weakened.mjs` | Precheck-dropped server-shaped window, FIXTURE ONLY docblock | ✓ VERIFIED | 16 lines, call kept / precheck dropped, docblock present, read (not imported) by the falsification case |
| `test/fixtures/pass-token-gate-wrapped.mjs` | Intact reflowed guard, FIXTURE ONLY, prettier-ignore protected | ✓ VERIFIED | 30 lines, genuine multi-line guard, `/* prettier-ignore */`, positive witness green |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `routeWindow()` in `pass-token.test.mjs` | `server.js` reminder/email/scheduler/rotation/restore windows | `src.indexOf("pathname === '<path>'")` + brace walk | WIRED | 5 windows sliced; guard `assert.ok(opener !== -1)` throws loudly on rename |
| `test/token-gate-pins.test.mjs` | `test/helpers/server.mjs` `startServer`/`withDb` | real spawned server per env-shape group | WIRED | 5 spawns; `withDb` seeds `backup_tasks`/`backup_runs` in the rotation cases |
| Live cases | `server.js` internal pass routes | bare `fetch` POST with `x-*-token` headers | WIRED | 404s byte-compared against `UNKNOWN`; 200 bodies parsed for non-vacuous pass observables |
| Test files | full-suite gate | `test/*.test.mjs` glob in the VALIDATION full-suite command | WIRED | both files appear in the `node --test ... test/*.test.mjs` argument list |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `test/token-gate-pins.test.mjs` | spawned server responses | real `server.js` process on an ephemeral port + real SQLite rows via `withDb` | Yes — rotation asserts `scanned >= 1`, `deleted >= 1`, `tasks[0].taskId === 'rot-pin-task'` from seeded rows; not a mock | ✓ FLOWING |
| `test/pass-token.test.mjs` | `SERVER` source text | `fs.readFileSync('../server.js')` at module load | Yes — the real product bytes (also proven static since `d020ea02`) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Source-tier pins + falsification + reflow witness + window guard | `node --test test/pass-token.test.mjs` | `ℹ tests 18 / pass 18 / fail 0`, exit 0 | ✓ PASS |
| Live tier (no-oracle, bad headers, pass-runs, seeded rotation, isolation matrix) | `node --test test/token-gate-pins.test.mjs` | `ℹ tests 5 / pass 5 / fail 0`, exit 0, 7.3 s | ✓ PASS |
| Pins discriminate real drift (verifier-side, in-memory mutations of the sliced windows; repo untouched) | `node /tmp/opencode/pin-falsify2.mjs` | 19/19: precheck-dropped → PRECHECK red for all 4 routes; args-swapped → CALL red for all 4; reflowed → stays green; restore-probe outlier red both directions | ✓ PASS |
| Test-only constraint | `git diff d020ea02..HEAD -- server.js \| wc -l` | `0` | ✓ PASS |
| Full suite (SC-5 delta/quadruple input) | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | `ℹ tests 3645 / pass 3611 / fail 0 / skipped 34`, `suite_exit=0` — matches 173-03-SUMMARY's observed quadruple and the plan formula's prediction (`3632+13` / `3598+13`) | ✓ PASS |
| Skip multiset unchanged | `grep -cE '^(ℹ skipped)' ` on the same run | 34 skipped, no new `{ skip }` in either phase file | ✓ PASS |

### Probe Execution

N/A — the phase declares no `scripts/*/tests/probe-*.sh` and neither PLAN nor SUMMARY references a probe; verification is `node --test` based.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| PIN-01 | 173-01, 173-02, 173-03 (all three declare `requirements: [PIN-01]`; all three SUMMARYs `requirements-completed: [PIN-01]`; REQUIREMENTS.md row `PIN-01 → 173 → Complete`) | Every `passTokenOk` route has a named case (4 gates) + explicit restore-probe plain-compare case; window-based assertions with a preserved bad fixture proving redness; cross-route isolation asserted | ✓ SATISFIED (requirement text) | Source tier complete and green (`pass-token.test.mjs` 18/18); isolation matrix live and green; PIN-01's own wording does not include the live unset-env triple. Note: roadmap **SC-3** (a stricter success criterion than the requirement text) is NOT fully met — see gap 1. |

No orphaned requirements: `PIN-01` is the only ID mapped to Phase 173, and every plan declares it.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers; no `test.skip`/`todo`; no empty implementations in the phase's files | ℹ️ Info | None |
| `test/pass-token.test.mjs` | 40-53 | MJ-01 carried line-shaped shape check (`sites.length >= 5`) | ℹ️ Info | Retained deliberately as the future-site fallback (plans say keep it); the per-route window cases supersede it for identity |
| `test/pass-token.test.mjs` | 55-87 | HARD-01 (webhook entry/`/test` source shape) remains line-shaped, not window-shaped | ℹ️ Info | A prettier reflow fails loudly via `assert.equal(lines.length, 2)` rather than silently passing; SC-1's webhook requirement is "own behaviour", covered live |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `test/pass-token.test.mjs` | PIN-01 | 18 | 0 | No (reads real `server.js`; fixtures are preserved bad/good sources) | Value/Behavioral (window regexes, doesNotMatch falsification, boundary invariants, throws) | PASS |
| `test/token-gate-pins.test.mjs` | PIN-01 | 5 | 0 | No (spawns real `server.js`, seeds real SQLite rows) | Behavioral (multi-step live routes, byte-identity, seeded rows) | PASS |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0 (pass-runs proofs are non-vacuous: seeded rotation `scanned >= 1`/`deleted >= 1`/named task; scheduler `fired === 0` asserted explicitly)

### Decision Coverage

N/A — no `173-CONTEXT.md` with a `<decisions>` block exists for this phase.

### Human Verification Required

N/A — test-only/infrastructure phase with no user-facing elements; every acceptance criterion above is exercised programmatically (targeted suites, live spawned server, and a mutation probe). No truth is behavior-unverified.

### Warnings (non-blocking, documentation/bookkeeping)

1. **`173-03-SUMMARY.md:60` says "25 off-diagonal cells"; the loop executes 24** (6 routes × 5 headers − 6 diagonal cells). The code is correct; the SUMMARY number is not.
2. **`173-03-SUMMARY.md:116` states the predicted quadruple as "3645 tests / 3621 pass" while line 118/120 claims "predicted = observed on every axis" against an observed 3611 pass.** The plan's formula (`3598 + Δpass-token 8 + M 5`) yields 3611, and the SUMMARY frontmatter records 3645/3611/0/34 — so line 116 is a typo in a row Phase 175 consumes for QUAL-01. The verifier's independent full-suite run reproduced **3645 tests / 3611 pass / 0 fail / 34 skipped, suite_exit=0**, confirming the observed numbers and the plan formula; fix the 3621 typo before the seal.
3. **ROADMAP.md Phase 173 bookkeeping is stale**: the progress table says "0/TBD Not started" and the 173-01..03 plan checkboxes are unchecked, while STATE.md (`stopped_at: Completed 173-03-PLAN.md`, 14/14 plans) and REQUIREMENTS.md (`PIN-01 → Complete`) say otherwise. No effect on the phase goal, but the roadmap contract should be reconciled.
4. **Plan 01's `done` text says `test/pass-token.test.mjs` reports "13 passing cases (12 from Task 2 + the window guard)"** — the branch count reads as 12+1=13 correctly; no action, recorded only because the per-task counts (11→12→13) are the audit trail and they were met.

### Gaps Summary

The **source tier and the isolation/live-pass tier are real and sound**: every `passTokenOk` gate in `server.js` (reminder, email, backup-scheduler, backup-rotation, plus the webhook entry guard's behaviour) has a named, brace-bounded window case with distinct PRECHECK/CALL failure messages; restore-probe is pinned as the documented 4+1 plain-compare outlier in both directions; the pins survive reflow and go red on real drift (verified by mutation probe); cross-route isolation, the deliberate backup-pair coupling and rotation independence are asserted live; and `server.js` has zero diff from `d020ea02`.

Two things block a clean pass against the roadmap contract:

1. **SC-3's unset-env half is unimplemented for 4 of 5 gates** (and restore-probe's missing/prefix-wrong header sweep is absent). The executor collapsed the plan's "all unset" server group away, and `173-03-SUMMARY.md` asserts coverage that the code does not contain. This is the observable SUMMARY-vs-code divergence: one small live case plus one header sweep closes it.
2. **SC-5's "every new pin shape is proven to falsify against a preserved bad fixture" is only half fixture-backed** — the PRECHECK predicate has its preserved bad fixture; the CALL-WRAPPED-OR-REWRITTEN predicate has only a positive reflow witness. The predicate itself is proven discriminating by the verifier probe, so this needs a single small fixture + case (or a documented, human-accepted override if the planner's narrower reading is intended).

Everything else in the phase — including the TEST-ONLY byte-stability constraint and the QUAL-01 delta inputs — holds.

---

_Verified: 2026-12-11T22:41:34Z_
_Verifier: the agent (gsd-verifier)_