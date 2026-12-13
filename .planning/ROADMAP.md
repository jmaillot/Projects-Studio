# Roadmap: Projects-Studio

## Milestones

🚧 **v3.28 Zero Open** (current) — close without exception every remaining open or poorly-sealed point; after this milestone `audit-open` is structurally empty and no carrier survives.

## Phases

*(continues phase numbering from v3.27, which ended at Phase 175)*

- [x] **Phase 176: v3.27 Debt Closure** - Resolve WR-01..04 records wording + eslint fixture pin, W-3/W-4 routeWindow test coverage, and 172-02-02 timer human flows — all byte-moving work lands here, first per the ladder (completed 2026-12-12)
- [x] **Phase 177: Evidence, Re-Seal & Housekeeping** - FLK-03/D89-01 final predeclared dispositions on fresh evidence, seed retirement, and wiki/eslint verdict re-seals — all records/evidence-only, zero product bytes (completed 2026-12-12)
- [x] **Phase 178: Gate Re-Freeze & Close** - One final gate re-freeze at the new measured quadruple, house standard rewritten to the v3.28 baseline, tag + docker-publish confirmed — nothing moves bytes after this phase (completed 2026-12-13)

## Phase Details

### Phase 176: v3.27 Debt Closure

**Goal**: Every acknowledged v3.27 debt item is resolved on the tree — the disposition ledger reads `open: 0`, the routeWindow slicer gaps are covered, and no timer human-flow work remains `human_needed` — with all byte-moving work completed before any evidence phase.
**Depends on**: Nothing (first phase; continues numbering from v3.27 Phase 175)
**Requirements**: DEBT-01, DEBT-02, DEBT-03
**Success Criteria** (what must be TRUE):
  1. The WR-01..WR-04 rows of `175-REVIEW-DISPOSITION.md` each record a resolved disposition with on-tree proof (CHANGELOG wording corrected, eslint fixture exemption pinned by assertion) and the ledger frontmatter reads `open: 0`
  2. The W-3/W-4 routeWindow slicer gaps are covered by named test cases that pass without changing the slicer contract — the suite count grows and all green
  3. Task 172-02-02 (timer human flows: tick, hidden-tab, live) is either executed against a running instance or covered by an automated pin — zero `human_needed` residuals remain in the phase records
  4. After the phase, the suite still passes with exit 0 (predicted before run) and any product bytes moved (DEBT-03) are the ONLY product bytes moved in the milestone

**Plans**: 6/6 plans complete
**Wave 1**
- [x] 176-01-PLAN.md — eslint fixture exemption pinned by a 4-case suite + corrected true comment (WR-03/WR-04)
- [x] 176-03-PLAN.md — W-3/W-4 routeWindow named cases, slicer contract untouched (DEBT-02)
- [x] 176-04-PLAN.md — timer flows e2e spec + 172-VERIFICATION closed at 29/29 (DEBT-03)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 176-02-PLAN.md — CHANGELOG 3.27.0 wording corrected from evidence + ledger to `open: 0` (WR-01/WR-02)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 176-05-PLAN.md — predicted-before-run full suite + recorded quadruple and zero-product-byte attestation

### Phase 177: Evidence, Re-Seal & Housekeeping

**Goal**: The two honest carried negatives receive their final predeclared dispositions on fresh evidence at this milestone's candidate, and the planning housekeeping fully closes — seeds retired, wiki v3.17 and eslint v3.18 verdicts re-sealed on measured evidence — so the open-item inventory carries nothing stale, all with zero product bytes.
**Depends on**: Phase 176 (byte work must be complete so the candidate is near-final)
**Requirements**: REOPEN-01, REOPEN-02, SEAL-01, SEAL-02, SEAL-03
**Success Criteria** (what must be TRUE):
  1. FLK-03 has a fresh predeclared evidence run at this milestone's candidate whose verdict is recorded BEFORE interpretation — either terminal bounded negative re-affirmed with new evidence, or honestly reopened with the chase authorized
  2. D89-01 has a final sealed disposition (record-only → close definitive, or an owner-authorized reopen verdict) — neither path manufactures an attempt that was not authorized
  3. `SEED-261203-09i` and `SEED-261130` are removed from `seeds/` with a recorded disposition — the directory is empty or contains only live seeds
  4. The wiki v3.17 verdict (Phase 171 adjudications) is re-sealed against measured evidence at HEAD — or converted into new work if the evidence no longer holds — and the eslint v3.18 verdict is re-sealed on a measured `npx eslint .` at HEAD — or the sweep is performed if errors reappeared, each measured run recorded
  5. Both verdict phases cite their evidence files with timestamps proving predeclaration preceded evidence, the archive/sealed evidence tree is untouched, and zero product or test bytes moved

**Plans**: 4/4 plans complete

**Wave 1**
- [x] 177-01-PLAN.md — 13-cell predeclared FLK-03 hunt at this HEAD: validator copy, append-only ledger, binary verdict enum (REOPEN-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 177-02-PLAN.md — D89-01 definitive record-only closure with a checkable no-attempt claim + retire all 7 seeds leaving `seeds/` empty (REOPEN-02/SEAL-01)
- [x] 177-03-PLAN.md — wiki v3.17 (4 items) and eslint v3.18 verdicts re-sealed on predeclared, measured evidence at HEAD (SEAL-02/SEAL-03)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 177-04-PLAN.md — zero-byte/archive/seeds attestation transcript + close REQUIREMENTS, ROADMAP and STATE bookkeeping

### Phase 178: Gate Re-Freeze & Close

**Goal**: The house standard is re-frozen exactly once at the milestone close — a new measured quadruple with a written prediction, the baseline updated to v3.28, and the release published — after which no work may move bytes.
**Depends on**: Phase 176, Phase 177 (all byte-moving and evidence work complete)
**Requirements**: QUAL-04
**Success Criteria** (what must be TRUE):
  1. The gate is run ONCE at the milestone close with the full-suite quadruple predicted in writing BEFORE the invocation, and the observed run matches the prediction exactly
  2. The house standard (baseline figures) is rewritten to the NEW measured quadruple (superseding the entering 3648/3614/0/34 and skip digest `7b68e6aa…`) — recorded in the planning records
  3. A `v*` release tag is created per the tag rule (code-bearing) and the docker-publish run is confirmed `success` with the verdict recorded verbatim
  4. `audit-open` is structurally empty after close — no open debt rows, no carried requirements, every item at a terminal honest disposition

**Plans**: 4/4 plans complete
- 178-01 — review disposition + validator hardening
- 178-02 — five-surface bump + prediction + single gate run
- 178-03 — baseline rewrite + tag
- 178-04 — publish verdict + closure record
**Wave 1**
- [x] 178-01-PLAN.md — resolve every 177 review row to a terminal disposition + harden the FLK-03 hunt validator (pre-gate fix, owner decision 2026-12-13)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 178-02-PLAN.md — five-surface v3.28.0 bump, per-file prediction + copy-forward allowance, exactly one gate run

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 178-03-PLAN.md — rewrite the house standard to the measured quadruple, record SC4, tag `v3.28.0` on the measured candidate (owner go at the D-21 checkpoint; tag pushed after the branch; publish verdict pending 178-04)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 178-04-PLAN.md — capture the docker-publish verdict, write the v3.28 closure record, close ROADMAP/STATE, attest byte-freedom

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 176. v3.27 Debt Closure | 6/6 | Complete    | 2026-12-12 |
| 177. Evidence, Re-Seal & Housekeeping | 4/4 | Complete    | 2026-12-12 |
| 178. Gate Re-Freeze & Close | 4/4 | Complete | 2026-12-13 |
