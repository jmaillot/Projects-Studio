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
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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
  void carol; // reserved for future cells on this shared harness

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

/* ================= LOW-03 red-first cells (186-03 Task 1, T-186-09) =================

   Uploads are minted as bare UUIDs with no workspace binding, and the doc
   PUT carries no ownership check on `data.files` — a workspace B owner can
   put workspace A's uploaded file id into its own doc and then read (or
   unlink) A's binary through its own workspace-scoped file route, since
   every binary lands flat in the shared FILES_DIR. The fix is zero-DDL:
   new upload ids carry a deterministic workspace tag
   `<first16(sha256(wsId))>_<uuid>`, the merge refuses records whose tagged
   id belongs to another workspace (all actor tiers, 200 refused[] channel
   + reserved-set hold), serve answers the same 404, and the unlink loop
   never deletes another workspace's binary. Legacy/unprefixed ids
   (pre-upgrade uploads, restored bare ids, synthetic fixtures like
   f_png1/f_drop) stay accepted — assumption A2. */

let low03;

/* Lazy shared fixture: two owner-owned workspaces and ONE real upload in
   own-a. No id-shape assertions here — the controls must stay green on the
   pre-fix tree (where mints are bare UUIDs); Red-LOW-03 owns the shape
   assertions. */
async function setupLow03() {
  if (low03) return low03;
  const a = await createWorkspace(owner, 'Own A', 'own-a');
  const b = await createWorkspace(owner, 'Own B', 'own-b');
  const bytesA = Buffer.from('workspace-a-secret');
  const up = await uploadFetch(server, owner.cookie(), bytesA, { slug: 'own-a', name: 'a.bin' });
  assert.equal(up.status, 200, `upload into own-a → ${up.status}`);
  const { id } = await up.json();
  assert.ok(id && typeof id === 'string', `fixture error: upload minted no id: ${JSON.stringify({ id })}`);
  low03 = { a, b, bytesA, id };
  return low03;
}

