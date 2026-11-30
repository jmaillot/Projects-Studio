---
phase: 127-mcp-rich-search
verified: 2026-11-30T00:00:00Z
status: passed
score: 5/5 must-haves verified
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: null
  previous_score: null
  gaps_closed: []
  gaps_remaining: []
  regressions: []
behavior_unverified_items: []
covered_files:
  - ".planning/phases/127-mcp-rich-search/127-01-PLAN.md"
  - ".planning/phases/127-mcp-rich-search/127-01-SUMMARY.md"
  - "mcp.js"
  - "test/mcp.test.mjs"
  - "test/pg-matrix.test.mjs"
covered_digest: "v2:sha256:279b4fd026c937ba64ed11e81b2859e3aaf86964a505967531687d0d8fa1ee62"
human_verification:
  - test: "Run the Postgres leg of SC-1 with a live Postgres: POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres node --test test/pg-matrix.test.mjs"
    expected: "The cell 'pg matrix: searchTasks accent round-trip + rank-before-limit on the pg branch (127-01 SC-1)' passes — accent-folded Élodie matching via syncTaskFts + searchTasks, rank-before-limit, two-token AND, no cross-workspace bleed."
    why_human: "POSTGRES_TEST_URL is unset in this environment; the maybe()-gated cell skipped (sanctioned pre-existing env-gated skip discipline, +1 of the 32 skips). The SQLite leg of SC-1 passed; the pg branch of the dual-engine seam was present and wired but not behaviorally exercised here."
---

# Phase 127: mcp-rich-search Verification Report

