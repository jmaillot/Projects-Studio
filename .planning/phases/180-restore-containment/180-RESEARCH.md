# Phase 180: Restore Containment — Research

**Researched:** 2026-12-14
**Domain:** Hand-rolled zero-dependency Node restore engine (`export/restore.js`) — archive-controlled blob identifiers vs. `DATA_DIR` confinement
**Confidence:** HIGH — every claim below was read out of the live tree this session **or** reproduced with a runnable probe against the real engine in a throwaway `DATA_DIR`. No external packages, no web sources, no training-data recollection. Three probes were executed (instance/workspace manifest shapes, the traversal write itself, and an adjacent channel) and their outputs are quoted verbatim.
**Requirement:** SEC-02 · finding `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id` (F2 · HIGH)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Gate placement (decided in prior session, carried from checkpoint)

- **D-01:** Restore-time only — one structural gate in `export/restore.js` at the blob-plan build, refused keyed before any copy (both overwrite branches inherit via a shared validator). All `manifest.files[]` rows validated pre-flag-filter (hostile shape = hostile archive regardless of flagged status). — **Reversibility:** reversible — single seam, callers inherit.
- **D-02:** Path prefix must agree with the row's logo flag (`logos/x` ⇔ `logo:true`, `files/x` ⇔ `logo:false`) — closes the cross-dest sneak channel.
- **D-03:** Upload keeps accepting shape-hostile manifests (refused at overwrite, run row failed); DEPLOY tier-boundary doc gains one honest sentence documenting this asymmetry (179 WR-03 docs-truthfulness lesson).
- **D-04:** Code form — one shared validator function next to `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` (reusing the same uid pattern), called by both the workspace branch and `overwriteProjectFragment` (179 `tablesForScope` single-seam style).
- **D-05:** Staging copy path mirrors the pinned prefix (logos rows stage into `swapDir/logos`) — layout symmetry stage↔dest↔archive.

#### Removal-path scope

- **D-06:** Gate covers everything — the one validator applied to every `manifest.files[]` row makes copy dests, compensating-unlink ids, and swap-in sweep ids safe by construction. No separate unlink clamps, no plan-derived removal lists. — **Reversibility:** reversible — fewer mechanisms is easier to undo.
- **D-07:** `row.path` is pinned to the same flat entry shape as `row.name`/`logo` (`files/<id>` ⇔ `files/x`, `logos/<name>` ⇔ `logos/x`). Staging src becomes `path.join(swapDir, matchedPrefix, id)` — closes the copy-src read channel (hostile src copying an arbitrary file into `DATA_DIR`) and preserves the stage↔dest↔archive symmetry pin from D-05.

#### Keyed refusal shape

- **D-08:** Reuse the existing `reject(code, message)` pattern with new keys — one for hostile blob ids/paths, one for the prefix⇄flag mismatch (exact key names at research/planning; style follows `badLogoName`/`badBlobName`). Refusal flows into the run row failure naturally, same as existing keyed rejections. Refusal happens before any blob copy.
- **D-09:** The keyed error message carries the offending entry name and reason (existing style). Attacker-controlled echo accepted as an existing pattern; SC4's regression test asserts on the key.

#### Instance exemption rule

- **D-10:** Scope-blind validator — no exemption. Every `manifest.files[]` row in every scope must satisfy the flat `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` shape for both id/name and `row.path`. Instance-scope archives already carry flat ids from the same writer, so SC3's byte-unchanged instance restores pass with zero special-casing. No scope branch in the gate (avoids drift). Rejected alternatives: prefix-only instance check (guards a nonexistent non-flat case); full exemption (reintroduces the tier-trust assumption Phase 179 removed).

### the agent's Discretion

- Exact rejection key names and message wording (research/planning picks, following existing key style).
- Internal validator signature/return shape.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

---

> ### ⚠️ Critical correction to D-10's stated premise (read before planning)
>
> D-10's **decision** — "no scope branch inside the validator" — is right and must be honored. D-10's **justification** — "Instance-scope archives already carry flat ids from the same writer" — is **factually wrong**, and acting on it breaks SC3 and the entire DR path.
>
> A real instance-scope archive produced by the current writer carries these rows (probe run this session, real `runExport({kind:'instance'})` → real `streamVerifyArchive`):
>
> ```json
> { "id": "files/f-old", "name": "f-old", "path": "files/f-old", "sha256": "bc103b4a…", "size": 5 }
> { "id": "logos/lg1",   "name": "lg1",   "path": "logos/lg1",   "sha256": "84e68693…", "size": 5 }
> { "id": "projects.db", "name": "projects.db", "path": "projects.db", "sha256": "e156c948…", "size": 356352 }
> { "id": "projects.db-shm", "path": "projects.db-shm", … }
> ```
> `[VERIFIED: probe /tmp/opencode/probe-instance-manifest.mjs — real writer + real reader, this session]`
>
> `id: "files/f-old"` fails `/^[A-Za-z0-9_-]{1,64}$/` and `path: "projects.db"` fails `/^(files|logos)\/[A-Za-z0-9_-]{1,64}$/`. This is by construction: the instance collector records `id: rel, path: rel` where `rel` is the `DATA_DIR`-relative path — `[VERIFIED: export/backup.js:562-571]` quoting:
> ```
> 562:   const record = (rel, real, flags) =>
> 563:     files.push({
> 564:       id: rel,
> 565:       name: path.basename(rel),
> 571:       path: rel,
> ```
>
> **Resolution (no decision is overridden):** D-10's "scope-blind" property belongs to the *validator function* — it takes no `scope` argument and has no scope branch. Its *invocations* are exactly the two workspace/project blob-plan sites (D-01/D-04). The instance DR unit builds its plan through its own path-keyed lookup and **must not call it** — `[VERIFIED: export/restore.js:3143-3152]`. Under that placement SC3's "instance-scope manifests keep their `DATA_DIR`-relative ids/paths and still restore" holds by construction. A planner that reads D-10 as "apply the validator to every manifest row of every scope" will red the DR path and SC3 on the first run.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SEC-02 | An overwrite-restore rejects any archive-controlled blob path or manifest id that resolves outside `DATA_DIR`; no traversal write succeeds | The gate design (§Architecture Patterns, Pattern 1), the two call sites (`export/restore.js:1789-1793`, `:2352-2359`), the escape reproduced pre-fix (§Finding 1), the exact red-pin recipe (§Validation Architecture SC4), the instance exemption resolution (above), and the docs/CHANGELOG handoffs (§Documentation handoffs) |
</phase_requirements>

---

## Summary

