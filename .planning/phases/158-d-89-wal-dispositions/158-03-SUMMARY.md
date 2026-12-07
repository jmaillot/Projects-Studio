---
phase: 158
plan: "03"
subsystem: phase-158-wal-replay
tags: [wal, replay, sequential, paired, bounded-non-fix, environment-class, standing-watch]
requires: [158-01, 158-02]
provides:
  - Fresh WAL replay cohorts on unchanged bytes: WAL-SEQ 20/20 + WAL-PAIR 20/20 qualifying normals (0 reproductions, 0 invalid), hash-linked raw per launch
  - DEC-158-WAL: permanent bounded non-fix — NOT REPRODUCED under these exact conditions, NOT fixed, no candidate, zero proof credit (P7 environment-class, confidence high)
  - Phase 151 standing trigger preserved verbatim; watch explicitly NOT retired; local recurrence recorded actionable
  - Independent sibling-completion proof for WAL-PAIR (31/31 tap tallies) with the heuristic false-negative documented in deferred-items.md
affects:
  - 158-04 (closure) — consumes the DEC-158-WAL route decision, ledger rows and trace artifacts
  - Phase 159 — WAL disposition + verbatim trigger for the integrated disposition ledger
tech-stack:
  added: [] # zero new runtime dependencies (driver invokes the standing harness only)
  patterns: [sealed-recipe invocation, append-only JSONL attempt ledger, operand-recomputed classification (classifyWalRow/Batch), hash-linked immutable raw evidence, route observed-outcome append below sealed marker]
key-files:
  created:
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal-attempts.jsonl
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-SEQ/ (stdout.tap + stderr.txt + wal-trace-runs.jsonl)
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-PAIR/ (stdout.tap + stderr.txt + wal-trace-runs.jsonl)
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal-trace-runs.jsonl (hash-identical immutable copy)
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal-trace-runs-concurrency2.jsonl (hash-identical immutable copy)
    - .planning/phases/158-d-89-wal-dispositions/deferred-items.md
  modified:
    - .planning/phases/158-d-89-wal-dispositions/158-ROUTE-WAL.md (observed outcomes + DEC-158-WAL appended below the sealed marker only)
decisions:
  - Both sealed recipes invoked exactly once each on unchanged bytes (600 s outer watchdogs never fired, no lingering processes, zero source edits, STO-02 untouched).
  - Verdicts recomputed per row from operands by classifyWalBatch — 40/40 valid qualifying normals, reported separately from the 40 historical qualifying + 4 controls.
  - Bounded negative accepted on the predeclared 20+20 branch: permanent non-fix under these exact conditions, cause class environment-class (P7, high), standing Phase 151 trigger verbatim, watch stays active, local recurrence actionable.
  - WAL-PAIR sibling completion proven from the raw tap (31/31 pass = 30 sibling tests + WAL harness N=20 at 75.9 s); paired is a launch shape only — no per-iteration overlap claimed.
metrics:
  duration: ~27 min
  completed: 2026-12-07
status: complete
commits: 2
plan_head_before: 27a568ca9378d5676e6eb7e51c20cff2be258a4e
plan_head_after: 7f4b1490291cd4ced476afecc7031426cd3d5965
actuals:
  tokens: 12000
  tasks: 2
  commits: 2
---

# Phase 158 Plan 03: Replay Phase 147 WAL Watch & Decide the Route Summary

**One-liner:** Both sealed WAL recipes replayed once each on unchanged bytes — WAL-SEQ 20/20 and WAL-PAIR 20/20 qualifying normals (0 reproductions, 0 invalid) — supporting the predeclared permanent bounded non-fix: the full 147 signature is NOT REPRODUCED under these exact conditions, NOT fixed, zero proof credit, P7 environment-class (high), with the Phase 151 standing trigger preserved verbatim and the watch explicitly never retired.

## Tasks Completed