test('Red-LOW-03 [T-186-09] doc-PUT of a foreign upload id is refused and held out of the merged doc', async () => {
  const { a, b, id, bytesA } = await setupLow03();

  /* Mint-tag binding: the id is `<first16(sha256(a.id))>_<uuid>` (53 chars,
     inside the 64-char restore/unlink id contract). Pre-fix this fails —
     bare UUID has no tag. */
  assert.match(id, /^[0-9a-f]{16}_[0-9a-f-]{36}$/, `upload id must carry the workspace tag, got ${id}`);
  assert.equal(id.slice(0, 16), createHash('sha256').update(a.id).digest('hex').slice(0, 16), 'tag must be sha256(own-a workspace id), first 16 hex');

  /* Workspace B's owner PUTs a file record naming workspace A's upload. */
  const res = await putDoc(owner, 'own-b', doc => {
    doc.data = doc.data || {};
    doc.data.files = [...(doc.data.files || []), { id, name: 'stolen.bin', size: bytesA.length, type: 'bin' }];
  });
  assert.equal(res.status, 200, `own-b doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'fileNotOwned' && r.file === id),
    `expected a scoped fileNotOwned refusal for the foreign id, got ${JSON.stringify(refused)}`,
  );
  assert.equal(
    storedDoc(b.id).data.files.some(f => f?.id === id),
    false,
    'the foreign record is held out of the merged doc',
  );
  assert.equal(fs.existsSync(path.join(server.dataDir, 'files', id)), true, "workspace A's binary survives the foreign PUT (still on disk)");
});

test('Red-LOW-03-legacy [T-186-09] unprefixed synthetic id is still accepted (legacy allowance)', async () => {
  const { b } = await setupLow03();
  /* Assumption A2: restored/imported bare ids and pre-upgrade uploads stay
     accepted — uploadOwnedBy returns true for non-matching ids. */
  const res = await putDoc(owner, 'own-b', doc => {
    doc.data = doc.data || {};
    doc.data.files = [...(doc.data.files || []), { id: 'f_legacy_1', name: 'legacy.bin', size: 3, type: 'bin' }];
  });
  assert.equal(res.status, 200, `own-b doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = (res.data.refused || []).filter(r => r.code === 'fileNotOwned' && r.file === 'f_legacy_1');
  assert.equal(refused.length, 0, `legacy unprefixed id must not be refused, got ${JSON.stringify(refused)}`);
  assert.ok(
    storedDoc(b.id).data.files.some(f => f?.id === 'f_legacy_1'),
    'legacy synthetic id stored',
  );
});

test('Red-LOW-03-own [T-186-09] own upload id is accepted into its workspace doc', async () => {
  const { a, id, bytesA } = await setupLow03();
  const res = await putDoc(owner, 'own-a', doc => {
    doc.data = doc.data || {};
    doc.data.files = [...(doc.data.files || []), { id, name: 'a.bin', size: bytesA.length, type: 'bin' }];
  });
  assert.equal(res.status, 200, `own-a doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = (res.data.refused || []).filter(r => r.code === 'fileNotOwned' && r.file === id);
  assert.equal(refused.length, 0, `own upload id must not be refused, got ${JSON.stringify(refused)}`);
  assert.ok(
    storedDoc(a.id).data.files.some(f => f?.id === id),
    'own upload record stored',
  );
});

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
      id: 'p2',
      key: 'p2',
      name: 'P2',
      private: true,
      members: ['m_bob'],
      lead: 'm_bob',
      teams: [],
      status: 'active',
      perms: {},
      allowInviteGuests: true,
    });
  });
  assert.equal(res.status, 200, `bob doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const p2 = storedDoc(low.id).data.projects.find(p => p.id === 'p2');
  assert.ok(p2, 'p2 stored (lead-on-create preserved)');
  assert.equal(p2.lead, 'm_bob', 'lead-on-create is preserved');
  assert.equal(p2.allowInviteGuests, undefined, `a member-created project can never carry the toggle ON, got ${JSON.stringify(p2.allowInviteGuests)}`);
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
  assert.equal(storedDoc(low.id).data.projects.find(p => p.id === 'p1').allowInviteGuests, true, 'a member/lead snapshot cannot clear an admin-set toggle');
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

/* ================= LOW-02 red-first cells (186-02 Task 2, T-186-06) =================

   A doc-PUT merge can widen a guest (viewer-tier) past ONE project or strip
   its only project — validateGuestInviteShape claims "every write path" but
   the merge channel never called it. The fix is a transition-scoped pass
   after the project loop: only viewers whose project-membership set CHANGED
   in this PUT are validated (legacy INV-04 direct-DB multi-project state has
   no transition and stays green), scope sets use the FULL stored/next
   project lists (never hiddenProjects-filtered — a below-manager lead must
   not accept a guest whose real existing project is private-hidden from
   them), violations are surgically reverted and refused through the 200
   refused[] channel, and a revert never leaves a guest with zero projects. */

let scope;

async function setupScope() {
  if (scope) return scope;
  scope = await createWorkspace(owner, 'Scope Ws', 'scope-ws');
  addMembership(scope.id, 'carol@test.local', 'viewer', 'm_guest');
  const res = await putDoc(owner, 'scope-ws', doc => {
    doc.data.projects = [
      { id: 'p1', key: 'p1', name: 'P1', private: true, members: [scope.memberId, 'm_guest'], lead: scope.memberId, teams: [], status: 'active', perms: {} },
      { id: 'p2', key: 'p2', name: 'P2', private: true, members: [scope.memberId], lead: scope.memberId, teams: [], status: 'active', perms: {} },
    ];
  });
  assert.equal(res.status, 200, `owner seed PUT ${res.status} ${JSON.stringify(res.data)}`);
  const projects = storedDoc(scope.id).data.projects;
  assert.ok(projects.find(p => p.id === 'p1')?.members?.includes('m_guest'), 'fixture error: guest must start in p1');
  assert.equal(projects.find(p => p.id === 'p2')?.members?.includes('m_guest'), false, 'fixture error: guest must start outside p2');
  return scope;
}

/* Canonical re-seed for cells that depend on a clean guest-in-p1-only state:
   a legitimate owner PUT repairs the scope (guest exactly {p1}, p3 dropped). */
async function reseedScopeGuest() {
  await setupScope();
  const res = await putDoc(owner, 'scope-ws', doc => {
    doc.data.projects = [
      { id: 'p1', key: 'p1', name: 'P1', private: true, members: [scope.memberId, 'm_guest'], lead: scope.memberId, teams: [], status: 'active', perms: {} },
      { id: 'p2', key: 'p2', name: 'P2', private: true, members: [scope.memberId], lead: scope.memberId, teams: [], status: 'active', perms: {} },
    ];
  });
  assert.equal(res.status, 200, `re-seed PUT ${res.status} ${JSON.stringify(res.data)}`);
  const projects = storedDoc(scope.id).data.projects;
  assert.ok(projects.find(p => p.id === 'p1')?.members?.includes('m_guest'), 're-seed error: guest not in p1');
}

test('Red-LOW-02 [T-186-06] doc-PUT cannot add a guest to a second project', async () => {
  await setupScope();
  const res = await putDoc(owner, 'scope-ws', doc => {
    doc.data.projects.find(p => p.id === 'p2').members.push('m_guest');
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'p2'),
    `expected a scoped inviteGuestProjectSingle refusal for p2, got ${JSON.stringify(refused)}`,
  );
  const projects = storedDoc(scope.id).data.projects;
  assert.equal(projects.find(p => p.id === 'p2')?.members?.includes('m_guest'), false, 'offending membership surgically reverted');
  assert.equal(projects.find(p => p.id === 'p1')?.members?.includes('m_guest'), true, 'p1 membership kept');
});

test('Red-LOW-02b [T-186-06] doc-PUT cannot remove a guest only project', async () => {
  await setupScope();
  const res = await putDoc(owner, 'scope-ws', doc => {
    const p1 = doc.data.projects.find(p => p.id === 'p1');
    p1.members = p1.members.filter(x => x !== 'm_guest');
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'p1'),
    `expected a scoped inviteGuestProjectRequired refusal for p1, got ${JSON.stringify(refused)}`,
  );
  assert.equal(
    storedDoc(scope.id)
      .data.projects.find(p => p.id === 'p1')
      ?.members?.includes('m_guest'),
    true,
    'guest re-added to the surviving project',
  );
});

test('Red-LOW-02c [T-186-06] new project row cannot capture a guest', async () => {
  await setupScope();
  const res = await putDoc(owner, 'scope-ws', doc => {
    doc.data.projects.push({
      id: 'p3',
      key: 'p3',
      name: 'P3',
      private: true,
      members: [scope.memberId, 'm_guest'],
      lead: scope.memberId,
      teams: [],
      status: 'active',
      perms: {},
    });
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'p3'),
    `expected a scoped inviteGuestProjectSingle refusal for p3, got ${JSON.stringify(refused)}`,
  );
  const p3 = storedDoc(scope.id).data.projects.find(p => p.id === 'p3');
  assert.ok(p3, 'the new row is kept (rest of the PUT still merges)');
  assert.equal(p3.members?.includes('m_guest'), false, 'guest id stripped from the new row');
  assert.equal(p3.members?.includes(scope.memberId), true, 'other member edits on the row survive the strip');
});

test('Red-LOW-02d [T-186-06] doc-PUT cannot delete a guest only project', async () => {
  await setupScope();
  const res = await putDoc(owner, 'scope-ws', doc => {
    doc.data.projects = doc.data.projects.filter(p => p.id !== 'p1');
    if (Array.isArray(doc.data.projOrder)) doc.data.projOrder = doc.data.projOrder.filter(id => id !== 'p1');
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'p1'),
    `expected a scoped inviteGuestProjectRequired refusal for p1, got ${JSON.stringify(refused)}`,
  );
  const p1 = storedDoc(scope.id).data.projects.find(p => p.id === 'p1');
  assert.ok(p1, 'the deleted stored project row is re-inserted');
  assert.equal(p1.members?.includes('m_guest'), true, 'the guest keeps its project');

  /* --- [186-05 gap 2 / CR-01] Subtree preservation on a refused deletion ---
     Fresh workspace: a public guest-only project pR carrying a task tR (with
     a stored time entry), a comment, a file record and an activity row. A
     PUT that deletes pR must restore the FULL stored subtree, not just the
     container row — and the restored task must be seen as PRESENT by the
     time seam (no timeEntryProjectArchived hold for a plain member, no
     removedTimeOn audit row for the owner), because the restore happens
     before the seam and the dependant merges. */
  const restore = await createWorkspace(owner, 'Restore Ws', 'restore-ws');
  addMembership(restore.id, 'carol@test.local', 'viewer', 'm_guestR');
  addMembership(restore.id, 'bob@test.local', 'member', 'm_bobR');
  const seedRestore = await putDoc(owner, 'restore-ws', seed => {
    seed.data.projects = [
      {
        id: 'pR',
        key: 'pR',
        name: 'PR',
        private: false,
        members: [restore.memberId, 'm_guestR'],
        lead: restore.memberId,
        teams: [],
        status: 'active',
        perms: {},
      },
    ];
    seed.data.tasks = [{ id: 'tR', project: 'pR', title: 'Restored task', status: 'todo', labels: [], assignees: [], subtasks: [] }];
    seed.data.comments = [{ id: 'cR', task: 'tR', by: restore.memberId, text: 'keep me', at: 1 }];
    seed.data.files = [{ id: 'fR', project: 'pR', name: 'keep.bin', size: 3, type: 'bin' }];
    seed.data.activity = [{ id: 'aR', project: 'pR', task: 'tR', verb: 'commented', by: restore.memberId, at: 1, extra: {} }];
  });
  assert.equal(seedRestore.status, 200, `owner seed PUT ${seedRestore.status} ${JSON.stringify(seedRestore.data)}`);
  /* The time entry rides a SECOND PUT: a brand-new task node has its
     incoming timeEntries stripped by the 143 seam (a fresh id may only
     mint fresh time through the diff, never carry it on creation). */
  const seedTime = await putDoc(owner, 'restore-ws', seed => {
    seed.data.tasks.find(t => t.id === 'tR').timeEntries = [
      { id: 'eR', memberId: restore.memberId, minutes: 30, date: '2026-12-01', note: '', created: 1, updated: 1 },
    ];
  });
  assert.equal(seedTime.status, 200, `owner time seed PUT ${seedTime.status} ${JSON.stringify(seedTime.data)}`);
  const seededRestore = storedDoc(restore.id).data;
  assert.ok(seededRestore.projects.find(p => p.id === 'pR')?.members?.includes('m_guestR'), 'fixture error: guest not in pR');
  assert.ok(
    seededRestore.tasks.find(t => t.id === 'tR')?.timeEntries?.some(e => e?.id === 'eR' && e?.minutes === 30),
    `fixture error: time entry eR not stored on tR: ${JSON.stringify(seededRestore.tasks.find(t => t.id === 'tR'))}`,
  );
  assert.ok(
    seededRestore.comments.some(c => c?.id === 'cR'),
    'fixture error: cR not stored',
  );
  assert.ok(
    seededRestore.files.some(f => f?.id === 'fR'),
    'fixture error: fR not stored',
  );
  assert.ok(
    seededRestore.activity.some(a => a?.id === 'aR'),
    'fixture error: aR not stored',
  );

  /* Plain-member deletion PUT: bob (a non-member of the public pR — Can view
     only) drops the project and its whole subtree in one snapshot. The
     refusal must keep the subtree, and the deletion scan must not report a
     timeEntryProjectArchived hold for the restored task. */
  const memberDel = await putDoc(bob, 'restore-ws', del => {
    delete del.data.tasks;
    delete del.data.comments;
    delete del.data.files;
    delete del.data.activity;
    del.data.projects = del.data.projects.filter(p => p.id !== 'pR');
    if (Array.isArray(del.data.projOrder)) del.data.projOrder = del.data.projOrder.filter(id => id !== 'pR');
  });
  assert.equal(memberDel.status, 200, `bob deletion PUT ${memberDel.status} ${JSON.stringify(memberDel.data)}`);
  const memberRefused = memberDel.data.refused || [];
  assert.ok(
    memberRefused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'pR'),
    `expected a scoped inviteGuestProjectRequired refusal for pR, got ${JSON.stringify(memberRefused)}`,
  );
  assert.equal(
    memberRefused.some(r => r.code === 'timeEntryProjectArchived'),
    false,
    `the restored task is present for the deletion scan — no archived hold, got ${JSON.stringify(memberRefused)}`,
  );
  const memberStored = storedDoc(restore.id).data;
  assert.ok(memberStored.projects.find(p => p.id === 'pR')?.members?.includes('m_guestR'), 'member PUT: pR restored with its guest');
  assert.ok(
    memberStored.tasks.find(t => t.id === 'tR')?.timeEntries?.some(e => e?.id === 'eR'),
    `member PUT: restored task keeps its stored time entry, got ${JSON.stringify(memberStored.tasks.find(t => t.id === 'tR'))}`,
  );
  assert.ok(
    memberStored.comments.some(c => c?.id === 'cR'),
    'member PUT: restored comment survives',
  );
  assert.ok(
    memberStored.files.some(f => f?.id === 'fR'),
    'member PUT: restored file record survives',
  );
  assert.ok(
    memberStored.activity.some(a => a?.id === 'aR'),
    'member PUT: restored activity row survives',
  );

  /* Owner deletion PUT: the same deletion by the workspace owner (admin +
     lead of pR). The subtree survives AND the time seam emits no
     removedTimeOn audit row for the restored project's time entry — the
     deletion scan never sees the restored task as deleted. */
  const ownerDel = await putDoc(owner, 'restore-ws', del => {
    delete del.data.tasks;
    delete del.data.comments;
    delete del.data.files;
    delete del.data.activity;
    del.data.projects = del.data.projects.filter(p => p.id !== 'pR');
    if (Array.isArray(del.data.projOrder)) del.data.projOrder = del.data.projOrder.filter(id => id !== 'pR');
  });
  assert.equal(ownerDel.status, 200, `owner deletion PUT ${ownerDel.status} ${JSON.stringify(ownerDel.data)}`);
  const ownerRefused = ownerDel.data.refused || [];
  assert.ok(
    ownerRefused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'pR'),
    `expected a scoped inviteGuestProjectRequired refusal for pR, got ${JSON.stringify(ownerRefused)}`,
  );
  const ownerStored = storedDoc(restore.id).data;
  assert.ok(ownerStored.projects.find(p => p.id === 'pR')?.members?.includes('m_guestR'), 'owner PUT: pR restored with its guest');
  assert.ok(
    ownerStored.tasks.find(t => t.id === 'tR')?.timeEntries?.some(e => e?.id === 'eR'),
    `owner PUT: restored task keeps eR intact, got ${JSON.stringify(ownerStored.tasks.find(t => t.id === 'tR'))}`,
  );
  assert.ok(
    ownerStored.comments.some(c => c?.id === 'cR'),
    'owner PUT: restored comment survives',
  );
  assert.ok(
    ownerStored.files.some(f => f?.id === 'fR'),
    'owner PUT: restored file record survives',
  );
  assert.ok(
    ownerStored.activity.some(a => a?.id === 'aR'),
    'owner PUT: restored activity row survives',
  );
  assert.equal(
    ownerStored.activity.some(a => a?.verb === 'removedTimeOn'),
    false,
    `owner PUT: no removedTimeOn audit row for the restored project's time entry, got ${JSON.stringify(ownerStored.activity.filter(a => a?.verb === 'removedTimeOn'))}`,
  );
});

test('Red-LOW-02e [T-186-06] below-manager lead cannot add a guest whose existing project is hidden from them', async () => {
  const hidden = await createWorkspace(owner, 'Hidden Ws', 'hidden-ws');
  addMembership(hidden.id, 'bob@test.local', 'member', 'm_bob');
  addMembership(hidden.id, 'carol@test.local', 'viewer', 'm_guest2');
  const res = await putDoc(owner, 'hidden-ws', doc => {
    doc.data.projects = [
      /* ph: the guest's EXISTING project — excludes bob, so hiddenFor hides it from him. */
      { id: 'ph', key: 'ph', name: 'PH', private: true, members: [hidden.memberId, 'm_guest2'], lead: hidden.memberId, teams: [], status: 'active', perms: {} },
      /* pv: visible to bob and he is lead → canManageProject passes, pin block skipped. */
      { id: 'pv', key: 'pv', name: 'PV', private: true, members: [hidden.memberId, 'm_bob'], lead: 'm_bob', teams: [], status: 'active', perms: {} },
    ];
  });
  assert.equal(res.status, 200, `owner seed PUT ${res.status} ${JSON.stringify(res.data)}`);
  const seeded = storedDoc(hidden.id).data.projects;
  assert.ok(seeded.find(p => p.id === 'ph')?.members?.includes('m_guest2'), 'fixture error: guest not in ph');
  assert.ok(seeded.find(p => p.id === 'pv')?.members?.includes('m_bob'), 'fixture error: bob not in pv');

  /* Bob's GET doc omits the hidden ph — his snapshot only knows pv. A
     hiddenProjects-filtered scopeOf would see before={} / after={pv} and
     ACCEPT this widening; the FULL stored/next scope (ph included) must refuse it. */
  const put = await putDoc(bob, 'hidden-ws', doc => {
    doc.data.projects.find(p => p.id === 'pv').members.push('m_guest2');
  });
  assert.equal(put.status, 200, `bob doc PUT ${put.status} ${JSON.stringify(put.data)}`);
  const refused = put.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'pv'),
    `expected inviteGuestProjectSingle for pv against the FULL scope (ph is hidden from bob), got ${JSON.stringify(refused)}`,
  );
  const projects = storedDoc(hidden.id).data.projects;
  assert.equal(projects.find(p => p.id === 'pv')?.members?.includes('m_guest2'), false, 'visible row stripped of the guest');
  assert.ok(
    projects.find(p => p.id === 'ph'),
    'hidden stored row untouched',
  );
  assert.equal(projects.find(p => p.id === 'ph')?.members?.includes('m_guest2'), true, 'guest keeps its hidden project');
});

