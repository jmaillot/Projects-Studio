## From 165-02 (2026-12-08)

- WINDOWS.md ledger append refused: table rows 16-18 disagree with the fenced JSON source of truth (pre-existing drift, not introduced by 165-02). Repair = edit the fenced JSON block directly or let gsd-tools regenerate the table. Out of 165-02 scope; the 165-02 deviation (tracer-exclusion verify-gate amendment) is documented in 165-02-SUMMARY.md instead.
  status: acknowledged

## From 165 gap closure (2026-12-09) — Gap 4: proof-plan / contrast / retirement tooling

**Deferred by:** owner-authorised gap-closure scope for 165 (the three authorised gaps are
Gap 1 = SC1 credit path, Gap 2 = classifier `journal_mode` predicate, Gap 3 = raw-bundle
retention). Plans 165-05 and 165-06 implement only those three; the items below are in neither
plan, by decision and not by omission.

**Deferred truths** (`165-VERIFICATION.md` truth numbers, PBU references as recorded there):

| Item | Failed truth | What is missing | Status |
|---|---|---|---|
| `seal-candidate` verb | 25 (SC4 20/20 proof slots), PBU 26 | No sealed candidate record; `qualify --stage proof` therefore has nothing to qualify against | resolved |
| `qualify --stage proof` (20/20 gate) | 25, 32, PBU 31 | Verb implements no `proof` stage; the 20/20 aggregate gate does not exist | resolved |
| PG contrast batch (dual-engine D-01/D-02) | 30, PBU 31 | Zero PG contrast runs; no candidate, so no contrast batch was exercisable | resolved |
| Retirement writer / trigger retirement | 32 | No writer that records a standing-watch or D89-01 sealed-trigger retirement | resolved |

<!-- resolved 2026-12-10, milestone v3.24 close: all four items were built and exercised by
     Phase 167 (seal-candidate, qualify --stage proof, pg-contrast, retire — QUAL-01/QUAL-02
     green, 167-DISPOSITION-LEDGER). Direct file edit: table rows are un-acknowledgeable via
     the CLI writer by design (known limitation, uat.cjs parseDeferredTableItems). -->


**Why deferred, not planned here:** all four require a *candidate* (a sealed `fix-green` record)
and an ordinary green gate, neither of which exists at 165's head; building the tooling inside a
gap-closure plan that must not touch product/test bytes and must not dispatch would produce
unexercisable code, i.e. the same "declared but not materialised" shape 165 was created to fix.
They are capability work, not gap closure.

**Owner routing / destination:** **Phase 167 (Integrated Qualification & Ledger Closure).**

- `seal-candidate` + `qualify --stage proof` 20/20 → Phase 167 success criterion 1
  ("Red→green causality and 20/20 reserved proof slots audited across all lanes"), QUAL-01.
- PG contrast batch (D-01/D-02 dual-engine) → Phase 167 QUAL-01 requalification, where a real
  candidate exists. If Phase 167 again reaches its gate with no candidate, it must record the
  contrast batch as `not exercisable` there — it must not be silently closed.
- Retirement writer / standing-watch retirement → Phase 167 success criterion 4 ("The WAL-02
  standing watch and D89-01 sealed trigger are retired by an owner decision recorded in the
  ledger"), QUAL-02.

**Consequence for 165 re-verification:** truths 25/29/30/32 and PBU 26/31 must be scored as
*deferred with a named destination* (Phase 167, QUAL-01/QUAL-02), not as failed-and-unowned.
Phase 167 must not assume they are `fixed`; it must build and exercise them.

**Cross-reference:** the same deferral is stated in the objectives of 165-05 (`Scope boundary,
recorded rather than assumed`) and 165-06, and in 165-05's A.7 bounded non-claims.

  status: acknowledged

<!-- acknowledged 2026-12-10, milestone v3.24 close: routed destination Phase 167 executed —
     seal-candidate + proof-gate + pg-contrast + retire all built and exercised (QUAL-01/QUAL-02
     green, 167-DISPOSITION-LEDGER). Direct file edit: CLI writer refuses GFM-table-embedding spans. -->

