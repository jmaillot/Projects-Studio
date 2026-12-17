---
phase: 179-backup-scope-filtering
plan: 02
subsystem: backup
tags: [backup, restore, sec-01, scope, compatibility, documentation, wiki, falsifiability]

# Dependency graph
requires:
  - phase: 179-backup-scope-filtering (179-01)
    provides: the tablesForScope seam and scoped PASS-1 loop in export/backup.js (fix commit 5d6a92a6), the three SEC-01 pins in test/backup-export.test.mjs, and the re-pinned skip-report sites in test/restore-import.test.mjs
provides:
  - SC3 compatibility pin — test/restore-import.test.mjs#SEC-01 named case proving a pre-fix-shape workspace archive (22-table manifest, 18 operational entries with real NDJSON) still imports as-new, reporting its operational rows from the manifest and never inserting one
  - The tier boundary stated once canonically in docs/DEPLOY.md §9 and restated in docs/wiki/en/deploy-backups-restore.md and docs/wiki/fr/deploy-backups-restore.md — including the honest claim that scoped archives published before the change remain credential-bearing and immutable by design
  - SC4 recorded replay — the SEC-01 pins proven red against the fix commit's parent (5d6a92a6^) and green after re-applying the committed file, with export/backup.js restored byte-identically
  - The measured integrated-gate quadruple 3658 tests / 3624 pass / 0 fail / 34 skipped, exit 0
  - The verbatim proposed 3.29.0 CHANGELOG bullet, queued for the milestone close
affects: [180-restore-containment (shares the archive-shape contract), milestone close (paste-ready CHANGELOG bullet)]

# Actuals (#2632) — pairs with the plan's estimate (31071 tokens, 3 tasks)
actuals:
  tokens: 3115       # chars/4 over the realized diff of the four changed files (12461 diff chars)
  tasks: 3
  commits: 2         # MEASURED: git rev-list --count dd11182a..ce2c7392 (SUMMARY commit follows)
  plan_head_before: dd11182a4079a7062c9b47403744798e6068a4a6
  plan_head_after: ce2c73923d14e0bfb3462296b280445fd776e5ae

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Compatibility pin by re-widening a real archive: mint with the current writer, extract, extend the manifest to the legacy shape with per-entry sha256Hex and file-derived rows, re-tar via the craft idiom — never a hand-built fixture"
    - "Falsifiability as a recorded procedure: temporarily restore the fix commit's parent bytes, capture the red run, restore unconditionally, prove byte-identity via git status — manual-only, never CI"

key-files:
  created:
    - .planning/phases/179-backup-scope-filtering/179-02-SUMMARY.md
  modified:
    - test/restore-import.test.mjs                  # SEC-01 pre-fix-shape compatibility case (7 → 8 tests)
    - docs/DEPLOY.md                                # §9 canonical tier-boundary paragraph
    - docs/wiki/en/deploy-backups-restore.md        # EN restatement of the same three claims
    - docs/wiki/fr/deploy-backups-restore.md        # FR faithful translation of the EN paragraph

key-decisions:
  - "The compatibility fixture derives its 18 operational entries from backup.TABLES + a classification filter (never a retyped name list) and reads the declared rows back from the written NDJSON line count, so the manifest-derived skip report and the reader's own line count agree by construction"
  - "The skip map in the new case is deliberately named prefixSkipped — not skippedTables/projSkipped — so plan 179-01's whole-file absence predicates stay re-runnable after this case lands"
  - "The docs paragraph says the historical archives are immutable and still credential-bearing; no sentence claims remediation (T-179-07 honesty contract)"
  - "The SC4 replay is a one-time recorded proof, not a CI step or package.json script — it requires mutating a tracked production file mid-run (T-179-10)"

patterns-established:
  - "Pattern: pre-fix-shape compatibility pinned against the shipped reader — tolerance is exercised, never a reader-side branch or shim (zero export/restore.js hunks)"
  - "Pattern: release claims queued as verbatim handoff bullets in the plan summary when the CHANGELOG is mechanically pinned elsewhere (release-identity first-heading rule)"

