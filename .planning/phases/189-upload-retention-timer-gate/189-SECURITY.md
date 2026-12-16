---
phase: "189"
slug: "upload-retention-timer-gate"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-16"
---

# Phase 189 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| server process → `DATA_DIR/files` | filesystem entries are untrusted names; the reaper and purge enumerate and unlink them | upload binary names / mtimes |
| delete routes → filesystem | a deleted workspace's tag must select only its binaries; legacy/foreign binaries must survive | workspace id tag / file names |
| stored workspace docs → reaper reference set | corrupt or missing docs are untrusted input to the sweep; fail-closed required | workspace doc JSON `data.files` |
| boot process / daily interval → sweep | a thrown sweep must never kill boot or the event loop | sweep outcome (removed/failed counts) |
| workspace member → timer POST route | a member-role request asks to start or stop a timer on a task whose stored project they may not see or may only view | member id, membership role, project/task ids |
| timer start/switch → stored workspace doc | permission predicates must evaluate the STORED doc project/tier, never client-supplied data | stored project visibility/perms/tier |
| timer stop/keep/switch-close → time-entry write | a downgraded or hidden project must not receive fabricated time entries; a throw here would strand the timer open | time entry fields |
| server error code → client catalogue | the keyed 403 code is translated by the SPA through `err.<code>`; parity gates enforce all five catalogues | `err.projectPermDenied` ×5 |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-189-01 | Denial of service | server.js `handleUpload` / `DATA_DIR/files` unbounded retention | high | mitigate | `file-retention.mjs` `sweepOrphanFiles` / `collectReferencedFileIds` with fixed `ORPHAN_GRACE_MS` (24h) and injectable `{ nowMs, graceMs }`; every `data.files[].id` across all stored workspace docs is never reaped; boot pass + unref'd 24h interval (`server.js:5495-5505,17021-17036`) (D-01, D-02, MED-09) | closed |
| T-189-02 | Tampering | `file-retention.mjs` sweep/purge unlink paths | high | mitigate | names come only from `readdirSync`; `SAFE_ID_RE` + `path.dirname(path.join(filesDir, name)) === filesDir` containment gate before any lstat/unlink; `lstatSync(...).isFile()` regular-file check; logs basename + `err.code` only; ENOENT silent; `test/upload-retention.test.mjs` cells green | closed |
| T-189-03 | Tampering | workspace delete purge binary selection | high | mitigate | `purgeWorkspaceFiles` matches only `TAGGED_UPLOAD_RE.exec(name)?.[1] === tag` (`uploadTag(wsId)`), never `uploadOwnedBy`; called post-commit on both owner DELETE and governance delete routes (`server.js:10906,14415`); foreign-tag and legacy/unprefixed binaries survive (D-03) | closed |
| T-189-04 | Denial of service / data loss | `sweepOrphanUploads` and boot/interval wiring | high | mitigate | `collectReferencedFileIds` throws on malformed doc; `sweepOrphanUploads` wrapper catches and returns zero removals + `logWarn`; boot await cannot reject; interval callback has inner try/catch + promise `.catch(logWarn)` + `.unref()` (Pitfall 4, D-02) | closed |
| T-189-05 | Information disclosure | unlink failure logging in reaper and delete purge | low | mitigate | `logWarn` receives basename + `err.code || 'unknown'` only; never absolute paths or `err.message` | closed |
| T-189-06 | Elevation of privilege / Tampering | `timerStart` project gate and timer route mapping | high | mitigate | below-admin gate after archived check: explicit `!project` fail-closed, `canSeeProject(project, member_id, liveTeamIds)` and `PROJECT_PERMS.indexOf(projectPermFor(...)) >= PROJECT_PERMS.indexOf('Can edit')` with live `teamsOfMember(...)` (`server.js:5340-5353`); refusal `{ permDenied: true }` → `fail(res, 403, 'projectPermDenied', ...)` (`server.js:14985`) (D-04, LOW-09) | closed |
| T-189-07 | Tampering / Denial of service | `timerWriteStopEntry` time-entry write seam | high | mitigate | below-admin gate returns `{ change: null }` for `!project`, `!canSeeProject`, or tier < `'Can edit'` (`server.js:5271-5278`) — never throws, so the guarded `stopped` flip commits with no entry (stop, over-cap keep, switch-close); switch target passes the start gate first (D-05, 172-09 CR-02) | closed |
| T-189-08 | Information disclosure / contract drift | `err.projectPermDenied` catalogues and error-code contract | medium | mitigate | reuses existing `projectPermDenied` code with the static literal `fail(res, 403, 'projectPermDenied', ...)`; `err.projectPermDenied` present in all five catalogues (`en/fr/es/de/nl`, same commit as emission); `test/error-codes.test.mjs`, `test/i18n-core-features.test.mjs`, `test/catalogue.test.mjs` parity green; super-access `member_id == null` remains refused upstream by `timeEntryForbidden` | closed |
| T-189-09 | Spoofing / state confusion | `timerStart` idempotent early return and switch ordering | medium | mitigate | idempotent same-task return stays before the gate (writes/closes nothing); gate sits before `const stamp = now()` / `if (open)`, so a denied switch target leaves the running timer untouched and writes no ack; archived refusal stays ahead of the gate (`server.js:5319-5354`); named time-timer cells green | closed |
| T-189-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new packages this phase — `package.json`/`package-lock.json` untouched across phase commits (both plans) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

*Accepted risks do not resurface in future audit runs.*

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-16 | 10 | 10 | 0 | gsd-secure-phase (L1 grep verification, ASVS L1 short-circuit — register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-16
