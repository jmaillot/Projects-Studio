---
phase: 196-campaign-close
verified: 2026-12-19T22:37:31Z
status: passed
score: 69/69 must-haves verified
covered_files:
  - .github/workflows/d89-proof.yml
  - .planning/MILESTONES.md
  - .planning/PROJECT.md
  - .planning/REQUIREMENTS.md
  - .planning/ROADMAP.md
  - .planning/STATE.md
  - .planning/phases/196-campaign-close/196-01-PLAN.md
  - .planning/phases/196-campaign-close/196-01-SUMMARY.md
  - .planning/phases/196-campaign-close/196-02-PLAN.md
  - .planning/phases/196-campaign-close/196-02-SUMMARY.md
  - .planning/phases/196-campaign-close/196-03-PLAN.md
  - .planning/phases/196-campaign-close/196-03-SUMMARY.md
  - .planning/phases/196-campaign-close/196-04-PLAN.md
  - .planning/phases/196-campaign-close/196-04-SUMMARY.md
  - .planning/phases/196-campaign-close/196-05-PLAN.md
  - .planning/phases/196-campaign-close/196-05-SUMMARY.md
  - .planning/phases/196-campaign-close/196-06-PLAN.md
  - .planning/phases/196-campaign-close/196-06-SUMMARY.md
  - .planning/phases/196-campaign-close/196-07-PLAN.md
  - .planning/phases/196-campaign-close/196-07-SUMMARY.md
  - .planning/phases/196-campaign-close/196-08-PLAN.md
  - .planning/phases/196-campaign-close/196-08-SUMMARY.md
  - .planning/phases/196-campaign-close/196-09-PLAN.md
  - .planning/phases/196-campaign-close/196-09-SUMMARY.md
  - .planning/phases/196-campaign-close/196-10-PLAN.md
  - .planning/phases/196-campaign-close/196-10-SUMMARY.md
  - .planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md
  - .planning/phases/196-campaign-close/196-REVIEW.md
  - .planning/v3.31-MILESTONE-AUDIT.md
  - CHANGELOG.md
  - package-lock.json
  - package.json
  - test/ci-action-pinning.test.mjs
  - test/release-identity.test.mjs
