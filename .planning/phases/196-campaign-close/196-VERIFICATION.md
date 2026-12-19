---
phase: 196-campaign-close
verified: 2026-12-19T16:55:00Z
status: gaps_found
score: 28/29 must-haves verified
covered_files:
  - .github/workflows/d89-proof.yml
  - .planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md
  - .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md
  - .planning/phases/196-campaign-close/196-01-PLAN.md
  - .planning/phases/196-campaign-close/196-01-SUMMARY.md
  - .planning/phases/196-campaign-close/196-02-PLAN.md
  - .planning/phases/196-campaign-close/196-02-SUMMARY.md
  - .planning/phases/196-campaign-close/196-03-PLAN.md
  - .planning/phases/196-campaign-close/196-03-SUMMARY.md
  - .planning/phases/196-campaign-close/196-04-PLAN.md
  - .planning/phases/196-campaign-close/196-04-SUMMARY.md
  - .planning/v3.31-MILESTONE-AUDIT.md
  - CHANGELOG.md
  - package-lock.json
  - package.json
  - test/ci-action-pinning.test.mjs
  - test/release-identity.test.mjs
covered_digest: "v2:sha256:e42f4f79b9babf2a0b69483c0e790c8404e0779f807e339cbc3f48f5eb159498"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 17
prohibitions:
  - plan: 196-01
    statement: "MUST NOT modify, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md — archived/external evidence is read-only (annotate, never rewrite)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff --name-only 71b754e2..HEAD -- .planning/milestones` is empty; `git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` exits 0; NEEDS-VALIDATION.md mtime 2026-12-14 (untouched during the 2026-12-19 phase). unverified-prohibition — human review recommended."
  - plan: 196-01
    statement: "MUST NOT claim a RED commit SHA that does not exist for NV2, and MUST NOT cite the NV5 test(192-01) SHAs 3f3166b6 or 2e461d7c as NV2 red evidence."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Audit NV2 row records `none separate — fix commit e1931b75 carried fix + tests`; the NV2 note explicitly disclaims `3f3166b6`/`2e461d7c` as NV5 red cells; commits 71264b11/25919355/5f740f66 touch only `.planning/v3.31-MILESTONE-AUDIT.md`; the re-observed RED output is verbatim from a scratch worktree at `e1931b75^` and `git worktree list` no longer contains `/tmp/nv2-red`. unverified-prohibition — human review recommended."
  - plan: 196-01
    statement: "MUST NOT mark a lead fixed without a named regression test that exists in the tree and passes, and MUST NOT leave any lead needs-validation or open in the ledger."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "8 rows NV1–NV8, all verdict/status `fixed` (awk rows=8 fixed=8; zero `accepted-risk`/`needs-validation` rows); all 14 named cells exist at the cited lines; 8 named suites run 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in `PG_LIVE=1`, 191-UAT 5/5 passed). unverified-prohibition — human review recommended."
  - plan: 196-01
    statement: "MUST NOT create or push a git tag, bump package.json/package-lock version, edit CHANGELOG.md, or edit any file under .planning/milestones/ in this plan — release identity and release sequencing are owned by 196-03/196-04."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Commits 71264b11, 25919355 and 5f740f66 touch only `.planning/v3.31-MILESTONE-AUDIT.md`; package.json still read 3.30.2 at the 196-01 completion commit dafdf33a; no tag existed until 196-04 (tagger 2026-12-19 17:08:01 +0100). unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT weaken, remove, or re-scope the CI pin guard invariants to make a fix pass: no new mutable tag allowance, no removal of the 26/19/3/4 count pins or the EXPECTED_SHAS allow-list, no disabling of the block-scalar/comment discrimination cell."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`EXPECTED_SHAS` still maps 8 actions / 10 SHAs (`test/ci-action-pinning.test.mjs:33-42`); count pins total 26 / ci.yml 19 / d89-proof.yml 3 / pages.yml 4 asserted at `:167-170`; hidden block-scalar/comment discrimination cell retained; guard suite 4/4 pass; eslint exit 0. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ (archived v3.30 evidence, byte-identity anchored at 02eefc28) — only root CHANGELOG.md links and .planning/phases/195-* records may change."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Commits 770bd506/df5b535d/977df8ef touch only `test/ci-action-pinning.test.mjs`, `.github/workflows/d89-proof.yml`, `195-SEMGREP-CLOSURE.md`, `195-REVIEW-DISPOSITION.md`, `CHANGELOG.md`; `.planning/milestones` diff vs 71b754e2 is empty. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT rewrite git history, force-rewrite the fix commits, or claim a fix SHA / test cell that does not exist in the tree."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "770bd506 and df5b535d resolve as real commits; every Source SHA and fixture cell named in 195-REVIEW-DISPOSITION.md exists (open: 0 / total: 6, all fixed); 195-SEMGREP-CLOSURE.md row 22 Line 68 equals `.github/workflows/d89-proof.yml:68`; fix SHAs are not amended/rebased. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT bump package.json / package-lock.json version, create a tag, or insert the 3.31.0 CHANGELOG entry in this plan — release identity is owned by 196-03."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "977df8ef CHANGELOG diff changes only the three v3.30 archive links; package.json version stayed 3.30.2 through 84f3e8a5; the 3.31.0 bump landed at 07c4569c (196-03) and the tag in 196-04. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT create, move, delete, or push any git tag in this plan (no `npm version` without `--no-git-tag-version`, no `git tag`) — annotated tag v3.31.0 is created by explicit SHA in 196-04 behind a checkpoint."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Tag tagger date is 2026-12-19 17:08:01 +0100, after 196-03's completion commit cdf845c5 (16:50:21) and after the 196-04 checkpoint; 196-03-SUMMARY records local+remote v3.31.0 empty at plan end. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT claim gate results, test counts, or a candidate SHA that were not observed from the actual chained command at that candidate — and MUST NOT run the gate at a dirty or non-candidate tree."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Integrated Gate table records one chained run at candidate 07c4569c (clean before/after): npm test 3921/3880/0/41, lint 0, format 0, build 0, chained exit 0. Independent rerun today reproduced npm test 3921/3880/0/41 exit 0, lint/format/build exit 0; `git show 07c4569c:package.json` = 3.31.0. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-03 commits 07c4569c/b52ff1de touch only CHANGELOG.md, package.json, package-lock.json, test/release-identity.test.mjs and `.planning/v3.31-MILESTONE-AUDIT.md`; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md untouched. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT add dependencies or run npm install of any new package (only the version-field rewrite via npm version --no-git-tag-version; prettier/eslint are existing devDependencies)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff 71b754e2..HEAD -- package.json` changes only version 3.30.2→3.31.0; package-lock diff at 07c4569c changes only the two version fields; no dependency added/changed. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT delete, move, reuse, force-overwrite, or re-tag v3.31.0 under any circumstance; a failed docker-publish is reported, never healed by deleting or moving the tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Single annotated tag `v3.31.0`; local tag object 48a70f945a5b5218bc7986a7755af1a41e9088bf equals `git ls-remote origin refs/tags/v3.31.0`; target 07c4569c unchanged; docker-publish success reported verbatim alongside overall failure (no re-tag). unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT tag via HEAD~1, a branch name, or any relative ref — the tag target MUST be the explicit 40-hex candidate SHA recorded in the audit Integrated Gate section."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git rev-parse 'v3.31.0^{commit}'` = 07c4569c6596b75fdc9ec1b68ec74a49bd4b5611 = audit Integrated Gate `Candidate SHA`; `git cat-file -t v3.31.0` = tag. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT claim a tag SHA, run id, overall conclusion, or docker-publish conclusion that was not observed from git or gh — including stating docker-publish succeeded when the observed job conclusion says otherwise."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Independent `gh run view 50509049721 --repo jmaillot/Projects-Studio --json conclusion,jobs` returned conclusion=failure (e2e job) and docker-publish=success — matches the Publish Record verbatim; tag object and target match local and remote git. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "All 196-04 commits touch only `.planning/` root docs/phases; milestones diff vs 71b754e2 empty; archived triage byte-identical vs 02eefc28; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT push a code-bearing change after the gated candidate (the post-gate commits are .planning-only: gate record, release record, closure bookkeeping)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff --name-only 07c4569c..HEAD` lists only `.planning/` files (MILESTONES, PROJECT, ROADMAP, STATE, 196-03/04 summaries, 196-REVIEW, 196-REVIEW-DISPOSITION, v3.31-MILESTONE-AUDIT); `git status --porcelain` empty. unverified-prohibition — human review recommended."
gaps:
  - truth: "ROADMAP SC4 (second clause) / Phase 196 goal clause 'review findings dispositioned': code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale"
    status: failed
    reason: "196-REVIEW-DISPOSITION.md records `open: 5` / `total: 5` — all five 196-REVIEW findings (WR-01, WR-02, WR-03, IN-01, IN-02) stay `open` with Source `-` and no rationale; the ledger's own legend defines `open` as 'recorded, not yet triaged'. The findings are real, unfixed defects in phase-196-modified files confirmed in the current tree: WR-01 (test/release-identity.test.mjs:37 assertion message says 'must be 3.29.12' while expecting '3.31.0'); WR-02 (test/ci-action-pinning.test.mjs:75 single-line `uses:` regex misses a YAML multi-line `uses:` scalar — guard bypass; the single-line match is still present); WR-03 (:71 block-scalar header regex rejects valid `run: | # comment` / `|2-` headers — old regex still present); IN-01 (:90 greedy quote unwrap before the `#` split — still present); IN-02 (CHANGELOG.md:17 v3.31.0 link points at the .planning root, not the archive). The execution-time code_review_gate is advisory and non-blocking (hence execution and the release proceeded), but the ROADMAP SC4 contract explicitly requires 0 open or a documented rationale — neither holds. Every prior campaign phase (191–195) closed its disposition ledger at open: 0 (fixed / deferred / skipped with rationale). Note: the 196-REVIEW findings are distinct from the 195-REVIEW findings fixed by plan 196-02 (those are 0 open / 6 fixed)."
    artifacts:
      - path: ".planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md"
        issue: "open: 5 / total: 5; all five rows `open` with Source `-`; no rationale recorded"
      - path: ".planning/phases/196-campaign-close/196-REVIEW.md"
        issue: "5 findings (3 warning, 2 info, 0 critical) against the milestone diff; all unresolved"
      - path: "test/release-identity.test.mjs"
        issue: "WR-01: REL-01 assertion message line 37 still advertises 'must be 3.29.12' while asserting '3.31.0'"
      - path: "test/ci-action-pinning.test.mjs"
        issue: "WR-02 multi-line `uses:` blind spot (line 75), WR-03 block-scalar header regex false positive (line 71), IN-01 quoted-comment parse (line 90) still present"
      - path: "CHANGELOG.md"
        issue: "IN-02: the v3.31.0 entry links [Milestone audit](.planning/v3.31-MILESTONE-AUDIT.md) — resolves today, breaks when v3.31 is archived"
    missing:
      - "Triage all 5 findings in 196-REVIEW-DISPOSITION.md to a terminal disposition — `fixed` (with fix commit + test evidence), `skipped`, or `deferred` with rationale in the Source cell — or record an explicit accepted rationale that satisfies SC4's 'documented with rationale' clause"
      - "If fixing: WR-01 dynamic expected version + fix the stale message; WR-02 fail closed on the split/multi-line `uses:` shape; WR-03 allow optional comment/indicator variants in the block-scalar header regex; IN-01 unwrap only a single quoted scalar with no unquoted `#`; IN-02 repoint/annotate the v3.31.0 CHANGELOG link for archive time"
      - "Note: the v3.31.0 tag is already pushed and immutable per AGENTS.md — post-tag code-bearing fixes require a follow-up patch release (v3.31.1), not moving the tag"
