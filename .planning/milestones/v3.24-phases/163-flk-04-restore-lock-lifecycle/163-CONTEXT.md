# Phase 163: FLK-04 Restore Lock Lifecycle - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 163 fixes the restore-overwrite `:882` restore_lock flake root-cause (FLAKE-02): exactly one durable lock owner per restore attempt, with the reopened budget executed to completion — NOT another keep-open adjudication (2026-12-06 ruling). Delivery: (1) the `:882` assertion joined to the exact run, claimant, release CAS and commit scope, with late, ineffective, foreign and invisible release discriminated using matched fail-first evidence captured BEFORE any correction; (2) a narrow correction at the lock-identity seam (attempt-token ownership) without weakening global exclusion — holder/contender refusal, original release boundary, subsequent success and failure cleanup all verified; (3) proof slots 20/20 first-attempt, no retries; (4) FLK-05 remains a separate guard — no evidence conflation. Product bytes confined to the sealed 160-contract allowlist: `server.js` (restore-lock/outbox path), `test/restore-overwrite.test.mjs`, restore-lock seam tests. No other product paths.

</domain>

<decisions>
## Implementation Decisions

### Lock owner identity
- **D-01:** The lock owner is identified by a per-attempt token backed by the attempt's `restore_runs.id` — each restore attempt stores its run id as claimant, giving one durable owner per attempt and making SC1's "assertion joined to claimant" fall out of the identity itself. No new identifier namespace. — **Reversibility:** costly — release semantics and refusal-site identity shape the evidence join; swapping the token basis after fail-first evidence is captured would invalidate the identity fields the sealed contract judges against.
- **D-02:** `releaseRestoreLock` CAS matches on the attempt token (not userId) — two attempts by the same user can never free each other's lock.
- **D-03:** Refusal sites (manual trigger + scheduler, the two D-89-1 sites) expose current claim identity (token + `claimed_at`) in 409 responses so contenders and test evidence can discriminate "held by whom" without new read paths.

### Release boundary
- **D-04:** Release joins the attempt lifecycle in-process: every restore attempt path releases its own token via a finally/exit gate covering success, failure and throw. The lock never outlives the attempt within a live process; the boot sweep remains crash-recovery backstop only.
- **D-05:** Boot sweep (`sweepStaleRestoreRuns`) becomes dead-run-only: it releases claims whose token matches a genuinely dead restore_runs row (crashed/stale status) — never a live run's token. Preserves the D-89-1 exclusion contract during normal operation.
- **D-06:** Release CAS loss (`changes=0`, token no longer owner) is loud — logged and, where in-request, surfaced as a 409-style error. Never silently swallowed: SC1 requires "ineffective release" to be discriminated, and a silent best-effort release would make it invisible to evidence.

### Fail-first evidence rig
- **D-07:** Reuse the Phase 156 boundary-capture harness (captureLock adapter, `capture.patch` overlay, `reader-preload.mjs`, classification rules: late = cleared after the actual assert read; leak = still held through observed in-process completion; distinct = mismatched identity; visibility/indeterminate = stale view after committed release) as-is, adding token-identity fields to the capture schema. Prior indeterminates are never rewritten; budget rules per 156-ROUTE caps (2 session-cycles, ≤30 slots, never extended mid-plan). — **Reversibility:** reversible — the harness is diagnosis-side only, outside product bytes.
- **D-08:** Strict fail-first gating: the qualifying `:882` red — fresh traced, identity-complete, anchor-equivalent bytes per the sealed 160 contract — is captured BEFORE any token-model change lands. Diagnosis note gates the fix (161-CONTEXT D-04 pattern).
- **D-09:** Witness bar is identity-complete or invalid (D-08 from Phase 160): run id/token, claim CAS result, committed release, actual `:882` read, in-process completion. No honest-gap captures.

