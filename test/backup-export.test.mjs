/* Phase 86 (86-01, BKBCK-01) — backup export pipeline pins.
   Golden ustar round-trip through the host `tar` tool (success criterion 1:
   "inspectable with tar tzf"), scope containment (D-01/D-06), missing-blob
   tolerance (D-04), manifest self-verification fail-closed (D-15), and the
   boot-time staging sweep (D-13).

   Fixture: temp DATA_DIR + in-process db-adapter on a SQLite snapshot —
   mirrors test/db-adapter.test.mjs's connectDb/runSchema precedent. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';

/* DATA_DIR must be set BEFORE export/backup.js is imported (it derives its
   paths from the env at call time via dataDirs(), but keep it deterministic
   for the whole module graph anyway). */
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-studio-backup-'));
process.env.DATA_DIR = DATA_DIR;
const FILES_DIR = path.join(DATA_DIR, 'files');
const LOGOS_DIR = path.join(DATA_DIR, 'logos');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

const db = await import('../db-adapter.mjs');
const backup = await import('../export/backup.js');

const NOW = 1700000000000;

async function freshDb() {
  await db.close();
  await db.connectDb({ dbPath: path.join(DATA_DIR, 'projects.db') });
  await db.runSchema(db.SQLITE_SCHEMA);
}

function wsDoc(files, logo = null) {
  return JSON.stringify({ data: { files, ...(logo ? { logo } : {}) } });
}

async function seedWorkspace(id, files, logo = null) {
  await db.run('insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?,?,?,?,?,?,?,?,?)', [
    id,
    id,
    `WS ${id}`,
    '#123456',
    wsDoc(files, logo),
    1,
    NOW,
    NOW,
    0,
  ]);
}

before(async () => {
  await freshDb();
  fs.mkdirSync(FILES_DIR, { recursive: true });
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  fs.writeFileSync(path.join(FILES_DIR, 'f1'), 'project one blob\n');
  fs.writeFileSync(path.join(FILES_DIR, 'f2'), 'project two blob\n');
  fs.writeFileSync(path.join(FILES_DIR, 'f3'), 'workspace two blob\n');
  fs.writeFileSync(path.join(LOGOS_DIR, 'lg1'), 'logo-one-bytes');
  fs.writeFileSync(path.join(LOGOS_DIR, 'lg2'), 'logo-two-bytes');
  await seedWorkspace(
    'ws1',
    [
      { id: 'f1', project: 'p1', name: 'a.txt', ext: 'txt' },
      { id: 'f2', project: 'p2', name: 'b.txt', ext: 'txt' },
    ],
    'lg1',
  );
  await seedWorkspace('ws2', [{ id: 'f3', project: 'p9', name: 'c.txt', ext: 'txt' }], 'lg2');
  /* F1 regression fixture: two tenants with rows in every scoped DATA table. */
  await db.run('insert into users (id, email, name, password_hash, member_id, created_at) values (?,?,?,?,?,?)', [
    'u1',
    'u1@test.local',
    'User 1',
    'x',
    'm1',
    NOW,
  ]);
  await db.run('insert into users (id, email, name, password_hash, member_id, created_at) values (?,?,?,?,?,?)', [
    'u2',
    'u2@test.local',
    'User 2',
    'x',
    'm2',
    NOW,
  ]);
  await db.run('insert into memberships (workspace_id, user_id, role, member_id, provenance) values (?,?,?,?,?)', ['ws1', 'u1', 'owner', 'm1', null]);
  await db.run('insert into memberships (workspace_id, user_id, role, member_id, provenance) values (?,?,?,?,?)', ['ws2', 'u2', 'owner', 'm2', null]);
  await db.run('insert into team_members (workspace_id, team_id, member_id, user_id, provenance) values (?,?,?,?,?)', ['ws1', 't1', 'm1', 'u1', null]);
  await db.run('insert into team_members (workspace_id, team_id, member_id, user_id, provenance) values (?,?,?,?,?)', ['ws2', 't2', 'm2', 'u2', null]);
  await db.run('insert into invites (token_hash, email, role, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,?,?,?)', [
    'hash_ws1',
    'invitee-ws1@test.local',
    'member',
    'ws1',
    'u1',
    NOW,
    NOW + 100000,
  ]);
  await db.run('insert into invites (token_hash, email, role, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,?,?,?)', [
    'hash_ws2',
    'invitee-ws2@test.local',
    'member',
    'ws2',
    'u2',
    NOW,
    NOW + 100000,
  ]);
});

after(async () => {
  await db.close();
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
});

/* ---- helpers ---- */
function listArchive(tarPath) {
  return execFileSync('tar', ['tzf', tarPath], { encoding: 'utf8' }).split('\n').filter(Boolean);
}
function extractArchive(tarPath, into) {
  fs.mkdirSync(into, { recursive: true });
  execFileSync('tar', ['xzf', tarPath, '-C', into]);
}
function sha256Hex(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}
function archivePath(run) {
  // D-14: use the run's own filename — name-sorting is not timestamp order
  return path.join(BACKUPS_DIR, run.filename);
}

