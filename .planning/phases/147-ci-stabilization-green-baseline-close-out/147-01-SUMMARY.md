---
phase: 147-ci-stabilization-green-baseline-close-out
plan: "01"
subsystem: test-harness
tags: [ci-flake, wrong-child, readiness, startServer, evidence, throttle]
requires:
  - test/helpers/server.mjs startServer harness
  - test/group-mappings-api.test.mjs PATCH ladder
provides:
  - Owned-readiness gate in startServer (child's own listen output required — foreign responders rejected with explicit diagnostics)
  - Wrong-child boot-ownership regression test (T-147-01, decoy 200-responder control)
  - Test-only `port` seam on startServer (inert for all existing callers)
  - Sanitized root-cause evidence artifact (147-PATCH-EVIDENCE.md): causal chain, red/green table, targeted footers
affects:
  - Every node:test suite booting via startServer (creation-gate, groups-sso, backup-*, group-mappings, …)
  - 147-03 (×20 integrated ladder proof samples this fix)
  - 147-04 (undisturbed full-suite gate)
tech-stack:
  added: []                      # zero new dependencies (plan constraint held)
  patterns:
    - owned-readiness (config answer + child's own listen output + live child)
    - bounded polling (1s AbortSignal per fetch; 12s boot deadline; SIGTERM→5s→SIGKILL stop)
    - evidence-by-control (labeled startup-order control forces the freePort double-assignment deterministically)
key-files:
  created:
    - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-PATCH-EVIDENCE.md
  modified:
    - test/helpers/server.mjs    # owned-readiness gate, bounded stop, port seam
    - test/group-mappings-api.test.mjs  # boot-ownership regression (T-147-01)
decisions:
  - D-02 held: server.js byte-identical — trace proved the throttle Map is process-local and the red fires at signup, upstream of the PATCH limiter; the fix is harness-only
  - Readiness is OWNED: requires the spawned child's own successful listen output in addition to the /api/config answer; matched by log line, not port value (the listen log interpolates configured PORT, not the bound port)
  - Evidence-by-control: 21 natural two-file rounds stayed green locally; the labeled startup-order control reproduced the exact CI assertion (409 accountExists at signup) with a fully traced causal chain, anchored by historical CI run 47284043410 (+ 47410020295 for the `no such table` signature)
  - The regression tracks the adopted handle so it terminates in both RED and GREEN states (no orphaned child holding the decoy port)
metrics:
  duration: 22m
  completed: 2026-12-05T11:36:02Z
  tasks: 2
actuals:
  tokens: 4550         # chars/4 over the realized diff (18202 chars: 2 test files + evidence artifact, bc6dbfdf..907fdc5a)
  tasks: 2
  commits: 5           # MEASURED: git rev-list --count bc6dbfdf..907fdc5a
plan_head_before: bc6dbfdfd2c7b4086652590c4ee9a93d9dfdfd6e
plan_head_after: 907fdc5a368c3f989af861e210de3d7aba1c55f6
requirements-completed: []   # CI-01 intentionally NOT closed: its ×20 isolated proof is 147-03 scope per D-09
status: complete
---

# Phase 147 Plan 01: CI Stabilization — PATCH Ladder Root Cause + Test-Only Fix Summary

Root-caused the PATCH ladder CI flake to wrong-child readiness (a harness adopts a foreign child's `/api/config` answer during the freePort probe-release → child-bind window) and landed a test-only owned-readiness fix; `server.js` is byte-identical to the plan head.

## Task 1 — Red trace evidence (tracer) — commit `1ffae853`

Throwaway instrumentation (per D-01): harness boot/exit/ready lines with `listened` ownership proof, anonymized `tooMany()` key-hash traces, ladder signup provenance. 21 natural rounds of the two-file concurrent load (group-mappings + groups-sso, `--test-concurrency=2`) stayed green — so per the plan's control rule, a labeled startup-order control forced the race deterministically:

- Control timeline: B probes A's bound port → B's harness declares ready at **elapsed=4ms with `listened=false`** (readiness answered by A's child while B's own child printed no listen line) → B's signup hits A's populated users table → **`409 !== 201`, `accountExists`** — the exact CI run 47284043410 signature — plus `no such table: users` on B's never-migrated fixture DB (CI run 47410020295's signature). Two failure points, one mechanism.
- Throttle disposition (D-02): both signups served by ONE process (n 0→1→2, mapSize ≤ 1); the Map dies with its child — no cross-boot leak possible. **No throttle defect; `server.js` stays byte-identical.**
- All instrumentation removed; `git diff --exit-code HEAD -- <3 sources>` clean before the evidence-only commit. D-10: tfa-multi-factor T2 did not fire — no occurrence to record.

## Task 2 — Owned-readiness fix (auto, tdd) — commits `8db6d45d` → `3789ff34` → `907fdc5a`

- **RED (`8db6d45d`):** regression proves a foreign 200-responder on the probed port must NOT satisfy readiness; verified failing against the old gate (`Missing expected rejection`, tests 1 / pass 0 / fail 1). Inert test-only `port` seam added.
- **GREEN (`3789ff34`):** readiness requires the child's own `Projects Studio listening` output (matched by log line — the log interpolates configured PORT) plus the config answer plus a live child; per-poll fetch bounded (1s AbortSignal); explicit failure naming child exit / spawn error / timeout; bounded `stop()` (SIGTERM → 5s → SIGKILL). Helper diff: +32/-2.
- **Style (`907fdc5a`):** prettier reformat of the two touched surfaces (pre-plan files were clean; drift introduced by the fix; format-only, semantics re-verified after).

## Verification (all green on `907fdc5a`, trace-free, 2026-12-05)

| Check | Result |
|---|---|
| `^PATCH ladder:` selector | 1/1 — signup 201, 401 / 403 crossOriginRejected / 403 operatorOnly intact |
| `^PATCH throttle-before-gate:` selector | 1/1 — five operatorOnly + 6th `429 tooManyAttempts` intact |
| Full mapping file | 30/30, 0 skipped / cancelled / todo |
| Shared-helper consumers (`creation-gate` + `groups-sso`, concurrency 2) | 62/62, no new skips |
| Stability sanity: 3× joint two-file rounds | 3/3 green, 65/65 each, zero trace residue |
| Byte-pins | `server.js` byte-identical (`git diff --exit-code`); guard order 10097–10102 preserved by inaction |
| Prettier / ESLint on touched files | clean |

The ×20 isolated ladder proof belongs to 147-03 per D-09 (merged, trace-free tree).

## Deviations from Plan

**1. [Rule 3 - Blocking] Prettier format drift on the fix surfaces** — found during Task 2 close-out; the HYG-01 gate (`npx prettier --check .`) runs in 147-03/04 and would have failed. Fixed format-only (`907fdc5a`), semantics re-verified.

**2. [Rule 1 - Bug] Regression test initially orphaned the adopted child** — the first RED variant hung the runner: after `assert.rejects` failed (old gate adopted the decoy), `decoy.close()` released the port and the still-booting child bound it, holding the event loop. Restructured to track the boot promise and stop any adopted server in `finally`.

**3. [Process] GSD state verbs unavailable** — `gsd_run`/gsd CLI `query` verbs hung in this environment; STATE.md / ROADMAP.md updates applied via direct edits (same content: plan 2 of 4, metric row, decision, watch-item resolution, session record). **CI-01 left unchecked in REQUIREMENTS.md on purpose:** the requirement's own text includes the ×20 isolated proof, which D-09 moved to 147-03 — it will be closed there. Documented here instead of silently marking complete.

Natural reproduction never fired locally (21/21 green) — recorded as evidence-by-control anchored to the historical CI reds, per the plan's control rule.

## Known Stubs

None — the `port` seam is live, tested plumbing; no placeholder paths.

## Threat Flags

None — changes are test-harness-only; `server.js` byte-identical, so no new network/auth/file/schema surface. The fix strictly narrows what the harness accepts as "booted".

## Worktree Note

The plan's "separate worktree from 147-02" instruction was superseded by orchestrator dispatch (`use_worktrees: false`): executed on the main working tree, per-task commits on `main` (permitted by `git.allow_default_branch_commits: true`).

## Self-Check: PASSED

- All created/modified files exist on disk (SUMMARY, EVIDENCE, PATTERNS, helper, test file).
- All 7 commits verified in `git log` (1ffae853, 8db6d45d, 3789ff34, 907fdc5a, 874ce701, b67fa9a2, 22dc363b).
- Working tree clean; zero `147-TRACE` residue in `test/` and `server.js`.
