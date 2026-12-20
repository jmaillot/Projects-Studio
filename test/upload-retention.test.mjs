/* MED-09 (Phase 189): upload retention — red-first regression suite.
   Uploaded binaries in DATA_DIR/files gain bounded retention:
   - D-01: an orphan (a binary referenced by NO stored workspace doc's
     data.files) whose mtime age exceeds the fixed 24h grace is reaped;
     every live reference survives regardless of age; legacy/unprefixed
     ids follow the same referenced-or-older-than-grace rule.
   - D-02: the sweep runs at boot + an unref'd 24h interval; a corrupt
     workspace doc aborts the sweep fail-closed (zero removals).
   - D-03: both workspace-delete routes unlink tag-matched binaries
     (uploadTag(wsId) prefix) post-commit; foreign-tagged and legacy
     binaries survive (they fall back to the reaper).
   The pure sweep/purge logic lives in file-retention.mjs (a root module
   extracted so tests import it without booting server.js — the tz.js /
   pass-token.mjs pattern); unit cells load it lazily so pre-fix each
   cell reports its own not-ok failure while the HTTP cells still run. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';

const HOUR = 3600 * 1000;

/* The harness client only sends JSON; uploads are raw bodies, so POST them
   with plain fetch carrying the captured projects_session cookie. */
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}

async function putDoc(admin, mutate) {
  const cur = await admin.client.get('/api/workspaces/acme');
  assert.equal(cur.status, 200);
  const doc = cur.data.doc;
  mutate(doc);
  return admin.client.put('/api/workspaces/acme', { revision: cur.data.revision, doc });
}

async function plantFile(server, admin, id, name, bytes) {
  fs.writeFileSync(path.join(server.dataDir, 'files', id), bytes);
  const res = await putDoc(admin, doc => {
    doc.data = doc.data || {};
    doc.data.files = Array.isArray(doc.data.files) ? doc.data.files : [];
    doc.data.files.push({ id, name, size: bytes.length, type: 'img' });
  });
  assert.equal(res.status, 200, `doc-PUT planting ${name}: ${JSON.stringify(res.data)}`);
}

/* HTTP/reboot cells only — backdate the mtime so the file's age sits ageMs
   behind the real clock. Unit cells never touch mtimes (injected clock). */
function plantRaw(server, name, ageMs) {
  const file = path.join(server.dataDir, 'files', name);
  fs.writeFileSync(file, Buffer.from(`bytes-for-${name}`));
  const mtimeMs = Date.now() - ageMs;
  fs.utimesSync(file, new Date(mtimeMs), new Date(mtimeMs));
  return file;
}

/* A temp files dir for the pure-module unit cells (no server, no DB). */
const tempFilesDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'p189-files-'));

/* A 36-char uuid-shaped suffix — the UPLOAD_ID_RE suffix shape. */
const uuid36 = '123e4567-e89b-12d3-a456-426614174000';

/* A 16-hex tag guaranteed different from the given one. */
function otherTag(tag) {
  const candidate = 'ab12cd34ef56aa00';
  return candidate === tag ? 'ab12cd34ef56aa01' : candidate;
}

/* Lazy module load: pre-fix the import itself fails (module not found), so
   each unit cell reports its own not-ok failure without masking the others. */
const loadRetention = () => import('../file-retention.mjs');

