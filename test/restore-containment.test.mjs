/* =====================================================================
   Phase 180 plan 01 — SEC-02 restore containment suite.

    Engine-level pins for the scoped overwrite blob swap — the gate
    that closes `restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`:
    - SC1 (id channel): a traversal manifest blob id is refused with the
      keyed `restoreBlobEntryRejected`/badBlobId error BEFORE any copy —
      the named red pin (pre-fix the engine reported ok:true while
      writing one level above DATA_DIR);
    - SC1 (path channel): a non-flat manifest blob path refuses with the
      invariant asserted (nothing outside DATA_DIR, zero blob mutations);
    - SC1 (flag channel): a prefix/flag disagreement refuses with
      `restoreBlobFlagMismatch` — the cross-destination sneak channel;
    - SC1 (D-01): a hostile row carrying a flag key is still refused —
      the shape gate runs BEFORE the isFlaggedRow filter;
    - SC2: a sentinel file planted outside DATA_DIR survives a hostile
      attempt byte-identical;
    - SC4 (static): both blob plans' copy sources and staging paths are
      built from the validated { prefix, id }, and the workspace swap
      subdirectories are created AFTER the validation loop.
    Plus (Task 2/3): the project branch inherits the identical gate and
    sweeps its own swap tree on refusal, the SC3 staging-symmetry pin
    (swapDir/<prefix>/<id> at mid-tx), and the DR static-slice guards
    (restoreInstanceUnit / streamVerifyArchive never consult the gate).

    Fixture: a test-owned parent dir (BASE) with DATA_DIR = BASE/data
    set BEFORE the module graph imports, mirroring
    test/restore-overwrite.test.mjs (freshDb / OP / wsRow / targetDoc /
    sourceDoc / resetWorld / overwriteUnit copied verbatim in shape).
    The base-dir divergence is deliberate: the SC2 sentinel must live in
    a test-owned parent of DATA_DIR, so ../../esc-probe from FILES_DIR
    lands at BASE/esc-probe — outside DATA_DIR, inside BASE.
   ===================================================================== */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-studio-containment-'));
