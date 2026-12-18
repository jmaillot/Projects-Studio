---
phase: 194-delivery-tooling-integrity
plan: 01
subsystem: qualification-gate-tooling
tags: [nv4, gate, seal, tree-binding, tdd]
requires: [scripts/qualify/seal-candidate.mjs exports (PINNED_INPUTS, pinFiles), archived 167-SEAL.json record]
provides: [gate.mjs treeIdentityProblems export, gate.mjs --seal <file> read-only seam, test/nv4-gate-tree-binding.test.mjs suite]
affects: [scripts/qualify/gate.mjs main() pre-execution refusal order]
tech-stack:
  added: []
  patterns: [execFileSync argv-array git subprocesses, structural source pins, temp-git-repo fixtures, read-only CLI value flag]
key-files:
  created: [test/nv4-gate-tree-binding.test.mjs]
  modified: [scripts/qualify/gate.mjs]
key-decisions:
  - "treeIdentityProblems reuses PINNED_INPUTS/pinFiles from seal-candidate.mjs (single pin set, no duplicated file list); structural JSON comparison handles the honest {missing:true} marker"
  - "--seal <file> is a READ-only VALUE_FLAGS value (default archived SEAL_PATH) wired into candidateFromSeal(sealPath) and treeIdentityProblems({ candidateSha, sealPath }); fresh-seal handoff = seal-candidate.mjs --out <dir> then gate.mjs --seal <dir>/167-SEAL.json; the archived seal is never rewritten/deleted/relocated (Q2)"
  - "Identity gate sits AFTER the CR-03 archive guard and BEFORE runGateCommands so existing exit-code pins stay green (fabricated-SHA + archive manifest still exit 2); refusal exits 1, spawns no child, appends no row"
  - "buildGateRow shape unchanged — no treeSha/filesDigests row fields (Q5)"
  - "Sibling asserted-string sites (lane-runner.mjs:837-844, proof-gate.mjs:384-387, pg-contrast.mjs:535) recorded as Phase 196 ledger observations, not touched (Q4); test/release-identity.test.mjs CHANGELOG-link failure left as the documented pre-existing carve-out (Q1)"
requirements-completed: [NV4]
estimate:
  tokens: 31071
  tasks: 2
actuals:
  tokens: 9200
  tasks: 2
  commits: 3
  plan_head_before: a27622fe71728c94f8f9edfcdeff8cfe82a5c212
  plan_head_after: d9c3dd0f
commits: 3
status: complete
duration: 5 min
completed: 2026-12-18
---

# Phase 194 Plan 01: NV4 gate executed-tree identity binding Summary

**Qualification gate now refuses (`gate: IDENTITY REFUSED — ...`, exit 1, no child, no row) when the executed tree drifts from the sealed candidate identity — commit resolution, seal candidateSha/treeSha/pinned-files digests, non-planning `git diff` + untracked status — with a read-only `--seal` seam for the fresh-seal handoff, pinned red-first by `test/nv4-gate-tree-binding.test.mjs` (7 tests).**

## Accomplishments

- Exported `treeIdentityProblems({ root = REPO_ROOT, sealPath = SEAL_PATH, candidateSha } = {}) -> { ok, problems }` in `scripts/qualify/gate.mjs`: 40-hex candidate validation, `git rev-parse --verify <sha>^{commit}` / `<sha>^{tree}` resolution, seal `candidateSha`/`treeSha` equality, pinned `files` digest comparison (structural, `{missing:true}`-aware via `PINNED_INPUTS`/`pinFiles` from `seal-candidate.mjs`), non-planning `git diff --exit-code <sha> -- . ':!.planning'`, and non-planning `git status --porcelain` — all via `execFileSync('git', [...])` argv arrays (`gitOut` helper).
- Wired `main()`: read-only `--seal <file>` value flag (added to `VALUE_FLAGS`, existing `--`-prefixed value refusal behavior intact), `sealPath` resolved before candidate resolution, `candidateFromSeal(sealPath = SEAL_PATH)` parameterized, identity gate invoked after the CR-03 archive guard and before the allowance/skip-reference reads and `runGateCommands`. Refusal prints `gate: IDENTITY REFUSED — <problems>` to stderr, one `  - <problem>` line each, and returns 1 — no child process starts and no gate row is appended.
- Header comment, PINNED CLI block, and `usageText()` document the identity precondition, the exit-1-before-any-child refusal, and the fresh-seal handoff (`node scripts/qualify/seal-candidate.mjs --out <dir>` then `gate.mjs --seal <dir>/167-SEAL.json`).
- New regression suite `test/nv4-gate-tree-binding.test.mjs` (7 tests): red-first clean-bind/drift cell, structural placement pin, staged/committed/untracked drift boundaries, planning-only exemption (untracked + committed `.planning` edits bind), fabricated-SHA + unreadable-seal + missing-seal fallback, seal candidateSha/treeSha/files mismatch refusals with the structural `{missing:true}` positive control, and the full structural pin (guard placement, wired `IDENTITY REFUSED` + `return 1` refusal before the single `runGateCommands(` call, `--seal` seam in `VALUE_FLAGS`/`candidateFromSeal`/usage/header).

## Red-first evidence

Pre-fix run of `node --test test/nv4-gate-tree-binding.test.mjs` on the unfixed tree (commit `07327825`, output excerpt):