/* ---- Task 1: golden ustar round-trip (manifest entry 0, tar-inspectable) ---- */
test('project-scope export round-trips through host tar with manifest.json as entry 0', () => {
  // runExport is async — drive it through an IIFE so the test body stays sync-assertive
  return (async () => {
    const run = await backup.runExport({ kind: 'project', id: 'p1' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    assert.equal(backup.getRunState().stage, 'done');

    const tarPath = archivePath(run);
    assert.ok(fs.existsSync(tarPath), 'archive landed in DATA_DIR/backups');

    // success criterion 1: tar tzf lists, manifest.json FIRST
    const entries = listArchive(tarPath);
    assert.equal(entries[0], 'manifest.json');
    assert.ok(entries.includes('workspaces.ndjson'), 'table entries present');
    /* SEC-01 (Phase 179): closes the dump-then-filter hole - the tar's
       .ndjson set must equal the four data-table names, so a stray
       operational NDJSON left in staging and tarred anyway fails here even
       when the manifest looked right. */
    assert.deepEqual(
      entries.filter(e => e.endsWith('.ndjson')).sort(),
      ['invites.ndjson', 'memberships.ndjson', 'team_members.ndjson', 'workspaces.ndjson'],
      'the tar itself carries only the four data tables - the dump loop is scoped, not the manifest filtered after the fact',
    );

    // tar xzf extracts
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract');
    extractArchive(tarPath, into);
    const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
    assert.equal(manifest.formatVersion, 1);
    assert.deepEqual(manifest.scope, { kind: 'project', id: 'p1' });
    /* SEC-01 (Phase 179): INTENTIONAL CONTRACT UPDATE - the old pin asserted
       22 tables on a PROJECT scope because runExport was scope-blind; the
       writer now honors the tier boundary, so a scoped archive declares
       exactly the four data-classified tables. Not test damage. */
    assert.equal(manifest.tables.length, 4, 'SEC-01 tier boundary: a scoped archive declares exactly the four data tables');
    assert.ok(
      manifest.tables.every(t => t.classification === 'data'),
      'SEC-01 tier boundary: every declared table is data-classified',
    );
    assert.ok(manifest.tables.every(t => t.sha256 && t.rows >= 0 && (t.classification === 'data' || t.classification === 'operational')));
    assert.equal(manifest.tables.find(t => t.name === 'workspaces').classification, 'data');

    // scope containment: only p1's file
    const ids = manifest.files.map(f => f.id);
    assert.ok(ids.includes('f1'), 'own project file collected');
    assert.ok(!ids.includes('f2') && !ids.includes('f3'), 'no cross-scope bleed');
    fs.rmSync(into, { recursive: true, force: true });

    // whole-archive sha256 sidecar matches the final bytes (canonical statement)
    assert.equal(sha256Hex(tarPath), run.sha256);
    assert.equal(fs.readFileSync(`${tarPath}.sha256`, 'utf8').split(' ')[0], run.sha256);

    // D-15: staging cleaned
    // D-15: staging cleaned — no run dirs left under the staging root
    assert.equal(fs.readdirSync(path.join(backup.backupsRoot(), '.backup-staging')).filter(d => d.startsWith('backup-')).length, 0);
  })();
});

/* ---- F1 (run-2 audit): scoped archive DATA tables carry only the scope's
   own rows — no foreign-tenant workspaces/memberships/team_members/invites. */
test('F1: workspace and project scope archives exclude foreign-tenant data-table rows', () => {
  return (async () => {
    for (const scope of [
      { kind: 'workspace', id: 'ws1' },
      { kind: 'project', id: 'p1' },
    ]) {
      const run = await backup.runExport(scope);
      assert.equal(run.ok, true, `runExport(${scope.kind}) failed: ${run.error}`);
      const into = path.join(DATA_DIR, '..', `projects-studio-backup-extract-f1-${crypto.randomUUID()}`);
      extractArchive(archivePath(run), into);
      try {
        const readNdjson = name =>
          fs
            .readFileSync(path.join(into, `${name}.ndjson`), 'utf8')
            .split('\n')
            .filter(Boolean)
            .map(l => JSON.parse(l));
        const wss = readNdjson('workspaces');
        assert.deepEqual(
          wss.map(r => r.id),
          ['ws1'],
          `${scope.kind}: only own workspace row`,
        );
        const mems = readNdjson('memberships');
        assert.ok(
          mems.every(r => r.workspace_id === 'ws1'),
          `${scope.kind}: memberships scoped to ws1`,
        );
        assert.ok(mems.some(r => r.user_id === 'u1'));
        const tms = readNdjson('team_members');
        assert.ok(
          tms.every(r => r.workspace_id === 'ws1'),
          `${scope.kind}: team_members scoped to ws1`,
        );
        const invs = readNdjson('invites');
        assert.ok(
          invs.every(r => r.workspace_id === 'ws1'),
          `${scope.kind}: invites scoped to ws1`,
        );
        assert.ok(
          invs.every(r => r.email !== 'invitee-ws2@test.local'),
          `${scope.kind}: no foreign invitee email`,
        );
      } finally {
        fs.rmSync(into, { recursive: true, force: true });
      }
    }
  })();
});

/* ---- Task 2: scope containment (D-01) ---- */
test('workspace scope collects member-project files + logo, not other workspaces', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'workspace', id: 'ws1' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-ws');
    extractArchive(archivePath(run), into);
    const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
    const ids = manifest.files.map(f => f.id);
    assert.deepEqual(ids.sort(), ['f1', 'f2', 'lg1']);
    const entries = listArchive(archivePath(run));
    assert.ok(entries.includes('files/f1') && entries.includes('files/f2'));
    assert.ok(!entries.includes('files/f3'));
    assert.ok(entries.includes('logos/lg1') && !entries.includes('logos/lg2'));
    assert.ok(manifest.files.find(f => f.id === 'lg1')?.logo === true);
    assert.ok(manifest.files.find(f => f.id === 'lg2') === undefined);
    fs.rmSync(into, { recursive: true, force: true });
  })();
});

