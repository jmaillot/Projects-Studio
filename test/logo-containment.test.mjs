/* =====================================================================
   Logo containment (Phase 182, Plan 01, SEC-05) — pins the single-seam
   fix for handleLogoDelete.logo-unlink-uncontained /
   logo-file-unlink-path-injection:

   - SC1 (four sites, one per case): a member plants a `../`-style
     data.logo.file through the doc-PUT funnel (PUT /api/workspaces/:slug
     → docFromClient → mergeClientDoc wholesale clone) and NO unlink site
     (logo delete route, logo replace, owner workspace delete, operator
     governance delete) may delete anything outside LOGOS_DIR — a sentinel
     planted outside DATA_DIR survives byte-identical (sha256).
   - SC3: a client doc-PUT can neither introduce nor re-point data.logo
     (server-owned pin in docFromClient).
   - SC2 (benign sync): an ordinary client PUT that OMITS data.logo keeps
     the stored logo and its blob on disk (pin-never-strip tripwire,
     Pitfall 1).

   Fixture: drives the REAL server.js through test/helpers/server.mjs
   (startServer temp DATA_DIR, login, client) — the plant channel is the
   genuine member doc-PUT, never a direct DB write. The outside-sentinel
   pattern mirrors test/restore-containment.test.mjs (sentinel in a
   test-owned parent of the confined dir, sha256 byte-identity assert).
   ===================================================================== */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, client, inviteToken, login, startServer, withDb } from './helpers/server.mjs';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const SENTINEL_BYTES = 'SENTINEL-SEC-05-182: this file must survive every unlink site\n';

let sentinelCounter = 0;

function sha256Hex(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

/* Plant a sentinel OUTSIDE DATA_DIR (directly in the harness tmpdir base) and
   return the planted logo.file traversal value computed from the REAL
   LOGOS_DIR depth — enough `../` segments that path.join(LOGOS_DIR, file)
   escapes DATA_DIR entirely, whatever the harness layout. */
function plantSentinel(server) {
  sentinelCounter += 1;
  const sentinel = path.join(os.tmpdir(), `p182-sentinel-${process.pid}-${sentinelCounter}.txt`);
  fs.writeFileSync(sentinel, SENTINEL_BYTES);
  const logosDir = path.join(server.dataDir, 'logos');
  const traversal = path.relative(logosDir, sentinel).split(path.sep).join('/');
  assert.ok(traversal.startsWith('../'), 'the traversal must escape DATA_DIR');
  return { sentinel, sha: sha256Hex(sentinel), traversal };
}

/* Raw-body logo POST like the settings page XHR. */
function postLogo(base, cookie, bytes) {
  return fetch(`${base}/w/acme/logo`, {
    method: 'POST',
    headers: { ...(cookie ? { cookie } : {}) },
    body: bytes,
  });
}

/* Sign a second account up as a workspace member (invite + accept), like
   test/workspace-logo.test.mjs's inviteMember. */
async function inviteMember(server, admin) {
  const inv = await admin.client.post('/api/workspaces/acme/invites', { emails: ['mate@test.local'], role: 'member' });
  assert.equal(inv.status, 201, `invite failed: ${JSON.stringify(inv.data)}`);
  const accepted = await client(server.base, 'mate').post(`/api/invites/${encodeURIComponent(inviteToken(inv.data.invites[0].url))}/accept`, {
    name: 'Mate',
    email: 'mate@test.local',
    password: 'password-1234',
  });
  assert.equal(accepted.status, 201);
  return login(server.base, 'mate@test.local', 'password-1234');
}

/* THE plant channel (research §Code Examples): a non-admin member PUTs a
   snapshot whose doc carries data.logo = { file: <traversal>, ... } through
   PUT /api/workspaces/:slug — mergeClientDoc wholesale-clones it into the
   stored doc. Asserts the PUT is accepted (the channel is reachable).
   NOTE: after the SC3 pin (Task 3) the planted value no longer LANDS —
   the returned response doubles as proof the pin closed the channel. */
async function plantLogoViaDocPut(memberClient, file, extraDoc = {}) {
  const ws = await memberClient.get('/api/workspaces/acme');
  assert.equal(ws.status, 200);
  const doc = ws.data.doc;
  doc.data = { ...(doc.data || {}), ...extraDoc, logo: { file, ext: 'png', uploaded_at: 1 } };
  const res = await memberClient.put('/api/workspaces/acme', { revision: ws.data.revision, doc });
  assert.equal(res.status, 200, `plant PUT failed: ${JSON.stringify(res.data)}`);
  return res;
}

/* Post-pin SC1 vehicle: the doc-PUT channel is CLOSED (the SC3 pin), so a
   hostile `logo.file` can only exist in a stored doc as a LEGACY value
   (threat model: "legacy stored docs -> runtime"). Write one directly —
   the resolver must refuse it at unlink time regardless of how it got
   there (forward-only posture, no migration). */
function plantStoredLogoViaDb(server, file, slug = 'acme') {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where slug = ?').get(slug);
    const doc = JSON.parse(row.doc);
    doc.data = { ...(doc.data || {}), logo: { file, ext: 'png', uploaded_at: 1 } };
    db.prepare('update workspaces set doc = ? where id = (select id from workspaces where slug = ?)').run(JSON.stringify(doc), slug);
  });
  assert.deepEqual(storedLogo(server, slug)?.file, file, 'the hostile legacy value is stored');
}

