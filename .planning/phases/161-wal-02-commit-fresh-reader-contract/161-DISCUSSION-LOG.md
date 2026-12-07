# Phase 161: WAL-02 Commit & Fresh-Reader Contract - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 161-WAL-02 Commit & Fresh-Reader Contract
**Areas discussed:** Fix mechanism at the seam, Fail-first evidence strategy, PostgreSQL side of the contract, Proof slot & watch retirement, Contract amendment mechanics, Evidence storage & pg artifacts, Gate & attestation scope, PG unavailability path

---

## Fix mechanism at the seam (round 1)

| Option | Description | Selected |
|--------|-------------|----------|
| Diagnose-then-fix | Researcher first measures why a committed row is invisible, then the adapter change targets the measured cause — honors root-cause-not-mask. | ✓ |
| Tighten pragmas up front | Change connect-time pragmas (synchronous normal→full) without a checkpoint barrier — zero-DDL relaxation flag candidate, may not address the actual mechanism. | |
| Commit-visibility step | Adapter-level commit-completion step guaranteeing visibility before commit() returns — needs a concrete non-checkpoint mechanism to be honest. | |

**User's choice:** Diagnose-then-fix

## Fix mechanism — pragma latitude

| Option | Description | Selected |
|--------|-------------|----------|
| Pragma change allowed if it's the cause | If diagnosis points at commit durability, changing the pragma is the honest fix, flagged at plan-phase per roadmap. | ✓ |
| No pragma change, ever | Adapter code only — pragmas stay exactly as-is regardless of diagnosis outcome. | |
| Fully open, flag per rules | Diagnosis decides freely between code, pragma, or both. | |

**User's choice:** Pragma change allowed if it's the cause

## Fix mechanism — pragma freeze

| Option | Description | Selected |
|--------|-------------|----------|
| Frozen, amend if proven | Pragmas frozen at current values; if diagnosis later requires a change, that's a logged contract amendment (160 D-11 pattern). | ✓ |
| Free adjustment | Planner freely adjusts connect-time pragmas, flagged only in the plan. | |
| Refactor pragma ownership too | Move pragmas into an explicit named adapter setup step. | |

**User's choice:** Frozen, amend if proven

## Fix mechanism — diagnosis-to-fix binding

| Option | Description | Selected |
|--------|-------------|----------|
| Diagnosis note gates the fix | Written diagnosis note (measured cause, evidence rows, why the change targets it) committed as evidence before the fix merges; fix credited only against that note. | ✓ |
| Standard bars suffice | Fail-first + fix + green proof together satisfy the house standard; separate diagnosis record optional. | |
| Owner sign-off on diagnosis | Joint owner review before any adapter byte changes (159-02 pattern). | |

**User's choice:** Diagnosis note gates the fix

## Fix mechanism (round 2) — run location

| Option | Description | Selected |
|--------|-------------|----------|
| Same-machine discipline | Diagnose where the miss actually occurred (local first, CI runner if needed), matching the standing-watch wording. | ✓ |
| CI-first | Diagnose primarily under CI load conditions. | |
| Local-only diagnosis | Local iterate; CI only at the 20/20 proof stage. | |

**User's choice:** Same-machine discipline

## Fix mechanism — instrumentation location

| Option | Description | Selected |
|--------|-------------|----------|
| Harness extension allowed | Diagnosis instrumentation may extend the trace harness's capture fields (env-gated, skipped-by-default preserved); product bytes stay allowlist-confined. | ✓ |
| Out-of-tree diagnostics | Separate diagnostic script outside the product/test tree; trace harness byte-identical until the fix. | |
| No new instrumentation | Only the existing capture fields (D-07 list, no syscall tracing). | |

**User's choice:** Harness extension allowed

## Fix mechanism — Step A–E controls

| Option | Description | Selected |
|--------|-------------|----------|
| Controls immutable | Rollback control, held-snapshot reporting and writer-API-first ordering stay verbatim through the fix — they guard against masking. | ✓ |
| Adjustable via amendment | Controls may be adapted if a control is mismeasuring, with a logged amendment. | |
| Additive controls allowed | New controls may be added alongside the existing three. | |

