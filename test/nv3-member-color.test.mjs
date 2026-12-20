/* =====================================================================
   test: nv3-member-color — Phase 193 NV3 (member-color avatar style
   injection), RED-FIRST suite.

   NV3 fingerprint: a stored workspace member colour `c` must never
   break out of the avatar `style="--c:..."` attribute or inject
   markup. RED-FIRST REQUIREMENT: the three named regression tests
   below fail on the unfixed tree — the server stores and serves a
   malicious member `c` verbatim at both doc funnels (write:
   `docFromClient`, read: `normalizeDoc`) and `av()` interpolates it
   raw — and they pass only after member colours are normalised to the
   safe fallback #6B7280 and `av()` validates/escapes.

   Server cells ride the shared isolated-server harness (a real
   server.js on an ephemeral port with its own SQLite DATA_DIR); the
   client cell imports the real browser modules through the
   virtual-icons loader harness (same idiom as test/i18n-search).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { register } from 'node:module';
import { test } from 'node:test';
import { ADMIN, login, startServer, withDb } from './helpers/server.mjs';
import { createVisibilityFixtureDb, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';

/* The sources import `virtual:icons` (a Vite virtual module), so the
   suite registers the resolver hook first and then imports the real
   browser modules — the client code runs as shipped, not a
   re-implementation. The browser modules read `document`, `navigator`
   and `localStorage` while they load, so those globals are stubbed
   before the dynamic imports. */
register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));
globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  addEventListener: () => {},
  body: {},
  title: '',
};
Object.defineProperty(globalThis, 'navigator', {
  value: { platform: 'Linux', userAgent: 'node' },
  configurable: true,
  writable: true,
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};

const store = await import('../src/core/store.js');
const { av, avStack, fmtComment } = await import('../src/ui/helpers.js');
const { pageMembers } = await import('../src/pages/members.js');
const { mem, me, notifyMembers } = store;

/* The malicious payload: attribute breakout + an injected <img> handler. */
const PAYLOAD = 'red"><img src=x onerror=window.__xss=1>';
const HEX = /^#[0-9a-f]{6}$/i;

/* Admin doc PUT with a malicious member `c`: the stored row and the next
   served GET must carry a safe 6-hex colour, never the payload. */
test('NV3 server write: admin doc PUT with malicious member c stores a safe hex colour', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200, 'fixture operator signs in');
    const get = await s.client.get('/api/workspaces/acme');
    assert.equal(get.status, 200);
    /* The write-funnel cell must exercise the admin branch of docFromClient. */
    assert.match(String(get.data.role), /owner|admin/i, `seeded operator must be an admin/owner member (got ${get.data.role})`);
    assert.ok(Array.isArray(get.data.doc?.data?.members) && get.data.doc.data.members.length > 0, 'served doc carries a member roster');
    const doc = JSON.parse(JSON.stringify(get.data.doc));
    /* Account-backed profiles absent from the stored roster are dropped by the
       write funnel and re-added on read — the NV3 admin-write surface is the
       doc-only member branch (server.js docFromClient pass-through). */
    doc.data.members.push({ id: 'm_evil', name: 'Mallory Doc', title: '', role: 'Member', tz: '', c: PAYLOAD });
    const put = await s.client.put('/api/workspaces/acme', { revision: get.data.revision, doc });
    assert.equal(put.status, 200);
    const stored = withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(get.data.id));
    const storedDoc = JSON.parse(stored.doc);
    const storedEvil = storedDoc.data.members.find(m => m?.id === 'm_evil');
    assert.ok(storedEvil, 'doc-only member persisted');
    assert.match(storedEvil.c, HEX, 'stored member colour is normalised to 6-hex');
    assert.ok(!JSON.stringify(storedDoc).includes('onerror'), 'payload never persisted');
    const served = await s.client.get('/api/workspaces/acme');
    const servedEvil = served.data.doc.data.members.find(m => m?.id === 'm_evil');
    assert.ok(servedEvil, 'doc-only member served');
    assert.match(servedEvil.c, HEX, 'served member colour is normalised');
    assert.ok(!JSON.stringify(served.data.doc).includes('onerror'), 'payload never served');
  } finally {
    await server.stop();
  }
});

