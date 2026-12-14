---
phase: 180-restore-containment
plan: 02
subsystem: docs-replay
tags: [SEC-02, SC4, replay, docs, wiki, containment]
requires:
  - export/restore.js (blobRowShape validator committed by 180-01)
  - test/restore-containment.test.mjs (SC1 id-channel case)
  - docs/DEPLOY.md §9 scope-tier paragraph
provides:
  - Recorded red-then-green SC4 replay transcript (falsifiability artifact)
  - Upload/overwrite asymmetry sentence in docs/DEPLOY.md §9 + EN/FR wiki mirrors
  - Queued release bullet for CHANGELOG.md (milestone close)
affects:
  - milestone close (release bullet application)
tech-stack:
  added: []
  patterns: [recorded-replay, canonical-first-docs]
key-files:
  created:
    - .planning/phases/180-restore-containment/180-02-SUMMARY.md
  modified:
    - docs/DEPLOY.md
    - docs/wiki/en/deploy-backups-restore.md
    - docs/wiki/fr/deploy-backups-restore.md
decisions:
  - "Pre-fix revision resolved by content (grep -c 'function blobRowShape' = 0), confirmed by the non-zero count on its newer (child) neighbour — never by commit adjacency or ~1."
  - "Replay is a recorded one-time artifact, not a CI step; export/restore.js restored byte-identically (sha256 pair equal)."
  - "No locale key and no CHANGELOG edit: run-row mono text renders the codes verbatim; the release bullet is queued here instead."
metrics:
  duration: ~25 min
  completed: 2026-12-14
status: complete
---

# Phase 180 Plan 02: SC4 replay + docs asymmetry sentence Summary

**One-liner:** The SC4 pin is proven on record — the SC1 id-channel case reports `ok: true` and writes `esc-probe` above `DATA_DIR` on a source-level-verified pre-fix `export/restore.js` (revision `66351604`, `blobRowShape` count 0; child `b358b3a3` count 1), and reports `ok: false` on the fixed tree — with the engine restored byte-identically (sha256 `76ea3b00…` both sides), and the upload/overwrite asymmetry documented honestly in `docs/DEPLOY.md` §9 and both wiki mirrors with both keyed codes and the instance-DR exemption.

## SC4 replay

- **Fixed HEAD:** `ff42c51c372273f05d62a1da9ce996e194849e6c` (worktree base)
- **Verified pre-fix revision:** `663516049ecc127d1b473f92dfc3fb62c353daa8` — `git show 66351604:export/restore.js | grep -c 'function blobRowShape'` → `0`
- **Newer (child) neighbour — where the gate landed:** `b358b3a3c1878752747c02ff8fda0f1d71564341` — `git show b358b3a3:export/restore.js | grep -c 'function blobRowShape'` → `1`
- **Re-asserted after the pre-fix checkout:** `grep -c 'function blobRowShape' export/restore.js` → `0`
- This is a recorded one-time replay, not a committed gate: no CI workflow, `package.json` script, or test file was modified, and `export/restore.js` was restored byte-identically afterwards.

### transcript 1 — fixed tree (green)

```
=== transcript 1 — fixed tree (green) ===
✔ SEC-02 SC3: the DR instance path carries DATA_DIR-relative ids by construction and the gate never sees them (1.776608ms)
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 542.325423
```

### transcript 2 — verified pre-fix tree (red)

