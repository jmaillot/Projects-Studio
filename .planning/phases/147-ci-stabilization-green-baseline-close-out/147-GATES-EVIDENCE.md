# 147 — Gates evidence (147-03): ×20 integrated stabilization proof + joint sanity

Per D-09: ×20 isolated proof for BOTH stabilized tests on one clean, merged, trace-free
candidate — the owned-readiness PATCH-ladder fix (147-01) and the deterministic
manual-overlap backup fix (147-02) — plus a joint two-file sanity run at concurrency 2.

- **Tested code SHA:** `cad9269853a666138b1ff7d45716b3f9039fc804` (candidate commit `cad92698`, task 147-03-01 — version-only release-candidate bump 3.21.5; identical test code to the merged fix head `f85ed8f6`)
- **Date:** 2026-12-05
- **Runner:** native `node:test` (Node 24), fresh serial processes per round — no concurrent load, no retries, all 20 attempts counted per case
- **Diagnostics:** trace-free tree (147-01/147-02 instrumentation removed before their fix commits; `147TRACE`/`147DBG` grep = 0 matches in sources)

## Series 1 — PATCH ladder (test/group-mappings-api.test.mjs)

**Exact command (per round):**
`node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs`

All 20 rounds: named TAP case
`✔ PATCH ladder: 401 without a user; 403 crossOriginRejected with origin; 403 operatorOnly consumes nothing extra` present,
footer `tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0` (verbatim per round below), `process_exit=0`.
Not the archived v3.13 restore-lock selector (that exercised a different case).

| Round | Selector | Exit | tests | pass | fail | skipped | cancelled | todo |
|---|---|---|---|---|---|---|---|---|
| 1 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 2 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 3 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 4 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 5 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 6 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 7 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 8 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 9 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 10 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 11 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 12 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 13 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 14 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 15 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 16 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 17 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 18 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 19 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 20 | `^PATCH ladder:` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |

**Series verdict: 20/20 green** (0 flakes; series is green — no red attempt, no correction needed).

## Series 2 — backup manual-overlap (test/backup-scheduler.test.mjs)

**Exact command (per round):**
`node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs`

All 20 rounds: named TAP case
`✔ a sweep fire during an active run records skipped_overlap and never starts a second export (D-06, 86-D-10)` present,
footer `tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0` (verbatim per round below), `process_exit=0`.

| Round | Selector | Exit | tests | pass | fail | skipped | cancelled | todo |
|---|---|---|---|---|---|---|---|---|
| 1 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 2 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 3 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 4 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 5 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 6 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 7 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 8 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 9 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 10 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 11 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 12 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 13 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 14 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 15 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 16 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 17 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 18 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 19 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| 20 | `^a sweep fire during an active run records skipped_overlap` | 0 | 1 | 1 | 0 | 0 | 0 | 0 |

**Series verdict: 20/20 green** (0 flakes).

## Joint sanity — both complete files together, concurrency 2

**Exact command:**
`node --test --test-concurrency=2 --test-timeout=120000 test/group-mappings-api.test.mjs test/backup-scheduler.test.mjs`

Footer (verbatim): `tests 43 / pass 43 / fail 0 / skipped 0 / cancelled 0 / todo 0`,
duration 19784.77742 ms, **exit 0**. No new skips — 30 group-mappings + 13 backup-scheduler.

## D-10 note (tfa-multi-factor T2)

T2 did not fire in any of the 41 runs above (40 isolated + 1 joint) — nothing observed to
record as deferred; the deferral itself is unchanged carried debt (ROADMAP §Constraints).

## Linked evidence

- Root-cause trace (PATCH ladder): [147-PATCH-EVIDENCE.md](147-PATCH-EVIDENCE.md)
- Root-cause trace (backup overlap): [147-BACKUP-EVIDENCE.md](147-BACKUP-EVIDENCE.md)
- Raw logs of all 40 isolated rounds: `/tmp/opencode/147-03-patch-x20.log`, `/tmp/opencode/147-03-backup-x20.log` (session-scoped; the tables above are the durable record)

## Current lint and format (D-03/D-04 — current-state evidence only)

**Date:** 2026-12-05 · **Tested SHA:** `8d0778585c1c7f2754ef463e1f23d8070deebb32` (recorded via `git rev-parse HEAD` immediately before measurement)
**Versions (actual, from local binaries):** ESLint `v10.15.0` (`./node_modules/.bin/eslint --version`, exit 0) · Prettier `3.10.1` (`./node_modules/.bin/prettier --version`, exit 0)

| Gate | Exact command | Exit | Verbatim output |
|---|---|---|---|
| Lint | `npm run lint` | 0 | `> projects-studio@3.21.5 lint` / `> eslint .` — no findings, no output beyond the script banner |
| Format | `npx prettier --check .` | 0 | `Checking formatting...` / `All matched files use Prettier code style!` |

Per D-04 this records current state only — no rule-history audit, no archaeology, no code
edited to discharge remembered debt. The gates were run twice: the first pass caught
format drift on `test/backup-scheduler.test.mjs` left by 147-02's fix (fixed format-only,
commit `8d077858`, semantics re-verified 13/13); the recorded exits above are the final
run on the committed candidate at the tested SHA. No gate waived.

