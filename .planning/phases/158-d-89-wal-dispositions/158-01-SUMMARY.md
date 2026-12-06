---
phase: 158
plan: "01"
subsystem: phase-158-diagnostics
tags: [d89, wal, wave-0, calibration, preflight, evidence-lanes]
requires: []
provides:
  - Phase 158 diagnostics driver (dual-lane validators + 57 synthetic controls, all green)
  - Sealed manifest (recipes, budgets, identity hashes) + both route predeclaration prefixes
  - Historical provenance index (40 qualifying + 4 controls, never new denominators)
  - Verified `audit-preflight` gate (`PREFLIGHT_OK watchSlots=30 walHistorical=40+4`)
affects:
  - 158-02 (D-89 watch) — consumes driver + D-89 lane seal
  - 158-03 (WAL replay) — consumes driver + WAL lane seal
  - 158-01-03 checkpoint — Wave 1 blocked until the timed interactive channel is verified
tech-stack:
  added: [] # zero new runtime dependencies (Node built-ins + git only)
  patterns: [append-only JSONL attempt ledgers, intent-before-invocation, raw-before-interpretation, recipe-hash sealing, prefix-hash route sealing, pure classifier + synthetic controls]
key-files:
  created:
    - .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs
    - .planning/phases/158-d-89-wal-dispositions/diagnostics/manifest.json
    - .planning/phases/158-d-89-wal-dispositions/158-HISTORICAL.md
    - .planning/phases/158-d-89-wal-dispositions/158-ROUTE-D89.md
    - .planning/phases/158-d-89-wal-dispositions/158-ROUTE-WAL.md
  modified: []
decisions:
  - Drivers follow the 157 architecture (D-09) with lane-specific ledgers and a serial cross-lane lock; controls are pure in-memory (spawns=0, campaignRows=0).
  - WAL verdicts recomputed from operands only — a valid fresh-count-0 miss is a reproduction even with green TAP; inconsistent flags are their own invalid class, never clean negatives.
  - server.js's pre-existing anchor delta (FLK-05 fix, 8429-byte diff) is sealed as an identity hash, never attested as anchor-equivalent.
  - Route files seal their predeclaration prefix by hash; observed outcomes may only be appended below the marker line.
metrics:
  duration: ~40min
  completed: 2026-12-07 (tasks 01+02; task 03 = human-action checkpoint)
status: checkpoint-human-action
commits: 2
plan_head_before: 47fa13bcb71813dbf577899b8a7c33f7f38c3ab3
plan_head_after: 8b6dca9075e29a4cd5dbcd9618a3e263a4c70f83
actuals:
  tokens: 25500
  tasks: 2
  commits: 2
---

# Phase 158 Plan 01: D-89 & WAL Dispositions — Wave 0 Calibration Summary

**One-liner:** Dual-lane Phase 158 evidence driver with 57 green synthetic controls and a sealed preflight (`PREFLIGHT_OK watchSlots=30 walHistorical=40+4`), both route prefixes frozen — stopped at the planned human-action checkpoint for the timed interactive channel, with zero real slots spent.

## Tasks Completed

| Task | Name | Commit | Key files |
| ---- | --------------------------------------------------------------- | ---------- | ---------------------------------------------- |
| 158-01-01 | Trace a synthetic slot through the production evidence path; calibrate both validators (tracer) | `590ec25f` | `diagnostics/driver.mjs` |
| 158-01-02 | Seal both routes, recipes and historical source index | `8b6dca90` | `diagnostics/manifest.json`, `158-HISTORICAL.md`, `158-ROUTE-D89.md`, `158-ROUTE-WAL.md` |
| 158-01-03 | Demonstrate real timed interactive expiry and resumption | **CHECKPOINT — awaiting @jmaillot + orchestrator** (see below) | — |

## Verification Results (all automated gates)

