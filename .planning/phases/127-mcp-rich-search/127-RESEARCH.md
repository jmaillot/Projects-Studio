# Phase 127: MCP Rich Search — Research

**Researched:** 2026-11-30
**Domain:** MCP tool implementation over the existing dual-engine FTS seam (SQLite FTS5 / Postgres `task_search_projection`)
**Confidence:** HIGH (all coordinates below read from source this session — no `[ASSUMED]` claims in the coordinates section)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-127-1** — `search_tasks_advanced` carries OPTIONAL `query` (FTS terms) plus OPTIONAL cross-filters (`status`, `assignee`, `labels`, `dueFrom`, `dueTo`, `project` — exact arg names at planner discretion). Empty query + empty filters = `toolError`. Query + filters COMPOSE (intersection).
- **D-127-2** — Pipeline: broad FTS (HIGH cap ~1000, NOT the adapter default 30) → in-JS filters over `visibleTasks(ctx, doc)` intersected with FTS id set → `limit` LAST. Empty intersection = honest empty. `readableProjectIds` re-check per result row, per call, never cached.
- **D-127-3** — `search_tasks` stays untouched; coexistence, not replacement. Description may note the advanced tool exists; no behavior change.
- **D-127-4** — Result rows = list_tasks row shape (taskOut); envelope `{ query, filters, total, tasks }`; query echoed as given, filters echoed as applied. No per-hit match metadata.

### Non-goals (binding)
- NO `task_fts` column extension, NO new SQL index, NO migration touching the shadow index. `searchTasks` consumed as-is with raised limit.
- Visibility parity not renegotiable (revoke-then-search fixture mandatory, SRCH-02 / SC-2).
- No filter-clobber fallback; no fuzzy/semantic search; search_tasks not deprecated/aliased.

### Deferred Ideas
*(none)*
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SRCH-01 | Rich tool combines FTS5 match with in-JS doc filters; no `task_fts` column extension; works on both engines through db-adapter | `searchTasks(wsId, terms, limit)` (db-adapter.mjs:881-894) is the existing dual-engine seam — consumed with raised cap; `searchTerms` (search-terms.mjs:41-45) is the sanctioned fold/sanitize path |
| SRCH-02 | `readableProjectIds` re-check on every result row; revoke-then-search returns nothing | `visibleTasks(ctx, doc)` (mcp.js:359-362) already filters `!t.archived && ok.has(t.project)`; intersection pattern mirrors server.js:12423-12435 precedent |
| SRCH-03 | Filters compose; empty results honest | Pipeline order in D-127-2; adapter returns `[]` for empty terms (db-adapter.mjs:882) — no fallback path exists to misuse |
</phase_requirements>

## 1. Dual-engine `searchTasks` contract [VERIFIED: db-adapter.mjs:875-894]

```js
export async function searchTasks(wsId, terms, limit = 30) {
  if (!Array.isArray(terms) || !terms.length) return [];
  if (backendKind === 'pg') {
    const tsq = terms.map(t => `${t}:*`).join(' & ');
    return all(
      `select task_id, project_id, folded from task_search_projection
       where workspace_id = ? and projection @@ to_tsquery('simple', ?)
       order by ts_rank(projection, to_tsquery('simple', ?)) desc, task_id limit ?`,
      [wsId, tsq, tsq, limit],
    );
  }
  const match = terms.map(t => `${t}*`).join(' ');
  return all('select task_id, project_id from task_fts where task_fts match ? and ws_id = ? order by rank, task_id limit ?', [match, wsId, limit]);
}
```

**Where folding happens — fold-AT-WRITE, both engines** [VERIFIED: db-adapter.mjs:826-847, `syncTaskFts` insert]:
- SQLite: index stores `foldedTitle` / `foldedBody` (`foldForSearch(t.title).text`, `foldForSearch(stripTags(t.desc)).text + foldedSubtaskSuffix(t)` into `task_fts` title/body).
- Postgres: the projection stores BOTH a `folded` text column AND `projection = to_tsvector('simple', folded)` — the tsvector is built from already-folded text (upsert at :834-840). So the accent-folding is upstream of BOTH engines at write time; the query side is already-folded `[a-z0-9]+` tokens.

