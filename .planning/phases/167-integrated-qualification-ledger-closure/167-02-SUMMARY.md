---
phase: 167
plan: 02
subsystem: format-gate / test-guard-disclosure
tags: [prettier, qual-01, mn-01, mn-02, compose-tag-guard, pass-token, discriminating-tests, digest-receipt]
requires:
  - npm run format:check (prettier ^3.10.1) currently red on exactly 5 files (167-RESEARCH Finding B)
  - Phase 166 MN-01/MN-02 review findings (166-REVIEW-DISPOSITION.md, folded per D-10)
  - docker-compose.yml already carries `:latest` (D-07) — untouched by this plan
  - pass-token.mjs (166-01 HARD-03 helper) as the accepted structural input
provides:
  - The five format:check-red files formatted pre-seal, pre/post sha256 pairs receipted in evidence/hygiene-format.json
  - Repo-wide `npm run format:check` exit 0 as of this plan's head (re-asserted by 167-10 at the seal)
  - test/compose-config.test.mjs — real tag-or-digest guard (assertImageLine) with both-direction discrimination unit
  - test/pass-token.test.mjs — MN-02 discriminating regression (isTimingSafeCompareSource) that fails against the pre-166 `===` fixture
  - test/fixtures/pass-token-old-compare.mjs — the old implementation preserved verbatim as a fixture
affects:
  - 167-10 (re-asserts repo-wide format:check + lint at the seal)
  - 167-11 (requalification rows attest against the NEW postSha256 digests for FLK-04/FLK-06 proof inputs)
  - 167-03/167-04 (DEPLOY.md §10 sentence about the compose test is made true by this plan, corrected there)
tech-stack:
  added: []
  patterns:
    - Discriminating-guard rule: every carry-list guard ships with a negative case and a unit that proves the predicate fails for it (a guard that cannot fail is not a guard)
    - Proof-input hygiene: pre/post sha256 receipt in evidence/hygiene-format.json; proof-input digests change exactly once, in Wave 1, before any proof slot or seal
key-files:
  created:
    - test/fixtures/pass-token-old-compare.mjs
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/hygiene-format.json
  modified:
    - CHANGELOG.md
    - export/restore.js
    - test/dependencies.test.mjs
    - test/restore-overwrite.test.mjs
    - test/upload.test.mjs
    - test/compose-config.test.mjs
    - test/pass-token.test.mjs
key-decisions:
  - "Formatting landed as a scoped 5-file prettier --write with line-by-line diff review and pre/post digest receipts — never a repo-wide format run; proof-input digests (FLK-04/FLK-06) now change only here, never after a proof slot"
  - "MN-01 guard shape: assertImageLine requires an explicit :tag or @sha256:<64 hex> and explicitly refuses the stale :3.18 two-component pin (CI v-strip means such tags never publish); docker-compose.yml untouched"
  - "MN-02 shape: source-structural predicate (hash both sides + timingSafeEqual + no raw compare of the two string inputs) accepted against real pass-token.mjs, rejected against the verbatim old === fixture"
requirements-completed: []  # QUAL-01 declared here but shared with 13 sibling plans — ready-ids gate keeps it open until the last sibling summary lands
commits: 4
plan_head_before: 60e3030bd7dca00b7ca4425d8aa8db7bed18bf59
plan_head_after: 47d4f34e
estimate:
  tokens: 31071
  tasks: 3
actuals:
  tokens: 4400
  tasks: 3
  commits: 4
