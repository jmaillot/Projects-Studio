# Phase 177: Evidence, Re-Seal & Housekeeping - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning

<domain>
## Phase Boundary

The two honest carried negatives (FLK-03, D89-01) receive their final predeclared dispositions on fresh evidence at this milestone's candidate, and the planning housekeeping fully closes: all shipped/implemented seeds retired from `seeds/`, the wiki v3.17 and eslint v3.18 verdicts re-sealed on measured evidence at HEAD. ALL records/evidence-only — zero product bytes, zero test bytes. No new product features, no gate run (Phase 178 owns the single re-freeze), no edits under `.planning/milestones/` sealed trees.

</domain>

<decisions>
## Implementation Decisions

### FLK-03 fresh evidence run (REOPEN-01)
- **D-01:** The run is a full replica of the 174 recipe: predeclaration written BEFORE the run, 13 predeclared cells (2 loaded + 11 isolates, exact same D-82-6 / T-147-01 recipes), jsonl hunt ledger, verdict recorded before interpretation. Evidence strength matches 174 — no lighter-weight variant.
- **D-02:** Verdict predeclared as a binary: 0 same-signature reds observed → terminal bounded negative re-affirmed with new evidence; ≥1 same-signature red → honest reopen with the chase authorized. No ambiguous third branch (same enum as 174 predeclaration §5).
- **D-03:** "This milestone's candidate" = current HEAD at phase execution time (post-176, pre-gate-178), SHA pinned in the predeclaration before the run. No separately designated candidate SHA.
- **D-04:** Evidence lands in a `177-evidence/` tree inside the phase dir: predeclaration, hunt jsonl ledger, evidence manifest with sha256 joins (append-only) — same convention as 174's `evidence/` + `174-EVIDENCE-MANIFEST.jsonl`.

### D89-01 final disposition (REOPEN-02)
- **D-05:** Disposition = close definitive, record-only. The record cites the owner decision 2026-12-10 ("reopen NOT authorized; verdict stands terminal-unmet") verbatim, the CONSUMED trigger `reopenTriggerD89` (2026-12-09 receipt), and states no attempt was manufactured — no run dispatched, no bundle fabricated. Complies with SC2's "neither path manufactures an attempt that was not authorized".
- **D-06:** Form: a dedicated `177-D89-01-CLOSURE.md` record in the phase dir, cross-linking `167-DISPOSITION-LEDGER.md` §D89-01, the `165` diagnostics manifest (seed trail), the owner decision at `.planning/ROADMAP.md:133` / `.planning/STATE.md` (2026-12-10), and `174-D89-01-DISPOSITION.md`.

### Seed retirement (SEAL-01)
- **D-07:** Scope = ALL shipped/implemented seeds — the 2 named by SEAL-01 (`SEED-261203-09i`, `SEED-261130`) plus `SEED-261203-7kp` (shipped via Phase 172), `SEED-261119-f3w` (implemented, verified v3.27), and the 2 implemented v3.3 seeds (`backup-restore-operators.md`, `super-admin-console-role-first-listing.md`). The directory ends EMPTY, satisfying SC3's "empty or contains only live seeds" strictly.
- **D-08:** Mechanism = deletion + dedicated disposition record: each seed's retirement records where it landed (phase, release, record citation). Git history preserves the content. No archive sub-directory — `seeds/` must genuinely be empty (or contain only live seeds, of which there are none).

### Wiki verdict re-seal (SEAL-02)
- **D-09:** The 4 v3.17 wiki-debt items adjudicated in Phase 171 (`switcherTarget` pinned by tests, WUX-01 search empty state, WUX-02 404 breadcrumb, Playwright/wiki fence 80/80) get fresh file:line checks against the current tree at HEAD + cited SHA. If every item holds → verdict re-affirmed; if an item no longer holds → owner checkpoint decides (conversion to new work would conflict with the zero-byte constraint, so it is an owner decision, not an agent action).

