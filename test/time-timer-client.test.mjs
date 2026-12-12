/* =====================================================================
   PHASE 172 CLIENT GATE (172-02, TIMER-03/TIMER-04 client half,
   D-01/D-02): static client-source assertions for the SPA timer
   surfaces — the creation-gate-client precedent (the client has no DOM
   test harness, so the contract is pinned as source assertions plus
   real 5-catalogue key-presence checks).

   The server side (start/stop/switch semantics, ack contract) is
   covered by test/time-timer.test.mjs (172-01). This suite pins the
   TRACER SLICE: both data-a ids inside the frozen TIME_ACTIONS set
   (the i18n-shell :433 walk is the enforcement engine — this suite
   does not duplicate it), the bar markup, the api.js start/stop call
   sites, the stop adoptRevision (Pitfall 3 / T-172-08 — the stop must
   NOT join the deliberate-skip family), and the same-commit ×5 locale
   keys (the i18n-toast :311 verb shape).
   ===================================================================== */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import en from '../src/locales/en.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };
import nl from '../src/locales/nl.json' with { type: 'json' };
import de from '../src/locales/de.json' with { type: 'json' };
import es from '../src/locales/es.json' with { type: 'json' };

import { TIME_ACTIONS, splitActionSites } from './helpers/time-machine-pins.mjs';
import { mergeTimeAck } from '../src/core/time-ack.js';
import { diffTimeEntries } from '../src/core/time-entry-policy.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const src = rel => readFileSync(`${ROOT}/${rel}`, 'utf8');

/* 172-07 (WR-01): the executable go() pin's harness — the REAL
   src/shell/render.js loaded through test/helpers/timer-go-loader.mjs.
   Static imports above resolve before this registers; the loader chain
   applies to the dynamic import inside the WR-01 test below. */
/* 172-08 Task 3: the executable hydrate pin dynamically imports the REAL
   timer-bar.js. The customization-hook chain runs LIFO (last registered
   runs first), and timer-go-loader's timer-bar stub is keyed on the resolved
   path for ANY parent — so real-timer-bar-loader must be registered LAST to
   run FIRST and short-circuit the hydrate pin's graph to the real modules
   before the stub can match. virtual-icons-loader (between the two)
   resolves virtual:icons inside the real icons.js; the go-loader's stubs
   keep applying to the render.js import chain exactly as in 172-07. */
register(new URL('./helpers/timer-go-loader.mjs', import.meta.url), import.meta.url);
register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url), import.meta.url);
register(new URL('./helpers/real-timer-bar-loader.mjs', import.meta.url), import.meta.url);

/* 172-07: DOM shims for the WR-01 pin. render() runs once inside go() after
   the teardown gate and touches the DOM unguarded — `$('#app').innerHTML`,
   `$('#layer').innerHTML`, `document.getElementById('sr-live')`,
   `innerWidth < 900`, `afterRender()`. `$` MUST return a stub element (a
   null `$` throws at the innerHTML writes). Installed at module load, in
   the MAIN thread (a register() hook module runs in a worker thread, so
   the loader cannot set these globals itself). */
const goEl = () => ({
  innerHTML: '',
  textContent: '',
  style: {},
  dataset: {},
  classList: { add() {}, remove() {} },
  setAttribute() {},
  getAttribute: () => null,
  appendChild() {},
  remove() {},
  focus() {},
  scrollTop: 0,
  scrollLeft: 0,
  querySelector: () => ({ appendChild() {} }),
});
globalThis.innerWidth = 1400;
globalThis.window = {
  innerWidth: 1400,
  addEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  location: { pathname: '/', search: '', hash: '' },
  history: { pushState() {}, replaceState() {} },
};
globalThis.location = globalThis.window.location;
globalThis.history = globalThis.window.history;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.document = {
  title: '',
  activeElement: null,
  hidden: false,
  getElementById: () => goEl(),
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => goEl(),
  createTextNode: text => ({ nodeValue: text }),
  body: goEl(),
  documentElement: goEl(),
  addEventListener() {},
  removeEventListener() {},
};

const ROW_RENDERERS = ['src/components/task-list.js', 'src/views/table.js', 'src/views/board.js'];

const TIMER_KEYS = [
  ['a11y.timerStart', ['name']],
  ['a11y.timerStop', []],
  ['a11y.timerBar', ['name']],
  ['toast.timerStarted', ['title']],
  ['toast.timerStopped', ['duration']],
  ['toast.timerDiscarded', []],
  ['toast.timerStoppedNoTime', []],
];
const LOCALES = { 'en.json': en, 'fr.json': fr, 'es.json': es, 'de.json': de, 'nl.json': nl };

test('the timer data-a ids join the frozen TIME_ACTIONS set (legacy counts byte-stable, D-21)', () => {
  assert.ok(TIME_ACTIONS.has('timerStart'), 'timerStart is outside the frozen set');
  assert.ok(TIME_ACTIONS.has('timerStop'), 'timerStop is outside the frozen set');
  assert.ok(TIME_ACTIONS.has('timerKeep'), 'timerKeep is outside the frozen set (172-06: the over-cap keep button)');
  assert.ok(TIME_ACTIONS.has('timerDiscard'), 'timerDiscard is outside the frozen set (172-06: the over-cap discard button)');
  // the partition helper (the engine behind the legacy 634 pin) must route the
  // new ids to the time side — the button/bar markup stays LITERAL data-a
  for (const f of ['src/components/timer-button.js', 'src/components/timer-bar.js']) {
    const { legacy, time } = splitActionSites(src(f));
    assert.ok(time.length > 0, `${f} carries no frozen time id`);
    for (const id of time) assert.ok(TIME_ACTIONS.has(id), `${id} in ${f} is outside the frozen set`);
    assert.ok(
      legacy.every(id => !TIME_ACTIONS.has(id)),
      `${f} leaked a time id into the legacy count`,
    );
  }
});

