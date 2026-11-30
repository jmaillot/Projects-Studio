# Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

The last and largest prettier zone reformats: **168 files, all under `test/`** (measured this session — repo-wide `--check` warns on exactly 168 paths, zero non-test). The zone lands LAST so every repair the earlier zones hosted has already settled (the 11 Phase-123 repair sites live in test/ files). The reformat-caused assertion failures inside test/ itself (ROADMAP's "19", an estimate) are closed by re-anchoring each assertion's **matching strategy** — never its expected value, never a skip, never a widen. Phase 124 also closes the repo-wide format gate: `npx prettier --check .` exits 0 for the whole milestone (FMT-07) and proves FMT-09's milestone-wide whitespace-only audit.

**Standing constraints (ROADMAP §124, binding):** zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline tests / 0 documented failures (see D-124-5 for the figure) · `--test-concurrency=2` unchanged · no src/ or server.js behaviour change · no assertion skipped, deleted, or widened to `.*` to manufacture a green run.

**Known landmines carried from 123:**
- The D-06 contention-flake park family lives IN this zone: `test/backup-scheduler.test.mjs:160` (skipped_overlap) and `test/restore-overwrite.test.mjs` ("lock released") — environmental at `--test-concurrency=2`, pre-dates the reformat, must not be blamed on it (D-124-4 protocol).
- `.skip(` count is 3 at HEAD and 3 at b4774cb1 (compose-config ×2, export-xlsx ×1) — criterion 3 requires it unchanged.
- The stale "2829" baseline figure vs measured 2832/2801/31/0 (D-124-5).

</domain>

<decisions>
## Implementation Decisions

### The measured re-anchor list
- **D-124-1:** Measure-first contract, mirroring D-122-6 / D-123-6. Research scratch-formats the test/ zone, runs the suite, and records the EXACT failing-assertion list (file:line, the assertion's source-text target, what the reflow broke, proposed repair class). That measured list is the execution contract; ROADMAP's "19" is annotated as an estimate in the summary if actuals differ. The phase summary lists every entry with its repair class (bounded slice · paren-agnostic · whitespace-tolerant table regex · single-line-call re-anchor) per criterion 1.

### Commit shape
- **D-124-2:** Single zone commit `style(124-01)` over all 168 files — matches ROADMAP's "the test/ zone" singular, one full gates cycle, one per-zone diff audit for criterion 3/FMT-09. Mechanical purity proven by the round-trip method (byte-equal to prettier(parent)) per the 123 precedent (`git diff -w` unsatisfiable on real reflows).
- **D-124-3:** Repairs precede the zone commit as `fix(124-01-a)` (mirroring 123-01-a/-03-a/-04-a): scratch-verified against the formatted tree first, then committed touching only test/ files, so `style(124-01)` is a pure reflow. If research finds repairs needed BEFORE the zone can even be measured (e.g. a matcher that breaks mid-scratch), same pattern applies.

### Gates and the flake protocol
- **D-124-4:** One-retry protocol for the NAMED park families only: a red gate whose failing test is `backup-scheduler.test.mjs:160` (D-06 skipped_overlap) or the `restore-overwrite.test.mjs` "lock released" family is re-run ONCE; green re-run = gate passed with the transcript recorded in notes/; second consecutive red = STOP and diagnose as a real regression (record-don't-skip). ANY other failure stops immediately. This is not the forbidden retry-as-closure pattern — the parks close (or don't) in Phase 125 on their own evidence tier; here the protocol only prevents a documented environmental flake from stalling a mechanical zone.
- **Gate order per D-123-5 convention, after the zone commit:** `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test` (timeout 900) → `git status --short` empty → `npx prettier --check .` exit 0 (criterion 2). `npm run build` too (criterion 4).

### Baseline figure
- **D-124-5:** Actuals govern: criterion 1's "2829 tests / 0 documented failures" is superseded by the measured clean-tree figure **2832 tests / 2801 pass / 31 skipped / 0 fail** (the +3 landed legitimately in 121–123). Record-don't-rewrite: no ROADMAP criterion text edited; annotation in the phase summary; verification override if the checker flags it. Consistent with D-123-6 and the 122 verifier override precedent.

### No-widening proof and FMT-09
- **D-124-6:** Criterion 3's no-widening proof is a mechanical diff audit, executed in 124:
  - `.skip(` count across test/ equals b4774cb1's (3), via `git grep -o '\.skip(' b4774cb1 -- test/ | wc -l` vs HEAD.
  - Every regex-literal-looking line added by the phase's test/ diffs is enumerated and classified: re-anchor (allowed) vs value edit (defect) vs `.*` widen (forbidden). No `.*` quantifier lines introduced.
  - FMT-06's rule restated in the plan: matching strategy only.
- **D-124-7:** FMT-09's milestone-wide audit runs IN 124 at phase end: `git diff -w b4774cb1 -- . ':!.planning'` shows whitespace/reflow only across all five zones. The literal `git diff -w` non-emptiness per-commit is superseded by the round-trip proof per-commit (123 precedent) — the milestone-wide check is the criterion-5 letter, run once here so 125 inherits a proven-clean tree.

### 123-repair regression sweep
- **D-124-8:** Research pre-verifies all 11 Phase-123 repair sites survive the test/ reformat: scratch-format test/ in place (with `--config .prettierrc.json`), run the 11 host files + the three pin files, record which matchers still hold (expected: all — they were built whitespace-tolerant) and which re-break. Re-broken matchers join D-124-1's measured list as additional re-anchors. Evidence transcript in notes/ (PATTERNS Format 2 house style).

### Execution mode
- **D-124-9:** Same structure as 123: executor subagent per wave, tracer plan first (scratch format + measured failure list + 123-repair sweep), then repair commit + zone commit + proofs. Proven 5/5 this milestone with deviations documented.

### the agent's Discretion
- Wave decomposition (e.g. 124-01 measurement+repair plan / 124-02 zone commit + proofs — planner decides; 123's five-plan shape need not be replicated for a single zone).
- Exact regex/repair shapes per site (must satisfy FMT-06: strategy only, no value edits).
- Scratch-file locations and cleanup discipline (always `--config .prettierrc.json` explicit; /tmp/opencode/ for copies).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone / phase definition
- `.planning/ROADMAP.md` § Phase 124 — goal, standing constraints, 5 success criteria (criterion 1's 2829 figure → D-124-5)
- `.planning/REQUIREMENTS.md` § FMT-05, FMT-06, FMT-07, FMT-09 — acceptance criteria
- `.planning/phases/123-reformat-zones-src-e2e-server.js-rest/123-CONTEXT.md` — inherited conventions (D-123-5 gate order, scratch-proof discipline)
- `.planning/phases/123-reformat-zones-src-e2e-server.js-rest/123-RESEARCH.md` — the 11 landed repair sites (rows 1–11) with file:line + repair class; the D-124-8 sweep targets
- `.planning/phases/123-reformat-zones-src-e2e-server.js-rest/123-05-SUMMARY.md` — the flake-family record (restore-overwrite) + criterion-1 proof (168 test/-only warns)
- `.planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-E2E-BASELINE.md` — untouched this phase (no e2e re-run in 124; D-123-7 scoped the run to 123)

### Code under reformat
- `test/` — all 168 files (measure-first: research records the exact list)
- `test/backup-scheduler.test.mjs:160` + `test/restore-overwrite.test.mjs` — the named park families (D-124-4)
- `test/compose-config.test.mjs`, `test/export-xlsx.test.mjs` — the 3 legit `.skip(` sites (criterion-3 count anchor)
- `.prettierrc.json` — byte-identical to `b4774cb1`; ALWAYS pass `--config .prettierrc.json` explicitly on scratch copies
- `.prettierignore` — 122's four carve-outs stay untouched; `--check .` exit 0 is measured around them

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 123's repair-class vocabulary + per-class in-repo analogs (123-PATTERNS.md §13/13) — whitespace-tolerant regex house style, bounded-slice idiom, paren-agnostic forms
- Round-trip purity proof method (prettier(parent) byte-equal) — proven across 85 file-commits in 123
- PATTERNS Format 2 notes/ transcript convention — every scratch proof lands as evidence
- `git grep -o '\.skip(' b4774cb1 -- test/` — the count anchor for criterion 3

### Established Patterns
- `fix(124-01-a)` repairs precede `style(124-01)` reflow (123 wave pattern)
- Literal gates after the zone commit, D-123-5 order
- Record-don't-rewrite: stale figures annotated, never edited; deviations documented in SUMMARY

### Integration Points
- Phase 124 zone commit → Phase 125 parks close on the settled tree (PARK-02..05)
- FMT-09 audit (D-124-7) → 125 inherits the proven-clean tree
- The 123 landed repairs (rows 1–11) → sweep-verified under the reformat (D-124-8)

</code_context>

<specifics>
## Specific Ideas

- Formatting test/ can shift test timing/interleaving at `--test-concurrency=2` — the one-retry protocol (D-124-4) is the guard; transcripts of every retry go to notes/.
- Criterion 1's summary table: one row per re-anchor with repair class + strategy — planner should template this into the plan's summary task.
- If the measured re-anchor count is 0 (all 168 files format clean without breaking assertions), D-124-1 still stands — record the null result with the scratch transcript as evidence (same discipline as 122's scratch proofs).
- The e2e suite is NOT re-run in 124 (D-123-7 scoped e2e to 123's e2e zone commit; test/ reformat doesn't touch e2e specs).

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 124-reformat-zone—test/-last,-and-the-19-re-anchors*
*Context gathered: 2026-11-29*
