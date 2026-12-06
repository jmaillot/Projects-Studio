---
phase: 153-close-out-gate-release-publication
plan: "03"
subsystem: release-publication
tags: [release, v3.22, publication, ci-verification, ghcr, closed-accepted, d89, environment-class, audit-handoff]
requires:
  - "Owner approval recorded at checkpoint (verbatim: approve feefd23b… v3.22)"
  - "153-EVIDENCE.md §0–§5 fully green local ledger at frozen candidate feefd23bc89e2b1f714a3b557de7074cfdb407f3"
  - "Owner close-out decision recorded (verbatim: Accept & close out — D-89 CI-load recurrence accepted as environment-class)"
provides:
  - "Release refs FINAL: main = feefd23bc89e2b1f714a3b557de7074cfdb407f3, annotated v3.22 (object 4ae56f19, peeled == candidate), one atomic push 2026-12-06T09:57:22Z exit 0 — never moved, no retag/force/rerun/cleanup"
  - "Immutable GHCR proof: index digest sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68, OCI revision == candidate, latest resolves to same digest"
  - "First-attempt CI evidence for both push runs: tag run 47635835715 fully green; main run 47635835842 red on the retained D-89 site — recorded as environment-class evidence, owner-accepted"
  - "Closure RELEASED (§7) — publication stands on tag-run green + digest/OCI provenance; the red is documented retained, never relabeled fixed"
  - "Close-out executed (§8): PROJECT/STATE shipped-baseline synced at 3384/3351/0/33 with the D-01 named-skip rule; audit handoff for /gsd-audit-milestone v3.22 released per D-14"
affects:
  - "Milestone v3.22 close-out — CLOSED-ACCEPTED; next step for the orchestrator: /gsd-audit-milestone v3.22 (post-publication, signs its own outcome)"
  - "Next milestone: D-89 diagnosed-and-retained (four hypotheses unresolved, poll contract 3/0 + 1/2, terminal bundle → @jmaillot) + upload isolation (isolated-result-unknown) carried forward; Phase 147 WAL watch carried separately"
key-files:
  created:
    - .planning/phases/153-close-out-gate-release-publication/153-03-SUMMARY.md
  modified:
    - .planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md
    - .planning/PROJECT.md
    - .planning/STATE.md
tech-stack:
  added: []
  patterns:
    - "One atomic push of frozen candidate + annotated minor tag (D-02/D-05), then exact-SHA first-attempt CI verification (D-08)"
    - "Provenance via immutable digest + OCI revision (registry emitted only latest, as disclosed §5g)"
    - "Owner-adjudicated environment-class acceptance releases a D-07 hold without relabeling the retained finding"
decisions:
  - "Executed the push after live recheck confirmed every approval-scope assumption unchanged (§6a)"
  - "Held closure on the main-run red per D-07/D-08 — no rerun, no retag, no force, no cleanup; published side effects disclosed and preserved (§6f)"
  - "Owner adjudication (§7): the D-89 CI-load recurrence is environment-class evidence supporting the retained disposition — finding stays RETAINED; closure released on tag-run green + digest provenance"
  - "Close-out (§8): shipped-baseline sync per plan text with ROADMAP.md excluded (orchestrator-owned); data-v pin corrected 95 → 96 (candidate-read authoritative); audit routing released per D-14"
metrics:
  duration: ~90 min total (push session ~38 min + decision-record/close-out/finalization session)
  completed: 2026-12-06
  tasks: 3
status: complete
outcome: closed-accepted
estimate:
  tokens: 11393
  tasks: 3
actuals:
  tokens: 7500
  tasks: 3
  commits: 4
plan_head_before: 42c2566543e4eb8b89b50ad5d49c5e2407436932
plan_head_after: 9334047d
---

# Phase 153 Plan 03: Publication + Verification + Close-Out Summary