/* The stored doc, read from the DB (clients never receive data.logo —
   docForClient omits it — so the assertion must be server-side). */
function storedLogo(server, slug = 'acme') {
  return withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where slug = ?').get(slug);
    try {
      return JSON.parse(row?.doc || 'null')?.data?.logo || null;
    } catch {
      return null;
    }
  });
}

function wsId(server, slug = 'acme') {
  return withDb(server.dbPath, db => db.prepare('select id from workspaces where slug = ?').get(slug)?.id);
}

/* Assert the sentinel survived byte-identical. */
function assertSentinelIntact(sent) {
  assert.equal(fs.existsSync(sent.sentinel), true, `the sentinel was DELETED: ${sent.sentinel}`);
  assert.equal(sha256Hex(sent.sentinel), sent.sha, 'the sentinel survives byte-identical');
  assert.equal(fs.readFileSync(sent.sentinel, 'utf8'), SENTINEL_BYTES, 'the sentinel content is unchanged');
}

/* ------------------------- SC1: the four unlink sites ------------------------- */

test('SEC-05 SC1-delete: planted traversal logo.file via doc-PUT does not delete the sentinel on logo delete (handleLogoDelete.logo-unlink-uncontained)', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, sent.traversal);
    /* The SC3 pin closed the doc-PUT channel; the resolver is exercised
       against the hostile value as a LEGACY stored doc. */
    assert.equal(storedLogo(server), null, 'the pin kept the planted value out of the stored doc');
    plantStoredLogoViaDb(server, sent.traversal);

    /* The delete route keeps its today contract: OK + fresh revision
       (the contained refusal skips the unlink silently — no new code). */
    const del = await admin.client.del('/w/acme/logo');
    assert.equal(del.status, 200, `delete failed: ${JSON.stringify(del.data)}`);
    assert.equal(del.data.ok, true);

    /* The sentinel outside LOGOS_DIR survives — the unlink is contained. */
    assertSentinelIntact(sent);
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

