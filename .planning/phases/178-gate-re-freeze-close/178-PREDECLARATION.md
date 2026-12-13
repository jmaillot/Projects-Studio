# Phase 178 — Gate Predeclaration: predicted quadruple + skip digest, committed BEFORE the instrument invocation

```
Status: PREDICTED — before the instrument invocation (D-04 / SC1)
authoredAt: 2026-12-13T08:07:30Z
baseline: v3.27 close (candidate da66fe9e7a4c1985524d3421f2e633cc03c1f6d5) — 3648 / 3614 / 0 / 34, skip digest 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e
anchor: cc871c42891c2a41a2fe0be779f5fff847f4f1d7 (the version-bump commit — the tree this prediction describes, D-02/175 shape)
candidate: cc871c42891c2a41a2fe0be779f5fff847f4f1d7 — the version-bump commit that carries the phase's only product byte (D-17), read via `git rev-parse HEAD` BEFORE this file was written
```

## Candidate rule (174 §3 spirit)

The measured candidate is the anchor — the commit that carries the 3.28.0 bump
(`cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, subject `feat(178-02): bump v3.28.0 across the
five identity surfaces`). This predeclaration is a `.planning`-only child of it, so
`git diff --name-only <candidate> HEAD -- . ':!.planning'` must be empty at measurement, at
the tag and at the close — byte-identity outside `.planning` is what makes the measured tree
the candidate's tree. No commit records its own SHA, so the candidate is never resolved from
HEAD and never "the commit that adds this file": it was pinned above before this file existed,
and every downstream step (gate invocation, verdict, 178-03's tag, 178-04's diff) keys on the
recorded value.

## Per-file case deltas (measured at the candidate tree, ACTUAL `node --test` footers)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 19 | 21 | +2 | unchanged since Phase 176 (`ℹ tests 21` at this tree — the W-3/W-4 routeWindow cases from 176-03) |
| `test/eslint-config.test.mjs` | 4 | 4 | 0 | unchanged since Phase 176 (`ℹ tests 4` at this tree — the WR-03/WR-04 fixture pin suite from 176-01) |
| `test/release-identity.test.mjs` | 2 | 2 | 0 | string-literal edit only — the asserted literal moved 3.27.0→3.28.0 and one reason clause was appended; case count unchanged (`ℹ tests 2` at this tree) |

All three footers carry `ℹ skipped 0` and `ℹ fail 0`. The test/e2e delta since the 177 closing
head `8e53d6d2f2bc52e70e1f5f780bdf212380ab7a05` is exactly `test/release-identity.test.mjs`
(`git diff --name-only 8e53d6d2 HEAD -- test e2e`) — the tree is the tree the records describe.

## Predicted full-suite quadruple

Arithmetic (baseline v3.27 close = 3648 / 3614 / 0 / 34; Δtests = Δpass = 2 + 0 + 0 = 6;
no new skips), cross-checked against `176-SUITE-RECORD.md`'s sealed post-176 observation
(3654 / 3620 / 0 / 34, exit 0) — the two agree, so no attribution halt fires:

**`3654 tests / 3620 pass / 0 fail / 34 skipped`**

## Predicted skip multiset digest (derived from code, never from a document)

Derived count: **34 names**. Derived digest:
**`7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`**

Derivation (the instrument's own `multisetText`/`multisetDigest` method, `scripts/qualify/gate.mjs:256-300`):

```
ref  = read .planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt  (33 sealed names, unedited)
alw  = read .planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt  (± lines byte-identical to the archived 175 allowance)
names = ref, minus one occurrence of the -1 line's text, plus the two +1 lines' texts
names.sort()   // Array.prototype.sort()
digest = sha256(names.map(n => n + "\n").join(""))
```

Result: 34 names hashing to `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.

**Recorded correction to D-05's premise (owner-authorized 2026-12-13):** D-05 asserted the
v3.28 multiset digest CHANGED and that predicting the entering `7b68e6aa…` unchanged would be
"knowingly wrong". The computation above shows the opposite: the v3.27 allowance already
carried the 89-02 → 163-05 substitution, so the 34-name multiset and its digest are
numerically identical to the entering ones — 33 sealed names − 1 (89-02) + 2 (163-05) = 34
names hashing to `7b68e6aa…`. No skip-bearing byte has moved since the v3.27 close. The
D-05 mechanism survives intact — the multiset was derived from code (sealed reference + the
copied-forward ± lines), never asserted from a document, and this prediction carries the
DERIVED digest. Had the derivation disagreed with `7b68e6aa…`, the plan mandates a per-file
attribution and HALT, never a paper-over.

The derived multiset is sealed as the v3.28 reference at
`evidence/skip-reference/skip-multiset-34.txt` (34 names in digest order + provenance header);
it hashes to the digest cited here.

## Verdict enum (two branches, no third verdict)

1. **`match`** — every quadruple axis equals the predicted line above, exit 0 on all four
   commands (`lint` / `format:check` / `build` / `test`), the observed `skipMultisetDigest`
   equals the derived digest, and the D-06 flake attestation is EMPTY → the re-freeze
   proceeds.
2. **`mismatch`** — any axis disagrees, any command exits non-zero, an unnamed skip delta
   appears, or D-06 is non-EMPTY → honest negative, STOP, owner checkpoint decides (D-07/D-08:
   authorize a diagnostic, a re-run, or defer the close; no automatic re-run, no hot-fix
   during the gate).

No third verdict exists. Any other wording is invalid.
