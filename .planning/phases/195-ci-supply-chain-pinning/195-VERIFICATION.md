---
phase: 195-ci-supply-chain-pinning
verified: 2026-12-19T09:51:41Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - .github/workflows/ci.yml
  - .github/workflows/d89-proof.yml
  - .github/workflows/pages.yml
  - .planning/phases/195-ci-supply-chain-pinning/195-01-PLAN.md
  - .planning/phases/195-ci-supply-chain-pinning/195-01-SUMMARY.md
  - .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md
  - test/ci-action-pinning.test.mjs
covered_digest: "v2:sha256:21c3f401ed23386d9aed53959117c9eee305bf16a13332e29d623ef4d75a10ed"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 4
prohibitions:
  - plan: 195-01
    statement: "MUST NOT modify, rewrite, relocate, or delete the archived v3.30 semgrep triage or any file under .planning/milestones/ — closure is additive only."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` exits 0 with no output; `git diff --name-only 02eefc28 -- .planning/milestones/` is empty; closure is the standalone additive `195-SEMGREP-CLOSURE.md` (commit 90fda02d). unverified-prohibition — human review recommended."
  - plan: 195-01
    statement: "MUST NOT upgrade an action major while pinning (pages.yml stays v4/v3; ci.yml and d89-proof.yml keep their current majors) or change workflow triggers, permissions, job logic, or line count beyond replacing the @vN suffix on the 26 uses lines."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Pin commit f6469fa9 is 26 insertions / 26 deletions, only `uses:` lines changed (`git show --stat`: 19/3/4); line counts 255/74/46 unchanged; pages.yml keeps checkout v4.4.0 / setup-node v4.4.0 / upload-pages-artifact v3.0.1 / deploy-pages v4.0.5; ci.yml+d89-proof.yml keep v7/v3/v5/v6; ci.yml:6 `tags: ['v*']`, ci.yml:136 docker-publish gate, and all permissions blocks byte-identical; guard SC4 test passes. unverified-prohibition — human review recommended."
  - plan: 195-01
    statement: "MUST NOT create or push a git tag, bump package.json version, or edit CHANGELOG.md / fix the unrelated test/release-identity.test.mjs failure in this phase — release sequencing is deferred to Phase 196 and no opportunistic fixes are allowed."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`git diff a73baa13..HEAD -- package.json package-lock.json CHANGELOG.md` is empty; package.json version stays 3.30.2; no tag points at 78171290/f6469fa9/90fda02d and the newest tag remains v3.30.2 (created 2026-12-17, ancestor of the phase commits); `test/release-identity.test.mjs` unchanged. unverified-prohibition — human review recommended."
  - plan: 195-01
    statement: "MUST NOT add a new dependency, YAML parser, workflow linter, or non-node:test runner to implement, bypass, or weaken the guard — zero new deps."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "`package.json` and `package-lock.json` unchanged since a73baa13; `test/ci-action-pinning.test.mjs` imports only `node:assert/strict`, `node:fs`, `node:path`, `node:url`, `node:test`; no YAML library or external linter added; zero new dependencies. unverified-prohibition — human review recommended."
deferred:
  - truth: "195-REVIEW.md open findings disposition (WR-01 block-scalar scanner edge cases, WR-02 quoted-ref/# comment parsing, WR-03 per-file non-empty assertion on all workflows, WR-04 d89-proof.yml matrix.slot shell interpolation, IN-01 duplicated parser, IN-02 comment not bound to SHA)"
    addressed_in: "Phase 196"
    evidence: "Phase 196 goal: 'with CI pinning verified, the integrated gate green, review findings dispositioned, and the release sequence completed'; Phase 196 SC4: 'code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale'. 195-REVIEW-DISPOSITION.md records all 6 as open."
behavior_unverified_items: []
coincidental_reliance_items: []
human_verification:
  - test: "Human review of the 4 unresolved (descriptor-less) plan prohibitions carried by 195-01"
    expected: "Each prohibition is explicitly resolved or accepted by a human reviewer; all 4 non-authoritative judge verdicts are 'compliant (non-authoritative)' on codebase evidence"
    why_human: "Prohibitions carry `status: unresolved` with no verification tier/enforcement evidence, so the verifier must flag them `unverified-prohibition — human review recommended` and cannot mark the phase `passed` on its own"
---

# Phase 195: CI Supply-Chain Pinning Verification Report

**Phase Goal:** Every GitHub Actions reference in `.github/workflows/*.yml` is pinned to an immutable 40-hex commit SHA with the human-readable version in a trailing comment (no mutable major tag remains), a repository check/test guards the pinning invariant, and the semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows as closed.
**Verified:** 2026-12-19T09:51:41Z
**Status:** human_needed (all automated must-haves verified; 4 unresolved plan prohibitions flagged — see Prohibitions and Human Verification Required)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | CI-01 pinning: all 26 `uses:` references across `ci.yml` (19), `d89-proof.yml` (3), and `pages.yml` (4) are pinned in place to a 40-hex lowercase commit SHA with a trailing version comment (`action@<sha> # vX.Y.Z`); no mutable `@vN` remains; each workflow preserves its current major | ✓ VERIFIED | `grep -n 'uses:'` shows exactly 26 pinned lines at ci.yml:28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245; d89-proof.yml:45,48,66; pages.yml:25,26,34,46; regex scan for mutable `@v[0-9]+` returns 0; pages keeps v4.4.0/v4.4.0/v3.0.1/v4.0.5, ci/d89 keep v7.0.1/v7.2.0/v7.0.2/v3.7.0/v5.10.0/v6.19.2; line counts 255/74/46 unchanged; pin commit f6469fa9 is 26 insertions/26 deletions (only `uses:` lines) |
| 2 | CI-01 expected-SHA allow-list: the guard's `EXPECTED_SHAS` map contains exactly the 10 resolved action→SHA entries over 8 actions from the 195-RESEARCH Pinned SHA Map; every real workflow reference resolves to an entry; a syntactically valid 40-hex SHA not in the map fails the suite | ✓ VERIFIED | `test/ci-action-pinning.test.mjs:33-42` defines the 8-action / 10-SHA map matching 195-RESEARCH lines 89-98; allow-list test (`:113-136`) asserts each real hit's action and SHA ∈ map and exact counts 19/3/4 = 26; fixture cell (`:146-150`) rejects `0000…0000 # v7.0.1` and `:151-155` rejects an unlisted action; guard run 4/4 pass |
| 3 | CI-01 red-first guard: `test/ci-action-pinning.test.mjs` was created and run against the pre-fix tree BEFORE any pin edit and failed with 26 pin violations (one per mutable `uses:` line); after in-place pinning the same suite passes. The scanner skips full-line comments and YAML block scalars (`run: \|` / `run: >`), strips surrounding quotes, exempts `./` and `docker://`, and rejects `@vN`, short SHAs, missing/malformed version comments, and unknown action/SHA pairs — proven by fixture-level both-directions tests | ✓ VERIFIED | Git history: 78171290 adds only the test (parent workflows still `@v7`/`@v4`); extracting `git archive 78171290` and running the guard reproduces RED — the 2 real-tree tests fail with exactly 26 violations (ci.yml 19, d89-proof.yml 3, pages.yml 4) while the fixture discrimination and SC4 tests pass; current tree runs 4/4 pass. Fixture test `:138-167` proves both directions (rejects @v7, short SHA, missing comment, unknown 40-hex SHA, unknown action; accepts pinned + quoted; ignores `./`, `docker://`, block-scalar and comment lines). Robustness edge cases found by review are recorded under Anti-Patterns (WR-01/WR-02), not triggered by the real workflows |
| 4 | CI-02 closure record: additive `195-SEMGREP-CLOSURE.md` records all 26 archived accepted-risk rows closed with row #, workflow:line, old mutable ref, pinned `action@SHA # version`, and guard test; cites scan_sha `91054854ac4d70637ad833cc83a4b37f29edd2d5`; states the archived triage was not modified; `git diff --exit-code 02eefc28...` exits 0 | ✓ VERIFIED | Closure file exists (71 lines) with record-only status block, provenance (`scan_sha`, `results: 91`), explicit non-edit statement, and a 26-row table; programmatic cross-check against archived triage rows 1-26 and the current workflow lines reports 26 triage rows / 26 closure rows / 0 mismatch (file, line, pinned value, guard column); archived-triage baseline diff exit 0 with no output; `git diff --name-only 02eefc28 -- .planning/milestones/` empty |
| 5 | Verification carve-out: `node --test test/ci-action-pinning.test.mjs`, `npm run lint`, `npm run format:check` exit 0; full `npm test` shows only the documented pre-existing `test/release-identity.test.mjs` CHANGELOG-link failure plus one environmental port-collision flake (not a phase-195 regression); no `package.json` version change, git tag, or `CHANGELOG.md` edit | ✓ VERIFIED | Guard 4/4 exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npx prettier --check .github/workflows/*.yml` passes; independent full `npm test` 3921 tests / 3878 pass / 2 fail / 41 skipped — (a) documented pre-existing `test/release-identity.test.mjs` CHANGELOG-link carve-out, (b) `test/domain-admission.test.mjs` "dedupe idempotency" failed with `EADDRINUSE 127.0.0.1:34117` in the parallel run and passes in isolation (1/1, 390 ms) — neither is a phase-195 regression; `package.json`/`package-lock.json`/`CHANGELOG.md` zero diff vs a73baa13; no tag on phase commits (latest v3.30.2, created 2026-12-17) |

**Score:** 5/5 must-haves verified (0 present, behavior-unverified)

### ROADMAP Success Criteria

| # | Success Criterion | Status | Evidence |
|---|-------------------|--------|----------|
| SC1 | Every `actions/*` and `docker/*` reference in `ci.yml`, `d89-proof.yml`, `pages.yml` is pinned to a full 40-hex commit SHA with the version in a trailing comment — no mutable `@vN` reference remains | ✓ VERIFIED | Truth #1 (26 pinned refs, 0 mutable) |
| SC2 | A repository test/check fails when any workflow reintroduces a mutable `uses: owner/action@vN` reference and passes on the pinned tree (red-first against the pre-fix tree, green after) | ✓ VERIFIED | Truth #3 (red run reproduced from 78171290 with 26 violations; green 4/4 today) + Truth #2 |
| SC3 | The semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows (rows 1-26 of the v3.30 sweep triage) as closed with pinned-SHA evidence cited; the archived v3.30 triage artifact is annotated, not rewritten | ✓ VERIFIED | Truth #4 (additive 26-row closure, archived triage byte-identical vs baseline) |
| SC4 | `npm test`, `npm run lint`, and `npm run format:check` exit 0; workflows remain valid YAML and the `v*` tag trigger for `docker-publish` is unchanged | ✓ VERIFIED (phase scope) | Truth #5; `npm test` exits non-zero only on the documented pre-existing `release-identity` failure and one environmental EADDRINUSE flake (isolated rerun passes) — neither is a phase-195 regression; ci.yml:6 `tags: ['v*']` and ci.yml:136 `if: startsWith(github.ref, 'refs/tags/v')` untouched and guard-asserted |

### Deferred Items

Items not yet met but explicitly addressed in later milestone phases.

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | 195-REVIEW open findings disposition (WR-01/WR-02/WR-03 scanner robustness, WR-04 pre-existing `d89-proof.yml` matrix.slot interpolation, IN-01/IN-02 info) | Phase 196 | Phase 196 goal: "review findings dispositioned"; Phase 196 SC4: "code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale"; 195-REVIEW-DISPOSITION.md records all 6 as `open` |

### Advisory (New Scope, Unevidenced)

N/A — initial verification (the convergence evidence gate applies only to re-verification). No new-scope blocker is claimed.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `.github/workflows/ci.yml` | 19 `uses:` lines pinned in place at lines 28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245; line count 255; triggers/permissions unchanged | ✓ VERIFIED | All 19 lines pinned to exact SHAs + `# vX.Y.Z`; 255 lines; line 6 `tags: ['v*']`, line 136 tag gate, permissions at 20-21 and 139-141 intact; diff only on the 19 lines |
| `.github/workflows/d89-proof.yml` | 3 `uses:` lines pinned at 45,48,66; line count 74; permissions unchanged | ✓ VERIFIED | 3 pinned lines exact; 74 lines; lines 12-13 `contents: read` intact; diff only on the 3 lines |
| `.github/workflows/pages.yml` | 4 `uses:` lines pinned at 25,26,34,46; v4/v3 majors preserved; line count 46; permissions unchanged | ✓ VERIFIED | 4 pinned lines exact (checkout v4.4.0, setup-node v4.4.0, upload-pages-artifact v3.0.1, deploy-pages v4.0.5); 46 lines; lines 11-14 permissions intact; diff only on the 4 lines |
| `test/ci-action-pinning.test.mjs` | New zero-dependency `node:test` guard: EXPECTED_SHAS map, scanUsesLines/pinViolations, fixture discrimination, real-tree pin + allow-list, SC4 test | ✓ VERIFIED | 180 lines; 4 active tests, 4 pass / 0 fail; imports only Node built-ins; expected-SHA map 8 actions / 10 SHAs; wired by package.json:21 `test/*.test.mjs` glob and ci.yml:37 `npm test`; red-first verified |
| `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` | New additive closure record: record-only header, scan_sha provenance, 26-row table, non-edit statement, release/carve-out notes | ✓ VERIFIED | 71 lines; record-only status; `scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, `results: 91`; 26 rows matching archived rows 1-26 and current lines (0 mismatches); explicit non-edit statement; release deferral and carve-out notes present |

**Artifacts:** 5/5 verified

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `test/ci-action-pinning.test.mjs` | `.github/workflows/*.yml` | `readdirSync`/`readFileSync` over `WORKFLOW_DIR`, auto-discovered by `npm test` (`test/*.test.mjs`, package.json:21) and CI build job (`ci.yml:37`) | ✓ WIRED | Real-tree tests read the three workflow files from disk and report 26 hits; guard suite ran green 4/4 |
| `test/ci-action-pinning.test.mjs:EXPECTED_SHAS` | 195-RESEARCH Pinned SHA Map (10 SHAs) ↔ 26 pinned workflow lines ↔ `195-SEMGREP-CLOSURE.md` rows 1-26 | action-keyed allow-list compared against scanned real hits; closure rows programmatically checked against current workflow lines | ✓ WIRED | Map identical to Pinned SHA Map (8 actions / 10 SHAs); 26 real hits all in map; closure 26 rows ↔ triage 26 rows ↔ current lines 0 mismatches |
| `.github/workflows/ci.yml:6` `tags: ['v*']` | `.github/workflows/ci.yml:136` `if: startsWith(github.ref, 'refs/tags/v')` | Guard SC4 test (`:169-180`) anchored regex assertions | ✓ WIRED | Both lines present byte-identical; anchored assertions in SC4 test pass; docker-publish permissions 139-141 and pages/d89 permissions asserted |
| `195-SEMGREP-CLOSURE.md` | archived `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` rows 1-26 | read-only citation; baseline `git diff --exit-code 02eefc28...` | ✓ WIRED | Archived triage byte-identical vs baseline (exit 0, no output); zero changes under `.planning/milestones/`; closure is additive only |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `test/ci-action-pinning.test.mjs` `scanUsesLines` / `pinViolations` | workflow text lines | `readdirSync(WORKFLOW_DIR)` + `readFileSync(join(WORKFLOW_DIR, name), 'utf8')` over real `.github/workflows/{ci,d89-proof,pages}.yml` | Yes — 26 real `uses:` hits and 0 violations on the pinned tree; 26 violations on the extracted pre-fix tree | ✓ FLOWING |
| `test/ci-action-pinning.test.mjs` allow-list test | `EXPECTED_SHAS` + scanned action/SHA pairs | real file scan compared to the 10-SHA allow-list derived from 195-RESEARCH | Yes — 26 hits, 19/3/4 per-file counts | ✓ FLOWING |
| `195-SEMGREP-CLOSURE.md` table | row → file:line → old ref → pinned value | archived triage rows 1-26 + current workflow lines | Yes — programmatic audit 26/26 rows, 0 mismatches | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Guard suite on pinned tree | `node --test test/ci-action-pinning.test.mjs` | 4 tests / 4 pass / 0 fail, exit 0 | ✓ PASS |
| Red-first guard on extracted pre-fix tree (commit 78171290) | `git archive 78171290 … \| tar -x -C /tmp/opencode/redcheck195 && node --test test/ci-action-pinning.test.mjs` | 2 real-tree tests FAIL with exactly 26 violations (ci.yml 19, d89-proof.yml 3, pages.yml 4); fixture + SC4 pass | ✓ PASS |
| Workflow YAML Prettier validity | `npx prettier --check .github/workflows/*.yml` | All matched files use Prettier code style | ✓ PASS |
| Focused regression suites | `node --test test/proxy-docs-pin.test.mjs test/compose-config.test.mjs` | 11 tests / 11 pass / 0 fail | ✓ PASS |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format check | `npm run format:check` | exit 0 | ✓ PASS |
| Archived triage immutability | `git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` | exit 0, no output; no files under `.planning/milestones/` changed | ✓ PASS |
| Closure table vs archived triage vs current workflow lines | node cross-check script | triage rows 26 / closure rows 26 / problems 0 | ✓ PASS |
| Pin count / no mutable refs / line counts | `grep -n 'uses:' …` + count + `grep -rnE 'uses:…@v[0-9]+'` + `wc -l` | 26 uses (19/3/4), 0 mutable `@vN`, line counts 255/74/46 | ✓ PASS |
| Out-of-scope file immutability | `git diff --name-only 02eefc28 -- package.json package-lock.json CHANGELOG.md`; `git tag --points-at <phase commits>`; tag list | empty diff; no tag on phase commits; newest tag v3.30.2 (2026-12-17) | ✓ PASS |
| Full test suite | `npm test` | 3921 tests / 3878 pass / 2 fail / 41 skipped — (a) documented pre-existing `test/release-identity.test.mjs` CHANGELOG-link carve-out; (b) `test/domain-admission.test.mjs` "dedupe idempotency" hit `EADDRINUSE 127.0.0.1:34117` (environmental port collision, not phase-195) and passes in isolation; exit 1 expected | ✓ PASS (phase scope) |
| Isolated rerun of the port-collision failure | `node --test --test-name-pattern="dedupe idempotency" test/domain-admission.test.mjs` | 1 test / 1 pass / 0 fail, exit 0 (confirms the full-run failure was an EADDRINUSE flake, not a phase-195 regression) | ✓ PASS |
| Debt-marker scan | `grep -nE 'TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER'` over changed files | 0 matches | ✓ PASS |
| Disabled-test / circular-test scan | grep `.skip`/`.todo`/file writes in guard test | 0 matches | ✓ PASS |

### Probe Execution

No probe scripts declared in PLAN/SUMMARY and none present under `scripts/*/tests/probe-*.sh` — Step 7c SKIPPED. Deterministic evidence comes from the `node:test` guard suite, the pre-fix tree replay, git diffs, and the closure cross-check.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| CI-01 | 195-01 | Every `actions/*` and `docker/*` reference in `.github/workflows/*.yml` is pinned to a full 40-hex commit SHA with the human-readable version in a trailing comment — no mutable major tag remains | ✓ SATISFIED | 26/26 references pinned in place to the 10 resolved SHAs with `# vX.Y.Z`; 0 mutable `@vN`; allow-list guard + SC4 test pass; pages majors preserved; REQUIREMENTS.md marks CI-01 `[x]` Complete |
| CI-02 | 195-01 | A repository check/test guards the SHA-pinning invariant (no mutable `uses: owner/action@vN` in `.github/workflows/`) and the semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows as closed | ✓ SATISFIED | Guard `test/ci-action-pinning.test.mjs` red-first (26 violations on pre-fix tree) → green 4/4, auto-discovered by `npm test`; additive closure record maps rows 1-26 with pinned evidence; archived triage byte-identical vs baseline; REQUIREMENTS.md marks CI-02 `[x]` Complete |

No orphaned requirements: `REQUIREMENTS.md` maps only CI-01 and CI-02 to Phase 195; both are claimed by 195-01-PLAN.md frontmatter (`requirements: [CI-01, CI-02]`) and both are marked `[x]` Complete in the traceability table.

### Decision Coverage

N/A — no CONTEXT.md (or `<decisions>` block) exists for Phase 195 (confirmed by 195-RESEARCH.md and the phase directory listing); the decision gate skips cleanly.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `test/ci-action-pinning.test.mjs` | 48-67 | WR-01: block-scalar scanner computes `blockIndent` from the line's leading whitespace rather than the key column for inline `- run: \|` headers, and the comment early-return precedes block-termination bookkeeping. Verified: `- run: \|` followed by a sibling-key `uses:` line returns 0 hits | ⚠️ Warning | Guard misses one malformed YAML shape (a step with both `run:` and `uses:` is itself rejected by GitHub Actions); current workflows unaffected. Review disposition `open` (deferred to Phase 196) |
| `test/ci-action-pinning.test.mjs` | 76-85 | WR-02: quote stripping happens before `#` splitting and uses `indexOf` (first `#`). Verified: `uses: 'actions/checkout@<sha>' # v7.0.1` is rejected as a bad SHA, and `# v7.0.1 # extra` is rejected as missing a comment | ⚠️ Warning | False positive on valid quoted-ref trailing-comment syntax in a future edit; current workflows unquoted and unaffected. Review disposition `open` (deferred to Phase 196) |
| `test/ci-action-pinning.test.mjs` | 102-108 | WR-03: per-file `hits.length > 0` assertion applies to every `*.yml` in `.github/workflows/`, so a future uses-less workflow would fail the suite | ⚠️ Warning | False failure for a legitimate new uses-less workflow; no impact on the three current workflows. Review disposition `open` (deferred to Phase 196) |
| `.github/workflows/d89-proof.yml` | 58-60 | WR-04: direct `${{ matrix.slot }}` interpolation in a `run:` script, unlike the env-routed `ci.yml:232-234` hardening | ⚠️ Warning | Pre-existing pattern outside the phase 195 pin delta; matrix is a static integer list 1-20 (not attacker-controlled). Review disposition `open` (deferred to Phase 196; noted in 195-SECURITY.md as not a phase-195 threat) |
| `test/ci-action-pinning.test.mjs` | 119-127 | IN-01: allow-list test re-implements quote/`#`/`@` parsing instead of sharing a helper with `pinViolations` | ℹ️ Info | Maintenance risk; current behavior consistent on the real tree. Review disposition `open` |
| `test/ci-action-pinning.test.mjs` | 86-90 | IN-02: version comment shape not bound to the pinned SHA; a cross-major SHA swap within one action's set would pass | ℹ️ Info | Optional hardening; current pins and comments are correct. Review disposition `open` |
| — | — | Debt markers (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) | — | None found in the changed files |
| — | — | Stubs / hardcoded-empty data / disabled tests / circular tests | — | None found; the guard is a real fs-reading test with independent expected values |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `test/ci-action-pinning.test.mjs` | CI-01, CI-02 | 4 | 0 | No — reads real workflow files and compares against the independently researched allow-list; fixture cells mutate refs and assert rejection/acceptance; red-first replay confirms falsifiability | Behavioral / Value | OK |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0

### Prohibitions (Unresolved — Flagged)

All 4 plan prohibitions (195-01) are `status: unresolved`, descriptor-less (no `verification` tier, no wired enforcement evidence). None may be silently green: each is flagged **`unverified-prohibition — human review recommended`** (non-authoritative LLM-judge verdicts recorded in frontmatter and below). All 4 judge compliant on codebase evidence; human resolution is still required before the phase can be marked `passed`.

| # | Plan | Prohibition | Inspection verdict | Evidence | Flag |
| - | ---- | ----------- | ------------------ | -------- | ---- |
| 1 | 195-01 | MUST NOT modify, rewrite, relocate, or delete the archived v3.30 semgrep triage or any file under `.planning/milestones/` — closure is additive only | compliant (non-authoritative) | Baseline diff on the archived triage exits 0 with no output; no file under `.planning/milestones/` changed since 02eefc28; closure is the new phase-dir companion only | unverified-prohibition — human review recommended |
| 2 | 195-01 | MUST NOT upgrade an action major while pinning, or change workflow triggers, permissions, job logic, or line count beyond replacing the `@vN` suffix on the 26 `uses:` lines | compliant (non-authoritative) | Pin commit 26 insertions / 26 deletions only on `uses:` lines; line counts 255/74/46 unchanged; pages v4/v3 majors kept; ci/d89 v7/v3/v5/v6 kept; ci.yml:6, ci.yml:136, permissions blocks byte-identical; SC4 test passes | unverified-prohibition — human review recommended |
| 3 | 195-01 | MUST NOT create or push a git tag, bump `package.json` version, or edit `CHANGELOG.md` / fix `test/release-identity.test.mjs` — release sequencing deferred to Phase 196 | compliant (non-authoritative) | Zero diff on `package.json`/`package-lock.json`/`CHANGELOG.md` since a73baa13; version stays 3.30.2; no tag on 78171290/f6469fa9/90fda02d; newest tag v3.30.2 from 2026-12-17; release-identity test untouched | unverified-prohibition — human review recommended |
| 4 | 195-01 | MUST NOT add a new dependency, YAML parser, workflow linter, or non-node:test runner to implement, bypass, or weaken the guard — zero new deps | compliant (non-authoritative) | `package.json`/`package-lock.json` zero diff; guard imports only `node:assert/strict`, `node:fs`, `node:path`, `node:url`, `node:test`; no YAML library or external linter | unverified-prohibition — human review recommended |

### Human Verification Required

All automated must-have truths pass (5/5) with no failing phase tests or gaps. This is an infrastructure/CI phase with no user-facing elements, so there are no manual UI items. The only human input required is explicit resolution of the **4 unresolved (descriptor-less) plan prohibitions** above.

### 1. Resolve the 4 unresolved plan prohibitions

**Test:** Review the prohibitions table above (195-01 ×4) and confirm each verdict on the current codebase.
**Expected:** Each prohibition is marked resolved/accepted by a human (all 4 non-authoritative judge verdicts are "compliant (non-authoritative)" on codebase evidence), or an override is recorded.
**Why human:** The prohibitions carry `status: unresolved` with no verification tier or wired enforcement evidence; per the prohibition soft-gate they are flagged `unverified-prohibition — human review recommended` and cannot be silently absorbed into a `passed` verdict by the verifier.

### Gaps Summary

No gaps found. All 5 must-have truths and all 4 ROADMAP success criteria are verified with codebase evidence:

1. All 26 workflow `uses:` references are pinned in place to the 10 resolved 40-hex commit SHAs with `# vX.Y.Z` comments; 0 mutable `@vN` remain; line counts, triggers, permissions, and current majors are preserved.
2. `test/ci-action-pinning.test.mjs` enforces the invariant with the exact 10-SHA allow-list, fixture-level two-way discrimination, and SC4 assertions; it was independently reconstructed RED against the pre-fix tree (26 violations) and runs 4/4 green today.
3. `195-SEMGREP-CLOSURE.md` records all 26 archived accepted-risk rows closed with matching file:line/pinned evidence; the archived v3.30 triage is byte-identical to baseline `02eefc28` and nothing under `.planning/milestones/` changed.
4. `npm run lint`, `npm run format:check`, workflow Prettier, and focused suites exit 0; the full `npm test` fails only on the documented pre-existing `test/release-identity.test.mjs` CHANGELOG-link carve-out plus one environmental EADDRINUSE port-collision flake that passes in isolation; no tag, version bump, or `CHANGELOG.md` edit occurred.

The 6 code-review findings in 195-REVIEW.md (0 critical / 4 warning / 2 info) remain `open` in 195-REVIEW-DISPOSITION.md and are deferred to Phase 196, whose SC4 requires review findings to be dispositioned (0 open) or documented with rationale.

**Status rationale:** `human_needed` (not `gaps_found`, not `passed`). Rule 1 of the decision tree does not fire (no failed truth, no missing/stub artifact, no broken key link, no blocker debt marker). However, the 4 unresolved descriptor-less plan prohibitions are flagged `unverified-prohibition — human review recommended`; per the prohibition soft-gate a flagged prohibition is a human-verification item and must never be silently absorbed into a `passed` verdict. Once a human resolves those 4 flagged prohibitions (or records overrides), the phase can be marked `passed`.

### Verification Metadata

**Verification approach:** Goal-backward (must_haves + ROADMAP success criteria)
**Must-haves source:** 195-01-PLAN.md frontmatter + ROADMAP.md Phase 195 success criteria
**Automated checks:** guard 4/4, focused suites 11/11, pre-fix red replay (26 violations), lint exit 0, format:check exit 0, workflow Prettier pass, archived-triage baseline diff exit 0, closure cross-check 0 mismatches, full suite 3921 tests / 3878 pass / 2 fail (documented pre-existing carve-out + isolated-pass EADDRINUSE flake) / 41 skipped
**Human checks required:** 1 (4 flagged unresolved prohibitions)
**Probes:** none declared/present (skipped)

---

_Verified: 2026-12-19T09:51:41Z_
_Verifier: the agent (gsd-verifier)_
