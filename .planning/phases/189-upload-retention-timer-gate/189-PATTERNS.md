# Phase 189: Upload Retention + Timer Gate - Pattern Map

**Mapped:** 2026-12-16
**Files analyzed:** 10 (4 modified production targets across 9 logical seams + 1 recommended new module + 5 locale catalogues + 2 test files)
**Analogs found:** 10 / 10

> Every analog path below is git-tracked source (`git ls-files` verified for `server.js`, `db-adapter.mjs`, `pass-token.mjs`, `tz.js`, `export/backup.js`, `test/upload.test.mjs`, `test/time-timer.test.mjs`, `test/helpers/server.mjs`, `test/governance.test.mjs`, `test/pass-token.test.mjs`, `src/locales/*.json`, `test/error-codes.test.mjs`, `test/i18n-core-features.test.mjs`, `scripts/i18n-scan.mjs`).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — orphan sweep helper `sweepOrphanFiles` + boot/tick wiring (MED-09 D-01/D-02) | service (sweep helper) | batch / file-I/O | `server.js:5432` `sweepAbandonedTimers` + `export/backup.js:255` `purgeSnapshots` + boot block `server.js:16876-16922` | exact |
| `server.js` — delete purge helper `purgeWorkspaceFiles` + 2 delete-route call sites (MED-09 D-03) | service (file cleanup) | file-I/O | `server.js:14243-14252` doc-PUT unlink + `server.js:16034-16042` `uploadBinary` unlink log + delete tails `server.js:14309-14325`, `server.js:10768-10828` | exact |
| `server.js` — `timerStart` permission gate (LOW-09 D-04) | service (guard) | request-response | `server.js:2261-2297` doc-PUT content-write funnel + `server.js:5301` archived check | exact |
| `server.js` — `timerWriteStopEntry` close-no-entry gate (LOW-09 D-05) | service (guard) | request-response | `server.js:5244-5251` deleted-task/archived `{ change: null }` returns | exact |
| `server.js` — timer POST outcome mapping (LOW-09 D-04) | route | request-response | `server.js:14880-14891` existing outcome mapping | exact |
| `file-retention.mjs` (NEW, recommended per RESEARCH Open Q1 — planner discretion) | utility (pure helper module) | file-I/O / batch | `tz.js` + `pass-token.mjs` (importable root helpers: "extracted so tests can import without booting server") | role-match |
| `src/locales/en.json`, `fr.json`, `es.json`, `de.json`, `nl.json` — add `err.projectPermDenied` | config (catalogue) | transform | existing `err.timer*` block `src/locales/en.json:2486-2492` (same slot in all 5) | exact |
| `test/upload-retention.test.mjs` (NEW) — MED-09 red-first regressions | test | file-I/O + HTTP | `test/upload.test.mjs` (upload/plant fixtures) + `test/pass-token.test.mjs` (module unit cells) + `test/governance.test.mjs:218-282` (governance delete) + `test/time-timer.test.mjs:55-84` (boot-sweep reboot fixtures) | exact |
| `test/time-timer.test.mjs` (EXTEND, or NEW `test/time-timer-gate.test.mjs`) — LOW-09 regressions | test | HTTP / request-response | same file: fixtures `:55-84`, helpers `:150-166`, archived-close test `:651-709` | exact |
| `test/error-codes.test.mjs` / i18n parity gates (unchanged, must stay green) | test | static | `test/error-codes.test.mjs:20-29` + `test/i18n-core-features.test.mjs:240-304` | exact |

**Note on `db-adapter.mjs`:** no signature change. The reaper reads docs via `db.all('select doc from workspaces')`; timer flows keep all writes on the `scope` passed to `db.tx` (pg tx-scope rule — see RESEARCH Pitfall 3).

---

## Pattern Assignments

### 1. `server.js` — orphan sweep helper (service, batch/file-I/O)

**Analog:** `server.js:5432-5434` (`sweepAbandonedTimers`) + `export/backup.js:255-289` (`purgeSnapshots`)

**Injectable-clock helper shape** (`server.js:5432-5434`):
```js
async function sweepAbandonedTimers({ nowMs = now(), capMs = TIME_MAX_MINUTES * 60_000 } = {}) {
  return (await db.run('update time_timers set status = ? where status = ? and started_at < ?', ['abandoned', 'open', nowMs - capMs]))?.changes || 0;
}
```
Reuse the same `{ nowMs = now(), graceMs = 24 * 3600 * 1000 } = {}` defaulted-options signature for `sweepOrphanFiles`. D-01 fixes the grace window at 24h (no env knob).

