---
phase: "144"
plan: "01"
subsystem: mcp
tags: [mcp, time-tracking, tools, rpc, docs]
requires:
  - src/core/time-entry-policy.js (Phase 143 policy: diffTimeEntries, validateTimeFields, timeToday, subtreeTimeEntries)
  - src/core/subtree.js (ownMinutes/effectiveMinutes)
  - src/core/project-time.js (parseTimeRange/selectProjectTimeRows/rollupTimeRows)
provides:
  - mcp.js: task_time, workspace_time_report (reads), log_time (write) — three registered tools
  - src/core/subtree.js: subtaskEffectiveMinutes (moved from the SPA drawer; drawer re-exports)
  - src/core/time-entry-policy.js: diffTimeEntries appendOnly opt-in mode (default replace-mode callers unchanged)
  - server.js createMcp deps: projectPermFor + teamsOfMember threaded to mcp.js
  - test/mcp-ops.test.mjs: dedicated second-server 144 fixture (4 members + no-actor member, 5 projects, nested time rows)
affects:
  - test/mcp.test.mjs inventory pins (61 → 64), README/wiki/docs counts, toolDefs write advertising
tech-stack:
  added: []
  patterns:
    - keyedTimeToolError (frozen TIME_ERR code — English text mirror of locales/en.json)
    - validateArgs opt-in flags: emptyOk (empty string reaches the shared parser) and t:'raw' (no coercion)
    - direct shared-oracle RPC tests (wire output compared to the shared modules over the same stored fixture)
key-files:
  created: []
  modified:
    - mcp.js
    - server.js
    - src/core/subtree.js
    - src/core/time-entry-policy.js
    - src/features/time-drawer.js
    - test/mcp-ops.test.mjs
    - test/mcp.test.mjs
    - test/time-entry-policy.test.mjs
    - docs/MCP.md
    - docs/wiki/en/mcp-command-manual.md
    - docs/wiki/fr/mcp-command-manual.md
    - README.md
decisions:
  - "D-144-1/4/5: task_time returns {total,entries,subtasks}; rows carry canonical fields + subtaskId + memberName (roster resolved once); member sees own rows via ctx.membership.member_id, admin/owner all rows, viewer totals-only (zero rows)"
  - "D-144-8: workspace_time_report is a composition of rollupTimeRows(selectProjectTimeRows(...)) outputs only — no entry arithmetic in mcp.js; explicit project can only narrow visibleProjects"
  - "D-144-2/3: log_time validates and diffs INSIDE writeDoc's edit callback against the live doc; viewer/forbidden refusal precedes writeDoc; actor identity is ctx.membership.member_id, never the user id"
  - "The append-only diff is an opt-in flag on the ONE diffTimeEntries definition (appendOnly: true) — no second diff engine; REST replace-mode behavior byte-identical"
  - "task_time/log_time resolve task refs via a new time-only findVisibleTaskRef (exact opaque id, then exact case-folded full task key); existing findVisibleTask ref behavior untouched"
  - "144 RPC fixtures live on a DEDICATED second server child in test/mcp-ops.test.mjs — the signup door's 5/hour-per-process budget made the first server impossible (128 already spends 2)"
metrics:
  duration: ~40 min (11:09 → 11:49 UTC)
  completed: 2026-12-04T10:49:03Z
  tasks: 3
  files: 12
status: complete
plan_head_before: 9836a3b688571b6fb62525d20c4abb9231eb9a9e
plan_head_after: a2fdfbff3fd566149b97512f9544d3632de3e55f
commits: 3
actuals:
  tokens: 23025 # chars/4 over the realized diff (92,100 chars)
  tasks: 3
  commits: 3
---

# Phase 144 Plan 01: Time-Tracking MCP Tools Summary

**One-liner:** Three MCP time tools — `task_time`/`workspace_time_report` reads over the shared subtree/rollup arithmetic and `log_time` writing one actor-owned canonical entry through the Phase 143 policy's new opt-in append-only diff — with the tool inventory synchronized to 64 across docs, wiki and pins.

## Tasks

| # | Task | Type | Commit |
|---|------|------|--------|
| 1 | Ship task_time and workspace_time_report with read contracts | tracer, tdd | `7ffbdd25` |
| 2 | Append one actor-owned row through writeDoc and the shared policy | auto, tdd | `0a417052` |
| 3 | Update the tool inventory, README counts and literal registry pins | auto | `a2fdfbff` |
| — | Full-suite gate + this summary | gate | (this commit) |

## Verification (commands and results)

**Task 1** (`node --test test/mcp-ops.test.mjs test/time-rollup.test.mjs test/time-drawer.test.mjs`): 58/58 pass — tracer gate re-run clean post-commit before expanding.

