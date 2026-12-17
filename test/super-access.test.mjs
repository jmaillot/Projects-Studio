/* [2026-11-20, owner quick-task] Instance-admin super-access: the operator
   enters ANY workspace without a membership and acts as owner inside it
   (owner ratification "operator = owner inside"), with no memberships row —
   the member list stays honest. Entry points: governance Open action +
   workspace switcher (membershipsOf union). Archived workspaces admit the
   operator READ-ONLY (79-D-02 members stay locked out). */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';

const PASSWORD = 'super-password-1';
const ACCOUNT = (name, email) => ({ name, email, password: PASSWORD });

let server;
let operator; // bootstrap owner = instance admin (real owner membership in acme)
let member; // real member of acme; owns the FOREIGN workspace
let outsider; // no memberships at all, NOT an operator (until invited in test 2)
const foreignSlug = 'foreign-ws'; // workspace owned by member — the operator has NO membership there

before(async () => {
  server = await startServer();
  const signedIn = await login(server.base, ADMIN.email, ADMIN.password);
  assert.equal(signedIn.status, 200, 'bootstrap owner (instance admin) signs in');
  operator = signedIn.client;

  member = (await signup(server.base, ACCOUNT('Member', 'super-member@test.local'))).client;
  outsider = (await signup(server.base, ACCOUNT('Outsider', 'super-out@test.local'))).client;

  // member joins acme via the invite accept route
  const inv = await operator.post('/api/workspaces/acme/invites', { emails: ['super-member@test.local'], role: 'member' });
  assert.equal(inv.status, 201, 'member invited');
  const token = inviteToken(inv.data.invites?.[0]?.url);
  assert.ok(token, 'invite payload carries the join link');
  const accept = await member.post(`/api/invites/${token}/accept`);
  assert.equal(accept.status, 200, 'member accepted invite');

  // member creates a FOREIGN workspace — the operator gets NO membership there
  const ws2 = await member.post('/api/workspaces', { name: 'Foreign WS', slug: 'foreign-ws' });
  assert.ok([200, 201].includes(ws2.status), 'member creates foreign workspace');
});

after(async () => {
  try {
    server.stop?.();
  } catch {
    /* teardown best-effort */
  }
});

test('super-access: the operator reads a workspace they have NO membership in', async () => {
  const res = await operator.get(`/api/workspaces/${foreignSlug}`);
  assert.equal(res.status, 200, 'operator enters foreign workspace');
  assert.equal(res.data.role, 'owner', 'synthetic owner role');
  assert.equal(res.data.memberId, null, 'no fake membership id');
});

test('super-access: the operator sees PRIVATE projects in the visibility list', async () => {
  const got = await operator.get(`/api/workspaces/${foreignSlug}`);
  assert.equal(got.status, 200);
  const doc = got.data.doc;
  doc.data.projects = [
    ...(doc.data.projects || []),
    {
      id: 'p_super_private',
      key: 'p_super_private',
      name: 'Super private',
      private: true,
      members: [],
      perms: {},
      team: null,
      status: 'active',
      allowInviteGuests: false,
    },
  ];
  const put = await operator.put(`/api/workspaces/${foreignSlug}`, { revision: got.data.revision, doc });
  assert.equal(put.status, 200, 'operator (owner rank) writes the doc');
  const vis = await operator.get(`/api/workspaces/${foreignSlug}/me/visibility`);
  assert.equal(vis.status, 200);
  assert.ok(
    (vis.data.projects || []).some(p => p.id === 'p_super_private'),
    'private project visible to super-owner',
  );
  // the honest member-lockout control: a plain member of foreign-ws (invited
  // here, no operator flag, no project access) must NOT see the private project
  const inv = await member.post(`/api/workspaces/${foreignSlug}/invites`, { emails: ['super-out@test.local'], role: 'member' });
  assert.equal(inv.status, 201, 'outsider invited to foreign ws');
  const accept = await outsider.post(`/api/invites/${inviteToken(inv.data.invites?.[0]?.url)}/accept`);
  assert.equal(accept.status, 200);
  const visMember = await outsider.get(`/api/workspaces/${foreignSlug}/me/visibility`);
  assert.equal(visMember.status, 200);
  assert.ok(!(visMember.data.projects || []).some(p => p.id === 'p_super_private'), 'plain member still locked out of the private project');
});

test('super-access: no memberships row is created (member list stays honest)', async () => {
  const roster = await operator.get(`/api/workspaces/${foreignSlug}/members`);
  assert.equal(roster.status, 200);
  const rows = roster.data.members || [];
  assert.ok(rows.length > 0, 'roster readable');
  assert.ok(!rows.some(m => m.email === ADMIN.email), 'operator NOT listed as member');
});

