# Phase 179: Backup Scope Filtering — Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 4 primary (research's single-file diff plan) + 2 advisory docs (research-listed, scope-optional)
**Analogs found:** 4 / 4 primary (all four are *in-file* analogs — the phase modifies existing, already-analogous files)
**Source ref:** every excerpt below was read from the live tree this session (working tree at/after `c329f3e2`); all four primary paths are git-TRACKED (`git ls-files` non-empty).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `export/backup.js` (modify) | service / writer module (server-only, zero-dep) | batch + file-I/O (staged `select *` dumps → tar → publish) | **itself** — in-file pure-helper analog `scopeTokenFor` (`:600-603`); insertion point is the existing PASS-1 loop (`:806-818`) | exact (in-file) |
| `test/backup-export.test.mjs` (modify) | test — unit, in-process (temp `DATA_DIR` + host `tar`) | file-I/O (mint archive → `tar tzf/xzf` → assert manifest) | **itself** — project-scope case (`:98-137`), instance case (`:159-171`), pure-helper pins (`:569-579`, `:609-630`) | exact (in-file) |
| `test/restore-import.test.mjs` (modify) | test — integration, in-process (engine-level, no server) | CRUD / transform (archive rows → remap → insert) | **itself** — tracer (`:254-348`), project splice (`:492-576`), mixed archive (`:580-611`), crafted-archive recipe (`:425-488`) | exact (in-file) |
| `test/backup-restore-fullcycle-e2e.test.mjs` (modify) | test — e2e, **env-gated**, live server harness | request-response (HTTP client over `startServer`) | **itself** (`:106-237`) + the **ungated** in-process import in `restore-import.test.mjs:254-258` | role-match — see the env-gate caveat |

### Advisory (research lists these under "Recommended Project Structure"; A4 / Open Question 3 leave timing to the planner)

| File | Role | Data Flow | Closest Analog | Match Quality |
|------|------|-----------|----------------|---------------|
| `docs/wiki/en/deploy-backups-restore.md` + `docs/wiki/fr/deploy-backups-restore.md` | docs (bilingual pair) | prose | the paragraph being amended (`en:96-118` / `fr:100-121`) | exact (self) |
| `CHANGELOG.md` | docs | prose | `## [3.28.0]` entry shape (`CHANGELOG.md:8-11`) | exact (self) |

## Pattern Assignments

---

### `export/backup.js` (service/writer, batch + file-I/O) — ★ THE FIX

**Analog:** the file itself. The new seam must match three existing in-file idioms: (a) a pure exported helper that branches on a scope kind, (b) the `backup: `-prefixed fail-closed `Error`, (c) the existing `try` → `catch` funnel that owns `rmStaging` + `failRun`.

#### Imports / module shape (lines 60-70) — **do not add anything**

```js
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import { uploadArchive, s3BackupKey, sliceError as s3SliceError, downloadToStaged, getObject } from './s3.js';
```

Node stdlib only for this phase. Research locks "no new packages, no new modules, no DDL" (STATE.md). `TABLES` is already exported (`:127`) and already imported by the reader (`export/restore.js:73, 85`) — **the helper needs no new import and no new constant**.

#### Header-comment drift site (lines 11-24) — **must be amended in the same commit**

```js
   Format (frozen cross-phase decisions, 86-CONTEXT/86-01-PLAN):
   - ustar + gzip archive; manifest.json is tar entry 0;
   - per-table NDJSON rows (`<table>.ndjson`), classification-tagged
     data|operational, ALL 22 server.js SCHEMA tables ship;
```

Line 14 (`ALL 22 server.js SCHEMA tables ship`) becomes false for scoped archives. Success criterion 4 is written against exactly this drift ("the writer and the tier comment cannot drift again"). Amend in place; keep the surrounding bullet structure.

#### Pure-helper analog — `scopeTokenFor` (lines 598-603)

