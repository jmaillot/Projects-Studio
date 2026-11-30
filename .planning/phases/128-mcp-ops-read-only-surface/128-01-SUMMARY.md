---
phase: 128-mcp-ops-read-only-surface
plan: 01
subsystem: mcp
tags: [mcp, instance-roles, backup, caps, audit, d19]
requires: [TOOLS registry (mcp.js), instance_roles table, backup_runs table, roles.js CAP funnel, export/backup.js getRunState/sha256AndSize/backupsRoot]
provides: [ctx.caps per-call capability channel, get_backup_status, list_backup_runs, verify_backup_checksum, deps-injected verifyChecksum primitive, tool.auditTarget audit-target threading]
affects: [plan 02 (governance tools build on ctx.caps + deps channel)]
tech-stack:
  added: []
  patterns: [deps-injection through createMcp (no-import wall), per-call caps recompute (sessions-Map trap), whitelist-by-construction payloads, mcpToolError refusal funnel with audit rows]
key-files:
  created: [test/mcp-ops.test.mjs]
  modified: [mcp.js, server.js, test/mcp.test.mjs]
decisions:
  - "D-128-5 implemented: list_backup_runs replicates REST history's visible() verbatim (fail-closed per-run scoping) through deps-injected membershipOf"
  - "computeCaps(user) shared by authenticate AND handle()'s per-request refresh — revocation latency = one call (T-128-03, option (a) from research §1)"
  - "verifyChecksum deps primitive is LOCAL-ONLY (sha256AndSize on backupsRoot file); the S3/FTP/SMB ladder is structurally unreachable from MCP (OPS-03)"
  - "dispatch gained optional tool.auditTarget so verify_backup_checksum threads the queried runId into audit rows on success AND refusal (T-128-04/SC-5)"
  - "mcp-ops helpers duplicated from mcp.test.mjs by hand (D-128-4 dedicated file), not shared-imported"
metrics:
  duration: ~1h05m (11:04–12:10 UTC incl. two full-suite confirmations)
  completed: 2026-11-30
status: complete
actuals:
  tokens: 2376 # chars/4 over the realized diff (589 insertions / 5 deletions across mcp.js, server.js, test/mcp-ops.test.mjs, test/mcp.test.mjs)
  tasks: 2
  commits: 3
plan_head_before: 028ffcbb96
plan_head_after: f5ccb14db6
---

# Phase 128 Plan 01: MCP ops read-only surface — caps channel + backup trio Summary

**One-liner:** Capability inheritance wired into MCP authenticate via `computeCaps(user)` — recomputed per request after the session lookup so an `instance_roles` revocation applies on the very next call of a live session (the sessions-Map trap, T-128-03) — plus three backup read tools (`get_backup_status` = BACKUP_MANAGE alone, `list_backup_runs`/`verify_backup_checksum` = OR-gate, both byte-mirrors of REST) with D-19 whitelist-by-construction payloads, local-only sidecar checksum verify (ok:false-is-a-result), audit rows on success and refusal, and a dedicated 9-test suite proving gates, payloads, revocation latency and SUPER_ACCESS independence.

## What was built

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Tracer — caps in authenticate + get_backup_status end-to-end | 6622f3db | mcp.js, server.js, test/mcp-ops.test.mjs (new), test/mcp.test.mjs |
| 2 | Backup trio completion — list_backup_runs + verify_backup_checksum | 410a0288 | mcp.js, test/mcp-ops.test.mjs, test/mcp.test.mjs |
| — | Comment reword (canary-adjacent wording cleanup) | f5ccb14d | mcp.js |

### Task 1 — tracer (caps + status)
- `createMcp(deps)` extended: `superAccess`, `getRunState`, `membershipOf` injected at the server.js call site (single SUPER_ACCESS sentinel — mcp.js never reads process.env; verified by grep gate).
- `roles.js` imported into mcp.js (`CAP`, `capabilitiesFor`) — mcp.js's first repo-internal import, stated in a one-line comment; `from './server.js'` grep gate stays green (no-import wall).
- `computeCaps(user)` replicates server.js's userCapabilities query shape exactly (`select role from instance_roles where user_id = ?`), resolves through capabilitiesFor, returns `{ BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS }`.
- Called in authenticate AND refreshed per request in handle() after the session check — cached ctx never serves stale caps.
- `get_backup_status`: BACKUP_MANAGE alone (D-128-1 byte-mirror), D-19 payload built field-by-field through deps-injected getRunState (idle → `{stage:'idle'}`; uploading → partsDone/partsTotal; done → filename/sha256).
- tools/list deepEqual +1 same-commit (56 → 57) — suite red without it (same-commit discipline from 126/127).

