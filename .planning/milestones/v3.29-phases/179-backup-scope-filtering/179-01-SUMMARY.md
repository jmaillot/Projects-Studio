---
phase: 179-backup-scope-filtering
plan: 01
subsystem: backup
tags: [backup, export, scope, security, sec-01, tar, ndjson, manifest]

# Dependency graph
requires:
  - phase: 86-backup-export (86-01, BKBCK-01)
    provides: the frozen TABLES classification, the runExport PASS-1 dump loop, and the test harness (temp DATA_DIR, listArchive/extractArchive helpers) in test/backup-export.test.mjs
provides:
  - exported pure tablesForScope(kind) in export/backup.js — the scope-to-table-set seam: instance returns the frozen TABLES reference, workspace/project return the classification==='data' projection, anything else throws backup: unknown scope kind <kind>
  - runExport PASS-1 loop iterates scopeTables — workspace/project archives declare and dump only the four data-classified tables (manifest, NDJSON staging and tar stay consistent by construction)
  - SEC-01 regression pins — manifest name set, tar .ndjson entry set, helper unit pin with four refusing inputs, DR-verbatim instance pin
  - restore skip-report re-pinned to the manifest-derived truth — a scoped archive reports only invites
affects: [179-02 (docs pair + e2e restore cases against this archive shape), 180-restore-containment (shares the archive-shape contract)]

# Actuals (#2632) — pairs with the plan's estimate (35214 tokens, 3 tasks)
actuals:
  tokens: 4305        # chars/4 over the realized diff of the three changed files (17222 diff chars)
  tasks: 3
  commits: 3          # MEASURED: git rev-list --count bdfc4ba5..2de43742
  plan_head_before: bdfc4ba5484d40e4255354ba3f957f7def11e771
  plan_head_after: 2de43742ef26a3b6759057e017631eb035a9bce2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Scope-tier projection: a scoped table set is a projection of the frozen TABLES classification on its classification field — never a second table list (export/restore.js:47-51 doctrine)"
    - "Fail-closed inside the failure funnel: scope resolution runs inside runExport's existing try so rmStaging (D-15), failRun and the returned { ok: false } failure keep owning every failure path"

key-files:
  created: []
  modified:
    - export/backup.js            # tablesForScope helper + scoped PASS-1 loop + amended header bullet
    - test/backup-export.test.mjs # 3 new SEC-01 cases, project-scope pin re-pinned to the 4-table contract
    - test/restore-import.test.mjs # 3 skip-report sites re-pinned, whole-map { invites: 2 } pin added

key-decisions:
  - "The instance branch returns the TABLES array reference itself (pinned by identity: tablesForScope('instance') === backup.TABLES) so the DR path is provably unchanged — no copy, no filter, no re-derivation"
  - "CREDENTIAL_TABLES lives test-side only — the writer never grows a second classification list (single allow-list source of truth at export/restore.js:47-51)"
  - "The four old-contract assertions were re-pinned in the same plan, immediately after the fix, so the suite never reads red and an executor never reverts the fix"

patterns-established:
  - "Pattern: scope-to-table-set as a pure exported projection helper with a fail-closed third branch"
  - "Pattern: contract updates ride the fix commit, each stating in the message that it supersedes the old pin (never reads as test damage)"

