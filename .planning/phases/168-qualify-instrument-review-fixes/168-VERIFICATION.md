---
phase: 168-qualify-instrument-review-fixes
verified: 2026-12-10T10:15:59Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-05-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-05-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW-DISPOSITION.md
  - scripts/qualify/gate.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/proof-gate.mjs
  - scripts/qualify/audit-sc1.mjs
  - test/qualify-gate-tools.test.mjs
covered_digest: "v4:sha256:252842a55e7dfb2cf6d2080d7026198964801755d25532a688bfdf51f6defd2b"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 5/6
  gaps_closed:
    - "SC-4 / REVIEW-04: a timed-out gate command or harness run can no longer be recorded green, and the bound is hard — CR-01 (false green on {status:0,timedOut:true}), MAJ-03 (clean row for an ETIMEDOUT-but-exited-0 harness) and MAJ-02 (SIGTERM-only advisory bound) all reproduced CLOSED against the shipped helpers."
    - "MAJ-01 / REVIEW-03 error-path completeness: executeSlot now settles an error-shaped result carrying spawnError on a spawn failure (ENOENT) instead of leaving the caller awaiting forever — reproduced settled in 3 ms vs the prior never-settled 2500 ms window."
  gaps_remaining: []
  regressions: []
advisory: []
human_verification: []
---

# Phase 168: Qualify-Instrument Review Fixes Verification Report

**Phase Goal:** The qualify instruments behave honestly and consistently at their flagged seams — no dead knobs, no unhandled rejections, no descriptor leaks, no unbounded spawns, single-source witness vocabulary, fail-fast argument parsing.
**Verified:** 2026-12-10T10:15:59Z
**Status:** passed
**Re-verification:** Yes — after gap closure plan 168-05 (commits 15582688, b9d2d3ec, 7e429cd2)

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | SC-1 / REVIEW-01: proof-gate CLI no longer accepts `--require-no-retries` (exit 2, "unknown argument"), usage/`--help` omit the token, and the structural retry-marker refusal still fires (exit 1, `replaced marker present`); pinned by a test case | ✓ VERIFIED | `--lane flk-04 --require-no-retries --file test/fixtures/qualify/retry-marker.jsonl` → exit 2 `proof-gate: unknown argument "--require-no-retries"`; `--help \| grep -c require-no-retries` = 0; the same fixture without the flag → exit 1 with `163-flk04-proof-s7-fixture-retry: replaced marker present — a replaced or retried slot rewrites history`; `grep -c 'require-no-retries\|noRetries' scripts/qualify/proof-gate.mjs` = 0; RETRY_MARKERS loop unconditional at proof-gate.mjs:332; TAP `ok REVIEW-01` green. |
| 2   | SC-2 / REVIEW-02: a redaction violation mid-batch produces the honest-stop path (refusal reported, offending row not appended, prior rows retained, returns 1), one hoisted guard, exactly one `assertRedacted(` site | ✓ VERIFIED | Independent probe: clean row → rc 0 (1 line on disk); UUID-bearing row → rc 1, still 1 line, raw id absent, refusal `lane-runner: row refused by the redaction gate: redaction violation: … — nothing appended, honest stop`. `grep -c 'assertRedacted(' scripts/qualify/lane-runner.mjs` = 1; `appendRedacted(` = 8 (1 definition + 7 call sites); `runLane` propagates via `process.exitCode`; TAP `ok REVIEW-02` green. |
| 3   | SC-3 / REVIEW-03: `executeSlot` closes parent-side stdout/stderr fds — no per-slot descriptor growth — and the raw logs survive the close | ✓ VERIFIED | Live `/proc/self/fd` probe over six sequential slots: 22 → 22, growth 0; slot stdout content `"ok\n"` readable after resolve; multi-line stdout/stderr preserved verbatim (`"line1\nline2\n"` / `"err1\n"`); timeout path settles at 302 ms with `signal: SIGKILL`. TAP `ok REVIEW-03` (descriptor case) green. Single-settle latch change did not regress closure. |
| 4   | SC-4 / REVIEW-04: bounded timeouts on both gate + pg-contrast children, a timed-out result recorded as an honest red/timeout (verdict, never a hang — even when the child catches the kill signal and exits 0), and a HARD bound | ✓ VERIFIED | (a) CR-01 closed: `runBoundedCommand` with a SIGTERM-catching child that exits 0 (200 ms bound, injected `killSignal:'SIGTERM'`) → `{status:0, signal:null, timedOut:true}`, `gateExitCode` = **-1**, `gateAllGreen([{exitCode:-1,timedOut:true}])` = **false**; the old rule would have yielded 0/true (defect reproduced for contrast). (b) MAJ-03 closed: `contrastRunFields({status:0, signal:null, durationSec:1.2, timedOut:true})` → `{exitCode:-1, timedOut:true, reason:"harness killed by SIGKILL after 240000ms timeout (HARNESS_TIMEOUT_MS)"}`; the same row fed from the live helper result (which now carries `timedOut` + `errorCode: ETIMEDOUT`) is identical. (c) MAJ-02 closed: SIGTERM-ignoring child at a 200 ms bound (production default) → `signal: 'SIGKILL'`, `status: null`, `durationMs: 203` (gate) / `203` (harness) vs the prior 4038 ms overrun of a 300 ms bound. (d) Clean run untouched: `{exitCode:0, signal:null, timedOut:false, durationSec}` with **no** `reason` key. (e) Production wiring pinned: `gate.mjs:362 exitCode: gateExitCode(r)` and `gate.mjs:599 const allGreen = gateAllGreen(results)` (then `return allGreen ? 0 : 1`). (f) Suite carries the new cases `ok REVIEW-04: a timed-out gate command is never green` and `ok REVIEW-04: the pg-contrast harness threads the helper's timedOut and a timed-out row is never clean`, both green. |
| 5   | SC-5a / REVIEW-05: `evaluateCausality` returns the registry `witness`, and the report renders the witness once (cause not printed in the witness slot) | ✓ VERIFIED | Independent probe over every non-audit lane: `row.causality.witness === LANES[lane].causality.witness` true for wal-02, flk-04, flk-06; witness text occurs exactly once in `laneMdSection(wal-02)`; the `red→green causality:` line ends `witness: operands.held.afterTxEnd===1 with operands.fresh===1 on every proof row` and never prints the cause in that slot; `d89-01` → `witness: null`, no causality line, `audit-only` mark retained. TAP `ok REVIEW-05` green. |
| 6   | SC-5b / REVIEW-06: `parseArgs` rejects values starting with `--` with a clear message on all three value flags | ✓ VERIFIED | CLI: `--candidate --out …` → exit 2 `audit-sc1: --candidate requires a value`; trailing bare `--candidate` → exit 2 same message; `--out --all …` → exit 2 `audit-sc1: --out requires a value`. TAP `ok REVIEW-06` green. |

