---
phase: 147-ci-stabilization-green-baseline-close-out
plan: "01"
subsystem: test-harness
tags: [ci-flake, test-harness, readiness-gate, wrong-child, throttle, evidence]
requires: [test/helpers/server.mjs startServer harness, group-mappings PATCH ladder test]
provides:
  - Owned-readiness gate in startServer (child's own listen output required; foreign responders rejected)
  - Wrong-child boot-ownership regression test (T-147-01)
  - Sanitized red-trace evidence artifact pinning the CI flake root cause (147-PATCH-EVIDENCE.md)
  - Test-only startServer `port` seam for boot-ownership regression control
affects: [all node:test suites using startServer, 147-03 integrated ×20 proof, HYG-01 format gate]
tech-stack:
  added: []   # zero new dependencies (plan constraint held)
  patterns:
    - owned-readiness (listen-output proof + config answer + live child)
    - bounded polling (AbortSignal.timeout per fetch; SIGTERM→5s→SIGKILL stop backstop)
    - labeled startup-order control to force a race deterministically
key-files:
  created:
    - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-PATCH-EVIDENCE.md
  modified:
    - test/helpers/server.mjs
    - test/group-mappings-api.test.mjs
decisions:
  - D-02 held: server.js byte-identical — the throttle Map is process-local and the red fires at signup, upstream of the PATCH limiter; fix is harness-only
  - Readiness is OWNED: requires this child's own successful listen output in addition to the /api/config answer (matched by line, not port value, because the listen log interpolates configured PORT)
  - Evidence-by-control: 21 natural two-file rounds stayed green locally; the labeled startup-order control reproduced the exact CI assertion (409 accountExists at signup) with a full traced causal chain, anchored by historical CI run 47284043410
  - The regression test tracks the adopted handle so it terminates in both RED and GREEN states (no orphaned child holding the decoy port)
metrics:
  duration: 22 min
  completed: 2026-12-05T11:36:02Z
  tasks: 2
  files: 3
actuals:
  tokens: 4550        # chars/4 over the realized diff (test/ + evidence artifact)
  tasks: 2
  commits: 5          # MEASURED: git rev-list --count bc6dbfdf..907fdc5a
plan_head_before: bc6dbfdfd2c7b4086652590c4ee9a93d9dfdfd6e
plan_head_after: 907fdc5a368c3f989af861e210de3d7aba1c55f6
requirements-completed: [CI-01]
status: complete
---

# Phase 147 Plan 01: CI Stabilization — PATCH Ladder Root Cause + Boot-Ownership Fix Summary

Wrong-child readiness root-caused by traced control (harness adopted a foreign child's `/api/config` at elapsed=4 ms with no owned listen output → `409 accountExists` at signup) and fixed test-only: startServer readiness now demands the spawned child's own successful listen output; `server.js` byte-identical.

## What Was Built

**Task 1 (tracer) — red trace evidence, commit `1ffae853`.** Throwaway instrumentation (harness boot/exit/ready lines; `tooMany()` anonymized key-hash traces; ladder signup provenance) ran 21 natural rounds of the two-file concurrent load (all green, ~2,700 boots) plus a labeled startup-order control that forced the freePort double-assignment. The control produced the exact CI signatures — `409 !== 201` (`accountExists`) at the signup assertion and `no such table: users` on the fixture DB — with the causal chain fully traced: probe-release → ~400–480 ms bind window → adoption in 4 ms with `listened=false` → both signups served by the winner's single process (throttle n 0→1→2, Map process-local). All instrumentation removed; sources verified byte-identical to HEAD before the evidence-only commit.

**Task 2 (auto, tdd) — owned-readiness fix, commits `8db6d45d` (RED) → `3789ff34` (GREEN) → `907fdc5a` (style).**
- RED: regression test proves a foreign 200-responder on the probed port must NOT satisfy readiness; verified failing against the old gate (`Missing expected rejection`, tests 1/pass 0/fail 1).
- GREEN: readiness requires the child's own `Projects Studio listening` output (matched by line — the log interpolates configured PORT, not the bound port) plus the config answer plus a live child; per-poll fetch bounded (1 s AbortSignal); explicit failure naming child exit / spawn error / timeout; bounded `stop()` (SIGTERM → 5 s → SIGKILL).
- Prettier reformat of the two touched surfaces (`907fdc5a`) — pre-plan files were clean, drift was introduced by the fix; format-only, semantics re-verified.

## Verification (all green on `907fdc5a`, 2026-12-05, trace-free)

| Check | Result |
|---|---|
| `^PATCH ladder:` selector | 1/1 pass — 401 / 403 crossOriginRejected / 403 operatorOnly / signup 201 intact |
| `^PATCH throttle-before-gate:` selector | 1/1 pass — five operatorOnly refusals + 6th `429 tooManyAttempts` intact |
| Full mapping file | 30/30 pass, 0 skipped/cancelled/todo (includes the new regression) |
| Shared-helper consumers (`creation-gate` + `groups-sso`, concurrency 2) | 62/62 pass, no new skips |
| Stability sanity (3× joint two-file rounds) | 3/3 green, 65 tests each, zero trace residue |
| Byte-pins | `server.js` byte-identical (`git diff --exit-code`); guard order 10097–10102 preserved by inaction |
| Prettier / ESLint on touched files | clean |

The ×20 isolated ladder proof and merged-tree sanity belong to 147-03 per D-09.

## Deviations from Plan

**1. [Rule 3 - Blocking] Prettier format drift on fix surfaces** — found during Task 2 close-out; the plan's HYG-01 gate (`npx prettier --check .`) runs in 147-03/04 and would have failed. Fixed format-only (`907fdc5a`), semantics re-verified.

**2. [Rule 1 - Bug] Regression test initially orphaned the adopted child** — the first RED variant hung the test runner: after `assert.rejects` failed (old gate adopted the decoy), `decoy.close()` released the port and the still-booting child bound it, holding the event loop. Restructured to track the boot promise and stop any adopted server in `finally`; terminates in both RED and GREEN.

Natural reproduction never fired locally (21/21 green) — documented in the evidence artifact as evidence-by-control anchored to the historical CI reds (runs 47284043410, 47410020295), per the plan's control rule.

## Worktree Note

The plan's "separate worktree from 147-02" instruction was superseded by orchestrator dispatch (`use_worktrees: false`): executed sequentially on the main working tree, per-task commits on `main` (permitted by `git.allow_default_branch_commits: true`).

## Authentication Gates

None.

## Known Stubs

None — no placeholder code paths; the `port` seam is live, tested plumbing.

## D-10 Check

tfa-multi-factor T2 did not fire in any run this session. No occurrence to record; standing deferral unchanged.

## Threat Model Disposition

Plan's threat model touches (PATCH guard order 10097–10102; signup throttle 12790; throttle impl 6952–6964) were verified unchanged: `server.js` is byte-identical to the plan head. The harness fix adds no network/auth surface — it strictly narrows what the test harness accepts as "booted". No new threat flags.