**What the tool must pass as `terms`:** PRE-FOLDED, pre-sanitized `[a-z0-9]+` tokens ≥2 chars — the output of `searchTerms(query)` from `search-terms.mjs` [VERIFIED: search-terms.mjs:41-45]. The adapter's docstring states "Terms arrive ALREADY SANITIZED (searchTerms output)" and it is "the only site that builds the match expression" (implicit AND: `tok* tok2*` on SQLite, `tok:* & tok2:*` on pg). **Never pass raw user input.** Do NOT re-implement the fold inline — `search-terms.mjs` is the canonical module (fold-at-write and query path both pinned by `test/search-terms-drift.test.mjs`).

**The cap is a plain parameter:** yes — `limit = 30` default, threaded into the SQL `limit ?` clause on both branches. Rank ordering is `order by rank, task_id` / `order by ts_rank(...) desc, task_id` applied BEFORE `limit` on both engines, so a raised cap (FTS_MATCH_CAP = 1000) returns the top-1000 in rank order; the ordering survives. The over-fetch precedent is server.js:12423 (`searchTasks(ctx.ws.id, terms, 60)` — "pre-filter over-fetch, Pitfall 5").

**Return columns:**
- SQLite branch: `task_id, project_id` [VERIFIED: db-adapter.mjs:893]
- Postgres branch: `task_id, project_id, folded` [VERIFIED: db-adapter.mjs:886]

→ Both share `task_id`; **join on `hit.task_id` ↔ `t.id` is engine-agnostic** (ignore `project_id`/`folded` — the visibility gate re-derives project from the live doc, which is the SRCH-02-correct source of truth anyway).

## 2. Visibility gate [VERIFIED: mcp.js:359-362]

```js
async function visibleTasks(ctx, doc) {
  const ok = await readableProjectIds(ctx, doc);
  return tasksOf(doc).filter(t => !t.archived && ok.has(t.project));
}
```

Signature `(ctx, doc)`; filters private projects (via `readableProjectIds`) AND archived tasks. Task rows key on `t.id` — matches the adapter's `task_id` column exactly. Precedent for the full pipeline: server.js:12417-12435 (route `/api/workspaces/:slug/search`) — FTS over-fetch → Map lookup by `hit.task_id` → `memberCanReadProject` re-check per hit → cap. The advanced tool is the MCP mirror with filters inserted between the re-check and the limit.

## 3. Filter schema ground [VERIFIED: mcp.js]

| Filter | Ground truth | Coordinate |
|--------|-------------|-----------|
| `status` | `export const MCP_STATUSES = ['backlog', 'todo', 'progress', 'review', 'done']` — quote verbatim; schema `{ t: 'enum', values: MCP_STATUSES }` | mcp.js:57; enum precedent :1210, :1637 |
| `assignee` | **single member id** on task rows (`t.assignee`, compared with `===` in list_tasks :1225). Resolve via `resolveAssignee(ctx, ref)` (accepts member id, email, or folded name) | mcp.js:383-395, taskOut :502 |
| `labels` | `t.labels` is an **array of label ids** (`Array.isArray(t.labels) ? t.labels : []`) — filter = set intersection (`t.labels.includes(labelId)`), multiple labels = AND | taskOut :507 |
| `dueFrom`/`dueTo` | `t.due` is a `YYYY-MM-DD` string (`DUE_RE = /^\d{4}-\d{2}-\d{2}$/`, mcp.js:132). Tasks without `due` fail a range filter. String compare works for the range (ISO order = lexical order); validate args against `DUE_RE` | mcp.js:132, :677-678, schema precedent `{ t: 's', re: DUE_RE }` |
| `project` | Resolve with `findVisibleProjectRef(ctx, ref, doc)` (id OR case-insensitive key prefix; throws `toolError` if not visible) then filter `t.project === p.id`. Precedent: list_tasks :1217-1223 | mcp.js:374-378 |

## 4. Row shape to mirror [VERIFIED: mcp.js:494-512]

`taskOut(ctx, t, doc)` is the exact list_tasks row shape: `{ id, key, title, status, project, projectKey, assignee, assigneeName, priority, due, recur, labels, subtasksTotal, subtasksDone, updated }`. `list_tasks` returns `{ total, tasks }` (mcp.js:1230); `search_tasks` returns `{ query, total, tasks }` (mcp.js:1267). The advanced tool returns the D-127-4 envelope `{ query, filters, total, tasks }` where `tasks = rows.map(t => taskOut(ctx, t, doc))` — reuse `taskOut`, do not hand-build a second shape.

