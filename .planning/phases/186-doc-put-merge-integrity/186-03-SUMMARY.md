---
phase: 186-doc-put-merge-integrity
plan: 03
subsystem: upload-ownership
tags: [security, sec-07, low-03, uploads, doc-put, i18n, zero-ddl]
requires:
  - 186-01 (test harness: uploadFetch/fileFetch on the shared fixture)
  - 186-02 (mergeClientDoc gate precedents: refused[] channel, reserved-set holds)
provides:
  - uploadTag/UPLOAD_ID_RE/uploadOwnedBy helpers in server.js
  - workspace-tagged upload mint (handleUpload)
  - all-actor foreign-file merge gate (foreignFileIds + fileNotOwned refusals)
  - serveFileBinary ownership 404 (no existence oracle)
  - PUT unlink-loop foreign-id guard
  - err.fileNotOwned in en/fr/es/de/nl
  - Red-LOW-03 / -legacy / -own / 03b / 03c / -unlink-own cells in test/doc-put-merge-integrity.test.mjs
affects:
  - upload.test.mjs (UPLOAD-03/05 suites — stayed green via legacy allowance)
  - privacy.test.mjs (404 body-equality parity — stayed green)
  - restore/import flows (unprefixed ids remain accepted, A2)
tech-stack:
  added: []
  patterns: [deterministic-id-prefix-binding, refused-channel-scoping, reserved-set-hold, same-404-no-oracle]
key-files:
  created:
    - test/doc-put-merge-integrity.test.mjs LOW-03 section (6 cells + setupLow03 + plantStoredRecord)
  modified:
    - server.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
decisions:
  - Zero-DDL workspace-tag prefix (sha256(wsId)[0..16]) instead of an uploads table (A3)
  - Legacy/unprefixed ids stay unbound-but-accepted (A2) — restore/import and synthetic fixtures untouched
  - Ownership scan runs OUTSIDE the isBelowManager block — every actor tier incl. admin/owner
  - Serve 404 keeps the exact same status/code/message — no existence oracle
  - Guard `Array.isArray(nextData.files)` on the merge scan (Rule 1 fix from the error-codes sweep)
metrics:
  duration: ~6 min
  completed: 2026-12-15T15:55:26Z
  tasks: 3
status: complete
commits: 5
plan_head_before: 7998d07f625ad0c1b1c20b6054d32302e46b5652
plan_head_after: 1a54d97e
actuals:
  tokens: 18000
  tasks: 3
  commits: 5
estimate:
  tokens: 55929
  tasks: 3
---

# Phase 186 Plan 3: LOW-03 upload ownership binding Summary

**One-liner:** Zero-DDL upload ownership binding — new upload ids carry a `sha256(wsId)[0..16]` workspace tag; the doc-PUT merge refuses foreign file ids for every actor tier (`fileNotOwned` on the 200 `refused[]` channel + `foreignFileIds` hold), serve answers the same 404 `fileNotFound`, and the unlink loop never deletes another workspace's binary.

## What Was Built

1. **Helpers** (`server.js`, beside `sha256`/`uid`): `uploadTag(wsId)`, `UPLOAD_ID_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/` (53-char ids, inside the 64-char restore/unlink contract), `uploadOwnedBy(wsId, id)` — prefixed ids must match the workspace tag, non-matching/unprefixed ids return **true** (legacy allowance A2).
2. **Mint** (`handleUpload`): `const id = \`${uploadTag(ctx.ws.id)}_${uid()}\`\;` — path-join, `uploadBinary` and response shape unchanged.
3. **Merge gate** (`mergeClientDoc`): `foreignFileIds` set beside `permDeniedFiles`; an all-actor scan (after the `isBelowManager` block, before the projects merge) pushes `{ code: 'fileNotOwned', file }` refusals; `fileHidden` extended with `foreignFileIds.has(f?.id)` so `mergeList` holds the stored row and drops the incoming foreign record — the rest of the PUT still merges.
4. **Serve** (`serveFileBinary`): 404 condition extended with `!uploadOwnedBy(ctx.ws.id, id)` — SAME status/code/message (`fileNotFound` / "File not found"), no existence oracle; hidden ≡ unknown parity preserved.
5. **Unlink guard** (post-commit loop): `continue` condition extended with `!uploadOwnedBy(row.id, fileId)` — a workspace listing a foreign id in its stored doc cannot destroy the owner workspace's binary; own and legacy ids still unlink.
6. **Locales**: `err.fileNotOwned` added to en/fr/es/de/nl beside `err.fileNotFound`, EN/FR in lockstep.
7. **Tests**: 6 named cells on the shared 186-01 harness (see transcripts below).

## Red-First Transcripts (SC5)

