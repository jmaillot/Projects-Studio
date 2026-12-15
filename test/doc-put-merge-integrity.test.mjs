/* =====================================================================
   Phase 186 plan 01 — doc-PUT merge integrity (MED-04 / SEC-07).

   The client ships the whole workspace document on every sync, so
   notification rows crossing the doc-PUT boundary are untrusted input.
   Before this phase, a member could PUT a notification whose `by`
   named another member and the email/push fan-out rendered that forged
   sender. The fix lives at the single write chokepoint shared by REST
   and MCP doc writes: `mergeClientDoc`'s notif section.

   Red-first cells (phase 185 precedent):

   - Red-MED-04: a NEW row's sender `by` is coerced to the authenticated
     actor's member_id, and a row whose `to` is not a known member id is
     dropped from the merged doc (no stored row, no fan-out).
   - Red-MED-04b: an EXISTING stored row touched by a doc-PUT keeps every
     stored field and accepts ONLY the `read` boolean toggle.
   - Red-MED-04-control: a legitimate member-authored mention persists
     with the server-derived sender (passes pre- and post-fix).

   Fixture: module-level shared harness — real spawned server, real
   SQLite, real accounts (signup+login). Helpers are deliberately
   duplicated in-file (D-128-4 — never imported from another test file).
   Later plans (186-02/03) add their cells on the same harness. No mocks. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';

const PASSWORD = 'bob-carol-password-9';

let server;
let owner;
let bob;
let carol;
let wsMed;
let NOW;

/* ---------- module-level shared harness (later plans add cells) ---------- */

before(async () => {
  server = await startServer({});
  const ownerLogin = await login(server.base, ADMIN.email, ADMIN.password);
  assert.equal(ownerLogin.status, 200, `owner login ${ownerLogin.status}`);
  owner = ownerLogin.client;

  bob = await signupAndLogin('Bob', 'bob@test.local');
  carol = await signupAndLogin('Carol', 'carol@test.local');
  void carol; // reserved for the 186-02/03 cells on this shared harness

  wsMed = await createWorkspace(owner, 'Med Ws', 'med-ws');
  addMembership(wsMed.id, 'bob@test.local', 'member', 'm_bob');
  NOW = Date.now();
});

after(async () => {
  await server?.stop();
});

/* Signup is throttled (~5/hour/IP) — mint accounts once, then always login. */
async function signupAndLogin(name, email, password = PASSWORD) {
  const created = await signup(server.base, { name, email, password });
  assert.equal(created.status, 201, `signup ${email} → ${created.status}`);
  const logged = await login(server.base, email, password);
  assert.equal(logged.status, 200, `login ${email} → ${logged.status}`);
  return logged.client;
}

/* GET → mutate(doc) → PUT { revision, doc } — the ordinary sync shape. */
async function putDoc(cl, slug, mutate) {
  const read = await cl.get(`/api/workspaces/${slug}`);
  assert.equal(read.status, 200, `doc read ${read.status}`);
  const doc = read.data.doc;
  mutate(doc);
  return cl.put(`/api/workspaces/${slug}`, { revision: read.data.revision, doc });
}

/* The STORED doc after the PUT — what fan-out and the next sync actually see. */
function storedDoc(wsId) {
  return JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
}

/* Membership rows are the authoritative member-id source (server-side). */
function addMembership(wsId, email, role, memberId) {
  withDb(server.dbPath, db => {
    const uid = db.prepare('select id from users where email = ?').get(email).id;
    db.prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,?)').run(wsId, uid, role, memberId);
  });
}

/* POST /api/workspaces → 201, then read the row + the creator's member_id. */
async function createWorkspace(cl, name, slug) {
  const created = await cl.post('/api/workspaces', { name, slug });
  assert.equal(created.status, 201, `workspace create ${slug} → ${created.status}`);
  const ws = withDb(server.dbPath, db => db.prepare('select * from workspaces where slug = ?').get(slug));
  const memberId = withDb(server.dbPath, db =>
    db.prepare('select member_id from memberships where workspace_id = ? order by rowid limit 1').get(ws.id),
  ).member_id;
  return { ...ws, memberId };
}

