---
phase: 168-qualify-instrument-review-fixes
plan: 02
subsystem: testing
tags: [lane-runner, redaction-gate, fd-leak, honest-stop, node-test, qualify-instruments]

# Dependency graph
requires:
  - phase: 168-qualify-instrument-review-fixes (plan 01)
    provides: the loadable green D-07 host file (62-case baseline) and the REVIEW-01 section convention
provides:
  - appendRedacted — the single hoisted honest-stop guard every durable lane row goes through (D-02): refusal reported with a lane-runner: prefix and 1 returned, rows already on disk retained, a refused batch never exits 0
  - executeSlot parent-side descriptor closure on child exit and on spawn failure (D-03) — idempotent latch, raw logs intact, no per-slot fd growth
  - named REVIEW-02 / REVIEW-03 regression cases in the D-07 suite (64-case suite, 0 fail / 0 skipped)
affects: [168-03, 168-04, 170 — plans appending REVIEW cases to test/qualify-gate-tools.test.mjs and every consumer of the lane-runner instrument]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 3578        # chars/4 over the realized diff (14313 chars across the two files)
  tasks: 3
  commits: 3          # MEASURED: git rev-list --count dbddfc9f..HEAD (task commits; the SUMMARY docs commit excluded, matching plan 01's convention)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - single hoisted guard helper: exactly one gate call site per module — grep-counted and mutation-falsifiable
    - idempotent close latch (boolean + per-handle try/catch) attached to the exit and error events, guarded so a post-spawn error never closes a live child's logs
    - falsifiability-by-mutation: each named REVIEW case proven red under its targeted regression before commit

key-files:
  created: []
  modified:
    - scripts/qualify/lane-runner.mjs
    - test/qualify-gate-tools.test.mjs

key-decisions:
  - "appendRedacted catches only the redaction gate throw — an appendRows I/O error still propagates; the refusal message keeps the lane-runner: prefix and the D-02 one-call-site property stays greppable (the helper's doc comment spells assertRedacted without parentheses)"
  - "error-event close guarded by child.pid === undefined: an unconditional close would close a LIVE child's handles on a post-spawn kill-failure error — the exact T-168-07 evidence-truncation path the plan's prohibitions forbid; a spawn failure (pid undefined) still closes both handles"
  - "REVIEW-03 asserts growth ≤ 1, never an exact fd count (readdir itself consumes one descriptor), and skips honestly via t.skip on a platform without procfs"

patterns-established:
  - "REVIEW-0x named cases carry the fix ID verbatim and pin their fix falsifiably (mutation-proven red before commit)"
  - "honest-stop contract shape: helper returns 1, caller returns 1 — a refused batch never exits 0 and never appends the offending row"

requirements-completed: [REVIEW-02, REVIEW-03]

coverage:
  - id: D1
    description: "REVIEW-02 resolved per D-02: one hoisted exported appendRedacted helper, all six former unguarded sites plus the load-liveness row converted, honest stop (refusal reported, rows retained, never exit 0), exactly one assertRedacted call site survives"
    requirement: REVIEW-02
    verification:
      - kind: other
        ref: "command: grep -c 'assertRedacted(' scripts/qualify/lane-runner.mjs → 1"
        status: pass
      - kind: other
        ref: "command: grep -c 'appendRedacted(rowsAbs' scripts/qualify/lane-runner.mjs → 8 (≥7: seven call sites + the declaration)"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-02: appendRedacted is the single honest-stop guard — a violation retains rows and never exits 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "REVIEW-03 resolved per D-03: executeSlot closes both parent-side descriptors on exit (and on spawn failure), idempotent latch, raw logs intact, SIGKILL timer and resolve payload unchanged — six sequential slots leave zero descriptors in the slot dir"
    requirement: REVIEW-03
    verification:
      - kind: integration
        ref: "command: live /proc/self/fd probe — six sequential executeSlot runs → leaked=0, descriptor growth 0 (≤1 allowed)"
        status: pass
      - kind: other
        ref: "command: writing-child probe → complete stdout/stderr on disk, resolve field set = code,durationMs,endedWall,signal,startedWall,stderrFile,stdoutFile; SIGKILL probe → signal=SIGKILL at timeoutMs expiry (404ms for 400ms)"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-03: executeSlot closes parent-side descriptors after exit"
        status: pass
    human_judgment: false
  - id: D3
    description: "Both fixes pinned by named, falsifiable cases in the D-07 suite: TAP stream carries ok REVIEW-02 and ok REVIEW-03 (64 tests / 64 pass / 0 fail / 0 skipped), and each case is proven red under its targeted mutation"
    requirement: REVIEW-02
    verification:
      - kind: other
        ref: "command: node --test --test-reporter=tap test/qualify-gate-tools.test.mjs → exactly 2 ok REVIEW-0[23] lines, no # SKIP directive"
        status: pass
      - kind: other
        ref: "command: mutation runs — a second assertRedacted( site turns REVIEW-02 red; a reverted exit-handler close turns REVIEW-03 red (both mutations reverted afterwards, tree clean)"
        status: pass
    human_judgment: false

