---
phase: 189-upload-retention-timer-gate
verified: 2026-12-16T18:44:02Z
status: passed
score: 12/12 must-haves verified
covered_files:
  - .planning/phases/189-upload-retention-timer-gate/189-01-PLAN.md
  - .planning/phases/189-upload-retention-timer-gate/189-01-SUMMARY.md
  - .planning/phases/189-upload-retention-timer-gate/189-02-PLAN.md
  - .planning/phases/189-upload-retention-timer-gate/189-02-SUMMARY.md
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
covered_digest: "v2:sha256:251811577cf0dda963fca713324a7b92a8e7d5e217697fbbe496549d27608435"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 189: Upload Retention + Timer Gate Verification Report

**Phase Goal:** Uploaded files gain bounded retention — orphan/temp files expire while live references never expire (MED-09) — and the timer start route enforces the same `projectPermFor` tier the REST funnel enforces (LOW-09).
**Verified:** 2026-12-16T18:44:02Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | MED-09 (D-01): an unreferenced binary older than the 24h grace is removed; a doc-referenced binary of any age survives; an unreferenced binary younger than the grace survives | ✓ VERIFIED | `file-retention.mjs:63-97` (`sweepOrphanFiles`: referenced check at :85, `nowMs - mtimeMs <= graceMs` keep at :86, unlink at :88); `test/upload-retention.test.mjs:80` unit cell passes with injected clock |
| 2   | MED-09 (D-01): reference set is the union of `data.files[].id` across ALL stored workspace docs; legacy/unprefixed ids follow the same rule; helper accepts injectable `{ nowMs, graceMs }` with fixed 24h default and no env knob | ✓ VERIFIED | `file-retention.mjs:28` (`ORPHAN_GRACE_MS = 24 * 3600 * 1000`, no `process.env` anywhere in module), `:44-53` (`collectReferencedFileIds` iterates all doc strings, only string ids); `server.js:5497-5498` scans `select doc from workspaces`; unit cells :80/:158 pass |
| 3   | MED-09 (Pitfall 4): corrupt workspace doc aborts the sweep fail-closed with zero removals + `logWarn`; stat-failed and non-regular entries skipped; missing `FILES_DIR` is zero files | ✓ VERIFIED | `collectReferencedFileIds` `JSON.parse` throws (`file-retention.mjs:47`); `sweepOrphanUploads` catch logs `logWarn('upload orphan sweep aborted: workspace doc unreadable')` and returns `{ removed: 0, failed: 0 }` (`server.js:5506-5509`); readdir failure returns zeros (`file-retention.mjs:67-71`); `lstat` failure / `!st.isFile()` skip (`:77-84`) without unlink; cells :115/:158 pass |
| 4   | MED-09 (D-02): sweep runs at boot and on an unref'd 24h interval with inner try/catch + promise `.catch(logWarn)`; `logInfo` fires only when `removed > 0`; boot pass never throws into boot | ✓ VERIFIED | `server.js:17019-17036`: guarded `await sweepOrphanUploads()` in try/catch, `if (swept.removed) logInfo(...)`, `setInterval(() => { try { sweepOrphanUploads().then(r => { if (r.removed) logInfo(...) }).catch(err => logWarn(...)) } catch (err) { logWarn(...) } }, ORPHAN_GRACE_MS).unref()`; boot-reboot cell :195 and wiring pin cell :296 pass |
| 5   | MED-09 (D-03): both workspace-delete routes unlink every binary whose `UPLOAD_ID_RE` tag equals `uploadTag(deletedWsId)` after the row purge commits; another workspace's tagged binary and legacy/unprefixed binaries survive | ✓ VERIFIED | Governance delete `server.js:10906-10910` (`tag: uploadTag(ws.id)`) and owner DELETE `server.js:14415-14419` (`tag: uploadTag(ctx.ws.id)`), both AFTER the `db.tx` resolves; `purgeWorkspaceFiles` matches only `TAGGED_UPLOAD_RE.exec(name)?.[1] === tag` (`file-retention.mjs:118-119`), never `uploadOwnedBy`; integration cells `test/upload-retention.test.mjs:217` and `:254` pass (two uploads, foreign-tag + legacy planted, both delete routes 200, tagged gone, foreign/legacy survive) |
| 6   | MED-09: no upload quota, no new 429 code, no new locale key added by plan 189-01 | ✓ VERIFIED | `git diff 5f82d7f0..e4a269ad` touches only the 11 impl/test files + planning docs; locale diff is one `err.projectPermDenied` line per file from plan 189-02; `handleUpload` untouched; no quota/429 added (429 sites in server.js are pre-existing throttle routes) |
| 7   | LOW-09 (D-04): below workspace-admin, hidden private project start → 403 `projectPermDenied`; visible `'Can view'` → 403; `'Can edit'` → 200 one open row; refusal writes nothing | ✓ VERIFIED | Gate `server.js:5344-5353` sits inside `timerStart` after archived check, before `const stamp = now()` / `if (open)`; returns `{ permDenied: true }` before any write; route maps at `server.js:14985`; cell `test/time-timer.test.mjs:782` asserts 403 `projectPermDenied`, non-empty error, zero open rows, then `t_edit` → 200 open and `t_timer_a` fixture control 200 |
| 8   | LOW-09 (D-04): task whose stored project cannot be resolved is refused fail-closed below admin (`!project` before `canSeeProject`); admin/owner unchanged (hidden private 200); archived stays 400 `TIME_ERR.archived`; missing task still 404 `timerTaskNotFound` | ✓ VERIFIED | `server.js:5345` explicit `if (!project) return { permDenied: true }` before predicates; `:5328` archived return before gate; `:5326` `taskMissing`; route order `:14979` taskMissing, `:14985` permDenied, `:14986` archived; cells `:812` (member t_orphan 403 / owner t_orphan 200 / owner t_hidden 200), `:858` (404), `:866` (400 `timeEntryProjectArchived`) pass |
| 9   | LOW-09 (D-04/D-05): start gate is the single permission ladder — `canSeeProject(project, member_id, liveTeamIds)` AND `PROJECT_PERMS.indexOf(projectPermFor(project, member_id, liveTeamIds, role)) >= PROJECT_PERMS.indexOf('Can edit')` with live teams from `teamsOfMember(ctx.ws.id, member_id, ctx.membership)` — never a parallel predicate | ✓ VERIFIED | `server.js:5346-5351` calls `teamsOfMember(ctx.ws.id, ctx.membership.member_id, ctx.membership)`, `canSeeProject(...)`, and `projectPermFor(..., role)` (definitions at `server.js:1795-1803`, `1818-1823`, `1896-1915`); identical ladder in `timerWriteStopEntry` `:5271-5274`; no custom/parallel permission logic |
| 10  | LOW-09 (D-04): refusal is keyed 403 via `fail(res, 403, 'projectPermDenied', ...)` static literal; `err.projectPermDenied` non-empty in all five catalogues in the same commit; super-access (`member_id == null`) stays refused upstream by `timeEntryForbidden` | ✓ VERIFIED | `server.js:14985` static single-quoted literal; `:14976` `timeEntryForbidden` untouched; `src/locales/{en,fr,es,de,nl}.json` each carry `err.projectPermDenied` (en:2493, fr:2533, es:2493, de:2493, nl:2493); commit `2432d7ca` adds route emission + all 5 locale keys together; `error-codes` + `i18n-core-features` suites pass (82 tests incl. 32 timer) |
| 11  | LOW-09 (D-05): every time-entry write below admin gated through `timerWriteStopEntry` — missing/hidden/below-`'Can edit'` project closes with NO entry and NO activity row (stop, switch-close, over-cap keep), never a refused stop and never a throw | ✓ VERIFIED | `server.js:5269-5278` below-admin gate returns `{ change: null }` for `!project`, `!canSeeProject`, or tier < `'Can edit'` (no throw); entry + `loggedTimeOn` activity appended only after gate (`:5279-5298`); both callers (`timerStop` `:5472`, switch-close `:5379`) use `timerWriteStopEntry` and skip ack when `change` null; cells :890, :910, :931 pass |
| 12  | LOW-09 (D-05): switch target must pass the start gate (403 leaves running timer open, writes nothing); switch away from a now-denied running timer closes it with no entry then starts allowed target in one transaction | ✓ VERIFIED | Gate at `server.js:5344-5353` runs before `if (open)` switch branch (`:5356`); switch close calls `timerWriteStopEntry` (`:5379`) which returns `{ change: null }` → `ack` stays null → no doc write, target insert in same `db.tx` (`:5386`); integration cells `test/time-timer.test.mjs:837` and `:958` pass |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Deferred Items