```
=== pre-fix checkout ===
git checkout 663516049ecc127d1b473f92dfc3fb62c353daa8 -- export/restore.js
grep -c 'function blobRowShape' export/restore.js ->
0
=== transcript 2 — verified pre-fix tree (red) ===
✖ SEC-02 SC1: a traversal manifest blob id refuses the overwrite before any copy (id channel) (83.622548ms)
✖ SEC-02 SC1: a non-flat manifest blob path refuses with the invariant asserted (path channel) (56.866464ms)
✖ SEC-02 SC1: a prefix/flag disagreement refuses with restoreBlobFlagMismatch (55.148861ms)
✖ SEC-02 SC1 (D-01): a flagged hostile row is still refused (gate runs before the flag filter) (63.908176ms)
✖ SEC-02 SC2: a sentinel outside DATA_DIR survives a hostile attempt byte-identical (53.777628ms)
✖ SEC-02 SC4 (static): the workspace blob plan sources and stages through the validated prefix (2.019219ms)
✖ SEC-02 SC1 (project branch): a hostile manifest blob id refuses the project overwrite identically and the fragment sweeps its own swap tree (70.325536ms)
✖ SEC-02 SC3: a legitimate workspace overwrite stages under swapDir/<prefix>/<id> at mid-tx (staging symmetry) (38.61784ms)
✖ SEC-02 SC4 (static): the project branch inherits the identical gate and sweeps on refusal; the verifier and DR unit never call it (1.399895ms)
✖ SEC-02 SC3: the DR instance path carries DATA_DIR-relative ids by construction and the gate never sees them (2.075881ms)
ℹ tests 10
ℹ pass 0
ℹ fail 10
```

**The id-channel case's failing assertion — the observed pre-fix unit result is `ok: true`:**

```
✖ SEC-02 SC1: a traversal manifest blob id refuses the overwrite before any copy (id channel)
  AssertionError [ERR_ASSERTION]: the hostile id refuses the overwrite

  true !== false

    at TestContext.<anonymous> (file://…/test/restore-containment.test.mjs:302:12)
    actual: true,
    expected: false,
    operator: 'strictEqual',
```

