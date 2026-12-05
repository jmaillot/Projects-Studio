# Phase 147: CI Stabilization & Green-Baseline Close-out — Research

**Researched:** 2026-12-05 · **Domain:** Node integration flake triage and CI evidence · **Anchor:** `663c742dedb90f986dd8459abf928413728edbad` · **Confidence:** HIGH on code paths and observed signatures; LOW on as-yet untraced root causes.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### PATCH ladder root-cause protocol
- **D-01:** Evidence form is a throwaway trace with kept evidence: temporary instrumentation (log throttle keys/clocks during a failing ×N loop) is added to reproduce the flake, captured into the phase artifact as the root-cause evidence, then removed once the fix lands. No permanent diagnostic hook, no code residue. — **Reversibility:** reversible — instrumentation is temporary and removed; only the artifact evidence persists.
- **D-02:** Fix surface: test-only fix preferred (bounded waits, deterministic sequencing, per-test throttle-key isolation). A minimal `server.js` throttle fix is permitted ONLY if the trace proves a genuine throttle defect (e.g. state leaking across test-server boots) — and then with the throttle byte-pins checked and the evidence recorded in the artifact. — **Reversibility:** reversible — a test-only fix touches one file; a proven server fix is minimal and pin-checked.

#### Lint gate discharge
- **D-03 (scout finding, verified in this session):** Both gates are ALREADY green on current HEAD — `npm run lint` exits 0 and `npx prettier --check .` is clean. The 4 accepted eslint errors (`oidc.js:175/:177`, `test/oidc-docs.test.mjs:219/:225`) are stale records; the phase shrinks to evidence capture + annotation. No code fix is expected.
- **D-04:** Evidence depth: current-state only — record the green lint+prettier output (with eslint/prettier versions and HEAD sha) in the phase artifact; no git archaeology on when the errors vanished.
- **D-05:** Annotation form: annotate-not-rewrite — the original records in PROJECT.md and MILESTONES.md stay in place; append a dated note: "discharged — gates verified green on HEAD `<sha>`, lint+prettier exit 0, evidence in 147 phase artifact". Same convention as Phases 145/146.

#### Close-out run shape
- **D-06:** The final undisturbed full-suite run happens locally on the final code state, with the evidence output captured in the phase artifact; CI green (including docker smoke) on the final commit is the independent proof. Matches how Phases 145/146 verified. — **Reversibility:** reversible — the run is repeatable; only evidence persists.
- **D-07:** Baseline handling: sync to observed — if the close-out run's actual triple differs from 3368/0/32 (Phase 146 verifier flagged drift), update the ROADMAP §Constraints triple and the PROJECT.md baseline record to the observed numbers with the run as evidence. Counts may only improve (more tests, fewer fails/skips), never regress.

#### Other documented flakes — backup-scheduler
- **D-08:** Scope decision (owner ruling in discussion): backup-scheduler.test.mjs:171 IS fixed in this phase, despite the earlier owner deferral — the Phase 146 verifier re-confirmed it flaky under concurrency 2, and criterion 2 demands an undisturbed close-out run. Same v3.12/v3.13 protocol as the PATCH ladder: throwaway trace root-cause, then bounded waits / deterministic sequencing. The prime suspect to check first is the v3.13 overlap-fix regression.
- **D-09:** Isolated proof bar: ×20 isolated proof for BOTH stabilized tests (PATCH ladder AND backup-scheduler) — the full protocol bar for both, per the owner's "same rigor" ruling. Criterion text names only the ladder; this decision raises the bar for the scheduler to match.
- **D-10 (scope note):** tfa-multi-factor T2 stays owner-deferred and out of scope. If it fires during any phase run it is NOT silently fixed — note it in the artifact as carried debt.

### the agent's Discretion
- Exact instrumentation mechanics of the throwaway traces (what to log, where, how the ×N loop is driven) for both flakes.
- The concrete stabilization mechanics per test (bounded waits vs deterministic sequencing vs key isolation) — the trace decides.
- Where exactly in the phase artifact each evidence block lives (root-cause trace, ×20 runs, lint/prettier output, close-out run output, CI run link).
- Exact wording of the discharge annotations and the synced baseline record.

