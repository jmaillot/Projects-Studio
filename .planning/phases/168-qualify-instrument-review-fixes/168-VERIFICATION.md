---
phase: 168-qualify-instrument-review-fixes
verified: 2026-12-10T10:40:00Z
status: gaps_found
score: 5/6 must-haves verified
covered_files:
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW-DISPOSITION.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
  - scripts/qualify/audit-sc1.mjs
  - scripts/qualify/gate.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/proof-gate.mjs
  - test/qualify-gate-tools.test.mjs
covered_digest: "v2:sha256:3be5c9ebb4b7786e9a9ef82c176f8e584b4a01aaa27a8c6b02e3ecb1d498ef03"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: none
  previous_score: 0/0
  gaps_closed: []
  gaps_remaining: []
  regressions: []
gaps:
  - truth: "SC-4 (REVIEW-04): gate.mjs and pg-contrast.mjs spawned commands carry bounded timeouts, and a SIGTERM result is recorded as an honest red/timeout row (the run ends with a verdict, not a hang); test cases cover both the bounded-timeout behavior and the honest-row recording"
    status: failed
    reason: >-
      The bounded-timeout half is delivered (GATE_CMD_TIMEOUT_MS=900_000, HARNESS_TIMEOUT_MS=240_000 both passed to
      spawnSync), but the "SIGTERM result is recorded as an honest red/timeout row — the run ends with a verdict, not a
      hang" half is contradicted by three reproduced defects (168-REVIEW.md CR-01, MAJ-02, MAJ-03). (1) CR-01: a child
      that catches SIGTERM and later exits 0 yields {status:0, signal:null, timedOut:true}; gate.mjs computes
      exitCode = status ?? ... = 0 and allGreen = every(exitCode===0) = true, so the gate records/exits GREEN for a
      timed-out command — a false green, directly violating the plan-03 prohibition "MUST NOT record a timed-out command
      as green". (2) MAJ-03: runHarness drops the helper's timedOut and contrastRunFields re-derives it from
      signal==='SIGTERM' only, so an ETIMEDOUT-but-exited-0 harness is written as {exitCode:0, timedOut:false} — a clean
      row, indistinguishable from a real pass. (3) MAJ-02: the bound is SIGTERM-only with no SIGKILL escalation — a
      SIGTERM-ignoring child overran a 300 ms bound by 4038 ms, so a never-exiting child would hang (the "not a hang"
      claim is false). The REVIEW-04 test cases exercise only a compliant setTimeout child that dies on SIGTERM, not the
      SIGTERM-catching path where the false green lives.
    artifacts:
      - path: scripts/qualify/gate.mjs
        issue: "runGateCommands computes exitCode = r.status ?? (r.hadError ? -1 : null) and main computes allGreen = results.every(r => r.exitCode === 0); neither checks r.timedOut, so a timed-out child that exits 0 is green."
      - path: scripts/qualify/pg-contrast.mjs
        issue: "runHarness return omits the helper's timedOut (returns exitCode/signal/status/...); contrastRunFields computes `const timedOut = signal === 'SIGTERM'`, so an ETIMEDOUT-but-exited-0 harness is written as a clean row."
      - path: test/qualify-gate-tools.test.mjs
        issue: "The two REVIEW-04 cases probe a compliant `node -e 'setTimeout(()=>{},60000)'` child only; neither asserts the SIGTERM-catching-that-exits-0 case, so the false-green and clean-row defects are uncovered."
    missing:
      - "gate.mjs: exitCode = r.timedOut ? -1 : (r.status ?? (r.hadError ? -1 : null)) and allGreen must require !r.timedOut"
      - "pg-contrast.mjs: runHarness must return child.timedOut and contrastRunFields must accept it (timedOut = Boolean(timedOut) || signal === 'SIGTERM'), forcing exitCode -1 when timed out"
      - "A hard bound (SIGKILL escalation / process-group kill as executeSlot uses) OR an explicit documented SIGTERM-only limitation with timedOut treated as authoritative in the verdict"
      - "A REVIEW-04 test case that exercises a SIGTERM-ignoring child and asserts the run is recorded red / never green"
  - truth: "Phase goal 'no unhandled rejections' / REVIEW-03 error-path completeness: executeSlot settles for every terminal outcome, including a spawn failure"
    status: partial
    reason: >-
      SC-3's narrow claim (parent-side descriptors closed, no per-slot growth) is met and proven live; however the
      phase's own executeSlot error handler closes descriptors but never resolves the promise when child.pid is
      undefined, so a spawn failure (ENOENT) leaves the caller awaiting forever (168-REVIEW.md MAJ-01). Reproduced:
      `executeSlot({argv:['definitely-not-a-real-binary-xyz','--x'], timeoutMs:500})` did not settle within 2500 ms.
      This is a hang in the exact error path the phase added a handler for; it contradicts the phase goal's "no
      unhandled rejections / honest behaviour" intent though it is not a descriptor leak and is latent (pre-existing).
    artifacts:
      - path: scripts/qualify/lane-runner.mjs
        issue: "child.once('error', ...) closes handles when child.pid === undefined but never clearTimeout(timer)+resolve(...); Node emits 'error'/'close' (not 'exit') on spawn failure, so the exit handler that owns resolve() never runs."
    missing:
      - "In the pid===undefined branch: clearTimeout(timer), closeHandles(), and resolve() an honest error-shaped result carrying a spawnError field so the caller can write a red row instead of hanging"
