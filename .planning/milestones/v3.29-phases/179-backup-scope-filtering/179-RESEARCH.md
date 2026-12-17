# Phase 179: Backup Scope Filtering — Research

**Researched:** 2026-12-14
**Domain:** Hand-rolled zero-dependency Node backup writer (`export/backup.js`) + the dual-engine restore engine that consumes its archives (`export/restore.js`)
**Confidence:** HIGH — every claim below was read out of the live tree this session (source ref `c329f3e2`); no external packages, no web sources, no training-data recollection. The audit (`projects-studio-run-1`, source `bbcac375`) was cross-checked line-by-line against the current tree and **every cited line number still holds**.
**Requirement:** SEC-01 · finding `export/backup.js:runExport.scope-blind-credential-table-dump` (F1 · HIGH)

## User Constraints

**No `CONTEXT.md` exists for this phase** (`.planning/phases/179-backup-scope-filtering/` was empty at research time, and no `179-CONTEXT.md` was found anywhere under `.planning/`). The binding constraints therefore come from `REQUIREMENTS.md`, `STATE.md` and the roadmap's success criteria — reproduced verbatim below. The planner must not treat anything in this research as authorization to widen or narrow them.

### Locked by REQUIREMENTS.md (SEC-01, verbatim)

> **SEC-01**: A backup archive created at workspace or project scope carries none of the credential-bearing tables (`users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles`); only instance-scope archives (Super Admin tier) include them — closes finding `export/backup.js:runExport.scope-blind-credential-table-dump`

### Locked by the phase's Success Criteria (verbatim from the roadmap)

1. A workspace- or project-scope archive's manifest lists only data-classification tables — none of `users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles` appears anywhere in the archive.
2. An instance-scope (Super Admin tier) archive still carries the full table set — the DR path is byte-for-byte unchanged in capability.
3. A workspace-scope archive still restores successfully (import-as-new and overwrite) — the fix removes privilege, not function.
4. A named regression test (manifest-content pin) fails against the pre-fix `runExport` — where a workspace-scope archive carries credential tables — and passes post-fix, so the writer and the tier comment cannot drift again.

### Locked by STATE.md ("Key Constraints (this milestone)")

- "**Every fix ships with a regression test that fails without the fix** — a named test pinned against the pre-fix behavior (manifest-content pin for 179, …)"
- "Milestone scope = the 5 high findings ONLY. Mediums/lows and the 8 needs-validation leads stay in backlog (SEC-06+, owner re-raises)."
- "No new deps, no DDL unless a fix requires it, pins discipline as usual (data-a/v/r, verbs, locales ×5)."

### Agent's Discretion (not dictated upstream)

- The exact shape/location of the scope→table-set seam (helper vs inline filter) — recommendation in **Summary → Primary recommendation** and *Pattern 1/Pattern 2* below.
- Whether to export the new seam for direct unit pinning.
- Whether the wiki/CHANGELOG documentation update lands inside this phase or at milestone close (STATE.md implies per-fix docs; AGENTS.md requires end-of-phase doc updates).

### Deferred Ideas (OUT OF SCOPE)

- Retroactive scrubbing of archives already published before the fix (see **Runtime State Inventory** — surfaced as an owner decision, not silently absorbed into this phase).
- Reader-side refusal of pre-fix archives that carry operational tables (see **Alternatives Considered** — rejected, it breaks restoring legitimately old archives).
- Anything from SEC-02..SEC-05 (phases 180–182).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SEC-01 | Workspace/project-scope archives carry no credential-bearing tables; instance-scope unchanged | The entire document. Fix seam at `export/backup.js:814-818`; table classification already exists at `:106-130`; restore tolerance verified at `export/restore.js:598-627`, `:1217-1222`; second sink (mirrors) inherited via `server.js:4676`; regression-pin home is `test/backup-export.test.mjs`; **4 pre-existing pin sites (plus 2 stale comments) must be flipped** — full inventory in *Existing Pins That Must Change*. |
</phase_requirements>

## Summary

The defect is a one-expression gap, not a design flaw. `runExport` collects the archive's table dumps in a single loop that iterates the frozen `TABLES` allow-list unconditionally, and only *afterwards* asks what `scope.kind` is — for the blob walk. The allow-list already carries the classification the fix needs (`classification: 'data'` vs `'operational'`), so the writer can honor the tier boundary the download route draws (`server.js:13037`, instance = "full-credential dump — Super Admin ONLY") with a filter rather than a new mechanism.

Crucially, **dropping every operational table below the instance tier removes zero restore function**. The restore engine already refuses to insert operational-classified tables for *any* scope — it reads them, counts them, and reports them in `summary.skipped` (`export/restore.js:839-841`, `:941-943`, `:1264-1272`, `:2488-2493`). The only operational table any restore path inserts is `instance_roles`, and only in the instance DR unit (`export/restore.js:3084`, `:3315-3320`), which consumes instance-scope archives exclusively — and the DR unit already refuses a workspace-scope archive keyed `restoreTargetMismatch`. So the archive was shipping 18 tables that were, by construction, never restored: pure disclosure surface, including plaintext `webhook_hooks.secret` (`server.js:773`), `users.password_hash` (`server.js:523`), and PII append logs (`security_log`, `audit_log`, `email_outbox`).

