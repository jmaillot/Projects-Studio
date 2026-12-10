---
phase: 170-integrated-qualification-gate-closure
plan: 06
subsystem: release
tags: [milestone-close, release, docker-publish, qual-01]
requires:
  - 170-03 gate row (candidateSha d7421c67, observed 3576/3542/0/34, exit 0)
  - 170-05 milestone records (ROADMAP/STATE/PROJECT close)
provides:
  - Annotated tag v3.26.0 on 45c398a8, pushed to origin (tag object 505da03a)
  - docker-publish run 48624323322 confirmed success (image ghcr.io/jmaillot/projects-studio)
  - 170-RELEASE.md recording pre-tag checks, push outputs, tag object, publish verdict verbatim
  - PROJECT.md release sentence and STATE.md stopped_at carrying the verdict
affects:
  - Milestone audit (next action — no further plan in this phase)
tech-stack:
  added: []
  patterns: [checks-then-push-then-tag, verbatim-from-gh]
key-files:
  created:
    - .planning/phases/170-integrated-qualification-gate-closure/170-RELEASE.md
  modified:
    - .planning/PROJECT.md
    - .planning/STATE.md
decisions:
  - "Tag message names the tagged commit's short SHA 45c398a8 (the plan's own template substitutes ${CAND:0:8} where CAND is the commit being tagged), not the gate-row candidate d7421c67 the orchestrator context mentioned; the measured tree equality (empty non-planning diff d7421c67→45c398a8) is recorded in 170-RELEASE.md, so the figures the message cites are still the row's observed quadruple. The tag was already pushed when the wording discrepancy was noticed — AC-5 (no delete/retag/move) outranks re-editing the message."
metrics:
  duration: ~15 min
  completed: 2026-12-10
status: complete
actuals:
  tokens: 26000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 45c398a8
plan_head_after: ffe0d9bd
---

# Phase 170 Plan 06: Release v3.26.0 — Tag, Push, Publish Confirmation — Summary

**Tagged `v3.26.0` (annotated, object 505da03a) on the measured candidate's descendant 45c398a8 after the checks→push→tag ordering, pushed it, confirmed docker-publish run 48624323322 concluded `success`, and recorded the verdict verbatim in 170-RELEASE.md, PROJECT.md and STATE.md.**

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Push the closed records and tag v3.26.0 on the measured candidate | 3e8b371c (record; tag itself is not a commit) | 170-RELEASE.md |
| 2 | Confirm the docker-publish run and record its verdict | ffe0d9bd (incl. tag-object-id correction in the record) | 170-RELEASE.md, PROJECT.md, STATE.md |

## Task 1 — Tag facts (all verbatim outputs in 170-RELEASE.md)

- Version re-derived per AC-2 immediately before tagging: latest tag probe → `v3.25.10`; `v3.26*` empty.
- CAND = `git rev-parse HEAD` → `45c398a89a632b750eb9ccf93603e2528c55a66f` (differs from the gate-row candidate `d7421c67…` only by `.planning/` bytes).
- Pre-tag checks all passed: non-planning `git status --porcelain` empty; `git diff --stat d7421c67…45c398a8… -- . ':!.planning'` empty; `git merge-base --is-ancestor` row→CAND OK; `package.json` at CAND reads `3.26.0`.
- `git push origin main` → `855598c1..45c398a8 main -> main`; annotated tag created on CAND; `git push origin v3.26.0` → `* [new tag] v3.26.0 -> v3.26.0`.
- Tag object `505da03a8559d181a2a9eaff79988e7cd0af2935`; tagged commit `45c398a8…`; `git cat-file -t v3.26.0` → `tag`; `git tag --list 'v3.26*'` → exactly one line.
- Tag message: "v3.26 Fix the Candidates — phases 168-170; integrated gate at 45c398a8: 3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0; re-freeze and skip allowance recorded in 170-DECISION-Q1.md".
- No lightweight tag, no `git tag -f`, no force-push, no tag a commit other than CAND.

