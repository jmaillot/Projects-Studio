# Phase 153: Close-Out Gate & Release Publication - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning

<domain>
## Phase Boundary

Milestone v3.22 closes on integrated release evidence: the gate battery (full suite under existing concurrency, wiki byte-parity fence + Playwright wiki fence, lint/format/i18n/doc-contract, dependency/DDL/pin audit) runs on the combined versioned tree, and the release publishes through the checkpointed publication protocol (blocking-human checkpoint → atomic main push + annotated `v3.22` tag → exact-SHA CI + GHCR verification). Product code changes in this phase are limited to the version bump set (package.json, lockfile, release-identity test pin, CHANGELOG) — no other product diff. All six requirements are already Complete; this phase validates the integration and publishes.

</domain>

<decisions>
## Implementation Decisions

### Skip-cap reconciliation
- **D-01:** Measure the actual `npm test` skip inventory first (do not assume node:test and npm test enumerate identically — 152-DISPOSITION.md's reconciliation obligation), then amend ROADMAP Phase 153 criterion 1 from "≤32 skips" to "≤32 skips + named intentional skips (WAL trace harness, `GSD_WAL_TRACE` default-off)". The cap predates the Phase 151 harness; the 33rd skip is intentional and env-gated with zero suite cost. No silent skip-identity changes allowed. — **Reversibility:** reversible

### Version & tag scheme
- **D-02:** First v3.22 release tag is **`v3.22`** (minor), matching the v3.18–v3.21 convention. package.json, lockfile, release-identity test pin, and CHANGELOG bump to 3.22.0 in the same session (REL-01 / D-121-5 rule). Tag availability on origin re-checked immediately before release; never reuse, move, or force a tag. — **Reversibility:** one-way — pushing the annotated tag starts external GHCR image publication and tags are immutable under project policy
- **D-03:** CHANGELOG gets a **single consolidated v3.22 milestone entry** (waves A + collapse + close-out), consolidating the 3.21.9 wave-A entry at publication time.
- **D-04:** Version bump + tag prep land **BEFORE** the final full-suite gate, so the gate measures the exact versioned candidate that gets published (147-04 precedent: publish the exact measured SHA).

### Publication authority
- **D-05:** **Approve → executor publishes.** The executor prepares the candidate and stops at a `checkpoint:decision` gate="blocking-human"; on the owner's explicit approval the executor pushes main + the annotated v3.22 tag atomically, then verifies exact-SHA CI (147-04 "approve" option). — **Reversibility:** one-way — same tag immutability + remote publication
- **D-06:** The checkpoint presents the **full evidence bundle**: exact candidate SHA, tag name, every unpushed commit, the local→candidate non-planning diff summary, and the required-green CI jobs (build incl. lint/format, e2e, wiki-fence, docker-build + deployed health + French catalogue smoke, tagged docker-publish).
- **D-07:** **Hard hold on any red gate** at close-out — including the retained D-89 red or any watch-ledger transient recurring under the gate battery. Publication holds; the finding is documented as retained; the phase stays open. Never publish with a known red.
- **D-08:** CI evidence = **both runs** green and recorded with immutable run URLs at the exact released SHA: the main-push CI run AND the tag-push docker-publish run (147-04 convention, incl. headSha match and no-rerun-masking rules).

### Retained-findings surface
- **D-09:** Retained findings surface in **CHANGELOG + PROJECT.md**: the consolidated v3.22 entry names D-89 as diagnosed-and-retained; PROJECT.md gets the new measured baseline + carried items. The watch-ledger transients stay planning-docs-only (not product copy).
- **D-10:** CHANGELOG wording is **explicit diagnose-and-retain**: "diagnosed with captured evidence on the unchanged storage baseline; all four hypotheses unresolved; red retained + escalated — never declared fixed", mirroring 152-DISPOSITION.md §3 exactly. No euphemisms.
- **D-11:** At close, ROADMAP milestone constraints update to the new measured baseline with the amended skip rule (D-01), and the 152-DISPOSITION watch-ledger routing rules carry forward to the next milestone's candidates.

### Gate battery
- **D-12:** **Serial gates with a single evidence file**: full suite → wiki byte-parity + Playwright fence (10× retries=0) → lint/format/i18n/doc-contract → dependency/DDL/pin audit → publication checkpoint. Each gate's result recorded in `153-EVIDENCE.md` before moving to the next (147-04 evidence structure).

### Handoff items
- **D-13:** The upload-failure isolation gap (152 handoff: "not documented") is **carried as a named watch**: recorded in 153-EVIDENCE.md as isolated-result-unknown, routed to the next milestone. No new isolation attempt in 153.
- **D-14:** The **milestone audit runs after publication** — the release goes live first, then `/gsd-audit-milestone` checks the whole v3.22 cycle including shipped evidence.

### the agent's Discretion
- Exact gate command phrasing (npm test vs node --test enumeration proof), evidence-file section order, CHANGELOG prose details, checkpoint presentation format, traceability-row wording — within the v3.21/147-04 precedents.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 153 section (criteria 1–4) + milestone Constraints block (baseline triple to hold-or-improve)
- `.planning/REQUIREMENTS.md` — all six requirements Complete; traceability table (FLK-02 diagnosed-and-retained, STO-02 no-change)

### Publication protocol precedent (the direct template)
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-04-PLAN.md` — blocking-human checkpoint, exact-SHA CI evidence, one-way tag discipline, CI job list incl. French catalogue smoke
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-04-SUMMARY.md` — how the protocol executed last milestone
- `AGENTS.md` — release tagging rules (tag the pushed commit, package.json sync, docker-publish confirmation via gh run list)

### Wave-A evidence + handoffs
- `.planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md` — §3 D-89 retention, §4 watch ledger + routing rules, §7 no-push disposition, 153 reconciliation obligations
- `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md` — refutation verdict the collapse rests on
- `.planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/` — D89-EVIDENCE.md, deferred-items.md

### Code surfaces
- `test/wiki-validation-137.test.mjs` — release-identity pin (3.21.9 → 3.22.0 bump target)
- `test/wal-visibility-trace.test.mjs` — the intentional default-off skip (D-01 amendment subject)
- `CHANGELOG.md`, `package.json` — version bump set
- `.github/workflows/ci.yml` — CI job list the evidence must reference (docker-publish on v* tags)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 147-04's checkpoint + CI-evidence task structure — direct template for the publication tasks
- `gh run view/list --repo jmaillot/Projects-Studio` patterns from 147-04's verifiers — exact-SHA run selection

### Established Patterns
- Release identity: package.json + lockfile + test pin + CHANGELOG move together (REL-01); v3.21.9 currently pinned
- Tag discipline: annotated v* tag, atomic with main fast-forward, no force/reuse/move; docker-publish triggered by tag push
- Suite baseline ledger: ROADMAP Constraints triple + PROJECT.md Current State, updated only from measured footers

### Integration Points
- `.github/workflows/ci.yml` docker-publish job (tag-triggered) — the GHCR publication mechanism
- Wiki byte-parity fence + Playwright wiki fence (v3.21) — must stay green on the combined tree
- Lint/format gates — were discharged in v3.21; criterion 3 requires green

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches, within the 147-04 publication precedent.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. (Upload-isolation and transients are carried forward as named watches per D-13/D-11, not deferred features.)

</deferred>

---

*Phase: 153-Close-Out Gate & Release Publication*
*Context gathered: 2026-12-06*
