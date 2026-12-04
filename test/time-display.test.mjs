/* =====================================================================
   Phase 143 (143-03) — the read-only time display surfaces (TT-04).

   The table Time column (D-06/D-11), the faint board/list chips
   (D-19/D-20) and the shared chip trigger all render through the ONE
   shared rollup (subtree.effectiveMinutes) and the ONE shared formatter
   (i18n.fmtMinutes) — never a per-surface re-derivation. These tests
   render the REAL shipped renderers against a canonical seeded
   workspace, the same doc-level pattern as creator-watcher and
   activity-verbs (browser globals stubbed, virtual:icons redirected).

   Focus contract: every positive chip is a native button with
   data-a="timeOpenTask" data-id data-focus="time" — the delegated
   action Plan 02's drawer handler consumes (its tests own the receiving
   side; this suite owns the emitted markup).
   ===================================================================== */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../src/locales/en.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };

/* The browser modules read document/window while they load — the same
   stub set as test/creator-watcher.test.mjs, registered before the
   dynamic imports (plain Node cannot resolve 'virtual:icons'). */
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

const { register } = await import('node:module');
register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url), import.meta.url);

const { timeChip } = await import('../src/components/time-chip.js');
const { TCOLS, tcell, tableHtml } = await import('../src/views/table.js');
const { applyDoc, S } = await import('../src/core/store.js');
const { t, fmtMinutes } = await import('../src/core/i18n.js');

/* ---------- canonical workspace ---------- */

/* t1: zero OWN minutes, 90 subtree minutes from descendants only — the
   D-06 case a naive own-only column gets wrong. t2: no time anywhere.
   t3: own-only minutes. */
function seedDoc() {
  applyDoc(
    {
      data: {
        me: 'u1',
        members: [
          { id: 'u1', name: 'Ada', status: 'active' },
          { id: 'u2', name: 'Bob', status: 'active' },
        ],
        projOrder: ['p1'],
        projects: [{ id: 'p1', key: 'WEB', seq: 1, name: 'Web' }],
        tasks: [
          {
            id: 't1',
            key: 'WEB-1',
            title: 'Deep work',
            project: 'p1',
            status: 'todo',
            priority: 'none',
            order: 1,
            labels: [],
            assignees: [],
            attachments: [],
            timeEntries: [],
            subtasks: [
              {
                id: 's1',
                parentId: null,
                position: 0,
                title: 'child',
                done: false,
                timeEntries: [{ id: 'e1', memberId: 'u2', minutes: 60, date: '2026-12-01' }],
              },
              {
                id: 's2',
                parentId: 's1',
                position: 1,
                title: 'grandchild',
                done: false,
                timeEntries: [{ id: 'e2', memberId: 'u2', minutes: 30, date: '2026-12-01' }],
              },
            ],
          },
          {
            id: 't2',
            key: 'WEB-2',
            title: 'No time',
            project: 'p1',
            status: 'todo',
            priority: 'none',
            order: 2,
            labels: [],
            assignees: [],
            attachments: [],
            timeEntries: [],
            subtasks: [],
          },
          {
            id: 't3',
            key: 'WEB-3',
            title: 'Own time',
            project: 'p1',
            status: 'todo',
            priority: 'none',
            order: 3,
            labels: [],
            assignees: [],
            attachments: [],
            timeEntries: [{ id: 'e3', memberId: 'u1', minutes: 15, date: '2026-12-02' }],
            subtasks: [],
          },
        ],
        comments: [],
      },
    },
    1,
  );
}
seedDoc();

const T1 = S.data.tasks.find(x => x.id === 't1');
const T2 = S.data.tasks.find(x => x.id === 't2');

const CHIP_RE = /<button type="button"[^>]*data-a="timeOpenTask"[^>]*>/;

/* ---------- 1. the shared chip ---------- */