/* ---- SEC-01 (Phase 179): the writer honors the tier boundary the download
   route draws (server.js:13037). IN-02 (phase 179) honesty: the names below
   are a TEST-side expectation SAMPLE of the credential/secret-bearing
   family - NOT the exhaustive set (oidc_identities, security_log,
   audit_log, email_outbox and the rest of the operational family also
   carry identity/PII/secret material; they are excluded from scoped
   archives by the classification assertions above, never by this list) -
   and never a writer-side classification (export/restore.js:83-85: the
   frozen TABLES set is the single allow-list source of truth). ---- */
const SENSITIVE_TABLES = ['users', 'totp_factors', 'recovery_codes', 'api_keys', 'webhook_hooks', 'sessions', 'login_challenges', 'instance_roles'];

test('SEC-01: a workspace-scope archive carries data-classification tables only (tier boundary)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'workspace', id: 'ws1' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    /* extraction lands in a SIBLING of DATA_DIR, never inside it - the
       instance walk must not pick up extraction debris. IN-07 (phase 179):
       the dir name is UNIQUE per run (randomUUID) so a crashed predecessor
       or a parallel suite shard can never collide with — or silently
       REUSE — a stale extraction. */
    const into = path.join(DATA_DIR, '..', `projects-studio-backup-extract-sec01-${crypto.randomUUID()}`);
    extractArchive(archivePath(run), into);
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      assert.ok(
        manifest.tables.every(t => t.classification === 'data'),
        'no operational table ships below the instance tier',
      );
      assert.deepEqual(
        manifest.tables.map(t => t.name).sort(),
        ['invites', 'memberships', 'team_members', 'workspaces'],
        'a scoped archive declares exactly the four data-classified tables',
      );
      for (const name of SENSITIVE_TABLES) {
        assert.ok(!manifest.tables.some(t => t.name === name), `${name} absent from the manifest - a scoped archive must not carry a credential table`);
        assert.ok(
          !listArchive(archivePath(run)).includes(`${name}.ndjson`),
          `${name}.ndjson absent from the tar - the dump loop itself is scoped, not just the manifest`,
        );
      }
    } finally {
      fs.rmSync(into, { recursive: true, force: true });
    }
  })();
});

test('instance scope walks DATA_DIR (files + logos)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'instance' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const entries = listArchive(archivePath(run));
    assert.ok(entries.includes('files/f1') && entries.includes('files/f3'));
    assert.ok(entries.includes('logos/lg1') && entries.includes('logos/lg2'));
    assert.ok(entries.includes('manifest.json'));
    // D-01 exclusions: staging home and the backups destination never enter the archive
    assert.ok(!entries.some(e => e.startsWith('tmp/')), 'tmp/ excluded');
    assert.ok(!entries.some(e => e.startsWith('backups/')), 'backups/ excluded');
  })();
});

test('instance scope excludes live SQLite engine files and keeps the WAL locks intact', () => {
  /* Root cause of the D89-01 flake (restore-instance.test.mjs + parallel
     repro): collectInstanceFiles() used to fs.copyFileSync() the live
     projects.db / -wal / -shm from the server process. close(2) on ANY fd
     for an inode drops every POSIX fcntl lock the process holds on that
     inode, so the copy silently released SQLite's WAL locks (incl. the DMS
     deadman-switch byte). A second process then read F_UNLCK on the -shm:
     its first attach ftruncate()'d the shared memory to 3 bytes (SIGBUS in
     the server's still-valid mapping) and its close unlinked WAL+SHM out
     from under the live server connection. */
  return (async () => {
    const dbFiles = ['projects.db', 'projects.db-wal', 'projects.db-shm'];
    for (const f of dbFiles) assert.ok(fs.existsSync(path.join(DATA_DIR, f)), `${f} exists before the export`);

    const run = await backup.runExport({ kind: 'instance' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const tarPath = archivePath(run);
    const entries = listArchive(tarPath);
    for (const f of dbFiles) {
      assert.ok(!entries.includes(f), `${f} must never be copied into an instance archive by the server process`);
    }
    const manifest = JSON.parse(execFileSync('tar', ['xOzf', tarPath, 'manifest.json'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
    for (const f of dbFiles) {
      assert.ok(!manifest.files.some(x => x.path === f), `${f} absent from manifest.files (no live engine file staged or hashed)`);
    }

    /* Behavioural proof: a second OS process opening, reading and closing
       the database must see the server's DMS lock. With the lock-stealing
       walk it saw F_UNLCK and removed projects.db-wal + projects.db-shm on
       close (the child asserts their survival after b.close()). */
    const childScript = `import fs from 'node:fs'; import { DatabaseSync } from 'node:sqlite'; const p = ${JSON.stringify(path.join(DATA_DIR, 'projects.db'))}; const b = new DatabaseSync(p); b.exec('pragma busy_timeout = 5000'); const n = b.prepare('select count(*) as n from workspaces').get().n; b.close(); if (!fs.existsSync(p + '-wal') || !fs.existsSync(p + '-shm')) { console.error('WAL/SHM removed by the closing reader (locks were lost)'); process.exit(3); } console.log('rows=' + n);`;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', childScript], { encoding: 'utf8' });
    assert.match(out, /rows=[1-9]/, `child connection read the instance data: ${out}`);
    assert.ok(fs.existsSync(path.join(DATA_DIR, 'projects.db-wal')), 'projects.db-wal survives the external reader close');
    assert.ok(fs.existsSync(path.join(DATA_DIR, 'projects.db-shm')), 'projects.db-shm survives the external reader close');
    const row = await db.get('select count(*) as n from workspaces');
    assert.ok(row.n >= 1, 'the in-process connection still reads after the external reader cycle');
  })();
});

/* SEC-01 (Phase 179): the DR branch is pinned verbatim - a new named sibling,
   never merged into the case above. */
test('SEC-01: an instance-scope archive still carries the full 22-table set (DR capability unchanged)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'instance' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    /* IN-07 (phase 179): unique-per-run extraction dir (see the SEC-01
       workspace case above) — never reuse a stale sibling. */
    const into = path.join(DATA_DIR, '..', `projects-studio-backup-extract-sec01-inst-${crypto.randomUUID()}`);
    extractArchive(archivePath(run), into);
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      /* order-sensitive comparison on purpose: a re-sort or a re-derivation
         on the instance branch fails here - the frozen TABLES order IS the
         DR contract */
      assert.deepEqual(
        manifest.tables.map(t => ({ name: t.name, classification: t.classification })),
        backup.TABLES.map(t => ({ name: t.name, classification: t.classification })),
        'instance scope is the TABLES array verbatim - order included; the DR path stays byte-for-byte unchanged in capability',
      );
      assert.equal(manifest.tables.length, 22, 'the instance archive keeps the full 22-table set');
      for (const name of SENSITIVE_TABLES) {
        assert.ok(
          manifest.tables.some(t => t.name === name),
          `${name} present in the instance manifest - the credential payload belongs to the Super Admin tier only`,
        );
      }
    } finally {
      fs.rmSync(into, { recursive: true, force: true });
    }
  })();
});

