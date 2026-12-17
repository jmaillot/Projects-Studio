---
phase: 185-mcp-residual-gates
plan: 01
subsystem: mcp
tags: [mcp, security, med-01, med-02, med-03, archived-workspace, visibility, red-first]
requires:
  - mcp.js authenticate/handle auth-first funnel
  - mcp.js readableProjectIds / visibleTasks visibility funnel
  - test/helpers/visibility-fixture.mjs (D-50-5 actor matrix)
  - server.js operator archive route (REST parity oracle)
provides:
  - Archived-workspace freeze on every MCP path (403 mcpWorkspaceArchived in authenticate)
  - MED-03 slim half — authenticate five-column workspace select (no doc in ctx.ws)
  - Visibility-filtered list_activity / list_notifications / list_labels projections
  - test/mcp-residual-gates.test.mjs regression suite (9 cells)
affects: []
tech-stack:
  added: []
  patterns:
    - red-first tracer cells committed separately from the fix (v3.29 campaign convention)
    - two-term row predicate mirroring server.js redactDoc + hiddenTaskIds through the existing MCP funnel
    - per-cell dedicated fixture server for stateful gates (archive) vs shared never-archived server for projections
key-files:
  created:
    - test/mcp-residual-gates.test.mjs
  modified:
    - mcp.js