```js
/* Scope token for the filename/label shape — server-side resolution only,
   never raw ids when a friendly slug resolves. */
export function scopeTokenFor(kind) {
  if (kind === 'workspace') return 'ws';
  return kind === 'project' ? 'project' : 'instance';
}
```

Copy the **shape** (exported, pure, `kind`-string argument, single-expression branches, doc comment above stating the source rule), **not the fallback**: this analog degrades an unknown kind to `'instance'` because it is a filename nicety. `tablesForScope` must be the opposite — **fail closed**. Contrast with the existing throw text at `:858`:

```js
      throw new Error(`backup: unknown scope kind ${scope.kind}`);
```

Target shape (research "Code Examples" → *The fix*, reproduced from the live read):

```js
export function tablesForScope(kind) {
  if (kind === 'instance') return TABLES;                    // same reference: order + 22 entries unchanged (SC2)
  if (kind === 'workspace' || kind === 'project') return TABLES.filter(t => t.classification === 'data');
  throw new Error(`backup: unknown scope kind ${kind}`);     // same message as :858
}
```

Houses beside `TABLES` (after `:130`) or immediately above `runExport`. Placement is the agent's discretion; the **shape** is locked by the single-allow-list doctrine (`export/restore.js:47-53`, excerpt under *Shared Patterns*).

#### Insertion point — inside the existing `try`, after the mkdirs, before the fence (lines 798-818)

```js
  const dirs = dataDirs();
  const stagingDir = path.join(dirs.backupStagingDir, `backup-${runId}`);
  try {
    fs.mkdirSync(stagingDir, { recursive: true });
    fs.mkdirSync(dirs.backupsDir, { recursive: true });
    fs.mkdirSync(dirs.filesDir, { recursive: true });
    fs.mkdirSync(dirs.logosDir, { recursive: true });

    /* PASS 1 — fence + collect (stage: collecting). ... */
    const tables = [];
    const candidates = [];
    let files = [];
    const dirsSnapshot = dirs;
    await withSnapshotReads(stagingDir, async ({ read }) => {
      for (const { name, classification } of TABLES) {
        const dump = await dumpTable(name, read, stagingDir);
        tables.push({ name, classification, ...dump });
      }
```

The change is two lines at the same indentation: `const scopeTables = tablesForScope(scope.kind);` immediately before `await withSnapshotReads(...)`, then `for (const { name, classification } of scopeTables) {`. Nothing else in the loop moves.

#### Why `try` placement is a hard constraint — the funnel (lines 1169-1183)

```js
  } catch (err) {
    rmStaging(stagingDir); // D-15: failed runs leave NOTHING behind
    failRun(err);
    await emitRunEvent({
      kind: 'fail',
      runId,
      ...runMeta,
      error: String(err?.message || err).slice(0, 300),
      ...
    });
    return { ok: false, runId, error: String(err?.message || err) };
  }
```

This is the only site that runs `rmStaging` (D-15) and `failRun`, and it is what returns `{ ok: false, error }`. Hoisting the resolution above `try` (next to `claimRun` at `:776`) would (a) skip both, (b) leak the claim and wedge later triggers on `backupRunInProgress` (`:777`), (c) reject instead of returning — breaking `test/backup-export.test.mjs:240-248`. Research Pitfall 8.

#### Downstream that follows automatically — do **not** edit

| Site | Excerpt | Why untouched |
|------|---------|---------------|
| `verifyStagedBackup` `:366-379` | `for (const table of manifest.tables) checks.push(table.path);` | Verifies exactly what the loop collected |
| manifest write `:869-879` | `tables,` inside `const manifest = { formatVersion: 1, ... }` | Same array |
| tar loop `:891-894` | `for (const table of tables) { await tarFileEntry(...) }` | Same array → dump/manifest/tar stay consistent by construction (Pitfall 5) |
| `RESERVED_ROOT_ENTRIES` `:533` | `new Set(['manifest.json', ...TABLES.map(t => \`${t.name}.ndjson\`)])` | Instance-walk only; keeping all 22 names reserved is correct — a stray `users.ndjson` at DATA_DIR root must still not collide |
| mirror uploads `:962-1117` | `uploadArchive(provided.config, destination, key, sha256, ...)` | Uploads the already-published bytes → inherits the fix (Pitfall 6) |

