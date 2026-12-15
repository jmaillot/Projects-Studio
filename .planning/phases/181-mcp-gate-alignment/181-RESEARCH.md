# Phase 181: MCP Gate Alignment — Research

**Researched:** 2026-12-14
**Domain:** Hand-rolled MCP tool surface (`mcp.js`) vs. the REST doc-PUT funnel (`server.js`) — visibility, manager and `projectPermFor` content-tier parity
**Confidence:** HIGH — every claim below was read out of the live tree this session with `Read`/`sed` on the source-of-truth files. No external packages, no web sources. All discrete values (perm tier names, refusal codes, error keys) are quoted verbatim beside their line ranges.
**Requirements:** SEC-03, SEC-04 · findings `mcp.js:update_project.write-without-visibility-or-manager-gate` (F3, HIGH) and `mcp.js:create_task.content-write-skips-project-perm-tier` (sibling, MEDIUM)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

No `*-CONTEXT.md` exists in `.planning/phases/181-mcp-gate-alignment/` yet (discuss-phase has not run). Constraints taken from ROADMAP § Phase 181 and REQUIREMENTS.md SEC-03/SEC-04:

- **SC1:** An MCP caller cannot update, archive or restore a project it cannot read — hidden ≡ nonexistent parity, **including `restore_project`'s archived-row lookup**.
- **SC2:** A non-manager MCP caller cannot change manager-owned access fields (`lead`, `teams`) on a project, and **no implicit member-add fires for caller-chosen leads** of projects the caller does not manage.
- **SC3:** An MCP caller below the required `projectPermFor` content tier cannot create tasks or write comments — refusals mirror the REST funnel's.
- **SC4:** Named regression tests fail against pre-fix `mcp.js` (invisible-project write and viewer task write succeed) and pass post-fix.
- **Repo standing constraint** (AGENTS.md / milestone pattern, observed in every prior phase): zero runtime dependencies; Node built-ins only; tests are `node:test` with real server + real SQLite, no mocks.
</user_constraints>

---

## Summary

The MCP surface (`mcp.js`, 3413 lines, hand-rolled JSON-RPC over `/mcp`) has a **read-visibility funnel** that is already correct (`canReadProject` at mcp.js:572, wired into `findVisibleProjectRef`/`findVisibleTask`), and it already has a **manager gate helper** (`requireProjectManager` at mcp.js:3167). The gaps are three write tools that bypass both funnels by resolving projects with a raw id/key lookup inside the `writeDoc` transaction, and a whole class of task/comment writes that check visibility but never check the `projectPermFor` content tier.

The REST authority to mirror lives in `server.js`: `canSeeProject` (server.js:1770) is the visibility predicate, `canManageProject` (server.js:1827) is the manager gate, and `projectPermFor` (server.js:1856) is the content-tier ladder over the stored doc, enforced server-side in the doc-PUT funnel (server.js:2216–2315) with refusal code `'projectPermDenied'`.

The fix is almost entirely **reuse**: MCP already re-derives `canReadProject` per-actor; it needs (a) the raw lookups in `update_project`/`archive_project`/`restore_project` routed through `findVisibleProjectRef` + `requireProjectManager` (with an archived-row-aware variant for `restore_project`), (b) manager-pinning of `lead`/`teams` (and suppression of the implicit lead member-add at mcp.js:1045) for non-managers, and (c) a `projectPermFor`-equivalent tier check on `create_task`/`update_task`/`move_task`/`add_comment` (and adjacent content writes) mirroring the REST ranks: tasks ≥ `'Can edit'`, comments ≥ `'Can comment'`.

