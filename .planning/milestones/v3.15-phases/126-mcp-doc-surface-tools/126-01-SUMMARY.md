---
phase: 126
plan: 01
subsystem: mcp
tags: [mcp, saved-views, labels, prefs, tools-registry]
requires: [TOOLS registry (mcp.js), saved_views table (server.js), src/core/savedViews.js]
provides: [list_views, run_view, get_prefs, create_label, update_label, labelsCatalog]
affects: [126-02 (remaining 5 tools of the 10-tool surface)]
tech-stack:
  added: []
  patterns: [direct db.all/db.get reads scoped on ctx.user.id, labelsCatalog dual-shape reader, lazy doc.data.labels materialization, same-writeDoc re-point]
key-files:
  created: []
  modified: [mcp.js, test/mcp.test.mjs]
decisions:
  - D-126-2: get_prefs read-only, DEFAULT_PREFS ∩ doc.prefs merge (hand-mirrored constant — see deviation 1)
  - D-126-3: labels lazy materialization (constant copy + delta on first write), dual-shape reads
  - D-126-6: create_label/update_label gated canWrite + ROLE_RANK ≥ admin (update_workspace gate shape)
  - VW-03: readableProjectIds intersect applied to filters[].v per run_view call, emptied entries dropped
metrics:
  duration: ~50 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 9000 # chars/4 over the realized diff (530 insertions / 3 deletions across mcp.js + test/mcp.test.mjs)
  tasks: 3
  commits: 3
commits: 3
plan_head_before: e69b8455
plan_head_after: 0bbceae6
---

# Phase 126 Plan 01: MCP Doc-Surface Tools — Read Trio + Label Pair Summary

**One-liner:** Five TOOLS registry entries in mcp.js — per-user `list_views`/`run_view` (blob verbatim + describe + private-project redaction), read-only `get_prefs`, and admin-gated `create_label`/`update_label` with lazy `doc.data.labels` materialization and a same-transaction rename re-point — plus the extended `list_labels` dual-shape catalog reader and 4 new JSON-RPC fixture tests.

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | get_prefs + tools/list assertion (tracer) | 75dc890a | mcp.js, test/mcp.test.mjs |
| 2 | list_views + run_view with VW-03 redaction | 5a2aeb93 | mcp.js, test/mcp.test.mjs |
| 3 | create_label/update_label with lazy materialization + admin gate | 0bbceae6 | mcp.js, test/mcp.test.mjs |

## What Was Built

- **get_prefs** (PREF-01, D-126-2): read tool, schema `{}`, returns `{ prefs: {...defaults, ...doc.prefs}, scope: 'workspace', note }`. Verified on write AND read-scope keys, plus a doc.prefs-override merge fixture.
- **list_views** (VW-01, T-126-01): direct SQL `select … from saved_views where workspace_id = ? and user_id = ?` scoped on `ctx.user.id` (user space, never member_id). Summaries only (`key/name/kind/schemaVersion`), no blob in list output. Cross-user fixture proves a second member's sentinel and named rows never appear for the key owner.
- **run_view** (VW-02, D-126-1, T-126-02): row fetch scoped on `ctx.user.id`; corrupt JSON → defaults (lenient-load, never a 500); blob sanitized through `sanitizeViewBlob`/`VIEW_BLOB_KEYS` imported from `src/core/savedViews.js` (no third whitelist); `describe` enumerates blobKeys + the 9 filter fields + `{'is','not'}` ops verbatim. VW-03 redaction: `filters[].v` for `f === 'project'` is intersected against `readableProjectIds(ctx, doc)` computed per call; emptied entries dropped; sentinel AND named rows both redacted (Pitfall 4); admin/owner exemption proven by the owner-key variant retaining `p2`.
- **labelsCatalog** helper (D-126-3/7): dual-shape reader — materialized `doc.data.labels` wins (even constant copy + delta), absent → constant fallback shaped `{ id, name: id }`; legacy bare-string entries tolerated.
- **list_labels extension**: counts seeded from `labelsCatalog(doc)`; per-label response shape `{ id, name, color?, count }`; `other` bucket kept for uncatalogued ids.
- **create_label** (LBL-01, D-126-6, T-126-03): `write: true`, `canWrite` + `ROLE_RANK ≥ admin` gate copied from update_workspace. First write materializes `doc.data.labels` as the 20-constant copy + delta inside ONE writeDoc (lazy, no boot migration). Uniqueness on id AND name against the effective catalog; hex color validated; NO logActivity (vocabulary, not activity — zero pin moves).
- **update_label** (LBL-02, T-126-04): same gate; refuses absent/legacy-string/constant-fallback rows ("materialize first"); per-field name/color mutation; `newId` re-point rewrites every task `labels[]` entry by exact string equality in the SAME writeDoc tx (tasks only — subtasks carry no labels), collision guard against existing catalog ids; returns `{ updated, label, repointed }`.
- **tools/list assertion** extended in the same commit as each registry insertion — all 5 plan-01 names in alphabetical position (`create_label`, `get_prefs`, `list_views`, `run_view`, `update_label`).

