---
phase: 194-delivery-tooling-integrity
reviewed: 2026-12-18T23:35:19Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - scripts/qualify/gate.mjs
  - server.js
  - test/nv4-gate-tree-binding.test.mjs
  - test/nv7-webhook-overlap.test.mjs
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 194: Code Review Report

**Reviewed:** 2026-12-18T23:35:19Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Narrative Findings (AI reviewer)

## Summary

Re-review of the phase 194 gap-closure delta since `bef7a676` (plans 194-05 NV4 and 194-06 NV7), covering `scripts/qualify/gate.mjs`, `server.js`, `test/nv4-gate-tree-binding.test.mjs` and `test/nv7-webhook-overlap.test.mjs` at HEAD `6a0adf9c`.

The prior round's three warnings and two info items are verified fixed in the four reviewed files:

- **Prior WR-01 (test-send route enqueue outside the chain)** — fixed at `server.js:10606-10641`: the `db.tx(enqueueWebhookDelivery)`, the dedup-key delivery-row read, the token-gated injectable/clock computation, `deliverWebhook` and the outcome read all execute inside ONE `serializeWebhookWork(async () => { ... })` unit on the shared `webhookDeliveryChain`; enqueue failure maps to the existing 500 response via `{ enqueueFailed: true }`. `deliverWebhook` has exactly two callers and both are serialized (`server.js:4375`, `:10631`).
- **Prior WR-02 (config/index-flag-hidden NV4 drift)** — fixed at `scripts/qualify/gate.mjs:721` (`--untracked-files=normal` pinned on the `git status` argv) and `:732-741` (`git ls-files -v` refuses lowercase/`S` index-flag tags, wrapped as `git ls-files failed:` on error). Verified empirically: `git ls-files -v -- . ':!.planning'` lists 648 `H` entries and zero `.planning/` entries in this repo, so the clean-tree path is not falsely refused.
- **Prior WR-03 (CR-03 archive guard scoped to ARCHIVE_ROOT)** — fixed at `scripts/qualify/gate.mjs:123` / `:155-158`: `insideArchive` computes against `MILESTONES_ROOT` (`.planning/milestones/`), while reads (`resolvePhaseDir`, `READ_PHASE_DIR`, `SEAL_PATH`) stay on `ARCHIVE_ROOT`.
- **Prior IN-01 (stale `atMs`)** — fixed at `server.js:10629`: `atMs` is computed inside the serialized unit, immediately before `deliverWebhook`, after the queue wait.
- **Prior IN-02 (gitignored trust boundary)** — documented in the `gate.mjs` header (`:19-23`) and `usageText()` (`:241-244`) as a named TRUST BOUNDARY (git-TRACKED non-`.planning` content + `PINNED_INPUTS` digests; `node_modules/`, `dist/`, `.env*`, `/data/` excluded).

No new critical defects were found in the delta. No injection, secret, or auth-bypass surface was introduced: the new git calls still use argv arrays with a validated 40-hex SHA; the route guards (`requireWorkspace`, `sameOrigin`, `webhookProjectFor`, `canManageProject`, active-hook, event validation) remain outside the serialized unit, unchanged; the chain rejection-suppressing tail (`server.js:4336-4339`) prevents a rejected unit from poisoning later work; no deadlock exists because `db.tx` has no post-commit callbacks that await `runWebhookDeliveryPass`.

Verification run in this session:

- `node --test test/nv4-gate-tree-binding.test.mjs` → 18 tests / 18 pass / 0 fail.
- `node --test test/nv7-webhook-overlap.test.mjs` → 9 tests / 9 pass / 0 fail.

One pre-existing gap-closure residual remains in a sibling qualification script outside the phase-194 delta (WR-01 below: the identical `insideArchive` scoping defect still lives in `scripts/qualify/lane-runner.mjs`), plus two low-severity info items in the reviewed files.

## Critical Issues

None.

## Warnings

### WR-01: CR-03 archive write guard still scoped to `.planning/milestones/v3.24-phases` in `lane-runner.mjs` — sibling/future milestone write targets are accepted

**Severity:** WARNING (pre-existing sibling residual, outside the reviewed-file delta)
**File:** `scripts/qualify/lane-runner.mjs:78`, `:99-102`, `:1249-1252` (introduced in phase 168, untouched by plans 194-05/194-06)

**Issue:** The CR-03 policy comment, usage text (`lane-runner.mjs:34-36`) and refusal message (`:1252`) state that writes inside `.planning/milestones/` are refused without `--allow-archive-write`, but `insideArchive` computes `path.relative(ARCHIVE_ROOT, path.resolve(p))` with `ARCHIVE_ROOT = .planning/milestones/v3.24-phases` (`:78`). This is the exact defect prior WR-03 fixed in `gate.mjs` (now at `gate.mjs:123` / `:155-158` via `MILESTONES_ROOT`) and it remains unfixed in the twin script: a `--rows`/`--out` target under `.planning/milestones/v3.25-phases` (or the milestones root, or any future archive directory), or a `GSD_QUALIFY_EVIDENCE_ROOT` pointing there, resolves outside `ARCHIVE_ROOT` and is accepted without `--allow-archive-write`. `lane-runner.mjs` also documents itself as applying "the same policy gate.mjs applies" (`:88-94`), so the two scripts now disagree; a lane run targeting a sibling milestone can append to or truncate (executeSlot re-opens with `'w'`) preserved evidence. `lane-runner.mjs` is not in the phase-194 delta and is flagged here because the WR-03 fix is incomplete across the shared CR-03 contract.

**Fix:** Mirror the gate fix:
```js
const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');
const insideArchive = p => {
  const rel = path.relative(MILESTONES_ROOT, path.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};
```
(`resolvePhaseDir`, `READ_PHASE_DIR`, `SEAL_PATH` keep using the v3.24 `ARCHIVE_ROOT`; only the write guard widens.) Add the sibling-milestone refusal cell to the lane-runner test suite.

## Info

### IN-01: Dead `!result` guard in the test-send route

**Severity:** INFO
**File:** `server.js:10638`

**Issue:** `if (!result || result.enqueueFailed)` — the `serializeWebhookWork` unit always resolves to an object (`{ enqueueFailed: true }` on enqueue failure, `{ after }` otherwise); a rejected unit throws at `await`, never resolves falsy. The `!result` branch is unreachable and can mislead a reader into thinking the unit can resolve `undefined`.

**Fix:** `if (result.enqueueFailed) return fail(res, 500, 'webhookError', 'Could not enqueue the test delivery');`

### IN-02: Fail-closed `ls-files -v` refusal also rejects legitimate sparse-checkout `skip-worktree` entries

**Severity:** INFO
**File:** `scripts/qualify/gate.mjs:732-741`

**Issue:** The new check refuses any tracked non-`.planning` entry tagged lowercase (`assume-unchanged`) or `S` (`skip-worktree`), regardless of whether its worktree content actually differs. That is correct as a fail-closed drift guard, but a sparse-checkout/partial checkout (where entries outside the cone carry `skip-worktree` by design) makes the gate refuse even a clean tree. This is an operational sharp edge worth naming in the usage/trust-boundary text (or narrowing the refusal to flagged files whose worktree blob differs from the candidate tree).

**Fix:** Optional: note in `usageText()` that flagged index entries refuse fail-closed (sparse checkouts included), or compare the worktree blob of each flagged entry against `git rev-parse <candidateSha>:<path>` and refuse only on mismatch.

---

_Reviewed: 2026-12-18T23:35:19Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
