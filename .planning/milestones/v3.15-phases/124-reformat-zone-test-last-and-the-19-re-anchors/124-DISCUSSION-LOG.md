# Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 124-reformat-zone—test/-last,-and-the-19-re-anchors
**Areas discussed:** 19 re-anchors estimate vs measured, Commit shape, Gate cadence + contention flake handling, FMT-09 audit mechanics, 2829-vs-2832 baseline figure, 123-repair regression sweep, Execution mode

---

## 19 re-anchors: estimate vs measured

| Option | Description | Selected |
|--------|-------------|----------|
| Measure-first contract | Research scratch-formats test/, records the exact failing-assertion list; that list is the contract; "19" annotated as estimate if actuals differ (D-122-6 precedent) | ✓ |
| Literal 19 with deviation protocol | Hard-code 19, deviation protocol if actuals differ — invites forced fit | |

**User's choice:** Measure-first contract
**Notes:** Summary lists every re-anchor with its repair class per criterion 1; null result recorded with transcript evidence if zero.

---

## Commit shape

| Option | Description | Selected |
|--------|-------------|----------|
| Single zone commit | One style(124-01) over all 168 files — ROADMAP's singular "test/ zone", one gates cycle, one diff audit | ✓ |
| Sub-splits | 2–4 sub-commits by directory — more attributable, but N gates cycles and weakens the "one zone" framing | |

**User's choice:** Single zone commit
**Notes:** Repairs precede as fix(124-01-a) so the style commit is pure reflow; purity via round-trip proof (123 precedent).

---

## Gate cadence + contention flake handling

| Option | Description | Selected |
|--------|-------------|----------|
| One-retry for named parks | Red gate on a documented park-family test (backup-scheduler :160, restore-overwrite lock) re-runs ONCE; second consecutive red = STOP; any other failure stops immediately | ✓ |
| No retries, stop on any red | Literal but stalls on documented environmental flakes | |
| ×3 retries for parks | Approaches the forbidden retry-as-closure pattern (park records say no retry) | |

**User's choice:** One-retry for named parks
**Notes:** Every retry transcript goes to notes/; parks still close only in 125 on their own evidence tier.

---

## FMT-09 audit mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| Mechanical diff audit + FMT-09 in 124 | Criterion 3 = enumerated new regex literals classified (re-anchor vs value-edit vs .* widen) + .skip count 3 anchor; FMT-09 milestone-wide git diff -w runs at 124 end | ✓ |
| FMT-09 deferred to 125 | Fails the letter of criterion 5 | |

**User's choice:** Mechanical diff audit + FMT-09 in 124
**Notes:** Per-commit `git diff -w` non-emptiness superseded by round-trip proof; the milestone-wide check runs once so 125 inherits a clean tree.

---

## 2829-vs-2832 baseline figure

| Option | Description | Selected |
|--------|-------------|----------|
| Actuals govern | 2832/2801/31/0 is the contract; "2829" annotated, record-don't-rewrite (D-123-6 / 122 override precedent) | ✓ |
| Reconcile to literal 2829 | Would mean excluding legit tests — violates no-skip | |

**User's choice:** Actuals govern

---

## 123-repair regression sweep

| Option | Description | Selected |
|--------|-------------|----------|
| Full sweep in research | Scratch-format test/, run the 11 host files + pins, record which matchers survive; re-broken ones join the measured list | ✓ |
| Trust tolerance, no pre-sweep | Risk: unplanned repair mid-execution | |

**User's choice:** Full sweep in research
**Notes:** Evidence transcript in notes/, house Format 2.

---

## Execution mode

| Option | Description | Selected |
|--------|-------------|----------|
| Executor per wave, like 123 | Tracer plan (scratch + measured list + sweep), then repair/zone/proofs per wave; proven 5/5 this milestone | ✓ |
| Interactive inline | Tighter control, much slower | |

**User's choice:** Executor per wave, like 123

---

## the agent's Discretion

- Wave decomposition (planner decides; 123's five-plan shape need not be replicated)
- Exact repair shapes per site (FMT-06: strategy only)
- Scratch-file locations/cleanup (always `--config .prettierrc.json` explicit)

## Deferred Ideas

None — discussion stayed within phase scope.