requirements-completed: [SEC-01]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "A pre-fix-shape workspace archive (22-table manifest, 18 operational entries with real NDJSON, per-entry sha256, file-derived rows) still imports as-new: fresh workspace id, -restored name, frozen summary shape, prefixSkipped.users=2 / instance_roles=1 / invites present, zero operational rows inserted, exactly one new workspace row"
    requirement: SEC-01
    verification:
      - kind: unit
        ref: "test/restore-import.test.mjs#SEC-01: a pre-fix workspace archive (22-table manifest) still imports as-new and reports the operational skip"
        status: pass
      - kind: unit
        ref: "command: node --test test/restore-import.test.mjs → ℹ tests 8 / fail 0 + node --test test/restore-overwrite.test.mjs → ℹ tests 40 / fail 0 (untouched overwrite half)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The tier boundary documented once canonically in docs/DEPLOY.md §9 (between the import-as-new/overwrite paragraph and the legacy CLI paragraph) and restated in EN and FR at the same positions, front-matter and provenance comments untouched, with the explicit statement that pre-change scoped archives remain credential-bearing and immutable"
    requirement: SEC-01
    verification:
      - kind: other
        ref: "command: 7-file wiki gate → ℹ tests 111 / fail 0; six language-neutral tokens present in all three files; npx prettier --check clean; git status CHANGELOG.md empty"
        status: pass
    human_judgment: true
    rationale: "Prose truthfulness — especially the no-remediation wording about historical archives and the FR translation fidelity — requires human review; automation proves token presence, page rendering and suite greenness only"
  - id: D3
    description: "SC4 falsifiability: the SEC-01 pins go red against the fix commit's parent (exit 1, three not-ok pins) and green after re-applying the committed file (21/21/0), with export/backup.js restored byte-identically and no scratch artifact in the repository"
    requirement: SEC-01
    verification:
      - kind: manual_procedural
        ref: "command: recorded replay this session — git show 5d6a92a6^:export/backup.js → node --test test/backup-export.test.mjs (exit 1) → unconditional restore → node --test (exit 0, 21/21/0) → git status --porcelain -- export/backup.js empty"
        status: pass
    human_judgment: false
  - id: D4
    description: "The integrated suite records the measured quadruple 3658 tests / 3624 pass / 0 fail / 34 skipped, exit 0 — the carried v3.28 baseline (3654/3620/0/34) plus this phase's four cases"
    requirement: SEC-01
    verification:
      - kind: other
        ref: "command: node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs → ℹ tests 3658 / pass 3624 / fail 0 / skipped 34, exit 0"
        status: pass
    human_judgment: false

# Metrics
duration: 21min
completed: 2026-12-14
status: complete
---

# Phase 179 Plan 02: Backup Scope Filtering — Reader Tolerance, Docs, SC4 Summary

**A pre-fix-shape 22-table workspace archive still restores as-new with its operational rows reported from the manifest and never inserted, the tier boundary is documented canonically in DEPLOY.md §9 with its EN/FR pair, the SEC-01 pin is proven by a recorded red-then-green replay, and the integrated gate measures 3658/3624/0/34 at exit 0.**

## Performance

- **Duration:** 21 min
- **Started:** 2026-12-14T08:46:48Z
- **Completed:** 2026-12-14T09:07:46Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- `test/restore-import.test.mjs` gained the named SEC-01 compatibility case (7 → 8 tests, all green): it mints a real post-fix workspace archive, re-widens it to the exact pre-fix shape — every operational entry of `backup.TABLES` gets a real NDJSON file and a manifest entry with `sha256Hex` and the line count read back from the written file — self-checks 22 tables / 18 operational entries BEFORE importing, re-tars via the in-file craft idiom (`manifest.json` first, `--format=ustar`), and imports as-new. The report is pinned through a `prefixSkipped` map (`users` 2, `instance_roles` 1, `invites` present) and negative live counts (`users` 2, `sessions` 0, `audit_log` 0, exactly one new workspace row) prove the operational rows were counted, never inserted. The overwrite half of SC3 is covered untouched: `test/restore-overwrite.test.mjs` still passes 40/40 against the four-table archives the fixed writer now mints.
- `docs/DEPLOY.md` §9 gained the canonical tier-boundary paragraph (between the import-as-new/overwrite paragraph and the legacy CLI paragraph), carrying exactly the three claims: scoped archives carry only the four data-classified tables; the operational/credential family dumps only in instance-scope archives (Super Admin-only download), which is why a scoped restore imports or overwrites data content only; and scoped archives published before this change remain credential-bearing and immutable by design — their sha256 is recorded on the run row and in the `.sha256` sidecar — so review the recorded runs before sharing or mirroring. Both wiki pages restate it at the same position (EN in its own register; FR a faithful translation, `vous` register, Super Admin/Restore Operator untranslated, `espace de travail` for workspace), with front-matter and provenance comments untouched and no URL introduced. The 7-file wiki gate measured 111/111/0 after the edit, and all six language-neutral tokens (`instance_roles`, `api_keys`, `totp_factors`, `recovery_codes`, `login_challenges`, `team_members`) are present in all three files.
- SC4 was demonstrated, not asserted (see Success criterion 4 below), and the integrated gate was measured at the predicted quadruple.