---

# Phase 196: Campaign Close Verification Report

**Phase Goal:** The milestone closes on an 8-row verdict ledger — every lead NV1–NV8 has a terminal verdict (fixed with a named red-first regression test, or accepted-risk with observed evidence and rationale), no lead remains `needs-validation` — with CI pinning verified, the integrated gate green, review findings dispositioned, and the release sequence completed.
**Verified:** 2026-12-19T16:55:00Z
**Status:** gaps_found (28/29 must-haves verified; ROADMAP SC4 fails on the code-review disposition clause — see Gaps Summary)
**Re-verification:** No — initial verification

## Goal Achievement

### ROADMAP Success Criteria

| # | Success Criterion | Status | Evidence |
|---|-------------------|--------|----------|
| SC1 | An 8-row verdict ledger (NV1–NV8) records for each lead its terminal verdict (`fixed` or `accepted-risk`), cites its named regression test or observed-evidence check, and shows zero leads in `needs-validation` | ✓ VERIFIED | `.planning/v3.31-MILESTONE-AUDIT.md` frontmatter `milestone: v3.31 / audited: 2026-12-19 / status: complete / ledger_rows: 8`; Disposition Ledger awk: `rows=8 fixed=8`; every row cites fingerprint, phase, RED commit(s), fix commit(s), named test file + cell; zero `accepted-risk` / `needs-validation` rows (the only `needs-validation` occurrences are the title, the evidence-base path, and the flagged-assumption sentence) |
| SC2 | Every `fixed` lead ships with a named regression test that fails without its fix (red-then-green evidence recorded); every `accepted-risk` row carries observed rationale — no fixed row lacks a named test | ✓ VERIFIED | 8/8 rows `fixed`, zero `accepted-risk`; 13 RED commits are test-only (or test + test hook) and precede the fix commits in history (e.g. NV1 `19e6368a`→`d1ef1b8a`, NV3 `6982081c`→`0a5ccdc2`, NV4 `07327825`→`9d38c8ec`, NV5 `3f3166b6`→`e94fb138`, NV6 `c211c1d8`→`3ba51cd2`, NV7 `a00ad930`→`c8a18c3b`, NV8 `1a7b04b6`→`13c6042c`); NV2 has no separate RED commit — the fix commit `e1931b75` carried fix+tests and the verbatim re-observed RED at `e1931b75^` is recorded in the audit; all 32 cited SHAs resolve `git cat-file -t` → commit; all 14 named cells exist at the cited lines; 8 named suites run 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| SC3 | CI pinning is verified at close: no mutable action tag remains in `.github/workflows/`, the pinning guard test is in the suite, and the 26 semgrep accepted-risk rows are recorded closed | ✓ VERIFIED | `grep -nE 'uses:.*@v[0-9]' .github/workflows/*.yml` → 0 matches; 26 `uses:` refs (ci.yml 19, d89-proof.yml 3, pages.yml 4) pinned to 40-hex SHAs + `# vX.Y.Z`; `test/ci-action-pinning.test.mjs` 4/4 pass and auto-discovered by `test/*.test.mjs`; `195-SEMGREP-CLOSURE.md` has 26 rows, `scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, row 22 Line 68 matches `d89-proof.yml:68` (annotate-only note present); archived triage byte-identical vs `02eefc28` |
| SC4 | Integrated gate at the release candidate: `npm test` (0 fail), `npm run lint`, `npm run format:check`, and `npm run build` all exit 0; code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale | ✗ FAILED | **Gate clause ✓ VERIFIED:** audit Integrated Gate records one chained run at candidate `07c4569c…` exit 0 (3921 tests / 3880 pass / 0 fail / 41 skipped; lint/format/build exit 0; clean tree before/after); independent rerun today reproduced `npm test` 3921/3880/0 fail/41 skipped exit 0, `npx eslint .` exit 0, `npx prettier --check .` exit 0, `npm run build` exit 0. **Review clause ✗ FAILED:** `196-REVIEW-DISPOSITION.md` has `open: 5` / `total: 5` — WR-01, WR-02, WR-03, IN-01, IN-02 all `open` with Source `-` and no rationale; the five defects remain present in the current code (see Gaps Summary and Anti-Patterns). The phase goal also says 'review findings dispositioned' — not met |
| SC5 | Release sequence executed per the repo tagging rule: `package.json` version synced (minor bump from v3.30.2), CHANGELOG updated, annotated tag created by explicit commit SHA and pushed, `docker-publish` confirmed success, and REQUIREMENTS/STATE/PROJECT/MILESTONES closed | ✓ VERIFIED | package.json 3.31.0 (bumped from 3.30.2), package-lock root + packages[""] 3.31.0, REL-01 pin 3.31.0, CHANGELOG first heading `## [3.31.0] — 2026-12-19`; annotated tag `v3.31.0` (object `48a70f945a5b5218bc7986a7755af1a41e9088bf`) targets explicit candidate `07c4569c…`, `ls-remote` matches; `gh run view 50509049721` → overall failure (e2e) / `docker-publish` success (image `ghcr.io/jmaillot/projects-studio:3.31.0`); REQUIREMENTS CLOSE-01 `[x]` + Complete, STATE `status: complete` / `state_head: 07c4569c…` / Close Baseline, PROJECT shipped paragraph, MILESTONES v3.31 Shipped entry, ROADMAP phase 196 complete 4/4 2026-12-19 + Release line |