#### Do-not-touch list (blast radius)

`export/restore.js`, `export/s3.js`, `export/ftp.js`, `export/smb.js`, `export/cron.js`, `server.js`, `src/`. Research Pitfalls 3/6 and "Touching `export/restore.js`" anti-pattern. "No `export/restore.js` diff" is an explicit acceptance condition.

---

### `test/backup-export.test.mjs` (unit, file-I/O) — pin rewrite + new pins

**Analog:** the same file. Reuse its harness, helpers and idioms verbatim; add cases; rewrite exactly one assertion.

#### Harness header (lines 17-36) — reused, not rebuilt

```js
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
```

`ws1` is seeded in `before()` at `:65-72` with `f1`, `f2` and logo `lg1` → a workspace-scope case also proves blobs still flow.

#### Tar helpers (lines 82-95) — the whole assertion apparatus

```js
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
```

#### Async-test idiom (lines 98-101) — every mint-and-inspect case uses it

```js
test('project-scope export round-trips through host tar with manifest.json as entry 0', () => {
  // runExport is async — drive it through an IIFE so the test body stays sync-assertive
  return (async () => {
    const run = await backup.runExport({ kind: 'project', id: 'p1' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
```

#### ★ Pin to REWRITE (lines 118-121) — the old contract

```js
    assert.deepEqual(manifest.scope, { kind: 'project', id: 'p1' });
    assert.equal(manifest.tables.length, 22); // ALL SCHEMA tables ship
    assert.ok(manifest.tables.every(t => t.sha256 && t.rows >= 0 && (t.classification === 'data' || t.classification === 'operational')));
    assert.equal(manifest.tables.find(t => t.name === 'workspaces').classification, 'data');
```

Replace line 119 with the data-only truth; lines 120-121 keep passing **unchanged** (research "Verified non-breaking": the disjunction is satisfied by `'data'` alone; `workspaces` stays).

```js
    assert.equal(manifest.tables.length, 4); // SEC-01: data-classification tables only
    assert.ok(manifest.tables.every(t => t.classification === 'data'));
```

Do **not** loosen to `>= 4` (research Pitfall 1 warning sign).

#### Instance case (lines 159-171) — the 22-pin's new home

```js
test('instance scope walks DATA_DIR (files + logos)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'instance' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const entries = listArchive(archivePath(run));
    assert.ok(entries.includes('files/f1') && entries.includes('files/f3'));
    assert.ok(entries.includes('logos/lg1') && entries.includes('logos/lg2'));
    assert.ok(entries.includes('manifest.json'));
```

Extend it (or add a sibling `SEC-01` case) with the verbatim-`TABLES` deep-equal from research "Code Examples → The criterion-2 pin":

```js
      assert.deepEqual(
        manifest.tables.map(t => ({ name: t.name, classification: t.classification })),
        backup.TABLES.map(t => ({ name: t.name, classification: t.classification })),
        'instance scope is the TABLES array verbatim — order included',
      );
      assert.equal(manifest.tables.length, 22);
```

#### New SC1 pin (workspace + project twin) — idioms to copy

Manifest read + `into` cleanup pattern from `:144-155`; tar-entry assertion from `:149-152`; `finally`-cleanup from `:188-199`. The research's verbatim draft is at `179-RESEARCH.md:343-368` — copy it, then add the tar-entry assertion (Pitfall 5: `manifest.json` + exactly the 4 `<table>.ndjson` + the scope's blobs, **nothing else** from `TABLES`).

