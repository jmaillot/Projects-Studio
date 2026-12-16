# Phase 189: Upload Retention + Timer Gate - Research

**Researched:** 2026-12-16
**Domain:** Zero-dependency Node server hardening (upload orphan reaper + workspace-delete binary purge; timer permission gate) over `node:test`
**Confidence:** HIGH

## Summary

Two independent, server-only hardening fixes on `server.js` (requirement SEC-10, `MED-09` and `LOW-09`). MED-09 (`server.js:handleUpload.files-unbounded-retention`) adds bounded retention for uploaded binaries: an injectable-clock orphan sweep at boot + an unref'd daily tick, plus an immediate tag-matched binary purge after both workspace-delete routes commit. LOW-09 (`server.js:timerStart.timer-route-misses-project-perm-gate`) applies the existing `canSeeProject` + `projectPermFor` content-write gate (stored-doc authority, live team ids, `'Can edit'` floor) to `timerStart` below workspace-admin, and extends the close-with-no-entry rule to every time-entry write in `timerWriteStopEntry`.

Every building block already exists in the repo: `FILES_DIR` at `server.js:199`; the Phase 186 workspace tag `uploadTag` / `UPLOAD_ID_RE` / `uploadOwnedBy` at `server.js:1342-1349`; the injectable-clock sweep shape `sweepAbandonedTimers({ nowMs, capMs })` at `server.js:5432`; the `purgeSnapshots` boot + daily unref'd interval block at `server.js:16876-16888`; the single permission ladder `teamsOfMember` / `canSeeProject` / `projectPermFor` / `PROJECT_PERMS` at `server.js:1795-1919`; the `timerKeyedError` helper plus route outcome-marker mapping at `server.js:5210` and `server.js:14880-14891`; and the single stop-entry seam `timerWriteStopEntry` at `server.js:5237`. No new dependency, no DDL, no new error code, no new route.

**The one non-obvious catalogue interaction:** emitting the D-04 refusal through `fail(res, 403, 'projectPermDenied', ...)` makes the static fail-code scanner in `test/error-codes.test.mjs:20-28` require a non-empty `err.projectPermDenied` in **both** `en.json` and `fr.json`; the repository convention (`×5`, all catalogues in the same commit) also adds it to `es.json`, `de.json`, `nl.json`. No such catalogued key exists today — `projectPermDenied` appears in `server.js:2354-2356` as a PUT `refused[]` code only, never as an `err.*` entry (`grep projectPermDenied src/locales/*.json` → 0 hits; `en.json:2482-2492` carries the other `err.*` timer/time keys and no `err.projectPermDenied`). This reuses the existing code identifier (no new error code) and does **not** conflict with D-03's "no new locale keys" clause, which is attached to the MED-09/quota/429 surface; D-04's keyed 403 is the one catalogue emission the phase requires. The dead-key gate stays green because `src/core/i18n.js:249` composes `` `err.${code}` `` and the scanner treats a template head ending in a dot as a prefix (`scripts/i18n-scan.mjs:1363-1369`; contract test `test/i18n-scan.test.mjs:646-652`).

**Primary recommendation:** Put the orphan sweep behind one named helper with injectable `{ nowMs, graceMs }` (recommended: a small importable module for the pure filesystem/age logic so tests can import it without a new HTTP route — see Open Question 1), wire it into boot + an unref'd daily interval, add a post-commit tag-matched unlink helper shared by both workspace-delete routes, gate `timerStart` below admin with an explicit `!project` fail-closed refusal + `canSeeProject` + `projectPermFor(...) >= 'Can edit'` returning `{ permDenied: true }` → `fail(res, 403, 'projectPermDenied', ...)`, and make `timerWriteStopEntry` return `{ change: null }` when the task's project is missing, hidden, or below `'Can edit'` below admin. Add `err.projectPermDenied` to all five catalogues in the same commit. Ship red-first regression tests for MED-09 and LOW-09 (new `test/upload-retention.test.mjs`; extend `test/time-timer.test.mjs` or add `test/time-timer-gate.test.mjs`).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Orphan reaper policy (MED-09)

- **D-01:** Orphan grace window is a fixed **24 hours**. An orphan = a binary in `DATA_DIR/files` whose id appears in no stored workspace doc's `data.files` set and whose file age (mtime) exceeds the grace window. **Every live reference (id present in any stored workspace doc's `data.files`) is never reaped, regardless of age.** Legacy/unprefixed ids are covered by the same rule (unreferenced + old enough → reap). The sweep helper accepts injectable `{ nowMs, graceMs }` options — the `sweepAbandonedTimers` precedent (`server.js:5432`) — so tests drive age without sleeping or backdating files.
- **D-02:** The sweep runs at **boot + an unref'd daily tick** (24h interval), following the `purgeSnapshots` idiom (`server.js:16876-16888`): try/catch inside the callback AND a promise `.catch(logWarn)`, `.unref()`, `logInfo` only when it actually removed something (no per-tick spam).

#### MED-09 cleanup scope

- **D-03:** Scope is **reaper + immediate binary purge on both workspace-delete routes** — the owner `DELETE /api/workspaces/:slug` (`server.js:14298`) and the operator governance workspace delete (`server.js:10770`). After the row purge commits, unlink every binary in `DATA_DIR/files` whose **workspace tag** (`uploadTag(wsId)`, Phase 186 LOW-03 prefix) matches the deleted workspace. Legacy/unprefixed ids cannot be tag-matched and are left to the reaper. **No aggregate per-workspace/per-user upload quota in this phase** (see Deferred Ideas); no new 429 error code, no new locale keys.

#### Timer gate (LOW-09)

- **D-04:** Below workspace-admin, `timerStart` resolves the task's **stored** project (stored-doc authority) and requires `canSeeProject(project, member_id, liveTeamIds)` AND `projectPermFor(project, member_id, liveTeamIds, role) >= 'Can edit'` (live team ids via `teamsOfMember`). Refusal is a **keyed 403 `projectPermDenied`** (PUT-funnel parity, as the finding recommends); the existing `404 timerTaskNotFound` stays only for genuinely missing tasks. A task whose project cannot be resolved is refused **fail-closed** below admin. Admin/owner keep today's behavior (`projectPermFor` returns `'Full access'` for them anyway); the below-admin archived refusal is unchanged. Super-access synthetic memberships (`member_id == null`) stay refused upstream by the existing `timeEntryForbidden` check.
- **D-05:** The gate applies to **every time-entry write below admin**, not just the start task: stop, the switch path's implicit close, and the over-cap `keep` paths all route through `timerWriteStopEntry`. If the running task's project is hidden or the tier fell below `'Can edit'` since the timer started, the timer **closes with NO entry** — the archived/deleted-task pattern already at `timerWriteStopEntry` (`server.js:5237`), never a refused close (refusing stop would leave the timer open — the CR-02 dead end). A switch target must pass the start gate (D-04); a switch away from a now-denied running timer closes it with no entry, then starts the allowed target.

### the agent's Discretion

- Placement/shape/name of the orphan-sweep helper (e.g., next to `sweepAbandonedTimers` or in a module) and the workspace-delete binary purge helper.
- Exact unlink error handling/log wording for the reaper and the delete purge (basename + error code only, never absolute paths — `uploadBinary` precedent).
- Exact refusal message string for the 403 `projectPermDenied` (reuse the existing code; no new error code).
- Whether the reaper logs removed count only or also skipped/failed unlinks.

### Deferred Ideas (OUT OF SCOPE)

