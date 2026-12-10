---
phase: 164
plan: 05
subsystem: upload-cleanup
tags: [upload, tests, flake-diagnosis, cleanup-funnel, 413, per-caller-coverage]
requires: [164-04]
provides: [per-caller ordered-cleanup proof cells (3 file, 2 backup, 2 logo), accepted-envelope boundary pins per caller, abandoned-upload liveness cell]
affects: [164-06]
tech-stack:
  added: []
  patterns: [absence-after-response-read assertion boundary, exact-cap/cap-plus-one envelope pinning, bounded-poll absence assertion (never fixed sleep), seam-guarantee-only boundary assertions]
key-files:
  created: []
  modified:
    - test/upload.test.mjs (import line extended with node:net + withDb; seven cells appended — pure addition)
decisions:
  - Boundary cells assert ONLY seam guarantees: the backup exact-cap half asserts just "not refused as too large" (the route's own refusal shape and fire-and-forget temp unlink at server.js:12025 are outside the sealed allowlist, so a 400/absence assertion there could only green by timing)
  - Reserved proof-slot selector phrase kept byte-exclusive to the one pre-existing test (an early draft comment contained it; removed — the phrase appears exactly once in the file)
  - The abort cell drives a raw socket with a half-delivered declared body (below the cap, no overflow) so ONLY the guarded plain-499 close path is exercised; the 100 ms fixture delay guarantees delivery, no assertion rides on elapsed time
  - Overflow absence asserted strictly AFTER the response body has been read — the boundary the archived red failed at (D-13)
metrics:
  duration: ~35 min
  completed: 2026-12-08
  tasks: 3
  commits: 3
status: complete
---

# Phase 164 Plan 05: Upload Completion & Cleanup — Per-Caller Proof Summary

Seven proof cells in the allowlisted test seam: per-caller ordered cleanup (overflow → keyed 413 → provable absence), accepted-envelope boundary pins in both directions, and an abandoned-upload liveness cell — zero product bytes, zero weakened assertions.

## Tasks Completed

| Task | Name | Commit | Key result |
| ---- | ---- | ------ | ---------- |
| 1 | File caller — ordered cleanup, boundary, abort liveness | 4dadc0cd | 3 cells green; absence after response read; 5 s/25 ms bounded poll on the abort; health alive |
| 2 | Backup caller — BACKUP_UPLOAD_MB overflow + boundary | 3e5413b1 | 2 cells green; no `.upload-` temp survivor on overflow/cap+1; exact-cap asserted only as "not too large" |
| 3 | Logo caller — overflow + boundary, full-suite gate | e9f33a2a | 2 cells green; overflow explicitly NOT the sniff refusal; exact-cap stores a complete byte-identical artifact |

## Contract coverage per caller (D-13)

- **File caller** (`POST /w/:slug/files`, `MAX_UPLOAD_MB`): overflow keyed 413 with `files/` empty after the response; exact cap accepted with a byte-identical on-disk artifact, cap+1 refused with absence; abandoned raw socket (declared 2 MiB, half delivered) leaves no survivor within the bounded poll and the server answers `/api/health`.
- **Backup caller** (`POST /api/backup/restore/upload`, `BACKUP_UPLOAD_MB`): overflow keyed 413 with no `.upload-` temp file left (awaited-unlink seam guarantee); boundary rides cap+1 refused with no temp file; exact-cap half pins the strict-greater-than comparison by asserting only "not the too-large refusal" (`status !== 413` AND `code !== 'uploadTooLarge'`).
- **Logo caller** (`POST /w/:slug/logo`, `MAX_UPLOAD_MB`): overflow keyed 413 and explicitly NOT `invalidLogo` (cap decides before sniffing), `logos/` empty after the response; exact-cap PNG-signature body accepted, exactly one complete byte-identical stored artifact, cap+1 refused with absence.

## Integrity gates (all green)

- Pure-addition diff gate vs pre-fix baseline `7a6eb2a4`: no removed/rewritten line outside the import block (diff captured before grep — a bad rev fails the chain, never reads as clean).
- Reserved selector phrase matches exactly ONE test in the file.
- Only `test/upload.test.mjs` changed since 8b8d8733; `server.js` byte-untouched.
- Full upload suite: **18/18 pass** (11 pre-existing + 7 new), `--test-concurrency=2 --test-timeout=120000`.
- Every cell boots its own server with a fresh temporary DATA_DIR; the backup cells pre-create `backups/` and use one upload per server so the operator throttle can never masquerade as a contract failure.
- Diagnosis budget untouched: no proof slots consumed — proof slots belong to 164-06 (the selector phrase stays reserved for it).

## Deviations from Plan

**[Rule 1 - Bug] Task-1 commit initially swept all seven cells.** All seven cells were authored in a single edit and the first commit (5cfd45d8) included Tasks 2 and 3 content. The just-created local commit was reset and re-committed as three atomic slices (file → backup → logo); the working-tree bytes were proven identical to the swept version with `cmp`, and every verify gate was re-run against the re-committed history. Net effect: three atomic per-task commits (4dadc0cd, 3e5413b1, e9f33a2a).

## Auth gates

None.

## Known Stubs

None — all seven cells are real end-to-end launches against a real server process.

## Threat Flags

None — test-only surface; zero external packages installed (node builtins only, per T-164-SC).

## Verification commands (all green)

```
d=$(git diff -U0 7a6eb2a4 -- test/upload.test.mjs); r=$(printf '%s\n' "$d" | grep -E '^-' | grep -v '^---' | grep -vE '^-import '); test -z "$r"
grep -c "^test('164-05 file caller" test/upload.test.mjs   # 3
grep -c "^test('164-05 backup caller" test/upload.test.mjs # 2
grep -c "^test('164-05 logo caller" test/upload.test.mjs   # 2
grep -c "uploadTooLarge 413" test/upload.test.mjs          # 1
git diff 8b8d8733..HEAD --name-only                         # test/upload.test.mjs only
node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs  # 18/18 pass
```

## Self-Check: PASSED

- Commits 4dadc0cd / 3e5413b1 / e9f33a2a exist (`git log --oneline -4`).
- test/upload.test.mjs modified, server.js untouched.
- STATE.md and ROADMAP.md not modified by this executor (orchestrator-owned).