#### Pure-helper unit pin — analog `instanceSlug()` / `runLabel()` pins (lines 569-579, 609-630)

```js
test('92 naming: runLabel mirrors the filename structure for the UI payload (Phase 94 renders without deriving)', () => {
  const task = backup.runLabel({ instance: 'pjstudio', /* ... */ });
  assert.equal(task, 'db-dump-marketing-weekly-2026-11-23-12-05');
```

Pure sync functions are pinned synchronously through the `backup` namespace object, no IIFE. Same idiom for `tablesForScope`:

```js
test('SEC-01: tablesForScope projects the frozen classification onto the tier boundary (unit)', () => {
  assert.equal(backup.tablesForScope('instance').length, 22);
  assert.ok(backup.tablesForScope('workspace').every(t => t.classification === 'data'));
  assert.deepEqual(backup.tablesForScope('project').map(t => t.name).sort(), ['invites', 'memberships', 'team_members', 'workspaces']);
  assert.throws(() => backup.tablesForScope('galaxy'), /unknown scope kind/);
});
```

`assert.throws` with a regex matcher is the house idiom for a keyed/typed refusal — see `test/restore-import.test.mjs:386-390`.

#### Must stay green — the unknown-kind pin (lines 240-248)

```js
test('unknown scope kind fails the run closed', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'galaxy', id: 'x' });
    assert.equal(run.ok, false);
    assert.match(run.error, /unknown scope kind/);
    assert.equal(backup.getRunState().stage, 'failed');
    assert.equal(fs.readdirSync(path.join(backup.backupsRoot(), '.backup-staging')).filter(d => d.startsWith('backup-')).length, 0, 'D-15: staging removed');
  })();
});
```

This is the **proof** that the resolution must live inside the existing `try` (Pattern 2). Note the ordering side effect: post-fix the throw happens *before* the dump loop, so failure is faster but the observable contract is identical.

#### Falsifiability procedure (SC4, "procedure not a file")

Revert only the two-line hunk in `export/backup.js` (restore `for (const { name, classification } of TABLES)`), run `node --test test/backup-export.test.mjs`, observe the SEC-01 cases red (`tables.length` 22 ≠ 4, `every(data)` false), restore the hunk, observe green. Record both runs in the phase summary.

---

### `test/restore-import.test.mjs` (integration, CRUD/transform) — contract re-pins

**Analog:** the same file. Three assertion blocks encode the old contract; the file's own tracer (`:254-348`) shows the expected *new* truth because it derives `summary.skipped` from the manifest.

#### The skip report's source of truth (why the pins move) — `export/restore.js:839-841`

```js
      skippedOperational: arr(manifest?.tables)
        .filter(t => t.classification === 'operational' && t.rows > 0)
        .map(t => ({ table: t.name, rows: t.rows })),
```

and the summary assembly, `export/restore.js:1267-1272`:

```js
  const summary = {
    skipped: [...plan.skippedOperational, ...(plan.invitesSkipped > 0 ? [{ table: 'invites', rows: plan.invitesSkipped }] : [])],
    memberships: { skipped: plan.membershipsSkipped, inserted: plan.membershipRows.length },
    teamMembers: { skipped: plan.teamMembersSkipped, inserted: plan.teamMemberRows.length },
    files: { restored: blobPlan.length, missingBlob: missingBlobRestored },
  };
```

A manifest with no operational tables ⇒ `plan.skippedOperational === []` ⇒ **only `invites` survives** in `skipped` (it is a *data* table whose rows are counted separately by the import unit). That is the entire new contract.

#### ★ Re-pin site 1 — tracer (lines 334-338)

```js
  const skippedTables = Object.fromEntries(res.summary.skipped.map(s => [s.table, s.rows]));
  assert.equal(skippedTables.users, 2, 'operational users rows counted, never inserted');
  assert.equal(skippedTables.instance_roles, 1, 'operational instance_roles rows counted, never inserted');
  assert.equal(skippedTables.invites, 2, 'invites skipped + reported (both live- and ghost-referencing)');
  assert.equal((await db.all('select * from users')).length, 2, 'no users row inserted');
```