The defect is a **missing predicate at exactly one seam**, not a design flaw. Extraction is already confined — `gateEntryName` allow-lists archive entry names and `extractArchive` writes to `path.join(destReal, entry.name)` under a `contained()` realpath check `[VERIFIED: export/restore.js:2691-2702]`. But the blob **swap** that follows extraction trusts the archive's `manifest.json`: `src: path.join(stagingDir, row.path)` and `dest: path.join(row.logo ? dirs.logosDir : dirs.filesDir, String(row.id))` `[VERIFIED: export/restore.js:2355-2357, :1790-1792]`. `streamVerifyArchive` validates `manifest.files` rows only as `typeof f.name === 'string'` `[VERIFIED: export/restore.js:457-459]`, so `id` and `path` are pure attacker input by the time they reach `path.join`.

I reproduced the write on the current tree (post-179), using the real engine and a throwaway `DATA_DIR` whose **parent** is a test-owned base dir:

```
esc-probe exists before? false
unit result: {"ok":true,"runId":"ovw-escape-1","workspaceId":"ws-target",…,"summary":{…,"files":{"swapped":1,"removed":1}}}
esc-probe exists after? true "ARCHIVE-BYTES\n"
outside DATA_DIR listing: data,esc-probe,mint-2pnwjv,victim.txt
```
`[VERIFIED: probe /tmp/opencode/probe-escape.mjs — hostile `id: "../../esc-probe"` with a valid `path: "files/f-old"`; unit reports success while writing `<DATA_DIR>/../esc-probe`]`

The fix is a single shared predicate — flat-uid shape on `id`, exact `files/<uid> | logos/<uid>` shape on `path`, prefix⇄flag agreement, and (recommended) path-uid ⇄ `id` identity — consulted by both overwrite blob-plan builders **before any copy** and **before the flagged-row filter**. All downstream consumers (copy dests, sweep ids, compensating unlinks) then become safe by construction, which is exactly D-06's "fewer mechanisms" posture. Instance DR is untouched because it never calls the predicate.

**Primary recommendation:** add one module-private `blobRowShape(row)` next to `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` that reuses those two existing regexes as its **only** pattern source (no second copy of `[A-Za-z0-9_-]{1,64}` — the house single-allow-list doctrine, `export/restore.js:47-51`), returning `{ prefix, id }` and throwing the two new keyed codes; call it in a `for (const row of arr(manifest.files))` loop that validates **every** row pre-flag-filter in both `overwriteProjectFragment` (`:1781`) and the workspace branch (`:2352`), then build `src`/`stage`/`dest` from the returned `{prefix, id}` instead of `row.path`/`row.logo`/`String(row.id)`. Do **not** move the gate into `streamVerifyArchive` (D-01/D-03), do **not** add a locale key, do **not** touch `restoreImportAsNew`, `repairFromSnapshot`, or `restoreInstanceUnit`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|--------------|----------------|-----------|
| Decide whether an archive-controlled blob identifier is admissible | API/Backend — restore engine (`export/restore.js`) | — | The engine is the only component that both sees the untrusted manifest and computes filesystem paths from it |
| Path containment for archive writes (extraction) | API/Backend — `extractArchive` + `contained()` | — | Already implemented; **unchanged** by this phase (entry-name-driven, gate-allow-listed) |
| Path containment for blob swaps (overwrite) | API/Backend — the two blob-plan builders | — | **This phase.** One predicate, two call sites, refusal before any copy |
| Path containment for DR blob swaps (instance) | API/Backend — `restoreInstanceUnit.blobFor` | — | Already confined by path-keyed manifest lookup + the entry gate + extraction completeness; **must stay byte-unchanged** (SC3) |
| Tier authorization for restore | API/Backend — route (`server.js:13088-13111`) + `CAP.*` gates | — | Unchanged: `restore_operator` uploads, `backup_operator` overwrites — the finding's precondition, not its fix |
| Archive acceptance at upload | API/Backend — `POST /api/backup/restore/upload` (`server.js:12400-12428`) | — | Deliberately **unchanged** (D-03): shape-hostile manifests keep uploading; the refusal is a failed run row at overwrite time |
| Operator-facing truth about the asymmetry | Docs — `docs/DEPLOY.md` §9 → EN wiki → FR wiki | — | D-03's one honest sentence; canonical-first per the 179 house order |
| Run-failure rendering | Browser/Client — `src/pages/backup.js:870-872` | — | Renders `restore_runs.error` verbatim in a mono block → **no locale key needed** for the new codes |

## Standard Stack

**No new packages, no new modules, no DDL.** Zero-dependency house standard; the change is a predicate and two call sites inside `export/restore.js`.

### Core (in-repo assets the plan must build on)

| Asset | Location | Purpose in this phase | Verbatim evidence |
|-------|----------|----------------------|-------------------|
| `FILE_ENTRY_RE` | `export/restore.js:86` | The flat file-blob shape; **the only** uid pattern the validator may use | ``const FILE_ENTRY_RE = /^files\/([A-Za-z0-9_-]{1,64})$/; // flat blob layout (86 A6)`` `[VERIFIED: export/restore.js:86]` |
| `LOGO_ENTRY_RE` | `export/restore.js:87` | The flat logo-blob shape | ``const LOGO_ENTRY_RE = /^logos\/([A-Za-z0-9_-]{1,64})$/; // logo blobs carry the same uid shape`` `[VERIFIED: export/restore.js:87]` |
| `keyed(code, message, extra)` | `export/restore.js:91-96` | The refusal constructor every keyed class uses | `err.code = code;` / `Object.assign(err, extra);` `[VERIFIED: export/restore.js:91-96]` |
| `gateEntryName` reason vocabulary | `export/restore.js:105-129` | The naming style the new reasons follow | `reject('badFileId', 'file entries must be exactly files/<id> with a flat 1-64 char [A-Za-z0-9_-] id (86 A6)');` `[VERIFIED: export/restore.js:117]` |
| `isFlaggedRow` / `FLAG_KEYS` | `export/restore.js:506-507` | The filter the gate must run **before** | `const FLAG_KEYS = Object.freeze(['missingBlob', 'pathEscaped', 'nameReserved', 'symlinkSkipped']);` / `const isFlaggedRow = row => FLAG_KEYS.some(k => row[k]);` `[VERIFIED: export/restore.js:506-507]` |
| Project-branch blob plan (call site 1) | `export/restore.js:1781-1799` | Where the gate lands for project scope | `const blobPlan = stagedFiles.map(row => ({` / `src: path.join(stagingDir, row.path),` / `stage: path.join(swapDir, 'files', String(row.id)),` / `dest: path.join(row.logo ? dirs.logosDir : dirs.filesDir, String(row.id)),` `[VERIFIED: export/restore.js:1789-1793]` |
| Workspace-branch blob plan (call site 2) | `export/restore.js:2352-2359` | Where the gate lands for workspace scope | `const stagedFiles = (manifest.files ?? []).filter(f => !isFlaggedRow(f));` / `src: path.join(stagingDir, row.path),` / `stage: path.join(swapDir, 'files', String(row.id)),` / `dest: path.join(row.logo ? dirs.logosDir : dirs.filesDir, String(row.id)),` `[VERIFIED: export/restore.js:2352-2358]` |
| Swap-dir layout (already both prefixes) | `export/restore.js:1778-1779`, `:2349-2350` | D-05 needs **no new mkdir** — `files/` and `logos/` already exist under `swapDir` | `fs.mkdirSync(path.join(swapDir, 'logos'), { recursive: true });` `[VERIFIED: export/restore.js:1779, :2350]` |
| Instance DR blob plan (**do not touch**) | `export/restore.js:3143-3152` | The path-keyed sibling that keeps `DATA_DIR`-relative shapes working | `const manifestFileByPath = new Map((manifest.files ?? []).filter(f => !isFlaggedRow(f)).map(f => [f.path, f]));` / `const row = manifestFileByPath.get(\`${logo ? 'logos' : 'files'}/${id}\`);` `[VERIFIED: export/restore.js:3143-3145]` |
| Writer's flat shapes (the contract the pins verify) | `export/backup.js:505`, `:522` | Proof that legit scoped rows are exactly what D-02/D-07 pin | ``path: `files/${record.id}`,`` `[VERIFIED: export/backup.js:505]` · `const entry = { id: logoFile, name: logoFile, ext: null, project: null, task: null, path: \`logos/${logoFile}\`, logo: true };` `[VERIFIED: export/backup.js:522]` |
| Blob id generation | `server.js:15545-15547`, `:15610` | Why flat ids are the real shape (both file and logo ids are UUIDs) | `const id = uid();` / `await uploadBinary(req, path.join(FILES_DIR, id));` `[VERIFIED: server.js:15545-1546]` and `const uid = () => crypto.randomUUID();` `[VERIFIED: server.js:1309]` |
| Manifest acceptance (deliberately weak) | `export/restore.js:457-459` | The gap the gate closes; **leave it alone** (D-01/D-03) | `if (!Array.isArray(manifest.files) \|\| manifest.files.some(f => !f \|\| typeof f !== 'object' \|\| typeof f.name !== 'string')) {` / `throw bad('carries a malformed files array');` `[VERIFIED: export/restore.js:457-459]` |

