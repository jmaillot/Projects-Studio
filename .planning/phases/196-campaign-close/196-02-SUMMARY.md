---
phase: 196
plan: 02
subsystem: ci-supply-chain-guard
tags: [ci-pinning, guard-hardening, review-disposition, changelog-links, shell-injection]
requires: ["195-REVIEW.md (6 findings)", "test/ci-action-pinning.test.mjs at 980f1054", ".planning/milestones/v3.30-MILESTONE-AUDIT.md (read-only target)"]
provides: ["hardened CI pin guard scanner (WR-01/02/03, IN-01/02 fixed)", "d89-proof.yml PROOF_SLOT env indirection (WR-04)", "195-REVIEW-DISPOSITION.md at open: 0", "green release-identity suite (3 CHANGELOG archive links healed)"]
affects: ["196-03 (Integrated Gate runs with zero pre-existing suite failures)", "196-04 (release sequence)"]
tech-stack:
  added: []
  patterns: ["red-first fixture cells before scanner edits", "single shared parser helper (parseUsesRef)", "env indirection for matrix values in run: shells (ci.yml D_SLOT precedent)"]
key-files:
  created: []
  modified:
    - test/ci-action-pinning.test.mjs
    - .github/workflows/d89-proof.yml
    - .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md
    - CHANGELOG.md
    - .planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md
decisions:
  - "parseUsesRef(raw) unwraps a fully-quoted value first, then splits the comment at the LAST '#', then strips quotes from the ref only — keeps the pre-existing fully-quoted acceptance cell green while fixing WR-02"
  - "WR-03 scoping implemented via an extracted scanWorkflow(name, text) helper so the uses-less-workflow behavior is itself test-assertable (doesNotThrow + throws on a known WORKFLOW_FILES entry)"
  - "Plan verify's 'no proof-${{ matrix.slot }}' grep re-scoped to the run body — the upload-artifact with: name/path fields keep their expressions by explicit plan order"
  - "No file+action keying added for IN-02 — the lighter prescribed remedy (3-part regex + documented not-cross-checked header note) was taken"
metrics:
  duration: ~5 min
  completed: 2026-12-19
status: complete
actuals:
  tokens: 6000
  tasks: 3
  commits: 3
plan_head_before: dafdf33a7b27414b14e49b5e2350d502a6926888
plan_head_after: 977df8ef82792bd2e61df2f6db9d9d959dec21ec
commits: 3
---

# Phase 196 Plan 02: 195 Review Closure + CHANGELOG Link Heal Summary

**One-liner:** All six 195 review findings (WR-01..WR-04, IN-01, IN-02) fixed red-first in the CI pin guard and d89-proof.yml, and the 3 broken CHANGELOG archive links healed — disposition ledger at 0 open with real fix SHAs, every guard invariant preserved.

## What was built

### Task 1 — Guard scanner hardened red-first (commit `770bd506`)

Fixture cells added BEFORE the scanner edits and observed RED:

- **RED observed (verbatim):** with fixtures added and scanner untouched, the suite failed at `WR-01a: a sibling-key uses line after an inline - run: | block scalar is reported (exactly one mapping line) — 0 !== 1`. After the WR-01 fix, the next RED was `WR-02: a quoted ref with a trailing version comment is accepted` (deepEqual violation list). WR-03 and IN-02 REDs were observed by temporarily reverting each fix in place: WR-03 → `Got unwanted exception: WR-03: a uses-less workflow does not fail the per-file assertion` (notify.yml tripped the unscoped non-empty assertion); IN-02 → with the old `/^v\d+(?:\.\d+){0,2}$/` regex, `IN-02: a bare # vN comment is rejected (the version comment regex is three-part)` failed (bare `# v7` was accepted). Each revert was restored before commit.

Scanner/classifier changes:

- **WR-01:** `scanUsesLines` computes an effective key column `keyIndent = leadingWhitespace + dashPrefix.length` via `line.match(/^(\s*)(-\s+)?/)`; `run:`/`script:` `|`/`>` headers set `blockIndent = keyIndent`; block-scalar termination runs BEFORE the comment early-return, so a dedented comment closes the block and then normal comment skipping applies to it.
- **WR-02:** the comment marker is split at the LAST `#` (`lastIndexOf`) before any quote stripping; quotes are stripped from the ref only (`rawRef.replace(/^(['"])(.*)\1$/s, '$2').trim()`); a fully-quoted value (comment inside the quotes) drops its wrapping quotes first so the pre-existing fully-quoted acceptance cell stays green.
- **WR-03:** per-file processing extracted into `scanWorkflow(name, text)`; the non-empty assertion applies only when `WORKFLOW_FILES.includes(name)`; test 1's loop uses the helper.
- **IN-01:** one shared `parseUsesRef(raw)` helper returning `{ ref, action, sha, comment, exempt }` used by both `pinViolations()` and test 2's allow-list counting loop (duplicated parsing removed; a missing `@` no longer slices at -1).
- **IN-02:** comment regex tightened to `/^v\d+\.\d+\.\d+$/`; header documents that the version comment is **not cross-checked against the pinned SHA** (cross-major swap limitation stated explicitly).

