---
phase: 196-campaign-close
plan: 09
subsystem: release-identity-integrated-gate
tags: [gap-closure, release, release-identity, changelog, integrated-gate, patch-release]
requires:
  - 196-08 complete (WR-04 fixed red-first, disposition 0 open / 6 fixed)
  - v3.31.0 + v3.31.1 tags immutable (objects 48a70f94…, 7af86b38…)
  - release identity 3.31.1 at HEAD (0169a2e9)
provides:
  - release identity 3.31.2 across package.json + lockfile root + packages[""] + EXPECTED_VERSION + CHANGELOG first heading
  - release-identity candidate commit 62378ea664ce3f610258ab11857826cabf0abbd4 (gate-green)
  - audit ## Gap Closure v3.31.2 / ### Integrated Gate (v3.31.2) observed-facts table
  - CHANGELOG ## [3.31.2] — 2026-12-19 patch entry with resolving audit/ROADMAP/REQUIREMENTS links
affects:
  - 196-10 (pushes main, tags 62378ea6… by explicit SHA behind checkpoint; publish record)
tech-stack:
  added: []
  patterns: ["red-first release-identity bump via npm version --no-git-tag-version (D-121-5, 196-03/196-06/190-14 precedent)", "single chained integrated gate at the measured candidate with plain-cell facts table (196-06/190-14 precedent)"]
key-files:
  created: []
  modified:
    - package.json
    - package-lock.json
    - test/release-identity.test.mjs
    - CHANGELOG.md
    - .planning/v3.31-MILESTONE-AUDIT.md
key-decisions:
  - "Release-identity candidate is 62378ea664ce3f610258ab11857826cabf0abbd4 — the gate ran at exactly this commit and the .planning-only gate-record commit does not change the candidate (196-03/196-06/v3.30.1/v3.30.2 precedent)"
  - "npm test counts 3922/3881 identical to the v3.31.1 gate — 196-08 added fixture cells inside the existing test, so no cell-count change"
  - "The v3.31.2 release-history comment clause was appended to the existing block (v3.31.1 clause kept verbatim), ending the block with 'the v3.31.0 and v3.31.1 tags are immutable'"
requirements-completed: [CLOSE-01]
status: complete
metrics:
  duration: ~14 min (gate wall 693s)
  completed: 2026-12-19
actuals:
  tokens: 1830 # chars/4 over the realized diff (7319 bytes, 2 task commits)
  tasks: 2
  commits: 3
plan_head_before: 0169a2e9fec98bceac6aaf478b679a730aaea393
plan_head_after: d763b414
commits: 3
coverage:
  - deliverable: Release identity 3.31.2 across package.json, lockfile root + packages[""], EXPECTED_VERSION, CHANGELOG first heading
    verification: [{ kind: tests, ref: "test/release-identity.test.mjs#release identity: package.json, package-lock (root + packages[]) and CHANGELOG first heading agree", status: pass }]
    human_judgment: false
  - deliverable: RED observed before the EXPECTED_VERSION/CHANGELOG edits
    verification: [{ kind: command, ref: "node --test test/release-identity.test.mjs pre-edit — '3.31.2' !== '3.31.1', exit 1, recorded verbatim below", status: pass }]
    human_judgment: false
  - deliverable: CHANGELOG [3.31.2] patch-gap-closure entry with resolving links
    verification: [{ kind: tests, ref: "test/release-identity.test.mjs#release identity: every relative link in every CHANGELOG section resolves from the repo root", status: pass }]
    human_judgment: false
  - deliverable: One chained integrated gate exit 0 at the candidate on a clean tree
    verification: [{ kind: command, ref: "npm test && npm run lint && npm run format:check && npm run build at 62378ea6 — chained rc 0, npm test 3922/3881/fail 0/41 skipped", status: pass }]
    human_judgment: false
  - deliverable: Audit Gap Closure v3.31.2 / Integrated Gate (v3.31.2) section with verbatim observed facts; v3.31.0/v3.31.1 sections untouched
    verification: [{ kind: command, ref: "grep '^## Gap Closure v3.31.2$' + '^| Candidate SHA (release-identity commit, v3.31.2) | 62378ea6…|' + unchanged v3.31.0/v3.31.1 candidate rows", status: pass }]
    human_judgment: false
  - deliverable: No tag created, nothing pushed, v3.31.0 and v3.31.1 tag objects unchanged
    verification: [{ kind: command, ref: "git tag --list v3.31.2 empty; git ls-remote --tags origin refs/tags/v3.31.2 empty; git rev-parse v3.31.0 = 48a70f94…, v3.31.1 = 7af86b38…", status: pass }]
    human_judgment: false
---

# Phase 196 Plan 09: Gap Closure v3.31.2 Release Identity + Integrated Gate Summary

