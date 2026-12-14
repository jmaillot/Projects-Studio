# Phase 178: Gate Re-Freeze & Close - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning

<domain>
## Phase Boundary

The house standard is re-frozen exactly once at the milestone close: a new measured quadruple (full-suite gate run with a written prediction made BEFORE the invocation), the baseline rewritten to the v3.28 figures, and the release published (tag `v*` + docker-publish confirmed). After this phase, no work may move bytes. Records-only phase except the gate run itself (which reads the tree, moves no product bytes) and the `package.json` version bump (the only product-byte change, committed BEFORE the gate run). No gate-mechanism rewrite, no new features, no retag of v3.27.

</domain>

<decisions>
## Implementation Decisions

### Gate recipe & prediction
- **D-01:** Exact replica of the 175 gate recipe: `npm run lint` / `npm run format:check` / `npm run build` / `npm test`, skip reconciliation with multiset digest, D-06 flake attestation, sealed evidence tree. Constraint « no gate-mechanism rewrite » mandates this — no lighter suite-only variant. — **Reversibility:** reversible — the run itself moves no bytes; only records are written from it.
- **D-02:** Prediction covers exact derived figures: the 4 quadruple numbers (tests/pass/fail/skip — derivable: 176 added named cases on top of the entering 3648/3614/0/34) + exit 0 per command + the expected skip-multiset digest. Durées NOT predicted (would make exact-match fragile). No partial prediction (invariants-only) — that would weaken SC1's « prediction BEFORE invocation ».
- **D-03:** Candidate = current HEAD at phase execution time (post-176/177), SHA pinned in the predeclaration before the run. Same definition as 177 D-03 — no separately designated candidate SHA.
- **D-04:** Predeclaration is a timestamped file written BEFORE any invocation (same discipline as 177 D-11): predicted figures, predicted digest, candidate SHA, verdict per outcome. File timestamps prove precedence — not commit dates.
- **D-05:** Skip multiset predicted from code: 176 replaced 1 pg-matrix case (89-02) with 2 new cases (163-05) → multiset of 34, changed digest. The allowance names ADDED/REMOVED like 175. (Predicting the entering digest `7b68e6aa…` unchanged would be knowingly wrong.)
  - **Premise corrected — owner-authorized (2026-12-13, in-session sign-off; same decision in which the owner authorized fixing MAJ-01/02 in 178-01):** the 89-02 → 163-05 substitution is already carried by the 175 allowance (its header states « a SUBSTITUTION, not an addition ») and sits inside the entering measurement — the sealed 167 gate row already carries `7b68e6aa…`. Re-derivation from code settles it: sealed 33-name reference − 1 (89-02) + 2 (163-05) = **34 names hashing to `7b68e6aa…`, identical to the entering digest — the digest does not change**. The D-05 *mechanism* survives intact and is what the plans execute: the multiset is derived from code (sealed reference + the copied-forward ± lines), never asserted from a document, and the prediction carries the **derived** digest (178-02 task 2 step 4). D-12's sealing action is unchanged — `evidence/skip-reference/skip-multiset-34.txt` still seals the 34-name reference; only its descriptor « new » is read as « measured », since the measured value equals the entering one.
- **D-06:** Evidence sealed in a `178-evidence/` tree inside the phase dir: `gate-raw/<SHA>/` per command stdout, `skip-allowance.txt`, sha256 manifests (append-only) — same convention as 175.

### Failure branches
- **D-07:** Binary predeclared verdict, no third branch (same enum as 177 D-02): exact match → re-freeze proceeds; any mismatch → honest negative, STOP, owner checkpoint decides (authorize a diagnostic, a re-run, or defer the close). No automatic re-run.
- **D-08:** Any hygiene command failing (exit ≠ 0 on lint/format/build/test) counts as mismatch → same binary verdict → stop + owner checkpoint. No hot-fix during the gate (that would move bytes after the close proclamation and multiply runs).
- **D-09:** D-06 flake attestation replicated from 175: claimed separately from the skip multiset — observed run with zero failure marks and zero cancellations → empty attestation; ≥1 new signature → honest negative → owner checkpoint.
- **D-10:** One `178-GATE.md` record (same shape as 175) carries the verdict in both branches: match → re-freeze + baseline v3.28; mismatch → honest negative + stopping point. Timestamped.

### Baseline rewrite scope
- **D-11:** New measured quadruple lands in exactly three places by role: `STATE.md` « Entering Baseline » rewritten, `178-GATE.md` re-frozen line, `ROADMAP.md` progress table closed (178 Complete). No textual duplication of the quadruple elsewhere — no exhaustive sweep of PROJECT.md / RETROSPECTIVE.md / v3.27-INTEGRATION-CHECK.md.
- **D-12:** New skip multiset sealed 175-style: `skip-allowance.txt` in `178-evidence/` naming the ADDED (2 pg cases 163-05) and REMOVED (replaced 89-02 case) names, with the new digest sealed as the v3.28 reference.
- **D-13:** The sealed skip reference for the future is the v3.28 digest inside `178-evidence/`; the 33-name reference in `.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/` stays untouched as the historical v3.27 reference. No editing of sealed prior-milestone trees.
- **D-14:** SC4 « audit-open structurally empty » is materialized as a verification recorded in `178-GATE.md`: grep/count over existing ledgers (167-DISPOSITION-LEDGER, ledger frontmatter `open: 0`, REQUIREMENTS 5/5) — no new ledger file.

