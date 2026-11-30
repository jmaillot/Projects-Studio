---
phase: 127-mcp-rich-search
reviewed: 2026-11-30T00:00:00Z
depth: deep
files_reviewed: 3
files_reviewed_list:
  - mcp.js
  - test/mcp.test.mjs
  - test/pg-matrix.test.mjs
findings:
  critical: 0
  warning: 1
  info: 5
  total: 6
status: issues_found
---

# Phase 127: Code Review Report

**Reviewed:** 2026-11-30
**Depth:** deep
**Files Reviewed:** 3 (mcp.js, test/mcp.test.mjs, test/pg-matrix.test.mjs; docs diffed but out of code-review scope)
**Status:** issues_found

## Summary

Phase 127 adds `search_tasks_advanced` to the MCP registry: dual-engine FTS through the sole `db-adapter.searchTasks` seam, intersected with `visibleTasks(ctx, doc)`, six AND-composed cross-filters, limit last. The top threat T-127-01 (FTS carries no ACLs) is **correctly mitigated**:

- **Visibility gate verified end-to-end** (mcp.js:1324–1331): every FTS hit is reduced to `hit.task_id` only (`hits.map(h => h.task_id)` — pg's extra `project_id`/`folded` columns are discarded at the join), then mapped through `byId` built from `visibleTasks(ctx, doc)`. `visibleTasks` → `readableProjectIds` (mcp.js:370–379) is recomputed per call from the live doc; no module-level or session-level caching of `readableProjectIds` exists anywhere in the file (grepped: single construction site per call).
- **Join is on `task_id` ONLY** — the hit's `project_id` column is never read (mcp.js:1327); the live doc is the sole authority for project visibility. The adapter `ORDER BY rank/ts_rank, task_id` ordering survives `hits.map` (no re-sort; `matched.slice(0, limit)` truncates last, per D-127-2).
- **Pipeline order correct**: broad FTS at `FTS_MATCH_CAP=1000` → visibility intersection → filters (all predicates are `return false`-on-mismatch inside ONE `.filter()` over the candidate set — pure AND-intersection with the id set, never replacement) → `limit` last. No unfiltered fallback exists; an empty intersection or a fold-to-empty query (`searchTerms('a') → []` → `searchTasks` returns `[]` honestly) yields honest empty.
- **Both-empty refusal reads raw presence** (`a.query !== undefined` / key-presence across the six filter keys, mcp.js:1314–1316) — a `"a"` query stays distinguishable from both-empty (Trap 4), pinned by fixture.
- **Due filters**: `dueFrom`/`dueTo` are DUE_RE-validated at the schema layer and implement null-exclusion (`typeof t.due === 'string'` guard, mcp.js:1339–1340) — a task with no due date is excluded from any window. Implemented and tested; the user-facing statement gap is IN-02.
- **Labels AND**: `a.labels.every(lid => t.labels.includes(lid))` — all labels present, not any. **Project filter**: exact case-insensitive key match via `findVisibleProjectRef` (the recorded deviation; the plan's "prefix" wording was overstated — deviation logged in SUMMARY).
- **Filter refs resolve through existing guards** (`resolveAssignee`, `findVisibleProjectRef`) — a filter cannot probe invisible entities (T-127-03), unknown/invisible refs → `toolError`.
- **Dual-engine discipline**: no inline FTS SQL in mcp.js; the only engine seam is `db-adapter.searchTasks` (db-adapter.mjs:881–895, parameterized only, terms arrive pre-sanitized via `searchTerms`). The pg-matrix cell exercises `syncTaskFts` (inside `adapter.tx`, the funnel shape) + `searchTasks` on LIVE Postgres — accent round-trip, ts_rank-before-LIMIT, two-token implicit AND, cross-workspace isolation; gated by the file's pre-existing `maybe(POSTGRES_TEST_URL)` idiom (test/pg-matrix.test.mjs:37), not a new skip.
- **Constraint sweep (all pass)**: `search_tasks` run code **byte-identical** (verified with `git diff 5ccb59a0..HEAD -- mcp.js` — only the D-127-3-permitted description cross-reference changed); zero new deps (imports are `node:crypto` + local modules); no `.skip`/`.only`/`console.log`/TODO in mcp.test.mjs; `prettier --check` clean on all three files; no schema/index/migration diff (`*.sql`, `src/`, `server.js` untouched); `FTS_MATCH_CAP` passed explicitly so the adapter's default-30 trap is avoided; registry entry shape matches house style (mini-schema + `toolError` codes, validated by the shared `validateArgs` — unknown args, enum, arr maxLen/itemMax, re all enforced); envelope `{ query, filters, total, tasks }` per D-127-4 with filters echoed AS APPLIED (refs resolved to ids, pinned by fixtures).
- **Test quality**: the revoke-then-search fixture is genuinely adversarial — hand-derived D-50-5 oracle (anti-tautology), membership mutated by doc-patch MID-SESSION on the SAME session id (defeating any future caching regression), actor-relative cells (admin sees the hit, member-role honest empty, same index + same query), archived-invisibility cell. Honest-empty assertions use `{ total: 0, tasks: [] }` deep-equality, not presence checks.

One warning: the D-127-4 row-shape decision record contradicts the shipped code (below). No blockers.

## Critical Issues

*(none)*

## Warnings

### WR-01: D-127-4 row-shape decision contradicted by the implementation — deviation not logged

**File:** `mcp.js:1354` (and `127-01-SUMMARY.md:38`)

**Issue:** D-127-4 explicitly mandates light summary rows: *"Each result carries the list_tasks row shape … **not full taskOut**. Token economy on a 20-hit result."* The implementation returns **full `taskOut(ctx, t, doc)` rows** (`mcp.js:1354`), and the SUMMARY cites this as *"rows reuse `taskOut` verbatim (D-127-4)"* — a mis-citation: the decision says the opposite. TaskOut rows are the rich get_task shape (assigneeName, projectKey, subtasks counts, etc.), which on a 50-row default page is materially heavier than the token-economy row D-127-4 specified. The change itself is defensible — shape reuse beats a second row-shape to maintain, and the review-scope consistency item asks for taskOut reuse — but a recorded LOCKED-grade decision was silently inverted and the SUMMARY misattributes the result to the decision it overrides. Every other deviation in this phase was logged in "Deviations from Plan"; this one was not.

**Fix:** Log the deviation in `127-01-SUMMARY.md` ("D-127-4 light rows replaced by taskOut reuse — shape-consistency rationale"), and either update D-127-4 in CONTEXT.md to record the supersession or amend the SUMMARY sentence to stop citing D-127-4 as authority for the opposite of what it says.

## Info

### IN-01: Tool description overclaims rank ordering for the filters-only path

**File:** `mcp.js:1300`

**Issue:** The description states "Results are ranked by text-match rank (not last-updated)" unconditionally. With no query, the candidate pool is `vis` (doc task order) and no rank exists — the claim is false for `{ assignee: ... }`-style calls. An agent relying on the description may misinterpret ordering semantics.

**Fix:** Qualify in the description, e.g. "with a query, results are ranked by text-match rank; filters-only results follow document order."

### IN-02: Null-due exclusion implemented and tested but not stated in the tool description

**File:** `mcp.js:1339-1340`

**Issue:** The requested behavior is implemented exactly (a task with `due === null` is excluded from any `dueFrom`/`dueTo` window — `typeof t.due === 'string'` guard, Trap 7 comment, fixture pin), but the user-facing tool description does not say so. An agent windowing on due dates will not know undated tasks are silently excluded, and may misread an empty window as "no matching work" rather than "no *dated* matching work".

**Fix:** Add one sentence to the description: "tasks without a due date never match dueFrom/dueTo windows."

### IN-03: `FTS_MATCH_CAP` exported but referenced only inside mcp.js

**File:** `mcp.js:68`

**Issue:** `export const FTS_MATCH_CAP = 1000` has no external importer; the export exists to keep the plan's grep canary (`FTS_MATCH_CAP` ≥2) satisfiable. Harmless, but it widens the module surface for a documentation reason.

**Fix:** Optional — keep (documented in the comment) or drop `export` and adjust the canary.

### IN-04: pg-matrix cell leaks projection rows if an assertion fires mid-test

**File:** `test/pg-matrix.test.mjs:505-515`

**Issue:** The cleanup `delete from task_search_projection / fts_meta` sits inside the `try` body *after* the assertions. An assertion failure before the last delete leaves `ws-127-elodie` rows in the shared Postgres database. Self-healing (the cell's opening delete sweeps stale rows on the next run) and scoped to the opt-in env-gated matrix, so no flake risk — but a `finally`-placed cleanup would be strictly correct.

**Fix:** Move the two deletes into the `finally` block alongside `adapter.close()` (guarded, since they need a live connection).

### IN-05: Assignee filter enables member-existence probing via error oracle

**File:** `mcp.js:1319` (via `resolveAssignee`, mcp.js:394-404)

**Issue:** `resolveAssignee` returns a distinct `Unknown member "…"` error, so a caller can distinguish registered from unregistered emails/names through the filter. This is a pre-existing house pattern (identical behavior in create_task/update_task and the roster tools; the ref must already pass workspace-scoped key auth), so it is not new to this phase — recorded for completeness, not action.

**Fix:** None required in this phase; if the house ever hardens membership probing, `resolveAssignee` is the single site to change.

---

## Disposition

| # | Severity | File | Finding | Action |
|---|----------|------|---------|--------|
| WR-01 | warning | mcp.js / 127-01-SUMMARY.md | D-127-4 light-row decision inverted to taskOut; deviation unlogged, SUMMARY mis-cites D-127-4 | Log deviation; fix decision record |
| IN-01 | info | mcp.js:1300 | Description overclaims rank ordering on filters-only path | Qualify description |
| IN-02 | info | mcp.js:1339 | Null-due exclusion undocumented in tool description | One-sentence description addition |
| IN-03 | info | mcp.js:68 | FTS_MATCH_CAP exported without external consumer | Optional |
| IN-04 | info | test/pg-matrix.test.mjs | Mid-test assertion failure leaks projection rows | Move cleanup to finally |
| IN-05 | info | mcp.js:394 | Member-existence probing via assignee error oracle (pre-existing) | No action this phase |

**Verdict: FINDINGS (0 blockers, 1 warning, 5 info)** — the T-127-01 visibility gate, the D-127-2 pipeline order, the dual-engine seam discipline, and all constraint checks (byte-identical `search_tasks`, zero deps, no skips, prettier, no schema change) are verified correct; the single warning is a decision-record/bookkeeping defect, not a code defect.