### Deferred Ideas (OUT OF SCOPE)
- Full config-drift audit of eslint rule history since v3.18 (proving no rule was weakened) — offered and declined as over-engineering for a discharge annotation; revisit only if a future lint regression appears.
- Git archaeology to find the commit that discharged the 4 eslint errors — declined; current-state evidence suffices.
- tfa-multi-factor T2 flake — owner-deferred in ROADMAP §Constraints; remains carried debt (D-10).
</user_constraints>

## Summary

The historic PATCH failure is **signup `409 !== 201` at line 431**, before the final PATCH request, not `429` from the PATCH limiter. This materially changes investigation order: trace boot ownership and duplicate-account provenance first, with the requested key/clock trace as a control. An ephemeral port is probed and released before the test server binds, and readiness accepts any successful config response on that port. This is a strong alternate hypothesis, not yet a failing live trace. [VERIFIED: GitHub Actions run 47284043410, build failure log; `test/group-mappings-api.test.mjs:416-452`; `test/helpers/server.mjs:32-86`]

Phase 146 observed backup `rows.length` **`0 !== 1`** in 2/3 full runs and passed the file 3/3 in isolation. The Phase 119 throw recorder is still in the source. A finishing export between the probe and the sweep is a separate race and does not by itself explain zero rows: trace which pass selected the task, what `runExport` returned or threw, and whether persistence succeeded. [VERIFIED: `146-02-SUMMARY.md:73-91`; `server.js:4521-4636`; `test/backup-scheduler.test.mjs:171-227`]

**Primary recommendation:** Plan two evidence-first stabilization tasks, then a shared final gate. Give each task a finite reproduction budget and a stop/report checkpoint if it cannot demonstrate the failing mechanism; don't infer causation from 20 green runs. D-08 supersedes older deferral text; keep global TMPDIR CI wiring out of scope and preserve T2 deferral. [VERIFIED: `147-CONTEXT.md:16-32`; `.planning/REQUIREMENTS.md:26-40`]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
| --- | --- | --- | --- |
| Boot readiness, scenario sequencing, red/green proof | Test harness | App child process | Harness owns fixture identity, readiness and cleanup. [VERIFIED: `test/helpers/server.mjs:32-102`] |
| PATCH guard and limiter | API/backend | Session DB | App owns order and budget; tests assert the contract, not change it. [VERIFIED: `server.js:6823-6844,6952-6964,10097-10105`] |
| Backup overlap and history | API/backend and export worker | SQLite plus archive filesystem | Scheduler selects due rows; export owns the active claim; history records the result. [VERIFIED: `server.js:4521-4636`; `export/backup.js:765-805`] |
| Gates and release evidence | Local runner / GitHub Actions | Planning records | Measure on final code locally, independently verify CI/Docker by SHA. [VERIFIED: `147-CONTEXT.md:20-32`; `.github/workflows/ci.yml:12-26,48-130`] |

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
| --- | --- | --- |
| CI-01 | The group-mappings PATCH ladder test is root-caused and stabilized via the v3.12/v3.13 protocol (bounded waits, deterministic sequencing, ×20 isolated proof) without masking the race | Use historical failing rung and live trace; preserve ladder and sibling budget. D-08/D-09 add equivalent scheduler proof; SC2/SC4 add suite and CI gates. [VERIFIED: `.planning/REQUIREMENTS.md:18-20`; `147-CONTEXT.md:16-32`; `.planning/ROADMAP.md:102-114`] |
| HYG-01 | Lint/format gates are verified green on current main, with evidence captured and stale "accepted eslint errors" records in PROJECT.md/MILESTONES.md annotated as discharged | Re-run both gates and annotate originals; no rule/history audit. [VERIFIED: `.planning/REQUIREMENTS.md:22-24`; `147-CONTEXT.md:20-27`] |
</phase_requirements>

## Project Constraints (from AGENTS.md)

