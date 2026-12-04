/* =====================================================================
   test: project time — the per-project Time report (Phase 143, plan 04).
   =====================================================================
   Task 1 (D-08/D-09): one project's OWN visible task/subtask entries,
   read as RAW rows (never composed subtree totals), filtered by an
   inclusive date range and rolled up by member, label and status —
   plus the report renderer the tab dispatches to (D-02/D-08).

   The model (src/core/project-time.js) is DOM-free and shared verbatim
   by the SPA tab and the server's time-export route (Task 2), so the
   behavioral assertions run against the real module. The renderer runs
   under the membership-suite global stubs (browser modules touch
   document/window/localStorage while they load) and the REAL store +
   i18n, so the English oracle is the real catalogue. The pages/main/
   actions wiring is pinned by the house source-text contract pattern
   (test/dependencies.test.mjs precedent).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { test } from 'node:test';

/* Browser globals, before any client module loads (membership.test.mjs). */
globalThis.document = {
  querySelectorAll: () => [],
  documentElement: { lang: 'en' },
  addEventListener: () => {},
  removeEventListener: () => {},
  body: { appendChild: () => {}, classList: { add: () => {}, remove: () => {} } },
  createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, appendChild: () => {} }),
};
globalThis.window = { addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ addEventListener: () => {} }), dispatchEvent: () => {} };
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.matchMedia = () => ({ addEventListener: () => {} });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
Object.defineProperty(globalThis, 'navigator', {
  value: { platform: 'Linux', userAgent: 'node' },
  configurable: true,
  writable: true,
});

register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url), import.meta.url);

const { parseTimeRange, selectProjectTimeRows, rollupTimeRows } = await import('../src/core/project-time.js');
const { S, D } = await import('../src/core/store.js');
const { projTime, timeRangeOf, commitTimeRange } = await import('../src/views/project-time.js');

const read = rel => fs.readFileSync(path.resolve(import.meta.dirname, '..', rel), 'utf8');

/* ---------- the fixture: two projects, one with time ---------- */

function fixture() {
  return {
    me: 'm1',
    members: [
      { id: 'm1', name: 'Ada', role: 'Owner' },
      { id: 'm2', name: 'Bob', role: 'Member' },
    ],
    projects: [
      { id: 'pA', name: 'Alpha' },
      { id: 'pB', name: 'Beta' },
    ],
    projOrder: ['pA', 'pB'],
    tasks: [
      {
        id: 't1',
        project: 'pA',
        title: 'Design hero <b>bold</b>',
        status: 'progress',
        labels: ['design', 'bug'],
        timeEntries: [
          { id: 'e1', memberId: 'm1', minutes: 60, date: '2026-06-10', note: 'hero', created: 1, updated: 1 },
          { id: 'e2', memberId: 'mX', minutes: 30, date: '2026-06-12', note: '', created: 1, updated: 1 },
          { id: 'e3', memberId: 'm2', minutes: 15, date: '2026-06-01', note: 'edge', created: 1, updated: 1 },
          { id: 'e4', memberId: 'm2', minutes: 5, date: '2026-05-31', note: 'before', created: 1, updated: 1 },
        ],
        subtasks: [
          { id: 's1', parentId: null, title: 'Wireframe', timeEntries: [{ id: 'e5', memberId: 'm2', minutes: 45, date: '2026-06-10' }] },
          { id: 's2', parentId: 's1', title: 'Icons', timeEntries: [{ id: 'e6', memberId: 'm1', minutes: 20, date: '2026-06-11' }] },
        ],
      },
      { id: 't2', project: 'pA', title: 'No time', status: 'done', labels: [], subtasks: [] },
      { id: 't3', project: 'pA', title: 'Archived', archived: true, labels: [], timeEntries: [{ id: 'e7', memberId: 'm1', minutes: 999, date: '2026-06-10' }] },
      {
        id: 't5',
        project: 'pA',
        title: 'Junk only',
        status: 'todo',
        labels: [],
        timeEntries: [
          { id: 'j1', memberId: 'm1', minutes: 0, date: '2026-06-02' },
          { id: 'j2', memberId: 'm1', minutes: '90', date: '2026-06-02' },
          { id: 'j3', memberId: 'm1', minutes: -5, date: '2026-06-02' },
          { id: 'j4', memberId: 'm1', minutes: 1441, date: '2026-06-02' },
          { id: 'j5', memberId: 'm1', minutes: 10, date: 'not-a-date' },
        ],
      },
      {
        id: 't6',
        project: 'pA',
        title: 'Unlabeled',
        status: 'todo',
        labels: [],
        timeEntries: [{ id: 'e9', memberId: 'm1', minutes: 40, date: '2026-06-05', note: '' }],
      },
      {
        id: 't4',
        project: 'pB',
        title: 'Other project',
        status: 'todo',
        labels: [],
        timeEntries: [{ id: 'e8', memberId: 'm1', minutes: 500, date: '2026-06-10' }],
      },
    ],
  };
}