- **Aggregate per-workspace/per-user upload quota** (count/byte cap on `POST /w/:slug/files`, 429 key + ×5 locales) — named in the MED-09 finding's remediation but not in this phase's roadmap success criteria (bounded retention = expiry + workspace-delete cleanup). Revisit only if the campaign-close audit re-raises it or the owner promotes it.
- **Env-configurable grace window** — rejected in favor of a fixed 24h constant; the sweep stays test-injectable via options.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-09 | `server.js:handleUpload.files-unbounded-retention` — uploaded files gain bounded retention (orphan/temp files expire; live references never expire). | D-01/D-02 sweep helper + boot/tick wiring grounded in `sweepAbandonedTimers` (`server.js:5432`) and `purgeSnapshots` (`server.js:16876-16888`); D-03 delete-route purge grounded in `uploadTag`/`UPLOAD_ID_RE` (`server.js:1342-1349`) and the two delete routes (`server.js:14309-14325`, `server.js:10768-10828`); unlink discipline grounded in doc-PUT unlink (`server.js:14243-14252`) and `uploadBinary` (`server.js:16034-16042`). |
| LOW-09 | `server.js:timerStart.timer-route-misses-project-perm-gate` — the timer start route enforces the same `projectPermFor` tier the REST funnel enforces. | D-04 predicate ladder (`server.js:1795-1919`, `PROJECT_PERMS` :1894, `EDIT_RANK` pattern :2274), stored-doc authority (`timerStart` already parses `wsRow.doc` :5297), fail-closed undefined-project analysis (below), outcome-marker route mapping (`server.js:14880-14891`), D-05 single seam `timerWriteStopEntry` (`server.js:5237-5277`), locale/error-code contract for the keyed 403 (`test/error-codes.test.mjs:20-28`, `src/core/i18n.js:249`). |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Orphan upload reaper (boot + daily tick) | API / Backend process (`server.js` boot sequence + helper) | Filesystem (`DATA_DIR/files`) | The stored workspace docs are the only reference authority, and the binaries live on the same node's disk; the server process owns both, so an in-process unref'd tick matches every existing sweep (snapshots, restore, timers). |
| Workspace-delete binary purge | API / Backend (`DELETE /api/workspaces/:slug`; `POST /api/auth/operator/workspaces/:id/delete`) | Filesystem (`DATA_DIR/files`) | The tag match needs the deleted workspace's `wsId`, known only inside the route; deletion must run after the DB purge commits, beside the contained logo unlink. |
| Timer start permission gate | API / Backend (`timerStart` + timer POST route outcome mapping) | — | Stored-doc authority; the client cannot be trusted with visibility/tier decisions; the route owns the HTTP status/code shape (`fail()`). |
| Timer stop / switch-close / over-cap-keep entry gate | API / Backend (`timerWriteStopEntry`) | — | Every entry write funnels through this one helper; the rule is close-with-no-entry, so the gate belongs beside the existing deleted-task/archived returns, never in the route. |
| `err.projectPermDenied` catalogue entries | Static catalogue assets (`src/locales/{en,fr,es,de,nl}.json`) | Client `tErr` render (`src/core/i18n.js:248-251`) | The server emits a machine code; the client translates `err.<code>` at the API boundary; parity gates live in tests and the prebuild scan. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js (built-in) | `>=24` (`package.json` engines; host runs `v24.21.0`) | Runtime for `server.js`; native `node:sqlite`, `fs`, `crypto`, `path` | Zero-dependency single-process server — the project adds no runtime library for filesystem/DB work. |
| `node:test` + `node:assert/strict` (built-in) | Node 24 built-in | Test runner and assertions | Every suite in `test/*.test.mjs` runs under `node --test` (`package.json:21`). |
| `server.js` (in-repo) | n/a | All production changes: sweep helper, delete purge helper, timer gate, route mapping | The single server process; helpers are module-level functions there. |
| `src/locales/*.json` (in-repo) | n/a (5 catalogues) | Add `err.projectPermDenied` for the 403 emission | The `err.*` namespace is the catalogue keyed by `fail()` codes (`test/error-codes.test.mjs:20-28`). |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `db-adapter.mjs` (in-repo) | n/a | `db.get`/`db.all`/`db.run`/`db.tx` facade over SQLite (default) and PostgreSQL | Reaper reads all `workspaces.doc` rows via `db.all`; workspace delete keeps its existing `db.tx`; timer helpers stay inside `db.tx(async scope => …)`. |
| `test/helpers/server.mjs` (in-repo) | n/a | Spawn an isolated real server on an ephemeral port with temp `DATA_DIR`; reusable `dataDir` for reboot tests | All HTTP/integration regression cells (upload, delete, timer). |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| In-process sweep helper + boot/daily tick | External cron / systemd-tmpfiles | Rejected: adds ops dependency, has no access to workspace docs, and breaks the house pattern (`purgeSnapshots`, restore reaper, timer abandon sweep all live in the boot block). |
| Workspace-tag prefix match (`uploadTag(wsId)`) | Tag column / index in DB (DDL) | Rejected: the prefix already exists (`server.js:1342-1349`), is deterministic, and needs no migration (project constraint: no DDL unless required). |
| Reusing `projectPermDenied` + adding `err.projectPermDenied` ×5 | New error code (e.g. `timerProjectPermDenied`) | Rejected: D-04 says "reuse the existing code; no new error code" and the PUT funnel already uses `projectPermDenied` (`server.js:2354-2356`); a new identifier would expand the frozen contract and still require ×5 catalogue edits. |
| A test-token internal route to drive the sweep | Importable pure module for the sweep helper | Module avoids a new attack surface and the pass-token pin suite; the route matches the existing `/api/internal/*-pass` pattern if live-server invocation is preferred (see Open Question 1). |

**Installation:**
```bash
# none — zero new dependencies; package.json is unchanged
```

**Version verification:** `package.json:28-30` declares `"engines": { "node": ">=24" }`; `node --version` on this host printed `v24.21.0`; `npm --version` printed `11.19.0`; `package.json:21` defines `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`. No external library is added or upgraded in this phase.

## Package Legitimacy Audit

**No external packages are installed in this phase.** No `npm install`, no new dependency, no registry lookup. The Package Legitimacy Gate is not applicable: the change is limited to in-repo `server.js`, `src/locales/*.json`, and tests.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| — (none added) | — | — | — | — | — | N/A |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

**MED-09 — orphan sweep (boot + daily) and delete purge:**

```
 boot ─────────────────────► ┌──────────────────────────────────────────┐
 daily unref'd interval ───► │ sweepOrphanFiles({ nowMs, graceMs })     │
                             └───────────┬──────────────────────────────┘
                                         │ 1. read reference set
                                         ▼
                 workspaces.doc (ALL rows) ──► set of data.files[].id
                                         │
                                         │ 2. enumerate DATA_DIR/files/*
                                         ▼
                 for each entry id (safe id, regular file):
                    referenced(id)? ── yes ──► KEEP (regardless of age)
                          │ no
                          ▼
                    nowMs - mtimeMs > graceMs? ── no ──► KEEP (within 24h grace)
                          │ yes
                          ▼
                    best-effort unlink ──► ENOENT = ok; other err → logWarn(basename, code)
                          │
                          ▼
                    removed count > 0 ? ──► logInfo only

 DELETE /api/workspaces/:slug (owner)  ──┐
 POST /api/auth/operator/workspaces/:id/delete ──┤
                                                  ▼
                                      db.tx row purge commits
                                                  │
                                                  ▼
                       purgeWorkspaceFiles(wsId):
                         enumerate DATA_DIR/files/*
                         id starts with uploadTag(wsId) + '_'  AND safe-id regex
                           ──► unlink (best-effort, basename + errno log)
                         (legacy/unprefixed ids: never unlinked here → left to reaper)
```

**LOW-09 — timer permission gate (start + every entry write):**

```
POST /api/workspaces/:slug/timer
  requireWorkspace(member) → sameOrigin → strict body → member_id != null (else 403 timeEntryForbidden)
        │
        ├─ action=start ─► timerStart(ctx, taskId, body) [db.tx]
        │       workspaceMissing → 404 workspaceNotFound
        │       already-running same task → idempotent 200 (no gate needed — no write)
        │       task not in stored doc → 404 timerTaskNotFound
        │       below admin?
        │          ├─ no  ─► archived refusal unchanged → switch/start
        │          └─ yes ─► project = stored doc project for task.project
        │                    !project               → { permDenied: true } → 403 projectPermDenied (fail-closed)
        │                    project.archived       → { archived: true }   → 400 TIME_ERR.archived
        │                    teams = teamsOfMember(ws.id, member_id, membership)
        │                    !canSeeProject(project, member_id, teams)
        │                     OR indexOf(projectPermFor(project, member_id, teams, role)) < indexOf('Can edit')
        │                          → { permDenied: true } → 403 projectPermDenied
        │       ── only now: switch-close of open timer → insert new open row → 200
        │
        └─ action=stop ──► timerStop(ctx, body) [db.tx]
                guarded status flip ('stopped')
                timerWriteStopEntry(doc, open, ctx, { stamp, minutes, cap })
                  below admin:
                    task missing OR !project OR !canSeeProject(...) OR tier < 'Can edit'
                      → { change: null }  (timer CLOSES, NO entry, no activity)
                    archived → { change: null } (existing 172-09 rule)
                  admin: unchanged
                → 200 { timer, revision?, updatedAt?, timeChanges? } (no timeChanges when no entry)
```

### Recommended Project Structure

```
server.js                          # sweep helper (+ call sites), delete purge helper (+ 2 call sites),
                                   #   timerStart gate, timerWriteStopEntry gate, timer route mapping
src/locales/en.json                # + "err.projectPermDenied": "<message>"
src/locales/fr.json                # + same key (required by error-codes.test)
src/locales/es.json                # + same key (×5 convention)
src/locales/de.json                # + same key (×5 convention)
src/locales/nl.json                # + same key (×5 convention)
test/upload-retention.test.mjs     # NEW — MED-09 red-first regressions
test/time-timer.test.mjs           # EXTEND (or new test/time-timer-gate.test.mjs) — LOW-09 red-first regressions
```

### Pattern 1: Injectable-clock sweep helper (D-01 / D-02)

**What:** A named helper shaped like `sweepAbandonedTimers`, returning the count of removed binaries, defaulting `nowMs` to `now()` and `graceMs` to the fixed 24h constant; boot calls it before the first tick and schedules an unref'd daily interval with the `purgeSnapshots` error discipline.

**When to use:** Every boot; every 24h tick; tests with injected `{ nowMs, graceMs }`.

**Existing precedent (verbatim):**
```js
// [VERIFIED: server.js:5432-5434]
async function sweepAbandonedTimers({ nowMs = now(), capMs = TIME_MAX_MINUTES * 60_000 } = {}) {
  return (await db.run('update time_timers set status = ? where status = ? and started_at < ?', ['abandoned', 'open', nowMs - capMs]))?.changes || 0;
}
```

**Boot + daily tick template (verbatim):**
```js
// [VERIFIED: server.js:16876-16888]
  const purgedSnapshots = purgeSnapshots();
  if (purgedSnapshots) logInfo(`snapshot purge: removed ${purgedSnapshots} archive(s) older than 30 days`);
  setInterval(
    () => {
      try {
        const n = purgeSnapshots();
        if (n) logInfo(`snapshot purge: removed ${n} archive(s) older than 30 days`);
      } catch (err) {
        logWarn(`snapshot purge failed: ${err?.message || err}`);
      }
    },
    24 * 3600 * 1000,
  ).unref();
```

**Async-interval discipline (verbatim, `restore reaper`):**
```js
// [VERIFIED: server.js:16915-16922]
  setInterval(() => {
    sweepStaleRestoreRuns()
      .then(s => {
        if (s.marked) logInfo(`restore run sweep: marked ${s.marked} stale running run(s) interrupted`);
        if (s.released) logInfo(`restore lock sweep: released ${s.released} stale claim(s)`);
      })
      .catch(err => logWarn(`restore lock reaper: ${err?.message || err}`));
  }, RESTORE_CLAIM_STALE_MS / 4).unref();
```

