---
phase: 158
plan: "04"
subsystem: phase-158-closure
tags: [d89, wal, closure, terminal-records, sc1-unmet, exact-sha-handoff, phase-159]
requires: [158-01, 158-02, 158-03]
provides:
  - Sealed D-89 terminal closure record (environment-class NOT fixed, owner-deadline-applied, candidateSha=null, zero qualification slots) with verbatim reopening trigger
  - Sealed independent WAL terminal closure record (DEC-158-WAL permanent bounded non-fix, candidateSha=null, zero qualification slots) with verbatim Phase 151 trigger
  - `CLOSURE_AUDIT_OK` — both lanes' route/ledger/raw evidence joined read-only, protected sources drift-free
  - Exact-SHA Phase 159 handoff: no candidates exist, no composition, SC1-unmet explicitly carried
affects:
  - Phase 159 (Disposition Ledger & Integrated Qualification) — ingests both sealed records; owns integration, ordinary `npm test`, P9 non-overwriting archive preflight
tech-stack:
  added: [] # zero new runtime dependencies (driver audits + node --test only)
  patterns: [closure-record JSONL rows, append-only route sections below sealed markers, read-only closure audit joining route + ledgers + raw hashes]
key-files:
  created:
    - .planning/phases/158-d-89-wal-dispositions/evidence/wal-qualification.jsonl
    - .planning/phases/158-d-89-wal-dispositions/158-04-SUMMARY.md
  modified:
    - .planning/phases/158-d-89-wal-dispositions/158-ROUTE-D89.md (terminal section below sealed marker only)
    - .planning/phases/158-d-89-wal-dispositions/158-ROUTE-WAL.md (terminal section below sealed marker only)
    - .planning/phases/158-d-89-wal-dispositions/evidence/d89-qualification.jsonl (closure-record append)
decisions:
  - Both lanes terminated on their admissible negative branches — NO candidate exists anywhere in Phase 158: `test/restore-instance.test.mjs` and `server.js` were never edited (conditional files unused); zero `qualify` invocations on either lane; zero proof credit.
  - D-89 closure = DEC-158-D89 owner-deadline-applied (verified controller expiry, never assent); deadline-assigned closure is not owner affirmation; SC1 stays explicitly UNMET and blocks phase acceptance on the repaired-seam criterion (reconcile-gap semantics carried to Phase 159).
  - WAL closure = DEC-158-WAL permanent bounded non-fix on 40 separately accounted valid new normals (never blended with the 40 historical qualifying + 4 controls); standing watch NOT retired; STO-02 untouched.
  - Requirements D89-01 and WAL-02 are complete at requirement level (both definitions admit the terminal non-fix branch with documented triggers); phase acceptance itself is NOT declared here — SC1 retention and the phase gate remain above this plan.
metrics:
  duration: ~8min
  completed: 2026-12-07
status: complete
commits: 2
plan_head_before: 9f3dc286c13456b816d175cc3c5b7f9ef6201b8b
plan_head_after: 40c1fb56ea1759bba75ac409b3f595cd64ea3298
actuals:
  tokens: 5400
  tasks: 3
  commits: 2
---

# Phase 158 Plan 04: D-89 & WAL Dispositions — Terminal Closure Summary

**One-liner:** Both records sealed independently on their admissible negative branches — D-89 environment-class NOT fixed (owner-deadline-applied, SC1-unmet retained) and WAL permanent bounded non-fix (40/40 valid new normals) — with zero qualification slots, zero product bytes touched, `CLOSURE_AUDIT_OK`, and an exact-SHA Phase 159 handoff that contains no candidates to compose.

## Tasks Completed

| Task | Name | Commit | Key files |
| ---- | --------------------------------------------------------------- | ---------- | ------------------------------------------------------------ |
| 158-04-01 | Complete the D-89 disposition through the adjudicated branch (tracer) | `25727c57` | `d89-qualification.jsonl` (closure-record), `158-ROUTE-D89.md` |
| 158-04-02 | Complete the runtime WAL fix lane or confirm the no-fix disposition | `40c1fb56` | `wal-qualification.jsonl` (created), `158-ROUTE-WAL.md` |
| 158-04-03 | Verify protected sources and prepare the Phase 159 exact-SHA handoff | (this docs commit) | `158-04-SUMMARY.md` |

## Verification Results

