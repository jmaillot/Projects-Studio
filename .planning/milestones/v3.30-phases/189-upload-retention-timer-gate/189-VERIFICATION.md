---
phase: 189-upload-retention-timer-gate
verified: 2026-12-16T19:09:35Z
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
covered_digest: "v2:sha256:204e095385e3ab76f0817a76a243decfc2c17396ec960eb6f4dc168498fd6c58"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 12/12
  gaps_closed: []
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "IN-01 effective orphan age before removal is up to ~48h because boot + 24h tick + 24h grace window compound"
    category: architectural
    reason: "Recorded open (info) in 189-REVIEW-DISPOSITION.md; does not contradict the fixed-24h grace must-have (grace is per-sweep, tick cadence is ORPHAN_GRACE_MS)"
    evidence_status: "none provided"
  - finding: "IN-02 TAGGED_UPLOAD_RE in file-retention.mjs is a silent mirror of server.js UPLOAD_ID_RE"
    category: architectural
    reason: "Recorded open (info); coupling risk only, both regexes currently match (/^([0-9a-f]{16})_[0-9a-f-]{36}$/)"
    evidence_status: "none provided"
  - finding: "IN-03 stat failures are not counted in failed"
    category: other
    reason: "Recorded open (info); stat-failed entries are skipped and warned, matching the must-have 'stat-failed entries are skipped'"
    evidence_status: "none provided"
  - finding: "IN-04 sweepOrphanUploads catch-all blames the workspace doc for every failure"
    category: other
    reason: "Recorded open (info); log wording only — fail-closed zero-removal behavior is the must-have"
    evidence_status: "none provided"
  - finding: "IN-05 both workspace-delete transactions ignore the scope argument on PostgreSQL (pre-existing)"
    category: architectural
    reason: "Recorded open (info); pre-existing pattern outside this phase's change surface"
    evidence_status: "none provided"
  - finding: "IN-06 D-05 missing-project stop branch has no dedicated regression cell"
    category: other
    reason: "Recorded open (info); the shared timerProjectWritable helper's !project branch is exercised by the start-gate missing-project cell and false→{change:null} is exercised by the stop cells — residual test-gap only"
    evidence_status: "none provided"
---

# Phase 189: Upload Retention + Timer Gate Verification Report

