# Phase 160: Evidence Intake & Baseline Freeze - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 160 freezes a verified evidence baseline so all v3.24 fix lanes (FLK-03/04/06, WAL-02, D89-01) replay against identical conditions. It delivers: (1) artifact-only verification of the baseline SHA `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046`, Phase 159 ledger records, sealed evidence digests and the frozen 33-name skip multiset, with resolved archive path mappings; (2) predeclared per-lane contracts (signatures, controls, stop bars, safe capture fields, path allowlists, 20/20 proof-slot budgets, fail-first criteria) sealed before any code changes; (3) identity-complete baseline witnesses for WAL-02, D89-01 and all three flakes captured at HEAD before overlapping edits; (4) a confirmed-usable availability inventory (runner, real PostgreSQL, storage/quota) for the WAL-02/D89-01 campaigns, gated as contract precondition rows. Phase 160 runs **zero** test execution and **zero** product-byte changes — it is a read-only intake and predeclaration phase. Diagnosis attempts themselves belong to Phases 161–165.

</domain>

<decisions>
## Implementation Decisions

### Verification depth
- **D-01:** Artifact-only verification (D-21 posture): re-hash sealed digests, validate seals and ledger links, verify skip multiset against the frozen 33-name reference bytes. No sealed audits re-run, no tests launched. — **Reversibility:** reversible — verification rows are additive evidence; deeper re-verification can be added later without undoing anything.
- **D-02:** Match-or-block rule: any sealed digest mismatch is a blocking finding recorded in the 160 ledger, never silently repaired.
- **D-03:** Verification results live in a dedicated 160 evidence manifest (160-EVIDENCE-style), one verification row per sealed item — mirror of the 159-LEDGER evidence-links column plus resolved archive path mappings; append-only, committed as phase evidence.
- **D-04:** Zero live runs — strictly read-only for suite execution; skip multiset verified against the frozen reference file bytes and the sealed suite record only.

### Baseline pin & protocol
- **D-05:** Witnesses capture at current HEAD (v3.24 milestone start), with candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` recorded as the frozen comparison coordinate (anchor + candidate pin pattern from Phase 156).
- **D-06:** Phase 154 protocol (P1–P9, D-01–D-08) adopted wholesale **by reference**; Phase 160 adds only a thin intake addendum (verification rows, resolved path mappings) — no new protocol doc. — **Reversibility:** costly — downstream lanes' fail-first bars key off the adopted protocol; swapping protocols mid-milestone would invalidate sealed contracts.
- **D-07:** Witnesses stored under the 160 phase dir in an `evidence/` subfolder, per-item dirs, hash-linked like the 158 evidence pattern, committed to the repo.
- **D-08:** Witness bar: identity-complete or invalid — a witness without full identity fields (exact assertion, case/stage identity, run coordinates, stdout digest) does not qualify; no honest-gap captures accepted in Phase 160.

### Lane contracts format
- **D-09:** One `160-CONTRACTS.md` with a sealed section per lane (FLK-03, FLK-04, FLK-06, WAL-02, D89-01) — shared protocol boilerplate once, per-lane sections for the rest.
- **D-10:** Contracts fully inline — signatures, controls, stop bars, safe capture fields, path allowlists and 20/20 proof-slot budgets restated per lane; planner/executor need only this doc.
- **D-11:** Contracts sealed at write time in Phase 160 with recorded content hashes; any later edit is an append-only logged amendment, never an in-place rewrite. — **Reversibility:** one-way — sealing creates the predeclaration guarantee the house standard depends on; unsealing to edit would break the "declared before changes" property the whole milestone audits against.
- **D-12:** Each contract also predeclares the lane's fail-first qualification criteria (signature string, identity fields, coordinates) — witness captures and later fail-first evidence are judged against the same written bar.

### Campaign start depth
- **D-13:** Phase 160 does availability inventory only: runner access, real PostgreSQL reachability, storage/quota inventory — documented in the manifest. No diagnosis attempts run; campaigns launch in Phases 161/165 plans.
- **D-14:** Confirmed-usable bar: a matching CI-class runner confirmed usable; a real (non-matrix) PostgreSQL instance reachable with engine/version recorded; /tmp quota and disk inventory measured and compared against what D89-01 diagnostics need.
- **D-15:** Availability is a predeclared precondition row per lane in `160-CONTRACTS.md` — Phase 161/165 plans read it and refuse to start if the precondition is unconfirmed (escalate to owner, don't proceed).
- **D-16:** If availability can't be confirmed during Phase 160: record the escalation (owner-gated) and close the phase with SC4 honestly marked — availability unconfirmed for that lane. Phase 160 does not block on acquisition.

### Step ordering & freeze sign-off
- **D-17:** Strict sequential execution inside Phase 160: (1) verification intake & path mappings, (2) lane contracts, (3) baseline witnesses at HEAD, (4) availability inventory. Each step completes before the next starts.
- **D-18:** Path-mapping resolution = full mapping table in the manifest: ledger evidence link → resolved file path + re-computed sha256 + verify result per row. Every sealed link from the 159-LEDGER resolves to a concrete, hash-checked file.
- **D-19:** Freeze sign-off: one joint owner sign-off receipt at the end of Phase 160 covering the whole freeze (manifest + all five contracts + witnesses + inventory) — mirroring the 159-02 joint-review pattern. No owner receipt → freeze incomplete.

### the agent's Discretion
- Exact naming and internal section layout of the evidence manifest and contracts files (as long as append-only and hash-linked per D-03/D-07/D-09/D-11).
- How to structure the availability inventory measurement mechanics (commands, output format), as long as the confirmed-usable bar (D-14) is met and results are recorded in the manifest.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Evidence protocol & sealed records
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — the adopted evidence protocol (P1–P9, D-01–D-08); Phase 160 intake runs under it by reference (D-06).
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — the disposition ledger whose evidence links and digests Phase 160 verifies and maps (D-01, D-18); also the source of each lane's verbatim reopening trigger.
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/` — hash-linked raw WAL-02/D89-01 evidence (qualification jsonl, attempts jsonl, receipts, raw slot dirs) verified at original refs.