test('super-access: switcher lists every workspace for the operator only', async () => {
  const me = await operator.get('/api/auth/me');
  assert.equal(me.status, 200);
  const slugs = (me.data.user?.workspaces || []).map(w => w.slug);
  assert.ok(slugs.includes('acme') && slugs.includes(foreignSlug), 'operator sees ALL workspaces (real + foreign)');
  // outsider: only their real membership (foreign-ws, accepted in test 2)
  const meOut = await outsider.get('/api/auth/me');
  assert.deepEqual((meOut.data.user?.workspaces || []).map(w => w.slug).sort(), [foreignSlug], 'outsider sees only their membership');
  // member: acme + their own foreign ws, nothing more
  const meMember = await member.get('/api/auth/me');
  assert.deepEqual((meMember.data.user?.workspaces || []).map(w => w.slug).sort(), ['acme', foreignSlug].sort(), 'member sees only their memberships');
});

test('super-access: a non-operator without membership still gets 404', async () => {
  // outsider has no membership in ACME and is not an operator
  const res = await outsider.get('/api/workspaces/acme');
  assert.equal(res.status, 404, 'no bypass for regular users');
});

/* CR-04 regression cells (red-first): the synthetic operator actor must
   survive the member-management routes. Before the fix the DELETE/PATCH
   transactions rejected the operator with a keyed 404 notAMember (their
   in-tx actor re-read found no memberships row) and /leave did the same. */
test('super-access: the operator manages members of a workspace they hold NO membership in (PATCH and DELETE)', async () => {
  const roster = await operator.get(`/api/workspaces/${foreignSlug}/members`);
  assert.equal(roster.status, 200);
  const target = (roster.data.members || []).find(m => m.email === 'super-out@test.local');
  assert.ok(target, 'outsider listed in the foreign roster');
  const outsiderId = target.userId;

  const up = await operator.patch(`/api/workspaces/${foreignSlug}/members/${outsiderId}`, { role: 'admin' });
  assert.equal(up.status, 200, 'operator promotes the foreign member (synthetic owner actor)');
  assert.equal(up.data.member?.role, 'admin');
  const back = await operator.patch(`/api/workspaces/${foreignSlug}/members/${outsiderId}`, { role: 'member' });
  assert.equal(back.status, 200, 'operator demotes the foreign member back');
  assert.equal(back.data.member?.role, 'member');

  const removed = await operator.del(`/api/workspaces/${foreignSlug}/members/${outsiderId}`);
  assert.equal(removed.status, 200, 'operator removes the foreign member');
  assert.equal(removed.data.removed, true);

  const after = await operator.get(`/api/workspaces/${foreignSlug}/members`);
  assert.equal(after.status, 200);
  assert.ok(!(after.data.members || []).some(m => m.email === 'super-out@test.local'), 'outsider gone from the roster');
  assert.equal(
    withDb(
      server.dbPath,
      db =>
        db
          .prepare(
            "select count(*) as n from memberships where workspace_id = (select id from workspaces where slug = 'foreign-ws') and user_id = (select id from users where email = ?)",
          )
          .get(ADMIN.email).n,
    ),
    0,
    'no memberships row is created for the operator',
  );
});

/* WR-04 regression cell (red-first): the pre-tx `nextRole in ROLE_RANK`
   membership test accepted Object.prototype keys (`constructor`,
   `__proto__`), letting the raw string reach the memberships role UPDATE
   and the SQL CHECK constraint — an unkeyed 500. Own-property validation
   must refuse them keyed 400 unknownRole before any SQL. */
test('super-access: PATCH member rejects Object.prototype role keys with a keyed 400 unknownRole', async () => {
  const roster = await operator.get('/api/workspaces/acme/members');
  assert.equal(roster.status, 200);
  const target = (roster.data.members || []).find(m => m.email === 'super-member@test.local');
  assert.ok(target, 'the acme member is on the roster');
  const memberAcmeId = target.userId;

  const ctor = await operator.patch(`/api/workspaces/acme/members/${memberAcmeId}`, { role: 'constructor' });
  assert.equal(ctor.status, 400, 'prototype key refused keyed 400 (not an unkeyed 500)');
  assert.equal(ctor.data.code, 'unknownRole');
  const proto = await operator.patch(`/api/workspaces/acme/members/${memberAcmeId}`, { role: '__proto__' });
  assert.equal(proto.status, 400, '__proto__ refused keyed 400');
  assert.equal(proto.data.code, 'unknownRole');

  const after = await operator.get('/api/workspaces/acme/members');
  assert.equal(after.status, 200);
  assert.equal((after.data.members || []).find(m => m.email === 'super-member@test.local')?.role, 'member', 'no partial write');
});