None.

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `file-retention.mjs` | new root module exporting `ORPHAN_GRACE_MS`, `collectReferencedFileIds`, `sweepOrphanFiles`, `purgeWorkspaceFiles`; zero deps | ✓ VERIFIED | 138 lines, imports only `node:fs`/`node:path`; exports at :28/:44/:63/:105; all substantive (no stubs) |
| `server.js` | `sweepOrphanUploads` wrapper + boot/interval wiring + post-commit purge on both delete routes + `timerStart` D-04 gate + `timerWriteStopEntry` D-05 gate + timer route mapping | ✓ VERIFIED | import :73; wrapper :5495-5510; boot/interval :17019-17036; delete purges :10906, :14415 (both after `db.tx` resolves); timer gates :5269-5278 / :5344-5353; route mapping :14985 |
| `Dockerfile` | runtime-stage COPY of `file-retention.mjs` | ✓ VERIFIED | line 38-39: comment citing Phase 189 MED-09 + `COPY --from=build /app/file-retention.mjs ./file-retention.mjs` |
| `test/dependencies.test.mjs` | pinned `copyTargets` includes `file-retention.mjs` | ✓ VERIFIED | `'file-retention.mjs'` at :113 in sorted pinned array; suite green (3/3) |
| `test/upload-retention.test.mjs` | red-first MED-09 suite (4 unit cells, boot reboot, owner delete, governance delete, wiring pin) | ✓ VERIFIED | 8 named cells :80/:115/:158/:173/:195/:217/:254/:296; all pass |
| `src/locales/{en,fr,es,de,nl}.json` | `err.projectPermDenied` non-empty in all five | ✓ VERIFIED | present + non-empty in all 5; landed in commit `2432d7ca` same commit as route emission |
| `test/time-timer.test.mjs` | member-tier fixtures + 9 named `low09` gate cells | ✓ VERIFIED | fixtures `p_hidden`/`p_view`/`p_edit`/`t_orphan`/`memberMid` on `p_timer`/`p_live`; cells :782/:812/:837/:858/:866/:890/:910/:931/:958; all pass |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| boot block (`server.js:17021`) | `sweepOrphanUploads` → `db.all('select doc from workspaces')` → `collectReferencedFileIds` → `sweepOrphanFiles` | direct calls | WIRED | verified in source; DB scan at :5497, helper call :5499-5505 |
| daily `setInterval(..., ORPHAN_GRACE_MS).unref()` | `sweepOrphanUploads().then(...).catch(err => logWarn)` | promise + inner try/catch | WIRED | :17026-17036; `logInfo` guarded by `r.removed` |
| owner DELETE `/api/workspaces/:slug` (`server.js:14415`) + governance delete (`server.js:10906`) | `purgeWorkspaceFiles({ filesDir: FILES_DIR, tag: uploadTag(wsId) })` | post-tx call | WIRED | both call sites after `db.tx` resolves; tag = `uploadTag(ws.id)` / `uploadTag(ctx.ws.id)` |
| `uploadTag`/`UPLOAD_ID_RE` (`server.js:1342-1349`) | purge tag equality | `TAGGED_UPLOAD_RE` mirror in `file-retention.mjs:36` | WIRED | `uploadOwnedBy` unused in purge (only doc-PUT path :2364); tests plant foreign-tag + legacy files and assert survival |
| `server.js` import of `file-retention.mjs` (:73) | Dockerfile runtime COPY + dependencies guard | Dockerfile:39, test/dependencies.test.mjs:113 | WIRED | `node --test test/dependencies.test.mjs` green (3/3), import-graph guard passes |
| timer POST route (`server.js:14977`) | `timerStart` → `canSeeProject` + `projectPermFor` → `{ permDenied: true }` → `fail(res, 403, 'projectPermDenied', ...)` | outcome mapping | WIRED | route:14985; client lookup `err.projectPermDenied` exists ×5 |
| `timerStart` switch branch (`server.js:5356`) | target gate before `const stamp = now()` / `if (open)` | early return | WIRED | denied target returns `{ permDenied: true }` before any flip/write; cell :837 asserts running timer stays open |
| `timerWriteStopEntry` (`server.js:5269-5278`) | `{ change: null }` → `timerStop` / switch-close omit entry and activity | caller null-ack handling | WIRED | `timerStop` :5472-5474, switch :5379-5380; activity push only after gate (:5289) |
| `teamsOfMember(ctx.ws.id, member_id, ctx.membership)` | both predicates | live team ids | WIRED | :5271 and :5346 pass membership row |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `sweepOrphanUploads` | `referencedIds` | `db.all('select doc from workspaces')` → `collectReferencedFileIds` | Yes (real SQLite/DB rows) | ✓ FLOWING |
| timer start gate | `project`, `memberTeams` | `JSON.parse(wsRow.doc).data.projects` + `teamsOfMember` DB query | Yes | ✓ FLOWING |
| timer stop gate | `project`, `memberTeams` | stored doc project + `teamsOfMember` DB query | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| MED-09 retention suite + dependencies guard (boot sweep, both delete purges, module cells, import graph) | `node --test test/upload-retention.test.mjs test/dependencies.test.mjs` | 11 tests / 11 pass / 0 fail | ✓ PASS |
| LOW-09 timer gate suite + error-code + i18n parity | `node --test test/time-timer.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs` | 82 tests / 82 pass / 0 fail | ✓ PASS |

