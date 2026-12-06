---
phase: 153-close-out-gate-release-publication
plan: "03"
subsystem: release-publication
tags: [release, v3.22, publication, ci-verification, ghcr, closure-held, d89]
requires:
  - "Owner approval recorded at checkpoint (verbatim: approve feefd23b… v3.22)"
  - "153-EVIDENCE.md §0–§5 fully green local ledger at frozen candidate feefd23bc89e2b1f714a3b557de7074cfdb407f3"
provides:
  - "Release refs live: main = feefd23bc89e2b1f714a3b557de7074cfdb407f3, annotated v3.22 (object 4ae56f19, peeled == candidate), one atomic push 2026-12-06T09:57:22Z exit 0"
  - "Immutable GHCR proof: index digest sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68, OCI revision == candidate, latest resolves to same digest"
  - "First-attempt CI evidence for both push runs: tag run 47635835715 fully green; main run 47635835842 build FAILED on D-89 recurrence"
  - "CLOSURE HELD verdict with escalation routing recorded in 153-EVIDENCE.md §6"
affects:
  - "Milestone v3.22 close-out (held open pending owner decision on D-89 CI recurrence)"
  - "Next milestone: D-89 CI recurrence watch + upload isolation (isolated-result-unknown) carried forward"
key-files:
  created:
    - .planning/phases/153-close-out-gate-release-publication/153-03-SUMMARY.md
  modified:
    - .planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md
    - .planning/STATE.md
tech-stack:
  added: []
  patterns:
    - "One atomic push of frozen candidate + annotated minor tag (D-02/D-05), then exact-SHA first-attempt CI verification (D-08)"
    - "Provenance via immutable digest + OCI revision (registry emitted only latest, as disclosed §5g)"
decisions:
  - "Executed the push after live recheck confirmed every approval-scope assumption unchanged (§6a)"
  - "Held closure on the main-run red per D-07/D-08 — no rerun, no retag, no force, no cleanup; published side effects disclosed and preserved"
  - "Deferred 153-03-03 baseline sync + audit routing: precondition 'completed remote proof' unmet (one run red)"
metrics:
  duration: ~38 min (spawn ~09:44Z → summary ~10:22Z)
  completed: 2026-12-06
  tasks: 2
status: complete
outcome: closure-held
estimate:
  tokens: 11393
  tasks: 3
actuals:
  tokens: 4200
  tasks: 3
  commits: 2
plan_head_before: 42c2566543e4eb8b89b50ad5d49c5e2407436932
plan_head_after: 667268cc
---

# Phase 153 Plan 03: Publication + Verification + Close-Out Summary