**tools/list deepEqual assertion:** `test/mcp.test.mjs:156-217` — the sorted-name array gets ONE new entry `'search_tasks_advanced'` (between `search_tasks` at :205 and `send_notification` at :206 in sort order).

**Registry insertion point:** mcp.js TOOLS registry, immediately after the `search_tasks` entry (entry ends mcp.js:1269). `searchTasks` and `searchTerms` must be added to the mcp.js imports (mcp.js:30 imports only `syncTaskFts` from db-adapter today).

## 5. Test fixtures

**test/mcp.test.mjs** [VERIFIED: :93-108]: boots an EMPTY workspace (`SEED_DATA=false`), then doc-patches ONE public project `p1` (`key: 'TEST'`) via `withDb(server.dbPath, ...)`. Tasks are created through the `create_task` MCP tool round-trip (or doc-patch, same pattern). Private-project fixtures live in `test/helpers/visibility-fixture.mjs` (Phase 49/50/53 matrix: `p_hidden`/`p_membershare`/`p_teamshare` cells, actors `m_admin`/`m_plain`/`m_teamrevoked`/…, with an independent hand-derived visibility oracle) — the revoke-then-search fixture should reuse this or mirror its doc-patch pattern; the oracle is anti-tautology by contract (never read production visibility code for expectations).

**Accent fixture** [VERIFIED: test/search-fts.test.mjs:34-58]: task `t1` titled `Élodie fiche carte`, desc `Livraison rapide`; `searchTerms('Élodie')` → finds t1 (fold both at write and at query). Reuse this exact class for the MCP-level compose test.

**Engine coverage in tests — honest scope:** [VERIFIED: test/search-fts.test.mjs:28-31, test/pg-matrix.test.mjs:31-32] The adapter FTS suite runs SQLite-only on temp dbs (`adapter.connectDb({ dbPath })` + `assert.equal(adapter.backendKind, 'sqlite')`). A Postgres matrix file exists (`test/pg-matrix.test.mjs`, `const maybe = url ? test : test.skip` gated on `POSTGRES_TEST_URL`) but currently does NOT exercise `searchTasks` at all. So: **MCP-tool tests are SQLite-only by the existing convention; a POSTGRES_TEST_URL-gated adapter-level `searchTasks` accent test (pg-matrix style, `maybe()` wrapped) is the pattern to extend if the planner wants both-engine coverage.** Env-gated skips (MinIO/FTP/PG) are the established honest-scope pattern — a skip without PG is expected, exit 0.

## 6. The fold helper — do NOT duplicate

`search_tasks` carries an inline fold (mcp.js:1258-1262) and two more inline folds exist in `resolveAssignee`/`resolveMembership` (mcp.js:387-392, :402-406) — pre-existing duplication, out of scope to refactor. For the NEW tool the correct move is **import `searchTerms` from `search-terms.mjs`** (zero-dependency, explicitly written so "server.js and db-adapter" consumers could import it; mcp.js has no such import restriction since it already imports `src/core/*`). `searchTerms` gives D-13 operator safety + D-15 min-length for free; a fourth inline `fold` copy would violate the D-126-5 hand-rolled discipline without the drift-pin protection `search-terms.mjs` already has.

## Trap list