**Phase Goal:** agents stop page-scraping through list_activity and substring-only search_tasks — one expressive query combining FTS match with cross-filters, honest answers: private projects invisible no matter what FTS matched, empty intersection reported as empty. Anti-constraints: NO task_fts column extension, search reads through db-adapter (SQLite AND Postgres).
**Verified:** 2026-11-30
**Status:** passed (5/5 must-haves; the env-gated pg leg human-verified on live Postgres — 11/11 pass)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | search_tasks_advanced accepts optional query + optional filter set; neither → toolError (D-127-1, SRCH-03) | ✓ VERIFIED | mcp.js:1298-1340 run body reads RAW args (`a.query !== undefined` + six filter keys) BEFORE folding; fixture `127-01: …both-empty refusal` asserts `nothing to search — pass a query or at least one filter` — passed in this run's mcp.test.mjs execution (56/56). Short-query honesty (`query:'a'` → honest empty) also asserted and passed. |
| 2 | Accent-folded query matches through the real MCP server round-trip (SC-1) | ✓ VERIFIED | Fixture creates `Élodie fiche carte` via create_task (fold-at-write), queries `Élodie` via search_tasks_advanced — assert passed. Pipeline: `searchTasks(ctx.ws.id, searchTerms(a.query), FTS_MATCH_CAP)` (mcp.js:1324) — db-adapter seam, FTS_MATCH_CAP=1000 exported at mcp.js:68, no inline FTS SQL in mcp.js (only comments + syncTaskFts tx mention). |
| 3 | Private-project task never surfaces even when FTS matches, incl. mid-session revocation (SC-2, SRCH-02) | ✓ VERIFIED | Task 3 fixture: private project `p_advsearch` doc-patched mid-session on the SAME session id — invisible to member → visible after grant → invisible after revoke → invisible after archive; actor-relative (admin sees it, member doesn't). Anti-tautology: expectations hand-derived from D-50-5 predicate, not production code. All assertions passed in this run. |
| 4 | Filters compose as intersection with the FTS id set AND each other; empty intersection honest-empty, never unfiltered fallback (SC-3, SRCH-03) | ✓ VERIFIED | mcp.js run body: `idSet.has(t.id)` membership first (Trap 5 comment), per-filter predicates as AND, `matched.slice(0, limit)` LAST, no fallback path exists. Fixtures: compose-stack (query × status × labels → exactly [targetId]), filter-clobber with live FTS candidates (query `advsearch` + status `backlog` → total 0). Passed. |
| 5 | Pipeline order: broad FTS (cap 1000) → in-JS filters over visibleTasks → limit LAST (D-127-2) | ✓ VERIFIED | Code order verified by read (mcp.js:1298-1402): hits → idSet → `visibleTasks(ctx, doc)` re-derived per call → candidates → filter predicates → slice → taskOut rows. No re-sort by updated (comment pins rank order). |

**Score:** 5/5 truths verified (0 present-behavior-unverified in production code paths; the pg leg of the dual-engine seam is the env-gated human item above)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `mcp.js` search_tasks_advanced registry entry | After search_tasks, full mini-schema | ✓ VERIFIED | mcp.js:1298, inserted immediately after search_tasks (ends :1281); schema carries query/limit/status(enum MCP_STATUSES)/assignee/labels/dueFrom/dueTo(re DUE_RE)/project. |
| `mcp.js` imports | searchTasks from db-adapter, searchTerms from search-terms | ✓ VERIFIED | mcp.js:30 `import { searchTasks, syncTaskFts } from './db-adapter.mjs'`; mcp.js:35 `import { searchTerms } from './search-terms.mjs'` — no 4th inline fold helper written. |
| `test/mcp.test.mjs` fixtures | tools/list +1, compose, clobber, revoke-then-search, accent, both-empty | ✓ VERIFIED | Line 206 lists `search_tasks_advanced` in the sorted tools/list array; all 127-01 fixtures present (lines 2000-2258) and passing. No `.skip`/`.only` in the file. |
| `test/pg-matrix.test.mjs` Élodie cell | maybe(POSTGRES_TEST_URL)-gated, syncTaskFts + searchTasks | ✓ VERIFIED (cell present; behavior env-gated) | Line 489, uses the file's existing `maybe()` pattern (line 36 `const url = process.env.POSTGRES_TEST_URL`); skipped in this run — env unset, honest observation. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| mcp.js | db-adapter.mjs | `searchTasks(wsId, terms, FTS_MATCH_CAP)` | WIRED | Explicit cap passed — no silent 30 default; both engines route through the seam. |
| mcp.js | search-terms.mjs | `searchTerms(a.query)` at query boundary | WIRED | Only folded tokens reach the adapter — no raw input (T-127-02). |
| mcp.js (hits) | visibleTasks(ctx, doc) | `hit.task_id` ↔ `t.id` join via byId Map | WIRED | Engine-agnostic: only `task_id` taken from hits; project_id/folded discarded; visibility re-derived per call. |
| result rows | taskOut(ctx, t, doc) | `tasks: rows.map(t => taskOut(...))` | WIRED | taskOut (mcp.js:494) IS the list_tasks row shape — D-127-4 compliant; fixture asserts `subtasksTotal`/`assigneeName` present and no get_task extension fields. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| search_tasks_advanced results | hits | adapter `searchTasks` (SQLite FTS5 / pg task_search_projection) | Yes | ✓ FLOWING |
| Result rows | vis | `visibleTasks(ctx, doc)` from live workspace doc per call | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| MCP fixtures (all 5 truths) | `node --test test/mcp.test.mjs --test-concurrency=2` | 56 pass / 0 fail / 0 skip | ✓ PASS |
| Fold drift + accent class | `node --test test/search-terms-drift.test.mjs test/search-fts.test.mjs` | 20 pass / 0 fail | ✓ PASS |
| Prettier | `npx prettier --check .` | exit 0, all clean | ✓ PASS |
| Full suite | `npm test` | 2844 tests, 2812 pass, 0 fail, 32 skipped, exit 0 (~277 s) | ✓ PASS |
| pg Élodie cell | `node --test test/pg-matrix.test.mjs` (POSTGRES_TEST_URL unset) | cell skipped via maybe() gating | ? SKIP → human item |

### Probe Execution

No phase-declared probe scripts; behavioral coverage via the fixtures above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| SRCH-01 | 127-01 | Rich search tool combines FTS match with in-JS doc filters, no task_fts column extension | ✓ SATISFIED | search_tasks_advanced implemented; git diff 5ccb59a0..HEAD shows no schema/index/migration change; anti-goal "NO task_fts column extension" upheld (non-goals in 127-CONTEXT.md). |
| SRCH-02 | 127-01 | readableProjectIds re-check per result row; private hits never surface incl. mid-session membership changes | ✓ SATISFIED | visibleTasks(ctx, doc) re-derived per call (mcp.js:1335); revoke-then-search fixture passes both directions. |
| SRCH-03 | 127-01 | Filters compose; empty results honest, no fallback | ✓ SATISFIED | AND-composition code + compose-stack/filter-clobber fixtures; no fallback path in run body. |

No orphaned requirements: REQUIREMENTS.md maps SRCH-01..03 to this phase; all three claimed by 127-01-PLAN.md frontmatter.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None found | — | No TBD/FIXME/XXX/TODO markers, no stub returns, no placeholder data in the phase-diff files. |

### Standing Constraints

| Constraint | Result |
| ---------- | ------ |
| search_tasks run body byte-untouched (D-127-3) | ✓ `git diff 5ccb59a0..HEAD -- mcp.js` removed-lines = only the import line + the description cross-reference (permitted); run body identical |
| package.json untouched (zero deps) | ✓ git diff empty |
| src/locales/ untouched | ✓ git diff empty |
| No .skip/.only added in test/mcp.test.mjs | ✓ grep clean |
| Registry total 56 tools | ✓ grep count = 56 |
| Prettier exit 0 | ✓ |
| WR-01 resolution (row shape) | ✓ Clarification in 127-CONTEXT.md D-127-4 reads correctly: taskOut (mcp.js:494) IS the list_tasks row shape (id/key/title/status/project/projectKey/assignee/assigneeName/priority/due/recur/labels/subtasksTotal/subtasksDone/updated); get_task (mcp.js:~1253) is the heavy extension. search_tasks_advanced returns taskOut verbatim — no description/start/estimate/dependencies/subtasks-detail. Compliant. |

### Human Verification Required

~~See frontmatter `human_verification`: the single Postgres-leg SC-1 cell (env-gated skip, POSTGRES_TEST_URL unset).~~

**RESOLVED 2026-11-30 (human verification performed):** disposable Postgres 16 container on 127.0.0.1:5433, `POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres node --test test/pg-matrix.test.mjs` → **11/11 pass, 0 fail, 0 skipped** — the Élodie accent + rank-before-limit cell passes on live Postgres. SC-1 is now observed on BOTH engines. Container removed after the run. Status upgraded to **passed**.

### Gaps Summary

None. All five must-have truths verified in code AND by passing behavioral fixtures; all standing constraints green; registry integrity intact; WR-01 correctly resolved as a reviewer misread with the CONTEXT clarification reading accurately. The only outstanding item is the sanctioned env-gated Postgres leg — present, wired, pattern-conformant, awaiting an environment with POSTGRES_TEST_URL set.

---

_Verified: 2026-11-30_
_Verifier: the agent (gsd-verifier)_
