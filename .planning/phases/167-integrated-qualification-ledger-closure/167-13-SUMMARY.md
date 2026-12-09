---
phase: 167-integrated-qualification-ledger-closure
plan: 13
subsystem: qualify
tags: [sc1, audit, proof-gate, seal, honest-refusal, causality, tap, raw-logs, cohort-separation]

# Dependency graph
requires:
  - phase: 167-09
    provides: the sealed read-only four-lane auditor scripts/qualify/audit-sc1.mjs (pinned CLI --all --candidate --out)
  - phase: 167-10/167-12
    provides: the live seal 85c66bdd6e0db0dd68c428e7245a710e438004b4 (167-SEAL.json) and the sealed proof-gate.mjs `proof` aggregate verb
  - phase: 167-11/167-12
    provides: the three requalified lane batches (proof-wal02.jsonl 80, proof-flk04.jsonl 20, proof-flk06.jsonl 20) and the 161/163/164 historical rows the audit reads
provides:
  - evidence/sc1-audit.jsonl + sc1-audit.md — the honest SC1 record at the sealed candidate: 4 lane verdicts, 160 per-slot rows, d89-01 audit-only slots:0, three lanes "does not hold" (119/160 slots refused)
  - The governing adjudication 167-12 asked for: the dual-candidate record does NOT pass — cohortKey refuses requal rows keyed to superseded candidates (T-167-24)
  - The honest-refusal receipt of the `proof` aggregate: exit 1, PROOF_AGGREGATE_REFUSED, zero verdict rows appended (manifest untouched)
affects: [167-14 (ledger close — must not run before the owner ruling), 167-15 (close amendments), gsd-verify-work]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
actuals:
  tokens: 20500    # chars/4 over the realized diff (238 inserted lines: sc1-audit.jsonl 72,859 B + sc1-audit.md 9,058 B)
  tasks: 2
  commits: 2
plan_head_before: 184c9e016fdce1746009130dc3316f837a1723b7
plan_head_after: 99dd2a69

# Tech tracking
tech-stack:
  added: []
  patterns: [honest-refusal-is-inspectable (auditor writes both outputs on exit 1), refusal-never-a-warning (T-167-24 cohortKey), read-only-audit-cannot-warm-a-flake]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/sc1-audit.jsonl
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/sc1-audit.md
  modified: []

key-decisions:
  - "The audit was run exactly as pinned (--all --candidate 85c66bdd… --out evidence/) and its refusal is the product: per the plan's own Task 1 rule the report says does-not-hold for the failing lanes and the task STOPS — no re-launch, no substitution of another lane's rows, no waiver invented."
  - "Dual-candidate adjudication (the ruling 167-12 flagged for this plan): the mixed-candidate record does NOT pass. The sealed auditor refuses every 167-requal-* row keyed to a superseded candidate (flk-04/flk-06 → eec70750…, wal-02 batch → 43b7792a… vs the audited seal 85c66bdd…) — T-167-24 makes this a refusal, never a warning. A single-candidate re-key would require rewriting sealed evidence rows, which this plan's constraints forbid (zero non-planning bytes) and which needs a fresh owner-ratified supersession."
  - "163 raw-log gap (ledger entry 19): the plan defines no waiver path, so none was applied — the 20 historical flk-04 slots are honestly rawPresent:false with explicit reasons."
  - "Two further refusal classes were discovered and reported, not improvised around: (a) 59 of 161's retained wal-02 stdouts are spec-reporter console output (✔ lines), which the sealed TAP parser honestly reads as zero points; (b) the 167-11/12 batch rows record rawPath evidence-dir-relative while the sealed auditor resolves row paths against the repo-root default — the bytes exist and sha-re-match under the evidence dir (verified: e2a2ea86… re-matched), so the refusal is a base-path seam, not missing evidence."

patterns-established:
  - "A halted audit is still durable evidence: sc1-audit.jsonl/md carry every refusal reason verbatim so the owner rules on named facts"

requirements-completed: []  # QUAL-01/QUAL-02 are NOT complete — the audit refuses; do not mark.

