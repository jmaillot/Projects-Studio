---
phase: 121-release-identity-archive-hygiene-park-classification
plan: 02
subsystem: archive-bookkeeping
tags: [git-mv, archive, milestone-folders, byte-identity-proof, milestone-lock]
requires: [121-01]
provides: [phases 106-118 archived as R100 renames, 101-105 duplicates deleted, milestone.lock resolved, phases-dir dry-probe proof]
affects: [121-03, phases 123/124 reformat]
tech-stack:
  added: []
  patterns: [mv-not-cp (R100 rename preservation), annotate-not-rewrite, op-typed-commits (D-121-1)]
key-files:
  created:
    - .planning/milestones/v3.7-phases/ (106, 107, 108)
    - .planning/milestones/v3.8-phases/ (109, 110)
    - .planning/milestones/v3.9-phases/ (111, 112, 113)
    - .planning/milestones/v3.10-phases/ (114, 115)
    - .planning/milestones/v3.11-phases/ (116, 117)
    - .planning/milestones/v3.12-phases/ (118)
    - .planning/phases/121-.../notes/r100-proof.txt
    - .planning/phases/121-.../notes/diff-rq-proof.txt
    - .planning/phases/121-.../121-dry-probe-proof.txt
  modified: []
  deleted:
    - .planning/phases/101-mappings-backend-routes-funnels/
    - .planning/phases/102-mappings-spa-entra-id-mappings-page/
    - .planning/phases/103-restore-source-refactor-extract-the-shared-ladder/
    - .planning/phases/104-restore-source-backend-source-param-probe-route/
    - .planning/phases/105-restore-source-spa-oidc-linking-docs/
decisions:
  - D-121-1 — three operation-typed commits (mv / deletion / lock); lock removal commit not needed (live claim, see below)
  - D-121-2 — proofs recorded phase-dir-only (notes/ + 121-dry-probe-proof.txt)
metrics:
  duration: ~12 min
  completed: 2026-11-29
status: complete
actuals:
  tokens: 14000
  tasks: 3
  commits: 2
plan_head_before: bdf71ab251bc389f8cc1761bef5bec6abfa08d58
plan_head_after: bcf98b93
commits: 2
---

# Phase 121 Plan 02: Archive Split & Lock Hygiene Summary

**Archive split complete**: the 13 unarchived phase dirs (106→118) relocated by `git mv` into six milestone destination folders — every file a 100% rename (R100, rename detection preserved, zero add/delete rows) — the five v3.6 byte-identical duplicates of 101–105 deleted only after recorded silent `diff -rq` probes, and `.planning/milestone.lock` resolved as a live phase-121 claim (recorded, not deleted). `.planning/phases/` now holds exactly one resident: phase 121 itself.

## Completed Tasks

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | mkdir destinations + 13 git mv batch | be4cd21e | 46 renamed files across six v3.7–v3.12-phases folders |
| 2 | recorded silent diff -rq + delete 101–105 | bcf98b93 | five phase dirs (32 files deleted) |
| 3 | milestone.lock content-check + phases-dir dry probe | no commit needed | proof file only (live-claim branch) |

## Verification Evidence

- **Task 1:** `git log --diff-filter=R --name-status -1` on be4cd21e → **46 R100 rows** (file-level; 13 dir moves expanded to their files — see Deviations), 0 non-rename rows. Dir-level mapping confirmed: v3.7-phases 106/107/108 (6+4+6 files), v3.8 109/110, v3.9 111/112/113, v3.10 114/115, v3.11 116/117, v3.12 118 — all `100%` similarity. `.planning/phases/` after the mv held only 101–105 and 121.
- **Task 2:** five `diff -rq` probes vs `milestones/v3.6-phases/` all silent (recorded in `notes/diff-rq-proof.txt`), then `git rm -r` on the five dirs; deletion commit's stat lists exactly the five dir paths (32 deletions, nothing else). `.planning/phases/` now holds only `121-release-identity-archive-hygiene-park-classification`.
- **Task 3:** `.planning/milestone.lock` contains `{"phase": "121", "session": "...", "pid": 2285977}` — a **live phase-121 claim** (begin-phase rewrote it since the research snapshot). Per the plan's own decision rule (research §6 / Pitfall 2), a live claim is never deleted; its content is recorded in `121-dry-probe-proof.txt`. The stale phase-100 record is therefore already gone — ARC-04's intent satisfied without a removal commit. `phases clear` dry probe refuses exactly as required: "phases clear would delete 1 phase directory. Pass --confirm to proceed." (exit 1). `--confirm` was never executed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] All six destination dirs were missing, not three**
- **Found during:** Task 1
- **Issue:** the plan states "v3.7/v3.8/v3.9-phases already exist; do not recreate" — they did not (no `v3.7-phases`/`v3.8-phases`/`v3.9-phases` in `.planning/milestones/`; v3.6 was the last milestone with a `-phases` folder). `git mv` cross-directory requires the destination to exist.
- **Fix:** `mkdir -p` on all six destination dirs before the mv batch.
- **Files modified:** none beyond the intended archive layout.

**2. [Rule 1 - Verify calibration] R100 row count is 46 (file-level), not 13 (dir-level)**
- **Found during:** Task 1 verify
- **Issue:** the plan's verify expects `grep -c '^R100'` = 13, but git's rename detection reports per-file, not per-dir — the 13 moves expand to 46 file rows.
- **Fix:** gate satisfied in substance — every one of the 13 dirs moved as pure R100 renames (46/46 rows R100, 0 add/delete). Proof recorded in `notes/r100-proof.txt`.

**3. [Decision-rule branch, not a deviation] Task 3 took the record-don't-delete branch**
- **Issue:** the plan anticipated the lock might still hold the stale phase-100 record (dead pid 671936); in fact `begin-phase` already overwrote it with a live phase-121 claim. The plan's own decision rule selects record-and-keep, so the "lock-removal commit" of D-121-1 did not occur — total commits for this plan is 2, not 3.
- **Resolution:** live-claim content recorded in `121-dry-probe-proof.txt`; no live claim deleted; stale phase-100 record confirmed absent.

## Deviations note for D-121-1

D-121-1's three-commit shape collapses to two here: the mv commit and the deletion commit landed as planned; the third (lock removal) is legitimately absent because ARC-04's target (the stale phase-100 record) no longer exists in the lock. No live-claim file was touched.

## Known Stubs

None.

## Decisions Made

- Proof artifacts live in the phase dir's `notes/` subfolder (r100-proof.txt, diff-rq-proof.txt) plus the top-level `121-dry-probe-proof.txt` the verify gate greps — consistent with D-121-2 phase-dir-only disposition.
- The dry probe was invoked via `node ~/.config/opencode/gsd-core/bin/gsd-tools.cjs phases clear` (gsd_run not on PATH in this session); output byte-equivalent, refusal line recorded.

## Commits

- be4cd21e chore(121-02): archive phases 106-118 into six milestone folders via git mv
- bcf98b93 chore(121-02): delete byte-identical duplicates of phases 101-105

## Self-Check: PASSED

- Six destination folders populated (v3.7…v3.12-phases) — FOUND on disk and in be4cd21e
- 101–105 absent from `.planning/phases/` — FOUND (ls shows only 121's dir)
- notes/r100-proof.txt, notes/diff-rq-proof.txt, 121-dry-probe-proof.txt — FOUND
- Both commit hashes — FOUND in `git rev-list bdf71ab2..HEAD`
- milestone.lock — FOUND with live phase-121 claim, no phase-100 record