| Task | Name | Commit | Key files |
| ---- | ------------------------------------------------------------------ | ---------- | ------------------------------------------------------------ |
| 158-03-01 | Trace the sequential WAL launch through the unchanged witness and external validator (tracer) | `8aeeaff1` | `evidence/wal-attempts.jsonl`, `evidence/wal/raw/WAL-SEQ/`, `evidence/wal-trace-runs.jsonl` |
| 158-03-02 | Replay the exact paired load shape and decide the bounded WAL route | `7f4b1490` | `evidence/wal/raw/WAL-PAIR/`, `evidence/wal-trace-runs-concurrency2.jsonl`, `158-ROUTE-WAL.md`, `deferred-items.md` |

## Verification Results

| Gate | Command | Result |
| ---- | ------------------------------------------------------------- | ---------------------------------------- |
| Preflight (pre-launch) | `driver.mjs audit-preflight` | `PREFLIGHT_OK watchSlots=30 walHistorical=40+4`, exit 0 |
| Sequential launch | `driver.mjs wal-replay --shape sequential` | `wal-replay sequential: exit=0 classification=complete-qualifying-negative counts={qualifyingNormal:20,reproduction:0,invalid:0}`, DRIVER_EXIT=0 |
| Task 1 verify | `driver.mjs audit-wal --stage batch` | `AUDIT_WAL_OK stage=batch`, exit 0 |
| Paired launch | `driver.mjs wal-replay --shape paired` | `wal-replay paired: exit=0 classification=complete-qualifying-negative counts={qualifyingNormal:20,reproduction:0,invalid:0}`, DRIVER_EXIT=0 |
| Task 2 verify | `driver.mjs audit-wal` + `--stage route` + `--stage batch` | `AUDIT_WAL_OK stage=replay rows=6` / `stage=route` / `stage=batch`, all exit 0 — sealed route prefix hash intact after the append |
| Controls (post-append) | `driver.mjs controls` | `CONTROLS_OK spawns=0 campaignRows=0` — 60/60 |
| Trace copies | `sha256sum` raw vs phase-level copies | identical for both (`e4cdbe97…`, `e924dcb0…`) |
| Protected sources | sealed-manifest revalidation at each slot reservation | passed both times (no drift, no refusal rows) |

## What the evidence contains

- **WAL-SEQ** (81.5 s, head `27a568ca`): 20 operand-validated rows, runs 1..20 in order, distinct DB paths, uniform runtime node v24.21.0 / sqlite 3.53.4. Every row: writer-API-confirmed committed row ×1, fresh cross-process reader count 1, held-snapshot control (`heldMode: tx`, `baseline === heldReRead === 0`, `afterTxEnd === 1`) and rollback control valid + clean, post-hoc checkpoint row present.
- **WAL-PAIR** (81.1 s, head `8aeeaff1`, exact 147 load shape `--test-concurrency=2` paired with `test/group-mappings-api.test.mjs`): same operand profile, 20/20 valid normals. **Sibling completion independently proven from the raw tap**: `ℹ tests 31 / pass 31 / fail 0 / skipped 0` — the 30 ✔ sibling test names (the suite registers exactly 30 tests) plus ✔ `WAL visibility trace: 147 held-upload replay … N=20 (75975.9 ms)`. The ledger heuristic field reads `sibling-tests-NOT-visible-in-tap` (spec reporter prints no file names) — documented, never silently accepted. Paired is a launch shape only; no per-iteration overlap claimed.
- **DEC-158-WAL** (route append, below the sealed marker only): permanent bounded non-fix — NOT REPRODUCED under these exact conditions; NOT fixed; no candidate; zero proof credit (P6/P7). Cause class exactly one: `environment-class`, confidence high, basis = the two complete-qualifying negative batches. Standing Phase 151 trigger verbatim (canonical unquoted form, punctuation preserved): *if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"*. Full local recurrence recorded actionable; **the standing watch is NOT retired**. STO-02 untouched; no adapter/pg/schema/harness/skip-flag change; zero product source edits.
- Cohort separation held: fresh 158 rows never blended with the 40 historical qualifying + 4 historical controls (provenance-only, `158-HISTORICAL.md` §B).

## Deviations from Plan