**Filesystem sweep + best-effort removal shape** (`export/backup.js:255-289`, `purgeSnapshots`):
```js
export function purgeSnapshots(maxAgeMs = 30 * 24 * 3600 * 1000, { now = Date.now() } = {}) {
  const { backupsDir } = dataDirs();
  const dir = path.join(backupsDir, '.snapshots');
  if (!fs.existsSync(dir)) return 0;
  const cutoff = now - maxAgeMs;
  let purged = 0;
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.tar.gz')) continue;
    const full = path.join(dir, entry);
    let mtime;
    try {
      mtime = fs.statSync(full).mtimeMs;
    } catch {
      continue;
    }
    if (mtime > cutoff) continue;
    try {
      fs.rmSync(full, { force: true });
    } catch {
      continue;
    }
    ...
    purged += 1;
  }
  return purged;
}
```
Mirror its discipline: missing dir → 0 (the boot creates `FILES_DIR` at `server.js:1101`: `fs.mkdirSync(FILES_DIR, { recursive: true });`), per-entry `stat` failure → skip (never unlink what you cannot age), never throw out of the sweep. Use the literal fixed constants, not env.

**Reference-set + containment contract (D-01 / Pitfalls 4–6):**
- Reference ids come from **all** `workspaces.doc` rows: `db.all('select doc from workspaces')`, collect `Array.isArray(doc?.data?.files)` → `typeof f?.id === 'string'`. Any `JSON.parse` failure aborts the sweep (return 0, `logWarn` once) — fail closed (Pitfall 4).
- Enumerate only `FILES_DIR` (`server.js:198-199`: `const FILES_DIR = path.join(DATA_DIR, 'files');`); gate names with safe id `/^[A-Za-z0-9_-]+$/` and confirm `path.dirname(path.join(FILES_DIR, name)) === FILES_DIR` (doc-PUT precedent `server.js:14248`).
- Referenced id → KEEP regardless of age. Unreferenced + `nowMs - mtimeMs > graceMs` → best-effort `fs.unlink` with basename + errno logging only (`server.js:16037-16039`, see Shared Patterns).

**If extracted into a root module (`file-retention.mjs`), analog:** `tz.js:1-4`:
```js
/* Timezone resolution funnel (Phase 44, D-05/D-06/D-07) — the single
   label→zone choke point every resolution site calls. Extracted from
   server.js so tests can import the funnel without booting the server
   (server.js opens its DB and listens on import). Zero runtime deps. */
```
and `pass-token.mjs:15-16`: "Kept in its own module because server.js boots a real server on import — the unit test imports this file directly." Same rationale, same root placement (`ls *.mjs` root modules: `pass-token.mjs`, `search-terms.mjs`, `tz.js`, `db-adapter.mjs`).

---

### 2. `server.js` — boot + unref'd daily tick wiring (service, batch)

**Analog:** `server.js:16876-16888` (`purgeSnapshots` block, verbatim from RESEARCH) + `server.js:16915-16922` (async restore-reaper discipline)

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

Async interval twin (`server.js:16915-16922`) — required shape when the sweep is async (reads DB + stats files). D-02 requires **both** inner try/catch and promise `.catch(logWarn)`; `.unref()` mandatory; `logInfo` only when removed count > 0:

```js
  setInterval(() => {
    sweepStaleRestoreRuns()
      .then(s => {
        if (s.marked) logInfo(`restore run sweep: marked ${s.marked} stale running restore(s) interrupted`);
        if (s.released) logInfo(`restore lock sweep: released ${s.released} stale claim(s)`);
      })
      .catch(err => logWarn(`restore lock reaper: ${err?.message || err}`));
  }, RESTORE_CLAIM_STALE_MS / 4).unref();
```

Boot placement: beside the snapshot purge / timer abandon sweep at `server.js:16876-16909` (after `await bootstrap()`, where `FILES_DIR` exists). Boot await must be caught (never kill boot).

---

### 3. `server.js` — post-commit tag-matched delete purge + 2 call sites (service, file-I/O)

**Analog:** doc-PUT unlink loop `server.js:14243-14252`, unlink-log discipline `server.js:16034-16042`, delete route tails `server.js:14309-14325` (owner) and `server.js:10768-10828` (governance).