test('SEC-05 SC1-replace: planted traversal logo.file does not delete the sentinel on logo replace (logo-file-unlink-path-injection)', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, sent.traversal);
    assert.equal(storedLogo(server), null, 'the pin kept the planted value out of the stored doc');
    plantStoredLogoViaDb(server, sent.traversal);

    /* Replace path: the upload unlinks the PREVIOUS logo.file. */
    const up = await postLogo(server.base, admin.client.cookie(), PNG_BYTES);
    assert.equal(up.status, 200, `upload failed: ${JSON.stringify(await up.json())}`);

    /* The sentinel survives AND the new upload serves (SC2 response identity). */
    assertSentinelIntact(sent);
    const res = await fetch(`${server.base}/w/acme/logo`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/png');
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

test('SEC-05 SC1-workspace-delete: planted traversal logo.file does not delete the sentinel on owner workspace delete (logo-file-unlink-path-injection)', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, sent.traversal);
    assert.equal(storedLogo(server), null, 'the pin kept the planted value out of the stored doc');
    plantStoredLogoViaDb(server, sent.traversal);

    const del = await admin.client.del('/api/workspaces/acme');
    assert.equal(del.status, 200, `workspace delete failed: ${JSON.stringify(del.data)}`);
    assert.equal(del.data.deleted, true);

    assertSentinelIntact(sent);
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

test('SEC-05 SC1-governance-delete: planted traversal logo.file does not delete the sentinel on operator governance delete (logo-file-unlink-path-injection)', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, sent.traversal);
    assert.equal(storedLogo(server), null, 'the pin kept the planted value out of the stored doc');
    plantStoredLogoViaDb(server, sent.traversal);

    /* Operator governance delete (test/governance.test.mjs flow): every
       member needs a disposition — release the owner. */
    const id = wsId(server);
    assert.ok(id, 'workspace id found');
    /* Every member needs a disposition — release them all. */
    const memberIds = withDb(server.dbPath, db =>
      db
        .prepare('select user_id from memberships where workspace_id = ?')
        .all(id)
        .map(r => r.user_id),
    );
    assert.ok(memberIds.length >= 1, 'members found');
    const operator = admin.client;
    const res = await operator.post(`/api/auth/operator/workspaces/${id}/delete`, {
      dispositions: memberIds.map(userId => ({ userId, type: 'release' })),
    });
    assert.equal(res.status, 200, `governance delete failed: ${JSON.stringify(res.data)}`);
    assert.equal(res.data.deleted, true);

    assertSentinelIntact(sent);
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

/* ------------------- SC3: data.logo is server-owned on write ------------------- */

test('SEC-05 SC3-introduce: a member doc-PUT cannot introduce a fresh data.logo (server-owned pin)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, 'p182-should-never-become-a-path.png');

    assert.equal(storedLogo(server), null, 'the planted data.logo must not land in the stored doc');
  } finally {
    await server.stop();
  }
});

test('SEC-05 SC3-repoint: a member doc-PUT cannot re-point the stored logo.file (server-owned pin)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const up = await postLogo(server.base, admin.client.cookie(), PNG_BYTES);
    assert.equal(up.status, 200);
    const legitimate = storedLogo(server);
    assert.ok(legitimate?.file, 'a legitimate server-written logo exists');

    const member = await inviteMember(server, admin);
    await plantLogoViaDocPut(member.client, '../../../victim.txt');

    /* The stored doc keeps the legitimate server-written value. */
    assert.deepEqual(storedLogo(server), legitimate, 'the stored data.logo is unchanged by the member PUT');
  } finally {
    await server.stop();
  }
});

/* ------------------ WR-01 audit line on refused unlink ------------------ */

test('SEC-05 WR-01: a refused (non-contained) logo unlink logs a logWarn audit line with the workspace slug and a shape descriptor — never the raw value', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    plantStoredLogoViaDb(server, sent.traversal);

    const del = await admin.client.del('/w/acme/logo');
    assert.equal(del.status, 200);
    assert.equal(del.data.ok, true, 'the response contract is unchanged (SC2)');

    /* The warn line fired: names the site, the workspace slug, and a shape
       descriptor only. The harness captures the child's stdout+stderr, and
       logWarn writes to console.warn (stderr). */
    const logs = server.output();
    assert.match(
      logs,
      /SEC-05: refused unlink of non-contained logo\.file \(string\(len=\d+, shape=path-traversal\)\) for workspace \(slug: acme\)/,
      'the WR-01 audit line fired with a shape descriptor and the workspace slug',
    );
    /* Hostile-value hygiene: the raw refused logo.file never lands in the log. */
    assert.ok(!logs.includes(sent.traversal), 'the raw refused logo.file value must NOT appear in the logs');
    assertSentinelIntact(sent);
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

/* ------------------ SC2 benign sync (Pitfall 1 tripwire) ------------------ */

test('SEC-05 SC2-benign-sync: an ordinary member PUT that OMITS data.logo preserves the stored logo and its blob (pin, never strip)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const up = await postLogo(server.base, admin.client.cookie(), PNG_BYTES);
    assert.equal(up.status, 200);
    const stored = storedLogo(server);
    assert.ok(stored?.file, 'a legitimate server-written logo exists');
    const blob = path.join(server.dataDir, 'logos', stored.file);
    assert.ok(fs.existsSync(blob), 'the blob exists on disk');

    const member = await inviteMember(server, admin);
    /* Ordinary sync: docForClient never ships data.logo, so the snapshot omits it. */
    const ws = await member.client.get('/api/workspaces/acme');
    assert.equal(ws.status, 200);
    const res = await member.client.put('/api/workspaces/acme', { revision: ws.data.revision, doc: ws.data.doc });
    assert.equal(res.status, 200, `benign PUT failed: ${JSON.stringify(res.data)}`);

    /* Blob on disk, GET serving, stored doc — all intact (strip-only makes this red). */
    assert.deepEqual(storedLogo(server), stored, 'the stored data.logo survives the benign sync');
    assert.ok(fs.existsSync(blob), 'the blob file survives the benign sync');
    const get = await fetch(`${server.base}/w/acme/logo`);
    assert.equal(get.status, 200);
    assert.deepEqual(Buffer.from(await get.arrayBuffer()), PNG_BYTES);
  } finally {
    await server.stop();
  }
});