If the sweep helper is async (it reads `workspaces.doc` via `db.all` and stats files), the interval callback must wrap the promise in `try { sweep().then(...).catch(...) } catch (err) { logWarn(...) }` — D-02 asks for both the inner try/catch and the promise `.catch`. If the pure logic is in an importable module (recommended), the module's helper can be sync (reads supplied `referencedIds` + `filesDir`) while `server.js` supplies the DB-read closure; the rule above still applies to whichever async wrapper the boot wiring calls.

### Pattern 2: Outcome markers + keyed 403 mapping in the timer route (D-04)

**What:** `timerStart` returns a plain outcome object inside `db.tx`; the route is the single place that maps outcomes to HTTP status/code via `fail()`.

**Existing mapping (verbatim):**
```js
// [VERIFIED: server.js:14880-14891]
    const timerOutcome = body.action === 'start' ? await timerStart(ctx, body.taskId, body) : await timerStop(ctx, body);
    if (timerOutcome.workspaceMissing) return fail(res, 404, 'workspaceNotFound', 'Workspace not found');
    if (timerOutcome.taskMissing) return fail(res, 404, 'timerTaskNotFound', 'Task not found');
    if (timerOutcome.archived) return fail(res, 400, TIME_ERR.archived, 'That project is archived');
    if (timerOutcome.none) return fail(res, 409, 'timerNotRunning', 'No timer is running in this workspace');
    if (timerOutcome.overCap) {
      return fail(res, 400, 'timerOverCap', 'This timer ran past the 24-hour cap — keep the time (logs at most 24h) or discard it', {
        timer: timerPayload(timerOutcome.row),
        minutes: timerOutcome.spanMinutes,
        decision: ['keep', 'discard'],
      });
    }
```

**New marker:** have `timerStart` return `{ permDenied: true }` and map it with a static literal code (the static scanner only matches a quoted literal — `test/error-codes.test.mjs:20`):

```js
if (timerOutcome.permDenied) return fail(res, 403, 'projectPermDenied', 'You do not have permission to edit this project');
```

**Ordering inside `timerStart` (grounded in the existing comment, verbatim):**
```js
// [VERIFIED: server.js:5297-5302]
    const doc = JSON.parse(wsRow.doc);
    const task = (Array.isArray(doc?.data?.tasks) ? doc.data.tasks : []).find(t => t?.id === taskId);
    if (!task) return { taskMissing: true };
    const project = (Array.isArray(doc?.data?.projects) ? doc.data.projects : []).find(p => p?.id === task.project);
    if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) return { archived: true };
    const stamp = now();
```
The new D-04 gate goes right after this block and **before** the switch-close branch (`if (open) { … }` at `server.js:5304`), so a denied switch target never closes the running timer and never inserts a row. The idempotent same-task early return sits earlier (`server.js:5295-5296`) and writes nothing; leaving it before the gate is acceptable (see Common Pitfalls P9).

**Where the permission predicates come from (verbatim):**
```js
// [VERIFIED: server.js:1810-1815]
function canSeeProject(p, memberId, memberTeams = []) {
  if (!projectIsPrivate(p)) return true;
  if (!memberId) return false;
  if (Array.isArray(p.members) && p.members.includes(memberId)) return true;
  return Array.isArray(p.teams) && p.teams.length > 0 && memberTeams.some(t => p.teams.includes(t));
}
```
```js
// [VERIFIED: server.js:1894-1899]
const PROJECT_PERMS = ['Can view', 'Can comment', 'Can edit', 'Full access'];

function projectPermFor(p, memberId, memberTeams = [], role = null) {
  if (!p || typeof p !== 'object') return 'Can view';
  if (role === 'owner' || role === 'admin') return 'Full access';
  if (memberId && p.lead === memberId) return 'Full access';
```
```js
// [VERIFIED: server.js:1795-1803]
async function teamsOfMember(wsId, memberId, membershipRow) {
  let userId = membershipRow?.user_id ?? null;
  if (!userId && memberId && wsId) {
    userId = (await db.get('select user_id from memberships where workspace_id = ? and member_id = ?', [wsId, memberId]))?.user_id || null;
  }
  if (!userId || !wsId) return [];
  const rows = await db.all('select team_id from team_members where workspace_id = ? and user_id = ?', [wsId, userId]);
  return rows.map(r => r.team_id);
}
```
The PUT funnel's own rank comparison uses `indexOf(...) < EDIT_RANK` where `EDIT_RANK` is `PROJECT_PERMS.indexOf('Can edit')` (`server.js:2274`); mirror that comparison (rank order is the array order above, so `'Can edit'` index 2, `'Full access'` index 3).

### Pattern 3: Close-with-no-entry in `timerWriteStopEntry` (D-05)

**What:** The single stop-entry seam returns `{ change: null }` for cases where the timer must close without attributing time; the caller's guarded `status` flip has already run and commits.

**Existing code (verbatim):**
```js
// [VERIFIED: server.js:5243-5251]
  const task = (Array.isArray(doc?.data?.tasks) ? doc.data.tasks : []).find(t => t?.id === open.task_id);
  if (!task) return { change: null };
  const project = (Array.isArray(doc?.data?.projects) ? doc.data.projects : []).find(p => p?.id === task.project);
  if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) {
    /* 172-09 / CR-02: refuse the ENTRY, not the CLOSE — identical to the
       deleted-task return above. The caller's 'stopped' flip commits, the
       timer closes with no entry; only roles below admin are affected. */
    return { change: null };
  }
```

**D-05 extension:** below admin, after `project` is resolved, resolve `memberTeams` once (same helper as the start gate) and return `{ change: null }` when `!project || !canSeeProject(project, ctx.membership.member_id, memberTeams) || PROJECT_PERMS.indexOf(projectPermFor(project, ctx.membership.member_id, memberTeams, ctx.membership.role)) < PROJECT_PERMS.indexOf('Can edit')`. Keep the archived return unchanged; keep admin/owner on the existing path (the `ROLE_RANK[...] < ROLE_RANK.admin` guard excludes them entirely). The helper is `async` already, so an `await teamsOfMember(...)` fits without signature change.

**Callers:** `timerStop` (`server.js:5420`) and `timerStart`'s switch branch (`server.js:5327`) both call `timerWriteStopEntry` and only attach an ack when `write.change` is truthy; `timerStop` returns `{ stopped, minutes, date, ack }` (`server.js:5422`) and the route omits `timeChanges` when `ack` is null (`server.js:14898-14902`). No caller change needed.

### Pattern 4: Post-commit tag-matched binary purge on both delete routes (D-03)

**What:** A helper taking the deleted workspace id (`wsId`) enumerates `FILES_DIR`, selects entries whose name matches the workspace tag prefix (`uploadTag(wsId)`) and the safe-id shape, and unlinks each best-effort. It runs **after** the row-purge transaction commits, alongside the existing contained logo unlink.

**Owner delete route tail (verbatim):**
```js
// [VERIFIED: server.js:14309-14324]
    const deletedLogo = await db.tx(async () => {
      const committed = await db.get('select doc from workspaces where id = ?', [ctx.ws.id]);
      const committedLogo = docLogo(committed)?.file || null;
      await db.run('delete from memberships where workspace_id = ?', [ctx.ws.id]);
      await db.run('delete from invites where workspace_id = ?', [ctx.ws.id]);
      await db.run('delete from workspaces where id = ?', [ctx.ws.id]);
      return committedLogo;
    });
    /* SEC-05: contained unlink of the workspace logo (null skips, with a WR-01
       audit line naming the shape — never the raw value — of the refusal). */
    const deletedLogoPath = deletedLogo ? containedLogoPath(deletedLogo) : null;
    if (deletedLogoPath) fs.unlink(deletedLogoPath, () => {});
    else if (deletedLogo)
      logWarn(`SEC-05: refused unlink of non-contained logo.file (${refusedLogoFileShape(deletedLogo)}) for workspace (slug: ${ctx.ws.slug})`);
    logInfo(`workspace deleted "${ctx.ws.name}" (slug: ${ctx.ws.slug}) by ${ctx.user.email}`);
    return json(res, 200, { deleted: true, nextSlug: (await membershipsOnly(ctx.user.id))[0]?.slug || null });
```

**Governance delete route tail (verbatim):**
```js
// [VERIFIED: server.js:10819-10828]
      return committedLogo;
    });
    /* SEC-05: contained unlink of the workspace logo (null skips, with a WR-01
       audit line naming the shape — never the raw value — of the refusal). */
    const deletedLogoPath = deletedLogo ? containedLogoPath(deletedLogo) : null;
    if (deletedLogoPath) fs.unlink(deletedLogoPath, () => {});
    else if (deletedLogo) logWarn(`SEC-05: refused unlink of non-contained logo.file (${refusedLogoFileShape(deletedLogo)}) for workspace (slug: ${ws.slug})`);
    await logSecurity(operator.id, 'workspace_deleted');
    logInfo(`workspace deleted (governance) "${ws.name}" (slug: ${ws.slug}) by ${operator.email}`);
    return json(res, 200, { deleted: true });
```
In the governance route the deleted id is `ws.id` (row read at `server.js:10708`: `const ws = await db.get('select * from workspaces where id = ?', [operatorWsDeleteMatch[1]]);`). In the owner route it is `ctx.ws.id`.

**Tag format and id contract (verbatim):**
```js
// [VERIFIED: server.js:1342-1349]
const uploadTag = wsId => sha256(String(wsId)).slice(0, 16);
const UPLOAD_ID_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/;
function uploadOwnedBy(wsId, id) {
  if (typeof id !== 'string') return false;
  const m = UPLOAD_ID_RE.exec(id);
  if (!m) return true; // unprefixed/legacy ids are unbound-but-accepted
  return m[1] === uploadTag(wsId);
}
```
**Critical:** the delete purge must select by `UPLOAD_ID_RE.exec(name)?.[1] === uploadTag(wsId)` (or an equivalent exact `tag + '_'` prefix match against a UUID-shaped suffix) — **not** by `uploadOwnedBy`, which returns `true` for every unprefixed/legacy id (`server.js:1347`) and would delete other workspaces' legacy binaries. Legacy/unprefixed binaries are deliberately left to the reaper (D-03).