/* Read-heal: a pre-poisoned stored doc (member `c` seeded directly in
   SQLite) is healed by the read funnel on the next GET. */
test('NV3 server read-heal: a pre-poisoned stored doc is healed on GET', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const get = await s.client.get('/api/workspaces/acme');
    assert.equal(get.status, 200);
    const id = get.data.id;
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc, revision from workspaces where id = ?').get(id);
      const d = JSON.parse(row.doc);
      /* The stored roster starts empty (syncProfiles completes it from
         memberships on read) — seed the payload as a doc-only member at the
         front so the served members[0] is the poisoned record. */
      if (!Array.isArray(d.data.members)) d.data.members = [];
      d.data.members.unshift({ id: 'm_poison', name: 'Mallory Eve', c: PAYLOAD });
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), id);
    });
    const served = await s.client.get('/api/workspaces/acme');
    assert.match(served.data.doc.data.members[0].c, HEX, 'read funnel heals the stored payload');
    assert.ok(!JSON.stringify(served.data.doc).includes('onerror'), 'payload never served');
  } finally {
    await server.stop();
  }
});

/* Client sink: av() must validate `m.c` against the hex invariant, fall
   back to #6B7280, and escape the initials. */
test('NV3 client: av() never breaks out of style or injects markup', () => {
  const previous = store.S.data;
  try {
    store.S.data = { members: [{ id: 'm_x', name: 'Mallory Eve', c: PAYLOAD }] };
    const html = av('m_x');
    assert.match(html, /style="--c:#6B7280"/, 'malicious colour falls back to #6B7280');
    assert.ok(!html.includes('<img'), 'no injected markup');
    assert.ok(!html.includes('onerror='), 'no handler payload in the output');
  } finally {
    store.S.data = previous;
  }
});

/* =====================================================================
   Phase 193 NV3 expansion pins (plan task 2): boundaries, absent-c
   preservation, non-admin heal, malformed shapes, client passthrough/
   escaping and the source/i18n invariants. These pin the ALREADY-fixed
   tree — a failure here is a real defect, not a RED phase.
   ===================================================================== */

const NO_C_MEMBER = { id: 'm_noc', name: 'Noa Nocolour', title: 'Designer', role: 'Member', status: 'active', teams: [], last: 0, tz: 'Europe/Paris' };

/* One admin doc-PUT round-trip with a fresh GET per iteration (each PUT
   bumps the revision). Returns the stored doc JSON. */
async function adminPutMember(server, session, mutate) {
  const get = await session.get('/api/workspaces/acme');
  assert.equal(get.status, 200);
  const doc = JSON.parse(JSON.stringify(get.data.doc));
  mutate(doc);
  const put = await session.put('/api/workspaces/acme', { revision: get.data.revision, doc });
  return { put, wsId: get.data.id };
}

const storedWsDoc = (server, id) => JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(id)).doc);

test('NV3 boundaries: present valid hex passes through and present invalid values normalise to #6B7280', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const cases = [
      { c: '#ABCDEF', expect: '#ABCDEF' },
      { c: '#6b7280', expect: '#6b7280' },
      { c: '#8B5F6', expect: '#6B7280' },
      { c: '#GGGGGG', expect: '#6B7280' },
      { c: 123, expect: '#6B7280' },
      { c: {}, expect: '#6B7280' },
      { c: null, expect: '#6B7280' },
    ];
    for (const { c, expect } of cases) {
      const { put, wsId } = await adminPutMember(server, s.client, doc => {
        doc.data.members = doc.data.members.filter(m => m?.id !== 'm_bound');
        doc.data.members.push({ id: 'm_bound', name: 'Bound Bea', title: '', role: 'Member', tz: '', c });
      });
      assert.equal(put.status, 200, `PUT accepts member c=${JSON.stringify(c)}`);
      const storedMember = storedWsDoc(server, wsId).data.members.find(m => m?.id === 'm_bound');
      assert.equal(storedMember.c, expect, `stored c=${JSON.stringify(c)} → ${expect}`);
      const served = await s.client.get('/api/workspaces/acme');
      const servedMember = served.data.doc.data.members.find(m => m?.id === 'm_bound');
      assert.equal(servedMember.c, expect, `served c=${JSON.stringify(c)} → ${expect}`);
    }
  } finally {
    await server.stop();
  }
});

