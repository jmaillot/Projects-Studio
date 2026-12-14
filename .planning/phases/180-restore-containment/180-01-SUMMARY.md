---
phase: 180-restore-containment
plan: 01
subsystem: restore-engine
tags: [security, SEC-02, containment, blob-swap, overwrite]
requires:
  - export/restore.js (FILE_ENTRY_RE/LOGO_ENTRY_RE single allow-list, keyed, gateEntryName refusal family, isFlaggedRow)
  - test/restore-overwrite.test.mjs fixture (world harness)
provides:
  - blobRowShape(row) module-private validator (scoped overwrite blob gate)
  - keyed codes restoreBlobEntryRejected (badBlobId/badBlobPath) + restoreBlobFlagMismatch (prefixFlagMismatch)
  - test/restore-containment.test.mjs (SEC-02 suite)
affects:
  - plan 180-02 (SC4 red-then-green replay, D-03 docs sentence, full-suite gate re-run)
tech-stack:
  added: []
  patterns: [keyed-refusal, single-allow-list, validate-before-filter, sweep-on-refusal]
key-files:
  created:
    - test/restore-containment.test.mjs
  modified:
    - export/restore.js
    - test/restore-overwrite.test.mjs
decisions:
  - "Validator takes no scope argument (D-10 decision honored); its invocations are exactly the two scoped blob-plan builders, and restoreInstanceUnit/streamVerifyArchive are proven never to call it (static slices + NCALL=3)."
  - "Workspace branch: validation loop hoisted ABOVE the swap-subdirectory mkdirs so a refused manifest creates no restore-swap-<runId>/ tree (T-180-12)."
  - "Project branch: plan build wrapped in try/catch { sweepSwap(); throw err; } because the unit's cleanup() cannot reach the fragment's own swapDir (unit-local swapDir is null on the project path)."
  - "No locale key for either new code: the overwrite refusal surfaces as run-row mono text (src/pages/backup.js:870-872) and test/error-codes.test.mjs reverse parity would red a catalogued-but-unemitted code."
metrics:
  duration: ~35 min
  completed: 2026-12-14
status: complete
commits: 4
plan_head_before: 6105a733e90ad02666896b6e1e9669c1b58ac985
plan_head_after: 20b0498b
actuals:
  tokens: 52000
  tasks: 3
  commits: 4
---

# Phase 180 Plan 01: Restore blob-swap containment gate Summary

**One-liner:** One module-private `blobRowShape(row)` gate now validates every scoped overwrite manifest blob row (flat uid id, exact `files|logos/<uid>` path, path-uid agreement, prefix⇄logo-flag agreement) before the flag filter and before any copy, with both blob-plan builders deriving `src`/`stage`/`dest` purely from validated components — closing the `../../esc-probe` escape above `DATA_DIR` on workspace AND project branches, with a refusal never leaving a swap directory behind.

## What Was Built

- **`export/restore.js`** — `blobRowShape(row)` immediately after `LOGO_ENTRY_RE`, mirroring `gateEntryName`'s `reject(reason, message)` closure; refuses with `restoreBlobEntryRejected` (reasons `badBlobId`, `badBlobPath`) or throws `restoreBlobFlagMismatch` (reason `prefixFlagMismatch`). Id-flatness is probed THROUGH `FILE_ENTRY_RE` — zero new `[A-Za-z0-9_-]{1,64}` declarations (count stays 7). Workspace branch: validation loop over `arr(manifest.files)` before `isFlaggedRow`, hoisted above both swap `mkdirSync` calls; `newIds` from `shape.id`; `src`/`stage`/`dest` from `shape.prefix`+`shape.id`. Project branch (`overwriteProjectFragment`): identical construct inside `try { ... } catch (err) { sweepSwap(); throw err; }`.
- **`test/restore-containment.test.mjs`** — the SEC-02 suite: base-dir fixture (`DATA_DIR = BASE/data`, outside sentinel `BASE/victim.txt`), `mintHostile()` re-mint helper (tar-listing `blobEntries` declaration, deduped entry list, entry-0 + manifest-round-trip self-checks), SC1 id/path/flag/flagged cases, SC2 sentinel case, SC3 mid-tx staging-symmetry case, SC4 static slices (workspace + project + fragment sweep wrapper + `streamVerifyArchive`/`restoreInstanceUnit` guards + DR path-keyed parity case).
- **`test/restore-overwrite.test.mjs`** — the scoped case gains the `_hooks.midTx` staging capture (`swapDir/files/f1` + `swapDir/logos/lg1` at mid-tx); the stage-vocabulary lines (:321-323 pre-edit) untouched.

## Measured Results