decisions:
  - Archived re-check is request-time only (authenticate gate) — no TOCTOU re-check inside writeDoc tx, matching REST requireWorkspace; the authenticate→writeDoc window is accepted and identical under both doors
  - No operator carve-out on the MCP archived gate — MCP keys are membership-bound (REST's isOperator carve-out is REST-only)
  - Two-term row predicate defined inline per tool (no shared helper, no new predicate module); filter strictly BEFORE .slice(0, limit)
  - Admin mirror drift pinned as residue, not fixed — m_admin list_labels security count stays 2 (canReadProject admin bypass)
metrics:
  duration: ~35 min
  completed: 2026-12-15T11:52:55Z
  tasks: 3
status: complete
commits: 4
plan_head_before: 825c32fd
plan_head_after: ed34479d
actuals:
  tokens: 52000
  tasks: 3
  commits: 4
---

# Phase 185 Plan 01: MCP Residual Gates (MED-01 + MED-02 + MED-03 slim) Summary

One 403 `mcpWorkspaceArchived` gate inside `authenticate()` freezes every MCP path for archived-workspace bearer keys (REST-parity 401-before-403, unarchive restores the same key), the workspace select is slimmed to five columns so no request retains the workspace document in `ctx.ws`, and the three aggregate read tools (`list_activity`, `list_notifications`, `list_labels`) stop disclosing hidden-private-project rows for members — two-term redactDoc-parity filtering before the limit slice.

## Commits

| Task | Commit | Kind | Content |
|------|--------|------|---------|
| 1 (red) | `217a01d7` | test | Red-MED-01 tracer cell + MED-03 static pin (intentionally red) |
| 1 (fix) | `4f78e024` | fix | authenticate 403 archived gate + five-column workspace select |
| 2 (red) | `a6a287a0` | test | Red-MED-02a..d projection cells + positive/residue cells (intentionally red) |
| 3 (fix) | `ed34479d` | fix | visibility-filtered list_activity / list_notifications / list_labels |

## Task 1 — Red-MED-01: archived-workspace freeze (MED-01, MED-03 slim half)

**Red transcript** (`/tmp/opencode/p185-t1-red.log`, pre-fix tree):

```
ℹ tests 2
ℹ pass 0
ℹ fail 2
✖ Red-MED-01 [T-185-01] archived workspace freezes every MCP path ...
    AssertionError: initialize is frozen on an archived workspace — 200 !== 403
✖ MED-03 [T-185-01] static pin: authenticate selects id, slug, name, color, archived ...
    AssertionError: authenticate uses the five-column workspace select
```

Both cells failed for the planned reasons: the archived key still reached protocol work (200), and the workspace select was `select *`.

**Fix** (`mcp.js` authenticate):
- Workspace lookup is now `select id, slug, name, color, archived from workspaces where id = ?` — the document is never loaded into `ctx.ws`, so a session registry entry retains no doc copy (`archived` is IN the select; Pitfall 6 avoided).
- The 403 `mcpWorkspaceArchived` / `'This workspace is archived'` refusal sits immediately AFTER the existing 401 `'API key no longer valid'` existence/membership refusal (REST ordering, Pitfall 5; a revoked-membership key still answers 401).
- No operator carve-out; no change to the 60/min rate limit or caps; no import from server.js; `writeDoc` untouched (request-time gate only — see Resolved Open Questions).

**Green** (`/tmp/opencode/p185-t1-green.log`): tests 2, pass 2, fail 0 — refusal asserted on all four paths (POST initialize, POST tools/call on the pre-archive session, GET SSE, DELETE) with exact body `{ error: 'This workspace is archived', code: 'mcpWorkspaceArchived' }`, and the SAME key initializes 200 after one operator unarchive (archive/unarchive through `POST /api/auth/operator/workspaces/:id/(archive|unarchive)`, one cycle — operator throttle respected).

## Task 2 — Red-MED-02: projection-redaction cells (MED-02, red-first)

**Red transcript** (`/tmp/opencode/p185-t2-red.log`, TAP, pre-fix tree):

```
# tests 9
# pass 5
# fail 4
not ok 3 - Red-MED-02a [T-185-01]: list_activity drops hidden-project rows AND task-only hidden rows for a member
not ok 4 - Red-MED-02b [T-185-01]: list_activity filters BEFORE the limit slice — a hidden row never consumes the limit slot
not ok 5 - Red-MED-02c [T-185-01]: list_notifications drops hidden-project and task-only hidden rows; limit 1 returns the visible row
not ok 6 - Red-MED-02d [T-185-01]: list_labels counts only over visibleTasks for a member
ok 7 - Residue: m_admin list_labels security count is 2 — admin mirror drift pinned
ok 8 - Control: m_plain get_task on a hidden task answers the not-found shape
ok 9 - Control: unknown/deleted task id in activity is kept (redactDoc parity)
```

All four red cells failed for the planned reasons (hidden rows present in the projections, hidden newest row consumed the limit-1 slot, security count 2). Task 1's green cells stayed green — the shared fixture server did not disturb the tracer cell.

## Task 3 — MED-02 fix (three edits in mcp.js, no new helpers)

- `list_labels.run`: loop source swapped to `for (const t of await visibleTasks(ctx, doc))` (redundant `if (t.archived) continue` removed).
- `list_activity.run` / `list_notifications.run`: after `loadDoc`, compute `ok = await readableProjectIds(ctx, doc)` and `taskProject` map, define the two-term `visibleRow` predicate (row.project hidden OR row.task's project hidden; project-null rows judged by their task; unknown task ids kept — redactDoc parity), `.filter(visibleRow)` applied BEFORE `.slice(0, a.limit ?? 30)` in both tools.
- `canReadProject` / `readableProjectIds` / `visibleTasks` themselves unchanged; `redactDoc` not injected; admin mirror model untouched.

**Green** (`/tmp/opencode/p185-t3.log`, all four MCP suites together):

```
ℹ tests 152
ℹ pass 152
ℹ fail 0
```

Suites: `test/mcp-residual-gates.test.mjs`, `test/mcp-gates.test.mjs`, `test/mcp.test.mjs`, `test/mcp-ops.test.mjs` — every Red-MED-02 cell flipped, positive/residue cells stayed green, existing MCP pins (visibility :414, archive :513, admin mirror drift :1367-1376) untouched.

## Resolved Open Questions

- **Archived re-check inside writeDoc tx: NOT added.** The gate is request-time only in `authenticate()`. REST `requireWorkspace` is request-time only too; the TOCTOU window between authenticate and writeDoc commit is identical under both doors and is accepted. Recorded here per the plan.
- **API_KEY_MAX_PER_USER / MAX_SESSIONS_PER_KEY:** resolved in plan 185-02 (out of scope here).
- **Error-code spelling:** `mcpWorkspaceArchived` (mcp* wire-code convention; never reaches tErr).

## Admin Mirror Residue Note

`list_labels` for admins/owners still counts over every task (m_admin sees security count 2 vs m_plain's 1): `canReadProject` grants ROLE_RANK ≥ admin everything — the pre-existing, deliberately-pinned mirror drift (test/mcp.test.mjs:1367-1376). The member actor `m_plain` is the parity oracle; the residue cell pins the admin count so a future "fix" cannot silently change it.

## Deviations from Plan

**[Rule 1 - Bug] get_task control cell used the wrong argument name**
- **Found during:** Task 2 (first red run, cell 8)
- **Issue:** The plan specified `get_task { task: 't_hidden' }`, but the tool schema is `{ id }` — the cell answered `Unknown argument "task" for get_task` instead of the planned refusal text.
- **Fix:** Cell now calls `get_task { id: 't_hidden' }`; it answers `Task not found: t_hidden` and passes pre- and post-fix as intended.
- **Files modified:** test/mcp-residual-gates.test.mjs
- **Commit:** a6a287a0 (committed in the red-cells commit, before the fix)

No other deviations — the plan executed exactly as written otherwise.

## Verification Commands (all executed, all passing)

- `node --test test/mcp-residual-gates.test.mjs` → tests 9, pass 9, fail 0 (post-fix)
- `node --test test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs test/mcp-residual-gates.test.mjs` → tests 152, pass 152, fail 0
- `grep -q 'select id, slug, name, color, archived from workspaces where id = ?' mcp.js` ✓
- `grep -q 'mcpWorkspaceArchived' mcp.js` ✓ · `grep -q 'await visibleTasks(ctx, doc)' mcp.js` ✓ · `grep -q 'visibleRow' mcp.js` ✓

## Self-Check: PASSED

- FOUND: test/mcp-residual-gates.test.mjs · mcp.js (all greps above)
- FOUND commits: 217a01d7 · 4f78e024 · a6a287a0 · ed34479d (all in `git log`)
