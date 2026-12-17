---
phase: 179-backup-scope-filtering
reviewed: 2026-12-14T10:30:00Z
reviewer: gsd-code-reviewer (adversarial)
head_commit: 62d4e0bc
diff_base: bdfc4ba5
depth: deep
files_reviewed: 6
files_reviewed_list:
  - export/backup.js
  - test/backup-export.test.mjs
  - test/restore-import.test.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/fr/deploy-backups-restore.md
findings:
  critical: 1
  warning: 5
  info: 10
  total: 16
status: findings_open
verdict: findings_open
---

# Phase 179: Code Review Report

**Reviewed:** 2026-12-14T10:30:00Z
**Depth:** deep
**Files Reviewed:** 6
**Status:** findings_open (one high/critical-tier access-control finding on the overwrite restore path; robustness + info notes)

## Summary

The SEC-01 fix is correct and well-scoped. I traced the writer seam, the scoped PASS-1
loop, the manifest/tar/restore-skip-report data flow, the download-route tier gate it mirrors,
and the two DR restore paths that consume `instance_roles`. The core security contract holds:

- **Fail-closed:** `tablesForScope(kind)` (`export/backup.js:145-149`) matches `'instance'`,
  then `'workspace'|'project'`, and throws on every other value. Strict `===` means `null`,
  `undefined`, `''`, numbers, arrays and foreign strings all throw — never a default table set.
  Verified via source read and by the unit pin (`test/backup-export.test.mjs:722-745`) that
  exercises `galaxy`/`undefined`/`null`/`''`.
- **Instance branch un-narrowed:** `if (kind === 'instance') return TABLES;` returns the frozen
  array by reference — no filter, spread, sort or re-derivation. Pinned by object identity
  (`tablesForScope('instance') === backup.TABLES`) and by order-sensitive deep-equal against
  `backup.TABLES` on the extracted manifest.
- **No second classification table:** the scoped set is `TABLES.filter(t => t.classification === 'data')`.
  The only name list added is the test-side `CREDENTIAL_TABLES` expectation constant
  (`test/backup-export.test.mjs:181`), which the plan explicitly sanctions.
- **Consistency by construction:** the dump loop (`export/backup.js:841`), the manifest
  (`:896-903`), the tar loop (`:917-919`) and `verifyStagedBackup` (`:387`, iterates
  `manifest.tables`) all consume the same `tables` array, so a scoped archive cannot have a
  manifest/tar/verify disagreement.
- **Failure-funnel placement:** `scopeTables` resolves inside the existing `try` (`:839`),
  so an unknown kind still runs `rmStaging` + `failRun` and returns `{ ok: false }`
  (`:1195-1207`) rather than rejecting. The malformed-scope scheduled path
  (`server.js:4667`, `scope = {}` → `tablesForScope(undefined)` throws) therefore preserves
  the prior returned-failure contract.
- **DR role-wipe footgun ruled out:** `restoreInstanceUnit` deletes and rebuilds
  `instance_roles` (`export/restore.js:3247-3255`), which would wipe roles if fed a scoped
  archive that no longer carries `instance_roles`. It is guarded by
  `manifest.scope.kind !== 'instance'` → `restoreTargetMismatch` (`export/restore.js:2923-2927`),
  so the tier boundary does not create a privilege-wipe path.

Focused suites: `node --test test/backup-export.test.mjs test/restore-import.test.mjs` →
**29 tests / 29 pass / 0 fail**. `npx eslint` and `npx prettier --check` on all three files →
exit 0. Working tree clean (`git diff HEAD` empty for `export/backup.js` and `export/restore.js`;
zero restore hunks as required).

I found **no critical finding against the SEC-01 writer fix itself** (the writer-side narrowing is correct, fail-closed, and pinned). The single critical-tier finding is on the **restore *overwrite* path's** access control, discovered during this review's restore-engine trace and later corrected by an independent validator (see CR-01). The warning finding is a regression-coverage gap in the new SC3 compatibility test's fixture construction (it hashes its own crafted output, so it cannot detect a re-tar that diverges from intent). The rest are low/info quality observations.

