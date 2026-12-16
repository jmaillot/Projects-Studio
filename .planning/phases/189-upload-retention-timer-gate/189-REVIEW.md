---
phase: 189-upload-retention-timer-gate
reviewed: 2026-12-16T18:29:53Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - Dockerfile
  - file-retention.mjs
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/dependencies.test.mjs
  - test/time-timer.test.mjs
  - test/upload-retention.test.mjs
findings:
  critical: 0
  warning: 3
  info: 6
  total: 9
status: issues_found
---

# Phase 189: Code Review Report

**Reviewed:** 2026-12-16T18:29:53Z
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Reviewed the two Phase 189 changesets: MED-09 upload retention (`file-retention.mjs`, `sweepOrphanUploads` boot/daily wiring, post-commit tag-matched purges on both workspace-delete routes, Dockerfile COPY + dependency pin) and LOW-09 timer project-permission gate (`timerStart` D-04 gate, `timerWriteStopEntry` D-05 close-with-no-entry gate, keyed 403 `projectPermDenied` + 5 catalogues, regression suites).

Core logic is sound: the sweep's safe-id/containment/regular-file gates, ENOENT-silent unlink discipline, exact-tag purge (never `uploadOwnedBy`), fail-closed corrupt-doc handling, the explicit `!project` fail-closed guard before `canSeeProject`, the never-throw `{ change: null }` stop-entry gate, the route outcome ordering, locale parity, and the Dockerfile runtime COPY + import-graph guard all hold up. No BLOCKER-level defect was found in the phase-introduced code.

Three WARNING-level robustness/maintainability defects in `file-retention.mjs` and the duplicated timer permission ladder in `server.js` should be fixed. Informational observations cover the effective reap latency, mirror-regex drift, diagnostics, a missing D-05 test branch, and a pre-existing (out-of-diff) PostgreSQL transaction-scope issue in the delete routes this phase touches.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: `sweepOrphanFiles` can throw when `referencedIds` is omitted or not a Set — violates its "never throws" contract

**File:** `file-retention.mjs:63` and `file-retention.mjs:85`
**Issue:** The exported helper is documented as "never throws" (lines 55–62) and is called from a boot/interval path whose safety relies on that contract, but `referencedIds` has no default and no shape guard. A direct call such as `sweepOrphanFiles({ filesDir })` (or any caller passing an array/undefined) throws `TypeError: referencedIds.has is not a function` from inside the loop at line 85 — outside the `readdirSync` try/catch at lines 67–71 — so the error escapes the module. `sweepOrphanUploads` in `server.js` would catch it, but the pure-module contract is false for any other consumer.
**Fix:** Fail closed rather than defaulting to an empty set (an empty set would reap every past-grace file):
```js
export function sweepOrphanFiles({ filesDir, referencedIds, nowMs = Date.now(), graceMs = ORPHAN_GRACE_MS, warn = () => {} } = {}) {
  if (!referencedIds || typeof referencedIds.has !== 'function') {
    warn('', 'invalid-referenced-ids'); // or return quietly — key point: zero removals
    return { removed: 0, failed: 0 };
  }
  ...
```

### WR-02: Unreadable `filesDir` is swallowed with zero diagnostics — retention silently stops

**File:** `file-retention.mjs:67-71` and `file-retention.mjs:109-113`
**Issue:** Both `sweepOrphanFiles` and `purgeWorkspaceFiles` catch every `readdirSync` error and return `{ removed: 0, failed: 0 }` without calling `warn`. A missing directory (ENOENT) is benign, but an `EACCES`/`EIO` permission or I/O failure on `DATA_DIR/files` silently disables the whole retention control on every boot and every daily tick with no log line anywhere (`sweepOrphanUploads` only logs when `removed > 0`, and the server never sees an error). That is a fail-closed but completely invisible failure of the security/retention control.
**Fix:** Distinguish ENOENT from real errors and surface the bare errno through the `warn` callback (no path, matching the existing discipline):
```js
  try {
    names = fs.readdirSync(filesDir);
  } catch (err) {
    if (err?.code !== 'ENOENT') warn(path.basename(String(filesDir)), err?.code || 'unknown');
    return { removed, failed };
  }
```
(Apply the same in `purgeWorkspaceFiles`; in `sweepOrphanUploads` pass a warn that logs, so the failure becomes visible in the daily tick.)

### WR-03: Timer project-permission ladder is duplicated verbatim in `timerStart` and `timerWriteStopEntry`

**File:** `server.js:5269-5278` and `server.js:5344-5353`
**Issue:** The D-05 and D-04 gates copy the same below-admin permission ladder (`!project` fail-closed → `teamsOfMember` → `canSeeProject` AND `PROJECT_PERMS.indexOf(projectPermFor(...)) < PROJECT_PERMS.indexOf('Can edit')`). The phase plan explicitly frames this as "the single permission ladder … never a parallel predicate", yet there are now two independent copies in addition to the PUT funnel's own inline `effFor` gate. Any future change to the write-tier rule (e.g. a new tier, a role exception, or a different team lookup) must be made in lock-step in both copies; a missed branch silently grants or denies timer writes inconsistently between start and stop.
**Fix:** Extract one helper and call it from both sites:
```js
async function timerProjectWritable(ctx, project) {
  if (ROLE_RANK[ctx.membership.role] >= ROLE_RANK.admin) return true;
  if (!project) return false;
  const memberTeams = await teamsOfMember(ctx.ws.id, ctx.membership.member_id, ctx.membership);
  return (
    canSeeProject(project, ctx.membership.member_id, memberTeams) &&
    PROJECT_PERMS.indexOf(projectPermFor(project, ctx.membership.member_id, memberTeams, ctx.membership.role)) >= PROJECT_PERMS.indexOf('Can edit')
  );
}
```
Then `timerStart`: `if (!(await timerProjectWritable(ctx, project))) return { permDenied: true };` and `timerWriteStopEntry`: `if (!(await timerProjectWritable(ctx, project))) return { change: null };`.