**Score:** 28/29 must-haves verified (24/24 plan-truths + 4/5 ROADMAP SCs; 1 FAILED — SC4 review-disposition clause)

### Observable Truths (Plan Must-Haves)

#### Plan 196-01 — Close record ledger

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T1 | Audit file exists at `.planning/v3.31-MILESTONE-AUDIT.md` with frontmatter (`milestone: v3.31`, `audited: 2026-12-19`, `status: complete`, `ledger_rows: 8`) and seven required headings | ✓ VERIFIED | File at root `.planning/` (not `milestones/`); frontmatter lines 1-6; headings Disposition Ledger, Residual / Follow-up Ledger, Requirements Traceability, CI Pinning & Semgrep Closure, Integrated Gate, Release & Tag Facts, Publish Record (+ Flagged Assumptions) |
| T2 | Disposition Ledger has exactly 8 rows NV1–NV8, all `fixed`, zero accepted-risk, zero needs-validation; each cites fingerprint, phase, RED commit(s), fix commit(s), named test file + cells that exist and pass | ✓ VERIFIED | awk `rows=8 fixed=8`; verdict and status columns all `fixed`; 32 SHAs resolve as commits; named cells at cited lines (spot-checked NV1 `:96`/`:145`, NV2 `:80`/`:94`, NV3 `:62`, NV4 `:36`, NV5 `:96`, NV6 `:40`/`:348`, NV7 `:131`, NV8 `:20`); 8 named suites 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| T3 | NV2 row records the red-first gap honestly: no separate persisted RED commit, no `test(192-01)` SHA claimed for NV2, verbatim failing output from a scratch worktree at `e1931b75^`, worktree removed afterwards | ✓ VERIFIED | NV2 note states no `test(192-01)` commit claimed and disclaims `3f3166b6`/`2e461d7c` as NV5; verbatim 2-fail output recorded with pre-fix line `TRUST_PROXY: ${TRUST_PROXY:-true}`; `git worktree list` has no `/tmp/nv2-red`; `e1931b75^` = `f1c95c84` |
| T4 | Residual / Follow-up Ledger lists terminal dispositions for the 192/193/194 deferred/skipped rows, 191/193/194 out-of-scope observations and the CHANGELOG-link failure closed by 196-02 — every row terminal, zero open | ✓ VERIFIED | Residual ledger 13 data rows, `open` rows = 0; CHANGELOG-link row marked fixed by 196-02 |
| T5 | Three spec-less CLOSE-01 edge rows (adjacency, empty, ordering) are surfaced as explicit unresolved flagged assumptions in the audit record and in 196-01's `flagged_assumptions` block | ✓ VERIFIED | Audit `## Flagged Assumptions` table 3 rows (adjacency/empty/ordering) all `Unresolved — flagged for review`; 196-01-PLAN `<flagged_assumptions>` block contains the same 3 rows |
| T6 | Requirements Traceability maps CLOSE-01, NV1–NV8, CI-01, CI-02 to evidence; CI Pinning & Semgrep Closure points at `195-SEMGREP-CLOSURE.md` (26 rows, `scan_sha 91054854…`) and the guard test; Integrated Gate / Release & Tag Facts / Publish Record carry pending markers filled by 196-03/196-04 | ✓ VERIFIED | Traceability rows cover CLOSE-01, NV1/NV6, NV2/NV5, NV3/NV8, NV4/NV7, CI-01, CI-02; CI section cites closure (26 rows, scan_sha) and `test/ci-action-pinning.test.mjs`, archived triage byte-identical; pending markers were replaced by 196-03/196-04 (zero `Pending — filled` remains; final tables populated and verified below) |