# Metrics
duration: 7min
completed: 2026-12-10
status: complete
---

# Phase 168 Plan 02: REVIEW-02 Honest-Stop Guard + REVIEW-03 Descriptor Closure Summary

**One hoisted `appendRedacted` honest-stop guard now fronts every durable lane-row append (exactly one `assertRedacted` call site), and `executeSlot` closes its parent-side descriptors on exit — both pinned by mutation-falsifiable REVIEW-02/REVIEW-03 cases in the 64-case D-07 suite.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-10T08:33:47Z
- **Completed:** 2026-12-10T08:41:16Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- **REVIEW-02 resolved (D-02):** `scripts/qualify/lane-runner.mjs` gained one exported `appendRedacted(rowsAbs, row)` helper next to `appendRows` — the single place that asserts then appends. All six formerly unguarded sites in `runLane` (flk-04 session row, both intent rows, the wal-02 / flk-04 / flk-06 outcome rows) plus the load-liveness row now read `if (appendRedacted(rowsAbs, <row>) === 1) return 1;`; the load-liveness bespoke try/catch is deleted. A violation mid-batch now reports the refusal (`lane-runner:` prefix, naming the redaction gate), appends nothing for the offending row, retains the rows already written, and returns 1 — the caller returns 1 (honest stop), never throwing out of the async function and never exiting 0. Row content, append order and the per-row RED/green log lines are unchanged.
- **REVIEW-03 resolved (D-03):** `executeSlot` no longer opens its two handles inline in the `stdio` array. They open into named locals before `spawn`, pass through as `stdio: ['ignore', out, err]`, and close exactly once — from the existing `child.once('exit')` handler (same style as the SIGKILL-timer cleanup, always after the child can no longer write) and from the child's `error` event for spawn failures. The close is idempotent (boolean latch + per-handle try/catch). The resolve payload keeps exactly the same seven fields; `SLOT_TIMEOUT_MS`, the SIGKILL timer, the argv-array validation and the returned paths are untouched.
- **Both fixes pinned (D-07):** `test/qualify-gate-tools.test.mjs` carries two appended sections after REVIEW-01 — `REVIEW-02: appendRedacted is the single honest-stop guard — a violation retains rows and never exits 0` (clean row → 0 + one line on disk; bare-UUID row → 1, prior row retained, raw id never reaches the file, refusal reported not thrown; structural one-behaviour check counting `assertRedacted(` in the module source = 1) and `REVIEW-03: executeSlot closes parent-side descriptors after exit` (six sequential `node -e 0` slots → zero `/proc/self/fd` entries resolving inside the slot dir, count growth ≤ 1, raw-log files retained on disk, honest `t.skip` without procfs). Named imports added to the existing import block.
- **Falsifiability proven by mutation:** reintroducing a second `assertRedacted(` call site turns REVIEW-02 red; reverting the exit-handler close turns REVIEW-03 red. Both mutations were applied, observed red, and reverted (tree clean).
- **Suite:** 64 tests / 64 pass / 0 fail / 0 skipped (baseline 62 + 2 named cases).

## Task Commits

Each task was committed atomically:

1. **Task 1: Hoist `appendRedacted` and route all six assert sites through it (D-02)** - `9f87d95a` (fix)
2. **Task 2: Close `executeSlot`'s parent-side descriptors on exit (D-03)** - `b7dd90af` (fix)
3. **Task 3: Pin both behaviours with named `REVIEW-02` / `REVIEW-03` cases** - `ee08d3a3` (test)

**Plan metadata:** committed atomically with this SUMMARY (docs commit).

## Files Created/Modified

- `scripts/qualify/lane-runner.mjs` — exported `appendRedacted` helper (doc comment keeps the one-call-site property greppable); seven converted call sites (`if (appendRedacted(rowsAbs, X) === 1) return 1;`); `executeSlot` descriptor lifecycle (named locals, idempotent latch, exit + error cleanup)
- `test/qualify-gate-tools.test.mjs` — named import of `appendRedacted`/`executeSlot` in the existing import block; REVIEW-02 and REVIEW-03 sections appended after REVIEW-01 (no other section touched or reordered)

## Decisions Made

