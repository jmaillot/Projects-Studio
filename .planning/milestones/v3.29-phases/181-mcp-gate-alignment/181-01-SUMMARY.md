---
phase: 181
plan: 01
subsystem: mcp
tags: [security, mcp, visibility, authorization, sec-03]
requires: [mcp.js visibility funnel (findVisibleProjectRef/canReadProject), requireProjectManager, test/helpers/visibility-fixture.mjs D-50-5 matrix]
provides: [gated MCP project-write tools (update/archive/restore), test/mcp-gates.test.mjs Red-A/Red-B regression matrix]
affects: [plan 181-02 (recorded red replay consumes these commits)]
tech-stack:
  added: []
  patterns: [findVisibleProjectRef pre-transaction resolution (add_milestone precedent), requireProjectManager manager-owned field pin (REST server.js:2350 parity), restore-specific locate→canReadProject→archived-check resolution]
key-files:
  created:
    - test/mcp-gates.test.mjs
  modified:
    - mcp.js
decisions:
  - "update_project mirrors REST pin semantics: non-managers may update non-manager-owned fields (name/desc/status/dates/icon/color) of projects they read; lead/teams require the manager gate (flagged-assumption resolution of research Open Question 1)"
  - "restore_project gets its own three-step resolution (locate → canReadProject → archived check → manager gate); findVisibleProjectRef is NOT widened — the archived exclusion is load-bearing for every read tool"
  - "Manager positive cell ordered teams-before-lead: setting lead transfers management, so a manager must set teams while still the manager"
metrics:
  duration: ~45 min
  completed: 2026-12-14
  tasks: 3
  commits: 3
  plan_head_before: 20a7a0cdc7f858367d77e7bbd0df221085ce6f3c
  plan_head_after: 00d966bc
status: complete
actuals:
  tokens: 32000
  tasks: 3
  commits: 3
---

# Phase 181 Plan 01: MCP Project-Write Gate Alignment Summary