#### Plan 196-02 — 195 review closure + CHANGELOG link heal

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T7 | 195-REVIEW WR-01/WR-02/WR-03/IN-01/IN-02 fixed red-first in `test/ci-action-pinning.test.mjs`: inline sequence-item block-scalar key columns, block termination on comment lines, trailing `#` split before quote strip (`lastIndexOf`, ref-only quote strip), `WORKFLOW_FILES`-scoped non-empty assertion, shared `parseUsesRef(raw)` in both checks, header documents version comment not cross-checked, three-part comment regex | ✓ VERIFIED | Code present: `seqMatch`/`keyIndent` (:58-66), block-scalar termination before comment early-return (:65-70), `lastIndexOf('#')` + ref-only quote strip (:88-100), `scanWorkflow` + `WORKFLOW_FILES.includes` (:123-144, test :236-244), `parseUsesRef` used at :110 and :159, header note (:20-23), regex `/^v\d+\.\d+\.\d+$/` (:114); fixture cells WR-01a/WR-02/WR-03/IN-02 present; 196-02-SUMMARY records the verbatim RED observations. (Single commit 770bd506 carries fixtures+scanner; red-first sequence is SUMMARY-recorded, not separately committed) |
| T8 | Guard invariants preserved: `EXPECTED_SHAS` 8 actions / 10 SHAs, counts 26/19/3/4, discrimination cell green, no-regex-spaces lint-clean | ✓ VERIFIED | Map 8 actions / 10 SHAs (`:33-42`); asserts 26/19/3/4 at `:167-170`; hidden cell retained; guard 4/4 pass; `npx eslint .` exit 0 |
| T9 | 195-REVIEW WR-04 fixed: `d89-proof.yml` routes `matrix.slot` through step env `PROOF_SLOT`, run body uses `${PROOF_SLOT}` / `"$PROOF_SLOT"`, no direct `${{ matrix.slot }}` in run body; valid YAML, prettier-clean, pin counts unchanged | ✓ VERIFIED | `d89-proof.yml:57` `PROOF_SLOT: ${{ matrix.slot }}`; `:60` `proof-${PROOF_SLOT}`, `:62` `--slot "$PROOF_SLOT"`; direct expression only in `with:` name/path; prettier check clean; uses counts 19/3/4 unchanged |
| T10 | d89-proof.yml line shifts re-measured; `195-SEMGREP-CLOSURE.md` row 22 Line matches the actual file line; re-measurement noted annotate-only | ✓ VERIFIED | `195-SEMGREP-CLOSURE.md:53` row 22 Line = 68; `d89-proof.yml:68` upload-artifact; annotate-only note at `:59`; rows 20/21 remain 45/48 |
| T11 | 3 broken CHANGELOG archive links now point at `.planning/milestones/v3.30-MILESTONE-AUDIT.md`; release-identity link sweep passes at HEAD | ✓ VERIFIED | `git show 977df8ef -- CHANGELOG.md` shows only the 3 link replacements; `node --test test/release-identity.test.mjs` 2/2 pass |
| T12 | `195-REVIEW-DISPOSITION.md` reads `open: 0` / `total: 6`, all six findings `fixed` with real fix SHAs and evidence | ✓ VERIFIED | `open: 0`, `total: 6`, six `disposition: fixed`; Source cells cite `770bd506`/`df5b535d` (both resolve) and fixture cells that exist |