### Supporting (test/runtime assets)

| Asset | Location | Purpose | When to use |
|-------|----------|---------|-------------|
| Overwrite engine fixture posture | `test/restore-overwrite.test.mjs:30-37, 45-49, 109-215` | Temp `DATA_DIR` + in-process SQLite + `runExport` archives | Copy this shape for the new containment suite |
| Hand-crafted archive idiom | `test/restore-overwrite.test.mjs:437-452` | `execFileSync('python3', … tarfile.open(… USTAR_FORMAT) …)` | Use for both hostile **and** re-minted archives |
| Reader/engine probes | `test/restore-security.test.mjs:161-231` | `gateEntryName` refusal vectors | Keep green — the extraction gate is untouched, this proves it |
| Route refusal map (not needed here) | `src/actions/actions.js:5219-5240` | `RESTORE_REFUSAL_TOASTS` is for **route-level** codes | Overwrite-run refusals are **not** in this map — they render as raw `run.error` |

**Installation:** none. `npm install` is a no-op for this phase.

**Version verification:** Node `v24.21.0` (engine `>=24`), Python `3.14.4`, `node:test` runner — all measured this session in the phase's environment (§Environment Availability). No registry lookup is applicable: the phase installs nothing.

## Package Legitimacy Audit

**Not applicable — this phase installs no external package.** No dependency is added, removed, or re-versioned (`package.json` dependencies unchanged). Verified by the change surface: one production file (`export/restore.js`), test files, and docs. `SLOP`/`SUS` verdicts: none.

## Architecture Patterns

### System Architecture Diagram

```
 untrusted archive (tar.gz)
        │
        ├─ manifest.json ──────────────────────────────┐
        │                                              │
        └─ entries: manifest.json / <table>.ndjson /    │
                    files/<uid> / logos/<uid>          │
        │                                              │
        ▼                                              ▼
 ┌───────────────────────────┐            ┌──────────────────────────────┐
 │ streamVerifyArchive       │            │ manifest.files[] rows        │
 │  • structural manifest    │            │  {id, name, path, logo?,     │
 │    check (name only!)     │            │   sha256?, flags?}           │
 │  • entry gate (FATAL on   │            └──────────────┬───────────────┘
 │    absolute/traversal)    │                           │
 └────────────┬──────────────┘                           │
              ▼                                          │
 ┌───────────────────────────┐                           │
 │ extractArchive            │  writes by ENTRY NAME     │
 │  gateEntryName → flat     │  only (path.join(destReal,│
 │  allow-list; contained()  │  entry.name)) → staging   │
 └────────────┬──────────────┘                           │
              ▼                                          │
     staging tree (files/<uid>, logos/<uid>, ndjson)     │
              │                                          │
              │        ┌─────────────────────────────────▼──────────────────────────┐
              │        │ ★ THE GATE (this phase) — blobRowShape(row) per row,        │
              │        │    ALL rows, PRE-flag-filter, both overwrite branches       │
              │        │    flat id? path=files|logos/<uid>? uid↔id? prefix⇄flag?    │
              │        └───────────────┬──────────────────────┬───────────────────┘
              │                        │ reject keyed         │ accept {prefix,id}
              │                        ▼                      ▼
              │            failWith(restoreBlob*…)   src = staging/<prefix>/<id>   ← D-07
              │            → restore_runs.error      stage = swapDir/<prefix>/<id>  ← D-05
              │            → raw mono text in UI     dest = DIRS.<prefix>/<id>      ← D-02
              │                        │                      │
              │                        │                      ▼
              │                        │            copyFileSync → DATA_DIR (confined)
              │                        ▼                      │
              └────────────► snapshot stays published        ▼
                             (P7 net unchanged)      one tx + pre-commit verify
                                                            │
                                                            ▼
                                              post-commit unlink of removedIds
                                              (server-owned doc ids only)
```

*(Instance DR takes the `bypass` branch: it never calls the gate — `restoreInstanceUnit.blobFor` resolves `manifest.files` through a `files/<docId>` path key, `export/restore.js:3143-3152`.)*

### Recommended Project Structure

No new files in `src/`/`export/`. Changes land in:

```
export/
└── restore.js                 # + blobRowShape() near :86-87; gate at :1781 and :2352
test/
└── restore-containment.test.mjs   # NEW — SC1..SC4 pins (Wave 0)
docs/
├── DEPLOY.md                  # §9, one honest asymmetry sentence (canonical)
└── wiki/{en,fr}/deploy-backups-restore.md   # mirror pair
```

### Pattern 1: the shared flat-blob gate (THE fix)

**What:** one module-private predicate next to the two entry regexes; it validates a single `manifest.files[]` row and returns the validated `{ prefix, id }` that every downstream path is then built from.
**When to use:** at both workspace/project overwrite blob-plan builds, over **every** row, before the flagged-row filter.