- A session pushing any fix/update to `main` must publish one new annotated `v*` tag on the pushed commit. Recheck latest version (`git tag --list 'v*' --sort=-v:refname | head -1`); patch for fixes/docs/CI, minor for features/new functionality; never move/reuse tags. Sync manifest version before tagging; confirm `docker-publish` success via GitHub Actions; report failure without retagging/deleting unless asked. [VERIFIED: `AGENTS.md:3-39`]
- If this execution includes the required main push, coordinate release bookkeeping up front: local latest tag was `v3.21.4` (candidate patch `v3.21.5`, recheck before shipping). The release identity gate compares the manifest's exact version (`'3.21.4'` now), both lockfile versions, and first changelog heading; sync all surfaces atomically without changing dependencies or weakening the gate. CI run `47409927314` actually failed on lock root `3.21.3` versus manifest `3.21.4`. [VERIFIED: local tag listing; `test/release-identity.test.mjs:29-55`; GitHub Actions run 47409927314, build log]
- Milestone: zero runtime dependencies, zero DDL and net-zero standing pins. Don't change production gate expectations, skip inventory or test discovery to reach a count. [VERIFIED: `.planning/ROADMAP.md:65-69`; `.planning/STATE.md:38-43`]

## Standard Stack

| Tool | Use |
| --- | --- |
| Node v24.21.0, npm 11.19.0 (observed locally) | Built-in `node:test`, explicit file concurrency and timeout. `npm test` already expands to `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. [VERIFIED: local version probes; `package.json:19-29`] |
| Existing spawned-server harness and `node:sqlite` | Exercise real local HTTP endpoints and use fixture DB assertions with cleanup. [VERIFIED: `test/helpers/server.mjs:9-10,48-102,105-183`] |
| ESLint 10.15.0 / Prettier 3.10.1 | Existing installed gates; no install or version upgrade planned. [VERIFIED: local binary `--version` outputs; `package.json:19-25,30-37`] |
| GitHub Actions and Docker | Independent CI verification, not a new workflow. [VERIFIED: `.github/workflows/ci.yml:12-130`] |

## Architecture Patterns

### Evidence flow

```text
Node file worker → spawn fixture server → verify owned child readiness
  → PATCH ladder: origin → session → throttle → operator check
  → Backup: manual active claim + due sweep → refused or started → history DB
  → capture red → select fix → remove traces → isolated proof ×20 each
  → final local npm test / lint / format + independent CI / Docker