const ALL = { from: '', to: '' };

/* ---------- parseTimeRange: canonical bounds or invalid sentinel ---------- */

test('parseTimeRange: empty means open on both bounds', () => {
  assert.deepEqual(parseTimeRange({}), { ok: true, from: null, to: null });
  assert.deepEqual(parseTimeRange({ from: '', to: '' }), { ok: true, from: null, to: null });
  assert.deepEqual(parseTimeRange(), { ok: true, from: null, to: null });
});

test('parseTimeRange: one-sided bounds canonicaalize, both pass through', () => {
  assert.deepEqual(parseTimeRange({ from: '2026-06-01' }), { ok: true, from: '2026-06-01', to: null });
  assert.deepEqual(parseTimeRange({ to: '2026-06-30' }), { ok: true, from: null, to: '2026-06-30' });
  assert.deepEqual(parseTimeRange({ from: '2026-06-01', to: '2026-06-30' }), { ok: true, from: '2026-06-01', to: '2026-06-30' });
});

test('parseTimeRange: inverted or malformed bounds are invalid (D-09)', () => {
  assert.equal(parseTimeRange({ from: '2026-06-10', to: '2026-06-01' }).ok, false);
  assert.equal(parseTimeRange({ from: 'junk', to: '' }).ok, false);
  assert.equal(parseTimeRange({ from: '', to: '2026-02-30' }).ok, false, 'fake calendar day rejected');
  assert.equal(parseTimeRange({ from: 42, to: null }).ok, false);
});

test('parseTimeRange never mutates its argument and never shares bounds objects', () => {
  const arg = { from: '2026-06-01', to: '2026-06-02' };
  const r1 = parseTimeRange(arg);
  r1.from = 'hacked';
  assert.equal(arg.from, '2026-06-01');
  assert.equal(parseTimeRange(arg).from, '2026-06-01');
});

/* ---------- selectProjectTimeRows: one row per RAW entry ---------- */

test('all-time selection: every raw entry of the project, exactly once (D-08)', () => {
  const rows = selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL));
  assert.deepEqual(
    rows.map(r => r.id),
    ['e2', 'e6', 'e1', 'e5', 'e9', 'e3', 'e4'],
    'date-desc with id tiebreak; archived t3/e7 and foreign-project e8 excluded',
  );
});

test('inclusive range edges: from and to endpoints are included (D-09)', () => {
  const mid = selectProjectTimeRows(fixture(), 'pA', parseTimeRange({ from: '2026-06-01', to: '2026-06-10' }));
  assert.deepEqual(
    mid.map(r => r.id),
    ['e1', 'e5', 'e9', 'e3'],
    '06-10 and 06-01 in, 06-11/06-12 out',
  );
  const day = selectProjectTimeRows(fixture(), 'pA', parseTimeRange({ from: '2026-06-10', to: '2026-06-10' }));
  assert.deepEqual(
    day.map(r => r.id),
    ['e1', 'e5'],
    'single-day bounds include both endpoints',
  );
});

