---
phase: 175-integrated-gate-re-freeze-release
plan: 03
subsystem: release-infra
tags: [milestone-seal, release-tag, v3.27.0, docker-publish, ghcr, baseline-refreeze]

# Dependency graph
requires:
  - phase: 175-integrated-gate-re-freeze-release plan 02
    provides: the green gate row at candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` (3648/3614/0/34, exit 0, digest `7b68e6aa…`, D-06 EMPTY), predicted == observed, the byte-identity proof (1,273 files / `1bfb3fbc…`), and a non-.planning tree identical to the candidate
provides:
  - The v3.27 close entry in `.planning/MILESTONES.md` — prediction beside observation, skip reconciliation, gate row + hygiene, byte-identity figures, the D-18 carried reminder, and the verbatim publish verdict — committed twice per D-03 (seal, then publish follow-up)
  - `.planning/STATE.md` refreshed: carried baseline line now cites the v3.27 freeze (3648/3614/0/34, candidate SHA, digest, allowance +2/−1 ok), progress 5/5 phases / 22/22 plans / 100 %, `[Phase 175]` decision bullet, session continuity
  - `.planning/ROADMAP.md` closed: Phase 175 `[x] (completed 2026-12-12)`, 3/3 plans complete, progress row `3/3 Complete 2026-12-12`
  - `.planning/phases/175-integrated-gate-re-freeze-release/175-RELEASE.md` — pre-tag checks, version-derivation + tag-shape decision, push transcripts, tag object, exact tag message, and the verbatim publish confirmation
  - Annotated tag `v3.27.0` (object `644416fb6611f948578df373841af2b1e034d9e4`) on `f67c8f626159af20c1fe6311756c55bc32e8b3b7` — a `.planning`-only descendant of the measured candidate — with `main` and the tag pushed and docker-publish run 48976027039 concluded `success` recorded verbatim
affects: [/gsd-complete-milestone (writes QUAL-01's REQUIREMENTS flip + PROJECT.md shipped record per the D-18 note), next milestone's house standard (must cite 3648/3614/0/34, candidate SHA, skip digest)]

# Actuals (#2632) — pairs with the plan's estimate (33000 tokens / 3 tasks / high confidence)
actuals:
  tokens: 5578    # chars/4 over the realized 175-03 diff (22,312 chars, 4 files, measured c47fae71..HEAD); the SUMMARY commit adds ~2.5K more
  tasks: 3
  commits: 4      # f67c8f62, 9f53c5dc, bf76d019, + this SUMMARY commit

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Seal precedes tag (D-03): the seal commit is `.planning`-only, the tag lands on it with no intermediate commit, so the tagged non-.planning tree IS the measured candidate's tree — the only way SC5 permits the bump to have landed pre-gate"
    - "Two-commit close entry: the MILESTONES release bullet is committed at seal time without the verdict, then gains the verbatim `gh` fields in the publish follow-up commit (D-11)"

key-files:
  created:
    - .planning/phases/175-integrated-gate-re-freeze-release/175-RELEASE.md (release record: pre-tag checks, pushes, tag object, publish confirmation — all verbatim transcripts)
    - .planning/phases/175-integrated-gate-re-freeze-release/175-03-SUMMARY.md
  modified:
    - .planning/MILESTONES.md (v3.27 Everything Carried close entry above the v3.26 entry; publish verdict appended in the follow-up)
    - .planning/STATE.md (frontmatter + position + metrics row + carried baseline + [Phase 175] decision + session continuity)
    - .planning/ROADMAP.md (phase checkbox, plan list, progress row)

key-decisions:
  - "D-10's `v3.27` read as a minor bump carrying the patch component: tag = `v3.27.0`, not `v3.27` — a non-semver tag would be SKIPPED by docker/metadata-action's `type=semver` (latest-only publish), could not be in sync with package.json 3.27.0, and would contradict the documented v3.26.0 release shape. The decision and its rejected alternative are recorded in 175-RELEASE.md."
  - "The seal commit `f67c8f62` is itself the tagged commit: nothing is committed between seal and tag, so the pre-tag check `git diff --stat <candidate> <tagged> -- . ':!.planning'` is empty by construction and the tagged tree is the measured tree (T-175-09)."
  - "state_head records the HEAD at the time STATE.md was written (the 175-02 docs commit at seal, the 175-03 release-record commit at the follow-up) — the established lag convention from the prior state writes."
  - "174's stale `TBD` metrics row in STATE.md was corrected to `4` while adding the mandated 175 row — same table, disk-verifiable figure."

patterns-established:
  - "checks → push main → annotated tag → push tag → poll gh → record verbatim → follow-up .planning commit + push (tag-exempt per AGENTS.md rule 1)"

requirements-completed: [QUAL-01]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Milestone sealed: MILESTONES v3.27 entry (prediction beside observation, skip reconciliation, gate row, byte-identity, D-18 reminder), STATE carried baseline at 3648/3614/0/34 + candidate SHA, ROADMAP 3/3 Complete — all figures from the gate row; REQUIREMENTS.md and .planning/milestones/ untouched"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: task-1 <verify><automated> → TASK1_VERIFY_OK cand=da66fe9e7a4c… (every grep + the REQUIREMENTS-unchanged / non-.planning-empty / tree-clean / no-tag assertions passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Release identity: annotated v3.27.0 (object 644416fb…) on f67c8f62 — a descendant of the gate-row candidate with an empty non-.planning diff — package.json 3.27.0 at the tag, both main and tag pushed to origin"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: task-2 <verify><automated> → TASK2_VERIFY_OK row=da66fe9e7a4c… tagged=f67c8f62… pkgsync=3.27.0 remote=644416fb… (cat-file tag, tag-list exactly v3.27.0, ls-remote non-empty)"
        status: pass
    human_judgment: false
  - id: D3
    description: "docker-publish conclusion recorded verbatim from gh (run 48976027039 → success, job 150637783261) in 175-RELEASE.md, MILESTONES.md and STATE.md; every commit pushed (origin/main == HEAD, 0 0)"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: task-3 <verify><automated> → TASK3_VERIFY_OK unpushed=empty head-descends-from-tag=yes tree-clean=yes; gh run view 48976027039 → {status: completed, conclusion: success}"
        status: pass
    human_judgment: false
  - id: D4
    description: "The publish verdict itself (the image is live on GHCR under 3.27.0/3.27/latest) — the `gh`-printed job conclusion is `success`, but the human may want to confirm the registry image"
    verification: []
    human_judgment: true
    rationale: "The record cites only gh-printed fields per D-11; whether the pushed image content satisfies the owner is a registry-side judgment no local command can make"
---

# Phase 175 Plan 03: Seal the Milestone Records & Release v3.27.0 Summary

**One-liner:** v3.27 sealed and released — MILESTONES/STATE/ROADMAP closed against the measured gate row (candidate `da66fe9e7a4c…`, 3648/3614/0/34, predicted == observed), annotated `v3.27.0` tagged on the seal commit `f67c8f62` (`.planning`-only descendant, tagged tree = measured tree), branch + tag pushed, and docker-publish run 48976027039 concluded `success` recorded verbatim.

## Performance

- **Duration:** 25 min
- **Started:** 2026-12-12T12:39:57Z
- **Completed:** 2026-12-12T13:05:00Z
- **Tasks:** 3
- **Files modified:** 5 (MILESTONES.md, STATE.md, ROADMAP.md, 175-RELEASE.md, this SUMMARY)

## Accomplishments
- The milestone is sealed: the `## v3.27 Everything Carried (Shipped: 2026-12-12)` entry sits above the v3.26 entry with one dense bullet per phase 171–175, the per-file delta table, `predicted == observed: yes (every axis)`, the skip reconciliation (34 names, digest `7b68e6aa…`, allowance +2/−1 `ok: true`), the gate row + D-14 note, the byte-identity figures (1,273 files / `1bfb3fbc…` / `cmp` silent), the D-18 carried reminder and the milestone-completion-records pointer — every figure sourced from the gate row or the evidence files.
- STATE.md's carried baseline now reads **3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0** citing the v3.27 close, candidate SHA and skip digest; progress is 5/5 phases, 22/22 plans, 100 %; the `[Phase 175]` freeze decision is in Decisions; session continuity updated.
- ROADMAP.md shows Phase 175 `[x] (completed 2026-12-12)`, `3/3 plans complete`, and the progress row `3/3 Complete 2026-12-12`.
- Released `v3.27.0`: pre-tag checks all green (recorded outputs), `main` pushed first (`92dbbda3..f67c8f62`), annotated tag created on the seal commit and pushed (`* [new tag] v3.27.0 -> v3.27.0`), `package.json` 3.27.0 in sync at the tag.
- The publish conclusion is recorded verbatim from `gh`: run 48976027039 (`v3.27.0`) `completed`/`success`, docker-publish job 150637783261 `success`, image `ghcr.io/jmaillot/projects-studio` — carried verbatim into `175-RELEASE.md`, the MILESTONES release bullet and STATE.md's `stopped_at`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Seal the milestone records** - `f67c8f62` (docs) — `.planning`-only confirmed (`git diff --stat HEAD~1 HEAD -- . ':!.planning'` empty); this commit is also the tagged commit
2. **Task 2: Pre-tag checks, push main, tag + push** - `9f53c5dc` (docs) — 175-RELEASE.md with all transcripts
3. **Task 3: Publish conclusion verbatim + push** - `bf76d019` (docs) — publish confirmation + verdict carried into MILESTONES/STATE; pushed (`origin/main == HEAD`, `0 0`)