#### Plan 196-03 — Release identity + integrated gate

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T13 | Release identity bumped red-first 3.30.2→3.31.0 across package.json, package-lock root + packages[""]; release-identity test observed RED (`'3.31.0' !== '3.30.2'`) before edits, GREEN 2/2 after pin literal update at :36 + v3.31.0 clause appended, prior history kept; new first CHANGELOG entry inserted | ✓ VERIFIED | package.json/package-lock both 3.31.0; CHANGELOG first heading `## [3.31.0] — 2026-12-19`; REL-01 message contains the appended v3.31.0 clause with prior history; 196-03-SUMMARY records verbatim RED; suite 2/2 pass; `git diff 71b754e2..HEAD -- package.json` only the version line |
| T14 | CHANGELOG first heading `## [3.31.0]` dated 2026-12-19 with resolving links to audit/ROADMAP/REQUIREMENTS; entry summarizes ledger, NV2 re-observed RED, 26 pins, 195 review closure, release surfaces | ✓ VERIFIED | CHANGELOG.md:9 heading and bullets 11-16; links point at existing `.planning/v3.31-MILESTONE-AUDIT.md`, `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`; link sweep green |
| T15 | No tag v3.31.0 created by the bump or 196-03 (annotated tag owned by 196-04 behind checkpoint) | ✓ VERIFIED | Tag tagger date 2026-12-19 17:08:01 +0100 (created during 196-04), after 196-03 completion commit `cdf845c5` (16:50:21); 196-03 commits touch no tag |
| T16 | One chained integrated gate `npm test && npm run lint && npm run format:check && npm run build` at the release-identity candidate exits 0 with npm test 0 fail and non-planning tree clean; any rerun/format-fix protocol recorded | ✓ VERIFIED | Audit Integrated Gate table: candidate `07c4569c…`, clean before/after, one chained run, npm test 3921/3880/0/41, lint 0, format 0, build 0, chained exit 0, tracked modified none, no EADDRINUSE rerun/format-fix; independent rerun today reproduced the same numbers (exit 0) and `git status --porcelain` empty |
| T17 | Integrated Gate section replaces pending marker with the observed facts table matching real output (plain cells, 40-hex candidate, counts, exits) | ✓ VERIFIED | Audit Integrated Gate section lines 78-92: no pending marker; plain-cell table; candidate/version/counts verified against independent rerun and `git show 07c4569c:package.json` |

#### Plan 196-04 — Release, tag, publish, closure

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T18 | Main pushed to origin and remote head contains the candidate as an ancestor; candidate is a 40-hex commit with package.json 3.31.0; no v3.31.0 tag exists before the checkpoint | ✓ VERIFIED | `git merge-base --is-ancestor 07c4569c origin/main` exits 0; `git show 07c4569c:package.json` = 3.31.0; candidate is 40-hex; 196-04 summary records pre-checkpoint tag absence and `cdf845c5` push |
| T19 | A blocking-human `checkpoint:decision` records the one-way nature of tagging/pushing v3.31.0; tagging proceeds only on explicit user approval | ✓ VERIFIED | 196-04-SUMMARY:27 and :48 record the checkpoint and user selection of Proceed; STATE.md:97 and :153 record the approval and one-way tag push |
| T20 | After approval, annotated tag v3.31.0 created by explicit 40-hex candidate SHA, pushed, and verified (`cat-file -t` = tag, `^{commit}` = candidate, `ls-remote` lists tag) | ✓ VERIFIED | `git cat-file -t v3.31.0` = tag; tag object `48a70f94…`; `git rev-parse 'v3.31.0^{commit}'` = `07c4569c…`; `git ls-remote origin refs/tags/v3.31.0` = `48a70f94…` (local == remote) |
| T21 | Tag-triggered CI run observed via gh; overall conclusion + docker-publish conclusion recorded verbatim in Publish Record; failure reported, never healed by delete/re-tag | ✓ VERIFIED | Independent `gh run view 50509049721 --repo jmaillot/Projects-Studio --json conclusion,jobs` → `conclusion: failure`, `docker-publish: success` (build/wiki-fence/docker-build success, e2e failure, 2 diagnosis jobs skipped); Publish Record matches verbatim (overall failure via e2e, docker-publish success, image `ghcr.io/jmaillot/projects-studio:3.31.0`); single tag object, no re-tag |
| T22 | Release & Tag Facts and Publish Record replace pending markers with plain-cell facts (tag name, annotated object SHA, target commit, tagger date, local==remote, version sync; run id, overall/docker-publish conclusions, ghcr publish) | ✓ VERIFIED | Audit sections lines 94-116: all facts present as plain cells; tagger date 2026-12-19 17:08:01 +0100 matches `git for-each-ref`; local==remote confirmed; version sync confirmed |
| T23 | Milestone closure bookkeeping: REQUIREMENTS CLOSE-01 ticked + Complete; STATE status complete, state_head at candidate, Close Baseline, phase 196 Complete, blockers cleared/annotated; PROJECT status/last-updated + shipped paragraph; MILESTONES v3.31 Shipped entry prepended; ROADMAP 4/4 plans ticked, phase complete 2026-12-19, v3.31.0 release line | ✓ VERIFIED | REQUIREMENTS.md:38 `[x]`, :68 `| CLOSE-01 | Phase 196 | Complete |`; STATE frontmatter `status: complete`, `state_head: 07c4569c…`, `## Close Baseline (v3.31 close)`, `### Blockers` none open + resolved annotations, phase row 196 Complete; PROJECT.md:3/:32 shipped paragraph; MILESTONES.md:3 `## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19)`; ROADMAP.md:18/:177 + `**Release**: v3.31.0` line 152 |
| T24 | No file under `.planning/milestones/` changed, NEEDS-VALIDATION.md untouched; closure commit `.planning`-only, committed and pushed to main | ✓ VERIFIED | `git diff --name-only 71b754e2..HEAD -- .planning/milestones` empty; NEEDS-VALIDATION.md mtime 2026-12-14; post-gate diff `07c4569c..HEAD` is `.planning/`-only; closure commits through `149532fe` are on `origin/main`; the two local review commits (`61245c26`, `703958af`) are also `.planning`-only |