| Gate | Command | Result |
| ---- | ------------------------------------------------------------- | ------------------------------------------ |
| Controls | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs controls` | `CONTROLS_OK spawns=0 campaignRows=0` — 57/57 checks, exit 0 |
| Preflight | `node … driver.mjs audit-preflight` | `PREFLIGHT_OK watchSlots=30 walHistorical=40+4`, exit 0 |
| D-89 route audit | `node … driver.mjs audit-d89` | `AUDIT_D89_OK stage=route` |
| WAL batch audit | `node … driver.mjs audit-wal --stage batch` | `AUDIT_WAL_OK stage=batch` |

Controls cover (acceptance criteria met): valid WAL miss classified as reproduction despite green TAP; corrupted WAL operands rejected (writer-unconfirmed, dirty marker, bad held/rollback controls, misordered/non-finite timings, duplicate/stale/truncated/malformed, inconsistent flags, unaccounted WAL/SHM anomalies); D-89 natural vs induced vs degraded/sibling provenance with no induced upgrade; expired vs on-time/invalid owner receipts (dismissal, transport error, late response and unverified expiry never assent; ties ambiguous without controller ordering); refused duplicate/replaced (recipe-drift) and ad hoc argv evidence; contract counts `timeoutMs: 60000` = 3/0 and `setTimeout(tick, 40)` = 1/2 measured from actual code; secret-exposure gate; historical 151 archive re-validated at 40 qualifying + 4 controls on every preflight.

## What the seals contain

- **manifest.json** — anchor `91f0fc8f…`, ancestor `40d7655a` (verified ancestor), driver SHA-256, frozen recipes (`C1-I/R/P` 30 watch slots, `D89-INDUCE-01` with 180 s watchdog + grant condition "30 eligible natural greens and no matching natural red", `WAL-SEQ`/`WAL-PAIR` with exact env/argv and 600 s outer watchdogs), route-prefix hashes, historical hash, D-05 both wordings + exact reopen trigger verbatim, overlay one-hunk spec + `specSha256` (private tree only, reversed in teardown), protected-source identity seals.
- **Protected sources** — `db-adapter.mjs`, both restore suites, WAL harness, group-mappings, server helper, backup suites, package manifests: byte-identical to anchor; `server.js` carries a pre-existing 8429-byte FLK-05 delta sealed by hash (honestly "delta-present", never anchor-equivalent). Working tree clean on protected paths.
- **158-HISTORICAL.md** — D-89: original red `47521563470` (owner/stage identity: *not recorded in cited archive*), Phase 150 `fd73aee2` watch ×1 + isolated ×10 + paired ×3, §6d verbatim quote (ellipses preserved) for `47635835842`/main/attempt 1/job `146038681600`/SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, post-40d7655a smoke as seam provenance only. WAL: 147 `PASSIVE log:0` vs `FULL log:4` as provenance-not-threshold; 151 rows indexed by file+line+invocation (`run` resets): seq 1–4 controls (1+3), seq 5–24 + paired 1–20 qualifying = **40 qualifying + 4 controls**, never blended.

## Deviations from Plan

None for tasks 01–02 — plan executed exactly as written. (Task 03 is the plan's own designed checkpoint, not a deviation.)

## CHECKPOINT — Task 158-01-03 (checkpoint:human-action, blocking-human)

**What is needed:** per D-04, @jmaillot and the execution orchestrator must provide/approve the **actual interactive controller/client** intended for execution and demonstrate a harmless **practice question** that (a) expires at presentation + 60 s with no answer, (b) is recorded as controller-driven expiry, and (c) resumes the same waiting workflow; the channel must also support attributable on-time answers. The currently exposed timeout-less `question` tool alone is not proof.

**Why blocked here:** the available interactive question tooling has no timeout input; fabricating silence, sleeping behind a blocking question, shell prompts or post-hoc timestamps are all explicitly forbidden by the plan. The practice receipt (`evidence/checkpoint-preflight.json`, fields `controllerId/eventId/presentedAtUtc/cutoffAtUtc/expiredAtUtc/resumedAtUtc/eventLink/practiceOnly`) must be recorded from real controller events, then re-verified via `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-preflight --require-checkpoint` (expects `PREFLIGHT_OK checkpoint=verified`). **Wave 1 stays blocked until then — zero real slots spent, as predeclared.**

## Known Stubs

None. All real-invocation verbs (`d89-watch`, `d89-import-ci`, `d89-induce`, `wal-replay`, `qualify`, sealed audits) are fully implemented and deliberately not exercised in Wave 0; `audit-closure` correctly refuses while no terminal evidence exists.

## Handoff notes

- Driver functions delivered per plan: `reserveSlot`-equivalent `guardSlotReservation`+`reserveSlotGuarded`, `retainRawOutcome`-equivalent raw retention inside `launchRecipe`/verb bodies (durable SHA-256-linked raw refs), `parseD89Bundle`, `classifyCheckpointReceipt`, `classifyWalBatch` (+ `classifyWalRow`), `auditProtectedSources`, `auditClosure`; additional private helpers: `parseTapForCase`, `legIsFull`, `loadHistoricalWal`, `contractCountsPure`, `pollSemanticsPure`, `scanForSecrets`, `routePrefix(Hash)`, `guardSlotReservation`, `recordRefusal`, `launchRecipe`, `attestNoLingering`, `baseEnv`, `fsGitHead`, `sourceIdentity`, `stableJson`, ledger machinery (`appendLedger`/`readRows`/kind allowlists). No product class, decorator or field added.
- Induction overlay spec lives in the manifest (`overlay`); induction stays refused until exactly 30 eligible natural greens exist with no matching red.
- Phase 159 handoff (per D-10/P8): trace artifacts at `evidence/d89-attempts.jsonl`, `evidence/wal-attempts.jsonl`, `evidence/{d89,wal}/raw/<id>/`, routes above; reopening triggers verbatim in `manifest.json` (`reopenTriggerD89`, `reopenTriggerWAL`) and both route files.

## Self-Check: PASSED

- `diagnostics/driver.mjs`, `diagnostics/manifest.json`, `158-HISTORICAL.md`, `158-ROUTE-D89.md`, `158-ROUTE-WAL.md` exist on disk ✓
- Commits `590ec25f`, `8b6dca90` present in `git log` ✓
- All four automated gates re-run green after final edits ✓