→

```js
  const skippedTables = Object.fromEntries(res.summary.skipped.map(s => [s.table, s.rows]));
  assert.equal(skippedTables.users, undefined, 'no operational table ships below the instance tier — nothing to report');
  assert.equal(skippedTables.instance_roles, undefined, 'instance_roles is instance-tier payload');
  assert.equal(skippedTables.invites, 2, 'invites skipped + reported (both live- and ghost-referencing)');
  assert.equal((await db.all('select * from users')).length, 2, 'no users row inserted'); // UNCHANGED — still holds, still matters
```

Keep line 339 verbatim (negative DB count — "nothing was ever inserted").

#### ★ Re-pin site 2 — project splice (lines 559-566), comment included

```js
  /* skip report for a PROJECT scope too (D-89-7): the instance-wide table
     dumps ride every 86 archive — the operational rows are reported for
     any scope, and the splice structurally cannot insert them. */
  const projSummary = JSON.parse(runRowProj.summary);
  const projSkipped = Object.fromEntries(projSummary.skipped.map(s => [s.table, s.rows]));
  assert.equal(projSkipped.users, 2, 'project scope reports the operational users rows');
  assert.equal(projSkipped.instance_roles, 1, 'project scope reports the operational instance_roles rows');
  assert.equal(projSkipped.invites, 2, 'project scope reports the never-restored invites');
```

The comment's premise ("the instance-wide table dumps ride every 86 archive") is now false — rewrite it with the pins: *"no operational table ships below the instance tier, so none is reported; invites is a data table reported by the import unit."* Lines 567-575 (`memberships` deep-equal + four negative row counts) stay verbatim.

#### ★ Re-pin site 3 — mixed archive (lines 586-597), comment included

```js
  /* the FROZEN shape — exactly these top-level keys */
  assert.deepEqual(Object.keys(res.summary).sort(), ['files', 'memberships', 'skipped', 'teamMembers'], 'the summary contract shape is frozen');
  /* every skipped entry is { table, rows } with a positive count; the
     operational family (per the frozen TABLES classification) is complete */
  for (const s of res.summary.skipped) {
    assert.deepEqual(Object.keys(s).sort(), ['rows', 'table'], `skipped entry shape: ${JSON.stringify(s)}`);
    assert.ok(Number.isInteger(s.rows) && s.rows > 0, `positive row count: ${JSON.stringify(s)}`);
  }
  const skippedTables = Object.fromEntries(res.summary.skipped.map(s => [s.table, s.rows]));
  assert.equal(skippedTables.users, 2, 'operational users rows counted (2 live users in the archive)');
  assert.equal(skippedTables.instance_roles, 1, 'operational instance_roles rows counted');
  assert.equal(skippedTables.invites, 2, 'invites (live + ghost referencers) counted');
```

- Line 587 (**frozen key set**) stays **verbatim** — only `skipped`'s *contents* shrink; the shape is untouched.
- Line 589's comment ("the operational family is complete") becomes false — rewrite.
- Lines 590-593's loop still passes if `skipped` is non-empty; it must stay (it asserts the entry shape). If the owner wants belt-and-braces, add `assert.deepEqual(skippedTables, { invites: 2 })` *after* the loop so the "only invites" truth is pinned in one line.
- Lines 606-610 (four negative row counts + `invites === 2`) stay verbatim.

#### New (recommended) compatibility case — the crafted-archive recipe at lines 425-465