```

[VERIFIED: `test/helpers/server.mjs:48-102`; `server.js:4521-4636,10097-10105`; `147-CONTEXT.md:16-32`; `.github/workflows/ci.yml:12-26,73-121`]

### PATCH: distinguish signup from the final guard, prove child ownership

1. **Clock and state verified from source.** `const attempts = new Map()` is module-scoped in a process, not persisted or shared across spawned `server.js` processes. `const now = () => Date.now()` is epoch wall clock, not a monotonic clock or injected test clock. The limiter initializes `n: 1` and resets only for `t > row.reset`; denies when `row.n > max`. PATCH key is `` `group-mapping-edit|${operator.id}` `` with `5, 15 * 60 * 1000`. No-user `401` and foreign-origin `403` exit before it, and the first authenticated non-admin attempt reaches it before `operatorOnly`. Sibling uses another child and another signup (`'plain2@test.local'` versus `'plain@test.local'`); user IDs come from `crypto.randomUUID()`. A wall-clock jump cannot create prior attempts in an empty Map; mere worker load and differing test emails are not an explanation for shared throttle state. [VERIFIED: `server.js:1263-1266,6605-6624,6823-6844,6952-6964,10097-10105`; `test/helpers/server.mjs:48-68`; `test/group-mappings-api.test.mjs:416-452`]
2. **Known red is upstream of that limiter.** [Run 47284043410](https://github.com/jmaillot/Projects-Studio/actions/runs/47284043410), SHA `700d5e211b7339062721dd56713ee8a2c27d57dd`: `409 !== 201` at `test/group-mappings-api.test.mjs:431:12`. The signup limiter would produce `429`/`tooManyAttempts`; the duplicate-account branches of `createUser` return `409`/`accountExists`, but CI did not record the body. Other tests use the same `'plain@test.local'`, including nearby GET/DELETE fixtures and a separate file; fresh directories make that safe only if requests hit the owned child. A separate [run 47410020295](https://github.com/jmaillot/Projects-Studio/actions/runs/47410020295) failed with `no such table: workspaces` immediately after `startServer` in `groups-sso.test.mjs:216-218`, consistent with (not proof of) wrong-child readiness. Do not fix that separate test in this phase. [VERIFIED: both Actions build logs; `server.js:6605-6624,12785-12828`; `test/group-mappings-api.test.mjs:84-91,206-219,416-434`; `test/groups-sso.test.mjs:207-229`]
3. **Trace both sides of the harness and app:** capture expected PID, fixture/DB identifier and probed port, observed listening PID/port, readiness response owner, child exit/error (e.g. `EADDRINUSE`), a pre-signup query against the intended DB, actual signup status/body code, server-side duplicate branch, per-rung response status/code, and server throttle key, `Date.now()`, monotonic elapsed, and bucket before/after (PATCH plus signup; login status if collection implicates it). Compare isolated rounds plus realistic concurrent test files/full load with untouched assertions. If needed, a disposable controlled fixture synchronization may prove a boot-ownership hypothesis, but distinguish a genuine original failure from an induced control. Preserve a sanitized red timeline before removing diagnostics. [VERIFIED starting points: `test/helpers/server.mjs:32-102,147-170`; `server.js:6605-6624,6952-6964,12785-12828,15460-15462`]
4. **Conditional patch:** If traced as wrong-child readiness, fix the test boot boundary, not just the email. Require readiness from the actual spawned child, ideally let the child hold a kernel-assigned port continuously and report it via a test-only harness mechanism (bounded startup and cleanup; no persistent production diagnostics). Validate the narrowest fix; if the verified defect requires a shared test-helper change rather than the single-file preference, call out scope and prove sibling consumers/boot-failure paths. Existing `PORT: '0'` boot fixture alone is not an implementation: listen log currently interpolates configured `PORT`, not the bound socket's actual port. If the trace finds only a fixture/key collision on the correct child, isolate the fixture at source; if it proves a genuine throttle defect only then permit D-02's minimal production edit, review guard bytes/order and run behavioral pins. Keep signup, login/cookie, all rung assertions, and sibling 5× `403`/sixth `429` unchanged in strength. [VERIFIED: `test/creation-gate.test.mjs:22-59`; `server.js:15460-15462`; `test/group-mappings-api.test.mjs:416-452`; `147-CONTEXT.md:16-18`]

### Backup: distinguish timer claim, throw/persistence failure, and actual overlap

- **Check the suspected regression:** current sweep recomputes `next_run_at` first, then records `skipped_overlap` for restore or `backupRunInProgress`. Phase 119's task-scoped `running` SELECT → UPDATE else INSERT `failed` still exists, with independent DB/notify catches. The internal pass returns `due.length` as `fired`, not history row count. Also check returned unsuccessful results, not just thrown errors. The v3.13 verification's so-called isolated D-06 ×20 command actually matches **restore** overlap (`a sweep fire while a restore lock is held`), a different test; do not copy it. [VERIFIED: `server.js:4521-4636,7113-7125`; `119-VERIFICATION.md:54-72`; `test/backup-scheduler.test.mjs:171-172,457-484`]
- **Trace before changing order:** correlate PID, manual run ID, task ID, wall/monotonic times, active and terminal stage transitions, test task creation/DB-write result and due value, sweep source (`boot`, interval, explicit route), selected IDs, cache advance, run claim/return/throw, history writer and fallback outcomes (including underlying DB/FS codes), and final history/archives. Log current status/body too. The fixture currently creates and backdates the task _after_ observing an active stage, so the active observation is not a barrier. The server also starts a real `60_000` ms interval at boot. A competing pass can advance the task before the explicit pass and persist history only afterward; a completed manual run can allow a second export; a failing write or unexpected return can explain lost history. Decide with `fired` and trace, not the assertion number alone. [VERIFIED: `test/backup-scheduler.test.mjs:171-227`; `server.js:4521-4636,7113-7125,11359-11423,15426-15440`; `export/backup.js:765-798`]
- **If trace points to scheduling:** create the task before starting the manual export. Use the existing injected pass clock with a deadline far enough in the future: write a due instant earlier than the injected time but later than wall time throughout the bounded case. Then the real tick cannot steal the intended window; assert explicit `fired === 1`, not just HTTP `200`. Do not replace a real active manual export with the restore lock or fabricate a history row. If the trace shows a vanished active window, require a test-owned hold/release barrier, not larger random data or an increased poll timeout. One product-unchanged option to prototype: hold a real manual upload at a test-local S3 sink (bind loopback port 0; fixture-only credentials; scheduled task not opted in). `uploading` is an exposed active stage; the manual exporter remains claimed while the sink awaits release. Assert the stage, fire once while held, release in `finally`, then verify the same manual run finishes and there is no second export. Preserve one row, existing `skipped_overlap`/`failed`+error contract at minimum, scheduled trigger, manual `done`, and cache advancement; where a held claim deterministically forces ordinary refusal, pin `skipped_overlap` strictly rather than widening. Verify barrier cleanup and timeout behavior. [VERIFIED starting points: `server.js:4399-4426,7113-7125,11359-11423`; `export/backup.js:947-980`; `test/backup-s3-upload.test.mjs:19-49`; `test/backup-scheduler.test.mjs:207-223`]
- **If trace shows real persistence regression:** retain red reproduction and scope the minimal correction to the proven cause; don't silently soften `rows.length === 1` or allow `succeeded`. Escalate unexpected product scope. Past v3.12 proved a wait-independent zero-row path; v3.13 fixed that historical throw path and retained the one-row invariant, not proof that today's signature has the same cause. [VERIFIED: `118-VERIFICATION.md:51-71`; `119-VERIFICATION.md:31-38,65-72`]

### Evidence and closing sequence

Use a phase evidence artifact (e.g. `147-EVIDENCE.md` linked from SUMMARY and VERIFICATION): red traces with exact command, date, SHA and failure/cause for each; patch rationale and trace removal diff; ×20 outputs and test identity; gates with versions, SHA, exit and output; final full footer and run/CI links with job conclusions. Phase 145 kept disposable captures off repo and anchored proof to a SHA; Phase 146 records summaries and deviations even when the named flake failed. [VERIFIED: `145-01-SUMMARY.md:53-76,88-104`; `146-02-SUMMARY.md:73-91`; `146-VERIFICATION.md:73-89`]

Recheck final non-planning tree is clean and capture tested SHA. Run `npm run lint` and `npx prettier --check .` (capture real exit codes; do not truncate live output with `head`). Add dated discharge notes after ledger text at `.planning/PROJECT.md:23` and `.planning/MILESTONES.md:46`; sync the live baseline lines `.planning/ROADMAP.md:69` and `.planning/PROJECT.md:25` to measured improve-only triple, retaining dated old context rather than changing historical milestones. `3370/0/32` is a Phase 146 observation, not a value to assume. Confirm formatting after adding evidence/docs. [VERIFIED: `147-CONTEXT.md:20-27`; `.planning/PROJECT.md:19-25`; `.planning/MILESTONES.md:39-48`; `.planning/ROADMAP.md:65-69`; `146-02-SUMMARY.md:87-91`]

Don't make evidence self-referential: identify the final **code** SHA tested locally, document that later evidence-only commits do not change the tested code, and record CI for the final pushed candidate SHA. Coordinate any post-run evidence commit as part of the release handoff; if another push or any code/version/config change occurs, verify the actual new candidate appropriately. Check the workflow named `CI`, not just a green latest run of any workflow; inspect `build` (lint/format/build/npm test), `e2e`, `wiki-fence`, and `docker-build` (image, `/api/health`, served French catalogue smoke), and `docker-publish` on the matched tag. `gh run list` showed a green push and a red CI run at the same SHA `3d541368…`; job-level proof matters. Do not mark closed on missing/running CI or local Docker only. [VERIFIED: `.github/workflows/ci.yml:12-130`; live `gh run list`; `147-CONTEXT.md:25-27`]

## Don't Hand-Roll

| Avoid | Use instead |
| --- | --- |
| Custom runner, retry-on-failure loop, broad global time mocking | Native `node --test` name filtering for proofs, plain repo `npm test` for final gate; observe clocks without changing production time. [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html] |
| Polling a side-effectful action, timing by bigger blob or sleeps | Condition wait with a finite deadline and an explicit test-owned hold; drive existing authenticated HTTP and existing test-token pass seam. [VERIFIED: `test/backup-scheduler.test.mjs:50-74,171-205`; `server.js:7113-7125`] |
| System temp purge or blanket tmpfs migration | Clean only owned fixtures; preflight actual capacity/inodes/quota. [VERIFIED: `test/helpers/server.mjs:48-51,82-101`; `.planning/STATE.md:79-85`; `.planning/REQUIREMENTS.md:36-40`] |

## Common Pitfalls

- **npm flag placement:** options appended via `npm test -- ...` come after `test/*.test.mjs`. A local probe appended a deliberately nonmatching name filter, yet ordinary tests ran. Use plain `npm test` for full concurrency=2; put flags **before** explicit file paths for targeted runs. Node defaults to process isolation per test file; each file worker may in turn spawn app children, so CPU/I/O contention or port misattribution is plausible without shared JS throttle state. [VERIFIED: local argv/filter probe; `package.json:19-20`; `test/helpers/server.mjs:64-68`; CITED: https://nodejs.org/docs/latest-v24.x/api/cli.html]
- **Proof integrity:** an exit code alone isn't a positive match. Require the named test and `tests 1 / pass 1 / fail 0 / skipped 0` per iteration (also no cancelled/todo). Keep failing iterations and treat any red as a failed series; don't rerun one iteration into a pass. Don't run series or other load concurrently with the undisturbed full gate. If T2 fires, capture it as deferred debt and the run as red, not a waiver; if other out-of-scope failures recur, report/block rather than silently fix or discard them. [VERIFIED: local name-filter smoke; `147-CONTEXT.md:25-32`; `.planning/ROADMAP.md:107-111`]
- **Temp paths and bounds:** `os.tmpdir()` resolves to `/tmp` here, the helper creates `projects-test-` under it, `DB_PATH` is the fixture DB unless Postgres is explicitly selected, and backups stage in `backupStagingDir: path.join(backupsDir, BACKUP_STAGING_NAME)` where `BACKUP_STAGING_NAME = '.backup-staging'`. `BACKUPS_DIR` can override the root; verify inherited environment without printing values. If an environment lever becomes relevant, measure `df -h`, `df -i`, applicable user/container quotas and fixture peak on the actual CI executor, not just this host. A 48 MiB incompressible blob can occupy original, staged and archive bytes during export; this is not an argument for a global `/dev/shm` switch. [VERIFIED: local environment probe; `test/helpers/server.mjs:48-63`; `export/backup.js:80-100,579-583,879-900`; `test/backup-scheduler.test.mjs:175-177`; `.planning/REQUIREMENTS.md:36-40`]

## Environment Availability

| Dependency | Observed | Planning consequence |
| --- | --- | --- |
| Node / npm / installed lint binaries | v24.21.0 / 11.19.0 / ESLint 10.15.0 / Prettier 3.10.1 | Existing toolchain usable. [VERIFIED: local version commands] |
| `gh` / Docker | `gh` 2.104.0 successfully read workflow/logs; Docker daemon 29.9.3 responded | Use remote final-run evidence; local Docker optional supplemental proof only. Final push authorization is a handoff if needed. [VERIFIED: local `gh run list`, `gh run view --log-failed`, `docker info`] |
| Temp capacity | Local `/tmp` 4.0 GiB free, 908064 free inodes; `/dev/shm` 2.8 GiB free, 1946673 free inodes | Snapshot only, no hosted-runner or quota inference. [VERIFIED: `df -h /tmp /dev/shm`; `df -i /tmp /dev/shm`] |

## Validation Architecture

### Test framework

Native `node:test` on Node 24, configured by `package.json` scripts. Verified targeted commands below each ran exactly one test in research: PATCH 1/1 (~0.69 s), scheduler 1/1 (~3.74 s). This was a selector smoke, not D-09 proof; there was no final suite/CI claim in research. [VERIFIED: local command output; `package.json:19-29`]

### Phase requirements → test map

| Req / criterion | Behavior | Type and command | Existing surface |
| --- | --- | --- | --- |
| CI-01 / D-01/02/09 | Root-cause red and isolated stabilized ladder | `node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs` (20 fresh invocations after trace removal) | Yes, case at 416 |
| CI-01 / sibling control | 5 refusals then sixth throttled | `node --test --test-name-pattern='^PATCH throttle-before-gate:' test/group-mappings-api.test.mjs` | Yes, case at 440 |
| CI-01 / D-08/09 | Root-cause red and isolated stabilized manual overlap | `node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs` (20 fresh invocations after trace removal) | Yes, case at 171, not restore at 459 |
| CI-01 / SC2 | Full inclusive suite with no flake triggered | `npm test` once undisturbed on final code; ≥3368 tests, 0 fail, ≤32 skips with no hidden skip/reclassification, 0 cancelled/todo. Capture footer and npm exit. | Yes |
| HYG-01 / SC3 | Current baseline gates + dated debt notes | `npm run lint`; `npx prettier --check .`; review `git diff` of PROJECT/MILESTONES for preserved historical text | Yes; document review is not a runtime test |
| CI-01/HYG-01 / SC4 | Final commit CI and docker smoke | `gh run list --repo jmaillot/Projects-Studio --workflow ci.yml --commit "$final_sha"`; inspect identified run/jobs and matched tag publish | Yes; external CI evidence required |

Selectors and expected contracts: [VERIFIED: `test/group-mappings-api.test.mjs:416-452`; `test/backup-scheduler.test.mjs:171-227,459-484`; `package.json:19-25`; `.github/workflows/ci.yml:12-130`; `147-CONTEXT.md:16-32`].

**Sampling:** Per test-fix commit run the targeted case + its sibling/file and review assertions. After both fixes and diagnostics removed, run each ×20 serially and record all 40 outcomes plus a joint two-file sanity check at concurrency=2. Run full suite on the merged final candidate once undisturbed; then attach remote CI evidence. Existing test infrastructure covers all requirements; Wave 0 is throwaway instrumentation and establishing two red traces, not installing a runner or adding a new permanent test suite. If a shared harness fix is needed, include an appropriate deterministic regression and verify scope. [VERIFIED: `147-CONTEXT.md:16-32`; test map above]

## Code Examples

Use the existing test cases as the proof targets, not alternate scenarios. This is the locally verified invocation shape; each case's exact selector prefix is quoted in the test map. [VERIFIED: `test/group-mappings-api.test.mjs:416-416`; `test/backup-scheduler.test.mjs:171-171`; local selector smoke; [Node v24 filtering](https://nodejs.org/docs/latest-v24.x/api/test.html#filtering-tests-by-name)]

```bash
node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs
node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs
```

## Security Domain

Relevant controls: authentication/session management and access control (real session and operator check, foreign-origin refusal before throttling, fixed PATCH budget), input validation (keyed refusal/error shape and existing backup token gate); crypto changes do not apply. To avert identity mix-ups and misleading proof, confirm child readiness ownership and preserve assertions. To avert disclosure, capture only fixture PID/key or anonymized IDs, counts, times and status; omit cookies, tokens and secrets, restrict any test sink/diagnostics to loopback, and remove diagnostics before gate runs. [VERIFIED: `server.js:6758-6763,6823-6849,7113-7125,10097-10105`; `147-CONTEXT.md:16-18`]

## Assumptions Log / Open Questions

| Hypothesis | Decision before code |
| --- | --- |
| [ASSUMED] PATCH `409` came from a wrong-server bind/readiness race. | Confirm with expected vs actual child PID and actual signup code/DB in a failing run; otherwise branch on the observed source. Clock/leaked state hypothesis is unsupported for the known red. |
| [ASSUMED] Scheduler zero rows comes from a competing pass or failed history persistence; stage race may be another signature. | Trace pass provenance, explicit `fired`, run return/throw and actual history writes. Prototype controllable hold only if it fits the traced mechanism, and verify failure before/fix after without assertion relaxation. |
| [ASSUMED] A narrow test-only readiness correction/hold is sufficient. | Keep a checkpoint for a shared harness change or product change; no production hook for expediency. |

## Sources and Metadata

- Primary: cited checked-out source, Phase 145/146 and archived Phase 118/119 artifacts, local selector/version/capacity probes and immutable GitHub Actions run logs linked above.
- Official Node v24 [test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) and [CLI](https://nodejs.org/docs/latest-v24.x/api/cli.html) via Context7 `/websites/nodejs_latest-v24_x_api`; confirms filtering and process isolation, cross-checked locally. No external package installation needed for phase research or implementation.
- Valid for the cited checkout as of 2026-12-05. Recheck git/version/capacity/CI facts at execution; exact failure mechanisms require fresh trace evidence.