covered_digest: "v2:sha256:721b340c04b89b7576c7ca9feda3f4384b979cf15bc1cfd1039ac595e55c7153"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 46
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
    evidence: "Audit NV2 row records `none separate — fix commit e1931b75 carried fix + tests`; the NV2 note explicitly disclaims `3f3166b6`/`2e461d7c` as NV5 red cells; the re-observed RED output is verbatim from a scratch worktree at `e1931b75^` and `git worktree list` no longer contains `/tmp/nv2-red`. unverified-prohibition — human review recommended."
  - plan: 196-01
    statement: "MUST NOT mark a lead fixed without a named regression test that exists in the tree and passes, and MUST NOT leave any lead needs-validation or open in the ledger."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "8 rows NV1–NV8, all verdict/status `fixed` (zero `accepted-risk`/`needs-validation` rows); all named cells exist at the cited lines; 8 named suites run 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in `PG_LIVE=1`). unverified-prohibition — human review recommended."
  - plan: 196-01
    statement: "MUST NOT create or push a git tag, bump package.json/package-lock version, edit CHANGELOG.md, or edit any file under .planning/milestones/ in this plan — release identity and release sequencing are owned by 196-03/196-04."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-01 commits touch only `.planning/v3.31-MILESTONE-AUDIT.md` (and planning docs); package.json stayed 3.30.2 through 196-02; the first v3.31.0 tag was created in 196-04 (tagger 2026-12-19 17:08:01 +0100). unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT weaken, remove, or re-scope the CI pin guard invariants to make a fix pass: no new mutable tag allowance, no removal of the 26/19/3/4 count pins or the EXPECTED_SHAS allow-list, no disabling of the block-scalar/comment discrimination cell."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`EXPECTED_SHAS` maps 8 actions / 10 SHAs (`test/ci-action-pinning.test.mjs:44-53`); count pins total 26 / ci.yml 19 / d89-proof.yml 3 / pages.yml 4 asserted at `:207-210`; block-scalar/comment discrimination cell retained; guard suite 4/4 pass (combined guard run 7/7); eslint/prettier clean. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ (archived v3.30 evidence, byte-identity anchored at 02eefc28) — only root CHANGELOG.md links and .planning/phases/195-* records may change."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-02 commits touch only `test/ci-action-pinning.test.mjs`, `.github/workflows/d89-proof.yml`, `195-SEMGREP-CLOSURE.md`, `195-REVIEW-DISPOSITION.md`, `CHANGELOG.md`; `.planning/milestones` diff vs `71b754e2` is empty; archived triage byte-identical vs `02eefc28`. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT rewrite git history, force-rewrite the fix commits, or claim a fix SHA / test cell that does not exist in the tree."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Fix commits `770bd506`/`df5b535d` resolve as real commits; every Source SHA and fixture cell named in `195-REVIEW-DISPOSITION.md` exists (`open: 0` / `total: 6`, all fixed); `195-SEMGREP-CLOSURE.md` row 22 Line 68 equals `.github/workflows/d89-proof.yml:68`; fix SHAs are not amended/rebased. unverified-prohibition — human review recommended."
  - plan: 196-02
    statement: "MUST NOT bump package.json / package-lock.json version, create a tag, or insert the 3.31.0 CHANGELOG entry in this plan — release identity is owned by 196-03."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-02 CHANGELOG diff changes only the three v3.30 archive links; package.json version stayed 3.30.2 through 196-02; the 3.31.0 bump landed at `07c4569c` (196-03) and the tag in 196-04. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT create, move, delete, or push any git tag in this plan (no `npm version` without `--no-git-tag-version`, no `git tag`) — annotated tag v3.31.0 is created by explicit SHA in 196-04 behind a checkpoint."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "v3.31.0 tagger date is 2026-12-19 17:08:01 +0100, after 196-03's completion commit `cdf845c5` and after the 196-04 checkpoint; 196-03-SUMMARY records local+remote v3.31.0 empty at plan end. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT claim gate results, test counts, or a candidate SHA that were not observed from the actual chained command at that candidate — and MUST NOT run the gate at a dirty or non-candidate tree."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Integrated Gate (v3.31.0) table records one chained run at candidate `07c4569c` (clean before/after): npm test 3921/3880/0/41, lint 0, format 0, build 0, chained exit 0; `git show 07c4569c:package.json` = 3.31.0; prior independent rerun reproduced the same numbers. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-03 commits `07c4569c`/`b52ff1de` touch only CHANGELOG.md, package.json, package-lock.json, test/release-identity.test.mjs and `.planning/v3.31-MILESTONE-AUDIT.md`; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-03
    statement: "MUST NOT add dependencies or run npm install of any new package (only the version-field rewrite via npm version --no-git-tag-version; prettier/eslint are existing devDependencies)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff 71b754e2..HEAD -- package.json` changes only the version field; package-lock diff at `07c4569c` changes only the two version fields; no dependency added/changed. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT delete, move, reuse, force-overwrite, or re-tag v3.31.0 under any circumstance; a failed docker-publish is reported, never healed by deleting or moving the tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Single annotated tag `v3.31.0`; local tag object `48a70f945a5b5218bc7986a7755af1a41e9088bf` equals `git ls-remote origin refs/tags/v3.31.0`; target `07c4569c` unchanged; docker-publish success reported verbatim alongside overall failure (no re-tag). unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT tag via HEAD~1, a branch name, or any relative ref — the tag target MUST be the explicit 40-hex candidate SHA recorded in the audit Integrated Gate section."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git rev-parse 'v3.31.0^{commit}'` = `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` = audit Integrated Gate `Candidate SHA`; `git cat-file -t v3.31.0` = tag. unverified-prohibition — human review recommended."
  - plan: 196-04
    statement: "MUST NOT claim a tag SHA, run id, overall conclusion, or docker-publish conclusion that was not observed from git or gh — including stating docker-publish succeeded when the observed job conclusion says otherwise."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`gh run view 50509049721 --repo jmaillot/Projects-Studio --json conclusion,jobs` returned conclusion=failure (e2e) and docker-publish=success — matches the Publish Record verbatim; tag object and target match local and remote git. unverified-prohibition — human review recommended."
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
    evidence: "At 196-04 close `git diff --name-only 07c4569c..HEAD` listed only `.planning/` files; later code-bearing fixes shipped only under subsequent candidates/tags (v3.31.1 `c2f78eeb`, v3.31.2 `62378ea6`), never on the immutable v3.31.0 candidate. unverified-prohibition — human review recommended."
  - plan: 196-05
    statement: "MUST NOT weaken, remove, or re-scope the CI pin guard invariants to make a fix pass: no new mutable tag allowance, no removal of the 26/19/3/4 count pins or the EXPECTED_SHAS 8-action/10-SHA allow-list, no disabling of the block-scalar/comment discrimination cell or the SC4 preservation test."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`EXPECTED_SHAS` still 8 actions / 10 SHAs; counts asserted 26/19/3/4 at `:207-210`; discrimination cell and SC4 preservation test retained; fail-closed split shape added (not loosened); guard suites 7/7 pass; eslint and prettier clean. unverified-prohibition — human review recommended."
  - plan: 196-05
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-05 commits (`1a70c4c2`, `2373b0b5`, `c63b9ecb`, `caec3f29`, `61293291`, `1bfd0e3b`) touch only tests, the audit, the disposition ledger, and ROADMAP/STATE; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-05
    statement: "MUST NOT bump package.json / package-lock.json version, edit CHANGELOG.md, or create/push a git tag in this plan — release identity and tagging are owned by 196-06/196-07."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-05 commit file sets contain no package.json/package-lock/CHANGELOG change; version stayed 3.31.0 until `c2f78eeb` (196-06); v3.31.1 tag created in 196-07 (tagger 21:31:48). unverified-prohibition — human review recommended."
  - plan: 196-05
    statement: "MUST NOT claim a RED observation, a fix commit SHA, or a test cell that was not observed/does not exist in the tree, and MUST NOT mark a finding fixed without commit-backed evidence."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-05 disposition rows cite resolving commits `2373b0b5`/`c63b9ecb` and red fixture commit `1a70c4c2`; fixture cells exist in `test/ci-action-pinning.test.mjs` and the suite passes; RED observations recorded verbatim in 196-05-SUMMARY. unverified-prohibition — human review recommended."
  - plan: 196-06
    statement: "MUST NOT create, move, delete, or push any git tag in this plan (no `npm version` without `--no-git-tag-version`, no `git tag`, no `git push`) — annotated tag v3.31.1 is created by explicit SHA in 196-07 behind a blocking-human checkpoint."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-06 commits `c2f78eeb..d9fd6dd5` touch only release surfaces + `.planning`; v3.31.1 tag tagger is 21:31:48 (196-07), and 196-06-SUMMARY records local+remote v3.31.1 empty at plan end. unverified-prohibition — human review recommended."
  - plan: 196-06
    statement: "MUST NOT move, reuse, overwrite, or delete v3.31.0 or any prior tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`v3.31.0` still resolves to object `48a70f945a5b5218bc7986a7755af1a41e9088bf` → target `07c4569c` locally and on origin; untouched through the 196-06 bump. unverified-prohibition — human review recommended."
  - plan: 196-06
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-06 commits touch only package.json, package-lock.json, test/release-identity.test.mjs, CHANGELOG.md and `.planning`; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md untouched (mtime 2026-12-14). unverified-prohibition — human review recommended."
  - plan: 196-06
    statement: "MUST NOT edit or overwrite the v3.31.0 Integrated Gate, Release & Tag Facts, or Publish Record records, and MUST NOT claim gate results, test counts, or a candidate SHA that were not observed from the actual chained command at that candidate."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff c2f78eeb..HEAD -- .planning/v3.31-MILESTONE-AUDIT.md` shows only the appended v3.31.2 sections, the WR-04 residual row and the CLOSE-01 traceability update — the v3.31.0 and v3.31.1 tables are unchanged; `### Integrated Gate (v3.31.1)` records candidate `c2f78eeb` and observed counts 3922/3881/0/41. unverified-prohibition — human review recommended."
  - plan: 196-06
    statement: "MUST NOT add dependencies or run npm install of any new package (only the version-field rewrite via npm version --no-git-tag-version; prettier/eslint are existing devDependencies)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "package-lock diff at `c2f78eeb` changes only the version fields (3.31.0→3.31.1); package.json changes only `version`; no dependency added. unverified-prohibition — human review recommended."
  - plan: 196-07
    statement: "MUST NOT delete, move, reuse, force-overwrite, or re-tag v3.31.1 or v3.31.0 under any circumstance; a failed docker-publish is reported, never healed by deleting or moving a tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`v3.31.1` object `7af86b380a9e26fde5064913262e20f21eef8a3c` → `c2f78eeb` equals `ls-remote`; `v3.31.0` object/target unchanged; docker-publish success reported verbatim alongside overall failure; no re-tag. unverified-prohibition — human review recommended."
  - plan: 196-07
    statement: "MUST NOT tag via HEAD~1, a branch name, or any relative ref — the tag target MUST be the explicit 40-hex candidate SHA recorded in the audit `### Integrated Gate (v3.31.1)` section."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git rev-parse 'v3.31.1^{commit}'` = `c2f78eebb11e575fceea274e814614f39656b541` = audit `### Integrated Gate (v3.31.1)` Candidate SHA; `git cat-file -t v3.31.1` = tag; tagger 2026-12-19 21:31:48 +0100. unverified-prohibition — human review recommended."
  - plan: 196-07
    statement: "MUST NOT claim a tag SHA, run id, overall conclusion, or docker-publish conclusion that was not observed from git or gh — including stating docker-publish succeeded when the observed job conclusion says otherwise."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Independent `gh run view 50536312944 --repo jmaillot/Projects-Studio --json conclusion,jobs` → conclusion `failure` (e2e job failure; analysis jobs skipped), `docker-publish` = `success` — matches `### Publish Record (v3.31.1)` verbatim. unverified-prohibition — human review recommended."
  - plan: 196-07
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-07 closure commits touch only `.planning/` files; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-07
    statement: "MUST NOT push a code-bearing change after the 3.31.1 candidate (the post-gate commits are .planning-only: gate record, release record, closure bookkeeping)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-07 commits (`7d8a99ea`, `1f1c7794`, `7ee7dc6d`) are `.planning`-only; the later code-bearing fixes to the pin guard were not landed on the immutable v3.31.1 candidate but under the next candidate/tag v3.31.2 (`62378ea6`). unverified-prohibition — human review recommended."
  - plan: 196-08
    statement: "MUST NOT weaken, remove, or re-scope the CI pin guard invariants to make the fix pass: no new mutable tag allowance, no removal of the 26/19/3/4 count pins or the EXPECTED_SHAS 8-action/10-SHA allow-list, no disabling of the block-scalar/comment discrimination cell or the SC4 preservation test, and no loosening of the fail-closed split shape."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Counts 26/19/3/4 asserted (`:207-210`), `EXPECTED_SHAS` 8 actions / 10 SHAs (`:44-53`), discrimination + SC4 cells retained, `USES_SPLIT` split shape stays fail-closed (`raw: ''`), suites 7/7 pass, eslint/prettier clean on the test file. unverified-prohibition — human review recommended."
  - plan: 196-08
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-08 commits (`18517b3c`, `9aa3d2ed`, `c1926959`, `c0c01662`, `9c255ee8`, `0169a2e9`) touch only `test/ci-action-pinning.test.mjs` and `.planning` phase/ROADMAP/STATE/audit files; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md untouched. unverified-prohibition — human review recommended."
  - plan: 196-08
    statement: "MUST NOT bump package.json / package-lock.json version, edit CHANGELOG.md, create or move a git tag, or push in this plan — release identity and tagging are owned by 196-09 / 196-10."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-08 commit file sets contain no package.json/package-lock/CHANGELOG change; version stayed 3.31.1 until `62378ea6` (196-09); v3.31.2 tag created in 196-10 (tagger 23:13:48) after the push range `19b274e3..1fe50055` was pushed in 196-10. unverified-prohibition — human review recommended."
  - plan: 196-08
    statement: "MUST NOT claim a RED observation, a fix commit SHA, or an evidence phrase that was not observed/does not exist in the tree, and MUST NOT mark WR-04 fixed without commit-backed evidence."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Disposition WR-04 row cites commit `9aa3d2ed` (`git cat-file -t` → commit), red fixture commit `18517b3c` precedes it; the five `196 WR-04` fixture cells exist at `test/ci-action-pinning.test.mjs:326-383` and pass; RED output recorded verbatim in 196-08-SUMMARY. unverified-prohibition — human review recommended."
  - plan: 196-08
    statement: "MUST NOT run the disposition-gate tool after hand-editing 196-REVIEW-DISPOSITION.md — it overwrites the Source cells."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`196-REVIEW-DISPOSITION.md` retains the hand-edited Source cells for all six rows (WR-04 cites Plan 196-08 Task 1 + commit 9aa3d2ed) with `open: 0` / `total: 6`, recorded timestamp unchanged from the hand-close; no later disposition-gate overwrite occurred. unverified-prohibition — human review recommended."
  - plan: 196-09
    statement: "MUST NOT create, move, delete, or push any git tag in this plan (no `npm version` without `--no-git-tag-version`, no `git tag`, no `git push`) — annotated tag v3.31.2 is created by explicit SHA in 196-10 behind a blocking-human checkpoint."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-09 commits `62378ea6..1fe50055` touch only release surfaces + `.planning`; v3.31.2 tag tagger is 23:13:48 (196-10); push range `19b274e3..1fe50055` was pushed in 196-10. unverified-prohibition — human review recommended."
  - plan: 196-09
    statement: "MUST NOT move, reuse, overwrite, or delete v3.31.1, v3.31.0, or any prior tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`v3.31.0` → object `48a70f94` → `07c4569c`; `v3.31.1` → object `7af86b38` → `c2f78eeb`; both unchanged locally and on origin; v3.31.2 tag created later on its own candidate. unverified-prohibition — human review recommended."
  - plan: 196-09
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "196-09 commits touch only package.json, package-lock.json, test/release-identity.test.mjs, CHANGELOG.md and `.planning`; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-09
    statement: "MUST NOT edit or overwrite the v3.31.0 or v3.31.1 Integrated Gate, Release & Tag Facts, or Publish Record records, and MUST NOT claim gate results, test counts, or a candidate SHA that were not observed from the actual chained command at that candidate."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff c2f78eeb..HEAD -- .planning/v3.31-MILESTONE-AUDIT.md` adds only the WR-04 residual row, the CLOSE-01 traceability update, and the v3.31.2 gate/tag/publish sections; `### Integrated Gate (v3.31.2)` records candidate `62378ea6`, one chained run, npm test 3922/3881/0/41, lint/format/build exit 0. unverified-prohibition — human review recommended."
  - plan: 196-09
    statement: "MUST NOT add dependencies or run npm install of any new package (only the version-field rewrite via npm version --no-git-tag-version; prettier/eslint are existing devDependencies)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff 62378ea6^..62378ea6 -- package-lock.json` shows only 3.31.1→3.31.2 version-field changes (no other changed lines); package.json diff only `version`; no dependency added. unverified-prohibition — human review recommended."
  - plan: 196-10
    statement: "MUST NOT delete, move, reuse, force-overwrite, or re-tag v3.31.2, v3.31.1, or v3.31.0 under any circumstance; a failed docker-publish is reported, never healed by deleting or moving a tag."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`v3.31.2` object `f08052529011304e222fa6cd84f7319bbd82b2c8` → `62378ea6` equals `ls-remote`; v3.31.0 and v3.31.1 objects/targets unchanged; docker-publish success recorded verbatim alongside overall failure; no re-tag. unverified-prohibition — human review recommended."
  - plan: 196-10
    statement: "MUST NOT tag via HEAD~1, a branch name, or any relative ref — the tag target MUST be the explicit 40-hex candidate SHA recorded in the audit `### Integrated Gate (v3.31.2)` section."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git rev-parse 'v3.31.2^{commit}'` = `62378ea664ce3f610258ab11857826cabf0abbd4` = audit `### Integrated Gate (v3.31.2)` Candidate SHA; `git cat-file -t v3.31.2` = tag; tagger 2026-12-19 23:13:48 +0100. unverified-prohibition — human review recommended."
  - plan: 196-10
    statement: "MUST NOT claim a tag SHA, run id, overall conclusion, or docker-publish conclusion that was not observed from git or gh — including stating docker-publish succeeded when the observed job conclusion says otherwise."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Independent `gh run view 50546483169 --repo jmaillot/Projects-Studio --json conclusion,jobs` → conclusion `failure` (e2e job failure; analysis jobs skipped), `docker-publish` = `success` — matches `### Publish Record (v3.31.2)` verbatim. unverified-prohibition — human review recommended."
  - plan: 196-10
    statement: "MUST NOT edit, rewrite, relocate, or delete any file under .planning/milestones/ or ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "All 196-10 commits (`d45478f5`, `dc4afdee`, `10d0a8f3`, `c4bc87b0`, `a8f13fef`) touch only `.planning/` files; milestones diff vs 71b754e2 empty; NEEDS-VALIDATION.md mtime 2026-12-14. unverified-prohibition — human review recommended."
  - plan: 196-10
    statement: "MUST NOT push a code-bearing change after the 3.31.2 candidate (the post-gate commits are .planning-only: gate record, release record, closure bookkeeping)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff --name-only 62378ea6..HEAD` lists only `.planning/` files; close commits through `a8f13fef` are on origin/main; `git status --porcelain` empty. unverified-prohibition — human review recommended."
