# Phase 164: FLK-06 Upload Completion & Cleanup - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 164 fixes the upload 413 same-SHA divergence root-cause (FLAKE-03): `uploadBinary` owns the response and the partial-file lifetime, with pending-cleanup vs failed-cleanup vs writer-open ordering distinguished. Delivery: (1) the historical leftover-file signature matched with the effective limit, rejecting layer and writer/cleanup chronology captured as fail-first evidence BEFORE any correction; (2) where proven, writer close and cleanup joined to overflow completion — successful and boundary uploads keep the keyed 413 and immediate artifact absence; (3) the local-vs-CI divergence mechanism documented and corrected (UPL-01's disposition is NOT borrowed as proof); (4) proof slots 20/20 first-attempt, no retries, liveness under affected load. Product bytes confined to the sealed 160-contract allowlist: `server.js` (upload/stream path), `test/upload.test.mjs`. No other product paths.

</domain>

<decisions>
## Implementation Decisions

### Cleanup ownership & ordering
- **D-01:** `uploadBinary` remains the single owner of the partial-file lifetime; the 413 rejection fires only AFTER the unlink completes — rejection and artifact-absence become ordered, observable facts. Callers stay untouched. — **Reversibility:** costly — the ordering contract is the evidence join; changing who owns the rejection-vs-cleanup sequencing after fail-first evidence is captured would invalidate the chronology fields the sealed contract judges against.
- **D-02:** Ordering enforced inside `uploadBinary`: writer close → unlink → resolve/reject. The 413 reaches the caller only once the artifact is provably gone; the writer can never be open when cleanup runs.
- **D-03:** Unlink failure (EBUSY, Windows file-lock, CI fs quirk) is logged loudly but the 413 still rejects with the same keyed error (`uploadTooLarge`) — response semantics never change; the failure is visible in logs and capture evidence. Never silently swallowed: SC1 requires failed-cleanup to be discriminated.
- **D-04:** The close→unlink→reject ordering applies to EVERY early-termination path: mid-stream overflow, `req` 'error', and client disconnect (abandoned early). No partial-file survivor path remains.

### Fail-first evidence rig
- **D-05:** New lightweight upload capture rig around `uploadBinary` — a chronology trace scoped to the upload seam (163-style capture adapter discipline, new and small). Not the 156 harness extension, not throwaway instrumentation. Diagnosis-side only, outside product bytes.
- **D-06:** The rig records a full chronology trace per upload attempt: overflow detected (byte count), writer destroy issued/completed, unlink issued/completed, rejection fired — each with monotonic timestamps and stage identity, matching the sealed contract's chronology-identity requirement (stage identity, CI/server chronology fields, originating SHA/ref).
- **D-07:** Strict fail-first gating (163-CONTEXT D-08 pattern): the historical signature captured as evidence (raw logs, stage-identified) PLUS a fresh reproduced red at HEAD under the sealed qualification — BEFORE any `uploadBinary` change lands. Diagnosis note gates the fix.
- **D-08:** Diagnosis and 20/20 proof slots run on SQLite locally — 156/163 precedent, engine-neutral seam. No CI proof slots; the CI divergence is handled by mechanism documentation (D-09/D-10), not CI runs.

### Local-vs-CI divergence (SC3)
- **D-09:** The divergence mechanism is established from observed facts: the capture rig is instrumented identically on local AND one real CI run (diagnosis phase only, not proof slots) to observe the actual chronology difference in the environment where it diverged.
- **D-10:** The ordered close→unlink→reject contract itself IS the correction — once cleanup ordering is deterministic and observable, the divergence classes (pending-cleanup vs failed-cleanup vs writer-open) collapse; the diagnosis document shows why. No environment-specific correction unless instrumented diagnosis proves ordering alone doesn't cover the divergence.
- **D-11:** The mechanism documentation lives in a dedicated `164-DIAGNOSIS.md` in the phase dir (163 precedent): signature match, chronology capture, mechanism narrative, and an explicit statement of why UPL-01's disposition is not borrowed as proof. This is the diagnosis note that gates the fix.

