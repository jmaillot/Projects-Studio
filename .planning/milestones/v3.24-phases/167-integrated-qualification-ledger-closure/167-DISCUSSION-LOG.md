# Phase 167 — Discussion Log

**Date:** 2026-12-09
**Participants:** owner @jmaillot, agent (discuss-phase, default mode)

## Areas Selected (multiSelect)

All four proposed areas selected:
1. Ledger semantics for FLK-03
2. Baseline re-baselining + skips
3. Lint gate route
4. Retirement + owner receipts

Additional areas (second round): SC1 audit mechanics, Tooling placement, Sequencing.

## Questions & Answers

### Ledger semantics for FLK-03
| Question | Options presented | Selection |
|---|---|---|
| How should the ledger closure treat FLK-03 (bounded negative, no fix exists)? | Honest-terminal wording (rec.) / One more bounded hunt / Keep-open exception | **Honest-terminal wording** |
| Does the owner decision also consume the FLK-03 reopening trigger? | Consume trigger at close (rec.) / Leave trigger dormant | **Consume at close** |
| Where is the honest-terminal reinterpretation recorded? | Amend requirement rows (rec.) / Ledger-only record | **Amend requirement rows** |
| Continue? | Next area / More questions | **More questions** |
| How does the ledger close D89-01 (SC1–SC4 OPEN after honest negative)? | Terminal-unmet, consume trigger (rec.) / One more CI re-capture | **Terminal-unmet, consume** |
| What does 'exact-SHA proof' mean for bounded-negative rows? | Cite existing sealed digests (rec.) / Final-candidate SHA + historical | **Cite existing sealed digests** |
| Continue? | Next area / More questions | **Next area** |

### Baseline re-baselining + skips
| Question | Options presented | Selection |
|---|---|---|
| How should QUAL-01's suite baseline be handled (live 3426/3392/0/34 vs frozen 3384/3351/0/33)? | Re-freeze at final SHA (rec.) / Keep frozen numbers literal | **Re-freeze at final SHA** |
| How must the 34-vs-33 skip delta reconcile? | Named skip allowance (rec.) / Deterministic environment / Count + no-new-names | **Named skip allowance** |
| What is the 'final candidate SHA'? | Seal at final 167 commit (rec.) / Pre-declared HEAD | **Seal at final 167 commit** |
| Must the deferred PG contrast batch actually run? | Run or not-exercisable (rec.) / Retire unexercised | **Run or not-exercisable** |
| Continue? | Next area / More questions | **Next area** |

### Lint gate route
| Question | Options presented | Selection |
|---|---|---|
| How should the lint gate reach green (118 errors in sealed-adjacent diagnostics)? | eslint-ignore (rec.) / **Fix all 118 in place** / Scope the gate command | **Fix all 118 in place** (owner overrode recommendation) |
| Should the fixes carry the D-02-style guard? | D-02-style guard batch (rec.) / Fix without guards | **Guard batch** |
| Fold the Phase 166 review carry-list into 167 scope? | Fold MN-01/02/04/06/07 (rec.) / Ledger-disposition only | **Fold** |
| Continue? | Next area / More questions | **Next area** |

### Retirement + owner receipts
| Question | Options presented | Selection |
|---|---|---|
| When are owner receipts captured? | Capture now in CONTEXT (rec.) / At execution checkpoints | **Capture now** |
| Where does the closure ledger live? | New 167 ledger file (rec.) / Append to existing files | **New 167-DISPOSITION-LEDGER.md** |
| Owner receipt: WAL-02 standing watch retirement? | Confirm retire (rec.) / Keep watch active | **CONFIRM RETIRED** |
| Owner receipt: D89-01 trigger consumption? | Confirm consume (rec.) / Keep trigger live | **CONFIRM CONSUMED** |
| Owner receipt: FLK-03 trigger consumption? | Confirm consume (rec.) / Keep trigger live | **CONFIRM CONSUMED** |
| Owner receipt: MJ-01 passTokenOk fail-closed semantics? | Acknowledge (rec.) / Revert semantics | **ACKNOWLEDGED** |
| Done? | Ready for context / More questions | **More questions** |

### Second round: SC1 audit, tooling, sequencing
| Question | Options presented | Selection |
|---|---|---|
| Which additional areas? | SC1 audit mechanics / Tooling placement / Sequencing (multiSelect) | **All three** |
| Which lanes does the SC1 audit cover? | 4 lanes + 165 audit (rec.) / 3 lanes only | **4 lanes + 165 audit-only** |
| Requalification when executed inputs changed? | Full 20/20 re-run (rec.) / Differential requalification | **Full 20/20 re-run** |
| Where do the Gap-4 tools live? | Project scripts, one plan (rec.) / gsd-tools verbs | **Project scripts, one plan** |
| Execution sequencing? | 4-wave pipeline (rec.) / Ledger-first | **4-wave pipeline** |
| Ready for context? | I'm ready for context / Explore more | **I'm ready** |

## Owner Receipts Captured (2026-12-09)

1. **WAL-02 standing watch: RETIRED** — accepted as recorded (RETIRED-WITH-OPEN-CAUSAL-GAP).
2. **D89-01 reopenTriggerD89: CONSUMED** — sealed honest negative accepted; SC1–SC4 terminal-unmet.
3. **FLK-03 reopening trigger: CONSUMED** — bounded negative accepted as terminal; FLAKE-01 honest-terminal.
4. **MJ-01 passTokenOk fail-closed semantics: ACKNOWLEDGED** as intended.

## Deferred Ideas Noted

- CI tag-rule change (two-component `type=raw` pins) — future CI milestone.
- MN-03 webhook test compare — documented pre-existing.
- WINDOWS.md fenced-JSON drift — pre-existing bookkeeping.

## Agent's Discretion Items

- Script naming/placement, qualify CLI shape, ledger row formatting.
- Lint-fix exclusions if live seals found (each recorded honestly).
- Internal SC1 audit report structure.

---

*Phase: 167-Integrated Qualification & Ledger Closure*
*Logged: 2026-12-09*