test('timer-button mirrors the chip contract: esc/t/ic imports, frozen data-a + data-id + aria-label', () => {
  const button = src('src/components/timer-button.js');
  assert.match(button, /import \{ esc \} from '\.\.\/core\/utils\.js';/);
  assert.match(button, /import \{ t.*\} from '\.\.\/core\/i18n\.js';/);
  assert.match(button, /import \{ ic \} from '\.\.\/core\/icons\.js';/);
  assert.match(button, /data-a="timerStart"/);
  assert.match(button, /data-a="timerStop"/);
  assert.match(button, /data-id="\$\{esc\(/);
  assert.match(button, /aria-label="\$\{esc\(/);
  /* WR-05 (172-07): the a11y.timerStart interpolation carries the RAW task
     title — exactly ONE escape, at render (`aria-label="${esc(label)}"`,
     pinned above). Escaping inside the interpolation too would render
     `&amp;amp;` in the accessible name for a title containing & or <. */
  const startCall = button.match(/t\('a11y\.timerStart', \{ name: ([^}]+) \}\)/);
  assert.ok(startCall, 'the timerStart aria-label interpolation is missing');
  assert.doesNotMatch(startCall[1], /esc\(/, 'WR-05: the interpolation must carry the RAW title — the single escape happens at render');
  // the render module stays pure — the handlers ride src/actions/timer.js
  // (the actions/subtasks.js lazy-chunk precedent): an A-assignment here would
  // hit the actions.js cycle while A is still in TDZ (full-suite-caught)
  assert.doesNotMatch(button, /from '\.\.\/actions\/actions\.js'/);
  const handlers = src('src/actions/timer.js');
  assert.match(handlers, /import \{ A \} from '\.\/actions\.js';/);
  assert.match(handlers, /A\.timerStart = async/);
  assert.match(handlers, /A\.timerStop = async/);
  // D-02: the start control always calls start — the server stops the running
  // timer implicitly; the UI never asks and never confirms (no confirm dialog)
  assert.doesNotMatch(handlers, /confirmDlg|confirm\(/);
});

test('every timeChip row renderer offers the start/stop control beside the time metadata', () => {
  for (const f of ROW_RENDERERS) {
    const text = src(f);
    assert.match(text, /timeChip\(/, `${f} renders timeChip`);
    assert.match(text, /timerButton\(/, `${f} offers no timer control`);
    assert.match(text, /timer-button\.js'/, `${f} does not import timer-button`);
  }
});

test('the running bar markup exists: docked at the workspace bottom, stop control, single elapsed text node', () => {
  const bar = src('src/components/timer-bar.js');
  assert.match(bar, /timerbar/);
  assert.match(bar, /data-a="timerStop"/);
  assert.match(bar, /createTextNode\(/, 'the elapsed value must be ONE text node (D-01)');
  assert.match(bar, /document\.body\.appendChild\(barEl\)/);
  assert.match(bar, /setInterval\(barTick, 1000\)/);
  assert.match(bar, /export function startTimerBar\(/);
  assert.match(bar, /export function stopTimerBar\(/);
});

test('api.js wires start/stop to the 172-01 timer route; stop adopts the server revision (T-172-08)', () => {
  const api = src('src/core/api.js');
  assert.match(api, /async startTimer\(taskId, decision\) \{/);
  assert.match(api, /action: 'start', taskId/);
  assert.match(api, /\/timer`/, 'no POST to the timer route');
  const stopBlock = api.match(/async stopTimer\(decision\) \{[\s\S]*?\n {2}\},/);
  assert.ok(stopBlock, 'api.stopTimer is missing');
  assert.match(stopBlock[0], /if \(r\.ok\) adoptRevision\(r\.data\);/, 'the stop call MUST adopt the revision (Pitfall 3)');
  // 172-06 (CR-01): the decision rides the EXISTING POST body — never a second call site
  assert.match(api, /\.\.\.\(decision \? \{ decision \} : \{\}\)/, 'the decision must spread into the body conditionally');
});

test('every timer key lands in all five locales in the same commit with stable interpolation', () => {
  for (const [key, vars] of TIMER_KEYS) {
    const expected = [...vars].sort().join(',');
    for (const [name, cat] of Object.entries(LOCALES)) {
      const value = cat[key];
      assert.ok(typeof value === 'string' && value.length > 0, `${key} is missing from ${name}`);
      const seen = [...value.matchAll(/\{(\w+)\}/g)]
        .map(m => m[1])
        .sort()
        .join(',');
      assert.equal(seen, expected, `${key} interpolation drift in ${name}`);
    }
  }
});

/* =====================================================================
   172-06 Task 1 — the CR-02 executable round trip (T-172-18). The
   server's stop/switch ack `timeChanges` MUST be merged into the doc
   before the SPA's next whole-doc PUT, or the server's
   delete-on-omission diff (diffTimeEntries Pass 2, the CR-02 oracle)
   would erase the entry the timer just wrote.
   ===================================================================== */

test('CR-02 round trip — the ack merges into the doc and the entry survives diffTimeEntries; the un-merged control loses it', () => {
  /* (2) the server-stop ack — the shape stated inline, never read from
     production code (server.js mergeClientDoc timeAck contract). */
  const ack = {
    timeChanges: [
      {
        task: 't1',
        subtask: null,
        id: 'e1',
        entry: { id: 'e1', memberId: 'm1', minutes: 25, date: '2026-12-11', note: '', created: 1, updated: 1 },
        activity: { id: 'a1', verb: 'loggedTimeOn' },
      },
    ],
  };
  /* (3) fixture — runs the NO-targetId path (the mergeAck adoption shape) */
  const doc = { tasks: [{ id: 't1', timeEntries: [] }], activity: [] };
  const taskNode = tid => doc.tasks.find(x => x.id === tid);
  mergeTimeAck(ack.timeChanges, { doc, taskNode });
  assert.deepEqual(doc.tasks[0].timeEntries, [ack.timeChanges[0].entry], 'fixture: the ack entry landed in the task');
  assert.equal(doc.activity.length, 1, 'fixture: the ack activity landed');
  assert.equal(doc.activity[0].id, 'a1', 'fixture: the ack activity id');
  /* (4) idempotency — re-merging the same timeChanges must not duplicate */
  mergeTimeAck(ack.timeChanges, { doc, taskNode });
  assert.equal(doc.tasks[0].timeEntries.length, 1, 'a re-merge never duplicates the entry (keyed by entry.id)');
  assert.equal(doc.activity.length, 1, 'a re-merge never duplicates the activity');

  /* LOAD-BEARING — the two diffs below are the CR-02 oracle; (2)–(4) are
     the fixture. A red run here names the CR-02 regression directly. */
  /* (5) THE CR-02 PROOF: the merged doc is what docSnapshot() would PUT —
     the entry must survive the server's delete-on-omission diff. */
  const put = diffTimeEntries({
    prev: [ack.timeChanges[0].entry],
    incoming: doc.tasks[0].timeEntries,
    actorId: 'm1',
    isAdmin: false,
    today: '2026-12-11',
    stamp: () => 2,
    mint: () => 'e_x',
  });
  assert.equal(put.ok, true, 'CR-02: the merged doc must PUT cleanly');
  assert.ok(
    put.changes.every(c => c.kind !== 'removed'),
    'CR-02 REGRESSION: the server would DELETE the timer entry — the stop/switch ack was not merged into the doc before the PUT',
  );
  /* (6) THE CONTROL (the repro): the un-merged doc (an empty timeEntries —
     what docSnapshot() sends without the merge) MUST report the removal.
     If this fails, the oracle is broken, not fixed. */
  const control = diffTimeEntries({
    prev: [ack.timeChanges[0].entry],
    incoming: [],
    actorId: 'm1',
    isAdmin: false,
    today: '2026-12-11',
    stamp: () => 2,
    mint: () => 'e_x',
  });
  assert.equal(control.ok, true, 'CR-02 control: the un-merged PUT must still diff cleanly');
  assert.ok(
    control.changes.some(c => c.kind === 'removed' && c.id === 'e1'),
    'CR-02 control broken: the un-merged doc no longer reproduces the removal — the oracle is not defending anything',
  );
});

test('the ack merge lives in a cycle-free leaf; every success path merges before it toasts (T-172-18/T-172-23)', () => {
  const api = src('src/core/api.js');
  /* T-172-23: api.js must NEVER import store.js — store.js imports api.js,
     so the reverse edge closes a module cycle and mergeTimeAck would be
     undefined at first call on a load-order unlucky boot. */
  assert.doesNotMatch(api, /from '\.\/store\.js'/, 'api.js must never import from store.js (module cycle)');
  const store = src('src/core/store.js');
  assert.match(store, /export function mergeAck\(/, 'the store ack adapter is missing');
  assert.match(store, /import \{ mergeTimeAck \} from '\.\/time-ack\.js';/, 'the store must reuse the leaf');
  const handlers = src('src/actions/timer.js');
  const mergeCalls = [...handlers.matchAll(/mergeAck\(/g)].length;
  assert.ok(mergeCalls >= 2, 'every successful stop AND start merges the ack (found ' + mergeCalls + ' merge sites)');
  /* TIMER-04 concurrency: the timer handlers mutate S.data synchronously and
     rely on the existing debounced push — never a second putWorkspace. */
  assert.doesNotMatch(handlers, /putWorkspace/, 'the timer handlers must never issue a putWorkspace');
  assert.match(api, /r\.ack = \{ timeChanges: r\.data\?\.timeChanges \|\| \[\] \};/, 'the ack must ride the call() result');
});

/* =====================================================================
   172-06 Task 2 — the over-cap keep/discard decision surface (CR-01)
   and the honest failure branches (WR-02/WR-06).
   ===================================================================== */

const DECISION_KEYS = [
  ['modal.timerOverCap.title', []],
  ['modal.timerOverCap.body', ['duration']],
  ['act.timerKeep', []],
  ['act.timerDiscard', []],
];

test('the decision-surface keys land in all five locales in the same commit with stable interpolation', () => {
  for (const [key, vars] of DECISION_KEYS) {
    const expected = [...vars].sort().join(',');
    for (const [name, cat] of Object.entries(LOCALES)) {
      const value = cat[key];
      assert.ok(typeof value === 'string' && value.length > 0, `${key} is missing from ${name}`);
      const seen = [...value.matchAll(/\{(\w+)\}/g)]
        .map(m => m[1])
        .sort()
        .join(',');
      assert.equal(seen, expected, `${key} interpolation drift in ${name}`);
    }
  }
});

test('an over-cap refusal opens a keep/discard decision modal that retries with the exact decision (CR-01)', () => {
  const handlers = src('src/actions/timer.js');
  /* the refusal surfaces a MODAL, never a bare toast dead-end */
  assert.match(handlers, /openModal\(\{\s*type: 'custom'/, 'the refusal must open the custom modal host');
  assert.match(handlers, /A\.timerKeep = /, 'the keep handler is missing');
  assert.match(handlers, /A\.timerDiscard = /, 'the discard handler is missing');
  assert.match(handlers, /data-a="timerKeep"/, 'the modal body must carry the keep control');
  assert.match(handlers, /data-a="timerDiscard"/, 'the modal body must carry the discard control');
  assert.match(handlers, /retry\('keep'\)/, 'keep must retry with the exact decision');
  assert.match(handlers, /retry\('discard'\)/, 'discard must retry with the exact decision');
  /* NO cancel control in the body: the per-open-modal scrim already carries
     data-a="closeModal" (drawer.js) — a body cancel would be redundant AND a
     new legacy data-a occurrence that bumps the frozen 634 count. */
  const body = handlers.match(/const body =\s*`[\s\S]*?`;/);
  assert.ok(body, 'the decision modal body is missing');
  assert.doesNotMatch(body[0], /closeModal/, 'the body must not add a legacy closeModal site');
  /* the retry re-enters the SAME api call sites (verbs.length stays 88) */
  assert.match(handlers, /api\.stopTimer\(decision\)/, 'the stop retry re-posts through api.stopTimer');
  /* SWITCH-RETRY WIRING: the requested task id travels through the closure —
     the retry starts the REQUESTED task (the clicked button), never the
     refusal payload's running task. */
  assert.match(handlers, /api\.startTimer\(requestedId, decision\)/, 'the switch retry must start the REQUESTED id');
  /* the abandoned flag reads the RUNNING task A: the refusal payload carries
     it at r.data.timer.taskId (r.data.taskId is undefined on that shape); for
     a switch, A is captured from the PRE-switch running state. */
  assert.match(handlers, /runningTimerTaskId\(\)/, 'the pre-switch running task must be captured before the call');
  assert.match(handlers, /r\.data\?\.timer\?\.taskId/, 'the discard flag reads the running task from r.data.timer.taskId');
  assert.doesNotMatch(handlers, /r\.data\?\.taskId/, 'r.data.taskId is undefined on the refusal payload — never flag it');
});

test('every failure branch ends honestly — no phantom bar, no claimed duration without an entry (WR-02/WR-06)', () => {
  const handlers = src('src/actions/timer.js');
  const stopFn = handlers.match(/A\.timerStop = async[\s\S]*?\n\};/);
  assert.ok(stopFn, 'A.timerStop is missing');
  /* WR-02: a plain failure (409 timerNotRunning / timerConflict — no decision)
     ends the bar BEFORE the keyed toast, never a silent dead bar. */
  assert.match(stopFn[0], /stopTimerBar\(\);\s*return toast\(r\.error\);/, 'a plain stop failure must end the bar before the toast');
  /* the over-cap refusal keeps the bar — the server preserved the row */
  assert.match(stopFn[0], /r\.data\?\.decision\) return decide\(r, retryStop\)/, 'the over-cap stop must open the decision modal');
  /* WR-06: a stop with no written entry (the task left the doc) never claims a duration */
  assert.match(handlers, /toast\.timerStoppedNoTime/, 'the no-time stop must use the neutral toast, never a claimed duration');
});

/* =====================================================================
   172-02 Task 2 — the full D-01 bar discipline. These five pins are
   the RED half of the task's tdd cycle: written against the Task-1
   minimal bar, they fail until the bar hardens (visible-tab-only
   symmetric visibilitychange pair, go() route teardown, workspace
   scoping). The tick body is extracted so the pins bind the TICK, not
   the file.
   ===================================================================== */
const barTickBody = () => {
  const bar = src('src/components/timer-bar.js');
  const m = bar.match(/const barTick = \(\) => \{[\s\S]*?\n\};/);
  assert.ok(m, 'barTick is missing');
  return m[0];
};

test('the tick updates exactly ONE text node from now − started_at — no accumulator, no render()', () => {
  const tick = barTickBody();
  assert.match(tick, /barTextNode\.nodeValue = fmtMinutes\(/, 'the tick must move the ONE elapsed text node');
  assert.match(tick, /Date\.now\(\) - barStartedAt/, 'elapsed must derive from the server started_at (T-172-06)');
  assert.doesNotMatch(tick, /render\(/, 'the tick never re-renders the shell (D-01)');
  assert.doesNotMatch(tick, /\+=/, 'no accumulating counter inside the tick');
  assert.doesNotMatch(src('src/components/timer-bar.js'), /let barElapsed/, 'no stored elapsed counter (derivation only)');
});

test('the document.hidden guard skips the tick while hidden; the visibilitychange pair is symmetric', () => {
  const bar = src('src/components/timer-bar.js');
  assert.match(bar, /const barTick = \(\) => \{\s*if \(document\.hidden\) return;/, 'the guard must be the FIRST check in the tick');
  assert.match(bar, /document\.addEventListener\('visibilitychange', barVisibleHandler\)/, 'the listener registers on start');
  assert.match(bar, /removeEventListener\('visibilitychange', barVisibleHandler\)/, 'the listener is removed on stop (startAwaitPoll symmetry)');
});

test('teardown clears the interval, removes the listener and the element; go() tears down on route change', () => {
  const bar = src('src/components/timer-bar.js');
  const stop = bar.match(/export function stopTimerBar\(\) \{[\s\S]*?\n\}/);
  assert.ok(stop, 'stopTimerBar is missing');
  assert.match(stop[0], /clearInterval\(barTimer\)/, 'the interval must die');
  assert.match(stop[0], /removeEventListener\('visibilitychange', barVisibleHandler\)/, 'the listener must die');
  assert.match(stop[0], /barEl\.remove\(\)/, 'the element must die');
  const goSrc = src('src/shell/render.js');
  assert.match(
    goSrc,
    /ROUTE_TEARDOWN\[S\.ui\.route\]\?\.\(\);[^}]{0,200}?stopTimerBar\(\)/,
    'go() must invoke the bar teardown on route change — no leaked interval',
  );
});

test('the bar is workspace-scoped — a different workspace never keeps it (SC4)', () => {
  const bar = src('src/components/timer-bar.js');
  assert.match(bar, /barSlug/, 'the bar records the workspace it started in');
  assert.match(bar, /D\(\)\.ws\?\.url !== barSlug/, 'a slug mismatch tears the bar down (the store keeps the slug in ws.url)');
});

test('elapsed never drifts across a hidden period — the derivation re-reads started_at each visible tick', () => {
  const bar = src('src/components/timer-bar.js');
  assert.match(barTickBody(), /Date\.now\(\) - barStartedAt/, 'derivation, never a counter');
  assert.doesNotMatch(bar, /barElapsed \+=|barStartedAt \+=/, 'no drift source: nothing accumulates');
});

/* =====================================================================
   172-02 Task 3 — the D-04 flagged note. A task whose timer the
   server reported as discarded-as-abandoned (status 'abandoned') is
   flagged beside the row's time metadata in every timer row renderer;
   the chip pattern (no new grid track), chip copy discipline, ×5
   locale key.
   ===================================================================== */

test('the abandoned-timer flagged note renders in every timer row renderer, chip pattern (D-04)', () => {
  for (const f of ROW_RENDERERS) {
    const text = src(f);
    assert.match(text, /timerAbandonedFlag\(/, `${f} renders no abandoned flag`);
    assert.match(text, /timerAbandonedFlag, timerButton|timerButton, timerAbandonedFlag/, `${f} does not import the flag`);
  }
  const button = src('src/components/timer-button.js');
  assert.match(button, /export function timerAbandonedFlag\(/, 'the flag renderer is missing');
  assert.match(button, /ic\('flag', 11\)/, 'the flag must be the small flag icon, chip pattern');
  assert.match(button, /taskFlaggedAbandoned\(t0\.id\)/, 'the flag reads the session abandoned registry');
  const handlers = src('src/actions/timer.js');
  assert.match(handlers, /stopped\.status === 'abandoned'\) noteAbandoned\(/, 'the stop handler registers the abandon');
  for (const name of Object.keys(LOCALES)) assert.ok(LOCALES[name]['task.timerAbandoned'], `task.timerAbandoned missing from ${name}`);
});

/* =====================================================================
   172-07 — the hydrate/teardown/a11y gap closure (WR-01/WR-03/WR-05).
   The workspace timer state (the 172-04 GET) becomes visible on entry:
   a reconciled abandoned registry (server-authoritative, never
   accumulating), a running-bar mount on hydrate, a lazy cycle-free
   wire into openWorkspace, a scoped go() teardown, and the single
   render-time escape on the start control's accessible name.
   ===================================================================== */

test('api.timerState() GETs /api/workspaces/:slug/timer; the hydrate reconciles the abandoned registry; a fresh start clears it (TIMER-03/WR-03)', () => {
  const api = src('src/core/api.js');
  const timerState = api.match(/async timerState\(\) \{[\s\S]*?\n {2}\},/);
  assert.ok(timerState, 'api.timerState is missing');
  assert.match(
    timerState[0],
    /call\('GET', `\/api\/workspaces\/\$\{encodeURIComponent\(slug\)\}\/timer`/,
    'timerState must GET /api/workspaces/:slug/timer (the 172-04 route)',
  );
  const bar = src('src/components/timer-bar.js');
  assert.match(bar, /export function hydrateTimerState\(/, 'the hydrate entry point is missing');
  assert.match(bar, /export const clearAbandoned = /, 'clearAbandoned is missing');
  /* the registry RECONCILES to the server list — present ids added, absent
     ids dropped (a windowed/pruned server list must not leave a stale flag).
     An accumulate-only hydrate (bare for-of noteAbandoned) is the defect. */
  assert.doesNotMatch(bar, /of .*abandoned.*\) noteAbandoned\(/, 'the hydrate must reconcile, never accumulate-only');
  assert.match(bar, /abandonedTasks\.clear\(\)/, 'the reconcile rebuilds the registry from the server list');
  const handlers = src('src/actions/timer.js');
  assert.match(handlers, /export async function hydrateTimer\(\)/, 'hydrateTimer is missing');
  assert.match(handlers, /try \{[\s\S]*?api\.timerState\(\)[\s\S]*?\} catch/, 'the hydrate must be silent — never a thrown error into workspace entry');
  const startFn = handlers.match(/A\.timerStart = async[\s\S]*?\n\};/);
  assert.ok(startFn, 'A.timerStart is missing');
  assert.match(startFn[0], /clearAbandoned\(/, 'A.timerStart must clear the abandoned flag on success (the same start retires the row server-side)');
});

/* 172-08 (CR-01/WR-02/IN-06): ONE hydrate funnel. postHydrate folds prefs +
   timer + views so a funnel that adopts prefs necessarily hydrates the timer
   (the 172-07 blind spot was three hand-wired steps at seven call sites).
   hydrateTimerNow is the LAZY, GUARDED timer carrier (a static timer.js
   import in actions.js hits the A TDZ; an unguarded import is WR-02). The
   boot branch hydrates the timer only AFTER applyDeepLink settles (IN-06) —
   go()'s route teardown would discard a bar mounted before the navigation. */
test('172-08: one hydrate funnel — postHydrate folds prefs + timer + views in order; openWorkspace and the boot path ride it (TIMER-03/CR-01/WR-02/IN-06)', () => {
  const actions = src('src/actions/actions.js');
  const mainSrc = src('src/main.js');
  /* 1. no static timer.js edge — the A-TDZ guarantee (timer.js assigns
     A.timerStart/A.timerStop at module-eval; A is declared at the BOTTOM of
     actions.js, so a static import is a load-time ReferenceError). */
  assert.doesNotMatch(actions, /from '\.\/timer\.js'/, 'a STATIC timer.js import hits the A TDZ — the wire must stay lazy');
  /* 2. hydrateTimerNow is the lazy AND guarded carrier (WR-02: a chunk-load
     rejection must never throw into workspace entry). */
  const now = actions.match(/export const hydrateTimerNow = \(\) => [^\n]+/);
  assert.ok(now, 'hydrateTimerNow is missing from actions.js');
  assert.ok(
    now[0].includes("import('./timer.js')") && now[0].includes('.catch('),
    'hydrateTimerNow must be the lazy dynamic import wrapped in a catch (WR-02)',
  );
  /* 3. postHydrate folds the three hydrates IN ORDER: prefs -> timer -> views. */
  const ph = actions.match(/export async function postHydrate\([\s\S]*?\n\}/);
  assert.ok(ph, 'postHydrate is missing from actions.js');
  const iP = ph[0].indexOf('await hydrateNotifPrefs()');
  const iT = ph[0].indexOf('await hydrateTimerNow()');
  const iV = ph[0].indexOf('await hydrateViews()');
  assert.ok(iP !== -1 && iT !== -1 && iV !== -1 && iP < iT && iT < iV, 'postHydrate must fold prefs, timer and views in that order');
  /* 4. openWorkspace collapses onto the funnel — no inline timer import left. */
  const ow = actions.match(/export async function openWorkspace\(slug\) \{[\s\S]*?\n\}/);
  assert.ok(ow, 'openWorkspace is missing');
  assert.match(ow[0], /await postHydrate\(\);/, 'openWorkspace must ride the postHydrate funnel');
  assert.doesNotMatch(ow[0], /import\('\.\/timer\.js'\)/, 'openWorkspace must not carry an inline timer import — it rides hydrateTimerNow inside postHydrate');
  /* 5. the structural invariant: exactly ONE prefs hydrate and ONE views
     hydrate exist in src/, both inside postHydrate; main.js has none. */
  assert.equal(
    (actions.match(/await hydrateNotifPrefs\(\)/g) || []).length,
    1,
    'hydrateNotifPrefs must be called ONLY inside postHydrate — a funnel that skips the timer is the CR-01 regression',
  );
  assert.equal((actions.match(/await hydrateViews\(\)/g) || []).length, 1, 'hydrateViews must be called ONLY inside postHydrate');
  assert.equal((mainSrc.match(/await hydrateNotifPrefs\(\)/g) || []).length, 0, 'main.js must not call hydrateNotifPrefs directly — it rides postHydrate');
  assert.equal((mainSrc.match(/await hydrateViews\(\)/g) || []).length, 0, 'main.js must not call hydrateViews directly — it rides postHydrate');
  /* 6. the boot ordering (IN-06): the boot branch hydrates prefs+views via
     postHydrate({ timer: false }) BEFORE the deep-link navigation, and the
     TIMER hydrate runs only AFTER applyDeepLink settles — go()'s teardown
     would discard a bar mounted one statement earlier. */
  const bootP = mainSrc.indexOf('await postHydrate({ timer: false })');
  const seedP = mainSrc.indexOf('await seedLegacyLocale()');
  const deepP = mainSrc.indexOf('applyDeepLink(');
  const timerP = mainSrc.indexOf('await hydrateTimerNow()');
  assert.ok(bootP !== -1 && seedP !== -1 && bootP > seedP, 'the boot branch must hydrate via postHydrate({ timer: false }) after seedLegacyLocale');
  assert.ok(
    deepP !== -1 && timerP !== -1 && deepP < timerP,
    'IN-06: the boot timer hydrate must run AFTER applyDeepLink — a bar mounted before the deep-link go() is torn down by the route teardown',
  );
});

/* 172-08: the count is deliberately exact — SIX entry funnels ride the one
   postHydrate (openWorkspace, awaitTick, both finishLogin branches, A.doJoin,
   A.doSignup). A seventh funnel added without the funnel call must turn this
   red, never silently skip the timer. */
test('172-08: exactly six entry funnels ride postHydrate — one per SPA entry (TIMER-03/CR-01)', () => {
  const actions = src('src/actions/actions.js');
  assert.equal(
    (actions.match(/await postHydrate\(\);/g) || []).length,
    6,
    'postHydrate must be called at exactly SIX funnels: openWorkspace + awaitTick + the two finishLogin branches + A.doJoin + A.doSignup — a new entry funnel must be wired here, not silently skipped',
  );
  const regions = [
    ['awaitTick', actions.match(/const awaitTick = async[\s\S]*?\n\};/)],
    ['finishLogin', actions.match(/async function finishLogin\(em, done\) \{[\s\S]*?\n\}/)],
    ['A.doJoin', actions.match(/A\.doJoin = \(\) => \{[\s\S]*?\n\};/)],
    ['A.doSignup', actions.match(/A\.doSignup = \(\) => \{[\s\S]*?\n\};/)],
    ['openWorkspace', actions.match(/export async function openWorkspace\(slug\) \{[\s\S]*?\n\}/)],
  ];
  for (const [name, region] of regions) {
    assert.ok(region, `the ${name} region is missing`);
    assert.ok(
      region[0].includes('await postHydrate()'),
      `the ${name} funnel must ride postHydrate — a funnel that adopts prefs without the timer is the CR-01 regression`,
    );
  }
});

test('WR-01 — a same-project tab switch never reaches stopTimerBar; another project tears the bar down (executable go() pin)', async () => {
  /* The REAL src/shell/render.js through timer-go-loader.mjs; the
     stopTimerBar stub is the recorder (globalThis.__timerStops). The
     assertion is STRICT: 0 stops on the tab navigation, never a tolerance.
     The pin binds the BEHAVIOUR, not a source fragment — any correct
     rewrite of the gate passes as long as the observable teardown count
     holds. */
  const { go } = await import('../src/shell/render.js');
  const { S } = await import('../src/core/store.js');
  S.ui = {
    route: 'project',
    params: { id: 'p1', tab: 'board' },
    history: [],
    modals: [],
    sel: new Set(),
    fx: {},
    modalOpeners: [],
  };
  globalThis.__timerStops = 0;
  go('project', { id: 'p1', tab: 'list' }, { tab: true }); // same project, different tab
  assert.equal(
    globalThis.__timerStops,
    0,
    'WR-01: a same-project tab switch must record STRICTLY ZERO stopTimerBar calls — the running bar keeps its stop affordance',
  );
  globalThis.__timerStops = 0;
  go('project', { id: 'p2', tab: 'board' }, { tab: true }); // another project
  assert.equal(globalThis.__timerStops, 1, 'WR-01 gate: a different project must tear the bar down — exactly one stopTimerBar call');
});

/* 172-08 Task 3: truths 25/26 as EXECUTABLE evidence, not source regexes.
   The hydrate (hydrateTimerState) must (a) MOUNT the running bar for a
   server-side open timer and (b) RECONCILE the abandoned registry to the
   server list (never accumulate-only), so the D-04 flagged note reaches the
   user's first sight of the task after a reload. Real module in bare Node:
   the goEl() stub provides querySelector for the .tb-elapsed mount, and the
   finally ALWAYS stops the bar (its setInterval would keep the process
   alive). */
test('the timer-state hydrate mounts the running bar and reconciles the abandoned registry (truths 25/26, executable)', async () => {
  const bar = await import('../src/components/timer-bar.js');
  const { S } = await import('../src/core/store.js');
  S.ui.auth = null;
  try {
    /* 26 — reconcile, never accumulate: a stale id the server no longer
       reports is DROPPED by the next hydrate (an explicit empty list clears
       the flag; the same reconcile an accumulate-only hydrate would fail). */
    bar.hydrateTimerState({ running: null, abandoned: ['t_abandoned'] });
    assert.equal(bar.taskFlaggedAbandoned('t_abandoned'), true, 'the hydrate must register the server-reported abandoned id (the D-04 flagged note)');
    bar.hydrateTimerState({ running: null, abandoned: [] });
    assert.equal(
      bar.taskFlaggedAbandoned('t_abandoned'),
      false,
      'the hydrate must RECONCILE — an id dropped from the server list must lose its flag (never accumulate-only)',
    );
    /* 25 — mount: the GET's running row mounts the bar (the row button now
       renders STOP), with the elapsed readout derived from the server's
       startedAt verbatim (TIMER-04 precision: reload mid-timer resumes the
       same elapsed value). */
    const startedAt = Date.now() - 120000;
    bar.hydrateTimerState({ running: { taskId: 't_live', startedAt } });
    assert.equal(bar.runningTimerTaskId(), 't_live', 'the hydrate must mount the running bar for the server-side open timer');
    /* no-op remount guard: the SAME running task never tears down / resets
       the bar's interval on a repeat hydrate. */
    bar.hydrateTimerState({ running: { taskId: 't_live', startedAt } });
    assert.equal(bar.runningTimerTaskId(), 't_live', 'a repeat hydrate of the same running task is a no-op — the bar is never reset');
    /* server-side stop elsewhere: a hydrate that finds nothing open while a
       bar is live ENDS the bar. */
    bar.hydrateTimerState({ running: null, abandoned: [] });
    assert.equal(bar.runningTimerTaskId(), '', 'a hydrate reporting nothing open must end the live bar (a stop that happened elsewhere)');
  } finally {
    bar.stopTimerBar(); // no interval outlives the test
  }
});

/* 172-10 (IN-03/IN-01): the hydrate is TOTAL for every body the api layer can
   hand it — call() returns data=null on an empty or non-JSON 200, so a null
   body is legal: it must reconcile the registry to empty exactly like an
   explicit `{ running: null, abandoned: [] }` and mount nothing, never throw
   into hydrateTimer's catch (which would silently stop the reconcile). And a
   hydrate reporting the SAME task with a CHANGED started_at remounts the bar
   through startTimerBar (which stops first — D-02), so the elapsed readout
   always re-derives from the server's current epoch after a server-side
   restart, never from a stale one. The createElement counter is the
   remount witness: one element per mount, never two. */
test('172-10: hydrateTimerState survives a null body and remounts on a changed started_at (IN-03/IN-01)', async () => {
  const bar = await import('../src/components/timer-bar.js');
  const { S } = await import('../src/core/store.js');
  S.ui.auth = null;
  const realCreate = document.createElement;
  let mounts = 0;
  document.createElement = () => {
    mounts++;
    return goEl();
  };
  try {
    /* IN-03 — totality: no argument, a partial object and null are all legal. */
    assert.doesNotThrow(() => bar.hydrateTimerState(null), 'a null body (an empty/non-JSON 200) must not throw — it means nothing is open');
    assert.doesNotThrow(() => bar.hydrateTimerState(), 'an omitted payload must not throw');
    assert.equal(bar.runningTimerTaskId(), '', 'a null body mounts nothing');
    /* IN-03 — a null body reconciles the registry to empty, exactly like an
       explicit empty list: a previously-flagged id loses its flag. */
    bar.hydrateTimerState({ running: null, abandoned: ['t_flag'] });
    assert.equal(bar.taskFlaggedAbandoned('t_flag'), true, 'setup: the explicit list flags the id');
    bar.hydrateTimerState(null);
    assert.equal(bar.taskFlaggedAbandoned('t_flag'), false, 'a null body must RECONCILE the registry to empty — the flag cannot survive a nothing-open report');
    /* IN-01 — setup: mounting the running task creates exactly one element. */
    const before = mounts;
    bar.hydrateTimerState({ running: { taskId: 't_restart', startedAt: 1 } });
    assert.equal(mounts - before, 1, 'setup: mounting the running bar creates exactly one element');
    assert.equal(bar.runningTimerTaskId(), 't_restart');
    /* IN-01 — no-op: same task, same epoch → no remount (the Number()
       coercion means a string form must not defeat the equality check and
       force a needless remount on every hydrate). */
    bar.hydrateTimerState({ running: { taskId: 't_restart', startedAt: 1 } });
    assert.equal(mounts - before, 1, 'same task, same epoch: the hydrate is a no-op — no second element');
    /* IN-01 — remount: same task, CHANGED server epoch → the bar remounts
       (through startTimerBar, which stops first — never a second bar), so
       the elapsed readout re-derives from the server's current started_at. */
    bar.hydrateTimerState({ running: { taskId: 't_restart', startedAt: 600001 } });
    assert.equal(mounts - before, 2, 'a changed started_at on the same task must REMOUNT the bar — the stale epoch must not survive the hydrate');
    assert.equal(bar.runningTimerTaskId(), 't_restart', 'the remount replaces the bar — exactly one live bar, never two');
  } finally {
    document.createElement = realCreate;
    bar.stopTimerBar(); // no interval outlives the test
  }
});

/* 172-10 (IN-02, T-172-32): the ack merge must survive a doc whose
   activity is a truthy non-array. The old guard was `doc.activity?.some(...)`
   — it only protected null/undefined, so a string/object/number doc.activity
   threw a TypeError out of a leaf the SPA calls on EVERY stop ack, losing the
   ack entirely. The guard must tolerate the junk value (normalize it at the
   existing site, only when an activity is actually appended) and a no-activity
   merge must not grow the doc shape (never a gratuitous `activity: []`). */
test('172-10: mergeTimeAck tolerates a truthy non-array activity and grows no keys on a no-activity merge (IN-02)', () => {
  const ch = {
    task: 't1',
    subtask: null,
    id: 'e1',
    entry: { id: 'e1', minutes: 5 },
    activity: { id: 'a1', verb: 'act.verb.loggedTimeOn' },
  };
  const doc = { tasks: [{ id: 't1', timeEntries: [] }], activity: 'junk' };
  const taskNode = tid => doc.tasks.find(x => x.id === tid);
  let ret;
  assert.doesNotThrow(() => {
    ret = mergeTimeAck([ch], { doc, taskNode });
  }, 'a truthy non-array doc.activity must not throw out of the stop-ack leaf (the old .some on a non-array threw a TypeError)');
  const node = taskNode('t1');
  assert.deepEqual(node.timeEntries, [ch.entry], 'fixture: the ack entry landed in the task');
  assert.ok(Array.isArray(doc.activity), 'the junk activity value is normalized to an array when an activity is appended');
  assert.equal(doc.activity[0]?.id, 'a1', 'the ack activity is the newest-first first element');
  assert.equal(ret.activities, 1, 'the merge reports the ack activity count');
  /* the no-gratuitous-shape prohibition: a doc that never had an activity key
     does not gain one when no activity is appended (the doc shape a
     whole-doc PUT sends must not grow on a no-op). */
  const doc2 = { tasks: [{ id: 't1', timeEntries: [] }] };
  mergeTimeAck([{ task: 't1', subtask: null, id: 'e2', entry: null, activity: null }], { doc: doc2, taskNode: tid => doc2.tasks.find(x => x.id === tid) });
  assert.equal(
    Object.hasOwn(doc2, 'activity'),
    false,
    'a merge with no activity must not materialize an empty activity array — the doc shape never grows on a no-op',
  );
});