### Caller scope
- **D-12:** All three `uploadBinary` call sites adopt the ordered contract for free by changing `uploadBinary`'s internals — no per-caller edits, uniform semantics; each caller's existing 413 mapping keeps working (e.g. backup route's `uploadTooLarge` mapping at `server.js:12032`).
- **D-13:** Proof coverage is per-caller: each call site gets at least one ordered-cleanup test in `test/upload.test.mjs` (or its own test file) — overflow → 413 received AND artifact provably absent after rejection, per caller cap.

### the agent's Discretion
- Exact capture-schema field names and rig layout for the upload chronology trace (D-05/D-06), as long as the sealed identity fields are present.
- Internal sequencing implementation inside `uploadBinary` (promise chaining vs event gates), as long as close→unlink→reject holds on every early-termination path and unlink failure is loud (D-02/D-03/D-04).
- How the CI diagnosis run is authorized and executed within the diagnosis budget, without consuming proof slots (D-09).
- Test file organization for per-caller coverage (D-13).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sealed lane contract & protocol
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` §FLK-06 — sealed contract: fail-first qualification (signature, identity fields, coordinates), controls/stop bars (157-ROUTE: controls before first real launch, 31-slot budget closed at budget-exhaustion, DEC-157-02-FLK-06 reopening trigger), path allowlist (`server.js` upload/stream path + `test/upload.test.mjs`), 20/20 budget, resolved availability (CONFIRMED, CI runner class).
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — adopted evidence protocol (P1–P9, D-01–D-08), by reference.
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md` — budget caps and discipline referenced by the sealed FLK-06 contract.

### Prior lane context & disposition records
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-CONTEXT.md` — D-08 strict fail-first gating pattern (reused as D-07 here); capture-adapter discipline (D-05); SQLite-only proof precedent (D-08).
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTEXT.md` — D-04 diagnosis-gating pattern.
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTEXT.md` — baseline freeze decisions (D-05 anchors, D-08 witness bar).
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — FLK-06 reopening trigger (verbatim, line ~64) and prior records. UPL-01's disposition lives here and is explicitly NOT borrowable as proof (SC3).

### Requirement
- `.planning/REQUIREMENTS.md` §FLAKE-03 — requirement text this phase closes.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `uploadBinary` (`server.js:14888-14918`) — raw-body stream-to-disk writer with mid-stream cap; already destroys the stream and fire-and-forget unlinks on overflow. The fix joins destroy → unlink → rejection into an ordered, awaited sequence inside this function.
- Existing callers inheriting the contract unchanged (D-12): backup upload (`server.js:12004`, `MAX_BACKUP_UPLOAD` cap, 413 mapping at `:12032`), file upload (`server.js:14927`), view/upload route (`server.js:14993`).
- `test/upload.test.mjs` — allowlisted test seam for per-caller ordered-cleanup coverage (D-13).

### Established Patterns
- Fail-first → diagnosis note → gated fix, per 163-CONTEXT D-07/D-08 and the sealed 160 contract.
- Loud-on-failure refusal semantics (163-CONTEXT D-06 analog): cleanup failures are logged and visible to evidence, never silently swallowed.
- 163-style capture adapter discipline for the new upload chronology rig (D-05).

### Integration Points
- The three upload call sites — semantics change propagates via `uploadBinary` internals only.
- WR-05 socket-draining behavior (`server.js:14885` comment) — keep-drain-on-overflow must survive the reordering so the client actually receives the 413.
- Swallowed WriteStream 'error' after destroy (`server.js:14891-14894`) — the ordered sequence must keep treating the httpError rejection as the real outcome.

</code_context>

<specifics>
## Specific Ideas

- The pending-cleanup vs failed-cleanup vs writer-open distinction is the concrete failure shape the user cares about: today's fire-and-forget `fs.unlink` after `out.destroy()` can leave the artifact present when the 413 is observed (pending), leave it present after unlink failure (failed), or race an open writer — the ordered close→unlink→reject contract (D-01/D-02) collapses all three classes into deterministic, observable chronology.
- Successful and boundary uploads must keep the keyed 413 and immediate artifact absence (SC2) — per-caller tests assert artifact absence AFTER the rejection is received, not concurrently.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. UPL-01's disposition remains sealed history only (SC3 forbids borrowing it as proof); no evidence conflation.

</deferred>

---

*Phase: 164-FLK-06 Upload Completion & Cleanup*
*Context gathered: 2026-12-08*