> **Correction note (post-validation).** An earlier draft of this review reported the restore-access finding as `PS-179-01` attributed to a `restore_operator` principal on `POST /api/backup/restore`. That framing was **wrong** and is superseded by CR-01 below: the reachable vector is a `backup_operator` (instance role granting `CAP.BACKUP_MANAGE`) on `POST /api/backup/restore/overwrite`, and import-as-new cannot reach the payload (its workspace branch creates a new workspace and never reads `targetWorkspaceId`). The original Q&A analysis body is retained intact below; where it names the route/principal incorrectly, this note and CR-01 are authoritative.

## Critical Issues

### CR-01: Workspace-scope overwrite restore has no live-membership gate — archive roster verbatim-injects members and uncapped roles into any workspace

**File:** `server.js:12674` (`POST /api/backup/restore/overwrite`), `server.js:12766-12774` (membership gate), `export/restore.js:2224-2248` (roster replace)
**Issue:** A holder of the `backup_operator` instance role (which grants `CAP.BACKUP_MANAGE`, gated at `server.js:12679`) can overwrite **any** workspace they are not a member of, with a roster taken verbatim from an archive they authored.

- **Principal:** `backup_operator` (instance role → `CAP.BACKUP_MANAGE`), via `POST /api/backup/restore/overwrite`. **NOT** `restore_operator` on `POST /api/backup/restore` — import-as-new cannot reach the payload: its workspace branch creates a **new** workspace and never reads `targetWorkspaceId` (`export/restore.js:1099-1108`).
- **The gate gap:** the live-membership check exists only inside `if (projectScope)` (`server.js:12766-12774`). A **workspace-scope** overwrite (`projectScope === false`) never runs the `select 1 from memberships …` query. `requireWorkspace` (`server.js:7400-7444` — `membershipOf` + `ROLE_RANK`) is the codebase's live-membership funnel for content routes and is **bypassed entirely** by this route.
- **Attacker-authored scope:** the route passes `scope: { kind: 'workspace', id: targetId }` to the unit (`server.js:12814`), and `restoreOverwriteUnit` resolves `srcRow` from the **archive** (`export/restore.js:2127`) while filtering `keptMemberships` on `r?.workspace_id !== scope.id` (`:2224`) with that **caller-controlled** `scope.id` — so every roster row the attacker writes for the target passes.
- **Uncapped role:** `ROLE_OK = new Set(['owner','admin','member','viewer'])` (`:2219`) is admitted with **no ceiling relative to the operator's own role** (`:2225`) — a `backup_operator` who is a `viewer` (or non-member) can inject a `role: 'owner'` row for themselves or any account they control.
- **Verbatim replacement:** `delete from memberships where workspace_id = ?` then verbatim inserts (`:2398-2406`); pre-commit verification is **counts-only** (`:2450-2457`), so injected rows pass. Legitimate members not present in the archive are **wiped**.
- **Doc identity spoofing:** `validMemberIds` is built from the injected roster (`:2251-2253`), so attacker-chosen doc `assignees`/`comments[].memberId` survive (`:2293`, `:2299`).
- **Provenance spoofing:** `provenance: r.provenance ?? 'manual'` (`:2236`) lets a group-synced membership's `group:<guid>` tag be rewritten (interacts with last-owner and owner-mapping paths at `server.js:7921`, `8152`, `8156`).
- **Snapshot also unchecked:** the pre-restore snapshot `runExport({ kind: 'workspace', id: targetWorkspaceId })` (`export/restore.js:2043`) never checks that the operator may *read* that workspace either.

**Severity — HIGH (validated):** a full defeat of an explicit workspace access-control invariant with persistent consequence — full workspace takeover including role escalation to `owner` and doc identity spoofing. Mitigated **below critical** because the principal is an admin-designated instance role (`instance_roles` grant is itself `isInstanceAdmin`-only, `server.js:10807`), not self-service or anonymous.
**Fix:** Apply the `requireWorkspace`-equivalent live-membership check to **all** overwrite scopes (not only `projectScope`); cap archive roster `role` rows against the operator's own role; and re-check membership before the pre-restore snapshot. Do not widen the `restore_operator` principal onto this surface.

