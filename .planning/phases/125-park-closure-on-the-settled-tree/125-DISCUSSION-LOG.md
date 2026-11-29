# Phase 125: Park Closure on the Settled Tree - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 125-park-closure-on-the-settled-tree
**Areas discussed:** ×3 protocol mechanics, Cause-naming source, Header correction scope, 2829-vs-2832 figure, ×3 + regression gate overlap, Execution mode

---

## ×3 protocol mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| Retry once, restart count | Family red retried ONCE; green re-run restarts the ×3 count (3 consecutive greens required); second consecutive family red = documented/unfixed closure with burst evidence; any other failure stops | ✓ |
| No retry, full restart | Red voids the attempt; cleanest but a burst costs a full extra cycle | |
| Retry counts as green | Weakens "consecutive green" to "green-ish" — risks a verdict the tier doesn't support | |

**User's choice:** Retry once, restart count
**Notes:** Evidence-tolerant, not closure-by-retry; every run/retry transcripted.

---

## Cause-naming source

| Option | Description | Selected |
|--------|-------------|----------|
| Re-verify on settled tree | Each 121 cause re-confirmed by grep/read on the shipped tree (reformat moved coordinates) | ✓ |
| Verbatim from 121 | Fastest, but a stale cite repeats the mistake criterion 1 corrects | |

**User's choice:** Re-verify on settled tree

---

## Header correction scope

| Option | Description | Selected |
|--------|-------------|----------|
| Correct headers + WINDOWS rows | Three park headers corrected in place (annotate-not-rewrite) + WINDOWS.md F1-shape rows | ✓ |
| WINDOWS rows only | Headers stay stale — criterion 1's correction lands nowhere durable | |

**User's choice:** Correct headers + WINDOWS rows
**Notes:** PARK-02 keying: test name, line numbers demoted to hints.

---

## 2829-vs-2832 figure

| Option | Description | Selected |
|--------|-------------|----------|
| Actuals govern | 2832/2801/31/0 supersedes criterion 4's "2829"; record-don't-rewrite (D-124-5 precedent) | ✓ |
| Literal 2829 | Would violate no-skip | |

**User's choice:** Actuals govern

---

## ×3 + regression gate overlap

| Option | Description | Selected |
|--------|-------------|----------|
| Last ×3 run = regression gate | Same suite/flags/tree — no 4th run; verifier still runs its own confirming run | ✓ |
| Fully separate | 5 total full suites of the same tree | |

**User's choice:** Last ×3 run = regression gate

---

## Execution mode

| Option | Description | Selected |
|--------|-------------|----------|
| Executor per wave | 123/124 precedent: proven across 7 waves, deviations documented | ✓ |
| Interactive inline | Slower; low judgment load in this phase | |

**User's choice:** Executor per wave

---

## the agent's Discretion

- Closure row/header wording within the F1-shape convention
- Optional null scratch probes for deterministic reproduction (planner decides)
- Transcript naming within notes/ conventions

## Deferred Ideas

None — discussion stayed within phase scope.
