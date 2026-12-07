# Phase 154: Evidence Intake & Proof Protocol - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-06
**Phase:** 154-Evidence Intake & Proof Protocol
**Areas discussed:** Evidence record layout, Baseline signature content, Protocol doc anchoring, Budget/stop & exception rules

---

## Evidence record layout

| Option | Description | Selected |
|--------|-------------|----------|
| Shared evidence dir | `.planning/milestones/v3.23-phases/154-.../evidence/` — one dir, one record per flake; matches per-phase evidence convention | ✓ |
| Per-chase phase dir | Each chase opens its own record in its phase dir; 154 writes only the protocol | |
| JSON records | Structured JSON like `tdd/red-89-05-task1.json` — machine-comparable, less readable | |

| Option | Description | Selected |
|--------|-------------|----------|
| MD with fixed skeleton | Fixed sections: provenance, signature, archived-red links, cause class, evidence log, disposition | ✓ |
| MD + front-matter | Plus YAML/JSON front-matter the 159 ledger aggregates mechanically | |
| Freeform MD | No enforced structure | |

| Option | Description | Selected |
|--------|-------------|----------|
| Open all 4 in 154 | Records start as provenance+signature only, status `open` | ✓ |
| Template in 154, opened per chase | Chase phases copy skeleton when they start | |

| Option | Description | Selected |
|--------|-------------|----------|
| By requirement ID | FLK-03.md … FLK-06.md, plus UPL-01.md | ✓ |
| By symptom name | `eaddrinuse-35055.md` etc. — readable, needs symptom→requirement mapping | |
| Combined | `FLK-03-eaddrinuse-35055.md` | |

**User's choice:** Shared evidence dir; MD fixed skeleton; open all 4 in 154; named by requirement ID.
**Notes:** None.

---

## Baseline signature content

| Option | Description | Selected |
|--------|-------------|----------|
| Symptom + conditions + provenance | Test file + exact test/assertion, error signature, observed conditions, provenance | ✓ |
| Above + verbatim logs | Also capture stderr/log excerpts verbatim | |
| Minimal pointer | Just test name + error string | |

| Option | Description | Selected |
|--------|-------------|----------|
| Link .planning archives | Link 149/150/151 deferred-items, 152-RESEARCH, 152-DISPOSITION — no CI log mining | ✓ |
| Plus CI run links | Also link CI run URLs / job IDs | |
| Copy excerpts inline | Copy red logs into the evidence dir (self-contained) | |

| Option | Description | Selected |
|--------|-------------|----------|
| Freeze milestone baseline SHA | Single commit frozen in every record; 159 verifies nothing moved | ✓ |
| Per-record SHAs only | Each flake's own observation SHA; no single baseline | |

| Option | Description | Selected |
|--------|-------------|----------|
| Capture fresh baseline run | Run the full suite once now as pre-chase green | |
| Reuse recorded numbers | 3384/3351/0/33, exit 0 from recorded state | ✓ |

**User's choice:** Symptom+conditions+provenance; link .planning archives; freeze milestone baseline SHA; reuse recorded numbers.
**Notes:** None.

---

## Protocol doc anchoring

| Option | Description | Selected |
|--------|-------------|----------|
| PROTOCOL.md in evidence dir | One doc: red/green matching, ×20, first-attempt reds, zero weakening, cause classes, budget/stop | ✓ |
| Inline in CONTEXT.md | No separate file; less discoverable later | |
| Repo docs/ file | `docs/testing/flake-protocol.md` with code | |

| Option | Description | Selected |
|--------|-------------|----------|
| Canonical ref + checker | Chases list PROTOCOL.md in canonical_refs; plan checker verifies fix tasks cite it — no new tooling | ✓ |
| Plus checklist in plans | Also copy protocol rules as checklist into each chase plan | |
| Mechanical enforcement | CI job/script scanning fix diffs — new tooling, own phase | |

| Option | Description | Selected |
|--------|-------------|----------|
| The 4 roadmap classes | test-bug / product-bug / environment-class / unresolved | ✓ |
| 4 classes + confidence | Add high/medium/low confidence per chase | |
| Finer taxonomy | e.g. split environment-class | |

| Option | Description | Selected |
|--------|-------------|----------|
| In PROTOCOL.md | Exception/budget rules written now; chases never renegotiate | ✓ |
| Decide per chase | Rules decided ad hoc | |

**User's choice:** PROTOCOL.md in evidence dir; canonical ref + checker; the 4 roadmap classes; exception rules in PROTOCOL.md.
**Notes:** None.

---

## Budget/stop & exception rules

| Option | Description | Selected |
|--------|-------------|----------|
| Diagnosis cap + stop rule | Cap on diagnosis attempts; stop → exception review, don't grind | ✓ |
| No cap, plan-scoped | Chase runs until its plan is exhausted | |
| Time-boxed | Wall-clock cap per chase | |

| Option | Description | Selected |
|--------|-------------|----------|
| 30 attempts / 2 cycles | ~30 isolated reproduction attempts or 2 session-cycles, whichever first | ✓ |
| 20 attempts | Matches the ×20 number | |
| Per-plan declared cap | Each chase PLAN declares its own budget | |

| Option | Description | Selected |
|--------|-------------|----------|
| Ledger review at 159 | Exceptions reviewed when the ledger assembles | |
| Immediate per-chase review | Owner-review checkpoint (@jmaillot) as soon as the cap is hit | ✓ |
| Auto-close | Close without review if evidence complete | |

| Option | Description | Selected |
|--------|-------------|----------|
| Non-repro = honest close | Closes as `not reproduced in N attempts` / `environment-class` / exception — never silently extended | ✓ |
| Extend then close | Double the attempts before closing | |
| Always exception | Non-reproduction always ends `unresolved` | |

**User's choice:** Diagnosis cap + stop rule (30 attempts / 2 cycles); immediate per-chase owner review; non-repro = honest close.
**Notes:** User chose immediate per-chase review over the batched-at-159 option — exceptions surface as they happen; 159 still aggregates.

---

## Agent's Discretion

- Exact section wording of the record skeleton and PROTOCOL.md prose (structure locked, wording not)
- How the baseline SHA is captured and presented
- Attempt-log formatting within records

## Deferred Ideas

None — discussion stayed within phase scope.