> **Resolution (consolidated re-review 2026-12-14, source: 179-REVIEW-RECHECK.md).** Fixed in `66351604`: the membership read moved out of `if (projectScope)` into an unconditional block before lock claim, and archive roster roles are capped at the operator's rank. Independently re-verified end-to-end with no reachable bypass remaining (the pre-fix "snapshot also unchecked" note is closed by construction — the snapshot is not workspace-filtered, so it was never a membership oracle). Kept here as the historical record of the defect as filed.

## Warnings

### WR-01: SC3 pre-fix-compat test hashes its own crafted output — the integrity seam it mirrors is not exercised

**File:** `test/restore-import.test.mjs:578` (`expectedSha256: sha256Hex(crafted)`)
**Issue:** The new `SEC-01: a pre-fix workspace archive ... still imports as-new` case builds
`crafted` in a temp dir and then passes `expectedSha256: sha256Hex(crafted)` — the test hashes
the very file it is about to feed the reader, so the `streamVerifyArchive` sha256 gate
(`export/restore.js:469-472`) is guaranteed to pass regardless of what the re-tar actually
contains. That is acceptable for the case's stated purpose (reader tolerance of the 22-table
shape), but the case's fixture self-check (`manifest.tables.length === 22`,
`operational === 18`) does **not** prove the tar carries the 18 operational `.ndjson`
entries — a bug in `entryNames`/`walk` that dropped, say, `instance_roles.ndjson` would still
let `prefixSkipped.instance_roles === 1` fail loudly, but a bug that silently *swapped* a table's
file for another's would sail through because the hash is self-derived. The fixture is one
`assert` away from proving the tar's entry set equals the manifest's declared table set.
**Fix:** Add a fixture self-check (or, better, assert on the reader's own `archiveCounts`
agreement, which the restore verification at `:1217` already enforces) that the crafted tar's
entry-name set contains `<name>.ndjson` for every declared manifest table, e.g.:

```js
const tarNames = execFileSync('tar', ['tzf', crafted], { encoding: 'utf8' }).trim().split('\n');
for (const t of manifest.tables) {
  assert.ok(tarNames.includes(t.path ?? `${t.name}.ndjson`), `fixture tar must carry ${t.name}.ndjson`);
}
```

This is advisory (the case passes and proves reader tolerance), but without it the case cannot
distinguish "reader tolerated the legacy shape" from "fixture was malformed and reader tolerated
the malformation."

### WR-02: /api/backup/runs legacy taskId branch leaks instance-run metadata (filename/sha256/scope) to non-instance-admins

**File:** `server.js:11956` (runs-history GET), contrasted with `server.js:13094-13097` (download route gate)
**Issue:** The download route enforces `backupDownloadAdminOnly` for `scope.kind === 'instance'` on non-`isInstanceAdmin` users (`server.js:13094-13097`), but the runs-history GET (`server.js:11956`) returns full rows for `BACKUP_MANAGE` **or** `RESTORE_USE` with **no** instance-admin filter on the legacy `taskId` branch. So a `restore_operator` (who cannot download an instance archive) still sees per-run `filename`, `sha256`, and `scope` for instance-tier runs. This is **scope leakage only, not row leakage** — metadata, no archive bytes — so it does not cross the credential boundary, but it is inconsistent with the download gate it guards.
**Fix:** Add a one-line guard on the legacy branch reusing `isInstanceAdmin` to filter instance-scope rows for non-admins (mirroring the `13094` check).

### WR-03: `docs/DEPLOY.md` still asserts a scoped archive "carries no credential or session material" — self-contradicted two sentences later