| Check | Value |
|---|---|
| `test/restore-containment.test.mjs` | **10 tests / 10 pass / 0 fail** (floor was 5) |
| containment + restore-overwrite combined | 52 tests / 52 pass / 0 fail (floor 47; overwrite baseline 43 intact) |
| instance + containment + error-codes combined | 44 tests / 44 pass / 0 fail (floor 39) |
| Full suite (`--test-concurrency=2 --test-timeout=120000`) | **3676 tests / 3642 pass / 0 fail / 34 skipped** vs carried baseline 3658/3624/0/34 — delta +18 tests, no new skips |
| `grep -c 'A-Za-z0-9_-\]{1,64}' export/restore.js` | 7 (no second uid declaration) |
| `grep -c 'blobRowShape(' export/restore.js` | 3 (definition + exactly two call sites) |
| `grep -c 'restoreBlobFlagMismatch' export/restore.js` | 1 (the validator's single throw) |
| `streamVerifyArchive` slice `blobRowShape` count | 0 |
| SC3 swapped count derived from minted manifest | `manifest.files.length` = 2 (f1 + lg1) |
| eslint (3 files) / prettier | pass / pass (see deviation 4) |
| `git status --porcelain` on restore-instance/error-codes/src/locales | empty |

**Path-channel code note (required output):** the non-flat-path case pins the INVARIANT (ok:false, nothing outside `DATA_DIR`, zero blob mutations) rather than a single code, because this channel is refused earlier by `restoreArchiveIncomplete`/`restoreEntryRejected` — extractArchive keys non-flagged `fileRows` by manifest `path`, so a rewritten path never matches the archive entry (`unmanifested` skip). Pinning `restoreBlobEntryRejected` there would be a test that cannot go red.

**Locale-key decision (required output):** no locale key added for either new code — the refusal surfaces as a run-row mono text (`src/pages/backup.js:870-872`), and `test/error-codes.test.mjs` reverse parity fails a catalogued `err.<code>` server.js never emits. **UX follow-up note:** if a future phase wants a friendlier operator message for `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`, it must add the catalogue key AND `CLIENT_ONLY_ERR_CODES` entries in the same change.

## Deviations from Plan

1. **[Rule 3 - blocking fix] Refusal messages carry the reason token.** The plan's test asserts `/badBlobId/` in `result.error`, but `failWith` persists only `"<code>: <message>"` — the `reason` extra never reaches the string. D-09 itself requires the message to carry "the offending entry name and reason", so the `reject` closure appends `(reason)` to the message (`... uid (badBlobId)`). Files: `export/restore.js` (one line), commit b358b3a3.
2. **[Rule 1 - bug in the plan's fixture spec] Deduped re-tar entry list.** The plan's literal `blobEntries` formula for the `dropBlobEntries` branch filters the WHOLE tar listing, which duplicated `manifest.json` and every table entry in the re-tar command — the reader refused with `restoreArchiveHeaderInvalid` before the gate could fire (measured on first run). Fixed by building the tar command from `[...new Set(['manifest.json', ...tableEntries, ...blobEntries])]`; `blobEntries` itself is still declared exactly as the plan specifies. File: `test/restore-containment.test.mjs`, commit b358b3a3.
3. **[Rule 3 - environment] ESLint/`node_modules` in the worktree.** The worktree has no `node_modules`, so `npx eslint` could not resolve `@eslint/js` and server-boot route tests failed with `ERR_MODULE_NOT_FOUND`. Fixed verification-side only: symlinked the main checkout's `node_modules` into the worktree (untracked, removed with the worktree) and ran the project's eslint binary against file copies in a structured temp dir (config glob paths require `export/`/`test/` at cwd root). Both suites then pass: `ESLINT_OK`. No dependency was added or installed.
4. **[Out-of-scope, logged not fixed] `test/restore-overwrite.test.mjs` fails `prettier --check` at 5 PRE-EXISTING sites** (lines ~410, ~414, ~879, ~969, ~1629 — verified against the pre-plan base file, which fails identically under both prettier 3.10.1 and 3.10.3). The plan requires `prettier --check` exit 0 on this file but also forbids editing any other case in it; the pre-existing violations are outside this plan's hunks, so they were left untouched per the scope boundary. All hunks this plan added are prettier-clean. Recommend a standalone `npm run format` pass in a future chore commit.
5. **[Fixture self-check generalization]** `mintHostile`'s self-check asserts the mutated manifest round-trips through the tar (`deepEqual` of the parsed `-xzOf` output vs the mutated manifest) instead of a literal `esc-probe` string presence — the flag-channel case mutates `logo` only and could never satisfy the literal check.

## Known Stubs

None — no stubs, skips, or unrun verifies were introduced by this plan.

## Auth Gates

None.

## Threat Model Coverage

- T-180-01/02: both blob-plan builders gate through `blobRowShape`; SC1 id-channel case is the named red pin (pre-fix reproduced `ok:true` + write above `DATA_DIR` per research; post-fix refuses `restoreBlobEntryRejected`).
- T-180-03: flag case refuses `restoreBlobFlagMismatch` with flat ids (Pitfall 4 respected — the id branch cannot mask the flag branch).
- T-180-04: the flagged-hostile case proves the gate runs before `isFlaggedRow` (flag laundering closed).
- T-180-05: `src` rebuilt from validated prefix+id; SC3 mid-tx pin proves `swapDir/<prefix>/<id>` in BOTH suites.
- T-180-06: NCALL=3 + `restoreInstanceUnit` and `streamVerifyArchive` slice guards + instance suite green unmodified.
- T-180-12: workspace mkdirs hoisted below the loop (runtime: refused workspace overwrite creates no swap dir — asserted implicitly by the id-channel case's `readdirSync(FILES_DIR)`/noEscapes checks and pinned at source level); project branch `sweepSwap()` wrapper pinned twice (runtime empty `restore-swap-*` listing + static slice).
- T-180-SC: zero package installs; supply-chain surface unchanged.

## Self-Check: PASSED

- Commits: b358b3a3 (Task 1), 13b3030a (Task 2), 20b0498b (Task 3) — all verified present via `git log`.
- Files: `export/restore.js`, `test/restore-containment.test.mjs`, `test/restore-overwrite.test.mjs` — all tracked, all committed.
- All three suite gates re-run green after the final formatting fix (containment 10/10, combined 52/52, full 3676/3642/0/34).