### Sealed route / disposition records
- `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md` — FLK-03 keep-open record and verbatim reopening trigger (feeds the FLK-03 contract's fail-first criteria).
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md` — FLK-04/FLK-05 route records and canonical reopen wording (feeds FLK-04 contract).
- `.planning/milestones/v3.23-phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md` — FLK-06 keep-open per DEC-157-02-FLK-06 with verbatim trigger (feeds FLK-06 contract).
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-D89.md` and `158-ROUTE-WAL.md` — D89-01 and WAL-02 terminal records, triggers, and standing-watch wording (feed WAL-02/D89-01 contracts).

### Milestone-level direction
- `.planning/ROADMAP.md` §Phase 160 — goal, depends-on, success criteria (SC1–SC4).
- `.planning/PROJECT.md` — v3.24 milestone constraints (zero retry masking, root-cause-not-mask absolute; zero-DDL/infra cross flags at plan-phase).
- `.planning/STATE.md` — suite baseline frozen reference (3384/3351/0/33, candidate `7a6eb2a4…`).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Phase 158 evidence pattern (`evidence/` subfolder with per-item hash-linked dirs, jsonl rows, sha256-recorded stdout) — directly reusable for 160 witness storage (D-07).
- The 159-LEDGER evidence-links column format — template for the 160 manifest's mapping table (D-18).
- `driver.mjs audit-*` machinery exists but is deliberately NOT re-run in 160 (D-01).

### Established Patterns
- Append-only evidence discipline (D-01/D-02/D-03/D-11): records are never rewritten; amendments are logged rows; mismatch = block, not repair.
- Anchor + candidate pin (Phase 156 pattern, reused per D-05): HEAD captures with `7a6eb2a4…` as the frozen comparison coordinate.
- Owner receipt pattern (159-02 joint review, reused per D-19): freeze counts only on an explicit owner sign-off receipt.
- Identity-complete trace bar (P7 discipline): unknown fields stay unknown rather than invented; 160 tightens this to "invalid, not accepted" for witnesses (D-08).

### Integration Points
- `160-CONTRACTS.md` precondition rows are read by Phase 161–165 plans (gating per D-15).
- The frozen skip multiset reference file is compared byte-wise, not by re-running the suite (D-04).
- The verify step of this phase should reconcile every SC1–SC4 item against the manifest + contracts + receipts produced here.

</code_context>

<specifics>
## Specific Ideas

- The phase must stay provably read-only: zero test execution, zero product-byte changes (D-04, domain boundary) — this is the user's core intent for the freeze.
- "Match-or-block" (D-02): a failed seal is a hard stop recorded in the ledger, echoing the house rule that sealed evidence is verified at original refs, never repaired.
- Witnesses must be identity-complete (D-08) — the user explicitly chose the stricter bar over the honest-gap alternative, learning from FLK-03's historical identity gap.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 160-Evidence Intake & Baseline Freeze*
*Context gathered: 2026-12-07*
