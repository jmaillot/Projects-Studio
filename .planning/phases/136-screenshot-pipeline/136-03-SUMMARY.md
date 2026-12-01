---
phase: 136-screenshot-pipeline
plan: 03
subsystem: tooling
tags: [playwright, screenshots, wiki, seeding, chromium, sigint]

# Dependency graph
requires:
  - phase: 136-screenshot-pipeline
    plan: 02
    provides: scripts/wiki-screenshots.manifest.mjs — VIEWPORT (1440×900 @2x) and the frozen 12-entry SHOTS inventory (slug, route, steps, waitFor)
  - phase: 135
    provides: the wiki phase gate that forbids PNGs in docs/wiki/assets/ until 136-04, and the .gitkeep it leaves behind
provides:
  - scripts/wiki-screenshots.mjs — the whole capture pipeline: preflight, two-phase boot, login, fixtures, manifest loop, PNG verification, cleanup
  - A re-runnable `npm run wiki:screenshots` that produces all twelve 2880×1800 PNGs from a cold database in ~6 s of capture time
  - `--only=<slug>` (repeatable) and `--list`, which 136-04 and 136-06 build on
affects: [136-04, 136-06, 137]

actuals:
  # chars/4 over the realized diff (25,060 chars), the plan's stated scale.
  tokens: 6265
  tasks: 3
  commits: 4
  plan_head_before: 6989ffc94cd87a5adf18c1992c1ed0e80c0bbdde
  plan_head_after: 52e51273

tech-stack:
  added: []
  patterns:
    - Two-phase boot on one temp DATA_DIR — boot 1 seeds, boot 2 lets backfillMemberships() rewrite the membership id to the seeded profile m1, which is what makes the seeded notifications visible
    - Fail-closed preflight (stale dist / occupied port / missing seed.json) that names the exact fix and never rebuilds the tree itself
    - Memoised cleanup promise shared by the signal handler and the main path's finally, plus a process.on('exit') backstop, so no exit path leaks the temp data dir
    - Declarative steps (click / fill / waitFor) resolved against the manifest, never URL query tricks

key-files:
  created:
    - scripts/wiki-screenshots.mjs
  modified: []

key-decisions:
  - "Two-phase boot kept in one process with a shared bootPhase/stopPhase helper rather than two scripts: the same temp DATA_DIR must be reused so backfillMemberships() runs on the second boot."
  - "Secrets are generated per run in-process (18-byte base64url admin password, 32-byte hex MASTER_KEY) and never logged; the API-key plaintext and webhook signing secret are read into the body only to fail loudly and then discarded."
  - "Fixtures hit the project ID `p1`, not the key `WEB`: the route regex accepts both, the lookup is by id, and `WEB` answers 404 (136-RESEARCH Pitfall 6)."
  - "Playwright is launched with handleSIGINT/handleSIGTERM/handleSIGHUP off — its own SIGINT handler calls process.exit(130) as soon as ours returns and abandons an in-flight async cleanup."
  - "PNG dimensions are read from the IHDR (bytes 16..24, big-endian) instead of trusting the screenshot call: fullPage and locator crops are ruled out by construction (D-03/D-09)."
  - "Byte-for-byte identity across runs is explicitly NOT claimed: the seed builds relative timestamps at seed time and the header renders today's date (Pitfall 9), so the summary line says to compare filenames and dimensions."

# Metrics
metrics:
  duration: "~1 h 45 m"
  completed: 2026-12-01
  tasks: 3
  files_changed: 1
  lines_added: 518
  commits: 4

status: complete
---

# Phase 136 Plan 03: Screenshot Orchestrator Summary

`scripts/wiki-screenshots.mjs` boots a throwaway seeded instance on loopback, authenticates as the seeded owner, creates the two fixtures the demo seed lacks, and captures all twelve manifest screens from a cold database as 2880×1800 PNGs — with a fail-closed preflight, a SIGINT-safe cleanup, and `--only`/`--list` for iteration.

## Performance

- **Duration:** ~1 h 45 m
- **Tasks:** 3/3
- **Commits:** 4 (the SIGINT fix below is a fourth)
- **Capture time:** 6.2–6.8 s for 12/12 shots once the instance is up
- **Output size:** 218–424 KB per PNG, 12 files, all 2880×1800