test('an invalid range selects nothing', () => {
  assert.deepEqual(selectProjectTimeRows(fixture(), 'pA', { ok: false }), []);
  assert.deepEqual(selectProjectTimeRows(fixture(), 'pA', parseTimeRange({ from: '2026-07-01', to: '2026-06-01' })), []);
});

test('flat subtask rows carry the ROOT task attribution (D-08)', () => {
  const rows = selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL));
  const s1 = rows.find(r => r.id === 'e5');
  const s2 = rows.find(r => r.id === 'e6');
  for (const r of [s1, s2]) {
    assert.equal(r.taskId, 't1');
    assert.equal(r.taskTitle, 'Design hero <b>bold</b>');
    assert.equal(r.status, 'progress');
    assert.deepEqual(r.labels, ['design', 'bug'], 'root labels ride subtask rows');
    assert.equal(r.isSubtask, true);
  }
  assert.equal(s1.nodeTitle, 'Wireframe');
  assert.equal(s2.nodeTitle, 'Icons');
  const root = rows.find(r => r.id === 'e1');
  assert.equal(root.isSubtask, false);
  assert.equal(root.nodeTitle, 'Design hero <b>bold</b>');
});

test('junk entries never become rows (143-01 canonical shape)', () => {
  const rows = selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL));
  for (const j of ['j1', 'j2', 'j3', 'j4', 'j5']) assert.ok(!rows.some(r => r.id === j), `${j} dropped`);
});

test('a departed member entry survives with its stored memberId (T-143-02 read side)', () => {
  const rows = selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL));
  assert.equal(rows.find(r => r.id === 'e2').memberId, 'mX');
});

test('a second project never leaks into the selection (T-143-10)', () => {
  const rowsB = selectProjectTimeRows(fixture(), 'pB', parseTimeRange(ALL));
  assert.deepEqual(
    rowsB.map(r => r.id),
    ['e8'],
  );
  const idsA = new Set(selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL)).map(r => r.id));
  assert.ok(!idsA.has('e8'));
  assert.deepEqual(selectProjectTimeRows(fixture(), 'pGhost', parseTimeRange(ALL)), []);
});

test('zero rows: a range that excludes everything and a task-less project', () => {
  assert.deepEqual(selectProjectTimeRows(fixture(), 'pA', parseTimeRange({ from: '2030-01-01', to: '2030-12-31' })), []);
  const empty = fixture();
  empty.tasks = [];
  assert.deepEqual(selectProjectTimeRows(empty, 'pA', parseTimeRange(ALL)), []);
});

test('rows are fresh objects: mutating them never touches the document', () => {
  const doc = fixture();
  const rows = selectProjectTimeRows(doc, 'pA', parseTimeRange(ALL));
  rows[0].labels.push('hacked');
  rows[0].minutes = 9999;
  assert.deepEqual(doc.tasks[0].labels, ['design', 'bug']);
  assert.equal(doc.tasks[0].timeEntries[0].minutes, 60);
  assert.deepEqual(selectProjectTimeRows(doc, 'pA', parseTimeRange(ALL))[0].labels, ['design', 'bug']);
});

/* ---------- rollupTimeRows: reconciling buckets ---------- */