```js
  const into = path.join(DATA_DIR, 'craft-extract');
  fs.rmSync(into, { recursive: true, force: true });
  fs.mkdirSync(into, { recursive: true });
  execFileSync('tar', ['xzf', src, '-C', into]);

  const wsFile = path.join(into, 'workspaces.ndjson');
  ...
  // re-hash the mutated entry into the manifest (a self-consistent crafted archive)
  const manifestPath = path.join(into, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.tables.find(t => t.name === 'workspaces').sha256 = sha256Hex(wsFile);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));

  // re-tar: manifest.json first (entry 0 contract), then every other FILE
  // entry (directories are never entries — the writer emits files only,
  // and a dir entry is typeflag '5', refused by the 89-01 reader)
  const crafted = path.join(BACKUPS_DIR, 'crafted.tar.gz');
  const entryNames = ['manifest.json'];
  const walk = dir => { /* ... */ };
  ...
  execFileSync('tar', ['czf', crafted, '--format=ustar', '-C', into, ...entryNames]);
```

For Open Question 2: reuse this recipe to append a `users.ndjson` (2 planted rows, seeded at `:174-175`) plus its `{ name: 'users', classification: 'operational', path: 'users.ndjson', rows: 2, sha256 }` manifest entry, then assert `restoreImportAsNew` still returns `ok: true` and `skipped` contains `{ table: 'users', rows: 2 }`. `importOpts` (`:241-250`), `archiveOf` (`:239`) and `runRow` (`:164`) already provide everything. This is the DR escape hatch pin — nothing in the live suite produces a 22-table archive after the fix.

#### Harness notes for the planner

`freshDb()` (`:91-96`) calls `db.ensureSearchIndex()` — required for splice cases. The writer-emitter mirror at `:119-162` is installed once at module load and must not be uninstalled. Users are seeded at `:174-175` (2 rows) → the `skippedTables.users` counts in the old pins are exactly those 2 rows; that is why the "absent" assertion does not disturb the negative count at `:339`.

---

### `test/backup-restore-fullcycle-e2e.test.mjs` (e2e, request-response) — criterion-3 named case

**Analog:** the same file (`:106-237`), with a **caveat the planner must weigh**.

#### ⚠ Env gate — this file SKIPS by default (lines 54-57)

```js
/* D-08/D-90-19 gate idiom — the whole e2e is opt-in on BOTH envs. */
const pgUrl = process.env.POSTGRES_TEST_URL;
const minioUrl = process.env.MINIO_TEST_URL;
const maybe = pgUrl && minioUrl ? test : test.skip;
```

Consequences for criterion 3:

- Research (`:397`) names this file as the cheapest home for the named export→import case. True for *runtime cost*, but a case added here is **`skip` in the default gate** (`node --test … test/*.test.mjs` with no live pg/minio) — so it lands in the 34-skipped allowance and proves nothing on a normal run.
- **Ungated alternative (recommended):** `test/restore-import.test.mjs` already does exactly the required shape in-process, with no server and no env: `const run = await backup.runExport({ kind: 'workspace', id: WS_ID });` then `await restore.restoreImportAsNew(importOpts(run, 'run-N'))` (`:255-258`). A new named case there ("SEC-01: a post-fix workspace archive still imports as-new") is a 6-line addition that runs in the default gate and asserts doc content survival (`:270-329` shows how much the tracer already proves).
- If the planner prefers the e2e home, add it **in addition to** (not instead of) an ungated case, and record the deliberate skip in the phase summary.

#### Case skeleton to copy (lines 106-131, 233-236)

```js
maybe(
  'e2e 90-04 full cycle on PG: task → run → S3 upload → …',
  async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-fullcycle-e2e-'));
    ...
    const server = await startServer({ dataDir, env: { DB_URL: pgUrl, MASTER_KEY: '…', ...S3_ENV(), S3_BUCKET: bucket } });
    try {
      const admin = (await login(server.base, ADMIN.email, ADMIN.password)).client;
      ...
    } finally {
      await server.stop();
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  },
);
```

Its only table-shape assertion today is shape-agnostic (`:186` `Array.isArray(preview.data.tables) && length >= 1`) — verified non-breaking, leaves it alone.