**File:** `docs/DEPLOY.md:1177-1178` (and EN/FR wiki twins, `docs/wiki/en/deploy-backups-restore.md:133-134`, `docs/wiki/fr/deploy-backups-restore.md:141-143`)
**Issue:** An accurate paragraph now states a scoped archive carries **every workspace's** rows of the four data tables ("dumped in full … cross-workspace included"), and the following sentence now says "treat **every** scoped archive from an earlier release as **credential-bearing**". Between those edits, one bullet survived verbatim and still asserts the opposite: "…which is why a scoped archive carries no credential or session material and its restore imports or overwrites data content only" (`docs/DEPLOY.md:1177-1179`). The unqualified quantifier means an operator reads it as "safe to share" for legacy archives too — immediately contradicted by the next sentence. This is the same operator-facing overstatement IN-01/IN-04 were filed to remove; the fix touched the surrounding sentences but left the offending clause untouched. EN and FR carry the identical clause, so parity is preserved but the defect is preserved with it.
**Fix:** Scope the clause to the current tier boundary, e.g. "a scoped archive **minted by this release** carries no credential or session **table** (its data tables are still dumped instance-wide — see above) and its restore imports or overwrites data content only." Apply identically to the EN and FR wiki twins.

_Source: 179-REVIEW-RECHECK.md (consolidated fix re-review, 2026-12-14); recheck ID WR-01 remapped to WR-03._

### WR-04: Instance-tier metadata visible to any `restore_operator` across the history/stat/preview family — `?all=1` returns instance-scope rows, plus two sibling routes with the same gap

**File:** `server.js:12005-12016` (`visible()` in the `?all=1` branch); `server.js:11716-11745` (`POST /api/backup/restore/stat`); `server.js:12422` (`POST /api/backup/restore/preview`)
**Issue:** The `?all=1` unified cross-task branch admits instance-scope rows for any caller passing the operator gate: `if (scope.kind === 'instance') return true; // covered by the operator gate above` (`server.js:12011`). That gate is `BACKUP_MANAGE || RESTORE_USE` (`server.js:11954`), which a `restore_operator` (RESTORE_USE only) satisfies — so they receive per-run `filename`, `sha256`, `size_bytes`, `checksum_ok`, `gfs_bucket` and derived `label` for every **instance-scope** run, while the legacy `?taskId=` branches now drop exactly those rows for the same principal (`server.js:12096-12104`) and `/api/backup/download` refuses the archive with `backupDownloadAdminOnly` (`server.js:13141-13144`). Two sibling routes expose the same gap to the same principal: `POST /api/backup/restore/stat` (`server.js:11728`) reads run rows by id with **no** `isInstanceAdmin` filter — an existence oracle for an instance archive plus its stored filename; `POST /api/backup/restore/preview` (`server.js:12422`) returns `manifest.scope` and manifest-derived `tables` for an instance-scope archive. Metadata-only (no bytes) — same blast radius as WR-02, hence warning not critical — but the two history surfaces now disagree, and the WR-02 parity comment (`server.js:12086-12096`) reads as if the whole history surface is gated.
**Fix:** Mirror the legacy filter in the `?all=1` branch (`if (scope.kind === 'instance') return isInstanceAdmin(user);`), and explicitly decide the stat/preview question — either add `if (scopeRow?.kind === 'instance' && !isInstanceAdmin(user)) return fail(res, 403, 'backupDownloadAdminOnly', …)` after the run-row read, or record a decision that instance-archive manifest metadata is allowed for `restore_operator` and say so in the WR-02 comment and docs.

_Source: 179-REVIEW-RECHECK.md (consolidated fix re-review, 2026-12-14); recheck ID WR-02 remapped to WR-04; consolidates the recheck's sibling-route detail section._

### WR-05: `GET /api/backup/restore/backups` shows instance-scope rows' filename/sha256 to any `restore_operator` — the fourth sibling surface of the WR-02/WR-04 instance-tier gap

**File:** `server.js:12269` (`GET /api/backup/restore/backups`), `server.js:12277-12282` (select), `server.js:12313,12315` (returned fields)
**Issue:** The restorable-archive list gate is `CAP.RESTORE_USE` only (`server.js:12273`) — no `isInstanceAdmin` tier filter anywhere in the handler (`12269-12321`). Its query selects **no `scope` column**:

```sql
server.js:12278  select id, task_id, trigger, status, started_at, finished_at, duration_ms,
                        size_bytes, sha256, filename, uploaded, ftp_uploaded, smb_uploaded, created_at
server.js:12280   where status in ('succeeded','upload_failed','deleted') or uploaded = 1
```

so every **instance-scope** run row (any `succeeded` instance archive) is listed to a `restore_operator`, with `filename` (`:12313`), `sha256` (`:12315`), `sizeBytes` (`:12314`), `location` (`:12291`), `sources[]` (`:12307-12312`) and the timestamps. Because `scope` is absent from both the query and the payload, the route cannot even distinguish tiers — so the client renders instance archives as ordinary restorable entries in the drawer.

This is the same instance-tier metadata gap WR-02 (`c92ec771`) and WR-04 (`0744b8ca`) closed on the other history surfaces, which now all gate explicitly: legacy `?taskId=` drops instance rows for non-admins (`server.js:12118`), `?all=1` returns `isInstanceAdmin(user)` (`server.js:12038`), `restore/stat` 403s (`server.js:11755`), `restore/preview` 403s (`server.js:13003`), `/api/backup/download` 403s (`server.js:13182`). Counted against the three routes the WR-04 detail enumerated (`?all=1`, `restore/stat`, `restore/preview`), this is the **fourth**; counted across the whole family including WR-02's legacy `?taskId=` branch it is the fifth route-level surface.

Blast radius is **metadata only** (no bytes): an attempt to restore an instance-scope archive still refuses at the scope gate (`restoreScopeUnsupported`, `server.js:12442-12445`), so no restore path opens. Same severity class as WR-02/WR-04 — warning, not critical.
**Fix:** Mirror the `0744b8ca` pattern — add `scope` to the select and drop instance rows for non-admins in the `rows.map` filter, matching `legacyVisibleRows`' drop-never-error posture (`server.js:12118`):

```js
const rows = (await db.all('select …, scope from backup_runs where …')).filter(r => {
  if (!isInstanceAdmin(user)) {
    try { if (JSON.parse(r.scope)?.kind === 'instance') return false; } catch { return false; }
  }
  return true;
});
```

Alternatively 403 the whole route for non-admins when any instance row is present, but the per-row drop matches the sibling history surfaces and keeps the drawer usable.

_Source: pass-2 fix report observation (179-REVIEW-FIX.md:190-193), verified against cc97646f._

## Info

### IN-01: Scoped table dump is whole-table, not scope-filtered — a workspace/project archive still carries every other workspace's rows

**File:** `export/backup.js:447-486` (`dumpTable` — `select * from <name> ...`, no `where workspace_id = ?`)
**Issue:** `dumpTable` dumps the entire table of each data-classified table regardless of
`scope.id`. So a `{ kind: 'workspace', id: 'ws1' }` archive ships `workspaces.ndjson`,
`memberships.ndjson`, `team_members.ndjson` and `invites.ndjson` for **all** workspaces, not
just `ws1` (confirmed: `restore/restore.js` itself documents "The archive table dumps are
instance-wide (86 dumpTable)" at the project branch, and the scoped dump loop at `:841` does
no per-scope filtering). This is **pre-existing Phase 86 behavior and out of SEC-01's scope**
(SEC-01 is narrowly about the eight credential tables), so it is not a phase-179 regression.
However, the amended header bullet (`export/backup.js:14-18`) and the new docs paragraph
(`docs/DEPLOY.md:1169-1179`) read as if a workspace archive is "that workspace's data" —
which overstates the containment a scoped archive actually provides.
**Fix:** Consider a one-line qualifier in the header/docs noting scoped archives carry the
data-classified tables in full (cross-workspace rows included) and rely on restore's per-scope
splice/remap to select the relevant fragment; or track full scope-filtered dumping as a
follow-up requirement. No code change needed to close SEC-01.

