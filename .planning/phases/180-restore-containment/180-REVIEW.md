---
phase: 180-restore-containment
reviewed: 2026-12-14T00:00:00Z
depth: deep
files_reviewed: 6
files_reviewed_list:
  - export/restore.js
  - test/restore-containment.test.mjs
  - test/restore-overwrite.test.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/fr/deploy-backups-restore.md
findings:
  critical: 0
  high: 0
  medium: 1
  low: 4
status: issues_found
---

# Phase 180: Code Review Report (SEC-02 restore containment)

**Reviewed:** 2026-12-14
**Depth:** deep (gate logic traced end-to-end: blobRowShape → both blob-plan builders → swap/repair/unlink consumers; server.js upload/restore seam; test harness traced for vacuous-assertion risk)
**Files Reviewed:** 6
**Status:** issues_found (no blockers; the containment fix itself is sound)

## Summary

Phase 180 adds `blobRowShape(row)` (`export/restore.js:103-124`) and consults it from both scoped overwrite blob-plan builders (workspace `:2417`, project `:1831`) before the `isFlaggedRow` filter, deriving `src`/`stage`/`dest` exclusively from the validated `{ prefix, id }`. The project fragment wraps its plan build in `try { … } catch (err) { sweepSwap(); throw err; }` and the workspace branch hoists its validation loop above the swap-subdirectory `mkdirSync` calls.

Adversarial trace results: **no bypass path found.** Specifically checked and closed:

