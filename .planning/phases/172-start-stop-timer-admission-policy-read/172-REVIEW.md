---
phase: 172-start-stop-timer-admission-policy-read
reviewed: 2026-12-11T10:30:47Z
depth: standard
files_reviewed: 22
files_reviewed_list:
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
findings:
  critical: 3
  warning: 7
  info: 2
  total: 12
status: issues_found
---

# Phase 172: Code Review Report

**Reviewed:** 2026-12-11T10:30:47Z
**Depth:** standard
**Files Reviewed:** 22
**Status:** issues_found

## Summary

Reviewed the server-authoritative start/stop timer (migration `time_timers`, the
`POST /api/workspaces/:slug/timer` route and its two tx flows), the SPA half (bar,
row button, `api.startTimer/stopTimer`, actions handlers, route teardown) and the
new instance-admin admission-policy read, plus their test suites and the five
locale catalogues.

The layering is right: timer state is SQL-only, the partial unique index is the
sole start arbiter with an engine-neutral unique-violation classifier, the route
funnel order is correct (`requireWorkspace` → `sameOrigin` → strict body → real
membership), and `/api/config` custody holds.

Three defects are release-blocking. The largest is that the whole keep/discard
contract exists only server-side: the client ignores the `decision` payload, so a
timer that crosses the 24 h cap becomes a permanent dead end for that user — and
the related D-04 abandoned flag becomes unreachable code. Second, the stop ack is
adopted for its `revision` but its `timeChanges` are dropped, which makes the next
full-document PUT *delete* the entry the timer just wrote (silent time loss).
Third, the new admission-policy read reports the exact opposite of the effective
policy for an unset door (the default install): `{allowed:false, domains:[]}`
while every domain is in fact admitted.

## Critical Issues

### CR-01: A timer past the 24 h cap becomes a permanent dead end — the client never sends `decision`

**File:** `src/actions/timer.js:30` and `:40`; `src/core/api.js:908-923`; `server.js:4939-4946`, `server.js:4993-4997`, `server.js:14153-14158`
**Issue:** The server requires `body.decision === 'keep' | 'discard'` to resolve an
over-cap timer. `timerStop` refuses with `{overCap:true}` while `decision` is
absent (`server.js:4993`), and `timerStart` refuses a *switch* over-cap
unconditionally — it never reads `body.decision` at all (`server.js:4946`). The
route advertises the decision surface on both paths (`decision: ['keep','discard']`,
`server.js:14157`). On the client:

- `api.stopTimer()` posts only `{ action: 'stop' }` (`api.js:918`);
- `api.startTimer()` posts only `{ action: 'start', taskId }` (`api.js:911`);
- both handlers do `if (!r.ok) return toast(r.error)` (`timer.js:30`, `timer.js:40`)
  and never inspect `r.data.decision` — even though `call()` already surfaces it
  (`api.js:103` returns the whole payload as `data`).

Consequence: once a row is open longer than `TIME_MAX_MINUTES` (1440) — close the
laptop overnight, come back the next day — **stop answers 400 forever and start on
any task answers 400 forever**. The user's toast literally says "keep the time
(logs at most 24h) or discard it" with no control to do either. Only a process
restart (the boot sweep, `server.js:16010`) clears it. The comment at
`timer.js:40` ("the server preserved the row for the keep/discard decision") and the
suite's assumption at `test/time-timer.test.mjs:233` ("the client resolves
keep/discard before the switch") describe a client path that does not exist.
**Fix:**
```js
// src/core/api.js — accept the decision
async stopTimer(decision) {
  const body = decision ? { action: 'stop', decision } : { action: 'stop' };
  ...
}
// src/actions/timer.js — resolve instead of dead-ending
A.timerStop = async () => {
  const r = await api.stopTimer();
  if (!r.ok && r.data?.decision?.length) return openKeepDiscardDlg(r.data); // keep|discard → retry
  if (!r.ok) return toast(r.error);
  ...
};
```
and let `timerStart` accept/forward `decision` for the switch refusal (or, at
minimum, have the client stop-first when the switch is over-cap).

### CR-02: The timer ack is adopted for `revision` only — the next document PUT deletes the entry the timer just wrote

**File:** `src/core/api.js:130-133` and `:912`/`:921`; `src/actions/timer.js:38-46`; `src/core/store.js:181-184`; `src/core/time-entry-policy.js:284-295`
**Issue:** `adoptRevision(data)` copies `data.revision` and nothing else. Neither
handler merges `r.data.timeChanges` into `S.data`. `docSnapshot()` sends the whole
in-memory `S.data` — including each task's `timeEntries` — so the client's copy of
the task stays *without* the server-written entry for the rest of the session
(nothing re-hydrates it: the only hydration is `hydrateFromServer` on workspace
load, and the timer route never `MCP.emit`s a push). The doc-PUT funnel then treats
the omission as a deletion: "an omitted stored row is a deletion request — held
when foreign below admin, removed otherwise" (`time-entry-policy.js:160-161`,
Pass 2 at `:284-295`). The timer entry is authored with the actor's own
`member_id` (`server.js:4887`), so it is **not** held — it is removed.