advisory: []
human_verification: []
---

# Phase 168: Qualify-Instrument Review Fixes Verification Report

**Phase Goal:** The qualify instruments behave honestly and consistently at their flagged seams — no dead knobs, no unhandled rejections, no descriptor leaks, no unbounded spawns, single-source witness vocabulary, fail-fast argument parsing.
**Verified:** 2026-12-10T10:40:00Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | SC-1 / REVIEW-01: proof-gate CLI no longer accepts `--require-no-retries` (exit 2, "unknown argument"), usage/`--help` omit the token, and the structural retry-marker refusal still fires (exit 1, `replaced marker present`); pinned by a test case | ✓ VERIFIED | CLI: `--lane flk-04 --require-no-retries` → exit 2 `unknown argument "--require-no-retries"`; `--help` grep count 0; same fixture without the flag → exit 1 `replaced marker present`; `grep -c 'require-no-retries\|noRetries' scripts/qualify/proof-gate.mjs` = 0; TAP `ok REVIEW-01` green. |
| 2   | SC-2 / REVIEW-02: a redaction violation mid-batch produces the honest-stop path (refusal reported, offending row not appended, prior rows retained, returns 1 → process exit 1), one hoisted guard, exactly one `assertRedacted(` site; demonstrated by a test case | ✓ VERIFIED | `appendRedacted` is the sole guard (`assertRedacted(` count = 1); 7 call sites `if (appendRedacted(rowsAbs, …) === 1) return 1;`; `runLane` return 1 propagates to `process.exitCode` via `main`; REVIEW-02 case asserts clean→0, poison→1, prior row retained, raw id absent, refusal `lane-runner:`-prefixed (TAP green, behavior exercised). |
| 3   | SC-3 / REVIEW-03: `executeSlot` closes parent-side stdout/stderr fds — no per-slot descriptor growth; a test case proves the closure | ✓ VERIFIED | Live `/proc/self/fd` probe over six sequential slots: leaked into slot dir = 0, count 22→22 (growth 0); REVIEW-03 case green (close after exit, raw logs retained). |
| 4   | SC-4 / REVIEW-04: bounded timeouts on both gate + pg-contrast children, and a SIGTERM result recorded as an honest red/timeout row (verdict, never a hang); test cases cover both | ✗ FAILED | Constants + `timeout:` present, but CR-01 (gate false green), MAJ-03 (clean row for a timed-out harness), MAJ-02 (SIGTERM-only bound, 4038 ms over a 300 ms bound) all reproduced. See Gaps Summary. |
| 5   | SC-5a / REVIEW-05: `evaluateCausality` returns the registry `witness`, and the report renders the witness once (cause not printed in the witness slot) | ✓ VERIFIED | Probe: `laneRow.causality.witness === LANES['wal-02'].causality.witness` true; witness occurs exactly once in `laneMdSection`; `d89-01` reports `witness: null` and no causality line; TAP `ok REVIEW-05` green. |
| 6   | SC-5b / REVIEW-06: `parseArgs` rejects values starting with `--` with a clear message on all three value flags | ✓ VERIFIED | CLI: `--candidate --out …` → exit 2 `--candidate requires a value`; trailing bare `--candidate` → exit 2; `--out --all …` → exit 2 `--out requires a value`; TAP `ok REVIEW-06` green. |

