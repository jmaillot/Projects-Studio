---
phase: 190-campaign-close
plan: 08
subsystem: planning-artifacts / release
tags: [v3.30, milestone-audit, release, v3.30.0, seal-commit, docker-publish, campaign-close]
requires:
  - "Measured candidate 219748a4 (release-identity commit from 190-07, gate green at it)"
  - "v3.30-MILESTONE-AUDIT.md with pending Release & Tag Facts / Publish Record sections"
  - "ci.yml docker-publish job triggered by refs/tags/v*"
provides:
  - "Completed v3.30 milestone audit: Requirements Traceability (6 rows SEC-06..SEC-10 + Campaign close), Semgrep Re-sweep Evidence (91 results / 9 errors / 541 files, triage 0/26/65, zero escalated), Integrated Gate (single chained run rc=0 at candidate 219748a4), Release & Tag Facts, Publish Record"
  - "Close-time bookkeeping: PROJECT.md v3.30 shipped record, STATE.md complete (6/6 phases, 24/24 plans, Close Baseline), MILESTONES.md v3.30 entry, ROADMAP.md Phase 190 checked + 8/8 plans"
  - "Release v3.30.0: `.planning`-only seal commit b4ff130d, push of main (79 commits), annotated tag v3.30.0 by explicit seal SHA (object 973d5d3f), docker-publish confirmed success (ghcr.io/jmaillot/projects-studio:v3.30.0)"
affects: ["next milestone (fresh PROJECT.md goals, STATE.md Close Baseline as entry baseline)"]
tech-stack:
  added: []
  patterns: [".planning-only seal commit tree-equal to the gated candidate (tag precedent v3.27/v3.28)", "explicit-SHA annotated release tag", "verbatim run-conclusion recording (failure recorded, not obscured)"]
key-files:
  created: []
  modified:
    - .planning/v3.30-MILESTONE-AUDIT.md
    - .planning/PROJECT.md
    - .planning/STATE.md
    - .planning/MILESTONES.md
    - .planning/ROADMAP.md
decisions:
  - "Tag annotated on the `.planning`-only seal commit b4ff130d (not on candidate 219748a4 directly), following the v3.27/v3.28 precedent; seal's non-`.planning` tree verified equal to the gated candidate tree via `git diff --name-only` before tagging"
  - "Run conclusion `failure` recorded verbatim in the Publish Record with the 5 failing e2e specs named — docker-publish job itself is `success`, which is the plan's publish criterion; e2e is not part of the D-06 gate"
  - "No fabricated history: MILESTONES.md gets exactly one v3.30 entry; the stale v3.27 rows above it stay untouched"
metrics:
  duration: 18min
  completed: 2026-12-17T11:37:00Z
  tasks: 2
  files: 5
status: complete
commits: 2
plan_head_before: cbdb170854e92931404b7d2e229494af0c46c718
plan_head_after: b5b517a16150b112b8962fc487036306c4768467
actuals:
  tokens: 8207
  tasks: 2
  commits: 2
estimate: 48000
---

# Phase 190 Plan 08: Milestone Audit Fill + v3.30.0 Release Summary

**One-liner:** Filled the v3.30 milestone audit from real evidence (traceability, semgrep re-sweep, integrated gate), updated the four bookkeeping docs to shipped state, cut release v3.30.0 via a `.planning`-only seal commit + explicit-SHA annotated tag, and confirmed docker-publish to `ghcr.io/jmaillot/projects-studio:v3.30.0`.

## What Was Built

**Task 1 — Audit fill + bookkeeping (seal commit `b4ff130d`):**

- `v3.30-MILESTONE-AUDIT.md`: `## Requirements Traceability` (6 rows: SEC-06/185, SEC-07/186, SEC-08/187, SEC-09/188, SEC-10/189, Campaign close/190 — each with phase verification report + named regression-test evidence); `## Semgrep Re-sweep Evidence` (local 1.189.0 CLI, `npx semgrep` deviation recorded verbatim, scan SHA `91054854`, exit 0, 91 results / 9 errors / 541 files, dispositions 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated, 4 evidence paths); `## Integrated Gate` (candidate `219748a4`, one chained run 2026-12-17T10:51:24Z → 11:02:23Z, `npm test` 3825/3791/0-fail/34-skip + lint + format:check + build all exit 0). The 20-row disposition ledger stays 20/20 `fixed`; Release & Tag Facts + Publish Record left pending for task 2.
- `PROJECT.md`: v3.30 shipped header, 10 medium + 10 low audit-severity correction (stale "9 medium + 11 low" removed), Phase 190 shipped block, next-milestone scope note, semgrep audit date appended to hygiene reminders.
- `STATE.md`: frontmatter `status: complete`, 6/6 phases, 24/24 plans, `state_head` = candidate; Milestone Phases table replaced (stale 179–182 rows gone, 185–190 all Complete); new `## Close Baseline (v3.30 close)`; five Phase 190 decisions; Session Continuity rewritten to shipped state.
- `MILESTONES.md`: single `## v3.30 SEC-06+ Medium/Low Campaign (Shipped: 2026-12-16)` entry — 6 phases (185–190), 24 plans, per-phase bullets, semgrep + gate + release records. No v3.28/v3.29 entries fabricated.
- `ROADMAP.md`: Phase 190 checked, milestone blurb ✅ shipped 2026-12-16 + release v3.30.0 + 24 plans + ledger pointer, 8/8 plans complete, 190-08 plan line checked.

