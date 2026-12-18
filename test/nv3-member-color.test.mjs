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
import path from 'node:path';
import { register } from 'node:module';
import { test } from 'node:test';
import { ADMIN, login, startServer, withDb } from './helpers/server.mjs';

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
const { av } = await import('../src/ui/helpers.js');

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
    assert.match(
      String(get.data.role),
      /owner|admin/i,
      `seeded operator must be an admin/owner member (got ${get.data.role})`,
    );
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