test('NV3 absent-c preservation: a member without c keeps no c key on read and write', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const { put, wsId } = await adminPutMember(server, s.client, doc => {
      doc.data.members.push({ ...NO_C_MEMBER });
    });
    assert.equal(put.status, 200);
    const storedMember = storedWsDoc(server, wsId).data.members.find(m => m?.id === 'm_noc');
    assert.ok(storedMember, 'member persisted');
    assert.equal(Object.prototype.hasOwnProperty.call(storedMember, 'c'), false, 'no c key injected on write');
    assert.deepEqual(storedMember, NO_C_MEMBER, 'the member keeps its seeded fields byte-for-byte');
    const served = await s.client.get('/api/workspaces/acme');
    const servedMember = served.data.doc.data.members.find(m => m?.id === 'm_noc');
    assert.equal(Object.prototype.hasOwnProperty.call(servedMember, 'c'), false, 'no c key injected on read');
    assert.deepEqual(servedMember, NO_C_MEMBER, 'the served member keeps its seeded fields byte-for-byte');
  } finally {
    await server.stop();
  }
});

test('NV3 non-admin write: a pre-poisoned stored member is healed after a non-admin doc PUT', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-nv3-nonadmin-'));
  createVisibilityFixtureDb(dataDir);
  const server = await startServer({ dataDir });
  try {
    const s = await login(server.base, 'plain@visfix.local', VIS_PASSWORD);
    assert.equal(s.status, 200, 'plain member signs in');
    const get = await s.client.get(`/api/workspaces/${VIS_WS.slug}`);
    assert.equal(get.status, 200);
    /* Pre-poison the doc-only profile directly in the stored row. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
      const d = JSON.parse(row.doc);
      const m = d.data.members.find(x => x?.id === 'm_doconly');
      assert.ok(m, 'fixture doc-only member exists');
      m.c = PAYLOAD;
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), VIS_WS.id);
    });
    /* The non-admin PUT replaces the roster with the stored (poisoned) one —
       the write normaliser runs after the role gates and re-persists healed. */
    const doc = JSON.parse(JSON.stringify(get.data.doc));
    const put = await s.client.put(`/api/workspaces/${VIS_WS.slug}`, { revision: get.data.revision, doc });
    assert.equal(put.status, 200);
    const storedDoc = storedWsDoc(server, VIS_WS.id);
    assert.equal(storedDoc.data.members.find(m => m?.id === 'm_doconly')?.c, '#6B7280', 'non-admin PUT re-persists the healed colour');
    assert.ok(!JSON.stringify(storedDoc).includes('onerror'), 'payload never persisted');
  } finally {
    await server.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('NV3 malformed shapes: non-array members and null/primitive entries do not throw', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    /* WRITE: null/primitive entries ride the doc-only branch without a 500. */
    const { put } = await adminPutMember(server, s.client, doc => {
      doc.data.members = [null, 'x', 7];
    });
    assert.equal(put.status, 200, 'PUT with junk member entries completes');
    let served = await s.client.get('/api/workspaces/acme');
    assert.equal(served.status, 200, 'GET after junk-member write completes');
    assert.ok(Array.isArray(served.data.doc.data.projects), 'the rest of the doc round-trips');
    /* READ: a stored non-array members value must not throw either. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(served.data.id);
      const d = JSON.parse(row.doc);
      d.data.members = 'not-an-array';
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), served.data.id);
    });
    served = await s.client.get('/api/workspaces/acme');
    assert.equal(served.status, 200, 'GET with a non-array stored members completes');
    assert.ok(Array.isArray(served.data.doc.data.projects), 'the doc still round-trips');
    /* READ: stored null/primitive entries must not throw on the read funnel. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(served.data.id);
      const d = JSON.parse(row.doc);
      d.data.members = [null, 'x', 7];
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), served.data.id);
    });
    served = await s.client.get('/api/workspaces/acme');
    assert.equal(served.status, 200, 'GET with stored null/primitive members completes');
    assert.ok(Array.isArray(served.data.doc.data.projects), 'the doc still round-trips');
  } finally {
    await server.stop();
  }
});

test('NV3 client av(): valid hex passthrough, escaped initials, absent-c fallback, and avStack untouched', () => {
  const previous = store.S.data;
  try {
    store.S.data = {
      members: [
        { id: 'm_y', name: '<b> Evil' },
        { id: 'm_hex', name: 'Hex Hal', c: '#ABCDEF' },
        { id: 'm_z', name: 'Zed Nokey' },
        { id: 'm_w', name: 'Wren Fourth' },
      ],
    };
    const y = av('m_y');
    assert.match(y, /style="--c:#6B7280"/, 'absent c falls back to #6B7280');
    assert.ok(!y.includes('<b>'), 'no raw <b> tag in the output');
    assert.ok(y.includes('&lt;'), 'initials escaped for an HTML-bearing name');
    assert.ok(y.includes('aria-label="&lt;b&gt; Evil"'), 'the name stays escaped as before');
    const hex = av('m_hex');
    assert.match(hex, /style="--c:#ABCDEF"/, 'valid hex passes through unchanged');
    assert.ok(hex.includes('>HH</span>'), 'initials render for a valid member');
    assert.match(av('m_z'), /style="--c:#6B7280"/, 'a second absent-c member falls back too');
    /* avStack keeps its pre-edit shape: the .avs wrapper, the per-avatar chips
       and the +N overflow chip with the gray custom property. */
    const stack2 = avStack(['m_hex', 'm_y']);
    assert.ok(stack2.includes('<span class="avs">'), 'stack wrapper unchanged');
    assert.equal((stack2.match(/class="av sm"/g) || []).length, 2, 'two per-avatar chips, same shape as before the edit');
    assert.ok(!stack2.includes('more'), 'no overflow chip under max');
    const stack4 = avStack(['m_hex', 'm_y', 'm_z', 'm_w'], 2);
    assert.ok(stack4.includes('class="av sm more"'), 'overflow chip class unchanged');
    assert.ok(stack4.includes('style="--c:var(--gray)"'), 'overflow chip keeps the gray custom property');
    assert.ok(stack4.includes('>+2</span>'), 'overflow count unchanged');
  } finally {
    store.S.data = previous;
  }
});

