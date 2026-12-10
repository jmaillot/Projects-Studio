---
phase: 165-d89-01-ci-restore-readiness
plan: 05
subsystem: diagnostics
tags: [d89-01, re-grade, append-only-amendment, sealed-evidence, classifier]
requires:
  - fixed legIsFull classifier (driver.mjs, sealed driverSha 04c28ff0…)
  - six committed hunt bundles evidence/raw/D89H-01..06/stdout.tap
  - sealed 165-DIAGNOSIS.md + original diagnosis seal fbf0c7bd…
provides:
  - diagnostics/regrade.mjs (read-only re-grade tool)
  - evidence/regrade/REG-D89H-01..06.json + summary.jsonl (six full re-grades, tapSha256-pinned)
  - Amendment 1 on 165-DIAGNOSIS.md, resealed as sealedKind amendment (manifest line 1)
affects:
  - 165-06 (SC1 credit path — reads re-grade evidence; single authorised ci-dispatch re-capture)
  - 165 verifier (must score gap-4 truths as deferred per deferred-items.md, read A.7 status sentence)
tech-stack:
  added: []
  patterns: [append-only sealed-record amendment, sha256-pinned re-grade artefacts, global-import lint discipline for .planning modules]
key-files:
  created:
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/regrade.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/regrade/REG-D89H-01.json … REG-D89H-06.json
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/regrade/summary.jsonl
  modified:
    - .planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md (append-only Amendment 1)
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/165-EVIDENCE-MANIFEST.jsonl (amendment seal prepended at line 1)
key-decisions:
  - "Re-grade artefacts write-fresh (truncate-and-rewrite of the six-row index) so the tool is deterministic and re-runnable — a literal append would double the index on a re-run and break the six-row verify"
  - "A.7 status sentence records SC1 OPEN pending 165-06: evidence/qualification.jsonl did not exist at amendment time (no qualify-verdict stage:red row), so the conditional status sentence resolved to the OPEN branch"
requirements-completed: [] # ENV-01 is shared with 165-06 (no SUMMARY yet) — deferred per the shared-ID gate (#2388)
commits: 2
plan_head_before: b280d7101360aa696a1fb7e88035067b319fa670
plan_head_after: 6dd28b03fa2c962e769b6cc46374f4f489491ebc
status: complete
actuals:
  tokens: 7387 # chars/4 over the 29,546-char realised diff (estimate was 70,000)
  tasks: 2
  commits: 2
duration: ~25 min
completed: 2026-12-09T06:23:52Z
---

# Phase 165 Plan 05: Re-grade & Append-only Diagnosis Amendment Summary

**Mechanical re-grade of six sealed hunt bundles through the fixed classifier (all six grade `full` + `repairedSeamPass: true` at `venue: local`), then an append-only Amendment 1 to the sealed diagnosis that withdraws the falsified "no full bundle exists" premise and reseals as `sealedKind: amendment` with the original diagnosis seal intact.**

## Accomplishments

- **Task 1 (3790f0ee):** `diagnostics/regrade.mjs` — read-only, offline, argv-free, eslint-clean re-grade tool importing only `classifyD89Capture`/`legIsFull` from the driver (no `appendLedger`/`appendRow`, no spawn, no network, no `process`). Produces `evidence/regrade/REG-D89H-01..06.json` + `summary.jsonl`: all six slots grade `full` + `repairedSeamPass: true`, `topology: instance-seam`, `seamSite: pre_restore`, `venue: local`, each pinned by `tapSha256` to the sha256 of its committed `stdout.tap`. Zero campaign-ledger rows; no DSN under `evidence/regrade/`; `driver.test.mjs` (fixture 8 pin) still passes.
- **Task 2 (6dd28b03):** Append-only Amendment 1 (A.1–A.7) appended to `165-DIAGNOSIS.md` via `cat >>` after a byte-exact prefix gate (`cmp` of the HEAD blob against the first 17897 bytes). Withdraws the sealed "No `full` + `repairedSeamPass` bundle exists anywhere in this campaign." premise as an instrument artefact; records the re-grade table (one row per D89H bundle from artefact values only; D89W-05 `not re-gradeable` — parsed bundle not retained, Gap 3); re-adjudicates H-A…H-F (H-E stays EXCLUDED; H-C stays leaned-against; H-F `partially` at most; H-A/H-B/H-D stay not distinguishable, each naming its missing discriminator); verdict literal unchanged (`Mechanism verdict: indistinguishable-with-this-bundle`), basis amended; A.7 bounded non-claims (no correction, no A/B, no SC1 credit, no trigger retirement, no budget extension, SC2/SC3/SC4 untouched as a recorded Phase 167 deferral).
- Reseal via the driver's own `seal-diagnosis` verb: `sealedKind: "amendment"` seal at manifest **line 1** over the amended bytes (`591e8eb2e23210ca…`); the original `sealedKind: "diagnosis"` seal row survives unchanged with sha256 `fbf0c7bd6d6ccf10221efde1b105606e65b8487f4872551cd6c367ed15beb0e4`.
- Full verify chains green for both tasks, including `audit diagnosis --require-full-bundle` (verdict resolves against the same `budget-exhausted` row) and `audit ci --require-build-uninstrumented --require-proof-workflow-inert --require-proof-observer-free`.

