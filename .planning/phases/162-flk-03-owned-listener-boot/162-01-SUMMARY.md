---
phase: 162
plan: 01
subsystem: evidence-contract-preflight
tags: [flk-03, contract-seal, evidence-manifest, owner-gates, release-identity, preflight, observer-calibration]
requires:
  - 160-CONTRACTS.md sealed FLK-03 lane
  - Phase 154 PROTOCOL.md (P1–P9, adopted by reference)
  - 155-ROUTE.md matrix/stop bars; 159-LEDGER.md FLK-03 reopening trigger
  - Owner heal commit 878c85cdcb0b7e81ea4e4638b55ba46afbae9f88 (tag v3.24.4)
provides:
  - 162-CONTRACT-ADDENDUM.md (sealed, sha256 7da6b177782ab00033411d6d00ca2f3ce713166cb9b4a32046670fd2196d0bb9)
  - evidence/162-EVIDENCE-MANIFEST.jsonl (append-only: seal + source-pin decision + observer-freeze attestation)
  - 162-PREFLIGHT.md (release coordinates, heal byte-audit, owner decision, baseline binding)
  - diagnostics/{driver,capture,audit}.mjs (sealed single-invocation launcher, env-gated preload, read-only stage auditor)
  - evidence/calibration.jsonl + evidence/frozen-digests.json (Wave 2 prerequisites locked)
affects: [162-02, 162-03, 162-04, 162-05]
tech-stack:
  added: []
  patterns: [append-only-jsonl-manifest, sha256-seal, four-source-coordinate-discipline, env-gated-observational-preload, pinned-source-launch-gate, owned-process-groups]
key-files:
  created:
    - .planning/phases/162-flk-03-owned-listener-boot/162-CONTRACT-ADDENDUM.md
    - .planning/phases/162-flk-03-owned-listener-boot/162-PREFLIGHT.md
    - .planning/phases/162-flk-03-owned-listener-boot/162-01-SUMMARY.md
    - .planning/phases/162-flk-03-owned-listener-boot/evidence/162-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/162-flk-03-owned-listener-boot/evidence/calibration.jsonl
    - .planning/phases/162-flk-03-owned-listener-boot/evidence/frozen-digests.json
    - .planning/phases/162-flk-03-owned-listener-boot/diagnostics/driver.mjs
    - .planning/phases/162-flk-03-owned-listener-boot/diagnostics/capture.mjs
    - .planning/phases/162-flk-03-owned-listener-boot/diagnostics/audit.mjs
  modified: []
decisions:
  - "Campaign sealed zero-execution: frozen serial matrix C1-L→C1-I01–10 (then C2-L→C2-I11–15), exact argv + watchdogs 900/180/120 s, verbatim D-12 signature/barred control/reopening trigger quoted from 160"
  - "Owner resolved the release-identity blocker upstream: heal commit 878c85cd (v3.24.4) syncs pin+lock+CHANGELOG to 3.24.2, metadata-only (byte-audited); release-identity test GREEN at heal (2/0, exit 0)"
  - "Baseline bound: source pin 878c85cd is the actual unfixed executable for every hunt/calibration/proof launch; seam byte-identical to candidate 7a6eb2a4 (exit 0 re-verified at the heal)"
  - "Observer calibrated: both sealed controls ok with full identity joins; driver/capture/audit digests + pinned source frozen as Wave 2 prerequisites"
metrics:
  duration: ~85 min wall clock
  completed: "2026-12-07T22:00:00Z"
status: complete
commits: 9
plan_head_before: c554a42182dc5fbfb53741925f15b1fd63680a5d
plan_head_after: 4410a3ba
actuals:
  tokens: 78000
  tasks: 3
  commits: 9
---

# Phase 162 Plan 01: FLK-03 Seal, Preflight & Observer Calibration Summary

