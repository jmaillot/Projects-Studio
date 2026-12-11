---
phase: 172-start-stop-timer-admission-policy-read
reviewed: 2026-12-11T17:55:20Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - server.js
  - src/actions/actions.js
  - src/actions/timer.js
  - src/components/timer-bar.js
  - src/components/timer-button.js
  - src/core/api.js
  - src/core/store.js
  - src/core/time-ack.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/es.json
  - src/locales/de.json
  - src/locales/nl.json
  - src/shell/render.js
  - test/i18n-core-features.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
  - test/helpers/time-machine-pins.mjs
  - test/helpers/timer-go-loader.mjs
findings:
  critical: 2
  warning: 2
  info: 6
  total: 10
status: issues_found
---

# Phase 172: Code Review Report

**Reviewed:** 2026-12-11T17:55:20Z
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found

## Summary

Reviewed the 172-04..172-07 gap-closure diff (`1914c9c`..HEAD) against the full
context of the timer feature: the server `timerStart`/`timerStop` flows and the
new `GET /api/workspaces/:slug/timer` read, the client `timer.js`/`timer-bar.js`
hydrate + decision surface, the `time-ack.js` merge leaf, the `go()` teardown
gate, and the five locales + test pins. The server-side timer state machine and
the ack merge leaf are well-structured and defensively written (strict body,
guarded claims, scoped queries, tx-scoped mutations). The defects below are
concentrated in **where** the client hydrate is wired and in one **server-side
dead-end** the client's new "end the bar honestly" behavior now exposes.

Two critical findings block the plan's own must-have truths; the warnings are a
dead i18n key and an unguarded lazy import that can break workspace entry.

## Narrative Findings (AI reviewer)

### CR-01: Timer state is hydrated only on a workspace *switch*, never on page load or login — a running timer has no bar after F5

**Severity:** BLOCKER
**File:** `src/actions/actions.js:4122-4123`, `src/main.js:427-441`, `src/actions/actions.js:4205-4213`

**Issue:** `hydrateTimer()` has exactly one call site — inside `openWorkspace()`
(`src/actions/actions.js:4123`, reached only by `A.switchWs`, `leaveTo`, and the
create-workspace flow). The primary "on load" path does not go through
`openWorkspace`: the boot/deep-link branch (`src/main.js:427`) calls
`hydrateFromServer()` + `hydrateNotifPrefs()` + `hydrateViews()` and never
`hydrateTimer()`; the SPA login/signup/invite/await-poll paths also call
`hydrateFromServer()` and then `enterApp()` (`src/actions/actions.js:4205`),
which never hydrates the timer either.

