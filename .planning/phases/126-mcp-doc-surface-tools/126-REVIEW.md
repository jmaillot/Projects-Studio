---
phase: 126-mcp-doc-surface-tools
reviewed: 2026-11-30T00:00:00Z
depth: deep
files_reviewed: 2
files_reviewed_list:
  - mcp.js
  - test/mcp.test.mjs
findings:
  critical: 0
  warning: 3
  info: 5
  total: 8
status: issues_found
---

# Phase 126: Code Review Report

**Reviewed:** 2026-11-30
**Depth:** deep (cross-file: mcp.js ↔ src/core/templates.js, src/core/savedViews.js, src/core/store.js, server.js, src/shell/view-engine.js)
**Files Reviewed:** 2 (mcp.js, test/mcp.test.mjs — the only source files in the phase diff; `src/` untouched as required)
**Status:** issues_found

## Summary

Reviewed all 10 new TOOLS registry entries (get_prefs, list_views, run_view, create_label, update_label, list_templates, create_task_from_template, create_project_from_template, mark_notification_read, send_notification), the `labelsCatalog` dual-shape helper, the `list_labels` extension, the `MCP_DEFAULT_PREFS` hand-mirror, and the 126-02 test additions.

**Security posture is solid.** The two id-spaces discipline holds everywhere I traced: saved-view reads/writes key on `ctx.user.id` (mcp.js:1948-2015), notification `to`/`by` key on `ctx.membership.member_id` (mcp.js:2025-2096); no path lets a user_id reach a member_id field or vice versa. The VW-03 redaction re-checks `readableProjectIds` on every call with the admin exemption carried by `canReadProject` — never cached. Both label gates check `ROLE_RANK` before any mutation and before entering `writeDoc`. `send_notification` forces `by` to the key owner, resolves `to` through `resolveMembership` (live memberships join — dead users refuse), refuses self-notify, and stores only inside the key's own workspace doc. `mark_notification_read` is strictly self-scoped with a generic not-found error for both absent and foreign rows (no existence leak), verified by the tx-rollback test. Both notif tools and both label tools call no `logActivity` — the zero-activity test pins this.

**Verification run:** `node --test test/mcp.test.mjs` → 53 pass / 0 fail / 0 skipped. `npx prettier --check mcp.js test/mcp.test.mjs src/core/templates.js` → clean. `git diff af28d9c3^..HEAD -- package.json` → empty (zero new deps). No `.skip`/`.only` introduced. Test fixtures assert the security properties, not just happy paths: cross-user view isolation (T-126-01), member-vs-admin redaction matrix (T-126-02), member-role + read-scope gate matrix on both label tools, foreign/absent not-found indistinguishability, dead-user and self-notify refusals, and an explicit zero-activity delta assertion (D-126-4). `tools/list` asserts all 10 names.

Findings below are correctness/consistency gaps — none block the phase on security grounds.

## Warnings

### WR-01: run_view `describe.filterFields` advertises a `title` filter field that does not exist

**File:** `mcp.js:2004` (the `describe` block inside `run_view`)
**Issue:** The describe lists `filterFields: [... 'title']`, but the client filter catalogue (`src/shell/view-engine.js` `FIELDS`, lines 12–122) has exactly eight fields: status, assignee, priority, due, project, labels, created, updated. Title search is the transient free-text `q`, never a filter. `matchF`'s fallback branch (`hit = f.v.includes(t[f.f])`) would make a `title` filter *appear* to work as an exact-string match, so a blob the agent authors against this describe diverges silently from every UI-authored view. The phase goal explicitly requires the describe to enumerate accurately ("no field invented").
**Fix:**
```js
filterFields: ['status', 'assignee', 'priority', 'due', 'project', 'labels', 'created', 'updated'],
```
Optionally add a note that title search is the transient `q` and never part of the saved blob.

### WR-02: create_project_from_template derives the key from the template body name even when `name` overrides it

