---
phase: 189-upload-retention-timer-gate
plan: 189-01
subsystem: retention
tags: [uploads, retention, file-lifecycle, med-09, workspace-delete]
requires:
  - Phase 186 LOW-03 upload tagging (uploadTag / UPLOAD_ID_RE)
  - Phase 184 delete-route logo unlink tx capture pattern
provides:
  - file-retention.mjs module (ORPHAN_GRACE_MS, collectReferencedFileIds, sweepOrphanFiles, purgeWorkspaceFiles)
  - server.js sweepOrphanUploads wrapper (fail-closed) + boot/daily sweep wiring
  - post-commit binary purge on both workspace-delete routes
affects:
  - Dockerfile runtime stage (new COPY)
  - test/dependencies.test.mjs copyTargets pin
  - plan 189-02 (wave gate: npm test + format:check)
tech-stack:
  added: []
  patterns:
    - root-module extraction (tz.js / pass-token.mjs precedent) so tests import pure logic without booting server.js
    - fail-closed sweep on corrupt docs (unknown references ≠ no references)
    - boot await + unref'd 24h interval with inner try/catch AND promise .catch (purgeSnapshots idiom)
key-files:
  created:
    - file-retention.mjs
    - test/upload-retention.test.mjs
  modified:
    - server.js
    - Dockerfile
    - test/dependencies.test.mjs
decisions:
  - Pure retention logic extracted to root module file-retention.mjs — server.js cannot be imported by tests (boots on import); the tz.js/pass-token.mjs pattern.
  - Sweep is fail-closed — a corrupt workspace doc aborts with zero removals + one logWarn; the next tick retries.
  - Delete-route purge matches the exact uploadTag through the tagged-upload regex only — never uploadOwnedBy, whose legacy allowance would delete foreign unprefixed binaries.
  - Fixed 24h grace (ORPHAN_GRACE_MS, no env knob); warn callbacks carry basename + errno only, never absolute paths or err.message.
metrics:
  duration: 14m
  completed: 2026-12-16T17:46:00Z
  tasks: 3
  commits: 3
status: complete
actuals:
  tokens: 8212
  tasks: 3
  commits: 3
plan_head_before: 5f82d7f0fc2bd457688b7a8b07c6075d4187d704
plan_head_after: b1a7d5b7b4a45eb850e760daf4c5f140ebfad390
---

# Phase 189 Plan 01: MED-09 Upload Retention — Orphan Sweep + Delete-Route Purge Summary

Bounded 24h upload retention, red-first verified: a pure `file-retention.mjs` module backing a boot + daily orphan sweep and tag-matched binary purges on both workspace-delete routes.

## What Was Built

### Task 1 — Red-first MED-09 regression suite (`7ef6f4bd`)
`test/upload-retention.test.mjs` — 8 cells, committed RED (8 `not ok` / 0 pass against the pre-fix tree):
- 4 module unit cells (lazy `import('../file-retention.mjs')` → planned ERR_MODULE_NOT_FOUND): sweep age rules with injected clock, safe-id/regular-file/EACCES gating, `collectReferencedFileIds` union + corrupt-doc throw, `purgeWorkspaceFiles` exact-tag match with foreign/legacy survival.
- Boot-reboot cell: second boot against the same dataDir reaps a 25h orphan while referenced/recent binaries survive.
- Owner + governance delete cells: real uploads through `/w/:slug/files`, tag asserted via sha256(wsId) prefix, delete, then tag-matched binaries gone / foreign-tagged + legacy survive.
- Wiring pin: server.js source must define `sweepOrphanUploads`, await it at boot, register an unref'd `ORPHAN_GRACE_MS` interval with inner try/catch + promise `.catch`.