---

### Advisory: docs pair + CHANGELOG

**Wiki pair (EN + FR, same commit).** Amend the engine paragraph — `docs/wiki/en/deploy-backups-restore.md:96-118` / `docs/wiki/fr/deploy-backups-restore.md:100-121` — to state the tier boundary: workspace/project archives carry only data-classification tables (`workspaces`, `memberships`, `team_members`, `invites`); credential/operational tables (`users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles`, …) ship only in instance-scope (Super Admin) archives. Also surface the A2 operator note: pre-fix scoped archives already on disk/mirrors remain credential-bearing and should be rotated. One-sided edits are a red gate — `test/wiki-structure.test.mjs:76`:

```js
  assert.deepEqual(slugs.fr, slugs.en, 'EN and FR must expose exactly the same slug set');
```

(Renaming/adding a page is what that pin governs; an in-place paragraph edit in both files keeps the set identical. `test/wiki-i18n.test.mjs` pins the EN/FR chrome dict — do not introduce new UI chrome strings.)

**CHANGELOG.** Research recommends handing the line to milestone close (Open Question 3) rather than blocking 179's gate. Shape to match — `CHANGELOG.md:8-11`:

```markdown
## [3.28.0] — 2026-12-13 — v3.28 Zero Open: … (phases 176–178)

- Phase 176 — …
- Phase 177 — …
- Phase 178 — …
```

The "Security" bullet content is the A2/operator note (delete/rotate pre-fix scoped archives + the `backup_runs` query from the Runtime State Inventory).

## Shared Patterns

### Single allow-list doctrine (the binding constraint on the fix shape)
**Source:** `export/restore.js:47-53`, `:85`
**Apply to:** `export/backup.js` (the new helper) and every new assertion

```js
   The gate (gateEntryName) runs BEFORE any extraction decision: the only
   valid entry names are exactly `manifest.json`, `<table>.ndjson` where
   the table ∈ the frozen TABLES set imported from export/backup.js (the
   archive supplies table names as untrusted input — single allow-list
   source of truth, never a second classification table), flat
   `files/<[A-Za-z0-9_-]{1,64}>` (D-89-12, 86 A6) and
   `logos/<[A-Za-z0-9_-]{1,64}>`.
```

```js
const ALLOWED_TABLE_NAMES = Object.freeze(new Set(TABLES.map(t => t.name)));
```

⇒ the fix is a **projection** of `TABLES` on `classification`, never a `CREDENTIAL_TABLES` denylist (research "Anti-Patterns", ground 2).

### Fail-closed errors, `backup: `-prefixed
**Source:** `export/backup.js:277`, `:375`, `:430`, `:858`
**Apply to:** the `tablesForScope` throw

```js
    throw new Error(`backup: staged file too large for ustar (size=${size}, path=${name})`);
    throw new Error(`backup: manifest self-verification MISMATCH for ${rel} (expected ${expected}, got ${sha256})`);
    throw new Error(`backup: table ${name} missing from frozen keyset map (refusing ungated SQL)`);
      throw new Error(`backup: unknown scope kind ${scope.kind}`);
```

Keep the `:858` text byte-identical so `test/backup-export.test.mjs:244` (`assert.match(run.error, /unknown scope kind/)`) keeps matching, and so the new unit pin can use the same regex.

### Test harness: temp `DATA_DIR` set before the dynamic import
**Source:** `test/backup-export.test.mjs:17-28`, `test/restore-import.test.mjs:40-50`
**Apply to:** any new case in either file (both harnesses already exist — do not add a third)

```js
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-studio-restore-import-'));
process.env.DATA_DIR = DATA_DIR;
...
const db = await import('../db-adapter.mjs');
const backup = await import('../export/backup.js');
const restore = await import('../export/restore.js');
```

### Seam hygiene in tests: install in the case, null it in `finally`
**Source:** `test/backup-export.test.mjs:301-334`, `:445-479`