**Tag contract** (`server.js:1342-1349`):
```js
const uploadTag = wsId => sha256(String(wsId)).slice(0, 16);
const UPLOAD_ID_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/;
function uploadOwnedBy(wsId, id) {
  if (typeof id !== 'string') return false;
  const m = UPLOAD_ID_RE.exec(id);
  if (!m) return true; // unprefixed/legacy ids are unbound-but-accepted
  return m[1] === uploadTag(wsId);
}
```
Delete purge must match `UPLOAD_ID_RE.exec(name)?.[1] === uploadTag(wsId)` — **never** `uploadOwnedBy` (returns `true` for legacy ids, would delete foreign legacy binaries). Safe-id gate + `path.dirname(...) === FILES_DIR` before unlink (doc-PUT line `14248`).

**Owner DELETE tail** (`server.js:14309-14325`):
```js
    const deletedLogo = await db.tx(async () => {
      const committed = await db.get('select doc from workspaces where id = ?', [ctx.ws.id]);
      const committedLogo = docLogo(committed)?.file || null;
      await db.run('delete from memberships where workspace_id = ?', [ctx.ws.id]);
      await db.run('delete from invites where workspace_id = ?', [ctx.ws.id]);
      await db.run('delete from workspaces where id = ?', [ctx.ws.id]);
      return committedLogo;
    });
    /* SEC-05: contained unlink of the workspace logo ... */
    const deletedLogoPath = deletedLogo ? containedLogoPath(deletedLogo) : null;
    if (deletedLogoPath) fs.unlink(deletedLogoPath, () => {});
    else if (deletedLogo)
      logWarn(`SEC-05: refused unlink of non-contained logo.file (${refusedLogoFileShape(deletedLogo)}) for workspace (slug: ${ctx.ws.slug})`);
    logInfo(`workspace deleted "${ctx.ws.name}" (slug: ${ctx.ws.slug}) by ${ctx.user.email}`);
    return json(res, 200, { deleted: true, nextSlug: (await membershipsOnly(ctx.user.id))[0]?.slug || null });
```
Call `purgeWorkspaceFiles(ctx.ws.id)` **after** the `db.tx` resolves (post-commit — Pitfall "Deleting binaries before the delete transaction commits").

**Governance delete tail** (`server.js:10819-10828`): same tx + logo unlink, workspace id is `ws.id` (row read at `server.js:10708`):
```js
    await logSecurity(operator.id, 'workspace_deleted');
    logInfo(`workspace deleted (governance) "${ws.name}" (slug: ${ws.slug}) by ${operator.email}`);
    return json(res, 200, { deleted: true });
```
Add `purgeWorkspaceFiles(ws.id)` beside the logo unlink, post-commit, before the response.

**Doc-PUT unlink loop** (`server.js:14243-14252`, safe-id/containment + ENOENT-silent precedent):
```js
      for (const fileId of storedFileIds) {
        if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId) || !uploadOwnedBy(row.id, fileId)) continue;
        fs.unlink(path.join(FILES_DIR, fileId), err => {
          if (err && err.code !== 'ENOENT') logWarn(`file unlink ${fileId}: ${err.message}`);
        });
      }
```

**Unlink log discipline (use this wording, not `err.message`)** (`server.js:16034-16042`):
```js
      new Promise(res => {
        fs.unlink(dest, err => {
          if (err && err.code !== 'ENOENT') {
            logWarn(`upload cleanup unlink failed for ${path.basename(dest)} (${err.code || 'unknown'})`);
          }
          res();
        });
      });
```
`ENOENT` = silent success; never log absolute paths or `err.message`; never throw on unlink failure.

---

### 4. `server.js` — `timerStart` project permission gate (service, request-response)

**Analog:** doc-PUT content-write funnel `server.js:2261-2297` (stored-doc authority + `EDIT_RANK` comparison) and existing archived check in `timerStart` (`server.js:5297-5302`).