## Info

### IN-01: Effective orphan age before removal is up to ~48h, not 24h

**File:** `server.js:17028-17033` and `file-retention.mjs:86`
**Issue:** The tick period equals the grace (`ORPHAN_GRACE_MS` = 24h) and the age check is strict (`nowMs - mtimeMs <= graceMs` keeps). A file orphaned just after a tick is ~24h old at the next tick (inside the strict grace, kept) and is only reaped at the following tick, ~48h later. The boot/interval log text ("older than 24h") and the D-01 wording can read as a 24h bound. Bounded retention still holds, so this is informational; either state the ≤48h effective bound in the comments or tick more often than the grace.
**Fix:** Document the effective bound in the boot/interval comment, or decouple tick period (`ORPHAN_GRACE_MS / 4`) from the grace constant.

### IN-02: `TAGGED_UPLOAD_RE` is a silent mirror of `server.js` `UPLOAD_ID_RE`

**File:** `file-retention.mjs:36` (mirror of `server.js:1344`)
**Issue:** The purge regex is a copy of the server's upload-id regex, acknowledged in a comment. If the id shape changes in `server.js` (e.g. tag length or suffix alphabet), `purgeWorkspaceFiles` silently stops matching every upload (returns `removed: 0`) and workspace delete leaks binaries until the daily reaper (up to ~48h). Since `server.js` already imports `file-retention.mjs`, the regex can be a single shared export instead of a mirror.
**Fix:** Export the regex from `file-retention.mjs` (e.g. `export const TAGGED_UPLOAD_RE = …`) and define `const UPLOAD_ID_RE = TAGGED_UPLOAD_RE;` in `server.js` so the two cannot drift.

### IN-03: Stat failures are not counted in `failed`

**File:** `file-retention.mjs:81-84` and `file-retention.mjs:121-126`
**Issue:** In both helpers, an `lstatSync` failure logs via `warn` and skips the entry without incrementing `failed`, while an `unlinkSync` failure increments `failed`. The returned `{ removed, failed }` therefore under-reports failures (e.g. the EACCES unit cell returned `{ removed: 0, failed: 0 }` with a warning emitted).
**Fix:** Either increment `failed` for non-ENOENT `lstatSync` errors or document explicitly that `failed` counts unlink failures only.

### IN-04: `sweepOrphanUploads` catch-all blames the workspace doc for every failure

**File:** `server.js:5495-5509`
**Issue:** Any error thrown in the whole wrapper (DB query failure, `sweepOrphanFiles` bug, `collectReferencedFileIds` parse error) logs the single message `upload orphan sweep aborted: workspace doc unreadable` and drops the error code, so an operator cannot distinguish a corrupt doc from a DB outage or a filesystem bug.
**Fix:** Log the errno/class without user data/paths, e.g. `logWarn(\`upload orphan sweep aborted (${err?.name || 'error'})\`)` or branch on `SyntaxError` vs DB errors.

### IN-05: Pre-existing — both workspace-delete transactions ignore the `scope` argument on PostgreSQL

**File:** `server.js:10844-10900` (governance delete) and `server.js:14394-14408` (owner delete)
**Issue:** This is pre-existing and not introduced by Phase 189 (the phase only adds the comment + `purgeWorkspaceFiles` call after the `db.tx` resolves), but it directly bears on the new "post-commit" guarantee the comments assert. Both routes call `db.tx(async () => { await db.get(...); await db.run(...); ... })` — the callback ignores the `scope` handed in by `pgTx` (`db-adapter.mjs:750-769`) and `pgGet`/`pgRun` execute on the pool (a different connection). On `DB_URL=postgres://`, the `memberships`/`invites`/`workspaces`/`audit_log` writes are therefore **not** in a transaction: a mid-body failure leaves memberships/invites deleted with no rollback, and the route rejects before the new `purgeWorkspaceFiles` runs while rows are already gone (and `begin`/`commit` on the checked-out client are empty). 49 call sites in `server.js` use `db.tx(async () => …)` this way; the timer code correctly uses `db.tx(async scope => … scope.get/run)`. SQLite (the default) masks it because every call shares one connection.
**Fix (follow-up, outside this phase's diff):** Convert the delete routes (and eventually the other `() =>` tx bodies) to use the checked-out `scope`:
```js
const deletedLogo = await db.tx(async scope => {
  const committed = await scope.get('select doc from workspaces where id = ?', [ws.id]);
  ...
  await scope.run('delete from memberships where workspace_id = ?', [ws.id]);
  ...
});
```

### IN-06: D-05 missing-project stop branch has no regression cell

**File:** `server.js:5270` vs `test/time-timer.test.mjs:812-864`
**Issue:** The start gate's `t_orphan` fail-closed case is tested, and the D-05 stop gate is tested for hidden / below-tier / switch-away, but `timerWriteStopEntry`'s `!project → { change: null }` branch (a running timer whose task's `project` id resolves to nothing, stopped below admin) is not exercised — a future removal of that explicit term (the `canSeeProject(undefined)` fail-open trap) would pass the suite on the stop side.
**Fix:** Add one `low09 stop gate` cell: start on a member-visible task, rewrite the stored task's `project` to a nonexistent id (or delete the project) via `withDb`, stop, assert 200 `stopped`, no `timeChanges`, no entry/activity, zero open rows.

---

_Reviewed: 2026-12-16T18:29:53Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
