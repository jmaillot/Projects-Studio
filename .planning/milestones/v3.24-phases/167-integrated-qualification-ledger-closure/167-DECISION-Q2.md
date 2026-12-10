# 167 — Owner Decision Q2: The FLK-06 Requalification Vehicle

**Date:** 2026-12-09
**Plan:** 167-07 (Integrated Qualification & Ledger Closure)
**Decision required by:** D-13 — changed executed inputs force a full 20/20 FLK-06 re-run at the 167 sealed candidate; no runner code may assume a vehicle before the owner ratifies it.

## Question

Which vehicle requalifies FLK-06 at the 167 sealed candidate, given that 164's sealed driver provably refuses there?

## Measured state at decision time

- 164's driver pins its own candidate block (`server.js b9104722…`, `test/upload.test.mjs 47abea18…`, `preloadSha256 4e075e46…`) and `pinsCheck()` refuses on the current tree (`server.js` is `046a8d62…`) — the driver cannot run at the 167 candidate.
- The instrumentation vehicle (164 `upload-preload.mjs`, loaded via `NODE_OPTIONS=--import`, tracing `GSD_164_TRACE*`) is the valuable part and is re-usable; only the driver's candidate pin refuses.
- 164-04's one-shot protocol is append-only and forbids re-sealing an identity.

## Options presented

| Option | Route | Sealed bytes changed |
|--------|-------|----------------------|
| A | 167-owned slot runner reusing the preload (`upload-preload.mjs` via `NODE_OPTIONS=--import`), cohort `167-requal-flk06` | none |
| B | re-run 164 `seal-candidate` to re-pin the candidate block | a sealed identity would be rewritten |
| C | skip FLK-06 requalification, record an honest gap | none (QUAL-01 materially weakened) |

Decision: A — Route A. A 167-owned slot runner (`scripts/qualify/lane-runner.mjs`, this plan's Task 2) owns the slot execution, reusing the identical instrumentation vehicle (164 `diagnostics/upload-preload.mjs` loaded through `NODE_OPTIONS=--import` with `GSD_164_TRACE=1` and a per-slot `GSD_164_TRACE_JSONL`). No sealed file is edited: 164's `driver.mjs`, `pins.json` and the candidate block stay byte-identical. The preload's instrumentation semantics are re-proven by `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs selftest preload` before any batch. The new attestation is a NEW attestation against the 167 candidate: the cohort is labelled `167-requal-flk06` (the proof gate refuses any cohort outside `^167-requal`), so it can never be read as 164's 20/20. The runner's attest block carries the preload/tree/server digests itself.

## Rationale

- D-13's strict reading forces full 20/20 re-runs for all three lanes at the sealed candidate; 164's driver cannot run there and 161 has no driver at all, so a 167-owned runner is the only non-destructive route.
- Route B breaks 164-04's one-shot protocol and the append-only rule — a sealed candidate identity would be rewritten; that is forbidden outright.
- Route C leaves one of three lanes resting entirely on pre-166 bytes and materially weakens QUAL-01; the honest gap would still force the ledger to state it in its own words.
- Route A adds the runner the phase already needs for WAL-02 and FLK-04 (one uniform row shape for all three lanes), and keeps every sealed instrument untouched.