**One-liner:** Release identity bumped red-first to 3.31.2 across all four surfaces (package.json, lockfile root + packages[""], EXPECTED_VERSION pin, CHANGELOG first heading) with the patch-gap-closure entry describing the 196-08 WR-04 fix; the single chained integrated gate ran green at candidate `62378ea664ce3f610258ab11857826cabf0abbd4` and its observed facts are recorded in the audit's new `## Gap Closure v3.31.2` section — no tag created, nothing pushed.

**Duration:** ~14 min (21:18Z → 21:32Z; gate wall 693s) · **Tasks:** 2/2 · **Commits:** 2 task + 1 SUMMARY · **Files:** 5

## What was built

### Task 1 (tracer) — Red-first release-identity bump to 3.31.2 (commit `62378ea6`)

- Preconditions verified: tree clean, branch `main`, package.json 3.31.1, no `v3.31.2` tag locally (`git tag --list 'v3.31.2'` empty) or on origin (`git ls-remote --tags origin refs/tags/v3.31.2` empty), `v3.31.0` object intact at `48a70f945a5b5218bc7986a7755af1a41e9088bf`, `v3.31.1` at `7af86b380a9e26fde5064913262e20f21eef8a3c`.
- `npm version 3.31.2 --no-git-tag-version` wrote package.json, package-lock.json root version and package-lock.json `packages[""].version` — the diff was version fields only (no dependency changes; lockfile dependency entries untouched). No tag created.
- **RED observed BEFORE the pin/CHANGELOG edits (verbatim):** `node --test test/release-identity.test.mjs` → 3 tests / 2 pass / **1 fail**, exit 1:

  ```
  ✖ release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree
    AssertionError [ERR_ASSERTION]: package.json version must be 3.31.1 (REL-01, D-121-5): every shipped milestone bumps the manifest in the same session

    '3.31.2' !== '3.31.1'

      at TestContext.<anonymous> (file:///home/jmaillot/Projects/Projects-Studio/test/release-identity.test.mjs:105:10)
    generatedMessage: false, code: 'ERR_ASSERTION',
    actual: '3.31.2', expected: '3.31.1', operator: 'strictEqual'
  ```

  The assertion chain stops at the first failure, so the CHANGELOG first-heading mismatch (`## [3.31.1]` still first) was observed from the pre-edit file state — the second assertion never ran in the RED pass.
- **Fix:** `EXPECTED_VERSION = '3.31.2'` (line 98) plus a v3.31.2 clause appended to the release-history comment ("v3.31.2 carries the incremental 196-REVIEW WR-04 fix by plan 196-08 — the pin-guard scanner recognizes whitespace-before-colon and quoted uses/run/script keys (flow-mapping limitation documented, not enforced); the v3.31.0 and v3.31.1 tags are immutable"). Dynamic `rel01Message` assertion untouched.
- **CHANGELOG:** new FIRST entry `## [3.31.2] — 2026-12-19 — phase 196 gap closure (196-REVIEW WR-04): pin-guard scanner recognizes YAML uses-key spellings; v3.31 close surface re-released` inserted above the untouched `## [3.31.1]`; bullets cover (a) the plan 196-08 review closure (uses-key spellings + block-scalar headers, disposition 0 open / 6 fixed), (b) the flow-mapping limitation documented not enforced + patch release 3.31.2 per AGENTS.md with v3.31.0/v3.31.1 immutable and untouched, (c) the release sync + gate facts in the milestone audit. `Full detail: [Milestone audit](.planning/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/REQUIREMENTS.md).` — all three targets resolve (link sweep green).
- **GREEN:** release-identity suite 3 tests / 3 pass / 0 fail, exit 0; `npx prettier --check CHANGELOG.md package.json test/release-identity.test.mjs` clean; `npx eslint test/release-identity.test.mjs` clean.
- **Release-identity candidate:** full SHA `62378ea664ce3f610258ab11857826cabf0abbd4`; not amended or rebased afterwards; tree clean after the commit.
- **Tracer feedback gate:** automated-only `<verify>` re-run end-to-end — ALL PASS (`⚡ Tracer verified end-to-end — expanding`), no checkpoint required (no `gate="blocking-human"`, auto mode inactive, HUMAN_VERIFY_MODE=end-of-phase).

### Task 2 — Single chained integrated gate at the candidate + audit record (commit `d763b414`)

Step 1 pinned the candidate and confirmed: HEAD = `62378ea664ce3f610258ab11857826cabf0abbd4` (40-hex commit, subject `feat(196-09): bump release identity to 3.31.2`), `git show CAND:package.json` carries `"version": "3.31.2"`, `git status --porcelain` empty, no `v3.31.2` tag. START `2026-12-19 21:19:43Z`.

**One chained gate** `npm test && npm run lint && npm run format:check && npm run build` at `62378ea664ce3f610258ab11857826cabf0abbd4` (2026-12-19, 21:19:43Z → 21:31:16Z, wall 693s) — observed verbatim:

| Step | Observed result |
|---|---|
| `npm test` | **3922 tests / 3881 pass / fail 0 / cancelled 0 / skipped 41 / todo 0, exit 0** (duration_ms 651478.5) |
| `npm run lint` (eslint .) | exit 0 |
| `npm run format:check` (prettier --check .) | exit 0 |
| `npm run build` (prebuild `node scripts/i18n-scan.mjs` + `vite build`) | exit 0 — i18n scan clean (0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead), `✓ built in 332ms` |
| Chained command exit code | **0** |

The 3922/3881 counts match the v3.31.1 gate exactly (196-08 added fixture cells inside the existing CI-02 test, no cell-count change). No EADDRINUSE flake, no format drift — the gate ran exactly once, no rerun. After the run: `git status --porcelain -- . ':!.planning'` empty, full porcelain empty, HEAD still the candidate.

`.planning/v3.31-MILESTONE-AUDIT.md`: appended `## Gap Closure v3.31.2` (context: 196-REVIEW WR-04, 196-08 red-first fix `9aa3d2ed`, immutable v3.31.1 → patch re-release) with `### Integrated Gate (v3.31.2)` plain-cell facts table — candidate row label `Candidate SHA (release-identity commit, v3.31.2)` with 40-hex `62378ea664ce3f610258ab11857826cabf0abbd4`, clean tree, one chained run, verbatim test counts, each step exit 0, chained exit 0, no tracked files modified by the gate — plus an observation paragraph recording the gate window and that the v3.31.0 `## Integrated Gate` row (`07c4569c6596b75fdc9ec1b68ec74a49bd4b5611`) and the `### Integrated Gate (v3.31.1)` section (`c2f78eebb11e575fceea274e814614f39656b541`) are unchanged, and the `.planning`-only record does not change the 3.31.2 candidate. No existing audit section touched (Integrated Gate / Release & Tag Facts / Publish Record / Flagged Assumptions / Residual Ledger all byte-identical).

## Verification results

- Task 1 `<automated>`: release-identity suite exit 0 (3/3), prettier check clean, eslint clean, package.json `"version": "3.31.2"`, lockfile root + `packages[""]` both 3.31.2 (node JSON assert), `EXPECTED_VERSION = '3.31.2'` present, `^## [3.31.2] — 2026-12-19` first heading with `## [3.31.1]` still present, no `v3.31.2` tag locally or on origin, `v3.31.0` = `48a70f945a5b5218bc7986a7755af1a41e9088bf`, `v3.31.1` = `7af86b380a9e26fde5064913262e20f21eef8a3c`, tree clean, commit subject exact — ALL PASS.
- Task 2 `<automated>`: candidate row parses as 40-hex commit with 3.31.2 package.json and the exact release-identity subject; `## Gap Closure v3.31.2` / `### Integrated Gate (v3.31.2)` / `| Chained command exit code | 0 |` present; v3.31.0 and v3.31.1 candidate rows byte-identical; no `v3.31.2` tag locally/origin; `git diff --name-only CAND..HEAD` contains only `.planning/` paths; `git merge-base --is-ancestor CAND HEAD` — ALL PASS.

## Deviations from Plan

None — plan executed exactly as written. (The format-only-fix deviation protocol was armed but not needed; the gate produced no format drift.)

## Authentication Gates

None.

## Known Stubs

None.

## Threat Flags

None — no new security-relevant surface (version fields, CHANGELOG prose, and a `.planning` record only; no package installs, no dependency changes).

## Source audit

GOAL: phase 196 campaign close — the 196-REVIEW round-2 WR-04 fix (196-08, code-bearing test file) re-ships as patch release 3.31.2 per AGENTS.md tag rule · REQ: .planning/REQUIREMENTS.md CLOSE-01 · RESEARCH: 196-RESEARCH.md Pattern 2 (red-first four-surface bump) + Pattern 3 (single chained gate at the measured candidate) · CONTEXT: none (gap closure; the flagged CLOSE-01 assumptions from the v3.31.1 section carry over unchanged) · GAP: the v3.31.1 tag cannot carry post-tag code-bearing fixes — this plan creates the 3.31.2 release-identity candidate and proves the gate green at it for 196-10 to tag by explicit SHA.

## Self-Check: PASSED

- package.json / package-lock.json / test/release-identity.test.mjs / CHANGELOG.md modified — FOUND in commit `62378ea664ce3f610258ab11857826cabf0abbd4` (`git log -1 --format=%H`).
- `.planning/v3.31-MILESTONE-AUDIT.md` Gap Closure v3.31.2 section — FOUND in commit `d763b414`.
- Commits `62378ea6`, `d763b414` — FOUND in git log; 3 commits measured `0169a2e9..d763b414` (2 task commits + SUMMARY commit).