requirements-completed: [SEC-01]  # mark-complete deferred: SEC-01 is also declared by plan 179-02 (no SUMMARY yet) — shared-ID gate (#2388)

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "A workspace/project-scope archive carries only the four data-classified tables — in the manifest AND in the tar — with no credential NDJSON for any of the eight SEC-01 tables"
    requirement: SEC-01
    verification:
      - kind: unit
        ref: "test/backup-export.test.mjs#SEC-01: a workspace-scope archive carries data-classification tables only (tier boundary)"
        status: pass
      - kind: unit
        ref: "test/backup-export.test.mjs#project-scope export round-trips through host tar with manifest.json as entry 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "An instance-scope archive keeps the full 22-table set in frozen order; tablesForScope('instance') returns the TABLES reference itself; four refusing inputs (galaxy/undefined/null/'') throw"
    requirement: SEC-01
    verification:
      - kind: unit
        ref: "test/backup-export.test.mjs#SEC-01: an instance-scope archive still carries the full 22-table set (DR capability unchanged)"
        status: pass
      - kind: unit
        ref: "test/backup-export.test.mjs#SEC-01: tablesForScope projects the frozen classification onto the tier boundary (unit)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The restore skip report for a scoped archive reports only invites; every negative row-count assertion (users/instance_roles/sessions/audit_log) and the frozen summary shape survive"
    requirement: SEC-01
    verification:
      - kind: unit
        ref: "test/restore-import.test.mjs#89-04 tracer: a workspace archive imports as-new with totality-validated remap, operator-only membership, flat blobs, and a skip report"
        status: pass
      - kind: unit
        ref: "test/restore-import.test.mjs#89-04 task 3: a mixed archive yields the full summary shape { skipped: [{table,rows}], memberships: {skipped, inserted} } with operational rows counted and never inserted"
        status: pass
    human_judgment: false
  - id: D4
    description: "An unrecognized scope kind fails the run closed (returned { ok: false } failure, staging cleaned) — the resolution stays inside the try funnel that owns rmStaging and failRun"
    requirement: SEC-01
    verification:
      - kind: unit
        ref: "test/backup-export.test.mjs#unknown scope kind fails the run closed"
        status: pass
    human_judgment: false
  - id: D5
    description: "Zero hunks in export/restore.js; untouched consumer suites stay green against the smaller archives (restore-overwrite 40/40, restore-preview 22/22)"
    requirement: SEC-01
    verification:
      - kind: other
        ref: "command: git status --porcelain -- export/restore.js (empty) + node --test test/restore-overwrite.test.mjs + node --test test/restore-preview.test.mjs"
        status: pass
    human_judgment: false

# Metrics
duration: 10min
completed: 2026-12-14
status: complete
---

# Phase 179 Plan 01: Backup Scope Filtering Summary

**runExport now mints workspace/project archives carrying only the four data-classified tables — the 18 operational/credential tables (password hashes, TOTP factors, API keys, webhook secrets, sessions) ship exclusively in instance-scope archives — with the seam, the DR branch and the skip report pinned by executable regression tests.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-14T08:30:51Z
- **Completed:** 2026-12-14T08:41:10Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- `export/backup.js` gained the exported pure helper `tablesForScope(kind)`: `instance` returns the frozen `TABLES` array reference itself (identity-pinned), `workspace`/`project` return `TABLES.filter(t => t.classification === 'data')` (the four data tables), anything else throws the pre-existing `backup: unknown scope kind <kind>` refusal. `runExport` resolves `scopeTables` inside the existing `try` (after the mkdirs, before the snapshot fence) and the PASS-1 loop iterates it — dump, manifest and tar stay consistent by construction, and every failure path stays inside the catch funnel that owns `rmStaging` (D-15), `failRun` and the returned `{ ok: false }` failure.
- The header bullet was amended in the fix commit: the four data-classified tables ship in EVERY archive; operational/credential tables ship ONLY in instance-scope archives (Super Admin tier, `server.js:13037`) — the retired absolute "ALL 22 ship" claim is gone.
- Three new named SEC-01 cases in `test/backup-export.test.mjs` (19 → 21 → all green): the workspace tier-boundary pin (manifest name set + tar `.ndjson` absence for all eight credential tables), the instance DR-verbatim pin (order-sensitive deep-equal against `backup.TABLES`, length 22, all eight credential names present), and the synchronous helper unit pin (reference identity + scoped data sets + four refusing inputs through a shared refusal contract).
- The project-scope case's tar-entry pin now deep-equals the archive's `.ndjson` set against the four data-table names — a dump-then-filter regression (stray operational NDJSON tarred anyway) fails there even when the manifest looked right.
- Three restore skip-report sites in `test/restore-import.test.mjs` re-pinned to the manifest-derived truth (operational counts → absence assertions; `assert.deepEqual(skippedTables, { invites: 2 })` whole-map pin added on the mixed case), with every negative row-count assertion and the frozen summary key-set/shape assertions byte-identical.

## Task Commits

Each task was committed atomically:

1. **Task 1: End-to-end — a workspace-scope archive loses the credential tables (writer fix plus its named manifest pin)** - `5d6a92a6` (feat)
2. **Task 2: Pin the seam and the DR branch — helper unit pin, SC2 instance-verbatim pin, tar-entry set** - `99db5ba5` (test)
3. **Task 3: Re-pin the three restore skip-report sites to the manifest-derived truth (contract update, negative counts preserved)** - `2de43742` (test)

**Plan metadata:** (docs commit follows this SUMMARY)

## Files Created/Modified

