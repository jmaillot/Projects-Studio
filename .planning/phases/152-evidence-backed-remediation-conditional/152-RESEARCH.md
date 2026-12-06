# Phase 152: Evidence-Backed Remediation (Conditional) - Research

**Researched:** 2026-12-06 · **Domain:** Evidence disposition and test-only validation · **Confidence:** HIGH for branch selection and verification design

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

<!-- Verbatim: 152-CONTEXT.md:16-29; DATA_W7j4Kq9m_START -->
### Collapse artifact
- **D-01:** A single `152-DISPOSITION.md` in the phase dir records the STO-02 collapse ("no adapter change required", citing 151-WAL-TRACE-FINDING.md + the JSONL run records) and the FLK-02 disposition (diagnosis complete, citing 150's D89-EVIDENCE.md + instrumentation commits) — one artifact the Phase 153 gate reads directly. Mirrors the 147-BACKUP-EVIDENCE.md pattern. — **Reversibility:** reversible

### D-89 formal close
- **D-02:** FLK-02 is formally closed as "diagnosed-and-retained": the diagnostic half is complete (instrumented pollDb in both copies, poll contract intact), the fix half is vacuous-by-evidence (no mechanism proven — all four hypotheses unresolved), and the red remains live with diagnostics attached, never masked. The disposition re-affirms the poll-contract grep counts (timeoutMs: 60000 = 3/0, setTimeout(tick, 40) = 1/2) still hold post-wave-A. — **Reversibility:** reversible

### Transient watch ledger
- **D-03:** The four wave-A transients are consolidated into a single watch-ledger section of 152-DISPOSITION.md — EADDRINUSE :35055 (groups-config-api), restore-overwrite :882 (restore_lock claimed_by), restore-overwrite :1003 (outbox claims), uploadTooLarge 413 — each with file:line, observed-once evidence, isolation-pass status, and a 153-gate routing rule (recurring → chase under the root-cause-not-mask protocol; silent through close-out → recorded as environment-class and closed). — **Reversibility:** reversible

### Vacuous criteria proof
- **D-04:** Each vacuous success criterion (1, 3, 4) gets an explicit N/A record in 152-DISPOSITION.md: criterion number, branch taken, the wave-A evidence that selected the branch (file:line), and what would have been required had the branch gone the other way. The collapse is auditable, not silent. — **Reversibility:** reversible

### Final harness sanity
- **D-05:** Phase 152 runs the standing gated WAL harness once (GSD_WAL_TRACE=1, a small fresh-reader control batch, e.g. 5 runs) confirming immediate committed-row visibility still holds on the current tree — strengthening the collapse against "the tree changed since 151" objections. Result recorded in 152-DISPOSITION.md as a post-wave-A data point alongside 151's 40-run record. — **Reversibility:** reversible
<!-- DATA_W7j4Kq9m_END -->

### the agent's Discretion
<!-- Verbatim: 152-CONTEXT.md:31-32; DATA_p3Q9gT2x_START -->
- REQUIREMENTS.md checkbox timing for STO-02/FLK-02 (during 152 vs at 153), exact control-batch size for D-05, disposition doc section order, traceability row wording.
<!-- DATA_p3Q9gT2x_END -->

### Deferred Ideas (OUT OF SCOPE)
<!-- Verbatim: 152-CONTEXT.md:70-72; DATA_s7X2kM4v_START -->
- REQUIREMENTS.md checkbox timing (STO-02/FLK-02) — agent discretion, leaning 152-with-traceability-update.
- Transient chasing — only on recurrence, at Phase 153 or later under the root-cause protocol.
<!-- DATA_s7X2kM4v_END -->
</user_constraints>

## Summary

Phase 152 is a **docs-only disposition with one bounded run of the existing WAL harness**, not a storage or flake repair. The Phase 151 verdict is `refuted` at application level: 20 primary sequential and 20 concurrency-2 faithful replays, zero reproductions. Phase 150 did not capture the named D-89 red, so no fixable mechanism or link to WAL was established; the red stays open with its diagnostics. [VERIFIED: `.planning/ROADMAP.md:162-171`; Phase 151 `151-WAL-TRACE-FINDING.md:3-13,78-102,108-124`; Phase 150 `D89-EVIDENCE.md:3-14,61-68` and `deferred-items.md:12-36`]

**Primary recommendation:** One plan, one wave. Run the five-record control outside the repository and verify poll counts; write the single disposition, then update planning traceability only after the evidence passes. No source, test, CI, dependency, schema, pin, or release-identity edits. Preserve the four transient records for Phase 153, and keep D-89 and the original 147 WAL observation separately named. [VERIFIED: `152-CONTEXT.md:9,16-32,51-54,69-72`; Phase 151 `deferred-items.md:7-13`]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|---|---|---|---|
| STO-02 disposition | Planning evidence | Storage and backend history API, observed only | Writer-side history evidence is collected before a new process reads SQLite; no adapter work on the refuted branch. [VERIFIED: `test/wal-visibility-trace.test.mjs:341-393`; Phase 151 `151-WAL-TRACE-FINDING.md:108-115`] |
| FLK-02 disposition | Test-observer diagnostics | Restore backend, observed only | The Boot B observer polls the triggered run's `snapshot_tag === 'pre_restore'`; both helpers retain terminal timeout diagnostics. [VERIFIED: `test/restore-instance.test.mjs:480-534,640-660`; `test/restore-routes.test.mjs:428-452`] |
| Close-out routing | Phase 152 evidence → Phase 153 integration | CI for exact-SHA verification | Phase 152 hands off evidence; Phase 153 owns integrated regressions, recurrence chase and publication. [VERIFIED: `152-CONTEXT.md:16-29`; `.planning/ROADMAP.md:175-184`] |

<phase_requirements>
## Phase Requirements

| ID | Applicable requirement | Research support |
|---|---|---|
| STO-02 | On STO-01 refutation, record `no adapter change required` with evidence. [VERIFIED: `.planning/REQUIREMENTS.md:19-22`] | Cite both Phase 151 JSONL artifacts and verdict; record the fresh-tree control and zero product diff. |
| FLK-02 (fix half) | If no mechanism is proven, retain the named D-89 red and escalate; never declare it fixed from green reruns. [VERIFIED: `.planning/REQUIREMENTS.md:14-17`] | Record `diagnosed-and-retained` [VERIFIED: `152-CONTEXT.md:19-20`], all four unresolved hypotheses, exact case/owner and commit links; recheck poll contract. |
</phase_requirements>

## Project Constraints (from AGENTS.md)

- Keep Phase 152 local; publication belongs to the Phase 153 human checkpoint. If a session pushes any update (including docs) to `main`, it **must** also push one new version tag before ending. Determine the next free tag from `git tag --list 'v*' --sort=-v:refname | head -1` (patch for fixes/docs/CI/minor tweaks, minor for features); never move/reuse tags. Annotate the exact pushed commit, sync package version before tagging, confirm successful `docker-publish` using `gh run list --repo jmaillot/Projects-Studio --limit 1`, and report failure without deleting or re-tagging by default. [VERIFIED: `AGENTS.md:3-39`; `.planning/ROADMAP.md:175-184`]
- If later included in the authorized release, sync `package.json`, both lockfile versions, first CHANGELOG version heading and the release-identity test pin together; current pin is `3.21.9`. No version change in Phase 152. [VERIFIED: `test/release-identity.test.mjs:27-54`; `152-CONTEXT.md:54,63`]
- Milestone constraints remain zero new runtime dependencies, zero DDL, zero pin moves, root-cause-not-mask (no retry, assertion weakening or timeout extension), and no D-89/WAL linkage without evidence. [VERIFIED: `.planning/REQUIREMENTS.md:3-5,31-38`]

## Standard Stack

| Existing tool | Version / evidence | Use |
|---|---|---|
| Node built-in `node:test` / `node:sqlite` | `node --version` → `v24.21.0`; in-memory `select sqlite_version()` → `3.53.4`; project engine `>=24` [VERIFIED: shell runtime probes; `package.json:20,27-29`; Phase 151 `151-WAL-TRACE-FINDING.md:15-25`] | Use the standing harness and Node to validate JSONL. No new dependencies or framework configuration. |
| Git / GNU grep | `git --version` → `2.53.0`; `grep --version` → `3.12` [VERIFIED: shell runtime probes] | Pin the tested SHA and phase diff; literal poll contract counts. |

No installations or package legitimacy audit are needed for this plan. [VERIFIED: `152-CONTEXT.md:51-54`]

## Architecture Patterns

**Evidence flow:** Phase 150 D-89 finding + Phase 151 WAL finding/JSONL → independent branch dispositions → five-run witness and poll-contract checks → `152-DISPOSITION.md` → Phase 153. Use provenance headers (tested SHA, date, exact command, exit status, result) and linked evidence as in Phase 147, without rewriting historical findings. [VERIFIED: `152-CONTEXT.md:16-29`; archived Phase 147 `147-BACKUP-EVIDENCE.md:1-6,24-34,91-109`]

### Branch and counterfactual table for the disposition

| ROADMAP criterion | Record in Phase 152 | What the unselected branch would have required |
|---|---|---|
| 1 | **N/A — no adapter correction.** Phase 151 `151-WAL-TRACE-FINDING.md:78-85,108-115` and both JSONLs. | Minimal proven adapter change preserving handle topology, adapter API and `sqliteOnly`; separate-process fresh reader without pre-read checkpoint or writer shutdown; PostgreSQL behavior verified without SQLite mechanics; scheduled/manual overlap, export/CLI snapshots and restore locks/revocation regression proof, plus WAL growth/checkpoint latency if checkpoint policy changed. |
| 2 | **Met — `no adapter change required`**, same Phase 151 sources plus Phase 152 control and empty non-planning diff. | — |
| 3 | **Correction/20× proof N/A; retention/escalation obligation met.** Phase 150 `D89-EVIDENCE.md:3-14,37-68` and `deferred-items.md:12-36`. Preserve the owner, named case and live bundle. | Smallest demonstrated fix at the proven seam and named 20/20 at retries=0. |
| 4 | **N/A — no correction shipped.** Cite both findings above and the actual phase diff. | Actual red against unfixed tree and green after for each shipped correction. The Phase 150 induced smoke is diagnostics evidence, not a natural red or a fix proof. |

[VERIFIED: `.planning/ROADMAP.md:167-171`; `152-CONTEXT.md:20-29`; Phase 150 `150-01-SUMMARY.md:59-78`; Phase 151 `151-WAL-TRACE-FINDING.md:108-124`]

### Evidence to cite, not re-create

- **151 record accounting:** `wal-trace-runs.jsonl:1-4` contains prior 1+3 harness-control records; `:5-24` is the 20-run primary block. `wal-trace-runs-concurrency2.jsonl:1-20` is the other 20. This session parsed both: **24+20 physical records, 40 declared fidelity attempts, 44/44 physically present `normal`**, all with writer count `1`, fresh count `1`, clean rollback count `0` and held `0 → 1`. Prefer the finding's artifact index lines 119-124 and summary over inconsistent references to `44+20` and `×64` in §§4/6/7; do not silently rewrite Phase 151. [VERIFIED: JSONL parsing/counts in this session; Phase 151 `151-WAL-TRACE-FINDING.md:3-9,58-69,88-102,119-124`; `151-02-SUMMARY.md:43-60`]
- **Interpretation:** H-A, a commit-boundary race in the original comparison, is best supported, **not a proven reconstruction**. Keep Phase 147's original 5/5 observation named as a distinct environmental watch, not an adapter defect confirmed by Phase 151 and not part of the four transient rows. The held read transaction's old snapshot is a separate normal control: SQLite documents fixed per-read end marks and a distinct checkpoint operation. [VERIFIED: Phase 151 `151-WAL-TRACE-FINDING.md:83-102,108-115`, `deferred-items.md:7-13`; archived Phase 147 `147-BACKUP-EVIDENCE.md:91-109`] [CITED: https://sqlite.org/wal.html §§2.1–2.2 and https://sqlite.org/isolation.html, via Context7 current docs]
- **D-89:** Original CI run `47521563470`, historical stack `test/restore-instance.test.mjs:456`; cite current case declaration `:617` and Boot B poll `:640-660` (historical line references drifted). Selector `89-05 DR route phrase matrix`; `timeoutMs: 60000` unchanged. Phase 150 ran one natural watch (32/32), ten isolated and three concurrency-2 rounds (32/32 each), with no timeout capture. Producer failed/delayed, observer error, wrong run/DB identity, and WAL invisibility are all `UNRESOLVED`; both copies were instrumented by `14561c3a` and `4a58ff6b`. Retain `D-89 pollDb timeout — evidence-instrumented, awaiting next occurrence` and route the next terminal bundle to `@jmaillot`/Phase 153 or later; do not merge with the WAL watch. [VERIFIED: archived Phase 147 `deferred-items.md:2-5`; current `test/restore-instance.test.mjs:617-660`; Phase 150 `D89-EVIDENCE.md:8-68`, `150-01-SUMMARY.md:48-57`, `150-02-SUMMARY.md:34-48`, `deferred-items.md:12-36`]

### Transient watch ledger inputs (not a fix queue)

| Source seam | Observed evidence | Isolation-pass status to record |
|---|---|---|
| `test/groups-config-api.test.mjs:195` | `EADDRINUSE 127.0.0.1:35055` once in the Phase 149 concurrency-2 full-suite run, `dead-mapping survival` case. [VERIFIED: test file:195-198; Phase 149 `deferred-items.md:5-9`] | File passed 8/8 isolated, exit 0. |
| `test/restore-overwrite.test.mjs:882` | `restore_lock.claimed_by` still set at `the lock released`, once just after a done overwrite in Phase 150's first full suite. [VERIFIED: test file:875-885; Phase 150 `deferred-items.md:43-51`] | Immediate isolated file passed 24/24; full-suite rerun green. |
| `test/restore-overwrite.test.mjs:1003` | `claims.length 0 !== 2`, one suite red **and one isolated red**; do not truncate to “only failed once.” [VERIFIED: test file:999-1008; Phase 151 `deferred-items.md:3-5`, `151-02-SUMMARY.md:73-77`] | Then 3/3 isolated and follow-up full suite green; not evidence of a fix. |
| `test/upload.test.mjs:36` (413/code assertions `:45-49`) | `uploadTooLarge 413: oversize upload rejected mid-stream` red once on main at `55e62896`; identical-byte `v3.21.9` tag CI passed. [VERIFIED: test file:36-49; Phase 151 `deferred-items.md:15-17`] | **Isolated result not recorded in the cited evidence**; tag CI pass is not isolation. Recover log only if readily available; otherwise record “not documented” and defer investigation to recurrence. |

Apply the same Phase 153 routing to each row: recurrence → preserve exact failure/provenance and chase via root-cause-not-mask; silent through close-out → record environment-class and close the *watch*, without claiming a mechanism was fixed. This rule does not close the named D-89 red or erase the distinct Phase 147 WAL observation. [VERIFIED: `152-CONTEXT.md:19-26,69-72`; Phase 151 `deferred-items.md:7-13`]

## Don't Hand-Roll

- Do not create a new tracer, regression test, poll helper, checkpoint experiment or runner wrapper in the repository. Reuse the env-gated harness as-is; a short out-of-tree result check is enough. [VERIFIED: `152-CONTEXT.md:28-29,51-54`; `test/wal-visibility-trace.test.mjs:83-93,444-494`]
- Do not convert conditional proof into unconditional work: no product change, no PostgreSQL runtime test claim, no additional D-89 stress/20× proof, no retries, no skips added, no fake fail-first, and no rewriting old docs to remove their original observations. [VERIFIED: `.planning/ROADMAP.md:164-184`; `.planning/REQUIREMENTS.md:5,17,22,31-38`; Phase 151 `151-WAL-TRACE-FINDING.md:104-115`]

## Common Pitfalls

1. **Contaminating historical evidence.** `GSD_WAL_TRACE_OUT` defaults to `.planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl` and the driver uses append; always use a fresh scratch path and check **exactly five** new records. Do not repeat Phase 151's bare gated verifying commands against their default path. The history remains pristine. [VERIFIED: `test/wal-visibility-trace.test.mjs:83-93,353-361,444-474`]
2. **Treating TAP success as visibility proof.** The harness deliberately stays green on a visibility miss (`assert.ok(true)`); `outcome: 'normal'` alone also does not guarantee a clean rollback control. Read the new rows, require writer confirmation + exact fresh count + rollback zero, and retain held/checkpoint fields separately. If the measurement disagrees or aborts, preserve logs/rows, stop the normal sign-off, and report/escalate; do not retry to get a green or improvise an adapter patch. [VERIFIED: `test/wal-visibility-trace.test.mjs:341-393,395-425,452-494`; `152-CONTEXT.md:9,28-29`]
3. **Comparing with the wrong SHA.** Start Phase 152 from the current combined tree, record phase-start and tested SHA, and check tracked/cached plus untracked paths against a planning-only allowlist. The trace source has a post-151 formatting commit `98bde3d1`; use the current-tree result, not a claim of identical harness bytes to the Phase 151 SHA. [VERIFIED: `git log --oneline 9529189f..HEAD -- test/wal-visibility-trace.test.mjs` and `git diff 9529189f HEAD -- test/wal-visibility-trace.test.mjs`; `152-CONTEXT.md:28-29`]
4. **Counting the expected zero as failure.** `grep -cF` prints `0` but returns status 1 for no matches; capture counts without aborting on that expected status, then assert the values. The second `setTimeout(tick, 40)` in restore-routes is `pollRestoreCurrent`, not a second tick in `pollDb`; this is a file-level grep contract. [VERIFIED: local grep count probe; `test/restore-instance.test.mjs:519-534,650-660`; `test/restore-routes.test.mjs:437-452,491-503`; Phase 150 `150-01-SUMMARY.md:37-44`]

## Code Examples

Run from repo root once at execution, after verifying the test/adapter tree is clean. Use the previously proven bounded alternate-output command shape from Phase 151 §10 (`GSD_WAL_TRACE=1`, `GSD_WAL_TRACE_RUNS`, `GSD_WAL_TRACE_OUT`, `node --test`) with `5` as the selected Phase 152 sample size. Explicit hold settings reproduce the Phase 151 normal control (`GSD_WAL_TRACE_HOLD_MS: 0`, `heldMode: 'tx'`). [VERIFIED: Phase 151 `151-WAL-TRACE-FINDING.md:128-139`; `test/wal-visibility-trace.test.mjs:83-93,224-230`; `152-CONTEXT.md:28-29`]

```bash
git rev-parse HEAD
date -u +%FT%TZ
scratch=$(mktemp -d /tmp/opencode/phase152-wal.XXXXXX) || exit 1
GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$scratch/runs.jsonl" \
  GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx \
  node --test test/wal-visibility-trace.test.mjs >"$scratch/tap.log" 2>&1
rc=$?
printf 'harness exit=%s; scratch=%s\n' "$rc" "$scratch"
cat "$scratch/tap.log"
```

Parse `runs.jsonl` with existing Node (`node:fs`, `JSON.parse`, `node:assert/strict`): require five parseable records, sequential `run` 1–5, every `writerApiConfirmedRow === true`, `writerApiConfirmedCount === 1`, `freshReaderSawCommittedRow === true`, `freshReader.count === 1`, `rollbackControlClean === true`, `rollbackControl.freshReaderCount === 0`, `freshReader.journal_mode === 'wal'`, and `outcome === 'normal'`. Record `heldReader.heldReRead === 0` and `afterTxEnd === 1` as a separate control and `postHocCheckpoint` as terminal diagnostics, not a prerequisite for visibility. Log harness exit code and row-check result, UTC timestamp/SHA, Node/SQLite/FS and five compact row summaries (plus optional scratch path or digest). A scratch path alone is not durable evidence; keep the compact results in the disposition, not a new tracked JSONL. No current-tree gated batch was run during research. [VERIFIED: Phase 151 `151-WAL-TRACE-FINDING.md:50-55,78-85,126`; JSONL `wal-trace-runs.jsonl:1`, `wal-trace-runs-concurrency2.jsonl:1`; `test/wal-visibility-trace.test.mjs:409-425,452-494`]

## Validation Architecture

| Gate | How to verify | Pass condition |
|---|---|---|
| STO-02 / criteria 1–2 | Evidence review of verdict + both original JSONLs; single gated invocation + read-only row checks above. | `no adapter change required`; historical counts kept separate from five post-wave-A rows; all five fresh reads see committed row before the harness checkpoint. |
| FLK-02 / criterion 3 | `grep -cF 'timeoutMs: 60000'` and `grep -cF 'setTimeout(tick, 40)'` over each of `test/restore-instance.test.mjs` and `test/restore-routes.test.mjs`; check named retain/escalation and links. | Counts (instance/routes) `3/0` and `1/2` (already observed in research); correction proof N/A, retention live with owner. |
| Criterion 4/zero diff | Compare both committed and working tree to phase-start SHA (`git diff --name-only "$BASE" --` plus `git status --short --untracked-files=all`), then enforce an explicit planning-doc allowlist and `git diff --check`. | No source, test, manifest, CI, or Phase 151 artifact changes. Document criterion 4 N/A. |
| D-03 / handoff | Review four ledger entries and same routing rule for each. | Accurate recurrence and isolation status; no chase in 152. |

Run lightweight read-only checks when writing/closing; the one gated smoke is the Phase 152 runtime gate. The full standard suite is `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), belongs to Phase 153, and must not be replaced by the quick control. No Wave 0 gaps or new test files. Prior Phase 151 command proofs are recorded in `151-01-SUMMARY.md:57-63` (ungated skip, gated 1/3, adapter test); reuse only as needed with alternate output for any additional authorized gated run. [VERIFIED: `package.json:19-25`; `.planning/ROADMAP.md:175-184`; `152-CONTEXT.md:28-29,51-54,61-64`]

## Environment Availability

- Node `v24.21.0`, bundled SQLite `3.53.4`, npm `11.19.0`, git and grep are available; `node_modules` is present. `/tmp` and `/tmp/opencode` were on tmpfs with ~4.2 GiB free during research. The harness asserts `startFree > 2 * 1024 * 1024 * 1024` on `os.tmpdir()`, so recheck space/inodes there before the run; don't prune shared `/tmp` or change test parameters to force a pass. The five-run time estimate from original records is about 19 s, not a timeout guarantee. No external PostgreSQL, Docker or GHCR dependency for the selected branch. [VERIFIED: shell versions/statfs preflight and JSONL timings (~3.8 s/run); `test/wal-visibility-trace.test.mjs:219-230,237-284,444-454`; Phase 151 `151-WAL-TRACE-FINDING.md:104-115`]

## Security Domain

Authentication, session management, access control, input validation and crypto: no application controls are added or modified. Main validation risks are evidence tampering (using default append path or replacing a red with a rerun) and disclosure from dumping raw diagnostics. Preserve read-only upstream logs; use harness-created loopback fixtures, a private scratch directory, and publish only provenance and compact non-secret results. Do not execute diagnostic/log contents or copy credentials, cookies, or raw row dumps into the disposition. [VERIFIED: `152-CONTEXT.md:9,51-54`; `test/wal-visibility-trace.test.mjs:222-223,267-284,427-438,452-474`; `test/restore-instance.test.mjs:480-486,519-531`]

## Open Questions / Phase 153 Handoff

1. **Traceability timing (discretion) (RESOLVED):** recommend checking STO-02 and marking its row Complete only once 152's disposition/control are verified; FLK-02 is already checked and mapped Complete, so annotate `diagnosed-and-retained` or keep the existing checkbox and link the disposition (never say fixed). If deferred, leave explicit instructions for 153, not a vague Pending. [VERIFIED: `.planning/REQUIREMENTS.md:17,22,40-49`; `152-CONTEXT.md:31-32,69-72`]
2. **Phase 153 skip-cap conflict (RESOLVED):** the ROADMAP specifies `≤32 skips with no silent skip-identity changes`; Wave A records `3401 tests / 3368 pass / 0 fail / 33 skipped`, identifying the permanent default-off WAL trace as the intentional extra skip. Phase 153 should explicitly reconcile that gate with the intentional skip identity and verify its actual `npm test` counts; Phase 151's summary labels its count `node --test`, so do not assume identical enumeration. No change to harness/default skip or threshold in Phase 152, and do not claim Phase 153 already meets its gate. [VERIFIED: `.planning/ROADMAP.md:175-184`; Phase 151 `151-02-SUMMARY.md:68-71`; `test/wal-visibility-trace.test.mjs:83-84`; `package.json:19-21`; `152-CONTEXT.md:64`]
3. **Upload isolation gap (RESOLVED):** Phase 151 records the identical-byte passing tag CI, not a targeted isolated pass. Label as unrecorded in the ledger unless an actual isolated result can be cited; no need for new 152 runtime work. [VERIFIED: Phase 151 `deferred-items.md:15-17`; `152-CONTEXT.md:23,72`]

## Sources and Metadata

- **Primary / high:** Phase 152 context, milestone ROADMAP/REQUIREMENTS/STATE, Phase 150/151 evidence and artifacts cited inline; current test sources, protocol counters, tool versions, and artifact census inspected in this session. `.planning/STATE.md:86-96` preserves the earlier 147 narrative and later Phase 151 refutation; cite the latter for the current branch, not the historic wording alone.
- **Official docs / medium:** [SQLite WAL](https://www.sqlite.org/wal.html) and [SQLite Isolation](https://www.sqlite.org/isolation.html), retrieved via Context7 `/websites/sqlite_docs` (current docs returned, not indexed by `3.53.4`); repository traces corroborate the observed behavior. No need to rely on `data_version` to decide the branch.
- **Assumptions log:** no training-only claim is required to plan; original H-A reconstruction is limited as stated, the upload isolation result is unknown, and the D-05 result is pending execution. Recheck if the execution tree, runtime or evidence changes.