- **The error-event close is guarded by `child.pid === undefined`.** The plan asks for "the same cleanup on the child's `error` event so a spawn failure cannot leak either handle" while also forbidding (prohibitions + T-168-07 mitigate) closing before the child exits. An unconditional close would truncate a live child's raw logs on a post-spawn `error` (Node emits `error` on a failed `kill()` while the child is still writing). The guard satisfies both sentences exactly: a spawn failure (pid undefined) closes; a post-spawn error leaves the handles open for the `exit` handler to close.
- **`appendRedacted` catches only the redaction-gate throw.** The try/catch wraps the gate, not the append — an `appendRows` I/O failure still surfaces (it was never guarded before and is a different failure class from the honest-stop refusal). This keeps the helper's contract exactly the one the plan specifies.
- **The refusal message is generic (not per-row).** The load-liveness site's old bespoke message ("load-liveness row refused…") was folded into the one D-02 behaviour per the plan; the `lane-runner:` prefix and the redaction-gate reason survive in the message, and no assertion relied on the old wording.

## Deviations from Plan

### Documented (non-auto-fix)

**1. SUMMARY filename follows the orchestrator's canonical naming**
- **Found during:** Close-out
- **Issue:** The plan's `<output>` block names `168-PLAN-02-SUMMARY.md`; the executing instruction (and the canonical file naming established by planning commit `21796430`) requires `168-02-SUMMARY.md` in the phase directory.
- **Resolution:** Wrote `168-02-SUMMARY.md` (this file) per the orchestrator instruction. No content consequence.
- **Committed in:** this docs commit

---

**Total deviations:** 1 documented (naming convention, orchestrator-directed). 0 auto-fixed.
**Impact on plan:** None — the deviation is bookkeeping only.

## Issues Encountered

- The first `replaceAll` conversion of the three outcome-row sites matched 2 of 3: the flk-06 outcome site sits at runLane's fall-through indentation (4 spaces) versus the 6 spaces inside the two lane `if` blocks. Caught by the plan's own grep gate (count 2 ≠ 1), fixed with an exact-match edit, re-verified to 1/8. No semantic consequence.
- Out-of-scope observation, deliberately not fixed (scope boundary + D-08): `test/qualify-gate-tools.test.mjs` already failed `prettier --check` at HEAD (plan 01's CR-01 and REVIEW-01 sections carry multi-line formatting prettier would collapse, printWidth 160). The sections added by this plan are prettier-clean; `scripts/qualify/lane-runner.mjs` passes `--check` fully. Left untouched — later waves appending to this file may collapse them if the owner wants format-green.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The D-07 suite is green at **64 tests / 64 pass / 0 fail / 0 skipped** — the recorded baseline for the remaining plans (168-03 REVIEW-04, 168-04 REVIEW-05/06) to measure against.
- `appendRedacted` is exported and reusable: later plans touching lane-runner surfaces inherit the one-guard contract; the structural one-call-site assertion (REVIEW-02 §c) will fail loudly if a future edit reintroduces a bespoke `assertRedacted(` site.
- `executeSlot`'s descriptor contract is proven live (`/proc/self/fd` growth 0 across six slots); the 20-slot lanes no longer accumulate handles.
- Known carried items unchanged by design: instruments' own `PHASE_DIR` constants (Phase 170 scope), `test/qualify-runner.test.mjs` (19/22 at HEAD, Phase 170), verify-ledger UTF-16 defect (owner-gated), pre-existing prettier drift in the D-07 file (noted above).
- Sealed v3.24 evidence untouched: `git status --porcelain .planning/milestones/` empty before and after every commit.

## Verification Log (plan-level `<verification>`)

- `grep -c 'assertRedacted(' scripts/qualify/lane-runner.mjs` → **1** ✓
- `grep -c 'appendRedacted(rowsAbs' scripts/qualify/lane-runner.mjs` → **8** (≥7 required) ✓
- Six sequential `executeSlot` runs (plan's live probe) → **leaked=0, descriptor growth 0** ✓
- `node --test test/qualify-gate-tools.test.mjs` → **64 tests / 64 pass / 0 fail / 0 skipped** (≥64 required) ✓
- TAP stream carries `ok 63 - REVIEW-02: …` and `ok 64 - REVIEW-03: …`, no `# SKIP` directive on either ✓
- `git status --porcelain .planning/milestones/` → empty ✓

## Self-Check: PASSED

All claimed artifacts exist on disk (`scripts/qualify/lane-runner.mjs`, `test/qualify-gate-tools.test.mjs`, this SUMMARY) and all claimed commits exist in history (`9f87d95a` Task 1, `b7dd90af` Task 2, `ee08d3a3` Task 3). Both named cases are present in the D-07 file (2 matches for `REVIEW-02: appendRedacted` / `REVIEW-03: executeSlot` test declarations).

---
*Phase: 168-qualify-instrument-review-fixes*
*Completed: 2026-12-10*
