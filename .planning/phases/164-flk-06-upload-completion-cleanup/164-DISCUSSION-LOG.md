# Phase 164: FLK-06 Upload Completion & Cleanup - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-08
**Phase:** 164-FLK-06 Upload Completion & Cleanup
**Areas discussed:** Cleanup ownership & ordering, Fail-first evidence rig, Local-vs-CI divergence, Scope of uploadBinary callers

---

## Cleanup ownership & ordering

### Q1: Who owns the partial-file lifetime on overflow; should cleanup be joined to 413 completion?

| Option | Description | Selected |
|--------|-------------|----------|
| uploadBinary, ordered | uploadBinary stays the single owner but the 413 rejection only fires AFTER unlink completes — rejection and artifact-absence become ordered, observable facts. Callers stay untouched. | ✓ |
| Caller-owned cleanup | uploadBinary owns writes, callers own cleanup — each call site gets an explicit finally-unlink. More flexible but three call sites must stay in sync. | |
| Cleanup handle (minimal diff) | Keep fire-and-forget unlink, add a completion handle so tests can await cleanup without changing who owns it. | |

**User's choice:** uploadBinary, ordered
**Notes:** None

### Q2: Ordering between writer close, unlink and the 413 rejection?

| Option | Description | Selected |
|--------|-------------|----------|
| close→unlink→reject | Write stream close → unlink → resolve/reject. The 413 only reaches the caller once the artifact is provably gone; the writer can never be open when cleanup runs. | ✓ |
| reject→unlink (current shape) | Reject 413 immediately, unlink in background with a tracked handle. Preserves response timing, weaker ordering guarantees. | |
| Evidence-decided | Capture the actual chronology first (fail-first), then choose the ordering the evidence supports. | |

**User's choice:** close→unlink→reject
**Notes:** None

### Q3: How should unlink failure (EBUSY, Windows file-lock, CI fs quirk) be surfaced?

| Option | Description | Selected |
|--------|-------------|----------|
| Loud log, same 413 | Unlink failure is logged and the 413 still rejects with the same keyed error — response semantics never change, but the failure is loud in logs and visible to capture evidence. | ✓ |
| Distinct error code | Unlink failure changes the error payload (e.g. cleanupFailed) so tests and callers can distinguish artifact-left-behind cases directly. | |
| Retry then log | Retry the unlink once or twice before logging. | |

**User's choice:** Loud log, same 413
**Notes:** None

### Q4: Should the ordering apply to every early-termination path?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — all paths | Also handle client disconnect mid-stream: writer close + unlink joined there too, same ordering, no partial-file survivor path. | ✓ |
| Overflow paths only | Only overflow-413 and req 'error' paths; early disconnect keeps current behavior — narrower diff, known survivor path remains. | |

**User's choice:** Yes — all paths
**Notes:** None

---

## Fail-first evidence rig

### Q1: What evidence rig captures the fail-first red?