re_verification:
  previous_status: gaps_found
  previous_score: 28/29
  gaps_closed:
    - "ROADMAP SC4 (second clause) / Phase 196 goal clause 'review findings dispositioned': 196-REVIEW-DISPOSITION.md closed to open: 0 / total: 6 (all fixed, commit-backed) and the five prior defects plus new WR-04 are fixed in the tree with red-first test cells"
    - "196-REVIEW WR-01 (test/release-identity.test.mjs stale message) fixed by 196-05 commit c63b9ecb (EXPECTED_VERSION + rel01Message)"
    - "196-REVIEW WR-02/WR-03/IN-01 (test/ci-action-pinning.test.mjs scanner/parser defects) fixed by 196-05 commit 2373b0b5 after red fixtures 1a70c4c2"
    - "196-REVIEW IN-02 (CHANGELOG audit-link archive obligation) recorded in the audit Residual / Follow-up Ledger by 196-05 c63b9ecb; link sweep green"
    - "196-REVIEW WR-04 (pin-guard scanner missed whitespace-before-colon and quoted uses-key spellings) fixed by 196-08 commit 9aa3d2ed after red fixtures 18517b3c; flow-mapping limitation documented in suite header and audit residual ledger"
  gaps_remaining: []
  regressions: []
---

# Phase 196: Campaign Close Verification Report

**Phase Goal:** The milestone closes on an 8-row verdict ledger — every lead NV1–NV8 has a terminal verdict (fixed with a named red-first regression test, or accepted-risk with observed evidence and rationale), no lead remains `needs-validation` — with CI pinning verified, the integrated gate green, review findings dispositioned, and the release sequence completed.
**Verified:** 2026-12-19T22:37:31Z
**Status:** passed (69/69 must-haves verified; prior SC4 gap closed by two gap-closure cycles, final patch release v3.31.2 shipped)
**Re-verification:** Yes — after two gap-closure cycles (v3.31.1 plans 196-05..196-07; v3.31.2 plans 196-08..196-10)

## Goal Achievement

### ROADMAP Success Criteria

| # | Success Criterion | Status | Evidence |
|---|-------------------|--------|----------|
| SC1 | An 8-row verdict ledger (NV1–NV8) records for each lead its terminal verdict (`fixed` or `accepted-risk`), cites its named regression test or observed-evidence check, and shows zero leads in `needs-validation` | ✓ VERIFIED | `.planning/v3.31-MILESTONE-AUDIT.md` frontmatter `milestone: v3.31 / audited: 2026-12-19 / status: complete / ledger_rows: 8`; Disposition Ledger awk: `rows=8`, all Verdict/Status `fixed`; every row cites fingerprint, phase, RED commit(s), fix commit(s), named test file + cell; zero `accepted-risk` / `needs-validation` rows (only title, evidence-base path, and flagged-assumption sentence contain the words) |
| SC2 | Every `fixed` lead ships with a named regression test that fails without its fix (red-then-green evidence recorded); every `accepted-risk` row carries observed rationale — no fixed row lacks a named test | ✓ VERIFIED | 8/8 rows `fixed`, zero `accepted-risk`; RED commits are test-only and precede fixes (NV1 `19e6368a`→`d1ef1b8a`, NV3 `6982081c`→`0a5ccdc2`, NV4 `07327825`→`9d38c8ec`, NV5 `3f3166b6`→`e94fb138`, NV6 `c211c1d8`→`3ba51cd2`, NV7 `a00ad930`→`c8a18c3b`, NV8 `1a7b04b6`→`13c6042c`); NV2 has no separate RED commit — fix commit `e1931b75` carried fix+tests and the verbatim re-observed RED at `e1931b75^` is recorded in the audit; all cited SHAs resolve `git cat-file -t` → commit; all 14 named cells exist; 8 named suites run 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| SC3 | CI pinning is verified at close: no mutable action tag remains in `.github/workflows/`, the pinning guard test is in the suite, and the 26 semgrep accepted-risk rows are recorded closed | ✓ VERIFIED | `grep -nE 'uses:.*@v[0-9]' .github/workflows/*.yml` → 0 matches; 26 `uses:` refs (ci.yml 19, d89-proof.yml 3, pages.yml 4) pinned to 40-hex SHAs + `# vX.Y.Z`; `test/ci-action-pinning.test.mjs` 4/4 pass (guard suites combined 7/7) and auto-discovered by `test/*.test.mjs`; `195-SEMGREP-CLOSURE.md` has 26 rows, `scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, row 22 Line 68 matches `d89-proof.yml:68`; archived triage byte-identical vs `02eefc28` |
| SC4 | Integrated gate at the release candidate: `npm test` (0 fail), `npm run lint`, `npm run format:check`, and `npm run build` all exit 0; code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale | ✓ VERIFIED | **Gate clause:** audit records one chained run exit 0 at each release-identity candidate — v3.31.0 `07c4569c` (3921/3880/0/41), v3.31.1 `c2f78eeb` (3922/3881/0/41), and the final release candidate v3.31.2 `62378ea6` (3922/3881/0/41; lint/format/build exit 0; clean tree before/after); prior independent rerun of the gate at 3.31.0 reproduced the same numbers. **Review clause:** `196-REVIEW-DISPOSITION.md` reads `open: 0` / `total: 6`; all six findings (WR-04, WR-01, WR-02, WR-03, IN-01, IN-02) are `fixed` with resolving commits (`9aa3d2ed`, `c63b9ecb`, `2373b0b5`); the fixed defects are present in the current tree: `EXPECTED_VERSION` + `rel01Message()` dynamic message (no stale `3.29.12` literal), fail-closed split `uses:`, full block-scalar header recognition, single-scalar `parseUsesRef` unwrap, alternate YAML `uses`-key spellings reported, IN-02 archive obligation recorded in the audit residual ledger and CHANGELOG link sweep green (3/3) |
| SC5 | Release sequence executed per the repo tagging rule: `package.json` version synced (minor bump from v3.30.2), CHANGELOG updated, annotated tag created by explicit commit SHA and pushed, `docker-publish` confirmed success, and REQUIREMENTS/STATE/PROJECT/MILESTONES closed | ✓ VERIFIED | package.json 3.31.2, package-lock root + `packages[""]` 3.31.2, REL-01 pin 3.31.2, CHANGELOG first heading `## [3.31.2] — 2026-12-19` (3.31.0 minor bump from 3.30.2; 3.31.1/3.31.2 patch bumps per AGENTS.md); three immutable annotated tags by explicit candidate SHA, all local==remote: `v3.31.0` (`48a70f94…` → `07c4569c…`), `v3.31.1` (`7af86b38…` → `c2f78eeb…`), `v3.31.2` (`f0805252…` → `62378ea6…`); independent `gh run view` confirmed `docker-publish` = `success` for runs `50509049721`, `50536312944`, `50546483169` (overall `failure` via unrelated e2e job, pre-existing); REQUIREMENTS CLOSE-01 `[x]` + `| CLOSE-01 | Phase 196 | Complete |`; STATE `status: complete` / `state_head: 62378ea6…` / 26/26 plans / gap-closure sections; PROJECT last-updated + shipped paragraphs incl. v3.31.1/v3.31.2; MILESTONES v3.31 Shipped entry with 3 releases; ROADMAP 10/10 plans, progress row 10/10 Complete 2026-12-19, Release lines for v3.31.0/v3.31.1/v3.31.2; HEAD == origin/main (`a8f13fef`) |

