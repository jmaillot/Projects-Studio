---
phase: 172-start-stop-timer-admission-policy-read
verified: 2026-12-11T10:47:58Z
status: gaps_found
score: 14/20 must-haves verified
covered_files:
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-01-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-01-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-02-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-02-SUMMARY.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-03-PLAN.md
  - .planning/phases/172-start-stop-timer-admission-policy-read/172-03-SUMMARY.md
  - db-adapter.mjs
  - server.js
  - src/actions/timer.js
  - src/components/task-list.js
  - src/components/timer-bar.js
  - src/components/timer-button.js
  - src/core/api.js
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
  - test/i18n-core-features.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
covered_digest: "v2:sha256:9efe9db5d1ad97c079c5c6d894270b311a3f9560760dd594ca845f6c051cae3b"
behavior_unverified: 2
overrides_applied: 0
gaps:
  - truth: "A member can resolve a timer that ran past the 1440-minute cap — the named refusal surfaces an explicit keep/discard the client can act on (SC2; TIMER-03 usability)"
    status: failed
    reason: "The server refuses with `timerOverCap` + `decision:['keep','discard']` and refuses every over-cap start (switch) unconditionally, but no client path ever sends `decision`. `api.stopTimer()`/`api.startTimer()` post only `{action}`/`{action, taskId}` and both handlers do `if (!r.ok) return toast(r.error)`. Once a timer crosses 24h (laptop closed overnight), stop answers 400 forever and start on any task answers 400 forever, with a toast telling the user to keep-or-discard using controls that do not exist. Only a process restart (boot sweep) clears it. Code-review CR-01."
    artifacts:
      - path: "src/core/api.js"
        issue: "startTimer/stopTimer never send `decision` (lines ~906-923)"
      - path: "src/actions/timer.js"
        issue: "timerStart/timerStop dead-end on `!r.ok`; never inspect `r.data.decision`"
    missing:
      - "A client keep/discard decision surface (dialog or explicit two-action toast) that retries the stop with `decision: 'keep'|'discard'`"
      - "Forwarding `decision` on the switch-start refusal (or stop-first on an over-cap switch)"
  - truth: "A task whose timer was discarded as abandoned shows the D-04 flagged note the next time the user sees it (172-02 must-have; TIMER-03 'with a flagged note')"
    status: failed
    reason: "`noteAbandoned()` is called only when a stop answer carries `status === 'abandoned'`, which requires the client to send `decision:'discard'` — unreachable per CR-01. The boot-sweep abandonment (server.js:16014) has no read surface at all (no timer-state GET), so a swept timer is invisible client-side. The flag, its five locale keys and the three row-renderer call sites are dead code in production. Code-review CR-01/WR-03."
    artifacts:
      - path: "src/actions/timer.js"
        issue: "noteAbandoned only reachable via a status='abandoned' stop response (line 43)"
      - path: "src/components/timer-bar.js"
        issue: "abandonedTasks registry is never populated in production; also never cleared"
    missing:
      - "A reachable discard path (CR-01 fix) or a timer-state read that reports abandoned rows so the flag can hydrate and clear"
  - truth: "The stopped timer's entry persists as one ordinary time entry — the stop response's `timeChanges` are consumed so the SPA's next doc PUT does not delete the entry the timer just wrote (SC2/TIMER-02 ack contract; phase goal 'lands as one ordinary time entry')"
    status: failed
    reason: "`adoptRevision(data)` copies only `revision`; neither handler merges `r.data.timeChanges` into `S.data` and nothing re-hydrates after a stop. `docSnapshot()` PUTs the whole in-memory doc, and the server's `diffTimeEntries` Pass 2 removes any stored row the client omits (own-member rows are NOT held). Verified empirically: `diffTimeEntries({prev:[E1,E2], incoming:[E1], actorId:'m1'})` → `[{kind:'removed', id:'e2'}]`. Consequence: log 30 min manually on task X, run+stop a 20 min timer on X, edit anything → the 20 minutes vanish silently. Code-review CR-02; the client suite only pins the revision adopt."
    artifacts:
      - path: "src/core/api.js"
        issue: "adoptRevision ignores timeChanges (lines 130-133); startTimer/stopTimer call it and nothing else"
      - path: "src/actions/timer.js"
        issue: "no merge of timeChanges/activity after start/stop"
    missing:
      - "Merge the stop/switch ack's timeChanges into the task's timeEntries (and the activity row into D().activity), reusing the commitTimeEntry reconciliation half"
      - "A client regression test proving the entry survives the next PUT"
  - truth: "An instance admin reads the EFFECTIVE admission policy — booleans that match whether a door actually admits (ADM-02; 172-03 must-have)"
    status: failed
    reason: "`listShape` collapses `null` (door unset → `emailDomainRefusal` returns null = fail-open, every domain admitted) into `{allowed:false, domains:[]}` — the exact opposite of the truth — and makes 'off' indistinguishable from 'deny-all' on the wire. On a default install (both env vars unset) the endpoint answers 'enforced, nobody allowed' while all domains are in fact admitted. Verified empirically: `parseDomainList(undefined) === null` and `emailDomainRefusal('a@totally-open.example', null) === null`. `test/admission-policy.test.mjs:49-63` pins the inverted mapping, so the suite protects the bug. Code-review CR-03."
    artifacts:
      - path: "server.js"
        issue: "listShape at :14199-14204 reports allowed:false for a null (fail-open) list"
      - path: "test/admission-policy.test.mjs"
        issue: "the 'both doors unset report allowed:false' case pins the inversion"
    missing:
      - "Carry the tri-state (off / deny-all / wildcard / list) and keep `allowed` truthful (null → allowed:true, mode 'off')"
      - "Update the payload pin and the route doc block"
