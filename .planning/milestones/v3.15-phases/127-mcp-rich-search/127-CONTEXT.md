# Phase 127 CONTEXT — MCP Rich Search

**Phase:** 127 — MCP Rich Search (v3.15 MCP v2)
**Discussed:** 2026-11-30
**Response language:** en

## Decisions (binding)

**D-127-1 — Tool shape: optional FTS query; both-empty refused.** `search_tasks_advanced` carries an OPTIONAL `query` (FTS terms string) plus OPTIONAL cross-filters (`status`, `assignee`, `labels`, `dueFrom`, `dueTo`, `project` — exact arg names at planner discretion within the hand-rolled mini-schema). Empty query + empty filters = `toolError` ("nothing to search — pass a query or at least one filter") — SRCH-03's honesty starts at the signature. Query present + filters present = they COMPOSE (intersection, never replacement).

**D-127-2 — Pipeline order: broad FTS → in-JS filters → limit LAST.** The FTS match runs through db-adapter's dual-engine `searchTasks` (SQLite FTS5 / Postgres `task_search_projection` — both already exist, SRCH-01's cross-engine work is mostly routing) with a HIGH cap (~1000, NOT the adapter's default tight 30) producing an id pre-selection; the in-JS filters apply over `visibleTasks(ctx, doc)` intersected with that id set; the `limit` truncation happens LAST, on the filtered set. Rationale: rank-order truncation BEFORE filtering creates false negatives (a task matching both query and filters but ranked below a tight cap would silently vanish). Empty intersection → honest empty result set (no unfiltered fallback, ever — SRCH-03). `readableProjectIds` re-check applies per result row after everything (SRCH-02), per-call, never cached.

**D-127-3 — search_tasks stays. Coexistence, not replacement.** The existing substring in-JS `search_tasks` remains untouched — zero breaking change for existing agents, additive discipline per ROADMAP ("`search_tasks_advanced` or equivalent"). Its description may note the advanced tool exists for expressive queries; no behavior change.

**D-127-4 — Result shape: light summary rows (list_tasks shape), not full taskOut.** Each result carries the list_tasks row shape (id/key/title/status/assignee/labels/project + open counts as in list_tasks) — enough for the agent to decide which hits deserve a `get_task`. Token economy on a 20-hit result. No per-hit match metadata beyond the row (keep the envelope: `{ query, filters, total, tasks }` — query echoed as given, filters echoed as applied). **Clarification (added post-review, WR-01 resolution):** "light" = the `taskOut(ctx, t, doc)` projection (mcp.js:494) — which IS the list_tasks row shape — NOT the `get_task` extension (`{...taskOut, description, start, estimate, dependencies, subtasks, commentCount}`, mcp.js get_task run). Returning `taskOut` rows verbatim satisfies this decision; no further trimming is required.

## Non-goals (anti-goals stated up front)

- NO `task_fts` column extension, NO new SQL index, NO migration touching the shadow index (dual-engine rebuild rule — the adapter's `searchTasks` is consumed as-is with a raised limit argument).
- The visibility parity is NOT renegotiable here: private projects invisible even when FTS matches, mid-session revocation covered by the revoke-then-search fixture (SRCH-02, ROADMAP SC-2) — locked by the success criteria, not a gray area.
- No filter-clobber fallback: an empty intersection is empty (SRCH-03, locked).
- No fuzzy/semantic search, no query-syntax DSL beyond the adapter's existing accent-folded term matching.
- search_tasks is not deprecated, redirected, or aliased (D-127-3).

## Inputs for downstream

- **Researcher:** the exact dual-engine contract of `searchTasks` (db-adapter.mjs:881-896 — SQLite branch returns `task_id, project_id` from `task_fts match`, Postgres branch uses `task_search_projection @@ to_tsquery` with ts_rank ordering; terms are accent-folded upstream — verify where folding happens for each engine), the `visibleTasks(ctx, doc)` visibility gate (mcp.js:296-303 area), the list_tasks row shape to mirror, and how the existing `search_tasks` folds terms (mcp.js:1253-1268 — the fold helper lives inline there; decide reuse vs extraction for the advanced tool's query folding).
- **Planner:** the pipeline as ONE tool entry in the TOOLS registry (mcp.js insertion after search_tasks, house analog), the filter schema (enum status via MCP_STATUSES, assignee by member id, labels array, due range re DUE_RE, project via findVisibleProjectRef-style resolution), the cap constant (name it: FTS_MATCH_CAP = 1000), fixtures (revoke-then-search regression, filter-clobber empty-intersection, Élodie accent-fold both engines where the test env allows, compose-stack test), and the tools/list assertion extension (1 new name, same commit).
- **Open for plan-phase verification loop:** none — all gray areas decided.

## Deferred Ideas

*(none raised)*
