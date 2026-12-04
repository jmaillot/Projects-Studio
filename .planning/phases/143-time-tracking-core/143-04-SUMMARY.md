---
phase: 143
plan: "04"
subsystem: time-tracking
tags: [time-tracking, xlsx-export, i18n, security, project-page]
requires:
  - 143-01 locale catalogues + frozen TIME_KEYS (test/helpers/time-keys.mjs)
  - Wave-1 PUT seam (server.js normalize/sink) — untouched, verified intact
provides:
  - src/core/project-time.js — parseTimeRange / selectProjectTimeRows / rollupTimeRows (shared tab+export model)
  - src/views/project-time.js + src/actions/project-time.js — Time tab renderer, range controls, canDownloadTime gate, A.timeExport
  - POST /api/workspaces/:slug/projects/:id/time-export — authorized per-project XLSX route (server.js)
  - buildTimeWorkbook (export/xlsx.js) — literal-cell one-sheet writer
  - test/time-i18n.test.mjs — five-locale frozen inventory audit + TIME_PHASE_MERGED=1 orchestrator mode
affects:
  - src/pages/project.js (ptabs entry)
  - src/main.js (imports)
tech-stack:
  added: []
  patterns:
    - docForClient-as-sole-raw-doc-read (carried from 54 funnel discipline)
    - role-rank AND canManageProject compound gate (viewer-lead stays read-only)
    - literal shared-string cells only (formula-injection-proof XLSX)
    - orchestrator-run merged-tree audit via TIME_PHASE_MERGED=1
key-files:
  created:
    - src/core/project-time.js
    - src/views/project-time.js
    - src/actions/project-time.js
    - test/project-time.test.mjs
    - test/time-export.test.mjs
    - test/time-i18n.test.mjs
  modified:
    - server.js
    - export/xlsx.js
    - src/pages/project.js
    - src/main.js
decisions:
  - "Route reuses selectProjectTimeRows/parseTimeRange verbatim — tab and workbook cannot drift (single selection model)"
  - "Export gate = ROLE_RANK member+ AND canManageProject — a viewer who is also lead stays read-only (T-143-08)"
  - "Workbook text is English-neutral literals + server-resolved names (project key, member names, task.label/task.status via tFor('en',…)); locale keys stay frozen (D-21)"
  - "Labels column joined ', ' with 'No label' fallback; label buckets intentionally do not reconcile to total (overlap counted once per distinct label)"
  - "Merged-mode i18n audit is orchestrator-run post-merge (TIME_PHASE_MERGED=1); executor runs 04-only mode"
metrics:
  duration: ~23 min (2026-12-04T00:17:23Z → 00:39:56Z)
  completed: 2026-12-04
  tasks: 3
  commits: 10
  plan_head_before: aa404c06e6dd756a1cb708d8d28364b85f246318
  plan_head_after: 31ef5c19864ccada1f1cc607fbdaf579250b78d5
actuals:
  tokens: 21300
  tasks: 3
  commits: 10
status: complete
---

# Phase 143 Plan 04: Project Time Tab + Authorized XLSX Export + i18n Inventory Summary

**One-liner:** Per-project Time tab (entries, rollups, date filter) backed by one shared selection model, gated per-project XLSX export with formula-injection-proof literal cells, and a frozen five-locale inventory audit.

## What Was Built

### Task 1 — Shared model + Time tab (tracer, commit 3dca0192)
- `src/core/project-time.js`: `parseTimeRange` (''/null → open bounds, inverted/malformed → `{ok:false}` sentinel), `selectProjectTimeRows` (non-archived tasks, root+flat subtasks → one row per canonical raw entry, root labels/status on subtask rows, date-desc + id-asc tiebreak), `rollupTimeRows` ({total, byMember, byStatus, byLabel, unlabeled}; minutes-desc/key-asc deterministic).
- `src/views/project-time.js`: `projTime` renderer, project-scoped `S.ui.timeRanges`, invalid-range retention (D-09), `canDownloadTime` gate. CSS reuses existing `.row`/`.panel`/`.perm-t`/`.badge`/`.sr`.
- `src/actions/project-time.js` (IN.timeRange, A.timeRangeClear), ptabs entry, main.js imports.
- 29 tests in `test/project-time.test.mjs`.

### Task 2 — Export route + writer (commit 92ea965e)
- `export/xlsx.js`: `buildTimeWorkbook` — one `Time` sheet, English headers (Key/Task/Date/Member/Minutes/Labels/Status/Note), numeric Minutes cells, ISO day strings, ALL user text via `setCell` shared strings (T-143-09: `=1+1` stays literal, zero `<f>` elements).
- `server.js` `POST …/time-export` (after EXPORT-ROUTE-END): requireWorkspace viewer → sameOrigin → strict body (only optional from/to strings; ids/data/format/key rejected 400) → `docForClient` as the sole document read → project 404 parity → ROLE_RANK≥member AND `canManageProject` → generate → no-store/nosniff/Content-Length + `fileDisposition` (T-143-08: viewer-lead 403, hidden/ghost byte-identical 404s).
- Client: CTA gated by `canDownloadTime`, `A.timeExport` via `download()`+`saveBlob`, committed range only, keyed failure toasts (`err.exportInvalidRequest`/`exportForbidden`/`exportFailed`).
- `test/time-export.test.mjs`: 17 tests — role/origin/visibility matrix, unzip round-trip (no formula cells, numeric minutes, XML-escaped titles, script payload inert), range parity vs tab model, header-only empty export, exactly-one-docForClient pin, legacy export routes untouched, no package change (T-143-SC).