### Deferred Items

None — Phase 196 is the final phase of milestone v3.31 (phases 191–196); there is no later phase to defer to.

### Advisory (New Scope, Unevidenced)

N/A — initial verification (the convergence evidence gate applies only to re-verification).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `.planning/v3.31-MILESTONE-AUDIT.md` | Close record: frontmatter, 8-row ledger, residual ledger, traceability, CI closure, Integrated Gate, Release & Tag Facts, Publish Record, Flagged Assumptions | ✓ VERIFIED | 139 lines; all 8 headings + Flagged Assumptions; ledger 8/8 fixed; residual 13 rows 0 open; no pending markers; facts re-verified against git/gh |
| `test/ci-action-pinning.test.mjs` | Hardened zero-dependency pin guard; invariants 26/19/3/4, 8 actions / 10 SHAs | ✓ VERIFIED | 4/4 pass; shared `parseUsesRef`; WR-01 (195-review) fixes present; 196-REVIEW WR-02/WR-03/IN-01 defects still present (open) |
| `.github/workflows/d89-proof.yml` | `PROOF_SLOT` env indirection; valid YAML; pins unchanged | ✓ VERIFIED | `env: PROOF_SLOT: ${{ matrix.slot }}` line 57; `${PROOF_SLOT}` line 60; `"$PROOF_SLOT"` line 62; upload-artifact line 68; 3 pins intact |
| `test/release-identity.test.mjs` | REL-01 pin `3.31.0` + v3.31.0 clause; link sweep | ✓ VERIFIED | 2/2 pass; stale `must be 3.29.12` prefix is 196-REVIEW WR-01 (open) |
| `package.json`, `package-lock.json` | version 3.31.0 across root and `packages[""]` | ✓ VERIFIED | 3.31.0 in all three fields; no dependency changes |
| `CHANGELOG.md` | First entry `## [3.31.0] — 2026-12-19` with resolving links | ✓ VERIFIED | First heading line 9; 3 v3.30 links healed; v3.31 audit link resolves today (IN-02 info open — archive-time break) |
| `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md` | `open: 0` / `total: 6`, all fixed with real evidence | ✓ VERIFIED | 6/6 fixed; fix SHAs `770bd506`/`df5b535d` resolve |
| `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` | 26 rows closed; scan_sha; row 22 re-measured line 68 | ✓ VERIFIED | 26 rows; `scan_sha: 91054854…`; row 22 line 68 = `d89-proof.yml:68`; annotate-only note line 59 |
| `.planning/phases/196-campaign-close/196-REVIEW.md` / `196-REVIEW-DISPOSITION.md` | Review report + per-finding disposition | ✗ NOT VERIFIED | Report exists (0 critical / 3 warning / 2 info); disposition ledger has `open: 5` / `total: 5` — every finding `open`, Source `-` (see Gaps) |
| Closure docs: `REQUIREMENTS.md`, `STATE.md`, `PROJECT.md`, `MILESTONES.md`, `ROADMAP.md` | Milestone closure bookkeeping | ✓ VERIFIED | All updated as listed in T23 |
| Annotated tag `v3.31.0` | Immutable annotated tag on gated candidate | ✓ VERIFIED | object `48a70f94…` → `07c4569c…`; local == remote |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `.planning/v3.31-MILESTONE-AUDIT.md` NV1–NV8 rows | `test/pg-tx-semantics.test.mjs`, `test/compose-config.test.mjs`, `test/proxy-docs-pin.test.mjs`, `test/nv3-member-color.test.mjs`, `test/nv4-gate-tree-binding.test.mjs`, `test/proxy-client-identity.test.mjs`, `test/nv7-webhook-overlap.test.mjs`, `test/nv8-oidc-redirect.test.mjs` | named cell exists at cited line; suites run green | ✓ WIRED | 14 named cells exist; 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| `.planning/v3.31-MILESTONE-AUDIT.md` | `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` | read-only citation | ✓ WIRED (read-only) | External file mtime 2026-12-14, never written; archive dirs zero diff |
| `package.json` ↔ `package-lock.json` root ↔ `packages[""]` ↔ `test/release-identity.test.mjs` REL-01 pin ↔ `CHANGELOG.md` first heading | equality asserted by REL suite | test run | ✓ WIRED | All 3.31.0; `node --test test/release-identity.test.mjs` 2/2 pass |
| `test/ci-action-pinning.test.mjs` | `.github/workflows/*.yml` | `readdirSync`/`readFileSync` over `WORKFLOW_DIR`; auto-discovered by `test/*.test.mjs` | ✓ WIRED | 26 hits (19/3/4) asserted; suite 4/4 pass |
| Audit Integrated Gate candidate SHA | `git tag v3.31.0` target | explicit 40-hex SHA; `git rev-parse 'v3.31.0^{commit}'` equality | ✓ WIRED | Both `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` |
| Annotated tag push | `.github/workflows/ci.yml` `v*` tag trigger → `docker-publish` | tag-triggered run; `gh run view` | ✓ WIRED | run 50509049721 docker-publish = success |
| `STATE.md` `state_head` | tagged candidate SHA | frontmatter value | ✓ WIRED | `07c4569c…` |
| `195-REVIEW.md` (6 findings) | `195-REVIEW-DISPOSITION.md` | per-finding disposition + fix SHAs | ✓ WIRED | `open: 0` / `total: 6`; all fixed |
| `196-REVIEW.md` (5 findings) | `196-REVIEW-DISPOSITION.md` | per-finding disposition ledger | ✗ NOT_WIRED | 5/5 still `open`, Source `-`, no rationale — the SC4 gap |
| `196-REVIEW-DISPOSITION.md` | fixed code/tests | fix commits + evidence | ✗ NOT_WIRED | Defects still present: `test/release-identity.test.mjs:37`; `test/ci-action-pinning.test.mjs:71/:75/:90`; `CHANGELOG.md:17` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `test/ci-action-pinning.test.mjs` | scanned workflow texts | real files read from `.github/workflows/*.yml` on disk (26 `uses:` hits; 19/3/4 asserted) | Yes | ✓ FLOWING |
| `test/release-identity.test.mjs` | `pkg.version`, `lock.version`, `lock.packages[''].version`, CHANGELOG first heading | real `package.json`, `package-lock.json`, `CHANGELOG.md` on disk | Yes | ✓ FLOWING |
| `.planning/v3.31-MILESTONE-AUDIT.md` Release/Publish facts | tag object/target, run id, conclusions | verified independently via `git` and `gh run view 50509049721` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| 8 named NV suites pass | `node --test test/pg-tx-semantics.test.mjs test/compose-config.test.mjs test/proxy-docs-pin.test.mjs test/nv3-member-color.test.mjs test/nv4-gate-tree-binding.test.mjs test/proxy-client-identity.test.mjs test/nv7-webhook-overlap.test.mjs test/nv8-oidc-redirect.test.mjs` | 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) | ✓ PASS |
| CI pin guard passes | `node --test test/ci-action-pinning.test.mjs` | 4 pass / 0 fail | ✓ PASS |
| Release identity passes | `node --test test/release-identity.test.mjs` | 2 pass / 0 fail | ✓ PASS |
| Full npm test (integrated gate) | `npm test` | 3921 tests / 3880 pass / 0 fail / cancelled 0 / skipped 41 / todo 0; exit 0 | ✓ PASS |
| Lint | `npx eslint .` | exit 0 | ✓ PASS |
| Format check | `npx prettier --check .` | exit 0 ("All matched files use Prettier code style!") | ✓ PASS |
| Build | `npm run build` | exit 0 (built in 374ms) | ✓ PASS |
| No mutable action tag | `grep -nE 'uses:.*@v[0-9]' .github/workflows/*.yml` | 0 matches | ✓ PASS |
| Tag type/target/remote | `git cat-file -t v3.31.0`; `git rev-parse 'v3.31.0^{commit}'`; `git ls-remote origin refs/tags/v3.31.0` | `tag`; `07c4569c…`; `48a70f94…` local == remote | ✓ PASS |
| Tag-triggered publish observation | `gh run view 50509049721 --repo jmaillot/Projects-Studio --json conclusion,jobs` | conclusion `failure` (e2e); `docker-publish` = `success` | ✓ PASS |
| 195 review disposition closed | `grep -E '^open:|^total:' 195-REVIEW-DISPOSITION.md` | `open: 0` / `total: 6` | ✓ PASS |
| 196 review disposition closed | `grep -E '^open:|^total:|disposition:' 196-REVIEW-DISPOSITION.md` | `open: 5` / `total: 5`; five `disposition: open` | ✗ FAIL (SC4 gap) |