## Verification Results

- `node --test test/mcp.test.mjs --test-concurrency=2` — green after each task (46 → 48 → 49 pass, 0 fail, 0 skipped).
- Full suite `npm test`: **2836 tests / 2805 pass / 0 fail / 31 skipped** = baseline 2832/2801/31/0 + exactly the 4 new plan-01 tests. No contention flake fired.
- `npx prettier --check .` — green (config untouched).
- Grep canaries: `get_prefs`, `run_view`, `saved_views`, `VIEW_BLOB_KEYS`, `labelsCatalog`, `create_label`, `update_label` — all non-zero in mcp.js.
- Zero pin moves: i18n pins (`verbs 86`, `data-a 634`, `data-v 95`, `data-r 64`) asserted live by the passing suite; no `act.verb.*` locale additions; ×5 locales untouched. Zero `logActivity` calls in the new tools.
- No SQL schema change (saved_views is a read-only consumer; prefs read-only).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] DEFAULT_PREFS import from src/core/store.js replaced by a hand-mirrored constant**
- **Found during:** Task 1
- **Issue:** The plan directs `import DEFAULT_PREFS from src/core/store.js`, but store.js is a browser module — its import chain touches `document` at module scope and **fails to import in Node** (`node -e "import('./src/core/store.js')"` → `ReferenceError: document is not defined`). Importing it into mcp.js would break the server at boot.
- **Fix:** Hand-mirrored the constant as `MCP_DEFAULT_PREFS` in mcp.js, documented with a comment pointing at store.js DEFAULT_PREFS — the same hand-mirror discipline MCP_LABELS already keeps for constants.js LABELS. (Saved-views side needed no deviation: `src/core/savedViews.js` imports cleanly in Node, so `sanitizeViewBlob`/`VIEW_BLOB_KEYS`/`NAMED_VIEW_KEYS` are imported, not copied.)
- **Files modified:** mcp.js
- **Commit:** 75dc890a

### Observations (not deviations)

- The plan's label example ("task seeded with `labels: ['backend']` → `['backend2']`") collides with the plan's own uniqueness rule once `backend2` is created; the fixture re-points `backend` → `backend_re` instead and separately proves the collision refusal. Intent (same-tx re-point + collision guard) fully covered.
- `list_labels` per-label count key renamed `tasks` → `count` per the plan's stated response shape; the pre-existing `list_labels` test only asserts id presence and the `other` number, so no legacy assertion broke.

## Known Stubs

None — every tool is fully wired (no placeholder returns, no unwired data paths).

## Threat Model Mitigations Applied

| Threat | Mitigation | Proof |
|--------|-----------|-------|
| T-126-01 cross-user view read | `where user_id = ctx.user.id` on both SQL tools | cross-user fixture (second member's rows invisible both ways) |
| T-126-02 private-project leak via blob | readableProjectIds intersect per call, sentinel + named rows | member key redacts `p2`; owner key retains it |
| T-126-03 label elevation | canWrite + ROLE_RANK ≥ admin | gate matrix: member-role AND read-scope keys refused on both tools |
| T-126-04 rename tampering | same-tx string-equality re-point + newId collision guard | `repointed: 1`, `get_task` shows `['backend_re']`; collision refuses |
| T-126-SC package legitimacy | n/a — zero new dependencies (D-12) | — |

## Self-Check: PASSED

- Files exist: mcp.js (5 new TOOLS entries + labelsCatalog + MCP_DEFAULT_PREFS), test/mcp.test.mjs (extended assertion + 4 new tests). Verified via suite run.
- Commits exist: 75dc890a, 5a2aeb93, 0bbceae6 — verified via `git log --oneline -4`.
- `git rev-list --count e69b8455..HEAD` = 3 = `commits:`.
