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
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import en from '../src/locales/en.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };
import nl from '../src/locales/nl.json' with { type: 'json' };
import de from '../src/locales/de.json' with { type: 'json' };
import es from '../src/locales/es.json' with { type: 'json' };

import { TIME_ACTIONS, splitActionSites } from './helpers/time-machine-pins.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const src = rel => readFileSync(`${ROOT}/${rel}`, 'utf8');

const ROW_RENDERERS = ['src/components/task-list.js', 'src/views/table.js', 'src/views/board.js'];

const TIMER_KEYS = [
  ['a11y.timerStart', ['name']],
  ['a11y.timerStop', []],
  ['a11y.timerBar', ['name']],
  ['toast.timerStarted', ['title']],
  ['toast.timerStopped', ['duration']],
  ['toast.timerDiscarded', []],
];
const LOCALES = { 'en.json': en, 'fr.json': fr, 'es.json': es, 'de.json': de, 'nl.json': nl };

test('the timer data-a ids join the frozen TIME_ACTIONS set (legacy counts byte-stable, D-21)', () => {
  assert.ok(TIME_ACTIONS.has('timerStart'), 'timerStart is outside the frozen set');
  assert.ok(TIME_ACTIONS.has('timerStop'), 'timerStop is outside the frozen set');
  // the partition helper (the engine behind the legacy 634 pin) must route the
  // new ids to the time side — the button/bar markup stays LITERAL data-a
  for (const f of ['src/components/timer-button.js', 'src/components/timer-bar.js']) {
    const { legacy, time } = splitActionSites(src(f));
    assert.ok(time.length > 0, `${f} carries no frozen time id`);
    for (const id of time) assert.ok(TIME_ACTIONS.has(id), `${id} in ${f} is outside the frozen set`);
    assert.ok(legacy.every(id => !TIME_ACTIONS.has(id)), `${f} leaked a time id into the legacy count`);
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
  // D-02: the start control always calls start — the server stops the running
  // timer implicitly; the UI never asks and never confirms (no confirm dialog)
  assert.match(button, /A\.timerStart = async/);
  assert.match(button, /A\.timerStop = async/);
  assert.doesNotMatch(button, /confirmDlg|confirm\(/);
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
  assert.match(api, /async startTimer\(taskId\) \{/);
  assert.match(api, /action: 'start', taskId/);
  assert.match(api, /\/timer`/, 'no POST to the timer route');
  const stopBlock = api.match(/async stopTimer\(\) \{[\s\S]*?\n  \},/);
  assert.ok(stopBlock, 'api.stopTimer is missing');
  assert.match(stopBlock[0], /if \(r\.ok\) adoptRevision\(r\.data\);/, 'the stop call MUST adopt the revision (Pitfall 3)');
});

test('every timer key lands in all five locales in the same commit with stable interpolation', () => {
  for (const [key, vars] of TIMER_KEYS) {
    const expected = [...vars].sort().join(',');
    for (const [name, cat] of Object.entries(LOCALES)) {
      const value = cat[key];
      assert.ok(typeof value === 'string' && value.length > 0, `${key} is missing from ${name}`);
      const seen = [...value.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
      assert.equal(seen, expected, `${key} interpolation drift in ${name}`);
    }
  }
});
