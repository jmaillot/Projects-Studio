---
phase: 175-integrated-gate-re-freeze-release
plan: 01
subsystem: release-infra
tags: [release-identity, npm-version, changelog, gitignore, evidence, prediction-before-run]

# Dependency graph
requires:
  - phase: 174-reopen-evidence-at-the-sealed-candidate
    provides: the final settled candidate (product bytes byte-identical to 4668091a) and the committed 174 bookkeeping precedent
provides:
  - Four-surface release identity at 3.27.0 (package.json, package-lock root, package-lock packages[""], CHANGELOG first heading) with the pin suite green before the gate (D-09/D-10)
  - A clean measured candidate: `.claude/` gitignored, every carried byte committed, `git status --porcelain` empty — HEAD is the measured tree (D-02)
  - `175-PREDICTION.md` — the pre-run prediction 3648 / 3614 / 0 / 34, authoredAt-timestamped before any gate invocation, per-file delta table with node --test-sourced counts (D-12)
  - `evidence/skip-allowance.txt` — byte-identical copy-forward of the archived 170 allowance's three ± delta lines under a 175 provenance header (D-05)
  - `evidence/sealed-evidence.sha256` — pre-run listing of the sealed 167 evidence tree: 1,273 files aggregating to 1bfb3fbc… (D-07/D-08)
affects: [175-02 (the one gate run consumes the allowance + prediction), 175-03 (seal + tag v3.27.0 on a descendant of this HEAD)]

# Actuals (#2632) — pairs with the plan's `estimate` (31000 tokens / 3 tasks / high confidence)
actuals:
  tokens: 75059        # chars/4 over the realized diff (300,235 chars, 9 files, +1352/-16)
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Prediction-before-run: pre-run artifacts (prediction, allowance copy-forward, sealed listing) committed before the first gate byte, never adjusted to a post-run number"
    - "Four-surface bump via `npm version X --no-git-tag-version` (both lockfile fields atomically) + CHANGELOG entry + pin literal + append-only reason-string clause, in one code-bearing commit BEFORE the gate"

key-files:
  created:
    - .planning/phases/175-integrated-gate-re-freeze-release/175-PREDICTION.md
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/skip-allowance.txt
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/sealed-evidence.sha256
  modified:
    - package.json
    - package-lock.json
    - CHANGELOG.md
    - test/release-identity.test.mjs
    - .gitignore
    - .planning/STATE.md (carried orchestrator edit committed byte-for-byte, not modified)

key-decisions:
  - "Release identity is 3.27.0 (not D-10's literal v3.27): semver-valid for docker/metadata-action's type=semver so the 3.27.0/3.27/latest image tags are emitted — the plan's stated reading, tag v3.27.0 in plan 03"
  - "The bump lands in its own code-bearing commit BEFORE the gate (D-09 per SC5): a post-gate bump would make the measured run's own npm test stale and put a non-.planning byte between candidate and tag"
  - "Carried bookkeeping actually committed was the orchestrator-authored .planning/STATE.md position edit (ROADMAP.md was already clean and all 175 planning artifacts already tracked) — same invariant, tree equals HEAD"

patterns-established:
  - "Per-file case counting for the prediction: node --test on each single file, observed `ℹ tests` as the row's source — never a pre-scan of collected totals"

requirements-completed: [QUAL-01]  # copied verbatim from plan frontmatter; QUAL-01 fully closes only after plans 02–03 run the gate and tag

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "All four release-identity surfaces read 3.27.0 and the pin suite is green (2/2) before the gate"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/release-identity.test.mjs#release identity: package.json, package-lock (root + packages[\"\"]) and CHANGELOG first heading agree"
        status: pass
      - kind: other
        ref: "command: node -e surface probe → {pkg,lockRoot,lockEmpty,changelog} all 3.27.0"
        status: pass
    human_judgment: false
  - id: D2
    description: "CHANGELOG [3.27.0] entry with one dense bullet per phase 171–175, prettier-clean, no relative links (link sweep green)"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: npx prettier --check CHANGELOG.md → All matched files use Prettier code style!"
        status: pass
      - kind: unit
        ref: "test/release-identity.test.mjs#release identity: every relative link in every CHANGELOG section resolves from the repo root"
        status: pass
    human_judgment: false
  - id: D3
    description: "Working tree equals HEAD exactly: .claude/ ignored, carried bookkeeping committed, no uncommitted/untracked path, .planning/milestones/ untouched"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: git status --porcelain / -- . ':!.planning' / .planning/milestones/ all empty"
        status: pass
    human_judgment: false
  - id: D4
    description: "175-PREDICTION.md states 3648 / 3614 / 0 / 34 before any gate invocation, authoredAt-timestamped, per-file counts node --test-sourced and matching recorded inputs (9/23/24/7/19)"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: node --test per delta file → ℹ tests 9/23/24/7/19, all matching recorded inputs"
        status: pass
    human_judgment: true
    rationale: "The prediction's honesty (authored before the run, never rewritten) is attested by its commit order in git history (84688698 predates any 175-02 gate commit) — a structural fact, but its adequacy as D-12 evidence is judged by the verifier against the gate row"
  - id: D5
    description: "evidence/skip-allowance.txt: three ± delta lines byte-identical to the archived 170 allowance, header provenance rewritten to name 175 and the 170 source"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: diff <(grep -E '^[+-][0-9]+ ' 170-allowance) <(grep … 175-allowance) → empty"
        status: pass
    human_judgment: false
  - id: D6
    description: "evidence/sealed-evidence.sha256: 1,273 lines aggregating to 1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18 — identical to the v3.26 close"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: wc -l → 1273; sha256sum listing → 1bfb3fbc…"
        status: pass
    human_judgment: false
