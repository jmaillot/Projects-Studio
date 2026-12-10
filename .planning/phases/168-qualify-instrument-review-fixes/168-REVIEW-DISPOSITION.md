---
phase: 168-qualify-instrument-review-fixes
source: 168-REVIEW.md
reviewed: 2026-12-10T09:17:47Z
round_2_reviewed: 2026-12-10T12:40:00Z
round_2_scope: 4899015d..HEAD -- scripts/ test/ (168-05 gap-closure)
total: 21
critical: 1
major: 6
info: 14
open: 21
---

# Phase 168 — Review Disposition

One row per finding from `168-REVIEW.md`. Default status is `open` — triage by the owner updates these rows; nothing is silently dropped.

| ID | Severity | Location | Summary | Status |
|----|----------|----------|---------|--------|
| CR-01 | critical | scripts/qualify/gate.mjs:311,336,572 | A child that catches SIGTERM and later exits 0 is recorded as green (`timedOut:true, status:0` → allGreen) — a timed-out command can be read as a pass, contradicting the honest-row contract | open |
| MAJ-01 | major | scripts/qualify/lane-runner.mjs:345-350 | `executeSlot`'s new `error` handler closes fds but never settles the promise — a spawn failure (ENOENT) leaves the caller awaiting forever | open |
| MAJ-02 | major | scripts/qualify/gate.mjs:304, pg-contrast.mjs:242-254 | Bounded timeout is SIGTERM-only — no SIGKILL escalation / process-group kill; a SIGTERM-ignoring child overran a 300 ms bound by ~3.7 s, so "never a hang" is not fully delivered | open |
| MAJ-03 | major | scripts/qualify/pg-contrast.mjs:306-309,338 | `contrastRunFields` re-derives timeout from `signal === 'SIGTERM'` only, dropping the helper's `timedOut` — an ETIMEDOUT-but-exited-0 harness is written as a clean row (violates T-168-10) | open |
| IN-01 | info | pg-contrast.mjs | maxBuffer drift: pg-contrast omits the 64 MiB maxBuffer the gate sets (shared-helper fix also covers IN-07) | open |
| IN-02 | info | scripts/qualify/gate.mjs | `commandHygiene` fabricates `SIGTERM` when `signal` is null | open |
| IN-03 | info | scripts/qualify/gate.mjs | `openSync`-before-`spawn` leak on synchronous spawn throw | open |
| IN-04 | info | scripts/qualify/gate.mjs | Inaccurate "report is written" comment in the timeout path | open |
| IN-05 | info | scripts/qualify/audit-sc1.mjs | Stale `.planning/phases/...` lane source paths after the v3.24 archive (pre-existing; deferred family) | open |
| IN-06 | info | retire dir-invariant | Phase-dir regex no longer matches the archived layout (pre-existing; deferred family) | open |
| IN-07 | info | scripts/qualify/pg-contrast.mjs | Dead `exitCode` field in `runHarness` (shared-helper fix also covers IN-01) | open |
| IN-08 | info | test/qualify-gate-tools.test.mjs | Brittle source-text test pins (grep-based assertions on source text) | open |

## Verified-correct (explicitly noted by reviewer)

- REVIEW-01 knob removal is safe — `RETRY_MARKERS` loop is unconditional.
- `appendRedacted` is the sole `assertRedacted(` site; no offending-value leak.
- REVIEW-05 witness threading and REVIEW-06 parseArgs hardening behave as specified.

## Round 2 — 168-05 gap-closure (incremental review)

Scope: `git diff 4899015d..HEAD -- scripts/ test/` (commits 15582688, b9d2d3ec, 7e429cd2).
Files: `scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs`, `scripts/qualify/lane-runner.mjs`,
`test/qualify-gate-tools.test.mjs`. Rows above are unchanged; the rows below are **new** findings
introduced by (or left open by) this round.

