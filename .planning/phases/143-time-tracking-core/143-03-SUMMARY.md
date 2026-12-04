---
phase: 143
plan: 03
subsystem: time-tracking-display
tags: [time-tracking, table-column, board-chip, activity-feed, i18n]
requires:
  - 143-01 shared helpers (subtree.effectiveMinutes, i18n.fmtMinutes) and frozen locale keys
  - 143-02 focus consumer contract (data-a="timeOpenTask" + data-focus="time" → drawer Time section)
provides:
  - src/components/time-chip.js — the ONE positive-minutes trigger renderer for all read surfaces
  - Table Time column (subtree-inclusive, read-only, hide/show via the existing column picker)
  - Faint time chips on board cards, project list rows and compact mini rows
  - Feed rendering for the server time verbs loggedTimeOn/editedTimeOn/removedTimeOn with timeSet extras
affects: [143-02, 143-04, verify-work]
tech-stack:
  added: []
  patterns:
    - innermost-wins delegation (closest('[data-a]')) keeps the chip distinct from its openTask card/row
    - one renderer, per-surface class option (m / meta-mini / faint) — no per-surface markup divergence
key-files:
  created:
    - src/components/time-chip.js
    - test/time-display.test.mjs
  modified:
    - src/views/table.js
    - src/views/board.js
    - src/components/task-list.js
    - test/activity-verbs.test.mjs
decisions:
  - "Chips are native type=button elements with per-surface faint classes — the global :focus-visible ring supplies visible focus; keyboard operability is native"
  - "Time header keeps its resize handle but carries no sortBy action (read-only column, D-06/D-11)"
  - "timeChip renders NOTHING at zero (D-19); only the table cell passes { dash: true } for the house dash"
  - "Server time verbs resolve through VERB_KEYS but stay outside the three filters (actCategory → null — time remains in All only)"
metrics:
  duration: "~35 min"
  completed: 2026-12-04
  tasks: 3
  commits: 3
status: complete
plan_head_before: d14a22acf12452d7f272c76c4968578a34dbb3b7
plan_head_after: 0862bdb9
actuals:
  tokens: 31000
  tasks: 3
  commits: 3
---

# Phase 143 Plan 03: Time Tracking — Read Surfaces & Activity Rendering Summary

**One-liner:** Subtree-inclusive Time column (table + mobile card) and faint drawer-trigger chips (board/list/mini) all render through the one `timeChip` renderer on `effectiveMinutes`/`fmtMinutes`, and the feed resolves Plan 01's three server time verbs with shared-formatted `timeSet` durations.

## What Was Built

- **Task 1 (`aa404c06`)** — tracer: `src/components/time-chip.js` (positive-only native button, `data-a="timeOpenTask" data-id data-focus="time"`, `a11y.timeChip` name, `esc()` at every interpolation point) + the table Time column: `TCOLS` entry `['time','page.columns.time',92]`, plain read-only `tcell` branch (dash at zero, chip above zero), header keeps resize but drops `sortBy`, mobile card chip behind the existing visibility mapping.
- **Task 2 (`39e2b6c1`)** — chips on board card metadata (beside comments/attachments), project `taskRow` inline title metadata (no new grid track) and `miniRow` beside due metadata; zero renders nothing everywhere; board drag surface (`draggable="true" data-drag-card`) preserved; the innermost-`data-a` delegation keeps the chip distinct from the card/row `openTask` action.
- **Task 3 (`0862bdb9`)** — `VERB_KEYS` maps the three server-reserved time verbs; `EXTRA_VARS.timeSet` composes `act.extra.timeSet` through `fmtMinutes(e.minutes)` (stored minutes on removal). No client audit writer, no filter changes, no notification/digest edits (D-12/D-13).

## Verification

- Task suites: `node --test test/time-display.test.mjs test/time-rollup.test.mjs` → 14/14; `node --test test/time-display.test.mjs` → 11/11; `node --test test/activity-verbs.test.mjs test/time-display.test.mjs` → 24/24.
- TDD: Task 1 RED (module missing) → GREEN; Task 2 RED (4 failing renderer tests) → GREEN; Task 3 RED (2 failing verb tests) → GREEN.
- Guard suites re-run after edits: i18n-scan 44/44, i18n-shell + i18n-toast 30/30 (legacy data-a pins byte-stable via `legacyActionSites()` — `timeOpenTask` is in the frozen TIME_ACTIONS set), i18n-overlays 15/15.
- Merged-wave `npm test` and the live chip→drawer handoff are deferred to the wave boundary per plan `<verification>` (02 owns the consumer-side smoke).

## Published Contracts (consumed / emitted)

- **Emitted:** every positive chip on every surface is `<button type="button" class="…" data-a="timeOpenTask" data-id="…" data-focus="time" aria-label="a11y.timeChip({name},{total})">` — 02's drawer handler consumes `data-focus="time"`.
- **Consumed (frozen, unmodified):** `effectiveMinutes`/`ownMinutes` (core/subtree.js), `fmtMinutes` (core/i18n.js), locale keys `page.columns.time`, `a11y.timeChip`, `act.verb.{loggedTimeOn,editedTimeOn,removedTimeOn}`, `act.extra.timeSet` — all ×5 locales as shipped by 143-01. No locale file touched.

## Deviations from Plan

**[Rule 3 - Blocking] TDD ordering nuance per task, not per plan** — each of the three tasks followed RED→GREEN as planned; no ordering deviation occurred (documented here because 01's summary records one, to keep the wave record honest).

None otherwise — plan executed exactly as written. `EXTRA_VARS` was located by name (it sits at task-list.js's extra table; the plan's `:262`/`table.js:252` line cites had drifted ~10 lines) exactly as the execution note instructed.

## Known Stubs

None — every surface is wired to the shipped helpers; nothing placeholder.

## Threat Register Compliance

- T-143-07 (information disclosure, accept): chips and cells render only the aggregate — no raw entries, notes, or member attribution on any of the three surfaces (asserted by the renderer fixtures).
- T-143-SC (supply chain): no package changes, no manifest/lockfile edits.
- Escaping: task titles/ids pass through `esc()` before attribute/text interpolation (hostile-fixture test included).

## Self-Check: PASSED

- Files exist: src/components/time-chip.js, test/time-display.test.mjs, plus the four modified files — verified on disk.
- Commits exist: aa404c06, 39e2b6c1, 0862bdb9 — verified via `git log`; ledger count `d14a22ac..HEAD` = 3.