## Task 2 — Publish verdict (verbatim from `gh`)

- Run found: id **48624323322**, event `push`, headBranch `v3.26.0`, created 2026-12-10T19:07:15Z; polled ~12 min to completion.
- Run: `completed` / `success`. `docker-publish` job (149431348636): **conclusion `success`** — "Log in to GHCR" and "Build and push" both `success`.
- Other jobs: docker-build `success`, e2e `success`, wiki-fence `success`, build `success` (lint/format/build/test all green); flk06-diagnosis & d89-diagnosis `skipped` (not triggered).
- Image reference: `ghcr.io/jmaillot/projects-studio` (per the workflow; the job log's image digest was not printed in the `--json` output, so it is not recorded — only gh-printed figures).
- Records updated: `170-RELEASE.md` gained `## Publish confirmation` (timestamp, run id/URL, job conclusion, image ref, exact gh commands); `.planning/PROJECT.md` v3.26 Current State release sentence now reads "Release v3.26.0 tagged on that candidate; the docker-publish run 48624323322 concluded success (image: ghcr.io/jmaillot/projects-studio) — verdict recorded verbatim from `gh` in `170-RELEASE.md`"; `.planning/STATE.md` `stopped_at` → "v3.26 milestone complete — release v3.26.0 tagged, docker-publish run 48624323322 concluded success".
- Tag unchanged after the verdict: `git rev-parse v3.26.0^{commit}` → `45c398a8…`.

## Deviations from Plan

1. **[Wording conflict, resolved in favor of the plan's template] Tag message cites 45c398a8, not d7421c67.** The plan's action substitutes `${CAND:0:8}` where CAND is defined as the commit being tagged (45c398a8); the orchestrator context said the message "must name … the candidate short SHA d7421c67". The discrepancy was noticed only after the tag was pushed; since AC-5 absolutely forbids deleting/moving/retagging a pushed tag, the tag stands as created. The traceability gap is closed in prose: 170-RELEASE.md records both SHAs and the empty non-planning diff between them, so the cited quadruple is verifiably the gate row's.
2. **[Rule 3 - blocking] Tag-object id corrected in the release record.** 170-RELEASE.md initially carried a not-yet-known tag object id placeholder; the real id `505da03a…` was substituted in the task-2 commit (ffe0d9bd) — the record must be verbatim.
3. **[Note] Post-tag push of main.** The two 170-06 record commits (3e8b371c, ffe0d9bd) were pushed to main after the tag. AGENTS.md's blanket "every push to main → new tag" rule collides with AC-5/no-retag and with the plan's own statement that these `.planning/`-only commits move HEAD past the tag by design; no additional tag was created. Both commits touch only `.planning/` — `git diff --stat d7421c67… v3.26.0^{commit} -- . ':!.planning'` is empty.

## Known Stubs

None.

## Verification Evidence (real outputs)

- Task 1 probe: ancestor OK, non-planning diffstat empty, `type=tag`, exactly one `v3.26*` tag, tagged `package.json` version `3.26.0`.
- Task 2 probe: `PUBLISH_OK docker-publish success`; run id present in 170-RELEASE.md, PROJECT.md (with `docker-publish…success`), and STATE.md; tag commit still `45c398a8…`.
- Post-plan: `git status --porcelain` clean; `git log --oneline` shows ffe0d9bd → 3e8b371c → 45c398a8; exactly one `v3.26*` tag.

## Self-Check: PASSED

- .planning/phases/170-integrated-qualification-gate-closure/170-RELEASE.md: FOUND (committed in 3e8b371c + ffe0d9bd)
- .planning/PROJECT.md, .planning/STATE.md: FOUND, verdict lines committed in ffe0d9bd
- Tag v3.26.0: FOUND (`git cat-file -t` → tag), pushed to origin; commits 3e8b371c, ffe0d9bd FOUND on main
