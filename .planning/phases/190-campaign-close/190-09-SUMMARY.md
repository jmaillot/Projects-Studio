---
phase: 190-campaign-close
plan: 09
subsystem: workspace-membership
tags: [f15, concurrency, postgresql, toctou, gap-closure]
requires:
  - F15 member-route transactions (leave/DELETE/PATCH) with in-tx owner-count guards
  - updateDoc funnel (server.js:6283) shared by every REST doc write
provides:
  - updateDoc tx-scope/emit API ({ scope = db, emit = true })
  - pg workspace-row `for update` lock + in-tx actor/target membership re-reads at all three F15 guard sites
  - post-commit MCP.emit('workspace-changed') at the three F15 routes
  - red-first static contract cell pinning the F15 shape (3 locks / >=5 re-reads / 3 scoped calls / 3 emits)
affects: []
tech-stack:
  added: []
  patterns:
    - "pg serialization lock idiom `if (backendKind === 'pg') await scope.get('... for update', ...)` (push-subscription route precedent) applied to member routes"
    - "keyed thrown errors mapped to unchanged 403/404/409 responses outside db.tx"
key-files:
  created: []
  modified:
    - server.js
    - test/membership.test.mjs
decisions:
  - "DELETE tx re-reads the target membership and gates the owner-count guard BEFORE the actor re-read, so a crossing owner DELETE still answers 409 needOwner (preserves the pinned crossing race contract)"
  - "PATCH keeps its pre-tx fast-path refusals (404/409/400/403s) untouched and re-validates owner-managed/ownerTransferOnly/owner-count on fresh in-tx roles; post-tx log/payload use prevRole/freshNextRole/tRow.member_id surfaced via outer lets"
  - "Static contract cell counts literals in the combined leave→member slice; route comments avoid the pinned literals to keep counts exact"
metrics:
  duration: 4 min
  completed: 2026-12-17
status: complete
estimate:
  tokens: 56000
  tasks: 2
actuals:
  tokens: 34000
  tasks: 2
  commits: 2
plan_head_before: 6e7cdeab
plan_head_after: 3f0fff98
---

# Phase 190 Plan 09: CR-02 + WR-01 F15 pg-sound last-owner guards Summary

**One-liner:** All three F15 member-route transactions now take a pg `for update` workspace-row lock, re-read actor/target membership rows inside the tx and branch on fresh roles, while `updateDoc` gained `{ scope = db, emit = true }` so the doc write rides the tx scope and the `workspace-changed` emit fires only after the outer `db.tx` resolves.

**Fix commits:** `b3df4f17` (task 1: scoped updateDoc + leave path, red-first cell), `3f0fff98` (task 2: DELETE/PATCH + full static counts).

**Red-first test cell name:** `F15: member-route guards lock the workspace row, re-read roles in-tx and scope updateDoc` (test/membership.test.mjs:576) — observed RED pre-fix (32 pass / 1 fail: `updateDoc accepts the caller tx scope (default db) — WR-01`), GREEN post-fix.

**Observed `node --test test/membership.test.mjs` counts:** 33 tests, 33 pass, 0 fail (32 existing cells + 1 new static contract cell; duration_ms ≈ 12679). Red run observed: 32 pass / 1 fail.

## What Was Done

### Task 1 — scoped updateDoc + leave path end-to-end (tracer, commit b3df4f17)

- `server.js:6274-6305` — `updateDoc` signature → `(workspaceId, edit, { bumpRevision = true, scope = db, emit = true } = {})`; doc read/write through `scope.get`/`scope.run`; `MCP.emit(workspaceId, 'workspace-changed')` wrapped in `if (emit)`; comments updated to document the tx-scope/emit options; `workspaceNotFound` 404 throw and post-commit hook comment preserved.
- `server.js:14489-14527` — leave route tx: pg lock `if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);` first; in-tx actor re-read `select * from memberships where workspace_id = ? and user_id = ?` with keyed `notAMember` → 404; owner-count guard gated on the fresh `actor.role` (count SQL and `lastOwnerLeaves` throw unchanged); `stripMember(doc, actor.member_id, ...)`; `updateDoc(..., { scope, emit: false })`; one `MCP.emit(ctx.ws.id, 'workspace-changed')` on the success path before `logInfo`.
- `test/membership.test.mjs:565-594` — new static contract cell (added after the existing F15 member-route static cell).