/* ---- CR-01: a DATA_DIR-root entry with a reserved tar name is recorded
   and skipped — manifest.json stays tar entry 0, never duplicated ---- */
test('instance export refuses reserved root entry names (skip + flag, no colliding tar entry)', () => {
  return (async () => {
    const reservedManifest = path.join(DATA_DIR, 'manifest.json');
    const reservedTable = path.join(DATA_DIR, 'audit_log.ndjson');
    fs.writeFileSync(reservedManifest, 'operator residue — must not collide\n');
    fs.writeFileSync(reservedTable, 'operator residue — must not collide\n');
    try {
      const run = await backup.runExport({ kind: 'instance' });
      assert.equal(run.ok, true, 'reserved-name residue does not fail the run — skip + flag');
      const entries = listArchive(archivePath(run));
      assert.equal(entries.filter(e => e === 'manifest.json').length, 1, 'exactly ONE manifest.json tar entry');
      assert.equal(entries[0], 'manifest.json', 'manifest.json stays entry 0');
      assert.equal(entries.filter(e => e === 'audit_log.ndjson').length, 1, 'no duplicate table-name entry');
      const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-reserved');
      extractArchive(archivePath(run), into);
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      assert.equal(manifest.files.find(f => f.path === 'manifest.json')?.nameReserved, true);
      assert.equal(manifest.files.find(f => f.path === 'audit_log.ndjson')?.nameReserved, true);
      assert.ok(!manifest.files.find(f => f.path === 'manifest.json')?.sha256, 'reserved entry carries no hash');
      fs.rmSync(into, { recursive: true, force: true });
    } finally {
      fs.rmSync(reservedManifest, { force: true });
      fs.rmSync(reservedTable, { force: true });
    }
  })();
});

/* ---- WR-01: instance-scope symlinks are never followed and never silently
   dropped — escapes flagged pathEscaped, in-tree flagged symlinkSkipped ---- */
test('instance scope flags symlink entries instead of silently skipping them', () => {
  return (async () => {
    const secret = path.join(os.tmpdir(), 'projects-studio-backup-instance-secret.txt');
    fs.writeFileSync(secret, 'INSTANCE TOP SECRET\n');
    const outLink = path.join(DATA_DIR, 'escape-link');
    const inLink = path.join(DATA_DIR, 'inside-link');
    fs.writeFileSync(path.join(DATA_DIR, 'inside-target.txt'), 'in-tree\n');
    fs.symlinkSync(secret, outLink);
    fs.symlinkSync(path.join(DATA_DIR, 'inside-target.txt'), inLink);
    try {
      const run = await backup.runExport({ kind: 'instance' });
      assert.equal(run.ok, true, 'symlinks do not fail the run — record + flag');
      const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-symlink');
      extractArchive(archivePath(run), into);
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      const escaped = manifest.files.find(f => f.path === 'escape-link');
      const inside = manifest.files.find(f => f.path === 'inside-link');
      assert.ok(escaped, 'escape symlink is recorded in the manifest');
      assert.equal(escaped.pathEscaped, true);
      assert.ok(!escaped.sha256, 'escape symlink carries no hash — never collected');
      assert.ok(inside, 'in-tree symlink is recorded too (no silent omission)');
      assert.equal(inside.symlinkSkipped, true);
      const entries = listArchive(archivePath(run));
      assert.ok(!entries.includes('escape-link'), 'escape symlink never enters the archive');
      assert.ok(!entries.includes('inside-link'), 'symlinks are never followed into the archive');
      assert.equal(fs.readFileSync(secret, 'utf8'), 'INSTANCE TOP SECRET\n', 'secret never read');
      fs.rmSync(into, { recursive: true, force: true });
    } finally {
      fs.rmSync(secret, { force: true });
      fs.rmSync(outLink, { force: true });
      fs.rmSync(inLink, { force: true });
      fs.rmSync(path.join(DATA_DIR, 'inside-target.txt'), { force: true });
    }
  })();
});

test('unknown scope kind fails the run closed', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'galaxy', id: 'x' });
    assert.equal(run.ok, false);
    assert.match(run.error, /unknown scope kind/);
    assert.equal(backup.getRunState().stage, 'failed');
    assert.equal(fs.readdirSync(path.join(backup.backupsRoot(), '.backup-staging')).filter(d => d.startsWith('backup-')).length, 0, 'D-15: staging removed');
  })();
});