**1. [Token note, no fix] `WAL_BATCH_AUDIT_OK shape=sequential` / `WAL_REPLAY_AUDIT_OK` in the plan's fails_when clauses**
- The driver's actual tokens are `AUDIT_WAL_OK stage=batch|replay|route rows=N` (Wave 0 naming). Exit codes + stage labels were used as the gate; tokens documented here. Not a behavior deviation. (Same note class as 158-02.)

**2. [Observation, logged not fixed — out-of-scope pre-existing tooling] Sibling-completion heuristic false negative**
- **Found during:** Task 158-03-02 outcome review.
- **Issue:** the sealed driver's `/group-mappings-api/` stdout regex cannot match under Node ≥20's spec reporter (no file names printed), so the ledger row carries `sibling-tests-NOT-visible-in-tap` despite provable sibling execution (31/31 tap tallies).
- **Disposition:** NOT auto-fixed — the driver is sealed (`driverSha256`) and the evidence was produced by that exact sealed version; resealing post-hoc would decouple evidence from the producing driver identity for zero measurement benefit (replay complete, classification independent of this field). Independent proof recorded on the route; dormant fix path documented in `deferred-items.md` (DEF-158-01: fix the heuristic BEFORE any future `wal-replay` launch, under a fresh seal).

**3. [Plan-artifact note] Phase-level trace copies**
- The plan frontmatter lists `evidence/wal-trace-runs.jsonl` / `wal-trace-runs-concurrency2.jsonl` as artifacts; the sealed driver writes raw traces under `evidence/wal/raw/<id>/` (per the frozen route layout). Satisfied by making hash-identical immutable copies at the plan-listed paths (sha256 equality verified and recorded on the route). No driver change.

**Total deviations:** 1 token note + 1 logged dormant observation + 1 artifact-layout note. **Impact:** zero — measurement integrity intact (each recipe invoked exactly once, no retries, no evidence rewritten), all seals intact, zero product bytes touched.

## Authentication Gates

None.

## Known Stubs

None — both driver invocations were real measurements against the standing harness; every ledger row is hash-linked to retained raw bytes.

## Handoff notes (Phase 159 / plan 158-04)

- WAL-02 disposition: **DEC-158-WAL (2026-12-07) — permanent bounded non-fix, NOT fixed, zero proof credit; P7 cause class `environment-class`, confidence high**; evidence = 40/40 fresh qualifying normals (20 sequential + 20 concurrency-2), never blended with the historical 40+4.
- Reopening trigger verbatim (also in `manifest.json` `reopenTriggerWAL` and the route): *if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"* — full local recurrence is actionable too; the standing watch remains active.
- Evidence: `evidence/wal-attempts.jsonl` (6 rows: intent/outcome-raw/outcome × 2 launches), `evidence/wal/raw/WAL-SEQ/` + `evidence/wal/raw/WAL-PAIR/` (hash-linked), phase-level trace copies (`evidence/wal-trace-runs.jsonl` sha `e4cdbe97…`, `evidence/wal-trace-runs-concurrency2.jsonl` sha `e924dcb0…`), route decision in `158-ROUTE-WAL.md` observed-outcomes section.
- No fix route opened: no runtime qualification slots spent; 158-04 can close WAL-02 against this decision. D-89 lane untouched (cross-lane lock respected).
- DEF-158-01 (sibling-heuristic false negative) is dormant — must be fixed under a fresh seal before any future `wal-replay` launch.

## Self-Check: PASSED

- `evidence/wal-attempts.jsonl`, both `evidence/wal/raw/<id>/` dirs (3 files each), both phase-level trace copies, `deferred-items.md`, and the appended `158-ROUTE-WAL.md` exist on disk ✓
- Commits `8aeeaff1`, `7f4b1490` present in `git log` ✓
- `audit-wal --stage route` + `--stage batch` re-run green after the route append (`AUDIT_WAL_OK`, exit 0 — sealed prefix hash intact) ✓
- `controls` re-run green after all edits (`CONTROLS_OK`, 60/60) ✓
- Trace copies byte-identical to raw by sha256 ✓
