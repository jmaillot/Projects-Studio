---
phase: 172-start-stop-timer-admission-policy-read
plan: 07
subsystem: spa-timer-hydrate-a11y
tags: [timer, timer-state-hydrate, abandoned-reconcile, tab-switch-teardown, a11y-escape, gap-closure, client-gate]
requires:
  - 172-04 (GET /api/workspaces/:slug/timer { running, abandoned } + abandoned-row retirement on start)
  - 172-06 (ack merge + keep/discard decision surface; stopTimer/startTimer extended in place)
provides:
  - api.timerState() — GET /api/workspaces/:slug/timer client call (the phase's ONLY net-new api.js call site; verbs.length 88 → 89)
  - timer-bar hydrateTimerState({ running, abandoned }) — RECONCILING hydrate (registry rebuilt from the server list, never accumulated) + clearAbandoned(taskId)
  - actions/timer.js hydrateTimer() — silent read-only hydrate; clearAbandoned on every successful start (mirrors the 172-04 server-side retirement on the click)
  - openWorkspace wiring — lazy dynamic import('./timer.js') after hydrateNotifPrefs (cycle-free; no static timer.js import in actions.js, the A-TDZ guarantee)
  - go() teardown scoping (WR-01) — a same-project tab switch keeps the bar; leaving the project / another project tears it down
  - WR-05 — a11y.timerStart interpolation carries the RAW title; exactly one escape, at render
  - test/helpers/timer-go-loader.mjs — resolve-hook loader driving the REAL src/shell/render.js (full stub inventory + stopTimerBar recorder)
affects: ["172 verification (WR-01/WR-03/WR-05 closures)", "Phase 173 test-only pins (final api.js call-site count 89)"]
tech-stack:
  added: []
  patterns:
    - reconciling registry hydrate (server-authoritative mirror, never accumulate-only)
    - lazy dynamic import for a module that assigns onto A at module-eval (TDZ-safe wiring)
    - behaviour pin through a resolve-hook loader (asserts the teardown COUNT, never a source fragment)
key-files:
  created:
    - test/helpers/timer-go-loader.mjs
  modified:
    - src/core/api.js
    - src/actions/timer.js
    - src/actions/actions.js
    - src/components/timer-bar.js
    - src/components/timer-button.js
    - src/shell/render.js
    - test/time-timer-client.test.mjs
    - test/i18n-core-features.test.mjs
decisions:
  - the abandoned registry reconcile can never undo a clear: the server retires a task's 'abandoned' rows inside that task's next successful start (172-04 Task 2 step 3), so the next hydrate's list no longer names the id — the reconcile is the same fact arriving later, not a second opinion
  - clearAbandoned added to the switch-retry success path too (beyond the plan's A.timerStart call): a switch start retires the STARTING task's rows server-side exactly like a plain start — mirroring it in only one of the two success paths would leave a stale flag after a keep/discard switch
  - go() WR-01 gate wraps BOTH teardown calls (page + bar) per the plan's literal prescription; a same-project tab switch is navigation WITHIN the workspace (D-01 interpretation recorded below)
  - DOM shims live in the consuming test file, not the loader — a node:module register() hook module runs in a worker thread, so its globalThis side effects never reach the main thread (execution discovery, documented in the loader)
  - D-01's "torn down on route change" is INTERPRETED as "leaving the project/workspace" per the WR-01 disposition — a same-project tab switch keeps the bar; this deliberate reading is carried here so re-verification does not read tab-switch survival as a D-01 violation
  - AGENTS.md release-tag rule deliberately DEFERRED to Phase 175 (which owns this milestone's release tag) — this plan does not tag
metrics:
  duration: ~20 min
  completed: 2026-12-11T17:12:46Z
  tasks: 2
  commits: 2
  plan_head_before: 50ee0be45d48d1df41b2226150c0d1cf771a0b98
  plan_head_after: 76fe59a43003b56909e7a301c7a4e267746aa6ba
actuals:
  tokens: 8592 # chars/4 over the realized diff (34,369 diff chars) — estimate was 55,000; the enumerated stub inventory and pre-measured verbs count kept it tight
  tasks: 2
  commits: 2 # MEASURED: git rev-list --count 50ee0be4..HEAD
status: complete
---

# Phase 172 Plan 07: Hydrated Timer State + Scoped Teardown + A11y Escape Summary

**One-liner:** The SPA now hydrates the 172-04 timer-state GET on workspace entry — running bar mounts, the abandoned registry reconciles to the server list and clears on a fresh start — while a same-project tab switch keeps the running bar's stop affordance (WR-01) and the start button's accessible name escapes the task title exactly once (WR-05).

## What Was Built

### Task 1 — hydrate + WR-01 + WR-05 (commit 3ed73d40)
- **`api.timerState()`** (`src/core/api.js`) — the workspace timer-state GET with the slug guard, mirroring the timer POSTs' shape; the phase's ONLY net-new api.js call site. The `verbs.length` pin moved 88 → 89 in the same commit with the 172-07 provenance note.
- **`hydrateTimerState({ running, abandoned })`** (`src/components/timer-bar.js`) — the abandoned registry is REBUILT from the server's authoritative list (present ids added, absent ids dropped): a windowed/pruned server list can no longer leave a stale flag. A running timer mounts the bar (skipped when already showing the same task — no wasteful remount); a live bar over a server-empty state ends it. The coherence comment states why a reconcile can never undo a clear (server-side retirement precedes every later hydrate).
- **`clearAbandoned(taskId)`** — called in `A.timerStart` success AND the keep/discard switch-retry success (deviation: see below), so the flagged note disappears on the click that retires the row server-side.
- **`hydrateTimer()`** (`src/actions/timer.js`) — `api.timerState()` inside try/catch; a failed read (offline/500) never breaks workspace entry.
- **Lazy wiring** (`src/actions/actions.js` `openWorkspace`) — `const timer = await import('./timer.js'); await timer.hydrateTimer();` after `hydrateNotifPrefs()`. No static timer.js import exists in actions.js (pinned): timer.js assigns onto A at module-eval and a static import would hit the A TDZ and kill the SPA.
- **WR-01** (`src/shell/render.js` `go()`) — teardown gated on `!same && !sameProject` (same route `project` + equal `params.id`); a tab switch keeps the page and bar teardowns off, any other exit tears the bar down (the bar's own slug gate keeps SC4 isolation).
- **WR-05** (`src/components/timer-button.js`) — the `a11y.timerStart` interpolation carries the RAW title; the single escape stays at render (`aria-label="${esc(label)}"`).
- **Executable go() pin** (`test/helpers/timer-go-loader.mjs` NEW + pins in `test/time-timer-client.test.mjs`) — the REAL `src/shell/render.js` loaded through a resolve-hook stub inventory (every specifier from render.js's import list, plus a `virtual:` scheme short-circuit and a belt-and-braces `core/icons.js` redirect); the `stopTimerBar` stub is the recorder; the assertion is the strict behaviour (0 stops on the tab navigation, exactly 1 on another project), never a source fragment.

**RED→GREEN observations (the pins have teeth):**
- **WR-01**: the pin first failed with `AssertionError: WR-01: a same-project tab switch must record STRICTLY ZERO stopTimerBar calls … 1 !== 0` against today's unconditional teardown — then recorded 0 → 1 after the gate landed.
- **WR-05**: the regression assertion first failed with `WR-05: the interpolation must carry the RAW title` against `esc(t0.title)` — then passed after the fix.

### Task 2 — wave gate (commit 76fe59a4)
- Full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`: **exit 0, 3627 tests / 3593 pass / 0 fail / 34 skipped** — carried baseline (172-03: 3611/3577/34) +16 (172-04 +8, 172-06 +6, 172-07 +2), skip multiset unchanged.
- `verbs.length` pin reads 89 AND a direct count of `call\(\s*'(\w+)'` in `src/core/api.js` equals 89 — the two agree.
- Legacy data-a count 634 byte-stable; `TIME_ACTIONS` still carries `timerKeep`/`timerDiscard` (11 ids).
- `git diff 50ee0be4..HEAD --stat` touches exactly the plan's nine listed files; `timer-button.js`'s diff touches only the `a11y.timerStart` interpolation (flag/stop byte-identical).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Hydrate comment text counted as a real putWorkspace site**
- **Found during:** Task 1 (first GREEN run)
- **Issue:** The `hydrateTimer` doc-comment contained the literal `putWorkspace` — the 172-06 client pin walks the handler source with `assert.doesNotMatch(handlers, /putWorkspace/)` (no source-window), so the prose tripped it.
- **Fix:** Reworded the comment to "never a whole-doc push" (same class as 172-06's recorded data-a-comment deviation — source-walk pins count comments).
- **Files modified:** src/actions/timer.js
- **Commit:** 3ed73d40

**2. [Rule 3 - Blocking] register() hook modules run in a worker thread — DOM shims relocated**
- **Found during:** Task 1 (first RED run of the executable pin)
- **Issue:** The plan placed the DOM shims in the loader; a `node:module` `register()` hook module executes in a worker thread, so its `globalThis.document`/`innerWidth` side effects never reached the main thread — render.js crashed with `document is not defined` before the pin could observe anything.
- **Fix:** Moved the shims into the consuming test file at module load (main thread); the loader keeps only the module stubs and documents the constraint. Stub-module side effects (the recorder) run in the main thread and were unaffected.
- **Files modified:** test/helpers/timer-go-loader.mjs, test/time-timer-client.test.mjs
- **Commit:** 3ed73d40

**3. [Rule 2 - Critical] clearAbandoned also fires on the switch-retry success path**
- **Found during:** Task 1
- **Issue:** The plan prescribes `clearAbandoned` in `A.timerStart` success; but a keep/discard switch start retires the STARTING task's `abandoned` rows server-side exactly like a plain start (172-04 Task 2 step 3 is not start-shape-specific). Mirroring the clear in only one of the two success paths would leave a stale flag after a switch.
- **Fix:** `retrySwitch` success also calls `clearAbandoned(running.taskId)` (the new task B — the id the retirement is scoped to).
- **Files modified:** src/actions/timer.js
- **Commit:** 3ed73d40

## Known Stubs

None.

## Threat Flags

None — the surface built here matches the plan's threat register exactly (T-172-20/22/24/25 mitigations all present: hydrate consumes only ids/startedAt, the registry reconciles to the server list, the aria-label escapes exactly once at render, and the go() gate requires route === 'project' AND equal params.id on both sides).

## Verification

- `node --test test/time-timer-client.test.mjs test/i18n-core-features.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` → 76/76 pass
- Full suite exit 0 (figures above); both RED→GREEN pairs observed and recorded
- Manual UAT (deferred per plan): switch a project tab while a timer runs and confirm the bar stays with its stop button; a discarded task shows its flagged note after a reload, and a fresh start on it clears the note

## Commits

| Task | Commit | Content |
|------|--------|---------|
| 1 | 3ed73d40 | Hydrate/reconcile + clearAbandoned, lazy openWorkspace wire, WR-01 scoped teardown, WR-05 single escape, verbs 88→89, the executable go() pin + loader |
| 2 | 76fe59a4 | Wave gate: full suite green, invariants asserted (89=89, 634 stable, diff scoped) |

## Self-Check: PASSED

- All nine modified files + the new loader exist on disk — FOUND
- Commits 3ed73d40 (T1) and 76fe59a4 (T2) in git log from plan_head_before 50ee0be4 — FOUND (2 commits measured)
- Working tree clean after the plan's code commits; no accidental deletions (`git diff --diff-filter=D` empty)