- **Path traversal / encoding:** ids are probed through `FILE_ENTRY_RE.test(\`files/${row.id}\`)` (`:108`) and paths only via the anchored `^files\/([A-Za-z0-9_-]{1,64})$` / `^logos\/…` regexes (`:86-87`) — no `decodeURIComponent`, no backslash variant (`\` is not in the allow-list), no `..` shape can match, no null-byte variant (excluded by the character class). `path.uid !== row.id` equality is a strict string compare after both sides were regex-captured/validated.
- **Prototype pollution:** the gate reads only `row?.id`, `row?.path`, `row?.name`, `row?.logo` with strict primitives (`logo === true`). No merge/assign of attacker objects anywhere on the path; `isFlaggedRow`'s `row[k]` read is property-read-only (no write sink).
- **Flag laundering:** validation precedes `isFlaggedRow` at **both** call sites (`:1831-1833`, `:2416-2418`); the D-01 red-pin test (`test/restore-containment.test.mjs:377-405`) proves attaching `missingBlob: true` does not launder a hostile id.
- **Downstream consumers:** `newIds` from `shape.id`; `removedIds` computed from the *target's stored doc ids*, not the manifest; the compensating unlink (`:2513` region) is therefore never fed attacker input. The swap-in sweep iterates `blobPlan` dests built from validated components.
- **DR isolation:** `restoreInstanceUnit` (`:2861+`) contains no reference to `blobRowShape` / the two new codes (pinned statically at `test/restore-containment.test.mjs:648-689`); `streamVerifyArchive` likewise clean, so uploads/previews are unaffected — the docs sentence (DEPLOY §9 + EN/FR wiki) accurately states this asymmetry.
- **Refusal hygiene:** a refused manifest creates no swap tree on the workspace branch (loop precedes both `mkdirSync`); on the project branch the fragment's own `sweepSwap()` fires before the rethrow. Runtime test at `test/restore-containment.test.mjs:532-560` asserts no `restore-swap-*` survives.
- **Error-code surface:** `server.js` maps any `err.code.startsWith('restore')` to a keyed 400 (`:12427`, `:13098`), so both new codes surface as 400s, never 500s. No `fail()` site needs updating.
- **Gate robustness on hostile types:** `row.path` non-string/non-matching → `badBlobPath` (regex `exec` coerces safely); `row.id` non-string → `badBlobId` before any path use; null row → `row?.` guards throughout then reject. No throw other than the two intended keyed errors escapes the validator.
- **Tests verified live:** `node --test test/restore-containment.test.mjs` → 10/10 pass; `restore-overwrite` + `restore-instance` → 53/53 pass. `eslint` clean; `prettier --check` clean on the two new/heavily-edited files (see LOW-02 for the residual).

## Medium Issues

### MED-01: `repairFromSnapshot` still trusts raw `String(f.id)` / `f.path` from a manifest

**File:** `export/restore.js:1633-1638`
**Issue:** The swap-failure repair net (`repairFromSnapshot`) keys snapshot blob entries by `String(f.id)` and copies from `snapEntry.path` unvalidated. Today the snapshot is always the run's own self-produced export (writer derives `path` from `id`), so this is not exploitable through any current caller — but it is the exact pattern class phase 180 just closed at the overwrite plans, and any future caller that hands `repairFromSnapshot` an externally-derived manifest would reopen a path-traversal copy dest (`dest` = `swappedDests` entries, which *are* engine-built, so the residual risk is the copy *source* + id equality join only). This is a consistency/hardening gap, not a live vulnerability.
**Fix:** Run snapshot manifest rows through `blobRowShape` (or a snapshot-scoped equivalent accepting the instance/flat duality) inside `repairFromSnapshot`, or add a code comment + backlog entry naming the invariant so a future seam cannot silently bypass it. Candidate for the SEC-06+/182 backlog the plan already records.

## Low Issues

### LOW-01: Out-of-scope raw-id sites remain, correctly documented but easy to rediscover as "missed"

**File:** `export/restore.js:1107` (`restoreImportAsNew`), `:3218` (`manifestFileByPath` in `restoreInstanceUnit`), `:1633-1638` (see MED-01)
**Issue:** `restoreImportAsNew` still builds `src: path.join(stagingDir, row.path)` and `dest` from `row.logo`. Plan D-01/D-06 deliberately scopes the fix to the two overwrite plans (import-as-new dests are remapped `freshId`s, extraction confines sources), and the plan records site A as a backlog note. No defect — but the file now contains three visually-identical `path.join(stagingDir, row.path)` shapes with different safety justifications.
**Fix:** None required for this phase. When the backlog item lands, mirror the `blobRowShape` join or add a per-site comment stating the confinement argument (as `:3213`'s region does).

### LOW-02: `test/restore-overwrite.test.mjs` fails `prettier --check`

**File:** `test/restore-overwrite.test.mjs:410,418,879+`
**Issue:** `npx prettier --check test/restore-overwrite.test.mjs` exits non-zero. Verified the drift is pre-existing (the base commit `b358b3a3` version of the file also fails) and outside the phase-180 edit region (`:285-338`), so plan 180-01's acceptance criterion (prettier clean on `export/restore.js` + `test/restore-containment.test.mjs` — both pass) is met. Cosmetic-only; will trip any future whole-repo format gate.
**Fix:** One-shot `npx prettier --write test/restore-overwrite.test.mjs` in a formatting-only commit, or add the file to the existing prettier-ignore posture.

### LOW-03: Strict `logo === true` makes pre-existing non-boolean-truthy `logo` values a refusal

**File:** `export/restore.js:115-121`
**Issue:** The prefix⇄flag check uses `row.logo === true`. A legacy/foreign archive carrying `logo: 1` on a `logos/<uid>` row now refuses with `restoreBlobFlagMismatch` where a looser truthy check would accept it. The writer only ever emits boolean `true` (`export/backup.js:522`) and the plan's A2 assumption covers this ("a legacy deployment … would now refuse where it completes today"), so this is a deliberate, documented strictness choice — flagged only so an operator seeing `restoreBlobFlagMismatch` on an old archive knows it is expected behavior, not corruption.
**Fix:** None; optionally add the `logo: 1` shape as a test comment row so the strictness intent survives future edits.

### LOW-04: Static-slice tests pin exact symbol counts, coupling refactor noise to security guarantees

**File:** `test/restore-containment.test.mjs:577-580` (calls === 3), `:686-688` (`restoreBlobFlagMismatch` count === 1)
**Issue:** These guards fail on any legitimate third call site or additional consumer of the flag-mismatch code — that is their purpose (fail-closed against unscoped drift), but they will also fire on innocuous refactors (e.g. extracting a helper that mentions the name), producing a security-flavored test failure for a non-security change. Acceptable trade-off for a security fix; documented here so a future "why does this test fail" session reads the intent.
**Fix:** None; the consequence-carrying assertion messages already explain the drift each guard closes.

## Positive findings (verified, not assumed)

- The `mintHostile` harness (`test/restore-containment.test.mjs:196-241`) is genuinely non-vacuous: it self-checks entry-0 ordering, asserts the mutated manifest is what the tar carries, passes the crafted file's own sha256 (avoiding `restoreShaMismatch` masking), and asserts non-empty `blobEntries` before minting.
- The path-channel test honestly pins the invariant instead of a code that cannot go red (`restoreArchiveIncomplete` fires first), with the measured rationale recorded in a comment (`:336-346`).
- The SC2 sentinel case explicitly disclaims being a red pin (`:414-421`) — honest scope statement matching the plan's truth 5 caveat.
- The DR static slice uses an unguessed boundary (slice-to-EOF) so a future export added after `restoreInstanceUnit` cannot vacuously enlarge the slice without the `blobRowShape`-absence assertion still being meaningful — and the slice *would* then also contain the new export, keeping the guard conservative in the correct direction.

---

_Reviewed: 2026-12-14_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