Sealed the FLK-03 campaign addendum into a hash-anchored append-only evidence manifest, resolved the independent upstream release-identity blocker via an owner-authored metadata-only heal (byte-audited, baseline bound to `878c85cd`), and calibrated the phase-local observer through both sealed controls with digests frozen for Wave 2.

## What Was Done

- **Task 1 (tracer, `cf5e083b`):** Provenance verified read-only (PROTOCOL.md sha matches 155's frozen digest; 160 seal-time hash intact with only authorized Amendment 1 appended; candidate + 160 seal HEAD confirmed; Phase 149 routed red located). Sealed `162-CONTRACT-ADDENDUM.md`: four separate source coordinates; frozen serial hunt matrix with exact argv and 900/180/120 s watchdogs; D-12 signature, barred control, reopening trigger quoted verbatim; calibration + Plan-03 dev cohorts + D-09 (40 RUNS=1) + D-08 (161's measured `3389/3356/0/33`, digest `d5dc5eee…` at `eec55ca2…`; historical `3384/3351/0/33` separate) freezes; zero ordinary-count delta predeclared; one plain gate reserved; D-02 local-only. **Verify PASS.**
- **Task 2 (checkpoint, `1b3872bb` + `cc9aac50`):** `162-PREFLIGHT.md` built with measured evidence: four release surfaces split (pkg 3.24.2 / pin 3.22.2 / heading 3.22.2 / lock 3.22.1 + dirty 3.22.2), release-identity test failing at HEAD, seam diff exit 0, six non-planning differing files attributed. Owner gate presented interactively twice (approval intent preceded the concrete SHA); **owner authored heal `878c85cd` (v3.24.4)** and the gate resolved. Executor byte-audit: four surfaces agree at 3.24.2; heal diff vs parent = exactly 3 metadata files (lock: 2 version lines only; pin: literal+message only, assertion semantics unchanged; CHANGELOG: new section); seam vs candidate **exit 0 re-verified at the heal**; release-identity test measured GREEN (2/0, exit 0); CI `47924476301` noted in-progress, non-blocking. `source-pin` decision row appended (`approved: true`), **Verify PASS**.
- **Task 3 (auto, `19573d6e`/`859ea750`/`30a21968`/`2b65e4fd` + evidence `4410a3ba`):** Phase-local diagnostics built per the copy/adapt discipline:
  - `capture.mjs` — env-gated preload (`GSD162_TRACE=1` via `NODE_OPTIONS --import`): non-consuming `errorMonitor` bind-error capture; pre-bind attempted-port + near-refusal incumbent identity; probe-vs-child-bind distinction with actual endpoint from `server.address()` (155 staleness adapted); pid + /proc starttime (field 22) + socket inode + fd join + netns identity; scoped single-port `ss` sampling, allowlisted fields only; spawn monkey-patch explicitly NOT attempted (ESM link-time binding — 155's observer limit adopted verbatim).
  - `driver.mjs` — sealed single-invocation launcher: pinned-source gate (validates pin ancestry + seam-clean + tree-clean before ANY launch, T-162-01); frozen recipes + watchdogs; arg vectors + explicit env + owned process groups; exclusive per-run paths; intent-before/outcome-after; no shell, no retries, no forced 35055; `audit` dispatches to the read-only module.
  - `audit.mjs` — read-only stage auditor: `calibration` fully implemented (digest re-computation, intent→outcome ordering per runId, raw-hash re-verification, join completeness, unknown coverage); hunt/route/ownership/contrast/proof/gate/closure scaffolded as honest NOT_RUN.
  - **Calibration executed (two sealed controls, both verdict ok):** positive owned bind/release — kernel LISTEN row joined to the child preload record (same pid), full identity (pid + start + inode + fdInodeMatch + netns), actual endpoint derived from listen (not env PORT), release observed after stop(); expected local refusal — incumbent (holder) joined with complete identity at pre-bind, refusal preserved (`/did not start/`), errno `EADDRINUSE` from child bind-error event, refused child exit code 1, refused child never owned the listener, holder released after group teardown. Observer-effect preserved; barred as substitute diagnosis.
  - **Freeze:** `frozen-digests.json` (driver `d23f4eecaa97`, capture `fbb1ec7554bf`, audit `b9633d229176`) + source pin `878c85cd…` (ancestor, seam-clean, tree-clean) — Wave 2 launch prerequisites. Attestation row appended to the main manifest. **Verify PASS: `AUDIT_CALIBRATION_OK`, exit 0.**

## Verification

- Task 1: **PASS** (`jq` seal predicate round-trips the live addendum hash).
- Task 2: **PASS** (`decision` / `source-pin` / `approved:true` / 40-hex sha row present; preflight non-empty).
- Task 3: **PASS** (`driver.mjs audit calibration` → `AUDIT_CALIBRATION_OK`, exit 0).
- Overall: no product/test bytes touched (seam files byte-identical to pin); no hunt, proof or gate cell launched; the pre-existing dirty `package-lock.json` was settled by the OWNER's heal commit (2 version lines only) — this plan never staged/stashed/reverted it; working tree clean at completion.

## Deviations from Plan

**1. [Rule 1 - Bug, 2 attempts] capture.mjs child-side preload crash**
- **Found during:** Task 3 calibration attempts 1–2
- **Issue:** missing/broken `node:child_process` namespace import (`cp` undefined, then frozen Module namespace assignment) crashed every traced child at preload load — both controls failed with 0 checks.
- **Fix:** adopted 155's documented discipline verbatim — spawn-side observation is behavioral (child-side preload events + helper boot outcome); observer limit recorded in the preload header. Failed runs preserved as their own artifacts in the ledger (6 rows), never rewritten.
- **Files:** `diagnostics/capture.mjs` · **Commits:** `859ea750`, `30a21968`

**2. [Rule 1 - Bug] calibrate exit aggregated historical failures**
- **Found during:** Task 3 calibration attempt 3 (controls passed but exit 1)
- **Issue:** exit verdict required EVERY historical outcome row to be ok, including the 4 preserved broken-observer failures.
- **Fix:** verdict = latest outcome per control (Map overwrite); history preserved. **Commit:** `2b65e4fd`

**3. [Formatting, self-caught] manifest JSONL shape**
- **Found during:** Task 2 completion
- **Issue:** the Task-1 seal row had been written pretty-printed (multi-line), violating one-object-per-line JSONL.
- **Fix:** normalized to compact JSONL at Task 2 completion (content identical; both verifies re-passed). Noted honestly; the seal hash covers the addendum, not the manifest.

## Known Stubs

None. Audit stages other than `calibration` are honest NOT_RUN scaffolding by design (the plan states only `audit.mjs` expands in later waves; absence is reported, never a false OK).

## Wave 2 Launch Readiness

YES — the success criterion holds: Wave 2 can launch the first sealed cell on unchanged, proven source coordinates with calibrated capture. Prerequisites locked: pin `878c85cd…` bound as the unfixed executable; frozen digests + pinned-source gate re-validated before every launch; both controls audited `AUDIT_CALIBRATION_OK`. The owner gate for the post-hunt route (Branch A/B or contrast) remains a later checkpoint per D-01.

## Self-Check: PASSED

- FOUND: 162-CONTRACT-ADDENDUM.md (sha256 re-verified = seal row)
- FOUND: 162-PREFLIGHT.md (heal audit + decision record)
- FOUND: evidence/162-EVIDENCE-MANIFEST.jsonl (3 rows: seal, decision source-pin, attestation observer-freeze)
- FOUND: evidence/calibration.jsonl + evidence/frozen-digests.json
- FOUND: diagnostics/{driver,capture,audit}.mjs (syntax-checked, executed)
- FOUND commits: cf5e083b, 1b3872bb, cc9aac50, 19573d6e, 859ea750, 30a21968, 2b65e4fd, 4410a3ba