**Phase Goal:** Uploaded files gain bounded retention — orphan/temp files expire while live references never expire (MED-09) — and the timer start route enforces the same `projectPermFor` tier the REST funnel enforces (LOW-09).
**Verified:** 2026-12-16T19:09:35Z
**Status:** passed
**Re-verification:** Yes — after code-review fixes WR-01/WR-02/WR-03 (commits `11bab2ce`, `d208ad64`, `56c4971a`)

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | MED-09 (D-01): an unreferenced binary older than the 24h grace is removed; a doc-referenced binary of any age survives; an unreferenced binary younger than the grace survives | ✓ VERIFIED | `file-retention.mjs:66-109` (`sweepOrphanFiles`: referenced check :97, `nowMs - mtimeMs <= graceMs` keep :98, unlink :99-106); `test/upload-retention.test.mjs:80` unit cell passes with injected clock |
| 2   | MED-09 (D-01): reference set is the union of `data.files[].id` across ALL stored workspace docs; legacy/unprefixed ids follow the same rule; helper accepts injectable `{ nowMs, graceMs }` with fixed 24h default and no env knob | ✓ VERIFIED | `file-retention.mjs:28` (`ORPHAN_GRACE_MS = 24 * 3600 * 1000`, no `process.env`), `:44-53` (`collectReferencedFileIds` iterates all doc strings, only string ids); `server.js:5506-5507` scans `select doc from workspaces`; unit cells :80/:158 pass |
| 3   | MED-09 (Pitfall 4): corrupt workspace doc aborts the sweep fail-closed with zero removals + `logWarn`; stat-failed and non-regular entries skipped; missing `FILES_DIR` is zero files | ✓ VERIFIED | `collectReferencedFileIds` `JSON.parse` throws (`file-retention.mjs:47`); `sweepOrphanUploads` catch logs `logWarn('upload orphan sweep aborted: workspace doc unreadable')` and returns `{ removed: 0, failed: 0 }` (`server.js:5515-5518`); readdir ENOENT returns zeros (`file-retention.mjs:76-83`); lstat failure / `!st.isFile()` skip (`:89-96`); cells :115/:158 pass |
| 4   | MED-09 (D-02): sweep runs at boot and on an unref'd 24h interval with inner try/catch + promise `.catch(logWarn)`; `logInfo` fires only when `removed > 0`; boot pass never throws into boot | ✓ VERIFIED | `server.js:17028-17045`: guarded `await sweepOrphanUploads()` in try/catch, `if (swept.removed) logInfo(...)`, `setInterval(() => { try { sweepOrphanUploads().then(r => { if (r.removed) logInfo(...) }).catch(err => logWarn(...)) } catch (err) { logWarn(...) } }, ORPHAN_GRACE_MS).unref()`; boot-reboot cell :195 and wiring pin cell :296 pass |
| 5   | MED-09 (D-03): both workspace-delete routes unlink every binary whose `UPLOAD_ID_RE` tag equals `uploadTag(deletedWsId)` after the row purge commits; another workspace's tagged binary and legacy/unprefixed binaries survive | ✓ VERIFIED | Governance delete `server.js:10915-10919` (`tag: uploadTag(ws.id)`) and owner DELETE `server.js:14424-14428` (`tag: uploadTag(ctx.ws.id)`), both AFTER the `db.tx` resolves; `purgeWorkspaceFiles` matches only `TAGGED_UPLOAD_RE.exec(name)?.[1] === tag` (`file-retention.mjs:133-134`), never `uploadOwnedBy`; integration cells `test/upload-retention.test.mjs:217` and `:254` pass (two uploads, foreign-tag + legacy planted, both delete routes 200, tagged gone, foreign/legacy survive) |
| 6   | MED-09: no upload quota, no new 429 code, no new locale key added by plan 189-01 | ✓ VERIFIED | Locale diff is one `err.projectPermDenied` line per file from plan 189-02; `handleUpload` untouched; no quota/429 added (429 sites in server.js are pre-existing throttle routes) |
| 7   | LOW-09 (D-04): below workspace-admin, hidden private project start → 403 `projectPermDenied`; visible `'Can view'` → 403; `'Can edit'` → 200 one open row; refusal writes nothing | ✓ VERIFIED | Gate `server.js:5362` (`if (!(await timerProjectWritable(ctx, project))) return { permDenied: true };`) sits inside `timerStart` after archived check (`:5346`), before `const stamp = now()` (`:5363`) / `if (open)` (`:5365`); returns before any write; route maps at `server.js:14994`; cell `test/time-timer.test.mjs:782` asserts 403 `projectPermDenied`, non-empty error, zero open rows, then `t_edit` → 200 open and `t_timer_a` fixture control 200 |
| 8   | LOW-09 (D-04): task whose stored project cannot be resolved is refused fail-closed below admin (`!project` before `canSeeProject`); admin/owner unchanged (hidden private 200); archived stays 400 `TIME_ERR.archived`; missing task still 404 `timerTaskNotFound` | ✓ VERIFIED | `timerProjectWritable` `server.js:5323` explicit `if (!project) return false` before predicates; `:5346` archived return before gate; `:5344` `taskMissing`; route order `:14988` taskMissing, `:14994` permDenied, `:14995` archived; cells :812 (member t_orphan 403 / owner t_orphan 200 / owner t_hidden 200), :858 (404), :866 (400 `timeEntryProjectArchived`) pass |
| 9   | LOW-09 (D-04/D-05): start gate is the single permission ladder — `canSeeProject(project, member_id, liveTeamIds)` AND `PROJECT_PERMS.indexOf(projectPermFor(project, member_id, liveTeamIds, role)) >= PROJECT_PERMS.indexOf('Can edit')` with live teams from `teamsOfMember(ctx.ws.id, member_id, ctx.membership)` — never a parallel predicate | ✓ VERIFIED | Single shared helper `timerProjectWritable` `server.js:5321-5329` (admin/owner shortcut :5322, `!project` fail-closed :5323, live `teamsOfMember` with membership row :5324, `canSeeProject` AND `projectPermFor >= 'Can edit'` :5325-5328); called by `timerWriteStopEntry` :5269 and `timerStart` :5362; no parallel predicate (WR-03 dedup applied) |
| 10  | LOW-09 (D-04): refusal is keyed 403 via `fail(res, 403, 'projectPermDenied', ...)` static literal; `err.projectPermDenied` non-empty in all five catalogues in the same commit; super-access (`member_id == null`) stays refused upstream by `timeEntryForbidden` | ✓ VERIFIED | `server.js:14994` static single-quoted literal; `:14985` `timeEntryForbidden` untouched; `src/locales/{en,fr,es,de,nl}.json` each carry non-empty `err.projectPermDenied` (en:2493, fr:2533, es:2493, de:2493, nl:2493); commit `2432d7ca` adds route emission + all 5 locale keys together; `error-codes` + `i18n-core-features` + `catalogue` suites pass |
| 11  | LOW-09 (D-05): every time-entry write below admin gated through `timerWriteStopEntry` — missing/hidden/below-`'Can edit'` project closes with NO entry and NO activity row (stop, switch-close, over-cap keep), never a refused stop and never a throw | ✓ VERIFIED | `server.js:5269` below-admin gate via shared `timerProjectWritable` returns `{ change: null }` (no throw; admin/owner short-circuit true at :5322); entry + `loggedTimeOn` activity appended only after gate (`:5270-5289`); both callers (`timerStop`, switch-close) use `timerWriteStopEntry` and skip ack when `change` null; cells :890 (hidden), :910 (below-tier), :931 (over-cap keep), :958 (switch-away) pass. Shared helper's `!project` branch exercised by start cell :812; false→`{change:null}` mapping exercised by stop cells (residual IN-06 test-gap noted, non-blocking) |
| 12  | LOW-09 (D-05): switch target must pass the start gate (403 leaves running timer open, writes nothing); switch away from a now-denied running timer closes it with no entry then starts allowed target in one transaction | ✓ VERIFIED | Gate at `server.js:5362` runs before `if (open)` switch branch (`:5365`); switch close calls `timerWriteStopEntry` which returns `{ change: null }` → `ack` stays null → no doc write, target insert in same `db.tx`; integration cells `test/time-timer.test.mjs:837` and `:958` pass |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Deferred Items