**User's choice:** Controls immutable

---

## Fail-first evidence strategy — hunt method

| Option | Description | Selected |
|--------|-------------|----------|
| Parameter-space hunt | Use harness tunables (HELD_MS, --test-concurrency=2, HELD_MODE conn/tx) to hunt for the miss — reproduction is evidence. | ✓ |
| Budget-then-honest-negative | If unreproducible within budget, record honest-negative — would repeat the v3.23 non-fix. | |
| 147-interleaving replay | Replay the exact Phase 147 interleaving at candidate SHA with stress amplification. | |

**User's choice:** Parameter-space hunt

## Fail-first — budget governance

| Option | Description | Selected |
|--------|-------------|----------|
| Predeclared hunt budget | Written into the 161 contract addendum before the hunt starts (runs budget, machine, tunable ranges) — no ad-hoc extension. | ✓ |
| Uncapped hunt | Hunt until the signature appears or the owner calls it. | |
| Fixed budget + escalation | One fixed budget; on exhaustion, escalate to owner before further attempts. | |

**User's choice:** Predeclared hunt budget

## Fail-first — run location

| Option | Description | Selected |
|--------|-------------|----------|
| Both machines | Local and CI runner (both CONFIRMED per 160 Amendment 1) — maximizes condition diversity. | ✓ |
| Local-only hunt | Local for the hunt; CI reserved for proof slots. | |
| CI-first hunt | CI first, per the standing-watch trigger wording. | |

**User's choice:** Both machines

## Fail-first — qualification bar

| Option | Description | Selected |
|--------|-------------|----------|
| Sealed bar verbatim | Qualifies only under the sealed fail-first bar (freshReader.count === 0, writer-confirmed commit, controls green, identity-complete); stop-bar hit invalidates. | ✓ |
| Looser for diagnosis | Any fresh-reader stale observation with writer confirmation qualifies, even with control misbehavior. | |
| Case-by-case | Qualification decided at joint review rather than predeclared. | |

**User's choice:** Sealed bar verbatim

---

## PostgreSQL side — harness shape

| Option | Description | Selected |
|--------|-------------|----------|
| One harness, two backends | Extend the existing trace harness with a pg backend mode (same Step A–E discipline, engine-parameterized). | ✓ |
| Separate pg harness | Dedicated pg harness; SQLite harness stays as-is. | |
| Adapter tests only | Prove pg visibility through existing adapter tests. | |

**User's choice:** One harness, two backends

## PostgreSQL side — facet parity

| Option | Description | Selected |
|--------|-------------|----------|
| Full 4-facet parity | Same four verified facets on pg: read-your-writes, fresh visibility, held snapshots, rollback — each separately per engine. | ✓ |
| Reduced pg facets | Fresh visibility + rollback on pg; held-snapshot documented as MVCC-normal. | |
| Miss-signature only | Mirror only the fresh-visibility miss signature on pg. | |

**User's choice:** Full 4-facet parity

## PostgreSQL side — backend requirement

| Option | Description | Selected |
|--------|-------------|----------|
| Real PG, escalate if missing | Real non-matrix PostgreSQL per 160 D-14 bar; if still unreachable (160 inventory: owner-gated escalation), escalate per D-15/D-16 rather than substitute. | ✓ |
| Real PG, matrix fallback | Matrix/embedded PG acceptable with a recorded substitution note. | |
| Matrix PG acceptable | Accept CI matrix PG for all pg proof slots. | |

**User's choice:** Real PG, escalate if missing

## PostgreSQL side — proof budget

| Option | Description | Selected |
|--------|-------------|----------|
| Same bar both engines | Same 20/20 no-retry budget and sealed signature bar on pg as on SQLite. | ✓ |
| Asymmetric budgets | SQLite carries 20/20 miss-relevant slots; pg carries lighter parity proof. | |
| Planner decides | Budgets per engine decided at plan-phase from harness runtime cost. | |

**User's choice:** Same bar both engines

---

## Proof slots — structure