test('rollups reconcile: every bucket sums to the filtered total', () => {
  const range = parseTimeRange(ALL);
  const rows = selectProjectTimeRows(fixture(), 'pA', range);
  const roll = rollupTimeRows(rows);
  assert.equal(roll.total, 215, '60+30+15+5+45+20+40');
  const sum = buckets => buckets.reduce((a, b) => a + b.minutes, 0);
  assert.equal(sum(roll.byMember), roll.total);
  assert.equal(sum(roll.byStatus), roll.total);
  /* the label buckets OVERLAP (a two-label row counts in both), so they do not
     close on the total by themselves: every label bucket is bounded by the
     total and the unlabeled sum covers exactly the rows with no label */
  assert.equal(roll.unlabeled, 40);
  for (const b of roll.byLabel) assert.ok(b.minutes > 0 && b.minutes <= roll.total);
  assert.equal(
    roll.byLabel.reduce((a, b) => a + b.minutes, 0),
    350,
    '175 to each of the two distinct labels',
  );
});

test('one contribution per DISTINCT label: a two-label row counts in both buckets', () => {
  const roll = rollupTimeRows(selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL)));
  const byId = Object.fromEntries(roll.byLabel.map(b => [b.key, b.minutes]));
  assert.equal(byId.design, 175, 't1 rows only');
  assert.equal(byId.bug, 175, 'same rows, same minutes, distinct bucket');
  assert.equal(roll.unlabeled, 40, 't6 rows only');
});

test('rollups are deterministic: minutes desc, key asc tiebreak', () => {
  const roll = rollupTimeRows(selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL)));
  assert.deepEqual(
    roll.byMember.map(b => b.key),
    ['m1', 'm2', 'mX'],
    '120 / 65 / 30',
  );
  assert.deepEqual(
    roll.byStatus.map(b => b.key),
    ['progress', 'todo'],
    '175 / 40',
  );
  const again = rollupTimeRows(selectProjectTimeRows(fixture(), 'pA', parseTimeRange(ALL)));
  assert.deepEqual(again, roll);
});

test('empty rows roll up to zeros without throwing', () => {
  const roll = rollupTimeRows([]);
  assert.equal(roll.total, 0);
  assert.deepEqual(roll.byMember, []);
  assert.deepEqual(roll.byStatus, []);
  assert.deepEqual(roll.byLabel, []);
  assert.equal(roll.unlabeled, 0);
});

/* ---------- the report renderer (D-08/D-09) ---------- */

function seedDoc() {
  S.data = fixture();
  S.ui = {};
  return D().projects.find(p => p.id === 'pA');
}

test('the report renders the filtered rows, rollups and empty copy', () => {
  const p = seedDoc();
  const html = projTime(p);
  /* the English oracle — the real catalogue, read at render time */
  assert.ok(html.includes('Time tracking'), 'title');
  assert.ok(html.includes('Total'), 'the total reads page.time.total');
  assert.ok(html.includes('3h 35m'), `the all-time total formats through fmtMinutes (got: ${html.slice(0, 0)})`);
  assert.ok(html.includes('By member'), 'member rollup heading');
  assert.ok(html.includes('By label'), 'label rollup heading');
  assert.ok(html.includes('By status'), 'status rollup heading');
  assert.ok(html.includes('Tasks with several labels appear under each one'), 'multiLabelHint');
  assert.ok(html.includes('Ada') && html.includes('Bob'), 'member names');
  assert.ok(html.includes('Former member'), 'departed-member fallback');
  assert.ok(html.includes('In Progress'), 'translated status name');
  assert.ok(html.includes('Design') && html.includes('Bug'), 'translated label names');
  assert.ok(html.includes('No label'), 'localized unlabeled bucket');
  assert.ok(html.includes('Design hero &lt;b&gt;bold&lt;/b&gt;'), 'titles escape');
  assert.ok(html.includes('Jun 10'), 'dates render the calendar day without a timezone shift');
  assert.ok(html.includes('1h'), 'durations render through fmtMinutes');
});

test('the empty state renders when the project has no entries at all', () => {
  seedDoc();
  D().tasks = [];
  const html = projTime(D().projects.find(p => p.id === 'pA'));
  assert.ok(html.includes('No time logged'), 'emptyTitle');
  assert.ok(html.includes('Log time from any task to see it roll up here.'), 'emptyBody');
});