**Score:** 69/69 must-haves verified (64 plan-truths across 196-01..196-10 + 5/5 ROADMAP SCs)

### Observable Truths (Plan Must-Haves)

#### Plan 196-01 — Close record ledger

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T1 | Audit file exists at `.planning/v3.31-MILESTONE-AUDIT.md` with frontmatter (`milestone: v3.31`, `audited: 2026-12-19`, `status: complete`, `ledger_rows: 8`) and seven required headings | ✓ VERIFIED | Root `.planning/` (not `milestones/`); frontmatter lines 1-6; headings Disposition Ledger, Residual / Follow-up Ledger, Requirements Traceability, CI Pinning & Semgrep Closure, Integrated Gate, Release & Tag Facts, Publish Record (+ Flagged Assumptions) |
| T2 | Disposition Ledger has exactly 8 rows NV1–NV8, all `fixed`, zero accepted-risk, zero needs-validation; each cites fingerprint, phase, RED commit(s), fix commit(s), named test file + cells that exist and pass | ✓ VERIFIED | awk `rows=8 fixed=8`; verdict and status columns all `fixed`; all cited SHAs resolve as commits; named cells exist; 8 named suites 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| T3 | NV2 row records the red-first gap honestly: no separate persisted RED commit, no `test(192-01)` SHA claimed for NV2, verbatim failing output from a scratch worktree at `e1931b75^`, worktree removed afterwards | ✓ VERIFIED | NV2 note disclaims `3f3166b6`/`2e461d7c` as NV5; verbatim 2-fail output recorded; `git worktree list` has no `/tmp/nv2-red`; `e1931b75^` = `f1c95c84` |
| T4 | Residual / Follow-up Ledger lists terminal dispositions for the 192/193/194 deferred/skipped rows, 191/193/194 out-of-scope observations and the CHANGELOG-link failure closed by 196-02 — every row terminal, zero open | ✓ VERIFIED | Residual ledger 15 data rows now (13 + IN-02 fixed-by-196-05 + WR-04 follow-up deferred), dispositions: 11 deferred, 2 skipped, 2 fixed-by-plan; zero `open` rows |
| T5 | Three spec-less CLOSE-01 edge rows (adjacency, empty, ordering) surfaced as explicit unresolved flagged assumptions in the audit record and 196-01-PLAN `<flagged_assumptions>` | ✓ VERIFIED | Audit `## Flagged Assumptions` table 3 rows all `Unresolved — flagged for review`; plan block matches |
| T6 | Requirements Traceability maps CLOSE-01, NV1–NV8, CI-01, CI-02 to evidence; CI Pinning & Semgrep Closure points at `195-SEMGREP-CLOSURE.md` (26 rows, `scan_sha 91054854…`) and the guard test; Integrated Gate / Release & Tag Facts / Publish Record carry pending markers filled by 196-03/196-04 | ✓ VERIFIED | Traceability rows cover CLOSE-01 (now citing plans 196-01..196-10), NV1/NV6, NV2/NV5, NV3/NV8, NV4/NV7, CI-01, CI-02; CI section cites closure (26 rows, scan_sha) and guard; zero `Pending — filled` markers remain; all sections populated and verified below |

#### Plan 196-02 — 195 review closure + CHANGELOG link heal

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T7 | 195-REVIEW WR-01/WR-02/WR-03/IN-01/IN-02 fixed red-first in `test/ci-action-pinning.test.mjs`: inline sequence-item block-scalar key columns, block termination on comment lines, trailing `#` split before quote strip (`lastIndexOf`, ref-only quote strip), `WORKFLOW_FILES`-scoped non-empty assertion, shared `parseUsesRef(raw)` in both checks, header documents version comment not cross-checked, three-part comment regex | ✓ VERIFIED | Code present: `seqMatch`/`keyIndent`, block-scalar termination before comment early-return, `lastIndexOf('#')` + ref-only quote strip, `scanWorkflow` + `WORKFLOW_FILES.includes`, `parseUsesRef` used in `pinViolations()` and allow-list test, header note, `/^v\d+\.\d+\.\d+$/`; fixture cells present; 196-02-SUMMARY records verbatim RED |
| T8 | Guard invariants preserved: `EXPECTED_SHAS` 8 actions / 10 SHAs, counts 26/19/3/4, discrimination cell green, no-regex-spaces lint-clean | ✓ VERIFIED | Map 8 actions / 10 SHAs; asserts 26/19/3/4 (`:207-210`); hidden cell retained; guard 4/4 pass; eslint/prettier clean |
| T9 | 195-REVIEW WR-04 fixed: `d89-proof.yml` routes `matrix.slot` through step env `PROOF_SLOT`, run body uses `${PROOF_SLOT}` / `"$PROOF_SLOT"`, no direct `${{ matrix.slot }}` in run body; valid YAML, prettier-clean, pin counts unchanged | ✓ VERIFIED | `d89-proof.yml:57` `PROOF_SLOT: ${{ matrix.slot }}`; `:60` `proof-${PROOF_SLOT}`, `:62` `--slot "$PROOF_SLOT"`; direct expression only in `with:`; uses counts 19/3/4 unchanged |
| T10 | d89-proof.yml line shifts re-measured; `195-SEMGREP-CLOSURE.md` row 22 Line matches actual file line; re-measurement noted annotate-only | ✓ VERIFIED | `195-SEMGREP-CLOSURE.md:53` row 22 Line = 68; `d89-proof.yml:68` upload-artifact; annotate-only note present |
| T11 | 3 broken CHANGELOG archive links point at `.planning/milestones/v3.30-MILESTONE-AUDIT.md`; release-identity link sweep passes at HEAD | ✓ VERIFIED | `git show 977df8ef -- CHANGELOG.md` only the 3 link replacements; `node --test test/release-identity.test.mjs` 3/3 pass (link sweep green) |
| T12 | `195-REVIEW-DISPOSITION.md` reads `open: 0` / `total: 6`, all six findings `fixed` with real fix SHAs and evidence | ✓ VERIFIED | `open: 0`, `total: 6`, six `disposition: fixed`; cited SHAs resolve and fixture cells exist |

