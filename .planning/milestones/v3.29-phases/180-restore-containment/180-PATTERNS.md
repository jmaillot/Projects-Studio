# Phase 180: Restore Containment — Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 6 (1 production, 2 test, 3 docs)
**Analogs found:** 6 / 6 (all matched; no file is pattern-orphaned)

**Scope restated from CONTEXT/RESEARCH:** one shared shape predicate (`blobRowShape`) in `export/restore.js`, called at exactly two blob-plan builders (`overwriteProjectFragment` :1781 and the workspace branch :2352), validating **every** `manifest.files[]` row **pre-flag-filter**, before any copy. `restoreInstanceUnit` (`:3143-3152`) must **not** call it. Plus the DEPLOY/EN/FR docs asymmetry sentence (D-03) and the SC1–SC4 test pins.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `export/restore.js` (modify) | service / engine — validator + 2 call sites | file-I/O (untrusted archive → `DATA_DIR` blob swap) | `gateEntryName` (`export/restore.js:105-129`) + `keyed` (`:91-96`) in the **same file** | exact (same file, same refusal family) |
| `export/restore.js` — the "one seam, all consumers inherit" shape | service | transform (shape decision) | 179 `tablesForScope` / `resolveRestoreSource` single-source pin (`test/backup-ftp-restore-gates.test.mjs:30-53`) | role-match |
| `test/restore-containment.test.mjs` (new) | test — engine unit + fixture | file-I/O + batch | `test/restore-overwrite.test.mjs:1-237` (fixture) · `test/restore-import.test.mjs:499-611` (re-mint) · `test/backup-ftp-restore-gates.test.mjs:22-34` (static slice) | exact (composed of 3 house idioms) |
| `test/restore-overwrite.test.mjs` (extend) | test — engine unit | file-I/O | itself — `:284-330` is the SC3 scoped-restore case to extend | exact |
| `docs/DEPLOY.md` §9 (modify) | docs — canonical | prose | `docs/DEPLOY.md:1169-1183` (the 179 tier paragraph it appends to) | exact |
| `docs/wiki/en/deploy-backups-restore.md` (modify) | docs — EN mirror | prose | `:126-140` (EN twin of the same paragraph) | exact |
| `docs/wiki/fr/deploy-backups-restore.md` (modify) | docs — FR mirror | prose | `:134-151` (FR twin) | exact |