coverage:
  - deliverable: "Five format:check-red files formatted pre-seal with pre/post digest receipt"
    verification:
      - kind: command
        ref: "npx prettier --check <5 files> (exit 0) + FORMAT_RECEIPT_OK node check on evidence/hygiene-format.json (5 digest pairs)"
        status: pass
    human_judgment: false
  - deliverable: "Formatting is intent-neutral on the two executed proof inputs and the dependency-pin contract"
    verification:
      - kind: unit
        ref: "node --test test/dependencies.test.mjs test/restore-overwrite.test.mjs test/upload.test.mjs — 61/61 pass, exit 0"
        status: pass
      - kind: command
        ref: "line-by-line diff review: wrapping/quote/markdown spacing only, no literal/regex/assertion/fixture change"
        status: pass
    human_judgment: false
  - deliverable: "MN-01: compose guard rejects stale :3.18 pin and tagless image, accepts :latest and @sha256 digest"
    verification:
      - kind: unit
        ref: "test/compose-config.test.mjs#the tag-or-digest guard discriminates (both-direction unit, 5/5 green) + MN01_DISCRIMINATING_OK source grep"
        status: pass
    human_judgment: false
  - deliverable: "MN-02: pass-token regression fails against the pre-166 === compare"
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#the MN-02 predicate rejects the pre-166 === compare fixture (9/9 green) + MN02_DISCRIMINATING_OK grep"
        status: pass
    human_judgment: false
  - deliverable: "Repo-wide format gate stays green through subsequent Wave-1 writes"
    human_judgment: true
    rationale: "Green at this plan's head, but 167-03/08/09 write the tree after this summary — the repo-wide gate is 167-10's seal responsibility by plan design"
---

# Phase 167 Plan 02: Integrated Qualification — Format Gate & Discriminating Guards Summary

**One-liner:** Closed the two gate items D-09/D-10 never named — took the format gate from red-on-five-files to green with pre/post sha256 receipts for the two executed proof inputs, and replaced the two non-discriminating Phase 166 guards with real ones: a compose tag-or-digest guard that throws on the stale `:3.18` pin and tagless images, and a pass-token regression that provably fails against the pre-166 `===` fixture.

## Accomplishments

- **Task 1 (format, pre-seal):** Recorded pre-sha256 for the five red files, ran scoped `npx prettier --write` on exactly those five paths, reviewed the diff line-by-line (formatting-only: wrapping, quote normalisation where a string contains an apostrophe, markdown heading spacing — no literal/regex/assertion/fixture change), re-ran the three touched test files (61/61 pass), and wrote `evidence/hygiene-format.json` with five pre/post digest pairs, `formatCheck: "exit 0"`, the three test verdicts and a wall timestamp. The FLK-04/FLK-06 proof-input digests changed once, in Wave 1, before any proof slot — `test/restore-overwrite.test.mjs` post-digest `c9f39b11…`, `test/upload.test.mjs` post-digest `e238fed1…`.
- **Task 2 (MN-01):** Replaced the vacuous final assertion (non-empty image line — passed for `:3.18` and tagless) with `assertImageLine(line)`: requires `^image: ghcr\.io/jmaillot/projects-studio(:tag|@sha256:<64 hex>)$` and explicitly refuses the stale `:3.18` two-component pin. A second `test()` exercises the predicate in both directions (accepts `:latest` and a digest pin; throws on `:3.18` and tagless). `docker-compose.yml` untouched.
- **Task 3 (MN-02):** Added `test/fixtures/pass-token-old-compare.mjs` — the pre-166 `headerValue === envValue` implementation preserved verbatim, fixture-only, contains no `timingSafeEqual`. Added `isTimingSafeCompareSource(src)` to `test/pass-token.test.mjs` (accepts only: both sides SHA-256 hashed + `crypto.timingSafeEqual` + no raw equality compare of the two string inputs) with two cases: accepts the real `pass-token.mjs`, rejects the fixture. All existing behavioural cases untouched, including the MJ-01 fail-closed pins and the call-site precheck scrape (9/9 green).

## Verification Results

- Task 1 verify chain: scoped `prettier --check` on the five files → exit 0; three test files → 61/61, exit 0; `FORMAT_RECEIPT_OK` (5 files, every pre/post digest present).
- Task 2 verify chain: `node --test test/compose-config.test.mjs` → 5/5; `MN01_DISCRIMINATING_OK` (source carries the `:3.18` negative case and the `@sha256` acceptance case).
- Task 3 verify chain: fixture contains no `timingSafeEqual` (grep-verified negative); `node --test test/pass-token.test.mjs` → 9/9; `MN02_DISCRIMINATING_OK` (source references the old-compare fixture).
- Plan-level: combined `node --test` over the five touched test files → **75/75 pass, exit 0**; both guards demonstrably reject their negative case.
- **Repo-wide `npm run format:check` is green at this plan's head** (informational; 167-10 re-asserts it at the seal once the other Wave-1 writes land).