#### Plan 196-03 — Release identity + integrated gate

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T13 | Release identity bumped red-first 3.30.2→3.31.0 across package.json, package-lock root + packages[""]; release-identity test observed RED before edits, GREEN after pin update + v3.31.0 clause, prior history kept; new first CHANGELOG entry inserted | ✓ VERIFIED | `git show 07c4569c:package.json` = 3.31.0; commit diff limited to release surfaces; 196-03-SUMMARY records verbatim RED; later history carried in the release-identity test comment |
| T14 | CHANGELOG first heading `## [3.31.0]` dated 2026-12-19 with resolving links to audit/ROADMAP/REQUIREMENTS; entry summarizes ledger, NV2 re-observed RED, 26 pins, 195 review closure, release surfaces | ✓ VERIFIED | CHANGELOG `## [3.31.0]` entry present with resolving links; link sweep passes |
| T15 | No tag v3.31.0 created by the bump or 196-03 (annotated tag owned by 196-04 behind checkpoint) | ✓ VERIFIED | Tag tagger date 2026-12-19 17:08:01 +0100 (196-04), after 196-03 completion commit `cdf845c5` |
| T16 | One chained integrated gate `npm test && npm run lint && npm run format:check && npm run build` at the release-identity candidate exits 0 with npm test 0 fail and non-planning tree clean; any rerun/format-fix protocol recorded | ✓ VERIFIED | Audit `## Integrated Gate`: candidate `07c4569c…`, clean before/after, one chained run, npm test 3921/3880/0/41, lint 0, format 0, build 0, chained exit 0; prior independent rerun reproduced the same numbers and `git status --porcelain` empty |
| T17 | Integrated Gate section replaces pending marker with observed facts table matching real output (plain cells, 40-hex candidate, counts, exits) | ✓ VERIFIED | Audit Integrated Gate section: no pending marker; plain-cell table; candidate/version/counts verified against `git show 07c4569c:package.json` and prior rerun |

#### Plan 196-04 — Release, tag, publish, closure

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T18 | Main pushed to origin and remote head contains the candidate as ancestor; candidate 40-hex with package.json 3.31.0; no v3.31.0 tag before checkpoint | ✓ VERIFIED | `git merge-base --is-ancestor 07c4569c origin/main` exits 0; `git show 07c4569c:package.json` = 3.31.0; 196-04-SUMMARY records pre-checkpoint tag absence |
| T19 | Blocking-human `checkpoint:decision` records one-way nature of tagging/pushing v3.31.0; tagging proceeds only on explicit user approval | ✓ VERIFIED | 196-04-SUMMARY records the checkpoint and user selection of Proceed; STATE records the approval and one-way tag push |
| T20 | After approval, annotated tag v3.31.0 created by explicit 40-hex candidate SHA, pushed, verified (`cat-file -t` = tag, `^{commit}` = candidate, `ls-remote` lists tag) | ✓ VERIFIED | `git cat-file -t v3.31.0` = tag; object `48a70f94…`; `git rev-parse 'v3.31.0^{commit}'` = `07c4569c…`; `git ls-remote origin refs/tags/v3.31.0` = `48a70f94…` (local == remote) |
| T21 | Tag-triggered CI run observed via gh; overall + docker-publish conclusions recorded verbatim; failure reported, never healed by delete/re-tag | ✓ VERIFIED | `gh run view 50509049721` → conclusion failure (e2e), docker-publish success; Publish Record matches; no re-tag |
| T22 | Release & Tag Facts and Publish Record replace pending markers with plain-cell facts | ✓ VERIFIED | Audit sections all facts present as plain cells; tagger date matches `git for-each-ref`; local==remote; version sync confirmed |
| T23 | Milestone closure bookkeeping: REQUIREMENTS CLOSE-01 ticked + Complete; STATE complete/state_head/Close Baseline/phase row; PROJECT shipped paragraph; MILESTONES v3.31 Shipped entry prepended; ROADMAP plans ticked, phase complete, v3.31.0 release line | ✓ VERIFIED | REQUIREMENTS `[x]` + Complete; STATE `status: complete`, Close Baseline, phase 196 row; PROJECT shipped paragraph; MILESTONES v3.31 entry; ROADMAP update (now extended to 10/10 + v3.31.1/v3.31.2 lines) |
| T24 | No file under `.planning/milestones/` changed, NEEDS-VALIDATION.md untouched; closure commit `.planning`-only, committed and pushed to main | ✓ VERIFIED | milestones diff vs `71b754e2` empty; NEEDS-VALIDATION.md mtime 2026-12-14; 196-04 closure commits `.planning`-only; all on origin/main |

#### Plan 196-05 — Gap closure: 196 review WR-01..WR-03/IN-01/IN-02 fixed, disposition 0 open

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T25 | All five 196-REVIEW findings (WR-01, WR-02, WR-03, IN-01, IN-02) fixed red-first: failing fixture/test cells added and observed RED before production edits, same suites GREEN after | ✓ VERIFIED | Red fixtures commit `1a70c4c2` precedes fix `2373b0b5`; WR-01 dynamic-message cell red then green in `c63b9ecb`; verbatim RED in 196-05-SUMMARY; suites green (guard 4/4, release-identity 3/3) |
| T26 | WR-02: `scanUsesLines()` fails closed on a split/multi-line `uses:` scalar (empty raw ref hit → `pinViolations()` reports it) | ✓ VERIFIED | `USES_SPLIT` branch pushes `{ raw: '' }` (`test/ci-action-pinning.test.mjs:118-124`); split fixtures asserted; suite passes |
| T27 | WR-03: block-scalar header regex recognizes trailing comment and full indicator set (`| # shell`, `|2-`, `|+2`, `>`, etc.) | ✓ VERIFIED | `BLOCK_HEADER` regex includes indicator alternation + `(?:#.*)?$`; fixtures `commentedHeader`/`indentedHeader`/`plusHeader` assert no violations; suite passes |
| T28 | IN-01: `parseUsesRef()` unwraps whole value only when single quoted scalar, splits on last `#`, strips quotes from rawRef only | ✓ VERIFIED | `isSingleQuotedScalar()` guard before unwrap; `lastIndexOf('#')`; quoted-comment fixture asserts action + 40-hex sha; suite passes |
| T29 | WR-01: `test/release-identity.test.mjs` uses `EXPECTED_VERSION` (now `3.31.2`) and `rel01Message(expected)` helper; release history moved to comment; new dynamic-message test cell | ✓ VERIFIED | `EXPECTED_VERSION` const and `rel01Message()` present; test asserts `rel01Message('9.9.9')` interpolates and does not match `/3\.29\.12/`; history in comment; 3/3 pass |
| T30 | IN-02: archive-repoint obligation recorded in audit Residual / Follow-up Ledger; CHANGELOG link unchanged and resolves today | ✓ VERIFIED | Residual ledger row `196 review | IN-02 | … | fixed by 196-05` records archive-time repoint obligation; link sweep 3/3 pass |
| T31 | 196-REVIEW-DISPOSITION.md closed to `open: 0` (total 5 at this plan; now 6 after 196-08), five fixed rows with commit-backed Source cells resolving | ✓ VERIFIED | `open: 0` / `total: 6`; all rows `fixed`; Source cells cite `2373b0b5`, `c63b9ecb`, `9aa3d2ed` — all resolve `git cat-file -t` → commit |
| T32 | Guard invariants preserved: 26/19/3/4, EXPECTED_SHAS 8 actions / 10 SHAs, discrimination cell and SC4 test green | ✓ VERIFIED | Counts asserted at `:207-210`; map 8/10; hidden cell + SC4 test pass; combined guard run 7/7 |

#### Plan 196-06 — Gap closure: release identity 3.31.1 + gate

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T33 | Release identity bumped red-first 3.31.0→3.31.1 across package.json, package-lock root + packages[""], `EXPECTED_VERSION`, CHANGELOG; RED observed before edits, GREEN 3/3 after | ✓ VERIFIED | `git show c2f78eeb:package.json` = 3.31.1 and `git show c2f78eeb:CHANGELOG.md` first heading `## [3.31.1] — 2026-12-19`; commit touches only release surfaces; 196-06-SUMMARY records verbatim RED (`'3.31.0' !== '3.31.1'`) and GREEN 3/3 |
| T34 | CHANGELOG first heading `## [3.31.1] — 2026-12-19` summarising the 196-05 fixes, stating v3.31.0 immutable; resolving links kept | ✓ VERIFIED | `## [3.31.1]` entry present above `## [3.31.0]`, describes WR-01..03/IN-01/IN-02 and immutable v3.31.0; link sweep passes |
| T35 | No `v3.31.1` tag existed after this plan, no tag created/pushed; v3.31.0 tag untouched | ✓ VERIFIED | v3.31.1 tagger date 2026-12-19 21:31:48 +0100 (196-07, after checkpoint); 196-06-SUMMARY records local+remote v3.31.1 empty at plan end; v3.31.0 object unchanged |
| T36 | One chained integrated gate at the release-identity candidate exits 0; facts recorded verbatim in new `## Gap Closure v3.31.1` / `### Integrated Gate (v3.31.1)`; v3.31.0 record unchanged | ✓ VERIFIED | Audit `### Integrated Gate (v3.31.1)`: candidate `c2f78eeb…`, clean tree, one chained run, npm test 3922/3881/0/41, lint/format/build exit 0, chained exit 0; v3.31.0 section unchanged (`git diff 07c4569c..c2f78eeb` only replaced the pending markers filled by 196-04) |
| T37 | After the gate, only the gate-record section of the audit is edited and committed (`.planning`-only); no code-bearing change after candidate; nothing pushed in this plan | ✓ VERIFIED | Commits `72d45061`, `3eeb0b84`, `5c962903`, `d9fd6dd5` touch only `.planning` (audit/summary/ROADMAP/STATE); pushed later by 196-07 (`149532fe..d9fd6dd5`) |

