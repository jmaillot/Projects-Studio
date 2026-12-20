/* F11 (run-2 audit server.js:wsMemberTeamsMatch.guest-scope-team-bypass):
   a guest/viewer must stay confined to exactly one project across every
   access-grant channel — member teams PUT, invite creation/acceptance with
   teams, project-member edits, and the doc-PUT p.teams merge. Team-linked
   projects count toward the effective scope exactly like direct p.members
   entries (canSeeProject's two terms). */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { ADMIN, client, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';

test('F11 guest team scope: team assignment, team invites and doc-PUT team links cannot expose a second private project', async () => {
  const server = await startServer();
  try {
    const admin = (await login(server.base, ADMIN.email, ADMIN.password)).client;
    const ownerMid = (await admin.get('/api/workspaces/acme/members')).data.members.find(m => m.role === 'owner').memberId;
    const wsId = withDb(server.dbPath, db => db.prepare('select id from workspaces where slug = ?').get('acme')).id;
    const adminId = withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(ADMIN.email)).id;

    const setup = (await admin.get('/api/workspaces/acme')).data;
    const doc = structuredClone(setup.doc);
    doc.data.teams = [
      { id: 'team-global', name: 'Global', members: [] },
      { id: 'team-link', name: 'Link', members: [] },
    ];
    const mkProject = (id, teams, extra = {}) => ({
      id,
      key: id,
      name: `Project ${id}`,
      private: true,
      members: [ownerMid],
      lead: ownerMid,
      teams,
      status: 'active',
      perms: {},
      ...extra,
    });
    doc.data.projects.push(mkProject('p1', [], { allowInviteGuests: true }));
    doc.data.projects.push(mkProject('p2', ['team-global']));
    doc.data.projects.push(mkProject('p3', []));
    doc.data.tasks = [
      ...(doc.data.tasks || []),
      { id: 't_p1', project: 'p1', title: 'Visible task', status: 'todo', labels: [], subtasks: [] },
      { id: 't_p2', project: 'p2', title: 'Secret task', status: 'todo', labels: [], subtasks: [] },
    ];
    const put = await admin.put('/api/workspaces/acme', { revision: setup.revision, doc });
    assert.equal(put.status, 200, `fixture doc PUT: ${JSON.stringify(put.data)}`);

    const visible = async guestClient => {
      const res = await guestClient.get('/api/workspaces/acme');
      assert.equal(res.status, 200, 'guest GET succeeds');
      return {
        projects: res.data.doc.data.projects.map(p => p.id),
        tasks: res.data.doc.data.tasks.map(t => t.id),
      };
    };
    const inviteGuest = async email => {
      const res = await admin.post('/api/workspaces/acme/invites', {
        emails: [email],
        role: 'viewer',
        teams: [],
        scope: { projects: ['p1'] },
      });
      assert.equal(res.status, 201, `invite ${email}: ${JSON.stringify(res.data)}`);
      const acc = await signup(server.base, { name: 'Guest', email, password: 'guest-password-1' });
      assert.equal(acc.status, 201, `signup ${email}: ${JSON.stringify(acc.data)}`);
      const accept = await acc.client.post(`/api/invites/${inviteToken(res.data.invites[0].url)}/accept`);
      assert.ok([200, 201].includes(accept.status), `accept ${email}: ${accept.status} ${JSON.stringify(accept.data)}`);
      const row = (await admin.get('/api/workspaces/acme/members')).data.members.find(m => m.email === email);
      assert.ok(row, `roster ${email}`);
      return { client: acc.client, userId: row.userId };
    };

    // 1) Member teams PUT: granting a team linked to p2 over-scopes guestB.
    const guestB = await inviteGuest('guest-b@test.local');
    assert.deepEqual((await visible(guestB.client)).projects.sort(), ['p1'], 'guestB starts scoped to p1');
    const teamsRes = await admin.put(`/api/workspaces/acme/members/${guestB.userId}/teams`, { teams: ['team-global'] });
    assert.equal(teamsRes.status, 400, `team over-scope must be refused (got ${teamsRes.status}: ${JSON.stringify(teamsRes.data)})`);
    assert.equal(teamsRes.data?.code, 'inviteGuestProjectSingle');
    const afterTeams = await visible(guestB.client);
    assert.deepEqual(afterTeams.projects.sort(), ['p1'], 'guestB never sees p2');
    assert.ok(!afterTeams.tasks.includes('t_p2'), 'secret task stays hidden');
    withDb(server.dbPath, db => {
      const n = db.prepare('select count(*) as n from team_members where workspace_id = ? and user_id = ?').get(wsId, guestB.userId).n;
      assert.equal(n, 0, 'the refused team write leaves zero authority rows');
    });

    // 2) Invite creation with a linked team is refused for a viewer.
    const inviteTeams = await admin.post('/api/workspaces/acme/invites', {
      emails: ['guest-a@test.local'],
      role: 'viewer',
      scope: { projects: ['p1'] },
      teams: ['team-global'],
    });
    assert.equal(inviteTeams.status, 400, `viewer invite with linked team refused (got ${inviteTeams.status})`);
    assert.equal(inviteTeams.data?.code, 'inviteGuestProjectSingle');

    // 3) Doc-PUT team link: a manager linking a team to p2 must be reverted/refused.
    const guestC = await inviteGuest('guest-c@test.local');
    const addTeamLink = await admin.put(`/api/workspaces/acme/members/${guestC.userId}/teams`, { teams: ['team-link'] });
    assert.equal(addTeamLink.status, 200, `team-link is safe before p2 links it: ${JSON.stringify(addTeamLink.data)}`);
    const before = (await admin.get('/api/workspaces/acme')).data;
    const linked = structuredClone(before.doc);
    linked.data.projects.find(p => p.id === 'p2').teams = ['team-global', 'team-link'];
    const linkPut = await admin.put('/api/workspaces/acme', { revision: before.revision, doc: linked });
    assert.equal(linkPut.status, 200, `doc PUT still merges (got ${linkPut.status})`);
    assert.ok(
      (linkPut.data?.refused || []).some(r => r.code === 'inviteGuestProjectSingle' && r.project === 'p2'),
      `expected a p2 inviteGuestProjectSingle refusal, got ${JSON.stringify(linkPut.data?.refused)}`,
    );
    const stored = withDb(server.dbPath, db => JSON.parse(db.prepare('select doc from workspaces where id = ?').get(wsId).doc));
    assert.ok(!stored.data.projects.find(p => p.id === 'p2').teams.includes('team-link'), 'the over-scoping team link is reverted in the stored doc');
    const afterLink = await visible(guestC.client);
    assert.deepEqual(afterLink.projects.sort(), ['p1'], 'guestC stays on p1 after the refused link');
    assert.ok(!afterLink.tasks.includes('t_p2'), 'secret task stays hidden after the refused link');

    // 4) Accept-time belt-and-braces: a crafted legacy viewer invite carrying a
    //    linked team is refused before any account/membership write.
    const token = 'crafted-invite-token-0123456789abcdef';
    withDb(server.dbPath, db => {
      db.prepare(
        'insert into invites (token_hash, email, role, teams, scope, project, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,null,?,?,?,?,?)',
      ).run(
        createHash('sha256').update(token).digest('hex'),
        'crafted@test.local',
        'viewer',
        JSON.stringify(['team-global']),
        'p1',
        wsId,
        adminId,
        Date.now(),
        Date.now() + 3600_000,
      );
    });
    const crafted = await client(server.base, 'crafted').post(`/api/invites/${token}/accept`, {
      name: 'Crafted',
      email: 'crafted@test.local',
      password: 'crafted-password-1',
    });
    assert.equal(crafted.status, 403, `crafted viewer invite refused (got ${crafted.status}: ${JSON.stringify(crafted.data)})`);
    assert.equal(crafted.data?.code, 'inviteGuestProjectSingle');
    withDb(server.dbPath, db => {
      assert.equal(db.prepare('select count(*) as n from users where email = ?').get('crafted@test.local').n, 0, 'refusal precedes account creation');
    });

    // 5) Project-member edits count team-linked projects too: a guest whose
    //    team already exposes p2 cannot be granted p3 by direct access.
    withDb(server.dbPath, db => {
      db.prepare('insert or ignore into team_members (workspace_id, team_id, member_id, user_id) values (?,?,?,?)').run(
        wsId,
        'team-global',
        `m_${guestB.userId.slice(0, 8)}`,
        guestB.userId,
      );
    });
    const addP3 = await admin.post('/api/workspaces/acme/projects/p3/members', { userId: guestB.userId });
    assert.equal(addP3.status, 400, `legacy team over-scope blocks another direct grant (got ${addP3.status})`);
    assert.equal(addP3.data?.code, 'inviteGuestProjectSingle');
  } finally {
    await server.stop();
  }
});
