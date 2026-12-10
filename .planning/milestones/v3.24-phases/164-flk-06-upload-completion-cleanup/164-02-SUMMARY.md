---
phase: 164-flk-06-upload-completion-cleanup
plan: 02
subsystem: testing
tags: [flk-06, upload, fail-first, signature-match, model-shapes, jsonl-evidence, diagnosis-budget]

requires:
  - phase: 164-flk-06-upload-completion-cleanup
    provides: chronology rig (upload-preload/capture-upload/driver/pins), append-only ledger, predeclared 29/30 budget (plan 164-01)
provides:
  - provenance-only signature-match row joining the 157 archive by path + stage identity + effective limit (zero slots)
  - natural shapes at HEAD: minimal-drain 7 (reject-time + client-read readings separate), named-case honest negative ×3, abandoned-client settlement ×3 with /api/health liveness
  - fresh client-read red at HEAD under the injected-latency model shape (5/5) and writer-open permanent-survivor class (3/3, artifact absent at reject, present at client read)
  - server-observed artifactAtReject reading stamped at the writeHead(413) seam (preload readdir, digests only)
  - audit capture bars: shape/boundaries/identity/coordinates/slot-consumed/declaration/budget/model-label/red-at/class
affects: [164-03-ci-chronology, 164-04-ordered-cleanup-fix, 164-06-proof-slots]

tech-stack:
  added: []
  patterns: [deferred-syscall fs latency injection (env-gated model), paced two-chunk request body, reject-seam readdir reading, shape-cap rows enforced from ledger]

key-files:
  created: []
  modified:
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/capture-attempts.jsonl

key-decisions:
  - "model injection defers the ENTIRE fs call (syscall included), not just the callback — a callback-only delay deletes/re-creates nothing and mis-models the class (observed live, fixed)"
  - "paced two-chunk body (64 KiB pre-cap + 30 ms gap) — a single 2 MiB chunk never writes pre-cap bytes, so pending-cleanup was unobservable before it"
  - "abort rows carry identityCensored basis: no keyed 413 reaches the seam on the abandoned-client path — boundary stamps right-censored, never invented"
  - "shape-cap counts attempts with valid classified readings; rig-failure launches consumed their slot honestly but are not shape attempts (stated, not silent)"
  - "audit capture field bars scope to campaign rows (explicit shape field); the 164-01 legacy slot-1 row stays under its own audit trace/budget bars (append-only)"

requirements-completed: []

metrics:
  duration: ~85 min
  completed: 2026-12-08
  status: complete
  plan_head_before: 6dc92053
  plan_head_after: 1b228683
actuals:
  tokens: 62000
  tasks: 3
  commits: 3
---

# Phase 164 Plan 02: FLK-06 Fail-First Capture Campaign Summary

**Signature matched offline (provenance-only, zero slots), natural shapes captured at HEAD on unchanged bytes (named-case honest negative), and a fresh client-read red captured under a clearly labelled CI-runner model shape — 21 sealed launches, slots 2–22 of 30, zero product bytes touched.**

## Performance

- **Duration:** ~85 min (incl. 2 rig bring-up iterations on the model shapes)
- **Completed:** 2026-12-08T15:45Z (approx)
- **Tasks:** 3/3
- **Files modified:** 3 (driver, preload, evidence ledger — zero product files)