---

# Phase 175 Plan 01: Candidate Finalization Summary

**One-liner:** Four-surface release-identity bump to 3.27.0 with a committed pre-run prediction (3648/3614/0/34), a byte-identical allowance copy-forward, and the sealed 167 listing pinned at 1,273 files / `1bfb3fbc…` — HEAD is the measured candidate.

## What Was Built

- **Task 1 (tracer, commit `cc7784d5`)** — Four-surface release-identity bump: `npm version 3.27.0 --no-git-tag-version` wrote `package.json` and BOTH lockfile fields atomically; `CHANGELOG.md` gained the `[3.27.0] — 2026-12-12` milestone entry above `[3.26.3]` (one dense bullet per phase 171–175, no relative links, prettier-clean, honest "172's product change shipped without its own version bump" note mirroring the 3.26.0 precedent); `test/release-identity.test.mjs` literal → `'3.27.0'` and the append-only reason string gained `; v3.27.0 closes the v3.27 Everything Carried milestone (phases 171–175: …)` — existing string untouched. Tracer gate re-verified end-to-end after commit (⚡ expanding).
- **Task 2 (commit `d6d572cb`)** — Working-tree hygiene: `.gitignore` gained the `# agent worker artifacts (machine-local)` / `.claude/` block below the `.gsd/` block; the carried bookkeeping committed. Tree equals HEAD exactly.
- **Task 3 (commit `84688698`)** — Pre-run evidence trio: `175-PREDICTION.md` (Status: PREDICTED, authoredAt `2026-12-12T11:58:32Z`, anchor `d6d572cb`, delta table with node --test-sourced counts 9/23/24/7/19, summed `3576 + 9 + 23 + 24 + 7 + 9 = 3648 tests / 3614 pass / 0 fail / 34 skipped`, observed column EMPTY for plan 02); `evidence/skip-allowance.txt` (170 file copied, header provenance rewritten, three ± lines byte-identical — `diff` empty); `evidence/sealed-evidence.sha256` (1,273 lines, aggregate `1bfb3fbc…` — identical to the v3.26 close, no blocker).

## Verification Results (each task's `<verify><automated>` run verbatim, exit 0)

- **Task 1:** surface probe printed `{pkg:'3.27.0', lockRoot:'3.27.0', lockEmpty:'3.27.0', changelog:'3.27.0'}`; `node --test test/release-identity.test.mjs` → 2/2 pass; `npx prettier --check CHANGELOG.md` → clean; both greps matched; `git tag --list 'v3.27*'` empty. Stale-literal sweep: only CHANGELOG history retains `3.26.3` (allowed).
- **Task 2:** `.gitignore` has the exact `.claude/` line; `git status --porcelain -- . ':!.planning'`, `git status --porcelain`, `git status --porcelain .planning/milestones/` all empty; 175-RESEARCH.md tracked.
- **Task 3:** prediction non-empty with `Status: PREDICTED`, `authoredAt`, `3648`, `3614`; allowance has `+n`/`-n` lines byte-identical to archived; sealed listing `wc -l` = 1273 and aggregate = `1bfb3fbc…`; all three `git status --porcelain` probes empty.
- **Plan-level:** pin suite 2/2 green, prettier clean, tree clean, no `v3.27*` tag at plan end.

## Deviations from Plan

**[Rule 3 - Blocking, observation-level] Carried bookkeeping was STATE.md, not ROADMAP.md + untracked artifacts**
- **Found during:** Task 2
- **Issue:** The task assumed an uncommitted phase-174 edit in `.planning/ROADMAP.md` plus untracked 175 planning artifacts. Measured reality: ROADMAP.md was already clean (its 174 close edit committed in `c0da2316`), all 175 planning artifacts already tracked; the only carried dirt was the orchestrator-authored `.planning/STATE.md` position update (phase-175 execution started), uncommitted.
- **Fix:** Committed that STATE.md edit byte-for-byte (content untouched — I did not modify STATE.md or ROADMAP.md) inside the hygiene commit, so the task's invariant — `git status --porcelain` empty, tree equals HEAD — holds exactly as verified.
- **Files modified:** `.planning/STATE.md` (committed as-found)
- **Verification:** Task 2 `<verify>` exit 0
- **Commit:** d6d572cb

**Total deviations:** 1 auto-handled (bookkeeping-substitution observation). **Impact:** none — the invariant the task protects (tree = measured candidate) is intact; the orchestrator remains the sole writer of STATE.md content.

## Authentication Gates

None.

## Known Stubs

None — the prediction's empty observed column is intentional per D-12 (plan 02 fills it from the gate row; the prediction's predicted column must never be edited post-run).

## Next

Ready for 175-02 — the single integrated gate run against HEAD `84688698` (the tree the prediction anchors), consuming `evidence/skip-allowance.txt` and filling the prediction's observed column.

## Self-Check: PASSED

Verified post-write: all three created artifacts exist on disk (`175-PREDICTION.md`, `evidence/skip-allowance.txt`, `evidence/sealed-evidence.sha256`); all three task commits found in history (`cc7784d5`, `d6d572cb`, `84688698`); SUMMARY commit `0697cafd`; final `git status --porcelain` empty.
