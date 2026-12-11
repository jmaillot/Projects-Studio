---
phase: 172-start-stop-timer-admission-policy-read
verified: 2026-12-11T18:16:19Z
status: gaps_found
score: 24/29 must-haves verified
covered_files:
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-01-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-01-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-02-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-02-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-03-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-03-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-04-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-04-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-05-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-05-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-06-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-06-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-07-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-07-SUMMARY.md
  - server.js
  - db-adapter.mjs
  - src/actions/timer.js
  - src/actions/actions.js
  - src/components/task-list.js
  - src/components/timer-bar.js
  - src/components/timer-button.js
  - src/core/api.js
  - src/core/store.js
  - src/core/time-ack.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - src/main.js
  - src/shell/render.js
  - src/views/board.js
  - src/views/table.js
  - test/admission-policy.test.mjs
  - test/fixtures/icons-baseline.json
  - test/helpers/time-machine-pins.mjs
  - test/helpers/timer-go-loader.mjs
  - test/i18n-core-features.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
covered_digest: "v4:sha256:31121fb51d1f0b0dcede92f706121f818fb5d4e41246f1fdf0334f642a659388"
behavior_unverified: 2
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 14/20
  gaps_closed:
    - "Over-cap timer resolvable from the SPA — keep/discard modal, api.stopTimer/startTimer forward `decision`, server keep logs capped entry / discard abandons (prior CR-01)"
    - "Stop ack's `timeChanges` merged into S.data so the entry survives the next whole-doc PUT (prior CR-02) — executable ack→merge→diffTimeEntries round trip green"
    - "Admission `/api/admin/admission-policy` reports truthful tri-state: null (off/fail-open) → allowed:true, deny-all → allowed:false (prior CR-03)"
    - "Sub-cap discard refused (WR-04), lost-race → 409 timerConflict not 500 (WR-07), tab switch keeps the bar (WR-01), single-escape aria-label (WR-05), honest stop toast (WR-06)"
  gaps_remaining: []
  regressions: []