const DATA_DIR = path.join(BASE, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
process.env.DATA_DIR = DATA_DIR;
delete process.env.BACKUPS_DIR;
const FILES_DIR = path.join(DATA_DIR, 'files');
const LOGOS_DIR = path.join(DATA_DIR, 'logos');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const VICTIM = path.join(BASE, 'victim.txt');

const db = await import('../db-adapter.mjs');
const backup = await import('../export/backup.js');
const restore = await import('../export/restore.js');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const engineSrc = () => fs.readFileSync(path.join(ROOT, 'export', 'restore.js'), 'utf8');

const sha256Hex = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

/* The SC2 sentinel: planted OUTSIDE DATA_DIR, in the test-owned parent. */
fs.writeFileSync(VICTIM, 'SENTINEL-BYTES\n');
const VICTIM_SHA = sha256Hex(VICTIM);
const VICTIM_BYTES = fs.readFileSync(VICTIM, 'utf8');

const T = 1700000000000;

async function freshDb() {
  await db.close();
  await db.connectDb({ dbPath: path.join(DATA_DIR, 'projects.db') });
  await db.runSchema(db.SQLITE_SCHEMA);
}

const OP = { id: 'user-op-000000000000', email: 'op@test.local', name: 'Operator' };
const LIVE = { id: 'user-live-0000000000', email: 'live@test.local', name: 'Live Member' };

function wsRow(id, slug, name, doc, revision = 1) {
  return { id, slug, name, color: '#123456', doc: JSON.stringify(doc), revision, createdAt: T, updatedAt: T };
}

function targetDoc() {
  return {
    data: {
      projects: [{ id: 'p-old', name: 'Old Project', color: '#999999' }],
      tasks: [{ id: 't-old', project: 'p-old', title: 'Old task', desc: '' }],
      comments: [],
      files: [{ id: 'f-old', project: 'p-old', name: 'old.txt', ext: 'txt' }],
      teams: [],
      projOrder: ['p-old'],
      logo: 'lg-old',
      members: [],
      activity: [],
      notifs: [],
      events: [],
      savedViews: [],
      recentSearches: [],
    },
  };
}

function sourceDoc() {
  return {
    data: {
      projects: [{ id: 'p1', name: 'New Project', color: '#33aa55' }],
      tasks: [{ id: 't1', project: 'p1', title: 'New task', desc: '' }],
      comments: [{ id: 'c1', taskId: 't1', body: 'from the archive' }],
      files: [{ id: 'f1', project: 'p1', name: 'new.txt', ext: 'txt' }],
      teams: [{ id: 'team1', name: 'Crew' }],
      projOrder: ['p1'],
      logo: 'lg1',
      members: [],
      activity: [],
      notifs: [],
      events: [],
      savedViews: [],
      recentSearches: [],
    },
  };
}

let events = [];
restore.setRestoreRunEmitter(async e => events.push(e));

let sourceRun = null;

async function resetWorld() {
  events = [];
  for (const t of ['memberships', 'team_members', 'invites', 'audit_log', 'backup_runs', 'restore_runs', 'workspaces', 'users']) {
    await db.run(`delete from ${t}`);
  }
  fs.rmSync(FILES_DIR, { recursive: true, force: true });
  fs.rmSync(LOGOS_DIR, { recursive: true, force: true });
  fs.rmSync(BACKUPS_DIR, { recursive: true, force: true });
  fs.mkdirSync(FILES_DIR, { recursive: true });
  fs.mkdirSync(LOGOS_DIR, { recursive: true });

  await db.run('insert into users (id, email, name, password_hash, created_at) values (?,?,?,?,?)', [OP.id, OP.email, OP.name, 'x', T]);
  await db.run('insert into users (id, email, name, password_hash, created_at) values (?,?,?,?,?)', [LIVE.id, LIVE.email, LIVE.name, 'x', T]);

  await db.run('pragma foreign_keys = off');
  const target = wsRow('ws-target', 'target-fixture', 'Target WS', targetDoc());
  await db.run('insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?,?,?,?,?,?,?,?,?)', [
    target.id,
    target.slug,
    target.name,
    target.color,
    target.doc,
    target.revision,
    target.createdAt,
    target.updatedAt,
    0,
  ]);
  await db.run('insert into memberships (workspace_id, user_id, role, member_id, provenance) values (?,?,?,?,?)', [
    'ws-target',
    OP.id,
    'owner',
    `m_${OP.id.slice(0, 8)}`,
    'manual',
  ]);
  const src = wsRow('ws-src', 'src-fixture', 'Source WS', sourceDoc());
  await db.run('insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?,?,?,?,?,?,?,?,?)', [
    src.id,
    src.slug,
    src.name,
    src.color,
    src.doc,
    src.revision,
    src.createdAt,
    src.updatedAt,
    0,
  ]);
  await db.run('insert into memberships (workspace_id, user_id, role, member_id, provenance) values (?,?,?,?,?)', [
    'ws-src',
    OP.id,
    'owner',
    `m_${OP.id.slice(0, 8)}`,
    'manual',
  ]);
  await db.run('pragma foreign_keys = on');

  fs.writeFileSync(path.join(FILES_DIR, 'f-old'), 'target old blob\n');
  fs.writeFileSync(path.join(LOGOS_DIR, 'lg-old'), 'target old logo');
  fs.writeFileSync(path.join(FILES_DIR, 'f1'), 'source new blob\n');
  fs.writeFileSync(path.join(LOGOS_DIR, 'lg1'), 'source new logo');

  sourceRun = await backup.runExport({ kind: 'workspace', id: 'ws-src' });
  assert.equal(sourceRun.ok, true, `source export failed: ${sourceRun.error}`);
}

await freshDb();
await db.ensureSearchIndex();

const targetRow = async () => db.get('select * from workspaces where id = ?', ['ws-target']);

function overwriteUnit(overrides = {}) {
  return restore.restoreOverwriteUnit({
    runId: 'ovw-test-run-1',
    backupRun: { filename: sourceRun.filename, sha256: sourceRun.sha256, uploaded: 0 },
    scope: { kind: 'workspace', id: 'ws-src' },
    targetWorkspaceId: 'ws-target',
    operator: OP,
    ...overrides,
  });
}

/* ---- hostile archive re-mint (the restore-import re-mint idiom) ---- */

const FILE_LIKE = /^(files|logos)\//;

/* Re-mint the freshly exported sourceRun archive with a mutated
   manifest. blobEntries is DECLARED here before use: the archive's own
   tar listing (optionally filtered by opts.dropBlobEntries) — never an
   undeclared symbol, which would mint a zero-entry tar and make every
   case silently assert nothing. Passing backupRun.sha256 from the
   CRAFTED file is mandatory — without it the run refuses
   restoreShaMismatch and the case asserts nothing. */
function mintHostile(mutate, suffix, opts = {}) {
  const src = path.join(BACKUPS_DIR, sourceRun.filename);
  const into = path.join(DATA_DIR, `containment-extract-${suffix}`);
  const crafted = path.join(BACKUPS_DIR, `crafted-${suffix}.tar.gz`);
  fs.rmSync(into, { recursive: true, force: true });
  fs.mkdirSync(into, { recursive: true });
  /* allEntries is the archive's WHOLE entry list: manifest.json, one
     <table>.ndjson per table, files/f1, logos/lg1. */
  const allEntries = execFileSync('tar', ['tzf', src], { encoding: 'utf8' }).split('\n').filter(Boolean);
  execFileSync('tar', ['xzf', src, '-C', into]);
  const manifestPath = path.join(into, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  mutate(manifest);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const blobEntries = opts.dropBlobEntries ? allEntries.filter(n => !opts.dropBlobEntries.includes(n)) : allEntries.filter(n => FILE_LIKE.test(n));
  assert.ok(blobEntries.length > 0, `mintHostile(${suffix}): blobEntries must be non-empty — a zero-entry tar proves nothing`);
  const tableEntries = manifest.tables.map(t => t.path ?? `${t.name}.ndjson`);
  /* Deduped entry list: the dropBlobEntries branch filters the WHOLE
     tar listing, so manifest.json + tables ride inside blobEntries too —
     a second manifest.json entry makes the reader refuse
     restoreArchiveHeaderInvalid before the gate is ever reached. */
  const entryList = [...new Set(['manifest.json', ...tableEntries, ...blobEntries])];
  fs.rmSync(crafted, { force: true });
  execFileSync('tar', ['czf', crafted, '--format=ustar', '-C', into, ...entryList]);

  /* Self-check: entry 0 is manifest.json and the manifest read back
     FROM THE TAR (not from the staging dir) is exactly the mutated one. */
  const listing = execFileSync('tar', ['tzf', crafted], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.equal(listing[0], 'manifest.json', `mintHostile(${suffix}): the re-tar keeps the entry-0 contract`);
  const manifestFromTar = JSON.parse(execFileSync('tar', ['xzOf', crafted, 'manifest.json'], { encoding: 'utf8' }));
  assert.deepEqual(manifestFromTar, manifest, `mintHostile(${suffix}): the mutated manifest is what the archive carries`);

  return { filename: `crafted-${suffix}.tar.gz`, sha256: sha256Hex(crafted), archivePath: crafted, extractDir: into };
}

/* The shared D-01/SC2 archive: the logos/lg1 row is a legitimately
   flagged row (missingBlob — exactly the shape the exporter emits when
   it could not collect a blob) whose id is hostile, and its own blob
   entry is dropped from the re-tar. extractArchive keys non-flagged
   rows by path, so the dropped entry yields NO skip and NO
   unmanifested record — extraction succeeds with skipped: [] and the
   gate (not restoreEntryRejected) is what refuses. */
function mintFlaggedHostile() {
  return mintHostile(
    manifest => {
      const logoRow = manifest.files.find(f => f.path === 'logos/lg1');
      assert.ok(logoRow, 'fixture: the workspace archive carries the logos/lg1 row');
      logoRow.id = '../../esc-probe';
      logoRow.missingBlob = true;
    },
    'flagged-hostile',
    { dropBlobEntries: ['logos/lg1'] },
  );
}

function cleanupMint(crafted) {
  fs.rmSync(crafted.extractDir, { recursive: true, force: true });
  fs.rmSync(crafted.archivePath, { force: true });
}

const noEscapes = () => {
  const outside = fs.readdirSync(BASE).filter(n => n !== 'data' && n !== 'victim.txt');
  assert.deepEqual(outside, [], 'nothing was written outside DATA_DIR');
};

const blobDirsUnchanged = (beforeFiles, beforeLogos) => {
  assert.deepEqual(fs.readdirSync(FILES_DIR).sort(), beforeFiles, 'FILES_DIR suffered zero blob mutations');
  assert.deepEqual(fs.readdirSync(LOGOS_DIR).sort(), beforeLogos, 'LOGOS_DIR suffered zero blob mutations');
};

/* ---------- SC1: the id channel (the named red pin) ---------- */

test('SEC-02 SC1: a traversal manifest blob id refuses the overwrite before any copy (id channel)', async () => {
  await resetWorld();
  const before = await targetRow();
  const beforeFiles = fs.readdirSync(FILES_DIR).sort();
  const crafted = await mintHostile(manifest => {
    assert.equal(manifest.files[0]?.path, 'files/f1', 'fixture: manifest.files[0] is the files/f1 row');
    manifest.files[0].id = '../../esc-probe'; // path stays the valid files/f1
  }, 'id-channel');
  try {
    const result = await overwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    assert.equal(result.ok, false, 'the hostile id refuses the overwrite');
    assert.equal(result.code, 'restoreBlobEntryRejected', `the keyed gate code surfaces: got ${result.code}`);
    assert.match(result.error, /badBlobId/, 'the refusal message carries the reason');
    assert.ok(result.error.includes('new.txt'), 'the refusal message carries the offending row name');
    /* The escape target — one level ABOVE DATA_DIR — was never written. */
    assert.equal(fs.existsSync(path.join(BASE, 'esc-probe')), false, 'no file landed outside DATA_DIR');
    /* The target is untouched: doc and revision byte-identical. */
    const after = await targetRow();
    assert.equal(after.doc, before.doc, 'the target doc is byte-identical to its pre-attempt value');
    assert.equal(after.revision, before.revision, 'revision untouched');
    blobDirsUnchanged(beforeFiles, fs.readdirSync(LOGOS_DIR).sort());
    noEscapes();
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC1: the path channel ---------- */

/* MEASURED FACT: this channel is refused EARLIER than the blob gate —
   extractArchive keys non-flagged fileRows by manifest `path`, so a row
   whose path is no longer exactly files/<uid> never matches the archive
   entry and the entry is recorded `unmanifested`, refusing with
   restoreEntryRejected before the blob plan ever runs. Pinning
   restoreBlobEntryRejected here would be a test that cannot go red, so
   this case pins the INVARIANT (refusal + nothing outside DATA_DIR +
   zero blob mutations), not a single code. */
test('SEC-02 SC1: a non-flat manifest blob path refuses with the invariant asserted (path channel)', async () => {
  await resetWorld();
  const before = await targetRow();
  const beforeFiles = fs.readdirSync(FILES_DIR).sort();
  const beforeLogos = fs.readdirSync(LOGOS_DIR).sort();
  const crafted = await mintHostile(manifest => {
    manifest.files[0].path = '../../data/files/f1'; // id stays flat f1
  }, 'path-channel');
  try {
    const result = await overwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    assert.equal(result.ok, false, 'the non-flat path refuses the overwrite');
    assert.match(result.code ?? '', /^restore/, 'the refusal is keyed (code starts with restore)');
    noEscapes();
    const after = await targetRow();
    assert.equal(after.doc, before.doc, 'the target doc is untouched');
    assert.equal(after.revision, before.revision, 'revision untouched');
    blobDirsUnchanged(beforeFiles, beforeLogos);
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC1: the prefix/flag channel ---------- */

test('SEC-02 SC1: a prefix/flag disagreement refuses with restoreBlobFlagMismatch', async () => {
  await resetWorld();
  const before = await targetRow();
  const beforeFiles = fs.readdirSync(FILES_DIR).sort();
  const beforeLogos = fs.readdirSync(LOGOS_DIR).sort();
  /* The logo row's id and path stay flat and valid — a hostile id would
     fire the badBlobId branch first and the flag branch would never be
     reached (Pitfall 4). Only logo:true → false flips. */
  const crafted = await mintHostile(
    manifest => {
      const logoRow = manifest.files.find(f => f.path === 'logos/lg1');
      assert.ok(logoRow && logoRow.logo === true, 'fixture: the logo row carries logo:true');
      logoRow.logo = false;
    },
    'flag-channel',
    { noEscProbe: true },
  );
  try {
    const result = await overwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    assert.equal(result.ok, false, 'the prefix/flag disagreement refuses the overwrite');
    assert.equal(result.code, 'restoreBlobFlagMismatch', `the cross-destination sneak channel is closed: got ${result.code}`);
    noEscapes();
    const after = await targetRow();
    assert.equal(after.doc, before.doc, 'the target doc is untouched');
    blobDirsUnchanged(beforeFiles, beforeLogos);
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC1 (D-01): flag laundering is closed ---------- */

test('SEC-02 SC1 (D-01): a flagged hostile row is still refused (gate runs before the flag filter)', async () => {
  await resetWorld();
  const before = await targetRow();
  const crafted = mintFlaggedHostile();
  try {
    const result = await overwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    /* Pre-fix this archive RESTORES successfully with the hostile row
       silently ignored — the flag filter hid it from the plan. Post-fix
       the gate must see the row at all, which is only possible because
       validation runs BEFORE isFlaggedRow. */
    assert.equal(result.ok, false, 'attaching a flag key cannot launder a hostile id past the gate');
    assert.equal(result.code, 'restoreBlobEntryRejected', `the keyed gate code surfaces: got ${result.code}`);
    assert.match(result.error, /badBlobId/, 'the refusal is the shape gate, not the entry gate');
    noEscapes();
    const after = await targetRow();
    assert.equal(after.doc, before.doc, 'the target doc is untouched');
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC2: the outside sentinel survives ---------- */

test('SEC-02 SC2: a sentinel outside DATA_DIR survives a hostile attempt byte-identical', async () => {
  await resetWorld();
  const crafted = mintFlaggedHostile();
  try {
    const result = await overwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    assert.equal(result.ok, false, 'the hostile archive refuses');
    /* HONEST SCOPE: pre-fix the engine filters a flagged row out of the
       plan, so THIS archive's sentinel was never mutated pre-fix — the
       byte-identity claim here is the D-01 ordering plus the engine's
       flag semantics, a boundary pin rather than a replayed red. What
       makes it non-vacuous: the archive is otherwise fully valid
       (extraction yields skipped: []), so any regression that let a
       hostile flagged row into a plan surfaces as a sentinel or
       swap-dir change. */
    assert.equal(fs.existsSync(VICTIM), true, 'the sentinel still exists');
    assert.equal(sha256Hex(VICTIM), VICTIM_SHA, 'the sentinel survives byte-identical');
    assert.equal(fs.readFileSync(VICTIM, 'utf8'), VICTIM_BYTES, 'the sentinel content is unchanged');
    assert.equal(fs.existsSync(path.join(BASE, 'esc-probe')), false, 'no file landed outside DATA_DIR');
    noEscapes();
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC4 (static): the workspace blob plan shape ---------- */

test('SEC-02 SC4 (static): the workspace blob plan sources and stages through the validated prefix', () => {
  const engine = engineSrc();
  const ros = engine.indexOf('export async function restoreOverwriteUnit(');
  const ris = engine.indexOf('export async function restoreInstanceUnit(');
  assert.ok(ros !== -1 && ris !== -1 && ros < ris, 'both region anchors exist and are ordered');
  const ws = engine.slice(ros, ris);
  const norm = s => s.replace(/\s+/g, ' ');

  assert.match(
    norm(ws),
    /src: path\.join\(stagingDir, shape\.prefix, shape\.id\)/,
    'the copy SOURCE is built from the validated prefix+id — a hand-written path.join(stagingDir, row.path) source could read any path the extraction gate admitted into DATA_DIR',
  );
  assert.match(
    norm(ws),
    /stage: path\.join\(swapDir, shape\.prefix, shape\.id\)/,
    'the staging path is built from the validated prefix+id — the swapDir/files/<id> form would misplace logo rows and feed attacker ids to path.join',
  );
  assert.ok(
    !/stage: path\.join\(swapDir, 'files', String\(row\.id\)\)/.test(norm(ws)),
    "the hard-coded 'files' staging form is gone from the workspace branch",
  );
  assert.match(
    norm(ws),
    /shape\.prefix === 'logos' \? dirs\.logosDir : dirs\.filesDir/,
    'the destination is derived from the validated prefix, never from row.logo',
  );

  /* T-180-12 ordering: inside THIS slice, both swap subdirectory
     creations sit AFTER the validation loop, so a refused manifest
     creates no swap tree. */
  const loopAt = norm(ws).indexOf('for (const row of arr(manifest.files))');
  const logosMkAt = norm(ws).indexOf("swapDir, 'logos'");
  const filesMkAt = norm(ws).indexOf("swapDir, 'files'");
  assert.ok(loopAt !== -1, 'the validation loop exists inside the restoreOverwriteUnit slice');
  assert.ok(logosMkAt !== -1 && filesMkAt !== -1, 'the swap subdirectory creations exist inside the slice');
  assert.ok(
    loopAt < logosMkAt && loopAt < filesMkAt,
    'a refused manifest never creates the restore-swap directory tree (validation precedes both mkdirSync calls)',
  );
});

/* =====================================================================
   Phase 180 plan 01 Task 2 — the project branch + the DR guards.
   ===================================================================== */

function richTargetDoc() {
  return {
    data: {
      projects: [
        { id: 'p-old', name: 'Old Project', color: '#999999' },
        { id: 'p-keep', name: 'Keep Me', color: '#00aa00' },
      ],
      tasks: [
        { id: 't-old', project: 'p-old', title: 'Old task', desc: '' },
        { id: 't-old2', parentId: 't-old', project: 'p-old', title: 'Old subtask', desc: '' },
        { id: 't-keep', project: 'p-keep', title: 'Keep task', desc: '' },
      ],
      comments: [
        { id: 'c-old', taskId: 't-old', body: 'dead comment' },
        { id: 'c-keep', taskId: 't-keep', body: 'keep comment' },
      ],
      files: [
        { id: 'f-old', project: 'p-old', name: 'old.txt', ext: 'txt' },
        { id: 'f-old2', project: null, task: 't-old2', name: 'attached.txt', ext: 'txt' },
        { id: 'f-keep', project: 'p-keep', name: 'keep.txt', ext: 'txt' },
      ],
      teams: [{ id: 'team-keep', name: 'Keepers' }],
      projOrder: ['p-old', 'p-keep'],
      logo: 'lg-old',
      members: [],
      activity: [],
      notifs: [],
      events: [],
      savedViews: [],
      recentSearches: [],
    },
  };
}

async function projectWorld() {
  await resetWorld();
  await db.run('update workspaces set doc = ? where id = ?', [JSON.stringify(richTargetDoc()), 'ws-target']);
  fs.writeFileSync(path.join(FILES_DIR, 'f-old2'), 'target old sub blob\n');
  fs.writeFileSync(path.join(FILES_DIR, 'f-keep'), 'target keep blob\n');
  sourceRun = await backup.runExport({ kind: 'project', id: 'p1' });
  assert.equal(sourceRun.ok, true, `source project export failed: ${sourceRun.error}`);
}

function projectOverwriteUnit(overrides = {}) {
  return overwriteUnit({ scope: { kind: 'project', id: 'p1' }, targetProjectId: 'p-old', ...overrides });
}

/* ---------- SC1: the project branch inherits the identical gate ---------- */

test('SEC-02 SC1 (project branch): a hostile manifest blob id refuses the project overwrite identically and the fragment sweeps its own swap tree', async () => {
  await projectWorld();
  const before = await targetRow();
  const crafted = await mintHostile(manifest => {
    assert.equal(manifest.files[0]?.path, 'files/f1', 'fixture: manifest.files[0] is the files/f1 row');
    manifest.files[0].id = '../../esc-probe'; // path stays the valid files/f1
  }, 'project-id-channel');
  try {
    const result = await projectOverwriteUnit({
      backupRun: { filename: crafted.filename, sha256: crafted.sha256, uploaded: 0 },
    });
    assert.equal(result.ok, false, 'the hostile id refuses the project overwrite identically');
    assert.equal(result.code, 'restoreBlobEntryRejected', `the keyed gate code surfaces: got ${result.code}`);
    assert.match(result.error, /badBlobId/, 'the refusal message carries the reason');
    assert.equal(fs.existsSync(path.join(BASE, 'esc-probe')), false, 'no file landed outside DATA_DIR');
    const after = await targetRow();
    assert.equal(after.doc, before.doc, 'the target doc is untouched');
    assert.equal(after.revision, before.revision, 'revision untouched');
    /* T-180-12 (project half): the fragment owns its swapDir and the
       unit's cleanup() cannot reach it (the unit-local swapDir is null
       on the project path) — the fragment's own sweepSwap() must have
       removed the tree before the refusal surfaced. */
    const swaps = fs.readdirSync(DATA_DIR).filter(n => n.startsWith('restore-swap-'));
    assert.deepEqual(swaps, [], 'no restore-swap-<runId>/ directory survives the refusal');
    noEscapes();
  } finally {
    cleanupMint(crafted);
  }
});

/* ---------- SC3: the staging symmetry pin (happy path) ---------- */

test('SEC-02 SC3: a legitimate workspace overwrite stages under swapDir/<prefix>/<id> at mid-tx (staging symmetry)', async () => {
  await resetWorld();
  /* The expected swapped count is derived from the archive ACTUALLY
     minted, never a hard-coded 2. */
  const mintedManifest = JSON.parse(execFileSync('tar', ['xzOf', path.join(BACKUPS_DIR, sourceRun.filename), 'manifest.json'], { encoding: 'utf8' }));
  const expectedSwapped = mintedManifest.files.length;
  assert.ok(expectedSwapped > 0, 'fixture: the minted archive carries blob rows');

  let midTxStaging = null;
  const result = await overwriteUnit({
    _hooks: {
      midTx: async () => {
        const swapRoot = path.join(DATA_DIR, 'restore-swap-ovw-test-run-1');
        midTxStaging = {
          file: fs.existsSync(path.join(swapRoot, 'files', 'f1')),
          logo: fs.existsSync(path.join(swapRoot, 'logos', 'lg1')),
        };
      },
    },
  });
  assert.equal(result.ok, true, `overwrite failed: ${result.error}`);
  assert.deepEqual(
    midTxStaging,
    { file: true, logo: true },
    'at mid-tx the file row is staged under swapDir/files/f1 AND the logo row under swapDir/logos/lg1 — staging took swapDir/<prefix>/<id>, never swapDir/files/<id> for a logo row',
  );
  assert.equal(fs.readFileSync(path.join(FILES_DIR, 'f1'), 'utf8'), 'source new blob\n', 'the file blob landed in FILES_DIR');
  assert.equal(fs.readFileSync(path.join(LOGOS_DIR, 'lg1'), 'utf8'), 'source new logo', 'the logo blob landed in LOGOS_DIR');
  assert.equal(result.summary.files.swapped, expectedSwapped, `the swapped count matches the minted manifest (${expectedSwapped})`);
  const swaps = fs.readdirSync(DATA_DIR).filter(n => n.startsWith('restore-swap-'));
  assert.deepEqual(swaps, [], 'the success path sweeps the swap tree');
});

/* ---------- SC4 (static): project twins + the verifier/DR guards ---------- */

const sliceBetween = (text, startTok, endTok, what) => {
  const a = text.indexOf(startTok);
  assert.ok(a !== -1, `${what}: the start boundary token exists — a missing token must fail the case, never pass vacuously`);
  const b = endTok === null ? text.length : text.indexOf(endTok, a);
  assert.ok(b !== -1, `${what}: the end boundary token exists — a missing token must fail the case, never pass vacuously`);
  return text.slice(a, b);
};

test('SEC-02 SC4 (static): the project branch inherits the identical gate and sweeps on refusal; the verifier and DR unit never call it', () => {
  const engine = engineSrc();
  const norm = s => s.replace(/\s+/g, ' ');

  /* Project-branch twins: one branch gated while the other silently
     keeps String(row.id) would leave the sneak channel open. */
  const frag = sliceBetween(
    engine,
    'async function overwriteProjectFragment(',
    'export async function restoreOverwriteUnit(',
    'overwriteProjectFragment slice',
  );
  assert.match(norm(frag), /src: path\.join\(stagingDir, shape\.prefix, shape\.id\)/, 'the project copy SOURCE is built from the validated prefix+id');
  assert.match(norm(frag), /stage: path\.join\(swapDir, shape\.prefix, shape\.id\)/, 'the project staging path is built from the validated prefix+id');
  assert.ok(
    norm(frag).includes('catch (err) { sweepSwap(); throw err; }'),
    "the fragment's plan build is wrapped in a try whose catch sweeps the fragment's OWN swapDir and rethrows — the unit's cleanup() cannot reach that tree (it is null on the project path), so dropping the sweep leaves an empty restore-swap-<runId>/ on every project refusal",
  );

  /* Exactly one validator entry path: one definition plus exactly the
     three scoped call sites — the workspace and project overwrite
     branches call blobRowShape directly, and the 4th textual occurrence
     is the import-as-new blob plan's direct call. (The DR repair join
     routes through a local alias of the validator whose assignment line
     carries no call, so the textual pin stays exact.) A 5th line would
     be an unscoped gate. */
  const calls = (engine.match(/blobRowShape\(/g) ?? []).length;
  assert.equal(calls, 4, `blobRowShape appears exactly 4 times (definition + workspace + project + import-as-new call sites): got ${calls}`);

  /* DR unit: instance manifests legitimately carry DATA_DIR-relative
     ids (files/f-old, projects.db) — a call there would refuse every
     instance DR restore for zero security gain. */
  const dr = sliceBetween(engine, 'export async function restoreInstanceUnit(', null, 'restoreInstanceUnit slice');
  assert.ok(!dr.includes('blobRowShape'), 'the DR unit never consults the scoped blob gate');

  /* streamVerifyArchive twin: the whole-file count cannot see a call
     site MOVED into the verifier (it stays 3), yet a validator call
     there would refuse every upload and preview. This slice assertion
     is the only thing that closes the move-one-call-site drift. */
  const stream = sliceBetween(engine, 'export async function streamVerifyArchive(', 'export function restoreStagingDir(', 'streamVerifyArchive slice');
  assert.ok(!stream.includes('blobRowShape'), 'the upload/preview verifier never consults the scoped blob gate');
});

/* =====================================================================
   Phase 180 plan 01 Task 3 — the DR path parity guard.
   ===================================================================== */

test('SEC-02 SC3: the DR instance path carries DATA_DIR-relative ids by construction and the gate never sees them', () => {
  const engine = engineSrc();
  const norm = s => s.replace(/\s+/g, ' ');
  /* restoreInstanceUnit is the file's LAST export — slice from its
     exported declaration to end of file (no guessed boundary token). */
  const drStart = engine.indexOf('export async function restoreInstanceUnit(');
  assert.ok(drStart !== -1, 'the DR unit declaration exists — a missing token must fail the case, never pass vacuously');
  const dr = engine.slice(drStart);

  /* (a) the path-keyed contract that makes instance manifests work:
     manifestFileByPath is keyed on f.path and the lookup key is built
     from the prefix + id (NOT from a shape gate — instance ids are
     DATA_DIR-relative by construction). */
  assert.match(
    norm(dr),
    /manifestFileByPath = new Map\(\(manifest\.files \?\? \[\]\)\.filter\(f => !isFlaggedRow\(f\)\)\.map\(f => \[f\.path, f\]\)\)/,
    'the DR unit keys its blob lookup on the manifest row PATH — the contract instance archives legitimately rely on',
  );
  assert.match(
    norm(dr),
    /manifestFileByPath\.get\(`\$\{logo \? 'logos' : 'files'\}\/\$\{id\}`\)/,
    'the DR lookup key is built from the prefix + id — path-keyed, never gated',
  );

  /* (b) none of the three identifiers this plan introduces appears
     inside the DR body — a call there would refuse every instance DR
     restore (instance manifests carry files/f-old, projects.db). */
  for (const ident of ['blobRowShape', 'restoreBlobEntryRejected', 'restoreBlobFlagMismatch']) {
    assert.ok(!dr.includes(ident), `the DR unit body never mentions ${ident} — the scoped gate cannot reach instance manifests`);
  }

  /* (c) the flag-mismatch code has exactly one occurrence in the file —
     the single throw inside the validator, no other consumer. */
  const mismatchCount = (engine.match(/restoreBlobFlagMismatch/g) ?? []).length;
  assert.equal(mismatchCount, 1, `restoreBlobFlagMismatch appears exactly once (the validator's single throw): got ${mismatchCount}`);
});

/* =====================================================================
   Phase 183 plan 01 — the F1 / MED-01 residuals from the 180 security
   review.

    F1: restoreImportAsNew's blob-plan src trusted raw row.path — the
    overwrite-branch gate (SEC-02) never covered the import-as-new
    builder. The case follows the mintFlaggedHostile construct: the
    hostile row is flagged (missingBlob), so extraction's completeness
    loop exempts it and — pre-fix — the blob plan's isFlaggedRow filter
    silently skipped it (ok:true, no refusal at all). Post-fix the shape
    gate runs BEFORE the flag filter (D-01) and refuses keyed. The
    hostile path targets the VICTIM sentinel four levels above the
    staging run dir (BASE) — the copy would read outside DATA_DIR were
    the row ever planned.
    MED-01: repairFromSnapshot joins snapshot ids/paths through raw
    manifest strings; the fix makes the flat-shape contract structural.
   ===================================================================== */

test('F1 (import-as-new): a manifest traversal row refuses keyed and reads nothing outside staging', async () => {
  await resetWorld();
  const beforeFiles = fs.readdirSync(FILES_DIR).sort();
  const beforeLogos = fs.readdirSync(LOGOS_DIR).sort();
  const crafted = await mintHostile(
    manifest => {
      assert.equal(manifest.files[0]?.path, 'files/f1', 'fixture: manifest.files[0] is the files/f1 row');
      assert.equal(manifest.files[0].id, 'f1', 'fixture: the hostile row keeps its flat id so planRemap references it');
      manifest.files[0].path = '../../../../victim.txt'; // from the staging run dir this resolves to BASE/victim.txt — outside DATA_DIR
      manifest.files[0].missingBlob = true; // flag exempts the row from extraction completeness (the F1 reachability window)
    },
    'import-f1-path',
    { dropBlobEntries: ['files/f1'] },
  );
  try {
    const result = await restore.restoreImportAsNew({
      runId: 'imp-f1-run-1',
      scope: { kind: 'workspace' },
      operatorId: OP.id,
      archivePath: crafted.archivePath,
      expectedSha256: crafted.sha256,
    });
    assert.equal(result.ok, false, 'the hostile import-as-new archive refuses — pre-fix the flagged row was silently skipped and the run completed ok:true');
    assert.equal(result.code, 'restoreBlobEntryRejected', `the keyed gate code surfaces: got ${result.code}`);
    assert.match(result.error, /badBlobPath/, 'the refusal is the shape gate (badBlobPath), not the entry gate');
    /* Nothing outside DATA_DIR was ever read or written: the sentinel
       the hostile path aims at is byte-identical, no copy of its bytes
       landed in the blob dirs, and no file appeared outside DATA_DIR. */
    assert.equal(fs.existsSync(VICTIM), true, 'the sentinel still exists');
    assert.equal(sha256Hex(VICTIM), VICTIM_SHA, 'the sentinel survives byte-identical — nothing read it into DATA_DIR');
    for (const dir of [FILES_DIR, LOGOS_DIR]) {
      for (const n of fs.readdirSync(dir)) {
        assert.notEqual(fs.readFileSync(path.join(dir, n), 'utf8'), VICTIM_BYTES, `no copy of the sentinel landed under ${dir}`);
      }
    }
    blobDirsUnchanged(beforeFiles, beforeLogos);
    noEscapes();
    /* The refusal precedes every DB write: no restored workspace was
       created (pre-fix the run completed and minted "<name>-restored"). */
    const restored = await db.get("select count(*) as c from workspaces where name like '%-restored%'", []);
    assert.equal(restored.c, 0, 'no import-as-new workspace was created by the refused run');
    /* D-89-32: the refusal sweeps its staging tree. */
    const staging = fs.readdirSync(restore.restoreStagingDir()).filter(n => n === 'restore-imp-f1-run-1');
    assert.deepEqual(staging, [], 'the refused run leaves no staging tree behind');
  } finally {
    cleanupMint(crafted);
  }
});

test('MED-01 (repair): snapshot id/path joins resolve only through the flat-shape contract', () => {
  const engine = engineSrc();
  const frag = sliceBetween(engine, 'async function repairFromSnapshot(', 'rmStaging(repairDir)', 'repairFromSnapshot slice');
  assert.ok(frag.includes('blobRowShape'), 'the repair joins resolve through the blob shape validator (via its repair-local alias)');
  assert.ok(!frag.includes('String(f.id)'), 'no raw String(f.id) manifest join survives in the repair path — even a self-produced snapshot is validated');
  assert.ok(!frag.includes('snapEntry.path'), 'no raw snapEntry.path copy source survives in the repair path');
  assert.match(
    frag.replace(/\s+/g, ' '),
    /path\.join\(repairDir, shape\.prefix, shape\.id\)/,
    'the repair copy source is rebuilt from the validated prefix+id, never the raw manifest path',
  );
  /* WR-01 (183-01): the flag filter must come AFTER the validator (D-01),
     matching the import-as-new blob-plan gate — a flagged row carrying a
     hostile shape must throw the keyed refusal, never be silently
     skipped out of snapShapes. The map-then-filter ordering is asserted
     structurally: blobShape(f) runs over EVERY row, and isFlaggedRow
     only ever excludes rows that have already passed the validator. */
  assert.match(
    frag.replace(/\s+/g, ' '),
    /const snapShapes = rows\.map\(f => blobShape\(f\)\)\.filter\(\(f, i\) => !isFlaggedRow\(rows\[i\]\)\)/,
    'the repair path validates every manifest row through the shape gate BEFORE the flag filter — a flagged hostile-shape row throws the keyed refusal instead of being silently skipped',
  );
  assert.ok(
    frag.indexOf('blobShape(f)') < frag.indexOf('isFlaggedRow('),
    'the validator consult precedes the first flag check in the repair slice (D-01 ordering)',
  );
});