**Tracked-source gate (#3645):** every path above was verified with `git ls-files --` (all 12 candidate paths printed ⇒ tracked). No gitignored/mirror path is named in this document.

---

## Pattern Assignments

### `export/restore.js` — the predicate (modify, primary)

**Analog:** `gateEntryName` + `keyed`, same file.

**Imports — no change** (`export/restore.js:67-76`). The gate needs nothing new: `fs`, `path`, `crypto` are already imported, and the two regexes are module-local constants:

```js
/* export/restore.js:86-87 — THE only uid pattern declaration in the module */
const FILE_ENTRY_RE = /^files\/([A-Za-z0-9_-]{1,64})$/; // flat blob layout (86 A6)
const LOGO_ENTRY_RE = /^logos\/([A-Za-z0-9_-]{1,64})$/; // logo blobs carry the same uid shape
```

**Refusal constructor to reuse verbatim** (lines 89-96):

```js
function keyed(code, message, extra = {}) {
  const err = new Error(message);
  err.code = code;
  Object.assign(err, extra);
  return err;
}
```

**Core pattern — the naming/reason style the new predicate must mirror** (lines 105-129):

```js
export function gateEntryName(name) {
  const reject = (reason, message) => {
    throw keyed('restoreEntryRejected', `restore: entry "${name}" rejected — ${message}`, { reason, name });
  };
  if (typeof name !== 'string' || name.length === 0) reject('unexpectedEntry', 'empty entry name');
  ...
  if (segments[0] === 'files') {
    if (FILE_ENTRY_RE.test(name)) return { name, kind: 'file' };
    reject('badFileId', 'file entries must be exactly files/<id> with a flat 1-64 char [A-Za-z0-9_-] id (86 A6)');
  }
  if (segments[0] === 'logos') {
    if (LOGO_ENTRY_RE.test(name)) return { name, kind: 'logo' };
    reject('badLogoName', 'logo entries must be exactly logos/<name> with a flat 1-64 char [A-Za-z0-9_-] name');
  }
```

Copy these three properties: (a) module-private `reject(reason, message)` closure throwing `keyed`, (b) reason strings lowercase-camel, (c) message states the invariant and the offending value rides the carried field (`name`). The new predicate sits **immediately after** `:87` and returns `{ prefix, id }`.

**Doctrine pinned in the file header** — the single-allow-list rule the new predicate must obey (lines 47-53):

```
   The gate (gateEntryName) runs BEFORE any extraction decision: the only
   valid entry names are exactly `manifest.json`, `<table>.ndjson` where
   ... flat
   `files/<[A-Za-z0-9_-]{1,64}>` (D-89-12, 86 A6) and
   `logos/<[A-Za-z0-9_-]{1,64}>`.
```

⇒ derive id-flatness with `FILE_ENTRY_RE.test(\`files/${id}\`)`; never declare a second `[A-Za-z0-9_-]{1,64}`.

**Flag filter the gate must run BEFORE** (lines 506-508):

```js
const FLAG_KEYS = Object.freeze(['missingBlob', 'pathEscaped', 'nameReserved', 'symlinkSkipped']);
const isFlaggedRow = row => FLAG_KEYS.some(k => row[k]);
...
const arr = v => (Array.isArray(v) ? v : []);   // :560
```

---

### `export/restore.js` — call site 1: `overwriteProjectFragment` (project / overwrite branch)

**Analog:** the workspace branch below (identical join) + the file's own `failWith` funnel.

**Current code to replace** (lines 1781-1793) — note `swapDir/{files,logos}` already exist two lines above (`:1778-1779`), so D-05 needs **no new mkdir**:

```js
  const stagedFiles = (manifest.files ?? []).filter(f => !isFlaggedRow(f));
  const newIds = new Set(stagedFiles.map(f => String(f.id)));
  ...
  const blobPlan = stagedFiles.map(row => ({
    src: path.join(stagingDir, row.path),                                   // ← attacker-controlled
    stage: path.join(swapDir, 'files', String(row.id)),                     // ← attacker-controlled id
    dest: path.join(row.logo ? dirs.logosDir : dirs.filesDir, String(row.id)), // ← attacker-controlled id
  }));
```

**Target shape** (both D-01 pre-filter validation and D-02/D-05/D-07 derivations):

```js
  const stagedFiles = [];
  for (const row of arr(manifest.files)) {
    const shape = blobRowShape(row);   // keyed throw — BEFORE the flag filter (D-01)
    if (isFlaggedRow(row)) continue;
    stagedFiles.push({ row, shape });
  }
  const newIds = new Set(stagedFiles.map(({ shape }) => shape.id));   // no more String(row.id)
  const blobPlan = stagedFiles.map(({ shape }) => ({
    src: path.join(stagingDir, shape.prefix, shape.id),                            // D-07
    stage: path.join(swapDir, shape.prefix, shape.id),                             // D-05
    dest: path.join(shape.prefix === 'logos' ? dirs.logosDir : dirs.filesDir, shape.id), // D-02: prefix, never row.logo
  }));
```

**Refusal transport — verified, no wiring needed.** `overwriteProjectFragment` has **no** outer try/catch of its own; its throw propagates to the unit's outer catch (line 2546) which calls `cleanup()` and `return failWith(err)`, and `cleanup()` removes the swap dir (line 2065-2069):

```js
  } catch (err) {
    try {
      if (swappedDests.length > 0) await repairFromSnapshot(...);
    } catch (repairErr) { logRestoreWarn(...); }
    cleanup();                       // :2556 — removes stagingDir + swapDir
    return failWith(err);
  }
```

**`failWith` is what persists the code into the run row** (lines 1957-1967):

```js
  const failWith = async err => {
    await release();
    const code = typeof err?.code === 'string' ? err.code : null;
    const persisted = code ? `${code}: ${err.message}` : err.message;
    await emitRestoreEvent({ kind: 'fail', runId, error: persisted, finishedAt: Date.now() });
    return { ok: false, runId, code: code ?? 'restoreFailed', error: persisted };
  };
```

⇒ no promise plumbing, no new `restore_runs` write, no locale key. `src/pages/backup.js:870-872` renders `restore_runs.error` as raw mono text.

---

### `export/restore.js` — call site 2: workspace branch (`restoreOverwriteUnit`)

**Analog:** call site 1 — the two joins are byte-identical apart from the surrounding sweep/cleanup mechanics.

**Current code** (lines 2345-2359, with the pre-existing "copy outside a try" note from Pitfall 8):

```js
    const dataDir = path.dirname(dirs.filesDir);
    swapDir = path.join(dataDir, `restore-swap-${runId}`);
    fs.mkdirSync(path.join(swapDir, 'files'), { recursive: true });
    fs.mkdirSync(path.join(swapDir, 'logos'), { recursive: true });

    const stagedFiles = (manifest.files ?? []).filter(f => !isFlaggedRow(f));
    const newIds = new Set(stagedFiles.map(f => String(f.id)));
    const blobPlan = stagedFiles.map(row => ({
      src: path.join(stagingDir, row.path),
      stage: path.join(swapDir, 'files', String(row.id)),
      dest: path.join(row.logo ? dirs.logosDir : dirs.filesDir, String(row.id)),
    }));
    for (const b of blobPlan) fs.copyFileSync(b.src, b.stage); // staging (BACKUPS_DIR fs) → DATA_DIR temp
```

Replace identically to call site 1. **Keep the copy statement's shape exactly** (`for (const b of blobPlan) fs.copyFileSync(b.src, b.stage);`) — only `src`/`stage`/`dest` change; do not restructure the loop (Pitfall 8).

**Consumer that must stay fed from the validated ids** (line 2380): `const removedIds = [...oldIds].filter(id => !newIds.has(id));` — `newIds` must be the validated-shape set, otherwise a hostile id silently lands in the post-commit unlink sweep at `:2506` (project branch's twin: `:1867`).

---

### `export/restore.js` — the site that must NOT change (negative pattern)

**Analog-for-avoidance:** `restoreInstanceUnit.blobFor` (lines 3143-3152) — path-keyed, `DATA_DIR`-relative ids by design:

```js
    const manifestFileByPath = new Map((manifest.files ?? []).filter(f => !isFlaggedRow(f)).map(f => [f.path, f]));
    const blobFor = (id, logo) => {
      const row = manifestFileByPath.get(`${logo ? 'logos' : 'files'}/${id}`);
      if (!row) return null;
      return { src: path.join(stagingDir, row.path), stage: path.join(swapDir, 'files', String(id)), dest: ... };
    };
```

Instance manifests carry `id: "files/f-old"`, `path: "projects.db"` — calling `blobRowShape` here would red SC3 and kill the DR path (Correction block + Pitfall 1). The predicate takes **no `scope` argument**, and a static-slice test pins that its name never appears inside `restoreInstanceUnit`.

Also out of scope, do not touch: `restoreImportAsNew` blob plan (`:1063-1071`) and `streamVerifyArchive`'s weak manifest check (`:457-459`).

---

### `test/restore-containment.test.mjs` (new)

**Analog 1 — fixture harness:** `test/restore-overwrite.test.mjs:1-49`

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-studio-overwrite-'));
process.env.DATA_DIR = DATA_DIR;
process.env.BACKUPS_DIR = ''; // default: DATA_DIR/backups (delete an inherited override)
delete process.env.BACKUPS_DIR;
const FILES_DIR = path.join(DATA_DIR, 'files');
const LOGOS_DIR = path.join(DATA_DIR, 'logos');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

const db = await import('../db-adapter.mjs');
const backup = await import('../export/backup.js');
const restore = await import('../export/restore.js');
```

**Adapt (Pitfall 5 — the only deliberate divergence):** the sentinel needs a test-owned *parent* of `DATA_DIR`:

```js
const BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-studio-containment-'));
const DATA_DIR = path.join(BASE, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
process.env.DATA_DIR = DATA_DIR;
// SC2 sentinel, outside DATA_DIR but inside the test-owned base:
const VICTIM = path.join(BASE, 'victim.txt');
fs.writeFileSync(VICTIM, 'SENTINEL-BYTES\n');
```

World reset + operator identity — copy `test/restore-overwrite.test.mjs:45-59` (`freshDb`, `OP`, `wsRow`) and `:109-215` (`resetWorld`: deletes rows, wipes FILES/LOGOS/BACKUPS, plants target + source workspaces, writes blobs, `sourceRun = await backup.runExport({ kind: 'workspace', id: 'ws-src' })`). The unit call helper is `:228-237`:

```js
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
```

**Analog 2 — the re-mint helper (the strongest analog for `mintHostile()`):** `test/restore-import.test.mjs:499-611`. This is a JS-native rewrite (extract → mutate manifest → recompute per-entry sha256 → re-tar ustar), which is exactly what a hostile-manifest fixture needs and which the Python `tarfile` idiom (`test/restore-overwrite.test.mjs:437-452`) cannot do for a *volume's* manifest cheaply:

```js
import { execFileSync } from 'node:child_process';
...
function sha256Hex(filePath) { ... }                                    // restore-import.test.mjs:111
const archiveOf = run => path.join(BACKUPS_DIR, run.filename);           // :239

const run = await backup.runExport({ kind: 'workspace', id: 'ws-src' });
const src = archiveOf(run);
const into = path.join(DATA_DIR, 'hostile-extract');
fs.rmSync(into, { recursive: true, force: true });
fs.mkdirSync(into, { recursive: true });
execFileSync('tar', ['xzf', src, '-C', into]);

const manifestPath = path.join(into, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.files[0].id = '../../esc-probe';            // SC1 id channel
// if any .ndjson was rewritten, refresh its row:
//   manifest.tables.find(t => t.name === 'workspaces').sha256 = sha256Hex(wsFile);
fs.writeFileSync(manifestPath, JSON.stringify(manifest));

const declared = manifest.tables.map(t => t.path ?? `${t.name}.ndjson`);
const entryNames = ['manifest.json', ...declared, /* + every files/…, logos/… walk */];
execFileSync('tar', ['czf', crafted, '--format=ustar', '-C', into, ...entryNames]);
```

Copy the two house rules this analog encodes:
1. **entry 0 is `manifest.json`**, then the table entries **in manifest order** (`:558-611` pins this); the writer's contract.
2. **fixture self-check before asserting** (`:548-556`, `:588-611`): re-read the crafted tar (`execFileSync('tar', ['tzf', crafted])`) and prove the hostile row is really in it — otherwise the case passes vacuously.
3. Also copy the recorded probe finding: the crafted archive's sha256 is computed with `crypto.createHash('sha256').update(fs.readFileSync(crafted))` (`test/restore-overwrite.test.mjs:453`) and passed as `backupRun.sha256` — otherwise the run refuses `restoreShaMismatch` and the test asserts nothing.

**Analog 3 — the static-slice pin (Pitfall 1 guard):** `test/backup-ftp-restore-gates.test.mjs:22-34`:

```js
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const restoreSrc = () => src('export/restore.js');
```

and the unit-body slice idiom used at `:60-97`:

```js
  for (const unit of ['export async function restoreOverwriteUnit(', 'export async function runRestore(', 'export async function restoreInstanceUnit(']) {
    const u = s.indexOf(unit);
    assert.ok(s.slice(u, s.indexOf('SNAPSHOT FIRST', u)).includes('resolveRestoreSource('), `${unit} delegates to the helper`);
  }
```

Adapt to: slice from `export async function restoreInstanceUnit(` to the next `export ` boundary and assert `!slice.includes('blobRowShape')`; and assert the positive side (`(s.match(/blobRowShape\(/g) || []).length === 3` — one definition + two calls) so a third call site cannot appear silently.

**Assertion vocabulary to reuse** — zero-mutation triples from `test/restore-overwrite.test.mjs:459-467`:

```js
  assert.equal(result.ok, false);
  assert.match(result.error, /restoreEntryRejected/, `keyed refusal: ${result.error}`);
  assert.equal((await targetRow()).doc, beforeDoc, 'zero DB writes');
  assert.equal(fs.readdirSync(FILES_DIR).sort().join(','), 'f-old,f1', 'zero blob mutations');
```

For SC3's staging-symmetry pin (Q: how to observe `swapDir/<prefix>/<id>`), use the documented `_hooks.midTx` seam (`test/restore-overwrite.test.mjs:404-406`, `:1320`), which fires *inside* the tx after the swap, and read `path.join(DATA_DIR, 'restore-swap-ovw-test-run-1', 'logos')` — the swap dir still holds the staged copies at that point.

---

### `test/restore-overwrite.test.mjs` (extend, SC3 scoped)

**Analog:** itself — `:284-330` is the "overwrite replaces the data exactly … blobs swapped" case.

Add to that case (do not fork it): after `assert.equal(result.ok, true)`, assert the D-05/D-07 symmetry — blob landed at `FILES_DIR/f1` **and** `LOGOS_DIR/lg1` (already there, `:312-313`), plus the staging-path proof via `_hooks.midTx`. Keep the existing stage-order assertion (`:321-323`) untouched: the gate must not add a stage.

---

### `docs/DEPLOY.md` §9 (modify — canonical, D-03)

**Analog:** the paragraph it appends to — `docs/DEPLOY.md:1169-1183` (§9 "Backups" → `### Restore`). Style to match: one long paragraph, bolded invariant words, parenthesised code identifiers in backticks, no marketing adjectives.

```markdown
Archives are scope-tiered. A workspace- or project-scope archive carries only the four
data-classified tables — `workspaces`, `memberships`, `team_members` and `invites` —
**dumped in full**: … Scoped archives published before this change still contain those tables —
they are immutable by design, since their sha256 is recorded on the run row and in the
`.sha256` sidecar — so treat **every** scoped archive from an earlier release as **credential-bearing** …
```

Append one sentence to that paragraph's tail (RESEARCH §Documentation handoffs gives the draft). **Truthfulness gate (Pitfall 6 / 179 WR-03):** verify claim-by-claim against `server.js:12400-12428` (upload) and `:13088-13111` (overwrite trigger) before writing; any sentence implying an upload-time rejection is wrong.

**Do not edit `CHANGELOG.md`** — `test/release-identity.test.mjs` pins its first heading to `package.json`; queue the `3.29.0` bullet in the plan SUMMARY instead.

---

### `docs/wiki/en/deploy-backups-restore.md` (modify — EN mirror)

**Analog:** `:126-140` — the EN twin of the same paragraph. Same content, deliberately compressed (the wiki drops the `since vX` framing and some parentheticals); mirror the canonical sentence into this voice rather than pasting verbatim.

### `docs/wiki/fr/deploy-backups-restore.md` (modify — FR mirror)

**Analog:** `:134-151` — the FR twin. Terminology must come from `docs/i18n-fr-glossary.md`; the existing paragraph already fixes the vocabulary to reuse: *« archives sont hiérarchisées par périmètre »*, *« immuables par conception »*, *« porteuse d'identifiants »*, *« décision de divulgation à prendre sciemment »*.

**Order + gate:** canonical first, then EN, then FR; run `node --test test/wiki-*.test.mjs` (structure/i18n gates — prose is not pinned, so no test will catch a bad translation) and `npx prettier --check docs`.

---

## Shared Patterns

### Keyed refusal (`keyed` + `reject` closure + `failWith` funnel)
**Source:** `export/restore.js:91-96`, `:105-129`, `:1957-1967`
**Apply to:** both call sites (and nothing else)

```js
const err = keyed('restoreBlobEntryRejected', `restore: blob row "${label}" ...`, { reason: 'badBlobId', name: label });
```
Thrown from inside the unit's try ⇒ `cleanup()` ⇒ `failWith(err)` ⇒ `restore_runs.error = "<code>: <message>"` ⇒ raw mono text in `src/pages/backup.js:870-872`. No locale key, no `CLIENT_ONLY_ERR_CODES` edit (see `test/error-codes.test.mjs:189-215` reverse parity — adding an `err.*` key would red it).

### Single allow-list / single seam
**Source:** `export/restore.js:47-53` (doctrine) + 179 `tablesForScope`/`resolveRestoreSource` precedent pinned once in `test/backup-ftp-restore-gates.test.mjs:36-53`
**Apply to:** the predicate's pattern source and its call count

```js
assert.equal((s.match(/flag: ftp_uploaded === 1, config: configs\.ftp/g) || []).length, 1,
  'the ftp gate exists exactly ONCE in the file — zero duplicated ladder logic');
```
Same shape for `blobRowShape`: one definition, exactly two call sites, zero second `[A-Za-z0-9_-]{1,64}` declaration.

### Test module header block
**Source:** `test/restore-overwrite.test.mjs:1-23` / `test/restore-import.test.mjs:1-29`
**Apply to:** `test/restore-containment.test.mjs`
ASCII `/* ==== */` banner, title line with phase/plan/requirement id, bullet list of what is pinned, then a `Fixture:` paragraph naming the precedent file. This is how every house suite declares its pins.

### Env-before-import fixture contract
**Source:** `test/restore-overwrite.test.mjs:30-40`
**Apply to:** any new engine suite — `DATA_DIR`/`BACKUPS_DIR` set **before** `await import('../export/restore.js')`.

### Docs canonical-first mirrors
**Source:** `docs/DEPLOY.md` → `docs/wiki/en/*` → `docs/wiki/fr/*`
**Apply to:** the D-03 sentence. One claim, three voices, gates: `test/wiki-*.test.mjs` + prettier.

---

## No Analog Found

None. Every file in scope has a matched analog in the live tree.

Two *concepts* have no precedent and were deliberately not invented here (they come from RESEARCH instead, and are flagged so the planner does not "restore" old habits):

| Item | Reason | Use instead |
|---|---|---|
| A containment computation (`startsWith` / `..` counting / `path.normalize` compare) | The house primitive for untrusted identifiers is an **allow-list of shapes** (`gateEntryName`), not arithmetic; `contained()` exists only for extraction realpath semantics | `FILE_ENTRY_RE` / `LOGO_ENTRY_RE` + `path.join` on validated components |
| A sanitizer that rewrites ids (`replace(/[^A-Za-z0-9_-]/g, '')`) | Silently *moves* attacker input to a different destination; refusal is the pinned contract (SC1) | keyed refusal, before any copy |

---

## Metadata

**Analog search scope:** repo root — `export/`, `test/`, `docs/`, `docs/wiki/{en,fr}/`, `src/pages/` (read-only)
**Files scanned:** 12 tracked files read/sliced (`export/restore.js` — 8 non-overlapping ranges; `test/restore-overwrite.test.mjs`; `test/restore-import.test.mjs`; `test/backup-ftp-restore-gates.test.mjs`; `test/error-codes.test.mjs`; `docs/DEPLOY.md`; both wiki mirrors; `git ls-files` verification)
**Analogs selected:** 6 (stop rule reached at 3 strong matches for the 2 hard targets: production seam + new test suite)
**Tracked-source verification:** `git ls-files --` — all named paths printed ⇒ tracked; no mirror/gitignored path emitted
**Pattern extraction date:** 2026-12-14
