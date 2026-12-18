---
phase: 194-delivery-tooling-integrity
plan: 05
subsystem: qualification-tooling
tags: [nv4, gate, identity-binding, archive-guard, tdd]
requires:
  - scripts/qualify/gate.mjs (194-01 identity binding)
  - .planning/milestones/v3.24-phases (archived seal)
provides:
  - config-independent untracked drift check (--untracked-files=normal pinned on argv)
  - index-flag drift refusal (assume-unchanged / skip-worktree via git ls-files -v)
  - MILESTONES_ROOT-scoped CR-03 archive write guard
  - documented gitignored trust boundary (IN-02)
affects:
  - scripts/qualify/gate.mjs
  - test/nv4-gate-tree-binding.test.mjs
tech-stack:
  added: []
  patterns: [red-first temp-git-repo cells, structural source pins, argv-array-only git subprocesses]
key-files:
  created: []
  modified:
    - scripts/qualify/gate.mjs
    - test/nv4-gate-tree-binding.test.mjs
key-decisions:
  - Index-flag refusal accepts only normal H entries; lowercase (assume-unchanged) and S (skip-worktree) tags refuse fail-closed with `index flags hide worktree drift`, ls-files failures wrapped as `git ls-files failed:` refusal problems (never a throw).
  - CR-03 write guard widened to MILESTONES_ROOT (.planning/milestones/); reads (resolvePhaseDir, READ_PHASE_DIR, SEAL_PATH) deliberately stay on ARCHIVE_ROOT (v3.24-phases is the sealed-reference source of truth).
  - Gitignored paths (node_modules/, dist/, .env*, /data/) are documented as outside the binding (assumed provisioned from the lockfile) rather than enforced by a lockfile digest — IN-02 policy edge flagged for review.
requirements-completed: [NV4]
commits: 3
plan_head_before: 099e6dee91e60a29e0203d2967991ca46a727733
plan_head_after: d70b12298fb8ab83b20c02e4c31716893a66c2ec
estimate:
  tokens: 33143
actuals:
  tokens: 30500
  tasks: 2
  commits: 3
duration: ~20 min
completed: 2026-12-19
status: complete
---

# Phase 194 Plan 05: NV4 config/index-flag drift binding + archive-scope widening Summary

**Config/index-flag-independent NV4 tree binding (`--untracked-files=normal` pinned on argv, `git ls-files -v` refuses assume-unchanged/skip-worktree drift), CR-03 archive write guard widened to all of `.planning/milestones/`, and the gitignored trust boundary documented in header + usage — all proven red-first.**

## Accomplishments

- `treeIdentityProblems` now pins `--untracked-files=normal` on the `git status --porcelain` argv, so repo/global `status.showUntrackedFiles=no` cannot hide an untracked non-`.planning` file.
- New index-flag refusal block runs `git ls-files -v -- . ':!.planning'` and refuses lowercase (assume-unchanged) / `S` (skip-worktree) entries with `index flags hide worktree drift: …`; normal `H` entries pass; `ls-files` failures become wrapped `git ls-files failed: …` refusal problems (never a throw).
- `insideArchive` computes against the new `MILESTONES_ROOT` (`.planning/milestones/`) so sibling milestone write targets (`--out`, `--manifest`, `--receipt` under `v3.25-phases/`) are refused exit 2 by `main()` before the identity check and any child process; read-side constants remain on `ARCHIVE_ROOT`.
- Header contract (step 0) and `usageText()` identity precondition document the gitignored trust boundary: the binding covers git-tracked non-`.planning` content plus `PINNED_INPUTS` digests; `node_modules/`, `dist/`, `.env*`, `/data/` are excluded and assumed provisioned from the lockfile (IN-02).
- 3 red-first behavior cells + 3 structural pins added to `test/nv4-gate-tree-binding.test.mjs` (15 → 18 tests).

## RED-first evidence (recorded before the fix commit)

Pre-fix run `node --test test/nv4-gate-tree-binding.test.mjs` → 15 tests, 12 pass, **3 fail** (exit 1):

- `NV4 git config cannot hide untracked drift` — `repo-local status.showUntrackedFiles=no cannot hide untracked drift: true !== false` (drifted tree returned `ok: true`).
- `NV4 index flags cannot hide modified tracked drift` — `--assume-unchanged cannot hide modified tracked drift: true !== false` (drifted tree returned `ok: true`; skip-worktree case unreachable behind the same failure).
- `NV4 CR-03 archive guard refuses sibling milestone write targets` — `1 !== 2` (sibling `v3.25-phases` target reached the identity refusal exit 1 instead of the archive refusal exit 2).