Repro: log 30 min manually on task X (client holds `timeEntries:[E1]`) → run a
20 min timer on X and stop it (server appends E2; client still holds `[E1]`) → edit
anything on X or log more time → the PUT carries `[E1, new]` without E2 → the server
deletes E2 with a `{kind:'removed'}` change the client never notices
(`commitTimeEntry` only looks up entries it already knows, `store.js:307-320`).
**The 20 minutes vanish silently.** The client suite only pins the revision adopt
(`test/time-timer-client.test.mjs:110`), so nothing catches this.
**Fix:**
```js
// src/core/api.js — adopt the payload, not just the revision
function adoptTimeChanges(data) {
  const changes = Array.isArray(data?.timeChanges) ? data.timeChanges : [];
  for (const ch of changes) {
    const node = ch.subtask ? (task(ch.task)?.subtasks || []).find(s => s?.id === ch.subtask) : task(ch.task);
    if (!node) continue;
    if (ch.entry) {
      const rows = Array.isArray(node.timeEntries) ? node.timeEntries : [];
      const i = rows.findIndex(e => e?.id === ch.entry.id);
      if (i >= 0) rows[i] = ch.entry; else rows.push(ch.entry);
      node.timeEntries = rows;
    }
    if (ch.activity?.id && !D().activity.some(a => a?.id === ch.activity.id)) D().activity.unshift(ch.activity);
  }
}
```
called from `startTimer`/`stopTimer` (or extract the merge half of
`commitTimeEntry` and share it), and re-render.

### CR-03: `/api/admin/admission-policy` reports the opposite of the effective policy when a door is unset

**File:** `server.js:14199-14204` (semantics defined at `domains.js:92`)
**Issue:** `listShape` collapses `null` (door unset) and an empty `Set` (deny-all)
into the same `{ allowed: false, domains: [] }`. But `emailDomainRefusal` returns
`null` — admitted — for a null list: `if (!domains) return null; // door off —
fail-open (unset)` (`domains.js:92`). On a default install both env vars are unset,
so `SIGNUP_DOMAINS`/`INVITE_DOMAINS` are `null` and **every** domain is admitted,
while the endpoint whose stated job is "the instance-admin effective admission
policy" answers `{allowed:false, domains:[]}` — i.e. "enforced, nobody allowed".
The two opposite states are also indistinguishable on the wire, so no consumer can
recover the truth from the payload. `test/admission-policy.test.mjs:49-63` pins
this inverted mapping, so the suite protects the bug.
**Fix:** carry the tri-state explicitly and keep `allowed` truthful:
```js
const listShape = domains => {
  if (domains === null || domains === undefined) return { mode: 'off', allowed: true, domains: [] }; // fail-open
  if (domains.size === 0) return { mode: 'deny-all', allowed: false, domains: [] };
  if (isWildcardList(domains)) return { mode: 'wildcard', allowed: true, domains: ['*'] };
  return { mode: 'list', allowed: true, domains: [...domains].sort() };
};
```
(at minimum invert `allowed` for the null case and update the pin plus the route
doc block at `server.js:14182-14185`).

## Warnings

### WR-01: Any project tab switch tears down the running-timer bar while the timer keeps running