/* The harness client is JSON-only; uploads are raw bodies (186-03 shares these). */
function uploadFetch(serverRef, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${serverRef.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}

function fileFetch(serverRef, cookie, pathname, { accept = '*/*', redirect, ...extra } = {}) {
  return fetch(`${serverRef.base}${pathname}`, { headers: { cookie, accept, ...extra }, redirect });
}

/* --------------------------- MED-04 red-first cells --------------------------- */

test('Red-MED-04 [T-186-01] doc-PUT cannot forge notification sender attribution', async () => {
  /* Bob must be on the stored roster before authoring — GET so syncProfiles
     completes the roster from his membership row (fixture sanity, loud). */
  const read = await bob.get('/api/workspaces/med-ws');
  assert.equal(read.status, 200);
  assert.ok(
    read.data.doc.data.members.some(m => m.id === 'm_bob'),
    `fixture error: bob missing from the roster: ${JSON.stringify(read.data.doc.data.members)}`,
  );

  const res = await putDoc(bob, 'med-ws', doc => {
    doc.data.notifs = [
      { id: 'n-forge-1', type: 'mention', to: wsMed.memberId, by: 'm_victim', task: null, snippet: 'forged sender', at: NOW, read: false },
      { id: 'n-ghost-1', type: 'mention', to: 'm_ghost', by: 'm_bob', task: null, snippet: 'ghost recipient', at: NOW, read: false },
    ];
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);

  const notifs = storedDoc(wsMed.id).data.notifs;
  const forged = notifs.find(n => n.id === 'n-forge-1');
  assert.ok(forged, 'n-forge-1 stored');
  assert.equal(forged.by, 'm_bob', `sender coerced to the authenticated actor, got ${JSON.stringify(forged)}`);
  assert.equal(forged.to, wsMed.memberId, 'legitimate recipient kept');
  assert.equal(
    notifs.some(n => n.id === 'n-ghost-1'),
    false,
    'row addressed to a non-member is dropped — no stored row, no fan-out',
  );
});

test('Red-MED-04b [T-186-01] existing notification rows pin attribution and content, only read toggles', async () => {
  /* Seed a stored row directly, then PUT a tampered snapshot of it. */
  const doc = storedDoc(wsMed.id);
  doc.data.notifs = [
    ...(doc.data.notifs || []).filter(n => n.id !== 'n-stored-1'),
    { id: 'n-stored-1', type: 'mention', to: wsMed.memberId, by: 'm_original', task: null, snippet: 'original text', at: 1, read: false },
  ];
  withDb(server.dbPath, db => db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsMed.id));

  const res = await putDoc(owner, 'med-ws', next => {
    next.data.notifs = (next.data.notifs || []).map(n => (n.id === 'n-stored-1' ? { ...n, by: 'm_attacker', snippet: 'tampered', read: true } : n));
  });
  assert.equal(res.status, 200, `owner doc PUT ${res.status} ${JSON.stringify(res.data)}`);

  const row = storedDoc(wsMed.id).data.notifs.find(n => n.id === 'n-stored-1');
  assert.ok(row, 'n-stored-1 still stored');
  assert.equal(row.by, 'm_original', `stored attribution pinned, got ${row.by}`);
  assert.equal(row.snippet, 'original text', `stored content pinned, got ${row.snippet}`);
  assert.equal(row.read, true, 'the read toggle is the one client-mutable field');
});

test('Red-MED-04-control [T-186-01] a legitimate member-authored mention persists with server-derived sender', async () => {
  const res = await putDoc(bob, 'med-ws', doc => {
    doc.data.notifs = [
      ...(doc.data.notifs || []).filter(n => n.id !== 'n-ok-1'),
      { id: 'n-ok-1', type: 'mention', to: wsMed.memberId, by: 'm_bob', task: null, snippet: 'hello', at: NOW, read: false },
    ];
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);

  const row = storedDoc(wsMed.id).data.notifs.find(n => n.id === 'n-ok-1');
  assert.ok(row, 'n-ok-1 stored');
  assert.equal(row.to, wsMed.memberId, 'recipient kept');
  assert.equal(row.by, 'm_bob', 'server-derived sender equals the honest author');
  assert.equal(row.read, false, 'unread state preserved');
});

void uploadFetch;
void fileFetch;

/* ================= LOW-01 red-first cells (186-02 Task 1, T-186-05) =================

   allowInviteGuests is admin/owner-owned (workspace rank), yet a plain-member
   project LEAD passes canManageProject (lead === memberId) and skips the
   existing manager pin block entirely, and a plain-member project CREATOR has
   no pin at all on a `!prev` row — both could flip the guest-invite toggle
   through the ordinary doc-PUT sync channel. The fix is an additive admin-rank
   clamp in the merge project loop: `prev` pins, `!prev` deletes (absent = OFF,
   the default-OFF creation contract pinned at invite-hierarchy.test.mjs:193).
   Managers keep both doors: the dedicated PATCH route and the doc PUT. */

let low;

async function setupLow01() {
  if (low) return low;
  low = await createWorkspace(owner, 'Low Ws', 'low-ws');
  addMembership(low.id, 'bob@test.local', 'member', 'm_bob');
  const res = await putDoc(owner, 'low-ws', doc => {
    doc.data.projects = [
      { id: 'p1', key: 'p1', name: 'P1', private: true, members: [low.memberId, 'm_bob'], lead: 'm_bob', teams: [], status: 'active', perms: {} },
    ];
  });
  assert.equal(res.status, 200, `owner seed PUT ${res.status} ${JSON.stringify(res.data)}`);
  const p1 = storedDoc(low.id).data.projects.find(p => p.id === 'p1');
  assert.ok(p1, 'fixture error: p1 not stored');
  assert.equal(p1.lead, 'm_bob', 'fixture error: p1 lead must be the plain-member lead');
  assert.equal(p1.allowInviteGuests, undefined, 'fixture error: p1 toggle must start absent');
  return low;
}

test('Red-LOW-01 [T-186-05] plain-member project lead doc-PUT cannot flip allowInviteGuests', async () => {
  await setupLow01();
  /* bob leads p1 → canManageProject(prev, 'm_bob', 'member') === true, so the
     existing manager pin block is skipped — only the new clamp holds the line. */
  const res = await putDoc(bob, 'low-ws', doc => {
    doc.data.projects.find(p => p.id === 'p1').allowInviteGuests = true;
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const p1 = storedDoc(low.id).data.projects.find(p => p.id === 'p1');
  assert.equal(
    p1.allowInviteGuests,
    undefined,
    `a plain-member lead must never flip the toggle through the doc PUT, got ${JSON.stringify(p1.allowInviteGuests)}`,
  );
});

test('Red-LOW-01b [T-186-05] plain-member create cannot mint a toggle-ON project', async () => {
  await setupLow01();
  const res = await putDoc(bob, 'low-ws', doc => {
    doc.data.projects.push({
      id: 'p2', key: 'p2', name: 'P2', private: true, members: ['m_bob'], lead: 'm_bob',
      teams: [], status: 'active', perms: {}, allowInviteGuests: true,
    });
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const p2 = storedDoc(low.id).data.projects.find(p => p.id === 'p2');
  assert.ok(p2, 'p2 stored (lead-on-create preserved)');
  assert.equal(p2.lead, 'm_bob', 'lead-on-create is preserved');
  assert.equal(
    p2.allowInviteGuests,
    undefined,
    `a member-created project can never carry the toggle ON, got ${JSON.stringify(p2.allowInviteGuests)}`,
  );
});

test('Red-LOW-01-control [T-186-05] managers keep flipping the toggle via PATCH and doc PUT', async () => {
  await setupLow01();
  /* Control door 1: the dedicated admin PATCH route. */
  const patch = await owner.patch('/api/workspaces/low-ws/projects/p1', { allowInviteGuests: true });
  assert.equal(patch.status, 200, `owner PATCH ${patch.status} ${JSON.stringify(patch.data)}`);
  assert.equal(storedDoc(low.id).data.projects.find(p => p.id === 'p1').allowInviteGuests, true, 'PATCH route still flips the toggle');
  /* Control door 2 guard: a plain member/lead PUT cannot strip the admin-set
     true either — the stored value is pinned against a non-manager snapshot. */
  const res = await putDoc(bob, 'low-ws', doc => {
    doc.data.projects.find(p => p.id === 'p1').allowInviteGuests = false;
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  assert.equal(
    storedDoc(low.id).data.projects.find(p => p.id === 'p1').allowInviteGuests,
    true,
    'a member/lead snapshot cannot clear an admin-set toggle',
  );
  /* Control door 2: a workspace manager can still flip it via the doc PUT. */
  const res2 = await putDoc(owner, 'low-ws', doc => {
    doc.data.projects.find(p => p.id === 'p1').allowInviteGuests = false;
  });
  assert.equal(res2.status, 200, `owner doc PUT ${res2.status} ${JSON.stringify(res2.data)}`);
  assert.equal(storedDoc(low.id).data.projects.find(p => p.id === 'p1').allowInviteGuests, false, 'manager doc-PUT still allowed');
  /* Restore ON so later cells on this workspace see the toggle live if needed. */
  const restore = await owner.patch('/api/workspaces/low-ws/projects/p1', { allowInviteGuests: true });
  assert.equal(restore.status, 200, `owner restore PATCH ${restore.status}`);
  assert.equal(storedDoc(low.id).data.projects.find(p => p.id === 'p1').allowInviteGuests, true, 'toggle restored ON');
});
