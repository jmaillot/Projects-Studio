# Phase 175: Integrated Gate Re-Freeze & Release - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning

<domain>
## Phase Boundary

The milestone seals once. This phase runs the ordinary gate a single time on the final integrated candidate (the tree as 174 left it, zero product bytes moved after 172), records the observed quadruple beside the prediction, reconciles the skip allowance against the frozen reference, proves the sealed evidence tree byte-identical, then tags and publishes the release. It moves no product bytes; its only writes are evidence records, the STATE.md baseline refresh, the package.json version bump, the release tag, and the publish-conclusion follow-up.

</domain>

<decisions>
## Implementation Decisions

### Gate run conditions
- **D-01:** Single undisturbed run — the gate executes once with no other sessions or worktrees active during the run; the run duration is recorded, matching the v3.26 precedent (single undisturbed run, duration logged). — **Reversibility:** reversible — a re-run is cheap; only the record text changes.
- **D-02:** Candidate SHA snapshotted pre-run — HEAD is captured before the gate starts and the record can prove which commit the run measured; nothing is merged or committed mid-run.
- **D-03:** Seal then tag — the gate row and every record (MILESTONES.md close entry, STATE.md refresh) are written before the release tag is created; the tag points at a `.planning`-only descendant of the measured candidate, with zero non-`.planning` bytes between candidate and tag (owner-ruled 2026-12-12: exact-candidate tagging is impossible — the pre-gate version bump is a code-bearing commit, and `test/release-identity.test.mjs:36` pins the version inside the gate's own `npm test`). — **Reversibility:** one-way — once the tag is pushed, moving or reusing it is forbidden by the tagging rule; the seal must be complete first.

### Skip reconciliation record
- **D-04:** MILESTONES.md primary — the full reconciliation (observed counts, digest, per-skip attribution) lives in the `.planning/MILESTONES.md` v3.27 close entry; `.planning/STATE.md` carries a one-line gate row pointing at it.
- **D-05:** Verify frozen allowance — reconciliation means verifying the observed multiset matches the frozen +2/−1 allowance (skip digest `7b68e6aa…`). Counts are expected unchanged → no allowance re-wording this phase.
- **D-06:** Stop on any delta — if the observed skip multiset differs from the frozen reference, the phase halts for per-file attribution and fresh allowance text; skips are never silently renumbered or reworded. (Matches ROADMAP SC2: every count change paired with a text change.)

### Byte-identity proof
- **D-07:** Proven once, pre-tag — file count + aggregate digest recorded in the MILESTONES.md v3.27 close entry, with pre/post `cmp` silent over `.planning/milestones/`. No post-publish re-run.
- **D-08:** Same digest method as the v3.26 close (find | sort | hash over the sealed tree) — consistency with prior evidence outweighs method improvements.

### Release mechanics
- **D-09:** Version bump before the gate — the `package.json` version bump (3.26.3 → 3.27.0) lands in its own code-bearing commit BEFORE the single gate run, so the measured `npm test` (which pins the version literal via `test/release-identity.test.mjs:36`) runs on the bumped tree; the seal commit carrying the gate row, STATE.md update and close entry is `.planning`-only, and the tag points at its descendant (owner-ruled 2026-12-12: the same-commit wording was impossible under SC5 and the identity pin).
- **D-10:** Tag `v3.27.0` — minor bump per the milestone; three-component tag (owner-ruled 2026-12-12: `v3.27` is not valid semver, `docker/metadata-action` `type=semver` would skip it and publish `latest`-only, and AGENTS.md rule 4 requires `package.json` in sync with the tag; matches the `v3.26.0` precedent).
- **D-11:** Publish conclusion as follow-up commit — after the tag push, the `gh run list` docker-publish conclusion is recorded verbatim into the MILESTONES.md v3.27 close entry as a follow-up commit, completing the record (v3.26 pattern).

### Prediction construction
- **D-12:** Baseline + counted new cases — the predicted quadruple is computed by hand before the run: baseline 3576/3542/0/34 plus the exact case counts of every test file added this milestone (172 timer suite, 172/173 route pins), counted from the diff vs the v3.26 close. Not a pre-scan of collected totals.
- **D-13:** Stop and attribute — if the observed quadruple differs from the prediction, the seal stops and every case delta is attributed per file before any re-run; the same stop-on-delta discipline as the skip multiset (ROADMAP SC1).

### Failure handling
- **D-14:** Halt, no partial seal — if the gate, lint, `format:check`, or build exits non-zero on the candidate, the seal halts entirely: no partial record, no tag. The failure is diagnosed as its own work.
- **D-15:** Publish failure = record and stop — if docker-publish fails after the tag is pushed, the failure is recorded verbatim and work stops; no retag, no force-push, no tag deletion (tag reuse/moves are forbidden by the tagging rule).

### D-06 attestation edge
- **D-16:** New flake signature → record, claim not-empty, stop — if a new flake signature appears at the final candidate, it is recorded verbatim in the MILESTONES.md entry, D-06 is claimed NOT-EMPTY (no attestation), and the seal stops for diagnose-first treatment like any other delta.

### STATE.md baseline refresh
- **D-17:** Refresh in seal commit — the carried baseline line in `.planning/STATE.md` (currently citing the v3.26 close digest `7b68e6aa…` and 3576/3542/0/34) is updated in the seal commit to cite the v3.27 freeze: candidate SHA, observed quadruple, and skip digest. Future milestones then carry the v3.27 numbers.
- **D-18:** REQUIREMENTS.md not touched now — the house-standard paragraph in `.planning/REQUIREMENTS.md` still cites the 3576 baseline; this phase adds only a one-line reminder in the MILESTONES.md close entry that the next milestone's house standard must cite the v3.27 numbers. Editing REQUIREMENTS.md is not phase scope.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase definition
- `.planning/ROADMAP.md` §Phase 175 — goal, dependency on 174, the five success criteria (SC1..SC5)
- `.planning/REQUIREMENTS.md` §Qualification (QUAL-01) — full requirement text and the house-standard baseline (3576/3542/0/34, digest `7b68e6aa…`, D-05 re-freeze)
- `.planning/STATE.md` — carried baseline line and current position (174 complete, verified 18/18)

### Prior seal precedent (the pattern to reproduce)
- `.planning/MILESTONES.md` v3.26 close entry — gate row at candidate SHA, four commands exit 0, D-06 EMPTY, sealed 167 evidence tree proven byte-identical (1,273 files, pre/post `cmp` silent); the v3.27 close entry follows this shape
- `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-VERIFICATION.md` — state of the sealed tree at 174 exit; 175 measures this candidate
- `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-VALIDATION.md` and `174-PREDECLARATION.md` — the QUAL-02/QUAL-03 evidence this milestone adds to the frozen reference

### Tagging & publish rules
- `AGENTS.md` §Release tagging — code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt; next-tag determination (`git tag --list 'v*' --sort=-v:refname`), no tag reuse/moves, `gh run list` publish confirmation
- `.github/workflows/ci.yml` — the `docker-publish` job the tag push triggers

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- v3.26 close entry in `.planning/MILESTONES.md` — the exact prose shape for the gate row, byte-identity proof, and publish conclusion; replicate its structure for v3.27
- Skip-multiset digest pipeline (frozen 33-name reference, digest `7b68e6aa…`, allowance +2/−1) — already established; this phase only verifies
- `gh` CLI available and authenticated for the docker-publish conclusion

### Established Patterns
- House standard: gate measured on the integrated candidate, exit 0 across gate/lint/format/build; D-06 claimed only if EMPTY; sealed evidence append-only
- Phase ordering: 171 → 172 → 173 → 174 → 175 strictly serialized; 175 starts only after 174's bytes are final

### Integration Points
- `.planning/MILESTONES.md` v3.27 close entry (new) — primary record
- `.planning/STATE.md` — baseline refresh + session record
- `package.json` `version` — bump to 3.27 in the seal commit
- Git tag `v3.27` → triggers `docker-publish` in `.github/workflows/ci.yml`

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. The discussion consistently chose "reproduce the v3.26 close pattern exactly" over any new method.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 175-Integrated Gate Re-Freeze & Release*
*Context gathered: 2026-12-12*
