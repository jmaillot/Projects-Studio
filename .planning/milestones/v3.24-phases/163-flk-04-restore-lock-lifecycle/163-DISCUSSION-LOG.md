# Phase 163: FLK-04 Restore Lock Lifecycle - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 163-FLK-04 Restore Lock Lifecycle
**Areas discussed:** Lock owner identity, Release boundary, Fail-first evidence rig, Engine scope

---

## Lock owner identity

### Question 1 — How should the lock owner be identified?

| Option | Description | Selected |
|--------|-------------|----------|
| Attempt token | Unique run/generation token per attempt; release only clears its own token; minimal change inside sealed allowlist | ✓ |
| userId + generation | Generation counter column bumped per claim; touches DDL-adjacent schema (156 history: no DDL near the lock) | |
| In-process handle | Keep userId claimant, return claim row identity in-memory; weaker durability across restart | |

**User's choice:** Attempt token
**Notes:** Current `releaseRestoreLock(userId)` CAS matches by userId — same-user attempts can free each other's lock.

### Question 2 — What backs the attempt token?

| Option | Description | Selected |
|--------|-------------|----------|
| restore_runs.id | Token = attempt's restore_runs row id; SC1 join falls out; no new identifier namespace | ✓ |
| Fresh UUID per claim | Independent of restore_runs; works pre-run-row but adds second id to join | |
| You decide | Researcher/planner pick by call-site ordering | |

**User's choice:** restore_runs.id

### Question 3 — Expose lock identity at refusal sites?

| Option | Description | Selected |
|--------|-------------|----------|
| Expose identity | 409 responses include claim token + claimed_at; supports SC1 discrimination | ✓ |
| Keep opaque | Identity stays diagnosis-internal via trace capture | |

**User's choice:** Expose identity

---

## Release boundary

### Question 1 — Where does release join the attempt lifecycle?

| Option | Description | Selected |
|--------|-------------|----------|
| In-process finally | Every attempt path releases its own token via finally/exit gate; boot sweep = crash backstop only | ✓ |
| Lease/timeout | claimed_at expiry with periodic re-check; timing element is indeterminate-prone per 156 history | |
| Status quo + sweep | Release only at current call sites; smallest diff, mid-process hang window stays open | |

**User's choice:** In-process finally

### Question 2 — Boot sweep semantics with tokens?

| Option | Description | Selected |
|--------|-------------|----------|
| Dead-run-only sweep | Sweep releases only tokens matching genuinely dead restore_runs rows; never a live run's claim | ✓ |
| Keep blanket sweep | Current semantics (any non-null claim at boot) | |
| You decide | Trace sweepStaleRestoreRuns call sites first | |

**User's choice:** Dead-run-only sweep

### Question 3 — What happens when release loses the CAS?

| Option | Description | Selected |
|--------|-------------|----------|
| Loud failure | changes=0 logged and surfaced 409-style in-request; SC1 requires "ineffective release" to be discriminated | ✓ |
| Silent best-effort | Logged only; "ineffective release" stays invisible to evidence | |

**User's choice:** Loud failure

---

## Fail-first evidence rig

### Question 1 — How is the fail-first :882 evidence captured?

| Option | Description | Selected |
|--------|-------------|----------|
| Reuse 156 rig | captureLock adapter + capture.patch + reader-preload + classification rules as-is; add token-identity fields | ✓ |
| New harness | Fresh witness harness scoped to token model; costs budget, loses calibrated precedent | |
| Reuse + light capture | Classification vocabulary only, no overlay unless documented gap | |

**User's choice:** Reuse 156 rig

### Question 2 — Does the red gate the fix?

| Option | Description | Selected |
|--------|-------------|----------|
| Red first, then fix | Qualifying identity-complete red captured before any token-model change; diagnosis note gates fix (161 D-04 pattern) | ✓ |
| Fix first, confirm after | Riskier: unreproducible red post-fix leaves SC1 with nothing to join | |

**User's choice:** Red first, then fix

### Question 3 — Witness strictness?

| Option | Description | Selected |
|--------|-------------|----------|
| Identity-complete | Full identity join required (run/token, claim CAS, committed release, actual :882 read, in-process completion); no honest gaps | ✓ |
| Honest-gap allowed | Partial captures qualifying when flagged; weakens SC1 join | |

**User's choice:** Identity-complete

---

## Engine scope

### Question — Which engines run hunt and proof slots?

| Option | Description | Selected |
|--------|-------------|----------|
| SQLite only | Matches 156 precedent (D-02/D-19); CAS engine-neutral by design (D-89-31) so token change is provably engine-agnostic | ✓ |
| Both engines | 161-style bar; costs budget; depends on PG availability (owner-gated in 160 inventory) | |
| SQLite + PG bonus | PG slots opportunistic additive evidence, never gating | |

**User's choice:** SQLite only

---

## the agent's Discretion

- Capture-schema field names for added token-identity fields in the 156 harness.
- Internal structure of the finally/exit release gate (all paths covered, loud CAS-loss).
- Dead-run-only sweep liveness determination (status check vs token join).

## Deferred Ideas

None — discussion stayed within phase scope. FLK-05 explicitly separate per SC3.