**Current `timerStart` head** (`server.js:5289-5304`, read verbatim):
```js
async function timerStart(ctx, taskId, body = {}) {
  return db.tx(async scope => {
    const wsRow = await scope.get('select id, doc, revision from workspaces where id = ?', [ctx.ws.id]);
    if (!wsRow) return { workspaceMissing: true };
    /* Idempotence first (SC1): a start on the already-running task returns
       the running timer — no write, no second row, no doc checks. */
    const open = await scope.get('select * from time_timers where workspace_id = ? and user_id = ? and status = ?', [ctx.ws.id, ctx.user.id, 'open']);
    if (open && open.task_id === taskId) return { started: open };
    const doc = JSON.parse(wsRow.doc);
    const task = (Array.isArray(doc?.data?.tasks) ? doc.data.tasks : []).find(t => t?.id === taskId);
    if (!task) return { taskMissing: true };
    const project = (Array.isArray(doc?.data?.projects) ? doc.data.projects : []).find(p => p?.id === task.project);
    if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin && project?.archived === true) return { archived: true };
    const stamp = now();
    let ack = null;
    if (open) {
```
**Insert the D-04 gate immediately after the archived check (before `const stamp = now();` and before `if (open)`)** — Pitfall 9. Below admin only (`ROLE_RANK[...] < ROLE_RANK.admin`): explicit `if (!project) return { permDenied: true };` (fail-closed — `canSeeProject(undefined)` returns `true`, Pitfall 1), then `const teams = await teamsOfMember(ctx.ws.id, ctx.membership.member_id, ctx.membership);` (pass membership row to skip the `user_id` lookup — Pitfall 3), then require:
- `canSeeProject(project, ctx.membership.member_id, teams)` (`server.js:1810-1815`)
- `PROJECT_PERMS.indexOf(projectPermFor(project, ctx.membership.member_id, teams, ctx.membership.role)) >= PROJECT_PERMS.indexOf('Can edit')`

**Permission ladder sources** (verbatim, already in RESEARCH):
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

**PUT-funnel rank comparison to mirror** (`server.js:2274, 2296`):
```js
    const EDIT_RANK = PROJECT_PERMS.indexOf('Can edit');
    ...
      if (PROJECT_PERMS.indexOf(effFor(tProj)) < EDIT_RANK) permDeniedTasks.add(t.id);
```
Do **not** duplicate a parallel predicate — use the single ladder. Below-admin archived refusal stays unchanged (`400 TIME_ERR.archived`); admin/owner skip the whole block (`projectPermFor` returns `'Full access'` anyway; keep the archived check as is).

**Role rank definition** (`server.js:420`): `ROLE_RANK = { viewer: 1, member: 2, admin: 3, owner: 4 }`.

---

### 5. `server.js` — `timerWriteStopEntry` close-with-no-entry gate (service, request-response)

**Analog:** existing deleted-task / archived returns at `server.js:5243-5251` (verbatim):
```js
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
**D-05 extension:** inside the same `ROLE_RANK[...] < ROLE_RANK.admin` guard, resolve `memberTeams = await teamsOfMember(ctx.ws.id, ctx.membership.member_id, ctx.membership)` once and return `{ change: null }` when `!project || !canSeeProject(project, ctx.membership.member_id, memberTeams) || PROJECT_PERMS.indexOf(projectPermFor(project, ctx.membership.member_id, memberTeams, ctx.membership.role)) < PROJECT_PERMS.indexOf('Can edit')`. Keep the archived return; never throw (Pitfall 7 — a throw rolls back the already-issued `status = 'stopped'` flip and leaves the timer open). Helper is already `async` (`server.js:5237`), so the `await` needs no signature change.

**Callers already handle `{ change: null }`** — `timerStart` switch branch `server.js:5327-5328`, `timerStop` `server.js:5420-5422`; route omits `timeChanges` when `ack` is null (`server.js:14898-14902`). No caller change needed.

---

### 6. `server.js` — timer route outcome mapping (route, request-response)

**Analog:** `server.js:14880-14891` (verbatim in RESEARCH):
```js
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
**Add** (static quoted code literal — the scanner at `test/error-codes.test.mjs:20` only matches literals):
```js
    if (timerOutcome.permDenied) return fail(res, 403, 'projectPermDenied', 'You do not have permission to edit this project');
```
Place after `taskMissing`/before or after `archived` as appropriate (route-level only for start outcomes; `timerOutcome.permDenied` only emitted by `timerStart`). Keep the upstream `if (ctx.membership.member_id == null) return fail(res, 403, 'timeEntryForbidden', ...)` at `server.js:14879`.

**Error envelope source** (`server.js:7465-7467`):
```js
function fail(res, status, code, message, extra) {
  return json(res, status, { error: message, code, ...extra });
}
```

---

### 7. `src/locales/{en,fr,es,de,nl}.json` — add `err.projectPermDenied` (config, transform)