| Cell | Red transcript (pre-fix) | Result pre-fix | Green transcript (post-fix) |
|------|--------------------------|----------------|------------------------------|
| `Red-LOW-03` (foreign id refused + held) | `/tmp/opencode/p186-03-t1-red.log` | not ok (bare-UUID mint fails the tag-shape assertion; no refusal) | `/tmp/opencode/p186-03-t1.log` — ok |
| `Red-LOW-03-legacy` (synthetic id control) | `/tmp/opencode/p186-03-t1-red.log` | ok | ok |
| `Red-LOW-03-own` (own upload control) | `/tmp/opencode/p186-03-t1-red.log` | ok | ok |
| `Red-LOW-03b` (planted foreign record serves 404) | `/tmp/opencode/p186-03-t2-red.log` | not ok (200 leak) | `/tmp/opencode/p186-03-t2.log` — ok |
| `Red-LOW-03c` (foreign removal does not unlink wsA) | `/tmp/opencode/p186-03-t2-red.log` | not ok (binary deleted) | ok |
| `Red-LOW-03-unlink-own` (own unlink control) | `/tmp/opencode/p186-03-t2-red.log` | ok | ok |

Final sweeps: `/tmp/opencode/p186-03-t3.log` (8 suites: doc-put-merge-integrity, i18n-core-features, error-codes, upload, privacy, file-route-ordering, db-adapter, backup-export → `ℹ tests 161 / pass 160 / fail 0`), `/tmp/opencode/p186-03-format.log` (`format:check` exit 0).

## Commits

| Commit | Task | Message |
|--------|------|---------|
| `2b70b85e` | 1 red | test(186-3): red-first LOW-03 foreign-upload-id merge cells (intentionally red) |
| `70837cf8` | 1 fix | fix(186-3): workspace-tagged upload mint + all-actor foreign-file merge gate (LOW-03) |
| `4fadd34b` | 2 red | test(186-3): red-first LOW-03 serve-404 and unlink-guard cells (intentionally red) |
| `a6bd2470` | 2 fix | fix(186-3): serve-404 ownership check + PUT unlink guard for foreign upload ids (LOW-03) |
| `1a54d97e` | 3 | fix(186-3): err.fileNotOwned across the five locale catalogues (LOW-03) |

## Design Decisions

- **Zero-DDL prefix binding (A3):** the sha256 16-hex prefix is a deterministic binding tag on the id itself — no `uploads` table, no SCHEMA/`db-adapter.mjs` mirror edit, no backup/restore churn (`db-adapter` 17-table and `backup-export` table-count pins green).
- **Legacy allowance (A2):** `uploadOwnedBy` returns true for ids that do not match `UPLOAD_ID_RE` — pre-upgrade uploads, restored/imported bare ids and synthetic fixtures (`f_png1`, `f_drop`, `f_legacy_1`) remain accepted/served/unlinkable everywhere. Existing upload/privacy/file-route suites pass without fixture edits.
- **All-actor scan:** the ownership check runs outside the `isBelowManager` block — admin/owner cannot smuggle a foreign id through either.
- **Same-404 serve:** the foreign-id 404 is byte-identical to the unknown-id 404 — no existence oracle (privacy 404 body-equality suite green).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Unguarded `for...of nextData.files` in the new merge scan**
- **Found during:** Task 3 regression sweep — `test/error-codes.test.mjs` `lastPrivateMember` cell 500'd (its fixture PUTs a doc with no `files` key).
- **Issue:** `for (const f of nextData.files)` throws on `undefined` when the incoming doc carries no `data.files`.
- **Fix:** `for (const f of Array.isArray(nextData.files) ? nextData.files : [])`.
- **Files modified:** server.js
- **Commit:** 1a54d97e

**2. [Rule 3 - Formatting] Prettier reflow of the new test cells**
- **Found during:** Task 3 `format:check` gate flagged `test/doc-put-merge-integrity.test.mjs`.
- **Fix:** `npx prettier --write` on that file only; `format:check` exit 0.
- **Commit:** 1a54d97e

No other deviations — plan line anchors had drifted from the live tree; all anchors were relocated by symbol (`fileHidden`, `handleUpload`, `serveFileBinary`, `storedFileIds`).

## Residual (LOW-03 / A2) — explicit acknowledgment

**Uploads minted BEFORE this phase carry bare-UUID ids with no workspace tag. `uploadOwnedBy` treats unprefixed ids as legacy-accepted, so those pre-fix uploads remain cross-workspace readable/unlinkable until they are re-uploaded. Only uploads minted from this phase on are workspace-tagged and enforced on merge, serve and unlink.** This summary does not claim pre-fix uploads are protected. Tightening to strict fail-closed would require restore remapping and fixture migration — out of scope for this independent security phase (threat register T-186-12, disposition: accept).

## Known Stubs

None — every mitigation (T-186-09/10/11) is fully wired and enforced; no placeholder code, no skipped tests, no unrun verifications.

## Self-Check: PASSED

- server.js contains `uploadTag`, `UPLOAD_ID_RE`, `function uploadOwnedBy`, `foreignFileIds`, `code: 'fileNotOwned'`, `uploadTag(ctx.ws.id)`, `!uploadOwnedBy(ctx.ws.id, id)`, `!uploadOwnedBy(row.id, fileId)` — all verified by grep.
- All five locale files contain `"err.fileNotOwned"` (grep + JSON.parse over each).
- Commits 2b70b85e / 70837cf8 / 4fadd34b / a6bd2470 / 1a54d97e exist in `git log`.
- Final sweep `ℹ tests 161 / pass 160 / fail 0`; `npm run format:check` exit 0.
