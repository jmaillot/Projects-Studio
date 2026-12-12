---
phase: 173-token-gate-per-route-pins
plan: 04
subsystem: testing
tags: [node-test, token-gate, no-oracle, byte-identity, falsification-fixture, eslint-clean, gap-closure]

requires:
  - phase: 173-token-gate-per-route-pins
    provides: plans 01–03 complete source + live tiers (18 source cases, 5 live cases), baseline quadruple 3645/3611/0/34, preserved wrapped/weakened fixtures
provides:
  - test/token-gate-pins.test.mjs at 7 live cases: + all-unset server (email/scheduler/rotation/webhook-entry/restore-probe 404 byte-identical, no oracle) + restore-probe armed missing/wrong/prefix-wrong x-restore-token sweep (SC-3 gap 1 CLOSED)
  - test/fixtures/pass-token-gate-call-rewritten.mjs + the CALL-predicate falsification case (wrapped fixture stays a positive witness) — SC-3's second item and VERIFICATION gap 2 CLOSED
  - QUAL-01 gate-row inputs refreshed: per-file deltas (pass-token 18→19, token-gate-pins 5→7) + predicted vs observed quadruple 3648/3614/0/34
affects: [175-quality-seal, token-gate-pins, pass-token]

actuals:
  tokens: 8350 # chars/4 over the realized diff (~33400 chars across the two test files + the new fixture + this SUMMARY)
  tasks: 3
  commits: 3 # MEASURED: git rev-list --count e4aa6f1a..HEAD (2 production + 1 docs)
  plan_head_before: e4aa6f1a59a680bee23611865764501ecb0b27cf
  plan_head_after: 6f1ee924 (last production commit; docs commit follows)

tech-stack:
  added: [] # zero new deps — node:test + node:assert/strict + node:fs only
  patterns:
    - one-server-per-env-shape-group (all-unset group, armed-restore group) — each spawn ~5.5 s, never one per assertion
    - preserved-bad-fixture falsification pairs: wrapped (positive reflow witness) vs call-rewritten (negative witness) prove the CALL pin in BOTH directions
    - lint-clean preserved fixture shape: export-function wrapper + no-undef-only directive (CR-02) — no top-level return, no stray disable

key-files:
  created:
    - test/fixtures/pass-token-gate-call-rewritten.mjs
    - .planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md
  modified:
    - test/token-gate-pins.test.mjs
    - test/pass-token.test.mjs

key-decisions:
  - "The all-unset case asserts BYTE identity (text === unknown.text) for all five routes, never status-only — a status-only check is exactly the SC-3 gap the verifier found"
  - "The restore-probe sweep sends {action:'lockRow'} in the body so a leaked gate would return 200 — the 404 cause is provably the header alone"
  - "The new fixture keeps the unset-env precheck in its LOCAL form (!expected ||); the falsification case asserts that form, not the pin's literal, so the red is attributable to the CALL alone"
  - "File-level no-undef directive over a scoped eslint.config.js override — smaller, keeps eslint.config.js byte-unchanged (out of files_modified scope)"

requirements-completed: [PIN-01]