**Plan metadata:** this SUMMARY commit (docs: complete plan)

## Files Created/Modified
- `.planning/MILESTONES.md` — v3.27 close entry (committed twice: seal, then publish verdict)
- `.planning/STATE.md` — baseline refresh + close (stopped_at names the tag and the verbatim conclusion)
- `.planning/ROADMAP.md` — phase close
- `.planning/phases/175-integrated-gate-re-freeze-release/175-RELEASE.md` — release record, verbatim transcripts
- Tag `v3.27.0` — annotated, object `644416fb6611f948578df373841af2b1e034d9e4`, commit `f67c8f626159af20c1fe6311756c55bc32e8b3b7`

## Decisions Made
- D-10 tag shape: `v3.27.0` (minor bump + patch component) — the rejected `v3.27` alternative and its reason (metadata-action `type=semver` skips non-semver tags) recorded in 175-RELEASE.md
- The tag message names both SHAs — `candidate da66fe9e (tagged tree f67c8f62, non-.planning diff empty)` — plus the observed quadruple and a pointer to 175-GATE.md
- STATE.md `state_head` follows the established convention (HEAD at write time, lagging the enclosing commit)
- 174's stale `TBD` metrics row corrected to `4` alongside the mandated 175 row

## Deviations from Plan

None — plan executed exactly as written. (The seal-time release bullet described the tag in forward-looking sentences and gained its concrete figures — object id, tagged commit, run id, verdict — in the task-3 follow-up commit, the two-commit structure the plan itself specifies for the publish fields.)

## Issues Encountered
- One mid-edit correction: a drafted `state_head` full SHA in STATE.md was written from the short hash guess and immediately verified with `git rev-parse 9f53c5dc` — the guess was wrong (`…2b6658…` vs the real `…5ed55e…`) and was corrected in the same working-tree pass before the follow-up commit. No fabricated SHA entered any commit.

## Authentication Gates

None — `gh` was already authenticated for `jmaillot/Projects-Studio`.

## Known Stubs

None.

## Next Phase Readiness
- The v3.27 milestone is fully sealed and released; `origin/main == HEAD`, the tag is immutable on origin.
- Remaining milestone-completion records (QUAL-01's REQUIREMENTS checkbox/traceability flip, PROJECT.md's shipped record) belong to `/gsd-complete-milestone`, per the D-18 note in the close entry — the record has no silent hole.
- The next milestone's house standard must cite the v3.27 numbers: 3648 tests / 3614 pass / 0 fail / 34 skipped, candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, skip digest `7b68e6aa…` (REQUIREMENTS.md still cites 3576 by design).

## Self-Check: PASSED