/* ---- Task 2: symlink escape skipped + flagged, never followed (D-06/T-86-01) ---- */
test('symlink escape is flagged in the manifest and excluded from the archive', () => {
  return (async () => {
    const secret = path.join(os.tmpdir(), 'projects-studio-backup-secret.txt');
    fs.writeFileSync(secret, 'TOP SECRET\n');
    fs.symlinkSync(secret, path.join(FILES_DIR, 'escape'));
    await seedWorkspace('ws-esc', [{ id: 'escape', project: 'p-esc', name: 'e.txt', ext: 'txt' }]);
    const run = await backup.runExport({ kind: 'project', id: 'p-esc' });
    assert.equal(run.ok, true, 'escape does not fail the run — skip + flag');
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-esc');
    extractArchive(archivePath(run), into);
    const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
    const rec = manifest.files.find(f => f.id === 'escape');
    assert.ok(rec, 'escaped record is flagged in the manifest');
    assert.equal(rec.pathEscaped, true);
    assert.ok(!rec.sha256, 'escaped file carries no hash — never collected');
    const entries = listArchive(archivePath(run));
    assert.ok(!entries.includes('files/escape'), 'escape never enters the archive');
    fs.rmSync(into, { recursive: true, force: true });
    fs.rmSync(secret, { force: true });
    fs.rmSync(path.join(FILES_DIR, 'escape'), { force: true });
  })();
});

/* ---- Task 2: missing blob tolerated (D-04) ---- */
test('missing blob records a missingBlob flag and the run still succeeds', () => {
  return (async () => {
    await seedWorkspace('ws-miss', [{ id: 'gone', project: 'p-miss', name: 'g.txt', ext: 'txt' }]);
    const run = await backup.runExport({ kind: 'project', id: 'p-miss' });
    assert.equal(run.ok, true, 'missing blob does not fail the run');
    assert.equal(backup.getRunState().stage, 'done');
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-miss');
    extractArchive(archivePath(run), into);
    const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
    const rec = manifest.files.find(f => f.id === 'gone');
    assert.ok(rec?.missingBlob === true);
    assert.ok(!listArchive(archivePath(run)).includes('files/gone'));
    fs.rmSync(into, { recursive: true, force: true });
  })();
});

/* ---- Task 3 (90-03, D-90-23): the honest data-quality writer stamp ----
   The run-completion path counts the manifest's missingBlob entries and
   stamps backup_runs.missing_blob_count BEFORE the run is marked terminal —
   never in a catch path (D-89-15 posture). A clean export stamps 0. */
test('90-03: the writer stamps missing_blob_count — flagged count for a missing-blob run, 0 for a clean run', () => {
  return (async () => {
    /* Minimal writer seam (mirrors server.js's writeBackupRunRow start/
       complete rows) so the stamp's UPDATE has a row to land on — the test
       harness has no server to install the real one. */
    let capturedId = null;
    backup.setBackupRunWriter(async event => {
      if (event.kind === 'start') {
        capturedId = event.runId;
        await db.run('insert into backup_runs (id, task_id, scope, trigger, status, started_at, created_at) values (?,?,?,?,?,?,?)', [
          event.runId,
          null,
          JSON.stringify({ kind: event.scope?.kind ?? 'project' }),
          'manual',
          'running',
          event.startedAt,
          NOW,
        ]);
      } else if (event.kind === 'complete') {
        await db.run("update backup_runs set status = 'succeeded', filename = ? where id = ?", [event.filename, event.runId]);
      }
    });
    try {
      /* Missing-blob run: ws-miss/p-miss (seeded above) references 'gone',
         absent from FILES_DIR → exactly one flagged manifest entry. */
      const missRun = await backup.runExport({ kind: 'project', id: 'p-miss' });
      assert.equal(missRun.ok, true);
      const missRow = await db.get('select missing_blob_count from backup_runs where id = ?', [capturedId]);
      assert.equal(missRow?.missing_blob_count, 1, 'the flagged count rides the run row before the terminal write');
      assert.equal(missRun.ok === true && backup.getRunState().stage, 'done', 'the run completed — the stamp is not a terminal-state substitute');

      /* Clean run: ws1/p1 — both files present, zero flagged entries. */
      const cleanRun = await backup.runExport({ kind: 'project', id: 'p1' });
      assert.equal(cleanRun.ok, true);
      const cleanRow = await db.get('select missing_blob_count from backup_runs where id = ?', [capturedId]);
      assert.equal(cleanRow?.missing_blob_count, 0, 'a clean export stamps 0 — the client renders no badge on 0');
    } finally {
      backup.setBackupRunWriter(null); // restore the seam for the other suites
      await db.run('delete from backup_runs');
    }
  })();
});

/* ---- Task 2: self-verification fail-closed (D-15/T-86-03) ---- */
test('manifest self-verification mismatch fails closed on a corrupted staged byte', () => {
  return (async () => {
    const stagingDir = path.join(backup.backupsRoot(), '.backup-staging', 'backup-verify-pin');
    fs.mkdirSync(stagingDir, { recursive: true });
    fs.writeFileSync(path.join(stagingDir, 'workspaces.ndjson'), '{"id":"ws1"}\n');
    const manifest = {
      formatVersion: 1,
      scope: { kind: 'project', id: 'p1' },
      tables: [
        { name: 'workspaces', classification: 'data', path: 'workspaces.ndjson', rows: 1, sha256: sha256Hex(path.join(stagingDir, 'workspaces.ndjson')) },
      ],
      files: [],
    };
    await backup.verifyStagedBackup(stagingDir, manifest); // honest bytes pass
    fs.appendFileSync(path.join(stagingDir, 'workspaces.ndjson'), 'tampered\n');
    await assert.rejects(() => backup.verifyStagedBackup(stagingDir, manifest), /MISMATCH/, 'corrupted staged byte must throw — never repair-and-pass');
    fs.rmSync(stagingDir, { recursive: true, force: true });
  })();
});