## Accomplishments
- **Task 1** — `driver.mjs match historical`: offline parse of the cited 157 archive; refuses when expected signature coordinates are absent. One `signature-match` row: assertion site `test/upload.test.mjs:53:12`, uuid-shaped leftover (hashed only), effective limit **1 MiB** (2 MiB body vs MAX_UPLOAD_MB=1), five proven-passed stages, health probe **not reached**, three undecidable stage bounds (pending-unlink / unlink-failure / unlink-callback-before-read), archive-side identity complete with explicit `not recorded in cited archive` for absent coordinates, `rejectingLayer` = archived assertion site, `responseEmission` = not recorded. `qualifying:false`, role provenance-only, `slotConsumed:false` (basis offline-parse).
- **Task 2** — multi-slot capture rig (`capture --shape <s> --slots <n>`) with intent-row-before-every-launch, predeclared shape caps recorded as `shape-cap` ledger rows before each shape's first launch, and both presence readings as separate fields:
  - **minimal-drain 7/7** pending-cleanup; honest observation: the barely-over-cap single write never writes pre-cap bytes, so the artifact is ABSENT at both boundaries — recorded as measured, not retried.
  - **named-case 3/3** clean-ordered at the archived 2 MiB / 1 MiB parameters — **honest negative recorded** (the local margin holds; the divergence mechanism is a margin, not an ordering-independent property).
  - **abort 3/3**: raw socket + partial body + destroy; fire-and-forget cleanup observed (unlink-complete + redundant ENOENT on the req-error path), settlement recorded (no hang), `/api/health` survived on every slot; boundary stamps right-censored with explicit `identityCensored` basis.
- **Task 3** — model shapes (env-gated, default 0): injected-latency **5/5 pending-cleanup with 5/5 client-read reds at HEAD** (the fresh red D-07 requires, at the archived observation boundary), writer-open **3/3 writer-open with artifact ABSENT at the reject instant and PERMANENT SURVIVOR at the client-observed boundary** — all four lifecycle classes now represented. Every model row carries `model:true` + `modelName` + provenance `model-of-ci-runner — never an observed CI measurement`; the audit refuses a model row without the observed-ci negation (T-164-04).
- Plan closes at **22/30 consumed diagnosis slots** (slots 2–22 = 21 sealed launches), leaving 7 for plans 164-03/164-04 per the predeclared table; `audit budget --expect-consumed 22` green; baseline + anchor gates green before and after every run (`uploadBinary` region sha256 `b6772873…` byte-identical to sealed candidate 7a6eb2a4; `git status` on product files empty).

## Task Commits

1. **Task 1: Historical signature match — offline provenance-only classification** - `8d108411`
2. **Task 2: Natural shapes — minimal-drain, named-case negative, abandoned client** - `fa154018`
3. **Task 3: Model shapes — injected unlink/open latency, labelled CI-runner models** - `1b228683`

## Files Created/Modified
- `diagnostics/driver.mjs` — `match historical`, multi-slot `capture`, `audit capture` (bars scoped to campaign rows), shape-cap enforcement, paced-body + settle support
- `diagnostics/upload-preload.mjs` — env-gated model knobs (deferred fs call), `artifactAtReject` stamped at the 413 seam, model fields on all rows
- `evidence/capture-attempts.jsonl` — 21 sealed launch rows + signature-match + shape-cap rows (append-only; Task-3 bring-up scratch rows reset to the sealed boundary, see Deviations)

## Decisions Made
- **Model injection defers the entire fs call, not the callback.** A callback-only delay deletes the file instantly (unlink syscall runs at issue) or never re-creates it (open syscall ran at construction) — the modelled class would not exist. Both knobs now defer the syscall; the completion callback fires when the deferred call completes.
- **Paced two-chunk body for injected-latency** (64 KiB pre-cap chunk + 30 ms gap): a single 2 MiB chunk crosses the cap in the first `data` event, so nothing is ever written and pending-cleanup is unobservable.
- **Reject-instant reading stamped at the seam**: the preload reads `DATA_DIR/files` at `writeHead(413)` itself (digests only) — the 25 ms sidecar sampling cannot resolve the instant the class is judged at.
- **Abort identity censoring**: the abandoned-client path never constructs the 413 (req-error path, server.js:14912-14916), so boundary stamps are right-censored with an explicit basis; the settlement + liveness evidence is the row's payload.
- **Shape-cap semantics**: a rig-failure launch consumed its slot honestly but is not a shape attempt (no valid reading); the predeclared cap counts classified attempts. Stated in code and here, never silent.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Model injection delayed callbacks, not syscalls — mis-modelled both shapes**
- **Found during:** Task 3 (bring-up rounds 1–2: injected-latency 0/5 reds with artifact absent at the reject seam; writer-open survivor absent)
- **Issue:** Delaying only the unlink callback leaves the unlink syscall instant (file deleted before the reject); delaying only the open callback leaves the open syscall at construction (no re-created artifact).
- **Fix:** Both knobs defer the ENTIRE fs call (syscall included, 5 ms); completion callback fires on the deferred call. Probes confirmed: injected-latency artifact present at reject + client read; writer-open survivor after open.
- **Files modified:** diagnostics/upload-preload.mjs
- **Committed in:** 1b228683

