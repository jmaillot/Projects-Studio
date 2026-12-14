---
phase: 181-mcp-gate-alignment
fixed_at: 2026-12-14T00:00:00Z
review_path: .planning/phases/181-mcp-gate-alignment/181-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase 181: Code Review Fix Report

**Fixed at:** 2026-12-14
**Source review:** .planning/phases/181-mcp-gate-alignment/181-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 4 (CR-01, WR-01, WR-02, WR-03 — IN-01..IN-04 out of scope)
- Fixed: 4
- Skipped: 0

**Verification:** `node --test test/mcp-gates.test.mjs` green before each commit (25 → 28 → 28 → 30 cells, fail 0); final run `node --test test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` — 141 tests, 141 pass, fail 0. Ran in the main checkout on `main`. Zero new dependencies.

## Fixed Issues

### CR-01: `create_task_from_template` bypasses the content-tier gate — the exact channel T-181-09 exists to close

**Files modified:** `mcp.js`, `test/mcp-gates.test.mjs`
**Commit:** 5d2cdf77
**Applied fix:** After `findVisibleProjectRef` (mcp.js:1882), the tool now calls `await requireProjectPerm(ctx, proj, 'Can edit')` — the same birth-project gate as `create_task`'s call site — before any template instantiation. The REST funnel refuses this identical write below 'Can edit' (server.js:2236 doc-PUT task tier). Tests: the Red-C1 actor (`m_plain`, 'Can view' on `p_open`) refused by `create_task` is refused by `create_task_from_template` with the same keyed refusal shape (`projectPermDenied`), no task lands, the `mcp.create_task_from_template.error` audit row lands; positive cell proves `m_scoped` ('Can edit' on `p_open`) can still instantiate. A task template (`tpl_gate`) is seeded pre-boot in the fixture patch.

### WR-01: `delete_comment` ownership check precedes any visibility/tier gate — existence oracle across the visibility boundary

**Files modified:** `mcp.js`, `test/mcp-gates.test.mjs`
**Commit:** f8d2b8e7
**Applied fix:** Reordered `delete_comment` inside `writeDoc`: locate comment → resolve the STORED parent task/project → visibility (`canReadProject`; an unreadable parent answers the exact `Comment not found: <id>` shape — hidden ≡ nonexistent, mirroring the REST funnel refusing invisible rows first) → `requireProjectPerm(..., 'Can comment')` (tier, mirroring REST's delete-comment authorization at server.js:2264–2265) → ownership → delete. All invisible-parent probes now answer the not-found shape. Tests: a caller who OWNS a comment on a hidden project they can't read gets `Comment not found` (no oracle, no deletion, audit row lands); a below-tier non-owner on a readable project gets the `projectPermDenied` tier refusal (tier precedes ownership); a sufficient-tier non-owner still gets the ownership refusal.

### WR-02: Mixed-field `update_project` over-refuses vs REST pin semantics — parity drift on the field the phase claims to mirror

**Files modified:** `mcp.js`, `test/mcp-gates.test.mjs`
**Commit:** ec844bc9
**Applied fix:** Implemented REST's actual pin semantics (read server.js:2350–2361 first): for a non-manager caller, `lead`/`teams` are silently PINNED to the stored values (the manager-owned block is skipped entirely, so the implicit member-add at the old mcp.js:1045 never fires either) while `name`/`description`/`status`/`start`/`due`/`icon`/`color` still apply — no wholesale rollback. Added an `isProjectManager(ctx, p)` predicate (mirroring `canManageProject`'s role-then-lead ordering, server.js:1827–1830) and refactored `requireProjectManager` to use it; the manager path is byte-identical in behavior. Documented delta: REST pins `private/members/perms/lead/teams/allowInviteGuests`, but `update_project` exposes only `lead`/`teams` of that set — pinning them covers every manager-owned field this tool writes (delta recorded in the commit message). Tool description updated so agents don't assume field-level refusal. Red-B1/B2 rewritten to the new semantics: non-manager mixed `{ name, lead }` call succeeds with the rename applied and lead/members byte-identical; non-manager `teams` call succeeds with stored teams unchanged.

### WR-03: Unresolvable stored parent fails closed but misdescribed — and reachable, where it blocks admins with a wrong refusal

**Files modified:** `mcp.js`, `test/mcp-gates.test.mjs`
**Commit:** 66a73a3d
**Applied fix:** In `requireProjectPerm`, the admin/owner role bypass now runs FIRST — mirroring the bypass ordering the injected `projectPermFor` dep applies for any resolvable row (server.js:1858, bypass before rank comparison; the dep's `!p` guard at server.js:1857 runs before the bypass and answers 'Can view', which misdescribes the situation). Then the unresolvable-parent case (`!p || typeof p !== 'object'`) throws the keyed refusal `projectParentUnresolvable: the stored parent project of this item could not be resolved (fail-closed)` — following the repo's keyed-code convention (message leads with the code token, like `projectPermDenied`); the server.js fail()/httpError catalogue extraction is untouched (this is an mcp.js toolError message only). Still fail-closed. Tests: `delete_comment` on an orphaned comment (stored parent task `t_ghost` missing) as `m_team` yields `projectParentUnresolvable` with no tier misdescription and no deletion; `m_admin` deletes the orphaned comment successfully (role bypass precedes the guard; ownership passes since the admin owns that seeded comment).

## Skipped Issues

None — all in-scope findings were fixed. (IN-01..IN-04 are informational and out of scope; no lines they reference required incidental changes beyond the four fixes above.)

---

_Fixed: 2026-12-14_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