**Analog:** same file, existing timer/time `err.*` block (`src/locales/en.json:2486-2492`; key sits adjacent in each catalogue — `de/es/nl` line 2492, `fr` line 2532 for `err.timerConflict`).
```json
  "err.timeEntryForbidden": "You can only change your own time entries",
  "err.timeEntryProjectArchived": "This project is archived — its time entries are read-only",
  "err.timerInvalidRequest": "This timer request is not valid",
  "err.timerTaskNotFound": "Task not found",
  "err.timerNotRunning": "No timer is running in this workspace",
  "err.timerOverCap": "This timer ran past the 24-hour cap — keep the time (logs at most 24h) or discard it",
  "err.timerConflict": "Timer changed elsewhere — retry",
```
Add `"err.projectPermDenied"` (non-empty, localized) to all five in the **same commit** as the `fail(res, 403, 'projectPermDenied', ...)` site — en+fr required by `test/error-codes.test.mjs:23-29`, es/de/nl by structural parity `test/i18n-core-features.test.mjs:240-248`. Dead-key gate stays green via `src/core/i18n.js:249` (`const key = \`err.${code}\`;`) and prefix handling `scripts/i18n-scan.mjs:1363-1369`. No other locale keys, no new error code.

---

### 8. `test/upload-retention.test.mjs` (NEW) — MED-09 red-first suite (test, file-I/O + HTTP)

**Analog:** `test/upload.test.mjs` (upload race + plant fixtures) + `test/pass-token.test.mjs` (importable-module unit cells) + `test/governance.test.mjs:218-282` (governance delete with dispositions) + `test/time-timer.test.mjs:55-84` (seeded workspace fixture).

**Header + imports shape** (`test/upload.test.mjs:1-10`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, client, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
```

**Raw upload helper** (`test/upload.test.mjs:29-35`):
```js
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}
```

**Plant doc-referenced binary** (`test/upload.test.mjs:82-98`):
```js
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

**Module unit test header** (`test/pass-token.test.mjs:1-10`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { passTokenOk } from '../pass-token.mjs';
```
If `file-retention.mjs` is extracted, import `sweepOrphanFiles` / `purgeWorkspaceFiles` (or whatever names chosen) here directly and drive `{ nowMs, graceMs }` deterministically — no sleeping/backdating for unit cells. Keep one boot-wiring integration cell using `startServer({ dataDir })` reboot (`test/helpers/server.mjs:52-59`) and `fs.utimesSync` only if needed.

**Governance delete fixture** (`test/governance.test.mjs:218-248`): `startServer({})` → operator `login(..., ADMIN.email, ADMIN.password)` → victim workspace + landing workspace via helper `plainWorkspace` → `operator.post('/api/auth/operator/workspaces/${ws.id}/delete', { confirmSlug, dispositions: [...] })`. Note: governance delete requires an **empty** workspace doc (`projects.length > 0 || hasTasks` → 409 `workspaceNotEmpty`, `server.js:10718-10722`), so upload binaries without adding projects/tasks; send dispositions for every member.

**Owner delete:** `admin.client.del('/api/workspaces/acme')` (owner) — verify tag-matching binaries removed, other workspace's tag + legacy unprefixed binaries remain.

---

### 9. `test/time-timer.test.mjs` (extend) or NEW `test/time-timer-gate.test.mjs` — LOW-09 regressions (test, HTTP)

**Analog:** same file — fixture `:55-84`, helpers `:150-166`, archived-close test `(x)` `:651-709`, direct-db rewrite pattern.

**Fixture shape** (`test/time-timer.test.mjs:55-84`): seeds `p_timer`/`p_live` public projects, tasks `t_timer_a/b/c/live`, second member via invite+signup. Extend with a private hidden project (`private: true`, members/lead = owner only) + task, a public `'Can view'` project (`perms: { [memberMid]: 'Can view' }`) + task, and a `'Can edit'` control project/task. Use `withDb(server.dbPath, ...)` to mutate stored doc (analog `setProjectArchived` at `:156-165`):
```js
const setProjectArchived = (pid, flag) =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select id, doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    const p = (doc.data.projects || []).find(pp => pp?.id === pid);
    if (!p) throw new Error(`project ${pid} not found`);
    if (flag) p.archived = true;
    else delete p.archived;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), row.id);
  });