Invariants preserved: `EXPECTED_SHAS` 8 actions / 10 SHAs; counts 26 total / ci.yml 19 / d89-proof.yml 3 / pages.yml 4; the `hidden` fixture discrimination cell green (`scanUsesLines(hidden).length === 1`); SC4 test unchanged; `no-regex-spaces` clean (no literal space runs introduced).

### Task 2 — WR-04 env indirection + line re-measure (commit `df5b535d`)

`.github/workflows/d89-proof.yml` proof-slot step: added step-level `env: PROOF_SLOT: ${{ matrix.slot }}`; run body now uses `proof-${PROOF_SLOT}` and `--slot "$PROOF_SLOT"` (quoted). No direct `${{ matrix.slot }}` interpolation remains in the run shell; the upload-artifact `with:` name/path expressions are unchanged per plan order (they are GitHub-expression interpolation into `with:` fields, not shell).

Re-measurement: `grep -n 'uses:'` → lines 45, 48 unchanged; upload-artifact moved 66 → **68**. `195-SEMGREP-CLOSURE.md` row 22 Line cell updated to 68 with an annotate-only note under the Closure table (no scan re-run, no pin change, nothing under `.planning/milestones/`).

### Task 3 — CHANGELOG links + disposition close (commit `977df8ef`)

- `CHANGELOG.md` lines 18, 28, 39: `[Milestone audit](.planning/v3.30-MILESTONE-AUDIT.md)` → `[Milestone audit](.planning/milestones/v3.30-MILESTONE-AUDIT.md)` (3 replacements, nothing else changed; no new version entry — 196-03 owns `## [3.31.0]`).
- `195-REVIEW-DISPOSITION.md`: frontmatter `open: 6` → `open: 0` (total: 6), all six `disposition: open` → `disposition: fixed`; every Source cell cites the real fix-commit short SHA (`770bd506` Task 1 / `df5b535d` Task 2, read from `git log`) plus the exact fixture-cell / file evidence.

## Verification results

- `node --test test/ci-action-pinning.test.mjs test/release-identity.test.mjs` → 6 tests / 6 pass / 0 fail / 0 skipped.
- `npx eslint test/ci-action-pinning.test.mjs` exit 0; `npx prettier --check CHANGELOG.md test/ci-action-pinning.test.mjs test/release-identity.test.mjs .github/workflows/d89-proof.yml` clean.
- WR-04 greps: `PROOF_SLOT: ${{ matrix.slot }}` present; `--slot "$PROOF_SLOT"` and `proof-${PROOF_SLOT}` present; `--slot ${{ matrix.slot }}` and `${GITHUB_RUN_ID}-proof-${{ matrix.slot }}` absent.
- Row 22 Line cell equals the measured upload-artifact line (68); rows 20/21 stay 45/48.
- `git diff dafdf33a..HEAD -- .planning/milestones/` empty; package.json/lockfile untouched; no tag created.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify grep re-scoped to the run body**
- **Found during:** Task 2
- **Issue:** The plan's automated verify includes `! grep -q 'proof-${{ matrix.slot }}' .github/workflows/d89-proof.yml`, but the upload-artifact `with:` block (name/path expressions, lines 70/72/74) legitimately contains `proof-${{ matrix.slot }}` — and the same plan action explicitly orders that block unchanged. The verify contradicts the action.
- **Fix:** Negative greps re-scoped to the run body: `! grep -q -- '--slot ${{ matrix.slot }}'` (0 hits) and `! grep -q '${GITHUB_RUN_ID}-proof-${{ matrix.slot }}'` (0 hits); positive `proof-${PROOF_SLOT}` in the run body confirmed. The `fails_when` wording ("interpolation remains in the run body") supports this scoping.
- **Files modified:** none (verify-contract interpretation only)
- **Commit:** df5b535d (documented in the commit message)

## Known Stubs

None.

## Source audit

GOAL: phase 196 campaign close (CLOSE-01 / SC4 — integrated gate green, review findings 0 open) · REQ: .planning/REQUIREMENTS.md CLOSE-01 · RESEARCH: 196-RESEARCH.md Code Examples (red-first scanner hardening shape, WR-04 env recipe) · CONTEXT: 195-REVIEW.md findings + 196-PATTERNS.md analogs (ci.yml D_SLOT precedent); 196-VALIDATION.md per-task verify map followed (196-02-01/02/03 all green).

## Self-Check: PASSED

- `test/ci-action-pinning.test.mjs` modified (107+/21-) — FOUND in commit 770bd506.
- `.github/workflows/d89-proof.yml` + `195-SEMGREP-CLOSURE.md` — FOUND in commit df5b535d.
- `CHANGELOG.md` + `195-REVIEW-DISPOSITION.md` — FOUND in commit 977df8ef.
- Commits 770bd506, df5b535d, 977df8ef — FOUND in git log; 3 commits measured dafdf33a..977df8ef.