gaps:
  - truth: "On load, the SPA reads the workspace timer state (172-04 GET) and hydrates it — a still-running timer keeps/mounts the bar after a reload/login (172-07 must-have truth #1; phase goal 'member can stop a real timer'; SC4)"
    status: failed
    reason: "`hydrateTimer()` has exactly ONE call site — inside `openWorkspace()` (src/actions/actions.js:4122-4123). The primary on-load paths never reach it: the boot/deep-link branch (src/main.js:427-441) calls hydrateFromServer + hydrateNotifPrefs + hydrateViews but NOT hydrateTimer, and `enterApp()` (src/actions/actions.js:4205-4214) — used by every SPA login/signup/invite/await-poll path — never hydrates the timer either. Consequence: after F5 or a fresh login with a server-side open timer, `runningTimerTaskId()` returns '' so `timerButton()` renders START on the actually-running row and no bottom bar is mounted (src/components/timer-button.js:26). The client pin (test/time-timer-client.test.mjs:471-481) only asserts the call exists INSIDE openWorkspace, so the boot/login blind spot is green. Confirmed by grep: `hydrateTimer` appears only at actions.js:4123. Fresh code review CR-01."
    artifacts:
      - path: "src/main.js"
        issue: "boot/deep-link hydrate branch (427-441) omits hydrateTimer"
      - path: "src/actions/actions.js"
        issue: "enterApp() (4205) hydrates nothing; openWorkspace (4122) is the only hydrateTimer call site"
      - path: "test/time-timer-client.test.mjs"
        issue: "the hydrate pin (471-481) is scoped to openWorkspace and never asserts a boot/enterApp hydrate"
    missing:
      - "Call hydrateTimer() from every workspace-entry funnel that skips openWorkspace (boot branch in main.js, enterApp after go(), and the login/signup/invite funnels) — e.g. a shared postHydrate() folding hydrateNotifPrefs + hydrateTimer + hydrateViews"
      - "A client pin asserting the boot path (or enterApp) actually hydrates the timer, so the blind spot cannot regress green"
  - truth: "A task whose timer was discarded as abandoned shows the D-04 flagged note the next time the user sees it, driven by the timer-state GET and cleared by a fresh start (172-07 must-have truth #2; TIMER-03 'with a flagged note'; WR-03)"
    status: failed
    reason: "The abandoned registry is now populated by `hydrateTimerState({abandoned})` (src/components/timer-bar.js:70-87) and cleared locally by `clearAbandoned` on a successful start (src/actions/timer.js:102,135), and `noteAbandoned` fires on an explicit discard (timer.js:86,100). But because the hydrate runs only inside openWorkspace (see the preceding gap), a boot/reload or login with an abandoned row never reconciles the registry, so the flagged note (src/components/timer-button.js:42-46) is NOT shown on the user's next sight of the task after a reload — it appears only after a project/workspace switch. The retirement-on-start half (server.js:5012-5018) and the clear-on-click half are correct; the read half is unreachable on load."
    artifacts:
      - path: "src/components/timer-bar.js"
        issue: "hydrateTimerState is correct but is never invoked on boot/login"
      - path: "src/actions/timer.js"
        issue: "hydrateTimer is the sole read trigger and is only reached via openWorkspace"
    missing:
      - "Drive hydrateTimerState on the boot/login funnels so the abandoned list is reconciled on the user's first sight of the workspace"
  - truth: "A member can always close a real timer — stopping (or switching away from) a timer whose project an admin archived must still close the open row (phase goal 'a member can start and stop a real timer'; TIMER-02)"
    status: failed
    reason: "`timerWriteStopEntry()` throws a keyed `TIME_ERR.archived` refusal when the task's project is archived and the actor is below admin (server.js:4890-4892). In `timerStop` the row is flipped to 'stopped' BEFORE the entry write (server.js:5054 claim, then :5061 write), so the throw rolls the whole db.tx back — the 'stopped' flip is undone and the row stays 'open'. Every retry answers 400 `archived`; the timer keeps accruing until the boot sweep abandons it at 24h WITH NO entry (server.js:5073-5079), silently losing the work. The same rollback dead-ends an over-cap `keep`/normal switch away from an archived task (server.js:4963-4969). The 172-06 client `A.timerStop` calls `stopTimerBar()` on any `!r.ok` (src/actions/timer.js:146-148), so the user sees the bar vanish while the server row remains open and the next hydrate re-mounts an un-stoppable bar — the WR-02 phantom-bar mode re-introduced through the archived path. No timer test covers an archived project (grep: no 'archived' in test/time-timer*.mjs). Fresh code review CR-02."
    artifacts:
      - path: "server.js"
        issue: "timerWriteStopEntry throws archived (4890-4892) AFTER the row flip (5054 / 4963) — the tx rollback leaves status='open' forever"
      - path: "src/actions/timer.js"
        issue: "timerStop ends the bar on the archived 400 while the server row stays open (phantom bar)"
    missing:
      - "Refuse the archived ENTRY, not the CLOSE: return { change: null } from timerWriteStopEntry on an archived project so the already-issued row flip commits and the timer closes with no entry (matching the deleted-task 'change:null' path and D-04 lost-time-over-wrong-entry semantics); the switch path can then close A and start B"
      - "A server regression case: an open timer whose project is archived stops/switch-closes with NO entry and does not leave the row open"
