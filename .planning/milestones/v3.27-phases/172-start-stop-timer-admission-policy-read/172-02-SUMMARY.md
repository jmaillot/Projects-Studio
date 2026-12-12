---
phase: 172-start-stop-timer-admission-policy-read
plan: 02
subsystem: spa-timer
tags: [timer, client, i18n, tdd, delegated-actions]
requires:
  - 172-01 server timer routes (POST /api/workspaces/:slug/timer, over-cap refusal, ack contract)
provides:
  - timer-button.js render helpers (timerButton, timerAbandonedFlag) consumed by the three row renderers
  - timer-bar.js running bar (mount/teardown, session abandoned registry)
  - actions/timer.js delegated handlers (A.timerStart / A.timerStop)
  - api.js startTimer/stopTimer (both adopt-on-ok)
  - test/time-timer-client.test.mjs client gate (12 pins)
affects:
  - 172-03 admission-policy GET (independent)
  - future timer-state GET (boot-sweep abandon flags have no client surface yet)
tech-stack:
  added: []
  patterns:
    - actions/subtasks.js pre-warmed lazy chunk (A-assignment outside actions.js)
    - startAwaitPoll/stopAwaitPoll module timer + symmetric visibilitychange discipline
    - time-chip.js pure-render delegated-action contract (esc/t/ic, data-a + data-id + aria-label)
key-files:
  created:
    - src/components/timer-button.js
    - src/components/timer-bar.js
    - src/actions/timer.js
    - test/time-timer-client.test.mjs
  modified:
    - src/core/api.js
    - src/components/task-list.js
    - src/views/table.js
    - src/views/board.js
    - src/shell/render.js
    - src/main.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/helpers/time-machine-pins.mjs
    - test/fixtures/icons-baseline.json
    - test/i18n-core-features.test.mjs
decisions:
  - "Handlers live in src/actions/timer.js (subtasks.js lazy-chunk precedent), NOT in timer-button.js — the eager view graph reaches the component through the actions.js import cycle and an A-assignment there hits the A TDZ (full-suite-caught, Rule 1)"
  - "api.js startTimer ALSO adopts on ok (plan said stop-only): a plain start carries no revision (no-op adopt) but the D-02 switch start writes the previous task's entry server-side and carries the Phase 143 ack — skipping would 409 the next PUT"
  - "Bar mounts on document.body (outside #app) — render() wipes #app innerHTML entirely, so the bar cannot live in the shell tree; route-change teardown hooks stopTimerBar() into go() next to the ROUTE_TEARDOWN call (src/shell/render.js, the sanctioned mount/teardown site)"
  - "Over-cap stop refusal: minimal handling (toast err.timerOverCap, bar stays mounted) — the keep/discard decision UI is out of plan scope"
  - "Boot-sweep abandons have no client surface (172-01 ships no timer-state GET) — only stop-reported abandons flag the row; noted for a future timer-state plan"
  - "Elapsed readout uses fmtMinutes(floor) per tick — no seconds-level formatter exists in i18n.js; the bar shows whole minutes like the drawer"
metrics:
  duration: 35m
  completed: 2026-12-11T09:48:03Z
  tasks: 3
  files: 18
status: complete
actuals:
  tokens: 13500
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 0d31397871332b5418e5edc924a0c7808c2a42ea
plan_head_after: 744fa7e16bd1c8963f4745ae1e63a5b0f4423919
---

# Phase 172 Plan 02: Start/Stop Timer — SPA Client Half Summary

Row-level start/stop button in all three timeChip renderers, a bottom-docked running bar deriving elapsed from the server's started_at, api.js timer calls with revision adoption on ok, TIME_ACTIONS + ×5-locale keys, and the abandoned-timer flagged note — the SPA as a thin layer over the 172-01 server semantics.

## What Shipped

- **timer-button.js** — pure render module mirroring time-chip.js: `timerButton(t0)` flips start (play) / stop (square) on `runningTimerTaskId()`, `timerAbandonedFlag(t0)` renders the D-04 flag from the session abandoned registry.
- **timer-bar.js** — bar on `document.body` docked bottom; elapsed = `now − started_at` re-derived every visible tick into ONE text node (never accumulated, never render()); `document.hidden` guard-first tick; symmetric `visibilitychange` pair (startAwaitPoll discipline); workspace-scoped via `D().ws?.url`; remount on switch (never two bars).
- **actions/timer.js** — `A.timerStart` / `A.timerStop` on the pre-warmed lazy chunk (subtasks.js precedent); D-02 auto-switch (start never asks); abandoned stop flags the task.
- **api.js** — `startTimer(taskId)` / `stopTimer()` on POST `/api/workspaces/:slug/timer`; both adopt on ok (deviation documented below).
- **Row renderers** — task-list (row + mini), table (cell + mobile card), board (card): `timerButton` + `timerAbandonedFlag` beside timeChip, no new grid track.
- **i18n** — `a11y.timerStart/timerStop/timerBar`, `toast.timerStarted/timerStopped/timerDiscarded`, `task.timerAbandoned` in all five locales, same commit; `timerStart`/`timerStop` joined TIME_ACTIONS with legacy pin counts byte-stable; fr guillemets carry D-05 NBSP padding.
- **Client gate** — test/time-timer-client.test.mjs: 12 pins (TIME_ACTIONS membership + partition, chip contract, renderer insertion, bar markup/discipline/scoping/teardown via go(), api call sites + stop adoptRevision, ×5 key parity).

