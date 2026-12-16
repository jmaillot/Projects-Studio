# Phase 189: Upload Retention + Timer Gate - Context

**Gathered:** 2026-12-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Two independent hardening fixes on cleanup surfaces (requirement SEC-10): (1) uploaded binaries gain bounded retention — orphans (uploads never attached to a doc record, or binaries left behind by deleted workspaces) expire while every live reference survives indefinitely (MED-09, `server.js:handleUpload.files-unbounded-retention`); (2) the timer start route (and every timer time-entry write) enforces the same `canSeeProject` + `projectPermFor` tier the REST doc-PUT funnel enforces for time-entry writes (LOW-09, `server.js:timerStart.timer-route-misses-project-perm-gate`). Each fix ships with a named regression test that fails pre-fix (milestone constraint).

</domain>

<decisions>
## Implementation Decisions

### Orphan reaper policy (MED-09)

- **D-01:** Orphan grace window is a fixed **24 hours**. An orphan = a binary in `DATA_DIR/files` whose id appears in no stored workspace doc's `data.files` set and whose file age (mtime) exceeds the grace window. **Every live reference (id present in any stored workspace doc's `data.files`) is never reaped, regardless of age.** Legacy/unprefixed ids are covered by the same rule (unreferenced + old enough → reap). The sweep helper accepts injectable `{ nowMs, graceMs }` options — the `sweepAbandonedTimers` precedent (`server.js:5432`) — so tests drive age without sleeping or backdating files.
- **D-02:** The sweep runs at **boot + an unref'd daily tick** (24h interval), following the `purgeSnapshots` idiom (`server.js:16876-16888`): try/catch inside the callback AND a promise `.catch(logWarn)`, `.unref()`, `logInfo` only when it actually removed something (no per-tick spam).

### MED-09 cleanup scope

- **D-03:** Scope is **reaper + immediate binary purge on both workspace-delete routes** — the owner `DELETE /api/workspaces/:slug` (`server.js:14298`) and the operator governance workspace delete (`server.js:10770`). After the row purge commits, unlink every binary in `DATA_DIR/files` whose **workspace tag** (`uploadTag(wsId)`, Phase 186 LOW-03 prefix) matches the deleted workspace. Legacy/unprefixed ids cannot be tag-matched and are left to the reaper. **No aggregate per-workspace/per-user upload quota in this phase** (see Deferred Ideas); no new 429 error code, no new locale keys.

### Timer gate (LOW-09)

- **D-04:** Below workspace-admin, `timerStart` resolves the task's **stored** project (stored-doc authority) and requires `canSeeProject(project, member_id, liveTeamIds)` AND `projectPermFor(project, member_id, liveTeamIds, role) >= 'Can edit'` (live team ids via `teamsOfMember`). Refusal is a **keyed 403 `projectPermDenied`** (PUT-funnel parity, as the finding recommends); the existing `404 timerTaskNotFound` stays only for genuinely missing tasks. A task whose project cannot be resolved is refused **fail-closed** below admin. Admin/owner keep today's behavior (`projectPermFor` returns `'Full access'` for them anyway); the below-admin archived refusal is unchanged. Super-access synthetic memberships (`member_id == null`) stay refused upstream by the existing `timeEntryForbidden` check.
- **D-05:** The gate applies to **every time-entry write below admin**, not just the start task: stop, the switch path's implicit close, and the over-cap `keep` paths all route through `timerWriteStopEntry`. If the running task's project is hidden or the tier fell below `'Can edit'` since the timer started, the timer **closes with NO entry** — the archived/deleted-task pattern already at `timerWriteStopEntry` (`server.js:5237`), never a refused close (refusing stop would leave the timer open — the CR-02 dead end). A switch target must pass the start gate (D-04); a switch away from a now-denied running timer closes it with no entry, then starts the allowed target.

### the agent's Discretion

- Placement/shape/name of the orphan-sweep helper (e.g., next to `sweepAbandonedTimers` or in a module) and the workspace-delete binary purge helper.
- Exact unlink error handling/log wording for the reaper and the delete purge (basename + error code only, never absolute paths — `uploadBinary` precedent).
- Exact refusal message string for the 403 `projectPermDenied` (reuse the existing code; no new error code).
- Whether the reaper logs removed count only or also skipped/failed unlinks.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap

- `.planning/REQUIREMENTS.md` §Cleanup surfaces (SEC-10) — MED-09, LOW-09 fingerprints and scope
- `.planning/ROADMAP.md` §Phase 189 — goal and SC1–SC3 success criteria
- `.planning/PROJECT.md` · `.planning/STATE.md` — milestone constraints (no new deps, no DDL unless required, pins discipline, locale ×5, named pre-fix-failing regression tests)

### Findings detail (remediation strategies — research input, not mandate)

- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` §F13 — full trace, probes, and source-level remediation sketch for MED-09 (quota / grace-period reap / workspace-delete purge)
- `~/security-audit-skill/Projects-Studio/run-1/REPORT.md` §F27 — full trace, probes, and regression cases for LOW-09 (timer route project-perm gate)

### Contracts honored by the code under change

- Phase 186 LOW-03 upload ownership binding — `uploadTag` / `uploadOwnedBy` (`server.js:1342`): every new upload id is `<first16(sha256(wsId))>_<uuid>`; legacy/unprefixed ids stay accepted (assumption A2). D-03's delete purge and D-01's orphan rule build on this tag/format.
- Phase 143/53 content-write funnel — `canSeeProject` (`server.js:1810`), `projectPermFor` (`server.js:1896`), `teamsOfMember` (`server.js:1795`), `permDeniedTasks` (`server.js:2261`): the stored-doc authority and `'Can edit'` tier D-04 mirrors.
- Phase 172 timer architecture — `timerWriteStopEntry` (`server.js:5237`), `timerStart` (`server.js:5289`): the timer closes with no entry on a deleted task or archived project below admin (172-09 / CR-02); D-05 extends this same close-with-no-entry pattern.
- Phase 89/163/186 sweep idiom — `sweepAbandonedTimers` (`server.js:5432`), `purgeSnapshots` (`server.js:16876`), restore reaper (`server.js:16915`): boot pass + unref'd interval, caught, logInfo only on action.
- Sweep/delete unlink discipline — doc-PUT file unlink (`server.js:14247-14251`): strict same-PUT diff, basename-safe id check, best-effort unlink callback.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- `FILES_DIR` (`server.js:199`, mkdir `:1101`) — flat binary store `DATA_DIR/files/<id>`; the reaper and delete-purge enumerate this directory only.
- `uploadTag(wsId)` / `uploadOwnedBy(wsId, id)` / `UPLOAD_ID_RE` (`server.js:1342-1349`) — the workspace-tag prefix is the delete-purge handle; no new ownership scheme needed.
- `sweepAbandonedTimers({ nowMs, capMs })` (`server.js:5432`) — the injectable-clock sweep helper shape D-01 reuses (`{ nowMs, graceMs }`).
- `purgeSnapshots` boot + daily tick block (`server.js:16876-16888`) — exact cadence/interval/error-handling template for D-02.
- `teamsOfMember`, `canSeeProject`, `projectPermFor` (`server.js:1795-1910`), `PROJECT_PERMS` (`server.js:1895`) — the single permission ladder; no parallel predicate.
- `timerKeyedError` (`server.js:5210`) + route outcome markers (`server.js:14880-14890`) — add a `projectPermDenied` outcome mapped to a keyed 403 in the timer route.
- `timerWriteStopEntry` (`server.js:5237`) — the single seam every stop/switch-close/keep entry write passes through; D-05's gate lives here.

### Established Patterns

- Stored-doc authority: permission predicates evaluate the STORED doc (`docFromClient` / `permDeniedTasks` rule), never the incoming payload — `timerStart` already parses the stored `wsRow.doc`.
- Close-never-refuse for timer teardown: deleted task and archived project below admin both return `{ change: null }` from `timerWriteStopEntry` so the guarded `status` flip commits and the timer never stays open.
- Boot-hygiene sweeps: named async helper awaited at boot, unref'd interval with try/catch + promise `.catch`, `logInfo` only when count > 0.
- Best-effort unlink logs basename + errno only (never absolute path).

### Integration Points

- `handleUpload` (`server.js:16096`) — mints `<tag>_<uuid>`, writes via `uploadBinary`; no change needed for D-01 (reaper is out-of-band).
- Boot sequence near `server.js:16876`/`:16908` — add the orphan sweep pass + daily tick beside snapshot purge / timer abandon sweep.
- Owner workspace DELETE (`server.js:14296-14327`) and governance delete (`server.js:10770-10795`) — capture deleted workspace id/slug and purge tag-matching binaries post-commit (beside the existing contained logo unlink).
- `timerStart` (`server.js:5289`) — after `task` is found and the archived check, resolve `project` from stored doc, call `teamsOfMember` and the two predicates below admin, return a refusal marker before any insert/close.
- `timerWriteStopEntry` (`server.js:5237`) — below admin, when the task's project is hidden or tier < `'Can edit'`, return `{ change: null }` (closes with no entry) in addition to the existing deleted-task / archived checks.
- Timer POST route (`server.js:14856-14897`) — map the new refusal outcome to `fail(res, 403, 'projectPermDenied', ...)`.

</code_context>

<specifics>
## Specific Ideas

- Regression discipline: each SC maps to named tests that fail pre-fix — (MED-09) backdated unreferenced binary reaped while an old doc-referenced binary survives, recent unattached binary survives the grace window, both workspace-delete routes unlink tag-matching binaries; (LOW-09) member start on a private-project task they cannot see → 403 `projectPermDenied`, member start on a visible task at `'Can view'` → 403, member start at `'Can edit'` → 200, admin start on an invisible private project → 200, archived refusal below admin unchanged, stop/switch-close after permission downgrade closes timer with no entry.
- Finding probes in F13/F27 are the template for the HTTP-level regression cases (upload five files + delete workspace; timer start/stop on hidden task vs PUT contrast).

</specifics>

<deferred>
## Deferred Ideas

- **Aggregate per-workspace/per-user upload quota** (count/byte cap on `POST /w/:slug/files`, 429 key + ×5 locales) — named in the MED-09 finding's remediation but not in this phase's roadmap success criteria (bounded retention = expiry + workspace-delete cleanup). Revisit only if the campaign-close audit re-raises it or the owner promotes it.
- **Env-configurable grace window** — rejected in favor of a fixed 24h constant; the sweep stays test-injectable via options.

</deferred>

---

*Phase: 189-upload-retention-timer-gate*
*Context gathered: 2026-12-16*