test('Red-LOW-02f [T-186-06] one PUT removing the guest from p1 while adding it to p2 and p3 leaves it scoped to exactly one project', async () => {
  /* Re-seed first: earlier violation cells (02/02b/02c/02d) leave the stored
     scope in whatever pre-fix state they found — the canonical guest-in-p1-only
     state is repaired through a legitimate owner PUT (guest 1-project scope,
     p3 dropped) before the violating PUT. */
  await reseedScopeGuest();

  const res = await putDoc(owner, 'scope-ws', doc => {
    const p1 = doc.data.projects.find(p => p.id === 'p1');
    p1.members = p1.members.filter(x => x !== 'm_guest');
    doc.data.projects.find(p => p.id === 'p2').members.push('m_guest');
    doc.data.projects.push({
      id: 'p3',
      key: 'p3',
      name: 'P3',
      private: true,
      members: [scope.memberId, 'm_guest'],
      lead: scope.memberId,
      teams: [],
      status: 'active',
      perms: {},
    });
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'p2'),
    `expected single-refusal for p2, got ${JSON.stringify(refused)}`,
  );
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'p3'),
    `expected single-refusal for p3, got ${JSON.stringify(refused)}`,
  );
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'p1'),
    `expected required-refusal for p1, got ${JSON.stringify(refused)}`,
  );
  const projects = storedDoc(scope.id).data.projects;
  assert.ok(projects.find(p => p.id === 'p1')?.members?.includes('m_guest'), 'p1 restored — the post-revert scope is never empty');
  assert.equal(projects.find(p => p.id === 'p2')?.members?.includes('m_guest'), false, 'p2 stripped');
  assert.ok(
    projects.find(p => p.id === 'p3'),
    'p3 kept',
  );
  assert.equal(projects.find(p => p.id === 'p3')?.members?.includes('m_guest'), false, 'p3 stripped');
});

