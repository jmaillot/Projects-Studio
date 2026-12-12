# Phase 175: Integrated Gate Re-Freeze & Release - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-12
**Phase:** 175-Integrated Gate Re-Freeze & Release
**Areas discussed:** Gate run conditions, Skip reconciliation record, Byte-identity proof, Release mechanics, Prediction construction, Failure handling, D-06 attestation edge, STATE.md baseline refresh

---

## Gate run conditions

| Option | Description | Selected |
|--------|-------------|----------|
| Single undisturbed run | v3.26 precedent: one undisturbed run with duration recorded; no other sessions/worktrees active | ✓ |
| Run with light parallel work | Observation run but allow light parallel work during the run | |
| Conditions noted as-is | No hard quiet-period rule; conditions recorded as they were | |

**User's choice:** Single undisturbed run
**Notes:** —

## Candidate SHA snapshot

| Option | Description | Selected |
|--------|-------------|----------|
| Snapshot SHA pre-run | Capture HEAD before the gate starts; the run measures exactly that commit | ✓ |
| SHA recorded post-run | Record the SHA when writing the gate row | |

**User's choice:** Snapshot SHA pre-run

## Record-before-tag ordering

| Option | Description | Selected |
|--------|-------------|----------|
| Seal then tag | All records written before the tag is created; tagged commit = measured candidate | ✓ |
| Tag then record | Faster to publish; published tag briefly lacks its gate row | |

**User's choice:** Seal then tag

---

## Skip reconciliation record

| Option | Description | Selected |
|--------|-------------|----------|
| MILESTONES.md primary | Full reconciliation in MILESTONES.md v3.27 close entry; STATE.md one-line gate row | ✓ |
| STATE.md primary | Full allowance text in STATE.md; MILESTONES.md summarizes | |
| Dedicated evidence file | e.g. v3.27-GATE.md under .planning/milestones/ | |

**User's choice:** MILESTONES.md primary

## Reconciliation semantics

| Option | Description | Selected |
|--------|-------------|----------|
| Verify frozen allowance | Verify observed multiset matches frozen +2/−1 (digest 7b68e6aa…); no re-wording if unchanged | ✓ |
| Re-word allowance line | Re-derive and re-word even if counts unchanged | |

**User's choice:** Verify frozen allowance

## On skip-multiset delta

| Option | Description | Selected |
|--------|-------------|----------|
| Stop on any delta | Halt for per-file attribution and fresh allowance text | ✓ |
| Absorb named new skips | Absorb new skips into the allowance with updated text | |

**User's choice:** Stop on any delta

---

## Byte-identity proof

| Option | Description | Selected |
|--------|-------------|----------|
| Once, pre-tag | File count + digest recorded once, pre/post cmp silent (v3.26 pattern) | ✓ |
| Pre-tag and post-publish | Proof re-run after docker-publish | |

**User's choice:** Once, pre-tag

## Digest method

| Option | Description | Selected |
|--------|-------------|----------|
| Same method as v3.26 | find \| sort \| hash over .planning/milestones/ | ✓ |
| New method | Different/improved hashing, documented | |

**User's choice:** Same method as v3.26

---

## Version bump placement

| Option | Description | Selected |
|--------|-------------|----------|
| Bump in seal commit | Gate row + STATE.md + package.json bump together; tag points at that single commit | ✓ |
| Separate bump commit | Evidence-only seal commit; bump just before tagging | |

**User's choice:** Bump in seal commit

## Tag name

| Option | Description | Selected |
|--------|-------------|----------|
| v3.27 | Minor bump, patch-free scheme | ✓ |
| v3.27 explicitly minor | Same number, confirming minor intent | |

**User's choice:** v3.27

## Publish conclusion record

| Option | Description | Selected |
|--------|-------------|----------|
| Follow-up commit to MILESTONES.md | Verbatim gh run list conclusion appended to v3.27 close entry after the job finishes | ✓ |
| VERIFICATION doc only | MILESTONES.md stays sealed | |

**User's choice:** Follow-up commit to MILESTONES.md

---

## Prediction construction

| Option | Description | Selected |
|--------|-------------|----------|
| Baseline + counted new cases | 3576/3542/0/34 + exact counts of milestone's new test files, counted from diff vs v3.26 close | ✓ |
| Collected-count pre-scan | Prediction from a vitest collect pre-scan | |

**User's choice:** Baseline + counted new cases

## On quadruple mismatch

| Option | Description | Selected |
|--------|-------------|----------|
| Stop and attribute | Halt the seal; attribute every case delta per file before any re-run | ✓ |
| One confirmation re-run | Re-run once; attribute only if second run confirms | |

**User's choice:** Stop and attribute

---

## On gate/lint/format/build non-zero

| Option | Description | Selected |
|--------|-------------|----------|
| Halt, no partial seal | No partial record, no tag; failure diagnosed as its own work | ✓ |
| Document and postpone | Record as-is, release postponed | |

**User's choice:** Halt, no partial seal

## On docker-publish failure

| Option | Description | Selected |
|--------|-------------|----------|
| Record and stop | Verbatim record, no retag/force-push/deletion | ✓ |
| Retag after fix | Would need an owner exception (AGENTS.md forbids tag reuse/moves) | |

**User's choice:** Record and stop

---

## D-06 attestation edge

| Option | Description | Selected |
|--------|-------------|----------|
| Record, claim not-empty, stop | New signature recorded verbatim; D-06 NOT-EMPTY; seal stops for diagnose-first | ✓ |
| Record and continue | Signature noted as follow-up work item | |

**User's choice:** Record, claim not-empty, stop

---

## STATE.md baseline refresh

| Option | Description | Selected |
|--------|-------------|----------|
| Refresh in seal commit | Baseline line updated to cite v3.27 freeze (SHA, quadruple, digest) | ✓ |
| Leave as v3.26 | Only MILESTONES.md records the new freeze | |

**User's choice:** Refresh in seal commit

## REQUIREMENTS.md house standard

| Option | Description | Selected |
|--------|-------------|----------|
| One-line reminder | Close entry notes the next milestone's house standard must cite v3.27 numbers | ✓ |
| Edit REQUIREMENTS.md now | Update the house-standard paragraph in this phase | |

**User's choice:** One-line reminder

---

## the agent's Discretion

- Exact prose shape of the v3.27 close entry (following the v3.26 entry as the template)
- Exact digest command invocation (same method family as v3.26)
- Exact wording of the one-line REQUIREMENTS reminder in the close entry

## Deferred Ideas

None — discussion stayed within phase scope.