**Primary recommendation:** one alignment pass, two plans — 181-01 (project-write gates: update/archive/restore + manager-owned fields), 181-02 (task/comment perm tiers + red/green regression replay against pre-fix `mcp.js`).

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Project visibility (hidden ≡ nonexistent) | `mcp.js` tool layer (`canReadProject`) | mirrors `server.js` `canSeeProject`/`hiddenFor` | MCP already owns a per-actor read funnel; write tools just bypass it |
| Manager authorization (`lead`, `teams`, archive/restore) | `mcp.js` `requireProjectManager` | mirrors `server.js` `canManageProject` doc-PUT pin | REST pins manager-owned fields on non-manager PUTs (server.js:2350) |
| Content tiers for tasks/comments | `mcp.js` new tier check | mirrors `server.js` `projectPermFor` + doc-PUT gate | REST enforces ≥ 'Can edit' / ≥ 'Can comment' server-side on the STORED doc |
| Identity resolution | `mcp.js` `authenticate()` (API key → user + membership) | — | MCP ctx is key-bound, not session-bound; already carries `member_id` + `role` |

---

## Findings (with file:line evidence)

### F-1. `update_project` bypasses both gates (the HIGH finding)

`mcp.js:1009–1064` — `update_project.run` calls `canWrite(ctx)` (key scope + ≥member rank) then resolves the project with a **raw lookup inside the write transaction**:

```js
// mcp.js:1028 — verbatim
const p = projectsOf(d).find(p => p.id === a.project || (p.key && p.key.toUpperCase() === String(a.project).toUpperCase()));
if (!p || p.archived) throw toolError(`Project not found: ${a.project}`);
```

No `canReadProject`, no `requireProjectManager`. Consequences, all verbatim from mcp.js:1035–1058:

- Any write-scoped member can **rename, re-status, re-date, re-icon** a private-hidden project they cannot even read (hidden ≠ nonexistent for them here — SC1 violated).
- **Manager-owned fields are writable by anyone** (SC2 violated):
  ```js
  // mcp.js:1044–1052 — verbatim
  if (a.lead !== undefined) {
    const lead = a.lead ? await resolveAssignee(ctx, a.lead) : null;
    if (lead && !p.members.includes(lead)) p.members.push(lead); // normalizeProjects convention: lead ∈ members
    p.lead = lead;
  }
  if (a.teams !== undefined) {
    const knownTeams = new Set((Array.isArray(d?.data?.teams) ? d.data.teams : []).map(t => t?.id).filter(Boolean));
    const teams = [...new Set(a.teams.map(t => String(t).slice(0, 40)))];
    if (teams.some(t => !knownTeams.has(t))) throw toolError('teams[] contains an unknown team id — see list_teams');
    p.teams = teams;
  }
  ```
  Note the **implicit member-add at mcp.js:1045**: setting `lead` to a caller-chosen member silently adds them to `p.members` — on a private project this is a self-service access-list expansion. This is exactly SC2's "no implicit member-add for caller-chosen leads".

By contrast, the sibling tools `add_project_member`/`remove_project_member` (mcp.js:1126–1149) already do the right thing: `findVisibleProjectRef(ctx, a.project, doc)` then `requireProjectManager(ctx, p)` (calls at mcp.js:1127 and 1149).

### F-2. `archive_project` / `restore_project` bypass visibility entirely

`mcp.js:1437–1449` (`archive_project`) and `mcp.js:1454–1466` (`restore_project`) both resolve with the same raw lookup pattern (mcp.js:1444 and 1461, identical text to mcp.js:1028) — no `canReadProject`, no manager gate. Any write-scoped member can archive or restore **any** project, including private-hidden ones they cannot see. SC1 names the archived-row path explicitly: `restore_project` must also treat a hidden archived project as nonexistent, not merely check `p.archived`.

Note: `findVisibleProjectRef` (mcp.js:639–643) itself refuses archived rows (`p.archived` → `Project not found`), so `restore_project` cannot reuse it as-is; it needs the visibility predicate applied to the archived row without the archived exclusion.

### F-3. Task/comment writes skip the content tier (the sibling MEDIUM finding)