**Score:** 5/6 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `scripts/qualify/proof-gate.mjs` | no `require-no-retries` / `noRetries` token anywhere; structural retry-marker loop intact | ✓ VERIFIED | grep counts 0; RETRY_MARKERS loop present and unconditional; refusal reproduced. |
| `scripts/qualify/lane-runner.mjs` | exported `appendRedacted` used at all sites; `executeSlot` closes handles on exit + spawn error | ⚠️ PARTIAL | Guard fully wired (7 sites, 1 assert site); fd closure proven; but `error`-event path closes without settling the promise on spawn failure (MAJ-01). |
| `scripts/qualify/gate.mjs` | `GATE_CMD_TIMEOUT_MS`, `runBoundedCommand`, `commandHygiene`; timeout never green | ✗ STUB (honesty half) | Helpers exist and are wired, but `allGreen`/`exitCode` do not exclude `timedOut`, so a timed-out child that exits 0 is recorded green (CR-01). |
| `scripts/qualify/pg-contrast.mjs` | `HARNESS_TIMEOUT_MS`, `runBoundedNode`, `runHarness` bounded, `contrastRunFields` marks timeouts | ⚠️ PARTIAL | Bounded and wired at both contrast sites, but `runHarness` drops `timedOut` and `contrastRunFields` uses `signal === 'SIGTERM'` only → ETIMEDOUT-exited-0 written clean (MAJ-03). |
| `scripts/qualify/audit-sc1.mjs` | `witness` on every `evaluateCausality` return; exported `laneMdSection`; `parseArgs` fail-fast | ✓ VERIFIED | witness on both return paths; `laneMdSection` exported and wired into `renderMd`; all three value flags refuse `--`-prefixed values. |
| `test/qualify-gate-tools.test.mjs` | 7 `REVIEW-0x:` cases; suite green | ✓ VERIFIED (with coverage gap) | 68/68 pass, 0 fail, 0 skip; all 7 named cases present. REVIEW-04 cases do not exercise the SIGTERM-catching child (noted in gap). |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `--require-no-retries` argv | parseArgs rejection | BOOL_FLAGS / unknown-argument branch | ✓ WIRED | exit 2, no bars map references remain. |
| `appendRedacted` | `assertRedacted` (retire.mjs) | single call site | ✓ WIRED | count = 1; 7 conversion sites. |
| `appendRedacted` result | `runLane` exit code | `if (…===1) return 1` × 7 → `main` → `process.exitCode` | ✓ WIRED | exit 1 honest stop reaches process exit. |
| `executeSlot` stdio handles | `child.once('exit')` close | named locals + latch | ✓ WIRED | proven live (0 leak). |
| `GATE_CMD_TIMEOUT_MS` | `runGateCommands` verdict | `runBoundedCommand` → `exitCode`/`allGreen` | ✗ BROKEN | timeout not excluded from green (CR-01). |
| `HARNESS_TIMEOUT_MS` | contrast row timedOut | `runBoundedNode` → `runHarness` → `contrastRunFields` | ✗ BROKEN | `timedOut` dropped / re-derived from signal only (MAJ-03). |
| registry `witness` | `laneMdSection` render | `evaluateCausality` → lane row → render | ✓ WIRED | witness once; null for d89-01. |
| `parseArgs` value flags | CLI exit 2 | `{value:null,error}` → `main` | ✓ WIRED | three malformed shapes refused. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| gate receipt hygiene | `timedOut` / `exitCode` | `runBoundedCommand` (spawnSync) | Yes, but verdict collapses to green on timeout | ⚠️ STATIC (verdict) |
| contrast row `timedOut` | `timedOut` | `contrastRunFields({status,signal})` (helper result dropped) | No — helper `timedOut` not consumed | ✗ DISCONNECTED |
| lane row `causality.witness` | `witness` | `LANES[*].causality.witness` | Yes | ✓ FLOWING |
| proof-gate refusal | retry-marker loop | evidence file bytes | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Proof-gate rejects the removed flag | `node scripts/qualify/proof-gate.mjs --lane flk-04 --require-no-retries --file …` | exit 2, `unknown argument` | ✓ PASS |
| Structural retry refusal survives | `node scripts/qualify/proof-gate.mjs --lane flk-04 --file retry-marker.jsonl` | exit 1, `replaced marker present` | ✓ PASS |
| audit-sc1 fail-fast parser | `node scripts/qualify/audit-sc1.mjs --all --candidate --out … --evidence …` | exit 2, `--candidate requires a value` | ✓ PASS |
| Witness rendered once | `node -e` laneMdSection probe | 1 occurrence, matches registry | ✓ PASS |
| fd closure over 6 slots | `node -e` /proc/self/fd probe | leaked 0, growth 0 | ✓ PASS |
| Gate false-green (CR-01) | `runBoundedCommand` w/ SIGTERM-catching child, 200 ms bound | `{status:0,signal:null,timedOut:true}` → exitCode 0, allGreen true | ✗ FAIL (defect reproduced) |
| Hard bound (MAJ-02) | SIGTERM-ignoring 4 s child, 300 ms bound | elapsed 4038 ms | ✗ FAIL (bound advisory) |
| Contrast clean-row (MAJ-03) | `contrastRunFields({status:0,signal:null})` | `{exitCode:0,timedOut:false}` | ✗ FAIL (clean row) |
| Spawn-failure settle (MAJ-01) | `executeSlot` ENOENT, 500 ms | not settled within 2500 ms | ✗ FAIL (hang) |