None.

### Advisory (New Scope, Unevidenced)

New-scope info findings from the phase code review remain open (non-blocking, recorded in `189-REVIEW-DISPOSITION.md`); none contradicts a phase must-have.

| # | Finding | Category | Why Advisory |
|---|---------|----------|--------------|
| 1 | IN-01 effective orphan age up to ~48h (boot + 24h tick + 24h grace compound) | architectural | info finding, no deterministic evidence of a must-have violation |
| 2 | IN-02 `TAGGED_UPLOAD_RE` silent mirror of `server.js` `UPLOAD_ID_RE` | architectural | info finding, coupling risk only; both regexes currently match |
| 3 | IN-03 stat failures not counted in `failed` | other | info finding; skip+warn behavior matches must-have truth 3 |
| 4 | IN-04 `sweepOrphanUploads` catch-all blames the workspace doc for every failure | other | info finding; log wording only, fail-closed behavior is the must-have |
| 5 | IN-05 workspace-delete transactions ignore `scope` argument on PostgreSQL (pre-existing) | architectural | info finding, pre-existing outside this phase's change surface |
| 6 | IN-06 D-05 missing-project stop branch has no dedicated regression cell | other | info finding; shared helper `!project` branch and `{change:null}` mapping are both exercised by existing cells |

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `file-retention.mjs` | new root module exporting `ORPHAN_GRACE_MS`, `collectReferencedFileIds`, `sweepOrphanFiles`, `purgeWorkspaceFiles`; zero deps | ✓ VERIFIED | 153 lines, imports only `node:fs`/`node:path`; exports at :28/:44/:66/:117; WR-01 fail-closed guard :69-72; WR-02 non-ENOENT readdir warn :81/:126; all substantive (no stubs) |
| `server.js` | `sweepOrphanUploads` wrapper + boot/interval wiring + post-commit purge on both delete routes + `timerStart` D-04 gate + `timerWriteStopEntry` D-05 gate + shared `timerProjectWritable` helper + timer route mapping | ✓ VERIFIED | import :73; `timerProjectWritable` :5321-5329; stop gate :5269; start gate :5362; wrapper :5504-5519; boot/interval :17028-17045; delete purges :10915, :14424 (both after `db.tx` resolves); route mapping :14994 |
| `Dockerfile` | runtime-stage COPY of `file-retention.mjs` | ✓ VERIFIED | lines 38-39: comment citing Phase 189 MED-09 + `COPY --from=build /app/file-retention.mjs ./file-retention.mjs` |
| `test/dependencies.test.mjs` | pinned `copyTargets` includes `file-retention.mjs` | ✓ VERIFIED | `'file-retention.mjs'` at :113 in sorted pinned array; amended D-12 message at :131; suite green |
| `test/upload-retention.test.mjs` | red-first MED-09 suite (4 unit cells, boot reboot, owner delete, governance delete, wiring pin) | ✓ VERIFIED | 8 named cells :80/:115/:158/:173/:195/:217/:254/:296; all pass |
| `src/locales/{en,fr,es,de,nl}.json` | `err.projectPermDenied` non-empty in all five | ✓ VERIFIED | present + non-empty in all 5 (en/es/de/nl:2493, fr:2533); landed in commit `2432d7ca` same commit as route emission |
| `test/time-timer.test.mjs` | member-tier fixtures + 9 named `low09` gate cells | ✓ VERIFIED | fixtures `p_hidden`/`p_view`/`p_edit`/`t_orphan`/`memberMid` on `p_timer`/`p_live`; cells :782/:812/:837/:858/:866/:890/:910/:931/:958; all pass |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| boot block (`server.js:17030`) | `sweepOrphanUploads` → `db.all('select doc from workspaces')` → `collectReferencedFileIds` → `sweepOrphanFiles` | direct calls | WIRED | verified in source; DB scan at :5506, helper call :5508 |
| daily `setInterval(..., ORPHAN_GRACE_MS).unref()` | `sweepOrphanUploads().then(...).catch(err => logWarn)` | promise + inner try/catch | WIRED | :17035-17045; `logInfo` guarded by `r.removed` |
| owner DELETE `/api/workspaces/:slug` (`server.js:14424`) + governance delete (`server.js:10915`) | `purgeWorkspaceFiles({ filesDir: FILES_DIR, tag: uploadTag(wsId) })` | post-tx call | WIRED | both call sites after `db.tx` resolves; tag = `uploadTag(ws.id)` / `uploadTag(ctx.ws.id)` |
| `uploadTag`/`UPLOAD_ID_RE` (`server.js:1342-1349`) | purge tag equality | `TAGGED_UPLOAD_RE` mirror in `file-retention.mjs:36` | WIRED | `uploadOwnedBy` unused in purge (only doc-PUT/serve paths :2364/:14342/:16527); tests plant foreign-tag + legacy files and assert survival |
| `server.js` import of `file-retention.mjs` (:73) | Dockerfile runtime COPY + dependencies guard | Dockerfile:39, test/dependencies.test.mjs:113 | WIRED | `node --test test/dependencies.test.mjs` green, import-graph guard passes |
| timer POST route (`server.js:14986`) | `timerStart` → `timerProjectWritable` → `canSeeProject` + `projectPermFor` → `{ permDenied: true }` → `fail(res, 403, 'projectPermDenied', ...)` | outcome mapping | WIRED | route:14994; client lookup `err.projectPermDenied` exists ×5 |
| `timerStart` switch branch (`server.js:5365`) | target gate before `const stamp = now()` / `if (open)` | early return | WIRED | denied target returns `{ permDenied: true }` at :5362 before any flip/write; cell :837 asserts running timer stays open |
| `timerWriteStopEntry` (`server.js:5269`) | `{ change: null }` → `timerStop` / switch-close omit entry and activity | caller null-ack handling | WIRED | callers omit ack/timeChanges when change null; activity push only after gate (:5289) |
| `timerProjectWritable(ctx, project)` (`server.js:5321`) | both timer gates (`:5269`, `:5362`) | shared async helper | WIRED | single ladder; admin/owner short-circuit :5322; `!project` fail-closed :5323; live `teamsOfMember` :5324 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `sweepOrphanUploads` | `referencedIds` | `db.all('select doc from workspaces')` → `collectReferencedFileIds` | Yes (real SQLite/DB rows) | ✓ FLOWING |
| timer start gate | `project`, `memberTeams` | `JSON.parse(wsRow.doc).data.projects` + `teamsOfMember` DB query via `timerProjectWritable` | Yes | ✓ FLOWING |
| timer stop gate | `project`, `memberTeams` | stored doc project + `teamsOfMember` DB query via `timerProjectWritable` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| MED-09 retention suite + LOW-09 timer gate suite (boot sweep, both delete purges, module cells, D-04/D-05 cells) | `node --test test/upload-retention.test.mjs test/time-timer.test.mjs` | 40 tests / 40 pass / 0 fail | ✓ PASS |
| dependencies guard + error-code + i18n parity + catalogue suites | `node --test test/dependencies.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs test/catalogue.test.mjs` | 80 tests / 80 pass / 0 fail | ✓ PASS |
| WR-01 fail-closed `sweepOrphanFiles` with missing `referencedIds` | `node -e` import module, call with `referencedIds: undefined` + missing dir | `{"removed":0,"failed":0}` + warn `["","invalid-referenced-ids"]` | ✓ PASS |
| WR-01/WR-02 ENOENT silence with valid Set on missing dir | same node spot-check, `referencedIds: new Set()` | `{"removed":0,"failed":0}`, no new warn | ✓ PASS |
| `err.projectPermDenied` non-empty ×5 | node require of each locale JSON | all five `string` non-empty | ✓ PASS |
| Debt markers in phase-modified files | grep `TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER` | no matches | ✓ PASS |