test('super-access: the operator leave on a workspace they never joined is a synthetic-actor no-op', async () => {
  const leave = await operator.post(`/api/workspaces/${foreignSlug}/leave`);
  assert.equal(leave.status, 200, 'operator leave is a synthetic-actor no-op');
  assert.equal(leave.data.left, true);

  const entry = await operator.get(`/api/workspaces/${foreignSlug}`);
  assert.equal(entry.status, 200, 'the foreign workspace stays intact');
  const roster = await operator.get(`/api/workspaces/${foreignSlug}/members`);
  assert.equal(roster.status, 200);
  const owner = (roster.data.members || []).find(m => m.email === 'super-member@test.local');
  assert.ok(owner, 'the real owner stays on the roster');
  assert.equal(owner.role, 'owner');
  assert.equal(
    withDb(
      server.dbPath,
      db =>
        db
          .prepare(
            "select count(*) as n from memberships where workspace_id = (select id from workspaces where slug = 'foreign-ws') and user_id = (select id from users where email = ?)",
          )
          .get(ADMIN.email).n,
    ),
    0,
    'still no memberships row for the operator',
  );
});

test('super-access: archived workspace — operator enters read-only, member stays out', async () => {
  // archive the FOREIGN ws via the governance route
  const list = await operator.get('/api/auth/operator/workspaces');
  assert.equal(list.status, 200);
  const row = (list.data.workspaces || []).find(w => w.slug === foreignSlug);
  assert.ok(row, 'foreign ws in governance list');
  const arch = await operator.post(`/api/auth/operator/workspaces/${row.id}/archive`);
  assert.ok([200, 201].includes(arch.status), 'archived');

  const opEntry = await operator.get(`/api/workspaces/${foreignSlug}`);
  assert.equal(opEntry.status, 200, 'operator enters archived workspace');
  assert.equal(opEntry.data.role, 'viewer', 'read-only role inside archived');

  const memberEntry = await operator.get('/api/workspaces/acme'); // control: operator still fine
  assert.equal(memberEntry.status, 200);
  // the foreign owner (real member) is now LOCKED OUT of their own archived ws
  const locked = await member.get(`/api/workspaces/${foreignSlug}`);
  assert.equal(locked.status, 403, 'archived workspace refuses members (79-D-02)');
});

test('super-access: operator write inside archived workspace is refused (viewer rank)', async () => {
  const got = await operator.get(`/api/workspaces/${foreignSlug}`);
  const doc = got.data.doc;
  const put = await operator.put(`/api/workspaces/${foreignSlug}`, { revision: got.data.revision, doc });
  assert.equal(put.status, 403, 'viewer rank blocks content writes');
});

/* SUPER_ACCESS=false: the opt-out gate — a second server instance with the
   flag off. The admin keeps instance powers (governance) but can no longer
   enter a foreign workspace (no synthetic membership; membership-only
   switcher). Token discipline: an invalid token boot-refuses (WSG-01 mold). */
test('super-access off: SUPER_ACCESS=false closes foreign entry, governance keeps working', async t => {
  const server2 = await startServer({
    env: { SUPER_ACCESS: 'false', ADMIN_EMAIL: 'saoff@test.local', ADMIN_PASSWORD: 'sa-off-pass-1', ADMIN_NAME: 'SA Off Admin' },
  });
  t.after(() => server2.stop?.());
  const helpers = await import('./helpers/server.mjs');
  const ops = (await helpers.login(server2.base, 'saoff@test.local', 'sa-off-pass-1')).client;
  const m = (await helpers.signup(server2.base, { name: 'M', email: 'saoff-m@test.local', password: 'sa-off-m-1' })).client;

  const cfg = await ops.get('/api/config');
  assert.equal(cfg.data.superAccess, false, 'config carries superAccess=false');

  const ws2 = await m.post('/api/workspaces', { name: 'F', slug: 'foreign-off' });
  assert.ok([200, 201].includes(ws2.status), 'member creates foreign ws');

  const entry = await ops.get('/api/workspaces/foreign-off');
  assert.equal(entry.status, 404, 'super-access off: foreign workspace is 404 for the admin');

  const own = await ops.get('/api/workspaces/acme');
  assert.equal(own.status, 200, 'own workspace still accessible');
  const list = await ops.get('/api/auth/operator/workspaces');
  assert.equal(list.status, 200, 'governance powers intact');
  const me = await ops.get('/api/auth/me');
  assert.deepEqual(
    (me.data.user.workspaces || []).map(w => w.slug),
    ['acme'],
    'switcher lists only real memberships',
  );
});