**The escape evidence — the traversal write SUCCEEDED above `DATA_DIR` (path-channel case's outside-`DATA_DIR` listing):**

```
  AssertionError [ERR_ASSERTION]: nothing was written outside DATA_DIR
  +   'esc-probe'
    actual: [ 'esc-probe' ],
```

Exactly as research measured: pre-fix, the hostile-id overwrite unit reports `ok: true` (`true !== false` on the `ok === false` assertion) and `esc-probe` exists outside `DATA_DIR` — the escape file's existence is the observed evidence.

### transcript 3 — restored tree (green)

```
=== restore ===
git checkout HEAD -- export/restore.js
76ea3b00cb2a9dac6502217d7aa5e713982fd6cf0bbefd9fd553593dc33a40c0  export/restore.js
git status --porcelain -- export/restore.js → empty, exit 0
=== transcript 3 — restored tree (green) ===
✔ SEC-02 SC3: the DR instance path carries DATA_DIR-relative ids by construction and the gate never sees them (1.879231ms)
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 549.832709
```

### sha256

```
76ea3b00cb2a9dac6502217d7aa5e713982fd6cf0bbefd9fd553593dc33a40c0  # before replay (committed export/restore.js)
76ea3b00cb2a9dac6502217d7aa5e713982fd6cf0bbefd9fd553593dc33a40c0  # after restoration — equal: byte-identical
```

**Observation:** the bit assertion was SC1's `result.ok === false` id-channel check (`true !== false` — the pre-fix unit reported `ok: true` and completed the overwrite), and the path-channel case's outside-`DATA_DIR` `readdirSync` observed `esc-probe`, matching research's §"The measured pre-fix escape" exactly. No discrepancy: both halves of SC4 are proven — red on a content-verified pre-fix tree, green on the fixed tree.

## Canonical sentence — four-claim source table

| # | Claim | Source actually read | Verified |
|---|-------|----------------------|----------|
| a | Shape is checked when an overwrite **consumes** the archive, not at upload | `server.js:12400-12428` — the upload route runs only `streamVerifyArchive` (structural, name-only manifest check) then publishes; no blob-shape gate | ✓ |
| b | An archive whose manifest lists a non-flat blob id/path uploads and previews normally | same upload route — any parseable manifest passes and lands as a `succeeded` `backup_runs` row | ✓ |
| c | The overwrite is then refused with a keyed failure (`restoreBlobEntryRejected` / `restoreBlobFlagMismatch`) before any file is copied | `export/restore.js:103-122` (`blobRowShape`) invoked at both scoped blob-plan builders (`:1831` workspace, `:2417` project) before staging copies; refusal flows through `failWith` into `restore_runs.error` | ✓ |
| d | Instance disaster-recovery archives are exempt by design (manifests legitimately carry `DATA_DIR`-relative ids/paths) | `export/restore.js` — the validator's only call sites are `:1831` and `:2417`; `restoreInstanceUnit`'s path-keyed lookup (`:3143` region) never calls it (pinned by 180-01's static slices + NCALL=3) | ✓ |

No claim was deleted; none added beyond the four.

## Mirror parity — canonical / EN / FR claim table

| Claim | canonical `docs/DEPLOY.md` | EN wiki | FR wiki |
|-------|:---:|:---:|:---:|
| Shape validated at overwrite consumption, not at upload | ✓ | ✓ | ✓ |
| Non-flat id/path archive uploads and previews normally | ✓ | ✓ | ✓ |
| Overwrite refused keyed (`restoreBlobEntryRejected` / `restoreBlobFlagMismatch`) before any copy | ✓ | ✓ | ✓ |
| Instance-DR exemption (DATA_DIR-relative ids/paths by design) | ✓ | ✓ | ✓ |

Neither mirror asserts an upload-time rejection; both keep the code identifiers backticked and untranslated.

## Measured Results

| Check | Value |
|---|---|
| Pre-fix resolution (content) | `66351604` grep count `0`; child `b358b3a3` count `1` |
| Pre-fix suite | 10 tests / 0 pass / **10 fail** (id-channel `true !== false`; `esc-probe` outside `DATA_DIR`) |
| Restored suite | 10 tests / 10 pass / 0 fail |
| sha256 before / after | equal — `76ea3b00cb2a9dac6502217d7aa5e713982fd6cf0bbefd9fd553593dc33a40c0` |
| `node --test test/wiki-*.test.mjs` | 200 / 200 / 0 |
| `node --test test/error-codes.test.mjs` | 24 / 24 / 0 |
| `npx prettier --check docs` | pass |
| `git status --porcelain` on `export/restore.js`, `CHANGELOG.md`, `src/locales` | empty |

## Deviations from Plan

1. **[Rule 3 - environment] `node_modules` missing in the worktree.** As in plan 180-01 (deviation 3): the wiki and error-codes suites boot the server and failed with `ERR_MODULE_NOT_FOUND` (`@office-kit/xlsx`). Fixed verification-side only — symlinked the main checkout's `node_modules` into the worktree (untracked, removed with the worktree). No dependency installed or changed; both suites then pass.

## Known Stubs

None.

## Auth Gates

None.

## Queued release bullet (apply to `CHANGELOG.md` at milestone close, never in-phase)

```markdown
- Containment: a workspace or project overwrite restore now validates every manifest blob row
  (flat id, exact `files/<uid>` / `logos/<uid>` path, path-uid agreement, prefix⇄logo-flag
  agreement) and refuses with `restoreBlobEntryRejected` or `restoreBlobFlagMismatch` before any
  file is copied — closing a manifest-id traversal write above `DATA_DIR`. Uploads still accept
  shape-hostile archives by design; the refusal surfaces in the failed run row. Instance
  disaster-recovery restores are unaffected.
```

## Self-Check: PASSED

- Commits: 8ecec493 (Task 1 — replay transcript), 37108f85 (Task 2 — DEPLOY §9), Task 3 — wiki mirrors + SUMMARY (this commit) — all verified present via `git log`.
- Files: `docs/DEPLOY.md`, `docs/wiki/en/deploy-backups-restore.md`, `docs/wiki/fr/deploy-backups-restore.md`, this SUMMARY — all tracked, all committed.
- `export/restore.js` byte-identical to HEAD (`git status --porcelain` empty); no CI/CHANGELOG/locale change.