### Task 2 — DELETE + PATCH + full static counts (commit 3f0fff98)

- `server.js:14541-14588` — DELETE tx: pg lock; in-tx target re-read gating the owner-count guard (`tRow?.role === 'owner'`, unchanged SQL excluding `target.id`, keyed `needOwner` throw) BEFORE the actor re-read; keyed `notAMember` → 404; fresh-role owner-managed recheck → keyed `ownerManagedRoles` → 403; membership + team_members deletes; `updateDoc(..., { scope, emit: false })` with `(tRow ?? row).member_id`; one post-commit emit.
- `server.js:14590-14665` — PATCH tx: pg lock; in-tx actor + target re-reads (both → keyed `notAMember`/404 when missing); `prevRole`/`freshNextRole` computed in-tx; fresh-role owner-managed and `ownerTransferOnly` rechecks (→ 403 with existing messages); owner-count guard on `prevRole === 'owner' && freshNextRole !== 'owner'`; membership update + scoped `updateDoc` (`ensureMember(doc, target, freshNextRole) || tRow.member_id`, profile role/title from fresh role); catch maps all four keyed errors to unchanged 403/404/409s; one post-commit emit; pre-tx fast-path refusals untouched.
- `test/membership.test.mjs:576-594` — cell extended: combined leave→member slice asserts exactly 3 `for update`, ≥5 in-tx membership re-reads, exactly 3 `{ scope, emit: false }`, exactly 3 post-tx `MCP.emit(ctx.ws.id, 'workspace-changed')`. Pre-existing static cell (2 tx openers / 2 owner-count SQL / 2 keyed `needOwner` throws / no `ownerCount(`) untouched and passing.

## Verification

- Red-first: new cell failed before server.js was touched (`AssertionError: updateDoc accepts the caller tx scope (default db) — WR-01`), all 32 existing cells passed.
- Post-fix: `node --test test/membership.test.mjs` → tests 33 / pass 33 / fail 0, twice (after task 1 and after task 2).
- Crossing race cells still pass: concurrent last-owner leave (200/409 `lastOwnerLeaves`), concurrent owner DELETE (200/409 `needOwner`), crossing owner PATCH demotions (exactly one applied, one surviving owner).
- `updateDoc` backward compatibility: 12 call sites; the 9 non-F15 callers keep the 2-arg form and inherit `scope = db`, `emit = true` defaults (no behavior change).

## Deviations from Plan

None — plan executed exactly as written. (One incidental edit hiccup during test-cell authoring — a stray closing paren and a briefly dropped TEAM-05 comment — was caught by `node --check`/re-read before any test run or commit; no committed deviation.)

## Threat Model Mitigations Applied (T-190-19)

- pg `for update` workspace-row lock at the top of each of the three tx bodies (tampering/repudiation: guards now serialize on both SQLite and PostgreSQL).
- In-tx actor/target membership re-reads with guards branching on fresh roles (no stale pre-tx snapshots under READ COMMITTED).
- `updateDoc` threads the tx scope; `MCP.emit` deferred until after the outer `db.tx` resolves (doc write commits atomically with the membership mutation; subscribers never see uncommitted state).
- T-190-SC: no package installs or dependency changes (disposition met by inaction).

## Self-Check: PASSED

- `server.js` and `test/membership.test.mjs` modified as specified; no other source/test files touched (only `.planning/STATE.md` carries the orchestrator's pre-existing modification — not ours, left untouched).
- Commits verified in `git log`: b3df4f17, 3f0fff98 (2 commits, measured `git rev-list --count 6e7cdeab..HEAD`).
- Post-commit deletion check: no tracked-file deletions in either commit.