coverage:
  - id: D1
    description: "All-unset live case: ONE server with all five *_TEST_TOKEN undefined — email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry and restore-probe each 404 with a body byte-identical to the unknown-path 404 (SC-3 unset-env half, T-173-11)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#all-unset: email/scheduler/rotation/webhook entry + restore-probe → 404 byte-identical to an unknown path (no oracle)"
        status: pass
    human_judgment: false
  - id: D2
    description: "restore-probe armed header sweep: RESTORE_TEST_TOKEN set, missing/'wrong'/prefix-wrong x-restore-token with {action:'lockRow'} body each 404 byte-identical (T-173-12)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#restore-probe armed: missing/wrong/prefix-wrong x-restore-token → 404 byte-identical to an unknown path (no oracle)"
        status: pass
    human_judgment: false
  - id: D3
    description: "CALL-predicate falsification: the call-rewritten fixture (env read into a local first) is rejected by the CALL regex while the wrapped fixture keeps matching it — both directions proven (SC-5 gap 2, T-173-13)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#the CALL WRAPPED OR REWRITTEN pin rejects the call-rewritten fixture — the source pin discriminates (gate-call-rewritten)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The new fixture lints clean under the CI gate: eslint 0 errors / 0 warnings, prettier --check clean (CR-02 property — no new lint failure added)"
    requirement: PIN-01
    verification:
      - kind: command
        ref: "npx eslint test/fixtures/pass-token-gate-call-rewritten.mjs → exit 0; npx prettier --check test/fixtures/pass-token-gate-call-rewritten.mjs → exit 0"
        status: pass
    human_judgment: false
  - id: D5
    description: "QUAL-01 gate-row inputs refreshed: per-file case deltas + predicted vs observed quadruple + observed_suite_exit + skipped=34 (SC-5)"
    requirement: PIN-01
    verification:
      - kind: command
        ref: "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs → observed quadruple recorded below, /tmp/opencode/173-04-full.log"
        status: pass
    human_judgment: false

duration: PENDING
completed: 2026-12-12
status: complete
---

# Phase 173 Plan 04: Gap Closure — SC-3 Unset-Env Half + SC-5 CALL Falsification Summary

**Every gate's unset-env 404 is now byte-pinned live (one all-unset server, five routes) plus the restore-probe armed-header sweep, and the CALL pin is falsified by a preserved, lint-clean call-rewritten fixture while the wrapped fixture stays a positive witness — both VERIFICATION gaps closed, zero product bytes moved.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-11T23:59:03Z
- **Completed:** 2026-12-12T00:13:03Z
- **Tasks:** 3
- **Files modified:** 4 (2 test files extended, 1 fixture created, 1 SUMMARY)

## Accomplishments

- SC-3 unset-env half CLOSED: ONE `startServer` with all five `*_TEST_TOKEN` keys explicitly `undefined` (the helper strips undefined keys → tokens ABSENT) — email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry guard and restore-probe each 404 with a body BYTE-IDENTICAL to the unknown-path 404 (`r.text === unknown.text`), not status-only (T-173-11)
- SC-3 restore-probe sweep CLOSED: with `RESTORE_TEST_TOKEN` armed, a missing / `'wrong'` / correct-prefix-wrong-suffix (`RESTORE + 'x'`) `x-restore-token` each 404 byte-identical, with `{action:'lockRow'}` in the body so a leaked gate would return 200 — the timing-safety leak shapes the isolation matrix never sends (T-173-12)
- SC-5 CALL falsification CLOSED: `test/fixtures/pass-token-gate-call-rewritten.mjs` preserves the reminder-pass guard with the `passTokenOk(...)` call rewritten (env read into a local `expected` FIRST, then `passTokenOk(expected, header)`), and a new source case asserts the CALL-WRAPPED-OR-REWRITTEN regex does NOT match it while the local precheck shape DOES — the pair (call-rewritten = doesNotMatch, wrapped = match) proves both directions (T-173-13)
- The new fixture is lint-clean under the CI gate: `export async function __reminderRoute(...)` wrapper + `no-undef`-only directive → eslint exits 0 with zero errors and zero warnings; prettier --check clean (CR-02 — the plan adds NO new failure to `npm run lint`)
- QUAL-01 gate-row inputs refreshed below: per-file case deltas + predicted vs observed quadruple

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 18 | 19 | +1 | this plan: the CALL-rewritten falsification case over `test/fixtures/pass-token-gate-call-rewritten.mjs` |
| `test/token-gate-pins.test.mjs` | 5 | 7 | +2 | this plan: the all-unset byte-identity case (5 routes) + the restore-probe armed missing/wrong/prefix-wrong sweep |
| `test/fixtures/pass-token-gate-call-rewritten.mjs` | — (new file) | 1 fixture | new | preserved bad reminder-pass window with the helper call rewritten; not a test count |

After-counts are the ACTUAL `ℹ tests` values from `node --test` runs this session (not arithmetic).