**Approved atomic push of candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` executed exactly once (main + annotated v3.22, exit 0); provenance proven by immutable digest + OCI revision; closure HELD because the main-push CI run failed on the retained D-89 site under CI load — per D-07/D-08 no rerun, retag, force, or cleanup, and the already-published state is disclosed.**

## What Happened

### Task 153-03-01 (pre-decision, commit 42c25665 — prior session)
Approval bundle §5 recorded; owner resolved the blocking-human checkpoint with verbatim `approve feefd23b… v3.22`.

### Task 153-03-02: Publish + verify (commit 85de4a1d — ledger §6)

**Push (§6b):** Pre-push recheck confirmed all assumptions identical (origin/main `b96da02d` strict ancestor, tag absent local+remote exit 2, tree clean, product bytes == candidate, versions 3.22.0). Created annotated `v3.22` (`4ae56f19c483620d213bf707dc9c0ab0b599ff50`, peeled == candidate, exact §5b annotation), then **exactly one** `git push --atomic origin feefd23b…:refs/heads/main refs/tags/v3.22:refs/tags/v3.22` at 2026-12-06T09:57:22Z → exit 0. Remote main = tag object = peeled = candidate verified.

**CI (§6c):** Both original first-attempt runs identified at the exact SHA (createdAt 09:57:27Z, distinct IDs):
- **Tag run 47635835715 (headBranch v3.22): SUCCESS** — build (lint/format/build/npm test all success), e2e, wiki-fence, docker-build (health-wait + French catalogue marker found), docker-publish success.
- **Main run 47635835842 (headBranch main): FAILURE** — `build`/`Run npm test` failed with exactly **one** red: the retained **D-89 site** `89-05 DR route phrase matrix (D-89-27/P8; D-89-22)` at `test/restore-instance.test.mjs:617` — `pollDb timeout`, 60 000 ms deadline exhausted (1492 ticks), the historical load/timing signature. Footer: tests 3384 / pass 3350 / **fail 1** / cancelled 0 / skipped 33. e2e, wiki-fence, docker-build (French marker found) green; docker-publish skipped by design. No rerun substituted (D-08); first-attempt failure excerpts preserved verbatim in ledger §6d.

**GHCR (§6e):** `DOCKER_METADATA_OUTPUT_TAGS` = `ghcr.io/jmaillot/projects-studio:latest` only (no semver aliases — the disclosed §5g state, not a failure). Pushed index digest **`sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68`**; registry-reported digest exact match; runnable `linux/amd64` config carries `org.opencontainers.image.revision == feefd23bc89e2b1f714a3b557de7074cfdb407f3`; `latest` resolves to the same digest.

**Verdict (§6f): CLOSURE HELD per D-07/D-08** — D-08 requires both runs green; D-07 hard-holds on any red including the retained D-89 red. SHA equality chain achieved (candidate = remote main = peeled tag = both run headShas = OCI revision); CI proof incomplete on the main run.

### Task 153-03-03: Close-out baselines — NOT EXECUTED (precondition unmet)
The task's own precondition is "only with completed remote proof" — the main run is red, so PROJECT.md / ROADMAP.md / STATE.md shipped-baseline updates and the `/gsd-audit-milestone v3.22` routing are **deferred** until a publication attempt achieves both green runs (D-14: audit follows *verified* publication). Retained findings remain retained — never relabeled fixed. ROADMAP.md was not modified (orchestrator-owned), PROJECT.md untouched.

## Deviations from Plan

None in execution — the plan's own hold path (D-07/D-08, verification section: "Preserve first failures and any already-published refs/image; leave phase open when held") is the branch that executed. Task 153-03-03's non-execution is the plan's own precondition semantics, not a deviation.

- **[Held precondition] 153-03-03 baseline sync deferred** — blocked by the main-run red; owner decision required on the D-89 CI recurrence before any further publication attempt.
- **Known wrinkle (documented, not masked):** the local qualifying suite (§1) had the D-89 site quiet; the CI runner reproduced it under runner load (`db.get is not a function` surfaced inside the pollDb timeout payload). The four historical hypotheses remain unresolved; this recurrence is the strongest new evidence yet that the failure is environment/load-class, exactly what D-07's hold path anticipates.

## Known Stubs

None — no code was written in this plan; all outputs are evidence and state docs.

## Auth Gates

None — existing Git/gh credentials sufficient; no authentication pause required.

## Escalation / Routing (for the orchestrator)

1. **Owner decision required** on the D-89 CI recurrence (next terminal bundle → @jmaillot per the D-11/D-13 watch contract), carrying ledger §6d first-attempt evidence.
2. **Publication state disclosure:** main = `feefd23b…`, annotated `v3.22` immutable, GHCR image published at `sha256:4b1e1a45…` with OCI revision == candidate, `latest` resolves to it, no semver aliases. Per §5g, these side effects are preserved — no cleanup, retag, force, or rerun was performed.
3. **Do NOT route `/gsd-audit-milestone v3.22` yet** — audit follows verified publication (D-14); verification is held.
4. **Deferred to a future plan:** PROJECT.md/ROADMAP.md/STATE.md baseline sync (D-09/D-11) after a publication attempt with both runs green.

## Self-Check: PASSED

- Release refs verified live: `git ls-remote` main `feefd23b…`, tag object `4ae56f19…`, peeled `feefd23b…` — FOUND
- Both run URLs + conclusions verified via `gh run view` attempt 1 — FOUND (success / failure as recorded)
- GHCR digest + OCI revision verified by `docker buildx imagetools inspect` — FOUND
- Ledger commit `85de4a1d` exists; §6 present in `153-EVIDENCE.md` — FOUND
- ROADMAP.md untouched: `git diff 42c25665..HEAD -- .planning/ROADMAP.md` empty — verified
