---
phase: 168
review: 168-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "Gate preflight is blind to `NODE_OPTIONS` (and `GSD_156_TRACE`) — the \"uninstrumented\" gate can run instrumented"
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "Pre-archive `.planning/phases/...` roots — two lanes and the gate cannot run, and the failure is an uncaught throw instead of an honest refusal"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Skip reconciliation is sign-blind — a `+1`/`-1` pair covers deltas of the opposite direction"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The durable `gate` row cannot express the aggregate verdict — a lint/format/build red writes a green-looking row"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`pg-contrast` exits 0 for a red or timed-out observed run"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "`lane-runner` durably drops the slot signal and timeout — the MAJ-03 class, lane side"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "`--flag` is still consumed as a value by `gate.mjs` and `lane-runner.mjs` `parseArgs`"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "`timedOut` is inferred from `signal === 'SIGKILL'`, so an externally killed child is reported as a bound timeout"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "A spawn failure on wal-02/flk-06 appends an intent row but no outcome row, and `spawnError` is never recorded"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "flk-04 intent/outcome rows reference a `sessionId` that no session row carries"
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "Test — the spawn-failure case leaks a 2.5 s timer (dead `raceTimer`, live un-`unref`'d race)"
  - id: WR-10
    severity: warning
    disposition: fixed
    title: "Test — the CR-01 reproduction cases race node startup against a 200 ms bound (flake)"
  - id: IN-01
    severity: info
    disposition: open
    title: "`runHarness` returns two fields no caller reads"
  - id: IN-02
    severity: info
    disposition: open
    title: "`runBoundedNode` still omits `maxBuffer` (1 MiB default)"
  - id: IN-03
    severity: info
    disposition: open
    title: "`GATE_CMD_TIMEOUT_MS`'s contract comment contradicts the shipped `killSignal`"
  - id: IN-04
    severity: info
    disposition: open
    title: "`err` shadows the stderr descriptor inside `executeSlot`"
  - id: IN-05
    severity: info
    disposition: open
    title: "`gateAllGreen([])` is `true`"
  - id: IN-06
    severity: info
    disposition: open
    title: "`commandHygiene` fabricates a signal when `signal` is null"
  - id: IN-07
    severity: info
    disposition: open
    title: "An unreachable branch in the reconciliation"
  - id: IN-08
    severity: info
    disposition: open
    title: "`buildGateRow` stores the same digest under two keys"
  - id: IN-09
    severity: info
    disposition: open
    title: "`sqliteVersion()` spawns without a bound"
  - id: IN-10
    severity: info
    disposition: open
    title: "The load-liveness probe leaks its temp data dir and does not await the SIGKILL"
  - id: IN-11
    severity: info
    disposition: open
    title: "Test names and messages still say SIGTERM while asserting SIGKILL"
open: 11
total: 23
recorded: 2026-12-10T11:11:22.602Z
---

# Phase 168: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | fix commit 86fcc3c5 (title re-titled by fixer; identity verified via fix(168) commit message) |
| CR-02 | critical | fixed | fix commit fc8d5fae (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-01 | warning | fixed | fix commit 3b8f762f (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-02 | warning | fixed | fix commit 2e8aed60 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-03 | warning | fixed | 168-REVIEW-FIX.md |
| WR-04 | warning | fixed | fix commit 469b5b40 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-05 | warning | fixed | fix commit ce9a0af0 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-06 | warning | fixed | fix commit 4a836777 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-07 | warning | fixed | fix commit ec34aa64 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-08 | warning | fixed | fix commit 97403976 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-09 | warning | fixed | fix commit 961689a8 (title re-titled by fixer; identity verified via fix(168) commit message) |
| WR-10 | warning | fixed | fix commit ee156e71 (title re-titled by fixer; identity verified via fix(168) commit message) |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | open | - |
| IN-08 | info | open | - |
| IN-09 | info | open | - |
| IN-10 | info | open | - |
| IN-11 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