#### Plan 196-07 — Gap closure: v3.31.1 tag, publish, bookkeeping

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T38 | origin/main contains the 3.31.1 candidate; candidate has package.json 3.31.1; no v3.31.1 tag before checkpoint; v3.31.0 unchanged | ✓ VERIFIED | `git merge-base --is-ancestor c2f78eeb origin/main` exits 0; `git show c2f78eeb:package.json` = 3.31.1; 196-07-SUMMARY records pre-checkpoint tag absence; v3.31.0 unchanged |
| T39 | Blocking-human checkpoint:decision records one-way nature of tagging/pushing v3.31.1; tagging proceeds only on explicit user approval | ✓ VERIFIED | 196-07-SUMMARY records checkpoint and user selection of Proceed; STATE gap-closure section records it |
| T40 | Annotated tag v3.31.1 created by explicit 40-hex candidate SHA, pushed, verified; v3.31.0 remains unchanged | ✓ VERIFIED | `git cat-file -t v3.31.1` = tag; object `7af86b38…`; `^{commit}` = `c2f78eeb…`; `ls-remote` matches local; v3.31.0 object/target unchanged |
| T41 | Tag-triggered CI run observed via gh; overall + docker-publish conclusions recorded verbatim; no delete/re-tag on failure | ✓ VERIFIED | Independent `gh run view 50536312944` → conclusion failure (e2e), docker-publish success; `### Publish Record (v3.31.1)` matches verbatim; no re-tag |
| T42 | Audit gains `### Release & Tag Facts (v3.31.1)` and `### Publish Record (v3.31.1)`; existing v3.31.0 sections unchanged; CLOSE-01 traceability updated (now cites 196-01..196-10) | ✓ VERIFIED | Sections present with plain-cell facts; `git diff c2f78eeb..HEAD -- .planning/v3.31-MILESTONE-AUDIT.md` only appends v3.31.2 sections + WR-04 residual row + CLOSE-01 traceability update |
| T43 | Closure bookkeeping: REQUIREMENTS CLOSE-01 ticked + Complete; STATE complete/state_head/plans 23/23/gap-closure section; PROJECT + MILESTONES mention v3.31.1; ROADMAP ticks 196-05..07, Plans, progress row, `Release (patch)` line | ✓ VERIFIED | REQUIREMENTS `[x]` + Complete; STATE has `## Gap closure (v3.31.1)` (later updated to 26/26); PROJECT/MILESTONES mention v3.31.1; ROADMAP Release (patch) v3.31.1 line present (and now 10/10) |
| T44 | No `.planning/milestones/` change and NEEDS-VALIDATION untouched; post-candidate diff `.planning`-only; close commit committed and pushed to main | ✓ VERIFIED | milestones diff empty; NEEDS-VALIDATION mtime 2026-12-14; 196-07 commits `.planning`-only; push `149532fe..d9fd6dd5` contained the closure commits; later code-bearing fixes shipped only under the next immutable tag v3.31.2 on its own candidate (`62378ea6`) |
| T45 | Close commit pushed to main | ✓ VERIFIED | HEAD == origin/main (`a8f13fef`); all v3.31.1 closure commits are ancestors of origin/main |

#### Plan 196-08 — Gap closure: WR-04 fixed, disposition 0 open

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T46 | WR-04 fixed red-first: fixture cells for `uses : actions/checkout@v7`, quoted-key form, and spaced/quoted block-scalar header added and observed RED before regex edits; suite GREEN 4/4 after | ✓ VERIFIED | Commit `18517b3c` (test fixtures) precedes `9aa3d2ed` (fix); five `196 WR-04` cells exist at `test/ci-action-pinning.test.mjs:326-383`; verbatim RED in 196-08-SUMMARY; current suites 7/7 pass (guard 4/4) |
| T47 | `scanUsesLines()` recognizes valid YAML spellings of the `uses` key — USES_LINE / USES_SPLIT accept optional whitespace before colon and quoted keys; split shape still empty-raw hit | ✓ VERIFIED | Regexes present verbatim at `:64-66`; spaced/quoted/split fixture cells assert hits; suite passes |
| T48 | Block-scalar header regex accepts optional quoted key + whitespace, trailing comment, full indicator set — `BLOCK_HEADER` with `(?:^|\s)` anchor | ✓ VERIFIED | `BLOCK_HEADER` regex present at `:66` with `(?:^|\s)` anchor; `run : |` and `"run": |` fixture cells assert shell `uses:` skipped |
| T49 | Guard invariants preserved: 26/19/3/4, EXPECTED_SHAS 8/10, discrimination + SC4 cells green; eslint and prettier clean | ✓ VERIFIED | Counts asserted `:207-210`; map 8/10; suites 7/7 pass; `npx eslint` and `npx prettier --check` on the test files exit 0 |
| T50 | Suite header documents flow-mapping edge (`{ uses: ... }`) as documented not-enforced limitation beside cross-major SHA-comment caveat | ✓ VERIFIED | Header lines 25-31 document flow-style mappings not scanned per 196-REVIEW WR-04 |
| T51 | Audit Residual / Follow-up Ledger gains one `196 review | WR-04 follow-up | … | deferred` row; existing rows and v3.31.0/v3.31.1 sections unchanged | ✓ VERIFIED | Row present in `.planning/v3.31-MILESTONE-AUDIT.md` residual ledger; diff shows only this added row + traceability update in that region |
| T52 | `196-REVIEW-DISPOSITION.md` reads `open: 0` / `total: 6` all fixed; WR-04 Source cites Plan 196-08 Task 1 + resolving commit; prior five rows and titles untouched | ✓ VERIFIED | Frontmatter `open: 0`, `total: 6`, six `disposition: fixed`; WR-04 row cites `commit 9aa3d2ed` (resolves); prior rows intact |
| T53 | No version bump, CHANGELOG edit, tag, push, dependency change; nothing under `.planning/milestones/` or NEEDS-VALIDATION changed | ✓ VERIFIED | 196-08 commits `18517b3c..0169a2e9` touch only `test/ci-action-pinning.test.mjs` + `.planning` phase/ROADMAP/STATE/audit; version stayed 3.31.1 until 196-09; v3.31.2 tag created in 196-10; milestones diff empty |

#### Plan 196-09 — Gap closure: release identity 3.31.2 + gate

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T54 | Release identity bumped red-first 3.31.1→3.31.2 across package.json, package-lock root + packages[""], `EXPECTED_VERSION`, CHANGELOG; RED observed before edits, GREEN after | ✓ VERIFIED | `git show 62378ea6:package.json` = 3.31.2 and first CHANGELOG heading `## [3.31.2] — 2026-12-19`; final tree 3.31.2 in all fields; 196-09-SUMMARY records verbatim RED (`'3.31.2' !== '3.31.1'`) and GREEN 3/3 |
| T55 | CHANGELOG first heading `## [3.31.2] — 2026-12-19` above untouched `## [3.31.1]`, describing the WR-04 fix and immutable prior tags; resolving links kept | ✓ VERIFIED | CHANGELOG lines 9-15; prior 3.31.1 entry untouched; link sweep 3/3 |
| T56 | No `v3.31.2` tag after this plan; no tag created/pushed; v3.31.0/v3.31.1 objects/targets untouched | ✓ VERIFIED | v3.31.2 tagger 2026-12-19 23:13:48 +0100 (196-10); v3.31.0/v3.31.1 tags unchanged |
| T57 | One chained integrated gate at the 3.31.2 release-identity candidate on a clean tree, exit 0; facts recorded verbatim in `## Gap Closure v3.31.2` / `### Integrated Gate (v3.31.2)`; v3.31.0/v3.31.1 sections unchanged | ✓ VERIFIED | Audit `### Integrated Gate (v3.31.2)`: candidate `62378ea6…`, clean tree, one chained run, npm test 3922/3881/0/41, lint/format/build exit 0, chained exit 0; prior sections unchanged per diff |
| T58 | After the gate only the gate-record section of the audit is edited/committed (`.planning`-only); no code change after candidate; nothing pushed in this plan | ✓ VERIFIED | Commit `d763b414` touches only the audit; other 196-09 commits `.planning`-only; push range `19b274e3..1fe50055` pushed in 196-10 |

