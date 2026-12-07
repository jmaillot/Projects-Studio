---
phase: "157-upload-413-chase-isolation-verdict"
phase_number: "157"
created: "2026-12-06"
---

# Phase 157 Context — Upload 413 Chase & Isolation Verdict

<domain>
Root-cause the `uploadTooLarge 413` same-SHA CI divergence (main CI run 47573795758 red at `55e62896…` while identical-byte tag `v3.21.9` CI run 47573795731 passed all jobs) and take the carried `isolated-result-unknown` UPL-01 question to a definite, measured verdict — two separate records closed separately (FLK-06 root-cause track; UPL-01 isolation-verdict track) under the Phase 154 proof protocol.
</domain>

<canonical_refs>
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md — canonical proof protocol; every chase MUST cite this (P8 obligation); P6 budget/stop rules, D-15 negative-result path, P9 archive-collision handoff
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md — frozen root-cause record (same-SHA divergence provenance; expected contract ≠ observed error; two separate CI observations)
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md — frozen isolation-verdict record (`isolated-result-unknown` at intake; closes via D-15 path or reproduced-in-isolation path)
- .planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md — primary routing archive for the red (provenance)
- .planning/milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md — §4 row 4 isolation-documentation gap; §7 item 5 escalations
- .planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md — ordinary gate reference (3384/3351/0/33 exit 0 @ feefd23b), separately attributed, never re-claimed
- .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md — pattern reference for predeclaration/attempt-ledger/owner-decision recording
- .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs — architecture pattern for the new 157 driver (do not edit; copy the discipline)
- test/upload.test.mjs — the historical-red file; named case at line 36 (`uploadTooLarge 413: oversize upload rejected mid-stream…`)
</canonical_refs>

<decisions>

- **D-01: Capture overlay first.** Build a passive capture overlay around the exact named case BEFORE spending the diagnosis budget — records fetch timing/transport errors, response status/body bytes, `files/` dir state, and health-probe outcome, giving failing-stage identity only when a red actually occurs (mirrors the 155 capture.patch pattern). No mechanism pre-commitment; evidence first.
- **D-02: Budget = same shape as Phase 155.** Predeclared before first invocation: 2 cycles (cycle 1 isolated attempts; cycle 2 loaded replay at the case's natural load shape plus further isolated attempts as warranted), caps ~15 isolated/cycle / 30 total, stop at the earlier of mechanism proved / discriminator disproved / budget exhausted with no named mechanism. Everything predeclared in a ROUTE record before any run; no post-hoc budget adjustments.
- **D-03: UPL-01 verdict bar = full-budget negative.** `not reproduced in N isolated attempts` requires the FULL predeclared budget spent (all reserved attempts completed, no early stop) with per-attempt conditions, selector confirmation and outcomes recorded. Any partial budget (early stop, unspent reservations with a negative result) leaves the record open → owner-review. `reproduced in isolation` requires a stage-identified red on unchanged bytes with the capture overlay active. Never `unknown` at close.
- **D-04: Route rules = same as 155/156.** fix route requires a named mechanism with preserved fail-first evidence on comparable bytes; exception requires the D-03 bar (discriminator ran on the historical red + zero-leakage isolated evidence + immediate @jmaillot checkpoint); owner-review checkpoint to @jmaillot immediately when neither route is available — never batched to Phase 159. The same-SHA main/tag divergence at `55e62896` is provenance only, never isolation evidence and never proof.
- **D-05: New 157-specific driver.** A new `diagnostics/driver.mjs` inside the 157 phase dir following the 155 architecture (append-only JSONL ledgers, intent-before-invocation, raw-outcome-before-interpretation, private /tmp scratch, sealed audit verbs) with upload-specific verbs. The frozen 155 driver is never edited; the two chases' audit trails stay separate.
- **D-06: Proof shape = mirror 156.** On fix route: red→green contrast at a correction-only candidate, 20/20 fresh isolated no-retry proof batch, scoped requalification (upload seam suites + adjacent guard suites), ordinary `npm test` deferred to Phase 159. On exception/keep-open: zero proof credit, executable bytes unchanged, not-fixed recorded honestly (Phase 155/156 FLK-04/FLK-03 precedent).
- **D-07: Anchor invariant carried.** All runs at anchor-equivalent bytes (`git diff --exit-code 91f0fc8f…` attestation before/after, overlay hash recorded separately); identity discipline: per-attempt tree HEAD SHA + overlay hash in the ledger.

### the agent's Discretion
- Capture overlay implementation details, driver verb design, exact loaded-replay shape (full suite vs upload-adjacent subset) within the predeclared budget, evidence file naming within the phase dir, and suite selection for scoped requalification.
</decisions>

<specifics>
- The archived red stopped at an UNKNOWN stage — candidate stages enumerated in ROADMAP SC1: fetch/transport, status, error body, partial-file cleanup, or health. The expected 413 contract (status 413 / `uploadTooLarge` / `Upload too large` / empty `files/` / same-child health ok) is NOT the observed error; do not equate them.
- The named case is single-boot (one `startServer`, real 2 MiB body vs `MAX_UPLOAD_MB=1`), unlike FLK-03's double-boot — simpler boot surface, but the red is CI-load-class, so the loaded-replay cycle must reproduce a CI-shaped load environment as closely as locally possible.
- WR-05 drain contract and the mid-stream rejection are product surface; a fix route would likely touch server.js upload handling — coordinate zero helper changes expectation (test/helper/server.mjs is not expected to change; flag any accidental semantic change for Phase 156/159 handoff).
- UPL-01 closes independently of FLK-06: the isolation verdict may close while the root-cause record stays open (D-15 path), and vice versa — never conflate the two records' evidence.
- FLK-06 cause class: exactly one of `test-bug` / `product-bug` / `environment-class` / `unresolved` declared before closure. A full-budget negative may support `environment-class` (per P5/PROTOCOL line 54), but the declaration happens at close, driven by evidence.
- The two CI runs (47573795758 red, 47573795731 green) are preserved as separate first-attempt observations, immutable — never relabeled.
</specifics>

<code_context>
- `test/upload.test.mjs:36-64`: the named case — `startServer({ env: { MAX_UPLOAD_MB: '1' } })`, login, `Buffer.alloc(2 * 1024 * 1024, 7)` POSTed raw via `uploadFetch` (plain fetch, octet-stream, cookie), asserts 413 + `data.code === 'uploadTooLarge'` + `data.error === 'Upload too large'` + `readdirSync(filesDir) === []` + `/api/health` ok on the same child.
- `server.js:362-363`: `MAX_UPLOAD_MB` env knob (default 25) → `MAX_UPLOAD` bytes; the 413 mid-stream rejection lives in the raw-body upload endpoint (Phase 12 surface, sameOrigin + member auth).
- Phase 155 driver (`diagnostics/driver.mjs`): tracer/diagnose/audit verbs, capture overlay via `capture.patch`, private scratch `/tmp/…/phase155-raw-*`, evidence/calibration.jsonl discipline — the architecture template for the 157 driver.
</code_context>

<deferred>
- (none — no scope creep proposed)
</deferred>