/* =================== Phase 184 (T-184-01 / T-184-03) =================== */

test('SEC-05 WR-02 [T-184-01]: a symlink planted inside logos/ is never followed by the GET read — identical 404 logoNotFound, sentinel survives byte-identical (RED pre-fix: the sentinel bytes are served)', async () => {
  const server = await startServer({});
  const sent = plantSentinel(server);
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const up = await postLogo(server.base, admin.client.cookie(), PNG_BYTES);
    assert.equal(up.status, 200);
    const stored = storedLogo(server);
    assert.ok(stored?.file, 'a legitimate server-written logo exists');

    /* Plant the symlink INSIDE LOGOS_DIR: the string containment holds, so
       the pre-fix route follows the link and serves the OUTSIDE sentinel. */
    const blobPath = path.join(server.dataDir, 'logos', stored.file);
    fs.rmSync(blobPath);
    fs.symlinkSync(sent.sentinel, blobPath);

    const get = await fetch(`${server.base}/w/acme/logo`);
    /* Pre-fix: 200 + sentinel bytes (the red observation). Post-fix: the
       read-variant refuses and the route answers the identical 404. */
    assert.equal(get.status, 404, `expected the refused-read 404 logoNotFound, got ${get.status}`);
    assertSentinelIntact(sent);
  } finally {
    fs.rmSync(sent.sentinel, { force: true });
    await server.stop();
  }
});

test('SEC-05 SC1 [T-184-01] no-regression: a legitimate flat-file logo still serves byte-identical with the same headers through the read-variant route', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const up = await postLogo(server.base, admin.client.cookie(), PNG_BYTES);
    assert.equal(up.status, 200);
    const get = await fetch(`${server.base}/w/acme/logo`);
    assert.equal(get.status, 200);
    assert.equal(get.headers.get('content-type'), 'image/png');
    assert.equal(get.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(Buffer.from(await get.arrayBuffer()), PNG_BYTES);
  } finally {
    await server.stop();
  }
});

test('SEC-05 IN-02 [T-184-03] ordering pin: BOTH workspace-delete paths capture the logo to unlink AFTER their deletion transaction (source slice — RED pre-fix: capture precedes db.tx)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const ownerStart = src.indexOf("if (wsMatch && method === 'DELETE') {");
  const ownerEnd = src.indexOf('/* ------------------------------- members -------------------------------', ownerStart);
  const govStart = src.indexOf('operatorWsDeleteMatch && method ===');
  const govEnd = src.indexOf('/* 79-03 (D-05/D-08)', govStart);
  assert.ok(ownerStart > 0 && ownerEnd > ownerStart, 'owner-delete region found');
  assert.ok(govStart > 0 && govEnd > govStart, 'governance-delete region found');
  for (const [name, region] of [
    ['owner', src.slice(ownerStart, ownerEnd)],
    ['governance', src.slice(govStart, govEnd)],
  ]) {
    const txAt = region.indexOf('await db.tx(');
    const captureAt = region.indexOf('docLogo(');
    assert.ok(txAt >= 0, `${name}: the deletion transaction is present`);
    assert.ok(captureAt >= 0, `${name}: the logo capture is present`);
    assert.ok(
      captureAt > txAt,
      `${name}: the logo capture must come AFTER the deletion transaction — a pre-tx capture races a concurrent logo set/unset and orphans the blob (182 IN-02)`,
    );
  }
});
