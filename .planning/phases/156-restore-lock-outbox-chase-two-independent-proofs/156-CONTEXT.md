---
phase: "156-restore-lock-outbox-chase-two-independent-proofs"
phase_number: "156"
created: "2026-12-06"
---

# Phase 156 Context — Restore Lock & Outbox Chase (two independent proofs)

<domain>
## Phase Boundary

Root-cause and fix the two restore-overwrite transients as **two distinct effect boundaries**: the `:882` restore_lock release (FLK-04 — `claimed_by` still set after a done overwrite run) and the `:1003` outbox claims (FLK-05 — `claims.length 0 !== 2` restore_alert claims after done). Each boundary gets its own discriminator, its own route, and its own red-before/green-after + ×20 isolated no-retry proof when a correction ships; joint verification covers fix interaction. All under the Phase 154 proof protocol. Phase 155 changed no helper bytes, so no coordinated helper edit lane applies.
</domain>

<canonical_refs>
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md — canonical proof protocol; every chase MUST cite this (D-10 obligation)
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md — frozen historical record of the :882 restore_lock red (one full-suite observation, Phase 150)
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md — frozen historical record of the :1003 outbox reds (two distinct reds: full-suite AND isolated, Phase 151)
- .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-CONTEXT.md — prior chase decisions (D-01..D-04) and the driver/calibration pattern to reuse
- .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs — Phase 155 calibrated driver (skeleton reference; fresh 156 directory, code reference not mutation)
- .planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md — FLK-04 canonical archive entry
- .planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md — FLK-05 canonical archive entry (both reds)
- .planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md — ordinary gate reference (3384/3351/0/33 exit 0 @ feefd23b), comparison target only
- server.js — runtime under chase: restore_lock CAS (claimRestoreLock/releaseRestoreLock :6880–6899), handleRestoreRunOutcome (:4343, MAILER.enabled gate), runEmailDeliveryPass (post-commit un-awaited)
- test/restore-overwrite.test.mjs — historical red file (:867/:882 lock case; :960/:1003 outbox gate case) — FULLY READ-ONLY in this phase
</canonical_refs>

<decisions>
## Implementation Decisions