## Coverage

- deliverable: six tapSha256-pinned re-grade artefacts all full/true at venue local
  verification: [{ kind: command, ref: "node diagnostics/regrade.mjs + jq invariants over REG-D89H-0*.json (six full, repairedSeamPass true, local, instance-seam, pre_restore; 64-hex digests; per-slot tapSha256 === sha256 of committed TAP)", status: pass }]
  human_judgment: false
- deliverable: regrade.mjs read-only/offline/lint-clean, classifier pins intact
  verification: [{ kind: command, ref: "npx eslint diagnostics/regrade.mjs (0 problems) + node --test driver.test.mjs (10/10, fixture 8 pin) + zero regrade rows and zero non-ci-dispatch grade:full rows in d89-attempts.jsonl + DSN grep clean", status: pass }]
  human_judgment: false
- deliverable: append-only amendment with prefix-proof, single verdict literal, single Bundle ref
  verification: [{ kind: command, ref: "cmp prefix gate (17897 bytes) + grep count gates (Bundle ref ×1, Mechanism verdict ×1, in-vocabulary) + jq manifest gates (amendment line 1, diagnosis seal fbf0c7bd… survives ×1)", status: pass }]
  human_judgment: false
- deliverable: audit gates green with zero product/test/workflow/driver/manifest byte drift
  verification: [{ kind: command, ref: "audit diagnosis --require-gated --require-sections … --require-mechanism-verdict --budget-check --require-full-bundle → DIAGNOSIS_AUDIT_OK; audit ci → AUDIT_CI_OK; git status clean over protected paths", status: pass }]
  human_judgment: false

## Deviations from Plan

**[Rule 1 - Bug] `regrade.mjs` initial defects (fixed pre-commit, within Task 1)**
- **Found during:** Task 1 first verify run
- **Issue:** (a) the header comment contained the literal glob `.planning/**/*.mjs`, whose `*/` terminated the block comment early → SyntaxError; (b) the `JSON.parse` catch lacked a `cause`, tripping the repo's `preserve-caught-error` eslint rule; (c) `REPO_ROOT` was resolved one directory short (`.planning`), making `tapPath` non-repo-relative (`.planning/phases/…` vs `phases/…`).
- **Fix:** reworded the comment; added `{ cause: err }`; corrected to `path.resolve(PHASE_DIR, '..', '..', '..')`.
- **Files modified:** diagnostics/regrade.mjs only (fixed before the Task 1 commit; commit 3790f0ee carries the corrected bytes)
- **Verification:** full Task 1 verify chain re-run to green after all three fixes
- **Commit:** 3790f0ee

**Interpretation note (not a deviation):** the plan says "append one line per slot to `evidence/regrade/summary.jsonl`"; the tool writes the six-row index fresh on each run (truncate-and-rewrite, in-memory build before any write). A literal append would double the index on a re-run and fail the six-row verify, so write-fresh is the only re-runnable reading; the six-row content and order are exactly as specified.

**Total deviations:** 1 auto-fixed (Rule 1, three sub-fixes in one tool). **Impact:** none on outcomes — all acceptance criteria and verify chains pass as written.

## CLI / state-notes

- `gsd_run` shim invoked as `node ~/.config/opencode/gsd-core/bin/gsd-tools.cjs` (not on PATH); state updates below use it. `allow_default_branch_commits: true` honored (sequential main-tree execution per orchestrator directive; worktrees degraded per #683).
- ENV-01 NOT marked complete: shared with 165-06-PLAN.md which has no SUMMARY yet (shared-ID gate #2388). 165-06's executor must run `requirements.mark-complete ENV-01` when it finishes.

## Authentication Gates

None.

## Issues Encountered

None beyond the Rule 1 fixes above. Gap-4 deferral was already recorded in `deferred-items.md` (pre-existing, cross-references this plan's A.7); no new entry needed.

## Known Stubs

None — no stub patterns in any created/modified file.

## Next Steps

Ready for 165-06 (SC1 credit path / single authorised re-capture, same wave). The amendment's A.6/A.7 pre-record where 165-06's credit lands (`evidence/qualification.jsonl` + `165-RECAPTURE.md`) and that folding it into this sealed note requires a further append-only amendment.

## Self-Check: PASSED

- All created files exist on disk (regrade.mjs, REG-D89H-01..06.json, summary.jsonl) — verified with `[ -f ]`
- Commits 3790f0ee and 6dd28b03 present in `git log` with `165-05` scope
- Both tasks' full automated verify chains re-run green before their commits (Task 1: FULL_CHAIN_PASS; Task 2: TASK2_VERIFY_EXIT=0)
- plan_head_before/plan_head_after/commits measured from the persisted ledger (`gsd-plan-head-before-165-05`): 2 commits over base b280d710