**Task 2** (`node --test test/mcp-ops.test.mjs test/time-entry-policy.test.mjs test/time-entries.test.mjs`): 78/78 pass — REST replace-mode regressions green with the append-mode opt-in landed.

**Task 3** (`node --test test/mcp.test.mjs test/mcp-ops.test.mjs test/wiki-validation-134.test.mjs`): 125/125 pass — WIKI-03/WIKI-16 dynamic counts pass unchanged.

**Full-suite gate** (`npm test`): **3368 tests / 3336 pass / 0 fail / 32 skipped** (294 s). Baseline (v3.20-ROADMAP): 3348 / 3315 / 32 skipped → **+20 tests (the new Phase 144 contracts), zero new failures, zero new skips**; none of the three documented CI flakes (group-mappings PATCH ladder, tfa-multi-factor T2, backup-scheduler overlap) fired.

`git diff --check 9836a3b..HEAD` — clean.

## Grep conclusions (gate evidence)

- `git grep -nE '\.minutes\b' -- mcp.js`: 7 hits — canonical field projections, validation bounds, and **composition of shared-rollup outputs only** (`roll.byMember`/`roll.total`). The only `for (` loops in the new code iterate the selected-projects list and returned rollup buckets. Zero loops over raw `timeEntries`, zero reducers over raw entries, no FMT helper.
- Shared-helper parity greps: `effectiveMinutes`, `subtaskEffectiveMinutes`, `subtreeTimeEntries`, `parseTimeRange`, `selectProjectTimeRows`, `rollupTimeRows` are the only arithmetic/selection sources in mcp.js.
- Task 2 grep: `validateTimeFields(` and `diffTimeEntries(` sit inside writeDoc's edit callback; viewer/forbidden refusal precedes writeDoc; no direct persist, no second limiter; `syncTaskFts` is the pre-existing single call inside writeDoc.
- Phase diff vs `9836a3b`: zero new `data-a`/`data-v`/`data-r` ids, zero locale-file changes, zero DDL, zero package.json/dependency changes; in test/mcp.test.mjs exactly the two literal inventory pins moved (sorted names + 129-01 count 61 → 64) with adjacent write-scope advertising coverage; limiter ladders and historical comments untouched.

## Commits

- `7ffbdd25` — feat(144): add MCP time read tools and contracts (mcp.js, subtree.js, time-drawer.js, mcp-ops.test.mjs)
- `0a417052` — feat(144): log MCP time through the shared policy (mcp.js, server.js, time-entry-policy.js, time-entry-policy.test.mjs, mcp-ops.test.mjs)
- `a2fdfbff` — docs(144): document time tools and synchronize the tool inventory (docs/MCP.md, EN/FR wiki manuals, README.md, test/mcp.test.mjs)

## Requirement coverage

| Req | Coverage |
|-----|----------|
| MT-01 | log_time appends exactly one canonical entry as the authenticated member (RPC: canonical metadata/actor, byte-identical neighbors, one revision bump, FTS unchanged) |
| MT-02 | task_time totals = shared subtree arithmetic; entry details follow workspace roles (member/admin/viewer contracts) |
| MT-03 | workspace_time_report agrees with the shared selector/rollup over the same stored fixture (oracle deep-equals, all-time + ranged + keyed-filter + empty) |
| MT-04 | Refusal matrix: read-only scope, viewer, no-actor, hidden/archived/missing task, unmatched/cross-task subtask, ≥ Can edit gate, bounds/types — doc and revision untouched; 429 persists nothing |
| MT-05 | test/mcp.test.mjs inventory pins synchronized (61 → 64, write advertising); wiki gate passes unchanged |
| MT-06 | docs/MCP.md Time tracking section + TOC; EN/FR wiki manuals 1:1; all four README claims at 64; read/write split derived from the registry (25/39) |
| MT-07 | Existing audit dispatcher (`mcp.<name>` / `.error`, `mcp:<name>` targets) and pre-dispatch limiter verified per-call |

## Deviations from Plan

None — the plan executed as written. (Fixture-level note, not a deviation: the 144 tests boot a second server child inside test/mcp-ops.test.mjs because the signup limiter is 5/hour **per process** and the 128 fixture already spends two signups on the first server; the plan's "real memberships, distinct fixture keys" fixture contract is met unchanged.)

## Known Stubs

None.

## Self-Check: PASSED

- All 3 task commits exist (`git log --oneline -3` matches the hashes above).
- All 12 modified files present in the phase diff (`git diff --stat 9836a3b..HEAD`).
- Full-suite run recorded above with zero failures; SUMMARY written before the final docs commit.