### eslint verdict re-seal (SEAL-03)
- **D-10:** A fresh measured `npx eslint .` is executed during the phase; exit code + HEAD SHA recorded (same measurement as 171 D-06). If 0 errors → verdict re-affirmed. If errors reappeared → owner decides: sweep authorized (byte-moving, conflicts with phase constraint — owner call) or record-only of the finding.
- **D-11:** Predeclaration discipline for both re-seals: the predeclaration (what will be measured, what verdict each outcome produces) is written and timestamped BEFORE the wiki checks and the eslint run — SC5 requires timestamps proving predeclaration preceded evidence.

### Records shape
- **D-12:** One re-seal record `177-RESEAL-RECORD.md` with two sections (wiki, eslint), each verdict carrying its measured run/SHA with timestamps. FLK-03 evidence lives in its own `177-evidence/` tree + disposition record; D89-01 in its own closure record; seeds in their own retirement record. Five phase records total, each mappable to one requirement.

### Agent's Discretion
- Exact internal ordering of the phase plans (D89-01 record and seed retirement are independent; FLK-03 run should precede or parallel the re-seals, all before any phase-end ledger update).
- Exact cell recipes if a 174 recipe detail needs mechanical adaptation to the current tree (names/paths drift) — structure and count must stay 13/2+11.
- Wording of disposition/closure records beyond the verbatim-cited owner strings.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### FLK-03 / D89-01 (REOPEN-01, REOPEN-02)
- `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-DISPOSITION.md` — the terminal bounded negative being re-affirmed; 13-cell recipe source
- `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md` — predeclaration format + §5 verdict enum to replicate
- `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-D89-01-DISPOSITION.md` — record-only disposition to close definitively; cross-link target
- `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md` §D89-01 — the terminal-unmet record being sealed
- `.planning/milestones/v3.24-phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json` — seed trail (`reopenTriggerD89` + digests)
- `.planning/ROADMAP.md` (Phase 177 section + the 2026-12-10 owner decision line) and `.planning/STATE.md` — canonical owner-decision citations

### Wiki / eslint re-seals (SEAL-02, SEAL-03)
- `.planning/milestones/v3.27-phases/171-carried-work-discharge-annotate/171-CONTEXT.md` — D-06 (measured eslint run pattern), D-09 (fresh file:line wiki checks, the 4 items + their pins)
- `.planning/milestones/v3.27-phases/171-carried-work-discharge-annotate/171-01-SUMMARY.md` — the 171 verdicts being re-sealed
- `.planning/milestones/v3.22-MILESTONE-AUDIT.md` — prior wiki-debt adjudication rows (supporting history per 171 D-09)

### Seeds (SEAL-01)
- `.planning/seeds/` — the 6 files being retired (read each frontmatter for the disposition record: where each landed)
- `.planning/PROJECT.md` — Current State records for seed→phase/release mapping (09i→v3.20/144, SEED-261130→v3.16/130-133, 7kp/f3w→Phase 172, v3.3 seeds→phases 90-01/92/93)

### Phase constraints
- `.planning/REQUIREMENTS.md` — REOPEN-01/02, SEAL-01/02/03 exact wording + Out of Scope (no gate rewrite, no retag)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 174 evidence toolchain: predeclaration→run→ledger→manifest pipeline (jsonl + sha256 joins) reusable as-is for the 177 evidence tree
- 171 re-seal measurement pattern: `npx eslint .` + exit code + HEAD SHA citation; file:line + commit SHA dual pointers
- `seeds/` frontmatter `status:` field — each retired seed's landing phase/release is already recorded in-file

### Established Patterns
- Predeclaration-before-evidence with timestamped records (SC5 requirement) — established in 174
- Owner-authorizations recorded verbatim as owner-auth evidence (174-OWNER-AUTH.md pattern)
- Zero-byte attestation: phase records state no product/test bytes moved (176 pattern)

### Integration Points
- Phase 178 consumes the re-sealed state: `audit-open` structurally empty depends on every 177 item at a terminal disposition
- The FLK-03 run executes at HEAD post-176 — the suite must be green there before the hunt runs (176 gate already green)

</code_context>

<specifics>
## Specific Ideas

- The FLK-03 run must be the integral 174 replica (13 cells), not a reduced variant — owner explicitly chose evidence strength over cost savings.
- Seed retirement ends with a genuinely EMPTY `seeds/` directory — no archive sub-folder.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 177-Evidence, Re-Seal & Housekeeping*
*Context gathered: 2026-12-12*
