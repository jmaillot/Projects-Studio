---
phase: 185-mcp-residual-gates
reviewed: 2026-12-15T12:12:31Z
depth: deep
files_reviewed: 13
files_reviewed_list:
  - mcp.js
  - server.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/es.json
  - src/locales/de.json
  - src/locales/nl.json
  - test/mcp-residual-gates.test.mjs
  - docs/MCP.md
  - docs/wiki/en/mcp-connect-agent.md
  - docs/wiki/fr/mcp-connect-agent.md
  - docs/wiki/en/mcp-command-manual.md
  - docs/wiki/fr/mcp-command-manual.md
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 185: Code Review Report

**Reviewed:** 2026-12-15T12:12:31Z
**Depth:** deep
**Files Reviewed:** 13
**Status:** issues_found

## Summary

Reviewed the phase 185 diff (`217a01d7..b609b0a5`) over `mcp.js`, `server.js`, the five
locale catalogues, the new regression suite and the MCP documentation (canonical doc +
EN/FR wiki pairs). The three core gates land as intended:

- **MED-01** archived-workspace freeze sits in `authenticate()` after the 401
  existence/membership checks and before every verb, matches REST ordering, and the
  slimmed workspace select still covers every `ctx.ws.*` field read in `mcp.js`
  (`id`, `slug`, `name`, `color`, `archived`).
- **MED-02** filtering runs before the `limit` slice in `list_activity` and
  `list_notifications`, and `list_labels` now rides `visibleTasks`; the unknown-task-id
  control matches `redactDoc`.
- **MED-03** the per-key session cap is synchronous between count and `sessions.set`
  (no in-process race), returns a JSON-RPC body without `mcp-session-id`, and the
  per-account key cap is enforced after validation/membership guards with all five
  locales updated.

Verification run during review: `node --test test/mcp-residual-gates.test.mjs` → 11
tests, 11 pass, 0 fail; `npx eslint mcp.js server.js test/mcp-residual-gates.test.mjs`
→ exit 0; `test/error-codes.test.mjs`, `test/i18n-core-features.test.mjs`,
`test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs`,
`test/wiki-validation-134.test.mjs` → 84 pass, 0 fail.

The remaining issues are a parity/regression gap in the new row filter, a TOCTOU window
on the API-key cap, and a client toast path that swallows the new `tooManyKeys` refusal.

## Warnings

### WR-01: `visibleRow` treats archived and deleted projects as hidden, dropping history and drifting from `redactDoc` parity

**File:** `mcp.js:2633-2642`, `mcp.js:2678-2687` (and `mcp.js:1786`)
**Issue:** Both `list_notifications` and `list_activity` build `ok` from
`readableProjectIds(ctx, doc)`, which only admits projects where
`!p.archived && canReadProject(...)` (`mcp.js:625-632`). The two-term predicate then
drops any row with `r.project` not in `ok` or with a task whose project is not in `ok`.
Consequences:

1. **Archived-project rows vanish for every principal, including admins.** `redactDoc`
   (`server.js:2041-2066`) derives `hiddenProjects` from `hiddenFor`, which hides only
   private-hidden projects; archived projects stay in the REST document and their
   activity/notifications are visible in the browser. After this change, archiving a
   project silently removes its prior activity and notifications from the MCP tools
   (and `list_labels` at `mcp.js:1786`, via `visibleTasks`, also stops counting tasks
   of archived projects, whereas the previous loop counted them).
2. **Unknown/deleted `project` ids are dropped while unknown/deleted `task` ids are kept.**
   The task branch guards `if (pid != null && !ok.has(pid))`, so a deleted task id has no
   map entry and the row is kept (as the new control test pins). The project branch has
   no existence check: a row whose `project` references a deleted project is not in `ok`
   and is dropped, even though `redactDoc` keeps it (it is not in `hiddenProjects`).
   This asymmetry contradicts the stated "redactDoc parity" comment.

**Fix:** Mirror `redactDoc`'s hidden set instead of reusing the task-visibility set
(`readableProjectIds` is the right predicate for `list_tasks`/`get_task`, not for
activity rows), and extract it once so the two tools cannot drift:

```js
async function hiddenProjectFilter(ctx, doc) {
  const hidden = new Set();
  for (const p of projectsOf(doc)) {
    if (!(await canReadProject(ctx, p))) hidden.add(p.id);
  }
  const taskProject = new Map(tasksOf(doc).map(t => [t.id, t.project]));
  return r => {
    if (!r) return false;
    if (r.project != null && hidden.has(r.project)) return false;
    if (r.task != null) {
      const pid = taskProject.get(r.task);
      if (pid != null && hidden.has(pid)) return false;
    }
    return true;
  };
}
```

