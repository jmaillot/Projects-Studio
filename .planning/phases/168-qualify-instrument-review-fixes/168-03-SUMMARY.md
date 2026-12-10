---
phase: 168-qualify-instrument-review-fixes
plan: 03
subsystem: testing
tags: [gate, pg-contrast, bounded-spawn, timeout, honest-rows, node-test, qualify-instruments]

# Dependency graph
requires:
  - phase: 168-qualify-instrument-review-fixes (plan 02)
    provides: the green 64-case D-07 baseline and the REVIEW-01..03 section convention
provides:
  - gate.mjs with GATE_CMD_TIMEOUT_MS (900_000 ms, fixed) and one bounded spawn helper runBoundedCommand — all four npm children bounded (D-04)
  - gate.mjs commandHygiene — a timeout renders `exit <code> (SIGTERM after <ms>ms timeout)`, never an anonymous red; exitCode semantics and the allGreen verdict preserved
  - pg-contrast.mjs with HARNESS_TIMEOUT_MS (240_000 ms, mirroring lane-runner's SLOT_TIMEOUT_MS) and runBoundedNode — the Postgres-backed harness child bounded
  - contrastRunFields — observed rows carry explicit timedOut plus a reason naming the bound and signal only when timed out; clean rows keep their values; not-exercisable rows untouched
  - named REVIEW-04 regression cases in the D-07 suite (66-case suite, 0 fail / 0 skipped), mutation-falsifiable against constant drift
affects: [168-04, 170 — plans appending REVIEW cases to test/qualify-gate-tools.test.mjs, the SC-4 verifier reading the timeout carve-out, and every consumer of the gate/pg-contrast instruments]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 5450        # chars/4 over the realized diff (21798 chars across the three files)
  tasks: 3
  commits: 3          # MEASURED: git rev-list --count 550a99ef..HEAD (task commits; the SUMMARY docs commit excluded, matching plans 01/02 convention)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - one named module-level bound per instrument (GATE_CMD_TIMEOUT_MS / HARNESS_TIMEOUT_MS), literal in code, no flag/env surface — grep-pinned by the suite
    - bounded spawnSync helper normalizing to a fixed outcome shape (status/signal/stdout/stderr/durationMs/timedOut/errorCode/hadError/timeoutMs) so rows can name the bound actually applied
    - timeout-as-first-class row: additive timedOut/timeoutMs/reason fields, exitCode semantics byte-preserved (status ?? (error ? -1 : null) / status ?? -1), so a timeout ends the run with a red verdict, never a hang and never an anonymous red

key-files:
  created: []
  modified:
    - scripts/qualify/gate.mjs
    - scripts/qualify/pg-contrast.mjs
    - test/qualify-gate-tools.test.mjs

key-decisions:
  - "The bounded helpers echo timeoutMs and carry hadError so commandHygiene can name the bound actually applied and runGateCommands keeps the exact pre-existing `status ?? (error ? -1 : null)` exitCode rule (T-168-11: only additive fields introduced)"
  - "contrastRunFields derives timedOut from the SIGTERM signal alone — spawnSync kills timeout children with SIGTERM (ETIMEDOUT measured alongside), and the instrument has no other SIGTERM source; the reason names the bound and the signal, and JSON.stringify drops it for clean runs so clean rows stay byte-compatible"
  - "The D-04 scope carve-out left as decided: gate.mjs's sqlite_version probe and pg-contrast's git rev-parse HEAD stay unbounded (near-instant local commands); SC-4 reads the carve-out declared here, not discovered"

patterns-established:
  - "REVIEW-0x named cases carry the fix ID verbatim and pin their fix falsifiably — both REVIEW-04 cases proven red under constant-drift mutations before commit"
  - "cross-file drift guard for module-private twins: the suite parses the sibling's private literal (SLOT_TIMEOUT_MS) out of its source text and asserts equality with the exported constant"

requirements-completed: [REVIEW-04]

coverage:
  - id: D1
    description: "REVIEW-04 (gate) resolved per D-04: GATE_CMD_TIMEOUT_MS = 900_000 fixed module-level constant (not flag/env sourced), runBoundedCommand carries timeout to spawnSync and normalizes the outcome, runGateCommands routes all four npm children through it with exitCode semantics preserved exactly (T-168-08/T-168-11)"
    requirement: REVIEW-04
    verification:
      - kind: other
        ref: "command: grep -n 'GATE_CMD_TIMEOUT_MS' scripts/qualify/gate.mjs → literal at :101, helper default :299, hygiene fallback :362; no process.env/flag read anywhere"
        status: pass
      - kind: other
        ref: "command: grep -n 'timeout: timeoutMs' scripts/qualify/gate.mjs → :304 (the single spawnSync, reached by all four commands via bin:'npm' + cmd.args)"
        status: pass
      - kind: other
        ref: "command: node -e probe (Task 1) → exit 0: constant === 900000, helper + commandHygiene exported, live 150ms-bound child reported timedOut/SIGTERM, hygiene names the timeout"
        status: pass
    human_judgment: false
  - id: D2
    description: "A timeout is recorded honestly on the gate surface (T-168-10): commandHygiene renders `exit <code> (SIGTERM after <ms>ms timeout)` for a timed-out command and the exact pre-168 `exit <code> (<signal>)` otherwise; rows gain additive timedOut/timeoutMs; the allGreen verdict is untouched so a timed-out command (exitCode -1) still ends the run with verdict exit 1, never a hang"
    requirement: REVIEW-04
    verification:
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-04: gate commands carry a bounded timeout and a SIGTERM is recorded as a timeout row"
        status: pass
      - kind: other
        ref: "command: rendered shapes — timed: `exit -1 (SIGTERM after 150ms timeout)`; clean: `exit 0`; plain red: `exit 3` with no timeout marker"
        status: pass
    human_judgment: false
  - id: D3
    description: "REVIEW-04 (pg-contrast) resolved per D-04: HARNESS_TIMEOUT_MS = 240_000 fixed (mirrors lane-runner SLOT_TIMEOUT_MS), runHarness spawns through runBoundedNode (no bare harness spawnSync survives), the stdio artifact keeps its full field set and gains deliberate timedOut, and the not-exercisable row shape is untouched (T-168-09)"
    requirement: REVIEW-04
    verification:
      - kind: other
        ref: "command: grep -c 'spawnSync(process.execPath, [\\'--test\\'' scripts/qualify/pg-contrast.mjs → 0; grep 'runBoundedNode([\\'--test\\', HARNESS]' → 1"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-04: the pg-contrast harness is bounded at the slot timeout and records SIGTERM honestly (asserts the structural pins (c))"
        status: pass
    human_judgment: false
  - id: D4
    description: "contrastRunFields marks a timed-out observed row honestly (T-168-10): timedOut true with a reason naming the bound (240000 ms) and the signal at both kind:'contrast' append sites; a clean outcome carries timedOut:false and no reason with pre-168 exitCode/signal/durationSec values preserved"
    requirement: REVIEW-04
    verification:
      - kind: other
        ref: "command: node -e probe (Task 2) → exit 0: HARNESS_TIMEOUT_MS === 240000, helper exported, timed row marked with reason, clean row unmarked"
        status: pass
      - kind: other
        ref: "command: rendered reason — `harness killed by SIGTERM after 240000ms timeout (HARNESS_TIMEOUT_MS)`; clean row JSON: {exitCode:0,signal:null,timedOut:false,durationSec}"
        status: pass
    human_judgment: false
  - id: D5
    description: "Both bounded-timeout behaviours pinned by named, falsifiable cases in the D-07 suite (D-07): two `REVIEW-04:` TAP ok lines, each finishing in well under two seconds, the pg case failing if HARNESS_TIMEOUT_MS and SLOT_TIMEOUT_MS diverge (proven red by mutation), and no production 15-minute wait anywhere"
    requirement: REVIEW-04
    verification:
      - kind: other
        ref: "command: node --test --test-reporter=tap test/qualify-gate-tools.test.mjs | grep -cE '^ *ok [0-9]+ - REVIEW-04: ' → 2 (ok 65, ok 66)"
        status: pass
      - kind: unit
        ref: "command: node --test test/qualify-gate-tools.test.mjs → 66 tests / 66 pass / 0 fail / 0 skipped (case timings 190ms / 153ms)"
        status: pass
      - kind: other
        ref: "command: mutation runs — GATE_CMD_TIMEOUT_MS 900_000→900_001 turns the gate case `not ok`; HARNESS_TIMEOUT_MS 240_000→240_001 turns the pg case `not ok`; both reverted (tree clean)"
        status: pass
    human_judgment: false

# Metrics
duration: 8min
completed: 2026-12-10
status: complete
---

# Phase 168 Plan 03: REVIEW-04 Bounded Spawns + Honest Timeout Rows Summary

**Both gate-side instruments now bound every hang-capable child by a fixed named constant — the four npm gate commands at 900_000 ms, the Postgres-backed contrast harness at 240_000 ms (mirroring `SLOT_TIMEOUT_MS`) — and a timeout is recorded as an explicit red/timeout row that names the bound, pinned by two mutation-falsifiable `REVIEW-04:` cases in the 66-case D-07 suite.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-10T08:47:29Z
- **Completed:** 2026-12-10T08:55:10Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- **Gate commands bounded (D-04, T-168-08):** `scripts/qualify/gate.mjs` gained `export const GATE_CMD_TIMEOUT_MS = 900_000;` — a fixed module-level literal, deliberately not flag- or env-configurable — and one exported helper `runBoundedCommand({bin='npm', args, cwd, timeoutMs, encoding, maxBuffer})` that performs the `spawnSync` with `timeout: timeoutMs` and normalizes the outcome to `{status, signal, stdout, stderr, durationMs, timedOut, errorCode, hadError, timeoutMs}` (`timedOut` = ETIMEDOUT error code or SIGTERM signal). `runGateCommands` routes all four `npm` children through it: same bin and argv, same raw-output retention and digests, results gain additive `timedOut`/`timeoutMs`, and the exitCode rule is preserved exactly (`status ?? (error ? -1 : null)`, backed by the helper's `hadError` — T-168-11).
- **Timeout visible on the gate receipt (T-168-10):** the inline hygiene `Object.fromEntries(...)` in `main` was extracted into `export function commandHygiene(results)`. Ordinary shape unchanged (`exit <code> (<signal>)`); a timed-out command renders `exit -1 (SIGTERM after 900000ms timeout)` in production — the receipt distinguishes an explicit timeout from an anonymous red. The `allGreen` verdict logic is untouched: a timed-out command is not `exitCode === 0`, so the run ends with exit 1 and a recorded verdict, never a hang.
- **Harness bounded (D-04, T-168-09):** `scripts/qualify/pg-contrast.mjs` gained `export const HARNESS_TIMEOUT_MS = 240_000;` (comment records that it mirrors `SLOT_TIMEOUT_MS` in `lane-runner.mjs`) and `export function runBoundedNode(args, {timeoutMs, cwd, env})` with the same normalization rule. `runHarness` spawns `['--test', HARNESS]` through it — the Postgres-backed child can no longer hang the instrument on a wedged backend; the stdio artifact keeps its full pre-existing field set (kind/run/pair/direction/command/exitCode/signal/stdout/stderr) and gains one deliberate `timedOut` field.
- **Honest contrast rows (T-168-10):** `export function contrastRunFields({status, signal, durationSec}, timeoutMs)` returns `{exitCode, signal, timedOut, durationSec, reason}` and is used at both `kind:'contrast'` append sites. A timed-out run carries `timedOut: true` and the reason `harness killed by SIGTERM after 240000ms timeout (HARNESS_TIMEOUT_MS)`; a clean run carries `timedOut: false` with no reason (JSON.stringify drops it, so clean rows stay byte-compatible apart from the additive marker) and the pre-168 `exitCode = status ?? -1` value. `not-exercisable` rows keep their exact shape — a different honest outcome, never given a timeout marker.
- **D-07 pins (D-07):** two appended sections after REVIEW-03, with named imports added to the existing import block. Case one (`REVIEW-04: gate commands carry a bounded timeout and a SIGTERM is recorded as a timeout row`, 190 ms) asserts the literal, the helper default binding, and `timeout: timeoutMs` in the spawn options; runs the production helper live with a 150 ms bound against a 60 s child and asserts `timedOut/SIGTERM/ETIMEDOUT/status:null` plus wall time ≪ child runtime; asserts the hygiene string names the timeout (`exit -1 (SIGTERM after 150ms timeout)`); asserts an ordinary `process.exit(3)` red is unmarked with the exact pre-168 shape. Case two (`REVIEW-04: the pg-contrast harness is bounded at the slot timeout and records SIGTERM honestly`, 153 ms) asserts the 240_000 literal, parses the module-private `SLOT_TIMEOUT_MS = 240_000` literal out of the lane-runner source and asserts equality (drift guard), pins `runHarness` structurally through `runBoundedNode` with no bare harness spawn surviving, runs the same short-bound live probe, and asserts the timed/clean row markings.
- **Falsifiability proven by mutation:** drifting the gate literal to 900_001 turns the gate case `not ok`; drifting the harness literal to 240_001 turns the pg case `not ok`. Both mutations applied, observed red, reverted — tree clean.
- **Suite:** 66 tests / 66 pass / 0 fail / 0 skipped (baseline 64 + 2 named cases).

## Task Commits

Each task was committed atomically:

1. **Task 1: Bound the gate commands and make a timeout visible (gate.mjs, D-04)** - `029bfe6d` (fix)
2. **Task 2: Bound the pg-contrast harness and mark timed-out rows (pg-contrast.mjs, D-04)** - `eb834aa1` (fix)
3. **Task 3: Pin both bounded-timeout behaviours and honest rows in the D-07 suite** - `202e3f24` (test)

**Plan metadata:** committed atomically with this SUMMARY (docs commit).

## Files Created/Modified

- `scripts/qualify/gate.mjs` — `GATE_CMD_TIMEOUT_MS` constant, `runBoundedCommand` helper, `runGateCommands` routed through it (additive `timedOut`/`timeoutMs`, exitCode semantics byte-preserved), `commandHygiene` extraction used by `main`
- `scripts/qualify/pg-contrast.mjs` — `HARNESS_TIMEOUT_MS` constant, `runBoundedNode` helper, `runHarness` routed through it (stdio artifact + additive `timedOut`; return gains additive `status`), `contrastRunFields` helper, both `kind:'contrast'` append sites rewired
- `test/qualify-gate-tools.test.mjs` — named imports (`GATE_CMD_TIMEOUT_MS`, `commandHygiene`, `runBoundedCommand`, `HARNESS_TIMEOUT_MS`, `contrastRunFields`, `runBoundedNode`) added to the existing import block; two REVIEW-04 sections appended after REVIEW-03 (no other section touched or reordered)

## Decisions Made

- **The bounded helpers echo `timeoutMs` and carry `hadError`.** The plan's hygiene probe reads `timeoutMs` off the helper result, and the gate's exact `status ?? (error ? -1 : null)` exitCode rule needs bare error presence (an error without a code would otherwise normalize wrongly). Both fields are additive and let the receipt name the bound actually applied rather than assuming the default.
- **`contrastRunFields` derives `timedOut` from the SIGTERM signal alone.** It receives only `{status, signal, durationSec}` — spawnSync kills timeout children with SIGTERM (ETIMEDOUT measured alongside on this Node 24.21.0), and the instrument has no other SIGTERM source for the harness child. A spawn failure (status null, signal null) stays unmarked with exitCode -1, exactly as before.
- **Key order inside observed `kind:'contrast'` rows shifts with the spread.** The `contrastRunFields` spread places `timedOut`/`durationSec` where `exitCode`/`signal` used to sit; no test or consumer pins the row's key order (rows are parsed JSON, and the summary/not-exercisable shapes are untouched).

## Deviations from Plan

### Documented (non-auto-fix)

**1. SUMMARY filename follows the orchestrator's canonical naming**
- **Found during:** Close-out
- **Issue:** The plan's `<output>` block names `168-PLAN-03-SUMMARY.md`; the executing instruction (and the canonical naming established in planning commit `21796430`, followed by plans 01/02) requires `168-03-SUMMARY.md` in the phase directory.
- **Resolution:** Wrote `168-03-SUMMARY.md` (this file) per the orchestrator instruction. No content consequence.
- **Committed in:** this docs commit

---

**Total deviations:** 1 documented (naming convention, orchestrator-directed). 0 auto-fixed.
**Impact on plan:** None — the deviation is bookkeeping only.

## Issues Encountered

- None. Both `<verify>` probes passed on first run, the full suite was green at 66/66/0/0 immediately, and both falsifiability mutations behaved exactly as designed.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The D-07 suite is green at **66 tests / 66 pass / 0 fail / 0 skipped** — the recorded baseline for the remaining plan (168-04 REVIEW-05/06) to measure against.
- Both instruments now expose reusable bounded-spawn helpers (`runBoundedCommand`, `runBoundedNode`) and an honest-row primitive (`contrastRunFields`); any future instrument child should route through the same shape rather than a bare `spawnSync`.
- SC-4 carve-out declared (not discovered): `gate.mjs`'s inline `sqlite_version` probe (`node -p`) and `pg-contrast.mjs`'s `git rev-parse HEAD` remain unbounded **by decision** — near-instant, non-negotiable-free local commands; every spawn that can actually hang (npm children, the Postgres-backed harness) is bounded. The ROADMAP's "no unbounded spawns" claim holds for the hang-capable set.
- Known carried items unchanged by design: instruments' own `PHASE_DIR` constants (Phase 170 scope), `test/qualify-runner.test.mjs` (19/22 at HEAD, Phase 170), verify-ledger UTF-16 defect (owner-gated), pre-existing prettier drift in the D-07 file (noted by plan 02; the sections added here follow the same append style).
- Sealed v3.24 evidence untouched: `git status --porcelain .planning/milestones/` empty before and after every commit.

## Verification Log (plan-level `<verification>`)

- Task 1 `node -e` probe → **exit 0** ✓ (constant 900000, helper + `commandHygiene` exported, live SIGTERM at 150 ms, hygiene naming the timeout)
- Task 2 `node -e` probe → **exit 0** ✓ (constant 240000, helper exported, timed-out marking with reason, clean run unmarked)
- `node --test --test-reporter=tap test/qualify-gate-tools.test.mjs | grep -cE '^ *ok [0-9]+ - REVIEW-04: '` → **2** (ok 65, ok 66) ✓
- `node --test test/qualify-gate-tools.test.mjs` → **66 tests / 66 pass / 0 fail / 0 skipped** (≥66 required) ✓
- `grep -n 'timeout' scripts/qualify/gate.mjs scripts/qualify/pg-contrast.mjs` → `timeout: timeoutMs` present in the spawn options of both instruments (gate.mjs:304, pg-contrast.mjs:248) ✓
- `git status --porcelain .planning/milestones/` → **empty** ✓
- Measured short-bound probes: gate case 190 ms, pg-contrast case 153 ms (production bounds never awaited); helper live probe killed at 150 ms returning in ~154 ms against a 60 000 ms child runtime.
- Timeout-string shapes rendered: gate hygiene `exit -1 (SIGTERM after 150ms timeout)` (production bound renders `… after 900000ms timeout`); contrast row reason `harness killed by SIGTERM after 240000ms timeout (HARNESS_TIMEOUT_MS)`.
- Mutation falsifiability: `900_000→900_001` and `240_000→240_001` each turned the corresponding `REVIEW-04:` case `not ok`; both reverted, tree clean.

## Self-Check: PASSED

All claimed artifacts exist on disk (`scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs`, `test/qualify-gate-tools.test.mjs`, this SUMMARY) and all claimed commits exist in history (`029bfe6d` Task 1, `eb834aa1` Task 2, `202e3f24` Task 3). Both named cases are present in the D-07 file (2 matches for `REVIEW-04:` test declarations), and the suite reports 66/66/0/0 at HEAD.

---
*Phase: 168-qualify-instrument-review-fixes*
*Completed: 2026-12-10*
