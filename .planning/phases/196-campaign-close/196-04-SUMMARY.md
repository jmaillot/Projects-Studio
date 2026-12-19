---
phase: 196-campaign-close
plan: 04
subsystem: release-close
tags: [release, tagging, ci-observation, milestone-closure]
requires:
  - 196-03 (integrated gate + release-identity candidate 07c4569c)
provides:
  - annotated tag v3.31.0 on origin at the gated candidate
  - observed publish record (run 50509049721)
  - closed v3.31 milestone bookkeeping (REQUIREMENTS/STATE/PROJECT/MILESTONES/ROADMAP)
affects: []
tech-stack:
  added: []
  patterns: [explicit-SHA tagging, plain-cell audit records, .planning-only close commits]
key-files:
  created:
    - .planning/phases/196-campaign-close/196-04-SUMMARY.md
  modified:
    - .planning/v3.31-MILESTONE-AUDIT.md
    - .planning/STATE.md
    - .planning/PROJECT.md
    - .planning/MILESTONES.md
    - .planning/ROADMAP.md
decisions:
  - Tag created by explicit 40-hex candidate SHA from the audit Integrated Gate row, never a relative ref (v3.29.4 ghost-CI precedent)
  - One-way tag push executed only after explicit user Proceed at the checkpoint:decision
  - Publish conclusions recorded verbatim; overall failure (unrelated e2e) never healed by re-tagging
metrics:
  duration: ~35 min
  completed: 2026-12-19
  commits: 2
  plan_head_before: cdf845c5b4032cd7a5bf430b6b13e7902395f744
  plan_head_after: 71228737
actuals:
  tokens: 3500
  tasks: 1
  commits: 2
status: complete
---

# Phase 196 Plan 04: v3.31.0 Release Sequence + Milestone Closure Summary

Annotated tag v3.31.0 created by explicit candidate SHA and pushed; tag-triggered CI observed with docker-publish success; audit release/publish records filled from observations; v3.31 milestone bookkeeping closed and pushed.

## What Was Done

Resumed from the resolved blocking-human checkpoint (user selected Proceed at the checkpoint:decision). Tasks 1-2 were complete before this session (main pushed 3be94da0..cdf845c5; checkpoint approved for candidate 07c4569c6596b75fdc9ec1b68ec74a49bd4b5611). Executed Task 3 in full:

### Part A — tag and verify
- Re-extracted CAND from the audit Integrated Gate row: 07c4569c6596b75fdc9ec1b68ec74a49bd4b5611 (40-hex, explicit).
- `git tag -a v3.31.0 -m "v3.31.0 — Needs-Validation Verdicts: NV1–NV8 fixed, 26 CI actions pinned, 195 review closed" 07c4569c6596b75fdc9ec1b68ec74a49bd4b5611`
- Verified locally: `git cat-file -t v3.31.0` = tag; `git rev-parse 'v3.31.0^{commit}'` = candidate (exact equality).
- Pushed: `git push origin v3.31.0` → `[new tag]`; `git ls-remote origin refs/tags/v3.31.0` = 48a70f945a5b5218bc7986a7755af1a41e9088bf, matching `git rev-parse v3.31.0` (local == remote).

### Part B — observe the publish run
- `gh run list --repo jmaillot/Projects-Studio --limit 3`: tag-triggered run **50509049721** (CI, push v3.31.0, 2026-12-19T16:08:08Z).
- `gh run watch 50509049721 --exit-status` → completed; `gh run view 50509049721 --json conclusion,jobs`:
  - Overall run conclusion: **failure**
  - Job conclusions: wiki-failure success, docker-build success, build success, **e2e failure**, d89-diagnosis skipped, flk06-diagnosis skipped, **docker-publish success**
- `gh run view --log` confirmed the docker-publish build-push metadata: image **ghcr.io/jmaillot/projects-studio:3.31.0** (also :3.31, :latest), "Build and push" step succeeded.
- e2e failure detail (from --log-failed): 4 failed in e2e/time-timer-flows.spec.mjs (172-02-02 cases, lines 195/281/323/378), 159 passed — same unrelated e2e pattern as the v3.30.1 release run. Recorded in the Publish Record Notes; no re-tag performed (per AGENTS.md immutability rule).

