---
phase: 169-webhook-hardening-broken-windows-disposition
plan: 02
subagent: orchestrator-inline
requirements: [WINDOWS-01]
---

# Plan 169-02 — Broken-Windows Disposition — SUMMARY

## Status: COMPLETE

Executed inline by the orchestrator (sequential mode: worktree base-check degraded
ISOLATION to `none` on HEAD/origin divergence #683; plan carries a blocking-human
checkpoint).

## Tasks

### Task 1 — Repair the table/JSON drift (render-only) ✅
- One-off script (`/tmp/opencode/169-02-task1-repair.cjs`, ephemeral per D-05) spliced
  the rendered table with `renderTable(entries)` via a replacer-function replace, written
  tmp+rename in `.planning/`.
- Commit: `2a7721fc` — `fix(169-2): repair WINDOWS.md table/JSON drift (render-only, status-neutral)`
- Verify (plan's automated gate): `repaired 19/0/1/20` — drift predicate true, counters
  unchanged, 4 park-closure lines intact. Status-neutral by design: no adjudication engaged.

### Task 2 — Owner ratification (blocking-human checkpoint) ✅
- The full 19-row evidence table (rows 1–15, 17–20) with proposed dispositions, reasons
  and the three sub-decisions was presented to the owner.
- **Owner answer: "approved as proposed"** — no per-row overrides. Defaults ratified:
  row 15 `waived`; `file` corrections on rows 2/4/19 approved; reasons on `fixed` rows yes.

### Task 3 — Apply the ratified batch + prose corrections ✅
- Script (`/tmp/opencode/169-02-task3-apply.cjs`) re-confirmed open ids = 1–15, 17–20
  before mutating, applied status/reason/resolved_at verbatim, corrected `file` for
  rows 2/4/19 (each path re-`ls`'d immediately before writing — all three exist),
  recomputed counters from entries, `renderLedger`, re-attached trailing park prose
  byte-for-byte, atomic tmp+rename.
- **File fields corrected:** row 2 → `.planning/milestones/v1.2-phases/12-real-file-uploads-and-previews/12-UAT.md`,
  row 4 → `.planning/milestones/v1.3-phases/13-investigation-invariant-pinning/13-DECISIONS.md`,
  row 19 → `.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl`.
  No vetoed/missing paths.
- Commit: `f7d37db2` — `fix(169-2): apply ratified 19-row broken-windows disposition (0/6/14/20)`

## Oracle output (verbatim)

```
oracle 0/6/14/20
no-drift 4
```

`node ~/.config/opencode/gsd-core/bin/gsd-tools.cjs windows status` → open_count 0,
waived_count 6, fixed_count 14, total_count 20; ids exactly 1–20; every entry carries a
row-specific reason (fixed rows included); no deprecated `resolved` status; drift
predicate `extractTableRegion(raw) === renderTable(entries)` passes; 4 park-closure
lines intact; no reason contains a 4+ backtick run.

## Prose corrections (off-by-one)

ROADMAP.md, REQUIREMENTS.md, STATE.md and 169-CONTEXT.md now name the open set as
**rows 1–15 plus 17–20** (row 16 is the already-`fixed` row); every en-dash range that
stopped at row 14 is corrected, and the prose gate (`grep '1–14'` → 0 files;
`grep -Ei 'row 15 (is )?already'` → 0) passes. CONTEXT's D-04 carries the dated line:
"Corrected 2026-12-10 after research: the ledger JSON is authoritative; row 15 is open,
row 16 is fixed." (worded so it does not itself trip the plan's residual-claim gate).

## Deviations

- One gate-vs-mandate wording adjustment: the correction note initially matched the
  plan's own residual-claim regex (`row 15 (is )?already`); reworded to
  "row 15 was already resolved" so the mandated correction line and the mandated
  prose gate both hold. Substance unchanged.
- The ledger CLI was NOT used for mutation (cannot record reasons), per plan — the CLI
  remained the verification surface only.

## Success criteria

- [x] Drift repaired before any status mutation; guard predicate passes
- [x] Owner ratified the batch (checkpoint answered — no silent adjudication)
- [x] All 19 open rows terminal: 13 fixed + 6 waived; row 16 untouched
- [x] Every entry carries a specific reason; no backtick runs; no `resolved` status
- [x] `windows status` reads open 0 / waived 6 / fixed 14 / total 20; ids 1–20
- [x] Trailing park-closure prose intact; no product-code change; no dependency change
- [x] ROADMAP, REQUIREMENTS, STATE, 169-CONTEXT name the 19-row open set (1–15 + 17–20)

Release tagging stays a ship-time step per AGENTS.md — no version change in this plan.