## Success criterion 4

**Recorded red-then-green replay** performed against the fix commit's parent (`5d6a92a6^` = the pre-fix writer), with `export/backup.js` copied to scratch, the parent's bytes written into place, the suite run red, the committed file restored unconditionally, and `git status --porcelain -- export/backup.js` verified empty afterward (byte-identical restore; no scratch artifact in the repository).

**Pre-fix run:** exit code **1** (`node --test test/backup-export.test.mjs` against the pre-fix writer), 21 tests / 18 pass / 3 fail. The three pins that went red, quoted from the `not ok` lines of the TAP capture:

```
not ok 1 - project-scope export round-trips through host tar with manifest.json as entry 0
not ok 3 - SEC-01: a workspace-scope archive carries data-classification tables only (tier boundary)
not ok 21 - SEC-01: tablesForScope projects the frozen classification onto the tier boundary (unit)
```

(The same three cases showed ✖ under the default spec reporter in a second pre-fix capture — cross-confirmed.)

**Post-fix run:** exit code **0**, `ℹ tests 21` / `ℹ pass 21` / `ℹ fail 0`.

This is a one-time recorded proof performed against the fix commit's parent and deliberately not a CI step or a `package.json` script, because it requires mutating a tracked production file (`export/backup.js`) mid-run; the falsifiability procedure lives in this summary and in `179-PATTERNS.md`, never in automation.

**Integrated gate (measured, not assumed):**

```
node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs
ℹ tests 3658
ℹ pass 3624
ℹ fail 0
ℹ skipped 34
```

Exit code **0**. This matches the carried v3.28 baseline (`3654 / 3620 / 0 / 34`, STATE.md) plus the four cases this phase adds (three from 179-01, one from 179-02). No delta — nothing to report.

## Milestone close — proposed 3.29.0 CHANGELOG bullet (handoff)

