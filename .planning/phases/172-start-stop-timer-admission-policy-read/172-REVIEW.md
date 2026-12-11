---
phase: 172-start-stop-timer-admission-policy-read
reviewed: 2026-12-11T19:40:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - server.js
  - src/actions/actions.js
  - src/actions/timer.js
  - src/components/timer-bar.js
  - src/core/time-ack.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - src/main.js
  - test/helpers/real-timer-bar-loader.mjs
  - test/notif-hydration.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
findings:
  critical: 0
  warning: 0
  info: 5
  total: 5
status: issues_found
---

# Phase 172: Code Review Report (incremental re-review)

**Reviewed:** 2026-12-11T19:40:00Z
**Depth:** standard
**Files Reviewed:** 14 (diff scope since `e1825fb`, plus full-context reads of `src/actions/timer.js`, `src/core/api.js`, `src/shell/render.js`)
**Status:** issues_found (info-only)

## Summary

Incremental re-review of plans 172-08/172-09/172-10: the unified `postHydrate`
entry funnel, the archived-timer entry-refusal fix (CR-02), and the WR-01 /
IN-01 / IN-02 / IN-03 advisory fold-in. Verified against the full timer
context (`timer.js`, `api.js`, `render.js` call chains) and by executing the
three affected suites: **56 tests pass, 0 fail** (`node --test
test/time-timer.test.mjs test/time-timer-client.test.mjs
test/notif-hydration.test.mjs`).

The diff is sound. All four prior Critical/Warning findings and four of six
Info findings are verifiably resolved:

- **CR-01 (no hydrate on load/login)** — resolved. Every SPA entry funnel
  (openWorkspace, awaitTick, both finishLogin branches, doJoin, doSignup)
  rides the one `postHydrate()`; the boot branch hydrates after
  `applyDeepLink` settles (IN-06 ordering respected). Pinned structurally
  (`test/time-timer-client.test.mjs` "one hydrate funnel" + "exactly six
  funnels") and executably (real-module mount/reconcile pin).
- **CR-02 (archived project = stop dead-end)** — resolved correctly.
  `timerWriteStopEntry` returns `{ change: null }` (the deleted-task
  precedent) instead of throwing, so the already-issued row flip commits and
  the timer always closes; the START refusal and the doc-PUT funnel's own
  archived rules are untouched, and admins still log (test (x), all four
  sub-cases green). No partial doc mutation precedes the early return, and
  the switch path skips `timerCommitDoc` when the ack is null.
- **WR-01 (dead `toast.timerKept`)** — resolved by removal: key dropped from
  all five locales, pin removed from `TIMER_KEYS`; `grep` confirms zero
  remaining references. The keep path honestly toasts `timerStopped` via
  `stopToast` (an entry was written).
- **WR-02 (unguarded lazy import)** — resolved. `hydrateTimerNow` wraps the
  dynamic import in `.catch(() => {})`; `openWorkspace` no longer carries an
  inline import. `api.timerState()` guards on `state.workspace?.slug`, so the
  unconditional boot call on the login screen is a no-op (no doomed network
  request).
- **IN-01/IN-02/IN-03** — resolved (startedAt compare, non-array
  `doc.activity` guard, null-body totality), each with an executable pin that
  exercises the real modules (LIFO loader-cascade in
  `test/helpers/real-timer-bar-loader.mjs` — verified: the `startsWith`
  REAL_ROOT check correctly falls bare/`virtual:` specifiers through to the
  registered chain).

Remaining findings below are info-only: three carried over unchanged from the
prior review (not re-derived, validity unchanged) and two new residuals
observed in the new diff. Nothing blocks ship.

## Narrative Findings (AI reviewer)

### IN-04: `pendingRetry` keeps dead state and is never cleared when the decision modal is dismissed _(carried over, unchanged)_

**Severity:** INFO
**File:** `src/actions/timer.js:40,64,158-170`

**Issue:** `decide()` parks `{ retry, abandonedA }` in the module-level
`pendingRetry`. `abandonedA` is never read (the retry closures already capture
the pre-switch id); closing the modal via the scrim/X (`closeModal`, not
`A.timerKeep`/`A.timerDiscard`) leaves a stale closure parked. Unchanged by
this diff.

**Fix:** drop the `abandonedA` plumbing (the closures own it), and reset
`pendingRetry` at the top of `A.timerStart`/`A.timerStop`.

---

### IN-05: A sub-cap `discard` is a 400 on `stop` but a silent normal stop on `start`-switch _(carried over, unchanged)_

**Severity:** INFO
**File:** `server.js:5040-5046` vs `server.js:4956-4971`

**Issue:** `timerStop` refuses a sub-cap `discard` with a keyed 400, but
`timerStart`'s switch branch has no such guard: a sub-cap `discard` falls
through to the normal stop path and logs the entry. Unreachable from the
shipped UI (the client only sends `discard` past the cap), but the two routes
still disagree on the same decision token. Unchanged by this diff.

**Fix:** mirror the guard in the switch branch: `if (spanMinutes <=
TIME_MAX_MINUTES && body?.decision === 'discard') throw timerKeyedError(...)`.

---

### IN-06: hydrate-before-final-navigation ordering hazard on the login funnels — the new "same is true" claim holds only because `prefs.home` is always `'home'` _(extended by this diff)_

**Severity:** INFO
**File:** `src/actions/actions.js:4222` (`enterApp` → `go(S.prefs.home || 'home')`), `src/actions/actions.js:4263-4269`, `src/shell/render.js:96-101`

**Issue:** the new funnels hydrate the timer (mounting the bar) and then call
`enterApp`, whose `go(S.prefs.home || 'home')` runs `stopTimerBar()` whenever
the target differs from the current route (`!same && !sameProject`). The
172-08 comment asserts "`same` is true, no teardown fires (IN-06)" — that
holds only under two preconditions: `S.prefs.home` is `'home'` (true today —
nothing in `src/` ever writes a non-default value) and `S.ui.route` is already
the target (true on the login flows, whose boot branch leaves `S.ui.route` at
`'home'`). If either precondition ever changes (a home-route preference ships,
or a login path lands on a non-home route), the freshly mounted bar is torn
down with no re-hydrate — the same hazard the boot branch explicitly fixed by
hydrating *after* the navigation.

**Fix:** when a home-route preference or login landing route is ever
introduced, hydrate after `enterApp`'s `go()` settles (or make `enterApp` the
funnel tail). No change required today; documenting the precondition so the
invariant cannot silently break.