```
Write a sibling helper `setProjectPerms(pid, perms)` / `setProjectPrivate(pid, ...)` for the new cells.

**Member post helper** (`:166`): `const memberTimerPost = body => member.post('/api/workspaces/acme/timer', body);`

**Archived-close baseline to mirror for hidden/below-edit twins** (`test/time-timer.test.mjs:651-666`): stop returns `200`, `timer.status === 'stopped'`, `timeChanges === undefined`, `openRows().length === 0`, zero entries on the task, zero `loggedTimeOn` activity rows. Keep that test green after D-05.

**Timer state helpers** (`:34-48`): `openRows`, `allRows`, `resetTimers`, `storedDoc`, `taskEntries`, `entriesOf`, `backdateOpenTimer` (`:150`).

---

## Shared Patterns

### Keyed error envelope + route mapping
**Source:** `server.js:7465-7467` (`fail`), `server.js:5210-5215` (`timerKeyedError`)
```js
function fail(res, status, code, message, extra) {
  return json(res, status, { error: message, code, ...extra });
}
```
```js
function timerKeyedError(code, message, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}
```
**Apply to:** timer route new 403 mapping (static quoted code literal only). Never inline `json(res, 403, { error: ... })` (`test/error-codes.test.mjs:33-35`). No throw inside `timerWriteStopEntry` for D-05.

### Single permission ladder (stored-doc authority)
**Source:** `server.js:1795-1803` (`teamsOfMember`), `server.js:1810-1815` (`canSeeProject`), `server.js:1894-1919` (`PROJECT_PERMS`, `projectPermFor`), `EDIT_RANK` comparison `server.js:2274/2296`, `ROLE_RANK` `server.js:420`
**Apply to:** `timerStart` (D-04) and `timerWriteStopEntry` (D-05). Mirror the two-term check (`canSeeProject` AND rank ≥ `'Can edit'`), explicit `!project` fail-closed, `teamsOfMember(wsId, memberId, ctx.membership)`, below-admin guard.

### Injectable-clock sweep helper
**Source:** `server.js:5432-5434` (`sweepAbandonedTimers`)
**Apply to:** `sweepOrphanFiles({ nowMs = now(), graceMs = 24 * 3600 * 1000 } = {})`; fixed 24h grace constant (no env knob); tests drive age.

### Boot + unref'd interval hygiene
**Source:** `server.js:16876-16888` (`purgeSnapshots`), `server.js:16915-16922` (async restore reaper), `export/backup.js:255-289`
**Apply to:** orphan sweep boot pass + daily 24h tick; inner try/catch + promise `.catch(logWarn)` + `.unref()`; `logInfo` only when removed > 0.

### Best-effort unlink logging
**Source:** `server.js:16034-16042` (`uploadBinary`), `server.js:14243-14252` (doc-PUT unlink)
**Apply to:** orphan reaper unlinks and workspace-delete purge unlinks: `if (err && err.code !== 'ENOENT') logWarn(\`... ${path.basename(file)} (${err.code || 'unknown'})\`)`; ENOENT silent; never absolute paths; never throw; safe-id + containment gate before unlink.

### Upload workspace tag
**Source:** `server.js:1342-1349` (`uploadTag`, `UPLOAD_ID_RE`, `uploadOwnedBy`), mint `server.js:16102`
**Apply to:** delete purge tag match `UPLOAD_ID_RE.exec(name)?.[1] === uploadTag(wsId)`. Do not use `uploadOwnedBy` for the delete purge (legacy allowance).

### Locale error contract
**Source:** `src/locales/en.json:2486-2492` + 4 siblings; tests `test/error-codes.test.mjs:20-29`, `test/i18n-core-features.test.mjs:240-248`, `scripts/i18n-scan.mjs:1363-1369`, `src/core/i18n.js:249`
**Apply to:** add `err.projectPermDenied` ×5 in the same commit as the route emission; no new code, no other locale keys.

### Test harness
**Source:** `test/helpers/server.mjs:52-59` (`startServer({ dataDir })` reboot reuse), `:185-222` (`client` with cookie jar), `:140-159` (operator fixture), `withDb` export
**Apply to:** both new suites (boot-sweep reboot against one `dataDir`, owner/governance delete HTTP cells, timer gate cells).

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| — | — | — | None. Every seam has an existing in-repo analog; the pure file helper module (if extracted) follows the established root-module pattern (`tz.js`, `pass-token.mjs`, `search-terms.mjs`). |

## Metadata

**Analog search scope:** repo root (`server.js`, root `*.mjs` modules, `export/backup.js`), `src/locales/`, `test/`, `test/helpers/`
**Files scanned:** 14 source/test files + `git ls-files` tracking check
**Pattern extraction date:** 2026-12-16
