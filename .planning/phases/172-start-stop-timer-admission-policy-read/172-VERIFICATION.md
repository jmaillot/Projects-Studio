---
phase: 172-start-stop-timer-admission-policy-read
verified: 2026-12-11T22:05:00Z
status: human_needed
score: 27/29 must-haves verified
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
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-08-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-08-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-09-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-09-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-10-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-10-SUMMARY.md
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
  - test/helpers/real-timer-bar-loader.mjs
  - test/i18n-core-features.test.mjs
  - test/notif-hydration.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
covered_digest: "v2:sha256:4c539b1838791a989aa8f2736e4db2142e55d42af1264423c3b6501606109582"
behavior_unverified: 2
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 24/29
  gaps_closed:
    - "On-load SPA timer hydrate (prior CR-01 / truths 25-26): postHydrate() is now the ONE workspace-entry funnel in actions.js (prefs → timer → views), wired into openWorkspace, awaitTick, both finishLogin branches, A.doJoin, A.doSignup, both main.js recovery handlers, and the boot deep-link branch as postHydrate({ timer: false }) + hydrateTimerNow() AFTER applyDeepLink (IN-06). Executable hydrate pins mount the running bar and reconcile the abandoned registry in bare Node (client test :584-612)."
    - "Archived-project timer close (prior CR-02 / truth 30): timerWriteStopEntry's archived branch now returns { change: null } (server.js:4896-4901) — the entry is refused, the CLOSE commits; server regression case (x) proves stop-close (200, stopped, no entry, no open row), switch-close, over-cap keep and the admin boundary."
    - "172-10 hygiene (WR-01/IN-01/IN-02/IN-03): dead toast.timerKept removed from all five locales (grep: 0 hits anywhere), hydrateTimerState is total for undefined/null/partial bodies and remounts on a changed started_at, mergeTimeAck tolerates a truthy non-array doc.activity."
  gaps_remaining: []
  regressions: []
behavior_unverified_items:
  - truth: "The running bar derives elapsed from started_at with one text-node update per second and never calls render() (D-01)"
    test: "Start a timer, let it run ~90s, then hide the tab for a minute and return"
    expected: "Only the `.tb-elapsed` text node changes each visible second; the DOM elsewhere is untouched; elapsed jumps forward correctly after the hidden period with no accumulated drift"
    why_human: "The client gate pins the source shape (no accumulator variable, no render() in the tick) with regexes; no test executes the interval + DOM to observe it"
  - truth: "The bar survives the live reload/deep-link/login flows end to end (D-01/WR-01/IN-06): a same-project tab switch keeps it, another project tears it down, and the boot deep-link ordering keeps the freshly hydrated bar through applyDeepLink's go()"
    test: "F5 on a deep link with an open timer; then start a timer, switch project tabs, navigate to another project and back, hide the tab"
    expected: "After F5 the running bar is mounted and the row shows STOP; the tab switch keeps the bar; another project tears it down; no teardown races the boot hydrate"
    why_human: "The pins are source-order/structure based (funnel order, boot ordering, go() gate); the live in-browser flows need a real DOM session to observe"
human_verification:
  - test: "Start a timer, let it run, hide the tab for a minute, return"
    expected: "Only .tb-elapsed changes each visible second, no other DOM churn, the readout jumps forward with no accumulated drift"
    why_human: "No test executes the interval + DOM; source-pinned only"
  - test: "F5 on a deep link with an open server timer; then start a timer, switch project tabs, navigate to another project and back, hide the tab"
    expected: "After F5 the running bar is mounted and the row shows STOP (CR-01 fix observable); the deep-link navigation does not tear down the freshly hydrated bar; the tab switch keeps the bar; another project tears it down"
    why_human: "Boot ordering (IN-06) and in-browser flows are pinned by source order only; need a real DOM session"
---

# Phase 172: Start/Stop Timer & Admission Policy Read — Verification Report

