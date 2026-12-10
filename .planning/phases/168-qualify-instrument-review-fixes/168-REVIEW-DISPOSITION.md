---
phase: 168
review: 168-REVIEW.md
titles: json
findings:
  - id: CR-03
    severity: critical
    disposition: fixed
    title: "The CR-02 root fix points the instruments' **write** targets into the archived milestone — committed evidence is truncated in place and cannot be redirected"
  - id: WR-11
    severity: warning
    disposition: fixed
    title: "CR-01's preflight still accepts an ESM **loader** hook — the \"uninstrumented\" gate remains falsifiable with one env var"
  - id: WR-12
    severity: warning
    disposition: fixed
    title: "The allowance grammar's `<count>` field is unusable for multiplicity > 1 — `+2 <name>` cannot cover two equal deltas, and `+0` padding is accepted"
  - id: WR-13
    severity: warning
    disposition: fixed
    title: "The lane verdict never consults `timedOut` — a `timedOut:true` slot with exit 0 is counted green, and nothing downstream reads the field"
  - id: WR-14
    severity: warning
    disposition: fixed
    title: "The \"a consumed slot is never relaunched\" guard is vacuous for flk-04 — a rerun truncates the raw TAP a prior row's `rawSha256` references"
  - id: WR-15
    severity: warning
    disposition: fixed
    title: "CR-02's throw→refusal conversion is incomplete — five mid-run throw sites still escape `main` as unhandled rejections"
  - id: WR-16
    severity: warning
    disposition: fixed
    title: "`pg-contrast`'s `harnessEnv` scrubs only the WAL/DSN families — `NODE_OPTIONS` and the 164/156 trace variables leak into the contrast harness"
  - id: WR-17
    severity: warning
    disposition: fixed
    title: "WR-07's fix is disclosure-only — the trace-missing branch still leaves a dangling `proof-intent` row and no durable reference to the retained raw TAP"
  - id: WR-18
    severity: warning
    disposition: fixed
    title: "Ten of the twelve fixes ship with no regression case, against the phase's own fix→case convention"
  - id: WR-19
    severity: warning
    disposition: fixed
    title: "The `parseArgs` hardening is incomplete for the short `-h` flag — `--allowance -h` / `--cohort -h` still consumes a flag as data"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`runHarness` still returns two fields no caller reads"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`runBoundedNode` still omits `maxBuffer` (1 MiB default)"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "`GATE_CMD_TIMEOUT_MS`'s contract comment still says \"SIGTERMed\""
  - id: IN-04
    severity: info
    disposition: fixed
    title: "`err` still shadows the stderr descriptor inside `executeSlot`"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "`gateAllGreen([])` is still `true`"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "An unreachable branch remains in the reconciliation"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "`buildGateRow` still stores the same digest under two keys"
  - id: IN-09
    severity: info
    disposition: fixed
    title: "`sqliteVersion()` still spawns without a bound"
  - id: IN-10
    severity: info
    disposition: fixed
    title: "The load-liveness probe still leaks its temp data dir and does not await the SIGKILL"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "Test names and messages still say SIGTERM while asserting SIGKILL"
  - id: IN-12
    severity: info
    disposition: fixed
    title: "The redaction audit's summary line names a directory that does not exist"
  - id: IN-13
    severity: info
    disposition: fixed
    title: "`--slot-start` is validated alone, so `slotStart + slots - 1` can exceed the 20-slot cap"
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
  - id: IN-06
    severity: info
    disposition: fixed
    title: "`commandHygiene` fabricates a signal when `signal` is null"
open: 0
total: 35
recorded: 2026-12-10T12:09:44.020Z
---

# Phase 168: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-03 | critical | fixed | fix commit d7025d3c (fixer re-titled; identity verified via fix(168) commit) |
| WR-11 | warning | fixed | fix commit edf64849 (fixer re-titled; identity verified via fix(168) commit) |
| WR-12 | warning | fixed | fix commit 37286784 (fixer re-titled; identity verified via fix(168) commit) |
| WR-13 | warning | fixed | fix commit 4183e08a (fixer re-titled; identity verified via fix(168) commit) |
| WR-14 | warning | fixed | fix commit 72b5e491 (fixer re-titled; identity verified via fix(168) commit) |
| WR-15 | warning | fixed | fix commit 8fe287c8 (fixer re-titled; identity verified via fix(168) commit) |
| WR-16 | warning | fixed | fix commit 7bc141d9 (fixer re-titled; identity verified via fix(168) commit) |
| WR-17 | warning | fixed | fix commit f7f28196 (fixer re-titled; identity verified via fix(168) commit) |
| WR-18 | warning | fixed | fix commit a5b3a95a (fixer re-titled; identity verified via fix(168) commit) |
| WR-19 | warning | fixed | fix commit 46a8ab1f (fixer re-titled; identity verified via fix(168) commit) |
| IN-01 | info | fixed | fix commit 2bd83a68 (fixer re-titled; identity verified via fix(168) commit) |
| IN-02 | info | fixed | fix commit cf6e9667 (fixer re-titled; identity verified via fix(168) commit) |
| IN-03 | info | fixed | fix commit ace58a35 (fixer re-titled; identity verified via fix(168) commit) |
| IN-04 | info | fixed | fix commit 4ef20582 (fixer re-titled; identity verified via fix(168) commit) |
| IN-05 | info | fixed | fix commit f87f90c3 (fixer re-titled; identity verified via fix(168) commit) |
| IN-07 | info | fixed | fix commit 4d0c0ac7 (fixer re-titled; identity verified via fix(168) commit) |
| IN-08 | info | fixed | fix commit 71051ffa (fixer re-titled; identity verified via fix(168) commit) |
| IN-09 | info | fixed | fix commit 22bbd8b3 (fixer re-titled; identity verified via fix(168) commit) |
| IN-10 | info | fixed | fix commit 220c9881 (fixer re-titled; identity verified via fix(168) commit) |
| IN-11 | info | fixed | fix commit cc1b44b7 (fixer re-titled; identity verified via fix(168) commit) |
| IN-12 | info | fixed | fix commit f0d39c74 (fixer re-titled; identity verified via fix(168) commit) |
| IN-13 | info | fixed | fix commit 98bd90f8 (fixer re-titled; identity verified via fix(168) commit) |
| CR-01 | critical | fixed | fix commit 86fcc3c5 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| CR-02 | critical | fixed | fix commit fc8d5fae (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-01 | warning | fixed | fix commit 3b8f762f (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-02 | warning | fixed | fix commit 2e8aed60 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-03 | warning | fixed | 168-REVIEW-FIX.md (not in the current review) |
| WR-04 | warning | fixed | fix commit 469b5b40 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-05 | warning | fixed | fix commit ce9a0af0 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-06 | warning | fixed | fix commit 4a836777 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-07 | warning | fixed | fix commit ec34aa64 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-08 | warning | fixed | fix commit 97403976 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-09 | warning | fixed | fix commit 961689a8 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| WR-10 | warning | fixed | fix commit ee156e71 (title re-titled by fixer; identity verified via fix(168) commit message) (not in the current review) |
| IN-06 | info | fixed | fix commit 4a836777 (resolved by the round-1 WR-06 fix; review round 2 marks it resolved) (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.