## Accomplishments

- **Task 1 — cold boot + one shot.** Preflight refuses to start on a stale/missing `dist/`, an occupied port, or a missing `seed.json`, naming the fix each time (`npm run build`, `WIKI_SHOTS_PORT`, `npm run seed:json`) and never rebuilding the tree. Two-phase boot on one temp `DATA_DIR`: boot 1 creates the workspace, the demo seed and the admin's membership row; boot 2's `backfillMemberships()` rewrites that row to the seeded profile `m1`, which is what makes the seeded notifications visible. Login via `POST /api/auth/login` with `getSetCookie()`, identity from `/api/auth/me`, and a seeded-state assertion before the browser ever opens.
- **Task 2 — fixtures + the full manifest.** `POST /api/keys` (the API-keys screen has nothing to box without it) and a webhook on project `p1`. Declarative `click`/`fill`/`waitFor` steps, then a full-viewport shot per entry with the IHDR dimensions asserted, and an output-inventory check that the directory holds exactly the manifest's PNGs.
- **Task 3 — selective runs and failure hygiene.** `--only=<slug>` (repeatable) and `--list`; an unknown slug exits 1 with the valid list; a missing selector fails naming the slug and the selector; a non-zero `window.scrollY` fails before the shot (136-04's fixed overlay depends on an unscrolled window); elapsed time plus a note that captures are not byte-stable.

## Verification evidence

Task 1 `<verify>`:

```
instance ready — workspace projects-studio, 6 projects, 8 members, 13 notifications
projects-and-views.png  2880×1800  399 KB
png ok 408539
```

Task 2 `<verify>` (12 files, every one 2880×1800):

```
projects-and-views.png  2880×1800  399 KB     templates.png              2880×1800  294 KB
tasks.png               2880×1800  424 KB     members-roles.png          2880×1800  356 KB
settings.png            2880×1800  353 KB     teams.png                  2880×1800  218 KB
search-command-palette  2880×1800  390 KB     notifications-inbox.png    2880×1800  394 KB
deploy-webhooks.png     2880×1800  360 KB     mcp-connect-agent.png      2880×1800  286 KB
deploy-backups-restore  2880×1800  252 KB     deploy-key-custody-totp.png 2880×1800 258 KB
captured 12/12 → /tmp/opencode/wiki-shots
12 shots ok
```

Task 3 `<verify>` (two independent runs, then `--list`):

```
captured 12/12 in 6.2s → /tmp/opencode/wiki-shots-a
captured 12/12 in 6.8s → /tmp/opencode/wiki-shots-b
repeatable: same 12 filenames, all 2880×1800
projects-and-views  /w/{slug}/projects
tasks  /w/{slug}/tasks
settings  /w/{slug}/settings
```

Also checked by hand, beyond the plan's `<verify>` lines:

- `--only=teams` → one file, `captured 1/12 in 1.4s`; `--only=nope` → exit 1 with the twelve valid slugs.
- A deliberately broken `waitFor` → exit 1, `teams: selector "[data-r="deliberately-broken"]" did not appear within 20 s`, the child's last log lines once, temp data dir removed. Manifest restored byte-for-byte.
- Preflight fail-closed, three ways: port squatter → `port 4319 already in use — set WIKI_SHOTS_PORT`; `seed.json` moved aside → `seed.json missing — run \`npm run seed:json\``; corrupted `dist/.vite/build-stamp.json` → `dist/ stale — run \`npm run build\``. Nothing was left modified.
- `WIKI_SHOTS_OUT=/tmp/... npm run wiki:screenshots` → exit 0, 12 files.
- `node --test test/wiki-screenshots.test.mjs` → 8/8; `node --test test/wiki-phase-gate.test.mjs` → 21/21; full `npm test` → 3079 tests, 3047 pass, 0 fail, 32 skipped (identical to the pre-plan baseline).
- `npx prettier --check` and `npx eslint scripts/wiki-screenshots.mjs` clean. `npm run lint` stays at the 27 pre-existing errors — none added, none fixed.
- `docs/wiki/assets/` still holds only `.gitkeep`: every run used `WIKI_SHOTS_OUT`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] SIGINT leaked the temp data directory**
- **Found during:** post-Task-3 hardening probe
- **Issue:** `timeout -s INT 2 node scripts/wiki-screenshots.mjs` exited 130 with `/tmp/wiki-shots-*` still on disk. Playwright registers its own SIGINT handler and calls `process.exit(130)` the moment the user handler returns, so the in-flight `await browser.close()` → `stopPhase()` → `fs.rmSync()` chain never finished. A boolean `cleanedUp` guard made it worse: the signal handler set it, and the `finally` in the main path returned immediately without awaiting anything.
- **Fix:** launch chromium with `handleSIGINT`/`handleSIGTERM`/`handleSIGHUP` off; memoise the cleanup *promise* so both callers await the same work; bound `browser.close()` and the child stop with a 5 s race; add a `process.on('exit')` backstop that removes the dir whatever path ends the process; suppress the closed-page noise on an interrupted run.
- **Files modified:** `scripts/wiki-screenshots.mjs`
- **Commit:** `52e51273`