**Predicted full-suite quadruple** (arithmetic inputs verbatim from the plan's context: 3645 tests / 3611 pass / 0 fail / 34 skipped, planner-measured this session and equal to 173-03's observed), stated BEFORE the full-suite run: `3645 + 3 = 3648 tests / 3611 + 3 = 3614 pass / 0 fail / 34 skipped` (Δtests = Δpass = 3 — three new cases, zero skips added).

**Observed full-suite quadruple** (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`, log at `/tmp/opencode/173-04-full.log`): **3648 tests / 3614 pass / 0 fail / 34 skipped**

- `observed_suite_exit`: 0
- `skipped`: 34 — exactly 34 as required; no new `{ skip }` in either edited file (skip-multiset unchanged)
- `predicted == observed`: yes (every axis: tests 3648, pass 3614, fail 0, skipped 34)

## Gap-Closure Disposition

- **Gap 1 (SC-3 unset-env half + restore-probe sweep) → CLOSED by Task 1**: the `all-unset` live case (five routes, byte-identical 404) and the `restore-probe armed` sweep (missing/wrong/prefix-wrong with `{action:'lockRow'}`).
- **Gap 2 (SC-5 CALL falsification) → CLOSED by Task 2**: `test/fixtures/pass-token-gate-call-rewritten.mjs` + the `gate-call-rewritten` doesNotMatch case in `test/pass-token.test.mjs`.
- `test/fixtures/pass-token-gate-wrapped.mjs` AND `test/fixtures/pass-token-gate-weakened.mjs` were preserved unchanged (`git diff --stat` on both prints nothing) — the wrapped fixture remains the positive reflow witness.

## Lint Disposition (CR-02)

- `npx eslint test/fixtures/pass-token-gate-call-rewritten.mjs` → **exit 0, 0 errors, 0 warnings** (measured this session); `npx prettier --check` on it → exit 0.
- Pre-existing state UNCHANGED: `pass-token-gate-weakened.mjs` and `pass-token-gate-wrapped.mjs` still carry the two `Parsing error: 'return' outside of function` failures CR-02 flagged; this plan did NOT touch either (wrapped = preserved witness; weakened = out of plan scope).
- `npm run lint` therefore remains red on those two pre-existing fixtures, and this plan's new file did NOT add to that count — the gate is NOT claimed green.

## Task Commits

Each task was committed atomically:

1. **Task 1: SC-3 unset-env all-unset case + restore-probe armed header sweep (live tier)** - `dbafb008` (test)
2. **Task 2: SC-5 preserved call-rewritten fixture + CALL-predicate falsification case (source tier)** - `6f1ee924` (test)
3. **Task 3: Per-file case deltas + predicted vs observed quadruple (this SUMMARY)** - see docs commit

## Files Created/Modified

- `test/token-gate-pins.test.mjs` - extended: all-unset byte-identity case + restore-probe armed header sweep (5 → 7 cases)
- `test/pass-token.test.mjs` - extended: the CALL-rewritten falsification case (18 → 19 cases)
- `test/fixtures/pass-token-gate-call-rewritten.mjs` - new preserved bad fixture, lint-clean (eslint 0/0/0, prettier clean)
- `.planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md` - this delta/quadruple record

## Decisions Made

- The all-unset case and the armed sweep are TWO separate cases over TWO spawns (Pattern 5 env-shape grouping) — byte identity is per-server, so the armed case re-fetches its own unknown-path 404 baseline
- The falsification case asserts the precheck in its LOCAL form (`/!\s*expected\s*\|\|/`) plus the `const expected = ...` line, and does NOT claim the fixture carries the pin's literal `!process.env.REMINDER_TEST_TOKEN ||` (measured false — the fixture's precheck is the local form)
- File-level `/* eslint-disable no-undef */` directive instead of a scoped `eslint.config.js` overrides block — one mechanism, smaller, keeps `eslint.config.js` byte-unchanged

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Task 1 acceptance-criterion grep is off-by-one against pre-existing code**
- **Found during:** Task 1 acceptance check
- **Issue:** The criterion `grep -c "REMINDER_TEST_TOKEN: undefined" test/token-gate-pins.test.mjs` prints 1 is unsatisfiable as written: the PRE-EXISTING reminder-pass unset case (line 27, from plan 01, required to stay) already carries that exact literal, so the count is 2 with the new all-unset server added.
- **Fix:** No code change (the code follows the task's action exactly). The semantic intent — exactly ONE all-unset server, not a per-case one — is verified via `grep -c "EMAIL_TEST_TOKEN: undefined"` = 1 (only the all-unset server carries it). Recorded here rather than silently skipping.
- **Files modified:** none
- **Verification:** grep counts above; `node --test test/token-gate-pins.test.mjs` 7/7 pass
- **Committed in:** dbafb008 (part of Task 1 commit)

**2. [Rule 1 - Bug] Task 2 commit message mangled by shell substitution, amended**
- **Found during:** Task 2 commit
- **Issue:** Unescaped backticks around `expected` in the commit message were eaten by bash command substitution (message read "into local  first").
- **Fix:** `git commit --amend -F -` with a heredoc → final commit `6f1ee924` carries the intended message.
- **Files modified:** none (message only)
- **Verification:** `git log -1 --format=%B`
- **Committed in:** 6f1ee924

---

**Total deviations:** 2 auto-fixed (2 documentation/bookkeeping; zero code deviations)
**Impact on plan:** None on code — both are bookkeeping fixes. All plan actions executed exactly as written.

## Issues Encountered

None beyond the two deviations above.

## User Setup Required

None — no external service configuration required.

## Verification (plan-level, all run this session)

- `node --test test/token-gate-pins.test.mjs` → exit 0, `ℹ tests 7 / pass 7 / fail 0` (5 existing + 2 new)
- `node --test test/pass-token.test.mjs` → exit 0, `ℹ tests 19 / pass 19 / fail 0` (18 existing + 1 new)
- `npx eslint test/fixtures/pass-token-gate-call-rewritten.mjs` → exit 0, 0 errors, 0 warnings; `npx prettier --check` → exit 0
- `git diff --stat test/fixtures/pass-token-gate-wrapped.mjs test/fixtures/pass-token-gate-weakened.mjs` → prints nothing (byte-unchanged)
- `grep -rn "pass-token-gate-call-rewritten" src/ server.js` → nothing (fixture never imported by product code)
- Full suite + `server.js` byte-stability: see the OBSERVED quadruple above and the TEST-ONLY check below

## Next Phase Readiness

- Both VERIFICATION gaps (2026-12-11T22:41:34Z report) closed; Phase 173's SC-3 and SC-5 are now fully implemented in code, matching what 173-03-SUMMARY claimed
- Ready for Phase 175 (QUAL-01): this SUMMARY carries the refreshed gate-row inputs — per-file deltas and the predicted/observed quadruple
- `server.js`, `src/`, `export/`, `mcp.js`, `eslint.config.js` untouched — zero product bytes moved from `d020ea02`

---
*Phase: 173-token-gate-per-route-pins*
*Completed: 2026-12-12*

## Self-Check: PASSED

- `test/fixtures/pass-token-gate-call-rewritten.mjs` and this SUMMARY exist on disk
- All three commits present in git history: dbafb008 (Task 1), 6f1ee924 (Task 2), c4c89402 (docs); measured `git rev-list --count e4aa6f1a..HEAD` = 3 (2 production + 1 docs)
- Plan verification re-run this session: token-gate-pins 7/7 pass exit 0; pass-token 19/19 pass exit 0; eslint on the new fixture 0 errors / 0 warnings + prettier clean; `server.js` diff from d020ea02 = 0 lines; full suite 3648/3614/0/34 suite_exit=0 — predicted == observed on every axis
- Bookkeeping typos from 173-03 ("3621", "25 off-diagonal") not reintroduced (grep count 0)
- STATE.md and ROADMAP.md untouched by this plan (orchestrator-owned)