**Task 2 — Release (`record commit `b5b517a1`):**

- Verified `.planning`-only invariant: `git diff --name-only 219748a4..b4ff130d` = 8 paths, all under `.planning/`.
- Pushed main (`146b4558..b4ff130d`, 79 commits), created annotated tag `v3.30.0` by **explicit seal SHA** (never a relative ref), pushed it.
- Tag facts verified locally + remotely: type `tag`, object `973d5d3fa2c6219789f6b98fcc9d393343e9cd0b`, `v3.30.0^{commit}` = `b4ff130d` = seal, `git ls-remote` object id equal.
- CI run `50041332926` (headBranch `v3.30.0`, headSha = seal): **`docker-publish` job = `success`** → image `ghcr.io/jmaillot/projects-studio:v3.30.0` published. Run conclusion recorded verbatim as **`failure`** (e2e job: 5 failed / 158 passed — details below).
- Filled `## Release & Tag Facts` + `## Publish Record` in the audit with every measured value; audit frontmatter → `status: complete`; pushed main (`b4ff130d..b5b517a1`).

## Verification Results

- Task-1 verify chain: 18/18 checks OK — audit facts (`SEC-06`/`SEC-10`/`semgrep --config auto`/`1.189.0`/`semgrep-triage.md`/`format:check`/`build`), no `_Pending:_` in the three filled sections, ledger 20 rows all `fixed`, PROJECT `10 medium + 10 low` + zero `9 medium + 11 low`, STATE `status: complete` / 6 phases / 24 plans / `v3.30 shipped` / `## Close Baseline (v3.30 close)`, MILESTONES v3.30 heading, ROADMAP Phase 190 checked + `8/8 plans complete` + 8 checked / 0 unchecked plan lines.
- Task-2 verify chain: 8/8 checks OK — audit contains `v3.30.0^{commit}`, `ls-remote`, `docker-publish`, `ghcr.io/jmaillot/projects-studio:v3.30.0`, `success`, `^status: complete`; ledger still 20 rows; no `_Pending:_` in any of the five sections.
- Tag invariants: `^{commit}` = seal (OK), remote object = local tag object (OK), annotated (OK).
- Publish criterion met: `docker-publish` job conclusion = `success`.

## Deviations from Plan

**1. [Rule 3 - Blocking/observed-fact handling] Tag-run overall conclusion is `failure` (e2e job), not `success`**
- **Found during:** Task 2 (CI poll)
- **Issue:** Run `50041332926` concluded `failure` — the `e2e` job failed (`5 failed / 158 passed (12.2m)`): 1× `e2e/flows.spec.mjs:1098` (2FA pending2fa sign-in, 30.0s `toBeVisible` timeouts) and 4× `e2e/time-timer-flows.spec.mjs` 172-02-02 timer-bar specs (:195 deep-link F5 bar, :281 tab-switch teardown, :323 visibilitychange re-derive, :378 one-second tick churn). `docker-publish`, `docker-build`, `build`, `wiki-fence` all succeeded. Prior release v3.29.14's tag run was `success`.
- **Handling:** The plan's publish criterion is the `docker-publish` job conclusion — that is `success`, so the release stands. The run conclusion, failing specs, and prior-run comparison are recorded **verbatim** in the audit's Publish Record (never obscured as "success"). No source/test fix in this plan (forbidden scope: no source/test edits; tag already published — never moved/retagged).
- **Deferred:** the 5 e2e failures go to the next milestone (candidates for /gsd-debug: 1 auth-flow + 4 timer-bar UI specs; unit gate at the same tree was green 3825/0-fail).

No other deviations — plan executed as written.

## Known Stubs

None — this plan produced planning artifacts and release bookkeeping only; no application code paths were created or modified.

## Threat Model Notes

No new security surface: all 5 modified files are `.planning/` bookkeeping. The release itself (tag → docker-publish) reuses the audited pipeline (ci.yml `docker-publish` with semver metadata). The e2e failures observed in the tag run are UI-flow failures, not new trust-boundary surface; they are recorded in the Publish Record and deferred.

## Self-Check: PASSED

- `b4ff130d` seal commit exists (`git log` verified); `b5b517a1` record commit exists and is pushed.
- Tag `v3.30.0` exists locally (`cat-file -t` = `tag`) and remotely (`ls-remote` object `973d5d3f`).
- Audit at `status: complete`, zero `_Pending:_` sections, ledger 20/20 `fixed`.
- Working tree clean at summary time.