(If archived projects are intentionally hidden from MCP activity, add `p.archived` to
the `hidden` set explicitly, update the comment/docs, and still stop dropping unknown
project ids.)

### WR-02: TOCTOU window lets concurrent `POST /api/keys` requests exceed the 64-key cap

**File:** `server.js:9562-9566`
**Issue:** The cap is enforced as a separate `await db.get('select count(*) ...')`
followed by an `await db.run('insert into api_keys ...')`. The `await` boundaries yield
to the event loop (and on the Postgres backend are genuinely concurrent), so two
requests that both observe 63 live keys both proceed to insert, producing 65 keys — and
a burst can overshoot further. The cap is therefore advisory rather than enforced.

**Fix:** Make the count-and-insert atomic. Either serialize the check+insert through
`db.tx` with a lock on the owning user row (Postgres: `select id from users where id = ?
for update` inside the transaction; SQLite: wrap both statements in the same
transaction / run them in a synchronous block), or keep an in-process per-user mutex
around the check+insert in addition to the transaction. At minimum document the race if
it is accepted.

### WR-03: New `409 tooManyKeys` refusal renders an empty toast — `toast(tErr(res))` passes the result object where a code string is expected

**File:** `src/actions/actions.js:2797` (new refusal produced at `server.js:9563`; helper at `src/core/i18n.js:248-251`, response shape at `src/core/api.js:103`)
**Issue:** `apiKeyCreate` handles failure with `toast(tErr(res))`. `tErr(code, params,
raw)` builds the key `err.${code}`; here `code` is the whole `{ ok, status, data, error }`
result object, so the lookup key is `err.[object Object]`, `has()` is false, and `tErr`
returns `raw` — which is `undefined`. `toast` then renders an empty bubble
(`escHtml(undefined)` → `''`). Note the result already carries the correctly translated
message in `res.error` (`api.js:103` calls `tErr(data.code, data, data?.error)`), so the
newly added `err.tooManyKeys` strings in all five locales are never displayed when the
65th key creation is refused (same defect hits the other key-route errors through this
path). The other key handlers at lines 2832 and 2845 share the pattern.

**Fix:**

```js
// actions.js:2797 (and 2832, 2845)
if (!res.ok) {
  toast(res.error || t('err.serverUnreachable'), { kind: 'err' });
  render();
  return;
}
```

or, if re-resolving the code is preferred,
`toast(tErr(res.data?.code, res.data, res.error || t('err.serverUnreachable')), { kind: 'err' })`.

## Info

### IN-01: `err.tooManyKeys` strings hardcode "64" instead of tracking `API_KEY_MAX_PER_USER`

**File:** `src/locales/en.json:1874` (plus `fr`/`es`/`de`/`nl`)
**Issue:** The server interpolates the constant into its English fallback
(`At most ${API_KEY_MAX_PER_USER} active API keys per account`), but the five catalogues
embed a literal `64`. Changing `API_KEY_MAX_PER_USER` would update the API response
message while the localized UI copy (once WR-03 is fixed) and documentation keep saying
64; no test checks the number against the constant.

**Fix:** Use an interpolation placeholder (`"err.tooManyKeys": "At most {max} active API
keys per account"`) and either pass `{ max: API_KEY_MAX_PER_USER }` in the response
params or accept a static copy with a comment/test pinning it to the constant.

### IN-02: Browser-route `409 tooManyKeys` is listed inside the MCP endpoint error table

**File:** `docs/MCP.md:1335`; `docs/wiki/en/mcp-command-manual.md:1205`; `docs/wiki/fr/mcp-command-manual.md:1227`
**Issue:** §6 is headed "HTTP errors (before any protocol work)" and documents the
`POST/DELETE/GET /mcp` contract. Inserting the REST key-creation code `tooManyKeys` there
(in all three manuals) can read as if `POST /mcp` returns 409. The `(browser route)`
annotation mitigates it, but the table is the wrong home for a non-MCP status.

**Fix:** Remove the 409 row from the MCP error table and rely on the existing key-limit
paragraph in §1 / the §7 "Keys" note (both already mention `409 tooManyKeys`), or add a
short separate "Browser key routes" sub-table below the main one.

---

_Reviewed: 2026-12-15T12:12:31Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