---

### IN-07: the IN-01 no-op compare can never match when `running.startedAt` is falsy — `startTimerBar`'s `Date.now()` fallback defeats the epoch equality

**Severity:** INFO
**File:** `src/components/timer-bar.js:92` (compare) vs `:135` (`barStartedAt = Number(startedAt) || Date.now()`)

**Issue:** the new no-op check is `barStartedAt === Number(running.startedAt)`,
but `startTimerBar` normalizes with a fallback: for a falsy `startedAt`
(`0`, absent, unparseable) the bar stores `Date.now()` while the compare
evaluates `Number(undefined) === NaN` / `0` — never equal, so every hydrate
remounts the bar and resets the interval until the server state changes. Not
reachable with the current server (`timerPayload` always carries a real
`started_at` epoch), hence info — but the two sites use different
normalizations for the same value, so a future payload change would surface as
a per-hydrate remount loop rather than an error.

**Fix:** normalize once, e.g. compute the epoch before the guard and reuse it
for both the compare and the mount:

```js
const epoch = Number(running.startedAt) || Date.now();
if (runningTimerTaskId() === running.taskId && barStartedAt === epoch) return;
startTimerBar({ /* ..., startedAt: epoch */ });
```

---

### IN-08: `postHydrate()` in the `projects:save-error` recovery handlers now also hydrates the timer — safe today, but the recovery path is not an "entry funnel"

**Severity:** INFO
**File:** `src/main.js:190,206` (recovery re-read sites)

**Issue:** the two save-error recovery sites swapped `hydrateNotifPrefs` +
`hydrateViews` for the full `postHydrate()`, so a recovery re-read now also
runs the timer GET and `hydrateTimerState`. Verified safe: a running timer on
the server is a no-op remount-guard hit, a server-side stop ends the bar with
the same fact, and the over-cap decision flow keeps the row `open` (the GET
still reports running, so an active keep/discard modal is never invalidated).
The only cost is one extra GET per recovery. Flagged only because the funnel's
comment scopes it to "every SPA workspace-entry funnel" — these two call
sites are recovery paths, and the "exactly six" pin counts only `actions.js`,
so the main.js recovery rides the funnel without being covered by the funnel
pin. If a future change makes the timer hydrate non-idempotent (e.g. drops the
same-task/same-epoch guard), these sites become silent bar-resetters.

**Fix:** none required. When touching the funnel again, either rename the
recovery call to make its scope explicit (`postHydrate({ timer: true })` is
already the default — a comment suffices) or extend the funnel pin to cover
the main.js sites.

---

## Structural Findings (fallow)

None provided for this re-review.

## Resolution ledger (prior review findings against this diff)

| Prior ID | Status | Evidence |
|---|---|---|
| CR-01 | RESOLVED | `postHydrate` funnel at 6 entry sites + deferred boot hydrate (`src/main.js:446-448`); executable mount/reconcile pin |
| CR-02 | RESOLVED | `server.js:4894-4899` returns `{ change: null }`; test (x) covers stop-close, switch-close, over-cap keep, admin boundary |
| WR-01 | RESOLVED | `toast.timerKept` removed from all 5 locales + pin; zero references remain |
| WR-02 | RESOLVED | `hydrateTimerNow` guarded import (`src/actions/actions.js:4115`); no inline import in `openWorkspace` |
| IN-01 | RESOLVED | startedAt compare (`timer-bar.js:92`) + remount pin |
| IN-02 | RESOLVED | array-tolerant guard (`time-ack.js:78`) + junk-activity pin |
| IN-03 | RESOLVED | null-body totality (`timer-bar.js:70-78`) + pin |

---

_Reviewed: 2026-12-11T19:40:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