| Option | Description | Selected |
|--------|-------------|----------|
| Named slots, 158 naming | WAL-SEQ and WAL-PAIR as separate named slots, 20/20 first-attempt, zero retries — 158 harness output naming so ledger closure is mechanical. | ✓ |
| Combined single run | One combined 20-run proof covering both sequences and pairs. | |
| Planner decides | Slot composition decided at plan-phase from diagnosis findings. | |

**User's choice:** Named slots, 158 naming

## Watch retirement — record & closure

| Option | Description | Selected |
|--------|-------------|----------|
| 161 records, 167 closes | Retirement recorded in 161 phase artifacts with exact-SHA proof and verbatim trigger; Phase 167's ledger marks WAL-02 `fixed` and retires the watch — append-only. | ✓ |
| 167-only retirement | Watch retirement happens only at Phase 167 close. | |
| Owner receipt at 161 | Owner sign-off at 161's UAT explicitly retires the watch. | |

**User's choice:** 161 records, 167 closes

## Watch retirement — cohort discipline

| Option | Description | Selected |
|--------|-------------|----------|
| Cohorts stay separate | Fresh proof normals reported separately from historical 40+4 and Phase 158's 40 (158-ROUTE-WAL:74). | ✓ |
| Merge cohorts | One cumulative record for the retirement row. | |

**User's choice:** Cohorts stay separate

## Protocol adoption

| Option | Description | Selected |
|--------|-------------|----------|
| Adopt 154 by reference | Phase 154 protocol + sealed fail-first bar stay the final authority; retirement row cites them by reference with exact SHAs. | ✓ |
| New addendum | A new 161-specific protocol addendum sealed before the fix. | |
| Adjust as needed | Protocol adjustments if harness extension changes run identity fields. | |

**User's choice:** Adopt 154 by reference

---

## Contract amendment mechanics — form

| Option | Description | Selected |
|--------|-------------|----------|
| 161 addendum file | One `161-CONTRACT-ADDENDUM.md` (160 Amendment 1 pattern) with append-only rows and content hashes; sealed 160 lane text untouched. | ✓ |
| Amend 160-CONTRACTS.md | Amendments appended directly into 160-CONTRACTS.md as numbered amendment sections. | |
| Context-only | 161 decisions live only in 161-CONTEXT.md; no formal contract artifact. | |

**User's choice:** 161 addendum file

## Contract amendment mechanics — sealing

| Option | Description | Selected |
|--------|-------------|----------|
| Sealed like 160 | Sealed at write time (content sha256 recorded in evidence manifest); later changes are logged amendments. | ✓ |
| Seal at fix merge | Addendum editable until the phase's fix merges, then seals. | |
| No sealing | Only the 160 contract is sealed. | |

**User's choice:** Sealed like 160

## Contract amendment mechanics — sign-off

| Option | Description | Selected |
|--------|-------------|----------|
| Joint owner receipt | One joint owner sign-off receipt at phase end covering addendum + evidence (160 D-19 pattern). | ✓ |
| No owner receipt | UAT verification and ledger records suffice. | |
| Conditional receipt | Receipt only if the fix touches contract-relevant values (pragma change). | |

**User's choice:** Joint owner receipt

---

## Evidence storage — layout

| Option | Description | Selected |
|--------|-------------|----------|
| Engine-tagged evidence dirs | `evidence/` subfolder under 161 phase dir, per-item hash-linked dirs; pg artifacts in engine-tagged sibling dirs (`pg/` vs `sqlite/`) so cohorts and engines never mix. | ✓ |
| Flat, fields-only | Single flat evidence dir; engine identity carried only as JSONL fields. | |
| External storage + digests | pg evidence outside the repo with digests recorded in the manifest. | |

**User's choice:** Engine-tagged evidence dirs

## Evidence storage — indexing

| Option | Description | Selected |
|--------|-------------|----------|
| One manifest, all rows | One 161-EVIDENCE-style manifest with engine, machine, cohort, sha256 per row — hunt hits, diagnosis rows and proof slots all append-only rows. | ✓ |
| Split manifests | Separate manifests for hunt log, diagnosis note, proof records. | |
| Proof-only manifest | Manifest only for proof slots; hunt logs stay raw. | |