Consequence on a reload / fresh login with a server-side open timer:
`runningTimerTaskId()` returns `''` (the bar module was never told anything),
so `timerButton()` renders **start** on every row including the one that is
actually running (`src/components/timer-button.js:26`) and no bottom bar is
mounted. The abandoned registry is likewise never populated, so the D-04
flagged note (WR-03's whole point) is unreachable after a reload. This directly
contradicts the 172-07 must-have truth "On load, the SPA reads the workspace
timer state (172-04 GET) and hydrates it: a still-running timer keeps/mounts the
bar" and the TIMER-04 adjacency "a page reload mid-timer resumes the same
elapsed value". The client test only asserts the call exists *inside*
`openWorkspace` (`test/time-timer-client.test.mjs:471-481`), so the boot/login
blind spot is untested and green.

**Fix:** hydrate from every workspace-entry funnel that does not go through
`openWorkspace`. Add it to the boot branch (`src/main.js`, after `hydrateViews()`
and after the deep-link navigation settles, so `go()`'s teardown cannot kill the
freshly mounted bar) and to `enterApp` after `go(...)`:

```js
// src/actions/actions.js — enterApp
export function enterApp(msg) {
  S.ui.auth = null;
  S.ui.errors = {};
  go(S.prefs.home || 'home');
  import('./timer.js').then(m => m.hydrateTimer()).catch(() => {}); // never breaks entry
  toast(msg);
  // ...
}
```

Better still, fold `hydrateNotifPrefs` + `hydrateTimer` + `hydrateViews` into a
single shared `postHydrate()` invoked from boot, `enterApp`, and `openWorkspace`
so the three entry paths cannot drift again — and add a pin that asserts the boot
path calls `hydrateTimer`.

---

### CR-02: Stopping (or switching away from) a timer whose project was archived is an unrecoverable dead-end — the row stays `open` and every retry 400s

**Severity:** BLOCKER
**File:** `server.js:4890-4892` (with `server.js:5040-5046`, `4956-4971`), client at `src/actions/timer.js:142-156`

**Issue:** `timerWriteStopEntry()` throws a keyed `TIME_ERR.archived` refusal when
the target task's project is archived and the actor is below admin:

```js
const project = (...).find(p => p?.id === task.project);
if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) {
  throw timerKeyedError(TIME_ERR.archived, 'That project is archived');
}
```

In both flows the row is flipped to `'stopped'`/`'abandoned'` **before** the
entry write, and the throw rolls the whole transaction back (`server.js:5054,5061`
for stop, `server.js:4963,4968` for the switch). So a member who started a timer
on task A and then had an admin archive A's project can never close it: every
`stop` and every `start`-switch returns `400 archived`, the `time_timers` row
stays `open`, and the time silently accrues until the boot sweep abandons it at
24h **with no entry** (`sweepAbandonedTimers`, `server.js:5073-5079`) — the
member's work is lost.

The 172-06 client change makes this worse, not better: `A.timerStop` now calls
`stopTimerBar()` on any `!r.ok` (`src/actions/timer.js:146-148`), so the user sees
the bar vanish while the server row is still open; the next hydrate re-mounts a
bar whose stop button can *never* succeed. That is precisely the WR-02 failure
mode the phase claims to have closed ("no phantom bar / every failure branch ends
honestly"), reintroduced through the archived path.

**Fix:** an archived project must refuse the *entry*, not the *close*. Return
`{ change: null }` instead of throwing, so the already-issued row flip commits
and the timer closes with no entry (the same "lost time is preferred over a wrong
entry" semantics D-04 already accepts for abandons):

```js
// server.js:4890 — timerWriteStopEntry
if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) {
  return { change: null }; // close the timer, never log to an archived project
}
```

`timerStop` then commits the flip with `ack = null` (`stopToast` already handles
"no entry" via `toast.timerStoppedNoTime`), and the switch path can close A and
start B. If refusing the stop is truly intended, then `timerStop` must instead
catch the archived error, keep the row flip, and return `{ stopped: open, ack:
null }` — but the timer must always be closeable.

---

## Warnings

### WR-01: `toast.timerKept` is dead i18n — its translation and its test pin assert a toast no code ever renders

**Severity:** WARNING
**File:** `src/locales/en.json:2501` (and `fr.json:2541`, `de.json:2501`, `es.json:2501`, `nl.json:2501`), `test/time-timer-client.test.mjs:99`

**Issue:** `toast.timerKept` ("Timer kept — {duration} logged (24h cap)") exists in
all five locales and is pinned as an expected key
(`test/time-timer-client.test.mjs:99`), but no source file references it
(`grep` finds only the locale entries and the test). The over-cap **keep** path
routes through `retryStop` → `stopToast`, which returns `toast.timerStopped`
because an entry was written. So the user who chooses "Keep" is told the timer was
*stopped*, the "kept" copy never ships, and the test gives false confidence that
a kept-specific surface exists. This is dead code spanning five translation
files plus a misleading assertion.

**Fix:** either render it for the keep decision, or drop the key and the pin.

```js
// src/actions/timer.js — retryStop
toast(
  decision === 'keep' && stopped.status !== 'abandoned'
    ? t('toast.timerKept', { duration: fmtMinutes(stopped.minutes || 1) })
    : stopToast(stopped, r.ack?.timeChanges),
);
```

---

### WR-02: The lazy `import('./timer.js')` in `openWorkspace` is unguarded — a chunk-load failure throws into workspace entry

**Severity:** WARNING
**File:** `src/actions/actions.js:4122-4123`

**Issue:** `hydrateTimer()` is silent by construction (try/catch around the GET,
pinned at `test/time-timer-client.test.mjs:465`), but the surrounding
`const timer = await import('./timer.js')` is not. A failed dynamic import
(stale service-worker cache, a deploy that rotated the chunk hash mid-session, a
network blip) rejects `openWorkspace` **before** `hydrateViews()`,
`history.replaceState`, and the `S.ui.route = 'home'` reset run. `A.switchWs`
awaits `openWorkspace` without a try/catch, so the rejection is unhandled and the
SPA is left half-switched: `api.workspace`/`S.data` already point at the new
workspace while `S.ui.route` still points at the old one. The 172-07 prohibition
is explicit — "The hydrate must never break workspace entry … never a thrown
error into openWorkspace" — and this path violates it.

**Fix:** guard the import; entry proceeds without a hydrated timer on failure.

```js
let timer = null;
try {
  timer = await import('./timer.js');
} catch {
  /* chunk load failed — workspace entry proceeds without a hydrated timer */
}
await timer?.hydrateTimer();
```

Add a client pin that the dynamic import is inside a try/catch (or that
`openWorkspace` still reaches `hydrateViews` when the import rejects).

---

## Info

### IN-01: `hydrateTimerState` ignores a changed `startedAt` for the same task — a stale elapsed readout

**Severity:** INFO
**File:** `src/components/timer-bar.js:75-79`

**Issue:** the hydrate early-returns whenever `runningTimerTaskId() ===
running.taskId`, without comparing `running.startedAt` to the mounted
`barStartedAt`. If the server restarted the same task's timer (new `started_at`)
between two hydrates, the bar keeps the old start epoch and derives a wrong
elapsed time until a full remount.

**Fix:** include `startedAt` in the no-op check:

```js
if (runningTimerTaskId() === running.taskId && barStartedAt === Number(running.startedAt)) return;
```

---

### IN-02: `mergeTimeAck` calls `.some` on `doc.activity` before the `Array.isArray` guard

**Severity:** INFO
**File:** `src/core/time-ack.js:72`

**Issue:** `!doc.activity?.some(a => a?.id === ch.activity.id)` guards only against
`activity` being null/undefined. If `doc.activity` is any other non-array truthy
value, `doc.activity.some` is `undefined` and the call throws `TypeError` — the
`Array.isArray` normalization only happens later at line 75. The client doc
normally carries an array, so this is a latent robustness hole in a leaf that is
also consumed by plain-node tests.

**Fix:** normalize first:

```js
if (!Array.isArray(doc.activity)) doc.activity = [];
if (ch.activity?.id && doc && !doc.activity.some(a => a?.id === ch.activity.id)) acts.push(ch.activity);
```

---

### IN-03: `hydrateTimerState(null)` throws — the `= {}` default does not cover a `null` body

**Severity:** INFO
**File:** `src/components/timer-bar.js:70`, called from `src/actions/timer.js:119`

**Issue:** `call()` returns `data = null` when a 200 body is empty or non-JSON
(`src/core/api.js:92-100`), and `hydrateTimerState(r.data)` destructures `null` →
`TypeError`. It is contained today by `hydrateTimer`'s try/catch, but the export
is unsafe for any other caller and the failure is silent (the registry stays
unreconciled). Harden the entry point so the contract doesn't depend on the
caller.

**Fix:**

```js
export function hydrateTimerState(state = {}) {
  const { running, abandoned } = state || {};
  // ...
}
```

---

### IN-04: `pendingRetry` keeps dead state and is never cleared when the decision modal is dismissed

**Severity:** INFO
**File:** `src/actions/timer.js:40,64,158-170`

**Issue:** `decide()` parks `{ retry, abandonedA }` in the module-level
`pendingRetry`. `abandonedA` is never read: the retry closures already capture
the pre-switch id (`retrySwitch(requestedId, preSwitchA)` at `:130`), so
`retrySwitch(requestedId, abandonedA)` at `:96` uses its own parameter. The
`switchAbandonedA` parameter of `decide()` is likewise never passed by any
caller. Additionally, closing the modal via the scrim/X (`closeModal`, not
`A.timerKeep`/`A.timerDiscard`) leaves `pendingRetry` populated with a stale
closure.

**Fix:** drop the `abandonedA`/`switchAbandonedA` plumbing (the closures own it),
and clear `pendingRetry` on modal dismissal (e.g. register a close hook, or reset
it at the top of `A.timerStart`/`A.timerStop`).

---

### IN-05: A sub-cap `discard` is a 400 on `stop` but a silent normal stop on `start`-switch

**Severity:** INFO
**File:** `server.js:5040-5046` vs `server.js:4956-4971`

**Issue:** `timerStop` refuses a sub-cap `discard` with a keyed 400 ("discard is
only offered past the cap") to protect already-accrued time, but `timerStart`'s
switch branch has no such guard: a sub-cap `discard` falls through to the normal
stop path and logs the entry. The client only ever sends `discard` after an
over-cap refusal, so this is not reachable from the shipped UI, but the two
routes disagree on the same decision token.

**Fix:** mirror the guard in the switch branch: `if (spanMinutes <=
TIME_MAX_MINUTES && body?.decision === 'discard') throw timerKeyedError(...)`.

---

### IN-06: `openWorkspace` resets the route to `home`, but a caller that then navigates elsewhere tears down the freshly hydrated bar

**Severity:** INFO
**File:** `src/actions/actions.js:4128-4130` (route reset), `src/actions/actions.js:3044-3046` (`leaveTo`), `src/shell/render.js:98-101`

**Issue:** `openWorkspace` hydrates the timer (mounting a bar for the new
workspace) and then sets `S.ui.route = 'home'`. `A.switchWs` calls `go('home')`,
which is a no-op teardown (`same === true`) and the bar survives. But `leaveTo`
calls `go(S.prefs.home || 'home')`; if the user's preferred home is not `'home'`,
`same === false` and `go()` runs `stopTimerBar()`, killing the bar that was just
hydrated for the destination workspace. Narrow (requires leaving a workspace with
a non-`home` preference), but it is the same "hydrate before the final
navigation" ordering hazard as CR-01.

**Fix:** hydrate after the final navigation settles (or make the hydrate remount
tolerant), so no subsequent `go()` can tear down a bar the entry just mounted.

---

_Reviewed: 2026-12-11T17:55:20Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