## Task Commits

1. **Task 1: Format the five red files in place, receipt the digests** - `9a27d03a` (chore)
2. **Task 2: MN-01 — discriminating compose tag-or-digest guard** - `e9a17b6f` (test)
3. **Task 3: MN-02 — pass-token regression fails against the old `===` compare** - `9eafffbb` (test)

**Auto-fix commit:** `47d4f34e` (fix — prettier-clean the Task 2 edit)

## Files Created/Modified

- `CHANGELOG.md` — markdown heading spacing (formatting only)
- `export/restore.js` — destructuring wrap in `overwriteProjectFragment` (formatting only)
- `test/dependencies.test.mjs` — matchAll spread collapse + assert message unwrap (formatting only)
- `test/restore-overwrite.test.mjs` — quote normalisation + line wraps (formatting only; new digest is the FLK-04 proof-input pin going forward)
- `test/upload.test.mjs` — arrow-body unwrap (formatting only; new digest is the FLK-06 `uploadTestSha256` pin going forward)
- `test/compose-config.test.mjs` — `assertImageLine` guard + both-direction discrimination unit
- `test/pass-token.test.mjs` — `isTimingSafeCompareSource` predicate + accept/reject cases
- `test/fixtures/pass-token-old-compare.mjs` — NEW: the old `===` implementation, fixture only
- `evidence/hygiene-format.json` — NEW: five pre/post digest pairs, formatCheck + test verdicts, proof-input note

## Decisions Made

- Scoped 5-file `prettier --write` with line-by-line diff review and digest receipts (per plan/T-167-04) — never `npm run format` repo-wide unexamined.
- MN-01 refuses `:3.18` by explicit assertion rather than by narrowing the tag regex — `:3.18` *matches* the generic `:tag` pattern (two-component), so only the named stale-pin check discriminates it; the comment records why (CI v-strip: such tags publish only `:latest`).
- MN-02 ships as a source-structural predicate over the module text (per PATTERNS.md analog :426-428), with the old implementation preserved as a fixture rather than synthesised inline, so the discrimination is exercised against real bytes.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Task 2 edit was not prettier-clean**
- **Found during:** Plan-level verification (repo-wide `format:check` run)
- **Issue:** The hand-wrapped `assert.doesNotThrow(...)` call in the new discrimination unit did not match prettier's output, leaving the repo-wide gate red on `test/compose-config.test.mjs`.
- **Fix:** `npx prettier --write` on the file (single-line collapse, formatting only), tests re-run green.
- **Files modified:** test/compose-config.test.mjs
- **Verification:** repo-wide `npm run format:check` → exit 0; compose-config suite 5/5.
- **Committed in:** 47d4f34e

**Total deviations:** 1 auto-fixed (1 bug). **Impact:** formatting-only; no scope creep.

## Issues Encountered

None beyond the deviation above.

## Known Stubs

None.

## Authentication Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- QUAL-01's format component is green and dated before the seal; lint was closed by 167-01. 167-10 re-asserts both repo-wide at the seal.
- **167-11 must attest the requalification lanes against the NEW digests** in `evidence/hygiene-format.json` (`test/restore-overwrite.test.mjs` `c9f39b11…` for FLK-04's `PRODUCT_FILES`, `test/upload.test.mjs` `e238fed1…` for the 164 `uploadTestSha256` pin) — the pinned values from Phase 163/164 are now stale by design, changed once, pre-proof.
- MN-01/MN-02 closed with discriminating tests; 167-03/167-04 make `docs/DEPLOY.md` §10's claim about the compose test true in prose (MN-07).
- QUAL-01 itself remains open (declared by 13 sibling plans) — the ready-ids gate keeps it unmarked until the last sibling summary lands.

## Self-Check: PASSED

- All 9 created/modified files exist on disk (`[ -f ]` verified).
- Commits found via `git log --grep 167-02`: 9a27d03a, e9a17b6f, 9eafffbb, 47d4f34e.
- All task acceptance criteria re-run green (verify chains + plan-level verification above).
- Evidence receipt validated by the task's own node check (FORMAT_RECEIPT_OK).