test('the chip renders a positive subtree total as the D-20 drawer trigger', () => {
  const html = timeChip(T1);
  assert.match(html, CHIP_RE, 'the chip is not the native timeOpenTask trigger');
  assert.match(html, / data-id="t1"/, 'the chip does not carry its task id');
  assert.match(html, / data-focus="time"/, 'the chip does not ask the drawer for the Time section');
  assert.ok(html.includes('1h 30m'), `the chip does not show the shared-formatted total: ${html}`);
  assert.match(html, /aria-label="([^"]*)"/, 'the chip has no accessible name');
});

test('the chip accessible name is the frozen a11y.timeChip key with the task name and formatted total', () => {
  const got = timeChip(T1).match(/aria-label="([^"]*)"/)[1];
  const want = t('a11y.timeChip', { name: 'Deep work', total: fmtMinutes(90) });
  assert.equal(got, want, 'the chip name does not compose through a11y.timeChip');
  assert.ok(en['a11y.timeChip'].includes('{name}') && en['a11y.timeChip'].includes('{total}'), 'en lost the a11y.timeChip placeholders');
  assert.ok(fr['a11y.timeChip'].includes('{name}') && fr['a11y.timeChip'].includes('{total}'), 'fr lost the a11y.timeChip placeholders');
});

test('a hostile task title is escaped at the chip interpolation point', () => {
  applyDoc(
    {
      data: {
        me: 'u1',
        members: [{ id: 'u1', name: 'Ada', status: 'active' }],
        projOrder: ['p1'],
        projects: [{ id: 'p1', key: 'WEB', seq: 1, name: 'Web' }],
        tasks: [
          {
            id: 'tx"><script>',
            key: 'WEB-9',
            title: '"><script>evil</script>',
            project: 'p1',
            status: 'todo',
            order: 1,
            labels: [],
            assignees: [],
            attachments: [],
            timeEntries: [{ id: 'e1', memberId: 'u1', minutes: 5, date: '2026-12-01' }],
            subtasks: [],
          },
        ],
        comments: [],
      },
    },
    2,
  );
  const evil = S.data.tasks[0];
  const html = timeChip(evil);
  assert.doesNotMatch(html, /<script>/, 'a stored title reached the markup unescaped');
  assert.doesNotMatch(html, /data-id="tx">/, 'a stored id reached the markup unescaped');
  seedDoc();
});

test('a zero task renders NO chip — and the dash variant renders the house dash', () => {
  assert.equal(timeChip(T2), '', 'a zero task generated a time button');
  assert.equal(timeChip(T2, { dash: true }), '<span class="faint">—</span>', 'the dash variant is not the house dash');
});

/* ---------- 2. the table Time column ---------- */

test('TCOLS carries the time column with its frozen catalogue key and width', () => {
  assert.deepEqual(
    TCOLS.find(c => c[0] === 'time'),
    ['time', 'page.columns.time', 92],
    'the time column def is missing or wrong',
  );
  assert.ok(en['page.columns.time'], 'page.columns.time is not in the en catalogue');
  assert.ok(fr['page.columns.time'], 'page.columns.time is not in the fr catalogue');
});

test('the time cell shows the subtree total for a descendants-only task and the dash for zero', () => {
  const positive = tcell(T1, 'time');
  assert.match(positive, /^<td[^>]*>/, 'the time cell is not a plain table cell');
  assert.ok(positive.includes('1h 30m'), `the descendants-only task shows a wrong total: ${positive}`);
  assert.match(positive, CHIP_RE, 'the positive cell is not the drawer trigger');
  const zero = tcell(T2, 'time');
  assert.doesNotMatch(zero, CHIP_RE, 'a zero task generated a time button in the table');
  assert.ok(zero.includes('—'), 'the zero cell lost its dash');
});

