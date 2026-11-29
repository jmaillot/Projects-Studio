---
phase: 121-release-identity-archive-hygiene-park-classification
reviewed: 2026-11-29T00:00:00Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - CHANGELOG.md
  - package.json
  - package-lock.json
  - test/backup-routes.test.mjs
  - test/governance.test.mjs
  - test/locale-registry-fixture.test.mjs
  - test/release-identity.test.mjs
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 121: Code Review Report

**Reviewed:** 2026-11-29
**Depth:** standard
**Files Reviewed:** 6 (plus `package-lock.json`, the phase's own healed artifact, checked for consistency)
**Status:** issues_found

## Summary

The phase's production surface is minimal and sound: the version bump is internally consistent across all four identity surfaces (`package.json` 3.13.0, lockfile root 3.13.0, lockfile `packages[""]` 3.13.0 — the pre-existing 3.6.0/3.12.0 split-brain is actually healed, verified in the lockfile diff), the retroactive CHANGELOG entry matches the manifest, and `test/release-identity.test.mjs` passes (`node --test test/release-identity.test.mjs` → 1 pass / 0 fail). The three KNOWN-FLAKE header rewrites in backup-routes/governance/locale-registry are comment-only as declared. The defect class found is ironic given the phase's purpose: the "honest" corrections replace stale line-number references with **newly-stale** ones — every freshly written line reference is already wrong by 4–5 lines. No critical issues.

## Warnings

### WR-01: Newly-written KNOWN-FLAKE line references are all inaccurate (off by 4–5 lines)

**File:** `test/backup-routes.test.mjs:26`, `test/governance.test.mjs:4-10`, `test/locale-registry-fixture.test.mjs:4`
**Issue:** Phase 121's stated goal for these headers was honest, accurate cross-referencing (121-03). The rewritten refs were verified against the actual files:
- backup-routes claims the restore re-upload test is at `:534` — it is at **:539** (`grep -n "restore upload: a re-uploaded"` → 539).
- governance claims the delete-with-dispositions test is at `:197` — it is at **:202**; and the members test at `:253` — it is at **:258**.
- locale-registry-fixture claims the i18n scan gate test is at `:161` — it is at **:165**.

Every ref is consistently off by 4–5 lines, suggesting they were computed against a slightly different revision of these files than the one committed. Since these comments are explicitly "document-not-chase" family records whose only job is to point a future reader at the right test, inaccurate line numbers defeat the entire correction (this is exactly the misattribution drift the R-21 ruling was about). A future reader grepping `:534` lands mid-comment-block.
**Fix:** Correct the numbers to 539 / 202+258 / 165, or (more robustly) drop brittle line numbers in favor of the already-quoted test names, which are unique and greppable regardless of drift: `grep -n 'restore upload: a re-uploaded' test/backup-routes.test.mjs`.

## Info

### IN-01: Hardcoded version pin in release-identity.test.mjs guarantees a mandatory test edit on every release

**File:** `test/release-identity.test.mjs:35-37`
**Issue:** `assert.equal(pkg.version, '3.13.0', ...)` pins an absolute version. The next milestone's bump will turn this gate red until the literal is edited — which is arguably the intended friction (decision-cited failure messages), but it also means `npm version 3.14.0 --no-git-tag-version` alone will not produce a green tree; the test literal must be bumped in the same commit.
**Fix:** Acceptable as-is if intentional; otherwise compare the three lockfile/CHANGELOG surfaces against `pkg.version` only (already done in the other asserts) and move the absolute pin into a separate, clearly-named test so a bump turns exactly one assertion red.

### IN-02: `firstHeading[1]` accessed without optional guard after assert.ok

**File:** `test/release-identity.test.mjs:50-53`
**Issue:** Safe as written — `assert.ok(firstHeading)` on line 46 throws before line 50 when the regex fails, so `firstHeading[1]` cannot run on `null`. Noted only because the guard is ordering-dependent; reordering the asserts would introduce a TypeError instead of a decision-cited failure.
**Fix:** None required; if asserts are ever reordered, destructure first: `const [tag, version] = firstHeading ?? []`.

## Verified clean

- `package-lock.json` split-brain genuinely healed (root `3.12.0→3.13.0`, `packages[""]` `3.6.0→3.13.0`).
- CHANGELOG 3.13.0 entry matches package.json version; date 2026-11-29 matches today.
- `test/release-identity.test.mjs` runs green against the current tree.
- Comment-only diffs to backup-routes/governance/locale-registry contain no code changes (verified via full `git diff`).

---

_Reviewed: 2026-11-29_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