/* ---- Task 2: boot sweep clears staging orphans (D-13) ----
   Amended staging contract (BACKUPS_DIR): orphans live in
   BACKUPS_DIR/.backup-staging/; the sweep ALSO still collects legacy
   DATA_DIR/tmp/backup-* debris from pre-amendment runs. ---- */
test('sweepStaleBackupStaging removes staging orphans (current + legacy homes)', () => {
  const stagingRoot = path.join(backup.backupsRoot(), '.backup-staging');
  const orphan = path.join(stagingRoot, 'backup-orphan-crash');
  fs.mkdirSync(orphan, { recursive: true });
  fs.writeFileSync(path.join(orphan, 'snapshot.db'), 'junk');
  const legacy = path.join(TMP_DIR, 'backup-legacy-debris');
  fs.mkdirSync(legacy, { recursive: true });
  fs.writeFileSync(path.join(legacy, 'snapshot.db'), 'junk');
  const untouched = path.join(TMP_DIR, 'not-backup-prefix');
  fs.mkdirSync(untouched, { recursive: true });
  const removed = backup.sweepStaleBackupStaging();
  assert.ok(removed >= 2);
  assert.ok(!fs.existsSync(orphan), 'staging-root orphan removed');
  assert.ok(!fs.existsSync(legacy), 'legacy tmp/backup-* debris removed');
  assert.ok(fs.existsSync(untouched), 'non-backup tmp entries untouched');
  fs.rmSync(untouched, { recursive: true, force: true });
});

/* =====================================================================
   88-03: S3 upload stage in runExport — local-first lifecycle pins.
   In-process sink (the 88-01 idiom) + the injected S3 destination seam
   (server.js installs the real one; tests inject this one). ---- */
import http from 'node:http';
import { setBackupDestination, setBackupRunWriter } from '../export/backup.js';

const S3_XML = code => `<?xml version="1.0"?><Error><Code>${code}</Code><Message>msg</Message></Error>`;

/* Minimal object-store sink: PUT objects (+ sidecar), GET for the D-88-8
   stream-back verify, POST uploads/uploadId for multipart. failPuts makes
   every object PUT 503 (upload_failure case). */
function startS3Sink({ failPuts = false } = {}) {
  const state = { objects: new Map(), puts: [] };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://sink');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const key = decodeURIComponent(url.pathname.replace(/^\/projects-studio\/?/, ''));
      if (req.method === 'POST' && url.searchParams.has('uploads')) {
        return res.writeHead(200).end('<InitiateMultipartUploadResult><UploadId>u1</UploadId></InitiateMultipartUploadResult>');
      }
      if (req.method === 'POST' && url.searchParams.has('uploadId'))
        return res.writeHead(200).end('<CompleteMultipartUploadResult></CompleteMultipartUploadResult>');
      if (req.method === 'PUT' && url.searchParams.has('uploadId')) return res.writeHead(200, { etag: '"p"' }).end();
      if (req.method === 'PUT') {
        state.puts.push(key);
        if (failPuts) return res.writeHead(503, { 'content-type': 'application/xml' }).end(S3_XML('ServiceUnavailable'));
        state.objects.set(key, Buffer.concat(chunks));
        return res.writeHead(200).end();
      }
      if (req.method === 'GET') {
        const obj = state.objects.get(key);
        if (!obj) return res.writeHead(404).end(S3_XML('NoSuchKey'));
        return res.writeHead(200).end(obj);
      }
      res.writeHead(400).end();
    });
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port, state }));
  });
}

const sinkConfig = port => ({
  endpoint: `http://127.0.0.1:${port}`,
  bucket: 'projects-studio',
  accessKeyId: 't',
  secretAccessKey: 't',
  region: 'us-east-1',
  pathStyle: true,
});

/* Writer capture: records every emitted event in order. */
function captureWriter() {
  const events = [];
  setBackupRunWriter(async event => events.push(event));
  return events;
}