| Option | Description | Selected |
|--------|-------------|----------|
| New upload capture rig | Lightweight instrumented capture around uploadBinary (chronology trace scoped to the upload seam) — like the 163 capture adapter but new and small. | ✓ |
| Extend 156 harness | Reuse the Phase 156 boundary-capture harness extended with upload-chronology fields (163's D-07 pattern). | |
| Throwaway instrumentation | Diagnosis via targeted log timestamps in a throwaway patched tree only — cheaper but weaker repeatability for 20/20 proof. | |

**User's choice:** New upload capture rig
**Notes:** None

### Q2: What identity/chronology fields must the rig record?

| Option | Description | Selected |
|--------|-------------|----------|
| Full chronology trace | Overflow detected (byte count), writer destroy issued/completed, unlink issued/completed, rejection fired — each with monotonic timestamps and stage identity, matching the sealed contract's chronology-identity requirement. | ✓ |
| Contract minimum only | Only the sealed-contract minimum: stage, SHA/ref, CI/server chronology verdict. Less noise, weaker discrimination of pending vs failed cleanup. | |

**User's choice:** Full chronology trace
**Notes:** None

### Q3: What counts as fail-first evidence before the fix (SC1)?

| Option | Description | Selected |
|--------|-------------|----------|
| Historical + fresh red | Historical signature captured as evidence (raw logs, stage-identified) + a fresh reproduced red at HEAD under the sealed qualification — before any uploadBinary change lands. | ✓ |
| Fresh red only | Only the fresh reproduced red counts; historical data is context, not qualification. | |
| Historical only | Historical records suffice; no fresh reproduction — weakest against the sealed contract wording. | |

**User's choice:** Historical + fresh red
**Notes:** None

### Q4: Where do diagnosis and the 20/20 proof slots run?

| Option | Description | Selected |
|--------|-------------|----------|
| SQLite local, CI documented | All diagnosis and proof slots local on SQLite (156/163 precedent, engine-neutral seam); CI divergence handled by mechanism documentation, not CI proof runs. | ✓ |
| Local + CI proof mix | Reserve part of the 20/20 budget for CI runs — costs runner time and flake risk. | |

**User's choice:** SQLite local, CI documented
**Notes:** None

---

## Local-vs-CI divergence

### Q1: How should the divergence mechanism be established (SC3)?

| Option | Description | Selected |
|--------|-------------|----------|
| Instrument both envs | Capture rig instrumented identically on local AND one real CI run (diagnosis only, not proof slots) — mechanism documented from observed facts. | ✓ |
| Local CI-simulation only | Reproduce CI conditions locally and document from the simulation — no real CI diagnosis run. | |
| Analysis-only documentation | Document from first principles + existing logs — cheapest, weakest SC3 evidence. | |

**User's choice:** Instrument both envs
**Notes:** None

### Q2: What form should the SC3 correction take?

| Option | Description | Selected |
|--------|-------------|----------|
| Ordering IS the fix | The ordered close→unlink→reject contract itself is the correction — divergence classes collapse once cleanup ordering is deterministic and observable; document shows why. | ✓ |
| Ordering + env correction | Add an env-specific correction (fs timing, CI tmpdir policy) if diagnosis shows ordering alone doesn't cover the divergence. | |

**User's choice:** Ordering IS the fix
**Notes:** None

### Q3: Where should the divergence mechanism documentation live?

| Option | Description | Selected |
|--------|-------------|----------|
| 164-DIAGNOSIS.md | Dedicated phase-dir diagnosis doc (163 precedent): signature match, chronology capture, mechanism narrative, why UPL-01's disposition is not borrowed — gates the fix. | ✓ |
| Inline in plans | Mechanism documented inside the plans themselves — fewer artifacts, harder to reference as the sealed gate. | |

**User's choice:** 164-DIAGNOSIS.md
**Notes:** None

---

## Scope of uploadBinary callers

### Q1: Should the ordered cleanup contract apply to all uploadBinary callers at once?

| Option | Description | Selected |
|--------|-------------|----------|
| All callers, free ride | All three call sites get the new ordered contract by changing uploadBinary's internals — no per-caller edits, uniform semantics, existing 413 mappings keep working. | ✓ |
| Only flake call site | Only the call site implicated in the flake signature adopts the new contract — narrower footprint but two cleanup semantics coexist. | |

**User's choice:** All callers, free ride
**Notes:** None

### Q2: What proof coverage do the callers need in the 20/20 proof slots?

| Option | Description | Selected |
|--------|-------------|----------|
| Per-caller coverage | Each call site gets at least one ordered-cleanup test: overflow → 413 received AND artifact provably absent after rejection, per caller cap. | ✓ |
| Flake seam only | Only the upload seam from the flake signature; other callers rely on shared uploadBinary unit tests. | |

**User's choice:** Per-caller coverage
**Notes:** None

---

## the agent's Discretion

- Capture-schema field names and rig layout for the upload chronology trace (sealed identity fields required).
- Internal sequencing implementation inside uploadBinary, as long as close→unlink→reject holds on every early-termination path and unlink failure is loud.
- CI diagnosis run authorization/execution within the diagnosis budget, without consuming proof slots.
- Test file organization for per-caller coverage.

## Deferred Ideas

None — discussion stayed within phase scope. UPL-01's disposition remains sealed history only (SC3 forbids borrowing it as proof).
