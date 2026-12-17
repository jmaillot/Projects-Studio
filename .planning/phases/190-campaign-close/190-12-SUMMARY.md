---
phase: 190-campaign-close
plan: 12
subsystem: backup-restore-surfaces
tags: [wr-02, f17, visibility, gap-closure, fail-closed, red-first]
requires:
  - Shared fail-closed per-run visibility predicate backupRunVisible (src/core/backup-visibility.js, 190-03)
  - restoreArchiveMissing keyed 404 envelope family (preview/download: 'gone from both destinations'; stat: 'gone from all destinations')
  - WR-04 instance-tier gate + WR-05 instance-row list drop (phases 178/179)
  - membershipOf / isInstanceAdmin / SUPER_ACCESS (server.js)
provides:
  - Preview/download/stat routes run backupRunVisible(row.scope, {..., instanceTier: 'operator'}) after row lookup, BEFORE parseRestoreSource/source validation
  - Restore list GET /api/backup/restore/backups filters via async backupRunVisible loop with instanceTier 'admin' (replaces inline instance-only drop)
  - Visibility refusals ride the row-missing key + audit (restore_refused / backup_download_refused / restore_stat_refused :restoreArchiveMissing) — no existence oracle
  - Red-first WR-02 regression cells in 5 suites (preview, stat, download, list, plus fixture grants across param/resolution matrices)
affects: []
tech-stack:
  added: []
  patterns:
    - "Byte-mirror posture: invisible rows answer the SAME keyed 404 as missing rows (no existence oracle) — refusal message and audit token are the row-missing family"
    - "Fixtures gain grantWorkspaceMembership helpers so planted workspace-scope rows stay visible and the contract under test remains the subject"
key-files:
  created: []
  modified:
    - server.js (4 sites: preview ~13660, download ~13845, stat ~12381, restore-list filter ~12953)
    - test/restore-preview.test.mjs
    - test/restore-stat.test.mjs
    - test/backup-download.test.mjs
    - test/backup-routes.test.mjs
    - test/restore-source-param.test.mjs
    - test/restore-source-resolution.test.mjs
decisions:
  - "Preview/download/stat use instanceTier 'operator' so the WR-04 instance-tier gate below still fires; the list filter uses instanceTier 'admin' preserving the WR-05 instance-row drop"
  - "scope JSON is selected for the list filter only and never projected (D-14 projection contract preserved)"
  - "Existing fixture cells get explicit membership grants instead of relying on the old non-instance fallback filter"
metrics:
  duration: ~13 min (16:14:51Z → 16:27:49Z)
  completed: 2026-12-17
actuals:
  tokens: 9916
  tasks: 3
  commits: 3
plan_head_before: f3e6a5cbbb3c72ac143cf069cfbd570b61e0f3e5
plan_head_after: 46d56052
status: complete
---

# Phase 190 Plan 12: WR-02 — shared per-run visibility on all four restore surfaces Summary

Closed WR-02: all four restore surfaces (preview, download, stat, restore list) now route every backup_runs row through the shared fail-closed `backupRunVisible` predicate — foreign-workspace and unparseable-scope rows are refused with the same keyed 404 as a missing archive (no existence oracle) or silently dropped from the list (T-92-01 posture), while a live workspace membership grant or instance-admin super-access keeps the row reachable.

## What Was Built

**server.js (4 sites, each after the row-lookup refusal and before source validation / location resolution):**