behavior_unverified_items:
  - truth: "The running bar derives elapsed from started_at with one text-node update per second and never calls render() (D-01)"
    test: "Start a timer, let it run ~90s, then hide the tab for a minute and return"
    expected: "Only the `.tb-elapsed` text node changes each visible second; the DOM elsewhere is untouched; elapsed jumps forward correctly after the hidden period with no accumulated drift"
    why_human: "The client gate pins the source shape (no accumulator variable, no render() in the tick) with regexes; no test executes the interval + DOM to observe it"
  - truth: "The bar is workspace-scoped and torn down on navigation, with a symmetric visibilitychange pair (D-01)"
    test: "Start a timer, then (a) switch project tabs, (b) navigate to another workspace, (c) navigate back"
    expected: "The bar does not leak an interval; it is absent outside the originating workspace. NOTE: the current `go()` teardown also fires on project TAB switches — confirm whether that loss of the stop affordance is acceptable"
    why_human: "Teardown/listener symmetry is only source-pinned; the tab-switch side effect (WR-01) needs a real DOM session to judge"
advisory: []
human_verification: []
---

# Phase 172: Start/Stop Timer & Admission Policy Read — Verification Report

**Phase Goal:** A member can start and stop a real timer that persists server-side and lands as one ordinary time entry, and an instance admin can read the effective admission policy as data — the milestone's only product-code wave, sealed once.
**Verified:** 2026-12-11T10:47:58Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | `time_timers` exists in both `server.js` SCHEMA and `db-adapter.mjs` SQLITE_SCHEMA with a partial unique index `time_timers_one_open on (workspace_id, user_id) where status='open'`; `started_at` is registered in `PG_EPOCH_COLUMNS` (SC1) | ✓ VERIFIED | server.js:1063-1071, db-adapter.mjs:574-582; mirror-sync test `test/db-adapter.test.mjs:244` passes (33 pass / 1 pg-live skip); `started_at` already in PG_EPOCH_COLUMNS (db-adapter.mjs:601) |
| 2 | A start on the already-running task returns the running timer (idempotent); an explicit switch stops-then-starts (D-02) | ✓ VERIFIED | server.js:4928-4931 (idempotence branch), :4939-4951 (A-stop inside the same tx); tests (i) and (g) pass over HTTP |
| 3 | A concurrent double start yields exactly one open row through `isUniqueViolation`, never read-then-insert (SC1) | ✓ VERIFIED | server.js:4954-4975 — INSERT then `catch (err) { if (!isUniqueViolation(err)) throw err; ... }`; test (j) green; test (l) pins the index + pg race net in source |
| 4 | Stop writes exactly ONE ordinary entry `{minutes, date, note:''}` through the scoped tx (`scope.run` on workspaces), never `updateDoc` (SC2/D-03) | ✓ VERIFIED | server.js:4875-4912 (`timerWriteStopEntry` → `task.timeEntries.push(entry)`), :4916-4919 (`timerCommitDoc` = `scope.run('update workspaces …')`); test (b) asserts exactly one empty-note entry, zero open rows |
| 5 | Stop entry policy: `minutes = max(1, round(span/60000))`, date = calendar day of `started_at` in actor tz; >1440 min → named refusal with `decision:['keep','discard']`, never silent truncation (SC2) | ✓ VERIFIED | server.js:4876-4879, :4992-5004, route :14153-14158; tests (c) 90s→2 / sub-minute→1, (d) over-cap refusal preserves the row, (e) keep logs the capped 1440, (f) discard abandons with no entry |
| 6 | Stop response carries the Phase 143 ack contract verbatim (`{revision, updatedAt, timeChanges}`) (SC3 server half) | ✓ VERIFIED | server.js:14166-14169; test (b) asserts integer revision + one scoped timeChange with entry + activity |
| 7 | Boot sweep auto-abandons open timers past 1440 min with NO entry written (D-04) | ✓ VERIFIED | server.js:5024-5026 + boot wiring :16014-16015; tests (m) stale row abandoned with zero entries/activity, (n) fresh row survives |
| 8 | A client doc PUT while a timer runs neither conflicts nor deletes the timer row (SC3) | ✓ VERIFIED | Timer state is SQL-only; test (k) asserts the row is byte-identical across a PUT and the subsequent stop still lands |
| 9 | Each task row offers start/stop via the delegated `data-a` contract; start on B while A runs auto-switches with no dialog (D-01/D-02) | ✓ VERIFIED | timer-button.js:25-34, inserted in task-list.js:82/328, table.js:68/103, board.js:36; `TIMER_ACTIONS` membership pinned; handlers in src/actions/timer.js |
| 10 | Running bar docked at the workspace bottom shows task name + elapsed derived from `started_at`, one text-node update per second, never `render()` (D-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | timer-bar.js:52-57, :90-99 implements exactly that (no accumulator, `barTextNode.nodeValue`, no render import); the client suite pins the SOURCE shape only — no test executes the tick/DOM |
| 11 | The bar is visible only in the workspace where the timer started, torn down on route change, paused while the tab is hidden (D-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | timer-bar.js:53-54 (`document.hidden`, `D().ws?.url !== barSlug`), :59-74 symmetric teardown, src/shell/render.js:94 `stopTimerBar()` in `go()`; source-pinned only. **Warning:** the same `go()` hook also fires on project tab switches (WR-01) — see Anti-Patterns |
| 12 | The stop client call adopts the server revision so the next debounced PUT does not 409 (SC3 client half) | ✓ VERIFIED | api.js:918-924 `if (r.ok) adoptRevision(r.data)` in `stopTimer` (and `startTimer`, for the switch ack); pinned by test/time-timer-client.test.mjs:103-111. NOTE: only `revision` is adopted — truth 15 |
| 13 | A member can actually resolve an over-cap timer from the SPA (explicit keep/discard; SC2/TIMER-03) | ✗ FAILED | No client sends `decision` (api.js:906-923); both handlers dead-end on `!r.ok` (timer.js:30/40). Over-cap = permanent 400 on stop AND on start until restart (CR-01) |
| 14 | A task whose timer was discarded as abandoned shows the D-04 flagged note the next time the user sees it (172-02 must-have; TIMER-03) | ✗ FAILED | `noteAbandoned` is reachable only via `status==='abandoned'` (timer.js:43), which requires `decision:'discard'` — unreachable; the boot sweep's abandons have no client read surface. Dead code (CR-01/WR-03) |
| 15 | The stopped timer's entry persists as one ordinary entry through the SPA's next doc PUT (TIMER-02 ack; phase goal) | ✗ FAILED | `adoptRevision` drops `timeChanges`; `docSnapshot()` PUTs the whole doc and `diffTimeEntries` Pass 2 removes the omitted own-member row. Empirically proven: `prev:[E1,E2] incoming:[E1]` → `[{kind:'removed', id:'e2'}]` (CR-02) |
| 16 | An instance admin reads the EFFECTIVE admission policy as booleans + two arrays, wildcard `"*"` verbatim (ADM-02) | ✗ FAILED | Payload is booleans + arrays and the wildcard is verbatim, but `null` (door off = fail-open) is reported `allowed:false`, inverting the effective policy on a default install; off and deny-all are indistinguishable (server.js:14199-14204; CR-03) |
| 17 | Non-instance-admin → keyed 403; anonymous → keyed 404 (ADM-02) | ✓ VERIFIED | server.js:14196-14198; tests pin 404/`notFound` and 403/`operatorOnly` with a two-key body |
| 18 | The admission payload never contains an email or member data — booleans + two arrays only (ADM-02) | ✓ VERIFIED | server.js:14204 returns exactly `{signup, invite}`; negative email scan + key-set assertions in test/admission-policy.test.mjs |
| 19 | `/api/config` is unchanged — admission data is not widened into it (D-06) | ✓ VERIFIED | `git diff 256cd55a` touches only server.js outside the route; custody test asserts no domain data in /api/config |
| 20 | New timer `data-a` ids join the frozen `TIME_ACTIONS` set with legacy pin counts byte-stable; every new key lands in all five locales in the same commit (TIMER-04/SC5) | ✓ VERIFIED | time-machine-pins.mjs:26-27; i18n-shell 30/30 + client gate green; all 12 timer keys present in en/fr/es/de/nl (checked directly) |

**Score:** 14/20 truths verified (2 present, behavior-unverified; 4 failed)

### Deferred Items

None. Phases 173 (token-gate pins, test-only), 174 (reopen evidence) and 175 (gate/release) do not address the over-cap decision path, the ack `timeChanges` merge, or admission-policy semantics; REQUIREMENTS.md's Future Requirements list (timer MCP tools, cross-workspace visibility, pause/resume) does not cover them either.

### Advisory (New Scope, Unevidenced)

None — initial (non-re-verification) run.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | `time_timers` DDL + start/stop routes + boot sweep + admission route | ✓ VERIFIED | 1063-1071, 14080-14205, 16014-16015; substantive and wired |
| `db-adapter.mjs` | SQLITE_SCHEMA mirror + partial unique index | ✓ VERIFIED | 574-582; whole-schema mirror test green |
| `test/time-timer.test.mjs` | TIMER-01/02/04 server behavior (14 cases) | ✓ VERIFIED | 14/14 pass, incl. dual-engine source pins and boot-restart sweep |
| `src/components/timer-button.js` | row start/stop + abandoned flag | ✓ VERIFIED | pure render, chip contract; abandoned flag unreachable (truth 14) |
| `src/components/timer-bar.js` | running bar, derived elapsed, teardown | ✓ VERIFIED (behavior human-check) | substantive and mounted |
| `src/actions/timer.js` | delegated handlers | ✓ VERIFIED | A.timerStart/A.timerStop; no keep/discard branch (truth 13) |
| `src/core/api.js` | startTimer/stopTimer + adoptRevision | ⚠️ PARTIAL | calls wired and adopt revision; `timeChanges` not merged (truth 15) |
| `src/locales/{en,fr,es,de,nl}.json` | timer keys ×5 | ✓ VERIFIED | 12/12 keys in each |
| `test/admission-policy.test.mjs` | authz + payload pins (9 cases) | ✓ VERIFIED | 9/9 pass — but case at :49-63 pins the inverted `allowed` |
| `test/time-timer-client.test.mjs` | SPA contract pins (12 cases) | ✓ VERIFIED | 12/12 pass (source-shape pins) |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `server.js` timer route | `time_timers` partial unique index | INSERT + `isUniqueViolation` catch | ✓ WIRED | server.js:4954-4975 (no read-then-insert arbitration) |
| `server.js` stop flow | time funnel (canonical entry) | `timerWriteStopEntry` + `timerCommitDoc` scoped `update workspaces` | ✓ WIRED | never `updateDoc`; test (b) |
| `api.stopTimer` | `POST /api/workspaces/:slug/timer` | `call('POST', …)` | ✓ WIRED | api.js:915-924; test pin |
| stop response `timeChanges` | client `S.data` | — | ✗ NOT WIRED | no merge path anywhere in src/ (CR-02) |
| `timerButton` data-a ids | `TIME_ACTIONS` | i18n-shell pin | ✓ WIRED | time-machine-pins.mjs:26-27, client test :45-58 |
| `go()` (src/shell/render.js) | `stopTimerBar()` | route-change teardown | ✓ WIRED | render.js:94 — also fires on tab switch (WR-01) |
| admission route | boot-frozen `SIGNUP_DOMAINS`/`INVITE_DOMAINS` | `isWildcardList` + `[...set].sort()` | ✓ WIRED | server.js:14199-14204 — wired, but semantics inverted for `null` (CR-03) |
| `/api/config` | admission data | — | ✓ ABSENT (by design) | custody test green (D-06) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| timer bar elapsed | `barTextNode.nodeValue` | `Date.now() − startedAt` (server row) | Yes | ✓ FLOWING |
| stop entry | `task.timeEntries` | `canonicalTimeEntry` inside `db.tx` | Yes (server) | ✓ FLOWING (client copy diverges → truth 15) |
| admission payload | `signup`/`invite` | boot-frozen env Sets | Yes (real Sets) | ⚠️ FLOWING but inverted for `null` |
| row button state | `runningTimerTaskId()` | module `barTaskId` | Yes | ✓ FLOWING (empty after any `go()`, incl. tab switch) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Server timer contract (start/stop/rounding/cap/switch/concurrency/PUT-blind/sweep) | `node --test test/time-timer.test.mjs test/admission-policy.test.mjs test/time-timer-client.test.mjs` | 35 tests / 35 pass / 0 fail | ✓ PASS |
| Dual-engine DDL mirror | `node --test test/db-adapter.test.mjs` | 34 tests / 33 pass / 1 skip (pg live) / 0 fail | ✓ PASS |
| Locale + data-a pins | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` | 30 / 30 pass | ✓ PASS |
| CR-02 repro (ack entry deleted by the next PUT diff) | `node -e "diffTimeEntries({prev:[E1,E2],incoming:[E1],actorId:'m1'})"` | `[{"kind":"removed","id":"e2"}]` | ✗ CONFIRMS GAP |
| CR-03 repro (unset door = fail-open vs `allowed:false`) | `node -e "parseDomainList(undefined) === null; emailDomainRefusal('a@totally-open.example', null)"` | list `null`, refusal `null` (admitted) | ✗ CONFIRMS GAP |
| Full suite | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | 3611 tests / 3577 pass / 0 fail / 34 skipped, exit 0 (matches the 172-03 SUMMARY claim) | ✓ PASS (suite green while 4 truths fail — the tests pin the current, defective behaviour) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | `find scripts -path '*/tests/probe-*.sh'` | 0 probes declared or conventional for this phase | SKIPPED (no probes) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| TIMER-01 | 172-01 | Server-side timer state outside the doc; partial unique index; idempotent start; explicit switch | ✓ SATISFIED | server.js:1063-1071, 4924-4980; tests (a)(g)(i)(j)(l) |
| TIMER-02 | 172-01 | One ordinary entry via scoped tx (not updateDoc), rounding floor 1, start-day dating, same `timeChanges`/`revision` ack with adoptRevision semantics | ⚠️ PARTIAL | Server half complete (tests b/c/d/e/f). Client adopts `revision` only; the entry is silently deleted by the next PUT (truth 15, CR-02) |
| TIMER-03 | 172-02 | SPA start/stop + running bar, derived elapsed, workspace scoping, boot-sweep abandonment "with a flagged note" | ✗ BLOCKED | Bar/row/derivation verified (truths 9-11); the flagged note is unreachable (truth 14) and the over-cap path dead-ends (truth 13) |
| TIMER-04 | 172-01, 172-02 | Tests for DDL mirror, race, entry write, rounding/cap/midnight, sweep, SPA contract; TIME_ACTIONS; ×5 locales | ✓ SATISFIED | 14 server + 12 client + 9 admission pins; TIME_ACTIONS membership byte-stable; all keys ×5 |
| ADM-02 | 172-03 | Instance-admin GET returning the effective policy as booleans/domain lists only, never via /api/config, never secrets, tests pinning authz + shape | ✗ BLOCKED | authz 403/404, minimization, no-email, /api/config custody all verified; the returned policy is inverted for unset doors (truth 16, CR-03) |

No orphaned requirements: REQUIREMENTS.md maps exactly TIMER-01…04 and ADM-02 to phase 172, and every ID appears in a plan's `requirements` field.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/core/api.js` | 130-133, 918 | Ack adopted partially — `revision` only, `timeChanges` dropped | 🛑 BLOCKER | Silent deletion of timer-logged time on the next PUT (CR-02 / truth 15) |
| `src/actions/timer.js` | 30, 40 | `if (!r.ok) return toast(r.error)` — refusal payload ignored | 🛑 BLOCKER | Over-cap timer is a permanent dead end; discarded-flag path unreachable (CR-01 / truths 13, 14) |
| `server.js` | 14199-14204 | `null` (fail-open) mapped to `allowed:false` | 🛑 BLOCKER | Admin reads the inverse of the effective policy on a default install (CR-03 / truth 16) |
| `src/shell/render.js` | 91-94 | Teardown scoped to "any param change", not "leaving the workspace" | ⚠️ WARNING | Any project tab switch kills the bar while the timer runs; no stop affordance until reload (WR-01) |
| `src/actions/timer.js` | 38-40 | Every failure keeps the bar (phantom bar) | ⚠️ WARNING | `409 timerNotRunning` / `409 timerConflict` leave an unstoppable ticking bar (WR-02) |
| `server.js` | 4998-5004 | `decision:'discard'` accepted on a sub-cap stop | ⚠️ WARNING | Real accrued time can be discarded with no refusal; body semantics are looser than the doc block (WR-04) |
| `src/components/timer-button.js` | 32 | `t(..., {name: esc(title)})` then `esc(label)` | ⚠️ WARNING | Double-escaped `aria-label` (entity text announced) (WR-05) |
| `src/actions/timer.js` | 44 | Stop toast claims a duration when the task left the doc | ⚠️ WARNING | "1 min logged" although nothing was written (WR-06) |
| `server.js` | 4971-4974 | Lost-race re-read may return `null` → `timerPayload(undefined)` | ⚠️ WARNING | 500 instead of a coherent 409 (WR-07) |
| `server.js` | 16010-16015 | Boot-sweep comment claims "the task row flags it client-side" | ℹ️ INFO | False: no client surface exists for swept abandons (WR-03) |
| `server.js` | 5018-5026 | Terminal timer rows never pruned; sweep is boot-only | ℹ️ INFO | Unbounded table growth; over-cap rows survive a long uptime (IN-01/IN-02) |

No `TBD`/`FIXME`/`XXX` debt markers in any file touched by this phase.

### Human Verification Required

The overall status is `gaps_found`; these two items are recorded for UAT once the gaps are closed (behaviour-unverified truths 10 and 11):

1. **Bar tick discipline** — start a timer, let it run, hide the tab for a minute, return. Expected: only the elapsed text node changes each visible second, no other DOM churn, and the readout jumps forward correctly with no accumulated drift.
2. **Bar teardown / workspace scoping** — start a timer, then switch project tabs, navigate to another workspace, and navigate back. Expected: no leaked interval and no bar outside the originating workspace. Decide explicitly whether the tab-switch teardown (WR-01) is acceptable: today Board→Table removes the only stop affordance while the server timer keeps running.

### Gaps Summary

The server half of the phase is genuinely strong and independently verified: the dual-engine `time_timers` DDL with the partial unique index as the sole start arbiter, the guarded stop/switch/keep/discard transitions inside one scoped tx, the canonical empty-note entry dated at the start day, the verbatim Phase 143 ack, the boot-sweep abandonment and the timer-blind PUT are all implemented and pinned by 14 passing HTTP-level tests.

The product still misses its goal in three places, all confirmed in code and reproduced with direct probes:

1. **The keep/discard contract exists only server-side (CR-01).** The refusal advertises `decision:['keep','discard']`, but no client call sends it. A timer that crosses 24 h cannot be stopped or replaced from the SPA — 400 forever until a restart — and the toast tells the user to exercise controls that do not exist. This also makes the D-04 abandoned flag dead code, so TIMER-03's "flagged note" is not delivered (WR-03).
2. **The stop ack is half-consumed (CR-02).** `adoptRevision` takes `revision` and drops `timeChanges`. Because the doc PUT sends the whole document and the time-entry funnel treats an omitted own-member row as a deletion, the entry the timer just wrote is silently removed on the user's next edit. The phase goal says the time "lands as one ordinary time entry" — it lands, then disappears.
3. **The admission read inverts the effective policy on a default install (CR-03).** `null` (door off, fail-open) is reported as `allowed:false`, indistinguishable from deny-all, while every domain is in fact admitted. The suite pins the inversion, so it protects the bug.

The remaining code-review findings are warnings (tab-switch teardown killing the bar's stop affordance, phantom bar on failures, un-gated discard, double-escaped aria-label, a lying stop toast, a possible 500 on the lost insert race) or informational (no row pruning, boot-only sweep). They do not by themselves negate a must-have, but WR-01/WR-02/WR-03 compound the SPA usability gaps above and should be fixed in the same closure round.

The full suite is green (3611 / 3577 pass / 0 fail / 34 skipped, exit 0), which is exactly the failure mode this verification guards against: the phase's own tests pin the inverted admission mapping and pin only the `adoptRevision` half of the ack, so a clean gate certifies presence, not the goal. The three failing criticals need code fixes plus new regression cases — not a baseline re-freeze.

---

_Verified: 2026-12-11T10:47:58Z_
_Verifier: the agent (gsd-verifier)_