**File:** `mcp.js:1574-1576`
**Issue:** `keyFn` is applied inside `instantiateTemplate` against the template's `body.name`; the `a.name` override is applied *after* (`built.project.name = a.name.trim()`). So `create_project_from_template({ template: 'tpl_x', name: 'Payment Gateway' })` with template body `name: 'Legacy Template'` produces key `LEGA`, not `PAYM` — the create_project algorithm derives the key from the *final* project name. The test suite only covers the no-name-override path (`KANB` from the template name) and the explicit `key` override path, so the deviation is unpinned.
**Fix:** derive the key from the effective name before instantiation:
```js
const effectiveName = a.name ? a.name.trim() : String(tmpl?.body?.name || '');
const built = instantiateTemplate(tmpl, uid, isoDay(now()), name => a.key || deriveKey(a.name ? effectiveName : name));
if (a.name) built.project.name = a.name.trim();
```
(or pre-resolve `built.project.name` before `instantiateTemplate` by temporarily overriding the body name) — and pin it with a test asserting `name: 'Override'` without `key` yields the override-derived prefix.

### WR-03: update_label does not enforce name uniqueness that create_label guarantees

**File:** `mcp.js:1449-1477`
**Issue:** `create_label` refuses a duplicate name (`catalog.some(row => row.name === name)`), but `update_label` sets `row.name = a.name` with no collision check. A rename can produce two catalog rows with identical names, breaking the invariant the create path (and the test "duplicate id and duplicate name both refused") establishes, and confusing member-reference resolution surfaces that match on name.
**Fix:** inside the tx, before mutating:
```js
if (a.name !== undefined) {
  const catalog = labelsCatalog(d);
  if (catalog.some(r2 => r2.id !== a.id && r2.name === a.name)) throw toolError(`Label name "${a.name}" already exists`);
  row.name = a.name;
}
```

## Info

### IN-01: Dead post-increment in the nextKey closure

**File:** `mcp.js:1500-1505`
**Issue:** `return \`${proj.key}-${i++}\`` — the `i++` mutates a local after the string is built and the result is discarded. Harmless (the key uses the pre-increment value, and `usedKeys.add` already ran), but it reads as if the increment matters, inviting future edits to depend on it.
**Fix:** `return \`${proj.key}-${i}\`;`

### IN-02: send_notification in-place refresh leaves a stale `project` link and omits `project` from the duplicate match

**File:** `mcp.js:2077-2083`
**Issue:** The duplicate match is `(to, type, task, by)`; on refresh only `snippet` and `at` are updated, so a second send with a different `project` silently keeps the first send's project. The refresh semantics mirror store.js:451 (which also matches without project), so this is faithful to the UI behavior — but the return value `refreshed: true` gives the agent no hint its project field was dropped.
**Fix:** either include `n.project === row.project` in the match (a behavior deviation from store.js — document it if chosen) or note in the tool description that on refresh the project field of the existing row is preserved.

### IN-03: send_notification `task`/`project` ids are stored verbatim without existence or visibility checks

**File:** `mcp.js:2046-2047, 2064-2065`
**Issue:** An agent can attach arbitrary/dangling task or project ids to a notification (spoofed context links). Mitigated: server.js filters hidden projects/tasks out of notification delivery (server.js:1962, `notifHidden`) and list_notifications resolves names safely, so no cross-visibility leak results — but dangling ids render dead links for the recipient.
**Fix (optional hardening):** when `a.project`/`a.task` is provided, resolve through `findVisibleProjectRef` / `findVisibleTask` (allowing null), or strip non-string/garbage values.

### IN-04: labelsCatalog empty-table edge silently shrinks the catalog on create_label

**File:** `mcp.js:105-107` and `mcp.js:1401-1410`
**Issue:** `labelsCatalog` treats an existing-but-empty `doc.data.labels` array as "unmigrated" (constant fallback), while `create_label`'s materialization guard is `if (!Array.isArray(d.data.labels))`. If a doc ever carries `labels: []` (e.g. round-tripped through a doc-PUT that stripped rows), create_label appends the new row *without* the 20-entry constant copy, and every stock label vanishes from list_labels and from update_label reachability. Not reachable through MCP alone today (nothing writes an empty table), but the two guards disagree on what "unmigrated" means.
**Fix:** make the materialization guard shape-consistent: `if (!Array.isArray(d.data.labels) || d.data.labels.filter(Boolean).length === 0)`.

