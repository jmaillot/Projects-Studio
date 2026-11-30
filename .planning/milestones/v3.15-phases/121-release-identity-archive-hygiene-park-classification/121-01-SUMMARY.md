---
phase: 121-release-identity-archive-hygiene-park-classification
plan: 01
subsystem: release-bookkeeping
tags: [changelog, version-bump, guard-test, tag-annotation]
requires: []
provides: [3.13.0 release record, release-identity guard test]
affects: []
tech-stack:
  added: []
  patterns: [npm-version-bump-over-manual-edit (D-121-5), annotate-not-rewrite (D-119-6), disprovable-guard-test]
key-files:
  created:
    - test/release-identity.test.mjs
    - .planning/phases/121-.../notes/red-run-{1,2,3,4}-*.txt
  modified:
    - CHANGELOG.md
    - package.json
    - package-lock.json
    - .planning/milestones/v3.13-ROADMAP.md
decisions:
  - D-121-4 — three atomic commits: state → guard test → tag annotation
  - D-121-5 — bump via `npm version 3.13.0 --no-git-tag-version`, not manual edits
metrics:
  duration: ~20 min
  completed: 2026-11-29
status: complete
actuals:
  tokens: 16000
  tasks: 3
  commits: 3
plan_head_before: ab2f6cd18132f9ad0fe13232b5996aeeb16f7212
plan_head_after: 48ff728c
commits: 3
---

# Phase 121 Plan 01: Release Identity Summary

**3.13.0 release record established**: CHANGELOG entry transcribed from MILESTONES.md §v3.13, the 3.12.0/3.6.0 lock split-brain healed to a uniform 3.13.0 triple via `npm version --no-git-tag-version`, a disprovable four-surface guard test shipped with recorded red runs, and the v3.13 tag/version discrepancy annotated in the milestone roadmap with the tag untouched.

## Completed Tasks

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | CHANGELOG 3.13.0 entry + npm version bump | 410ad5e8 | CHANGELOG.md, package.json, package-lock.json |
| 2 | release-identity guard test + recorded red runs | 2062f429 | test/release-identity.test.mjs |
| 3 | v3.13 tag discrepancy annotation | 48ff728c | .planning/milestones/v3.13-ROADMAP.md |

## Verification Evidence

- `node -p "require('./package.json').version"` → `3.13.0`; lock root + `packages[""]` both `3.13.0` (node check exit 0)
- `node --test test/release-identity.test.mjs` → 1 pass / 0 fail, exit 0
- `grep -c '3.14.0'` → 0 in package.json and CHANGELOG.md (the 3 package-lock hits are the `pg-pool` dependency pin, not the project version)
- `git rev-parse v3.13` → `3f58550c3350c546f83b6946242439926e214ff7` before and after all three commits (SC 5 baseline held; no re-point)
- CHANGELOG diff = exactly the three version fields + the new entry (verified via `git diff --stat`)

## SC 2 Disprovability — Recorded Red Runs

Red-run outputs live in `.planning/phases/121-release-identity-archive-hygiene-park-classification/notes/` (phase-dir-only per D-121-2):

| Run | Mutation (single field) | Result | Recorded |
| --- | ----------------------- | ------ | -------- |
| 1 | package.json `.version` → 3.12.0 | exit 1, cites REL-01/D-121-5 | red-run-1-package-json.txt |
| 2 | package-lock root `version` → 3.12.0 | exit 1, cites REL-02/D-121-4 | red-run-2-lock-root.txt |
| 3 | package-lock `packages[""].version` → 3.12.0 | exit 1, cites REL-02/D-121-5 | red-run-3-lock-packages.txt |
| 4 (bonus) | CHANGELOG first heading `[3.13.0]` → `[3.12.0]` | exit 1, cites REL-03/D-121-4 | red-run-4-changelog-heading.txt |

All mutations reverted; post-run `node --test` green and lock fields re-verified `3.13.0 3.13.0`.

**Executor note (honesty):** the first attempt at red run 3 mutated the lock ROOT field (same as run 2) because a stale-3.6.0 sed no longer matched after Task 1's bump; a second attempt sed'd a non-existent `3.6.0` and recorded a false PASS. Both were caught by inspecting the recorded output and the live lock fields; run 3 was redone by line-targeting `packages[""]` (`sed 9s/…`) and verified red with the correct decision-cited message before reverting. The final notes file contains only the valid red run.

## Deviations from Plan

None — plan executed as written. (The red-run-3 retry above was a correction of the executor's own mutation script within Task 2's acceptance criteria, not a plan deviation.)

## Decisions Made

- Red-run notes stored under the phase dir's `notes/` subfolder rather than inline in VERIFICATION — consistent with D-121-2's phase-dir-only disposition.
- CHANGELOG bullets: PK-01/02 condensed to the picker pattern + cascade-guard rationale; PK-03 covers the Instance-Roles family + flush-left governance tables; SF-03 and SF-04 merged into one bullet. No content invented beyond MILESTONES.md/PROJECT.md.

## Commits

- 410ad5e8 feat(121-01): CHANGELOG 3.13.0 entry + npm version bump to 3.13.0
- 2062f429 test(121-01): release-identity guard test asserting the four version surfaces agree
- 48ff728c docs(121-01): annotate v3.13 tag / version discrepancy in the milestone roadmap

## Self-Check: PASSED

- test/release-identity.test.mjs — FOUND (committed in 2062f429)
- CHANGELOG 3.13.0 entry — FOUND (grep count 1)
- All three commit hashes — FOUND in `git log ab2f6cd1..HEAD`
- v3.13 tag — FOUND unchanged at 3f58550c…
