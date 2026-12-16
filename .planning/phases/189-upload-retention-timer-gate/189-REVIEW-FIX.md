---
phase: 189-upload-retention-timer-gate
fixed_at: 2026-12-16T18:55:21Z
review_path: .planning/phases/189-upload-retention-timer-gate/189-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase 189: Code Review Fix Report

**Fixed at:** 2026-12-16T18:55:21Z
**Source review:** .planning/phases/189-upload-retention-timer-gate/189-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3 (fix_scope: critical_warning — 0 critical, 3 warnings)
- Fixed: 3
- Skipped: 0

**Verification:** ran in the MAIN CHECKOUT (`workflow.use_worktrees=false` — the documented opt-out; no worktree was created). Per fix: `node --check` on every touched file, `npx prettier --check <files>`, and targeted tests (`node --test test/upload-retention.test.mjs` and/or `node --test test/time-timer.test.mjs test/upload-retention.test.mjs`) — all green (8 pass / 0 fail for upload-retention; 40 pass / 0 fail combined after WR-03). Full suite intentionally not run (~10 min) — the orchestrator runs the gate. Info findings IN-01..IN-06 were out of scope and untouched.

## Fixed Issues

### WR-01: `sweepOrphanFiles` can throw when `referencedIds` is omitted or not a Set — violates its "never throws" contract

**Files modified:** `file-retention.mjs`
**Commit:** 11bab2ce
**Applied fix:** Added a fail-closed shape guard at the top of `sweepOrphanFiles`: a missing or non-Set `referencedIds` (no `.has` function) now warns `('', 'invalid-referenced-ids')` and returns `{ removed: 0, failed: 0 }` — zero removals, never throws (the documented contract preserved; an empty-set default would have reaped every past-grace file, so failing closed is deliberate). Doc comment updated to state the guard.

### WR-02: Unreadable `filesDir` is swallowed with zero diagnostics — retention silently stops

**Files modified:** `file-retention.mjs`, `server.js`
**Commit:** d208ad64
**Applied fix:** Both `sweepOrphanFiles` and `purgeWorkspaceFiles` now distinguish ENOENT (benign — missing dir stays silent) from real `readdirSync` failures: any other errno (EACCES/EIO …) is surfaced through the `warn` callback as `path.basename(filesDir)` + bare errno, matching the existing basename+errno discipline (no absolute path, no `err.message`). `sweepOrphanUploads` already passes a warning logger — its message was generalized from "upload orphan unlink failed" to "upload retention failed" so readdir failures aren't mislabeled as unlink failures (no test asserts the old string).

### WR-03: Timer project-permission ladder is duplicated verbatim in `timerStart` and `timerWriteStopEntry`

**Files modified:** `server.js`
**Commit:** 56c4971a
**Applied fix:** Extracted one shared project-writable helper, `timerProjectWritable(ctx, project)` (placed after `timerCommitDoc`), preserving exact current semantics: admin/owner short-circuit true; below admin, fail-closed `!project → false`, then live `teamsOfMember` lookup and `canSeeProject` AND `projectPermFor >= 'Can edit'`. `timerStart` now maps `false → { permDenied: true }` and `timerWriteStopEntry` maps `false → { change: null }` (refuse-the-entry-never-the-close). The archived-project checks stay at their original call sites, untouched. Net: −17 duplicated lines, one ladder to evolve. Note: this is a structural refactor of permission logic — behavior is preserved by construction and by the regression suites, but flagged as **fixed: requires human verification** per the logic-error caution (semantic equivalence is not machine-provable by syntax checks).

## Skipped Issues

None — all in-scope findings were fixed.

---

_Fixed: 2026-12-16T18:55:21Z_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