test('the table renders the Time column for real fixtures and the picker can hide it', () => {
  const ts = S.data.tasks;
  const html = tableHtml(ts, 'projcheck');
  assert.match(html, /data-rsz="time"/, 'the time header lost its resize handle');
  assert.ok(!html.includes('data-f="time"'), 'the time header must not be a sortBy action');
  assert.ok(html.includes('data-f="title"'), 'the other headers lost their literal sort-action site');
  assert.ok(html.includes('1h 30m'), 'the rendered table does not show the descendants-only total');

  /* the existing visibility path: the same view hides the column on BOTH
     the desktop table and the mobile card */
  const v = S.views.projcheck;
  v.hidden.push('time');
  const hidden = tableHtml(ts, 'projcheck');
  assert.ok(!hidden.includes('data-rsz="time"'), 'the hidden time header still renders');
  assert.ok(!hidden.includes('1h 30m'), 'the hidden time value still renders on desktop or mobile');
  v.hidden.splice(v.hidden.indexOf('time'), 1);
});

/* ---------- 3. the board card and list chips (D-19/D-20) ---------- */

const { kcard } = await import('../src/views/board.js');
const { taskRow, miniRow } = await import('../src/components/task-list.js');

test('the board card shows exactly one faint chip for a positive task and none for zero', () => {
  const card = kcard(T1);
  assert.equal((card.match(/data-a="timeOpenTask"/g) || []).length, 1, 'the board card does not show exactly one time chip');
  assert.equal((kcard(T2).match(/data-a="timeOpenTask"/g) || []).length, 0, 'a zero task got a chip on the board');
  assert.match(card, / class="m" data-a="timeOpenTask"/, 'the board chip does not use the card meta chip styling');
  assert.match(card, / data-focus="time"/, 'the board chip lost the drawer focus contract');
  /* normal card dragging is preserved — the chip must not break the
     draggable card surface */
  assert.match(card, / draggable="true" data-drag-card="t1"/, 'the board card lost its drag surface');
  assert.equal((card.match(/data-a="openTask"/g) || []).length, 1, 'the card root lost its openTask action');
});

test('the project list row shows the chip beside the inline title metadata — one for positive, none for zero', () => {
  const row = taskRow(T1, [], '18px 30px minmax(220px,1fr) 40px', { key: 'proj' });
  assert.equal((row.match(/data-a="timeOpenTask"/g) || []).length, 1, 'the project List row does not show exactly one time chip');
  assert.equal(
    (taskRow(T2, [], '18px 30px minmax(220px,1fr) 40px', { key: 'proj' }).match(/data-a="timeOpenTask"/g) || []).length,
    0,
    'a zero task got a chip in the list',
  );
  assert.match(row, / class="meta-mini" data-a="timeOpenTask"/, 'the list chip does not use the inline title metadata styling');
  assert.match(row, / data-focus="time"/, 'the list chip lost the drawer focus contract');
  /* no grid track was added: the chip lives inside the title cell markup,
     before the column cells */
  const ttl = row.slice(row.indexOf('class="ttl"'), row.indexOf('class="c-more"'));
  assert.ok(ttl.includes('data-a="timeOpenTask"'), 'the list chip left the inline title metadata');
});

test('the compact mini row shows the chip beside the due metadata', () => {
  const row = miniRow(T1, { noProj: true });
  assert.equal((row.match(/data-a="timeOpenTask"/g) || []).length, 1, 'the compact mini row does not show exactly one time chip');
  assert.equal((miniRow(T2, { noProj: true }).match(/data-a="timeOpenTask"/g) || []).length, 0, 'a zero task got a chip in the mini row');
  const dueIdx = row.indexOf('width:74px');
  const chipIdx = row.indexOf('data-a="timeOpenTask"');
  assert.ok(dueIdx > -1 && chipIdx > dueIdx, 'the mini chip is not beside the due metadata');
});

test('every surface emits the exact same trigger contract — one frozen shape everywhere', () => {
  for (const html of [tcell(T1, 'time'), kcard(T1), taskRow(T1, [], '18px 30px minmax(220px,1fr) 40px', {}), miniRow(T1, {})]) {
    const chip = html.match(/<button type="button"[^>]*data-a="timeOpenTask"[^>]*>/)[0];
    assert.ok(chip.includes('data-id="t1"') && chip.includes('data-focus="time"') && chip.includes('aria-label='), `the trigger contract diverged: ${chip}`);
  }
});