### Task 3 — i18n inventory audit (commit 31ef5c19)
- `test/time-i18n.test.mjs`: all 53 frozen TIME_KEYS resolve nonblank in en/fr/es/de/nl with exactly the frozen interpolation parameters; en oracle deep-equals the frozen time-family set; preset minute values confirmed key-free (fmtMinutes renders them); reused export errors verified with no `err.timeExport*` duplicates; 04 call-site pin (comment-stripped sources).
- `TIME_PHASE_MERGED=1` orchestrator mode: sibling modules exist, every delegated time hook id has a live markup site, whole-tree unfrozen-key scan (`page.timeline` pre-existing family excluded by guard).

## Verification

- Task 2 block: `node --test test/time-export.test.mjs test/project-time.test.mjs test/export-route.test.mjs test/export-xlsx.test.mjs test/export-prohibition.test.mjs` → **113/113 pass**.
- Task 3 block: `node --test test/time-i18n.test.mjs test/i18n-scan.test.mjs test/i18n-pages.test.mjs` → **68/68 pass**.
- Merged mode (`TIME_PHASE_MERGED=1`): 9/11 — the 2 remaining failures are plan 02's in-flight drawer/popover keys (`page.time.section`, `popover.logtime.title` absent from src/overlays/ yet). This is the designed "absence is a failure" property; the orchestrator re-runs merged mode after the wave's branches combine.

## Deviations from Plan

**[Rule 3 - Blocking] `inviteGuestProjectSingle` — viewer invites scope to exactly one project**
- **Found during:** Task 2 fixture setup
- **Issue:** The plan-shaped fixture invited the viewer with a two-project scope; the server rejects guest scopes with >1 project (400 `inviteGuestProjectSingle`).
- **Fix:** Viewer guest scope narrowed to `['p_m']` (the one project whose export denial the matrix asserts); membership/lead assignments moved after invites so memberIds exist before doc PUTs.
- **Files modified:** test/time-export.test.mjs only (fixture, not product).

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test-side only (no product defects found)**
- Fixture PUT loop overwrote (not accumulated) `timeEntries`; `p_m.lead` never assigned to the member; minute-cell regex captured the header row and the wrong capture group; comment prose mentioning a key read as a call site (stripComments added); `fileURLToPath(import.meta.dirname)` threw on plain paths (dirname is already a path). All fixes confined to test files.

## Commits (measured)

Ledger base `aa404c06` → HEAD `31ef5c19` = **10 commits**, of which 3 are this plan's:
- `3dca0192` feat(143-04): project Time tab — shared range/selection model, report renderer and delegated range controls
- `92ea965e` feat(143-04): authorized per-project XLSX time export with literal-cell writer
- `31ef5c19` test(143-04): frozen five-locale time inventory audit with merged-tree mode

The other 7 belong to sibling plans 143-02 (b8cbc7ff, eab13062, 1b7cf777, 3a4c3859) and 143-03 (39e2b6c1, 0862bdb9, f826dccd), which executed concurrently on the same checkout — expected under `use_worktrees: false`, each plan's verify blocks stayed green throughout.

## Threat Model Compliance

- **T-143-08 (privilege):** funnel order enforced and tested — viewer rank gate precedes lead check; viewer-lead and viewer-with-read-access both 403; cross-origin 403 before any read; anonymous hits workspace gate.
- **T-143-09 (formula injection):** formula-lookalike note asserts as literal shared-string text; zero `<f>` elements in any sheet part; script-tag subtask title XML-escaped and inert.
- **T-143-10 (info disclosure):** hidden and ghost projects byte-identical 404 bodies; `docForClient` is the route's only document read (pinned by source scan); denial responses carry no disposition headers.
- **T-143-SC (no package changes):** no manifest touched; writer verification via test/helpers/unzip.mjs (fromBuffer avoided).

## Known Stubs

None. All CTA paths wired: CTA renders only through `canDownloadTime`, transport carries the committed range, failures toast keyed.

## Notes for the Orchestrator

- Run `TIME_PHASE_MERGED=1 node --test test/time-i18n.test.mjs` after plans 02/03 fully merge — it must be 11/11 then.
- The export headers are English-neutral literals by design (D-21); do not route them through the catalogue.

## Self-Check: PASSED

All 6 created files exist; all 3 plan commits (3dca0192, 92ea965e, 31ef5c19) found in history.