```js
    backup.setBackupRunWriter(async event => { /* ... */ });
    try {
      ...
    } finally {
      backup.setBackupRunWriter(null); // restore the seam for the other suites
      await db.run('delete from backup_runs');
    }
```

New cases that call `runExport` in `backup-export.test.mjs` need no seam (it is `null` by default); cases that need a `backup_runs` row do.

### Cleanup discipline: extracted dirs never outlive the case
**Source:** `test/backup-export.test.mjs:127`, `:155`, `:188-199`; `test/restore-import.test.mjs:487`
**Apply to:** every new `extractArchive` target

```js
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract');
    ...
    fs.rmSync(into, { recursive: true, force: true });
```

Always a **sibling of `DATA_DIR`** (not inside it) so the instance-scope walk (`collectInstanceFiles`, `export/backup.js:535-586`) never picks up extraction debris. Use `try/finally` when the case can throw mid-way (`:188-199`).

### Run-state assertions are part of the contract
**Source:** `test/backup-export.test.mjs:103`, `:245`; `backup.js` `completeRun`/`failRun` `:196-202`
**Apply to:** every case that asserts a failure stays a returned failure

```js
    assert.equal(backup.getRunState().stage, 'done');
    ...
    assert.equal(backup.getRunState().stage, 'failed');
```

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| — | — | — | None. All four files exist, are tracked, and are their own best analogs — this phase modifies a file whose conventions are already established and adds cases to three suites that already contain the exact apparatus (helpers, seeding, tar round-trip, contract pins). |

## Hand-Off Notes for the Planner (facts, not instructions)

1. **Four pre-existing pins go red on the fix** (`test/backup-export.test.mjs:119`; `test/restore-import.test.mjs:336-337`, `:564-565`, `:595-596`) plus two stale comments (`:559-561`, `:588-589`). Plan them as *contract updates in the same commit*, never as "the fix broke tests" — research Pitfall 1/2 and *Existing Pins That Must Change*.
2. **Ten assertions were verified non-breaking** and must not be edited (research table at *Verified non-breaking*): `backup-export:113, 120-121, 139-157, 240-248`; `restore-import:339, 572-575, 587, 606-610`; `pg-matrix:353-376`; `backup-restore-fullcycle-e2e:186, 206`.
3. **The criterion-3 named pin is cheaper and stronger in `test/restore-import.test.mjs`** than in the env-gated fullcycle file (see that file's ⚠ section).
4. **Zero `export/restore.js` hunks** is an acceptance condition; the tolerance is already proven at `export/restore.js:601-619` (`for (const t of arr(manifest.tables))` + missing-file ⇒ empty, no throw).
5. **`scope.files` blobs, the logo path, `verifyStagedBackup`, the tar loop and the mirror uploads all inherit the fix** — no budget for them (Pitfalls 5/6).

## Metadata

**Analog search scope:** repository root modules (`export/`, `test/`), plus read-only reference into `docs/wiki/{en,fr}/` and `CHANGELOG.md`.
**Files read (live, this session):** `export/backup.js` (1-1183, full), `export/restore.js` (targeted: 40-99, 594-633, 830-849, 1258-1277), `test/backup-export.test.mjs` (1-631, full), `test/restore-import.test.mjs` (1-611, full), `test/backup-restore-fullcycle-e2e.test.mjs` (1-238, full), `test/wiki-structure.test.mjs` (70-80), `CHANGELOG.md` (1-40), `docs/wiki/en/deploy-backups-restore.md` (96-125). Grep over `docs/wiki/fr/deploy-backups-restore.md`.
**Tracked-source gate:** `git ls-files` non-empty for all four primary paths + `export/restore.js`, `test/restore-overwrite.test.mjs`, `test/pg-matrix.test.mjs`, both wiki pages. No gitignored mirror paths used.
**Files scanned:** 9
**Pattern extraction date:** 2026-12-14
