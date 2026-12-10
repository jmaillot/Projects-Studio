# 167 — Owner Decision Q4: The D-06 Skip-Allowance Wording

**Date:** 2026-12-09
**Plan:** 167-10 (Integrated Qualification & Ledger Closure — the SEAL plan)
**Decision required by:** D-06 as written cannot be satisfied by the live skip multiset; the allowance wording the gate enforces must be fixed by the owner, not the executor, before the gate is judged.

## Question

How should D-06's skip allowance be worded so it matches the multiset the gate actually observes at the sealed candidate?

## Measured state at decision time

- The frozen reference (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`, sealed digest `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`) is a 33-name multiset.
- The live set at plan time is 34 names, deriving `7b68e6aa…`, differing by exactly:
  - **−1** — the retired 89-02 `pg matrix` cell (`pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)`) removed when 163-05 superseded the 89-02 stale-sweep coverage with shape-specific cells.
  - **+2** — two shape-specific 163-05 `pg matrix` cells (`CR-01`, `WR-03/CR-01`) added in commit `04cbe727`.
- A subtraction plus two additions is a **substitution**, not an addition. Literal D-06 ("frozen 33 plus one named environmental skip") makes QUAL-01 unsatisfiable as written; stretching it silently would be exactly the dishonesty phase 167 exists to remove.

## Options presented

| Option | Route | Effect |
|--------|-------|--------|
| A | Amend D-06 to the named substitution; keep the D-06 flake attestation as a separate EMPTY claim | Arithmetically true; every delta named with its environmental reason; the two distinct D-06 meanings (flake signatures vs skip allowance) stop being conflated. Requires an owner-signed amendment to a locked decision, recorded in the ledger and in REQUIREMENTS. |
| B | Re-freeze the 34-name multiset wholesale as the new reference | Simple, but loses the per-delta provenance (which cell retired, which two appeared) unless documented beside it; weakens the comparison against v3.23's sealed reference. |
| C | Keep D-06's literal wording and record the gate as refused | No decision amended, but QUAL-01 becomes unsatisfiable by construction; the milestone closes with an unmet qualification requirement. |

Decision: A — Amend D-06 to the **named substitution**. The gate's skip allowance is: the frozen 33-name reference multiset MINUS the one retired 89-02 `pg matrix` cell PLUS the two shape-specific 163-05 `pg matrix` cells (`CR-01`, `WR-03/CR-01`, added in `04cbe727`), each delta named in `evidence/skip-allowance.txt` with its environmental reason and source commit. This amendment is a **SUBSTITUTION route**: the frozen 33-name reference file itself is NOT rewritten — it stays byte-identical as the sealed v3.23 comparison anchor; the allowance file names the deltas against it. The D-06 flake attestation remains a separate claim the gate asserts as EMPTY (zero failure/cancel marks observed), and the gate row records OBSERVED counts plus the re-frozen `{tests,pass,skip}` figures verbatim (D-05) — never the stale 3384/3351/0/33 text. The REQUIREMENTS QUAL-01 amendment carrying the re-frozen figures and this amended allowance wording lands in 167-15.

## Rationale

- Option A is the only arithmetically true wording: every delta is named, dated and sourced, and the gate can refuse any unaccounted delta instead of stretching the wording.
- Option B discards the per-delta provenance that makes the allowance auditable against v3.23's sealed reference and weakens the comparison.
- Option C manufactures an unmet qualification requirement from a wording defect rather than a real quality regression — all three substituted cells are optional-backend `pg matrix` cells (environment-dependent, skipped without a live Postgres DSN), not regressions.
- This amendment is recorded before the gate runs (Task 3), so the gate criterion is fixed by the owner, not invented by the executor.