test('med09 unit: sweepOrphanFiles reaps only unreferenced files older than the injected grace', async () => {
  const { ORPHAN_GRACE_MS, sweepOrphanFiles } = await loadRetention();
  const filesDir = tempFilesDir();
  try {
    const nowMs = Date.now();
    const back = (name, ageMs) => {
      const file = path.join(filesDir, name);
      fs.writeFileSync(file, Buffer.from(name));
      fs.utimesSync(file, new Date(nowMs - ageMs), new Date(nowMs - ageMs));
    };
    back('orphan_old', 25 * HOUR); // unreferenced, past grace → REAPED
    back('ref_old', 25 * HOUR); // doc-referenced, past grace → KEPT (age is irrelevant)
    back('orphan_new', 1 * HOUR); // unreferenced, within grace → KEPT
    back('legacyfile1', 25 * HOUR); // legacy unprefixed, unreferenced → REAPED (same rule)

    const out = sweepOrphanFiles({ filesDir, referencedIds: new Set(['ref_old']), nowMs, graceMs: ORPHAN_GRACE_MS });
    assert.equal(ORPHAN_GRACE_MS, 24 * HOUR, 'the grace constant is the fixed 24h default (no env knob)');
    assert.deepEqual(out, { removed: 2, failed: 0 });
    assert.equal(fs.existsSync(path.join(filesDir, 'orphan_old')), false, 'the past-grace unreferenced file is reaped');
    assert.equal(fs.existsSync(path.join(filesDir, 'ref_old')), true, 'the doc-referenced file survives regardless of age');
    assert.equal(fs.existsSync(path.join(filesDir, 'orphan_new')), true, 'the within-grace unreferenced file survives');
    assert.equal(fs.existsSync(path.join(filesDir, 'legacyfile1')), false, 'the legacy unprefixed file follows the same rule');

    const gone = sweepOrphanFiles({
      filesDir: path.join(filesDir, 'no-such-dir'),
      referencedIds: new Set(),
      nowMs,
      graceMs: ORPHAN_GRACE_MS,
    });
    assert.deepEqual(gone, { removed: 0, failed: 0 }, 'a missing filesDir is zero files');
  } finally {
    fs.rmSync(filesDir, { recursive: true, force: true });
  }
});

test('med09 unit: sweepOrphanFiles gates names and skips unstatable or non-regular entries', async () => {
  const { sweepOrphanFiles } = await loadRetention();
  const filesDir = tempFilesDir();
  try {
    const nowMs = Date.now();
    const back = (name, ageMs = 25 * HOUR) => {
      const file = path.join(filesDir, name);
      fs.writeFileSync(file, Buffer.from(name));
      fs.utimesSync(file, new Date(nowMs - ageMs), new Date(nowMs - ageMs));
    };
    back('bad name'); // fails the safe-id shape (space) — never touched
    fs.mkdirSync(path.join(filesDir, 'subdir')); // a non-regular entry — never unlinked or counted
    back('normal_old'); // honest reap candidate (the control)

    const warns = [];
    const out = sweepOrphanFiles({ filesDir, referencedIds: new Set(), nowMs, graceMs: 24 * HOUR, warn: (name, code) => warns.push([name, code]) });
    assert.deepEqual(out, { removed: 1, failed: 0 }, 'only the honest candidate is removed');
    assert.equal(fs.existsSync(path.join(filesDir, 'bad name')), true, 'a name failing the safe-id shape is never unlinked');
    assert.equal(fs.existsSync(path.join(filesDir, 'subdir')), true, 'a subdirectory is never unlinked or counted');
    assert.equal(warns.length, 0, 'a clean directory produces no warnings');

    /* Recreate the honest candidate, then EACCES-probe: strip the search bit —
       readdir still lists names, but lstat on every entry throws. The entries
       must be SKIPPED (warn with bare name + errno), never counted as removed. */
    back('normal_old');
    fs.chmodSync(filesDir, 0o400);
    const warns2 = [];
    const out2 = sweepOrphanFiles({ filesDir, referencedIds: new Set(), nowMs, graceMs: 24 * HOUR, warn: (name, code) => warns2.push([name, code]) });
    assert.deepEqual(out2, { removed: 0, failed: 0 }, 'unstatable entries are never counted as removed');
    assert.ok(
      warns2.some(([name]) => name === 'normal_old'),
      'the unstatable entry warns with its bare name',
    );
    for (const [name, code] of warns2) {
      assert.ok(!name.includes('/') && !name.includes('\\'), 'warn carries the entry name, never a path');
      assert.ok(typeof code === 'string' && code.length > 0 && code !== 'undefined', 'warn carries an errno code');
    }
  } finally {
    fs.chmodSync(filesDir, 0o755);
    fs.rmSync(filesDir, { recursive: true, force: true });
  }
});

test('med09 unit: collectReferencedFileIds reads data.files ids from every doc and throws on a corrupt doc', async () => {
  const { collectReferencedFileIds } = await loadRetention();
  const docs = [
    JSON.stringify({ data: { files: [{ id: 'a1' }, { id: 'a2' }, { id: 42 }, {}] } }),
    JSON.stringify({ data: {} }), // no files array → no reference
    JSON.stringify({ data: { files: 'junk' } }), // non-array → no reference
    JSON.stringify({ other: true }), // no data at all → no reference
  ];
  assert.deepEqual([...collectReferencedFileIds(docs)].sort(), ['a1', 'a2'], 'the union of data.files[].id across ALL docs');
  assert.throws(
    () => collectReferencedFileIds([...docs, '{not json']),
    'a corrupt doc must throw — fail-closed so the sweep never runs on an incomplete reference set',
  );
});