test('88-03: S3-enabled run — local publish FIRST, then uploading stage with parts progress, stream-back verify, succeeded', async () => {
  const { server, port, state } = await startS3Sink();
  const events = captureWriter();
  setBackupDestination('s3', { label: 'S3', enabled: true, upload: meta => (meta?.taskId === 't-s3' ? { config: sinkConfig(port) } : null) });
  try {
    const run = await backup.runExport({ kind: 'project', id: 'p1' }, { taskId: 't-s3', trigger: 'scheduled' });
    assert.equal(run.ok, true, `runExport: ${run.error}`);
    assert.equal(backup.getRunState().stage, 'done');
    // D-88-1: the local archive is published and intact
    const tarPath = path.join(BACKUPS_DIR, run.filename);
    assert.ok(fs.existsSync(tarPath), 'local archive kept');
    assert.equal(sha256Hex(tarPath), run.sha256);
    // D-88-6 key routing: task run → backup-task-<id>/
    const keys = [...state.objects.keys()];
    const objKey = keys.find(k => !k.endsWith('.sha256'));
    assert.match(objKey, /^backup-task-t-s3\//, 'task run uploads under its task prefix');
    assert.ok(objKey.endsWith(run.filename), 'the object key carries the archive filename');
    // the uploaded bytes ARE the published archive (streamed, byte-identical)
    assert.equal(state.objects.get(objKey).toString('hex'), fs.readFileSync(tarPath).toString('hex'));
    // D-88-8 sidecar present and honest
    const sidecar = state.objects.get(`${objKey}.sha256`);
    assert.ok(sidecar, 'sidecar object present');
    assert.equal(sidecar.toString('utf8').split(/\s+/)[0], run.sha256);
    // writer events: progress (uploading stage + parts) then complete — never fail
    const progress = events.filter(e => e.kind === 'progress');
    assert.ok(progress.length >= 1, 'uploading progress emitted');
    assert.equal(progress[0].stage, 'uploading');
    assert.equal(progress[0].partsDone, 1);
    assert.equal(progress[0].partsTotal, 1);
    assert.ok(
      events.some(e => e.kind === 'complete' && e.filename === run.filename),
      'complete still emitted after upload',
    );
  } finally {
    setBackupDestination('s3', null);
    setBackupRunWriter(null);
    server.close();
  }
});

test('88-03: S3 failure after publish — upload_failed row shape, local archive KEPT, error sliced with no secrets', async () => {
  const { server, port } = await startS3Sink({ failPuts: true });
  const events = captureWriter();
  setBackupDestination('s3', { label: 'S3', enabled: true, upload: () => ({ config: sinkConfig(port) }) });
  try {
    const run = await backup.runExport({ kind: 'project', id: 'p1' }, { trigger: 'manual' });
    assert.equal(run.ok, false);
    assert.equal(run.code, 'uploadFailed');
    assert.ok(run.error.length <= 300);
    assert.ok(!/authorization/i.test(run.error), 'no Authorization/secret substrings (T-88-10)');
    assert.equal(backup.getRunState().stage, 'upload_failed');
    // D-88-1/2: the local archive and its sidecar are INTACT — never rmStaging'd/failRun'd
    const tarPath = path.join(BACKUPS_DIR, run.filename);
    assert.ok(fs.existsSync(tarPath), 'local archive kept on upload failure');
    assert.ok(fs.existsSync(`${tarPath}.sha256`), 'local sidecar kept');
    assert.equal(sha256Hex(tarPath), run.sha256);
    // writer event: upload_failed carries filename/sha256/size (row shows the local archive)
    const upFail = events.find(e => e.kind === 'upload_failed');
    assert.ok(upFail, 'upload_failed emitted through the writer seam');
    assert.equal(upFail.filename, run.filename);
    assert.equal(upFail.sha256, run.sha256);
    assert.ok(upFail.error.length <= 300);
    assert.ok(!events.some(e => e.kind === 'complete'), 'no complete event');
    // D-88-9: manual run → backup-manual/ prefix (key attempted)
  } finally {
    setBackupDestination('s3', null);
    setBackupRunWriter(null);
    server.close();
  }
});

test('88-03: no S3 destination installed — run completes without any upload attempt (regression)', async () => {
  const run = await backup.runExport({ kind: 'project', id: 'p1' });
  assert.equal(run.ok, true);
  assert.equal(backup.getRunState().stage, 'done');
});

/* =====================================================================
   Phase 92 (BKNAME-01, D-01/D-03) — archive naming: the five-segment
   server-resolved shape `<instance-name>-<scope>-<slug>-<gfs>-<date>`,
   manual runs with NO GFS marker, the -2 collision suffix BEFORE
   .tar.gz, and the sha256 sidecar written from the FINAL uniquified
   name (archives never renamed).
   ===================================================================== */
const todayUtc = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
};

test('92 naming: PROJECTS_STUDIO_INSTANCE_NAME respected; task runs lead with the task name + minute tail; manual run omits the GFS marker (D-01/D-03, UAT 2026-11-27 rename)', () => {
  return (async () => {
    process.env.PROJECTS_STUDIO_INSTANCE_NAME = 'PjStudio!';
    backup.setBackupGfsBucketProvider(async () => 'daily');
    const created = [];
    const at = Date.UTC(2026, 10, 23, 14, 35);
    try {
      /* UAT 2026-11-27 (owner rename): task runs carry the TASK NAME —
         `<task>-<scope-label>-<gfs>-<date>-<hh>-<mm>`; the injectable now
         keeps the minute tail deterministic. */
      const scheduled = await backup.runExport({ kind: 'workspace', id: 'ws1' }, { taskId: 't-naming', trigger: 'scheduled', taskName: 'Nightly DB', now: at });
      assert.equal(scheduled.ok, true, scheduled.error);
      created.push(scheduled.filename);
      /* task slug; scope ws1 name "WS ws1" → slug ws-ws1; marker; UTC stamp */
      assert.equal(scheduled.filename, `nightly-db-ws-ws1-daily-2026-11-23-14-35.tar.gz`, 'task-name scheduled shape');

      /* Unresolvable task name degrades to the Phase-92 shape (fail-safe) */
      const unnamed = await backup.runExport({ kind: 'workspace', id: 'ws1' }, { taskId: 't-naming', trigger: 'scheduled', now: at + 60_000 });
      assert.equal(unnamed.ok, true, unnamed.error);
      created.push(unnamed.filename);
      assert.equal(unnamed.filename, `pjstudio-ws-ws-ws1-daily-2026-11-23-14-36.tar.gz`, 'missing task name degrades to the 92 shape');

      const manual = await backup.runExport({ kind: 'instance' }, { now: Date.UTC(2026, 10, 23, 9, 5) });
      assert.equal(manual.ok, true, manual.error);
      created.push(manual.filename);
      assert.equal(manual.filename, `pjstudio-instance-2026-11-23-09-05.tar.gz`, 'manual run: NO GFS marker, minute tail');
    } finally {
      delete process.env.PROJECTS_STUDIO_INSTANCE_NAME;
      backup.setBackupGfsBucketProvider(null);
      for (const f of created) {
        fs.rmSync(path.join(BACKUPS_DIR, f), { force: true });
        fs.rmSync(path.join(BACKUPS_DIR, `${f}.sha256`), { force: true });
      }
    }
  })();
});