| ID | Severity | Location | Summary | Status |
|----|----------|----------|---------|--------|
| MAJ-04 | major | test/qualify-gate-tools.test.mjs:1555-1582 | The spawn-failure case leaks a 2500 ms timer: `raceTimer` is created, `unref()`'d and never used, while the timer actually raced (`setTimeout(..., 2500)` inside the race promise) is **not** unref'd — the case settles in ~6 ms but the test process lives 2610 ms (whole file 5279 ms; 912 ms under `--test-force-exit`). The comment "the race timer is unref'd so it can never stall the runner" is false, and every suite run pays +2.5 s | open |
| MAJ-05 | major | test/qualify-gate-tools.test.mjs:1465-1471, 1544-1549 | Both CR-01 reproduction cases race node startup against a 200 ms bound. `assert.equal(caught.status, 0)` only holds if the child installed its `SIGTERM` handler before the kill; on a loaded runner the default SIGTERM action kills it first (status `null`) and the regression guard fails as a false alarm. Measured boot here is 30–40 ms — ~5x margin locally, little under parallel CI load | open |
| MAJ-06 | major | scripts/qualify/gate.mjs:319, pg-contrast.mjs:264,356 | `timedOut` is inferred from `signal === 'SIGKILL'`, which now also matches any *externally* killed child — OOM killer, container supervisor, or the `ENOBUFS` kill from the still-missing `maxBuffer` (IN-01). Such a run is recorded as `killed by SIGKILL after <900000|240000>ms timeout`, i.e. the receipt and the contrast `reason` state a bound that was never reached. The authoritative marker is `error.code === 'ETIMEDOUT'` (already asserted by the live probes). Verdict stays red, so this is an honesty defect, not a false green | open |
| IN-09 | info | scripts/qualify/gate.mjs:95-100 | `GATE_CMD_TIMEOUT_MS`'s contract comment still reads "A child still running at this bound is SIGTERMed by spawnSync", contradicting the `killSignal = 'SIGKILL'` default shipped 12 lines below | open |
| IN-10 | info | scripts/qualify/lane-runner.mjs:375 | `spawnError` is produced but consumed nowhere (only the definition and the test reference it). `runLane` writes `exit code null, not 0` and drops the `ENOENT`, so a spawn failure stays indistinguishable from a null exit in the evidence row | open |
| IN-11 | info | scripts/qualify/lane-runner.mjs:325-330 | Every *asynchronous* spawn failure is now handled (MAJ-01), but the `spawn()` call still sits outside the `new Promise` after both fds are open: a synchronous throw (invalid `cwd`/`env`/`stdio` types) leaks both descriptors and rejects instead of resolving the error-shaped payload | open |
| IN-12 | info | scripts/qualify/lane-runner.mjs:354 | The new `child.once('error', err => ...)` parameter shadows the outer `const err = fs.openSync(stderrFile, 'w')` (:312) — the stderr *descriptor* and the *Error* share a name in a function where descriptors are the subject | open |
| IN-13 | info | scripts/qualify/gate.mjs:338 | `gateAllGreen([])` is `true` (vacuous green). Unreachable from `main` today (fixed 4-command list), but it is an exported helper whose only defended case is the all-zero one | open |
| IN-14 | info | test/qualify-gate-tools.test.mjs:1207, 1267, 1300 | Case names and one assertion message still say SIGTERM while asserting SIGKILL. The gate name is plan-pinned (keep-as-is); `... records SIGTERM honestly` and `'a SIGTERM outcome is marked timedOut'` now misdescribe their assertions | open |

### Threat-model verification (T-168-15..19)

- **T-168-15 (false green) — holds.** `runGateCommands` routes through `gateExitCode(r)` (:362) and
  `main` through `gateAllGreen(results)` (:599); both hops are structurally pinned. Verified live on
  node 24.21.0: a SIGTERM-catching child yields `{status: 0, signal: null, error.code: 'ETIMEDOUT'}`
  and `gateExitCode` returns -1, `gateAllGreen` false. No production path bypasses the helpers.
- **T-168-16 (clean harness row) — holds.** `runHarness` returns `timedOut`/`timeoutMs` (:318-319) and
  both `kind:'contrast'` observed sites (:439, :483) forward `timedOut: result.timedOut`;
  `contrastRunFields` forces `exitCode: -1` plus a `reason`. There is no third observed-row builder, and
  `sha256File` returns `'absent'` on a missing artifact, so a timed-out row still appends instead of
  throwing (checked — not a defect).
- **T-168-17 (DoS) — holds for "the bounded spawn returns".** Measured: an ignore-SIGTERM child under
  `{timeout: 300, killSignal: 'SIGKILL'}` returns in 304 ms with `signal SIGKILL / ETIMEDOUT`, and the
  same shape with a grandchild holding the inherited stdout pipe also returns in 304 ms (spawnSync does
  not wait for pipe EOF from descendants). Under the old SIGTERM-only bound the same child hung
  **indefinitely** (>120 s, probe aborted), so the fix is real. Residual, not worsened: SIGKILL reaches
  only the direct child, so orphaned `npm test` descendants survive the bound — the process-group half
  of MAJ-02's remedy is still unaddressed.
- **T-168-18 (executeSlot hang) — holds.** The spawn-failure branch settles with closes + timer clear;
  proven live (ENOENT settles in ~6 ms, red row via `code: null`). Residual: IN-11 (synchronous throw).
- **T-168-19 (test seam) — holds.** `killSignal` is read from no CLI flag and no environment variable
  (`grep -rn killSignal scripts/ test/` shows only the two helper defaults and the test call sites), and
  both production call sites omit it, so the `'SIGKILL'` default is the production path.

### Regression run

- `node --test --test-reporter=tap test/qualify-gate-tools.test.mjs` → `# tests 71 # pass 71 # fail 0`
  (exit 0). The three new cases pass individually; the spawn-failure case's 6 ms vs 2610 ms wall
  discrepancy is the MAJ-04 evidence.