advisory: []
behavior_unverified_items:
  - truth: "The running bar derives elapsed from started_at with one text-node update per second and never calls render() (D-01)"
    test: "Start a timer, let it run ~90s, then hide the tab for a minute and return"
    expected: "Only the `.tb-elapsed` text node changes each visible second; the DOM elsewhere is untouched; elapsed jumps forward correctly after the hidden period with no accumulated drift"
    why_human: "The client gate pins the source shape (no accumulator variable, no render() in the tick) with regexes; no test executes the interval + DOM to observe it"
  - truth: "The bar is workspace-scoped, torn down on route change, pauses while hidden, and a same-project tab switch keeps it (D-01/WR-01)"
    test: "Start a timer, then (a) switch project tabs, (b) navigate to another project, (c) navigate back, (d) hide the tab"
    expected: "The bar does not leak an interval; the tab switch keeps the bar (WR-01 — an executable go() pin now asserts 0 stops on a tab switch and 1 on another project); the bar is absent outside the originating workspace; hidden-tab periods do not drift the readout"
    why_human: "The tab-switch/other-project teardown is now behaviorally pinned (test/time-timer-client.test.mjs:483-506 via timer-go-loader.mjs); the per-second tick and hidden-tab pause remain source-pinned only and need a real DOM session to observe"
human_verification: []
---

# Phase 172: Start/Stop Timer & Admission Policy Read — Verification Report

**Phase Goal:** A member can start and stop a real timer that persists server-side and lands as one ordinary time entry, and an instance admin can read the effective admission policy as data — the milestone's only product-code wave, sealed once.
**Verified:** 2026-12-11T18:16:19Z
**Status:** gaps_found
**Re-verification:** Yes — after the 172-04..07 gap-closure round (prior gaps all closed; two new findings from the fresh 172-REVIEW.md remain open)

## Goal Achievement