#### Plan 196-10 — Gap closure: v3.31.2 tag, publish, bookkeeping

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T59 | origin/main contains the 3.31.2 candidate; candidate has package.json 3.31.2; no v3.31.2 tag before checkpoint; v3.31.0/v3.31.1 unchanged | ✓ VERIFIED | `git merge-base --is-ancestor 62378ea6 origin/main` exits 0; `git show 62378ea6:package.json` = 3.31.2; 196-10-SUMMARY records pre-checkpoint tag absence; prior tags unchanged |
| T60 | Blocking-human checkpoint:decision records one-way nature of tagging/pushing v3.31.2; tagging only on explicit user approval | ✓ VERIFIED | 196-10-SUMMARY Task 2 records user selected Proceed before any tag existed; STATE gap-closure section records checkpoint approval |
| T61 | Annotated tag v3.31.2 created by explicit 40-hex candidate SHA, pushed, verified; v3.31.0/v3.31.1 unchanged | ✓ VERIFIED | `git cat-file -t v3.31.2` = tag; object `f0805252…`; `^{commit}` = `62378ea6…`; `ls-remote` matches local; prior tags unchanged |
| T62 | Tag-triggered CI run observed via gh; overall + docker-publish conclusions recorded verbatim; no delete/re-tag on failure | ✓ VERIFIED | Independent `gh run view 50546483169` → conclusion failure (e2e), docker-publish success; `### Publish Record (v3.31.2)` matches verbatim; no re-tag |
| T63 | Audit gains `### Release & Tag Facts (v3.31.2)` and `### Publish Record (v3.31.2)`; prior sections unchanged; CLOSE-01 traceability cites 196-01..196-10 | ✓ VERIFIED | Both sections present with plain-cell facts; traceability row cites plans 196-01..196-10; diff confirms prior sections untouched |
| T64 | Closure bookkeeping: REQUIREMENTS CLOSE-01 stays ticked + Complete; STATE complete/state_head = candidate/plans 26/26/gap-closure section; PROJECT + MILESTONES mention v3.31.2 (26 plans); ROADMAP ticks 196-08..10 in Plans list and wave entries, Plans 10/10, progress row 10/10 Complete, `Release (patch)` v3.31.2 line, milestone summary mention | ✓ VERIFIED | REQUIREMENTS:38 `[x]`, :68 Complete; STATE:4 `status: complete`, :11 `state_head: 62378ea6…`, :15-16 26/26, `## Gap closure (v3.31.2)`; PROJECT:3/:36 v3.31.2; MILESTONES v3.31 entry with v3.31.2 + 26 plans; ROADMAP:63-65 and :183-189 ticked, :157 10/10, :203 progress row, :160 Release (patch) line, :5 milestone summary |
| T65 | No `.planning/milestones/` change and NEEDS-VALIDATION untouched; post-candidate diff `.planning`-only; close commit committed and pushed to main | ✓ VERIFIED | milestones diff vs `71b754e2` empty; NEEDS-VALIDATION.md mtime 2026-12-14; `git diff --name-only 62378ea6..HEAD` lists only `.planning/`; HEAD == origin/main (`a8f13fef`); `git status --porcelain` empty |

### Deferred Items

None — Phase 196 is the final phase of milestone v3.31 (phases 191–196); there is no later phase to defer to.

### Advisory (New Scope, Unevidenced)

None — the only new-scope finding from the incremental re-review (196-REVIEW WR-04) was fixed red-first by plan 196-08 with deterministic evidence (commit `9aa3d2ed`, test cells, guard suite green), and the documented flow-mapping limitation is a recorded deferred residual, not an unevidenced claim.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `.planning/v3.31-MILESTONE-AUDIT.md` | Close record: frontmatter, 8-row ledger, residual ledger, traceability, CI closure, Integrated Gate (x3 releases), Release & Tag Facts + Publish Record (x3 releases + v3.31.1/v3.31.2 sections), Flagged Assumptions | ✓ VERIFIED | All sections present; ledger 8/8 fixed; residual 15 rows 0 open; zero pending markers; facts re-verified against git/gh for all three tags |
| `test/ci-action-pinning.test.mjs` | Hardened zero-dependency pin guard; invariants 26/19/3/4, 8 actions / 10 SHAs; WR-02/WR-03/IN-01/WR-04 fixed with red-first cells | ✓ VERIFIED | 4/4 pass (combined 7/7); USES_LINE/USES_SPLIT/BLOCK_HEADER hardened; split fail-closed; flow-mapping limitation documented in header |
| `.github/workflows/d89-proof.yml` | `PROOF_SLOT` env indirection; valid YAML; pins unchanged | ✓ VERIFIED | `PROOF_SLOT: ${{ matrix.slot }}` line 57; `${PROOF_SLOT}` line 60; `"$PROOF_SLOT"` line 62; upload-artifact line 68; 3 pins intact |
| `test/release-identity.test.mjs` | `EXPECTED_VERSION = '3.31.2'`, `rel01Message()` helper, dynamic-message cell, v3.31.2 history note, link sweep | ✓ VERIFIED | 3/3 pass; no stale literal; history in comment |
| `package.json`, `package-lock.json` | version 3.31.2 across root and `packages[""]` | ✓ VERIFIED | 3.31.2 in all fields; no dependency changes at any bump |
| `CHANGELOG.md` | First entry `## [3.31.2] — 2026-12-19` above untouched 3.31.1 and 3.31.0 entries with resolving links | ✓ VERIFIED | First heading line 9; archive links healed; link sweep green |
| `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md` | `open: 0` / `total: 6`, all fixed with real evidence | ✓ VERIFIED | 6/6 fixed; fix SHAs resolve |
| `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` | 26 rows closed; scan_sha; row 22 line 68 | ✓ VERIFIED | 26 rows; `scan_sha: 91054854…`; row 22 line 68 = `d89-proof.yml:68` |
| `.planning/phases/196-campaign-close/196-REVIEW.md` / `196-REVIEW-DISPOSITION.md` | Review report + per-finding disposition | ✓ VERIFIED | Incremental re-review WR-04 (0 critical / 1 warning / 0 info); disposition `open: 0` / `total: 6`, all fixed with resolving commits |
| Closure docs: `REQUIREMENTS.md`, `STATE.md`, `PROJECT.md`, `MILESTONES.md`, `ROADMAP.md` | Milestone closure bookkeeping | ✓ VERIFIED | All updated as listed in T23/T43/T64 |
| Annotated tags `v3.31.0`, `v3.31.1`, `v3.31.2` | Immutable annotated tags on gated candidates | ✓ VERIFIED | `48a70f94…`→`07c4569c…`; `7af86b38…`→`c2f78eeb…`; `f0805252…`→`62378ea6…`; all local == remote |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `.planning/v3.31-MILESTONE-AUDIT.md` NV1–NV8 rows | 8 named test suites (`pg-tx-semantics`, `compose-config`, `proxy-docs-pin`, `nv3-member-color`, `nv4-gate-tree-binding`, `proxy-client-identity`, `nv7-webhook-overlap`, `nv8-oidc-redirect`) | named cell exists at cited line; suites run green | ✓ WIRED | 14 named cells exist; 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) |
| `.planning/v3.31-MILESTONE-AUDIT.md` | `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` | read-only citation | ✓ WIRED (read-only) | External file mtime 2026-12-14, never written; archive dirs zero diff |
| `package.json` ↔ `package-lock.json` root ↔ `packages[""]` ↔ `test/release-identity.test.mjs` `EXPECTED_VERSION` ↔ `CHANGELOG.md` first heading | equality asserted by REL suite | test run | ✓ WIRED | All 3.31.2; `node --test test/release-identity.test.mjs` 3/3 pass |
| `test/ci-action-pinning.test.mjs` | `.github/workflows/*.yml` | `readdirSync`/`readFileSync` over `WORKFLOW_DIR`; auto-discovered by `test/*.test.mjs` | ✓ WIRED | 26 hits (19/3/4) asserted; suite 4/4 pass |
| Audit `## Integrated Gate` / `### Integrated Gate (v3.31.1)` / `### Integrated Gate (v3.31.2)` candidate SHAs | `git tag v3.31.0` / `v3.31.1` / `v3.31.2` targets | explicit 40-hex SHA; `git rev-parse '<tag>^{commit}'` equality | ✓ WIRED | All three match their candidate rows exactly |
| Annotated tag pushes | `.github/workflows/ci.yml` `v*` tag trigger → `docker-publish` | tag-triggered runs; `gh run view` | ✓ WIRED | runs 50509049721 / 50536312944 / 50546483169 all docker-publish = success |
| `STATE.md` `state_head` | final tagged candidate SHA | frontmatter value | ✓ WIRED | `62378ea664ce3f610258ab11857826cabf0abbd4` |
| `195-REVIEW.md` (6 findings) | `195-REVIEW-DISPOSITION.md` | per-finding disposition + fix SHAs | ✓ WIRED | `open: 0` / `total: 6`; all fixed |
| `196-REVIEW.md` (WR-04 increment; 6 total tracked findings) | `196-REVIEW-DISPOSITION.md` | per-finding disposition ledger | ✓ WIRED | `open: 0` / `total: 6`; all six `fixed` with resolving commits |
| `196-REVIEW-DISPOSITION.md` | fixed code/tests | fix commits + evidence | ✓ WIRED | `2373b0b5`, `c63b9ecb`, `9aa3d2ed` resolve; defects fixed in `test/ci-action-pinning.test.mjs`, `test/release-identity.test.mjs`, audit residual ledger; suites green |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `test/ci-action-pinning.test.mjs` | scanned workflow texts | real files read from `.github/workflows/*.yml` on disk (26 `uses:` hits; 19/3/4 asserted) | Yes | ✓ FLOWING |
| `test/release-identity.test.mjs` | `pkg.version`, `lock.version`, `lock.packages[''].version`, CHANGELOG first heading, `rel01Message()` | real `package.json`, `package-lock.json`, `CHANGELOG.md` on disk | Yes | ✓ FLOWING |
| `.planning/v3.31-MILESTONE-AUDIT.md` Release/Publish facts (3 releases) | tag objects/targets, run ids, conclusions | verified independently via `git` and `gh run view` for all three runs | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Guard suites (pin guard + release identity) | `node --test test/ci-action-pinning.test.mjs test/release-identity.test.mjs` | 7 tests / 7 pass / 0 fail | ✓ PASS |
| Release identity suite (incl. link sweep) | `node --test test/release-identity.test.mjs` | 3 pass / 0 fail | ✓ PASS |
| 8 named NV suites pass | `node --test test/pg-tx-semantics.test.mjs test/compose-config.test.mjs test/proxy-docs-pin.test.mjs test/nv3-member-color.test.mjs test/nv4-gate-tree-binding.test.mjs test/proxy-client-identity.test.mjs test/nv7-webhook-overlap.test.mjs test/nv8-oidc-redirect.test.mjs` | 77 tests / 70 pass / 0 fail / 7 skipped (live-PG opt-in) — prior verification, unchanged files | ✓ PASS |
| Integrated gate at 3.31.2 candidate | recorded in audit `### Integrated Gate (v3.31.2)` (not re-run in full — ~11 min) | candidate `62378ea6…`, one chained run, npm test 3922/3881/0/41, lint/format/build exit 0, chained exit 0 | ✓ PASS (record verified; not re-run) |
| No mutable action tag | `grep -nE 'uses:.*@v[0-9]' .github/workflows/*.yml` | 0 matches | ✓ PASS |
| Workflow `uses:` counts | `grep -c 'uses:' .github/workflows/{ci,d89-proof,pages}.yml` | 19 / 3 / 4 = 26 | ✓ PASS |
| Lint + format on touched files | `npx eslint test/ci-action-pinning.test.mjs test/release-identity.test.mjs`; `npx prettier --check` same + CHANGELOG/package files | exit 0; "All matched files use Prettier code style!" | ✓ PASS |
| Version surfaces | `node -e` package/lock version | 3.31.2 / 3.31.2 / 3.31.2 | ✓ PASS |
| Candidate commits contents | `git show <candidate>:package.json`, `git show <candidate>:CHANGELOG.md` | 3.31.1 / `## [3.31.1]`; 3.31.2 / `## [3.31.2]` | ✓ PASS |
| Tag type/target/remote (all 3) | `git cat-file -t`; `git rev-parse '<tag>^{commit}'`; `git ls-remote origin 'refs/tags/v3.31*'` | annotated tags; targets 07c4569c / c2f78eeb / 62378ea6; local == remote | ✓ PASS |
| Candidates on origin/main | `git merge-base --is-ancestor <candidate> origin/main` | exit 0 for all three | ✓ PASS |
| Post-3.31.2-candidate diff | `git diff --name-only 62378ea6..HEAD | grep -v '^\.planning/'` | empty (planning-only) | ✓ PASS |
| Tag-triggered publish (v3.31.1, v3.31.2) | `gh run view 50536312944` / `50546483169 --json conclusion,jobs` | conclusion failure (e2e); docker-publish = success (both) | ✓ PASS |
| 195 review disposition closed | `grep -E '^(open|total):' 195-REVIEW-DISPOSITION.md` | `open: 0` / `total: 6` | ✓ PASS |
| 196 review disposition closed | `grep -E '^(open|total):|disposition:' 196-REVIEW-DISPOSITION.md` | `open: 0` / `total: 6`; six `disposition: fixed` | ✓ PASS |
| Disposition cited commits resolve | `git cat-file -t 9aa3d2ed c63b9ecb 2373b0b5` | all `commit` | ✓ PASS |
| Archive immutability | `git diff --name-only 71b754e2..HEAD -- .planning/milestones`; `git diff --exit-code 02eefc28 -- <triage>` | empty; exit 0 | ✓ PASS |
| External evidence untouched | `stat -c '%y' ~/security-audit-skill/.../NEEDS-VALIDATION.md` | 2026-12-14 08:24:34 (pre-phase) | ✓ PASS |
| Working tree / remote head | `git status --porcelain`; `git rev-parse HEAD origin/main` | empty; both `a8f13fef…` | ✓ PASS |

