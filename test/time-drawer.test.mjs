/* =====================================================================
   test: time-drawer — Phase 143 plan 143-02, the drawer-only time
   logging/edit/delete surfaces.

   Under test:
     - the static delegated-action contract: the drawer Time markup uses
       ONLY the frozen time-machine action ids (TIME_ACTIONS), the form
       is a NATIVE data-submit="timeSubmit" form with data-in="timeDraft"
       inputs (deliberately never data-a), the section carries
       data-drawer-section="time" tabindex="-1" (the one-shot focus
       target), and no time surface ever uses the legacy data-a="pop".
     - the draft lifecycle: a fresh log drafts the actor-tz date (D-16)
       with an id minted ONCE per draft (a refused/failed submit keeps
       the draft, and the retry edits — never duplicates — D-17);
       validation mirrors the server bounds with the frozen codes.
     - the visibility contract (T-143-05): a member reads only their OWN
       rows; an admin reads every row with attribution (former members
       included); a viewer degrades to a read-only total — no write
       control ever renders.
     - the commit seam (store.commitTimeEntry): the optimistic row rides
       the shared pushNow mutex; the PUT echoes the node's FULL
       timeEntries array (diffTimeEntries: omitted = deletion);
       acknowledged timeChanges replace the draft identity and merge the
       server activity deduped by id; a scoped refusal (by coordinates,
       task-wide matching children) or a keyed 400 reverts the optimistic
       row and KEEPS the draft; the adopted revision is only published
       while the same workspace is still active.
     - the staged two-click delete (D-18): the first click only ARMS a
       workspace+task+subtask+entry-keyed confirmation (nothing is
       written); the second click deletes; cancel disarms.

   Real modules are imported as shipped (the palette-dispatch precedent:
   virtual-icons loader + stubbed browser globals; the network is
   stubbed at fetch). Local/demo mode is excluded by construction —
   timeAccess gates canLog on api.enabled, so commitTimeEntry is
   server-mode-only (D-12/D-13: no client logAct, no local writes).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { test } from 'node:test';
import { TIME_ACTIONS } from './helpers/time-machine-pins.mjs';

register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));

const ROOT = path.join(import.meta.dirname, '..');
const source = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/* ---------- browser globals the app modules read while they load ---------- */
const fakeEl = () => ({
  innerHTML: '',
  textContent: '',
  tabIndex: 0,
  dataset: {},
  style: {},
  focus() {},
  close() {},
  matches: () => false,
  hasAttribute: () => true,
  setAttribute() {},
  removeAttribute() {},
  getAttribute: () => null,
  /* one querySelector, returning the child fake — covers toast()'s chained
     .ta/.ibtn lookups (the pre-format file carried this key twice; the
     second copy was the functional one, now deduped). */
  querySelector: () => fakeEl(),
  querySelectorAll: () => [],
  scrollTop: 0,
  scrollLeft: 0,
  isConnected: true,
  getBoundingClientRect: () => ({ left: 10, top: 10, bottom: 30, right: 60, width: 50, height: 20 }),
  remove() {},
  classList: { add() {}, remove() {} },
  appendChild() {},
});
globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => fakeEl(),
  getElementById: () => null,
  addEventListener: () => {},
  body: {},
  title: '',
  documentElement: { setAttribute() {}, removeAttribute() {}, getAttribute: () => null },
  activeElement: fakeEl(),
  visibilityState: 'visible',
  createElement: () => fakeEl(),
};
Object.defineProperty(globalThis, 'navigator', {
  value: { platform: 'Linux', userAgent: 'node' },
  configurable: true,
  writable: true,
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};
globalThis.window = globalThis;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 800;
globalThis.CSS = { escape: s => String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&') };
/* go()'s URL write (LINK-04) — inert here; the suite asserts store state. */
globalThis.history = { state: null, length: 0, pushState() {}, replaceState() {} };

/* ---------- the fetch stub: /api/config enables server mode ---------- */
const WS_ROW = { id: 'w1', slug: 'acme', name: 'Acme', color: '#123456', role: 'member', memberId: 'm2', revision: 1 };
let putQueue = []; /* responses consumed by successive PUT /api/workspaces/acme */
const putCalls = [];
function stubFetch() {
  globalThis.fetch = async (path, init) => {
    path = String(path);
    if (path.includes('/api/config')) return { ok: true, status: 200, text: async () => JSON.stringify({ app: 'projects', url: 'http://localhost' }) };
    if (path.includes('/api/auth/me'))
      return { ok: true, status: 200, text: async () => JSON.stringify({ user: { id: 'u2', email: 'bob@acme.co', name: 'Bob', workspaces: [WS_ROW] } }) };
    if (/\/api\/workspaces\/acme\/search/.test(path)) return { ok: true, status: 200, text: async () => '[]' };
    if (init?.method === 'PUT' && /\/api\/workspaces\/acme$/.test(path)) {
      putCalls.push({ path, body: JSON.parse(init.body) });
      const body = putQueue.shift() ?? { status: 200, data: { revision: 1 } };
      return { ok: (body.status ?? 200) < 400, status: body.status ?? 200, text: async () => JSON.stringify(body.data ?? {}) };
    }
    if (/\/api\/workspaces\/[^/]+$/.test(path)) return { ok: true, status: 200, text: async () => JSON.stringify(WS_ROW) };
    return { ok: true, status: 200, text: async () => '{}' };
  };
}
stubFetch();

const { api } = await import('../src/core/api.js');
await api.init();
await api.me();
await api.loadWorkspace('acme');
assert.ok(api.enabled, 'the stubbed /api/config must enable server mode');

const { S, D } = await import('../src/core/store.js');
const { localParts } = await import('../tz.js');
const { addD, parse, iso } = await import('../src/core/utils.js');
const { fmtMinutes } = await import('../src/core/i18n.js');

/* ---------- the seeded document ---------- */
const TODAY = localParts('Europe/Paris').date;
const TOMORROW = iso(addD(parse(TODAY), 1));
const entry = (id, memberId, minutes, note = '') => ({ id, memberId, minutes, date: '2026-12-01', note, created: 1, updated: 1 });
function seed() {
  S.data = {
    ws: { url: 'http://localhost', name: 'Acme' },
    me: 'm2',
    members: [
      { id: 'm1', name: 'Alice', role: 'Admin', status: 'active', tz: 'Europe/Paris' },
      { id: 'm2', name: 'Bob', role: 'Member', status: 'active', tz: 'Europe/Paris' },
    ],
    projects: [{ id: 'p1', name: 'P', color: '#123456', archived: false, perms: { m2: 'Can edit' }, members: ['m1', 'm2'], teams: [] }],
    tasks: [
      {
        id: 't1',
        key: 'P-1',
        title: 'Ship the thing',
        project: 'p1',
        status: 'todo',
        labels: [],
        deps: [],
        attachments: [],
        timeEntries: [entry('e1', 'm2', 60), entry('e2', 'm1', 45, 'deep work')],
        subtasks: [
          { id: 's1', parentId: null, title: 'Child A', done: false, assignees: [], timeEntries: [entry('eS', 'm1', 30)] },
          { id: 's2', parentId: 's1', title: 'Grandchild', done: false, assignees: [], timeEntries: [entry('eS2', 'm2', 15, 'x')] },
        ],
      },
    ],
    events: [],
    comments: [],
    activity: [],
    notifs: [],
    files: [],
    projOrder: [],
    savedViews: [],
    recentSearches: [],
    templates: [],
  };
  S.ui.timeDraft = null;
  S.ui.timeArm = null;
  S.ui.pop = null;
}
seed();

const { timePillHtml, timeSectionHtml, timeDraftOpen, timeDraftError, subtaskEffectiveMinutes, timeArmKey, timeArmMatch } =
  await import('../src/features/time-drawer.js');
const A = (await import('../src/actions/actions.js')).A;
const IN = (await import('../src/actions/actions.js')).IN;
const { applyPatch } = await import('../src/actions/actions.js');
const { popHtml } = await import('../src/overlays/popovers.js');
const t1 = () => D().tasks[0];

const reset = () => {
  seed();
  putQueue = [];
  putCalls.length = 0;
};

/* ================= the static contract (frozen pins) ================= */

test('the time surfaces use ONLY the frozen time-machine action ids — never legacy data-a="pop"', () => {
  const src = source('src/features/time-drawer.js');
  const sites = [...src.matchAll(/data-a="([A-Za-z0-9_-]+)"/g)].map(m => m[1]);
  assert.ok(sites.length > 0, 'the module must carry delegated actions');
  for (const a of sites) assert.ok(TIME_ACTIONS.has(a), `data-a="${a}" is not in the frozen TIME_ACTIONS set`);
  assert.ok(!src.includes('data-a="pop"'), 'time markup must never ride the legacy pop action');
  assert.ok(src.includes('data-submit="timeSubmit"'), 'the popover form submits through the native data-submit seam');
  assert.ok(src.includes('data-in="timeDraft"'), 'the popover inputs ride data-in="timeDraft"');
  assert.ok(src.includes('data-drawer-section="time"'), 'the section anchors the one-shot focus target');
  assert.ok(/data-drawer-section="time"[^>]*tabindex="-1"/.test(src), 'the focus target must be tabindex="-1"');
});

test('the drawer renders the Time prop and section; the popover switch has the logtime case', () => {
  const drawer = source('src/overlays/drawer.js');
  assert.ok(drawer.includes('timePillHtml'), 'the kv props carry the time pill');
  assert.ok(drawer.includes('timeSectionHtml'), 'the drawer body carries the Time section');
  assert.ok(drawer.includes("from '../features/time-drawer.js'"), 'the drawer imports the shared module');
  assert.ok(drawer.includes('logTime: timeAccess(t).canLog'), 'the drawer checklist opts into the log affordance ONLY through the access gate (UAT F1)');
  const pops = source('src/overlays/popovers.js');
  assert.ok(pops.includes("case 'logtime':"), 'popHtml switches on the logtime case');
  const detail = source('src/features/subtask-detail.js');
  assert.ok(detail.includes('timeSectionHtml'), 'the subtask detail view carries the Time section');
  const checklist = source('src/features/subtask-popovers.js');
  assert.ok(checklist.includes('opt.logTime'), 'the checklist honors the drawer-only opt');
});

/* ================= the pill + section visibility (T-143-05) ================= */

test('a member pill is a log affordance carrying the frozen action id; a viewer pill is a read-only total', () => {
  reset();
  const pill = timePillHtml(t1());
  assert.ok(pill.includes('data-a="timePop"'), 'the member pill opens the log popover');
  assert.ok(!pill.includes('data-a="pop"'), 'never the legacy pop id');
  api.workspace.role = 'viewer';
  try {
    const vpill = timePillHtml(t1());
    assert.ok(!vpill.includes('<button'), 'the viewer pill must not be a button');
    assert.ok(vpill.includes(fmtMinutes(150)), 'the viewer still sees the honest rollup total');
  } finally {
    api.workspace.role = 'member';
  }
});

test('a member reads only their own rows; an admin reads every row with attribution', () => {
  reset();
  const memberHtml = timeSectionHtml(t1());
  assert.ok(memberHtml.includes('>Bob</span>'), 'own row visible');
  assert.ok(!memberHtml.includes('Alice'), 'foreign rows hidden from a member');
  assert.ok(!memberHtml.includes('Former member'), 'no phantom rows');

  api.workspace.role = 'admin';
  try {
    D().tasks[0].timeEntries.push(entry('e3', 'gone', 20));
    const adminHtml = timeSectionHtml(t1());
    assert.ok(adminHtml.includes('Alice'), 'admin sees foreign rows');
    assert.ok(adminHtml.includes('Former member'), 'departed members render the honest label');
    assert.ok(adminHtml.includes('data-a="timeDelete"'), 'admin rows carry the delete control');
  } finally {
    api.workspace.role = 'member';
  }
});

test('the section rollup uses the subtree-inclusive arithmetic; a subtask section sums its descendants', () => {
  reset();
  assert.ok(timeSectionHtml(t1()).includes(fmtMinutes(150)), 'root total = 60+45+30+15');
  const s1 = t1().subtasks[0];
  assert.equal(subtaskEffectiveMinutes(t1(), s1), 45, 'child total = own 30 + grandchild 15');
  const section = timeSectionHtml(t1(), { subtask: s1 });
  assert.ok(section.includes(fmtMinutes(45)), 'the subtask section renders its own subtree total');
  assert.ok(section.includes('data-sid="s1"'), 'its log button targets the subtask node');
});

/* ================= the draft lifecycle (D-16/D-17) ================= */

test('timeDraftOpen drafts the actor-tz today and pre-fills an existing entry keeping its id', () => {
  reset();
  const fresh = timeDraftOpen('t1');
  assert.equal(fresh.date, TODAY, 'the default date is the actor-tz today');
  assert.equal(fresh.edit, false);
  assert.ok(fresh.id && fresh.id !== 'e1', 'a fresh draft mints its own id');
  const edit = timeDraftOpen('t1', null, 'e1');
  assert.equal(edit.edit, true);
  assert.equal(edit.id, 'e1', 'an edit keeps the entry id');
  assert.equal(edit.minutes, '60');
  assert.equal(edit.note, '');
  assert.equal(timeDraftOpen('t1', null, 'nope'), null, 'an unknown entry id opens nothing');
  assert.equal(timeDraftOpen('ghost'), null, 'an unknown task opens nothing');
});

test('timeDraftError mirrors the server bounds with the frozen codes', () => {
  reset();
  const ok = { minutes: 90, date: TODAY, note: 'n' };
  assert.equal(timeDraftError(ok), null);
  for (const bad of [0, -5, 1441, 1.5, 'abc', NaN]) assert.equal(timeDraftError({ ...ok, minutes: bad }), 'timeEntryMinutes', `minutes ${bad}`);
  assert.equal(timeDraftError({ ...ok, date: TOMORROW }), 'timeEntryDate', 'no future dates');
  assert.equal(timeDraftError({ ...ok, date: '2026-13-40' }), 'timeEntryDate', 'no imaginary dates');
  assert.equal(timeDraftError({ ...ok, note: 'x'.repeat(501) }), 'timeEntryNote');
});

test('A.timePop opens the popover with a stable draft — reopening the same target reuses the minted id', async () => {
  reset();
  const el = fakeEl();
  el.dataset = { a: 'timePop', pop: 'logtime', id: 't1' };
  A.timePop(el);
  assert.equal(S.ui.pop?.type, 'logtime', 'the popover is open');
  const d1 = S.ui.timeDraft;
  assert.equal(d1.task, 't1');
  assert.equal(d1.date, TODAY);
  const id1 = d1.id;
  A.timePop(el); // a rerender's re-open
  assert.equal(S.ui.timeDraft, d1, 'the SAME draft object survives (stable id — D-17)');
  assert.equal(S.ui.timeDraft.id, id1);
});

test('the popover markup: presets carry aria-pressed, the submit button never carries data-a', () => {
  reset();
  const el = fakeEl();
  el.dataset = { a: 'timePop', pop: 'logtime', id: 't1' };
  A.timePop(el);
  A.timePreset({ dataset: { v: '30' } });
  assert.equal(S.ui.timeDraft.minutes, '30', 'the preset writes the draft minutes');
  const html = popHtml(S.ui.pop);
  assert.ok(html.includes('data-submit="timeSubmit"'), 'native form submit');
  assert.ok(html.includes('aria-pressed="true"'), 'exactly the picked preset is pressed');
  assert.ok(html.includes(`>${fmtMinutes(30)}<`), 'preset labels come from fmtMinutes');
  const submit = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0] || '';
  assert.ok(submit, 'the form has a submit button');
  assert.ok(!submit.includes('data-a='), 'the submit button is not a delegated action');
  assert.ok(html.includes('data-in="timeDraft"'), 'inputs ride the draft handler');
  assert.ok(html.includes(`max="${TODAY}"`), 'the date input max is the actor-tz today');
});

test('IN.timeDraft writes the edited field into the draft', () => {
  reset();
  const el = fakeEl();
  el.dataset = { in: 'timeDraft', k: 'note' };
  el.value = 'hello';
  S.ui.timeDraft = timeDraftOpen('t1');
  IN.timeDraft(el);
  assert.equal(S.ui.timeDraft.note, 'hello');
});

/* ================= the commit seam ================= */

test('submit PUTs the FULL entries array, adopts the acknowledged server row + activity, closes cleanly', async () => {
  reset();
  const el = fakeEl();
  el.dataset = { a: 'timePop', pop: 'logtime', id: 't1' };
  A.timePop(el);
  S.ui.timeDraft.minutes = '90';
  S.ui.timeDraft.note = 'focus';
  putQueue = [
    {
      status: 200,
      data: {
        revision: 7,
        timeChanges: [
          {
            task: 't1',
            subtask: null,
            id: 'srv-1',
            entry: { id: 'srv-1', memberId: 'm2', minutes: 90, date: TODAY, note: 'focus', created: 5, updated: 5 },
            activity: { id: 'act-1', verb: 'loggedTimeOn', by: 'm2', task: 't1', at: 5, extra: { kind: 'timeSet', minutes: 90 } },
          },
        ],
      },
    },
  ];
  await A.timeSubmit();
  assert.equal(putCalls.length, 1, 'exactly one PUT');
  const sent = putCalls[0].body.doc.data.tasks[0].timeEntries;
  assert.ok(Array.isArray(sent) && sent.length === 3, 'the FULL array rides the PUT (echo + draft) — never a delta');
  const draftRow = sent.find(e => e.id === S.ui.timeDraft?.id || e.minutes === 90);
  assert.ok(draftRow, 'the draft row rode the PUT');
  assert.equal(draftRow.memberId, 'm2', 'the actor identity is the doc member');
  const node = t1();
  assert.ok(
    node.timeEntries.some(e => e.id === 'srv-1'),
    'the acknowledged server row replaces the draft identity',
  );
  assert.ok(!node.timeEntries.some(e => e.id === draftRow?.id && e.id !== 'srv-1'), 'the draft id is gone');
  assert.equal(D().activity.length, 1, 'server activity merged');
  assert.equal(D().activity[0].id, 'act-1');
  assert.equal(api.revision, 7, 'the acknowledged revision is adopted');
  assert.equal(S.ui.timeDraft, null, 'the draft cleared on success');
  assert.equal(S.ui.pop, null, 'the popover closed on success');
  assert.ok(!S.ui.conflict, 'a clean submit never trips conflict mode');
});

test('server activity is deduped by id across repeated acknowledgements', async () => {
  reset();
  S.ui.timeDraft = { ...timeDraftOpen('t1'), minutes: '20', date: TODAY, note: '' };
  const act = { id: 'act-dup', verb: 'loggedTimeOn', by: 'm2', task: 't1', at: 6 };
  putQueue = [
    {
      status: 200,
      data: {
        revision: 8,
        timeChanges: [
          {
            task: 't1',
            subtask: null,
            id: 'srv-d',
            entry: { id: 'srv-d', memberId: 'm2', minutes: 20, date: TODAY, note: '', created: 6, updated: 6 },
            activity: act,
          },
        ],
      },
    },
  ];
  await A.timeSubmit();
  putQueue = [{ status: 200, data: { revision: 9, timeChanges: [{ task: 't1', subtask: null, id: 'srv-e', entry: null, activity: act }] } }];
  S.ui.timeDraft = { ...timeDraftOpen('t1'), minutes: '25', date: TODAY, note: '' };
  await A.timeSubmit();
  assert.equal(D().activity.filter(a => a.id === 'act-dup').length, 1, 'one copy only');
});

test('a scoped refusal reverts the optimistic row and KEEPS the draft; a task-wide refusal matches children', async () => {
  reset();
  /* edit a foreign entry as a plain member — the server refuses it */
  S.ui.timeDraft = timeDraftOpen('t1', null, 'e2');
  S.ui.timeDraft.minutes = '99';
  putQueue = [{ status: 200, data: { revision: 7, refused: [{ code: 'timeEntryForbidden', project: 'p1', task: 't1', subtask: null, id: 'e2' }] } }];
  const before = t1().timeEntries.find(e => e.id === 'e2').minutes;
  await A.timeSubmit();
  assert.equal(t1().timeEntries.find(e => e.id === 'e2').minutes, before, 'the optimistic row was reverted');
  assert.ok(S.ui.timeDraft, 'the draft SURVIVES the refusal (D-17)');
  assert.equal(S.ui.timeDraft.id, 'e2');

  /* a child submit refused by a task-wide (subtask-less) refusal */
  S.ui.timeDraft = timeDraftOpen('t1', 's1');
  S.ui.timeDraft.minutes = '10';
  putQueue = [{ status: 200, data: { revision: 8, refused: [{ code: 'timeEntryProjectArchived', project: 'p1', task: 't1' }] } }];
  const res = await A.timeSubmit();
  assert.equal(res?.ok, false, 'the child submit was refused through the task-wide shape');
  assert.equal(t1().subtasks[0].timeEntries.length, 1, 'the child node was reverted');
  assert.ok(S.ui.timeDraft, 'the child draft survives too');
  S.ui.timeDraft = null;
});

test('a keyed 400 reverts without tripping conflict mode, and the draft survives', async () => {
  reset();
  S.ui.timeDraft = { ...timeDraftOpen('t1'), minutes: '5', date: TODAY, note: '' };
  putQueue = [{ status: 400, data: { error: 'timeEntryMinutes' } }];
  const n = t1().timeEntries.length;
  const res = await A.timeSubmit();
  assert.equal(res?.ok, false);
  assert.equal(res?.code, 'timeEntryMinutes');
  assert.equal(t1().timeEntries.length, n, 'reverted');
  assert.ok(S.ui.timeDraft, 'draft kept');
  assert.ok(!S.ui.conflict, 'a keyed 400 is a field error, never conflict mode');
  S.ui.timeDraft = null;
});

test('the staged delete (D-18): first click arms only, second click deletes, cancel disarms', async () => {
  reset();
  const coords = el => {
    el.dataset = { a: 'timeDelete', id: 't1', e: 'e1' };
    return el;
  };
  A.timeDelete(coords(fakeEl()));
  assert.equal(putCalls.length, 0, 'the armed click writes NOTHING');
  assert.ok(timeArmMatch(S.ui.timeArm, timeArmKey('t1', null, 'e1')), 'the arm key carries ws+task+subtask+entry');
  assert.ok(
    t1().timeEntries.some(e => e.id === 'e1'),
    'the entry still exists',
  );
  A.timeDeleteCancel(coords(fakeEl()));
  assert.equal(S.ui.timeArm, null, 'cancel disarms');
  A.timeDelete(coords(fakeEl()));
  A.timeDelete(coords(fakeEl()));
  await new Promise(r => setTimeout(r, 30));
  assert.equal(putCalls.length, 1, 'the confirmed click PUTs once');
  assert.ok(!t1().timeEntries.some(e => e.id === 'e1'), 'the entry is gone');
  assert.equal(S.ui.timeDraft, null, 'no draft is involved in a delete');
});

test('an armed confirmation never leaks across contexts (different entry stays unarmed)', () => {
  reset();
  S.ui.timeArm = timeArmKey('t1', null, 'e1');
  assert.equal(timeArmMatch(S.ui.timeArm, timeArmKey('t1', 's1', 'e1')), false, 'subtask coordinate differs');
  assert.equal(timeArmMatch(S.ui.timeArm, timeArmKey('t2', null, 'e1')), false, 'task coordinate differs');
  assert.equal(timeArmMatch(S.ui.timeArm, timeArmKey('t1', null, 'e2')), false, 'entry coordinate differs');
  assert.equal(timeArmMatch(S.ui.timeArm, timeArmKey('t1', null, 'e1')), true, 'exact match only');
});

/* ---------- the chip deep-link (143-02 D-20) ---------- */

test('A.timeOpenTask opens the drawer and hands focus to the Time section when data-focus="time" rides the chip', () => {
  reset();
  const calls = { drawerFocus: 0, secFocus: 0, scroll: 0 };
  const drEl = fakeEl();
  drEl.focus = () => calls.drawerFocus++;
  drEl.contains = () => false;
  const sec = fakeEl();
  sec.focus = () => calls.secFocus++;
  sec.scrollIntoView = () => calls.scroll++;
  const realQ = document.querySelector;
  document.querySelector = sel => {
    if (sel === '.drawer') return drEl;
    if (String(sel).includes('data-drawer-section')) return sec;
    if (sel === '#app' || sel === '#layer') return fakeEl(); /* render()'s paint targets */
    return null;
  };
  try {
    const chip = fakeEl();
    chip.dataset = { a: 'timeOpenTask', id: 't1', focus: 'time' };
    A.timeOpenTask(chip);
    assert.equal(S.ui.drawer, 't1', 'the drawer opened for the task');
    assert.equal(calls.secFocus, 1, 'the Time section received focus');
    assert.ok(calls.scroll >= 1, 'the section scrolled into view');
    assert.equal(S.ui.pop, null, 'no popover is involved');
    /* the one-shot is NOT sticky: a plain open (no data-focus) never
       re-targets the section */
    const plain = fakeEl();
    plain.dataset = { a: 'openTask', id: 't1' };
    A.openTask(plain);
    assert.equal(calls.secFocus, 1, 'the section focus was consumed one-shot');
  } finally {
    document.querySelector = realQ;
  }
});

/* ---------- copies never carry the original's time history ---------- */

test('A.dupTask strips timeEntries from the clone — task AND subtasks — and leaves the original intact', () => {
  reset();
  const before = D().tasks.length;
  A.dupTask({ dataset: { id: 't1' } });
  const dup = D().tasks[before];
  assert.ok(dup && dup.id !== 't1', 'the duplicate exists');
  assert.ok(!dup.timeEntries?.length, 'the clone carries NO task-level entries');
  assert.ok(
    dup.subtasks.every(s => !s.timeEntries?.length),
    'no clone subtask carries entries',
  );
  assert.equal(t1().timeEntries.length, 2, 'the ORIGINAL keeps its entries');
  assert.ok(
    t1().subtasks.every(s => s.timeEntries?.length),
    'the original subtasks keep theirs',
  );
});

test('A.dupProject strips timeEntries from every cloned task', () => {
  reset();
  A.dupProject({ dataset: { id: 'p1' } });
  const np = D().projects.find(p => p.id !== 'p1');
  assert.ok(np, 'the project copy exists');
  const copies = D().tasks.filter(x => x.project === np.id);
  assert.equal(copies.length, 1, 'the tasks were cloned');
  assert.ok(
    copies.every(x => !x.timeEntries?.length),
    'no cloned task carries entries',
  );
  assert.ok(
    copies.every(x => x.subtasks.every(s => !s.timeEntries?.length)),
    'no cloned subtask carries entries',
  );
});

test('the recurrence clone (status → done on a recurring task) starts its next occurrence with an EMPTY history', () => {
  reset();
  const tk = t1();
  tk.recur = 'Weekly';
  tk.due = '2026-12-10';
  applyPatch(tk, { status: 'done' });
  const next = D().tasks[D().tasks.length - 1];
  assert.ok(next && next.id !== tk.id, 'the next occurrence was created');
  assert.equal(next.status, 'todo', 'reborn as todo');
  assert.ok(!next.timeEntries?.length, 'the next occurrence carries NO entries');
  assert.ok(
    next.subtasks.every(s => !s.timeEntries?.length),
    'no carried subtask entries either',
  );
  assert.equal(tk.timeEntries.length, 2, 'the completed occurrence keeps its history');
});

test('the adopted revision is NOT published when the workspace switched mid-flight', async () => {
  reset();
  /* The PUT stub swings the active workspace to beta before resolving —
     putWorkspace must only adopt the revision while the SAME slug is
     still active (plan 143-02: workspace-switch guard). */
  globalThis.fetch = async (path, init) => {
    path = String(path);
    if (init?.method === 'PUT' && /\/api\/workspaces\/acme$/.test(path)) {
      await api.loadWorkspace('beta');
      return { ok: true, status: 200, text: async () => JSON.stringify({ revision: 99 }) };
    }
    if (path.endsWith('/api/workspaces/beta')) return { ok: true, status: 200, text: async () => JSON.stringify({ ...WS_ROW, slug: 'beta', revision: 5 }) };
    if (/\/api\/workspaces\/acme$/.test(path)) return { ok: true, status: 200, text: async () => JSON.stringify(WS_ROW) };
    if (path.includes('/api/config')) return { ok: true, status: 200, text: async () => JSON.stringify({ app: 'projects', url: 'http://localhost' }) };
    if (path.includes('/api/auth/me')) return { ok: true, status: 200, text: async () => '{}' };
    return { ok: true, status: 200, text: async () => '{}' };
  };
  const r = await api.putWorkspace({ data: D() });
  assert.ok(r.ok, 'the PUT itself succeeded');
  assert.notEqual(api.revision, 99, 'a switched workspace must not adopt the stale revision');
  assert.equal(api.workspace?.slug, 'beta', 'the workspace actually switched');
  assert.equal(api.revision, 5, 'the revision belongs to the ACTIVE workspace (beta), not the stale ack');
  stubFetch();
  await api.loadWorkspace('acme');
});