/* =====================================================================
   Phase 193 gap-closure plan 193-04 (task 1, RED-FIRST): malformed
   roster tolerance on the client half (mem()/av()) and the server
   write half (docFromClient). Closes verification truth #7 / review
   findings WR-02 + WR-03. RED-FIRST REQUIREMENT: both named tests
   fail on the unfixed tree — av() throws through unguarded mem()
   (D().members.find / m.name.split) and a directly stored null
   roster 500s the next admin PUT — and pass only after the guards.
   ===================================================================== */

test('NV3 malformed client av(): non-array members, null/primitive entries and nameless object do not throw', () => {
  const previous = store.S.data;
  try {
    /* Non-array members: mem()/av() must not throw and must render the
       existing empty-avatar markup. */
    store.S.data = { members: 'not-an-array' };
    let html = av('m_ok');
    assert.ok(html.includes('class="av empty'), 'a non-array roster renders the empty avatar');
    assert.equal(mem('m_ok'), undefined, 'mem() returns undefined for a non-array roster');
    /* Stored junk roster [null,'x',7]: av(undefined) is the argument the real
       render path produces (m?.id on a null/primitive entry), the literal
       lookups cover the direct call sites too. */
    store.S.data = { members: [null, 'x', 7] };
    for (const arg of [null, 'x', 7, undefined]) {
      html = av(arg);
      assert.ok(html.includes('class="av empty'), `av(${JSON.stringify(arg) ?? String(arg)}) renders the empty avatar`);
      assert.equal(mem(arg), undefined, `mem(${JSON.stringify(arg) ?? String(arg)}) returns undefined`);
    }
    /* A member record without a string name renders a valid-hex avatar with
       empty initials — never the literal "undefined" and never a throw. */
    store.S.data = { members: [{ id: 'm_noname', c: '#ABCDEF' }] };
    html = av('m_noname');
    assert.match(html, /style="--c:#ABCDEF"/, 'a nameless member keeps its valid hex colour');
    assert.ok(html.includes('></span>'), 'a nameless member renders empty initials');
    assert.ok(!html.includes('undefined'), 'no literal undefined in the avatar output');
    store.S.data = { members: [{ id: 'm_noname2' }] };
    html = av('m_noname2');
    assert.match(html, /style="--c:#6B7280"/, 'an absent-c nameless member falls back to #6B7280');
    assert.ok(html.includes('></span>'), 'an absent-c nameless member renders empty initials');
    /* An id-less object entry must not match an undefined lookup: av(undefined)
       would otherwise render that member instead of the empty avatar. */
    store.S.data = { members: [{ name: 'No Id', c: '#ABCDEF' }] };
    assert.equal(mem(undefined), undefined, 'mem(undefined) does not match an id-less object entry');
    html = av(undefined);
    assert.ok(html.includes('class="av empty'), 'av(undefined) with an id-less object renders the empty avatar');
    /* An object entry past junk entries is still found and rendered. */
    store.S.data = { members: [null, 'x', 7, { id: 'm_ok', name: 'Okay Oka', c: '#ABCDEF' }] };
    html = av('m_ok');
    assert.match(html, /style="--c:#ABCDEF"/, 'the object entry keeps its colour past junk entries');
    assert.ok(html.includes('>OO</span>'), 'the object entry still renders its initials');
  } finally {
    store.S.data = previous;
  }
});