```js
/* Source: house pattern — keyed(reason) beside gateEntryName (export/restore.js:105-129)
   and the 179 tablesForScope single-seam doctrine (one decision point, all consumers
   inherit). Pattern source: FILE_ENTRY_RE / LOGO_ENTRY_RE are the ONLY uid patterns. */
function blobRowShape(row) {
  const label = typeof row?.name === 'string' ? row.name : String(row?.id ?? '');
  const shapeReject = (reason, why) =>
    throw keyed('restoreBlobEntryRejected', `restore: blob row "${label}" ${why}`, { reason, name: label });

  /* id: flat uid — proved by re-using the extraction gate's own pattern, so there is
     exactly ONE declaration of [A-Za-z0-9_-]{1,64} in the module (restore.js:47-51). */
  if (typeof row?.id !== 'string' || !FILE_ENTRY_RE.test(`files/${row.id}`)) {
    shapeReject('badBlobId', 'carries an id that is not a flat 1-64 char [A-Za-z0-9_-] uid');
  }

  /* path: exactly files/<uid> or logos/<uid> (D-07) */
  const asFile = typeof row?.path === 'string' ? FILE_ENTRY_RE.exec(row.path) : null;
  const asLogo = asFile ? null : typeof row?.path === 'string' ? LOGO_ENTRY_RE.exec(row.path) : null;
  const matched = asFile ? { prefix: 'files', id: asFile[1] } : asLogo ? { prefix: 'logos', id: asLogo[1] } : null;
  if (!matched) shapeReject('badBlobPath', 'carries a path that is not exactly files/<uid> or logos/<uid>');

  /* stage↔dest↔archive symmetry (Specifics): the path's uid IS the row's id */
  if (matched.id !== row.id) shapeReject('badBlobPath', 'carries a path whose uid disagrees with its id');

  /* prefix ⇄ logo flag (D-02) — the cross-dest sneak channel */
  if ((matched.prefix === 'logos') !== (row.logo === true)) {
    throw keyed(
      'restoreBlobFlagMismatch',
      `restore: blob row "${label}" carries a ${matched.prefix}/ path but logo=${JSON.stringify(row.logo)} — prefix and flag must agree`,
      { reason: 'prefixFlagMismatch', name: label, prefix: matched.prefix },
    );
  }
  return matched;
}
```

Call-site shape (identical in both branches, only `failWith`/`return` mechanics differ):

```js
/* Project branch (overwriteProjectFragment), replacing :1781-1793 */
const stagedFiles = [];
for (const row of arr(manifest.files)) {
  const shape = blobRowShape(row);          // keyed → thrown out of the unit's try → failWith
  if (isFlaggedRow(row)) continue;          // D-01: shape-checked BEFORE the flag filter
  stagedFiles.push({ row, shape });
}
const newIds = new Set(stagedFiles.map(({ shape }) => shape.id));
const blobPlan = stagedFiles.map(({ shape }) => ({
  src: path.join(stagingDir, shape.prefix, shape.id),                          // D-07
  stage: path.join(swapDir, shape.prefix, shape.id),                           // D-05
  dest: path.join(shape.prefix === 'logos' ? dirs.logosDir : dirs.filesDir, shape.id), // D-02
}));
```

**Refusal transport (verified, no extra wiring needed):** both branches throw inside a `try` whose `catch` calls `failWith`, which releases the restore lock, persists `"<code>: <message>"` into `restore_runs.error`, and returns `{ ok:false, code, error }` `[VERIFIED: export/restore.js:1957-1967]`. The client renders that string verbatim in a mono block `[VERIFIED: src/pages/backup.js:870-872]`. The upload route's `restore*`-prefix mapping does **not** apply (`server.js:12427`) because nothing is thrown at upload time.

### Pattern 2: pre-flag-filter validation (why it is not cosmetic)

`isFlaggedRow` rows are dropped from the plan today `[VERIFIED: export/restore.js:2352, :1781]`. A flagged row is never extracted (extraction's `fileRows` map excludes flagged rows, `:2675`) and is not required by the extraction-completeness loop (`:2739`), so a **flagged hostile row is silently ignored today**. D-01's "hostile shape = hostile archive regardless of flagged status" is therefore a real behaviour change, not a tautology — and it is the one case where the pre-fix tree completes an overwrite with a hostile manifest row present. See §Pitfalls P2 and SC1's fourth case.

### Anti-Patterns to Avoid

- **Validating inside `streamVerifyArchive`.** The audit's remediation text suggested it (`FINDINGS-DETAIL.md` F2, scope-gated). D-01 deliberately rejects it: it would refuse *uploads* (breaking D-03's asymmetry and the `restoreUploadInvalid` contract) and it re-introduces a scope branch. Do not "improve" the plan in that direction.
- **A second uid pattern declaration.** `const FLAT_RE = /^[A-Za-z0-9_-]{1,64}$/` duplicates the shape and violates the house doctrine quoted at `export/restore.js:47-51`. Derive id flatness with `FILE_ENTRY_RE.test(\`files/${id}\`)`.
- **Deriving `dest` from `row.logo`.** After D-02 validation the prefix and the flag are provably equal; derive from the **prefix** so there is one source and the symmetry pin is structural.
- **Gating only the workspace branch.** The finding names both branches; `overwriteProjectFragment` (`:1790`) is the identical join.
- **Adding `err.*` locale keys for the new codes.** `test/error-codes.test.mjs` reverse parity (`:189-275`) fails a catalogued `err.<code>` that server.js never emits unless it is also added to `CLIENT_ONLY_ERR_CODES`. Cost with no benefit: the failure path is a run row, not a toast.
- **Touching `restoreImportAsNew` (`:1063-1071`).** Its `dest` is a fresh `crypto.randomUUID()` (safe); see §Findings beyond SEC-02 for the residual read channel and why it stays out of scope.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Deciding whether an archive blob identifier is admissible | A new allow-list module / a sanitizer that "cleans" ids (`replace(/[^A-Za-z0-9_-]/g,'')`) | `FILE_ENTRY_RE` / `LOGO_ENTRY_RE` via the shared predicate | Sanitizing silently *rewrites* attacker input into a different destination; refusal is the pinned contract (SC1) |
| Path containment arithmetic (`startsWith`, `..` counting, `normalize` comparisons) | Hand-rolled prefix checks | Shape allow-list + `path.join` on **validated components only** | Allow-listing removes the arithmetic entirely; `contained()` stays available for the extraction side where realpath semantics are needed `[VERIFIED: export/restore.js:494-496]` |
| Keyed refusal plumbing | New error classes / promises | `keyed(code, msg, extra)` + the branches' existing `failWith` | The funnel owns lock release, run-row persistence and the client rendering (`:1957-1967`) |
| Realpath-based destination checking after the swap | A second `contained()` at `copyFileSync` | The upstream gate | A post-hoc check fires *after* bytes are already outside `DATA_DIR`; SC2's byte-identical sentinel requires prevention |

**Key insight:** in this codebase the containment primitive is an **allow-list of shapes**, not a containment computation — the same posture `gateEntryName` applies to entry names. Reusing it keeps one vocabulary and one failure family.