### Full Suite

`node --test test/qualify-gate-tools.test.mjs` → **68 tests / 68 pass / 0 fail / 0 skipped** (all seven `REVIEW-0x:` cases green). The suite is green yet does not falsify CR-01/MAJ-03 because its REVIEW-04 children are SIGTERM-compliant.

### Probe Execution

No `scripts/*/tests/probe-*.sh` declared or present for this phase; SKIPPED (not a migration/probe phase).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| REVIEW-01 | 168-01 | Remove/document the `bars.noRetries` dead knob | ✓ SATISFIED | Flag gone end-to-end; refusal structural; pinned. |
| REVIEW-02 | 168-02 | Guard `runLane` redaction asserts → honest stop | ✓ SATISFIED | One guard, retained rows, exit 1; pinned. |
| REVIEW-03 | 168-02 | `executeSlot` closes parent-side fds | ✓ SATISFIED | Live fd probe 0 growth; pinned. (MAJ-01 hang is adjacent, reported separately.) |
| REVIEW-04 | 168-03 | Bounded timeouts + honest timeout row (never hang) | ✗ BLOCKED | Bounds present; honest-red-row contradicted (CR-01/MAJ-03) and bound not hard (MAJ-02). |
| REVIEW-05 | 168-04 | `evaluateCausality` returns + renders `witness` once | ✓ SATISFIED | witness threaded, once-rendered, null audit-only; pinned. |
| REVIEW-06 | 168-04 | `parseArgs` rejects `--`-prefixed values | ✓ SATISFIED | All three flags exit 2 with clear message; pinned. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| scripts/qualify/gate.mjs | ~572 | `allGreen = every(exitCode === 0)` with no `!timedOut` guard | 🛑 Blocker | False green on a timed-out command (CR-01), violates the plan-03 prohibition. |
| scripts/qualify/pg-contrast.mjs | 306-309, 338 | `timedOut` dropped and re-derived from `signal === 'SIGTERM'` | 🛑 Blocker | Timed-out harness written as a clean row (MAJ-03). |
| scripts/qualify/lane-runner.mjs | 345-350 | `error` handler closes but never resolves | ⚠️ Warning | Caller hangs on spawn failure (MAJ-01). |
| test/qualify-gate-tools.test.mjs | 1205-1323 | REVIEW-04 pins a SIGTERM-compliant child only | ⚠️ Warning | The false-green edge is untested (IN-08 brittle-pin family). |