Red evidence validated via `gsd_run check tdd-red-evidence` → `RED_EVIDENCE_OK (target_test_failed)` before any production edit. All 12 pre-existing cells passed pre-fix (clean positive control intact).

## TDD Gate Compliance

Task 1 is a `type="tracer" tdd="true"` task; the plan's own commit names were used verbatim: RED `test(194-05)` commit 835e4009, GREEN `fix(194-05)` commit 033c2ac4 (the plan names `fix(...)` for the gate fix rather than the generic `feat(...)` — plan instructions take precedence). RED failed intentionally on target assertions only (RED_EVIDENCE_OK). Task 2 structural-pin commit `test(194-05)` d70b1229. REFACTOR: none needed.

## Verification results

| Check | Result |
|---|---|
| `node --test test/nv4-gate-tree-binding.test.mjs test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs` | 115 tests, 115 pass, 0 fail |
| `npm run lint` | pass |
| `npm run format:check` | pass (one Prettier autofix applied to the new test code before commit) |
| `npm run build` | pass (pre-existing INEFFECTIVE_DYNAMIC_IMPORT warning in src/core/download.js unchanged — out of scope, not touched) |

Known pre-existing failure at HEAD (out of scope, untouched, per plan): `node --test test/release-identity.test.mjs` fails on the three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md`. Full `npm test` exit 0 was deliberately not used as a gate.

No out-of-scope file touched: `lane-runner.mjs`, `proof-gate.mjs`, `pg-contrast.mjs`, `seal-candidate.mjs`, archived `167-SEAL.json`, `CHANGELOG.md`, `test/release-identity.test.mjs`, `package.json`, dependencies, tags — all untouched.

## Coverage

```yaml
coverage:
  - deliverable: config-independent untracked drift binding
    human_judgment: false
    verification:
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 git config cannot hide untracked drift
        status: pass
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 structural pin: the drift check pins the untracked mode and refuses index-flag-hidden drift
        status: pass
  - deliverable: index-flag (assume-unchanged/skip-worktree) drift refusal
    human_judgment: false
    verification:
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 index flags cannot hide modified tracked drift
        status: pass
  - deliverable: CR-03 archive guard widened to .planning/milestones/
    human_judgment: false
    verification:
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 CR-03 archive guard refuses sibling milestone write targets
        status: pass
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 structural pin: the archive guard covers MILESTONES_ROOT while reads stay on ARCHIVE_ROOT
        status: pass
  - deliverable: gitignored trust-boundary documentation (IN-02)
    human_judgment: false
    verification:
      - kind: test
        ref: test/nv4-gate-tree-binding.test.mjs#NV4 structural pin: header and usage document the gitignored trust boundary (IN-02)
        status: pass
```

## Flagged assumptions (carried forward, unresolved — not dropped)

- **NV4 concurrency:** the identity check remains a pre-execution snapshot; it does not lock the tree or seal during the ~9-minute run; concurrent gate invocations stay the operator's responsibility.
- **NV7 unclassified edge coverage:** unchanged by this plan; addressed for route-atomicity by `194-06-PLAN.md`.
- **Index-flag tag semantics:** lowercase = assume-unchanged, `S` = skip-worktree, `H` = normal — verified empirically at this repo's git version by the temp-repo cells; flagged for review.
- **Gitignored trust boundary:** ignored paths are outside the binding (assumed provisioned from the lockfile), documented rather than enforced — policy edge flagged for review.

## Deviations from Plan

None — plan executed exactly as written. (One mechanical note: Prettier reformatted the new test code before the format:check gate; committed within the Task 2 test commit.)

## Self-Check: PASSED

- `scripts/qualify/gate.mjs` and `test/nv4-gate-tree-binding.test.mjs` exist and are modified as planned.
- Commits 835e4009, 033c2ac4, d70b1229 present in `git log` (3 commits from plan_head_before 099e6dee).
- All `<acceptance_criteria>` and plan `<verification>` items re-run: green (see Verification results table).
- No known stubs introduced; no new security surface beyond the plan's threat model (T-194-10/T-194-11 mitigations implemented exactly as registered).