**Score:** 6/6 truths verified (0 present-but-behavior-unverified)

### Deferred Items

None. The gap-closure round closed both recorded gaps in-phase; nothing was pushed to a later roadmap phase.

### Advisory (New Scope, Unevidenced)

None. Every finding resolved deterministically from code, live probes, or the named test suite.

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `scripts/qualify/gate.mjs` | exported `gateExitCode`/`gateAllGreen`; `killSignal: 'SIGKILL'` default in `runBoundedCommand`; `runGateCommands` and `main` routed through the helpers; timeout never green | ✓ VERIFIED | `gateExitCode` (333-336) forces -1 on `timedOut`; `gateAllGreen` (338-340) requires `timedOut !== true && exitCode === 0`; `killSignal = 'SIGKILL'` (309) passed at 312; `exitCode: gateExitCode(r)` (362); `allGreen = gateAllGreen(results)` (599) + `return allGreen ? 0 : 1` (604). Live probes reproduce the honest verdict. |
| `scripts/qualify/pg-contrast.mjs` | `killSignal: 'SIGKILL'` default in `runBoundedNode`; `runHarness` returns the helper's `timedOut`; `contrastRunFields` accepts `timedOut` and forces `exitCode: -1` + `reason` | ✓ VERIFIED | `killSignal = 'SIGKILL'` (248/256); `timedOut` normalization incl. SIGKILL (264); `runHarness` returns `timedOut: child.timedOut`, `timeoutMs`, and `exitCode: child.timedOut ? -1 : (child.status ?? -1)` (315-319); `contrastRunFields` derives `isTimedOut` from the caller flag OR signal backstop and forces `exitCode: -1` + `reason` (355-359); both `kind:'contrast'` spread sites pass `timedOut: result.timedOut` (439, 483). |
| `scripts/qualify/lane-runner.mjs` | single-settle latch; `error` branch on `pid === undefined` closes both handles **and** resolves with `spawnError`; pid-bearing post-spawn errors still close only on `exit` | ✓ VERIFIED | `settled` latch + `settle(payload)` clears the timer and resolves once (334-340); `exit` routed through `settle` (342-353); `error` branch: `if (child.pid === undefined) { closeHandles(); settle({… spawnError: err?.code ?? … }); }` (354-378); no settle/close on the pid-bearing path. Live ENOENT probe settled in 3 ms. |
| `scripts/qualify/proof-gate.mjs` | no `require-no-retries` / `noRetries` token; structural retry-marker loop intact | ✓ VERIFIED | grep counts 0; RETRY_MARKERS loop present and unconditional; refusal reproduced (exit 1). |
| `scripts/qualify/audit-sc1.mjs` | `witness` on every `evaluateCausality` return; exported `laneMdSection`; `parseArgs` fail-fast | ✓ VERIFIED | witness threaded on both return paths; render emits it once; three value flags refuse `--`-prefixed values. |
| `test/qualify-gate-tools.test.mjs` | 10 `REVIEW-0x:` cases (7 original + 3 gap-closure); suite green at ≥71; no existing case weakened | ✓ VERIFIED | 71/71 pass, 0 fail, 0 skipped. `git diff 4899015d..HEAD` on the file removes only the import line's helper list and the three enumerated `SIGTERM`→`SIGKILL` signal/reason assertions plus comments — no assertion deleted without an equivalent replacement. |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `--require-no-retries` argv | parseArgs rejection | unknown-argument branch | ✓ WIRED | exit 2, message names the token; no bars-map reference survives. |
| `appendRedacted` | `assertRedacted` (retire.mjs) | single call site | ✓ WIRED | count = 1; 7 conversion sites; probe: rc 1, rows retained. |
| `appendRedacted` result | `runLane` exit code | `if (…===1) return 1` × 7 → `main` → `process.exitCode` | ✓ WIRED | exit 1 honest stop reaches process exit. |
| `executeSlot` stdio handles | `child.once('exit')` close | named locals + idempotent latch | ✓ WIRED | live probe: 0 fd growth over 6 slots. |
| `executeSlot` `error` handler | caller's awaited promise | `settle(spawnError payload)` when `pid === undefined` | ✓ WIRED | ENOENT settles in 3 ms with `spawnError: 'ENOENT'`; `runLane` then takes its `r.code !== 0` red path (null ≠ 0). |
| `runBoundedCommand.timedOut` | `main`'s process exit | `gateExitCode` → `runGateCommands.exitCode` → `gateAllGreen` → `return allGreen ? 0 : 1` | ✓ WIRED | helpers executed live; both hops pinned by the new case's anchored regexes against shipped source (362, 599). |
| `runBoundedNode.timedOut` | contrast row | `runHarness.timedOut` → `contrastRunFields` → both spread sites | ✓ WIRED | helper flag consumed; 2 spread sites verified by regex count and by source read. |
| registry `witness` | `laneMdSection` render | `evaluateCausality` → lane row → render | ✓ WIRED | witness once; null for d89-01. |
| `parseArgs` value flags | CLI exit 2 | `{value:null,error}` → `main` | ✓ WIRED | three malformed shapes refused. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| gate receipt hygiene | `timedOut` / `exitCode` | `runBoundedCommand` (spawnSync) → `gateExitCode` | Yes — a timeout is authoritative and collapses the verdict to red | ✓ FLOWING |
| contrast row `timedOut` | `timedOut` | `runBoundedNode` → `runHarness.timedOut` → `contrastRunFields` | Yes — helper verdict reaches the row and forces -1 | ✓ FLOWING |
| slot `spawnError` | `spawnError` | `child.once('error')` (spawn failure) | Yes — payload carries the code; consumed as a null exit code → red | ✓ FLOWING |
| lane row `causality.witness` | `witness` | `LANES[*].causality.witness` | Yes | ✓ FLOWING |
| proof-gate refusal | retry-marker loop | evidence file bytes | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| CR-01 false green closed (gate) | `runBoundedCommand` SIGTERM-catcher-exits-0, 200 ms, seam `killSignal:'SIGTERM'` | `{status:0,signal:null,timedOut:true}` → `gateExitCode` -1, `gateAllGreen` false (old rule would be 0/true) | ✓ PASS |
| Hard bound (gate) | SIGTERM-ignoring child, 200 ms, production default | `signal:'SIGKILL'`, `status:null`, `durationMs:203` | ✓ PASS |
| Hygiene names the timeout | `commandHygiene` on the timed-out result | `exit -1 (SIGKILL after 200ms timeout)` | ✓ PASS |
| Negative control | `gateAllGreen([{exitCode:0,timedOut:false}])` | `true` (verdict not vacuously false) | ✓ PASS |
| MAJ-03 clean row closed | `contrastRunFields({status:0,signal:null,timedOut:true})` | `{exitCode:-1,timedOut:true,reason:"harness killed by SIGKILL after 240000ms timeout (HARNESS_TIMEOUT_MS)"}` | ✓ PASS |
| MAJ-03 through the shipped chain | `runBoundedNode` SIGTERM-catcher-exits-0 → `contrastRunFields` | helper `{status:0,timedOut:true,errorCode:'ETIMEDOUT'}` → row `exitCode:-1` | ✓ PASS |
| Hard bound (harness) | SIGTERM-ignoring child, 200 ms, production default | `signal:'SIGKILL'`, `status:null`, `durationMs:203` | ✓ PASS |
| Clean contrast row untouched | `contrastRunFields({status:0,signal:null,durationSec:2.5,timedOut:false})` | `{exitCode:0,timedOut:false,durationSec:2.5}`, no `reason` key | ✓ PASS |
| MAJ-01 spawn failure settles | `executeSlot` ENOENT, 500 ms, raced vs 2500 ms | settled in **3 ms**, `{code:null,signal:null,spawnError:'ENOENT',durationMs:2}`, both log files exist | ✓ PASS |
| SC-3 fd closure (no regression) | 6 sequential `executeSlot` calls, `/proc/self/fd` count | 22 → 22, growth 0 | ✓ PASS |
| Slot timeout still kills | `executeSlot` SIGTERM-ignoring child, 300 ms | settled 302 ms, `signal:'SIGKILL'` | ✓ PASS |
| SC-2 honest stop | `appendRedacted` clean then UUID row | rc 0 → rc 1, rows retained, raw id absent, `lane-runner:` refusal | ✓ PASS |
| SC-1 refusal | proof-gate CLI with the removed flag / without it | exit 2 `unknown argument` / exit 1 `replaced marker present` | ✓ PASS |
| SC-5a witness | `auditLane` + `laneMdSection` probe | witness === registry for 3 lanes; 1 occurrence; d89-01 null, no causality line | ✓ PASS |
| SC-5b fail-fast | audit-sc1 three malformed value shapes | exit 2 with `--candidate/--out requires a value` | ✓ PASS |

