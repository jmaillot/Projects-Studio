---
phase: 195-ci-supply-chain-pinning
plan: 01
subsystem: infra
tags: [github-actions, supply-chain, sha-pinning, semgrep, node-test, ci]

# Dependency graph
requires:
  - phase: 190-campaign-close
    provides: archived v3.30 semgrep triage (rows 1–26 accepted-risk, scan_sha 91054854)
  - phase: 194-lead-phase-closure
    provides: phase-194 carve-outs and release sequencing context (Phase 196 owns the tag)
provides:
  - All 26 workflow `uses:` references pinned to verified 40-hex commit SHAs with `# vX.Y.Z` comments (ci.yml 19, d89-proof.yml 3, pages.yml 4)
  - Zero-dependency `node:test` pinning guard `test/ci-action-pinning.test.mjs` with exact 10-SHA `EXPECTED_SHAS` allow-list, red-first proven, running in the CI build job via `npm test`
  - Additive closure record `195-SEMGREP-CLOSURE.md` closing the 26 archived accepted-risk rows (annotate-not-rewrite; archived triage untouched)
affects: [196-release, ci-hardening, semgrep-triage]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
actuals:
  tokens: 6800      # chars/4 over the realized diff (27198 chars, a73baa13..HEAD)
  tasks: 2
  commits: 3        # MEASURED: git rev-list --count a73baa13..HEAD at SUMMARY time

# Tech tracking
tech-stack:
  added: []
  patterns: [fs-read workflow scanner with EXPECTED_SHAS allow-list, red-first guard discipline, additive record-only closure companions]

key-files:
  created:
    - test/ci-action-pinning.test.mjs
    - .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md
  modified:
    - .github/workflows/ci.yml
    - .github/workflows/d89-proof.yml
    - .github/workflows/pages.yml

key-decisions:
  - "Pinned all 26 GitHub Actions uses refs in place to the 10 verified SHAs (2026-12-19 git ls-remote + REST API, lightweight tags); pages.yml kept its v4/v3 majors, no upgrade"
  - "Guard shipped red-first: observed 26 pin violations against the pre-fix tree before any workflow edit, then pinned and observed green"
  - "Closure recorded additively (annotate-not-rewrite): archived v3.30 triage byte-identical vs baseline 02eefc28 (git diff --exit-code gate)"
  - "Release tag / package.json version deferred to Phase 196 per plan Q2, despite AGENTS.md code-bearing-push rule"

patterns-established:
  - "Pattern: workflow supply-chain guard — scanUsesLines/pinViolations line scanner with block-scalar tracking, comment skip, quote strip, ./ and docker:// exemptions, action-keyed SHA allow-list"
  - "Pattern: red-first evidence — commit the failing guard first, then the fix, so the suite cannot silently drift"

