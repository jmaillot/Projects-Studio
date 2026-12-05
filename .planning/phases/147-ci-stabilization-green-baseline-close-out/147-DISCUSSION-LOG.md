# Phase 147: CI Stabilization & Green-Baseline Close-out - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-05
**Phase:** 147-ci-stabilization-green-baseline-close-out
**Areas discussed:** PATCH ladder root-cause protocol, Lint gate discharge method, Close-out run shape, Other documented flakes scope

---

## PATCH ladder root-cause protocol

| Option | Description | Selected |
|--------|-------------|----------|
| Throwaway trace, keep evidence | Temporary instrumentation run, evidence in phase artifact, instrumentation removed after fix | ✓ |
| Permanent diagnostic hook | Debug hook/structured log kept in the throttle path | |
| Red-test-first reproduction | Pin failing test first (v3.13 red-test pattern), fix until green | |

**User's choice:** Throwaway trace, keep evidence
**Notes:** —

### Fix surface

| Option | Description | Selected |
|--------|-------------|----------|
| Test-only fix | Fix in test file only; server.js throttle untouched | |
| Server fix allowed if proven | Minimal server.js throttle fix permitted only if trace proves genuine defect, byte-pins checked | ✓ |
| Deferred to research | Both surfaces open; researcher/planner decide | |

**User's choice:** Server fix allowed if proven
**Notes:** Test-only preferred; server change gated on trace evidence.

---

## Lint gate discharge method

**Scout finding presented before the question:** `npm run lint` exits 0 and `npx prettier --check .` is clean on current HEAD (verified live in the session, eslint 10.15.0). The 4 accepted eslint errors are stale records — the area shrank to evidence + annotation.

### Evidence depth

| Option | Description | Selected |
|--------|-------------|----------|
| Current-state evidence only | Record green output in artifact; no archaeology | ✓ |
| Trace the discharge commit | Also git-log/bisect which commit fixed the errors | |
| Full config-drift audit | Diff eslint config history to prove no rule weakened | |

**User's choice:** Current-state evidence only

### Annotation form

| Option | Description | Selected |
|--------|-------------|----------|
| Append discharge note | Keep records, append dated note (annotate-not-rewrite) | ✓ |
| Move to historical section | Relocate stale records to a "Historical debt" section | |
| Remove records | Delete stale records entirely | |

**User's choice:** Append discharge note

---

## Close-out run shape

### Run location

| Option | Description | Selected |
|--------|-------------|----------|
| Local run + CI green | Full suite locally with evidence in artifact; CI (incl. docker smoke) independent proof | ✓ |
| CI-only proof | CI run on final commit is the sole close-out proof | |
| Both, same commit | Local run AND full CI run, both linked in artifact | |

**User's choice:** Local run + CI green

### Baseline count

| Option | Description | Selected |
|--------|-------------|----------|
| Sync baseline to observed | Update ROADMAP/PROJECT baseline triple to observed numbers (improve-only) | ✓ |
| 3368 as floor, no edits | Keep 3368/0/32 as minimum bar; record observed in artifact only | |
| Replace constraint triple | Pin exact observed triple in ROADMAP §Constraints | |

**User's choice:** Sync baseline to observed
**Notes:** Phase 146 verifier flagged the 3368 baseline as stale.

---

## Other documented flakes scope

### backup-scheduler handling

| Option | Description | Selected |
|--------|-------------|----------|
| Tolerate + document | No fix; restart per serial-gate protocol if it fires; note as carried debt | |
| Fix in this phase | Same v3.12/v3.13 protocol so the close-out run is clean first try | ✓ |
| Fix only if it blocks | Stabilize only if it fires during an in-phase run | |

**User's choice:** Fix in this phase
**Notes:** Owner override of the earlier milestone deferral — verifier re-confirmed the flake and criterion 2 demands an undisturbed run.

### Fix rigor

| Option | Description | Selected |
|--------|-------------|----------|
| Full protocol, same as ladder | Throwaway trace root-cause, then bounded waits/deterministic sequencing | ✓ |
| Fix-first, root-cause on failure | Check v3.13 overlap-fix regression first; deep root-cause only if quick fix doesn't hold | |
| Full protocol + ×20 proof | Own mini-plan with ×20 isolated proof | (superseded — ×20 chosen for both below) |

**User's choice:** Full protocol, same as ladder

### Isolated proof bar

| Option | Description | Selected |
|--------|-------------|----------|
| ×20 for both | Full v3.13 bar for PATCH ladder AND backup-scheduler | ✓ |
| ×20 ladder, ×10 scheduler | Proportional to criterion text | |
| Close-out run only | No isolated ×N loop; close-out plus confidence re-runs | |

**User's choice:** ×20 for both

---

## the agent's Discretion

- Trace instrumentation mechanics (what to log, where, how the ×N loop is driven) for both flakes
- Concrete stabilization mechanics per test — the trace decides
- Evidence block placement within the phase artifact
- Exact wording of discharge annotations and the synced baseline record

## Deferred Ideas

- Full eslint config-drift audit since v3.18 (declined — over-engineering for a discharge annotation)
- Git archaeology on the discharge commit (declined — current-state evidence suffices)
- tfa-multi-factor T2 flake (owner-deferred in ROADMAP §Constraints; carried debt; must not be silently fixed if it fires)