1. **Engine-agnostic id join:** join `hit.task_id` ↔ `t.id` only. The pg branch returns an extra `folded` column and SQLite doesn't — destructuring `project_id` from the hit to filter would fork behavior and, worse, bypass the live-doc visibility source (SRCH-02). Take ids, discard the rest.
2. **Terms folding per engine:** both engines index FOLDED text; the adapter expects pre-sanitized tokens and is the ONLY site building match syntax. Raw input into `searchTerms` → tokens → adapter. Never `searchTasks(wsId, query.split(' '))` — an un-folded token like `Élodie` fails to match, and a token containing `*`/`:` would be a match-syntax injection.
3. **Cap must not break rank ordering:** it doesn't — ORDER BY precedes LIMIT on both branches [VERIFIED: db-adapter.mjs:888, :893]. The trap is the opposite: a SMALL cap (or forgetting to pass limit, silently getting 30) creates rank-truncation false negatives when filters would have removed earlier hits (D-127-2 rationale; server.js Phase 58 REVIEW documented exactly this as Pitfall 5). Pass FTS_MATCH_CAP=1000 explicitly.
4. **Empty-terms FTS match behavior:** `task_fts match ''` is never reached — the adapter guards `if (!Array.isArray(terms) || !terms.length) return []` (db-adapter.mjs:882) and the pg branch likewise never sees an empty term list (it would build `''` into to_tsquery — but the guard fires first). So: query present but folding to <2 chars (D-15) → `[]` → honest empty intersection. Two consequences: (a) `searchTasks` returning `[]` is NOT an error — don't throw on it; (b) the D-127-1 both-empty `toolError` check must test the RAW args (query string and filter keys present), NOT `searchTerms(query).length` — otherwise `query: "a"` (folds to []) and no filters would be indistinguishable from both-empty.
5. **Intersection, not replacement:** filters apply to `visibleTasks(ctx, doc)` rows whose `t.id` is in the FTS id set. Set-membership precheck (`idSet.has(t.id)`) BEFORE per-filter predicates; `limit` slice LAST, after sort. D-127-2 fixes the order; don't reuse list_tasks' sort-then-slice as-is without inserting the id-set gate first.
6. **`readableProjectIds` freshness:** it must be called per tool invocation through `visibleTasks` (which does exactly that) — never hoist/cache across calls (SRCH-02, mid-session revocation).
7. **Due-range semantics:** tasks with `due === null` must be excluded from any `dueFrom`/`dueTo` window (a null date is not "in range"); validate `dueFrom`/`dueTo` against `DUE_RE` or `toolError`.
8. **Envelope echoes:** `query` echoed as GIVEN (raw, like search_tasks :1267), `filters` echoed as APPLIED — e.g. assignee echoed as resolved member id, project echoed as resolved id (or echo the ref; planner picks, but be consistent and document in the description).

## Suggested task breakdown (single plan)

1. **Tracer — query-only end-to-end:** import `searchTasks` + `searchTerms` in mcp.js; add `search_tasks_advanced` to TOOLS (after search_tasks :1269) with `query` + `limit` only: FTS at FTS_MATCH_CAP → intersect `visibleTasks(ctx, doc)` by `t.id` → sort by adapter rank order (preserve the FTS hit order — don't re-sort by `updated` like list_tasks does, rank IS the ordering) → limit → `{ query, filters: {}, total, tasks }` via `taskOut`. Both-empty `toolError`. Tests: tools/list name added (test/mcp.test.mjs:160 array); Élodie accent round-trip through the real server; empty-terms-short-query honesty; both-empty refusal.
2. **Filters:** add `status`/`assignee`/`labels`/`dueFrom`/`dueTo`/`project` to the schema with the §3 ground; compose as intersection; tests: compose-stack (query + two filters), filter-clobber empty-intersection fixture, project key-prefix resolution, due-range null-exclusion.
3. **Honesty + visibility fixtures:** revoke-then-search regression (SRCH-02) using the visibility-fixture pattern or an inline private-project doc-patch; archived-task invisibility; per-row re-check after membership change mid-session. Optionally the POSTGRES_TEST_URL-gated adapter accent test in pg-matrix style.

## Sources

- [VERIFIED: db-adapter.mjs:875-894, 826-847] — searchTasks contract, syncTaskFts fold-at-write
- [VERIFIED: search-terms.mjs:1-45] — searchTerms/foldForSearch, D-13/D-15 discipline
- [VERIFIED: mcp.js:57, 132, 359-362, 374-395, 494-512, 1206-1269] — statuses, DUE_RE, visibleTasks, project/assignee resolution, taskOut, list_tasks/search_tasks
- [VERIFIED: server.js:12410-12439] — the HTTP search pipeline precedent (over-fetch, per-hit re-check)
- [VERIFIED: test/mcp.test.mjs:93-108, 156-217; test/search-fts.test.mjs:1-70; test/helpers/visibility-fixture.mjs:1-60; test/pg-matrix.test.mjs:31-32] — fixtures and engine-gating conventions

## Metadata

**Confidence breakdown:** all coordinates HIGH (read from source this session). Engine coverage question resolved from test conventions, not speculation.
**Research date:** 2026-11-30