test('NV3 malformed client surfaces (WR-01): me(), notifyMembers(), fmtComment() and pageMembers() tolerate malformed rosters', () => {
  const previous = store.S.data;
  try {
    /* me() delegates to the guarded mem() — no throw, no bogus match. */
    store.S.data = { me: 'm_x', members: 'not-an-array' };
    assert.equal(me(), undefined, 'me() returns undefined for a non-array roster');
    store.S.data = { me: 'm_x', members: [null, 'x', 7, ['m_x'], { name: 'No Id' }] };
    assert.equal(me(), undefined, 'me() ignores junk/array/id-less entries');
    store.S.data = { me: 'm_x', members: [null, { id: 'm_x', name: 'Real', c: '#ABCDEF' }] };
    assert.equal(me()?.name, 'Real', 'me() still finds the real object entry past junk');

    /* notifyMembers(): a non-array roster or junk entries never throw and
       never yield a notification for a non-member. */
    store.S.data = { members: 'not-an-array', notifs: [] };
    assert.doesNotThrow(() => notifyMembers(['m_a'], { type: 'mention', task: 't1', by: 'm_b' }));
    assert.equal(store.S.data.notifs.length, 0, 'non-array roster emits nothing');
    store.S.data = { members: [null, 'x', 7, ['m_a'], { name: 'No Id' }, { id: 'm_a', name: 'Ada' }], notifs: [] };
    assert.equal(notifyMembers(['m_a'], { type: 'mention', task: 't1', by: 'm_b' }), true, 'a real member still receives the row');
    assert.equal(store.S.data.notifs.length, 1);
    assert.equal(store.S.data.notifs[0].to, 'm_a');
    assert.doesNotThrow(() => notifyMembers(['m_missing'], { type: 'mention', task: 't2', by: 'm_b' }));
    assert.equal(store.S.data.notifs.length, 1, 'a malformed-roster lookup does not add a row');

    /* fmtComment(): non-array roster and junk entries neither throw nor
       rewrite "@undefined"; real members still highlight. */
    store.S.data = { members: 'not-an-array', teams: [] };
    assert.equal(fmtComment('hello @Ada'), 'hello @Ada', 'non-array roster returns escaped text unchanged');
    store.S.data = { members: [null, 'x', 7, ['a'], { id: 'no-name' }, { id: 'm1', name: 'Ada' }], teams: [] };
    assert.equal(fmtComment('hi @Ada'), 'hi <span class="mention">@Ada</span>', 'real member mention still highlights');
    assert.equal(fmtComment('@undefined'), '@undefined', 'no bogus "@undefined" rewrite from a nameless entry');

    /* pageMembers(): a malformed roster renders the empty state without
       throwing, and a junk-padded roster renders only the object entries. */
    store.S.data = { members: 'not-an-array', ws: { name: 'Test WS' }, me: 'm_x', projects: [], projOrder: [], tasks: [], teams: [], notifs: [] };
    assert.doesNotThrow(() => pageMembers(), 'pageMembers() survives a non-array roster');
    store.S.data = {
      members: [null, 'x', 7, ['a'], { id: 'm_ok', name: 'Okay Oka', email: 'okay@test.local', role: 'Member' }],
      ws: { name: 'Test WS' },
      me: 'm_x',
      projects: [],
      projOrder: [],
      tasks: [],
      teams: [],
      notifs: [],
    };
    let html;
    assert.doesNotThrow(() => {
      html = pageMembers();
    }, 'pageMembers() survives junk roster entries');
    assert.ok(html.includes('Okay Oka'), 'the object entry is rendered past junk');
  } finally {
    store.S.data = previous;
  }
});

