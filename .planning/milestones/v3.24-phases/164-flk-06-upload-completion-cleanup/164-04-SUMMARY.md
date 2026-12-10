---
phase: 164
plan: 04
subsystem: upload-cleanup
tags: [upload, fs, streams, flake-diagnosis, cleanup-funnel, 413]
requires: [164-01, 164-02, 164-03]
provides: [ordered cleanup funnel in uploadBinary, sealed post-fix candidate attestation, red→green contrast on identical shapes, failed-cleanup discrimination evidence]
affects: [164-05]
tech-stack:
  added: []
  patterns: [latched one-shot settle funnel, candidate pin protocol, honest-negative contrast accounting]
key-files:
  created: []
  modified:
    - server.js (uploadBinary body only, 51 insertions / 7 deletions, lines 14888-14963)
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs (audit seam, seal-candidate, contrast, role/expect capture plumbing, unlink-failure audit bars)
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs (GSD_164_UNLINK_FAIL_CODE knob)
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/pins.json (one-time candidate block)
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/capture-attempts.jsonl (slots 24-29)
decisions:
  - Latched one-shot settle funnel: destroy → await writer close → await unlink → settle; the ONLY rejection site on termination paths (error+close double-fire settles once)
  - Abandoned-client 499 error is a plain string with NO code literal (new code would force locale catalogue edits, outside the seam allowlist)
  - Candidate block in pins.json is written once, never silently rewritten; baseline fields preserved
  - Raw cleanup-warning line never persisted — redaction-plane cleanupWarn evidence only (basename digest + code)
metrics:
  duration: ~50 min
  completed: 2026-12-08
  tasks: 3
  commits: 3
status: complete
---

# Phase 164 Plan 04: Upload Completion & Cleanup — Fix Implementation Summary

Ordered cleanup funnel inside `uploadBinary` (close → unlink → settle on every termination path), proven by red→green contrast on identical shapes with a sealed post-fix candidate attestation; failed-cleanup discriminated as loud-but-response-invariant.

## Tasks Completed

| Task | Name | Commit | Key result |
| ---- | ---- | ------ | ---------- |
| 1 | Ordered funnel in uploadBinary + audit seam | 07b7797b | seam audit OK (51 changed lines, all inside the region); upload suite 11/11 |
| 2 | seal-candidate + contrast (slots 24-27) | 88d63b82 | injected-latency red 5/5 → 0/2 survivors; writer-open red 3/3 → 0/2 survivors; keyed 413 unchanged; cap 27/30 |
| 3 | unlink-failure shape (slots 28-29) | d6c03277 | failed-cleanup ×2; exactly one basename+code warning, no path/user leak; 413 response-invariant; cap closes 29/30 |

## Funnel contract per path

- **overflow (size > cap):** drain guard keeps consuming → settle(keyed 413) → destroy → await close → await unlink → reject. Client receives the same keyed 413 (`uploadTooLarge`).
- **req error:** settle(err) through the same latched funnel — exactly once even when 'close' follows.
- **abandoned client (close before end):** guarded handler funnels with a plain `Error` (status 499, no code literal).
- **success (end):** `out.end(cb)` resolves size; success contract untouched.
- **unlink failure (non-ENOENT):** logged loudly via `logWarn` — basename + error code only, never absolute path or user id; never retried; response unchanged.

## Contrast results (vs pre-fix classes)

- injected-latency: 5/5 client-read reds (pending-cleanup) → **0/2 survivors**, class clean-ordered, chronology `writer-close → unlink-issued → unlink-complete → reject-emitted → response-written`.
- writer-open: 3/3 permanent survivors → **0/2 survivors** (close now awaited before unlink even when open lands late).
- abort: **honest negative** — 0 pre-fix reds across 30 slots, zero post-fix launches, never manufactured into contrast (`honestNegative:true`).
- unlink-failure: 2/2 failed-cleanup with `cleanupWarn{count:1, code:EBUSY, pathLeak:false, userIdLeak:false, noRetry:true}`.

## Integrity / budget

- Sealed candidate block: head 07b7797b3717, server.js b910472284b0, uploadBinary region 10f5406e0df1, preload 4e075e46ba0a. Post-fix captures attest against the candidate (pin-update protocol); baseline fields untouched.
- Diagnosis budget **29/30**, 1 slot unspent. Proof slots (20/20) separate and untouched.
- `audit trace --require-fix-contract-order` holds on corrected bytes; `audit diagnosis` gates pass (seal 8128403a… untouched).
- `git diff 4369e7c4..HEAD -- server.js test/upload.test.mjs`: only server.js changed (51+/7-). No STATE.md/ROADMAP.md edits (orchestrator-owned).

## Deviations from Plan

**[Rule 3 - Blocking] Uncommitted scratch rows reset before the sealed capture pass.** The first Task 2 capture pass ran before the attest field existed on outcome rows, so its 4 green rows lacked candidate hashes. Nothing was sealed and no commit existed, so the ledger was reset to the committed boundary (`git checkout -- capture-attempts.jsonl`, 164-01/164-02 pre-seal-reset precedent) and the 4 launches were re-captured cleanly against the sealed candidate. Slots still consumed exactly once in committed evidence (24-27).

**[Rule 1 - Bug] seal-candidate idempotency comparison.** Initial re-run reported "differing candidate" because the `sealedBy` provenance field was included in the comparison; excluded alongside `wall`. Idempotent no-op verified.

## Auth gates

None.

## Known Stubs

None — no placeholder values; all evidence rows are real launches or honest negatives.

## Threat Flags

None — no new network/auth/file surface outside the plan's threat model; the redaction plane (basename digest + code only) is enforced by audit bars.

## Verification commands (all green)

```
node driver.mjs audit seam --require-ordered --require-drain --require-keyed-413 --require-loud-unlink --require-abort-guard --only-function uploadBinary
node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs   # 11/11
node driver.mjs seal-candidate
node driver.mjs capture --shape injected-latency --slots 2 --role contrast --expect clean-ordered
node driver.mjs capture --shape writer-open --slots 2 --role contrast --expect clean-ordered
node driver.mjs contrast --require-zero-survivors --require-same-shapes --require-keyed-413 --require-honest-negative abort
node driver.mjs capture --shape unlink-failure --slots 2
node driver.mjs audit capture --require-shape unlink-failure --require-class failed-cleanup --require-warn-log --forbid-path-in-log --require-keyed-413 --require-slot-consumed
node driver.mjs audit trace --require-fix-contract-order
node driver.mjs audit diagnosis --require-gated --budget-check --require-mechanism-verdict ordering-sufficient
node driver.mjs audit budget --budget-max 30 --require-declaration --expect-consumed 29
```