1. **Preview** (`GET /api/backup/restore/preview`): `backupRunVisible(row.scope, { db, membershipOf, isInstanceAdmin, user, superAccess: isInstanceAdmin(user) && SUPER_ACCESS, instanceTier: 'operator' })` → keyed 404 `restoreArchiveMissing` + `restore_refused:restoreArchiveMissing` audit.
2. **Download** (`GET /api/backup/download`): same check after the `!row || !row.filename` guard → keyed 404 + `backup_download_refused:restoreArchiveMissing` audit. Funnel needle order stays non-decreasing (check sits between 'row lookup' and 'scope parse').
3. **Stat** (`POST /api/backup/restore/stat`): same check after the `!row` guard, BEFORE source validation → keyed 404 `'That backup archive is gone from all destinations'` + `restore_stat_refused:restoreArchiveMissing` audit. Mirror-flag (`restoreSourceNotMirrored`) and WR-04 gates untouched.
4. **Restore list** (`GET /api/backup/restore/backups`): the inline `isInstanceAdmin(user) ? listed : listed.filter(kind !== 'instance')` block replaced by an async `backupRunVisible(r.scope, { ..., instanceTier: 'admin' })` loop — foreign workspace/project rows and unparseable scopes DROPPED never error'd; WR-05 instance-row drop preserved; payload map + `sources[]` untouched (zero probe/stat seam calls, list GET slice stays seam-free).

**Red-first regression cells (observed failing pre-fix, green post-fix):**

- `test/restore-preview.test.mjs` — foreign `ws-foreign-prev` row: op 404 keyed + audited, admin 200 with re-verified checksum, membership-grant 200, unparseable-scope 404. `run-gone` cell gains a ws-1 membership grant + verbatim envelope assertion.
- `test/backup-download.test.mjs` — foreign `ws-foreign-dl` run: rawGet 404 keyed + audited, admin 200 byte-identical, grant 200; missing-run fixture migrated to boot-workspace scope with `grantBootMembership` so the archive-missing branch stays the subject.
- `test/restore-stat.test.mjs` — foreign `ws-foreign-stat` row: op 404 keyed, admin reaches `restoreSourceNotMirrored` (run is mirrored-eligible — visibility is the only gate), grant gives the op the same 400; audited.
- `test/backup-routes.test.mjs` — list cell: `gap-own`/`gap-foreign`/`gap-badscope` rows (14-col insert, raw `'not-json'` scope); op sees own only, grant flips foreign visible, unparseable stays dropped, admin sees all, no `scope` key in payload (D-14).
- `test/restore-source-param.test.mjs` + `test/restore-source-resolution.test.mjs` — `grantWorkspaceMembership` helpers (guarded ws-row + membership inserts) and grants across r2/r3/r4/dl/mx, preview selection-order matrix (`rop-src-route`), download matrix, `dl-clone-flags` (scope now real `{kind:'workspace', id:'ws-1'}`), and the three `sources[]` list cells. verify-checksum / trigger / probe cells intentionally un-granted (instance-scope).

## Verification

- RED observed per task: preview cell failed 200≠404 (checksum leak); download 200≠404; stat 400≠404; list foreign row present (fail at "DROPPED, never error'd").
- GREEN per suite (final): backup-routes 20/0/1-skip, restore-preview 24/0/0, restore-stat 12/0/0, restore-source-param 30/0/0, restore-source-resolution 16/0/0, backup-download 8/0/1-skip. Combined: **112 tests / 110 pass / 0 fail / 2 skipped** — both skips pre-existing (opt-in GOLDEN_CAPTURE cell; env-gated MinIO e2e).
- Static pins intact: param suite probe-seam count exactly 12, stat-seam count exactly 3, list GET slice zero seam calls; resolution suite byte-identity envelope strings verbatim; download funnel needle order non-decreasing.
- `npx eslint` clean + `npx prettier --check` clean on all 7 touched files.

## Commits

| Task | Commit | Description |
| ---- | ------ | ----------- |
| 1 (tracer) | dca68c3a | fix(190-12): preview enforces the shared per-run visibility predicate before source validation (WR-02 red-first) |
| 2 | 05274527 | fix(190-12): download and stat refuse invisible runs before source validation (WR-02 red-first) |
| 3 | 46d56052 | fix(190-12): restore list drops foreign and unparseable-scope rows via the shared predicate (WR-02 red-first) |

Tracer feedback gate: task 1 re-verified end-to-end (70/70) before expansion to tasks 2-3.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- All 7 modified files exist and are committed (git diff f3e6a5cb..HEAD: 428 insertions, 16 deletions across 7 files).
- Commits dca68c3a, 05274527, 46d56052 verified in git log; no unexpected deletions; no untracked files.