coverage:
  - id: D1
    description: "SC1 four-lane audit executed at the sealed candidate with per-slot rows and per-lane verdicts written (honest refusal recorded, inspectable)"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "node scripts/qualify/audit-sc1.mjs --all --candidate 85c66bdd… --out .planning/phases/167-integrated-qualification-ledger-closure/evidence/ → exit 1 (designed refusal), 4 lane rows + 160 slot rows + audit-only §D89-01 written"
        status: pass
    human_judgment: false
  - id: D2
    description: "qualify --stage proof aggregate verdict (120 slots, 3 lanes, audit holds) at the sealed candidate"
    requirement: QUAL-02
    verification:
      - kind: other
        ref: "npm run qualify -- proof --candidate 85c66bdd… --audit sc1-audit.jsonl → PROOF_AGGREGATE_REFUSED exit 1, manifest delta 0, no proof-verdict row"
        status: fail
    human_judgment: true
    rationale: "No verdict exists to verify — the sealed gate honestly refuses on the current sealed evidence (superseded-candidate keying + audit non-holds). Producing a verdict requires an owner-ratified route (re-key / waiver / re-scope) before re-execution; automation cannot and must not manufacture one."

# Metrics
duration: 64min
completed: 2026-12-09
status: halted
---

# Phase 167 Plan 13: SC1 Four-Lane Audit + Proof Aggregate Summary

**SC1 answered honestly at the sealed candidate 85c66bdd: the audit REFUSES — wal-02/flk-04/flk-06 do not hold (119/160 slots refused across four named refusal classes), d89-01 passes audit-only, and the `proof` aggregate receipted its refusal with zero verdict rows appended; per the plan's own rule the task stopped, leaving the inspectable refusal record for the owner's ruling.**

## Performance

