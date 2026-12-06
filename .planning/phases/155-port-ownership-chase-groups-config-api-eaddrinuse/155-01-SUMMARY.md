---
phase: 155
plan: 01
subsystem: diagnostics/evidence-tooling
tags: [flk-03, eaddrinuse, port-ownership, evidence, protocol-p1-p9, investigation]
requires:
  - 154-evidence-intake-proof-protocol (PROTOCOL.md P1–P9, frozen)
  - FLK-03.md red record (frozen pre-chase bytes)
  - anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537 (byte-equivalence invariant)
provides:
  - diagnostics/capture.mjs (overlay + sampleOwner/sampleBound/classifyOwnership)
  - diagnostics/capture.patch (recorded in-place hook artifact, never applied)
  - diagnostics/driver.mjs (full subcommand matrix: tracer/controls/diagnose/audit-*/proof)
  - evidence/calibration.jsonl (6 append-only calibration rows)
  - 155-HISTORICAL.md (P4 offline reconstruction, classification indeterminate)
affects:
  - 155-02 (diagnosis waves consume driver diagnose/audit-diagnosis)
  - 155-03 (route/closure waves consume audit-contrast/reserve-batch/proof/audit-proof/audit-closure)
tech-stack:
  added: []            # T-155-SC: Node built-ins + preinstalled ss only, zero packages
  patterns:
    - NODE_OPTIONS --import overlay (replay-only, GSD_FLK03_TRACE-gated)
    - kernel join = pid + /proc starttime + ss inode + /proc/<pid>/fd match + netns
    - append-intent-before-invocation; raw-outcome-before-interpretation ledgers
key-files:
  created:
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-HISTORICAL.md
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/capture.mjs
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/capture.patch
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/evidence/calibration.jsonl
  modified: []
decisions:
  - overlay observes spawn at the child boundary (ESM named imports of builtins bind at link time — spawn cannot be monkey-patched without byte changes); capture.patch records the in-place equivalent for private checkouts
  - bound-mode ss query is -Htanpe (iproute2 6.x -H omits Netid; -B hides LISTEN rows)
  - v6 wildcard rows render as '*:port' with a v6only token — parser infers family from those signals
  - kernel join accepts ss-resolved pid with either exact start identity or a snapshot-during-life window; a conflicting start never joins
  - historical trace gaps are classified indeterminate and routed to @jmaillot via 155-02 recovery option, never guessed
metrics:
  duration: ~3.5h
  completed: 2026-12-06T15:29:42Z
  tasks: 2
status: complete
commits: 2
plan_head_before: f70e855c1151809a48d7c4a89cf75469332c9cb2
plan_head_after: 23f155d0
actuals:
  tasks: 2
  commits: 2
---

# Phase 155 Plan 01: Port Ownership Chase — Investigation Tooling Summary

Calibrated FLK-03 port-ownership investigation tooling: a replay-only capture overlay + kernel sampler (ss/proc join) and a full diagnostics driver whose `tracer` and `controls` subcommands both pass with hard sentinels (TRACER_OK / CONTROLS_OK, 32 controls) on the committed bytes — with zero changes to any shipped or helper file (anchor diff clean).

## What Was Built

**Task 1 — tracer (commit 489c4cbf)**
- `155-HISTORICAL.md`: offline reconstruction of the missing historical trace per P4. All unavailable identity fields are marked `not recorded in cited archive`; classification is **indeterminate**; @jmaillot raw-log request remains open; recovery path = 155-02 option `provide-historical-trace`.
- `diagnostics/capture.mjs`: replay-only overlay (active solely under `GSD_FLK03_TRACE=1` with a private sink dir) — allowlisted JSONL events, `net.Server.prototype.listen/close` hooks, non-consuming `errorMonitor` for bind errno, `ChildProcess.prototype.emit/kill` lifecycle observation, plus exports `sampleOwner`/`sampleBound` (scoped `ss -Hltnpe` / `-Htanpe` + `/proc` join) and `classifyOwnership` (7-way ordered classifier).
- `diagnostics/capture.patch`: recorded in-place hook diff (helper + server.js seams). Stored artifact only — verified `git apply --check` clean against anchor bytes, NEVER applied to the working tree.
- `diagnostics/driver.mjs` `tracer`: runs the exact historical-red node:test case by exact name, instruments via `NODE_OPTIONS --import`, sidecar samples the kernel while each child listens and after exit, and prints `TRACER_OK` (exit 0) only on: 2 same-directory boots in one worker, boot-1-exits-before-boot-2-spawns, probe→bind match, independent kernel join per boot (ss + proc fd + start identity), release-after-exit, clean child/worker exits, strict TAP validation (exact-name `ok` line, no skip, no fail, exit 0).
- `evidence/calibration.jsonl`: first append-only tracer row.

**Task 2 — controls + sealed matrix (commit 23f155d0)**
- `controls`: 32 real controls covering owned-active boot (real helper child), live-sibling tree (separate worker), occupied-port refusal (control only, not a red), denied-visibility stub → `inaccessible` (never `no-owner`), true no-owner, predecessor-pending vs stale-predecessor ordering, wildcard v4 + v6 tuples, TIME_WAIT/non-LISTEN never classifying as a live owner, TAP guards (SKIP / zero-test / failing / nonzero-exit / signal death), slot-path traversal + ledger-kind isolation (a calibration row kind cannot enter the proof ledger), PID-reuse start-identity guard, and post-stop release. Prints `CONTROLS_OK` only when all pass; appends one calibration row.
- Sealed full matrix per 155-02/155-03 contracts: `diagnose --cycle 1|2 [--isolated]` (predeclared loaded argv, one loaded per cycle, 15/cycle + 30 total isolated caps, forced :35055 rejected), `audit-diagnosis [--require-route]` (`DIAGNOSIS_AUDIT_OK`/`ROUTE_OK`; keep-open routes exit nonzero), `audit-contrast` (`CONTRAST_OK` / `EXCEPTION_UNCHANGED`), `reserve-batch`, `proof [--batch-id ID]` (`PROOF_20_OF_20` on the sole unused reservation, red batch fails fast and records unrun slots), `audit-proof` (`QUALIFICATION_OK`), `audit-closure` (`CLOSURE_OK`; P4 prefix-bytes check + P7 terminal class + P8 canonical citation). Audit subcommands never launch a case.
- `runAttempt` enforces append-intent-before-invocation and raw-outcome-before-interpretation with slot immutability (no rerun, no replacement).