### Discriminator architecture
- **D-01:** Shared tooling, separate modules — one trace/ledger system with two boundary-specific capture modules; audits attribute each red to its own boundary. Reuses the Phase 155 driver pattern once.
- **D-02:** Event-ordering capture (passive) — capture DB-row writes (lock claim/release, outbox insert) + pollRoute observation timestamps, reconstruct ordering post-hoc. Passive, low observer effect (same philosophy as Phase 155's kernel join). No seam wrappers unless passive ordering proves inconclusive.
- **D-03:** Joint calibration wave first — one calibration wave validates capture on both boundaries before any diagnosis spending (mirrors Phase 155 Wave-1 calibration gate).

### Reproduction budget & rarity
- **D-04:** Mirror Phase 155 caps — predeclared loaded + isolated cycles with the earlier-of stop (~30 isolated / 2 completed cycles), shared shape as Phase 155.
- **D-05:** MAILER.enabled gating is a first-class discriminator input for :1003 — capture mailer state at enqueue time for every attempt so 'zero claims' outcomes are always attributable to gating vs failure. Evidence, not assumption.
- **D-06:** Owner checkpoint on no-repro — if a boundary's budget expires without reproducing its red, that boundary routes to the same owner checkpoint as Phase 155 (accept-exception / provide-historical-trace / keep-open); never auto-close.

### Joint vs independent proof
- **D-07:** Separate proofs + combined gate — each correction's ×20 batch runs against its own boundary with zero evidence cross-borrowing; a final combined gate (both shipped fixes together, scoped suite) verifies they don't interact. 'Separately and together' = both.
- **D-08:** Scoped subset, defer full gate — combined gate uses the scoped consumer subset (D-13); full suite deferred to Phase 159.
- **D-09:** Combined gate on shipped fixes only — if one boundary ships a fix and the other closes as exception, the combined gate runs against the shipped fix(es) alone; the exception boundary records not-fixed with zero proof credit (Phase 155 precedent).

### Exception-path parity
- **D-10:** Same bar per boundary — Phase 155's D-03 bar applied to each boundary independently: discriminator ran on the red conditions + bounded attempt log + zero-leakage/repro evidence + immediate @jmaillot checkpoint. Missing provenance SHAs are escalated indeterminates, never auto-satisfied.
- **D-11:** Independent routing, shared wave — both boundaries diagnose in the same wave but route independently; one can ship a fix while the other hits its checkpoint; Wave 3 qualification handles whichever routes exist.
- **D-12:** Single joint checkpoint — if both boundaries route owner-review, ONE checkpoint presents both outcomes together (fewer round-trips; decisions recorded per boundary).

### Historical-gap handling
- **D-13:** One shared historical file — a single `156-HISTORICAL.md` covering both boundaries with per-boundary indeterminate sections; each boundary's checkpoint offers provide-historical-trace independently. Start indeterminate (no raw logs provided at discussion time; reopening trigger covers late-arriving logs).

### Diagnostic artifact location
- **D-14:** Fresh 156 diagnostics/ directory — Phase 156 tooling lives in its own `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/` directory, importing the Phase 155 driver pattern as code reference, not mutation. Keeps per-phase evidence self-contained.

### Assertion preservation
- **D-15:** Red file fully read-only — `test/restore-overwrite.test.mjs` is not edited at all in this phase; evidence is read-only against the red file; corrections are runtime-side only. Strongest zero-weakening guarantee (roadmap requires original assertions preserved byte-for-byte).

### Requalification
- **D-16:** 8-suite direct set — requalification for a shipped correction: restore-overwrite (red file), restore-instance, restore-routes, email-outbox, backup-scheduler, pg-matrix, backup-ftp-restore-gates, backup-smb-restore-gates. Mirrors Phase 155's scoped-gate size; full gate deferred to Phase 159.

### Phase 159 coordination
- **D-17:** Standard handoff + trace index — flag any semantic change in the SUMMARY (even signature-compatible); record trace-artifact locations and batch IDs for Phase 159's integrated qualification archive.

### FLK-03 spillover
- **D-18:** Capture-only, no chase — if a :35055 EADDRINUSE red with matching signature appears during 156's loaded replays, record the observation append-only in FLK-03's evidence log but do NOT run the Phase 155 discriminator or spend 156's budget on it. Phase 155's keep-open route owns FLK-03.

### Engine coverage
- **D-19:** SQLite-only diagnosis — diagnose and reproduce on the default engine; both historical reds occurred there. pg-matrix stays in the requalification set so cross-engine safety is still qualified if a fix ships.

### Delivery-pass race (:1003)
- **D-20:** First-class dimension — the un-awaited `runEmailDeliveryPass()` post-commit race is a named discriminator dimension for :1003: the capture module records delivery-pass start/finish alongside enqueue and observation so 'competing consumer' vs 'lag' vs 'failed enqueue' is directly distinguishable (roadmap criterion 2 names exactly these).

### Edit lane
- **D-21:** server.js only — corrections live in server.js runtime code (lock release / outbox enqueue paths); test helpers untouched; Phase 155's helper seam stays frozen; no Phase 156→155 coordination flag. 'One coordinated file lane' = server.js only.

### the agent's Discretion
- Concrete capture-module design, ledger schemas, driver subcommand surface (mirroring the Phase 155 interface-matrix convention), suite sampling order within D-16, and the exact loaded-replay shapes within the predeclared budget.
</decisions>

<code_context>
## Reusable Assets

- **Phase 155 driver pattern** (.planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs): append-only JSONL ledgers, intent-before-invocation, audit subcommands that never launch cases, sentinel matrix (TRACER_OK-style), interface-matrix convention for cross-wave contracts.
- **Kernel identity join** (155 capture.mjs): ss + /proc fd join with pid+starttime — reusable for lock-holder identity.
- **Calibration-first wave structure** (155-01): validated capture before budget spending.
- **restore_lock machinery** (server.js:6880–6899): single-row CAS, holder-checked release, boot-time stale sweep (sweepStaleRestoreRuns).
- **Outbox machinery** (server.js:4343 handleRestoreRunOutcome, :3093 POL-02 claim-then-deliver, :3956 delivery claim CAS): MAILER.enabled gate, dedup_key `restore-alert:<runId>:<email>`, post-commit un-awaited delivery pass.
- **Test consumers**: test/restore-overwrite.test.mjs (:867/:882 lock case, :960/:1003 outbox gate), restore-instance, restore-routes, email-outbox, backup-scheduler, pg-matrix, backup-{ftp,smb}-restore-gates.
</code_context>

<specifics>
## Specifics

- FLK-04 red identity: `test/restore-overwrite.test.mjs:882` — `assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released')` after pollRoute observes the exact run `done`. Provenance: Phase 150 first full-suite run 2026-12-05, no SHA recorded.
- FLK-05 red identity: `test/restore-overwrite.test.mjs:1003` — `assert.equal(claims.length, 2, ...)` over `email_outbox` rows keyed `restore-alert:<runId>:%`. TWO reds: full-suite + isolated (isolation selector not recorded — do not invent one). Phase 151/Plan 02, 2026-12-05.
- Provenance fences: D-89 red (restore-instance, CI 47521563470) is NOT FLK-04 provenance; Phase 153 `89-05 DR route CR regression … releases the restore_lock` case label is NOT the FLK-04 identity.
- Roadmap success criteria 1–3 bind: lock discriminator (late release vs leaked vs wrong identity), outbox discriminator (lag vs failed enqueue vs wrong identity vs competing consumer), per-correction red/green + ×20 + preserved assertions, verified separately and together.
</specifics>

<deferred>
## Deferred Ideas

- (none captured — all discussion stayed within the phase boundary)
</deferred>
