---
phase: "144"
slug: time-tracking-mcp-tools
status: discussed
created: "2026-12-04"
discussed_with: owner (one-shot — the seed + REQUIREMENTS carry the decisions)
---

# Phase 144 — Context: Time-Tracking MCP Tools

> Source of truth: `.planning/milestones/v3.20-REQUIREMENTS.md` (MT-01..MT-07), seed `.planning/seeds/SEED-261203-09i-time-tracking-mcp-tools.md`, and the settled Phase 143 contracts. This file records the implementation decisions the planner and executor must honor.

## Settled decisions

### D-144-1 — The three tools and their shapes
- `log_time` (write): `{ task (req), subtask (opt), minutes (req 1..1440 int), date (opt, DUE_RE, defaults actor-today), note (opt ≤500) }`. Returns `{ entry: {id, memberId, minutes, date, note, created, updated}, taskTotal: <fmt'd or raw minutes>, projectId }`.
- `task_time` (read): `{ task (req) }` → `{ total: <subtree effectiveMinutes>, entries: [visible rows with member attribution], subtasks: [{id, title, total}] }`.
- `workspace_time_report` (read): `{ project (opt ref), from (opt), to (opt) }` → `{ range, totalMinutes, byProject: [{projectId, key, name, minutes}], byMember: [{memberId, name, minutes}] }`. Minutes are RAW integers (machine-readable); the agent formats for humans in chat. No fmtMinutes dependency.

### D-144-2 — Actor identity
The entry's `memberId` = the API key's workspace member (the same resolution `whoami` reports). MCP keys act as their member, never as a super-user. Logging FOR another member is not possible in v1 (the `memberId` field is deliberately absent from the schema).

### D-144-3 — Write path: through the policy, not beside it
`log_time` composes: loadDoc → findVisibleTask (+ subtask lookup inside `task.subtasks` by id) → `validateTimeFields(row, timeToday(storedTz, now))` (the stored-tz clock, Phase 143 D-16) → `diffTimeEntries({ prev: node.timeEntries||[], incoming: [entry], actorId, isAdmin: false, ... })` inside `writeDoc`'s edit callback — so holds/refusals/audit all come from the ONE seam. Refusals surface as `toolError` with the frozen keyed code + the English refusal text (MCP surface is English-only; MT-05). Success appends the canonical entry to the node, bumps revision, syncs FTS via the existing writeDoc tx (no new write machinery).

### D-144-4 — Read visibility mirrors the drawer, not the admin
`task_time` rows follow `timeAccess` semantics: a member reads OWN rows; owner/admin roles read every permitted row with member names (`roster(ctx)`). A viewer-role key gets totals only (empty entries array). `workspace_time_report` aggregates ONLY over `visibleProjects(ctx, doc)` — private projects the key can't read contribute nothing (silently excluded, same as list_projects).

### D-144-5 — Rollup math: import, never re-derive
`task_time` total = `effectiveMinutes(t)`; per-subtask = `subtaskEffectiveMinutes`. `workspace_time_report` = `rollupTimeRows(selectProjectTimeRows(doc.data, projectId, parsedRange))` per project, then grouped by member. `parseTimeRange` validates from/to (rejects inverted/junk ranges with `toolError('timeRangeInvalid…')` wording). Grep-verifiable: no `for` loop over `timeEntries` summing minutes anywhere in mcp.js.

### D-144-6 — Refusal & error surface
- Unknown task/subtask ref → `Task not found: <ref>` (existing findVisibleTask shape).
- Policy refusals → the keyed code prefix, e.g. `timeEntryMinutes — minutes must be…` (mirrors toolError composition at mcp.js:419).
- Viewer-role key calling `log_time` → the same refusal the UI shows (`timeEntryForbidden`-family wording) — the role gate lives in the tool run, before any doc write.
- Archived project/task → `Project not found` / `Task not found` (findVisible* already refuse).

### D-144-7 — Audits, rate limit, schema
- Audit lines: `mcp.log_time` (target `mcp:log_time` — no auditTarget needed), `mcp.task_time`, `mcp.workspace_time_report`. `log_time` sets `write: true` so the log line carries `[write]`.
- The existing 60 req/min per-key limiter is the only rate guard (MT-07); one entry per call, no batch arg.
- Schemas use the existing `validateArgs` vocabulary (`t: 's'|'n', req, re, max, nullable`) — `minutes` as `t: 'n'` with a custom int check in run() (1..1440), `date` with `re: DUE_RE`.

### D-144-8 — Tests follow the mcp harness precedents
Contract tests in `test/mcp-ops.test.mjs` style (direct tool run() invocation with a stubbed ctx where the harness allows, JSON-RPC level where not): schema validation, visibility scoping (member vs admin vs viewer), refusal codes, `workspace_time_report` totals pinned against a direct `rollupTimeRows(selectProjectTimeRows(...))` call on the same fixture (no second oracle), audit-line assertions. No pin moves (MT-05): tools/list count assertions in existing tests must be updated ONLY where they pin the exact tool count (verify with grep before editing).

### D-144-9 — Docs
`docs/MCP.md` (or wherever the tool inventory lives — research confirms) gains the three tools with argument tables; FR section updated 1:1 if the doc has one. CHANGELOG entry lands with the release commit.

## Out of scope (locked)
- Start/stop timer (SEED-261203-7kp), batch import, edit/delete of entries via MCP, per-label report rollups, `memberId` impersonation arg.