**One-liner:** Closed the HIGH SEC-03 finding — `update_project`, `archive_project` and `restore_project` now route through the MCP read-visibility funnel and manager gate; hidden projects answer `Project not found` on every write path (incl. restore's archived-row lookup), `lead`/`teams` are manager-owned with stored-value pinning, and the implicit member-add fires only for managers.

## What Was Built

- **mcp.js — update_project** (T-181-01, T-181-03): the raw id/key lookup inside the write transaction is gone; resolution is `findVisibleProjectRef(ctx, a.project, doc)` pre-transaction (the add_milestone precedent). `requireProjectManager` wraps the whole lead/teams block BEFORE `resolveAssignee`, so a refused call neither mutates `p.members` nor resolves the assignee — the implicit member-add (old :1045) now fires only for callers who passed the gate. Non-manager field updates (name/desc/status/dates/icon/color) keep working (REST pin semantics, server.js:2350).
- **mcp.js — archive_project** (T-181-02): `findVisibleProjectRef` pre-transaction + `requireProjectManager` immediately after.
- **mcp.js — restore_project** (T-181-02): restore-specific three-step resolution mirroring findVisibleProjectRef's internals WITHOUT the archived term (which was NOT widened — Pitfall 1): locate by id/case-folded key → `canReadProject` on the row → archived check (restoring a live row is also not-found-shaped) → `requireProjectManager`. Hidden ≡ nonexistent INCLUDING in the error text.
- **test/mcp-gates.test.mjs** (new): real server + real SQLite on the D-50-5 visibility fixture; per-actor write-scoped keys (owner/admin/plain/team); Red-A1/A2/A3 + Red-B1/B2 cells written FIRST and observed red; positive parity cells (owner/admin bypass, non-manager name edit, manager lead/teams, archive→restore round-trip); every refusal cell asserts the `mcp.<tool>.error` audit row.

## Red Transcript (Task 1, captured verbatim against pre-fix mcp.js — commit 3ddf45ca)

```
✖ Red-A1 [T-181-01]: update_project on a hidden project the caller cannot read refuses — implicit member-add attacker cell (ok === false, not-found shape) (599.048414ms)
✖ Red-A2 [T-181-02]: archive_project on a hidden project the caller cannot read refuses with the not-found shape (4.504774ms)
✖ Red-A3 [T-181-02]: restore_project on a hidden ARCHIVED project refuses — hidden ≡ nonexistent on the archived-row path (7.979295ms)
✖ Red-B1 [T-181-03]: a non-manager cannot set lead — refusal + stored lead/members byte-identical (no implicit member-add) (5.67934ms)
✖ Red-B2 [T-181-03]: a non-manager cannot set teams — refusal + stored teams unchanged (4.467817ms)
✔ positive: the owner updates a visible project (requireProjectManager bypass) (4.233462ms)
✔ positive: the admin updates a visible project (admin bypass) (4.091434ms)
✖ positive: a non-manager member CAN update a non-manager-owned field (name) … (5.248308ms)  ← pre-fix only: Red-B1's implicit member-add had set p_teamshare.lead='m_plain' (downstream evidence of the side effect itself)
✔ positive: the project lead (manager via lead, not admin) CAN set lead/teams on a project it manages (8.193445ms)
✔ positive: a legitimate archive → restore round-trip on a visible project still works (7.161105ms)
ℹ tests 10
ℹ pass 4
ℹ fail 6
```

All five named red cells bit with the expected assertions (`ok === false` / stored-row invariance). Post-fix: **10/10 green**; combined run `node --test test/mcp-gates.test.mjs test/mcp.test.mjs` → **87/87 pass, fail 0**; `test/mcp-ops.test.mjs` → 34/34. `grep -c 'projectsOf(d).find(p => p.id === a.project || (p.key' mcp.js` → **0** (no raw-lookup bypass remains).

## Commits

| Task | Commit | Description |
| ---- | ------ | ----------- |
| 1 | 3ddf45ca | test(181-01): red regression tests for project-write gates (intentionally red pre-fix) |
| 2 | 2c1a4cbc | fix(181-01): gate update_project — visibility funnel + manager-pinned lead/teams |
| 3 | 00d966bc | fix(181-01): gate archive_project and restore_project — archived-row-aware restore resolution |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test-ordering flaw in the manager positive cell**
- **Found during:** Task 2
- **Issue:** The manager cell set `lead: 'm_team'` first (transferring management away from m_plain) and then tried `teams` as m_plain — correctly refused post-fix.
- **Fix:** Reordered teams-before-lead inside the same test.
- **Files modified:** test/mcp-gates.test.mjs
- **Commit:** 2c1a4cbc

**2. [Rule 1 - Bug] Fixture rows carry no `archived` key pre-archive**
- **Found during:** Task 3
- **Issue:** Red-A2's stored-row pin asserted `archived === false`; the fixture's p_hidden simply has no `archived` property (undefined).
- **Fix:** Loosened the pin to not-truthy (`assert.ok(!storedProject('p_hidden').archived)`).
- **Files modified:** test/mcp-gates.test.mjs
- **Commit:** 00d966bc

### Plan-internal inconsistency (noted, no deviation taken)

Task 2's `<verify>` demanded the whole suite green, but Red-A2/A3 target archive/restore — Task 3's scope. Task 2 was verified on its own target cells (A1/B1/B2 + all positives green, A2/A3 still red as expected); Task 3 flipped them and achieved the full-suite green state both tasks' `done` criteria ultimately require.

## Verification

- `node --test test/mcp-gates.test.mjs` — fail 0 (5 red cells flipped, 5 positive cells green)
- `node --test test/mcp-gates.test.mjs test/mcp.test.mjs` — 87/87 (visibility pins :414, archive pin :513, hidden-parity pins intact)
- `node --test test/mcp-ops.test.mjs` — 34/34 (no regressions)
- Raw-lookup bypass grep → 0 across mcp.js
- Audit-row assertions: every refusal lands `mcp.<tool>.error` (asserted in-file per red cell)
- Rate-limit budget respected: ≤6 tool calls per key per suite run (60/min limit, Pitfall 7)

## Self-Check: PASSED

- test/mcp-gates.test.mjs — FOUND (committed 3ddf45ca)
- mcp.js gates — FOUND (commits 2c1a4cbc, 00d966bc; verify greps passed)
- All three commit hashes present in worktree log — FOUND

## Threat Flags

None — no new attack surface introduced; the plan's threat register (T-181-01…06) is fully mitigated in-code and pinned by tests. Zero new dependencies (T-181-SC honored).