## Verification Results

| Sentinel | Result | Evidence |
|----------|--------|----------|
| `git diff --exit-code 91f0fc8… -- . ':!.planning'` | clean (both tasks, re-checked after every run) | anchor invariant held |
| `driver.mjs tracer` | TRACER_OK ×3, final pair on committed bytes | calibration.jsonl rows 5–6 |
| `driver.mjs controls` | CONTROLS_OK (32 controls) ×3, final pair on committed bytes | calibration.jsonl rows 5–6 |
| `capture.patch` `git apply --check` | applies clean vs anchor bytes (read-only) | task 1 |
| exact-name case on current bytes | `ok 1 - dead-mapping survival: … (D-82-6)`, exit 0, `# pass 1 # fail 0 # skipped 0` | tracer runs |
| audit dispatch smoke | all audit-* return expected not-yet-runnable nonzero paths; `bogus` → usage exit 2; no `node --test` launched by audits | task 2 |

**Helper-semantic-change for Phase 156 handoff: NONE.** No test helper, runtime, or config bytes changed; the anchor diff is empty outside `.planning/` at both commits.

## Open Historical Gaps (carry into 155-02)

1. No archived trace of the original FLK-03 event exists; identity fields (pid, starttime, inode, fd join, netns, exact command) are `not recorded in cited archive` → 155-HISTORICAL.md classification **indeterminate**.
2. @jmaillot raw-log request remains open; recovery option `provide-historical-trace` is wired into the 155-02 ledger contract.
3. Cycle-1/cycle-2 loaded diagnosis replays have not yet been run (155-02 scope); budgets predeclared and enforced by the driver.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] capture.mjs runtime defects surfaced by the first real tracer run**
- **Found during:** Task 1 (tracer execution)
- **Issue:** `createHash().write()` is not a function (must be `.update()`); `/proc/self/ns/net` needs `readlinkSync`; `users:(("proc",pid=N,fd=F))` regex had a stray `\(` so pid extraction never matched; parser assumed the Netid column that iproute2 6.x `-H` omits; `-HBtnpe` hides LISTEN rows (bound mode now `-Htanpe`); v6 wildcard renders `*:port` (family inferred via `v6only` token).
- **Fix:** corrected each in capture.mjs; every fix was calibrated against a live ss/python probe before the next run.
- **Files modified:** diagnostics/capture.mjs
- **Commit:** 489c4cbf / 23f155d0

**2. [Rule 3 - Blocking] ESM named imports of builtins cannot be monkey-patched**
- **Found during:** Task 1 (spawn events never fired)
- **Issue:** `import { spawn } from 'node:child_process'` binds at link time; the planned worker-side spawn-request patch could never intercept the helper's named import.
- **Fix:** restructured overlay to observe spawn at the child boundary (`child-boot` + ppid join) and parent edges via `ChildProcess.prototype.emit/kill` (prototype patches DO intercept); observer limits are recorded in every tracer row (`observerLimits`) and capture.patch documents the in-place equivalent.
- **Files modified:** diagnostics/capture.mjs, diagnostics/driver.mjs
- **Commit:** 23f155d0

**3. [Rule 1 - Bug] Controls hang + false failures**
- **Found during:** Task 2 (controls run)
- **Issue:** C-TW attached `server.once('connection')` after the client connect resolved (one-shot event missed → infinite hang); audit-closure compared JS string length (chars) against a byte count (UTF-8 mismatch → false P4 violation); `audit-diagnosis` with no args crashed on undefined `args`; smoke-test `reserve-batch` had created a real (uncommitted, unwanted) proof.jsonl.
- **Fix:** attach accept listener before connecting + bounded timeouts; byte-based Buffer comparison; default `args = []`; removed the uncommitted test artifact so 155-03 reserves its own batch.
- **Files modified:** diagnostics/driver.mjs
- **Commit:** 23f155d0

## Known Stubs

None. All driver subcommands are fully implemented against real runs; no placeholder data, no mock evidence, no unwired outputs. (The `observeLimits` entries document calibrated tooling limits, not stubs.)

## Threat Flags

None — tooling is read-only against the repo, writes only to `.planning/**` evidence ledgers and private `/tmp` scratch; no network listeners, no auth paths, no schema changes. Slot paths are traversal-guarded (C11).

## Self-Check: PASSED

- FOUND: 155-HISTORICAL.md, diagnostics/capture.mjs, diagnostics/capture.patch, diagnostics/driver.mjs, evidence/calibration.jsonl (all committed)
- FOUND: commits 489c4cbf, 23f155d0 (git log verified)
- FOUND: measured commits from ledger = 2 (f70e855c..23f155d0)
- FOUND: calibration.jsonl = 6 rows, kinds tracer/control only, append-only
- FOUND: anchor diff clean outside .planning/ at HEAD