RED evidence persisted and validated via `gsd_run check tdd-red-evidence` — 8 records, all `RED_EVIDENCE_OK` (#3770: two cells initially crashed on a harness fixture bug — INVALID_RED — fixed before committing; see Deviations).

### Task 2 — file-retention.mjs + sweep wiring (`b0c9cd17`)
- **file-retention.mjs** (new root module, zero deps): `ORPHAN_GRACE_MS = 24 * 3600 * 1000` (fixed, no env knob); `collectReferencedFileIds` (union of `data.files[].id` across docs, non-string ids ignored, malformed doc JSON throws); `sweepOrphanFiles` (sync, `{ filesDir, referencedIds, nowMs, graceMs, warn }` → `{ removed, failed }`, never throws; SAFE-ID + containment + regular-file gates; referenced kept regardless of age, `nowMs - mtimeMs <= graceMs` kept, ENOENT silent, stat/unlink failures warn basename+errno); `purgeWorkspaceFiles` (exact `/^([0-9a-f]{16})_[0-9a-f-]{36}$/` tag equality, no legacy allowance, same gates).
- **server.js**: `sweepOrphanUploads` wrapper beside `sweepAbandonedTimers` — DB doc scan via `collectReferencedFileIds`, fail-closed (`try/catch` → zero removals + `logWarn('upload orphan sweep aborted: workspace doc unreadable')`); boot block: guarded `await` pass + `setInterval(..., ORPHAN_GRACE_MS).unref()` with inner try/catch AND promise `.catch(logWarn)`; `logInfo` only when `removed > 0`.
- **Dockerfile**: runtime-stage `COPY --from=build /app/file-retention.mjs`.
- **test/dependencies.test.mjs**: `copyTargets` pin extended with `'file-retention.mjs'` (sorted) + amended D-12 message.
- Test cell 2 sequencing fix (recreate the reap candidate before the EACCES probe — Rule 1).

### Task 3 — Delete-route purges (`b1a7d5b7`)
- Owner DELETE `/api/workspaces/:slug`: `purgeWorkspaceFiles({ filesDir: FILES_DIR, tag: uploadTag(ctx.ws.id), ... })` after the db.tx resolves (a failed/rolled-back tx never destroys binaries).
- Governance delete `/api/auth/operator/workspaces/:id/delete`: same call with `uploadTag(ws.id)`, beside the logo unlink, before the audit writes settle.
- Exact tagged-upload regex match only — `uploadOwnedBy` untouched (its legacy allowance remains only in the pre-existing doc-PUT/serve paths). No quota, no 429, no locale keys, no DDL.

## Verification

| Check | Result |
| ----- | ------ |
| Task 1 red run (`node --test --test-reporter=tap test/upload-retention.test.mjs` pre-fix) | 8 `not ok` / 0 pass — every cell failing on its planned-behavior assertion (RED_EVIDENCE_OK ×8) |
| Plan verify line 1 (retention suite green post-fix) | 8 ok / 0 not ok |
| Plan verify line 2 (`node --test test/dependencies.test.mjs`) | 3 pass / 0 fail |
| Plan verify line 3 (`node --test test/upload-retention.test.mjs test/upload.test.mjs test/governance.test.mjs`) | 43 tests / 43 pass / 0 fail |
| Plan verify line 4 (wave gate: `npm test` + `format:check`) | Assigned to plan 189-02 Task 3 — not run here |
| Negative criteria | `uploadOwnedBy` absent from both purge sites; `429` count unchanged (pre-existing 53); no locale keys; no DDL; no new deps |
| Prettier | All touched .mjs/.js files conform (`prettier --check` clean) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed harness fixture bug in boot/owner delete cells (INVALID_RED)**
- **Found during:** Task 1 (red-evidence classification)
- **Issue:** `admin` was treated as the HTTP client where `login()` returns the `{ client, cookie }` envelope — cells 5–6 crashed on the fixture instead of failing on their planned assertions, which #3770 classifies as INVALID_RED (not authorizable RED).
- **Fix:** `const admin = await login(...)` + `admin.client` at the two call sites.
- **Files modified:** test/upload-retention.test.mjs
- **Commit:** 7ef6f4bd (included in the red-state commit)

**2. [Rule 1 - Bug] Fixed EACCES-probe sequencing in unit cell 2**
- **Found during:** Task 2
- **Issue:** Sweep 1 removed `normal_old`, so the second sweep (directory search bit stripped) could never warn on it — the bare-name/errno assertion was untestable as written.
- **Fix:** Recreate the reap candidate immediately before the EACCES probe.
- **Files modified:** test/upload-retention.test.mjs
- **Commit:** b0c9cd17 (included in the Task 2 commit)

## Authentication Gates

None.

## Decisions Made

1. Root-module extraction (`file-retention.mjs`) over in-server helpers — tests import the pure logic without booting server.js (server.js opens its DB and listens on import).
2. Fail-closed sweep: a corrupt workspace doc means UNKNOWN references, so the sweep aborts with zero removals and one logWarn rather than reaping on an incomplete reference set.
3. Delete-route purge uses exact tag equality through the module's `TAGGED_UPLOAD_RE` — deliberately NOT `uploadOwnedBy`, whose legacy/unprefixed allowance would let a deleted workspace destroy foreign binaries; legacy ids fall back to the reaper.
4. Warn discipline: basename + errno only (never absolute paths, never `err.message`), matching the uploadBinary unlink precedent (server.js:16034-16042).

## Notes for Plan 189-02

- Wave merge gate still pending: `npm test` (`ℹ fail 0`) + `npm run format:check` — assigned to 189-02 Task 3.
- `sweepOrphanUploads` is fail-closed and never throws, but the boot await is guarded anyway; the interval ticks at `ORPHAN_GRACE_MS` (24h) and is unref'd — boot exit is unaffected.

## Self-Check: PASSED

- Files created verified on disk: `file-retention.mjs`, `test/upload-retention.test.mjs`, `189-01-SUMMARY.md`.
- All 3 task commits verified in history: `7ef6f4bd`, `b0c9cd17`, `b1a7d5b7` (3 commits measured from ledger `5f82d7f0`).