test('92 naming: hostname fallback slugified when PROJECTS_STUDIO_INSTANCE_NAME unset (D-03)', () => {
  return (async () => {
    delete process.env.PROJECTS_STUDIO_INSTANCE_NAME;
    try {
      assert.match(backup.instanceSlug(), /^[a-z0-9-]+$/, 'hostname slugified');
      assert.equal(backup.instanceSlug(), backup.instanceSlug().trim());
    } finally {
      /* nothing to clean */
    }
  })();
});

test('92 naming: collision suffix -2 lands BEFORE .tar.gz and the sidecar carries the FINAL name (D-01)', () => {
  return (async () => {
    process.env.PROJECTS_STUDIO_INSTANCE_NAME = 'collide';
    try {
      /* Injected clock pinned to TODAY's UTC calendar day at a fixed 10:30 —
         the seed becomes the run's exact base name deterministically. */
      const d = new Date();
      const date = todayUtc();
      const at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 10, 30);
      const seeded = `collide-instance-${date}-10-30.tar.gz`;
      const preExisting = path.join(BACKUPS_DIR, seeded);
      fs.writeFileSync(preExisting, 'earlier archive');
      const run = await backup.runExport({ kind: 'instance' }, { now: at });
      assert.equal(run.ok, true, run.error);
      assert.equal(run.filename, `collide-instance-${date}-10-30-2.tar.gz`, 'suffix inserted before .tar.gz, never a rename');
      assert.ok(fs.existsSync(path.join(BACKUPS_DIR, run.filename)), 'final archive exists');
      const sidecar = fs.readFileSync(path.join(BACKUPS_DIR, `${run.filename}.sha256`), 'utf8');
      assert.ok(sidecar.includes(`${run.filename}\n`), 'the sha256 sidecar names the FINAL uniquified filename');
      assert.match(sidecar, /^[0-9a-f]{64}/, 'sidecar leads with the whole-archive hash');
      fs.rmSync(path.join(BACKUPS_DIR, run.filename), { force: true });
      fs.rmSync(path.join(BACKUPS_DIR, `${run.filename}.sha256`), { force: true });
      fs.rmSync(preExisting, { force: true });
    } finally {
      delete process.env.PROJECTS_STUDIO_INSTANCE_NAME;
    }
  })();
});

test('92 naming: runLabel mirrors the filename structure for the UI payload (Phase 94 renders without deriving)', () => {
  /* UAT 2026-11-27 rename: task rows lead with the task-name slug */
  const task = backup.runLabel({
    instance: 'pjstudio',
    scope: 'workspace',
    label: 'Marketing',
    gfsBucket: 'weekly',
    createdAt: Date.UTC(2026, 10, 23, 12, 5),
    taskId: 't1',
    taskName: 'DB Dump',
  });
  assert.equal(task, 'db-dump-marketing-weekly-2026-11-23-12-05');
  const label = backup.runLabel({
    instance: 'pjstudio',
    scope: 'workspace',
    label: 'Marketing',
    gfsBucket: 'weekly',
    createdAt: Date.UTC(2026, 10, 23, 12, 5),
  });
  assert.equal(label, 'pjstudio-ws-marketing-weekly-2026-11-23-12-05');
  const manual = backup.runLabel({ instance: 'pjstudio', scope: 'instance', label: '', gfsBucket: null, createdAt: Date.UTC(2026, 10, 23, 12, 5) });
  assert.equal(manual, 'pjstudio-instance-2026-11-23-12-05', 'manual label carries no GFS segment');
});

/* SEC-01 (Phase 179): the seam itself, pinned as a pure unit (the 92 naming
   idiom: no IIFE, no archive). */
test('SEC-01: tablesForScope projects the frozen classification onto the tier boundary (unit)', () => {
  const DATA_NAMES = ['invites', 'memberships', 'team_members', 'workspaces'];
  /* shared refusal contract: all four non-kinds must throw the same keyed
     error - the helper can never degrade into an empty or a full table set */
  const refuse = input =>
    assert.throws(() => backup.tablesForScope(input), /unknown scope kind/, 'an unrecognized kind must refuse rather than guess a table set');
  /* identity is what proves the DR branch is untouched: no copy, no filter,
     no spread, no re-derivation - the frozen array by reference */
  assert.equal(
    backup.tablesForScope('instance') === backup.TABLES,
    true,
    "tablesForScope('instance') must be the TABLES reference itself - the DR branch is verbatim",
  );
  assert.equal(backup.tablesForScope('instance').length, 22, 'the instance branch carries all 22 tables in frozen order');
  for (const kind of ['workspace', 'project']) {
    const scoped = backup.tablesForScope(kind);
    assert.ok(
      scoped.every(t => t.classification === 'data'),
      `a ${kind}-scope table set must not carry an operational table`,
    );
    assert.deepEqual(scoped.map(t => t.name).sort(), DATA_NAMES, `a ${kind}-scope table set is exactly the four data-classified tables`);
  }
  refuse('galaxy');
  refuse(undefined);
  refuse(null);
  refuse('');
});