**User's choice:** One manifest, all rows

## Evidence storage — identity bar

| Option | Description | Selected |
|--------|-------------|----------|
| Identity-complete, strict | Same bar as 160 D-08 — a run without full identity fields is invalid, not accepted; no honest-gap captures. | ✓ |
| Strict for proof only | Identity fields required for proof slots only; hunt runs looser. | |
| Strict + reconstruction | Strict but missing fields may be reconstructed from context with a note. | |

**User's choice:** Identity-complete, strict

---

## Gate & attestation — ordinary gate

| Option | Description | Selected |
|--------|-------------|----------|
| Full ordinary gate | 3384/3351/0/33 baseline held, exit 0, exact skip-multiset check, lint/format/build green, D-06 attestation EMPTY — same bar as every fix lane. | ✓ |
| Scoped tests + final gate | WAL-scoped tests per phase; full suite only at Phase 167. | |
| Full suite, multiset at 167 | Full suite but skip-multiset check only at Phase 167. | |

**User's choice:** Full ordinary gate

## Gate & attestation — attestation + allowlist

| Option | Description | Selected |
|--------|-------------|----------|
| Attestation + allowlist both | Exact-SHA product-byte attestation plus the sealed allowlist (db-adapter.mjs seam + trace harness) both enforced. | ✓ |
| Allowlist only | Attestation adds nothing since product bytes change in this lane anyway. | |
| Attestation only | Allowlist treated as advisory. | |

**User's choice:** Attestation + allowlist both

## Gate & attestation — pg qualification

| Option | Description | Selected |
|--------|-------------|----------|
| pg runs in phase qual | pg proof runs are part of the phase's own qualification (per-engine 20/20), distinct from the SQLite-backed ordinary suite gate. | ✓ |
| Evidence-only pg runs | pg runs recorded as evidence but not gating the phase. | |
| Dual-engine ordinary gate | pg runs wired into CI so the ordinary gate runs both engines from now on. | |

**User's choice:** pg runs in phase qual

---

## PG unavailability — path

| Option | Description | Selected |
|--------|-------------|----------|
| Escalate, honest partial | Stop-and-escalate per 160 D-15/D-16: record escalation, close phase honestly with pg facet of SC2 marked UNMET; owner decides acquisition. SQLite side may complete. | ✓ |
| Hard block | Phase blocks entirely until real PG is available. | |
| Substitute + ratify | Matrix/container PG with recorded substitution, flagged for owner ratification. | |

**User's choice:** Escalate, honest partial

## PG unavailability — escalation timing

| Option | Description | Selected |
|--------|-------------|----------|
| Early plan-phase check | Escalation raised at plan-phase right after the availability re-check, not discovered mid-execution (160 D-15 gating). | ✓ |
| Escalate at failure | Escalate only when the pg slots actually fail to run. | |
| Continuous probing | Periodic re-probe throughout the phase; escalate on first confirmed unavailability. | |

**User's choice:** Early plan-phase check

## PG unavailability — SQLite split

| Option | Description | Selected |
|--------|-------------|----------|
| SQLite proceeds, pg open | SQLite-side fix and proof complete (the WAL defect's home); pg parity rows stay honestly open, consumed by Phase 167 ledger with escalation recorded. | ✓ |
| No partial completion | The whole fix waits; the contract is dual-engine by definition. | |
| Retire only on full parity | SQLite proceeds but watch retirement cannot be recorded until pg parity lands. | |

**User's choice:** SQLite proceeds, pg open

---

## the agent's Discretion

- Exact tunable ranges and run counts inside the predeclared hunt budget — chosen from diagnosis knowledge, predeclared before the hunt.
- Internal layout of the pg backend mode in the trace harness, preserving Step A–E discipline and engine-parameterization.
- WAL-SEQ/WAL-PAIR slot-to-engine distribution and evidence dir naming details under the engine-tagged pattern.

## Deferred Ideas

None — discussion stayed within phase scope.