test('the range controls carry the delegated ids and accessible label', () => {
  const p = seedDoc();
  const html = projTime(p);
  assert.equal((html.match(/data-in="timeRange"/g) || []).length, 2, 'from and to inputs');
  assert.ok(html.includes('data-a="timeRangeClear"'), 'clear control');
  assert.ok(html.includes('Filter by date range'), 'a11y.timeRange');
  assert.ok(html.includes('All time'), 'the open-range label');
  assert.ok(html.includes('From') && html.includes('To'), 'input labels');
});

test('a committed inverted range keeps its bounds and shows the invalid copy (D-09)', () => {
  const p = seedDoc();
  commitTimeRange('pA', { from: '2026-06-01', to: '2026-06-10' });
  const st = commitTimeRange('pA', { from: '2026-06-10', to: '2026-06-01' });
  assert.equal(st.invalid, true, 'the inverted draft flags invalid');
  assert.equal(st.from, '2026-06-01', 'last accepted bounds retained');
  assert.equal(st.to, '2026-06-10');
  const html = projTime(p);
  assert.ok(html.includes('The start date must be before the end date'), 'page.time.range.invalid');
  /* the retained bounds still drive the report */
  assert.ok(html.includes('2h'), 'the retained range still filters (2h total)');
  assert.ok(!html.includes('3h 35m'), 'the open-range total is gone');
});

test('a malformed bound flags invalid without changing the committed bounds', () => {
  seedDoc();
  commitTimeRange('pA', { from: '2026-06-01', to: '' });
  const st = commitTimeRange('pA', { from: 'garbage', to: '' });
  assert.equal(st.invalid, true);
  assert.equal(st.from, '2026-06-01');
});

test('the range state is project-scoped: another project starts open', () => {
  seedDoc();
  commitTimeRange('pA', { from: '2026-06-01', to: '2026-06-10' });
  const other = timeRangeOf('pB');
  assert.equal(other.from, '');
  assert.equal(other.to, '');
  assert.equal(other.invalid, false);
  assert.equal(timeRangeOf('pA').from, '2026-06-01');
});

test('the report renders read-only: no mutation controls anywhere (D-08)', () => {
  const p = seedDoc();
  const html = projTime(p);
  for (const banned of ['timeDelete', 'timePop', 'timeSubmit', 'timePreset']) {
    assert.ok(!html.includes(`"${banned}"`), `no ${banned} control on the read-only tab`);
  }
});

test('a project with only unlabeled rows still shows the unlabeled bucket', () => {
  seedDoc();
  const doc = D();
  doc.tasks = doc.tasks.filter(t => t.id === 't6');
  const pA = doc.projects.find(p => p.id === 'pA');
  const html = projTime(pA);
  assert.ok(html.includes('No label'));
  assert.ok(html.includes('40m'));
});

/* ---------- wiring contracts (house source-text pins) ---------- */

test('the project page carries the Time tab and dispatches it', () => {
  const src = read('src/pages/project.js');
  assert.ok(/\['time', t\('page\.project\.tab\.time'\), 'timer'\]/.test(src), 'ptabs() entry — label read at call time');
  assert.ok(/else if \(tab === 'time'\) body = projTime\(p\);/.test(src), 'tab dispatch');
  assert.ok(/import \{ projTime \} from '\.\.\/views\/project-time\.js';/.test(src), 'view import');
});

test('main.js imports the view and the dedicated actions module', () => {
  const src = read('src/main.js');
  assert.ok(/import '\.\/views\/project-time\.js';/.test(src));
  assert.ok(/import '\.\/actions\/project-time\.js';/.test(src));
});