- **Duration:** 64 min
- **Started:** 2026-12-09T20:52:39Z
- **Completed:** 2026-12-09T21:56:40Z
- **Tasks:** 2/2 executed (Task 2 executed to its own designed refusal — no verdict row, by the tool's contract)
- **Files modified:** 2 created (sc1-audit.jsonl, sc1-audit.md)

## Accomplishments

- **Task 1 (executed, halted at its designed stop):** ran the sealed `audit-sc1.mjs --all --candidate 85c66bdd…` against the live evidence tree. Both outputs written (an honest refusal must be inspectable): 4 `sc1-audit-lane` rows + 160 `sc1-audit` slot rows. Every per-slot row carries its full refusal reasons; the report names each lane's causality verdict in words and the literal `audit-only` §D89-01 section. d89-01 passes exactly as designed: `slots:0, auditOnly:75`, no causality claimed, never counted in a slot denominator.
- **Task 2 (executed to its designed refusal):** ran the pinned `npm run qualify -- proof --candidate 85c66bdd… --audit sc1-audit.jsonl`. `PROOF_AGGREGATE_REFUSED`, exit 1 — every requal cohort row keyed to a superseded candidate (80×43b7792a, 40×eec70750) plus all three audit lane verdicts not-holds. Manifest verified untouched: 19 lines before and after, `proof-verdict` rows: 0. The scoping the plan demanded holds — the aggregate refuses rather than emitting a verdict it cannot prove.

## The refusal taxonomy (all facts sealed-tool-observed, none improvised around)

| # | Lane | Slots refused | Class | Detail |
|---|------|--------------|-------|--------|
| 1 | wal-02 | 59/80 | selectorVerified | 59 of 161's retained stdouts are spec-reporter console output (`✔ name`), not TAP `ok N -` lines — the sealed parser reads zero points. rawPresent 80/80 re-match, firstExitIntegrity 80/80, causality **holds** |
| 2 | flk-04 | 20/40 | rawPresent | 20 historical 163 slots: digest-only `stdoutSha256` matches nothing under the lane raw root — the unrecoverable-raw-logs gap (167-09 ledger entry 19). Plan defines no waiver; none applied |
| 3 | flk-04 + flk-06 | 40 (20+20) | three bars each | requal rows: `rawPath` recorded evidence-dir-relative (`proof/flk-04/…`) resolves missing under the auditor's repo-root default (bytes exist + sha re-match under the evidence dir — verified), selector then refused as untrusted, and cohortKey keyed to eec70750… ≠ the audited seal (T-167-24 refusal). flk-06's 20 historical 164 rows pass fully (embedded rawTail) |
| 4 | d89-01 | 0 | — | audit-only passes as designed |

Causality holds on every proof lane (wal-02 operands witness, flk-04 clean-release/tokenBinding, flk-06 fixContractOrderHolds/instrumented) — the refusals are all in the per-slot assurance bars, not the causal chains.

## Task Commits

1. **Task 1: SC1 audit run (honest refusal, does-not-hold report)** - `99dd2a69` (evidence)
2. **Task 2: proof aggregate receipt (exit 1, no row)** - receipted in `99dd2a69`'s message (the refusal writes no file — manifest delta 0 verified)

**Plan metadata:** committed as `docs(167-13)` immediately after this summary (atomic write+commit, with STATE.md + ROADMAP.md).

## Decisions Made

See `key-decisions` — the load-bearing one: **the audit governs the dual-candidate record** (the question 167-12 explicitly deferred here): it does NOT pass; a single-candidate re-key is an owner decision requiring a fresh ratification, and this plan had no authority to rewrite sealed evidence rows.

## Deviations from Plan

None — plan executed exactly as written. The halt IS the plan's designed behavior: "if any lane fails a bar, the report says `does not hold` for that lane and the task STOPS — no re-launch, no substitution of another lane's rows." The `<verify>` fails_when condition was met honestly (119 slots fail an audit bar); per the fail-fast discipline no repair was attempted against sealed bytes or sealed evidence.

## Issues Encountered

- All four refusal classes above. Items 1–2 were the orchestrator's known items (dual-candidate; 163 raw logs) — both adjudicated by the audit's refusal per the plan's own rules. Items 3a (spec-reporter stdouts) and 3b (rawPath base-path seam) were discovered during execution and reported, not worked around: fixing either means amending sealed tools or rewriting sealed evidence rows — both outside this plan's write scope and both owner decisions.
- The three requal batches' slot-level substance is NOT in question: each was gate-green at its own execution-window seal (167-11 at eec70750, 167-12 at 43b7792a), raw bytes re-match, first exits intact, causality witnesses hold. What fails is the single-candidate composition bar at the CURRENT seal — exactly the seam Q11/Q12 precedent ("rows keyed to the seal of their own execution window") created and the sealed auditor enforces.

## Known Stubs

None — the refusal record is complete per-slot data produced by the sealed tools; nothing placeholder or unwired.

## Next Phase Readiness (owner decision required — 167-14 must NOT run before the ruling)

Candidate routes, none executed, all owner-gated:
1. **Re-key (supersession #8):** owner ratifies a fresh supersession whose fix commit moves the seal; the three requal batches re-run (or honestly amend) at the new candidate so every 167-requal row keys to the live seal. Resolves classes 3 and the aggregate's candidate refusals; does NOT resolve classes 1–2.
2. **Waiver ruling:** owner rules on the 20 unrecoverable 163 raw logs (ledger entry 19 — honest rawPresent:false accepted as a named, bounded gap) and on the 59 spec-reporter wal-02 stdouts (accept a named retention-format waiver, or re-derive TAP summaries from the sha-verified run.jsonl artifacts via a sealed auditor amendment).
3. **Re-scope (seal amendment):** owner authorizes a sealed-auditor amendment (rawPath base resolution; spec-reporter vocabulary) — explicitly seal-breaking, requires the Q1-style pre/post digest receipt discipline.
A combination (re-key + bounded waivers) is the minimal route that lets 167-13 re-execute to a green `proof-verdict` without touching the historical evidence's honesty.

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09 (halted)*

## Self-Check: PASSED

- `evidence/sc1-audit.jsonl` and `evidence/sc1-audit.md` exist on disk (72859 B / 9058 B) — the inspectable refusal record.
- Commits `99dd2a69` (evidence: SC1 audit refusal) and `69a53c9d` (docs: SUMMARY+STATE+ROADMAP) both found in `git log --all`.
- Commits measured via the plan ledger `$(git rev-parse --git-dir)/gsd-plan-head-before-167-13`: `git rev-list --count 184c9e01..HEAD` = 2 (plan_head_before `184c9e01`, plan_head_after `99dd2a69`).
- Seal integrity: the plan's commit range touches ONLY the five declared planning files (sc1-audit.jsonl/md, SUMMARY, STATE, ROADMAP); `167-SEAL.json` diff is empty and still pins `85c66bdd6e0db0dd68c428e7245a710e438004b4`; zero non-planning bytes changed (T-167-SC honored — zero installs, audit read-only).
- Manifest untouched: 19 rows before and after the aggregate attempt; `proof-verdict` rows: 0.