### Probe Execution

N/A — no `scripts/*/tests/probe-*.sh` files exist and no probes are declared in the 196 PLAN/SUMMARY files.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| CLOSE-01 | 196-01..196-10 (all ten plans declare `requirements: [CLOSE-01]`) | 8-row verdict ledger with terminal verdicts and cited evidence, no `needs-validation`; every fixed lead has a named regression test failing without the fix; close runs the integrated gate and release sequence | ✓ SATISFIED | Ledger 8/8 fixed with named red-first tests (SC1/SC2); integrated gate exit 0 at the final candidate `62378ea6` and prior candidates (SC4 gate clause); review findings dispositioned 0 open / 6 fixed (SC4 review clause); release sequence executed and closed across v3.31.0/v3.31.1/v3.31.2 (SC5); REQUIREMENTS.md:38 `[x]` + :68 `Complete` |

**Orphaned requirements:** none — `REQUIREMENTS.md` maps only CLOSE-01 to Phase 196 and all ten plans declare `requirements: [CLOSE-01]`.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | No debt markers (`TBD`/`FIXME`/`XXX`) in phase-touched delivered files (`test/ci-action-pinning.test.mjs`, `test/release-identity.test.mjs`, `CHANGELOG.md`, `package.json`, `.planning/v3.31-MILESTONE-AUDIT.md`, `196-REVIEW-DISPOSITION.md`); the five prior 196-REVIEW defects and WR-04 are fixed in the tree; the YAML flow-mapping limitation (`{ uses: ... }`) is an explicit documented not-enforced limitation in the suite header and audit residual ledger (deferred), not a silent stub |

### Flagged Prohibitions (unresolved — human review recommended)

The ten plans carry 46 spec-less prohibitions (`status: unresolved`, descriptor-less): 196-01 ×4, 196-02 ×4, 196-03 ×4, 196-04 ×5, 196-05 ×4, 196-06 ×5, 196-07 ×5, 196-08 ×5, 196-09 ×5, 196-10 ×5. Each was checked against the codebase with a **non-authoritative** judge verdict; all 46 are `compliant (non-authoritative)` on the evidence in the frontmatter list, and all remain flagged `unverified-prohibition — human review recommended` per ADR-550 (they are recorded in the frontmatter `prohibitions:` list and are never silently absorbed into a passed verdict). In addition, the three CLOSE-01 flagged assumptions (adjacency, empty, ordering) recorded in the audit remain `Unresolved — flagged for review` by design.

### Gaps Summary

No gaps found. All 5 ROADMAP success criteria and all 64 plan-level must-have truths across plans 196-01..196-10 are verified with codebase, git, and `gh` evidence:

1. **Ledger (SC1/SC2):** `.planning/v3.31-MILESTONE-AUDIT.md` carries the 8-row NV1–NV8 ledger, all terminal `fixed`, zero `accepted-risk`, zero `needs-validation`; every row cites its named cells, red-first commits, and fix commits; NV2's red-first gap is stated honestly with verbatim re-observed RED; residual ledger is fully terminal (15 rows, 0 open).
2. **CI pinning (SC3):** 26 `uses:` refs (19/3/4) pinned to 40-hex SHAs, 0 mutable tags, guard test green (26/19/3/4 + 8 actions / 10 SHAs allow-list + discrimination/SC4 cells), 195 semgrep closure 26 rows intact, archived triage byte-identical, NEEDS-VALIDATION.md untouched.
3. **Integrated gate + review disposition (SC4):** one chained gate run exit 0 recorded at the final candidate `62378ea664ce3f610258ab11857826cabf0abbd4` (and at the prior candidates `07c4569c`, `c2f78eeb`); `196-REVIEW-DISPOSITION.md` is closed at `open: 0` / `total: 6` with all six findings (WR-01..WR-04, IN-01, IN-02) fixed red-first and commit-backed — the prior verification's only gap is closed.
4. **Release sequence (SC5):** release identity 3.31.0 (minor bump from 3.30.2) + patch releases 3.31.1 and 3.31.2, all three annotated tags created by explicit candidate SHA, pushed (local == remote), with independently confirmed `docker-publish` success (run 50509049721, 50536312944, 50546483169; overall `failure` via unrelated e2e job reported verbatim); CHANGELOG entries current; REQUIREMENTS/STATE/PROJECT/MILESTONES/ROADMAP closed; HEAD == origin/main.
5. **Prohibitions:** 46 plan prohibitions carried and individually judged compliant (non-authoritative), all flagged for human review per ADR-550; 3 CLOSE-01 flagged assumptions remain explicitly unresolved-by-design.

---

_Verified: 2026-12-19T22:37:31Z_
_Verifier: the agent (gsd-verifier)_
