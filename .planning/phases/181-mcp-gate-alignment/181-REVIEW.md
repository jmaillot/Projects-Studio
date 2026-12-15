---
phase: 181-mcp-gate-alignment
reviewed: 2026-12-14T00:00:00Z
depth: deep
files_reviewed: 6
files_reviewed_list:
  - mcp.js
  - test/mcp-gates.test.mjs
  - .planning/phases/181-mcp-gate-alignment/181-01-PLAN.md
  - .planning/phases/181-mcp-gate-alignment/181-02-PLAN.md
  - .planning/phases/181-mcp-gate-alignment/181-01-SUMMARY.md
  - .planning/phases/181-mcp-gate-alignment/181-02-SUMMARY.md
findings:
  critical: 1
  warning: 3
  info: 4
  total: 8
status: issues_found
---

# Phase 181: Code Review Report

**Reviewed:** 2026-12-14 (deep)
**Files Reviewed:** 6 (mcp.js gate regions 424–643, 1005–1505, 1856–2966, 3237–3264; test/mcp-gates.test.mjs in full; both plans + summaries; server.js parity authority 1755–1880, 2216–2361 cross-checked)
**Status:** issues_found

## Summary

The core alignment is sound and genuinely adversarially-built: all three raw-lookup bypasses are gone (`update_project`/`archive_project` route through `findVisibleProjectRef` pre-transaction; `restore_project` has its own locate → `canReadProject` → archived-check → `requireProjectManager` path that does NOT widen `findVisibleProjectRef`), the manager gate wraps the whole lead/teams block **before** `resolveAssignee` (so the implicit member-add dies with the gate, mcp.js:1055–1056), `writeDoc` rides `db.tx` so a mid-transaction gate throw rolls back earlier field mutations (Red-B's byte-identity pin is honest), and `requireProjectPerm` correctly uses the injected `projectPermFor` dep rather than a second ladder. Hidden ≡ nonexistent holds in error text on every gated path, and the tier gates read the **stored** parent project, not caller-supplied refs — Red-C5 pins the laundering attempt.

However, one bypass channel survived the A2 sweep: **`create_task_from_template` writes tasks (with subtasks) into an existing project with visibility only and no tier gate** — exactly the class T-181-09 was meant to close, and a 'Can view'-tier caller's route around the gated `create_task`. Three warnings follow: an existence oracle in `delete_comment`'s check ordering, a mixed-field over-refusal drift from REST's pin semantics, and the unresolvable-stored-parent path being fail-closed but misdescribed (and reachable via orphaned comments, blocking even admins).

## Critical Issues

### CR-01: `create_task_from_template` bypasses the content-tier gate — the exact channel T-181-09 exists to close

**File:** `mcp.js:1877–1908`
**Issue:** The tool resolves the target project with `findVisibleProjectRef` (mcp.js:1882 — visibility ✓) but never calls `requireProjectPerm`. It then lands full tasks — with subtask trees — into that **existing** project via `landInstantiation` (mcp.js:1899–1907). A caller whose `projectPermFor` tier on the project is `'Can view'` or `'Can comment'` is refused by `create_task` (mcp.js:2028) but can instantiate a task template into the same project instead. Templates are doc-level and readable by any workspace member (`list_templates`), so nothing else stops the call. The REST funnel gates this identical write: template instantiation is a doc-PUT and the doc-PUT funnel refuses task writes below `'Can edit'` (server.js:2236). The 181-02 SUMMARY explicitly justified skipping template tools with "Template instantiation tools create NEW projects (181-01 project-write territory)" — true for `create_project_from_template` (mcp.js:1917, genuinely creates a new project row, correctly out of scope), **false for `create_task_from_template`**, which is a content write into an existing project. The A2 grep sweep surfaced seven tools but missed this one; `test/mcp-gates.test.mjs` contains no cell for it, so the gap is neither gated nor pinned.
**Fix:**
```js
// mcp.js:1882, after findVisibleProjectRef:
const proj = await findVisibleProjectRef(ctx, a.project, doc);
await requireProjectPerm(ctx, proj, 'Can edit'); // same birth-project check as create_task (mcp.js:2028)
```
Add a regression cell to `test/mcp-gates.test.mjs`: the Red-C1 actor (`m_plain`, 'Can view' on `p_open`) calls `create_task_from_template` → refusal carrying `projectPermDenied`, no task lands. Also verify the REST side refuses the equivalent doc-PUT for parity.

## Warnings

### WR-01: `delete_comment` ownership check precedes any visibility/tier gate — existence oracle across the visibility boundary

**File:** `mcp.js:2661–2669`
**Issue:** Inside `writeDoc`, the tool looks up the comment and throws `Only your own comments can be deleted` (mcp.js:2665) **before** the Phase-181 tier gate (mcp.js:2666–2669) and with no visibility check at all — the comment's parent task is never checked against `readableProjectIds`. A caller probing arbitrary comment ids gets distinguishable responses: `Comment not found` vs `Only your own comments can be deleted` (exists, not yours) vs `projectPermDenied` (exists, yours, below tier). For comments on tasks in private-hidden projects, the second response reveals the comment's existence to a caller who cannot read the project — the hidden ≡ nonexistent parity SC1 establishes for projects/tasks does not hold for comments on the delete path. (The REST funnel resolves the comment's stored parent and refuses invisible rows first.) The ownership check itself is pre-existing, but the phase touched this exact block and the ordering undermines the parity contract it was adding.
**Fix:** Reorder: locate comment → resolve stored parent task/project → visibility (`readableProjectIds`-style not-found refusal for unreadable parents) → `requireProjectPerm(..., 'Can comment')` → ownership check → delete. Then all invisible-parent probes answer `Comment not found: <id>`.

### WR-02: Mixed-field `update_project` over-refuses vs REST pin semantics — parity drift on the field the phase claims to mirror

**File:** `mcp.js:1037–1055` (drift vs `server.js:2350–2361`)
**Issue:** REST's non-manager doc-PUT **pins** the manager-owned fields (`lead`/`teams`/`perms`/`members`/…) and still applies the caller's other field edits in the same request. MCP instead throws from `requireProjectManager` inside the transaction (mcp.js:1055), and because `writeDoc` rides `db.tx`, the throw rolls back **all** earlier mutations — a non-manager sending `{ name, lead }` gets *nothing* applied, where REST would apply the rename and pin the lead. The plan/SUMMARY describe this as "REST pin semantics, server.js:2350" but it is refusal semantics, not pin semantics — legitimate mixed edits that REST accepts are refused by MCP. Not a security hole (it fails closed, over-refusing), but it is a parity drift in the phase whose stated goal is parity, and it will surface as an agent-workflow bug (rename+re-lead in one call).
**Fix:** Either (a) true pin: for non-managers, silently drop `lead`/`teams` from the mutation set and apply the remaining fields (matching server.js:2350–2361 exactly), or (b) keep the refusal but document the deliberate divergence from REST in the tool description and the phase artifacts so downstream consumers don't assume field-level parity.

### WR-03: Unresolvable stored parent fails closed but misdescribed — and reachable, where it blocks admins with a wrong refusal

**File:** `mcp.js:2668–2669` (reachability), `server.js:1857` (root cause), `mcp.js:3258–3264` (message)
**Issue:** `requireProjectPerm` passes `projectsOf(...).find(...)` results straight into the injected `projectPermFor`, whose first guard is `if (!p || typeof p !== 'object') return 'Can view'` (server.js:1857) — **before** the owner/admin role bypass. So an unresolvable stored parent yields `projectPermDenied: ... require Can edit (caller tier: Can view)` even for a workspace owner/admin, and the message misdescribes the failure (the caller's tier is not 'Can view'; the parent row simply doesn't resolve). This path is reachable, not just theoretical: `delete_comment` resolves the parent via `tasksOf(d).find(x => x.id === c?.task)` — if a task is ever deleted (REST/UI lifecycle) leaving an orphaned comment, the comment's owner — including an admin — gets a misleading `projectPermDenied` instead of a typed "stored parent unresolvable" error. Fail-closed is the right polarity (and matches server.js:2222–2233 CR-01), but the refusal is untyped and lying about the reason.
**Fix:** In `requireProjectPerm`, distinguish the case: `if (!p) throw toolError(\`projectPermDenied: the stored parent project of this item could not be resolved (fail-closed)\`)` before calling the dep — or short-circuit `Full access` for admin/owner roles before the `!p` rank comparison, mirroring the role-bypass ordering the dep itself would apply for a resolvable row. Add a comment citing server.js:1857's guard ordering.

## Info

### IN-01: `create_tasks` "per-item" tier loop is a repeated identical batch check — theater, plus up to 20× redundant DB queries

**File:** `mcp.js:2718–2721`
**Issue:** The loop calls `requireProjectPerm(ctx, proj, 'Can edit')` once **per item**, but every item targets the same caller-supplied `proj` resolved once at mcp.js:2685 — so it is semantically a single batch-level check executed N times, each awaiting `teamsOfMember` (a `team_members` SQL query) per iteration (≤20 identical queries per call). The plan's prohibition ("MUST NOT gate create_tasks as a single batch-level check — per-item … so a mixed batch refuses only the denied items") was incoherent for this tool: all items share one `project` argument, so per-item distinction is impossible and the refusal-array posture doesn't apply. The code is correct (fail-closed, no partial landing) but mislabeled and wasteful.
**Fix:** Replace the loop with one `await requireProjectPerm(ctx, proj, 'Can edit')` before the assignee resolution, with a comment noting that single-project batches make batch-level and per-item semantics identical — and record in the phase artifacts that the plan's per-item prohibition is structurally unachievable for `create_tasks`.

### IN-02: Tier checks split across pre-transaction snapshot vs in-transaction doc — inconsistent TOCTOU posture, fail-open window on the snapshot side

**File:** `mcp.js:2182, 2201, 2226, 2253, 2282, 2572, 2599` (snapshot) vs `mcp.js:2098, 2160, 2329, 2351, 2630, 2669` (in-tx)
**Issue:** Keyed tools resolving via `findVisibleTask` check the tier against the **pre-transaction** `loadDoc` snapshot, while `update_task`/`move_task`/`archive_task`/`restore_task`/`reorder_task`/`delete_comment` check inside `writeDoc` against the tx's fresh `d`. A perms change (or project-archive/visibility change) landing between `loadDoc` and `writeDoc` is honored by the snapshot-side tools' stale grant — a fail-open race window. The window is milliseconds and matches the pre-existing `add_milestone` discipline, so this is a consistency note, not an exploit; `log_time` (mcp.js:2930–2946, Phase 143) shows the in-tx pattern is achievable for the same shape.
**Fix:** Long-term, prefer the in-tx placement (re-resolve the stored parent from `d` inside `writeDoc` and gate there) for the snapshot-side tools; at minimum, note the two postures in the phase artifacts so a future phase picks one deliberately.

### IN-03: `projectPermDenied` parity is textual, not structural — and batch semantics diverge from REST's per-item refusals

**File:** `mcp.js:3262` (message) vs `server.js:2313–2315` (structured refusals)
**Issue:** REST emits structured refusal objects `{ code: 'projectPermDenied', task: id }`; MCP emits a plain-text tool error leading with the same token. Consumers matching the code must substring-match a human message whose remainder ("task/comment writes on this project require…") is generic even for subtask/dependency/reorder writes. Additionally, REST's doc-PUT applies allowed writes and refuses only denied items per batch, while MCP's single-response tools fail the whole call (acknowledged in-plan for `create_tasks`, but it applies to every gated tool). Both divergences were recommended by 181-RESEARCH.md ("message like `projectPermDenied: …`") and are documented — recording them here so a future structured-refusal pass doesn't inherit the assumption that shape parity exists.
**Fix:** None required this phase. If audit-log correlation on the code ever becomes load-bearing, add a structured `code` field to MCP tool errors rather than relying on the message prefix.

### IN-04: Test suite has cross-test stored-state dependencies (order-fragile pins)

**File:** `test/mcp-gates.test.mjs:191–202, 367–419`
**Issue:** Tests mutate shared fixture state that later cells depend on: Red-A3 (line 193) permanently archives `p_hidden` and never restores it; the final positive cell archives and restores `p_open` (lines 410–419); Red-B cells depend on `p_teamshare` being untouched by earlier cells. `node:test` runs file-order, so it works, but inserting a test anywhere in the chain can silently flip later cells' preconditions (the 181-01 SUMMARY already recorded one such ordering bug — the teams-before-lead fix). Also, several audit assertions use `>= 1` on suite-cumulative counts, which would stay green even if a *specific* refusal stopped landing its row (e.g. line 180 passes if Red-B1's later refusal already landed).
**Fix:** Within this suite's no-refactor convention, cheap hardening: restore `p_hidden` at the end of Red-A3, scope audit assertions to count-before/count-after deltas around the offending call, and add a one-line comment at the top of each cell stating which earlier cells it depends on.

---

_Reviewed: 2026-12-14 (deep)_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