The exact bullet below is a **handoff**: `CHANGELOG.md` is NOT edited in this phase (`test/release-identity.test.mjs` pins the CHANGELOG's first heading to `package.json`, so the `3.29.0` section belongs to the milestone close). Written in the `3.28.0` phase-bullet shape — paste as the Phase 179 entry under `## [3.29.0]`:

```
- Phase 179 — backup scope filtering, the milestone's writer-fix wave: workspace- and project-scope archives now carry only the four data-classified tables (workspaces, memberships, team_members, invites) while the operational/credential family — password hashes, TOTP factors, recovery codes, login challenges, API keys, webhook secrets, sessions — ships exclusively in instance-scope archives at the Super Admin download tier, the tier boundary is documented canonically in DEPLOY.md §9 with its EN/FR wiki pair (pre-change scoped archives called out as credential-bearing and immutable), the SEC-01 manifest pin is proven by a recorded red-then-green replay against the pre-fix writer, and pre-fix-shaped 22-table archives still restore through the zero-diff restore engine with their operational rows reported from the manifest, never inserted.
```

## Task Commits

Each task was committed atomically:

1. **Task 1: A pre-fix-shape archive still imports — craft a 22-table manifest and pin the manifest-derived skip report** - `99b9ff14` (test)
2. **Task 2: Document the tier boundary — canonical DEPLOY.md paragraph plus its EN and FR wiki restatements** - `ce2c7392` (docs)
3. **Task 3: Record SC4 and the full-suite quadruple — red-then-green replay, integrated gate, CHANGELOG handoff** - no file edit; the procedures ran this session and their output is recorded in this summary (this file is the task's only artifact)

## Files Created/Modified

- `test/restore-import.test.mjs` - SEC-01 pre-fix-shape compatibility case (fixture re-widened from a real export; manifest-derived skip report pinned; negative insert counts pinned)
- `docs/DEPLOY.md` - one canonical paragraph in §9 stating the tier boundary and the honesty claim about pre-change archives
- `docs/wiki/en/deploy-backups-restore.md` - EN restatement of the same three claims
- `docs/wiki/fr/deploy-backups-restore.md` - FR faithful translation of the EN paragraph
- `.planning/phases/179-backup-scope-filtering/179-02-SUMMARY.md` - this file (SC4 evidence, measured quadruple, CHANGELOG handoff)

## Decisions Made

- The compatibility fixture derives operational entries from `backup.TABLES` + a `classification === 'operational'` filter and declares `rows` from the NDJSON line count read back from disk — the skip report (manifest-declared) and the reader's independent line count agree by construction, so the pin means what it says.
- The new case's skip map is named `prefixSkipped` (not `skippedTables`/`projSkipped`) so 179-01's whole-file absence predicates stay green and re-runnable.
- The docs lead with the boundary and end with the honest history: pre-change scoped archives are immutable, still credential-bearing, and worth reviewing before sharing — never described as cleaned or re-minted.
- `export/restore.js` gained zero hunks; tolerance is proven by exercising the shipped reader (T-179-08).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Pre-fix replay log re-captured with the TAP reporter**
- **Found during:** Task 3 (SC4 replay)
- **Issue:** the plan's verify requires `grep 'not ok'` to hit the pre-fix log, but this Node runtime (v24.21) emits the default **spec** reporter (✔/✖/ℹ) even when piped, so the first pre-fix capture contained no literal `not ok` lines — the replay's substance was already correct (exit 1, three red pins, byte-identical restore), but the verify predicate could not pass as written.
- **Fix:** re-ran the pre-fix leg with `--test-reporter=tap --test-reporter-destination=stdout`, which emits genuine `not ok N - <case>` lines for the same three red pins (cross-confirmed against a second spec-format capture). Every other predicate — pre exit ≠ 0, post exit = 0 with `ℹ fail 0`/`ℹ tests 21`, byte-identical restore, clean CHANGELOG/restore.js — ran unchanged.
- **Files modified:** none (procedure capture only; `export/backup.js` restored byte-identically in both captures)
- **Verification:** `grep -c '^not ok' pre.log` = 3; `git status --porcelain -- export/backup.js` empty
- **Committed in:** n/a (no file change)

---

**Total deviations:** 1 auto-fixed (1 blocking, reporter-capture adaptation only).
**Impact on plan:** none on shipped bytes — the replay result is identical under both reporters; only the recorded log format changed to satisfy the plan's `not ok` contract.

## Issues Encountered

None beyond the reporter deviation above.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 179 is complete: writer fix (179-01), reader-tolerance pin, operator documentation, SC4 falsifiability record, and the integrated gate at the predicted quadruple.
- **Requirement traceability:** SEC-01 is marked complete at this plan's close-out (both declaring plans — 179-01 and 179-02 — now have SUMMARYs; shared-ID gate discharged).
- `export/backup.js`, `export/restore.js` and `CHANGELOG.md` are all clean in the working tree; the release bullet above is paste-ready for the milestone close.
- Known accepted exposure (T-179-06/T-179-07, owner-visible): pre-fix scoped archives on disk and on S3/FTP/SMB mirrors remain credential-bearing; the documentation now says so explicitly. `.snapshots/` self-purges at 30 days by mtime; mirrors do not.

---
*Phase: 179-backup-scope-filtering*
*Completed: 2026-12-14*

## Self-Check: PASSED

- Files: test/restore-import.test.mjs, docs/DEPLOY.md, docs/wiki/en/deploy-backups-restore.md, docs/wiki/fr/deploy-backups-restore.md, 179-02-SUMMARY.md — all found on disk.
- Commits: 99b9ff14 (test, Task 1), ce2c7392 (docs, Task 2), 87fc2041 (docs metadata: SUMMARY + STATE + ROADMAP + REQUIREMENTS) — all present in git log.
- Commits measured from ledger `gsd-plan-head-before-179-02` (dd11182a) → HEAD (87fc2041): 3.
- Production bytes clean: `git status --porcelain -- export/backup.js export/restore.js CHANGELOG.md` empty.
- All plan-level verification commands re-run green this session (see Success criterion 4 and the verification gates in Tasks 1–3).