| Gate | Command | Result |
| ---- | ------------------------------------------------------------- | ------------------------------------------ |
| D-89 terminal | `driver.mjs audit-d89 --stage terminal` | `AUDIT_D89_OK stage=terminal rows=94`, exit 0 (re-run after commit — tracer verify passed end-to-end) |
| WAL terminal | `driver.mjs audit-wal --stage terminal` | `AUDIT_WAL_OK stage=terminal rows=6`, exit 0 (re-run after append) |
| WAL route (regression) | `driver.mjs audit-wal` | `AUDIT_WAL_OK stage=replay rows=6`, exit 0 |
| Skip canary | `env -u GSD_WAL_TRACE -u GSD_WAL_TRACE_RUNS -u GSD_WAL_TRACE_OUT -u GSD_WAL_TRACE_HELD_MODE -u GSD_WAL_TRACE_HOLD_MS node --test test/wal-visibility-trace.test.mjs` | exit 0; exactly one skip; named `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)` with `# SKIP` (0.885 ms); no trace generated |
| Closure audit | `driver.mjs audit-closure` | `CLOSURE_AUDIT_OK`, exit 0 |
| Poll contract (live re-measure) | `grep -c` × 4 | `timeoutMs: 60000` = 3/0 + `setTimeout(tick, 40)` = 1/2 — identical to the locked criterion |

## Phase 159 exact-SHA handoff (P8/P9 — ingest without reconstruction)

### Lane 1 — D-89 (D89-01, SC1)

- **Terminal branch:** environment-class NOT fixed, DEC-158-D89, `owner-deadline-applied` at `2026-12-07T00:12:46Z` (presented 00:11:29Z, cutoff 00:12:29Z, controller `aut_24dd786a00016wLiceGsKqZ6ls`, resume verified 00:36:45Z). **Never owner assent** — deadline-assigned closure; owner free-text reply ("I dont understand, do whats best") retained verbatim as a non-decision.
- **Cause class (P7, exactly one):** `environment-class`, confidence **low** — basis: no discriminating evidence either direction; class follows the Phase 150 precedent + D-04 deadline semantics, not a captured mechanism.
- **Experiment conditions & stage:** frozen 30-slot natural watch (C1-I×10 isolated, C1-R×5 whole-routes, C2-P×15 paired) + one permitted induction consumed on a Boot A setup defect — no red, no bundle, qualification stage never entered (`route-blocked`).
- **Fix SHA:** **none — `candidateSha=null`.** No correction-only candidate exists; zero `qualify` invocations on lane d89 (no red/green/proof/guards slots); zero proof credit.
- **Measured bytes:** `test/restore-instance.test.mjs` sha256 `1694708e47903893c76b9cc18c48f1e26f18539a865c62ed6acf11281af7610d` (byte-identical at task start 00:52:25Z and live tree; poll contract `3/0 + 1/2` active in code); `server.js` untouched this phase (sha256 prefix `d2c191585ade8304`, carrying only the sealed pre-existing FLK-05 delta, never attested anchor-equivalent); sibling pollDb in `test/restore-routes.test.mjs` sha256 `443e9abf9f6ec934a242c414601c39a5a47f2d1a4cca9888f02a0622df2f2f3d` unchanged.
- **Raw links (hash-linked, immutable):** `evidence/d89-attempts.jsonl` sha256 `b9d08214ef7951b5022e192b052ca651f10796b17de9b6ae109e9b6d8f54cdf2` (94 rows); `evidence/d89/raw/` — 31 hash-linked slot dirs; receipt `evidence/d89-checkpoint-DEC-158-D89.json` sha256 `6471a6e86e66938e0a5405b5e3718d5fe77391e15eda968fed143bbfd1a1b851` (+ notes); qualification ledger `evidence/d89-qualification.jsonl` — `route-blocked` row (00:37:19Z) + `closure-record` (Task 158-04-01).
- **Reopening trigger (verbatim):** the next discriminating bundle from either restore family reopens the record
- **SC1: explicitly UNMET — carried, not waived.** No repaired-seam bundle exists (30/30 natural greens, zero reds, induction consumed on a setup defect). **Phase acceptance on the repaired-seam criterion stays blocked** unless a future discriminating bundle (or an explicit owner criteria change) meets it. Phase 159 must carry this gap; it must not attribute any green to Phase 158's D-89 lane.

### Lane 2 — WAL (WAL-02)