test('the actions module registers exactly the frozen delegated ids', () => {
  const src = read('src/actions/project-time.js');
  assert.ok(/import \{ A, IN \} from '\.\/actions\.js';/.test(src), 'handlers register through actions.js');
  assert.ok(/A\.timeRangeClear\s*=/.test(src), 'A.timeRangeClear');
  assert.ok(/IN\.timeRange\s*=/.test(src), 'IN.timeRange');
  assert.ok(!/data-a="/.test(src), 'markup never lives in the actions module');
});

test('the view module stays DOM-free at its edges: no writer imports, no data-a beyond the frozen ids', () => {
  const src = read('src/views/project-time.js');
  assert.ok(!/office-kit|buildWorkbook|Buffer/.test(src), 'no spreadsheet code under src/');
  const actions = [...src.matchAll(/data-a="([A-Za-z]+)"/g)].map(m => m[1]);
  assert.ok(
    actions.every(a => ['timeRangeClear', 'timeExport'].includes(a)),
    `only the frozen clear/export actions may appear (got: ${actions.join(', ')})`,
  );
});

/* =====================================================================
   143-04 Task 2: the client export slice — the CTA is rendered only
   for server-mode member+ leads, and the transport carries only the
   committed range through the one download helper.
   ===================================================================== */
const { api } = await import('../src/core/api.js');
const { canDownloadTime } = await import('../src/views/project-time.js');

/* api.enabled is a read-only getter; tests shadow it per case. */
function withServerMode(on, fn) {
  const saved = Object.getOwnPropertyDescriptor(api, 'enabled');
  Object.defineProperty(api, 'enabled', { value: on, configurable: true });
  try {
    fn();
  } finally {
    Object.defineProperty(api, 'enabled', saved);
  }
}

test('canDownloadTime: member+ who manages the project, server mode only (T-143-08)', () => {
  const p = { id: 'pX', lead: 'm1' };
  /* local demo mode: never, whatever the role */
  seedDoc();
  withServerMode(false, () => assert.equal(canDownloadTime(p), false, 'local mode is read-only'));

  withServerMode(true, () => {
    D().me = 'm1';
    D().members[0].role = 'Owner';
    assert.equal(canDownloadTime(p), true, 'owner manages any project');
    D().members[0].role = 'Member';
    assert.equal(canDownloadTime(p), true, 'member-rank lead manages');
    D().members[0].role = 'Guest';
    assert.equal(canDownloadTime(p), false, 'a viewer-lead is still read-only');
    D().members[0].role = 'Member';
    D().me = 'm2';
    assert.equal(canDownloadTime(p), false, 'a non-lead member cannot export');
  });
});

test('the CTA renders only through the gate predicate', () => {
  const p = seedDoc();
  D().me = 'm1';
  D().members[0].role = 'Owner';
  withServerMode(true, () => {
    const html = projTime(p);
    assert.ok(html.includes('data-a="timeExport"'), 'the member+ lead sees the Download CTA');
    assert.ok(html.includes('Export xlsx'), 'the localized export label (page.time.export English oracle)');
  });
  withServerMode(false, () => {
    const html = projTime(p);
    assert.ok(!html.includes('data-a="timeExport"'), 'local mode never renders the CTA');
  });
  D().members[0].role = 'Guest';
  withServerMode(true, () => {
    const html = projTime(p);
    assert.ok(!html.includes('data-a="timeExport"'), 'a viewer never sees the CTA');
  });
});

test('the export transport is pinned: one download helper, committed range only', () => {
  const src = read('src/actions/project-time.js');
  assert.ok(/A\.timeExport\s*=/.test(src), 'A.timeExport exists');
  assert.ok(/import \{ download, saveBlob \} from '\.\.\/core\/download\.js';/.test(src), 'the ONE download helper');
  assert.ok(/time-export/.test(src), 'the dedicated route path');
  assert.ok(/canDownloadTime\(p\)/.test(src), 'the gate re-runs at click time');
  assert.ok(!/body\.(ids|format|scope|task|data)\b/.test(src), 'the body never carries ids/format/scope');
  assert.ok(/body\.from/.test(src) && /body\.to/.test(src), 'the body carries the committed range');
});
