# Phase 121: Release Identity, Archive Hygiene & Park Classification - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the repository's account of what shipped true and leave the tree a clean starting point —
a real `3.13.0` release record (CHANGELOG entry, `package.json` + `package-lock.json` at
`3.13.0`, a disprovable release-identity test), an archive split that moves phases 106→118 into
six destination folders by `git mv` and deletes the byte-identical 101–105, dead bookkeeping
purged (stale `milestone.lock`, three dead `Active` entries), and a written classification per
R-16 park deciding whether a code fix must precede the reformat. Zero product code churn: this
phase moves files, writes records, and reads code. Milestone-level decisions already locked:
bump target is `3.13.0` (never `3.14.0`), `git mv` not `cp`, the `v3.13` tag is annotated not
re-pointed, one-line dispositions per dead entry.

</domain>

<decisions>
## Implementation Decisions

### Archival mechanics (ARC-01..04)
- **D-121-1:** Commits are cut **by operation, not by milestone** — one commit for the 13
  `git mv` (106→118 into the six destination folders), one commit for the 101–105 deletion,
  one commit for the stale `milestone.lock` removal. Diff review and bisect follow operation
  type, not milestone grouping.
- **D-121-2:** The archival proofs live in the **phase dir only** (SUMMARY/VERIFICATION): the
  recorded silent `diff -rq` for 101–105 vs `milestones/v3.6-phases/`, and the `R100` rename
  detection check for the `git mv` batch. No per-destination-folder notes.

### Park classification placement (PARK-01)
- **D-121-3:** The classification verdicts land in **the phase dir + the test files' KNOWN
  FLAKE headers**. Each of the three park files (`test/backup-routes.test.mjs`,
  `test/governance.test.mjs`, `test/locale-registry-fixture.test.mjs`) gets its stale
  coordinates corrected (PARK-02: `~:508`/`:48` → real test line, `:242` → inside the test
  starting `:197`, locale-registry → the scan-gate test at `:161`) plus a one-line verdict.
  No other change to the test files — they are reformatted in Phase 124 anyway. WINDOWS.md
  closure rows wait for Phase 125.

### Release record shape (REL-01..04)
- **D-121-4:** Three commits: (1) CHANGELOG `3.13.0` entry + `npm version` bump, (2)
  `test/release-identity.test.mjs` as the guard, (3) the tag/version discrepancy annotation
  in `milestones/v3.13-ROADMAP.md`. The test is green on arrival because the state commit
  precedes it; the annotation is a separate historical-honesty act.
- **D-121-5:** The bump uses **`npm version 3.13.0 --no-git-tag-version`**, not manual edits —
  it writes both lockfile version fields (root and `packages[""]`) correctly, avoiding
  split-brain.

### Internal sequencing
- **D-121-6:** Operations run **REL → archive → PROJECT.md purge → park classification**.
  The classification reads the tree last, after every file move, so nothing moves under it.

### the agent's Discretion
- Exact wording of the CHANGELOG entry, drawn from MILESTONES.md + PROJECT.md §v3.13.
- Exact placement of the annotation line in `v3.13-ROADMAP.md` (near the top, matching the
  annotate-not-rewrite style used in the v3.12 constraints line).
- The classification report's internal structure, as long as each verdict names a
  deterministic code path as `file:line` or documents its absence, plus the disposition
  (fix in INSERTED `121.1` / documented closure in Phase 125).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Release identity
- `.planning/MILESTONES.md` — the shipped v3.13 record the CHANGELOG entry must faithfully transcribe
- `.planning/PROJECT.md` §"Milestone v3.13 Sweep Fix & Picker Design" — SF-01..04, PK-01..03 highlights
- `CHANGELOG.md` — entry format (`## [3.12.0] — 2026-11-29 — …`), the new entry goes immediately above
- `package.json` / `package-lock.json` — version fields to bump (root + `packages[""]`)

### Archive
- `.planning/milestones/v3.6-phases/` — the byte-identity comparison target for 101–105
- `.planning/milestones/v3.13-ROADMAP.md` — receives the tag/version annotation (annotate-not-rewrite)
- `.planning/PROJECT.md` — holds the three dead `Active` entries to purge with dispositions

### Parks
- `test/backup-routes.test.mjs:25-55` — the family header (KNOWN FLAKE, R-16); real target is the
  restore re-upload test (~`:534`), header cites stale `~:508`
- `test/governance.test.mjs:1-11` + `:197` — sibling header; recorded `:242` is inside the test
  starting at `:197`; "operator-workspaces-members" test name does not exist
- `test/locale-registry-fixture.test.mjs:1-12` + `:161` — sibling header; the scan-gate test at `:161`
- `.planning/research/SUMMARY.md` §6-7 — why isolated green is the null result, and the adopted
  classification-before-measurement protocol
- `.planning/research/PITFALLS.md` §Pitfall 8 — full evidence for the contention-family argument

### Standing constraints
- `.planning/ROADMAP.md` Phase 121 section — success criteria and standing constraints line

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `.planning/WINDOWS.md` line 206 — the exact closure-row shape a park closure uses (F1 row,
  annotate-not-rewrite); Phase 125 consumes it, this phase's verdicts must be written so that
  row can be lifted verbatim later.
- `scripts/i18n-scan.mjs:43` — `EXCLUDED_FILES` precedent for how this repo documents
  exclusions with reasons (style to imitate for the annotation).
- `test/backup-scheduler.test.mjs:198` (v3.12/119 precedent) — how a widened assertion was
  annotated without rewriting the record.

### Established Patterns
- **annotate-not-rewrite** (D-119-6) — historical records are annotated, never silently
  rewritten; applies to `v3.13-ROADMAP.md` and the KNOWN FLAKE headers.
- **mv-not-cp** — v3.6's copy-archive left 5 byte-identical duplicates; `git mv` preserves
  `R100` rename detection.
- **Commit discipline** — `gsd_run query commit "docs(121): …" --files …`, one concern per
  commit.

### Integration Points
- `package.json` `version` ↔ `package-lock.json` (two fields) ↔ `CHANGELOG.md` first heading —
  the three surfaces `test/release-identity.test.mjs` will assert equal.
- `.planning/milestone.lock` (phase 100, dead pid 671936) — delete, not re-point.
- Phase directory `.planning/phases/` — after the mv batch, `phases clear --confirm` must
  report `{"cleared": 0}`.

</code_context>

<specifics>
## Specific Ideas

- The release-identity test must be **disprovable, not decorative**: mutating any one of the
  three version fields must turn it red, and that red run is recorded (SC 2 of the roadmap).
- The classier verdicts must be written as `chemin déterministe: oui/non + file:line ou
  absence documentée + disposition (fix en 121.1 / fermeture documentée en 125)` — the shape
  PARK-03 already requires downstream.

</specifics>

<deferred>
## Deferred Ideas

- WINDOWS.md closure rows for the parks — Phase 125's work (PARK-04), not this phase.
- The 6 pre-existing e2e failures and the two other known transients — outside this phase.
- Runner serialization (`--test-concurrency=1`) — R-20, parked with measured cost.

</deferred>

---

*Phase: 121-release-identity-archive-hygiene-park-classification*
*Context gathered: 2026-11-29*