test('NV3 malformed write: stored null/primitive roster tolerates the next admin PUT and persists only object entries', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const first = await s.client.get('/api/workspaces/acme');
    assert.equal(first.status, 200);
    /* Seed a directly stored malformed roster — the shape any restore or
       migration can carry (the NV3 suite itself writes shapes like this). */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(first.data.id);
      const d = JSON.parse(row.doc);
      d.data.members = [null, 'x', 7, { id: 'm_doc', name: 'Doc Only', c: '#ABCDEF' }];
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), first.data.id);
    });
    const get = await s.client.get('/api/workspaces/acme');
    assert.equal(get.status, 200, 'GET serves the stored malformed roster (read pass-through)');
    /* PUT the served snapshot back: the write funnel must not 500 on the
       stored null and must not persist junk entries. */
    const doc = JSON.parse(JSON.stringify(get.data.doc));
    const put = await s.client.put('/api/workspaces/acme', { revision: get.data.revision, doc });
    assert.equal(put.status, 200, 'the admin PUT after a stored null/primitive roster does not 500');
    let stored = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(get.data.id)).doc);
    assert.ok(Array.isArray(stored.data.members), 'the persisted roster is an array');
    assert.ok(
      stored.data.members.every(m => m && typeof m === 'object'),
      `no null/string/number entry persisted (got ${JSON.stringify(stored.data.members)})`,
    );
    assert.equal(stored.data.members.find(m => m?.id === 'm_doc')?.c, '#ABCDEF', 'the object entry survives with its valid colour');
    /* A junk-member PUT persists only object entries too. */
    const fresh = await s.client.get('/api/workspaces/acme');
    assert.equal(fresh.status, 200);
    const doc2 = JSON.parse(JSON.stringify(fresh.data.doc));
    /* IN-01 (193 review): an array entry is Object-shaped but not a member. */
    doc2.data.members = [null, 'x', 7, [1, 2]];
    const put2 = await s.client.put('/api/workspaces/acme', { revision: fresh.data.revision, doc: doc2 });
    assert.equal(put2.status, 200, 'a junk-member PUT completes');
    stored = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(fresh.data.id)).doc);
    assert.ok(Array.isArray(stored.data.members), 'the persisted roster is an array after the junk PUT');
    assert.ok(
      stored.data.members.every(m => m && typeof m === 'object' && !Array.isArray(m)),
      `junk PUT persists no null/string/number/array entry (got ${JSON.stringify(stored.data.members)})`,
    );
    /* A directly stored non-array roster must not 500 the next admin PUT:
       mergeClientDoc runs before docFromClient's guard. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(fresh.data.id);
      const d = JSON.parse(row.doc);
      d.data.members = 'not-an-array';
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), fresh.data.id);
    });
    const getNonArray = await s.client.get('/api/workspaces/acme');
    assert.equal(getNonArray.status, 200, 'GET serves the stored non-array roster (read pass-through)');
    const doc3 = JSON.parse(JSON.stringify(getNonArray.data.doc));
    doc3.data.members = [{ id: 'm_back', name: 'Back Again', c: '#ABCDEF' }];
    const put3 = await s.client.put('/api/workspaces/acme', { revision: getNonArray.data.revision, doc: doc3 });
    assert.equal(put3.status, 200, 'the admin PUT after a stored non-array roster does not 500');
    stored = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(getNonArray.data.id)).doc);
    assert.ok(Array.isArray(stored.data.members), 'the persisted roster is an array after a stored non-array roster');
    assert.ok(
      stored.data.members.every(m => m && typeof m === 'object'),
      `stored non-array recovery persists no junk entry (got ${JSON.stringify(stored.data.members)})`,
    );
    assert.equal(stored.data.members.find(m => m?.id === 'm_back')?.c, '#ABCDEF', 'the replacement object entry persists with its colour');
    /* An incoming non-array roster is tolerated and the persisted roster is still objects only. */
    const fresh2 = await s.client.get('/api/workspaces/acme');
    assert.equal(fresh2.status, 200);
    const doc4 = JSON.parse(JSON.stringify(fresh2.data.doc));
    doc4.data.members = 'not-an-array';
    const put4 = await s.client.put('/api/workspaces/acme', { revision: fresh2.data.revision, doc: doc4 });
    assert.equal(put4.status, 200, 'an incoming non-array roster does not 500');
    stored = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(fresh2.data.id)).doc);
    assert.ok(Array.isArray(stored.data.members), 'the persisted roster is an array after an incoming non-array roster');
    assert.ok(
      stored.data.members.every(m => m && typeof m === 'object'),
      `incoming non-array PUT persists no junk entry (got ${JSON.stringify(stored.data.members)})`,
    );
    /* A stored non-iterable object roster (e.g. {}) also tolerates the next PUT. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(fresh2.data.id);
      const d = JSON.parse(row.doc);
      d.data.members = {};
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), fresh2.data.id);
    });
    const getObjRoster = await s.client.get('/api/workspaces/acme');
    assert.equal(getObjRoster.status, 200);
    const doc5 = JSON.parse(JSON.stringify(getObjRoster.data.doc));
    doc5.data.members = [{ id: 'm_obj', name: 'Object Back', c: '#ABCDEF' }];
    const put5 = await s.client.put('/api/workspaces/acme', { revision: getObjRoster.data.revision, doc: doc5 });
    assert.equal(put5.status, 200, 'the admin PUT after a stored non-iterable object roster does not 500');
    stored = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(getObjRoster.data.id)).doc);
    assert.ok(Array.isArray(stored.data.members), 'the persisted roster is an array after an object roster');
    assert.equal(stored.data.members.find(m => m?.id === 'm_obj')?.c, '#ABCDEF', 'the object entry persists after an object roster');
  } finally {
    await server.stop();
  }
});

test('NV3 malformed read: stored non-array and null/primitive rosters are served unchanged on GET', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const first = await s.client.get('/api/workspaces/acme');
    assert.equal(first.status, 200);
    const id = first.data.id;
    /* Stored junk roster: the read funnel (normalizeDoc -> normalizeMemberColors)
       serves it unchanged — malformed entries are neither dropped nor rewritten. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(id);
      const d = JSON.parse(row.doc);
      d.data.members = [null, 'x', 7];
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), id);
    });
    let served = await s.client.get('/api/workspaces/acme');
    assert.equal(served.status, 200);
    assert.deepEqual(
      (served.data.doc.data.members || []).filter(m => !m || typeof m !== 'object'),
      [null, 'x', 7],
      'the stored null/primitive entries are served unchanged',
    );
    /* Stored non-array members: the read funnel does not coerce, drop or
       rewrite it — the served doc still carries the raw value. */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(id);
      const d = JSON.parse(row.doc);
      d.data.members = 'not-an-array';
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), id);
    });
    served = await s.client.get('/api/workspaces/acme');
    assert.equal(served.status, 200);
    assert.equal(served.data.doc.data.members, 'not-an-array', 'a stored non-array members value is served as-is');
  } finally {
    await server.stop();
  }
});