Debt-marker gate: no `TBD`/`FIXME`/`XXX` in any changed file (grep clean).

### Deferred Items

None. Phase 170 (Integrated Qualification Gate Closure) does not re-open the REVIEW-04 honest-row behavior; the disclosed review findings (CR-01, MAJ-01..03) remain `open` in 168-REVIEW-DISPOSITION.md and are not scheduled to a later roadmap phase.

### Advisory (New Scope, Unevidenced)

None. All findings are deterministic and reproduced against the shipped helpers.

### Human Verification Required

None. Every truth resolved deterministically (VERIFIED or FAILED by code/probe/CLI).

### Gaps Summary

Five of six success criteria are genuinely met and pinned by named, green test cases: the dead `--require-no-retries` knob is gone with the structural refusal intact (SC-1); a single hoisted `appendRedacted` guard produces the honest-stop path with retained rows and a real exit 1 (SC-2); `executeSlot` closes its parent-side descriptors with zero per-slot growth (SC-3); the registry `witness` rides every `evaluateCausality` return and renders exactly once (SC-5a); and `parseArgs` fails fast on `--`-prefixed values across all three flags (SC-5b).

SC-4 does **not** hold. The bounded-timeout half landed (named fixed constants 900_000 / 240_000 passed to `spawnSync`), but the "SIGTERM result is recorded as an honest red/timeout row — the run ends with a verdict, not a hang" half is contradicted by the phase's own open code review, and I reproduced every one of those findings against the shipped helpers:

- **CR-01 (false green):** a child that catches SIGTERM and later exits 0 gives `{status:0, timedOut:true}`; `exitCode` becomes 0 and `allGreen` becomes true, so `gate.mjs` records and exits **green** for a timed-out command — the precise defect the phase set out to remove, and a direct violation of plan 03's prohibition "MUST NOT record a timed-out command as green".
- **MAJ-03 (clean row):** `runHarness` drops the helper's `timedOut` and `contrastRunFields` re-derives it from `signal === 'SIGTERM'` alone, so an ETIMEDOUT-but-exited-0 harness is written `{exitCode:0, timedOut:false}` — indistinguishable from a real pass (violates T-168-10).
- **MAJ-02 (bound is advisory):** the timeout is SIGTERM-only with no SIGKILL escalation; a SIGTERM-ignoring child overran a 300 ms bound by 4038 ms, so a never-exiting child would still hang — the "not a hang" claim is false.

The REVIEW-04 test cases are green only because they use a SIGTERM-compliant `setTimeout` child; they never exercise the SIGTERM-catching edge where the false green lives. A must-have truth is therefore FAILED and REVIEW-04 is BLOCKED.

Separately, MAJ-01 is a warning-level gap against the phase goal's "no unhandled rejections" intent: `executeSlot`'s new `error` handler closes descriptors but never settles the promise on a spawn failure (ENOENT), so the caller awaits forever (reproduced: not settled in 2500 ms). SC-3's narrow descriptor-closure claim still holds, but the error path the phase touched is not honest.

---

_Verified: 2026-12-10T10:40:00Z_
_Verifier: the agent (gsd-verifier)_