### IN-02: `CREDENTIAL_TABLES` test constant omits operational tables that carry identity/linkage material

**File:** `test/backup-export.test.mjs:181`
**Issue:** The test-side expectation list names eight tables but omits `oidc_identities`
(external IdP subject + linkage), `security_log`, `audit_log`, `email_outbox` and the other
operational tables that also carry PII/secret material. This is *not* a coverage hole for the
scoped-archive assertion (the companion `every(t => t.classification === 'data')` and the exact
4-name-set deep-equal at `:201-205` already exclude **all** non-data tables, by name and by
classification), but a future reader may mistake the eight names for "the complete credential
set" and under-scope a new assertion. `oidc_identities` in particular is exactly the kind of
identity-linkage table SEC-01 is about.
**Fix:** Rename to `SENSITIVE_TABLES` (or add a comment stating it is a *sample* of the
credential family, not exhaustive), so the constant's intent matches its use.

### IN-03: Header/doc comment cites `export/restore.js:47-51` for the allow-list but the enforcing code is `:83-85`

**File:** `export/backup.js:141` (`export/restore.js:47-51: single allow-list source of truth`)
**Issue:** `export/restore.js:47-51` is the doc-comment *doctrine* block; the actual
`ALLOWED_TABLE_NAMES = new Set(TABLES.map(...))` is `:83-85`. The citation points at a
comment, not the enforcing line. A maintainer following the citation to verify the
single-source-of-truth claim lands on prose, not code.
**Fix:** Cite `export/restore.js:83-85` (the `ALLOWED_TABLE_NAMES` construction), optionally
keeping the `:47-51` doctrine reference as secondary.

### IN-04: Docs promise a `backup_runs` enumeration but give no query

**File:** `docs/DEPLOY.md:1179`, `docs/wiki/en/deploy-backups-restore.md:136`,
`docs/wiki/fr/deploy-backups-restore.md:145-146`
**Issue:** Plan T-179-06 mitigation states the wiki pair "gives the `backup_runs` query that
enumerates the mirrored ones." The shipped prose says only "review the recorded runs" /
"consultez les runs enregistrés" — no query is present. The operator-facing mitigation is
weaker than the threat register claims.
**Fix:** Either add the concrete query (e.g. a `select … from backup_runs where scope like
'%"kind":"workspace"%' and (uploaded=1 or ftp_uploaded=1 or smb_uploaded=1)`) or downgrade
the T-179-06 mitigation wording to match.

### IN-05: Header bullet claim "identical archive content" for the instance branch is slightly overstated

**File:** `export/backup.js:143-144`
**Issue:** The comment says the instance branch yields "identical archive content," but
`manifest.createdAt = Date.now()` (`:900`) and per-run uniquified filenames make two instance
archives non-identical bytes by construction. The *intent* (identical table set/order/capability)
is correct and pinned; the phrasing "identical archive content" could mislead.
**Fix:** Rephrase to "identical table set, order and capability."

### IN-06: `scopeTokenFor(undefined) === 'instance'` — malformed scope labeled as instance in filenames before failing

**File:** `export/backup.js:619-621` (`scopeTokenFor`), consumed by `archiveName` before the `try` (`:800`, `:960-961`)
**Issue:** A malformed stored scope (`server.js:4667` → `scope = {}`) is labeled with the
`instance` token in the archive filename/label before `tablesForScope(undefined)` throws inside
the `try` and the run fails + cleans staging. Pre-existing behavior, no leak (nothing is
published; staging is removed), but the "instance" labeling of a non-instance run is a small
repudiation wart in failure history.
**Fix:** Optional — have `scopeTokenFor` return an `unknown` token (or have `scopeLabel`/
`archiveName` short-circuit) for kinds outside the allow-list. Not required for SEC-01.

### IN-07: Test extraction paths are fixed sibling names — harmless but not collision-proof by construction