test('med09 unit: purgeWorkspaceFiles removes only tag-matching upload ids and leaves foreign or legacy files', async () => {
  const { purgeWorkspaceFiles } = await loadRetention();
  const filesDir = tempFilesDir();
  try {
    const tag = 'ab12cd34ef56aa00';
    const foreignTag = 'ff11ee22dd33cc44';
    for (const name of [`${tag}_${uuid36}`, `${foreignTag}_${uuid36}`, 'legacyfile1', 'plainfile2']) {
      fs.writeFileSync(path.join(filesDir, name), Buffer.from(name));
    }
    const warns = [];
    const out = purgeWorkspaceFiles({ filesDir, tag, warn: (name, code) => warns.push([name, code]) });
    assert.deepEqual(out, { removed: 1, failed: 0 });
    assert.equal(fs.existsSync(path.join(filesDir, `${tag}_${uuid36}`)), false, 'the tag-matching upload is removed');
    assert.equal(fs.existsSync(path.join(filesDir, `${foreignTag}_${uuid36}`)), true, 'the foreign-tagged upload survives');
    assert.equal(fs.existsSync(path.join(filesDir, 'legacyfile1')), true, 'the legacy unprefixed file survives');
    assert.equal(fs.existsSync(path.join(filesDir, 'plainfile2')), true, 'a safe-id file failing the upload-tag shape survives');
    assert.equal(warns.length, 0);
  } finally {
    fs.rmSync(filesDir, { recursive: true, force: true });
  }
});

test('med09 boot: a reboot against the same dataDir reaps the old orphan and keeps referenced and recent files', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p189-boot-'));
  let server = null;
  try {
    server = await startServer({ dataDir });
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    await plantFile(server, admin, 'keep_ref_old', 'kept.png', Buffer.from('referenced')); // doc-referenced, then backdated
    plantRaw(server, 'orphan_old', 25 * HOUR);
    plantRaw(server, 'orphan_new', 1 * HOUR);
    await server.stop();
    server = null;

    server = await startServer({ dataDir }); // second boot runs the boot sweep
    assert.equal(fs.existsSync(path.join(dataDir, 'files', 'orphan_old')), false, 'the 25h-old unreferenced orphan is reaped at boot');
    assert.equal(fs.existsSync(path.join(dataDir, 'files', 'keep_ref_old')), true, 'the doc-referenced binary survives regardless of age');
    assert.equal(fs.existsSync(path.join(dataDir, 'files', 'orphan_new')), true, 'the within-grace binary survives');
  } finally {
    await server?.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('med09 owner delete: tag-matched binaries unlinked post-commit; foreign and legacy survive', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const wsId = withDb(server.dbPath, db => db.prepare('select id from workspaces where slug = ?').get('acme')).id;
    const tag = crypto.createHash('sha256').update(String(wsId)).digest('hex').slice(0, 16);

    /* two real uploads into acme — their ids carry the workspace tag */
    const up1 = await uploadFetch(server, admin.client.cookie(), Buffer.from('one'), { name: 'one.txt' });
    const up2 = await uploadFetch(server, admin.client.cookie(), Buffer.from('two'), { name: 'two.txt' });
    assert.equal(up1.status, 200, `upload 1 must succeed: ${up1.status}`);
    assert.equal(up2.status, 200, `upload 2 must succeed: ${up2.status}`);
    const id1 = (await up1.json()).id;
    const id2 = (await up2.json()).id;
    assert.match(id1, /^[0-9a-f]{16}_[0-9a-f-]{36}$/, 'the upload id is tag_prefixed');
    assert.match(id2, /^[0-9a-f]{16}_[0-9a-f-]{36}$/, 'the upload id is tag_prefixed');
    assert.equal(id1.slice(0, 16), tag, 'the upload id carries the acme workspace tag');
    assert.equal(id2.slice(0, 16), tag, 'the upload id carries the acme workspace tag');

    /* a foreign-tagged binary and a legacy unprefixed binary must survive */
    const filesDir = path.join(server.dataDir, 'files');
    fs.writeFileSync(path.join(filesDir, `${otherTag(tag)}_${uuid36}`), Buffer.from('foreign'));
    fs.writeFileSync(path.join(filesDir, 'legacyfile1'), Buffer.from('legacy'));

    const del = await admin.client.del('/api/workspaces/acme');
    assert.equal(del.status, 200, `delete must succeed: ${JSON.stringify(del.data)}`);
    assert.equal(del.data.deleted, true);

    assert.equal(fs.existsSync(path.join(filesDir, id1)), false, 'acme-tagged binary 1 is unlinked post-commit');
    assert.equal(fs.existsSync(path.join(filesDir, id2)), false, 'acme-tagged binary 2 is unlinked post-commit');
    assert.equal(fs.existsSync(path.join(filesDir, `${otherTag(tag)}_${uuid36}`)), true, 'the foreign-tagged binary survives');
    assert.equal(fs.existsSync(path.join(filesDir, 'legacyfile1')), true, 'the legacy unprefixed binary survives');
  } finally {
    await server.stop();
  }
});

