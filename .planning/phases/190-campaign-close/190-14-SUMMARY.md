---
phase: 190-campaign-close
plan: 14
subsystem: release
tags: [release, v3.30.1, gap-closure, release-identity, docker-publish]
requires: ["190-13"]
provides: ["v3.30.1 annotated tag + published image ghcr.io/jmaillot/projects-studio:v3.30.1", "3.30.1 release identity across package.json / lockfile / REL-01 pin / CHANGELOG", "audit v3.30.1 Release & Tag Facts + Publish Record", "final v3.30 closure records (STATE/ROADMAP/PROJECT/MILESTONES/190-VALIDATION)"]
affects: ["milestone v3.30 close"]
tech-stack:
  added: []
  patterns: ["red-first release-identity bump (npm version --no-git-tag-version → RED → pin+CHANGELOG → GREEN)", "annotated tag by explicit candidate SHA with cat-file/^{commit}/ls-remote equality", "docker-publish confirmation via gh run view on the tag-triggered run"]
key-files:
  created:
    - .planning/phases/190-campaign-close/190-14-SUMMARY.md
  modified:
    - package.json
    - package-lock.json
    - test/release-identity.test.mjs
    - CHANGELOG.md
    - test/membership.test.mjs
    - .planning/v3.30-MILESTONE-AUDIT.md
    - .planning/STATE.md
    - .planning/ROADMAP.md
    - .planning/PROJECT.md
    - .planning/MILESTONES.md
    - .planning/phases/190-campaign-close/190-VALIDATION.md
decisions:
  - "Format-only deviation: the first gate run failed format:check on test/membership.test.mjs (prettier drift from 190-09); fixed via npx prettier --write, committed 1e46016d, full gate re-run at the new HEAD which became the tagged candidate"
  - "Tag target is the release-identity candidate itself (1e46016d) — not a .planning-only seal commit like v3.30.0 — because no further code-bearing commit was needed"
  - "Run conclusion failure (via the unrelated e2e job) recorded verbatim with docker-publish success; same honest pattern as the v3.30.0 Publish Record"
metrics:
  duration: ~65 min
  completed: 2026-12-17
status: complete
actuals:
  tokens: 52000
  tasks: 2
  commits: 2
plan_head_before: 5cbca532
plan_head_after: 719ce57a
commits: 2
---

# Phase 190 Plan 14: v3.30.1 Gap-Closure Release Summary

**One-liner:** v3.30.1 shipped — release identity synced red-first to 3.30.1, integrated gate green at candidate `1e46016d`, annotated tag by explicit SHA pushed, docker-publish `success` confirmed via tag-triggered run `50111573959`, and every closure record (audit/STATE/ROADMAP/PROJECT/MILESTONES/190-VALIDATION) flipped to the final shipped state.

## Task 1 — Release identity synced red-first (commit `92389391`)

- `npm version 3.30.1 --no-git-tag-version` bumped package.json and both package-lock.json fields (root + `packages[""]`) to 3.30.1 (no split-brain).
- **RED observed:** `node --test test/release-identity.test.mjs` failed with `AssertionError … '3.30.1' !== '3.30.0'` on the REL-01 pin, exactly as planned (pin + CHANGELOG heading stale).
- **Fix:** REL-01 pin literal → `'3.30.1'` with the gap-closure clause appended to the assertion message (all prior history text kept); new `## [3.30.1] — 2026-12-17 — phase 190 gap closure …` CHANGELOG entry inserted above the untouched `## [3.30.0]` entry, with CR-02+WR-01 / CR-01+IN-02 / WR-03+IN-01 / WR-02 fix bullets, the corrections bullet, and the three resolving `.planning` relative links.
- **GREEN:** release-identity suite 2 tests / 2 pass / 0 fail; `npx prettier --check CHANGELOG.md test/release-identity.test.mjs` clean.
- Verify script printed `release identity 3.30.1 synced`; `git status --porcelain -- . ':!.planning'` empty after commit.
- **Release-identity commit:** `92389391` → full SHA `923893917e49b778f7d57983aa1547218bff0047` (initial candidate).

## Task 2 — Gate, push, tag, publish confirmation, closure records

### Integrated gate (two runs — the second is the gated/tagged candidate)

Run 1 at `923893917e49b778f7d57983aa1547218bff0047` (verbatim observed):