### Part C — audit filled (plain cells)
- `## Release & Tag Facts`: Tag v3.31.0 (annotated) | object SHA 48a70f945a5b5218bc7986a7755af1a41e9088bf | target commit = candidate | Tagger Jérémy Maillot <jeremymaillot@gmail.com> — 2026-12-19 17:08:01 +0100 | local==remote | version sync (package.json 3.31.0, lockfile root + packages[""] 3.31.0, REL-01 pin, CHANGELOG ## [3.31.0]) | push confirmed (main cdf845c5 before tag; tag [new tag]).
- `## Publish Record`: run 50509049721 (URL + head sha) | overall conclusion failure | docker-publish job conclusion success | published image ghcr.io/jmaillot/projects-studio:3.31.0 | Notes (overall failure via e2e only; no re-tag).
- Integrated Gate and all other audit sections untouched.

### Part D — closure bookkeeping
- **REQUIREMENTS.md**: CLOSE-01 already `[x]` with traceability `| CLOSE-01 | Phase 196 | Complete |` (ticked by 196-03's record commits — verified, no edit needed).
- **STATE.md**: frontmatter `status: complete`, `state_head: 07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` (tagged candidate), stopped_at = v3.31 shipped; progress 6/6 phases, 20/20 plans; `## Milestone Phases` row 196 → Complete 2026-12-19; new `## Close Baseline (v3.31 close)` (candidate, gate facts, release tag + publish facts, 8/8 ledger); `### Blockers` — all 5 bullets resolved/annotated (191-01 CHANGELOG links healed 196-02, 194 residual recorded in the v3.31 residual ledger, IN-02 operator note closed, 195 findings fixed 196-02, release done); new `### Decisions (Phase 196, 2026-12-19)` bullets; Session Continuity updated.
- **PROJECT.md**: header refreshed to v3.31 SHIPPED; shipped v3.31 paragraph appended (8 leads fixed, CI pins, gate facts, tag + publish record, audit link).
- **MILESTONES.md**: `## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19)` prepended above `## v3.30` with release line, phase summary, per-phase accomplishments, audit link.
- **ROADMAP.md**: milestone header ✅ shipped v3.31.0; Phase 196 summary line ticked (completed 2026-12-19); all four 196 plan-list entries + wave entries ticked; `**Plans**: 4/4 plans complete (196-01..196-04)`; `**Release**: v3.31.0 — …` added; progress row `| 196. Campaign Close | 4/4 | Complete | 2026-12-19 |`. No edits to phases 191–195.

### Part E — final checks and close commit
- Archive immutability: `git status --porcelain -- .planning/milestones` empty; `git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` exits 0; NEEDS-VALIDATION.md untouched.
- No `Pending — filled by plan 196-04` markers remain; post-gate diff (candidate → HEAD) is `.planning`-only.
- Close commits: `adf4056e` docs(196-04): record v3.31.0 release, publish record, and milestone closure; `71228737` docs(196-04): align MILESTONES v3.31 heading with the close-record artifact spec (heading initially written as "(Shipped: 2026-12-19; v3.31.0 2026-12-19)" which broke the plan's exact-string verify grep T11; corrected to the plan-specified exact heading with the release detail moved into the body). Both pushed to origin/main (cdf845c5..71228737). `.planning`-only push — exempt from a new tag per AGENTS.md; no second tag created.
- Plan's full 18-check automated verify: ALL PASS (T1–T18).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] MILESTONES.md heading did not match the plan's exact-string verify grep**
- **Found during:** Task 3 (final verify, check T11)
- **Issue:** heading written as `## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19; v3.31.0 2026-12-19)`; the plan's `<verify>` greps the exact string `## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19)`
- **Fix:** heading set to the exact plan-specified string; release detail moved to a **Release:** body line
- **Files modified:** .planning/MILESTONES.md
- **Commit:** 71228737

No other deviations. CLOSE-01 was already ticked by 196-03, so the REQUIREMENTS.md edit in Part D step 11 was a no-op verified by grep rather than an applied edit.

## Commits

- adf4056e — docs(196-04): record v3.31.0 release, publish record, and milestone closure (5 files, +73/−27)
- 71228737 — docs(196-04): align MILESTONES v3.31 heading with the close-record artifact spec (1 file, +2/−1)

(Tag object 48a70f945a5b5218bc7986a7755af1a41e9088bf is not a plan commit — it is the release artifact.)

## Verification

All 18 checks of the plan's `<verify><automated>` passed at 71228737, including: annotated tag type, `^{commit}` == candidate equality, remote tag ref, both audit records present with zero pending markers, REQUIREMENTS CLOSE-01 `[x]` + Complete, STATE status complete + v3.31 Close Baseline, MILESTONES v3.31 Shipped heading, ROADMAP 4/4 Complete row + Release line, clean tree, archive byte-identity, post-gate diff `.planning`-only, HEAD ancestor of origin/main.

## Known Stubs

None — no stubs introduced; all records cite observed git/gh facts.

## Source Audit

GOAL: SC5 release sequence per repo tagging rule — DONE. REQ: CLOSE-01 — Complete (traceability). RESEARCH: 196-RESEARCH.md release pitfalls (explicit-SHA tagging, verbatim gh recording, no re-tag on failure) — followed. CONTEXT: v3.30 close precedent (190-14-SUMMARY.md) — release facts and publish-record shapes mirrored.

## Self-Check: PASSED

- All 6 output files found on disk; all 3 plan commits found in git log; tag v3.31.0 verified as type `tag` pointing at the gated candidate.