**2. [Rule 2 - Missing critical] Single-chunk body cannot produce the plan's classes; reject instant unresolvable by sampling**
- **Found during:** Task 3 (artifact absent at the reject seam with the planned single-write body)
- **Fix:** Paced two-chunk body (64 KiB pre-cap + 30 ms gap) for injected-latency; server-observed `artifactAtReject` readdir stamped at `writeHead(413)` (digests only).
- **Committed in:** 1b228683

**3. [Rule 1 - Bug] `--require-model-label` regex matched the negation**
- **Found during:** Task 3 (audit refused rows whose provenance says "never an observed CI measurement")
- **Fix:** refusal now fires on the ABSENCE of the observed-ci negation.
- **Committed in:** 1b228683

**4. [Rule 3 - Blocking] Plan's audit flags vs append-only legacy row**
- **Found during:** Task 2 (`audit capture` refused the 164-01 slot-1 tracer row: no `shape`/readings fields — that row predates them and is append-only)
- **Fix:** field-level bars scope to campaign rows (explicit `shape` field); the legacy row stays under `audit trace`/`audit budget`. Scoping is printed, not silent.
- **Committed in:** fa154018

**5. Bring-up launches (documented, not sealed)**
- Two Task-3 bring-up iterations produced 11 launch rows (slots 15–23 of the uncommitted scratch ledger) whose model was wrong (see Deviation 1) plus 1 rig-failure row (Task 2's first minimal-drain log-line crash left no invalid row — its outcome row was valid and sealed in fa154018). Per the 164-01 precedent (Rule 1 fix #2: pre-seal reset, nothing sealed), the uncommitted scratch rows were reset to the Task-2 committed boundary and the shapes re-captured clean: sealed ledger has zero failed rows, 21 launches (slots 2–22), zero retries of any sealed slot.

**6. [Honest observation] minimal-drain client-read rate differs from research**
- Research measured 73% reject-time presence locally for this shape; this rig's barely-over-cap **single-write** body produces no pre-cap bytes, so all 7 slots show the artifact absent at both boundaries (still 7/7 pending-cleanup chronology). Recorded as measured — the plan requires honest readings, not a specific count. The reject-time presence class is demonstrated at both boundaries by the injected-latency model rows (5/5 present at reject AND client read).

## Issues Encountered
- None beyond the deviations above.

## Known Stubs
- None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Plan 164-03 consumes the CI slot (1 launch, checkpoint-gated); plan 164-04 the 6 contrast launches. 22/30 consumed; the predeclared 29/30 close is intact.
- The fresh red at HEAD lives in `injected-latency` rows (5/5, model-labelled) joined to the signature-match row by stage identity + effective limit 1 MiB — D-07's fail-first qualification for any `uploadBinary` edit.
- `--require-fix-contract-order` (from 164-01) is ready for 164-04's corrected-bytes audits; `audit capture --require-red-at response --require-shape <s>` is the reusable post-fix red/survivor bar.

---
*Phase: 164-flk-06-upload-completion-cleanup*
*Completed: 2026-12-08*
