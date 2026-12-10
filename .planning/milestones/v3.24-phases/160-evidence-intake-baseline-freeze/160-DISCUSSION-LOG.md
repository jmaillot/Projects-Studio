# Phase 160: Evidence Intake & Baseline Freeze - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 160-Evidence Intake & Baseline Freeze
**Areas discussed:** Verification depth, Baseline pin & protocol, Lane contracts format, Campaign start depth, Step ordering & parallelism, Path-mapping resolution form, Freeze sign-off

---

## Verification depth

| Option | Description | Selected |
|--------|-------------|----------|
| Artifact-only (Recommended) | Re-hash sealed digests, validate seals/ledger links, verify skip multiset vs frozen reference — no audits re-run, no tests launched | ✓ |
| Artifacts + audits + live spot-check | Above plus re-run sealed audits and one live suite skip-multiset spot re-attestation | |
| Full re-verification | Everything above plus re-running the 20/20 WAL batches | |

| Option | Description | Selected |
|--------|-------------|----------|
| Match-or-block (Recommended) | Digest mismatch = blocking finding recorded in the 160 ledger, never silently repaired | ✓ |
| Match-or-record-and-continue | Mismatches recorded as findings; verification continues | |

| Option | Description | Selected |
|--------|-------------|----------|
| 160 evidence manifest (Recommended) | Dedicated manifest, one verification row per sealed item, append-only, committed as phase evidence | ✓ |
| Inline in 160-LEDGER | Results go into the 160-LEDGER.md created later | |

| Option | Description | Selected |
|--------|-------------|----------|
| Zero live runs (Recommended) | Skip multiset verified against frozen reference bytes and sealed suite record only | ✓ |
| One sanctioned comparison run | One live suite run permitted purely for skip-name dump | |

**User's choice:** Artifact-only / Match-or-block / 160 evidence manifest / Zero live runs
**Notes:** User chose the strictest read-only posture at every branch.

---

## Baseline pin & protocol

| Option | Description | Selected |
|--------|-------------|----------|
| HEAD + pinned ref (Recommended) | Witnesses at current HEAD with `7a6eb2a4…` as frozen comparison coordinate (156 pattern) | ✓ |
| Exact candidate SHA only | Witnesses byte-identical to sealed v3.23 close, captured at `7a6eb2a4…` | |

| Option | Description | Selected |
|--------|-------------|----------|
| Adopt by reference (Recommended) | Phase 154 protocol adopted wholesale; 160 adds only a thin intake addendum | ✓ |
| Fresh 160 protocol variant | New 160-PROTOCOL.md derived from 154 | |

| Option | Description | Selected |
|--------|-------------|----------|
| 160 phase dir, hash-linked (Recommended) | `evidence/` subfolder, per-item dirs, hash-linked like 158 pattern | ✓ |
| Append into v3.23 archives | Witnesses appended into 158/159 evidence folders | |

| Option | Description | Selected |
|--------|-------------|----------|
| Identity-complete or invalid (Recommended) | Witness without full identity fields does not qualify | ✓ |
| Capture, record gaps honestly | Incomplete captures accepted with gaps recorded | |

**User's choice:** HEAD + pinned ref / Adopt by reference / 160 phase dir / Identity-complete or invalid
**Notes:** User explicitly chose the stricter witness bar over the honest-gap alternative.

---

## Lane contracts format

| Option | Description | Selected |
|--------|-------------|----------|
| One doc, per-lane sections (Recommended) | One 160-CONTRACTS.md, sealed section per lane | ✓ |
| One contract per lane | Five separate sealed files | |

| Option | Description | Selected |
|--------|-------------|----------|
| All fields inline (Recommended) | Signatures, controls, stop bars, capture fields, allowlists, budgets restated per lane | ✓ |
| Lean, reference 154 definitions | Contracts restate only per-lane values | |

| Option | Description | Selected |
|--------|-------------|----------|
| Sealed, amend-by-log (Recommended) | Sealed at write time with content hashes; edits are logged amendments | ✓ |
| Seal at lane plan-phase start | Contracts editable during 160, seal when each lane's plan starts | |

| Option | Description | Selected |
|--------|-------------|----------|
| Include fail-first criteria (Recommended) | Contracts predeclare each lane's fail-first qualification bar | ✓ |
| Budgets and bars only | Fail-first rules stay in the 154 protocol | |

**User's choice:** One doc / All inline / Sealed amend-by-log / Include fail-first criteria
**Notes:** Self-containment preferred so planner/executor need only one doc.

---

## Campaign start depth

| Option | Description | Selected |
|--------|-------------|----------|
| Availability inventory only (Recommended) | Confirm/escalate runner, real PG, storage/quota; no diagnosis attempts | ✓ |
| Inventory + first bounded attempts | Also launch first bounded WAL slots at HEAD | |
| Full campaigns in 160 | Run the full diagnosis campaigns | |

| Option | Description | Selected |
|--------|-------------|----------|
| Confirmed-usable bar (Recommended) | Runner confirmed usable; real PG reachable with version recorded; quota measured | ✓ |
| Listed-only bar | Inventory lists what exists without proving usability | |

| Option | Description | Selected |
|--------|-------------|----------|
| Contract precondition row (Recommended) | Availability gates Phases 161/165 plans via precondition rows | ✓ |
| Manifest only, no gating | Gating left to each lane's plan-phase | |

| Option | Description | Selected |
|--------|-------------|----------|
| Escalate, close honestly (Recommended) | Record escalation; SC4 honestly marked unconfirmed for that lane | ✓ |
| Block until acquired | Phase 160 cannot complete SC4 without confirmed access | |

**User's choice:** Inventory only / Confirmed-usable bar / Contract precondition row / Escalate, close honestly
**Notes:** Matches the carried todo: acquire matching runner and real PG before Phase 161/165 planning.

---

## Step ordering & parallelism

| Option | Description | Selected |
|--------|-------------|----------|
| Strict sequential (Recommended) | Intake → contracts → witnesses → inventory; each completes before next | ✓ |
| Intake gate, then parallel | Contracts/witnesses/inventory parallel after intake | |

**User's choice:** Strict sequential
**Notes:** Cleanest audit trail; matches SC ordering.

---

## Path-mapping resolution form

| Option | Description | Selected |
|--------|-------------|----------|
| Full mapping table (Recommended) | Ledger link → resolved path + re-computed sha256 + verify result per row | ✓ |
| Reachability + critical-subset digests | Digests re-computed only for critical subset | |

**User's choice:** Full mapping table
**Notes:** Every sealed link from the 159-LEDGER resolves to a concrete, hash-checked file.

---

## Freeze sign-off

| Option | Description | Selected |
|--------|-------------|----------|
| Owner sign-off receipt (Recommended) | Freeze counts on explicit owner receipt (159-02 joint-review pattern) | ✓ |
| Commit-only freeze | Agent-committed is enough; owner reviews later | |

| Option | Description | Selected |
|--------|-------------|----------|
| Single joint receipt (Recommended) | One receipt covering manifest + contracts + witnesses + inventory | ✓ |
| Per-step receipts | Receipt after each step (four owner touchpoints) | |

**User's choice:** Owner sign-off receipt / Single joint receipt
**Notes:** Mirrors the 159-02 joint-review precedent.

---

## the agent's Discretion

- Naming and internal section layout of the evidence manifest and contracts files (append-only and hash-linked constraints hold).
- Mechanics of the availability inventory measurement (commands, output format) within the confirmed-usable bar.

## Deferred Ideas

None — discussion stayed within phase scope.