test('Red-LOW-02-control [T-186-06] unchanged guest scope PUT merges and refuses nothing', async () => {
  /* Same repair as 02f — canonical guest-in-p1-only state — then an
     unchanged-scope PUT (rename + explicit same members) must refuse nothing. */
  await reseedScopeGuest();
  const res = await putDoc(owner, 'scope-ws', doc => {
    const p1 = doc.data.projects.find(p => p.id === 'p1');
    p1.name = 'P1 renamed';
    p1.members = [scope.memberId, 'm_guest'];
  });
  assert.equal(res.status, 200, `doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.equal(
    refused.some(r => r.code === 'inviteGuestProjectSingle' || r.code === 'inviteGuestProjectRequired'),
    false,
    `no guest-scope refusal on an unchanged-scope PUT, got ${JSON.stringify(refused)}`,
  );
  assert.equal(storedDoc(scope.id).data.projects.find(p => p.id === 'p1')?.name, 'P1 renamed', 'the PUT merged normally');
});

test('Red-LOW-02g [T-186-15] two guests sharing a project: deleting it while adding one guest elsewhere leaves both scoped to one project', async () => {
  /* CR-02 gap closure (186-05): pX is shared by guests m_g1 AND m_g2. One
     PUT deletes pX and adds m_g2 to q. The restore of pX re-enrolls BOTH
     guests (the stored row carries both members), so m_g2 must be
     re-validated AFTER the restore and its newly added q stripped —
     regardless of viewer iteration order. */
  const duo = await createWorkspace(owner, 'Duo Ws', 'duo-ws');
  addMembership(duo.id, 'carol@test.local', 'viewer', 'm_g1');
  addMembership(duo.id, 'bob@test.local', 'viewer', 'm_g2');
  const seed = await putDoc(owner, 'duo-ws', seed => {
    seed.data.projects = [
      { id: 'pX', key: 'pX', name: 'PX', private: true, members: [duo.memberId, 'm_g1', 'm_g2'], lead: duo.memberId, teams: [], status: 'active', perms: {} },
      { id: 'q', key: 'q', name: 'Q', private: true, members: [duo.memberId], lead: duo.memberId, teams: [], status: 'active', perms: {} },
    ];
  });
  assert.equal(seed.status, 200, `owner seed PUT ${seed.status} ${JSON.stringify(seed.data)}`);
  const seeded = storedDoc(duo.id).data.projects;
  assert.ok(seeded.find(p => p.id === 'pX')?.members?.includes('m_g1'), 'fixture error: m_g1 not in pX');
  assert.ok(seeded.find(p => p.id === 'pX')?.members?.includes('m_g2'), 'fixture error: m_g2 not in pX');
  assert.equal(seeded.find(p => p.id === 'q')?.members?.includes('m_g2'), false, 'fixture error: m_g2 must start outside q');

  const res = await putDoc(owner, 'duo-ws', doc => {
    doc.data.projects = doc.data.projects.filter(p => p.id !== 'pX');
    if (Array.isArray(doc.data.projOrder)) doc.data.projOrder = doc.data.projOrder.filter(id => id !== 'pX');
    doc.data.projects.find(p => p.id === 'q').members.push('m_g2');
  });
  assert.equal(res.status, 200, `owner doc PUT ${res.status} ${JSON.stringify(res.data)}`);
  const refused = res.data.refused || [];
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectRequired' && r.project === 'pX'),
    `expected a scoped inviteGuestProjectRequired refusal for pX, got ${JSON.stringify(refused)}`,
  );
  assert.ok(
    refused.some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'q'),
    `expected a scoped inviteGuestProjectSingle refusal for q (the restore re-enrolled m_g2), got ${JSON.stringify(refused)}`,
  );
  const projects = storedDoc(duo.id).data.projects;
  const pX = projects.find(p => p.id === 'pX');
  assert.ok(pX, 'pX restored');
  assert.ok(pX.members?.includes('m_g1') && pX.members?.includes('m_g2'), `restored pX keeps both stored members, got ${JSON.stringify(pX?.members)}`);
  assert.equal(projects.find(p => p.id === 'q')?.members?.includes('m_g2'), false, 'q stripped of m_g2');
  assert.equal(
    projects.filter(p => p.members?.includes('m_g1')).length,
    1,
    `m_g1 must end in exactly one project, got ${JSON.stringify(projects.filter(p => p.members?.includes('m_g1')).map(p => p.id))}`,
  );
  assert.equal(
    projects.filter(p => p.members?.includes('m_g2')).length,
    1,
    `m_g2 must end in exactly one project, got ${JSON.stringify(projects.filter(p => p.members?.includes('m_g2')).map(p => p.id))}`,
  );
});

/* ============ LOW-03 serve/unlink red-first cells (186-03 Task 2, T-186-10/11) ============

   A foreign id already planted in another workspace's stored doc (leaked
   pre-fix, or planted by any writer) previously served its binary through
   the leaked-into workspace's own file route — record presence in the flat
   shared FILES_DIR was the only check. And a doc-PUT removing that record
   unlinked the OWNING workspace's binary through the post-commit unlink
   loop. The fix: serveFileBinary folds !uploadOwnedBy(ctx.ws.id, id) into
   the SAME 404 fileNotFound answer (no existence oracle), and the unlink
   loop skips ids bound to another workspace. Own and legacy ids keep
   serving and unlinking. */

/* Seed helper: append a record directly to a workspace's STORED doc
   (no revision bump) — models a leaked/planted record without riding
   the merge gate under test. */
function plantStoredRecord(wsId, record) {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data = doc.data || {};
    doc.data.files = Array.isArray(doc.data.files) ? doc.data.files : [];
    if (!doc.data.files.some(f => f?.id === record.id)) doc.data.files.push(record);
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
}

test('Red-LOW-03b [T-186-10] planted foreign record serves 404 from workspace B while workspace A still serves 200', async () => {
  const { a, b, id, bytesA } = await setupLow03();
  /* Workspace A's doc must hold the record for its own upload — Red-LOW-03-own
     stores it; re-plant idempotently in case of shared-state reordering. */
  plantStoredRecord(a.id, { id, name: 'a.bin', size: bytesA.length, type: 'bin' });
  /* The foreign record leaked into workspace B's stored doc. */
  plantStoredRecord(b.id, { id, name: 'a.bin', size: bytesA.length, type: 'bin' });

  const missing = await fileFetch(server, owner.cookie(), '/w/own-b/file/' + id);
  assert.equal(missing.status, 404, `own-b serve of a foreign id → ${missing.status} (same 404 as unknown, no oracle)`);
  assert.equal((await missing.json()).code, 'fileNotFound', '404 body code unchanged');

  const ok = await fileFetch(server, owner.cookie(), '/w/own-a/file/' + id);
  assert.equal(ok.status, 200, `own-a serve of its own upload → ${ok.status}`);
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), bytesA, 'own workspace still serves exact bytes');
});

test('Red-LOW-03c [T-186-11] doc-PUT removing a planted foreign record does not unlink workspace A binary', async () => {
  const { a, b, id, bytesA } = await setupLow03();
  plantStoredRecord(b.id, { id, name: 'a.bin', size: bytesA.length, type: 'bin' });
  assert.equal(fs.existsSync(path.join(server.dataDir, 'files', id)), true, 'fixture error: binary missing pre-PUT');

  const res = await putDoc(owner, 'own-b', doc => {
    doc.data.files = (doc.data.files || []).filter(f => f.id !== id);
  });
  assert.equal(res.status, 200, `own-b removal PUT ${res.status} ${JSON.stringify(res.data)}`);
  await new Promise(r => setTimeout(r, 150));
  assert.equal(fs.existsSync(path.join(server.dataDir, 'files', id)), true, "removing a foreign record from B's doc must never unlink A's binary");
  void a;
});

test('Red-LOW-03-unlink-own [T-186-11] own upload → record → removal still unlinks its binary (UPLOAD-05 twin)', async () => {
  await setupLow03();
  const up2 = await uploadFetch(server, owner.cookie(), Buffer.from('own-unlink'), { slug: 'own-a', name: 'b.bin' });
  assert.equal(up2.status, 200, `own-a second upload → ${up2.status}`);
  const { id: id2 } = await up2.json();

  const add = await putDoc(owner, 'own-a', doc => {
    doc.data.files = [...(doc.data.files || []), { id: id2, name: 'b.bin', size: 10, type: 'bin' }];
  });
  assert.equal(add.status, 200, `own-a record add PUT ${add.status} ${JSON.stringify(add.data)}`);
  const rm = await putDoc(owner, 'own-a', doc => {
    doc.data.files = (doc.data.files || []).filter(f => f.id !== id2);
  });
  assert.equal(rm.status, 200, `own-a record removal PUT ${rm.status} ${JSON.stringify(rm.data)}`);

  for (let i = 0; i < 20 && fs.existsSync(path.join(server.dataDir, 'files', id2)); i++) await new Promise(r => setTimeout(r, 50));
  assert.equal(fs.existsSync(path.join(server.dataDir, 'files', id2)), false, 'own upload still unlinks after removal');
});