**Primary recommendation:** add one pure, exported `tablesForScope(kind)` helper in `export/backup.js` — `instance → TABLES`, `workspace|project → TABLES.filter(t => t.classification === 'data')`, anything else → the existing `unknown scope kind` throw — and replace the lone `TABLES` reference in the PASS-1 loop (`:815`) with it. **Do not** introduce a second credential denylist (the codebase's stated doctrine forbids a second classification table, `export/restore.js:49-51`); **do not** touch `export/restore.js`; **do** flip the four existing pin sites (and the two stale comments beside them) that encode the old 22-table shape — inventory in *Existing Pins That Must Change*.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Decide which tables a given scope's archive may carry | API/Backend — writer (`export/backup.js`) | — | The writer is the only component that knows `scope.kind` *and* writes bytes; the reader must stay permissive for archives minted before the fix |
| Tier enforcement at download | API/Backend — route (`server.js:13094`) | — | Already implemented (Super Admin only for `instance`); unchanged by this phase, and the reason the writer must agree with it |
| Table classification source of truth | API/Backend — `TABLES` / `DATA_TABLES` / `OPERATIONAL_TABLES` (`export/backup.js:106-130`) | consumed by `export/restore.js:85` | Single allow-list shared by writer and reader; the fix must derive from it, never fork it |
| Manifest consumption on restore | API/Backend — `export/restore.js` | — | Iterates `manifest.tables` only, tolerates absent tables (verified) → **no change needed** |
| Archive upload to S3/FTP/SMB mirrors | API/Backend — `export/backup.js:962-1117` | external object stores | Uploads the *already-published* archive bytes → inherits the fix for free |
| Pre-restore snapshot | API/Backend — `export/restore.js:2043` (workspace) / `:2864` (instance) | — | Workspace snapshots become data-only; instance DR snapshots stay full. Both remain valid (see Pitfalls) |
| Restore preview / skip report rendering | Browser/Client (`src/pages/backup.js`) | — | Renders whatever the manifest lists; no locale or shape change required |

## Standard Stack

**No new packages, no new modules, no DDL.** Zero-dependency house standard; the fix is a predicate inside an existing file.

### Core (in-repo assets the plan must build on)

| Asset | Location | Purpose in this phase | Why / verbatim evidence |
|-------|----------|----------------------|--------------------------|
| `DATA_TABLES` | `export/backup.js:106` | The 4 tables a scoped archive keeps | `const DATA_TABLES = ['workspaces', 'memberships', 'team_members', 'invites'];` [VERIFIED: export/backup.js:106] |
| `OPERATIONAL_TABLES` | `export/backup.js:107-126` | The 18 tables a scoped archive must not carry | Entries in order: `'users', 'totp_factors', 'oidc_identities', 'sessions', 'login_challenges', 'recovery_codes', 'security_log', 'audit_log', 'reminders_sent', 'user_notif_prefs', 'push_subscriptions', 'saved_views', 'api_keys', 'webhook_hooks', 'webhook_deliveries', 'email_outbox', 'group_mappings', 'instance_roles'` [VERIFIED: export/backup.js:107-126] — all 8 SEC-01 tables are members |
| `TABLES` (exported, frozen) | `export/backup.js:127-130` | The single classification source of truth; the filter input | `export const TABLES = Object.freeze([` / `...DATA_TABLES.map(name => ({ name, classification: 'data' })),` / `...OPERATIONAL_TABLES.map(name => ({ name, classification: 'operational' })),` / `]);` [VERIFIED: export/backup.js:127-130] |
| `runExport` PASS 1 loop (THE defect site) | `export/backup.js:814-818` | Where the fix lands | `await withSnapshotReads(stagingDir, async ({ read }) => {` / `for (const { name, classification } of TABLES) {` / `const dump = await dumpTable(name, read, stagingDir);` / `tables.push({ name, classification, ...dump });` [VERIFIED: export/backup.js:814-818] |
| `dumpTable` | `export/backup.js:428-467` | Unchanged; proves the dump is a raw `select *` | ``const cols = KEYSET[name];`` … ``? await read(`select * from ${name} order by ${order} limit ?`, [PAGE_SIZE])`` [VERIFIED: export/backup.js:429, 444] |
| `verifyStagedBackup` | `export/backup.js:366-379` | Unchanged; verifies only what the manifest declares | `for (const table of manifest.tables) checks.push(table.path);` [VERIFIED: export/backup.js:368] |
| `RESERVED_ROOT_ENTRIES` | `export/backup.js:533` | Unchanged — built from ALL `TABLES`, instance-walk only | `const RESERVED_ROOT_ENTRIES = Object.freeze(new Set(['manifest.json', ...TABLES.map(t => \`${t.name}.ndjson\`)]));` [VERIFIED: export/backup.js:533] |
| `restore.js` allow-list import | `export/restore.js:73, 85` | Proves reader shares the writer's list (no fork permitted) | `import { backupsRoot, TABLES, runExport } from './backup.js';` / `const ALLOWED_TABLE_NAMES = Object.freeze(new Set(TABLES.map(t => t.name)));` [VERIFIED: export/restore.js:73, 85] |
| Reader doctrine (no second list) | `export/restore.js:47-51` | **Binding constraint on the fix shape** | "the table ∈ the frozen TABLES set imported from export/backup.js (the archive supplies table names as untrusted input — single allow-list source of truth, never a second classification table)" [VERIFIED: export/restore.js:47-51] |
| `streamVerifyArchive` structural gate | `export/restore.js:445-461` | Unchanged; validates `name/classification/rows` per entry, never *which* tables | `t => !t || typeof t !== 'object' \|\| typeof t.name !== 'string' \|\| typeof t.classification !== 'string' \|\| !Number.isSafeInteger(t.rows)` [VERIFIED: export/restore.js:452] |
| `readStagedTables` | `export/restore.js:598-627` | Proves missing-table tolerance | `for (const t of arr(manifest.tables)) {` … `if (fs.existsSync(file)) {` … `/* vanished between existsSync and open — treat as empty */` [VERIFIED: export/restore.js:601-619] |
| Download tier gate + comment | `server.js:13037-13038`, `:13094-13096` | The boundary the writer must honor | "Tiering (D-90-7 / T-90-02): scope.kind === 'instance' is a full-credential dump — Super Admin ONLY, keyed backupDownloadAdminOnly" [VERIFIED: server.js:13037-13038]; `if (scope?.kind === 'instance' && !isInstanceAdmin(user)) {` … `return fail(res, 403, 'backupDownloadAdminOnly', …)` [VERIFIED: server.js:13094-13096] |
| Run-trigger gate (unchanged) | `server.js:11782` | Explains the actor: any `BACKUP_MANAGE` holder, below `isInstanceAdmin` | `if (!(await hasInstanceRole(user.id, CAP.BACKUP_MANAGE))) {` [VERIFIED: server.js:11782] |
| Scheduled fire path | `server.js:4676` | Proves the mirror sink inherits the fix | `const result = await runExport(scope, { taskId: task.id, trigger: 'scheduled', taskName: task.name });` with `scope = JSON.parse(task.scope)` [VERIFIED: server.js:4667, 4676] |
| Manual fire path | `server.js:11890` | Same writer, operator-chosen scope | `const started = runExport(scope, runTaskId ? { taskId: runTaskId, trigger: 'manual', taskName: runTaskName } : undefined);` [VERIFIED: server.js:11890] |
| Restore-side skip report (unchanged) | `export/restore.js:839-841`, `:941-943`, `:1264-1272`, `:2488-2493` | Proves operational tables were never restored below the instance tier | `.filter(t => t.classification === 'operational' && t.rows > 0)` [VERIFIED: export/restore.js:840, 942, 2492] |
| Instance DR rebuild (instance only) | `export/restore.js:3084`, `:3316-3318` | The one consumer of an operational table in any restore | `for (const r of arr(archiveRows.instance_roles)) {` [VERIFIED: export/restore.js:3084]; `instanceRoles: { rebuilt: keptInstanceRoles.length, skipped: instanceRolesSkipped },` [VERIFIED: export/restore.js:3318] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `TABLES.filter(t => t.classification === 'data')` (4 tables) | A `CREDENTIAL_TABLES` denylist (keep `saved_views`, `user_notif_prefs`, `push_subscriptions`, `reminders_sent`, `webhook_deliveries`, `group_mappings`, `email_outbox`, `security_log`, `audit_log`, `oidc_identities`) | **Rejected on three grounds:** (1) success criterion 1 says "manifest lists only data-classification tables"; (2) `export/restore.js:47-51` forbids a second classification table outright; (3) it buys zero function — those tables are never restored below the instance tier (`:840/942/2492`), while `security_log`/`audit_log`/`email_outbox`/`user_notif_prefs`/`push_subscriptions` are PII, so keeping them re-opens a disclosure surface narrower only in name |
| Writer-side filter (chosen) | Reader-side refusal in `streamVerifyArchive` (refuse a workspace manifest that lists operational tables) | **Rejected:** it would make every pre-fix archive un-restorable, violating the spirit of criterion 3 (function preserved) and the DR escape hatch. Writer-only matches the audit's remediation and keeps legacy archives readable-and-reportable |
| Exported `tablesForScope(kind)` helper | Inline ternary at `:815` (`const scopeTables = scope.kind === 'instance' ? TABLES : TABLES.filter(...)`) | Inline is the smallest diff (audit's own suggestion) but is only pinnable behaviorally through a full export. The helper costs 4 lines, gives a pure unit pin, and centralizes the unknown-kind throw. Either is acceptable; helper recommended |
| Filter at `dumpTable` predicate | — | **Rejected:** `dumpTable` writes one file per call and has no scope; adding a scope parameter threads state through a function whose contract is "dump this allow-listed table" |

**Installation:** none — zero-dependency project, no npm packages added or removed.

## Package Legitimacy Audit

Not applicable — this phase installs **zero external packages**. No `package.json` change of any kind (STATE.md: "No new deps"). No legitimacy check required.

## Architecture Patterns

### System Architecture Diagram

```
                       ┌─────────────────────────── writers of scope ───────────────────────────┐
  POST /api/backup/runs (operator, BACKUP_MANAGE)                                         scheduled sweep
  server.js:11772 → gate :11782 → body scope {kind,id}                                     server.js:4667
        │                                                                                      │
        └──────────────────────────────┬───────────────────────────────────────────────────────┘
                                       ▼
                          runExport(scope, meta)   export/backup.js:765
                                       │
                    claimRun (sync, D-10) ──▶ emitRunEvent('start')
                                       │
                          ┌────────────▼─────────────┐
                          │  TABLES  (:127-130)      │   ← SINGLE classification source of truth
                          │  4 data + 18 operational │
                          └────────────┬─────────────┘
                                       │  ★ THE DEFECT (fixed here): :815 iterates ALL of TABLES
                                       │    regardless of scope.kind
                                       ▼
              withSnapshotReads(…)  fence open  ── dumpTable(name) ──▶ select * from <name>
                                       │                                  (users.password_hash,
                                       │                                   webhook_hooks.secret, …)
                                       │
                 scope.kind consulted ONLY HERE (:819) ── for the FILE/LOGO walk
                                       │
                                       ▼
                         manifest.json { scope, tables[], files[] }  →  tar  →  self-verify
                                       ▼
                    publish to BACKUPS_DIR (atomic rename) + .sha256 sidecar
                                       ▼
                 destination registry: s3 → ftp → smb   (:962-1117)  ← second sink, same bytes
                                       ▼
        GET /api/backup/download  server.js:13052 → role gate :13061 → TIER GATE :13094
                                     (instance ⇒ isInstanceAdmin ONLY) → stream :13164

  ▼ post-fix shape of the ★ predicate
       scope.kind === 'instance'                → TABLES                           (22 — unchanged)
       scope.kind === 'workspace' | 'project'   → TABLES.filter(data)             (4)
       anything else                            → throw `unknown scope kind`      (unchanged text)
```

### Pattern 1: Derive from the frozen allow-list, never fork it

**What:** the scope→table-set decision is a *projection* of the existing `TABLES` array on its existing `classification` field — not a new constant, not a new array literal.
**When to use:** always, for this phase. The reader imports the same array (`export/restore.js:85`) and its header comment makes the single-source rule explicit (`:47-51`). A second list — even a "just the credentials" one — is the exact drift the doctrine forbids, and would immediately desynchronize the moment SCHEMA gains a table.
**Why it also keeps criterion 2 provable:** returning the `TABLES` reference itself for `instance` means iteration order, entry count, dump bytes and manifest JSON are identical to pre-fix. There is no re-sorting, no spread, no filter allocation on that branch, so the only differences between a pre-fix and post-fix instance archive are the ones that already vary run-to-run (row timestamps, gzip header mtime, the archive's own sha256).

### Pattern 2: Fail closed on an unknown kind before the fence opens

**What:** resolve the scoped table list **before** `withSnapshotReads(...)` is entered, so an unrecognized `scope.kind` cannot dump a single row, open a pg transaction, or take a `VACUUM INTO` snapshot.
**When to use:** in the fix itself. Today the unknown-kind throw lives *after* the dump loop, in the `else` branch of the scope walk (`export/backup.js:858`, `throw new Error(\`backup: unknown scope kind ${scope.kind}\`);`) — i.e. an invalid scope currently still performs a full 22-table dump into staging before failing. Resolving the scoped set first closes that window for free.

**Hard constraint on *where* the resolution goes:** it must sit **inside the existing `try` block, immediately after the four `fs.mkdirSync` calls and immediately before `withSnapshotReads`** (`export/backup.js:797-814`). The `catch` at `:1169-1183` is the *only* thing that runs `rmStaging(stagingDir)` (D-15) and `failRun(err)` and returns `{ ok: false, error }`. A throw hoisted **above** `try` would escape `runExport` as an unhandled rejection instead of a returned failure — breaking the pinned contract at `test/backup-export.test.mjs:240-248` (`run.ok === false`, `stage === 'failed'`, staging cleaned) and the route's error handling. Same for `claimRun`: the claim happens before `try` (`:776`), so an early throw would leak the run claim and wedge every later trigger on `backupRunInProgress`.

### Pattern 3: Pin the archive, not the code path

**What:** the regression test asserts on the extracted `manifest.json` (and, optionally, on the tar entry list), which is the artifact that actually leaves the building — not on an internal boolean.
**When to use:** for criterion 4. `test/backup-export.test.mjs` already has the full apparatus: a temp `DATA_DIR` fixture, `runExport` in-process, host-`tar` listing/extraction helpers (`listArchive`, `extractArchive`, `sha256Hex`, `archivePath` at `:82-95`). The new case is ~10 lines in that file. It fails against pre-fix `runExport` by construction (`manifest.tables.length` is 22 and `classification` includes `'operational'`).

### Recommended Project Structure

No new files. Four files change:

```
export/backup.js                     # ★ the fix: tablesForScope(kind) + PASS-1 loop uses it
test/backup-export.test.mjs          # ★ new manifest-content pin(s); flip the :119 22-table assertion
test/restore-import.test.mjs         # ★ flip 6 skip-report assertions (3 sites) to the new contract
test/backup-restore-fullcycle-e2e.test.mjs   # (optional) end-to-end: scoped archive → import → ok
docs/wiki/{en,fr}/deploy-backups-restore.md  # state the tier boundary (EN+FR same commit — wiki-structure:76 pins the slug-set)
CHANGELOG.md                         # "Security" line under the v3.29 entry
```

### Anti-Patterns to Avoid

- **A second classification table.** `CREDENTIAL_TABLES = ['users', …]` next to `OPERATIONAL_TABLES`. Violates `export/restore.js:47-51`; drifts the first time SCHEMA changes; and the 8-name list in SEC-01 is a *subset* of the 18 operational tables, so a denylist would silently keep `security_log`/`audit_log`/`email_outbox` in scoped archives.
- **Filtering the manifest but not the dump** (or vice versa). The manifest drives `verifyStagedBackup` (`:368`) and the tar (`:891-894`); both iterate the same `tables` array built by the PASS-1 loop, so filtering at the loop is the only single-point change that keeps dump, manifest and tar consistent by construction. Editing `manifest.tables` after the loop would leave orphan NDJSON files in staging.
- **Redacting credential *columns* instead of withholding tables.** The audit mentions it as an alternative; it is strictly worse — it keeps the table rows in the archive (still a disclosure of `users` identities/emails, `instance_roles` grants, session/API-key rows), complicates `verifyStagedBackup` (per-row rewriting after hashing), and needs a second per-table column policy.
- **Touching `export/restore.js`.** Nothing needs it (verified below). Any restore edit expands blast radius on the DR path that criterion 2 protects.
- **Gating the writer on the *requester's* identity.** The route admits any `BACKUP_MANAGE`/`RESTORE_USE` holder (`server.js:11782`) and the archive outlives the request (it is mirrored, listed, and restorable). Scope — not identity — is the durable boundary the download route already encodes.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Knowing which tables are credential-bearing | A hardcoded 8-name list in `backup.js` | `TABLES[].classification` (`:127-130`) | One source, already imported by the reader; `OPERATIONAL_TABLES` also covers PII logs the 8-name list misses |
| Deciding that an archive is acceptable to restore | A new manifest validator | Existing `streamVerifyArchive` (`:445-461`) | Already validates structural shape of every manifest entry; adding scope-content rules there breaks legacy archives |
| Reporting what was skipped | A new report mechanism | Existing `summary.skipped` (`:1264-1272`, `:2488-2493`) | The payload is frozen (`restore-import.test.mjs:587` asserts the exact key set) and the client already renders it |
| Verifying the archive's integrity after filtering | New hashing | Existing `verifyStagedBackup` (`:366-379`) + whole-archive sha256 | Already iterates `manifest.tables`; it will verify exactly the 4 dumped tables with no change |
| Making the streaming/tar layer table-aware | Changes in `tarEntry`/`tarFileEntry` | Nothing — the tar loop iterates the same `tables` array (`:891-894`) | The archive shape follows the collection array automatically |

## Runtime State Inventory

This phase is a **behavioral migration**, not a rename — but the "what still exists in the world after the code changes" question is exactly as sharp: archives minted before the fix remain credential-bearing, on every destination.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| **Stored data — local** | Every `<archive>.tar.gz` already published under `BACKUPS_DIR` (`export/backup.js:80-82`, default `DATA_DIR/backups`, `BACKUPS_DIR` override supported) for a `workspace`/`project` scope still contains all 18 operational tables. Also `BACKUPS_DIR/.snapshots/*.tar.gz` — every pre-restore snapshot taken by the workspace-overwrite path (`export/restore.js:2043`, scope `{kind:'workspace'}`) was scope-blind too. | **No code action** (the fix cannot rewrite published archives — they are immutable by contract, D-88-1). **Owner-visible action:** CHANGELOG "Security" note + wiki guidance to delete/rotate pre-fix scoped archives. Not a success criterion; must not be silently dropped. |
| **Live service config — mirrors** | The same pre-fix bytes were uploaded to S3 / FTP / SMB (`export/backup.js:962-1117`), under `backup-<gfs>/`, `backup-task-<id>/`, `backup-manual/` prefixes, with `.sha256` sidecars. `backup_runs.uploaded/ftp_uploaded/smb_uploaded` flags record which runs left the instance. | **No code action.** Operator guidance: `select id, filename, scope, created_at from backup_runs where uploaded=1 or ftp_uploaded=1 or smb_uploaded=1` filtered to pre-fix `workspace`/`project` scopes names the objects to purge. Document only. |
| **Stored data — run history** | `backup_runs` rows keep `scope` JSON; nothing about table content is persisted, so no row becomes wrong after the fix. | None. |
| **OS-registered state** | None — verified: no scheduler/launchd/systemd/pm2 surface holds archive content; the scheduler fires `runExport` in-process (`server.js:4676`). | None. |
| **Secrets / env vars** | None new. The fix touches no env var. (`BACKUPS_DIR`, `DATA_DIR`, `PROJECTS_STUDIO_INSTANCE_NAME` all unchanged.) | None. |
| **Build artifacts** | None — server runs from source; the Vite SPA is untouched by this phase. | None. |

**The canonical question — after every file in the repo is updated, what runtime systems still have the old string cached, stored, or registered?** Answer: **published archives on the local backups filesystem, in `backups/.snapshots/`, and on every configured S3/FTP/SMB mirror.** They cannot be repaired in place (immutability is a contract, D-88-1/D-88-2, and the stored `sha256` would no longer match). This is precisely why the phase's success criteria are forward-looking, and why the doc/CHANGELOG note matters more than it looks: it is the only channel telling an operator that the old copies are the leak.

**One bounded exception worth telling the operator:** `.snapshots/` archives self-purge at 30 days, clocked by file mtime [VERIFIED: export/backup.js:227-235 — `purgeSnapshots(maxAgeMs = 30 * 24 * 3600 * 1000, …)`, `const dir = path.join(backupsDir, '.snapshots');`]. So the pre-fix *snapshot* exposure closes on its own within a month of the fix shipping; the *mirrored* archive exposure does not, because nothing purges remote objects.

## Common Pitfalls

### Pitfall 1: The 22-table pin already in the suite
**What goes wrong:** `test/backup-export.test.mjs:119` asserts `manifest.tables.length === 22` on a **project-scope** export, with the comment `// ALL SCHEMA tables ship` [VERIFIED: test/backup-export.test.mjs:101, 119]. After the fix this assertion is *correct-by-definition* false. An executor that treats it as "the fix broke a test" may roll back the fix.
**Why it happens:** the pin codified the 86-01 decision ("ALL 22 server.js SCHEMA tables ship", `export/backup.js:13-14`) before a tier boundary existed. It is not a bug in the test; it is the old contract, and this phase supersedes it.
**How to avoid:** the plan must state *explicitly* that this line is expected to fail and must be **rewritten in the same commit**, moving the 22-table assertion onto the **instance-scope** test (`test/backup-export.test.mjs:159-171`, which currently asserts only blob entries) and asserting `tables.length === 4` + `every(t => t.classification === 'data')` on the project-scope test.
**Warning signs:** an executor writing `assert.equal(manifest.tables.length, 22)` back in, or loosening it to `>= 4`.

### Pitfall 2: The restore skip report's contract changes silently
**What goes wrong:** three tests in `test/restore-import.test.mjs` assert that a workspace/project restore's `summary.skipped` lists the operational tables that shipped in the archive:
- `:335` `assert.equal(skippedTables.users, 2, 'operational users rows counted, never inserted')` and `:336` the same for `instance_roles` (test declared at `:254`);
- `:564-565` the project-scope twin (test declared at `:492`);
- `:595-596` the mixed-archive twin, plus the comment at `:588-589` "the operational family (per the frozen TABLES classification) is complete" (test declared at `:580`).

[VERIFIED: test/restore-import.test.mjs:335-337, 564-566, 590-597]
**Why it happens:** `summary.skipped` is derived **from the manifest** (`export/restore.js:839-841`, `:941-943`), so a manifest with no operational tables yields an empty skip list. The *payload shape* is unchanged and still frozen (the key assert at `:587`), and the negative DB-count assertions at `:572-575`, `:606-610` keep passing (nothing was ever inserted).
**How to avoid:** plan these as **contract updates, not fixes**: rewrite the three sites to assert the new truth and keep the negative-count assertions untouched (nothing was ever inserted — those assertions still hold and still matter). See *Existing Pins That Must Change* for the exact line-by-line inventory, including the two stale comments (`:559-561`, `:588-589`) that assert "operational rows are reported for any scope" and must be rewritten with the pins. The new expected content is: `summary.skipped` contains **only** `invites`, because invites is a *data* table whose rows are reported separately by the import unit — `skipped: [...plan.skippedOperational, ...(plan.invitesSkipped > 0 ? [{ table: 'invites', rows: plan.invitesSkipped }] : [])]` [VERIFIED: export/restore.js:1268] — while `plan.skippedOperational` becomes `[]` once the archive carries no operational table. So the pin becomes `assert.deepEqual(skippedTables, { invites: 2 })` plus `assert.equal(skippedTables.users, undefined)`. The frozen key-set assert at `:587` (`['files','memberships','skipped','teamMembers']`) is unaffected and must stay verbatim.
**Warning signs:** weakening the summary-shape assert at `:587`, or deleting the tests wholesale instead of re-pinning them.

### Pitfall 3: Believing a restore-side change is needed for missing tables
**What goes wrong:** an executor adds defensive `?? []` / existence guards to `export/restore.js` "because tables are now missing".
**Why it happens:** the instinct is reasonable, but the tolerance is already there and was verified this session: `readStagedTables` iterates **`manifest.tables`** (not `TABLES`), and a file that is absent is counted as 0 rows without throwing (`export/restore.js:601-619`); the per-table pre-commit verification compares only manifest-declared tables (`:1217-1222`); every consumer reads through `arr(...)` or `archiveRows.X ?? []` (`:2127-2128`, `:2223`, `:2257`, `:2268`, `:2953`, `:3015`, `:3047`, `:3058`, `:3084`).
**How to avoid:** make "no `export/restore.js` diff" an explicit acceptance condition of the plan, with the evidence above as the justification.
**Warning signs:** any hunk in `export/restore.js`.

### Pitfall 4: Breaking the DR path while "keeping it unchanged"
**What goes wrong:** a filter written as `TABLES.filter(t => t.classification === 'data' || scope.kind === 'instance')` (works, but allocates a fresh array and re-derives) or a manifest post-edit that drops the `sha256` field, changes instance table order, or re-serializes `manifest.json` differently → criterion 2's "capability unchanged" becomes unprovable and byte-level assertions elsewhere (`test/pg-matrix.test.mjs:368-376` compares table names/rows/sha256 across engines) get noisy.
**Why it happens:** the temptation to "normalize" while touching the loop.
**How to avoid:** `instance` must return the `TABLES` reference itself (`if (kind === 'instance') return TABLES;`) — same order, same 22 entries, same dump bytes. Pin it: a named case asserting the instance manifest's `tables.map(t => \`${t.name}:${t.classification}\`)` deep-equals `backup.TABLES.map(...)` (i.e. exactly 22, including all 8 SEC-01 names).
**Warning signs:** `manifest.tables.length !== 22` for an instance run; `git diff` showing edits between the snapshot fence and the manifest write.

### Pitfall 5: Filtering after the fence or after the dump
**What goes wrong:** the filter is applied to `tables` *after* the `for` loop ("dump all, then drop from the manifest"). Staging then holds 18 orphan `.ndjson` files, `verifyStagedBackup` only checks manifest entries (so it passes), and the tar loop (`:891-894`) only tars manifest entries (so it also passes) — but the staging tree silently diverges from the manifest, and any future `tar staging/*`-style path leaks.
**Why it happens:** it looks like a smaller diff.
**How to avoid:** filter **at the loop head** (`for (const { name, classification } of scopeTables)`), which is what the audit's remediation shows. Assert it in the test by combining `manifest.tables` with the tar listing (`listArchive`) — the archive must contain exactly `manifest.json` + 4 `<table>.ndjson` + the scope's blobs, nothing else from `TABLES`.

### Pitfall 6: Assuming the mirrors are a separate code path
**What goes wrong:** the plan budgets work for "the S3/FTP/SMB mirror path named as the second sink".
**Why it happens:** the audit names it as a sink, which reads like a second surface.
**How to avoid:** verified — the mirror legs upload the *published local archive file* (`destination` from `:944`, `uploadArchive(provided.config, destination, key, sha256, …)` at `:1081-1091`; FTP/SMB STOR the same variable) **after** the archive is sealed and self-verified. Scheduled runs call the same `runExport` from `server.js:4676` with `JSON.parse(task.scope)`. Nothing to do; state it as inherited and spend the budget on the pins instead.
**Warning signs:** any proposed edit under `export/s3.js`, `export/ftp.js`, `export/smb.js`, or `export/cron.js`.

### Pitfall 7: Forgetting which snapshot scope the overwrite path mints
**What goes wrong:** an executor "discovers" that the pre-restore snapshot's archive is now data-only and treats it as a regression on the safety net.
**Why it happens:** `restoreOverwriteUnit` mints its snapshot with `runExport({ kind: 'workspace', id: targetWorkspaceId }, { trigger: 'manual', localOnly: true })` [VERIFIED: export/restore.js:2043] — so it *is* affected by the filter, while the DR snapshot uses `{ kind: 'instance' }` [VERIFIED: export/restore.js:2864] and is not.
**How to avoid:** verified safe — the snapshot's only automatic consumer is `repairFromSnapshot`, which uses **`manifest.files` only** (blob layer) and never a table (`export/restore.js:1596-1607`); the DB layer is protected by the transaction rollback, not by the snapshot. Record it in the plan as "expected, benign, no change". Note the side benefit: workspace pre-restore snapshots cease to be credential carriers too (they were downloadable/restorable/listable in the backup UI).
**Warning signs:** a plan task that "restores the snapshot's table completeness", or a switch to an `instance` scope for the overwrite snapshot (that would be a *new* disclosure: any `BACKUP_MANAGE` holder could then export a 22-table snapshot through the ordinary trigger).

### Pitfall 8: Putting the resolution outside the `try` (claim leak + rejected promise)
**What goes wrong:** the helper call is placed next to `const runId = claimRun(scope)` above the `try`, because "fail closed before doing any work" reads like it belongs there. Then an unknown `scope.kind` throws out of `runExport`: the `catch` (`:1169-1171`) never runs, so `rmStaging` and `failRun` are skipped, the run claim from `:776` is never released, and the route receives a rejected promise instead of `{ ok: false, error }`.
**Why it happens:** two "fail closed early" instincts collide — early validation and the run-claim/staging lifecycle, which is what actually defines the failure contract here.
**How to avoid:** place `const scopeTables = tablesForScope(scope.kind);` **inside the existing `try`, after the four `fs.mkdirSync` calls, immediately before `withSnapshotReads`**. The dump loop is already inside the `try`, so it is a two-line insertion at the same indentation, and every failure path stays inside the established funnel.
**Warning signs:** the unknown-kind test (`test/backup-export.test.mjs:240-248`) reports an unhandled rejection or a non-`failed` stage; a subsequent export run returns `backupRunInProgress` in a fresh process.

## Existing Pins That Must Change

These are **pre-existing assertions that encode the old 22-table contract**. They are expected to go red the moment the fix lands, and the plan must own them explicitly — an executor that reads a red suite as "the fix broke something" will revert the fix.

### Must be rewritten (they assert the leaked shape)

| # | Site | Current text | Why it breaks | Required change |
|---|------|--------------|---------------|-----------------|
| 1 | `test/backup-export.test.mjs:119` | `assert.equal(manifest.tables.length, 22); // ALL SCHEMA tables ship` — on a **project**-scope run (`:101` `runExport({ kind: 'project', id: 'p1' })`) | Post-fix a project archive carries 4. The pin is correct-by-definition false | `assert.equal(manifest.tables.length, 4)` + `every(t => t.classification === 'data')` + absence of the 8 SEC-01 names. **Move the 22 pin to the instance case** (`:159`), where it remains true |
| 2 | `test/restore-import.test.mjs:336-337` | `assert.equal(skippedTables.users, 2, …)` / `assert.equal(skippedTables.instance_roles, 1, …)` — test `:254`, archive minted by `runExport` at `:255` | `summary.skipped` is derived from `manifest.tables` (`export/restore.js:840`); the archive no longer carries those tables, so they cannot be reported | Assert both are **absent** (`assert.equal(skippedTables.users, undefined)`). Keep `:338` `invites === 2` and `:339` the `users` row-count negative |
| 3 | `test/restore-import.test.mjs:564-565` **+ comment `:559-561`** | project-scope splice: `users === 2`, `instance_roles === 1`; the comment states "the operational rows are reported for **any** scope" | Archive minted by `runExport` at `:511`; the comment becomes false | Assert absent; keep `:566` `invites === 2`; rewrite the comment to "no operational table ships below the instance tier, so none is reported" |
| 4 | `test/restore-import.test.mjs:595-596` **+ comment `:588-589`** | mixed archive: `users === 2`, `instance_roles === 1`; the comment states "the operational family (per the frozen TABLES classification) is complete" | Archive minted by `runExport` at `:581` | Assert absent; keep `:597` `invites === 2`; rewrite the comment |

[VERIFIED: test/backup-export.test.mjs:101, 119; test/restore-import.test.mjs:255, 336-339, 511, 559-566, 581, 588-597]

### Verified non-breaking — the plan must **not** touch these

| Site | Assertion | Why it still holds |
|------|-----------|--------------------|
| `test/backup-export.test.mjs:120` | `every(t => t.sha256 && t.rows >= 0 && (t.classification === 'data' \|\| t.classification === 'operational'))` | Every surviving entry is still a classified table with a hash; the disjunction is satisfied by `'data'` alone |
| `test/backup-export.test.mjs:113`, `:121` | `entries.includes('workspaces.ndjson')`; `find(t => t.name === 'workspaces').classification === 'data'` | `workspaces` is a data table and stays |
| `test/backup-export.test.mjs:139-157` | workspace blob set `['f1','f2','lg1']` | Exercises `manifest.files` only — no table assertion |
| `test/backup-export.test.mjs:240-248` | unknown-kind run fails closed + staging cleaned (`run.ok === false`, `stage === 'failed'`, no `backup-*` staging dirs) | Still holds **provided the resolution stays inside the existing `try`** (immediately before the fence): the message is identical, the `catch` at `:1169-1171` still runs `rmStaging` + `failRun`, and the mkdir'd staging dir is removed → `filter(...).length === 0` passes. Hoisting above `try` would break this — see *Pattern 2* |
| `test/restore-import.test.mjs:339`, `:572-575`, `:606-610` | NEGATIVE DB row counts (`users`=2, `instance_roles`=1, `sessions`=0, `audit_log`=0, `invites`=2) | Nothing was ever inserted from an operational table — fewer tables in the archive can only reinforce these |
| `test/restore-import.test.mjs:587` | frozen summary key set `['files','memberships','skipped','teamMembers']` | Shape is unchanged; only `skipped`'s *contents* shrink |
| `test/pg-matrix.test.mjs:353-376` | pg-vs-sqlite manifest parity | Both engines receive the same filtered list, so the comparison stays like-for-like |
| `test/backup-restore-fullcycle-e2e.test.mjs:186,206` / `test/restore-s3-e2e.test.mjs:123` | `>= 1` / `Array.isArray` | Shape-agnostic |

[VERIFIED: test/backup-export.test.mjs:113, 120-121, 139-157, 240-248; test/restore-import.test.mjs:339, 572-575, 587, 606-610]

## Code Examples

### The fix (single seam, `export/backup.js`)

```js
/* ---- Scope-tier table set (SEC-01, Phase 179). The download route draws the
   boundary at scope.kind === 'instance' — "a full-credential dump — Super
   Admin ONLY" (server.js:13037) — so the WRITER must mint archives that agree
   with it: operational/credential tables are the instance tier's payload.
   Derived from the frozen TABLES classification (export/restore.js:47-51:
   "single allow-list source of truth, never a second classification table").
   The instance branch returns TABLES itself — identical order, identical 22
   entries, identical archive content (SC2). */
export function tablesForScope(kind) {
  if (kind === 'instance') return TABLES;
  if (kind === 'workspace' || kind === 'project') return TABLES.filter(t => t.classification === 'data');
  throw new Error(`backup: unknown scope kind ${kind}`);
}
```

and in PASS 1 — **inside the existing `try`, after the mkdirs, immediately before the fence** (replacing the sole `TABLES` reference at `:815`):

```js
    /* Resolve the scoped set BEFORE the fence opens: an unknown kind must not
       dump a single row (the :858 throw below stays as belt-and-braces).
       MUST stay inside this try — the catch at :1169 is what runs rmStaging
       (D-15) and failRun, and returns { ok: false }. Resolution above the try
       would leak the claimRun and reject instead of returning. */
    const scopeTables = tablesForScope(scope.kind);
    await withSnapshotReads(stagingDir, async ({ read }) => {
      for (const { name, classification } of scopeTables) {
        const dump = await dumpTable(name, read, stagingDir);
        tables.push({ name, classification, ...dump });
      }
```
*Source: `export/backup.js:797-818` (live read) + the audit's remediation block for finding `export/backup.js:runExport.scope-blind-credential-table-dump`. The `for` line and the two following statements are the live text with the iterable swapped — nothing else moves.*

### The regression pin (criterion 4) — `test/backup-export.test.mjs`

```js
/* SEC-01 (Phase 179): the writer honors the tier boundary the download route
   draws (server.js:13037). Fails against pre-fix runExport (22 tables, all
   classifications); passes post-fix. */
const CREDENTIAL_TABLES = ['users', 'totp_factors', 'recovery_codes', 'api_keys', 'webhook_hooks', 'sessions', 'login_challenges', 'instance_roles'];

test('SEC-01: a workspace-scope archive carries data-classification tables only (tier boundary)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'workspace', id: 'ws1' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-sec01');
    extractArchive(archivePath(run), into);
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      assert.ok(manifest.tables.every(t => t.classification === 'data'), 'no operational table ships below the instance tier');
      assert.deepEqual(manifest.tables.map(t => t.name).sort(), ['invites', 'memberships', 'team_members', 'workspaces']);
      for (const name of CREDENTIAL_TABLES) {
        assert.ok(!manifest.tables.some(t => t.name === name), `${name} absent from the manifest`);
        assert.ok(!listArchive(archivePath(run)).includes(`${name}.ndjson`), `${name}.ndjson absent from the archive`);
      }
    } finally {
      fs.rmSync(into, { recursive: true, force: true });
    }
  })();
});
```
*Source: helper apparatus and idioms copied from the live file (`archivePath` `:92-95`, `extractArchive` `:85-88`, `listArchive` `:82-84`). `ws1` is seeded in `before()` at `:65-72` with two doc files and a logo, so the case also proves blobs still flow.*

### The criterion-2 pin (instance unchanged)

```js
test('SEC-01: an instance-scope archive still carries the full 22-table set (DR capability unchanged)', () => {
  return (async () => {
    const run = await backup.runExport({ kind: 'instance' });
    assert.equal(run.ok, true, `runExport failed: ${run.error}`);
    const into = path.join(DATA_DIR, '..', 'projects-studio-backup-extract-sec01-inst');
    extractArchive(archivePath(run), into);
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
      assert.deepEqual(
        manifest.tables.map(t => ({ name: t.name, classification: t.classification })),
        backup.TABLES.map(t => ({ name: t.name, classification: t.classification })),
        'instance scope is the TABLES array verbatim — order included',
      );
      assert.equal(manifest.tables.length, 22);
    } finally {
      fs.rmSync(into, { recursive: true, force: true });
    }
  })();
});
```

### Criterion 3 (restore still works) — no new code, one explicit case

The two halves are already covered by live suites that will run against the *new* archives: `test/restore-import.test.mjs:254` (import-as-new of a `runExport` workspace archive) and `test/restore-overwrite.test.mjs:213` / `:504` (overwrite from `runExport` workspace and project archives). Add one explicit end-to-end case (cheapest home: `test/backup-restore-fullcycle-e2e.test.mjs`, which already asserts `preview.data.tables` presence at `:186`) that exports a workspace, imports it as-new, and asserts `ok: true` **and** that the restored doc's projects/tasks/files survived — so criterion 3 has a named pin rather than only inherited coverage.

### Compatibility pin worth adding (cheap, high value)

`readStagedTables` tolerates any manifest shape, so a **pre-fix 22-table workspace archive must still import**. After the fix no live suite produces such an archive (`runExport` is the only mint), so this becomes unpinned. `test/restore-import.test.mjs:426-446` already demonstrates the "hand-edit the extracted manifest, re-tar" idiom (`manifest.tables.find(t => t.name === 'workspaces').sha256 = sha256Hex(wsFile)` [VERIFIED: test/restore-import.test.mjs:446]) — reuse it to append an `operational` entry and assert the import still succeeds with that table reported in `summary.skipped`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| "ALL 22 server.js SCHEMA tables ship" in every archive, at every scope | Operational/credential tables ship only in instance-scope archives | this phase | The archive's content now agrees with the download route's tier gate; a `backup_operator` can no longer obtain `users`/`totp_factors`/`webhook_hooks` rows via a workspace-scope run |

**Deprecated/outdated:**
- `export/backup.js:13-14` — the header comment "classification-tagged data\|operational, ALL 22 server.js SCHEMA tables ship" becomes false for scoped archives. It must be amended in the same commit; leaving it is exactly the drift criterion 4 is written against ("the writer and the tier comment cannot drift again").
- `test/backup-export.test.mjs:119` `// ALL SCHEMA tables ship` — same, move to the instance test.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `[ASSUMED]` "Data-classification only" (4 tables) is the intended reading of criterion 1, rather than "at minimum those 8 names" | Alternatives Considered / Summary | If the owner wanted to retain *non-credential* operational tables (`saved_views`, `user_notif_prefs`, `push_subscriptions`, `reminders_sent`, `group_mappings`, `webhook_deliveries`, `email_outbox`, `security_log`, `audit_log`, `oidc_identities`) for some future restore feature, this fix removes them. Mitigation: they are never restored today (`export/restore.js:840/942/2492`), so nothing observable changes — but the archive shrinks more than a minimal reading requires. **Worth one confirmation at plan/verify time.** |
| A2 | `[ASSUMED]` Pre-fix archives on disk and on S3/FTP/SMB are **out of scope** for this phase (document-only) | Runtime State Inventory | If the owner expects the fix to recall/scrub published archives, this phase under-delivers. It cannot be done in code: archives are immutable (D-88-1), and rewriting them would break the stored `sha256`. Surface as an explicit owner note. |
| A3 | `[ASSUMED]` No operator currently depends on downloading an operational table out of a workspace/project archive (e.g. by hand for forensics) | Summary | If they do, the workflow needs an instance-scope run + Super Admin download instead. No code exposes such a dependency (grep: no `users.ndjson`/`totp_factors.ndjson`/`webhook_hooks.ndjson`/`api_keys.ndjson`/`sessions.ndjson` reference exists in `test/`, `src/`, `server.js`, `export/`, `docs/`). |
| A4 | `[ASSUMED]` The wiki/CHANGELOG documentation update is in scope for this phase (AGENTS.md: "Mettre à jour la documentation du projet à chaque fin de phase") | Recommended Project Structure | If deferred to milestone close, the plan is one task shorter; the fix and pins are unaffected. |

**If this table were empty:** no `[ASSUMED]` claims. It is not empty — A1 and A2 are genuine owner-facing decisions. Every claim elsewhere in this document is `[VERIFIED: <path>:<lines>]` against the live tree at `c329f3e2`; nothing is `[CITED]` (no external documentation was needed) and nothing rests on training-data recall.

## Open Questions

1. **Does the owner want the 18-name operational set dropped wholesale, or a curated subset retained?**
   - What we know: SEC-01 names 8 tables; criterion 1 says "only data-classification tables"; the reader forbids a second classification list; operational tables are never restored below the instance tier.
   - What's unclear: whether "only data-classification tables" was meant literally or as a shorthand for "the 8 credential tables must go".
   - Recommendation: implement the literal reading (A1). It is the only reading that is simultaneously simple, allowed by the doctrine, and security-complete (the denylist leaves PII logs behind). If the owner later wants `saved_views`/`user_notif_prefs` back, that is an additive change to `OPERATIONAL_TABLES`' classification, not a rework.

2. **Should the phase add the compatibility pin for pre-fix archives?**
   - What we know: nothing in the live suite would catch a regression that rejects a 22-table workspace archive, and `readStagedTables` is permissive by construction.
   - What's unclear: whether it is worth ~40 lines of test for a shape that only pre-fix deployments still hold.
   - Recommendation: add it — the DR escape hatch ("restore the archive you already have") is precisely when old-shape tolerance matters most.

3. **Where does the CHANGELOG line land — this phase or milestone close?**
   - What we know: v3.28's CHANGELOG entry was written at milestone close, aggregating phases.
   - What's unclear: whether v3.29 wants per-phase lines.
   - Recommendation: hand the drafted line to the milestone-close phase; do not block 179's gate on it. The **wiki** pair, by contrast, should land in this phase because `test/wiki-structure.test.mjs:76` pins the bilingual slug set (`assert.deepEqual(slugs.fr, slugs.en, 'EN and FR must expose exactly the same slug set')` [VERIFIED: test/wiki-structure.test.mjs:76]) and `test/wiki-i18n.test.mjs` pins the EN/FR chrome dict against `docs/i18n-fr-glossary.md` — so one-sided editorial drift and chrome drift are both red gates.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | server, writer, test runner | ✓ | v24.21.0 | — |
| `node:sqlite` (`DatabaseSync`, `VACUUM INTO`, `readOnly`) | writer's SQLite snapshot fence | ✓ | built into Node 24 | — |
| host `tar` (GNU tar, `tzf`/`xzf`) | the export suite's round-trip helpers | ✓ | system tar (used by the existing green suite) | — |
| PostgreSQL | pg-matrix parity (`test/pg-matrix.test.mjs:353-376`) — optional/opt-in | ✗ here | — | Suite self-skips without a pg URL; the fix is engine-agnostic (it filters the table list, not SQL) |
| S3 / FTP / SMB endpoints | mirror-wiring suites | in-process sinks only | — | Existing suites spin fake sinks (`test/backup-export.test.mjs:393-424`); no real endpoint needed |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** PostgreSQL (pg-matrix is opt-in and skips without a URL; the parity assertion still compares like-for-like when it does run, because both engines get the same filtered list).

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node --test` (built-in), `--test-concurrency=2`, `--test-timeout=120000` [VERIFIED: package.json `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`] |
| Config file | none — flags inline in `package.json`; 238 `test/*.test.mjs` files present |
| Quick run command | `node --test test/backup-export.test.mjs test/restore-import.test.mjs` |
| Full suite command | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| Carried baseline (v3.28 close) | 3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0 [VERIFIED: .planning/STATE.md:42] |

### Phase Requirements → Test Map

| Req / Criterion | Behavior | Test Type | Automated Command | File Exists? |
|-----------------|----------|-----------|-------------------|--------------|
| SC1 | workspace + project archives: 4 data tables, no `*.ndjson` for any of the 8 credential tables anywhere in the tar | unit (in-process writer + host tar) | `node --test test/backup-export.test.mjs` | ✅ file exists, ❌ case is new (Wave 0) |
| SC1 (unit seam) | `tablesForScope('instance').length === 22`, `…('workspace').every(data)`, `…('galaxy')` throws `/unknown scope kind/` | unit (pure) | `node --test test/backup-export.test.mjs` | ❌ new case |
| SC2 | instance archive manifest === `TABLES` verbatim (22, order included) | unit | `node --test test/backup-export.test.mjs` | ❌ new case (moved from `:119`) |
| SC3 (import) | a post-fix workspace archive imports as-new `ok:true`, doc content intact | integration | `node --test test/restore-import.test.mjs` | ✅ existing cases, ❌ 3 assertions must be re-pinned |
| SC3 (overwrite) | a post-fix workspace and project archive overwrites `ok:true` | integration | `node --test test/restore-overwrite.test.mjs` | ✅ existing — must stay green untouched |
| SC3 (named e2e) | export → preview → import → restored | e2e (in-process) | `node --test test/backup-restore-fullcycle-e2e.test.mjs` | ✅ file exists, ❌ new named case |
| SC4 | the pin above fails pre-fix, passes post-fix | falsifiability | manual: revert the `:815` hunk, run the case, observe red | — (procedure, not a file) |
| (compat) | a pre-fix 22-table workspace archive still imports | integration | `node --test test/restore-import.test.mjs` | ❌ new case (Open Question 2) |
| (unchanged) | dual-engine manifest parity | opt-in | `node --test test/pg-matrix.test.mjs` | ✅ existing — asserts equality only, unaffected |
| (unchanged) | S3/FTP/SMB upload wiring | unit | `node --test test/backup-{s3,ftp,smb}-wiring.test.mjs` | ✅ existing — content-agnostic |

### Sampling Rate
- **Per task commit:** the touched file(s) only — `node --test test/backup-export.test.mjs` for the writer task, `node --test test/restore-import.test.mjs` for the pin-flip task.
- **Per wave merge:** full suite; compare against the carried baseline (3654/3620/0/34) — expect a small positive delta from the new cases and **no new skips**.
- **Phase gate:** full suite green (exit 0, 0 fail) + the falsifiability procedure re-run once, + `npm run lint` and `npm run format:check` clean.

### Wave 0 Gaps
- [ ] `test/backup-export.test.mjs` — **rewrite**: `:119` 22-table assertion moves to the instance case; project-scope case asserts 4 data tables.
- [ ] `test/backup-export.test.mjs` — **new**: SC1 workspace pin (+ project twin), the `tablesForScope` unit pin, the SC2 instance-verbatim pin, and a tar-entry assertion (`manifest.json` + exactly 4 `<table>.ndjson` + scoped blobs).
- [ ] `test/restore-import.test.mjs` — **re-pin**: `:335-337`, `:564-566`, `:590-597` to the new skip-report contract; keep every negative row-count assertion.
- [ ] `test/backup-restore-fullcycle-e2e.test.mjs` — **new**: the named export→import criterion-3 case.
- [ ] `test/restore-import.test.mjs` — **new (recommended)**: pre-fix-shape compatibility case (Open Question 2).
- [ ] No framework install, no shared-fixture work — `test/backup-export.test.mjs`'s `DATA_DIR` + `freshDb()` harness (`:20-79`) already provides everything.

## Security Domain

`security_enforcement` is not disabled in `.planning/config.json` (the key is absent) → this section is required.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Unchanged — no auth surface touched. (Relevant as *exposure*: `users.password_hash` at `server.js:523`, `totp_factors.secret` at `:552`, `sessions.token_hash` at `:573`, `login_challenges.challenge_token_hash` at `:584`, `recovery_codes.code_hash` at `:648`, `api_keys.key_hash` at `:748` were the disclosed material.) |
| V3 Session Management | no | Unchanged — but `sessions` was in the leaked set; the fix removes it from scoped archives |
| V4 Access Control | **yes** | The tier boundary itself: scope-kind filter in the writer, agreeing with the existing `isInstanceAdmin` gate at `server.js:13094`. Pinned by the manifest-content test so the two cannot drift |
| V5 Input Validation | **yes** | `scope.kind` allow-list via `tablesForScope` (fail-closed throw, same message as `:858`); the table names themselves remain gated by the frozen `TABLES`/`KEYSET` allow-list (`:127-160`) — never interpolated from input |
| V6 Cryptography | no | No crypto change; per-table sha256 and the whole-archive digest keep covering exactly what ships |
| V7 PII / data protection | **yes** | Removing `security_log`, `audit_log`, `email_outbox`, `user_notif_prefs`, `push_subscriptions`, `oidc_identities` from scoped archives is the PII half of the fix (these are not in SEC-01's 8-name list but *are* operational) |
| V14 Config | no | No new env var, no new config toggle |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Privilege escalation by artifact: a low-privilege `backup_operator` mints+downloads an instance-grade archive | Information disclosure / Elevation | Writer-side scope filter (this phase). The requester holds only `CAP.BACKUP_MANAGE` (`server.js:11782`), so content — not identity — must be scoped |
| Second sink exfiltration: the same archive on an S3/FTP/SMB share readable by non-`isInstanceAdmin` principals | Information disclosure | Same filter; the mirrors upload the already-published local bytes (`export/backup.js:1081-1091`), so one fix covers all destinations |
| Drift between the stated boundary and the actual bytes | Repudiation / Information disclosure | The manifest-content pin (criterion 4) makes a silent re-widening of the dump a red test, and the `:13-14` header comment is amended in the same commit |
| Scope-blind staging debris (dump-then-filter) | Information disclosure | Filter at the collection loop, not the manifest; asserted by the tar-entry pin (Pitfall 5) |
| Legacy archive replay (pre-fix archives still on disk/mirrors) | Information disclosure | Cannot be fixed in code (immutable archives, `sha256` pinning); surfaced as operator guidance (Runtime State Inventory, A2) |

## Sources

### Primary (HIGH confidence — read from the live tree this session, source ref `c329f3e2`)

- `export/backup.js` — `:13-14` (frozen-decision comment), `:80-101` (paths/staging), `:103-130` (`DATA_TABLES`/`OPERATIONAL_TABLES`/`TABLES`), `:132-161` (`KEYSET`, `PAGE_SIZE`), `:366-379` (`verifyStagedBackup`), `:428-467` (`dumpTable`), `:533` (`RESERVED_ROOT_ENTRIES`), `:765-860` (`runExport` through the scope walk, incl. the defect at `:815` and the unknown-kind throw at `:858`), `:869-904` (manifest + tar), `:944-950` (publish), `:962-1117` (destination registry uploads), `:1169-1181` (catch/fail)
- `export/restore.js` — `:47-51` (single-allow-list doctrine), `:73`/`:85` (imports `TABLES`), `:445-461` (`streamVerifyArchive` structural gate), `:576` (`RESTORE_CONSUMED_TABLES`), `:598-627` (`readStagedTables`, missing-file tolerance), `:839-841`/`:941-943` (`skippedOperational`), `:1217-1222` (per-table pre-commit verification), `:1264-1272` (import summary), `:1596-1607` (`repairFromSnapshot` — blobs only), `:2043` (workspace pre-restore snapshot), `:2488-2493` (overwrite summary), `:2864` (instance DR snapshot), `:3084`/`:3315-3320` (instance role rebuild)
- `server.js` — `:519-540` (`users` DDL), `:548-552` (`totp_factors`), `:572-573` (`sessions`), `:583-584` (`login_challenges`), `:645-648` (`recovery_codes`), `:653` (`security_log`), `:743-748` (`api_keys`), `:758-779` (`webhook_hooks` + plaintext-secret rationale), `:871-877` (`instance_roles`), `:4667`/`:4676` (scheduled fire), `:11772-11802` (run trigger route + gate), `:11890` (manual fire), `:13037-13038` (tier comment), `:13052-13098` (download route + tier gate), `:13164` (stream)
- `test/backup-export.test.mjs` — `:82-95` (helpers), `:98-137` (project-scope test, incl. the `:119` 22-table pin), `:139-157` (workspace-scope test), `:159-171` (instance-scope test), `:240-248` (unknown-kind test), `:393-424` (S3 sink)
- `test/restore-import.test.mjs` — `:254`, `:335-337`, `:426-446`, `:492`, `:564-566`, `:580-597`, `:606-610`
- `test/restore-instance.test.mjs` — `:331-342` (DR refuses a workspace archive keyed `restoreTargetMismatch`)
- `test/pg-matrix.test.mjs` — `:353-376` (dual-engine manifest parity)
- `test/restore-overwrite.test.mjs` — `:213`, `:352`, `:504`, `:684` (overwrite fixtures minted by `runExport`)
- `.planning/REQUIREMENTS.md` — SEC-01, traceability row `SEC-01 → Phase 179`
- `.planning/STATE.md` — `:42` (carried baseline), `:46-52` (milestone constraints)
- `.planning/config.json` — no `nyquist_validation`, no `security_enforcement` → both default to enabled

### Secondary (MEDIUM confidence)

- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` § *F1 · HIGH — Workspace- and project-scope backup archives carry the full credential table set…* (`:7-88`) — the audit's trace, conditions, and remediation strategy. Every cited line was re-read in the live tree this session and **all of them still resolve to the claimed construct** (`:106`, `:444`, `:815`, `:819`, `:773`, `:523`, `:552`, `:11772`, `:11782`, `:13037`, `:13094`, `:13164`). The audit's own finding text is treated as research input, not mandate (STATE.md:61).
- `~/security-audit-skill/Projects-Studio/run-1/findings.json` — record `export/backup.js:runExport.scope-blind-credential-table-dump` (JSON detail; not re-parsed line-by-line — the F1 prose block above was the richer source).

### Tertiary (LOW confidence)

- None. No WebSearch, no training-data recollection, no external package documentation was used or needed.

## Metadata

**Confidence breakdown:**
- Standard stack (in-repo assets): **HIGH** — every file/line read this session; quoted verbatim; no external dependency.
- Architecture (where the fix belongs, what restore already tolerates): **HIGH** — the writer's single dump loop and the reader's `manifest.tables`-driven tolerance were both read end-to-end, and the four pre-existing assertions (and two stale comments) that encode the old contract were located by grep and read, together with the ten assertions verified as non-breaking.
- Pitfalls: **HIGH** for P1/P2/P3/P5/P6/P7 (each anchored to a specific live line); **HIGH** for P4 (criterion 2's mechanism is a reference return).
- Scope reading (A1) and legacy-archive disposition (A2): **MEDIUM** — these are owner decisions, flagged rather than asserted.

**Research date:** 2026-12-14
**Valid until:** 30 days (2027-01-13) — but re-read `export/backup.js:103-130` and `:806-860` before executing if the tree has moved past `c329f3e2`; the phase's whole diff lives inside those two ranges.