**Why the DB tag is sha256(wsId), not the slug:** `handleUpload` mints `` const id = `${uploadTag(ctx.ws.id)}_${uid()}`; // [Phase 186 LOW-03] workspace-tagged mint `` (`server.js:16102`); both delete routes hold `ws.id` (`ctx.ws.id` / `ws.id`), so the helper signature should take `wsId`.

**Unlink safety + logging discipline (verbatim, doc-PUT unlink):**
```js
// [VERIFIED: server.js:14243-14252]
      for (const fileId of storedFileIds) {
        /* [Phase 186 LOW-03] an id bound to another workspace is never
           unlinked here — a workspace listing a foreign id in its stored
           doc cannot destroy the owner workspace's binary. Own uploads
           and legacy unprefixed ids still unlink. */
        if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId) || !uploadOwnedBy(row.id, fileId)) continue;
        fs.unlink(path.join(FILES_DIR, fileId), err => {
          if (err && err.code !== 'ENOENT') logWarn(`file unlink ${fileId}: ${err.message}`);
        });
      }
```
and the basename+errno-only precedent (`uploadBinary`, verbatim):
```js
// [VERIFIED: server.js:16034-16040]
    const unlinkDest = () =>
      new Promise(res => {
        fs.unlink(dest, err => {
          if (err && err.code !== 'ENOENT') {
            logWarn(`upload cleanup unlink failed for ${path.basename(dest)} (${err.code || 'unknown'})`);
          }
          res();
        });
      });
```