## Runtime State Inventory

> This phase is **not** a rename/refactor/migration. The categories are answered explicitly so the planner can see they were checked, not skipped.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `backup_runs` rows may already point at archives whose manifests carry hostile ids (any operator could have uploaded one — the audit's reproduction did exactly that). No schema/data change: post-fix such a run simply fails keyed at overwrite time. Nothing in the DB stores a blob path derived from a manifest. | None (behavioural: refusal instead of escape) |
| Live service config | None — no external service holds a blob path or archive id (S3/FTP/SMB keys are `task-prefix + filename`, derived from the run row, never from a manifest). | None |
| OS-registered state | None — no task scheduler / pm2 / launchd unit names or descriptions involve blob ids. | None |
| Secrets/env vars | None renamed. `DATA_DIR` / `BACKUPS_DIR` semantics unchanged; `blobsDirs()` derives from `DATA_DIR` exactly as the writer does `[VERIFIED: export/restore.js:649-652]`. | None |
| Build artifacts | None — no compiled output embeds the gate; `dist/` is the SPA bundle and is untouched. | None |
| **Archives on disk** | `BACKUPS_DIR` may contain already-published shape-hostile archives (immutable by design — sha256 on the run row + `.sha256` sidecar). | **Refuse at consumption, never rewrite.** Mirrors 179's "old archives are immutable" stance; the D-03 sentence is where an operator learns this |

## Common Pitfalls

### Pitfall 1: Applying the gate to instance-scope manifests (breaks SC3 + DR)
**What goes wrong:** a planner reading D-10 literally calls the validator from `restoreInstanceUnit` or moves it into `streamVerifyArchive`. Every legitimate instance archive then refuses (`id: "files/f-old"`, `path: "projects.db"`), SC3 fails, and the DR path — the milestone's most safety-critical flow — is dead.
**Why it happens:** D-10's premise sentence ("instance archives already carry flat ids") is factually wrong; only its *decision* is right. See the correction block at the top.
**How to avoid:** the validator takes **no scope argument** (scope-blind by construction) and is invoked **only** at `:1781` and `:2352`. Assert this in a test: a static slice check that `restoreInstanceUnit`'s body never mentions the validator name (mirrors `test/backup-ftp-restore-gates.test.mjs:64-97` unit-slice style).
**Warning signs:** `test/restore-instance.test.mjs` reds; a DR run fails `restoreBlobEntryRejected` with a `files/…` id in the message.

### Pitfall 2: Validating after the `isFlaggedRow` filter
**What goes wrong:** a hostile row carrying `missingBlob: true` (or any flag key) is filtered out before validation, so the archive still restores — SC1's "hostile shape = hostile archive" is violated by exactly one cheap bypass (the attacker just adds a flag).
**Why it happens:** the existing code reads `manifest.files.filter(f => !isFlaggedRow(f))` and it is tempting to validate the filtered array.
**How to avoid:** iterate `arr(manifest.files)` first, validate, then filter (D-01).
**Warning signs:** the flagged-row case in the new suite stays green against a build where the gate is placed after the filter.

### Pitfall 3: Pinning the wrong code for the **path** channel
**What goes wrong:** a test that crafts `path: "../../data/files/f-old"` and asserts the **new** keyed code goes red on both pre- and post-fix builds, for the wrong reason. Measured pre-fix behaviour:
```
unit result: {"ok":false,"runId":"ovw-escape-1","code":"restoreArchiveIncomplete",
              "error":"restoreArchiveIncomplete: restore: manifest declares \"../../data/files/f-old\" but the archive never carried it"}
esc-probe exists after? false
```
`[VERIFIED: probe /tmp/opencode/probe-pathtry.mjs]`
**Why it happens:** extraction keys `fileRows` by `path` (`:2675`) and requires every declared row to be extracted (`:2739-2743`); an entry with a traversal name can never exist (the entry gate refuses it fatally), so the path channel is already refused — earlier, with a different code.
**How to avoid:** the **id channel is the red pin** (it succeeds pre-fix). For path-channel cases assert the *invariant* (`ok === false`, `code` starts with `restore`, nothing written outside `DATA_DIR`, zero blob mutations) and, if a code is pinned at all, pin `restoreArchiveIncomplete` with a comment explaining it is the earlier refusal.
**Warning signs:** a case that is green pre-fix while claiming to be the SC4 pin.

### Pitfall 4: The `prefix ⇄ flag` case is reachable — do not "prove" it by id
**What goes wrong:** a prefix-mismatch test that also uses a hostile id exercises the id branch and never reaches the flag branch.
**Why it happens:** `path: "logos/x"` with `logo: false` is a *shape-valid, entry-valid* combination: the archive can legitimately carry `logos/x` (entry gate accepts it), extraction succeeds, and the row reaches the gate — this is the only D-02 path that is genuinely reachable through a clean extraction.
**How to avoid:** keep the id flat and the path's uid equal to it; only the flag disagrees.

### Pitfall 5: Planting the sentinel in a shared temp directory
**What goes wrong:** SC2 needs a file **outside** `DATA_DIR`. If `DATA_DIR = mkdtempSync(...)` is used directly, the file's parent is `/tmp` (shared, cross-test, and unsafe to write into).
**Why it happens:** every existing restore fixture makes `DATA_DIR` the mkdtemp root (`test/restore-overwrite.test.mjs:30`).
**How to avoid:** create `base = mkdtempSync(...)`, then `DATA_DIR = path.join(base, 'data')`. `../../victim.txt` from `FILES_DIR` then lands at `base/victim.txt` — test-owned, cleaned by one `rmSync(base)`. This is exactly what the probes did.
**Warning signs:** a sentinel that occasionally pre-exists, or a test that leaves files in `/tmp`.

### Pitfall 6: Over-claiming in the docs sentence (179 WR-03 lesson)
**What goes wrong:** the DEPLOY sentence says "malformed manifests are rejected", which contradicts the upload route three paragraphs earlier — the exact self-contradiction WR-03 flagged in 179 (`179-REVIEW-DISPOSITION.md` WR-03).
**Why it happens:** prose written from the fix's perspective instead of the operator's flow (upload → preview → overwrite).
**How to avoid:** state the asymmetry explicitly: *upload/preview accept any parseable manifest; the shape gate runs when a workspace or project overwrite consumes it; instance DR manifests are exempt by design because they legitimately carry `DATA_DIR`-relative ids and paths.* Verify claim-by-claim against `server.js:12400-12428` and `:13088-13111` before writing.
**Warning signs:** any sentence asserting an upload-time rejection.

### Pitfall 7: Assuming the swap is the only consumer of `manifest.files`
**What goes wrong:** assuming there are "many call sites" and over-refactoring. There are exactly four reads of `manifest.files` in the module — `:1063-1071` (import-as-new, out of scope), `:1789` (project, in scope), `:2352` (workspace, in scope), `:3143` (instance, exempt).
**Why it happens:** `repairFromSnapshot` (`:1592-1601`) also reads a manifest — but it is the **snapshot's** manifest (server-written), not the archive's.
**How to avoid:** grep-verify before editing: `grep -n "manifest.files\|row.path" export/restore.js`.

### Pitfall 8: Forgetting the copy that runs before the swap staging try-block
**What goes wrong:** in the workspace branch the first staging copy sits outside a `try` (`:2359`), so an unexpected throw bypasses the branch's cleanup and lands in the unit's outer catch. Today the gate makes bad `src` values unreachable, so this is cosmetic — but a plan that *replaces* the copy loop must keep the `src` derived from the validated shape or the pre-fix behaviour (raw throw) returns.
**How to avoid:** keep the copy statement's shape identical; only the sources change.

## Code Examples

### The refusal-family vocabulary to mirror

```js
// Source: export/restore.js:105-129 (gateEntryName) — reasons are lowercase camel,
// messages state the invariant, the offending value rides `name`.
const reject = (reason, message) => {
  throw keyed('restoreEntryRejected', `restore: entry "${name}" rejected — ${message}`, { reason, name });
};
…
reject('badFileId', 'file entries must be exactly files/<id> with a flat 1-64 char [A-Za-z0-9_-] id (86 A6)');
reject('badLogoName', 'logo entries must be exactly logos/<name> with a flat 1-64 char [A-Za-z0-9_-] name');
```
`[VERIFIED: export/restore.js:105-129]`

Recommended new codes (agent's discretion, D-08; style follows the family above):
| New code | Reasons | Fires on |
|---|---|---|
| `restoreBlobEntryRejected` | `badBlobId`, `badBlobPath` | non-flat / non-string `id`; `path` not exactly `files/<uid>` or `logos/<uid>`; path-uid ≠ `id` |
| `restoreBlobFlagMismatch` | `prefixFlagMismatch` | `logos/…` with a non-true logo flag, or `files/…` with `logo: true` |

*(Alternatives that also satisfy D-08: one code with three reasons; or `restoreBlobPathRejected` + `restoreBlobLogoFlagMismatch`. The two-code split is preferred because the operator-facing causes differ — malformed archive vs. internally inconsistent row.)*

### The measured pre-fix escape (SC4's red)

```js
/* Source: /tmp/opencode/probe-escape.mjs — real runExport archive, re-minted by
   python tarfile with files[0].id = "../../esc-probe" (path left valid),
   then the real restoreOverwriteUnit. */
const result = await restore.restoreOverwriteUnit({
  runId: 'ovw-escape-1',
  backupRun: { filename: 'hostile.tar.gz', sha256: sha, uploaded: 0 },
  scope: { kind: 'workspace', id: 'ws-src' },
  targetWorkspaceId: 'ws-target',
  operator: OP,
});
// → {"ok":true,…,"summary":{…,"files":{"swapped":1,"removed":1}}}
// → fs.existsSync(path.join(BASE, 'esc-probe')) === true  // "ARCHIVE-BYTES\n"
```

### The legitimate shapes the pins must preserve

```json
// workspace scope — probe-verified, exactly the D-02/D-07 pinned contract
[{ "id": "f-old", "name": "a.txt", "path": "files/f-old", … },
 { "id": "lg1",   "name": "lg1",   "path": "logos/lg1", "logo": true, … }]
```
`[VERIFIED: probe /tmp/opencode/probe-instance-manifest.mjs, workspace branch]`

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Per-site path checks / `contained()` at each write | One allow-list seam all consumers inherit (`gateEntryName` for entries; `tablesForScope` for the writer's tables) | Phases 89 / 179 | The house pattern this phase must follow: one decision point, no per-site patchwork |
| Writer-side scope filtering (SEC-01) | Reader-side tolerance for pre-fix archives ("tolerance must be exercised, never a reader-side branch") | Phase 179 | 180 inherits the same doctrine: the reader's new gate guards *shape*, not *content vintage* — old flat archives restore unchanged |
| Tier trust between upload and restore | Upload stays permissive, overwrite is the boundary | This phase (D-03) | Documented asymmetry instead of a second upload gate |

**Deprecated/outdated:** the audit's `streamVerifyArchive` remediation placement (scope-gated manifest validation) for **this** phase — superseded by D-01. It remains valid *as a description of the class*, not as the plan.

## Findings beyond SEC-02 (recorded, deliberately **out of scope**)

> Per the milestone rule "milestone scope = the 5 high findings ONLY" and the no-opportunistic-fix rule: these are documented for the owner, not scheduled.

**Finding A — doc-derived ids reach the post-commit unlink (a *delete*, not a write).** A hostile `workspaces.ndjson` can plant `files[].id: "../../victim.txt"` in the restored doc (the doc's file ids are not shape-checked), and a **later, fully legitimate** overwrite then unlinks that path outside `DATA_DIR` through `removedIds` (`export/restore.js:1868-1879`, `:2380-2391`). Reproduced end-to-end this session:

```
overwrite #1 (hostile doc id): true
stored doc files ids: [ 'f1', '../../victim.txt' ]
overwrite #2 (legit archive): true  {"swapped":1,"removed":1}
victim exists after #2? false
```
`[VERIFIED: probe /tmp/opencode/probe-docid.mjs]`

Why it is out of scope: SEC-02 and SC1/SC2 are written about **manifest** ids/paths and about nothing being **written** outside `DATA_DIR`; this is a doc-derived *unlink* on the *next* run, and D-06 explicitly scopes the fix to manifest rows ("no plan-derived removal lists"). It is adjacent to Phase 182 (unlink containment) but a different site (`restore.js`, not `server.js`). **Recommendation:** record as a milestone-close note / SEC-06+ candidate; do not widen 180.

**Finding B — import-as-new's copy **source** is still unvalidated (`:1070`).** `dest` is a fresh UUID (secure), but `src = path.join(stagingDir, row.path)` can read any existing path under the staging tree into `DATA_DIR`. Reachable only with an entry that extraction accepted (so the read is limited to `manifest.json`, `<table>.ndjson`, `files/<flat>`, `logos/<flat>` — all inside staging), which is why it is not an escape. Out of scope per D-01; a one-line note for the backlog.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The gate must be invoked only by the two workspace/project blob-plan builders; the instance DR unit must not call it (D-10's *decision* honored, its *premise* corrected) | Critical correction, Pitfall 1 | Applying it to instance manifests reds SC3, the DR path and `test/restore-instance.test.mjs` for zero security gain |
| A2 | No legitimate scoped archive carries a non-flat blob id/path: file ids and logo ids are server-generated UUIDs (`server.js:15545`, `:15610`), and the writer derives `path` from `id` (`export/backup.js:505`, `:522`) | Standard Stack, SC3 | A legacy deployment with non-flat ids would see a restore refuse where it completes today. Evidence says this cannot occur (both upload routes mint `uid()`); a pre-fix archive with a non-flat id already refuses at the entry gate today |
| A3 | Two new keyed codes (`restoreBlobEntryRejected`, `restoreBlobFlagMismatch`) with no locale entries | Code Examples, Pitfall 3 (docs) | Cosmetic only: the run-row mono text shows the code+message. Adding locales would red `test/error-codes.test.mjs` reverse parity unless a `CLIENT_ONLY_ERR_CODES` line is added |
| A4 | Requiring `path`-uid === `row.id` is in scope (the "stage↔dest↔archive symmetry" pin in CONTEXT `specifics`) | Pattern 1 | If the planner judges it beyond D-02/D-07, drop the equality check — the shape checks alone still satisfy every SC. Keeping it is strictly stronger and matches the writer |
| A5 | The DEPLOY sentence is a *handoff-shaped* docs edit (canonical → EN → FR), not a CHANGELOG edit | Documentation handoffs | `test/release-identity.test.mjs` pins the CHANGELOG's first heading to `package.json`; editing `CHANGELOG.md` in-phase would red it (179 precedent) |

## Open Questions

1. **Does the flagged-row case deserve its own success criterion?**
   - What we know: a flagged hostile row is silently ignored today (D-01 changes that), and there is no escape in that path (flagged rows never reach a copy).
   - What's unclear: whether SC1's "manifest carries a traversal blob id or path" is read as including flagged rows.
   - Recommendation: include it as a case in the same suite with an explicit comment that it pins D-01's pre-flag-filter clause; it is one cheap test and it is the only bypass the flag filter would otherwise offer.

2. **Should the new codes get a client toast instead of raw mono text?**
   - What we know: `RESTORE_REFUSAL_TOASTS` is closed for route-level codes (`src/actions/actions.js:5219-5240`); run failures render raw.
   - What's unclear: owner taste. 179 added `restoreNameCollision` to the *catalogue* (with the `CLIENT_ONLY_ERR_CODES` allowance) for a route-level code; run-level codes (`restoreBlobFailed`, `restoreVerificationFailed`) have no catalogue entry.
   - Recommendation: follow the run-level precedent — no locale work (A3). Note it in the SUMMARY as a UX follow-up if the owner wants parity later.

3. **Where exactly does the D-03 sentence go in the two wikis?**
   - What we know: canonical `docs/DEPLOY.md:1169-1182`; EN mirror `docs/wiki/en/deploy-backups-restore.md:126-145`; FR mirror `docs/wiki/fr/deploy-backups-restore.md:134-…`; the EN/FR pair is structure-gated (`test/wiki-i18n.test.mjs` checks slugs/chrome, not prose).
   - Recommendation: append to the tier paragraph's tail in all three, canonical-first, then run the wiki gate (`test/wiki-*.test.mjs`) — 179's exact order.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | engine + `node:test` | ✓ | v24.21.0 (engine `>=24`) | — |
| `node:sqlite` (`DatabaseSync`) | route-level cells + probes | ✓ | bundled with Node 24 | engine-level tests only |
| Python 3 | hand-crafted / re-minted ustar archives in tests | ✓ | 3.14.4 | build headers byte-by-byte in JS (the `test/restore-security.test.mjs` idiom) if ever removed |
| npm | lint/format gates | ✓ | with Node 24 | — |
| git | commits, SC4 red-then-green replay via a pre-fix checkout | ✓ | repo is a git worktree | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** Python 3 (JS byte-builder fallback exists in-house).

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled**.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in) with `--test-concurrency=2 --test-timeout=120000` `[VERIFIED: package.json:22: "test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"]` |
| Config file | none — flags inline in `package.json` |
| Quick run command | `node --test test/restore-containment.test.mjs test/restore-overwrite.test.mjs` |
| Full suite command | `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| Measured baselines (this session) | `test/restore-overwrite.test.mjs` → 43 tests / 43 pass / 0 fail (~19 s) · `test/restore-instance.test.mjs` → 10/10 (~9.6 s) · `test/restore-security.test.mjs` → green within a 26-test combined run (~9.6 s) |
| Carried milestone baseline | 3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0 `[VERIFIED: .planning/STATE.md:46]` |

### Phase Requirements → Test Map
| Req / SC | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| SC1 (id channel) | overwrite with `files[].id: "../../esc-probe"` refuses keyed before any copy; no file outside `DATA_DIR`; target doc byte-identical | unit (engine) | `node --test test/restore-containment.test.mjs` | ❌ Wave 0 |
| SC1 (path channel) | overwrite with `path: "../../x"` refuses keyed, nothing written outside, zero blob mutations | unit (engine) | same | ❌ Wave 0 |
| SC1 (prefix⇄flag) | `path: logos/x` with `logo:false` refuses with `restoreBlobFlagMismatch` | unit (engine) | same | ❌ Wave 0 |
| SC1 (flagged row) | a `missingBlob:true` hostile row still refuses (pre-flag-filter, D-01) | unit (engine) | same | ❌ Wave 0 |
| SC2 | sentinel `base/victim.txt` byte-identical after the hostile attempt | unit (engine) | same | ❌ Wave 0 |
| SC3 (scoped) | legit workspace archive (files + logo rows) restores: blobs land in `FILES_DIR`/`LOGOS_DIR`, doc replaced, summary counts — **existing coverage** `test/restore-overwrite.test.mjs:284-330` + new assertion that staging took the `swapDir/<prefix>/<id>` path (via `swapDir` sweep being empty / `_hooks` if needed) | unit (engine) | same + `node --test test/restore-overwrite.test.mjs` | ✅ (extend) |
| SC3 (instance) | instance DR restore unchanged; static slice proof that `restoreInstanceUnit` never calls the validator | unit (engine) + static slice | `node --test test/restore-instance.test.mjs test/restore-containment.test.mjs` | ✅ / ❌ Wave 0 (slice) |
| SC4 | the id-channel case is the named red pin: `ok===true` + escape file on the pre-fix tree, `ok===false` + no escape post-fix | manual replay (recorded) | one-time: check out the fix commit's parent, run the case, record output; restore the file byte-identically | ❌ procedure (179 T-179-10/11 precedent) |
| Docs (D-03) | DEPLOY §9 + EN/FR wiki carry the asymmetry sentence | prose gate | `node --test test/wiki-*.test.mjs` + `npx prettier --check docs` | ✅ |
| Error-code parity | no new `err.*` catalogue key ⇒ no allowlist change; `test/error-codes.test.mjs` stays green | static | `node --test test/error-codes.test.mjs` | ✅ |

### Sampling Rate
- **Per task commit:** `node --test test/restore-containment.test.mjs` (new suite, sub-10 s) or `node --test test/restore-overwrite.test.mjs` when the call sites change.
- **Per wave merge:** `npm test` — compare the quadruple against 3654/3620/0/34; expect a small positive delta, **no new skips**.
- **Phase gate:** full suite green (exit 0) + `npm run lint` + `npm run format:check` + the recorded red-then-green replay + wiki gates.
- **Max feedback latency:** seconds per task.

### Wave 0 Gaps
- [ ] `test/restore-containment.test.mjs` — the SC1/SC2/SC3/SC4 cases above, with the base-dir fixture (`base/data` + sentinel) and a `mintHostile()` helper built on the `python3 tarfile … USTAR_FORMAT` idiom (`test/restore-overwrite.test.mjs:441-452`).
- [ ] Re-mint helper must recompute the **per-entry** sha256 of any rewritten `.ndjson` and update `manifest.tables[].sha256`/`rows`, otherwise the run refuses `restoreShaMismatch` and the test asserts nothing (learned the hard way in the probe — see §Code Examples).
- [ ] Static-slice assertion that the validator name never appears in `restoreInstanceUnit`'s body (Pitfall 1's guard).
- [ ] No framework install needed — `node:test` is built in.

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Unchanged; the finding's precondition is `restore_operator` + `backup_operator` role possession |
| V3 Session Management | no | Session revocation on DR unchanged |
| V4 Access Control | yes (asserted, not built) | The tier boundary stays where it is: upload = `RESTORE_USE`, overwrite = `BACKUP_MANAGE` (`server.js:12310`, `:12679` evidence lines from the audit). This phase must not weaken or duplicate it |
| V5 Input Validation | **yes — the whole fix** | Allow-list shape validation of every archive-controlled identifier before it is used in a path: flat uid for `id`, `files|logos/<uid>` for `path`, prefix⇄flag agreement, refusal keyed before any side effect |
| V6 Cryptography | no | sha256 verification untouched |
| V12 Files and Resources | **yes** | Path containment for writes: destinations are built only from validated components (`prefix`, `id`), never from raw archive strings; the extraction-side `contained()` realpath discipline stays as-is |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Manifest-controlled path traversal into `path.join` (`id: "../../esc-probe"`) → arbitrary file write / code persistence at next boot | Tampering / Elevation of Privilege | Flat-uid allow-list; dest from validated `{prefix, id}`; refusal before any copy (SC1/SC2) |
| Cross-destination sneak: `path` says `files/…` but the `logo` flag routes the copy into `logos/` (or vice versa) | Tampering | D-02 prefix⇄flag agreement, refused keyed |
| Arbitrary-file read into `DATA_DIR` via a hostile copy **source** (`row.path`) | Information Disclosure | D-07: source rebuilt as `staging/<prefix>/<id>` from validated components |
| Flag laundering: attach `missingBlob`/`pathEscaped` to a hostile row to be filtered out of the plan | Tampering | D-01: validate every row **before** the flag filter |
| Trusting a path-keyed manifest lookup without an entry to back it | Tampering | Already mitigated in the instance DR plan (path-keyed → extraction completeness + entry gate); kept unchanged, covered by SC3 |
| Doc-derived id later used in an unlink (`Finding A`) | Tampering / Availability | **Out of scope, recorded** — see §Findings beyond SEC-02; candidate for SEC-06+/182 follow-up |

## Documentation handoffs

1. **Canonical:** `docs/DEPLOY.md` §9, appended to the scope-tier paragraph (`:1169-1182`). Proposed one-sentence shape (planner trims to taste, must stay truthful per Pitfall 6):
   > *"Manifest shape is checked when an overwrite consumes the archive, not at upload: an archive whose manifest lists a blob id or path that is not a flat `files/<uid>` / `logos/<uid>` entry uploads and previews normally, and its workspace or project overwrite is then refused with a keyed failure (`restoreBlobEntryRejected` / `restoreBlobFlagMismatch`) before any file is copied — instance disaster-recovery archives are exempt by design, since their manifests legitimately carry `DATA_DIR`-relative ids and paths."*
2. **EN mirror:** `docs/wiki/en/deploy-backups-restore.md:126-145`. **FR mirror:** `docs/wiki/fr/deploy-backups-restore.md:134-…` (FR glossary: `docs/i18n-fr-glossary.md`). Canonical-first, then run `test/wiki-*.test.mjs`.
3. **CHANGELOG:** do **not** edit. Queue the verbatim `3.29.0` bullet in the plan SUMMARY (179-02 precedent, `test/release-identity.test.mjs` pins the first heading).
4. **No locale work** (`src/locales/*.json` ×5 untouched) — see A3.

## Sources

### Primary (HIGH confidence)
- Live tree, read this session: `export/restore.js` (gate/reader `:86-200`, manifest check `:445-468`, staging `:470-507`, blob plans `:1063-1071`/`:1789-1799`/`:2352-2391`, project branch `:1778-1879`, overwrite unit `:1923-2400`, extraction `:2667-2758`, DR unit `:2791-3376`), `export/backup.js` (`:497-571`, `:840-900`), `server.js` (`:1309`, `:12390-12430`, `:13075-13111`, `:15539-15631`), `src/pages/backup.js:855-880`, `src/actions/actions.js:5216-5241`, `package.json:1-40`, `test/restore-overwrite.test.mjs`, `test/restore-security.test.mjs`, `test/restore-instance.test.mjs`, `test/error-codes.test.mjs`, `docs/DEPLOY.md:1063-1200`, both wiki mirrors.
- Probes run this session against the real modules (scripts under `/tmp/opencode/`, deliberately not committed): `probe-instance-manifest.mjs` (manifest shapes), `probe-escape.mjs` (pre-fix escape reproduced), `probe-pathtry.mjs` (path channel already refused), `probe-docid.mjs` (adjacent unlink channel).
- Audit evidence: `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` §F2 (trace, payload, observed reproduction), `candidates/w2r2-restore-archive.json` (root cause + remediation text).
- Planning artifacts: `.planning/phases/180-restore-containment/180-CONTEXT.md`, `.planning/REQUIREMENTS.md` §SEC-02, `.planning/STATE.md`, `.planning/ROADMAP.md` §Phase 180, `179-RESEARCH.md`, `179-REVIEW-DISPOSITION.md` (WR-03), `179-02-SUMMARY.md` (CHANGELOG/falsifiability conventions).

### Secondary (MEDIUM confidence)
- None used — no web or external documentation was consulted for this phase.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack / change surface: HIGH — every line cited was read this session; the four `manifest.files` consumers were enumerated by grep.
- Architecture (gate placement, refusal transport): HIGH — the refusal funnel (`failWith` → run row → client mono text) was read end-to-end, and the pre-fix escape was reproduced and fixed-in-theory against measured behaviour.
- Pitfalls: HIGH — P1/P2/P3 are each backed by a source read or a probe output; P5/P6 by existing house precedents.
- Out-of-scope findings: HIGH for the reproduction (probe output quoted), MEDIUM on disposition (owner decision by milestone rule).

**Research date:** 2026-12-14
**Valid until:** stable — the codebase moves by phase; re-verify line numbers if any of phases 181/182 land first (they touch `mcp.js` / `server.js`, not `export/restore.js`, so drift risk is low).