**Approved atomic push of candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` executed exactly once (main + annotated v3.22, exit 0); provenance proven by immutable digest + OCI revision; the main-push CI run's single red (retained D-89 site under CI load) was escalated, adjudicated by the owner as environment-class evidence ("Accept & close out"), and the closure was released — close-out executed with the red documented as RETAINED, never relabeled fixed.**

## What Happened

### Task 153-03-01 (pre-decision, commit 42c25665 — prior session)
Approval bundle §5 recorded; owner resolved the blocking-human checkpoint with verbatim `approve feefd23b… v3.22`.

### Task 153-03-02: Publish + verify (commit 85de4a1d — ledger §6)

**Push (§6b):** Pre-push recheck confirmed all assumptions identical (origin/main `b96da02d` strict ancestor, tag absent local+remote exit 2, tree clean, product bytes == candidate, versions 3.22.0). Created annotated `v3.22` (`4ae56f19c483620d213bf707dc9c0ab0b599ff50`, peeled == candidate, exact §5b annotation), then **exactly one** `git push --atomic origin feefd23b…:refs/heads/main refs/tags/v3.22:refs/tags/v3.22` at 2026-12-06T09:57:22Z → exit 0. Remote main = tag object = peeled = candidate verified.

**CI (§6c):** Both original first-attempt runs identified at the exact SHA (createdAt 09:57:27Z, distinct IDs):
- **Tag run 47635835715 (headBranch v3.22): SUCCESS** — build (lint/format/build/npm test all success), e2e, wiki-fence, docker-build (health-wait + French catalogue marker found), docker-publish success.
- **Main run 47635835842 (headBranch main): FAILURE** — `build`/`Run npm test` failed with exactly **one** red: the retained **D-89 site** `89-05 DR route phrase matrix (D-89-27/P8; D-89-22)` at `test/restore-instance.test.mjs:617` — `pollDb timeout`, 60 000 ms deadline exhausted (1492 ticks), the historical load/timing signature. Footer: tests 3384 / pass 3350 / **fail 1** / cancelled 0 / skipped 33. e2e, wiki-fence, docker-build (French marker found) green; docker-publish skipped by design. No rerun substituted (D-08); first-attempt failure excerpts preserved verbatim in ledger §6d.

**GHCR (§6e):** `DOCKER_METADATA_OUTPUT_TAGS` = `ghcr.io/jmaillot/projects-studio:latest` only (no semver aliases — the disclosed §5g state, not a failure). Pushed index digest **`sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68`**; registry-reported digest exact match; runnable `linux/amd64` config carries `org.opencontainers.image.revision == feefd23bc89e2b1f714a3b557de7074cfdb407f3`; `latest` resolves to the same digest.

**Interim verdict (§6f): CLOSURE HELD per D-07/D-08** — SHA equality chain achieved; CI proof incomplete on the main run; hold escalated to the owner with §6d first-attempt evidence. No rerun, retag, force, or cleanup at any point.

### Owner adjudication (§7, commit 2a0f5ef9 — this session)
Owner resolved the blocking-human checkpoint verbatim: **`Accept & close out`**. The D-89 CI-load recurrence is recorded as **environment-class evidence supporting the retained disposition** — quiet under normal local load (§1), red under CI runner load, matching the Phase-150 load/timing signature. Consequences, exactly as bound by D-10/D-13:
- **D-89 (FLK-02) stays diagnosed-and-retained** — RETAINED, never relabeled fixed; four hypotheses remain unresolved; poll contract (3/0 + 1/2) preserved; next terminal bundle still routes to @jmaillot.
- **Upload-failure isolation remains `isolated-result-unknown`** (D-13), routed to the next milestone unchanged; Phase 147 WAL watch carried separately.
- **Closure RELEASED:** publication stands on the tag-run green (47635835715, all required jobs incl. docker-publish) + immutable digest/OCI revision proof; the red is documented retained evidence, not concealed.
- No remote effects authorized — all published refs final.

### Task 153-03-03: Close-out baselines + audit handoff (§8, commit 9334047d — this session)
With the hold released, executed per plan text:
- **PROJECT.md Current State:** v3.22 shipped record (tag `v3.22` → `feefd23b…`, digest `sha256:4b1e1a45…`, OCI revision == candidate), measured baseline **3384 tests / 3351 pass / 0 fail / 33 skipped** with the D-01 named-skip rule (32 + `GSD_WAL_TRACE`), D-89 retained + STO-02 "no adapter change required" preserved, single ledger linked.
- **STATE.md:** status `closed_accepted`; baseline synced (CI-load recurrence documented as non-baseline, footer 3384/3350/1/0/33); pins line corrected **data-v 95 → 96** (candidate-read pin authoritative per §4c — planning-only accuracy fix the plan mandates); held blocker resolved with the owner decision; audit handoff recorded.
- **ROADMAP.md: NOT modified** — orchestrator-owned per execution dispatch (its `GSD_WAL_TRACE` skip rule verified present, read-only `grep -c` = 1).
- **Audit handoff (D-14):** orchestrator routes **`/gsd-audit-milestone v3.22`** now — publication verified, close-out recorded. The audit is a post-publication workflow, not a second release; it signs its own real outcome. Supply: `153-EVIDENCE.md`, run URLs 47635835715 / 47635835842, digest `sha256:4b1e1a45…`.
- **Verbatim task verify passed:** `git diff --check` (both ranges) clean; `git diff --exit-code candidate -- . ':!.planning'` clean; `isolated-result-unknown` present; `GSD_WAL_TRACE` present in ROADMAP. No evidence-only remote write; recheck confirmed remote refs unchanged at close-out time.

## Deviations from Plan

**1. [Rule 3 - Blocking] ROADMAP.md excluded from the 153-03-03 file set**
- **Found during:** Task 153-03-03
- **Issue:** The plan lists `.planning/ROADMAP.md` in `<files>`, but the execution dispatch (continuation handoff) pins ROADMAP.md as orchestrator-owned and forbids modifying it.
- **Fix:** PROJECT.md and STATE.md baseline sync executed exactly per plan text; ROADMAP.md left untouched, its D-01 skip rule verified present read-only. AGENTS.md/dispatch precedence over plan file list.
- **Files modified:** none (ROADMAP.md untouched — verified `git diff 42c25665..HEAD -- .planning/ROADMAP.md` empty)

**2. [Held → resolved] 153-03-03 was deferred at held state, then executed after owner adjudication**
- **Found during:** prior session (held) → this session (released)
- **Issue:** Task 153-03-03's precondition "only with completed remote proof" was unmet while the main run was red.
- **Fix:** Owner accepted the recurrence as environment-class (§7), releasing the hold; the task then executed in full this session. Not a deviation at final state — recorded for the audit trail.

## Known Stubs

None — no code was written in this plan; all outputs are evidence and state docs.

## Auth Gates

None — existing Git/gh credentials sufficient; no authentication pause required.

## Orchestrator Routing

1. **Route `/gsd-audit-milestone v3.22`** — post-publication audit per D-14, with the single ledger (`153-EVIDENCE.md` §0–§8), both immutable run URLs (tag `47635835715` green; main `47635835842` retained red) and registry digest `sha256:4b1e1a45…`.
2. **Remote refs are final** — `main` = `feefd23b…`, annotated `v3.22` (`4ae56f19`), GHCR `sha256:4b1e1a45…` with OCI revision == candidate; no retag/force/rerun/cleanup authorized or performed.
3. **Carried to next milestone:** D-89 diagnosed-and-retained (environment-class recurrence accepted; four hypotheses unresolved; poll contract 3/0 + 1/2; next terminal bundle → @jmaillot); upload isolation `isolated-result-unknown`; Phase 147 WAL watch separately.

## Self-Check: PASSED

- Release refs verified live this session: `git ls-remote` main `feefd23b…`, peeled `v3.22` = `feefd23b…` — FOUND (unchanged, final)
- Both run URLs + conclusions previously verified via `gh run view` attempt 1 — FOUND (success / failure as recorded; first-attempt evidence preserved)
- GHCR digest + OCI revision verified by `docker buildx imagetools inspect` (prior session, §6e) — FOUND
- Ledger sections §7 + §8 present in `153-EVIDENCE.md` — FOUND
- Commits exist: `2a0f5ef9` (decision record), `9334047d` (close-out) — FOUND
- Task 153-03-03 verbatim verify: all five checks pass — FOUND
- ROADMAP.md untouched: `git diff 42c25665..HEAD -- .planning/ROADMAP.md` empty — verified
- No file deletions in any 153-03 commit (`--diff-filter=D` empty) — verified