### Probe Execution

No probes declared or conventional for this phase — N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| MED-09 | 189-01 | uploaded files gain bounded retention (orphan/temp expire; live references never expire) | ✓ SATISFIED | `file-retention.mjs` sweep + `server.js` boot/unref'd 24h interval + tag-matched delete purges; 8-cell suite green; WR-01/WR-02 fixes verified in module + wrapper |
| LOW-09 | 189-02 | timer start route enforces the same `projectPermFor` tier the REST funnel enforces | ✓ SATISFIED | `timerStart` D-04 gate + keyed 403 + `timerWriteStopEntry` D-05 gate + shared `timerProjectWritable` helper + `err.projectPermDenied` ×5; 9 gate cells green |

Orphaned requirements: none — REQUIREMENTS.md maps only MED-09 and LOW-09 to phase 189 (both checked `[x]` and traceability rows now read `Complete`), and both plans claim one each.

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
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers in any phase-modified file | — | None |
| `file-retention.mjs` | 69-72 | Review WR-01 (FIXED `11bab2ce`): missing/non-Set `referencedIds` now fails closed (`{removed:0,failed:0}` + warn `invalid-referenced-ids`) | ℹ️ Info | Resolved |
| `file-retention.mjs` | 81 / 126 | Review WR-02 (FIXED `d208ad64`): non-ENOENT readdir failures warn basename + errno; `server.js:5513` message generalized to `upload retention failed for …` | ℹ️ Info | Resolved |
| `server.js` | 5321-5329 | Review WR-03 (FIXED `56c4971a`): permission ladder extracted to shared `timerProjectWritable(ctx, project)`; both gates call it | ℹ️ Info | Resolved |
| `file-retention.mjs` / `server.js` | — | IN-01…IN-06 info findings remain open and non-blocking (see Advisory) | ℹ️ Info | None — none contradicts a must-have |