**File:** `test/backup-export.test.mjs:189, 235` (`projects-studio-backup-extract-sec01`, `…-sec01-inst`)
**Issue:** The new cases extract to fixed sibling directories of `DATA_DIR`. Node's runner runs
test files in separate processes each with their own temp `DATA_DIR`, so there is no live
collision; and each case `fs.rmSync`es its dir in `finally`. Noted only because a future edit
that shares a name across files (or runs two cases in-process) would collide silently.
**Fix:** Optional — derive the extraction dir from the temp `DATA_DIR` (e.g.
`path.join(path.dirname(DATA_DIR), \`extract-${crypto.randomUUID()}\`)`).

### IN-08: SEC-01 scope boundary is a writer-side guarantee; the reader tolerates operational tables in scoped archives (recorded contract decision)

**File:** `export/restore.js:598-627` (`readStagedTables`), `export/restore.js:839-841` (`skippedOperational` report)
**Issue:** The reader `extract`s and `count`s operational-table ndjson present in an archive and reports them as `skippedOperational` (`:839-841`), but **never inserts** them (`:574-576` only consumes the 5 data tables). So the SEC-01 boundary is a **writer** guarantee (`tablesForScope` narrows the dump), not a reader rejection: a crafted or pre-fix scoped archive can still carry operational ndjson without being refused. No active disclosure — no credential row reaches a live table — blast radius is limited to the preview metadata + staged blobs that are immediately swept.
**Decision (user, 2026-12-14):** reader tolerance is **kept deliberately** — pre-fix 22-table archives stay importable (SC3 compat) rather than being rejected. The boundary must therefore be recorded **honestly** as writer-side in `SECURITY.md` + the backup docs (do not claim the reader refuses operational tables in scoped archives).

### IN-09: `restore-staging/` and `restore-swap-*` swept only at boot

**File:** `server.js:16130` (`sweepStaleRestoreStaging()` at boot)
**Issue:** Staging trees are only swept at boot, so a crashed preview/restore can leave staged blobs on disk indefinitely. Not route-reachable (served only through the authenticated download route, which streams from run-row truth, and there is no directory listing), so this is a persistence/accidental-exposure wart rather than a live leak — but it becomes a real exposure if `DATA_DIR` is ever served, backed up, or shared.

### IN-10: WR-01's tar entry-set self-check pins set membership, not entry order — the `manifest.json`-first re-tar contract is unenforced

**File:** `test/restore-import.test.mjs:574-580` (new self-check), `test/restore-import.test.mjs:568-572` (re-tar), `export/restore.js:363-383` (`readArchiveEntries`, no entry-0 assertion)
**Issue:** The WR-01 fix re-reads the crafted archive with `tar -tzf` and asserts `tarNames.has(t.path ?? \`${t.name}.ndjson\`)` for every manifest table — a genuine improvement, verified wired (mutating a manifest `path` makes it fail, so it is not a tautology). But it is a **set** membership test: an *ordering* swap (same names, different sequence) still passes. `extractArchive` does not compare manifest order to archive order and extracts a reordered tar cleanly; per-entry integrity is enforced against the manifest, so a name-preserving reorder is tolerated. Separately, the re-tar's stated `manifest.json`-first (entry-0) contract is asserted nowhere: `readArchiveEntries` has no entry-0 check and the SC3 case only needs *some* `manifest.json` entry for `streamVerifyArchive`. Swapping the first two crafted entries keeps the case green.
**Fix:** Pin order as well as membership — assert `tarList[0] === 'manifest.json'` and `assert.deepEqual(tarList.filter(n => declared.includes(n)), declared)` (manifest order) after the existing check.
**Note:** Not exploitable — the crafted tar is self-hashed via `expectedSha256: sha256Hex(crafted)`, so this is a test-only fixture gap. Filed because WR-01's fix advertises the swap scenario as closed, and the ordering variant is not.

_Source: 179-REVIEW-RECHECK.md (consolidated fix re-review, 2026-12-14); recheck ID IN-01 remapped to IN-10._

---

_Reviewed: 2026-12-14T10:30:00Z_
_Reviewer: gsd-code-reviewer (adversarial, deep)_
_Depth: deep_