**Phase Goal:** A member can start and stop a real timer that persists server-side and lands as one ordinary time entry, and an instance admin can read the effective admission policy as data — the milestone's only product-code wave, sealed once.
**Verified:** 2026-12-11T22:05:00Z
**Status:** human_needed (re-verification after the 172-08/09/10 gap-closure wave — all prior gaps closed; only behavior-unverified human items remain)

## Goal Achievement

The three gaps from the prior verification are genuinely fixed and pinned by executable tests in the live codebase:

- **CR-01 (hydrate blind spot) — FIXED.** `postHydrate({ timer = true })` is the single exported workspace-entry funnel (src/actions/actions.js:4127-4132), folding prefs → timer → views; `hydrateTimerNow()` (actions.js:4116) is the guarded lazy import carrier (WR-02's unguarded `await import('./timer.js')` is retired). Verified call sites: `openWorkspace` (actions.js:4140), awaitTick (:4198), the 409/save-retry recovery handlers (main.js:190,206), both finishLogin branches (:4267, :4289), A.doJoin (:4475), A.doSignup (:4537), and the boot deep-link branch (main.js:437 `postHydrate({ timer: false })` + main.js:448 `hydrateTimerNow()` AFTER applyDeepLink — IN-06 ordering). The client suite contains executable hydrate pins (test/time-timer-client.test.mjs:584-612) proving `hydrateTimerState` MOUNTS the running bar and reconciles the abandoned registry (truths 25/26 behaviourally, not just structurally), plus funnel/structural pins (:481-514) and notif-hydration funnel sweep pins (green in the focused run).
- **CR-02 (archived-timer dead-end) — FIXED.** `timerWriteStopEntry`'s archived branch now returns `{ change: null }` (server.js:4896-4901, below admin), identical to the deleted-task path — the entry is refused, the caller's `stopped` flip commits. Server regression case (x) (test/time-timer.test.mjs:652-715) passed in the focused run: stop-close answers 200 with `status='stopped'`, no `timeChanges`, zero open rows, zero entries; switch-close closes A and opens B in one tx (start on the archived project still 400); over-cap `keep` closes with no entry; an owner stop still writes the ordinary entry. The START refusal and the five doc-PUT funnel archived refusals are byte-untouched (verified by reading server.js:4876-4901 and the `TIME_ERR.archived` region set).
- **172-10 hygiene — FIXED.** `toast.timerKept` is gone from all five locales (grep: 0 hits in src/ and test/); `hydrateTimerState` is total for undefined/null/partial bodies (`state || {}` destructure, timer-bar.js) and remounts on a changed `startedAt` (IN-01); `mergeTimeAck` guards `doc.activity` before `.some` (time-ack.js:81, IN-02). All three pins green.

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | `time_timers` SCHEMA + db-adapter mirror with partial unique index `time_timers_one_open`; `started_at` in `PG_EPOCH_COLUMNS` (SC1) | ✓ VERIFIED (regression: unchanged) | server.js:1052-1071; db-adapter parity in full suite |
| 2 | Start on the already-running task is idempotent; explicit switch stops-then-starts (D-02) | ✓ VERIFIED | server.js:4936-4971; tests (g)(i) |
| 3 | Concurrent double start → exactly one open row via `isUniqueViolation` (SC1) | ✓ VERIFIED | server.js:4974-4999; tests (j)(l) |
| 4 | Stop writes exactly ONE ordinary entry through the scoped tx, never `updateDoc` (SC2/D-03) | ✓ VERIFIED | server.js:4887-4925; test (b) |
| 5 | Stop entry rounding `max(1, round(span/60000))`, start-day dated; >1440 → keep/discard refusal, never silent truncation (SC2) | ✓ VERIFIED | server.js:4890-4902, 5035-5063; tests (c)(d)(e)(f)(t) |
| 6 | Stop response carries the Phase 143 ack (SC3 server half) | ✓ VERIFIED | server.js:14218-14222; test (b) |
| 7 | Boot sweep auto-abandons open timers past 1440 min with NO entry (D-04) | ✓ VERIFIED | server.js:5073-5075; tests (m)(n) |
| 8 | A client doc PUT while a timer runs neither conflicts nor deletes the timer row (SC3) | ✓ VERIFIED | Timer state SQL-only; test (k) |
| 9 | Row start/stop via delegated `data-a`; start on B while A runs auto-switches (D-01/D-02) | ✓ VERIFIED | timer-button.js:26-36; TIME_ACTIONS pins |
| 10 | Running bar shows task name + elapsed derived from `started_at`, one text-node update/sec, never `render()` (D-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | timer-bar.js source-pinned only — no test executes the tick/DOM (human item 1) |
| 11 | Bar workspace-scoped, torn down on route change, tab switch keeps it (D-01/WR-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | render.js:97-100 gate + executable go() pin (client test :483-506); live flows need a DOM session (human item 2) |
| 12 | Stop client call adopts the server revision so the next PUT does not 409 (SC3 client half) | ✓ VERIFIED | api.js adoptRevision; client pin |
| 13 | Over-cap timer resolvable from the SPA — explicit keep/discard with `decision` (TIMER-03) | ✓ VERIFIED | timer.js decide/retry paths; api.js forward `decision`; server tests (e)(f)(t) |
| 14 | The stopped entry survives the SPA's next doc PUT (TIMER-02 ack merge) | ✓ VERIFIED | time-ack.js + store.js mergeAck; executable round trip client test :205-267 |
| 15 | Admission GET reports the EFFECTIVE policy as truthful booleans + two arrays, wildcard `"*"` verbatim (ADM-02) | ✓ VERIFIED | server.js:14296-14302 `listShape` tri-state; admission tests green |
| 16 | Non-instance-admin → keyed 403; anonymous → keyed 404 (ADM-02) | ✓ VERIFIED | server authz; admission tests pin 404/403 |
| 17 | The admission payload never contains an email/member data (ADM-02) | ✓ VERIFIED | returns exactly `{signup,invite}`; negative email scan |
| 18 | `/api/config` unchanged — admission data not widened into it (D-06) | ✓ VERIFIED | custody pin green |
| 19 | New timer ids join frozen `TIME_ACTIONS`; every timer key lands in all five locales — with NO dead key (TIMER-04/SC5; 172-10 WR-01 closed) | ✓ VERIFIED | time-machine-pins green; `timerKept` grep = 0 across src/locales and test/; parity pin green |
| 20 | Timer-state GET `{running, abandoned}` scoped, no PII (172-04) | ✓ VERIFIED | server.js:14243-14256; tests (p)-(s) |
| 21 | A task's prior `abandoned` rows retire on a successful start (172-04) | ✓ VERIFIED | server.js:5012-5018; test (v) |
| 22 | Over-cap switch carries the same keep/discard refusal (172-04) | ✓ VERIFIED | server.js:4956-4969; test (t) |
| 23 | Sub-cap `discard` refused with keyed 400, row preserved (WR-04) | ✓ VERIFIED | server.js:5040-5045; test (u) |
| 24 | Lost-insert-race → coherent 409 `timerConflict`, never a 500 (WR-07) | ✓ VERIFIED | server.js:4997-4999; test (w) |
| 25 | On load — F5, deep-link boot, and every SPA login/signup/invite entry — the SPA hydrates the workspace timer state: a still-open timer mounts the bar and the row renders STOP (172-07/172-08; prior CR-01) | ✓ VERIFIED (was FAILED) | postHydrate funnel at actions.js:4127-4132 wired into all six funnels + boot (main.js:437,448 after applyDeepLink); executable mount/reconcile pins (client test :584-612) + funnel structural pins (:481-514) + notif-hydration sweep pins — all green in the focused run |
| 26 | The abandoned flagged note is reconciled on the user's first sight after reload/login and cleared by a fresh start (172-07/172-08; prior CR-01 second half) | ✓ VERIFIED (was FAILED) | `hydrateTimerState` clears-then-rebuilds the registry from the GET (timer-bar.js, "authoritative list" contract); the same hydrate funnel now runs on load; executable reconcile pin (client test :599-601) green |
| 27 | Same-project tab switch keeps the bar; another project / leaving tears it down (WR-01) | ✓ VERIFIED | render.js `sameProject` gate; executable go() pin 0 vs 1 stops |
| 28 | Start-button aria-label title is single-escaped (WR-05) | ✓ VERIFIED | timer-button.js:35-36; client pin |
| 29 | `api.timerState()` is the only net-new call site; `verbs.length` reads 89 (172-07) | ✓ VERIFIED | api.js timerState GET; i18n-core-features pin; full suite green |
| 30 | A member can ALWAYS close a real timer — stopping/switching away/over-cap-keep on an archived project closes the row with NO entry; starts still refuse; admins still log (prior CR-02) | ✓ VERIFIED (was FAILED) | `return { change: null }` at server.js:4896-4901; server case (x) four parts all pass (stop-close 200/no entry/no open row; switch-close; over-cap keep; owner still logs `minutes===1`) |
| 31 | hydrateTimerState is total for every body the api layer can produce (undefined/null/partial) and remounts on a changed started_at; mergeTimeAck tolerates a truthy non-array doc.activity (172-10 IN-01/02/03) | ✓ VERIFIED | timer-bar.js `state || {}` + startedAt compare; time-ack.js:81; three executable pins green (focused run) |

**Score:** 27/29 truths verified (2 present, behavior-unverified; 0 failed)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | timer DDL + start/stop + timer-state GET + boot sweep + admission route + archived entry-refused/close-committed | ✓ VERIFIED | 1052-1071, 4876-5075, 14243-14256, 14296-14302 |
| `src/actions/actions.js` | postHydrate funnel + guarded hydrateTimerNow + six rewired funnels | ✓ VERIFIED | 4116-4140, 4198, 4267, 4289, 4475, 4537 |
| `src/main.js` | boot deep-link ordering (IN-06) + recovery handlers on the funnel | ✓ VERIFIED | 75, 190, 206, 437, 448 |
| `src/components/timer-bar.js` | running bar + total hydrate + reconcile + IN-01 remount | ✓ VERIFIED | hydrateTimerState `state \|\| {}`, startedAt compare |
| `src/core/time-ack.js` | cycle-free merge leaf, IN-02 guard | ✓ VERIFIED | :81, :84 |
| `src/locales/{en,fr,es,de,nl}.json` | timer keys ×5, no dead key | ✓ VERIFIED | 13 keys ×5; `timerKept` removed (grep 0) |
| `test/time-timer.test.mjs` | server behavior incl. case (x) archived close | ✓ VERIFIED | case (x) at :652-715, green |
| `test/time-timer-client.test.mjs` | funnel pins + executable hydrate mount/reconcile + IN-01/02/03 pins | ✓ VERIFIED | :481-514, :584-612 |
| `test/notif-hydration.test.mjs` | funnel sweep pins (g)(h)(i) | ✓ VERIFIED | green in focused run |
| `test/helpers/real-timer-bar-loader.mjs` | real-module harness for the executable hydrate pins | ✓ VERIFIED | used by :584-612 |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `main.js` boot branch | timer hydrate AFTER `applyDeepLink` | `postHydrate({timer:false})` then `hydrateTimerNow()` | ✓ WIRED | main.js:437,448 (IN-06) |
| every SPA entry funnel | `postHydrate()` | prefs→timer→views in ONE funnel | ✓ WIRED | actions.js:4127-4132 + six call sites + two recovery sites |
| `timerWriteStopEntry` archived branch | close-the-row | `return { change: null }` → flip commits, no entry | ✓ WIRED (was NOT WIRED) | server.js:4896-4901; case (x) |
| admission route | boot-frozen domain Sets | `listShape` tri-state | ✓ WIRED | server.js:14296-14302 |
| stop ack `timeChanges` | `store.mergeAck` → `S.data` | executable round trip | ✓ WIRED | client test :205-267 |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Timer + admission + client + notif-funnel suites | `node --test test/time-timer.test.mjs test/admission-policy.test.mjs test/time-timer-client.test.mjs test/notif-hydration.test.mjs` | 65 tests / 65 pass / 0 fail (incl. case (x) archived close, hydrate mount/reconcile pins) | ✓ PASS |
| Full suite baseline | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | 3632 tests / 3598 pass / 0 fail / 34 skipped | ✓ PASS |
| `timerKept` dead key | `grep -c timerKept src/locales/*.json` + src/test sweep | 0 hits everywhere | ✓ PASS (WR-01 closed) |
| postHydrate call-site coverage | grep postHydrate/hydrateTimerNow in src/ | all six funnels + boot + 2 recovery sites wired | ✓ PASS (CR-01 closed) |
| archived branch shape | read server.js:4876-4901 | `return { change: null }` below admin; START + doc-PUT refusals untouched | ✓ PASS (CR-02 closed) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | `find scripts -path '*/tests/probe-*.sh'` | 0 probes declared or conventional for this phase | SKIPPED (no probes) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| TIMER-01 | 172-01, 172-04 | Server-side timer state; partial unique index; idempotent start; explicit switch; timer-state read | ✓ SATISFIED | truths 1-3, 20-24 |
| TIMER-02 | 172-01, 172-04, 172-06, 172-09 | One ordinary entry via scoped tx; rounding/dating; ack + adoptRevision; entry survives next PUT; a member can ALWAYS close the timer | ✓ SATISFIED (was PARTIAL) | truths 4-6, 8, 12-14, 30 — the archived dead-end is closed with case (x) |
| TIMER-03 | 172-02, 172-06, 172-07, 172-08 | SPA start/stop + running bar; hydrate on load; boot-sweep abandonment with a flagged note; over-cap keep/discard | ✓ SATISFIED (was PARTIAL) | truths 9-13, 25-26 — the boot/login hydrate blind spot is closed with the funnel + executable pins |
| TIMER-04 | 172-01, 172-02, 172-06, 172-07, 172-10 | Tests for DDL mirror, race, entry write, rounding/cap/midnight, sweep, archived close, SPA contract; TIME_ACTIONS; ×5 locales with no dead key; timerState call site | ✓ SATISFIED | 22 server + 9 admission + client pins incl. case (x) and IN-01/02/03; TIME_ACTIONS frozen; 13 keys ×5, 0 dead |
| ADM-02 | 172-03, 172-05 | Instance-admin GET of the effective policy as booleans/lists only, never via /api/config, never secrets, truthful tri-state | ✓ SATISFIED | truths 15-18 |

No orphaned requirements: REQUIREMENTS.md maps exactly TIMER-01…04 and ADM-02 to phase 172 and every ID appears in a plan's `requirements` field.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None: the prior blockers (hydrate blind spot, archived dead-end) and warnings (dead `timerKept` key, unguarded `import('./timer.js')`, IN-01/02/03 robustness) are all fixed in this wave | — | — |

No `TBD`/`FIXME`/`XXX` debt markers in any file touched by this phase.

### Human Verification Required

Status is `human_needed`: all code truths verified (0 failed); the two remaining items are behavior-dependent truths whose source pins cannot execute a real DOM session:

1. **Bar tick discipline** — start a timer, let it run ~90s, hide the tab for a minute, return. Expected: only `.tb-elapsed` changes each visible second; no other DOM churn; elapsed jumps forward with no accumulated drift.
2. **Live reload/deep-link/tab-switch flows** — F5 on a deep link with an open server timer (bar must mount, row shows STOP); then start a timer, switch project tabs (bar stays), navigate to another project and back (teardown then re-mount), hide the tab. Confirms the CR-01 fix and the IN-06 boot ordering are observable in a real browser.

### Gaps Summary

None. All three prior gaps (CR-01 hydrate blind spot, CR-02 archived-timer dead-end, plus the 172-10 hygiene warnings) are verified fixed in the live codebase with executable regression pins, and the full suite is green (3632/3598/0 fail/34 skipped). The phase goal — a member can start and stop a real timer that persists server-side and lands as one ordinary time entry, and an instance admin can read the effective admission policy as data — holds on every programmatically checkable truth; what remains is the standard end-of-phase UAT on live DOM behavior.

---

_Verified: 2026-12-11T22:05:00Z_
_Verifier: the agent (gsd-verifier)_
