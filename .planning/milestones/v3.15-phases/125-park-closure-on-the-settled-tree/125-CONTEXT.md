# Phase 125: Park Closure on the Settled Tree - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

The three R-16 contention parks close on the settled (fully formatted) tree, at the evidence tier their Phase-121 classification supports. All three were classified in 121-PARK-VERDICTS as "deterministic path: no — documented absence", with corrected coordinates identified (backup-routes :534, governance :197 member_released assertion, locale-registry :161). Phase 125 keys each park on its test name (line numbers demoted to hints), corrects the three stale header coordinates, attempts the Tier-1 measurement (×3 consecutive full-suite green at `--test-concurrency=2`), and writes the verdict each park's evidence supports into WINDOWS.md in the F1 row shape.

**The three parks:**
1. `test/backup-routes.test.mjs` — restore re-upload test (test at :534; header's `:48` KNOWN FLAKE comment is stale)
2. `test/governance.test.mjs` — operator workspaces delete (test at :197, member_released assertion inside; header's `:242` is stale and its quoted name belongs to a different test at :253)
3. `test/locale-registry-fixture.test.mjs` — i18n scan-gate test (:161; header carried no line ref)

**Standing constraints (ROADMAP §125, binding):** zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline tests / 0 documented failures (D-125-4: 2832 actuals) · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change · no test skipped, no retry added, `--test-concurrency=1` never adopted (R-20).

**The Tier-1 rule (from Accumulated Context, binding):** isolated green is the expected null result for a contention flake and closes nothing. A deterministic reproduction, or ×3 consecutive full-suite green at `--test-concurrency=2`, is the only closing evidence; otherwise the park closes as "documented, cause identified, unfixed". Retry-as-closure is forbidden — the D-125-1 protocol below is evidence-tolerant, not closure-by-retry.

</domain>

<decisions>
## Implementation Decisions

### ×3 protocol mechanics
- **D-125-1:** Retry-once-restart-count. A red run inside the ×3 window: if the failing test belongs to the two named park families (backup-scheduler :160 D-06 skipped_overlap; restore-overwrite "lock released" — the D-124-4 families), the run is retried ONCE; if green, the ×3 count RESTARTS from that green run (conservative: 3 consecutive greens, not 3 greens with a tolerated burst). A second consecutive red of the same family = that family's evidence is contention-real: the parks close as "documented, cause identified, unfixed" with the burst transcript as supporting evidence. ANY other failure (non-family test red) stops the phase immediately (record-don't-skip). Every run and retry lands in notes/ transcripts (Format 2 house style).

### Cause-naming
- **D-125-2:** Re-verify each named cause against the settled tree before it lands in a closure row. 121's code-path reads cited coordinates the reformat may have moved (server.js line numbers shifted in style(123-03); test files reformatted). Each cause statement is re-confirmed by grep/read on the shipped tree (3 cheap greps) — a stale cite in a closure row would repeat the exact mistake criterion 1 corrects.

### Header corrections
- **D-125-3:** Correct the three park header blocks IN their test files (annotate-not-rewrite per 121's precedent: the stale coordinate gets the corrected value + closure verdict appended; the park record is closed, not rewritten) AND write the WINDOWS.md F1-shape closure rows (park · test key · evidence tier · verdict · date). Criterion 1's "corrected against the formatted files" lands where the staleness lives. The header edits are docs-only: no assertion, no skip, no test logic touched.
- **D-125-3b:** PARK keying: each park is keyed on test NAME (line numbers demoted to hints in both headers and WINDOWS rows), per criterion 1 / PARK-02.

### Baseline figure
- **D-125-4:** Actuals govern (D-124-5 precedent): criterion 4's "2829 tests / 0 documented failures" is superseded by 2832/2801/31/0; record-don't-rewrite; verifier override if flagged.

### Run economy
- **D-125-5:** The LAST of the ×3 consecutive-green runs doubles as the phase's regression-gate run (same suite, flags, tree). The verifier still re-runs its own confirming run per its contract. Total: 3 evidence runs (+ retries per D-125-1) + 1 verifier run.

### Execution mode
- **D-125-6:** Executor per wave (123/124 precedent). Likely shape: plan 01 = coordinate re-verification + header corrections + WINDOWS rows prep; plan 02 = the ×3 evidence runs + verdicts + closeout. Planner decides decomposition.

### the agent's Discretion
- Exact wording of closure rows/headers within the F1-shape convention
- Whether a deterministic reproduction attempt is worth one scratch probe per park before the ×3 (121 says no deterministic path exists — a null scratch probe would corroborate but is not required; planner decides)
- Transcript file naming within notes/ conventions

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone / phase definition
- `.planning/ROADMAP.md` § Phase 125 — goal, standing constraints, 5 success criteria
- `.planning/REQUIREMENTS.md` § PARK-02..05 — acceptance criteria
- `.planning/phases/121-release-identity-archive-hygiene-park-classification/121-PARK-VERDICTS.md` — the classification this phase closes: corrected coordinates, code-path reads, per-park verdicts, the aggregate disposition
- `.planning/WINDOWS.md:206` — the F1 closure row shape (the one-line disposition convention)
- `.planning/phases/124-reformat-zone-test-last-and-the-19-re-anchors/124-CONTEXT.md` — D-124-4/5 precedents (named park families, actuals-govern)
- `.planning/STATE.md` — Accumulated Context's Tier-1 rule (binding): isolated green closes nothing

### Code under closure
- `test/backup-routes.test.mjs:534` (test at :534; stale header `:48`)
- `test/governance.test.mjs:197` (member_released assertion inside; stale header `:242`)
- `test/locale-registry-fixture.test.mjs:161` (scan-gate test)
- `WINDOWS.md` — closure rows land here
- `package.json` — `--test-concurrency=2` untouched; `git diff b4774cb1 -- package.json` = version line only (criterion 5)
- `e2e/playwright.config.mjs` — byte-identical (criterion 5)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 121-PARK-VERDICTS.md — corrected coordinates + code-path reads, liftable after D-125-2 re-verification
- The F1 row shape (WINDOWS.md:206) — closure-row convention with the close-not-rewrite rule
- D-124-4's named park families + their notes/ transcript precedent
- 2832/2801/31/0 as the governing actuals (D-124-5)

### Established Patterns
- Annotate-not-rewrite: stale coordinates corrected with the closure verdict appended, history preserved
- Format 2 notes/ transcripts for every evidence run
- Record-don't-rewrite for stale roadmap figures

### Integration Points
- Phase 125 closure rows → milestone-complete evidence for `/gsd-complete-milestone`
- Criterion 5's package.json/playwright-config immutability → the no-behaviour-change bookend
- The parks' verdicts feed R-16's resolution record

</code_context>

<specifics>
## Specific Ideas

- Criterion 1's grep -n confirmation: run `grep -n` for each corrected coordinate and quote the output in the transcript — the criterion names grep -n as the confirmation method.
- The ×3 window is per-milestone-tree: all 3 runs must be on the SAME commit (the shipped tree). Record the sha in every run transcript.
- If any park's Tier-1 measurement succeeds (×3 green), its closure verdict is "closed — Tier-1 full-suite evidence"; if the window fails, "closed as documented, cause identified, unfixed" with the D-125-2-verified cause. Both are honest closures; neither is a failure of the phase.
- WINDOWS.md rows follow :206's shape exactly: park id · test key (name, not line) · evidence tier · verdict · date.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 125-park-closure-on-the-settled-tree*
*Context gathered: 2026-11-29*