test('med09 governance delete: tag-matched binaries unlinked post-commit; foreign and legacy survive', async () => {
  const server = await startServer({});
  try {
    const operator = (await login(server.base, ADMIN.email, ADMIN.password)).client;
    /* victim workspace with an EMPTY doc — the governance delete refuses
       non-empty docs, so the binaries ride handleUpload only */
    const joined = await signup(server.base, { name: 'Victim Owner', email: 'victim-co-owner@test.local' });
    assert.equal(joined.status, 201, `signup must succeed: ${JSON.stringify(joined.data)}`);
    const created = await joined.client.post('/api/workspaces', { name: 'Victim Co' });
    assert.equal(created.status, 201, `create must succeed: ${JSON.stringify(created.data)}`);
    const ws = created.data.workspace;
    const owner = joined.client;
    const filesDir = path.join(server.dataDir, 'files');

    const up1 = await uploadFetch(server, owner.cookie(), Buffer.from('one'), { slug: ws.slug, name: 'one.txt' });
    const up2 = await uploadFetch(server, owner.cookie(), Buffer.from('two'), { slug: ws.slug, name: 'two.txt' });
    assert.equal(up1.status, 200, `victim upload 1 must succeed: ${up1.status}`);
    assert.equal(up2.status, 200, `victim upload 2 must succeed: ${up2.status}`);
    const id1 = (await up1.json()).id;
    const id2 = (await up2.json()).id;
    const victimTag = id1.slice(0, 16);

    /* foreign-tagged and legacy binaries planted for the survival asserts */
    fs.writeFileSync(path.join(filesDir, `${otherTag(victimTag)}_${uuid36}`), Buffer.from('foreign'));
    fs.writeFileSync(path.join(filesDir, 'legacyfile1'), Buffer.from('legacy'));

    const ownerId = withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get('victim-co-owner@test.local')).id;
    const res = await operator.post(`/api/auth/operator/workspaces/${ws.id}/delete`, {
      confirmSlug: 'victim-co',
      dispositions: [{ userId: ownerId, type: 'release' }],
    });
    assert.equal(res.status, 200, `governance delete must succeed: ${JSON.stringify(res.data)}`);

    assert.equal(fs.existsSync(path.join(filesDir, id1)), false, 'victim-tagged binary 1 is unlinked post-commit');
    assert.equal(fs.existsSync(path.join(filesDir, id2)), false, 'victim-tagged binary 2 is unlinked post-commit');
    assert.equal(fs.existsSync(path.join(filesDir, `${otherTag(victimTag)}_${uuid36}`)), true, 'the foreign-tagged binary survives');
    assert.equal(fs.existsSync(path.join(filesDir, 'legacyfile1')), true, 'the legacy unprefixed binary survives');
  } finally {
    await server.stop();
  }
});