requirements-completed: [CI-01, CI-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "All 26 workflow uses references pinned in place to 40-hex commit SHAs with # vX.Y.Z comments; triggers, permissions, line counts unchanged"
    requirement: CI-01
    verification:
      - kind: unit
        ref: "test/ci-action-pinning.test.mjs#CI-01: every workflow uses reference is pinned to a 40-hex commit SHA with a version comment"
        status: pass
      - kind: unit
        ref: "test/ci-action-pinning.test.mjs#CI-01: every pinned workflow reference matches the expected-SHA allow-list"
        status: pass
      - kind: unit
        ref: "test/ci-action-pinning.test.mjs#SC4: ci.yml keeps the v* tag trigger, docker-publish tag gate, and workflow permissions"
        status: pass
      - kind: other
        ref: "npx prettier --check .github/workflows/*.yml && npm run lint && npm run format:check (all exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Zero-dependency node:test guard enforcing 40-hex + version-comment shape and the exact 10-SHA allow-list, proven red-first with 26 violations"
    requirement: CI-01
    verification:
      - kind: unit
        ref: "test/ci-action-pinning.test.mjs#CI-02 red-first: the pin guard rejects mutable, short, and uncommented refs and accepts pinned refs"
        status: pass
      - kind: other
        ref: "RED run (pre-fix tree): node --test test/ci-action-pinning.test.mjs failed with exactly 26 pin violations (ci.yml 19, d89-proof.yml 3, pages.yml 4); recorded in this SUMMARY"
        status: pass
    human_judgment: false
  - id: D3
    description: "Additive 26-row closure record pairing archived accepted-risk rows with pinned-SHA evidence; archived triage unmodified"
    requirement: CI-02
    verification:
      - kind: other
        ref: "git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md (exit 0, no output)"
        status: pass
      - kind: other
        ref: "node --test test/proxy-docs-pin.test.mjs test/compose-config.test.mjs (11 pass / 0 fail — focused regression suites)"
        status: pass
      - kind: other
        ref: "closure table row/line/old-ref/pinned-value audit against the fixed plan mapping (26/26 rows verified)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Full-suite health: only failure is the documented pre-existing test/release-identity.test.mjs CHANGELOG-link carve-out"
    verification:
      - kind: other
        ref: "npm test: 3921 tests / 3879 pass / 1 fail (test/release-identity.test.mjs:77, pre-existing) / 41 skipped / exit 1"
        status: pass
    human_judgment: true
    rationale: "The carve-out itself is a standing owner decision (Q1): the failure is accepted as pre-existing and unfixed until a future phase edits CHANGELOG.md — a human must keep endorsing that deferral at each close."

# Metrics
duration: 28 min
completed: 2026-12-19
status: complete
plan_head_before: a73baa13
plan_head_after: 90fda02d
---

# Phase 195 Plan 01: CI supply-chain pinning Summary

**All 26 GitHub Actions `uses:` references pinned in place to 10 verified 40-hex commit SHAs with `# vX.Y.Z` comments, enforced by a red-first zero-dependency `node:test` guard (26 violations observed pre-fix, zero post-fix), with the 26 archived semgrep accepted-risk rows closed in an additive record.**

## Performance

- **Duration:** 28 min
- **Started:** 2026-12-19T09:00:05Z
- **Completed:** 2026-12-19T09:28:00Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Pinned all 26 `uses:` references in place — ci.yml 19 (lines 28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245), d89-proof.yml 3 (45,48,66), pages.yml 4 (25,26,34,46) — no line added or removed (changed-line counts exactly 19/3/4); pages.yml keeps its current v4/v3 majors
- New guard `test/ci-action-pinning.test.mjs` (node:test, zero new deps) with the exact 10-SHA `EXPECTED_SHAS` map over 8 actions, block-scalar/comment skipping, quote stripping, `./` + `docker://` exemptions, and fixture-level both-directions discrimination; runs in the CI build job via the `npm test` glob
- SC4 preservation asserted by the guard: `ci.yml:6` `tags: ['v*']`, `ci.yml:136` docker-publish tag gate, and the permissions blocks in all three workflows are unchanged
- `195-SEMGREP-CLOSURE.md` records rows 1–26 closed (row #, file, line, old mutable ref → pinned `action@SHA # version`, guard test) with `scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5` provenance and an explicit non-edit statement; archived triage byte-identical vs baseline `02eefc28`

## Red-first evidence (Task 1)

Before any workflow edit, `node --test test/ci-action-pinning.test.mjs` failed the two real-tree tests with exactly **26 pin violations** — ci.yml 19 (`@v7` checkout/setup-node/upload-artifact, `@v3` login, `@v5` metadata, `@v6` build-push), d89-proof.yml 3, pages.yml 4 — while the fixture discrimination test (rejects `@vN`, short SHA, missing `# vX.Y.Z` comment, unknown 40-hex SHA; accepts pinned + quoted refs; ignores block scalars, comments, `./`, `docker://`) and the SC4 test passed. After the in-place pin edit the same suite passed 4/4.

## Task Commits

1. **Task 1 (red test): add red-first CI action pinning guard** - `78171290` (test)
2. **Task 1 (pin): pin all workflow actions to 40-hex commit SHAs (CI-01)** - `f6469fa9` (ci)
3. **Task 2: record the 26 semgrep accepted-risk rows closed (CI-02)** - `90fda02d` (docs)

**Plan metadata:** this commit (docs: complete plan)

## Files Created/Modified
- `test/ci-action-pinning.test.mjs` - repository guard: scanner + pinViolations classifier + 4 tests (pin shape, allow-list, red-first discrimination, SC4)
- `.github/workflows/ci.yml` - 19 `uses:` lines pinned in place (255 lines unchanged)
- `.github/workflows/d89-proof.yml` - 3 `uses:` lines pinned in place (74 lines unchanged)
- `.github/workflows/pages.yml` - 4 `uses:` lines pinned in place, v4/v3 majors kept (46 lines unchanged)
- `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` - additive record-only closure companion (26-row evidence table)

## Decisions Made
- SHAs resolved 2026-12-19 via `git ls-remote` + GitHub REST API; all 10 tags lightweight (commit SHA directly)
- Pinning only — no action major upgraded (pages v4/v3 preserved per Q/A2; ci/d89 keep v7/v3/v5/v6)
- Closure is additive-only in the phase directory; nothing written under `.planning/milestones/` (Q3)
- Release tag / `package.json` bump deferred to Phase 196 (Q2); no `CHANGELOG.md` edit
- Guard allow-list is action-keyed so a SHA valid for one action cannot be reused by another (Q4)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] ESLint `no-regex-spaces` errors in the new guard**
- **Found during:** Task 1 (red-test commit gate)
- **Issue:** multi-space literals inside the SC4 permission regexes tripped `no-regex-spaces` (4 errors), blocking `npm run lint`
- **Fix:** replaced literal space runs with `{2}`/`{4}`/`{6}` quantifiers (same assertions, lint-clean)
- **Files modified:** test/ci-action-pinning.test.mjs
- **Verification:** `npm run lint` exits 0; SC4 test still passes against the real workflows
- **Committed in:** 78171290 (red-test commit)

---

**Total deviations:** 1 auto-fixed (1 blocking lint issue)
**Impact on plan:** Cosmetic test-source fix required by the repo's own lint gate; no behavioral change, no scope creep.

## Issues Encountered
- The first background `npm test` captured only `tail -6`, losing aggregate counts; re-ran with full output to confirm 3921 tests / 3879 pass / 1 fail / 41 skipped and that the single failure is the documented pre-existing `test/release-identity.test.mjs:77` CHANGELOG-link carve-out (three `.planning/v3.30-MILESTONE-AUDIT.md` links moved by archive commit `b6cfeef4`; out of scope per Q1, NOT fixed).

## Verification Results

- `node --test test/ci-action-pinning.test.mjs` — 4/4 pass
- `node --test test/proxy-docs-pin.test.mjs test/compose-config.test.mjs` — 11/11 pass
- `npx prettier --check .github/workflows/*.yml` — pass
- `npm run lint` — pass (exit 0)
- `npm run format:check` — pass
- `git diff --exit-code 02eefc28... -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` — exit 0, no output
- `grep -n 'uses:'` on the three workflows — exactly 26 lines at the cited original line numbers; line counts 255/74/46 unchanged
- Full `npm test` — 3921 tests / 3879 pass / 1 fail (pre-existing carve-out, see Issues) / 41 skipped
- `git status` — only the expected files changed; `package.json`, `CHANGELOG.md`, and `.planning/milestones/` untouched; no tag created or pushed

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- CI-01/CI-02 closed; the pinning invariant is mechanically enforced in every `npm test` run (CI build job included)
- Phase 196 owns the release sequence: bump `package.json`, tag the release commit (code-bearing push per AGENTS.md), update CHANGELOG links (resolves the `release-identity` carve-out) — this plan deliberately made no release artifacts
- Deferred/known state: the standing `test/release-identity.test.mjs` failure remains red until CHANGELOG links are fixed in Phase 196

---
*Phase: 195-ci-supply-chain-pinning*
*Completed: 2026-12-19*

## Self-Check: PASSED

- All 6 created/modified files exist on disk (guard test, closure record, SUMMARY, 3 workflows).
- All 4 commits present in history: `78171290` (red test), `f6469fa9` (pin), `90fda02d` (closure record), `27b2da53` (metadata).
- Measured `git rev-list --count a73baa13..HEAD` = 4 (3 task commits + 1 metadata commit); frontmatter `commits: 3` records the task commits at SUMMARY write time per the #3968 contract.
- Re-ran at close: guard 4/4, focused suites 11/11, lint 0, format:check 0, archived-triage baseline diff exit 0.