### Probe Execution

No probes declared or conventional for this phase — N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| MED-09 | 189-01 | uploaded files gain bounded retention (orphan/temp expire; live references never expire) | ✓ SATISFIED | `file-retention.mjs` sweep + `server.js` boot/unref'd 24h interval + tag-matched delete purges; 8-cell suite green |
| LOW-09 | 189-02 | timer start route enforces the same `projectPermFor` tier the REST funnel enforces | ✓ SATISFIED | `timerStart` D-04 gate + keyed 403 + `timerWriteStopEntry` D-05 gate + `err.projectPermDenied` ×5; 9 gate cells green |

Orphaned requirements: none — REQUIREMENTS.md maps only MED-09 and LOW-09 to phase 189, and both plans claim one each. (Informational: the traceability table in `.planning/REQUIREMENTS.md:73` still reads "Not started" for SEC-10 while both checkboxes at :41-42 are `[x]` — stale metadata only, not a code gap.)

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `test/upload-retention.test.mjs` | MED-09 | 8 | 0 | No | Behavioral (unit + real server/SQLite/filesystem) | ✓ VALID |
| `test/time-timer.test.mjs` | LOW-09 | 32 (9 new) | 0 | No | Behavioral (HTTP + DB assertions on rows/entries/activity/locale) | ✓ VALID |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0
Red-first ordering confirmed: test-only commits `7ef6f4bd` (file-retention.mjs absent at that tree), `7dd1bb08`, `015c4525` precede their respective `feat(...)` commits.

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts (5/5: D-01…D-05).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers in any phase-modified line (`git diff 5f82d7f0..HEAD` scan empty) | — | None |
| `file-retention.mjs` | 63/85 | Review WR-01: `sweepOrphanFiles` throws if `referencedIds` is omitted/not a Set (server always passes a Set) | ℹ️ Info | Does not violate any must-have; review finding open in 189-REVIEW-DISPOSITION.md |
| `file-retention.mjs` | 67-71/109-113 | Review WR-02: non-ENOENT readdir failure silently returns zero removals (missing dir behavior is the must-have and is met) | ℹ️ Info | Matches must-have truth 3 ("missing FILES_DIR is zero files"); visibility nit from review |
| `server.js` | 5269-5278 / 5344-5353 | Review WR-03: permission ladder duplicated in the two timer gates | ℹ️ Info | Maintainability only; both copies use the same predicates/args |

No blocker anti-patterns. The three open code-review warnings are recorded in 189-REVIEW-DISPOSITION.md; none contradicts a phase must-have.

### Human Verification Required

N/A — Infrastructure/backend security phase with no user-facing elements. All behavior-dependent truths (reap age/grace rules, fail-closed corrupt doc, boot + interval wiring, post-commit delete purges, start/stop/switch permission gates) are exercised by passing automated tests.

### Gaps Summary

None. Phase goal achieved: MED-09 bounded upload retention (fixed-24h orphan sweep at boot + unref'd daily tick, fail-closed on corrupt docs, post-commit tag-matched purge on both workspace-delete routes, Docker runtime ship + dependency pin) is implemented and exercised by 8 passing cells; LOW-09 timer permission gate (`timerStart` below-admin `canSeeProject` + `projectPermFor >= 'Can edit'` with fail-closed `!project`, keyed 403 `projectPermDenied`, `err.projectPermDenied` in all five catalogues, `timerWriteStopEntry` close-with-no-entry gate) is implemented and exercised by 9 passing cells. All roadmap success criteria (SC1–SC3) hold.

---

_Verified: 2026-12-16T18:44:02Z_
_Verifier: the agent (gsd-verifier)_