### Probe Execution

N/A — no `scripts/*/tests/probe-*.sh` files exist and no probes are declared in the 196 PLAN/SUMMARY files (grep returned none).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| CLOSE-01 | 196-01, 196-02, 196-03, 196-04 | 8-row verdict ledger with terminal verdicts and cited evidence, no `needs-validation`; every fixed lead has a named regression test failing without the fix; close runs the integrated gate and release sequence | ✓ SATISFIED | Ledger 8/8 fixed with named red-first tests (SC1/SC2); integrated gate exit 0 at candidate (SC4 gate clause); release sequence executed and closed (SC5). Note: the phase-goal / SC4 clause "review findings dispositioned" is not part of the CLOSE-01 sentence and is recorded as the SC4 gap |

**Orphaned requirements:** none — `REQUIREMENTS.md` maps only CLOSE-01 to Phase 196 and all four plans declare `requirements: [CLOSE-01]`.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `test/release-identity.test.mjs` | 37 | 196-REVIEW WR-01 — assertion message says "must be 3.29.12" while expecting "3.31.0" | ⚠️ Warning (open) | Operator-facing failure message points at the wrong version; part of the SC4 gap |
| `test/ci-action-pinning.test.mjs` | 75 | 196-REVIEW WR-02 — single-line `uses:` regex misses YAML multi-line `uses:` scalar (guard bypass) | ⚠️ Warning (open) | A mutable tag in split-YAML shape can escape the pin guard; part of the SC4 gap |
| `test/ci-action-pinning.test.mjs` | 71 | 196-REVIEW WR-03 — block-scalar header regex rejects valid `run: \| # comment` / `\|2-` headers | ⚠️ Warning (open) | Legitimate workflow edits would trip false-positive pin violations; part of the SC4 gap |
| `test/ci-action-pinning.test.mjs` | 90 | 196-REVIEW IN-01 — greedy whole-value quote unwrap before `#` split | ℹ️ Info (open) | Mis-parse for a quote-wrapped trailing comment value; fails closed |
| `CHANGELOG.md` | 17 | 196-REVIEW IN-02 — v3.31.0 audit link points at `.planning/` root, not the archive | ℹ️ Info (open) | Resolves today; link sweep will break when v3.31 is archived |
| `.planning/phases/196-campaign-close/196-04-PLAN.md` | 93 | `0/TBD` token | ℹ️ Info | Quoted pre-edit ROADMAP template text in an instruction, not a debt marker; no TBD/FIXME/XXX exists in any delivered file |