test('med09 wiring: server.js runs the sweep at boot and on an unref-d 24h interval', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.ok(/sweepOrphanUploads\(/.test(src), 'server.js must define and call the sweepOrphanUploads wrapper');
  assert.ok(/ORPHAN_GRACE_MS/.test(src), 'server.js must reference the ORPHAN_GRACE_MS grace constant');
  const bootAt = src.search(/await\s+sweepOrphanUploads\(\)/);
  assert.ok(bootAt > -1, 'the boot block must await the sweep wrapper once');
  const intervalAt = src.indexOf('setInterval(', bootAt);
  assert.ok(intervalAt > -1, 'a sweep interval must be registered after the boot pass');
  const window = src.slice(intervalAt, intervalAt + 1200);
  assert.ok(window.includes('sweepOrphanUploads'), 'the interval callback must call the sweep wrapper');
  assert.ok(window.includes('ORPHAN_GRACE_MS'), 'the interval must tick at the ORPHAN_GRACE_MS period');
  assert.ok(/\btry\s*\{/.test(window) && /\bcatch\b/.test(window), 'the interval callback must carry an inner try/catch');
  assert.ok(/\.catch\(/.test(window), 'the interval must .catch() the sweep promise');
  const unrefAt = src.indexOf('.unref()', intervalAt);
  assert.ok(unrefAt > -1 && unrefAt - intervalAt < 1200, 'the sweep interval must be unref-d');
});

/* F9 (run-2 audit): aggregate upload quotas — workspace and member, count and
   bytes — refuse with 429 uploadQuotaExceeded before accepting unbounded
   bytes; usage rows track per-member consumption. */
test('F9 upload quota: per-member count quota refuses a second upload with 429 uploadQuotaExceeded', async () => {
  const server = await startServer({ env: { UPLOAD_MEMBER_MAX_FILES: '1', UPLOAD_MAX_FILES: '10' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const first = await uploadFetch(server, admin.client.cookie(), Buffer.from('one'), { name: 'one.txt' });
    assert.equal(first.status, 200, `first upload ${first.status}`);
    const second = await uploadFetch(server, admin.client.cookie(), Buffer.from('two'), { name: 'two.txt' });
    assert.equal(second.status, 429, `second upload must be refused by the member quota (got ${second.status})`);
    const body = await second.json();
    assert.equal(body.code, 'uploadQuotaExceeded');
    const wsId = withDb(server.dbPath, db => db.prepare('select id from workspaces where slug = ?').get('acme')).id;
    const usage = withDb(server.dbPath, db => db.prepare('select count(*) as n from upload_usage where workspace_id = ?').get(wsId));
    assert.equal(usage.n, 1, 'only the accepted upload records usage');
  } finally {
    await server.stop();
  }
});

test('F9 upload quota: workspace file-count quota refuses with 429 uploadQuotaExceeded', async () => {
  const server = await startServer({ env: { UPLOAD_MAX_FILES: '1', UPLOAD_MEMBER_MAX_FILES: '10' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const first = await uploadFetch(server, admin.client.cookie(), Buffer.from('one'), { name: 'one.txt' });
    assert.equal(first.status, 200, `first upload ${first.status}`);
    const second = await uploadFetch(server, admin.client.cookie(), Buffer.from('two'), { name: 'two.txt' });
    assert.equal(second.status, 429, `workspace quota must refuse the second upload (got ${second.status})`);
    assert.equal((await second.json()).code, 'uploadQuotaExceeded');
  } finally {
    await server.stop();
  }
});

test('F9 upload quota: aggregate byte quota refuses a body that would cross the remaining budget', async () => {
  const server = await startServer({ env: { UPLOAD_MEMBER_QUOTA_MB: '0.001', UPLOAD_MEMBER_MAX_FILES: '10' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const first = await uploadFetch(server, admin.client.cookie(), Buffer.alloc(600, 1), { name: 'a.bin' });
    assert.equal(first.status, 200, `first 600B upload fits the ~1048B budget (got ${first.status})`);
    const second = await uploadFetch(server, admin.client.cookie(), Buffer.alloc(600, 2), { name: 'b.bin' });
    assert.equal(second.status, 429, `second 600B upload exceeds the remaining budget (got ${second.status})`);
    assert.equal((await second.json()).code, 'uploadQuotaExceeded');
    const filesDir = path.join(server.dataDir, 'files');
    assert.equal(fs.readdirSync(filesDir).length, 1, 'the refused stream leaves no partial binary');
  } finally {
    await server.stop();
  }
});