**File:** `src/shell/render.js:91-94` (call sites: `src/actions/actions.js:358-367`, `src/pages/project.js:83-89`)
**Issue:** `go()` calls `stopTimerBar()` whenever the route+params are not identical.
The project tab bar is `data-a="go"` → `go('project', { id, tab }, { tab: true })`,
and a different `tab` makes `same === false`, so **clicking Board → Table (or any
tab) kills the bar**. `runningTimerTaskId()` then returns `''`
(`timer-bar.js:50`), so the running task's row flips back to a *start* button and
the elapsed readout disappears — while the server row stays `open`. Nothing
re-mounts the bar (`startTimerBar` is only called from `A.timerStart`), so the user
has no stop affordance until a reload or until they click start on some task (which
then silently writes the hidden timer's entry via the D-02 switch).
**Fix:** scope the teardown to *leaving the workspace*, not to any route change —
e.g. `if (!same && !opt.tab) stopTimerBar()`, or compare the destination slug with
`barSlug` in `go()`.

### WR-02: Any timer failure leaves a phantom bar whose stop button can never succeed

**File:** `src/actions/timer.js:38-40`
**Issue:** `if (!r.ok) return toast(r.error)` keeps the bar on every failure. If the
timer was stopped from another tab/reload, `stop` answers `409 timerNotRunning`
(`server.js:14152`) — the bar keeps ticking forever, every stop re-fails, and the
bar has no dismiss control; only a route change or reload clears it. `409
timerConflict` (the lost switch race, `server.js:4969`) is equally unrecoverable.
**Fix:** branch on `r.status`/`r.data?.code`; on `timerNotRunning` call
`stopTimerBar(); render();`, on `timerConflict` re-hydrate and retry.

### WR-03: The D-04 abandoned flag is unreachable, and the boot sweep's discards are invisible to every client

**File:** `src/components/timer-bar.js:37-46`; `src/actions/timer.js:43`; `server.js:16010-16015`
**Issue:** `noteAbandoned()` is only called when a stop answer carries
`status === 'abandoned'`, which requires the client to send `decision: 'discard'` —
no path does (CR-01). So `abandonedTasks` / `taskFlaggedAbandoned` /
`timerAbandonedFlag` never fire in production: the whole D-04 UI half is dead code,
including its five locale keys and the three row-renderer call sites. The comment
at `server.js:16013` ("the task row flags it client-side") is false for the boot
sweep — there is no timer-state GET, so a swept timer is lost with no indication at
all. Additionally the Set is never cleared, so if the flag ever does fire it shows
"Timer discarded — ran past 24h" for the rest of the session even after the user
re-logs that time.
**Fix:** make the discard path reachable (CR-01), expose abandoned rows in a read
(workspace payload or a timer-state GET) so the flag can be hydrated and cleared on
the next accepted entry, and correct the boot-sweep comment.

### WR-04: `decision:'discard'` is accepted on a sub-cap stop and throws away real time

**File:** `server.js:4998-5004`
**Issue:** the discard branch is not gated on `spanMinutes > TIME_MAX_MINUTES`. A
`{ action: 'stop', decision: 'discard' }` on a 5-minute timer marks the row
`abandoned`, writes no entry, and answers `200 {status:'abandoned'}` — the accrued
time is discarded with no refusal. `decision` is also accepted (and silently
ignored) on `start`, so the accepted body shape does not match the semantics the
route documents (`server.js:14117-14118`).
**Fix:** validate the combination in the route before dispatching:
```js
if (body.decision !== undefined && body.action !== 'stop')
  return fail(res, 400, 'timerInvalidRequest', 'decision applies to a stop only');
```
and inside `timerStop` treat `keep`/`discard` only when the span is over cap
(otherwise ignore or 400).

### WR-05: `a11y.timerStart` is double-escaped

**File:** `src/components/timer-button.js:32`
**Issue:** `t('a11y.timerStart', { name: esc(t0.title) })` is interpolated into
`aria-label="${esc(label)}"`. A title containing `&`, `<`, `"` or `'` is escaped
twice, so the accessible name contains the literal entity text (`&amp;lt;`) that
screen readers announce. Every other surface escapes once at interpolation
(`features/time-drawer.js:156`: `esc(tMsg('a11y.logTime', { name: t.title }))`).
**Fix:** `const label = t('a11y.timerStart', { name: t0.title });`

### WR-06: The stop toast claims a duration that was never logged when the task is gone

**File:** `src/actions/timer.js:44`; `server.js:5010-5014`
**Issue:** when the task has left the document, `timerWriteStopEntry` returns
`{ change: null }` (`server.js:4882`), so no ack and no `minutes` reach the client;
the route answers `200` with just the timer. The client then renders
`fmtMinutes(stopped.minutes || 1)` → "Timer stopped — 1 min logged" although
nothing was written.
**Fix:** return an explicit `logged: false` / `minutes: 0` for that path and toast
`toast.timerDiscarded` (or dedicated copy: "timer stopped — no time logged").

### WR-07: `timerStart` can answer with no timer object → 500

**File:** `server.js:4971-4974`, consumed at `server.js:14160`
**Issue:** on the lost-insert race the catch re-reads the open row; under PG
READ COMMITTED that read can return `null` (the winner's row was stopped in
between). `{ started: null }` → `timerPayload(null ?? …)` → `timerPayload(undefined)`
throws on `row.id`, surfacing as a `500 Internal server error` (caught at
`server.js:15880`), not a coherent timer answer.
**Fix:** `if (!running) return { none: true };` (409 `timerNotRunning`) or retry the
insert once.

## Info

### IN-01: Closed timer rows are never pruned

**File:** `server.js:574-582`, `server.js:5018-5026`
**Issue:** `time_timers` only ever gains rows; `stopped`/`abandoned` rows accumulate
forever (every timer use, every boot sweep). No retention window, no delete. Low
volume, but the table grows without bound on a long-lived instance.
**Fix:** add a boot prune of terminal rows older than a retention window, or record
a retention decision in the DDL comment.

### IN-02: The abandon sweep is boot-only

**File:** `server.js:16010-16015`
**Issue:** unlike the restore reaper (`server.js:16024` interval), the timer sweep
runs once at boot. A long-running process therefore never abandons an over-cap row —
which, combined with CR-01, means a stuck over-cap timer survives for the whole
uptime instead of being cleaned up.
**Fix:** either re-run the sweep on the existing reaper tick or document the
boot-only choice and rely on CR-01's fix for the interactive path.

---

_Reviewed: 2026-12-11T10:30:47Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_