```
✖ NV4 red-first: a clean sealed tree binds and a drifted working tree refuses
  AssertionError [ERR_ASSERTION]: gate exports its identity-binding helper
  + actual - expected
  + 'undefined'
  - 'function'
✖ NV4 structural pin: main() invokes treeIdentityProblems before runGateCommands
  AssertionError [ERR_ASSERTION]: the identity check sits inside main() before runGateCommands
ℹ tests 2 / pass 0 / fail 2 — duration 88ms (no ~9-minute gate child launched)
```

## Commits

| Task | Commit | Files |
|------|--------|-------|
| 1 (red) | `07327825` test(194-01): add red-first NV4 tree binding tests | test/nv4-gate-tree-binding.test.mjs |
| 1 (fix) | `9d38c8ec` fix(194-01): bind the executed tree to the sealed candidate identity in the qualification gate (NV4) | scripts/qualify/gate.mjs, test/nv4-gate-tree-binding.test.mjs |
| 2 (expansion) | `d9c3dd0f` test(194-01): pin NV4 drift boundaries, seal mismatches, and planning-only exemption | test/nv4-gate-tree-binding.test.mjs |

## Verification (cited)

- `node --test test/nv4-gate-tree-binding.test.mjs test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs` → exit 0, **104 tests / 104 pass / 0 fail / 0 skipped** (2 red-first + 5 expansion + 97 existing pins).
- `npm run lint` → exit 0. `npm run format:check` → exit 0 (one prettier-only rewrite of the new test file after each commit-scoped edit).
- Existing gate exit-code pins stay green: 64-hex candidate → exit 2; fabricated 40-hex + archive manifest → exit 2 (CR-03 guard still precedes the identity check); value-flag usage refusal → exit 2.
- `buildGateRow` shape unchanged; archived `167-SEAL.json` untouched; no dependency/`package.json`/tag changes.

## Deviations from Plan

**1. [Rule 3 - blocker] Prettier formatting of the new test file (twice)**
- **Found during:** Tasks 1 and 2
- **Issue:** `npm run format:check` flagged `test/nv4-gate-tree-binding.test.mjs` after each hand-written edit.
- **Fix:** `npx prettier --write test/nv4-gate-tree-binding.test.mjs` before each commit (format-only; the fix commit folded the Task-1 formatting into `9d38c8ec`).
- **Verification:** `npm run format:check` exit 0.
- **Commit:** `9d38c8ec`, `d9c3dd0f`.

**Total deviations:** 1 auto-fixed (format-only, part of the plan's own verify gate). **Impact:** none — formatting is a plan-level acceptance criterion.

## Decisions Made (plan-recorded)

- **Q1 (pre-existing failure):** `test/release-identity.test.mjs` CHANGELOG-link failure (3 links to `.planning/v3.30-MILESTONE-AUDIT.md`, moved by archive commit `b6cfeef4`) NOT fixed — verdict-scoped fixes only; documented pre-existing carve-out, fix queued in `phases/191-postgresql-transaction-semantics/deferred-items.md` for Phase 196 / milestone hygiene. Full `npm test` shows 1 pre-existing failure; plan gates ran the affected suites directly.
- **Q2 (`--candidate` vs seal + seam):** `--candidate` disagreeing with a parsable seal's `candidateSha` is refused; matching candidates bind `treeSha`, pinned `files` digests, and working-tree status to the seal. `--seal <file>` is a read-only value flag (default archived `SEAL_PATH`) wired into both `candidateFromSeal(sealPath)` and `treeIdentityProblems({ candidateSha, sealPath })`; the legitimate re-seal handoff (`seal-candidate.mjs --out <dir>` → `--seal <dir>/167-SEAL.json`) keeps the positive path reachable without mutating archived evidence.
- **Q4 (scope):** fix confined to `scripts/qualify/gate.mjs`; sibling asserted-string sites recorded below.
- **Q5 (row durability):** `buildGateRow` shape unchanged; no `treeSha`/`filesDigests` row fields.

## Out-of-scope observations (Phase 196 ledger)

- Sibling asserted-string sites with the same unbound-identity weakness, untouched per Q4: `scripts/qualify/lane-runner.mjs:837-844` (attest digests of the current tree, no consumer compares to the seal), `scripts/qualify/proof-gate.mjs:384-387` (recorded-vs-candidate asserted-string comparison), `scripts/qualify/pg-contrast.mjs:535` (`headMatchesCandidate` recorded but never gates the return).
- `CHANGELOG.md` 3 broken links to `.planning/v3.30-MILESTONE-AUDIT.md` (Q1 carve-out, Phase 196/milestone hygiene).
- Flagged assumption (NV4 concurrency, unreviewed): the identity check is a pre-execution snapshot — it guarantees the tree matched the sealed candidate at check time and that a refused check spawns no child and appends no row; it does NOT lock the tree against mutation during the ~9-minute run and adds no cross-process file lock. Concurrent gate invocations against the same write root remain the operator's responsibility.

## Self-Check: PASSED

- `test/nv4-gate-tree-binding.test.mjs` exists (7 tests, all green).
- `scripts/qualify/gate.mjs` exports `treeIdentityProblems`; `--seal` present in `VALUE_FLAGS`; identity call wired in `main()` (structural pins green).
- Commits `07327825`, `9d38c8ec`, `d9c3dd0f` present in `git log`.
- Plan verification command re-run at close: 104/104 tests, lint 0, format:check 0.
