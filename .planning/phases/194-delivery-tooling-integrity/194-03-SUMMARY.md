---
phase: 194-delivery-tooling-integrity
plan: 03
subsystem: qualification-gate
tags: [nv4, fail-closed, seal-binding, gate-tooling, gap-closure]
requires: [194-01 (treeIdentityProblems + --seal seam), seal-candidate.mjs PINNED_INPUTS/pinFiles]
provides: [fail-closed seal binding in gate.mjs, NV4 boundary regression cells]
affects: [scripts/qualify/gate.mjs, test/nv4-gate-tree-binding.test.mjs]
tech-stack:
  added: []
  patterns: [fail-closed guard, PINNED_INPUTS-driven structural comparison]
key-files:
  created: []
  modified:
    - scripts/qualify/gate.mjs
    - test/nv4-gate-tree-binding.test.mjs
decisions:
  - "Absent seal refuses even with an explicit 40-hex --candidate; the supported fresh-candidate path is seal-candidate.mjs --out <dir> + --seal (flagged assumption, unresolved)"
  - "Extra non-pinned keys in seal.files are deliberately accepted (stale extras cannot weaken the binding); PINNED_INPUTS is the authoritative pin set"
metrics:
  duration: ~20 min
  completed: 2026-12-18
status: complete
commits: 3
plan_head_before: 569d7df0
plan_head_after: 2ac6a942
actuals:
  tokens: 8000
  tasks: 2
  commits: 3
---

# Phase 194 Plan 03: NV4 Gap Closure — Fail-Closed Seal Binding Summary

**One-liner:** Made `treeIdentityProblems` fail closed on absent/malformed seals and PINNED_INPUTS-driven files checks, closing CR-01/WR-01/WR-02/WR-03 with red-first regression cells (red commit `d7e3003d` before fix `b9b4bb4e`).

## What Was Done

### Task 1 — Red-first fail-closed cells and helper hardening (tracer, tdd)

**RED (commit `d7e3003d`, against the unfixed tree):**

```
✖ NV4 fabricated SHA and unreadable seal refuse        (absent seal returned ok:true — fail-open fallback encoded)
✖ NV4 malformed seal shapes refuse instead of throwing (null seal payload threw TypeError)
✖ NV4 seal files map is driven from PINNED_INPUTS      (files:{} / omitted pinned inputs accepted, ok:true)
✖ NV4 git status failure becomes a refusal problem     (corrupt .git/index threw out of the helper)
✖ NV4 direct invocation catches unexpected rejection   (no .catch on the direct main() invocation)
7 tests → 5 fail / 5 pass prior; red output recorded before the fix commit
```

**GREEN (commit `b9b4bb4e`):** `scripts/qualify/gate.mjs` `treeIdentityProblems`:
- Mandatory seal read: `!fs.existsSync(sealPath)` → `{ ok: false }` with `seal record is absent at <path> — refusing to bind the tree without the sealed identity` (an explicit 40-hex candidate no longer bypasses the seal).
- Parse/read failure → `seal record unreadable at <path>: <message>` (unchanged contract).
- WR-02: parsed seal validated as non-null, non-array object before any property read → `seal record is not a JSON object at <path>`.
- WR-03: files loop driven from `PINNED_INPUTS` via `pinFiles(root, PINNED_INPUTS).files`; a missing `files` map refuses (`seal record carries no pinned files map at <path>`); every omitted pinned input refuses (`seal record does not pin required input: <rel>`, explicitly covering `server.js` and the `.planning/phases/164-.../upload-preload.mjs` key); mismatched digests refuse (`pinned input drifted: <rel>`); `{missing:true}` structural equality preserved; extra non-pinned seal keys deliberately accepted with a one-line comment.
- WR-01: `git status` wrapped in try/catch → `git status failed: <message>` (never rethrows).
- Direct `main()` invocation gains `.catch` printing `gate: <message>` and setting `process.exitCode = 1`.

### Task 2 — Boundary pins and IN-02 cleanup (commit `2ac6a942`)

- IN-02: drift-boundaries setup now uses `git reset --hard -q` (was `git checkout -- server.js`), so the committed-drift cell runs from a clean index.
- New structural pin: the `treeIdentityProblems` slice contains no `if (fs.existsSync(sealPath)) {` fail-open wrapper, contains the `!fs.existsSync(sealPath)` branch with `seal record is absent`, the JSON-object validation, the `for (const rel of PINNED_INPUTS)` loop, and the wrapped `git status`.

## Verification Results

| Check | Result |
|---|---|
| `node --test test/nv4-gate-tree-binding.test.mjs test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs` | 109 tests / 109 pass / 0 fail (NV4 suite 13/13) |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 (after one Prettier --write on the test file) |
| Existing exit-code pins (candidate validation, CR-03 archive guard, usage exit 2) | green |

## Deviations from Plan

None — plan executed exactly as written. One Prettier formatting pass on the new test cells (mechanical, part of the verify loop).

## Known Stubs

None. No stub patterns, placeholder returns, or skipped tests introduced.

## Flagged Assumptions (carried from the plan — unresolved, for review)

1. **NV4 concurrency:** the identity check remains a pre-execution snapshot; no working-tree/seal lock during the ~9-minute run, no cross-process lock. Assumption only, no lock test added.
2. **Absent seal with explicit `--candidate`:** refuses (`seal record is absent at <path>`); no opt-out flag. Supported fresh-candidate path: `seal-candidate.mjs --out <dir>` + `--seal <dir>/167-SEAL.json`. Unresolved policy edge.
3. **Git subprocess failure:** fail closed — `rev-parse` failures name an unresolvable candidate, `git diff` failures record working-tree drift, `git status` failures record `git status failed: <message>`; none throws out of the helper or CLI.

## Out-of-Scope Carve-Outs (documented, untouched)

- **Pre-existing failure:** `node --test test/release-identity.test.mjs` fails on three `CHANGELOG.md` links to the archived `.planning/v3.30-MILESTONE-AUDIT.md` — pre-dates this phase, explicitly excluded by the plan.
- Untouched by design: archived `167-SEAL.json`, `seal-candidate.mjs`, sibling asserted-string sites (`lane-runner.mjs`, `proof-gate.mjs`, `pg-contrast.mjs`), `CHANGELOG.md`, `test/release-identity.test.mjs`, `package.json`; no dependencies added; no tag created (release tagging deferred to Phase 196).
- WR-04/WR-05/WR-06 and IN-01 (NV7/server.js items from 194-VERIFICATION gap #2) belong to plan 194-04, not this plan.

## Self-Check: PASSED

- Commits verified: `d7e3003d` (red test), `b9b4bb4e` (fix), `2ac6a942` (pins/IN-02) — all present in `git log`.
- Files exist and are committed; working tree clean except `.planning/STATE.md` (pre-existing modification, handled by state updates).