- `export/backup.js` - `tablesForScope(kind)` helper (three branches, fail-closed), scoped PASS-1 dump loop (`scopeTables`), amended format header bullet stating the tier boundary
- `test/backup-export.test.mjs` - `CREDENTIAL_TABLES` test-side expectation list, the workspace tier-boundary pin, the tar `.ndjson` set pin, the instance DR-verbatim pin, the helper unit pin, the project-scope 4-table re-pin
- `test/restore-import.test.mjs` - tracer / project-splice / mixed-archive skip-report sites re-pinned to absence assertions plus the `{ invites: 2 }` whole-map pin, two comments rewritten to the new truth

## Decisions Made

- Instance branch returns `TABLES` by reference — identical order, identical 22 entries, identical dump bytes, so the DR capability is provably unchanged and pinned by object identity.
- No second classification list anywhere in the writer: the scoped set is a projection of the frozen `TABLES` classification (doctrine at `export/restore.js:47-51`); the eight SEC-01 names exist only as a test-side expectation constant.
- The old-contract assertions were re-pinned inside this plan (not deferred), so the suite is green at every commit and no executor reads a red diff as "the fix broke something".

## Deviations from Plan

None - plan executed exactly as written.

## Deliberate Contract Updates (NOT test damage)

Two pre-existing assertion groups were re-pinned because Phase 179 supersedes the contract they encoded (the old scope-blind 22-table writer). Both are recorded here per the plan's `<output>` spec so a later reader cannot mistake them for damage:

1. **The old all-tables pin** — `test/backup-export.test.mjs` project-scope case asserted `manifest.tables.length === 22` ("ALL SCHEMA tables ship"). Re-pinned to exactly 4 tables + all-`data` classification, with the 22-table pin moved onto the new instance-scope case where it remains true. Rewritten in Task 1's commit (`5d6a92a6`), whose message states the supersession explicitly.
2. **The three skip-report sites** — `test/restore-import.test.mjs` tracer (`:334-339`), project-splice (`:559-566`) and mixed-archive (`:586-597`) cases asserted `users === 2` / `instance_roles === 1` in `summary.skipped`. Re-pinned to absence assertions (a data-only manifest cannot report operational tables) plus the whole-map `{ invites: 2 }` pin. Committed in Task 3's commit (`2de43742`), framed as a skip-report contract update following the SEC-01 writer fix, with all negative row-count assertions and the frozen payload shape preserved verbatim.

## Issues Encountered

None. All four touched/adjacent suites green on the first post-fix run of each gate.

## Verification (plan-level gate, all measured this session)

- `node --test test/backup-export.test.mjs` → `ℹ tests 21 / pass 21 / fail 0` (baseline 18/18/0; three cases added)
- `node --test test/restore-import.test.mjs` → `ℹ tests 7 / pass 7 / fail 0` (baseline 7/7/0; three sites re-pinned)
- `node --test test/restore-overwrite.test.mjs` → `ℹ tests 40 / pass 40 / fail 0` (untouched file — inherited half of criterion 3)
- `node --test test/restore-preview.test.mjs` → `ℹ tests 22 / pass 22 / fail 0` (untouched file)
- `git status --porcelain -- export/restore.js` → empty (zero restore hunks)
- `grep 'export function tablesForScope'` present; `grep 'of TABLES'` absent from `export/backup.js`
- `npx eslint` + `npx prettier --check` on all three files → exit 0
- `git ls-files` lists all three paths (tracked source, no gitignored mirror)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Writer fix + pins are complete; plan 179-02 (wave 2) carries the SC4 falsifiability replay, the pre-fix-shape compatibility pin, the end-to-end export→import case, the `docs/DEPLOY.md` tier-boundary statement with its EN+FR wiki pair, and the full-suite gate.
- **Requirement traceability:** SEC-01 is NOT yet marked complete in REQUIREMENTS.md — it is also declared by plan 179-02, so the shared-ID gate (#2388) defers `requirements.mark-complete SEC-01` to plan 179-02's close-out.
- Known accepted exposure (T-179-06, owner-visible): archives published before this fix remain credential-bearing on disk and on S3/FTP/SMB mirrors; plan 179-02's wiki note carries the operator-facing `backup_runs` query. `.snapshots/` self-purges at 30 days by mtime.

---
*Phase: 179-backup-scope-filtering*
*Completed: 2026-12-14*

## Self-Check: PASSED

- Files: export/backup.js, test/backup-export.test.mjs, test/restore-import.test.mjs, 179-01-SUMMARY.md — all found on disk.
- Commits: 5d6a92a6 (feat, Task 1), 99db5ba5 (test, Task 2), 2de43742 (test, Task 3) — all present in git log.
- Commits measured from ledger `gsd-plan-head-before-179-01` (bdfc4ba5) → HEAD (2de43742): 3.
- All plan-level verification commands re-run green (see Verification section).
