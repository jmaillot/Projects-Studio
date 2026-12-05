---
phase: 147-ci-stabilization-green-baseline-close-out
plan: "04"
subsystem: testing
tags: [ci, github-actions, release-tagging, docker-publish, baseline]

requires:
  - phase: 147-03
    provides: Release-candidate 3.21.5, x20 isolated proof, lint/format gates, self-checked plan
provides:
  - Coordinated publication: main at 680cb4c7, annotated tag v3.21.5 at f326fde1
  - Exact-SHA CI evidence (tag run fully green incl. docker-publish and French catalogue smoke)
  - Retained red main-run record (D-89 pollDb timeout flake, not rerun-masked)
affects: [phase-closure, release-management, flake-adjudication]

actuals:
  tokens: 5200
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["publication-then-verify: tag free recheck immediately before push, fast-forward assert, exact-SHA run selection"]

key-files:
  created:
    - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-04-SUMMARY.md
  modified:
    - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md
    - .planning/STATE.md
    - .planning/ROADMAP.md

key-decisions:
  - "No CI rerun after red main-run npm test — plan forbids rerun-masking; flake evidenced green at identical bytes via tag run"
  - "Tag targeted f326fde1 (measured source) per plan intent; main tip 680cb4c7 is docs-only (non-planning diff empty)"

patterns-established:
  - "Exact-SHA CI selection via gh run list --commit, attempt recorded, smoke log marker quoted verbatim"

requirements-completed: [CI-01, HYG-01]

duration: 40min
completed: 2026-12-05
status: complete
---

# Phase 147 Plan 04: Close-out publication Summary

**Coordinated publication of main `680cb4c7` + tag `v3.21.5` → `f326fde1`, with exact-SHA CI green (5/5 jobs incl. GHCR docker-publish and French catalogue smoke) on the candidate and a retained, non-rerun-masked red record for the docs-only main-tip run.**

## Performance

- **Duration:** ~40 min (CI polling dominated)
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Owner approval (approve) executed as coordinated publication: fast-forward main push and annotated tag `v3.21.5` pushed atomically after pre-push rechecks (tag free, FF OK, non-planning diff empty).
- Exact-SHA CI verified: tag run 47521561058 attempt 1 — build, e2e, wiki-fence, docker-build, docker-publish all success; smoke log `ok: served /assets/fr-CRmj4mnn.js contains the French catalogue marker`.
- Red main-run (47521563470) recorded with full log trace: D-89 `pollDb timeout` flake in restore-instance at identical non-planning bytes — no rerun, open for owner adjudication.

## Task Commits

1. **Task 1: Undisturbed close-out run + baseline sync** - `680cb4c7` (docs) — from prior executor run
2. **Task 2/3: Publication + CI verification evidence** - this commit (docs: 147-EVIDENCE post-approval section)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] docker-publish is a ci.yml job, not a standalone workflow**
- **Found during:** Task 3 polling
- **Issue:** Poller expected a separate docker-publish workflow; AGENTS.md rule 5 wording suggested one. It is a job inside ci.yml, skipped when build fails.
- **Fix:** Verified docker-publish job success within the tag CI run instead.
- **Verification:** `gh run view 47521561058` jobs all success.

**2. [Deviation - red external evidence] Main-tip CI run failed on a timeout flake**
- **Found during:** Task 3
- **Issue:** Run 47521563470 build job red: test/restore-instance.test.mjs:540 D-89 `pollDb timeout` (1 fail of 3371) at `680cb4c7`, a docs-only commit whose non-planning bytes equal the green candidate `f326fde1`.
- **Fix:** None applied (plan forbids rerun-masking). Recorded as retained red evidence; exact-SHA green proven by tag run 47521561058 at identical source bytes.
- **Verification:** non-planning diff exit 0 between both SHAs.

---

**Total deviations:** 1 blocking fix + 1 documented red-evidence deviation.
**Impact on plan:** Publication and candidate CI green achieved; the main-tip red is honestly recorded rather than masked — phase claims candidate green, not main-tip green.

## Issues Encountered
- None beyond the recorded flake (handled above).

## User Setup Required
None - publication executed under explicit owner approval.

## Next Phase Readiness
- Phase close-out evidence complete except the owner decision on the retained main-tip flake (defer, or requalify on next push).
- GHCR image for v3.21.5 published; release tagging rules satisfied for this session.

---
*Phase: 147-ci-stabilization-green-baseline-close-out*
*Completed: 2026-12-05*