- `create_task` (mcp.js:1970–2032): `canWrite(ctx)` + `findVisibleProjectRef` — visibility ✓, but **no tier check**. A member whose `projectPermFor` tier is `'Can view'` (or `'Can comment'`) on a public project can create tasks. REST refuses these (`permDeniedTasks`, server.js:2236).
- `update_task` (mcp.js:2034–2105) and `move_task` (mcp.js:2107–2128): visibility via `readableProjectIds` (mcp.js:2101, 2120) — **no tier check** (REST: task edits/moves/deletes require ≥ 'Can edit', server.js:2236).
- `add_comment` (mcp.js:2129–2145): `findVisibleTask` at mcp.js:2136 — **no tier check** (REST: comment writes require ≥ 'Can comment', server.js:2264).
- Adjacent content writes with the same shape (same fix family, verify during planning): `add_subtask` (mcp.js:2147+), `toggle_subtask`, `set_dependencies`, `delete_task`, `delete_comment`, `create_tasks` batch (mcp.js:2607+, resolves project at mcp.js:2617 via `findVisibleProjectRef` — also no tier check).

### F-4. The REST authority to mirror (exact contract)

**Visibility** — `server.js:1770–1781`:

```js
// server.js:1770 — verbatim
function canSeeProject(p, memberId, memberTeams = []) {
  if (!projectIsPrivate(p)) return true;
  if (!memberId) return false;
  if (Array.isArray(p.members) && p.members.includes(memberId)) return true;
  return Array.isArray(p.teams) && p.teams.length > 0 && memberTeams.some(t => p.teams.includes(t));
}
```

The live-team term (D-50-5) is what MCP's `canReadProject` (mcp.js:572–589) already re-derives with the `team_members` SQL query at mcp.js:583 — the two predicates agree; do **not** invent a new one.

**Manager gate** — `server.js:1827–1830`:

```js
// server.js:1827 — verbatim
function canManageProject(p, memberId, role) {
  if (role === 'owner' || role === 'admin') return true;
  return !!memberId && p?.lead === memberId;
}
```

MCP's `requireProjectManager` (mcp.js:3167–3172, quoted in full in the research body above) implements the identical rule — it is simply not called by the three raw-lookup tools.

**Content tiers** — `server.js:1854` and `server.js:1856–1878`:

```js
// server.js:1854 — verbatim (discrete values, quote-exact)
const PROJECT_PERMS = ['Can view', 'Can comment', 'Can edit', 'Full access'];
```

`projectPermFor(p, memberId, memberTeams, role)` semantics (server.js:1837–1855 header + body): owner/admin or `p.lead` ⇒ `'Full access'`; otherwise best of `p.perms[memberId]` and `p.perms['team:'+t]` for `t ∈ memberTeams ∩ p.teams`; no applicable entry ⇒ `'Can view'` if on neither access list nor linked team ("see ≠ write"), else `'Can comment'` for viewers / `'Can edit'` for members. **Never grants management** (team 'Full access' is content-only, D-01).

**REST enforcement site** (the shape MCP refusals must mirror): server.js:2216–2315, doc-PUT funnel, on the **STORED doc** (D-51-15/16), ranks:

```js
// server.js:2233–2234 — verbatim
const EDIT_RANK = PROJECT_PERMS.indexOf('Can edit');
const COMMENT_RANK = PROJECT_PERMS.indexOf('Can comment');
```

with the rules (verbatim from the comments): "Task writes (create, edit, move, delete) require ≥ 'Can edit'" (server.js:2236); "Comment writes (create, edit, delete) require ≥ 'Can comment'; the project comes from the parent task (**stored parent wins**)" (server.js:2264–2265); "stored parent wins" for tasks too (server.js:2222–2226 CR-01) — a row whose stored project is unresolvable **fails closed**. Refusal shape, server.js:2313–2315 verbatim:

```js
for (const id of permDeniedTasks) refusals.push({ code: 'projectPermDenied', task: id });
for (const id of permDeniedComments) refusals.push({ code: 'projectPermDenied', comment: id });
for (const id of permDeniedFiles) refusals.push({ code: 'projectPermDenied', file: id });
```

**Manager-owned field pin** (what SC2 mirrors): server.js:2350–2361 — on a doc-PUT, a non-manager's project row keeps stored `p.private/members/perms/lead/teams/allowInviteGuests` ("Access fields belong to a manager even when the project is visible"). This is the exact field set MCP's `update_project` must gate behind `requireProjectManager`.

### F-5. MCP caller identity model (vs REST sessions)