The three critical defects recorded in the PRIOR verification (old CR-01 over-cap dead-end, old CR-02 silently-deleted timer entry, old CR-03 inverted admission policy) are genuinely fixed and now pinned by tests. The fresh code review (172-REVIEW.md, committed) turned up two NEW blockers that re-open the goal in different places: the reload/login hydrate blind spot (a running timer has no bar after F5) and an archived-project stop dead-end (a member cannot close a timer and silently loses the work).

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | `time_timers` in `server.js` SCHEMA + `db-adapter.mjs` SQLITE_SCHEMA with partial unique index `time_timers_one_open`; `started_at` in `PG_EPOCH_COLUMNS` (SC1) | ✓ VERIFIED | server.js:1052-1071, db-adapter mirror test green; full suite INCLUDES db-adapter parity |
| 2 | Start on the already-running task is idempotent; explicit switch stops-then-starts (D-02) | ✓ VERIFIED | server.js:4936-4937, :4945-4971; test (g)(i) |
| 3 | Concurrent double start → exactly one open row via `isUniqueViolation`, never read-then-insert (SC1) | ✓ VERIFIED | server.js:4974-4999; test (j)(l) |
| 4 | Stop writes exactly ONE ordinary entry `{minutes,date,note:''}` through the scoped tx (never `updateDoc`) (SC2/D-03) | ✓ VERIFIED | server.js:4881-4918, :4922-4925, :5061-5062; test (b) |
| 5 | Stop entry: `max(1, round(span/60000))`, start-day dated; >1440 → named refusal with keep/discard, never silent truncation (SC2) | ✓ VERIFIED | server.js:4883-4884, :5035-5063; tests (c)(d)(e)(f)(t) |
| 6 | Stop response carries the Phase 143 ack `{revision,updatedAt,timeChanges}` (SC3 server half) | ✓ VERIFIED | server.js:14218-14222; test (b) |
| 7 | Boot sweep auto-abandons open timers past 1440 min with NO entry (D-04) | ✓ VERIFIED | server.js:5073-5075; tests (m)(n) |
| 8 | A client doc PUT while a timer runs neither conflicts nor deletes the timer row (SC3) | ✓ VERIFIED | Timer state SQL-only; test (k) |
| 9 | Row start/stop via the delegated `data-a` contract; start on B while A runs auto-switches one click (D-01/D-02) | ✓ VERIFIED | timer-button.js:26-36; task-list.js/table.js/board.js; TIME_ACTIONS pins |
| 10 | Running bar shows task name + elapsed derived from `started_at`, one text-node update/sec, never `render()` (D-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | timer-bar.js:97,131-135 (no accumulator, `barTextNode.nodeValue`, no render import); source-pinned only — no test executes the tick/DOM |
| 11 | Bar workspace-scoped, torn down on route change, paused hidden, and a same-project tab switch KEEPS it (D-01/WR-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | timer-bar.js:95-97, render.js:97-100 (`sameProject` gate); the tab-switch/other-project teardown is now an EXECUTABLE pin (client test :483-506, 0 vs 1 stops); tick/hidden-pause still source-pinned only |
| 12 | Stop client call adopts the server revision so the next PUT does not 409 (SC3 client half) | ✓ VERIFIED | api.js:912,925 `if (r.ok) adoptRevision(r.data)`; client test pin |
| 13 | A member can resolve an over-cap timer from the SPA — explicit keep/discard, retries with `decision` (TIMER-03) | ✓ VERIFIED | timer.js:63-170 (decide/retryStop/retrySwitch/timerKeep/timerDiscard); api.js:911,922 forward `decision`; server keep/discard tests (e)(f)(t) |
| 14 | The stopped timer's entry survives the SPA's next doc PUT (TIMER-02 ack; 'lands as one ordinary time entry') | ✓ VERIFIED | time-ack.js:40-78 merge leaf; store.js:333-340 mergeAck; timer.js merges r.ack on every success; executable round trip client test :205-267 (merged PUT has zero `removed`, control loses `e1`) |
| 15 | An instance admin reads the EFFECTIVE admission policy as truthful booleans + two arrays, wildcard `"*"` verbatim (ADM-02) | ✓ VERIFIED | server.js:14287-14293 `listShape`: null→{allowed:true}, empty Set→{allowed:false}, wildcard→['*'], list→sorted; admission test :50-131 (unset allowed:true, deny-all allowed:false) |
| 16 | Non-instance-admin → keyed 403; anonymous → keyed 404 (ADM-02) | ✓ VERIFIED | server.js:14284-14286; admission tests pin 404/`notFound`, 403/`operatorOnly` |
| 17 | The admission payload never contains an email/member data — booleans + two arrays only (ADM-02) | ✓ VERIFIED | server.js:14293 returns exactly `{signup,invite}`; negative email scan + key-set assertions |
| 18 | `/api/config` is unchanged — admission data not widened into it (D-06) | ✓ VERIFIED | admission custody pin green; no `/api/config` edit in the phase diff |
| 19 | New timer ids join frozen `TIME_ACTIONS`; legacy counts byte-stable; every new key lands in all five locales (TIMER-04/SC5) | ✓ VERIFIED | time-machine-pins.mjs:27-30; all 14 timer keys present in en/fr/es/de/nl (checked directly); i18n-shell/toast green. (Note: `toast.timerKept` is present but never rendered — see Anti-Patterns) |
| 20 | Timer-state GET `{running, abandoned}` scoped (workspace_id,user_id), no PII (172-04) | ✓ VERIFIED | server.js:14243-14256; tests (p)(q)(r)(s) |
| 21 | A task's prior `abandoned` rows retire on a successful start (flag clears) (172-04) | ✓ VERIFIED | server.js:5012-5018; test (v) |
| 22 | Over-cap switch carries the same keep/discard refusal as an over-cap stop (172-04) | ✓ VERIFIED | server.js:4956-4969; test (t) |
| 23 | Sub-cap `discard` refused with keyed 400, row preserved (WR-04/172-04) | ✓ VERIFIED | server.js:5040-5045; test (u) |
| 24 | Lost-insert-race null re-read → coherent 409 `timerConflict`, never a 500 (WR-07/172-04) | ✓ VERIFIED | server.js:4997-4999; test (w) |
| 25 | On load, the SPA reads the workspace timer state and hydrates it (running bar mounts after reload/login) (172-07 must-have) | ✗ FAILED | `hydrateTimer` called ONLY inside `openWorkspace` (actions.js:4123); boot (main.js:427-441) and `enterApp` (actions.js:4205) never hydrate — CR-01 (new) |
| 26 | A discarded-as-abandoned task shows the flagged note on the next sight of it, cleared by a fresh start (172-07 must-have; TIMER-03) | ✗ FAILED | registry hydrate runs only on openWorkspace; a reload/login never reconciles it, so the flag is absent after F5 (CR-01 new). Clear-on-start and retire-on-start halves are correct |
| 27 | A same-project tab switch does not tear down the running bar; another project / leaving the workspace does (WR-01) | ✓ VERIFIED | render.js:97-100 `sameProject` gate; executable go() pin asserts 0 stops on tab switch, 1 on another project (client test :483-506) |
| 28 | A task title in the start button's aria-label is single-escaped (`&amp;` never `&amp;amp;`) (WR-05) | ✓ VERIFIED | timer-button.js:35-36 raw title interpolated, one escape at render; client pin |
| 29 | `api.timerState()` is the only net-new call site; `verbs.length` reads 89 (172-07) | ✓ VERIFIED | api.js:933-936 timerState GET; i18n-core-features pin 88→89; full suite green |
| 30 | A member can always close a real timer — stopping/switching away from a timer whose project was archived still closes the open row (phase goal 'can stop a real timer'; TIMER-02) | ✗ FAILED | `timerWriteStopEntry` throws archived (server.js:4890-4892) AFTER the row flip (:5054/:4963), so the tx rolls back and the row stays 'open' forever; time silently lost at the 24h sweep — CR-02 (new); no timer test covers archived |

**Score:** 24/29 truths verified (2 present, behavior-unverified; 3 failed)

### Deferred Items

None. Phase 173 (test-only `passTokenOk` pins), 174 (reopen evidence) and 175 (gate/release) do not add a boot/login timer hydrate nor an archived-project close path; REQUIREMENTS.md Future Requirements (timer MCP tools, cross-workspace visibility, pause/resume) does not cover either.

### Advisory (New Scope, Unevidenced)

None — findings are evidenced by code and tests.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | `time_timers` DDL + start/stop routes + timer-state GET + boot sweep + admission route + listShape + archived read | ✓ VERIFIED (except archived stop — truth 30) | 1052-1071, 4930-5075, 14243-14256, 14176-14224, 14282-14294 |
| `db-adapter.mjs` | SQLITE_SCHEMA mirror + partial unique index | ✓ VERIFIED | mirror test green (full suite) |
| `src/core/time-ack.js` | Cycle-free `mergeTimeAck` leaf | ✓ VERIFIED | 40-78; imports nothing |
| `src/core/store.js` | `mergeAck` adapter reusing the leaf | ✓ VERIFIED | 333-340 |
| `src/core/api.js` | start/stop + decision + timerState; ack rides result | ✓ VERIFIED | 908-936; adoptRevision + r.ack |
| `src/actions/timer.js` | handlers + keep/discard modal + hydrate + clear/note abandoned | ✓ VERIFIED (hydrate not wired on load) | 63-170; hydrateTimer at 116-123 |
| `src/components/timer-bar.js` | running bar + reconciling `hydrateTimerState` + `clearAbandoned` | ✓ VERIFIED | 53-141 |
| `src/components/timer-button.js` | row start/stop + abandoned flag + single escape | ✓ VERIFIED | 25-46 |
| `src/shell/render.js` | `go()` teardown scoped to leaving project/slug (WR-01) | ✓ VERIFIED | 97-100 |
| `src/locales/{en,fr,es,de,nl}.json` | timer keys ×5 | ✓ VERIFIED | 14/14 timer keys in each (checked directly); `toast.timerKept` dead |
| `test/time-timer.test.mjs` | server behavior incl. timer-state/decision/retirement/lost-race | ✓ VERIFIED | 22 cases, 22 pass (focused run) |
| `test/admission-policy.test.mjs` | truthful tri-state + authz + minimization | ✓ VERIFIED | 9 cases, 9 pass |
| `test/time-timer-client.test.mjs` | SPA contract + executable CR-02 round trip + WR-01 go() pin | ✓ VERIFIED | 20 cases; round trip :205-267; go() pin :483-506 |
| `test/helpers/timer-go-loader.mjs` | resolve-hook loader driving real render.js | ✓ VERIFIED | present and used by the WR-01 pin |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `server.js` timer route | `time_timers` partial index | INSERT + `isUniqueViolation` catch | ✓ WIRED | 4974-4999 |
| `server.js` stop flow | canonical time entry | `timerWriteStopEntry` + `timerCommitDoc` scoped `update workspaces` | ✓ WIRED | 4881-4925 (normal path) |
| `api.stopTimer/startTimer` ack `timeChanges` | `store.mergeAck` → `time-ack.mergeTimeAck` → `S.data` | handlers merge before next PUT | ✓ WIRED | timer.js:83,99,133,150; executable round trip |
| over-cap refusal `r.data.decision` | keep/discard modal → api retry with `decision` | `A.timerKeep/A.timerDiscard` → pendingRetry | ✓ WIRED | timer.js:130,145,158-170; api.js:911,922 |
| `openWorkspace` | `hydrateTimer()` → `api.timerState()` → `hydrateTimerState` | lazy dynamic import | ✓ WIRED (only here) | actions.js:4122-4123 — **boot/login funnels NOT wired (truth 25)** |
| `go()` prior route | `stopTimerBar()` teardown gate | `sameProject` gate | ✓ WIRED | render.js:97-100; executable pin |
| admission route | boot-frozen `SIGNUP_DOMAINS`/`INVITE_DOMAINS` | `listShape` tri-state | ✓ WIRED (truthful) | server.js:14287-14293 |
| `timerWriteStopEntry` archived branch | close-the-row | — | ✗ NOT WIRED | branches to a throw that rolls back the flip (truth 30) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| timer bar elapsed | `barTextNode.nodeValue` | `Date.now() − started_at` (server row) | Yes | ✓ FLOWING |
| stop entry | `task.timeEntries` | `canonicalTimeEntry` inside `db.tx` | Yes | ✓ FLOWING |
| client doc entry after stop | `S.data` task timeEntries | api ack `timeChanges` → mergeAck | Yes | ✓ FLOWING (merged before next PUT) |
| admission payload | `signup`/`invite` | boot-frozen env Sets via `listShape` | Yes | ✓ FLOWING (truthful tri-state) |
| abandoned flag | `abandonedTasks` | `hydrateTimerState` (GET) + `noteAbandoned` | Yes, but only after a workspace switch | ⚠️ STATIC on load (truth 26) |
| running bar on load | `runningTimerTaskId()` | bar module state (never hydrated on boot) | No on boot/login | ✗ DISCONNECTED on load (truth 25) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Timer + admission + client contract (incl. CR-02 round trip, WR-01 go() pin) | `node --test test/time-timer.test.mjs test/admission-policy.test.mjs test/time-timer-client.test.mjs` | 51 tests / 51 pass / 0 fail | ✓ PASS |
| Full suite baseline | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | 3627 tests / 3593 pass / 0 fail / 34 skipped, exit 0 | ✓ PASS (suite green while truths 25/26/30 fail — the new defects are untested) |
| hydrateTimer call sites | `grep -n hydrateTimer src/actions/actions.js src/main.js` | only actions.js:4123 (inside openWorkspace) | ✗ CONFIRMS GAP (CR-01) |
| archived stop rollback | read server.js:4890-4892 + 5054/5061 | throw AFTER row flip → tx rollback → row stays open | ✗ CONFIRMS GAP (CR-02) |
| `toast.timerKept` references | `grep -rn timerKept src/ \| grep -v locales` | none in source | ⚠️ dead key (WR-01 new) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | `find scripts -path '*/tests/probe-*.sh'` | 0 probes declared or conventional for this phase | SKIPPED (no probes) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| TIMER-01 | 172-01, 172-04 | Server-side timer state outside the doc; partial unique index; idempotent start; explicit switch; timer-state read | ✓ SATISFIED | server.js:1052-1071, 4930-5021, 14243-14256; tests (a)(g)(i)(j)(l)(p)-(s) |
| TIMER-02 | 172-01, 172-04, 172-06 | One ordinary entry via scoped tx (not updateDoc), rounding floor 1, start-day dating, ack with adoptRevision semantics, entry survives next PUT | ⚠️ PARTIAL | Normal path + ack merge verified (tests b-f, round-trip). The archived-project stop cannot close (truth 30) — a reachable state where "stop" writes nothing AND loses the row |
| TIMER-03 | 172-02, 172-06, 172-07 | SPA start/stop + running bar; boot-sweep abandonment with a flagged note; over-cap keep/discard | ⚠️ PARTIAL | Bar/row/derivation + over-cap decision verified (truths 9-13); the flagged note and the running bar are not hydrated on load (truths 25-26) |
| TIMER-04 | 172-01, 172-02, 172-06, 172-07 | Tests for DDL mirror, race, entry write, rounding/cap/midnight, sweep, SPA contract; TIME_ACTIONS; ×5 locales; timerState call site | ✓ SATISFIED | 22 server + 9 admission + 20 client pins; TIME_ACTIONS 4 timer ids; 14 keys ×5; verbs 89 |
| ADM-02 | 172-03, 172-05 | Instance-admin GET of the effective policy as booleans/lists only, never via /api/config, never secrets, truthful tri-state | ✓ SATISFIED | server.js:14282-14294; truthful listShape; authz 403/404; minimization + custody pins |

No orphaned requirements: REQUIREMENTS.md maps exactly TIMER-01…04 and ADM-02 to phase 172, and every ID appears in a plan's `requirements` field. (Note: REQUIREMENTS.md still shows TIMER-01/TIMER-02 unchecked/"Pending" — bookkeeping lag from the plan ledger, not a code gap.)

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/actions/actions.js` / `src/main.js` | 4122 / 427-441, 4205 | `hydrateTimer` wired only into `openWorkspace` — boot + enterApp/login never hydrate | 🛑 BLOCKER | Running timer has no bar after F5/login; abandoned flag unreachable on load (CR-01 / truths 25,26) |
| `server.js` | 4890-4892 (+5054/4963) | archived refusal thrown AFTER the row flip → tx rollback leaves the timer row 'open' forever | 🛑 BLOCKER | Member cannot stop a timer on an archived project; time silently lost at the 24h sweep (CR-02 / truth 30) |
| `src/locales/*.json` + `test/time-timer-client.test.mjs` | :99 | `toast.timerKept` is present ×5 and pinned, but no source references it | ⚠️ WARNING | Dead i18n + misleading pin; the over-cap keep path toasts `toast.timerStopped` instead (WR-01 new) |
| `src/actions/actions.js` | 4122 | `const timer = await import('./timer.js')` is unguarded — a chunk-load failure rejects `openWorkspace` before hydrateViews/route reset | ⚠️ WARNING | Violates the 172-07 prohibition "never a thrown error into openWorkspace" on the import edge (WR-02 new) |
| `src/components/timer-bar.js` | 75-79 | hydrate early-returns on same taskId without comparing `startedAt` | ℹ️ INFO | Stale elapsed if the server restarted the same task's timer between hydrates (IN-01 new) |
| `src/core/time-ack.js` | 72 | `.some` called on `doc.activity` before the `Array.isArray` guard | ℹ️ INFO | Latent TypeError if `doc.activity` is a non-array truthy value (IN-02 new) |
| `src/components/timer-bar.js` | 70 | `hydrateTimerState(null)` destructures null despite the `= {}` default | ℹ️ INFO | Contained by the caller try/catch today; unsafe for other callers (IN-03 new) |

No `TBD`/`FIXME`/`XXX` debt markers in any file touched by this phase (grep clean over server.js, src/actions/timer.js, timer-bar.js, timer-button.js, src/core/api.js, time-ack.js, store.js, src/shell/render.js, src/actions/actions.js).

### Human Verification Required

Status is `gaps_found`; the two behavior-unverified truths are recorded for UAT once the blockers are closed:

1. **Bar tick discipline** — start a timer, let it run, hide the tab for a minute, return. Expected: only `.tb-elapsed` changes each visible second, no other DOM churn, the readout jumps forward with no accumulated drift.
2. **Bar teardown / workspace scoping** — start a timer, switch project tabs (bar must stay), switch to another project and back (bar must tear down then re-mount only after a hydrate), hide the tab. Deciding whether tab-switch survival (WR-01) matches D-01's "torn down on route change" is a deliberate 172-07 interpretation; confirm it is acceptable.

### Gaps Summary

The 172-04..07 gap-closure round genuinely fixed the three critical defects the prior verification recorded:

- **Over-cap keep/discard is now end-to-end.** `A.timerStop`/`A.timerStart` open a keep/discard modal on a `timerOverCap` refusal, `api.stopTimer/startTimer` forward `decision`, and the server logs a capped entry (keep) or abandons with no entry (discard), including on the switch path. The old permanent-400 dead-end is gone.
- **The stopped entry survives the next PUT.** A cycle-free `mergeTimeAck` leaf (time-ack.js) + `store.mergeAck` merge the ack's `timeChanges` into `S.data` before the debounced push, and the client suite now runs an executable ack→merge→`diffTimeEntries` round trip showing zero `removed` changes (control reproduces the loss). The phase goal "lands as one ordinary time entry" now holds on the normal path.
- **The admission read is truthful.** `listShape` maps a null (off / fail-open) door to `allowed:true`, an empty Set to `allowed:false`, the wildcard to `['*']`, and a real list sorted — off and deny-all are distinguishable by the boolean alone, with no payload widening. `/api/config` custody and the no-email minimization remain green.
- WR-01 (tab switch keeps the bar), WR-04 (sub-cap discard refused), WR-05 (single escape), WR-06 (honest stop toast) and WR-07 (lost-race 409) are also closed and pinned.

Two NEW blockers from the fresh 172-REVIEW.md remain open and re-open the goal in places the prior round did not touch:

1. **Reload/login has no timer hydrate (CR-01 new).** `hydrateTimer()` is wired only into `openWorkspace`. The boot/deep-link branch and `enterApp()` (every SPA login path) hydrate server data, prefs and views but never the timer. After F5 or a fresh login with an open server timer, `runningTimerTaskId()` is empty: the row shows START on the running task, no bottom bar mounts, and the abandoned flagged note is not reconciled — the "next time the user sees it" promise (TIMER-03) and the 172-07 "on load, hydrate" must-have are unmet. The client pin asserts the call only inside `openWorkspace`, so the blind spot is untested and green.
2. **Archived-project timers cannot be closed (CR-02 new).** `timerWriteStopEntry` throws a keyed `archived` refusal after the row has already been flipped to 'stopped' inside the stop/switch tx, so the throw rolls the flip back and the row stays 'open' forever. A member whose project an admin archived mid-timer can never stop (or switch away from) it; the time silently accrues until the 24h boot sweep abandons it with no entry, and the 172-06 client ends the bar on the 400 while the server row remains open — reintroducing the phantom-bar mode (WR-02) through the archived path. No timer test covers an archived project.

Both are fixable with small, well-scoped changes (hydrate on the boot/enterApp funnels; return `{ change: null }` on an archived project so the row flip commits with no entry) plus regression pins. The full suite is green (3627/3593/0 fail/34 skipped) — again the exact failure mode this gate guards against: the phase's own tests do not exercise the boot-hydrate path or the archived stop, so a clean gate certifies presence, not the goal.

Minor follow-ups carried from the review (non-blocking): dead `toast.timerKept` key+pin (WR-01 new), the unguarded `import('./timer.js')` in `openWorkspace` (WR-02 new), and IN-01..IN-03 robustness notes.

---

_Verified: 2026-12-11T18:16:19Z_
_Verifier: the agent (gsd-verifier)_