### Engine scope
- **D-10:** Diagnosis and 20/20 proof slots on SQLite only — matches the 156 precedent (D-02/D-19) and the sealed allowlist. The CAS is engine-neutral by design (D-89-31: the WHERE clause IS the compare-and-set, atomic on both engines, no per-engine advisory locks), so the token change is provably engine-agnostic without dual-engine slots.

### the agent's Discretion
- Exact capture-schema field names and layout for the added token-identity fields in the 156 harness.
- Internal structure of the finally/exit release gate, as long as every attempt path (success/failure/throw) is covered and release is loud on CAS loss (D-06).
- How the dead-run-only sweep determines liveness (status check vs token join), as long as it never releases a live run's claim (D-05).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sealed lane contract & protocol
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` §FLK-04 — sealed contract: fail-first qualification (signature, identity fields, coordinates), controls/stop bars, path allowlist, 20/20 budget, resolved availability (CONFIRMED, CI runner class).
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — adopted evidence protocol (P1–P9, D-01–D-08), by reference.
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md` — budget caps (diagnosis budget P6, lines 10, 149–152), no mid-plan extension, prior indeterminates never rewritten (line 131), reader-witness rule.

### Prior lane context & disposition records
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTEXT.md` — D-04 diagnosis-gating pattern; adapter-seam fix discipline; no checkpoint-as-barrier.
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTEXT.md` — baseline freeze decisions (D-05 anchors, D-08 witness bar).
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — FLK-04 reopening trigger (verbatim, line ~55) and prior indeterminate records.
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-01-PLAN.md` — capture harness contract: boundary capture rules, classification vocabulary, calibration refusal conditions, fixture attestation.

### Requirement
- `.planning/REQUIREMENTS.md` §FLAKE-02 — requirement text this phase closes.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `claimRestoreLock` / `releaseRestoreLock` / `restoreLockHeld` (`server.js:6935-6949`) — single-row CAS trio; the WHERE clause is the compare-and-set, engine-neutral (D-89-31). Token model slots into `claimed_by` without new DDL.
- Phase 156 diagnosis harness (captureLock adapter, `capture.patch`, `reader-preload.mjs`) — boundary-capture rig with classification rules, reused per D-07.
- `sweepStaleRestoreRuns` (`server.js:4703-4716`) — boot sweep, currently blanket; becomes dead-run-only (D-05). Contains the documented crash-window comment (leaves `status='running'` + held lock).
- `restore_lock` table from boot `runSchema` (`server.js:1029-1034`) — single row id=1; no DDL ever runs near the lock.

### Established Patterns
- Single-row CAS with holder-checked release (D-89-26/D-89-31) — global exclusion contract must be preserved, not weakened (SC2).
- Refusal sites read `restoreLockHeld()` probe, never claim-to-test (race-free) — identity exposure extends these responses (D-03).
- Fail-first → diagnosis note → gated fix, per 161-CONTEXT D-04 and sealed 160 contracts.

### Integration Points
- Manual trigger + scheduler restore routes (the two D-89-1 refusal sites) — claim, refusal identity, and release gate all touch these.
- Boot sequence — sweep ordering vs lock table availability.
- Export-side half (`server.js:4594`, `server.js:11372`) — held restore_lock blocks backups; token change must keep that contract intact (D-89-1 mutual exclusion).

</code_context>

<specifics>
## Specific Ideas

- Same-user collision is the concrete failure shape the user cares about: `releaseRestoreLock(userId)` currently matches by userId, so two attempts by one user can free each other's lock — the attempt-token model (D-01/D-02) is the direct correction.
- SC1's discrimination (late / ineffective / foreign / invisible release) maps onto 156's classification vocabulary — keep the terms aligned so evidence reads against both contracts.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. FLK-05 (`:1003 claims.length`) explicitly remains a separate guard per SC3; no evidence conflation.

</deferred>

---

*Phase: 163-FLK-04 Restore Lock Lifecycle*
*Context gathered: 2026-12-07*