test('NV3 source pin: both funnels normalise only present invalid c and add no error code', () => {
  const ROOT = path.join(import.meta.dirname, '..');
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const helpersSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'helpers.js'), 'utf8');
  /* Top-level function body: from the declaration to the next column-0 close. */
  const bodyOf = (src, name) => {
    const start = src.indexOf(`function ${name}(`);
    assert.notEqual(start, -1, `${name} exists`);
    return src.slice(start, src.indexOf('\n}', start));
  };
  assert.ok(bodyOf(serverSrc, 'normalizeDoc').includes('normalizeMemberColors(out.data.members);'), 'the read funnel calls the normaliser');
  assert.ok(bodyOf(serverSrc, 'docFromClient').includes('normalizeMemberColors(next.data.members);'), 'the write funnel calls the normaliser');
  const helperBody = bodyOf(serverSrc, 'normalizeMemberColors');
  assert.ok(helperBody.includes("'c' in m"), 'guard: only a PRESENT c is rewritten');
  assert.ok(helperBody.includes('isHexColor(m.c)'), 'guard: only an INVALID c is rewritten');
  assert.ok(helperBody.includes('MEMBER_COLOR_FALLBACK'), 'rewrite target is the shared fallback constant');
  assert.ok(!helperBody.includes('fail('), 'no error-code rejection in the normaliser');
  assert.ok(helpersSrc.includes('/^#[0-9a-f]{6}$/i'), 'av() validates against the hex invariant');
  assert.ok(helpersSrc.includes('esc(ini)'), 'av() escapes the initials');
  /* 193-04 expansion pins: the malformed-roster guards at both halves. */
  const storeSrc = fs.readFileSync(path.join(ROOT, 'src', 'core', 'store.js'), 'utf8');
  /* mem stays an arrow const — slice by the declaration marker, never
     bodyOf (it matches `function ${name}(` and would fail the arrow form). */
  const memStart = storeSrc.indexOf('const mem =');
  assert.notEqual(memStart, -1, 'mem declaration exists');
  const memSlice = storeSrc.slice(memStart, storeSrc.indexOf('};', memStart) + 2);
  assert.ok(memSlice.includes('Array.isArray'), 'mem() guards a non-array members value');
  assert.ok(memSlice.includes("typeof m === 'object'"), 'mem() matches only object entries');
  assert.ok(bodyOf(helpersSrc, 'av').includes("typeof m?.name === 'string'"), 'av() coerces a missing/non-string name');
  const docBody = bodyOf(serverSrc, 'docFromClient');
  assert.ok(docBody.includes('Array.isArray(stored?.data?.members)'), 'docFromClient guards a non-array stored roster');
  assert.ok(docBody.includes(".filter(m => m && typeof m === 'object' && !Array.isArray(m))"), 'docFromClient drops non-object and array roster entries');
  /* WR-01 / IN-01 pins: me() goes through mem(), and the client surfaces guard
     the malformed rosters the read funnel serves unchanged. */
  assert.ok(storeSrc.includes('export const me = () => mem(D()?.me)'), 'me() reuses the guarded mem()');
  assert.ok(storeSrc.includes('const valid = Array.isArray(d.members) ? d.members : []'), 'notifyMembers guards a non-array roster');
  assert.ok(storeSrc.includes("!valid.some(m => m && typeof m === 'object' && !Array.isArray(m) && m.id === to)"), 'notifyMembers matches only object entries');
  assert.ok(helpersSrc.includes('(Array.isArray(members) ? members : []).forEach(m =>'), 'fmtComment guards a non-array roster');
  assert.ok(helpersSrc.includes("typeof m.name !== 'string'"), 'fmtComment skips nameless junk entries');
  const membersPageSrc = fs.readFileSync(path.join(ROOT, 'src', 'pages', 'members.js'), 'utf8');
  assert.ok(
    membersPageSrc.includes("Array.isArray(members) ? members.filter(m => m && typeof m === 'object' && !Array.isArray(m)) : []"),
    'members page roster helper guards malformed rosters',
  );
  const normBody = bodyOf(serverSrc, 'normalizeMemberColors');
  assert.ok(normBody.includes('!Array.isArray(members)'), 'the read normaliser still no-ops a non-array');
  assert.ok(normBody.includes("m && typeof m === 'object'"), 'the read normaliser still guards non-object entries');
});