### Tag & release mechanics
- **D-15:** Tag scheme `v3.28.0` (minor bump per milestone-close convention; repo tags all carry the patch component, e.g. `v3.27.0`).
- **D-16:** The tag goes on the pinned candidate commit — the exact HEAD the gate measured. The published bytes are the measured bytes. Records commits (`.planning`) after the tag stay untagged (tag-rule exemption).
- **D-17:** `package.json` `version` bumped to `3.28.0` BEFORE the gate run, inside the candidate commit — so the tagged candidate is coherent and no product byte moves after the run. (After-the-gate would violate « nothing moves bytes after this phase ».) — **Reversibility:** one-way — once tagged and docker-publish runs, the published image is immutable; undo requires a new release, not a retag.
- **D-18:** After `git push origin v3.28.0`, the docker-publish verdict is fetched via `gh run list` and recorded verbatim (run id, conclusion) in `178-GATE.md` — same mechanism as AGENTS.md rule #5. Failure → owner checkpoint (no retag/re-release without owner request).
- **D-19:** Ordering: records commits (GATE, STATE, ROADMAP, discussion log, closure record) are pushed AFTER the tag — exempted by the tag rule. The docker-publish verdict record necessarily post-dates the tag; coherent, zero product bytes move.

### Plans & ordering
- **D-20:** Two sequential plans, no parallelism: 178-01 (predeclaration + gate run + verdict) → 178-02 (baseline rewrite + tag + docker-publish verdict + milestone closure). Phase is inherently sequential.
- **D-21:** Owner stop-point between 178-01 and 178-02: the gate verdict is a natural UAT — owner sees the measured quadruple BEFORE the tag ships. This embeds the owner checkpoint of D-07 (only reached on match; on mismatch, execution stops at 178-01).

### Exit state on negative outcome
- **D-22:** On honest negative: `STATE.md` → status `blocked` with explicit stopped-at (« Phase 178 gate mismatch — owner checkpoint »), verdict in `178-GATE.md`, phase remains not-complete in ROADMAP. Resume only via owner decision (new phase or authorized re-run).

### Milestone closure record
- **D-23:** A `v3.28-CLOSURE-RECORD.md` at `.planning/` root (same shape as `v3.27-CLOSURE-RECORD.md`) is written in 178-02: final quadruple, per-requirement disposition (5/5), tag SHA, docker-publish verdict. The milestone close IS this phase's deliverable.

### Agent's Discretion
- Exact wording of `178-PREDECLARATION.md` beyond required fields (figures, digest, candidate SHA, verdict enum, timestamps).
- Internal file layout of `178-evidence/` beyond the named artifacts (gate-raw, skip-allowance, manifests).
- Exact gh commands used to fetch the docker-publish verdict (result must be verbatim, mechanism free).
- Splitting work inside 178-01/178-02 into tasks.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Gate recipe (the template to replicate)
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-GATE.md` — the gate receipt shape to replicate: attempt receipt table, skip reconciliation, hygiene table, D-06 flake attestation, re-frozen baseline line
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/evidence/` — sealed evidence tree convention (gate-raw/<SHA>/, skip-allowance.txt, sha256 manifests)
- `.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt` — the entering sealed skip reference (historical v3.27; NOT to be edited)

### Predeclaration discipline
- `.planning/phases/177-evidence-re-seal-housekeeping/177-CONTEXT.md` — D-02 (binary verdict enum), D-03 (candidate = pinned HEAD), D-11 (timestamped predeclaration before measurement)
- `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md` — predeclaration format + §5 verdict enum

### Entering baseline & constraints
- `.planning/STATE.md` — entering baseline 3648/3614/0/34, skip digest `7b68e6aa…`, byte-stability ladder, key constraints
- `.planning/ROADMAP.md` §Phase 178 — goal + 4 success criteria (SC1 prediction-before-run, SC2 baseline rewrite, SC3 tag + docker-publish, SC4 audit-open empty)
- `.planning/REQUIREMENTS.md` §QUAL-04 — the single requirement this phase delivers
- `AGENTS.md` §Release tagging — tag rule (#1–5), incl. docker-publish confirmation via `gh run list` and package.json version sync
- `package.json` — `qualify` script (`node scripts/qualify.mjs`), version field to bump
- `.planning/v3.27-CLOSURE-RECORD.md` — shape template for the `v3.28-CLOSURE-RECORD.md`

### Open-item ledgers to verify empty (SC4)
- `.planning/phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md` — disposition ledger
- `.planning/phases/176-v3-27-debt-closure/` — ledger frontmatter `open: 0` (WR rows resolved)
- `.planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md` — phase 177 dispositions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/qualify.mjs` (via `npm run qualify`) — the gate instrument; used as-is, no rewrite
- Gate commands already in package.json scripts: `lint`, `format:check`, `build`, `test`
- 175 evidence tree + 175-GATE.md — copy-paste shape for 178-evidence/ and 178-GATE.md

### Established Patterns
- Predeclaration-before-measurement with timestamped files (177 D-11, 174 §5 enum)
- Binary verdict enum, no ambiguous third branch (177 D-02)
- Skip multiset + digest + named allowance (175)
- Tag rule with .planning exemption (AGENTS.md, v3.27 precedent)

### Integration Points
- `package.json` version → candidate commit → tag `v3.28.0` → `docker-publish` CI job (triggered by `v*` tag push per `.github/workflows/ci.yml`)
- STATE.md « Entering Baseline » section → rewritten to v3.28 quadruple at close
- ROADMAP.md progress table → 178 marked Complete

</code_context>

<specifics>
## Specific Ideas

- The prediction must be derived, not guessed: compute expected test counts from the 176 test additions on top of 3648/3614/0/34 before writing the predeclaration.
- The owner stop-point between gate verdict and tag is deliberate: the measured quadruple is reviewed before the release ships.
- `package.json` bump before the gate run is the only product-byte change allowed in this phase.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 178-Gate Re-Freeze & Close*
*Context gathered: 2026-12-12*