### IN-05: Label color regex accepts invalid hex lengths

**File:** `mcp.js:1397, 1442` (`/^#[0-9a-f]{3,8}$/i`)
**Issue:** `{3,8}` accepts 5- and 7-digit hex (`#12345`, `#1234567`), which are invalid CSS colors; the neighboring `update_workspace` color check uses strict `#`+6. Client renderers that interpolate `--c` would get garbage.
**Fix:** `/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i` (or match update_workspace's strict 6).

## Verified-clean checklist (adversarial items with no findings)

- **Two id-spaces:** saved_views SQL scoped `workspace_id + user_id`; notif `to`/`by`/activity `by` all member_id space; cross-contamination traced on every new tool — none found. Server side confirms notif `to` is member_id space (server.js:3184 filters `memberIds.has(n.to)`).
- **VW-03 redaction:** per-call `readableProjectIds`, admin exemption via `canReadProject`, empty filter entries dropped, blob not cached; only `filters[].v` carries ids (sort/group/hidden/colW are field names). `VIEW_BLOB_KEYS` describe is accurate (matches savedViews.js verbatim).
- **Label gates:** role check precedes everything; frozen-constant immutability enforced ("materialized catalog" refusal, tested); newId collision checked against the full dual-shape catalog; re-point happens in the SAME writeDoc tx (tested via get_task).
- **mark_notification_read:** self-scope only; toolError thrown inside writeDoc rolls the tx back and surfaces as a tool error (tested); legacy null member_id can never mutate (early refusal).
- **send_notification:** `by` forced (never read from args); `to` resolved to a live memberships row; self-notify refused; type hardcoded `'note'`; no email/webhook fan-out honesty stated in the description and confirmed absent.
- **Template instantiation:** `findVisibleProjectRef` gates the landing project (private-project refusal tested with a member-role key); no `position` arg (no dishonest surface); `due` validated by `DUE_RE`; writeDoc runs `normalizeTemplatesData` (the one validator — no second validator added, T-66-02 intact); key derivation is character-for-character the create_project algorithm (compare mcp.js:696-706 vs 1557-1572); landInstantiation `p.seq=200` semantics confirmed against src/core/templates.js:374-414.
- **Verbs pin:** the four notif/label tools contain no `logActivity` call (grep-verified); create_task_from_template/create_project_from_template land their activity rows via landInstantiation ('created'/'createdProject') — one entry each, tested.
- **Consistency:** all 10 entries follow the registry shape (description/schema/run, `write: true` where mutating); errors are `toolError` messages; generic dispatch path supplies audit `mcp.<name>` + `mcp.<name>.error`, `[write]` log marker, and the 60 req/min per-key rate limit.
- **Tests:** all six required security fixtures present and asserting (not happy-path-only); tools/list contains all 10 new names.
- **Constraints:** zero new deps; no `.skip`/`.only`; prettier clean; no UI/locale strings; suite green (53/53).

---

_Reviewed: 2026-11-30_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_

**Disposition**

| Finding | Severity | Verdict |
|---|---|---|
| WR-01 run_view describe advertises nonexistent `title` filter field | warning | should fix (one-line describe correction) |
| WR-02 project-template key derived from template name, not the `name` override | warning | should fix (derive from effective name + pin with test) |
| WR-03 update_label skips name-uniqueness check | warning | should fix (add collision guard) |
| IN-01 dead `i++` in nextKey closure | info | optional cleanup |
| IN-02 refresh keeps stale `project`, project not in dup match | info | document or align deliberately |
| IN-03 notification task/project ids unvalidated | info | optional hardening (server already filters hidden refs) |
| IN-04 labelsCatalog empty-table guard disagreement | info | align the two "unmigrated" guards |
| IN-05 color regex accepts 5/7-digit hex | info | tighten regex |

**Verdict: FINDINGS (0 blockers, 3 warnings)** — security-critical properties (id-space discipline, redaction, gates, self-scope, no cross-workspace writes, zero-activity) all hold and are test-pinned; the warnings are correctness/consistency gaps in the describe contract, key-derivation input, and a create/update invariant mismatch.