| Step | Observed result |
|---|---|
| `npm test` | **3832 tests / 3798 pass / 0 fail / 34 skipped / 0 todo / 0 cancelled, exit 0** |
| `npm run lint` | exit 0 |
| `npm run format:check` | **exit 1** — `[warn] test/membership.test.mjs` (prettier drift introduced by 190-09's cell edits; surfaced now because 190-09..12 landed after the v3.30.0 baseline gate) |
| `npm run build` | exit 0 — i18n scan clean, vite build ok |

Deviation (format-only, plan-sanctioned protocol): `npx prettier --write test/membership.test.mjs` (6 insertions / 6 deletions, no semantic change; membership suite re-run 33/33 green) → committed **`1e46016d`** (`style(190-14)`) → full gate **re-run at the new HEAD**, which became the release candidate.

Run 2 at **`1e46016d7af03cb257735fb64e09d602faf92ea2`** (verbatim observed, the tagged tree):

| Step | Observed result |
|---|---|
| `npm test` | **3832 tests / 3798 pass / 0 fail / 34 skipped, exit 0** |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 — "All matched files use Prettier code style!" |
| `npm run build` | exit 0 — i18n scan clean, `✓ built in 334ms` |
| Tree after the run | `git status --porcelain -- . ':!.planning'` empty |

### Push + tag (explicit candidate SHA)

- `git rev-list --count origin/main..HEAD` measured **24** before the push; **0** after.
- Push: `f2a867f5..1e46016d main -> main`.
- Tag: `git tag -a v3.30.1 -m "v3.30.1 phase 190 gap closure — 190-REVIEW CR-01/CR-02/WR-01..03/IN-01/IN-02 fixed, 190-VERIFICATION gaps closed, release 3.30.1" 1e46016d…` (explicit SHA, never HEAD~/branch).
  - `git cat-file -t v3.30.1` → `tag` (annotated)
  - Tag object id: `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274`
  - `git rev-parse v3.30.1^{commit}` → `1e46016d7af03cb257735fb64e09d602faf92ea2` = candidate
  - `git ls-remote --tags origin v3.30.1` → `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274	refs/tags/v3.30.1` (equals local tag object; no peeled `^{}` line printed)
  - Tag push: `* [new tag]           v3.30.1 -> v3.30.1`

### Publish confirmation (verbatim from `gh`)

- Tag-triggered run selected by `headBranch` `v3.30.1` + `headSha` candidate (not merely most-recent): **run id `50111573959`**, event `push`, created `2026-12-17T17:16:22Z`, concluded (updatedAt) `2026-12-17T17:29:02Z`.
- Polled every 30s (26 polls, ~13 min) until `completed`.
- **Run conclusion: `failure`** — recorded verbatim, caused by the unrelated `e2e` job (same pattern as the v3.30.0 publish record).
- **`docker-publish` job conclusion: `success`** (started 17:17:15Z, completed 17:18:11Z) — image **`ghcr.io/jmaillot/projects-studio:v3.30.1`**.
- Other jobs: `docker-build` success · `wiki-fence` success · `build` success · `e2e` failure · `flk06-diagnosis`/`d89-diagnosis` skipped.
- No tag moved or deleted; v3.30.0 untouched.

### Closure records (all Edit-scoped, v3.30.0 history preserved)

- `.planning/v3.30-MILESTONE-AUDIT.md` — `## v3.30.1 Release & Tag Facts` (candidate SHA, annotated tag, tag object id, `tag` type, `^{commit}` = candidate, message, remote line, 3.30.1 surface list) + `## v3.30.1 Publish Record` (run id 50111573959, event/branch/sha, run conclusion `failure`, docker-publish `success`, image, push range `f2a867f5..1e46016d` / 24 commits, tag push line, timestamps, other-jobs row with the e2e caveat, integrated-gate row) appended after the 190-13 Gap-Closure Addendum; all v3.30.0 sections and the 20-row ledger untouched.
- `.planning/STATE.md` — `status: complete`, `stopped_at` names the v3.30.1 release, `state_head: 1e46016d…`, 30/30 plans; Current Position 14/14 complete; `## Gap closure (v3.30.1)` carries the observed gate + tag/publish facts; Session Continuity + one new Decisions bullet record the release sequence with the observed run id / job conclusion.
- `.planning/ROADMAP.md` — Phase 190 `**Plans**: 14/14 plans complete (8 initial + 6 gap-closure)`, 190-14 ticked, `**Release**: v3.30.1 …` line added; milestones blurb line 5 final: releases v3.30.0 + v3.30.1, 30 plans total, gap closure shipped 2026-12-17.
- `.planning/PROJECT.md` — top status line reads gap closure complete / releases v3.30.0 + v3.30.1; `**Gap closure (v3.30.1, shipped 2026-12-17):**` paragraph is final-shipped.
- `.planning/MILESTONES.md` — heading/plans line/gap-closure bullet record v3.30.1 shipped (30 total; 24 at v3.30.0 + 6 gap-closure).
- `.planning/phases/190-campaign-close/190-VALIDATION.md` — `status: validated`, `nyquist_compliant: true`, `wave_0_complete: true`; gap-closure scope note; 14 per-task rows 190-09-01..190-14-02 (threat refs T-190-19..T-190-27) appended after 190-08-02; Wave 0 note (no new dependencies); Manual-Only row for the v3.30.1 tag/publish; six sign-off boxes ticked with the 2026-12-17 approval line.

### `.planning`-only follow-up commits (pushed, exempt from retagging per AGENTS.md)

- `da5cfcfae57c78890fed42c35e0dfcc50ac147f8` — `docs(190): record v3.30.1 release tag, publish facts and final closure records` (6 files)
- `719ce57a` — `docs(190): plain-format the v3.30.1 audit fact rows the release gate regex-pins` (the gate's regexes require the Tag object id / run id / docker-publish conclusion cells in plain format, not backticked — formatting-only amendment)

### Verification gate

Final `<automated>` verify printed **`v3.30.1 release verified`** (exit 0) — 40 checks: tag type/object/`^{commit}`/remote equality, `state_head` = candidate, audit sections + fact-row shapes, STATE 30/30 complete, ROADMAP 14/14 + ticked 190-14 + final blurb, PROJECT/MILESTONES shipped wording with no pending remnants, 190-VALIDATION validated with the gap-closure map.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] format:check failure at the first candidate**
- **Found during:** Task 2 step 2 (integrated gate run 1)
- **Issue:** `prettier --check .` exit 1 on `test/membership.test.mjs` (formatting drift from plan 190-09's cell edits, never re-formatted)
- **Fix:** `npx prettier --write test/membership.test.mjs` (format-only, 6/6 lines, membership suite 33/33 re-verified), committed `1e46016d`, full gate re-run at the new HEAD per the plan's failure protocol; `1e46016d` used as `$CANDIDATE`
- **Files modified:** test/membership.test.mjs
- **Commit:** 1e46016d

**2. [Rule 3 - Blocking] audit fact-row format vs the release-gate regexes**
- **Found during:** Task 2 step 7 (verify gate)
- **Issue:** the verify regexes (`Tag object id | <40-hex>`, `Tag-triggered run id | <digits>`, `docker-publish job conclusion | success|failure`) require plain cell values; the first commit had them backticked
- **Fix:** removed backticks on those three cells, amended as a second `.planning`-only commit `719ce57a`, re-pushed; verify then printed `v3.30.1 release verified`
- **Files modified:** .planning/v3.30-MILESTONE-AUDIT.md
- **Commit:** 719ce57a

## Known Stubs

None — every claim in this summary is copied from observed command output.

## Threat Model Mitigations Applied

- **T-190-26:** four release-identity surfaces agree at 3.30.1 (red-first); integrated gate run twice, the tagged tree (`1e46016d`) is the gated tree; annotated tag by explicit candidate SHA with `cat-file -t` / `^{commit}` / `ls-remote` equality observed; publish claimed only from run `50111573959`'s `docker-publish` job via `gh run view`; `.planning`-only follow-up pushes exempt from retag; no tag moved/deleted.
- **T-190-27:** all closure-record facts copied verbatim from observed output; the verify gate asserts both new audit sections, 30/30 / 14/14 state, `state_head` = tagged commit, shipped wording, validated 190-VALIDATION, and preserved v3.30.0 history + gap-closure addendum.
- **T-190-SC:** no package installs or dependency changes (`npm version` rewrites version fields only; `npx prettier` is a pre-existing devDependency).