No debt markers (`TBD`/`FIXME`/`XXX`) in delivered phase files; no placeholder/stub patterns in the phase-touched non-planning files.

### Flagged Prohibitions (unresolved — human review recommended)

The four plans carry 17 spec-less prohibitions (`status: unresolved`, descriptor-less). Each was checked against the codebase with a **non-authoritative** judge verdict; all 17 are `compliant (non-authoritative)` on the evidence above, and all remain flagged `unverified-prohibition — human review recommended` per ADR-550 (they are recorded in the frontmatter `prohibitions:` list and are never absorbed into a passed verdict). In addition, the three CLOSE-01 flagged assumptions (adjacency, empty, ordering) recorded in the audit remain `Unresolved — flagged for review` by design.

### Human Verification Required

Status is `gaps_found` (not driven by human-only items), but the flagged items below still need a human decision:

1. **196-REVIEW disposition triage (required to close the SC4 gap)**
   - **Test:** Decide a terminal disposition for each of WR-01, WR-02, WR-03, IN-01, IN-02 in `196-REVIEW-DISPOSITION.md` — fix (with commit + test evidence), skip, or defer with rationale — or record an explicit accepted rationale.
   - **Expected:** Disposition ledger reads 0 open, or every open row carries a documented rationale that satisfies SC4.
   - **Why human:** Triage is a judgment call, and the v3.31.0 tag is already pushed and immutable — code-bearing fixes require a follow-up patch release (v3.31.1) per AGENTS.md, which is a release decision for the owner.
2. **Flagged prohibitions (17) and CLOSE-01 flagged assumptions (3)**
   - **Test:** Human review of the 17 `unresolved` plan prohibitions and the 3 unresolved CLOSE-01 edge assumptions (adjacency/empty/ordering).
   - **Expected:** Each is explicitly resolved or accepted by a human reviewer; all 17 non-authoritative judge verdicts are `compliant (non-authoritative)` on the cited evidence.
   - **Why human:** Prohibitions carry `status: unresolved` with no verification tier/enforcement evidence; the spec-less assumptions were surfaced not resolved.

### Gaps Summary

1. **ROADMAP SC4 / phase goal "review findings dispositioned" — 5 open code-review findings.**
   The 196 code review (`196-REVIEW.md`, 0 critical / 3 warning / 2 info) found real defects in phase-196-modified files, and `196-REVIEW-DISPOSITION.md` records all five as `open` with Source `-` and no rationale (`open: 5` / `total: 5`). The ledger's own legend defines `open` as "recorded, not yet triaged". The defects are still present in the current tree: WR-01 (`test/release-identity.test.mjs:37` says "must be 3.29.12" while expecting "3.31.0"), WR-02 (`test/ci-action-pinning.test.mjs:75` single-line `uses:` regex misses a multi-line `uses:` scalar — guard bypass), WR-03 (`:71` block-scalar header regex false positive), IN-01 (`:90` quote unwrap before `#` split), IN-02 (`CHANGELOG.md:17` v3.31.0 link points at `.planning/` root). The execution-time `code_review_gate` is advisory and non-blocking, which explains why execution and the release proceeded, but ROADMAP SC4 requires "(0 open) or documented with rationale" — neither holds, and every prior campaign phase (191–195) closed its disposition ledger at `open: 0`. Because `v3.31.0` is already tagged and pushed (immutable per AGENTS.md), closing this gap means either recording terminal dispositions/rationale in `196-REVIEW-DISPOSITION.md` (bookkeeping-only, `.planning`-exempt) or shipping a follow-up patch release (v3.31.1) for any code fixes.

Everything else verified: the 8-row NV1–NV8 ledger is terminal all-`fixed` with named regression tests and recorded red-then-green evidence (NV2 re-observed honestly); the 26 CI action pins and semgrep closure are intact; the integrated gate reproduces green at the candidate (my independent rerun: 3921/3880/0 fail/41 skipped, lint/format/build exit 0); the release sequence (version sync, CHANGELOG, annotated tag by explicit SHA, docker-publish success, REQUIREMENTS/STATE/PROJECT/MILESTONES closure) is complete and independently confirmed against git and `gh`.

---

_Verified: 2026-12-19T16:55:00Z_
_Verifier: the agent (gsd-verifier)_