No blocker anti-patterns. All three code-review warnings (WR-01/WR-02/WR-03) are fixed and verified in the live code; the six info findings remain recorded open in `189-REVIEW-DISPOSITION.md`.

### Human Verification Required

N/A — Infrastructure/backend security phase with no user-facing elements. All behavior-dependent truths (reap age/grace rules, fail-closed corrupt doc, boot + interval wiring, post-commit delete purges, start/stop/switch permission gates) are exercised by passing automated tests. The WR-03 structural refactor preserved behavior via the same shared predicates and all 40 targeted tests pass.

### Gaps Summary

None. Phase goal achieved: MED-09 bounded upload retention (fixed-24h orphan sweep at boot + unref'd daily tick, fail-closed on corrupt docs, post-commit tag-matched purge on both workspace-delete routes, Docker runtime ship + dependency pin, WR-01/WR-02 hardening applied) is implemented and exercised by 8 passing cells; LOW-09 timer permission gate (`timerStart` below-admin `canSeeProject` + `projectPermFor >= 'Can edit'` with fail-closed `!project` via shared `timerProjectWritable`, keyed 403 `projectPermDenied`, `err.projectPermDenied` in all five catalogues, `timerWriteStopEntry` close-with-no-entry gate) is implemented and exercised by 9 passing cells. All roadmap success criteria (SC1–SC3) hold. Re-verification after the three review fixes shows no regressions.

---

_Verified: 2026-12-16T19:09:35Z_
_Verifier: the agent (gsd-verifier)_