## Verification

- Tracer gate (Task 1): `node --test test/time-timer-client.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` — 36/36 pass (automated-only verify, re-run end-to-end per gate; no checkpoint).
- Task 2 TDD: 5 behavior pins RED against the minimal bar (3 genuinely failing) → GREEN.
- Task 3 wave gate: full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — **3602 tests / 3568 pass / 0 fail / 34 skipped, exit 0** (baseline after 172-01: 3590/3556/34; +12 = this plan's client-gate pins).
- Prettier 160 clean on every touched file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A-TDZ crash — handlers moved out of timer-button.js**
- **Found during:** Task 3 full-suite gate (8 suite failures: time-drawer, membership, scope, creator-watcher crashed at import)
- **Issue:** timer-button.js sits in the eager view graph (task-list/table/board are reached through render while actions.js is still mid-evaluation); assigning `A.timerStart` at module-eval time from there hit the actions.js import cycle while A was still in TDZ → `ReferenceError: Cannot access 'A' before initialization`
- **Fix:** handlers moved to new `src/actions/timer.js` (actions/subtasks.js pre-warmed-lazy-chunk precedent); main.js carries `import('./actions/timer.js')` after actions.js; timer-button.js is a pure render module like time-chip.js; client-gate pins updated to bind the handlers file
- **Files modified:** src/components/timer-button.js, src/actions/timer.js (new), src/main.js, test/time-timer-client.test.mjs
- **Commit:** 744fa7e1

**2. [Rule 1 - Bug] Bar workspace scoping read a non-existent field**
- **Found during:** self-review of the tick during the crash investigation
- **Issue:** tick compared `D().ws?.slug` — the store keeps the workspace slug in `ws.url` (actions.js:3638 precedent); `.slug` is undefined so the bar would have torn down on the first tick
- **Fix:** compare `D().ws?.url`; bar slug is fed from `api.workspace?.slug` (the verified accessor)
- **Files modified:** src/components/timer-bar.js, src/actions/timer.js, test pin
- **Commit:** 744fa7e1

**3. [Rule 3 - Blocking] fr guillemets failed the D-05 typography gate**
- **Found during:** Task 3 full-suite gate (french-typography.test.mjs)
- **Issue:** `toast.timerStarted` used plain spaces inside « … »
- **Fix:** U+00A0 padding, matching every existing fr catalogue value
- **Files modified:** src/locales/fr.json
- **Commit:** 744fa7e1

**4. [Rule 2 - Missing critical] startTimer adopts the server revision**
- **Found during:** Task 1 implementation
- **Issue:** plan said only stop adopts; but the D-02 switch start writes the previous task's entry server-side and carries the Phase 143 ack contract — skipping adoption would 409 the next debounced PUT exactly like an un-adopted stop
- **Fix:** both calls adopt on ok; a plain start's payload carries no revision so adoptRevision is a no-op there; documented in the api.js comment block
- **Files modified:** src/core/api.js
- **Commit:** a4b9cdec

**5. [Wave-guard baselines] re-frozen per house precedent (87-4)**
- **icons-baseline.json** +1 `square` (the stop glyph — the icon scan is a frozen pre-phase baseline; deliberate re-freeze)
- **i18n-core-features.test.mjs** api verb count 86→88 (+2 timer POSTs, provenance comment prepended in house style)
- **Files modified:** test/fixtures/icons-baseline.json, test/i18n-core-features.test.mjs
- **Commit:** 744fa7e1

### Files Beyond files_modified (per plan's mount/teardown allowance)

- `src/shell/render.js` — the sanctioned teardown call site (stopTimerBar in go()) — the plan's "shell mount/teardown site confirmed at execution"
- `src/main.js` + `src/actions/timer.js` — beyond both the plan list and the shell allowance; required by the Rule-1 fix (the handlers cannot live in the eager graph). Recorded here per Task 3's done criterion.

## Known Stubs

None. One documented scope boundary (not a stub): boot-sweep abandons (server marks open timers 'abandoned' at boot past the 24h cap) do not flag rows — 172-01 ships no timer-state GET to learn about them client-side; only stop-reported abandons register. A future timer-state read plan can wire `noteAbandoned` from that payload.

## Threat Flags

None — no new endpoints, auth paths, or trust-boundary surface; the client consumes 172-01's audited route. All interpolated task titles/ids pass through esc() per the chip contract.

## Self-Check: PASSED

- Files: all 4 created files exist; 14 modified files carry plan commits.
- Commits: all 6 hashes present on main (59452516, a4b9cdec, deb58b45, e44b5666, 0751746a, 744fa7e1); rev-list count over the ledger = 6.
- Full suite exit 0 at 3602/3568/34.