- **Terminal branch:** DEC-158-WAL permanent bounded non-fix — the full Phase 147 signature **NOT REPRODUCED** under these exact conditions (local machine, anchor `91f0fc8f`-equivalent bytes, head at evidence capture `8aeeaff1`, node v24.21.0 / sqlite 3.53.4), NOT fixed, no candidate, zero proof credit.
- **Cause class (P7, exactly one):** `environment-class`, confidence **high** — basis: the two complete-qualifying negative batches (40/40 operand-validated rows by `classifyWalRow`/`classifyWalBatch`; a green TAP never decided anything).
- **Experiment conditions & stage:** sealed recipes `WAL-SEQ` (20 sequential, 81.5 s) and `WAL-PAIR` (20 at the exact 147 load shape `--test-concurrency=2` with group-mappings-api, 81.1 s), pinned `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0`, fresh absolute initially-nonexistent outputs, 600 s watchdogs never fired, cross-lane lock held. Replay stage only — qualification never entered.
- **Fix SHA:** **none — `candidateSha=null`.** No runtime edit anywhere in Phase 158 (`db-adapter.mjs` sha256 `ab088cad18f6eee3ac799b4b99a8f0a1d800192fdc4ff2e7789675a34a64ae4f`; `test/wal-visibility-trace.test.mjs` sha256 `626605b127789b519423ea45c580fcd010aaba7cfa2b8c35801ffe4cc2c4e320` — both byte-identical task-start vs live; STO-02 stays closed). Zero `qualify` invocations on lane wal.
- **Counts by cohort (never blended):** fresh Phase 158 = 40 qualifying normals (20 + 20), 0 reproductions, 0 invalid; **historical = 40 qualifying + 4 controls** (provenance only, `158-HISTORICAL.md` §B).
- **Raw links (hash-linked, immutable):** WAL-SEQ stdout `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60`, jsonl `e4cdbe97e690bfe447ddb4cdd01d04f9cbd6ca20ec9e94caedc8bf149cff942d`; WAL-PAIR stdout `4f44e47123941d8ec9b40cb2837b72914f0fd12fee0fe787e7bc9cd8c5462c50`, jsonl `e924dcb07f173b4babd10189aaed943d3e7369e0051802d12b9dddb2809f1260`; ledger `evidence/wal-attempts.jsonl` sha256 `3c3800d1e868b02be1629edb698e3144cd744e98e7fc6399417af97b706d4770` (6 rows); qualification `evidence/wal-qualification.jsonl` — single `closure-record`.
- **Reopening trigger / standing watch (verbatim; also `manifest.json` `reopenTriggerWAL`):** if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"
- **Full local recurrence remains actionable; the standing watch is NOT retired.**

### Composition (P9)

- **Exact correction-only candidates: none — from either lane. There is no local composition.** Phase 159 owns integration of the two sealed records into the disposition ledger, the unchanged ordinary `npm test` gate, and the P9 non-overwriting archive preflight. Phase 153 baseline counts are comparison history only (never a new denominator). Phase 159 must not attribute any integrated green to Phase 158.

## Deviations from Plan

**1. [Token note, no fix] `D89_TERMINAL_AUDIT_OK` / `WAL_TERMINAL_AUDIT_OK` in the plan's fails_when clauses**
- The driver's actual tokens are `AUDIT_D89_OK stage=terminal` / `AUDIT_WAL_OK stage=terminal` (Wave 0 naming, same class as plans 02/03). Exit codes + stage labels were used as the gate; tokens documented here. Not a behavior deviation.

**2. [Plan-artifact note] Conditional source files never used**
- `test/restore-instance.test.mjs` and `server.js` were listed as conditional fix surfaces. Both lanes terminated on admissible negative branches, so the qualification bars never admitted a correction — the files remain byte-untouched and the exact-SHA handoff records `candidateSha=null` for both lanes. This is the plan's designed negative path, not a deviation.

**Total deviations:** 2 notes, 0 fixes. **Impact:** zero — all seals intact, both terminal audits + closure audit green, zero product bytes touched, zero qualification slots spent on either lane.

## Authentication Gates

None.

## Known Stubs

None. All closure records are backed by hash-linked raw evidence; no placeholders, no unwired data.

## Threat surface scan

No new security-relevant surface: no endpoints, auth paths, file access patterns or schema changes were added — this plan appended evidence records and route sections only (T-158-09/10/11/SC mitigations verified by the terminal + closure audits revalidating identities, raw hashes, protected paths and secret-free durable text).

## Self-Check: PASSED

- `evidence/wal-qualification.jsonl` (new), `evidence/d89-qualification.jsonl` (2 rows), both route files with terminal sections, and this SUMMARY exist on disk ✓
- Commits `25727c57`, `40c1fb56` present in `git log` ✓
- `audit-d89 --stage terminal`, `audit-wal --stage terminal`, `audit-closure` re-run green after all edits (exit 0 each) ✓
- Skip canary re-run with all `GSD_WAL_TRACE*` scrubbed: exit 0, exactly one `# SKIP` on the named N=20 case, no trace generated ✓
- Protected paths clean (`git status` empty on db-adapter.mjs / server.js / test/); live hashes byte-identical to task-start attestation ✓