**Recommended helper shape (illustrative — agent's discretion per CONTEXT):**

```js
// enumerate DATA_DIR/files once; only names passing the id contract are considered.
// Never build a path without path.dirname(path.join(FILES_DIR, name)) === FILES_DIR.
// Match: UPLOAD_ID_RE.exec(name)?.[1] === uploadTag(wsId)
// Unlink: fs.unlink(file, err => { if (err && err.code !== 'ENOENT') logWarn(`workspace delete unlink failed for ${path.basename(file)} (${err.code || 'unknown'})`); })
```
Note: `fs.readdirSync(FILES_DIR)` throws `ENOENT` if the directory does not exist — treat a missing directory as zero files (bootstrap creates it at `server.js:1101`: `fs.mkdirSync(FILES_DIR, { recursive: true });`).

### Anti-Patterns to Avoid

- **Trusting `canSeeProject(undefined, …)` as the "project missing" guard.** It returns `true`: `projectIsPrivate(undefined)` returns `false` (`server.js:1781-1783`) and `canSeeProject` immediately returns `true` (`server.js:1811`). Always check `!project` explicitly and refuse fail-closed below admin before calling the predicates (D-04).
- **Purging via `uploadOwnedBy(wsId, name)`.** It returns `true` for unprefixed/legacy ids (`server.js:1347`) — the doc-PUT path needs that allowance, the delete purge must not inherit it. Match the tag prefix via `UPLOAD_ID_RE` instead (D-03: legacy ids left to the reaper).
- **Deleting binaries before the delete transaction commits.** An aborted/failed tx would leave the rows alive with missing bytes. Unlink only after `await db.tx(...)` resolves (both routes already demonstrate this with the logo).
- **Refusing a stop/switch-close with 403 when the project became hidden or read-only.** Would leave the timer open forever (CR-02 dead-end named at `server.js:5230-5234`). `timerWriteStopEntry` returns `{ change: null }` instead (D-05).
- **Gate only the start route.** Stop, switch-close and over-cap `keep` all write entries through `timerWriteStopEntry` — D-05 requires the gate there too.
- **A new error code or an inline error payload.** Use `fail(res, 403, 'projectPermDenied', …)`; `test/error-codes.test.mjs:33-35` pins that no inline `json(res, 403, { error: … })` payload survives.
- **A boot sweep that throws (kills boot) or an interval without `.unref()` (holds the event loop in tests/CLI).** Follow `purgeSnapshots` exactly (D-02).
- **Unlinking by an unvalidated filename from `readdir`.** Gate each name with the safe-id shape (`/^[A-Za-z0-9_-]+$/`) and confirm `path.dirname(path.join(FILES_DIR, name)) === FILES_DIR` before unlinking (mirror `server.js:14248`).
- **Logging an absolute path or raw user id on unlink failure.** Log basename + errno only (`server.js:16038`, D-03 discretion).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Matching a binary to its workspace on delete | Re-derive the sha256 prefix or add a DB column | `uploadTag(wsId)` + `UPLOAD_ID_RE` (`server.js:1342-1343`) | The deterministic tag exists since Phase 186; identical prefix computation both sides; no DDL. |
| Injecting "now" in sweep tests | Sleep past 24h / rewrite every call site's clock | `{ nowMs = now(), graceMs = … } = {}` parameter pattern (`sweepAbandonedTimers`, `server.js:5432`) | Established injectable-clock shape; tests drive age deterministically. |
| Boot + periodic sweep plumbing | A scheduler library or ad-hoc setInterval | `purgeSnapshots` block (`server.js:16876-16888`) + restore-reaper async discipline (`server.js:16915-16922`) | try/catch + promise `.catch` + `.unref()` + log only on action is the pinned house idiom. |
| Permission decision | A parallel timer-specific visibility/tier function | `teamsOfMember` / `canSeeProject` / `projectPermFor` / `PROJECT_PERMS` (`server.js:1795-1919`) | Single permission ladder; the PUT funnel uses the exact same predicates (parity D-04 asks for). |
| Stop-entry refusal shape | A new exception/status in `timerStop` | `return { change: null }` inside `timerWriteStopEntry` (`server.js:5244-5251`) | Callers already handle it; the `stopped` flip commits and the timer closes. |
| Error envelope | `json(res, 403, { error, code })` | `fail(res, status, code, message)` (`server.js:7465-7467`) | Single error constructor; static fail-code contract scans it (`test/error-codes.test.mjs:20-21`). |
| Translations | A new i18n mechanism or server-side text | Add `err.projectPermDenied` to the five catalogues; client `tErr` resolves it (`src/core/i18n.js:248-251`) | Catalogue key = server code verbatim; parity tests + prebuild scan enforce it. |

**Key insight:** this phase is a wiring exercise over existing seams — the workspace tag, the permission ladder, the injectable sweep shape, the boot-interval idiom, the close-with-no-entry return, and the error envelope. Any new abstraction beyond a small helper duplicates a contract the test suite already pins.

## Common Pitfalls

### Pitfall 1: `canSeeProject(undefined)` returns `true` — the "project missing" case is not refused by visibility alone
**What goes wrong:** a task whose `project` id no longer exists in the stored doc (`task.project` dangling) is passed to `canSeeProject(undefined, …)`; `projectIsPrivate` returns `false` (`server.js:1781-1783`) and `canSeeProject` returns `true` (`server.js:1811`). If the implementation relies on `canSeeProject` alone, the invisible-project refusal never fires (though `projectPermFor(undefined, …)` happens to return `'Can view'` at `server.js:1897`, which is below `'Can edit'`).
**Why it happens:** the predicates were written for real stored projects; `projectIsPrivate` explicitly treats non-objects as public.
**How to avoid:** explicit `if (!project) return { permDenied: true }` below admin **before** calling either predicate (`timerStart`), and the same guard in `timerWriteStopEntry` (`!project` → `{ change: null }`). D-04 mandates fail-closed.
**Warning signs:** a regression test with a task pointing to a ghost project id passes only because `projectPermFor` defaulted to `'Can view'` — if someone later swaps the tier comparison for `canSeeProject`, it fails open.

### Pitfall 2: The keyed 403 requires a new `err.*` entry in en + fr (and ×5 by convention)
**What goes wrong:** adding `fail(res, 403, 'projectPermDenied', …)` without cataloguing the code fails `test/error-codes.test.mjs:23-29`, whose static extraction at line 20 matches `fail(res,\s*\d+,\s*'([A-Za-z][A-Za-z0-9]*)'`. It asserts `en['err.projectPermDenied']` and `fr['err.projectPermDenied']` are non-empty strings. Today `projectPermDenied` only appears as a PUT `refused[]` code (`server.js:2354-2356`) and has no `err.*` entry in any locale.
**Why it happens:** D-03 says "no new locale keys" — that clause is scoped to MED-09's quota/429 surface; D-04 explicitly mandates a **keyed 403 `projectPermDenied`**, and the error contract requires every emitted code to be catalogued.
**How to avoid:** add `"err.projectPermDenied": "<message>"` to all five catalogues in the same commit (en/fr required by tests; es/de/nl for ×5 parity — structural parity test `test/i18n-core-features.test.mjs:240-248` requires es/de/nl keys ⊆ en and every en key in fr except `contract.englishOnly`). Reuse the existing code identifier — do not mint a new one. Dead-key gate is satisfied: `src/core/i18n.js:249` is `` const key = `err.${code}`; `` and `collectReferencedKeys` records `err.` as a prefix (`scripts/i18n-scan.mjs:1363-1369`; pinned by `test/i18n-scan.test.mjs:646-652`, live tree at `:682-693`). Reverse parity (`test/error-codes.test.mjs:289-298`) already passes because `projectPermDenied` appears in `server.js`.
**Warning signs:** `error-codes.test.mjs` reports `en missing err.projectPermDenied` / `fr missing err.projectPermDenied`; `i18n-core-features` reports `en key missing from fr` or an es/de/nl subset violation; the prebuild `i18n:scan` reports a dead key if the `err.` prefix mechanism were ever removed.

### Pitfall 3: `teamsOfMember` inside `db.tx` on PostgreSQL reads through the pool, not the checked-out tx client
**What goes wrong:** `timerStart` and `timerStop` run inside `db.tx(async scope => …)` (`server.js:5290`, `server.js:5389`). On pg, `db-adapter.mjs:733-753` runs scope ops on a checked-out client, while module-level `db.get`/`db.all` (`db-adapter.mjs:769-779`) call `pool.query` (`db-adapter.mjs:653-659`) — a different connection. `teamsOfMember` (`server.js:1795-1803`) uses module-level `db` for its `team_members` read.
**Why it happens:** the permission helpers predate the pg tx-scope discipline and were written for global reads.
**How to avoid:** keep the team-id read a **read** (never add module-level writes inside a tx — the exact hazard flagged in the `timerStart` comment at `server.js:5286-5288`: "SCOPED ops only (pg: global writer calls would land outside the checked-out client)"). Passing the `ctx.membership` row to `teamsOfMember(wsId, memberId, membership)` skips the module-level `memberships` lookup (`user_id` is on the row — `teamsOfMember` line `server.js:1796`) and leaves one committed-data read (`team_members`). If strict tx-scoped reads are preferred, resolve team ids via `scope.all('select team_id …', …)` inside the tx or before entering it; do not duplicate the predicate. SQLite (all unit tests) is one connection so there is no test-visible difference.
**Warning signs:** pg-only consistency issue; no SQLite test will catch it. Plan a comment citing the tx-scope rule.

### Pitfall 4: A corrupt workspace doc must abort the reaper, not be skipped
**What goes wrong:** the reaper builds the referenced-id set from every workspace's `doc` JSON (`data.files[].id`). If one row's `doc` fails `JSON.parse` and the loop simply `continue`s, binaries referenced **only** by that workspace are absent from the set and look unreferenced — after 24h they are unlinked (data loss).
**Why it happens:** a single bad row is easy to swallow; the consequence is destructive.
**How to avoid:** if any `workspaces.doc` fails to parse (or a row read fails), fail closed — abort the sweep (return 0, `logWarn` once) and let the next tick retry. Missing `files` arrays / missing ids are normal and mean "no reference", but a parse error is "unknown references".
**Warning signs:** unit test with a malformed doc row asserts zero removals.

### Pitfall 5: Reference set must come from ALL stored workspaces and only `data.files`
**What goes wrong:** scanning one workspace, or filtering workspaces by slug/archived, leaves other workspaces' live binaries appearing orphaned. Conversely, trusting a file name alone (no doc scan) deletes live files.
**Why it happens:** "orphan = in no stored workspace doc's `data.files` set" (D-01) requires enumerating every row (`select doc from workspaces`) and every `doc.data.files[].id`.
**How to avoid:** collect ids defensively: `Array.isArray(doc?.data?.files)` and `typeof f?.id === 'string'`. Treat the referenced set as authoritative for *keeping*; anything not in it is a reap candidate only after the mtime grace check (`nowMs - stat.mtimeMs > graceMs`). Use `lstat`/`stat` per file; any stat failure → skip with `logWarn` (never unlink what you cannot age); skip non-regular entries; a missing `FILES_DIR` (`ENOENT`) is not an error.
**Warning signs:** a test where an old binary referenced by a second workspace is asserted to survive.

### Pitfall 6: Unlink logging leaks paths; ENOENT is success
**What goes wrong:** logging `err.message` on the unlink failure or the full `path.join(FILES_DIR, id)` prints an absolute server path into logs (and on other fields leaks user ids).
**Why it happens:** `err.message` from `fs.unlink` contains the full path.
**How to avoid:** follow `uploadBinary` (`server.js:16037-16039`): `if (err && err.code !== 'ENOENT') { logWarn(\`… ${path.basename(dest)} (${err.code || 'unknown'})\`); }`. ENOENT is silent success (idempotent removal — a concurrent doc-PUT unlink or delete purge can have removed the file already). The reaper/delete purge must never throw on an unlink failure.
**Warning signs:** a log assertion in tests that sees absolute paths or `err.message`.

### Pitfall 7: Throwing from `timerWriteStopEntry` rolls back the close and leaves the timer open
**What goes wrong:** adding a `timerKeyedError` for the hidden/below-edit case inside `timerWriteStopEntry` throws inside the caller's `db.tx`; the already-issued `update time_timers set status = 'stopped'` rolls back, and the timer stays `open` forever (the CR-02 dead end the archived rule was created to avoid — verbatim comment `server.js:5230-5234`).
**Why it happens:** the helper's earlier validation throws (`timerKeyedError(bad, …)` at `server.js:5242`), so it is tempting to add another throw.
**How to avoid:** D-05 mandates `return { change: null }` for the hidden/below-edit case, identical to the deleted-task and archived returns (`server.js:5244-5251`). The caller commits the status flip and omits `timeChanges` from the route payload (`server.js:14898-14902`).
**Warning signs:** a stop test that returns 403/400 and then finds an open row.

### Pitfall 8: Both predicates are needed — visibility and tier are not the same question
**What goes wrong:** a member who can see a **public** project but holds no perms entry on it ranks `'Can view'` — `projectPermFor` returns `'Can view'` for a caller with no access-list/team entry (`server.js:1912-1917`, comment "see ≠ write" at `:1915`). Passing only `canSeeProject` would let them log time; passing only the tier would ignore a hidden **private** project (the tier lookup would not reflect visibility for rows the member can't see).
**Why it happens:** visibility is boolean (`canSeeProject`), write permission is a tier (`projectPermFor`, `PROJECT_PERMS` ordered `['Can view','Can comment','Can edit','Full access']` at `server.js:1894`).
**How to avoid:** require `canSeeProject(project, member_id, teams) === true` **and** `PROJECT_PERMS.indexOf(projectPermFor(project, member_id, teams, role)) >= PROJECT_PERMS.indexOf('Can edit')` (edit rank, mirroring `server.js:2274`). Note that the project lead and owner/admin get `'Full access'` from `projectPermFor` (`server.js:1898-1899`), and D-04 limits the whole gate to `ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin` (`ROLE_RANK = { viewer: 1, member: 2, admin: 3, owner: 4 }`, `server.js:420`).
**Warning signs:** test with a public project + member lacking access-list/team entry must fail with 403 during timer start; lead/admin must still pass.

### Pitfall 9: Gate placement relative to the idempotent start and the switch close
**What goes wrong:** putting the D-04 gate after the switch-close branch (or after the insert) lets a denied switch target close the running timer first; placing it before the idempotent same-task return would refuse an already-running timer on the same task (and write nothing anyway).
**Why it happens:** `timerStart` has three early returns before `stamp`: workspace missing, idempotent same-task, task missing (`server.js:5291-5300`), then archived (`:5301`), then the entire `if (open)` switch block (`:5304-5331`) and insert (`:5332`).
**How to avoid:** place the `!project` + permission gate immediately after the archived check (`server.js:5301`), before `const stamp = now();` and before `if (open)`. The idempotent same-task early return (`server.js:5295-5296`) can stay before the gate: it inserts nothing and closes nothing, so no entry can be fabricated — if permission was revoked mid-run, the subsequent stop closes with no entry (D-05). (If the plan prefers gating the idempotent return too, it must preserve the 200-with-running-timer contract for allowed users; not required by D-04.)
**Warning signs:** a switch test where A's entry is written before B is refused (ack present on the 403 path), or a refused start that leaves zero open rows when A was running.

### Pitfall 10: `timerStop` / switch-close must still close when the project is gone or hidden
**What goes wrong:** the stop route used to only check archived; adding a permission gate at the route level (before `timerStop`) would refuse the stop and leave the timer open.
**Why it happens:** D-05 says the gate for entry writes lives at `timerWriteStopEntry`, not at the route; the route keeps its existing `workspaceMissing`/`none` mapping.
**How to avoid:** route-level permission refusal only for `action === 'start'` (which produces `timerOutcome.permDenied`). For `stop`, `timerWriteStopEntry` decides `{ change: null }`; the route still answers 200 with the stopped timer. For the switch path, closing the running timer uses `timerWriteStopEntry`, so a now-denied running project closes with no entry while the start gate has already allowed the target (verified by the ordering above).
**Warning signs:** stop answering 403 after a permission downgrade; open row remains.

### Pitfall 11: Test isolation and fixtures for red-first cells
**What goes wrong:** relying on existing timer fixtures only — `test/time-timer.test.mjs:64-76` defines only public projects (`p_timer`, `p_live`) with the owner as member/lead; there is no private project, no `'Can view'`-tier project, and `memberTimerPost` uses the second member who is not on any access list. HTTP tests spawn a fresh temp `DATA_DIR` per `startServer()`.
**Why it happens:** timer fixture shapes predate permission-tier needs.
**How to avoid:** extend the `before` fixture (or a dedicated suite) with: a private project (`private: true`, members not including `member`, lead owner) + task; a public project with `perms: { [memberMid]: 'Can view' }` + task; a public project where the member has an explicit `perms` entry `'Can edit'` (or the default access-list `'Can edit'` when `members` includes the member) + task. For MED-09 boot-sweep cells, remember `startServer({ dataDir })` reuses a directory (`test/helpers/server.mjs:52-59`) — a second spawn runs the boot sweep against the same `DATA_DIR`. Reuse `uploadFetch` (`test/upload.test.mjs:29-35`) for raw-body uploads and `withDb(server.dbPath, …)` to read/write the SQLite fixture state. Governance delete requires an **empty** workspace document (`projects.length > 0 || hasTasks` → 409 `workspaceNotEmpty`, `server.js:10718-10722`), so upload binaries without adding projects/tasks to the doc, and send full `dispositions` for members.
**Warning signs:** a regression test that passes pre-fix because its fixture accidentally matches an allowed default (e.g., the member is on the private project's access list, or the default access-list tier is `'Can edit'`, `server.js:1912-1917`).

## Code Examples

Verified patterns from the current tree (all quoted verbatim from files read this session):

### The single error envelope (`fail`)
```js
// [VERIFIED: server.js:7465-7467]
function fail(res, status, code, message, extra) {
  return json(res, status, { error: message, code, ...extra });
}
```

### Timer keyed-error helper and route mapping
```js
// [VERIFIED: server.js:5210-5215]
function timerKeyedError(code, message, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}
```
The timer route maps start/stop outcomes at `server.js:14880-14891` (quoted in Pattern 2). Add the `permDenied` mapping there; the request guard `if (ctx.membership.member_id == null) return fail(res, 403, 'timeEntryForbidden', 'Timers need a real workspace membership');` sits just above at `server.js:14879` and must stay (D-04 super-access synthetic memberships).

### Upload mint + binary write (MED-09 surface unchanged)
```js
// [VERIFIED: server.js:16096-16105]
async function handleUpload(req, res, slug) {
  /* Guard order per the login-handler contract: cross-origin rejected before
     the body read, then the workspace/role gate, then the stream. */
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  const ctx = await requireWorkspace(req, res, slug, 'member');
  if (!ctx) return; // response already sent (404 workspaceNotFound / 403 readOnlyAccess)
  const id = `${uploadTag(ctx.ws.id)}_${uid()}`; // [Phase 186 LOW-03] workspace-tagged mint
  await uploadBinary(req, path.join(FILES_DIR, id));
  json(res, 200, { id }); // metadata record flows through the existing doc channel
}
```
`FILES_DIR` definition and bootstrap creation:
```js
// [VERIFIED: server.js:198-199]
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(HERE, 'data'));
const FILES_DIR = path.join(DATA_DIR, 'files');
```
```js
// [VERIFIED: server.js:1101]
  fs.mkdirSync(FILES_DIR, { recursive: true });
```

### Timer archived close pattern (the template D-05 extends)
```js
// [VERIFIED: server.js:5246-5251]
  if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) {
    /* 172-09 / CR-02: refuse the ENTRY, not the CLOSE — identical to the
       deleted-task return above. The caller's 'stopped' flip commits, the
       timer closes with no entry; only roles below admin are affected. */
    return { change: null };
  }
```

### Existing 100%-exact behaviour pin for the archived close (regression baseline)
```js
// [VERIFIED: test/time-timer.test.mjs:651-666]
test('(x) an archived-project timer closes on stop, switch-close and over-cap keep — no entry, no open row; admins still log', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_a' })).status, 200, 'start succeeds while the project is live');
    setProjectArchived('p_timer', true); /* the admin archives mid-run */
    const stopRes = await memberTimerPost({ action: 'stop' });
    assert.equal(stopRes.status, 200, `an archived stop must CLOSE (200), not refuse: ${JSON.stringify(stopRes.data)}`);
    assert.equal(stopRes.data.timer.status, 'stopped');
    assert.equal(stopRes.data.timeChanges, undefined, 'no ack — no entry was written');
    assert.equal(openRows().length, 0, 'zero open rows after an archived stop');
    const aRows = allRows().filter(r => r.task_id === 't_timer_a');
    assert.equal(aRows.filter(r => r.status === 'stopped').length, 1);
    assert.equal(entriesOf('t_timer_a').length, 0, 'no entry fabricated onto the archived project');
```
This cell must remain green after the D-05 extension, and its hidden/below-edit twins should assert the same shape (200, `timer.status === 'stopped'`, `timeChanges === undefined`, zero entries, zero `loggedTimeOn` activity).

### Error-code catalogue contract (static scan)
```js
// [VERIFIED: test/error-codes.test.mjs:17-29]
/* A code is always a static camelCase literal passed positionally: fail(res, status, 'code',
   …) and the optional third argument of httpError(status, 'message', 'code'). */
const codes = new Set();
for (const m of serverSource.matchAll(/fail\(res,\s*\d+,\s*'([A-Za-z][A-Za-z0-9]*)'/g)) codes.add(m[1]);
for (const m of serverSource.matchAll(/httpError\(\s*\d+,\s*'[^']*',\s*'([A-Za-z][A-Za-z0-9]*)'/g)) codes.add(m[1]);

test('every error code the server emits has a non-empty err.<code> entry in both catalogues', () => {
  assert.ok(codes.size > 0, 'the extraction found no error codes — the fail()/httpError sites moved');
  for (const code of codes) {
    assert.ok(typeof en[`err.${code}`] === 'string' && en[`err.${code}`] !== '', `en missing err.${code}`);
    assert.ok(typeof fr[`err.${code}`] === 'string' && fr[`err.${code}`] !== '', `fr missing err.${code}`);
  }
});
```

### Locale error rendering + dead-key protection
```js
// [VERIFIED: src/core/i18n.js:247-251]
/* Translate a server error code; unknown code → the raw server message (D-03). */
export function tErr(code, params, raw) {
  const key = `err.${code}`;
  return has(key) ? t(key, params) : raw;
}
```
```js
// [VERIFIED: scripts/i18n-scan.mjs:1358-1362]
      if (t.type === 'str') {
        /* A literal ending in a dot is a composed key's base (t('err.' + code));
           anything else matching the key shape is a full literal reference. */
        if (t.value.endsWith('.') && /^[a-z][a-z0-9.]*$/.test(t.value)) prefixes.add(t.value);
        else if (KEY_REF_SHAPE.test(t.value)) keys.add(t.value);
      } else if (t.type === 'template') {
```
```js
// [VERIFIED: test/i18n-scan.test.mjs:646-652]
test('a key referenced only through a composed t() prefix is NOT dead (no false positive)', () => {
  const sources = { 'src/actions/x.js': "import { t } from '../core/i18n.js';\nexport const m = code => t('err.' + code);\n" };
  const catalogue = { 'err.someCode': 'Some failure', 'err.otherCode': 'Other failure' };
  assert.deepEqual(deadOf(catalogue, sources), [], 'composed prefixes keep every err.* key alive');
```

### Catalogue sample lines to extend (`en.json` — every catalogue carries the same key)
```json
// [VERIFIED: src/locales/en.json:2486-2492]
  "err.timeEntryForbidden": "You can only change your own time entries",
  "err.timeEntryProjectArchived": "This project is archived — its time entries are read-only",
  "err.timerInvalidRequest": "This timer request is not valid",
  "err.timerTaskNotFound": "Task not found",
  "err.timerNotRunning": "No timer is running in this workspace",
  "err.timerOverCap": "This timer ran past the 24-hour cap — keep the time (logs at most 24h) or discard it",
  "err.timerConflict": "Timer changed elsewhere — retry",
```
Add `"err.projectPermDenied"` beside these in all five catalogues (`src/locales/{en,fr,es,de,nl}.json`). *(Illustrative English wording, planner/executor discretion per CONTEXT: "You do not have permission to edit this project".)*

### Test helpers usable for the new suites
```js
// [VERIFIED: test/upload.test.mjs:82-98]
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
```
```js
// [VERIFIED: test/upload.test.mjs:29-35]
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}
```
`startServer({ dataDir })` reuses an explicit data directory for reboot tests (`test/helpers/server.mjs:52-59`: "pass one explicitly when a test needs to reboot against the same database"). For a boot-sweep integration test, the second spawn against the same `dataDir` runs the boot pass; the helper's age logic itself should be tested directly via its injectable `{ nowMs, graceMs }` (see Open Question 1).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Bare-UUID upload ids (`uid()`), no workspace binding | `<first16(sha256(wsId))>_<uuid>` tag (`uploadTag`, `UPLOAD_ID_RE`, `uploadOwnedBy`; legacy unprefixed ids still accepted) | Phase 186 (LOW-03), `server.js:1337-1349` | Delete purge can select tag-matching binaries; foreign ids cannot be used cross-workspace in docs/serve/unlink. |
| Archived-project timer stop answered a keyed refusal (left the timer open) | Below admin, archived project closes the timer with **no entry** (`{ change: null }`), never a refused close | Phase 172-09 / CR-02, `server.js:5230-5251` | The D-05 gate (hidden/below-`'Can edit'`) reuses this exact pattern. |
| One-off boot cleanups | Named helpers + boot pass + unref'd interval, try/catch + promise `.catch`, log only when acted | `purgeSnapshots` `server.js:16876-16888`; restore reaper `server.js:16915-16922`; timer abandon sweep `server.js:16908-16909` | The MED-09 reaper must mirror this idiom (D-02). |
| Timer route trusted workspace membership for start (`requireWorkspace(member)` only) | Timer route still trusts membership for start; LOW-09 adds the project visibility + `'Can edit'` tier gate below admin (D-04) and at every entry write (D-05) | This phase | Timer time entries become consistent with the doc-PUT funnel's project permission tier. |

**Deprecated/outdated:**
- Aggregate per-workspace/per-user upload quota (429 `uploadQuotaExceeded`, ×5 locales): explicitly deferred (CONTEXT Deferred Ideas); do not implement.
- Env-configurable grace window: explicitly rejected (fixed 24h constant; helper accepts injected `{ nowMs, graceMs }` for tests).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | D-03's "no new locale keys" clause is scoped to the MED-09/quota/429 surface; D-04's keyed 403 requires adding `err.projectPermDenied` to all five catalogues (same commit) while reusing the existing `projectPermDenied` code identifier. | Summary, Pitfall 2 | If the owner instead wanted a 403 with **no** catalogue entry, `test/error-codes.test.mjs:23-29` would fail and the client `tErr` would fall back to the raw server message. The planner should call this out explicitly in the plan (add ×5 key; no new code). |
| A2 | Tests will exercise the MED-09 sweep with injected `{ nowMs, graceMs }` via an importable helper module (recommended) — or, if kept inside `server.js`, via a token-gated internal route. No production env/config knob is added. | Open Question 1, Environment Availability | If neither surface is added, tests can only drive age by backdating file mtimes (`fs.utimesSync`) and rebooting against the same `dataDir`; that still works at HTTP level but weakens D-01's "without backdating files" rationale and leaves the injectable options untested. |
| A3 | The `projectPermDenied` 403 message string and translations are agent/executor discretion (D-04 discretion bullet); no exact copy is pinned by tests beyond non-empty in en/fr. | Code Examples, Pitfall 2 | None — wording is not pinned; only non-emptiness and key presence are. |

**If this table is empty:** not empty — A1–A3 above. A1 is the one to confirm during planning/discuss (interpretation of the "no new locale keys" clause).

## Open Questions

1. **How do tests invoke the orphan sweep with injectable `{ nowMs, graceMs }`?**
   - What we know: D-01 requires injectable options (modeled on `sweepAbandonedTimers`); D-02 requires boot + daily tick. `server.js` cannot be imported by tests (it boots on load — stated in `test/error-codes.test.mjs:3`). The repo already hosts non-`server.js` modules at its root (`pass-token.mjs`, `tz.js`, `db-adapter.mjs`) and a family of token-gated internal pass routes (`server.js:7945-8050`, `:8772-8804`), with pin tests (`test/pass-token.test.mjs:40-53` asserts every `passTokenOk(` call site carries the `!process.env.X ||` precheck; `test/token-gate-pins.test.mjs` pins 404 byte-identity for unset tokens).
   - What's unclear: whether the planner should (a) extract the pure sweep logic into a small root module (e.g. `file-retention.mjs` or similar) taking `{ filesDir, referencedIds, nowMs, graceMs }` and returning a result summary — `server.js` supplies the DB doc scan + calls it at boot/tick — so tests import it directly and no new HTTP route/pins are needed; or (b) keep the helper in `server.js` and add `POST /api/internal/orphan-sweep` gated by a new `*_TEST_TOKEN` env — matching house style but adding a route surface, a pass-token precheck line, and a token-gate pin case.
   - Recommendation: **(a) root module** (agent's discretion explicitly allows "or in a module"): smallest security surface, fast deterministic unit cells in `test/upload-retention.test.mjs`, plus one boot-wiring HTTP test (reboot against the same `dataDir`). Only the wiring test needs to age a planted file (e.g. `fs.utimesSync`), or the wiring can be asserted via the boot log line after planting an old orphan.

2. **Does the reaper log only the removed count, or skipped/failed unlinks too?**
   - What we know: CONTEXT lists this as agent's discretion; D-02 requires `logInfo` only when something was removed (no per-tick spam).
   - What's unclear: whether skipped/failed unlink counts should ride the boot log.
   - Recommendation: return `{ removed, failed }` from the helper; `logInfo` only when `removed > 0` (the D-02 rule), `logWarn` per failed unlink with basename + errno only (Pitfall 6). Do not log per skipped fresh file.

3. **Should the start gate also apply to the idempotent same-task start early return?**
   - What we know: `timerStart` returns `{ started: open }` before reading the doc when the same task is already running for the user (`server.js:5295-5296`). That path performs no insert, no close, no entry write. If the member's permission was revoked mid-run, the timer stays open, and `timerWriteStopEntry` (D-05) will close it with no entry — no time is fabricated.
   - What's unclear: no explicit D-04 sentence; "returns a refusal marker before any insert/close" is satisfied by gating after the task-missing return and before the switch/insert.
   - Recommendation: leave the idempotent early return before the gate (no write occurs); gate immediately after the archived check. Add a test that a revoked-permission member's stop closes with no entry (D-05), which covers the risk without changing the idempotent contract.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | `server.js`, `node:test`, `node:sqlite` | ✓ | v24.21.0 (engines `>=24`, `package.json:28-30`) | — |
| npm | running `npm test` / `npm run lint` / `npm run build` | ✓ | 11.19.0 | — |
| SQLite (embedded via `node:sqlite`) | Reaper reads `workspaces.doc`; delete routes; timers | ✓ | built into Node 24 | — |
| PostgreSQL | Optional backend (`DB_URL`); not required by phase tests | ✗ (no pg service probed/needed) | — | SQLite default; pg-specific tx behavior covered by code-reading pitfall (Pitfall 3), not a live test |
| Filesystem `DATA_DIR/files` | Uploads, reaper, delete purge | ✓ (server creates via `fs.mkdirSync(FILES_DIR, { recursive: true })`, `server.js:1101`) | — | tests use per-spawn temp dirs |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** PostgreSQL (optional; not needed for this phase's tests, and the pg tx-scope caveat is documented instead).

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` (keys present: `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout`) — treated as **enabled**.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in) + `node:assert/strict` |
| Config file | none — glob defined in `package.json:21` (`"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`) |
| Quick run command | `node --test --test-timeout=120000 test/upload-retention.test.mjs test/time-timer.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` |
| Full suite command | `npm test` (plus `npm run lint`, `npm run format:check`, `npm run build` — `prebuild` runs `node scripts/i18n-scan.mjs`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-09 (reap) | Old (`mtime` > 24h) unreferenced binary is reaped; old **doc-referenced** binary survives; recent unreferenced binary survives (grace window). Driven via injectable `{ nowMs, graceMs }` (or equivalent helper surface). | unit (module/helper) | `node --test test/upload-retention.test.mjs` | ❌ Wave 0 |
| MED-09 (sweep rule) | Reference set collected from ALL workspace docs' `data.files[].id`; legacy/unprefixed unreferenced old id reaped; corrupt workspace doc aborts sweep (zero removals) | unit | same | ❌ Wave 0 |
| MED-09 (boot + tick) | Boot runs the sweep (planted old orphan disappears across a reboot against the same `dataDir`); daily interval exists, is unref'd, logs only on action | integration / source-pin | `node --test test/upload-retention.test.mjs` | ❌ Wave 0 |
| MED-09 (owner delete) | `DELETE /api/workspaces/:slug` unlinks every binary tagged with the deleted `wsId` after commit; leaves another workspace's tagged binary and legacy/unprefixed binaries on disk | integration HTTP | same | ❌ Wave 0 |
| MED-09 (governance delete) | `POST /api/auth/operator/workspaces/:id/delete` (empty doc + full dispositions) unlinks tag-matched binaries after commit; leaves others | integration HTTP | same | ❌ Wave 0 |
| LOW-09 (start hidden) | Member start on a task in a private project the member cannot see → `403`, `code === 'projectPermDenied'`; no open row inserted | integration HTTP | `node --test test/time-timer.test.mjs` (or new `test/time-timer-gate.test.mjs`) | ❌ Wave 0 (extend?) |
| LOW-09 (start tier) | Member start on a visible project at `'Can view'` → `403 projectPermDenied`; at `'Can edit'` → `200` with open row | integration HTTP | same | ❌ Wave 0 |
| LOW-09 (admin) | Admin start on a private project the admin is not on → `200` (unchanged); archived refusal below admin unchanged (`400 TIME_ERR.archived`) | integration HTTP | same (+ existing test (x) `test/time-timer.test.mjs:651`) | existing partial |
| LOW-09 (fail-closed) | Task whose `project` id is absent from the stored doc → member start refused (403/denied path, no row); admin keeps behavior | integration HTTP | same | ❌ Wave 0 |
| LOW-09 (stop/switch) | After permission downgrade (or project hidden/archived since start), member stop → `200`, timer stopped, `timeChanges === undefined`, zero entries; switch away closes A with no entry and starts allowed B; over-cap `keep` on denied project closes with no entry | integration HTTP | same | ❌ Wave 0 |
| LOW-09 (switch gate) | Switch target denied → `403 projectPermDenied`; running timer A unchanged (still open, no entry/ack) | integration HTTP | same | ❌ Wave 0 |
| LOW-09 (catalogue) | `err.projectPermDenied` non-empty in en+fr, present in es/de/nl; reverse parity and dead-key gates green | static/unit | `node --test test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` | ❌ Wave 0 (key add) |
| SC3 (both findings) | Named regression tests fail pre-fix and pass post-fix | discipline | Red-first: run the new tests before implementation; record RED output in the plan summary | — |

### Sampling Rate
- **Per task commit:** quick run — `node --test --test-timeout=120000 test/upload-retention.test.mjs test/time-timer.test.mjs` plus `test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` when catalogues change.
- **Per wave merge:** `npm test` (full suite) and `npm run lint`.
- **Phase gate:** full suite green (`npm test`, ~3792 tests baseline) + `npm run build` (runs `i18n-scan` prebuild) before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `test/upload-retention.test.mjs` — new MED-09 suite (helper-level cells + boot-wiring + both delete routes)
- [ ] `test/time-timer.test.mjs` (or new `test/time-timer-gate.test.mjs`) — LOW-09 fixtures (private hidden project + hidden task; public `'Can view'` project + task; `'Can edit'` control project + task; helper to set project perms in the stored doc) and cells
- [ ] `src/locales/{en,fr,es,de,nl}.json` — add `err.projectPermDenied` (same commit as the timer route emission)
- [ ] No framework install needed — `node:test` is built-in; existing harness `test/helpers/server.mjs` covers spawn/temp `DATA_DIR`/reboot.

*(No existing test file covers MED-09 or LOW-09; existing `test/time-timer.test.mjs` covers timer baseline incl. archived close — `:651`.)*

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Unchanged: `requireWorkspace(req, res, slug, 'member')` still gates the timer route and upload route. |
| V3 Session Management | no | Out of scope. |
| V4 Access Control | **yes** | `canSeeProject(project, member_id, liveTeams)` + `projectPermFor(project, member_id, liveTeams, role)` ≥ `'Can edit'` below admin, evaluated on the STORED doc; `teamsOfMember` live team ids; explicit fail-closed `!project`; admin/owner exempt (D-04); close-with-no-entry at `timerWriteStopEntry` below admin (D-05); workspace-delete purge restricted to the deleted workspace's tag prefix (D-03). |
| V5 Input Validation | **yes** | Safe-id regex `/^[A-Za-z0-9_-]+$/` and `path.dirname(file) === FILES_DIR` before any unlink (`server.js:14248`); `UPLOAD_ID_RE`-based tag matching for delete purge; workspace dir entries enumerated from `readdirSync(FILES_DIR)` only; timer body strictness unchanged (`server.js:14862-14875`). |
| V6 Cryptography | no | Reuses existing `sha256` workspace tag (`server.js:1335,1342`); no new cryptography or hand-rolled hashing. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Member starts a timer on a hidden private project's task and fabricates a time entry via stop | Elevation of Privilege | D-04 gate in `timerStart` (visibility + `'Can edit'`) → keyed 403 `projectPermDenied`; stored-doc authority (`wsRow.doc`, `server.js:5297`). |
| Member whose project tier drops to `'Can view'`/hidden after starting stops the timer and still logs the entry | Elevation of Privilege | D-05 gate in `timerWriteStopEntry` → `{ change: null }`: timer closes, no entry, no activity row. |
| Member crafts a doc `data.files` id or uses another workspace's id to delete a foreign binary | Tampering | Phase 186 tag binding (`uploadOwnedBy`, `server.js:1344-1349`) on doc-PUT/serve; delete purge matches `uploadTag(wsId)` only and validates id shape + containment before unlink. |
| Path traversal via a crafted filename in `DATA_DIR/files` | Tampering | Enumerate names only from `fs.readdirSync(FILES_DIR)`; gate safe-id regex; confirm `path.dirname(path.join(FILES_DIR, name)) === FILES_DIR`; log basename only (`server.js:16038`). |
| Disk exhaustion by uploading binaries never attached to any doc record (or left by deleted workspaces) | Denial of Service | 24h orphan reaper (boot + unref'd daily tick) + post-commit tag-matched purge on both delete routes (MED-09). |
| Unhandled rejection/throw inside the daily interval kills the server process | Denial of Service / Availability | try/catch inside callback + promise `.catch(logWarn)` + `.unref()` (D-02 / `purgeSnapshots` idiom). |
| Error-response oracle / missing translation on the new refusal | Information Disclosure / correctness | Keyed 403 via `fail()` with a static code literal; `err.projectPermDenied` catalogued ×5 (same commit); 404 `timerTaskNotFound` reserved for missing tasks only (D-04). The 403-vs-404 distinction for an existing task in a hidden project is the D-04-mandated PUT-funnel parity posture (accepted, not an oracle for ids the caller does not know). |
| Unbounded read/write inside pg tx scope (module-level `db` writer) | Tampering / Integrity | Timer flows keep all writes on `scope`; the permission check only adds a read (`teamsOfMember`); never add module-level writes inside `db.tx` (Pitfall 3). |

## Sources

### Primary (HIGH confidence)

All line ranges below were read in this session; quotes in the sections above are verbatim from these files/lines.

- `server.js:190-219` — `FILES_DIR` (`:199`), `DATA_DIR`.
- `server.js:400-424` — `ROLE_RANK = { viewer: 1, member: 2, admin: 3, owner: 4 }` (`:420`).
- `server.js:1101` — `fs.mkdirSync(FILES_DIR, { recursive: true });`
- `server.js:1335-1349` — `sha256`, `uid`, `uploadTag`, `UPLOAD_ID_RE`, `uploadOwnedBy`.
- `server.js:1781-1960` — `projectIsPrivate`, `teamsOfMember`, `canSeeProject`, `PROJECT_PERMS`, `projectPermFor`, `hiddenFor`.
- `server.js:2255-2314` — doc-PUT content-write tier gate, `EDIT_RANK` (`:2274`), stored-parent-wins.
- `server.js:2335-2374` — `projectPermDenied` PUT refusals (`:2354-2356`), `fileNotOwned` (`:2365`).
- `server.js:5180-5469` — timer flows; `timerKeyedError` (`:5210`), `timerWriteStopEntry` (`:5237-5277`), `timerStart` (`:5289-5381`), `timerStop` (`:5388-5424`), `sweepAbandonedTimers` (`:5432-5434`).
- `server.js:7440-7499` — `httpError`, `json`, `fail` (`:7465-7467`).
- `server.js:7774-7873` — `requireWorkspace` (super-access synthetic membership, archived workspace rule).
- `server.js:7935-8049` — `/api/internal/*-pass` token-gated routes; `server.js:8760-8804` — `/api/internal/oidc-clock`.
- `server.js:10690-10874` — governance workspace delete (`:10700-10829`, tx `:10768-10820`, logo unlink `:10823-10825`).
- `server.js:14240-14339` — doc-PUT unlink loop (`:14243-14252`), owner `DELETE` tx + logo unlink (`:14309-14325`).
- `server.js:14839-14908` — timer POST route + outcome mapping (`:14856-14905`), `timeEntryForbidden` (`:14879`).
- `server.js:16000-16199` — `uploadBinary` (`:16020-16094`, unlink log `:16038`), `handleUpload` (`:16096-16105`).
- `server.js:16375-16444` — `serveFileBinary`, `uploadOwnedBy` 404 parity (`:16415`).
- `server.js:16665-16704` — upload POST interception (`:16682-16684`).
- `server.js:16860-16954` — boot sweeps; `purgeSnapshots` boot + daily tick (`:16876-16888`), timer abandon sweep (`:16908-16909`), restore reaper (`:16915-16922`).
- `db-adapter.mjs:640-769` — SQLite tx (`:683`), pg checked-out client tx (`:733-753`), facade (`:768-779`).
- `src/core/time-entry-policy.js:1-80` — `TIME_ERR` (`:35-42`), `timeToday`, `validateTimeFields`.
- `src/core/i18n.js:243-257` — `tErr` (`:248-251`), `` const key = `err.${code}`; `` (`:249`).
- `scripts/i18n-scan.mjs:1302-1346` — `DEAD_KEY_ALLOWLIST`; `:1345-1419` — `collectReferencedKeys` (`:1352-1375`), `findDeadKeys` (`:1383-1399`); `:1685-1724` — scan exit contract.
- `test/error-codes.test.mjs:1-140` — static fail-code extraction (`:20-21`), en/fr `err.<code>` assertions (`:23-29`), inline-payload ban (`:33-35`); `:180-309` — `CLIENT_ONLY_ERR_CODES` (`:192-287`), reverse parity (`:289-298`).
- `test/i18n-core-features.test.mjs:240-304` — structural catalogue parity (es/de/nl ⊆ en; en ⊆ fr except `contract.englishOnly`; fr extras allow-list).
- `test/i18n-scan.test.mjs:600-693` — composed-prefix dead-key test (`:646-652`), live-tree dead-key clean (`:682-693`).
- `test/upload.test.mjs:1-60`, `:80-114` — `uploadFetch`, `putDoc`, `plantFile`, `fileFetch`.
- `test/time-timer.test.mjs:1-140`, `:645-684` — fixtures (`p_timer`, `p_live`, tasks, members), helpers (`resetTimers`, `storedDoc`, `taskEntries`, `entriesOf`, `setProjectArchived`, `memberTimerPost`), archived-close test (x) (`:651`).
- `test/doc-put-merge-integrity.test.mjs:180-299` — Phase 186 LOW-03 red-first regression template.
- `test/helpers/server.mjs:30-99`, `:100-219` — `startServer({ dataDir, env })`, `client`, `withDb`, `ADMIN`.
- `test/token-gate-pins.test.mjs:1-120`, `test/pass-token.test.mjs:1-100` — token-gated route contract (if option (b) of Open Question 1 is chosen).
- `test/governance.test.mjs` — governance delete route tests (empty-only doc, dispositions).
- `package.json:1-46` — scripts (`test` :21, `i18n:scan` :9, `prebuild` :10), `engines.node >=24` (:28-30), no new deps.
- `.planning/config.json` — `workflow` keys (no `nyquist_validation` key).
- `.planning/ROADMAP.md:75-80` — Phase 189 goal + SC1–SC3.
- `.planning/REQUIREMENTS.md:39-42` — MED-09, LOW-09 statements.
- `.planning/phases/189-upload-retention-timer-gate/189-CONTEXT.md:1-115` — locked decisions, discretion, deferred ideas, canonical refs.

### Secondary (MEDIUM confidence)

- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` §F13 (trace/remediation for MED-09) and `~/security-audit-skill/Projects-Studio/run-1/REPORT.md` §F27 (trace/probes for LOW-09) — read earlier in this session; research input, not mandate (per phase CONTEXT canonical refs).

### Tertiary (LOW confidence)

- None. No external library/API claims are made in this phase.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new dependencies; `package.json` engines/scripts read verbatim; host Node `v24.21.0` verified.
- Architecture: HIGH — every integration point, permission predicate, sweep idiom, delete route, timer seam, and locale contract was read at its exact source lines; quotes are verbatim.
- Pitfalls: HIGH — each pitfall is grounded in a read source line or test contract (undefined-project predicate behavior, static fail-code scan, dead-key prefix mechanism, pg tx scope, archived/deleted-task close pattern, fixture shapes). The only judgement call is Open Question 1 (test surface for the injected sweep clock — a design choice, not an unverified fact).

**Research date:** 2026-12-16
**Valid until:** 2027-01-15 (30 days — repository-internal code, stable surface; pinned test contracts may move in later phases)