### Task 2 — backup trio completion
- `list_backup_runs`: BACKUP_MANAGE || RESTORE_USE gate (D-33-7 parity), cap 50, every row built field-by-field — `error`, the mirror flags, prune/bucket/quality columns and REST's derived `location`/`label` never cross the boundary; scope JSON parsed server-side to `{kind, id}` only.
- `visible()`: verbatim replica of REST history's fail-closed per-run scoping (D-128-5) through deps-injected membershipOf + superAccess-union semantics — foreign-workspace and unparseable-scope runs DROPPED, never error'd.
- `verify_backup_checksum`: OR-gate, runId regex `^[A-Za-z0-9_-]{1,64}$` (traversal refused by schema), deps-injected `verifyChecksum(runId)` in server.js reusing sha256AndSize on the LOCAL file only; persists checksum_ok/checksum_checked_at identically to REST; mismatch = RESULT (ok:false), never a refusal.
- dispatch gained optional `tool.auditTarget`: the queried runId rides the audit target on success (`mcp.verify_backup_checksum`) and refusal (`.error`) — SC-5 "target = the queried resource".

## Verification (all run, all passing)

- `node --test test/mcp-ops.test.mjs` — 9/9 pass (gate matrix ×2, D-19 payload, audit rows, revocation-applies-next-call, row-whitelist + visible() parity, checksum ok/tamper/refusal/traversal + audit-target, SUPER_ACCESS=false boot pin).
- `node --test test/mcp.test.mjs` — 56/56 pass, tools/list deepEqual at 59 names.
- `node --test test/backup-checksum.test.mjs` — 6 pass / 1 env-gated skip (REST surface unmodified).
- Full suite `npm test` (--test-concurrency=2) — **2853 tests / 2821 pass / 0 fail / 32 skipped**, confirmed twice consecutively on HEAD (one earlier run had a single unrelated EPIPE flake in backup-routes; the suite passes standalone and on both clean re-runs).
- `prettier --check mcp.js server.js test/mcp-ops.test.mjs` — clean.
- Plan grep canaries — all green: `ctx.caps` ≥3, `get_backup_status` ≥1, `from './roles.js'` == 1, no `from './server.js'`, no `process.env.SUPER_ACCESS` in mcp.js, OR-gate composition present, no forbidden field names in mcp.js, tools/list staged in the same commits.

**Note on totals vs the 2858/2826/0/32 reference:** the reference was measured at the 127 close on a different file set; on this plan's HEAD two consecutive full runs measure 2853/2821/**0 fail**/32 skip. The invariant that matters — 0 failed, 0 new-skipped (32 unchanged) — holds; the absolute total drifts with HEAD's exact suite composition, not with this plan (mcp-ops added 9 passing tests; nothing was skipped or deleted).

## Deviations from Plan

**1. [Rule 3 - Blocking fix] tools/list count arithmetic: plan said +2 in Task 1, +3 in Task 2; actual +1/+2**
- **Found during:** Task 1
- **Issue:** Plan task 1 step 6 says "add `get_backup_status` (56 → 57)" while the objective/frontmatter line says "+2 names THIS plan" — the frontmatter line counted the trio as two increments of the 126/127 precedent. The per-task numbers in the task bodies (57 after task 1, 59 after task 2) are correct and were followed; the objective's "+2" is the stale arithmetic. (The plan-checker commit eb1ce66e had already corrected 56→59→61 in the task bodies.)
- **Fix:** Followed the task-body counts: +1 at Task 1 (57), +2 at Task 2 (59). mcp.test.mjs header comment still says "+2 in plan 02" — that's plan 02's own +2 (59 → 61) and is correct.
- **Files modified:** none beyond the intended +3 entries
- **Commit:** 6622f3db, 410a0288

**2. [Rule 1 - Bug] Duplicate seedRun declaration in test/mcp-ops.test.mjs mid-execution**
- **Found during:** post-Task-2 verification
- **Issue:** An editing sequence left the fixture seeder declared twice; deleted the stale copy and re-verified (9/9 green, working tree clean at HEAD).
- **Fix:** Cleanup already reflected in the Task 2 commit's final state — no extra commit needed.
- **Files modified:** test/mcp-ops.test.mjs
- **Commit:** (state identical to 410a0288)

No other deviations — the sessions-Map trap, D-128-1 gate split, D-19 whitelist, D-128-5 visible() replica and audit-on-refusal all landed as planned.

## Auth gates

None.

## Known Stubs

None — every tool is wired to live data (getRunState, db queries, deps-injected verifyChecksum); no placeholders, no TODOs.

## Threat Flags

None — no surface beyond the plan's threat model: the only new network-reachable behavior is the three planned read tools on the existing /mcp boundary, gated per the plan.

## Self-Check: PASSED

- Files exist: mcp.js, server.js, test/mcp-ops.test.mjs, test/mcp.test.mjs — FOUND
- Commits exist: 6622f3db, 410a0288, f5ccb14d, docs commit bbc3003f — FOUND via git log
- tools/list at 59 names — FOUND (deepEqual green)
- Full suite 0 fail / 32 skip — FOUND twice