### Full Suite

`node --test test/qualify-gate-tools.test.mjs` → **71 tests / 71 pass / 0 fail / 0 cancelled / 0 skipped** (68 baseline + 3 gap-closure cases). The three new named cases are `REVIEW-04: a timed-out gate command is never green`, `REVIEW-04: the pg-contrast harness threads the helper's timedOut and a timed-out row is never clean`, `REVIEW-03: executeSlot settles an error-shaped result when the spawn fails` — each green, and each assertion was re-derived independently by the live probes above (not accepted on the test's say-so).

### Probe Execution

No `scripts/*/tests/probe-*.sh` declared in any 168 PLAN/SUMMARY nor present in the tree; SKIPPED (not a migration/probe phase). The plan-declared `<verify>` commands are `node --test …` invocations, executed above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| REVIEW-01 | 168-01 | Remove/document the `bars.noRetries` dead knob | ✓ SATISFIED | Flag gone end-to-end; structural refusal intact; pinned by `ok REVIEW-01`. |
| REVIEW-02 | 168-02 | Guard `runLane` redaction asserts → honest stop | ✓ SATISFIED | One guard, retained rows, exit 1; independently probed and pinned. |
| REVIEW-03 | 168-02, 168-05 | `executeSlot` closes parent-side fds (and settles every terminal outcome) | ✓ SATISFIED | fd probe 0 growth; ENOENT settles in 3 ms with `spawnError`; pinned by `ok REVIEW-03` ×2. |
| REVIEW-04 | 168-03, 168-05 | Bounded timeouts + honest timeout row, never a hang | ✓ SATISFIED | Hard SIGKILL bound (203 ms at a 200 ms bound), timeout authoritative over status in both instruments, clean rows untouched; pinned by `ok REVIEW-04` ×4. |
| REVIEW-05 | 168-04 | `evaluateCausality` returns + renders `witness` once | ✓ SATISFIED | witness threaded on all lanes, once-rendered, null audit-only; pinned. |
| REVIEW-06 | 168-04 | `parseArgs` rejects `--`-prefixed values | ✓ SATISFIED | All three flags exit 2 with clear messages; pinned. |

No orphaned requirements: every `REVIEW-0x` mapped to Phase 168 in REQUIREMENTS.md is declared by at least one PLAN's `requirements:` field (01→REVIEW-01; 02→REVIEW-02/03; 03→REVIEW-04; 04→REVIEW-05/06; 05→REVIEW-04/03).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| scripts/qualify/gate.mjs | 389 | `commandHygiene` still fabricates a signal name (`r.signal ?? 'SIGKILL'`) when the signal is null | ℹ️ Info | Pre-existing IN-02 (still `open` in 168-REVIEW-DISPOSITION); with the SIGKILL production default the fallback now names the signal actually sent, so the misattribution is confined to the test-only `killSignal:'SIGTERM'` seam. |
| scripts/qualify/lane-runner.mjs | 335-340 | `settle` closes over `timer` declared one line later | ℹ️ Info | Safe: `spawn` emits `error`/`exit` asynchronously, so `timer` is always initialized before `settle` can run (verified live on the ENOENT path). Fragile if a future edit settles synchronously. |
| scripts/qualify/lane-runner.mjs | 753-812 | `spawnError` is settled but not copied into the lane row (the row records `exitCode: null`) | ℹ️ Info | Downstream honesty holds (`null !== 0` → red row + `return 1`); the row does not name ENOENT explicitly. Additive improvement, not a phase-goal gap. |
| scripts/qualify/{gate,pg-contrast,lane-runner}.mjs | 398 / 192 / 543,662 | Pre-existing unbounded `spawnSync`/`spawn` for `sqlite_version` / `git rev-parse` probes | ℹ️ Info | Outside REVIEW-04's flagged seams (gate commands + harness child + slot child are all bounded); untouched by 168-05 (`git diff 4899015d..HEAD` shows no change to those lines). |

Debt-marker gate: no `TBD` / `FIXME` / `XXX` and no `TODO` / `HACK` / `PLACEHOLDER` in any of the four files changed by this round (grep clean).

### Human Verification Required

None. Every truth resolved deterministically — live helper probes, CLI invocations, `/proc/self/fd` measurement, source wiring pins, and the 71-case suite.

### Gaps Summary

None remaining. The two gaps recorded by the initial verification are closed against the currently shipped code, not merely on the SUMMARY's word:

- **SC-4 / REVIEW-04** — the bounded-timeout half from plan 03 is now joined by the honest-verdict half. `gateExitCode` makes `timedOut` authoritative over `status` and `gateAllGreen` requires `!timedOut`, so the exact CR-01 shape (`{status:0, timedOut:true}`) — which I reproduced live and which the old rule still turns into 0/true — now yields `exitCode -1` and a red verdict. `runHarness` threads the helper's `timedOut` and `contrastRunFields` forces `exitCode -1` with a `reason` naming the signal and the bound, closing MAJ-03 while leaving clean rows byte-identical (`{exitCode:0, signal:null, timedOut:false}`, no `reason`). Both bounded helpers default to `killSignal: 'SIGKILL'`, so a SIGTERM-ignoring child dies at a 200 ms bound in 203 ms (gate) / 203 ms (harness) instead of the prior 4038 ms overrun — MAJ-02 closed. The production wiring (`exitCode: gateExitCode(r)`, `allGreen = gateAllGreen(results)`, both spread sites forwarding `timedOut`) is present in shipped source and pinned by the new cases with anchored regexes that match code, not comments.
- **MAJ-01 / REVIEW-03 error path** — `executeSlot` now carries a single-settle latch; the spawn-failure branch closes both descriptors **and** resolves `{code:null, signal:null, spawnError:'ENOENT', …}`. The prior hang (never settled in 2500 ms) is gone: the call settles in 3 ms, both log files exist, and the post-spawn (pid-bearing) error path still closes only on `exit`, preserving the T-168-07 raw-log guarantee. SC-3's descriptor-closure claim survives the change — 22 → 22 fds over six slots.

The three added cases are behaviourally redundant with my independent probes, which is the strongest available evidence: reverting any of the three fixes would fail both the case and the probe. SC-1, SC-2, SC-3, SC-5a and SC-5b were re-spot-checked and show no regression; the only diff between the prior verified tree and HEAD is the four intended files (`git diff --stat 4899015d..HEAD -- scripts test` → gate.mjs, pg-contrast.mjs, lane-runner.mjs, test/qualify-gate-tools.test.mjs), and `.planning/milestones/` is untouched.

Phase goal achieved.

---

_Verified: 2026-12-10T10:15:59Z_
_Verifier: the agent (gsd-verifier)_