`mcp.js` `authenticate()` (mcp.js, `async function authenticate`, ~line 3235): bearer API key → `api_keys` row (hash lookup, revoked/expired checks) → resolves **`user`, `ws`, `membership`** with:

```sql
select * from memberships where workspace_id = ? and user_id = ?
```

The per-call `ctx` = `{ key, user, ws, membership, scope, caps }`. REST `requireWorkspace(req, res, slug, 'viewer')` builds the same triple from the cookie session. Both carry `membership.member_id` (project access-list space) and `membership.role` (owner/admin/member/viewer rank via `ROLE_RANK`). Consequence for the plan: MCP gates read `ctx.membership.member_id` / `ctx.membership.role` exactly like `requireProjectManager` already does — no new identity plumbing. `canWrite` (mcp.js:3161–3165) stays the outer scope gate (read-only keys and viewers refuse before any gate).

---

## The REST-Parity Gate Contract (to mirror in mcp.js)

For every MCP write tool, in order:

1. `canWrite(ctx)` — unchanged (key scope + ≥ member rank).
2. **Visibility:** resolve the project only through a `canReadProject`-checked lookup; refusal text stays the existing `Project not found: <ref>` (hidden ≡ nonexistent — no information leak in the error).
3. **Project-level writes** (update/archive/restore + any manager-owned field: `lead`, `teams`): `requireProjectManager(ctx, p)` — mirror of `canManageProject`. For `update_project`, either refuse non-manager writes entirely or pin the stored values of the manager-owned fields server-side like REST does (server.js:2350–2361); research recommends the REST shape (pin, don't hard-refuse non-field edits) only if the planner wants field-level granularity — the simpler parity-true option is: gate the **whole tool** on manager for `lead`/`teams` presence, allow non-managers only when neither is supplied. Suppress the implicit member-add (mcp.js:1045) unless the caller manages the project.
4. **Content writes** (tasks, comments, subtasks, deps, deletes): tier check against the **stored** project row using a `projectPermFor` port (server.js:1856–1878 + `PROJECT_PERMS` server.js:1854, verbatim tier names) with `memberTeams` resolved from `team_members` by `ctx.membership.user_id` (same query as mcp.js:583). Tasks/subtasks/deps/deletes ≥ `'Can edit'`; comments ≥ `'Can comment'`. Owner/admin bypass (rank check, as REST does inside `projectPermFor`). Refusal: `toolError` whose message mirrors the REST refusal key `projectPermDenied` (server.js:2313) — recommend a message like `projectPermDenied: ...` so the audit log carries the same code the REST funnel emits.

**Stored-parent-wins rule to carry over:** the tier check must run against the project the **stored** task/comment row points at, not any caller-supplied reparenting (server.js:2222–2233 CR-01). For MCP's keyed tools this is mostly automatic (the id locates the stored row), but `create_task` resolves the target project from the argument — that is the row's birth project, so the check applies to it directly.

---

## Test Strategy

### Existing harness (reuse, no new framework)

- **`test/mcp.test.mjs`** (~1400 lines): real server, real SQLite, real SDK transport via `POST /mcp` with `Bearer <psk_live_…>` + `mcp-session-id`; helpers `mcpPost`/`rpc` (test/mcp.test.mjs:29–56), server/signup/login from `test/helpers/server.mjs`. Keys created through `POST /api/keys` lifecycle tests (line 183). Existing relevant pins: "invisible projects stay invisible; unknown ids answer 'not found'" (line 414), "projects: create by key ref, subtasks, deps, **archive**, activity" (line 513), viewer/scope refusals (line 421).
- **`test/mcp-ops.test.mjs`**: same pattern with per-role keys (`opsKey`, `plainKey`) — the pattern to copy for multi-actor matrices. Helpers deliberately duplicated per file (D-128-4), not imported — keep that convention.
- **`test/visibility-team.test.mjs` + `test/helpers/visibility-fixture.mjs`**: the D-50-5 fixture with pre-built actor matrices (owner/admin/member/viewer × access-list/team-link cells) — the fastest way to build a tier matrix without hand-rolling projects.
- **`test/privacy.test.mjs`** (cited at server.js:1899): the D-50-5 hidden-parity pins on the REST side — model SC1's matrix on it.
- Run: `node --test test/mcp.test.mjs` etc. (check `package.json` test script for the suite entrypoint).

### Red/green per SC4

1. **Write the regression tests FIRST against pre-fix `mcp.js`** and capture the failing assertions:
   - Red-A (SC1): write-scoped non-member key calls `update_project` (and `archive_project`, `restore_project`) on a private-hidden project → pre-fix: succeeds; post-fix: `Project not found`.
   - Red-B (SC2): non-manager key calls `update_project { lead: <other-member> }` on a visible project it can read but not manage → pre-fix: succeeds + victim lands in `p.members`; post-fix: refusal, stored `lead`/`members`/`teams` unchanged.
   - Red-C (SC3): viewer/member key with `'Can view'` tier calls `create_task`; key with no entry calls `add_comment` → pre-fix: succeeds; post-fix: `projectPermDenied` refusal. Also the positive cells: `'Can edit'` member CAN create tasks; `'Can comment'` CAN comment (parity must not over-refuse).
2. Green: apply the fix, all four red cells flip, existing suite stays green (especially test/mcp.test.mjs:414, 513 and the whole activity/audit assertions — every refusal still lands an `mcp.*` audit row, test/mcp.test.mjs:493).
3. Include a **byte-parity assertion** where cheap: unchanged fields of a pinned project row survive a refused update (REST pin style, server.js:2350).

---

## Common Pitfalls

### Pitfall 1: breaking `restore_project` by reusing `findVisibleProjectRef`
It refuses archived rows (mcp.js:641–642) — restore would always 404. Plan for a restore-specific resolution: find row by id/key, then `canReadProject`, then check `archived`. Don't widen `findVisibleProjectRef` itself (read tools rely on the archived exclusion).

### Pitfall 2: over-refusing workspace admins/owners
`requireProjectManager` already exempts admin/owner via `ROLE_RANK` (mcp.js:3168–3169), and `projectPermFor` grants `'Full access'` to owner/admin (server.js:1859–1860). Port the bypass, don't rely on tier lookup alone for super-access (and remember the synthetic null-member operator membership posture documented at server.js:1894–1900 — MCP has no such path today; do not add one).

### Pitfall 3: tier check against the wrong team set
`memberTeams` must come from `team_members` by `ctx.membership.user_id` (mcp.js:583 query), intersected with `p.teams` — mirroring `projectPermFor`'s `mine ∩ teams` (server.js:1869–1875). Using member ids or stale rows over-grants.

### Pitfall 4: hidden ≡ nonexistent must hold in the ERROR too
Refusals reuse `Project not found: ${a.project}` (mcp.js:1029 style) — never a distinct "no access" message for hidden projects, or the existence oracle leaks. (Distinct manager-refusal messages ARE fine on visible projects — REST does the same.)

### Pitfall 5: forgetting the adjacent writes
SC3 names tasks/comments, but `create_tasks` (mcp.js:2607, batch — per-item tier check needed), `add_subtask`, `toggle_subtask`, `set_dependencies`, `delete_task`, `delete_comment` are the same channel. The planner should decide explicitly: gate them all in 181-02 or pin the gap honestly in ROADMAP. Recommendation: gate them all — same helper, marginal cost.

### Pitfall 6: implicit member-add survives partial gating
If `update_project` gates `lead` behind the manager check, the member-add at mcp.js:1045 dies with it — but only if the gate wraps the whole `lead` block. A field-scoped pin that still resolves the assignee before checking can reintroduce the side effect. Gate before `resolveAssignee`.

### Pitfall 7: audit + rate limit expectations
Every refusal is still a tool call: it must land the `mcp.<tool>.error` audit row (mcp.js:3287–3294) and count against the 60/min key limit. Tests asserting refusal must tolerate the rate limiter in loops.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Visibility predicate | new MCP-specific hidden logic | `canReadProject` (mcp.js:572) — already the D-50-5 mirror of `canSeeProject` (server.js:1770) | two predicates = drift; pinned parity tests exist (test/mcp.test.mjs:1260–1310) |
| Manager gate | new role ladder | `requireProjectManager` (mcp.js:3167) | identical to `canManageProject` (server.js:1827); already used by member tools |
| Tier ladder | ad-hoc rank comparisons | port `projectPermFor` + `PROJECT_PERMS` verbatim from server.js:1854–1878 | tier names are discrete pinned values (`'Can view'`, `'Can comment'`, `'Can edit'`, `'Full access'`); drift is pinned in test/perm-drift.test.mjs |
| Actor matrix fixtures | hand-built projects | `test/helpers/visibility-fixture.mjs` | D-50-5 cells already enumerated |

---

## Suggested Plan Split

**181-01 — Project-write gates (SC1 + SC2, F-1/F-2)**
1. `update_project`: resolve via `findVisibleProjectRef` (pre-transaction, like `add_milestone` at mcp.js:1079–1082 does); manager gate for `lead`/`teams` (REST pin semantics, server.js:2350–2361); suppress implicit member-add for non-managers (mcp.js:1045).
2. `archive_project`: resolve via `findVisibleProjectRef` + `requireProjectManager`.
3. `restore_project`: archived-row-aware resolution (find → `canReadProject` → archived check) + `requireProjectManager`.
4. Tests: Red-A/Red-B matrix over the visibility fixture actors; audit-row assertions; existing suite green.

**181-02 — Task/comment perm tiers + red/green replay (SC3 + SC4, F-3)**
1. Port `PROJECT_PERMS` + `projectPermFor` into mcp.js (verbatim semantics; memberTeams via the mcp.js:583 query; owner/admin bypass).
2. Gate `create_task`, `update_task`, `move_task`, `add_comment` + the adjacent writes (subtasks, deps, deletes, `create_tasks` batch per-item): tasks ≥ `'Can edit'`, comments ≥ `'Can comment'`, refusal message carrying `projectPermDenied`.
3. Regression replay: the Red-C cells (viewer task write succeeds pre-fix — the literal SC4 scenario) + positive cells; run the full MCP suite.

Waves are independent (181-01 touches project tools only, 181-02 task/comment tools only) and can run in either order or parallel; both need the same fixture work, so 181-01 first is cheaper.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Test command is `node --test test/…` per file / a package.json script exists | Test Strategy | planner picks wrong quick-run command — verify `package.json` test script at planning |
| A2 | `delete_task`/`delete_comment`/`create_tasks` lack tier checks (inferred from the shared pattern; not individually read) | F-3, Pitfall 5 | a gated tool is missed — planner should grep-confirm each during planning |
| A3 | No `*-CONTEXT.md` exists yet for phase 181 | User Constraints | discuss-phase may add locked decisions after this research |

## Open Questions

1. **Field-scoped vs whole-tool manager gate on `update_project`:** REST pins manager-owned fields and lets non-managers edit content fields of visible projects. Should MCP mirror the pin (non-manager can rename/date but not re-lead) or require manager for any update? Recommendation: mirror REST (pin) — parity is the phase goal; flag to discuss-phase.
2. **Scope of 181-02's adjacent writes** (subtasks/deps/batch/deletes): in-phase or deferred? Recommendation: in-phase (Pitfall 5).

## Sources

### Primary (HIGH confidence)
- `mcp.js` — read lines 572–680, 933–985, 1009–1200, 1437–1466, 1840–1900, 1965–2200, 2607–2620, 3160–3200, 3235–3310 this session
- `server.js` — read lines 1760–1975, 2200–2365, 9690–9800 this session
- `.planning/ROADMAP.md` § Phase 181; `.planning/REQUIREMENTS.md` SEC-03/SEC-04; `.planning/PROJECT.md` MCP-SEC line 16
- `test/mcp.test.mjs` (header + test index), `test/mcp-ops.test.mjs` (header), `.planning/phases/180-restore-containment/180-RESEARCH.md` (format model)

## Metadata

**Confidence breakdown:** findings HIGH (all read this session, line-cited) · REST contract HIGH (verbatim quotes) · test harness HIGH (read headers + helper definitions) · adjacent-tool list MEDIUM (A2)
**Research date:** 2026-12-14 · **Valid until:** 2027-01-13 (stable repo, no external deps)