**2. [Rule 1 - Bug] `preserve-caught-error` lint failure on the per-shot rethrow**
- **Found during:** Task 2 verification
- **Issue:** `throw new Error(\`${shot.slug}: ...\`)` inside the shot loop dropped the original error, which the project's ESLint config rejects.
- **Fix:** `{ cause: err }` on the rethrow; the selector-wait helper now names the selector and keeps its cause too.
- **Files modified:** `scripts/wiki-screenshots.mjs`
- **Commit:** `d3b181df`

**3. [Rule 3 - Blocking] `document` is not a Node global in `scripts/**`**
- **Found during:** Task 1 verification
- **Issue:** `page.evaluate(() => document.fonts.ready)` type-checks against browser globals, but `scripts/**` is linted as Node (the e2e specs get browser globals via their own override; scripts do not).
- **Fix:** `globalThis.document.fonts.ready`, with a comment saying why — the callback still runs in the page.
- **Files modified:** `scripts/wiki-screenshots.mjs`
- **Commit:** `c06af58b`

## Decisions Made

- **Two-phase boot in one process**, sharing `bootPhase`/`stopPhase`, because both boots must hit the same temp `DATA_DIR` for `backfillMemberships()` to run. The visible-notification assertion (`13 notifications`) is the guard: if it ever fails, the boot logic is wrong, not the assertion.
- **Fixtures are mandatory and fail loudly.** The API key must exist before `mcp-connect-agent` or `.perm-t tbody row` has nothing to box; the webhook must exist before `deploy-webhooks`. Both responses carry a one-time secret, so the POST helper reads the body only for the error message.
- **Project `p1`, not key `WEB`**, for the webhook route — the regex accepts both, the lookup is by id (Pitfall 6).
- **Byte-identity is explicitly not claimed.** The final line tells the reader to compare filenames and dimensions; asserting bytes would fail every midnight.

## Auth gates

None. The script generates its own admin credentials per run and logs in over HTTP.

## Known stubs

None. Every capture is a real render of a seeded instance; no placeholder text, no empty data sources.

## Deferred issues

- `npm run lint` remains red with the 27 pre-existing errors (e.g. `test/…:340 'doc' is assigned a value but never used`). Out of scope per the plan — none added, none fixed.
- `test/backup-scheduler.test.mjs` flaked once earlier in the phase under `--test-concurrency=2`; it passes 13/13 in isolation and passed in this plan's full run.

## Threat surface

No new surface. The script binds a child server to `127.0.0.1` on a throwaway port with a temp database, generates its own credentials per run, and writes only PNGs to a directory the operator chooses. Per-run secrets are never logged; the fixture responses' plaintext key and webhook secret are discarded unread.

## Self-Check: PASSED

- `scripts/wiki-screenshots.mjs` exists (565 lines)
- Commits verified in `git log`: `c06af58b`, `d3b181df`, `adf29395`, `52e51273`
- Commits measured from the ledger, not narrated: `git rev-list --count 6989ffc9..52e51273` = 4
