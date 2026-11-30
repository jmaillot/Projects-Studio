# Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors - Research

**Researched:** 2026-11-29 (all findings measured on the live tree, HEAD `2305b4c30`→ clean tree restored; scratch transcript in `notes/scratch-format-test-zone-measurement.txt`)
**Domain:** Prettier reformat of the test/ zone (168 files) with matching-strategy re-anchors and milestone-wide FMT-07/FMT-09 proofs
**Confidence:** HIGH — every load-bearing claim below was measured this session; the headline contradicts the ROADMAP estimate in the *good* direction.

## Summary

The phase's core deliverable — the measured re-anchor list (D-124-1) — is **empty**. I scratch-formatted all of `test/` in place (`npx prettier --write --config .prettierrc.json test`: 168 files changed, 7905+/3204−), ran the full suite, and got **2832 tests / 2801 pass / 31 skipped / 0 fail — zero failures**, byte-identical in counts to the clean-tree baseline. ROADMAP's "19 reformat-caused failures" (and REQUIREMENTS FMT-05/FMT-06's "167 files"/"19 failures" figures) are estimates that did not materialize: reformatting test/ breaks **no assertion**. The tree was then restored (`git checkout -- test` → `git status --short -- test` empty), and the baseline warn count (168, all under test/) re-confirmed.

Why test/ is so much more robust than src/ was: test/ files read mostly *string literals, fixtures, and regexes over server/src source*, not over test/ itself — and prettier never alters string-literal content, test titles, or the semantic shape of a regex literal (it only re-indents/re-wraps the test file's own code). The only cross-file test→test source-text assertion (`test/restore-source-resolution.test.mjs:753-754`) is a plain `includes('never a 4xx/5xx')` content pin — content-literal, reformat-immune by construction. The D-124-1 null-result protocol from CONTEXT specifics ("if the measured re-anchor count is 0 … record the null result with the scratch transcript as evidence") applies verbatim.

D-124-8's 11-repair sweep also measured **all green**: every Phase-123 repair host file plus the three pin files passes in isolated runs on the formatted tree (13 files, 279 tests, 0 fail). The whitespace-tolerant house style did its job — nothing re-broke, so no additional re-anchors join the (already empty) list. e2e `--list --config e2e/playwright.config.mjs` reports the contract figure **159 tests in 27 files** unchanged. Gate timing measured: scan 4.2 s + lint 7.3 s + build 4.9 s + npm test **4m36s** → a full gate cycle ≈ **4m55s**.

**Primary recommendation:** a two-plan phase per D-124-9: **plan 01** = the zone commit itself (`fix(124-01-a)` is *not needed* — no repairs exist; go straight to `style(124-01): reformat test/ zone (FMT-05)` over all 168 files) followed by the full D-123-5 gate cycle, `--check .` exit 0 (FMT-07), and the per-criterion proofs; **plan 02** = the D-124-6 mechanical diff audit (`.skip` census + regex-added-lines classification) + the D-124-7 FMT-09 milestone-wide `git diff -w b4774cb1 -- . ':!.planning'` audit + the criterion-1 summary table listing **zero** re-anchors (null result annotated, "19" superseded). The planner should treat "19" exactly like the "2829" figure: an estimate annotated in the summary, never rewritten.

<user_constraints>
## User Constraints (from CONTEXT.md — binding)

### Locked Decisions (D-124-1..9 — see 124-CONTEXT.md verbatim; enforced in plans)
- **D-124-1** measure-first: scratch-format test/, record the EXACT failing-assertion list; that list is the execution contract. **Measured this session: the list is empty (0 re-anchors).**
- **D-124-2** single zone commit `style(124-01)` over all 168 files, round-trip purity proof (byte-equal to prettier(parent)).
- **D-124-3** repairs precede the zone commit as `fix(124-01-a)`. **Moot: zero repairs measured.**
- **D-124-4** one-retry protocol for the NAMED park families only (backup-scheduler.test.mjs:160 skipped_overlap; restore-overwrite "lock released"); any other failure stops immediately.
- **D-124-5** actuals govern: criterion 1's "2829" superseded by measured **2832 / 2801 / 31 / 0**; record-don't-rewrite.
- **D-124-6** mechanical diff audit: `.skip(` count == b4774cb1's 3; every regex-literal-looking added line classified (re-anchor vs value edit vs `.*` widen — none of the latter two).
- **D-124-7** FMT-09 milestone-wide audit in 124: `git diff -w b4774cb1 -- . ':!.planning'` whitespace/reflow only.
- **D-124-8** research pre-verifies the 11 Phase-123 repair sites + 3 pin files survive the test/ reformat. **Measured: all 13 green.**
- **D-124-9** execution mode: tracer plan first, then repair commit + zone commit + proofs. **Tracer finding: no repair commit.**

### the agent's Discretion
Wave decomposition · exact regex/repair shapes (moot) · scratch-file locations and cleanup discipline (always `--config .prettierrc.json`; /tmp/opencode/ for copies).

### Deferred Ideas (OUT OF SCOPE)
None.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FMT-05 | test/ zone reformats last (REQUIREMENTS says 167 files) | Measured: **168 warn paths, all under test/**; `--write test` changes exactly 168 files (212 tracked test/*.mjs total; 44 already prettier-clean). REQUIREMENTS' "167" is stale by 1 — annotate, don't rewrite. |
| FMT-06 | the 19 reformat-caused failures repaired by matching-strategy re-anchor; no value edits/skips/`.*` widens | Measured: **0 failures** on the formatted tree → 0 repairs required. Null result recorded with scratch transcript; "19" annotated in the phase summary. |
| FMT-07 | `prettier --check .` exits 0; `.prettierrc.json` byte-identical to b4774cb1 | Achievable exactly as measured: after the zone commit the 168 warns are the only remaining non-clean paths in the repo. `.prettierrc.json` verified byte-identical to b4774cb1 this session. |
| FMT-09 | `git diff -w` per zone whitespace/reflow only | Round-trip proof method (123 precedent, 85/85 byte-equal) applies to the test/ zone commit; milestone-wide `git diff -w b4774cb1 -- . ':!.planning'` audit per D-124-7. Caveat: `git diff -w` on the test/ zone commit will be non-empty (reflow joins/splits survive -w — 4th-wave precedent); use round-trip per-commit, milestone-wide check is the criterion-5 letter. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| test/ zone reformat (168 files) | Repository/format layer | — | pure prettier output; no behaviour tier touched |
| Re-anchor repairs (0 measured) | test/ files only | — | FMT-06 matching-strategy discipline; moot this phase |
| FMT-07 repo-wide check gate | scripts/gate layer | — | `npx prettier --check .` at project root |
| FMT-09 milestone audit | git/diff layer | — | `git diff -w b4774cb1` + round-trip per-commit |
| e2e gate contract | e2e/ (untouched) | — | no e2e re-run in 124 (D-123-7); `--list` stability only |

## Measured Results (this is the deliverable)

### The measured re-anchor list (D-124-1) — EMPTY

Formatted all 168 test/ files in place → full `npm test` (timeout 900, wall 4m36s) →
**ℹ tests 2832 / pass 2801 / fail 0 / skipped 31 / cancelled 0** — identical to the clean-tree
baseline (D-124-5's actuals). Neither documented flake family fired during the measured run
(backup-scheduler.test.mjs:160 skipped_overlap and the restore-overwrite "lock released"
family both green under `--test-concurrency=2`). Zero re-anchor candidates; zero flake
interventions needed.

**Comparison to ROADMAP's "19":** actual 0. The estimate is superseded per D-124-5's
record-don't-rewrite discipline — annotate in the phase summary, never edit ROADMAP text.

### D-124-8 sweep — 11 repair hosts + 3 pin files, all survive

Isolated runs (`node --test --test-concurrency=1 <file>`) on the formatted tree:

| File | tests/pass/fail | 123 repair row |
|------|-----------------|----------------|
| test/backup-history-client.test.mjs | 26/26/0 | rows 2 |
| test/xws-gate.test.mjs | 4/4/0 | row 3 |
| test/mappings-client.test.mjs | 45/45/0 | row 4 |
| test/restore-client.test.mjs | 32/32/0 | row 5 |
| test/pwa-banner.test.mjs | 35/35/0 | row 6 |
| test/export-client.test.mjs | 20/20/0 | row 7 |
| test/governance-console.test.mjs | 10/10/0 | row 8 |
| test/backup-ftp-wiring.test.mjs | 27/27/0 | row 9 |
| test/restore-created-by.test.mjs | 6/6/0 | row 10 |
| test/backup-smb-restore-gates.test.mjs | 12/12/0 | row 11 |
| test/i18n-core-features.test.mjs | 26/26/0 | 123-00 verbs fix (pin 86) |
| test/i18n-shell.test.mjs | 18/18/0 | pins 634/95/64 |
| test/i18n-toast.test.mjs | 8/8/0 | pin comment format |

**Expected per D-124-8, confirmed: all matchers survive** — the 123 repairs were built
whitespace-tolerant and the test/ reformat only re-wraps their own code, not the src/server
source they read. No re-broken matchers → no additional re-anchors.

### New regex-literal / cross-file risk inventory (feeds D-124-6) — clean

- **Tests asserting over OTHER test files' source text:** exactly one —
  `test/restore-source-resolution.test.mjs:753-754` reads
  `test/backup-checksum.test.mjs` and asserts
  `checksumTest.includes('never a 4xx/5xx')` — a string-literal content pin.
  Prettier never alters string-literal content; **survives by construction** (and passed
  both on the formatted and clean trees). Class: *survives under reformat*.
- **Assertions reading test/ files with split('\n')/single-line assumptions:** the four
  `split('\n')` sites (`compose-config:27`, `notif-hydration:41`, `static-db-audit:20`,
  `xws-gate:39`) all read **src/server source, not test/** — all green on the formatted tree.
  No test/→test/ line-structure assertion exists.
- **Directory walkers:** `export-prohibition.test.mjs` walks src/ and export/ only;
  `activity-verbs.test.mjs:49` walks src/. No walker reads test/ (except fixture reads of
  `test/fixtures/*.json` — and the reformat touches **zero non-.mjs files** under test/:
  measured `git diff --name-only -- test | grep -v '\.mjs$'` empty).
- **only-runs-on-formatted-tree class:** none — the suite is green on both the clean tree
  and the formatted tree, so no assertion has direction-coupled formatting assumptions.

### `.skip` anchor + census baseline (D-124-6 inputs)

| Metric | b4774cb1 | HEAD (clean) | formatted tree |
|--------|----------|--------------|----------------|
| `git grep -o '\.skip(' -- test/ \| wc -l` | **3** | **3** (compose-config ×2, export-xlsx ×1) | **3** |
| regex-bearing lines in test/*.mjs (census regex below) | 413 | 413 | **412** |

⚠️ The regex-line census is **not reflow-stable**: prettier moved regex-bearing lines across
line boundaries in `test/db-adapter.test.mjs` (13→14), `test/export-prohibition.test.mjs`
(9→8), `test/static-db-audit.test.mjs` (4→3) — a line-join/split shift, zero regex content
added or removed. The D-124-6 audit MUST classify **added lines of the phase's test/ diffs**
(`git diff b4774cb1 HEAD~pre-phase -- test/ | grep '^+' | grep -E 'regex-like'`), NOT a
whole-tree census, or the reformat itself will produce three false positives.

### e2e --list stability (focus 4)

`npx playwright test --list --config e2e/playwright.config.mjs` on the formatted test/ tree:
**159 tests in 27 files — unchanged** (the e2e gate contract). Caveat: bare
`npx playwright test --list` from the repo root reports "0 tests in 0 files" — the
`--config e2e/playwright.config.mjs` flag (as in package.json's `e2e` script) is required.
No e2e run in 124 (D-123-7 scope stands).

### Gate timing (focus 6) — measured on the formatted tree

| Gate | Wall clock (measured) |
|------|----------------------|
| `node scripts/i18n-scan.mjs` | 4.2 s (exit 0, all-zero line) |
| `npm run lint` | 7.3 s (exit 0) |
| `npm run build` | 4.9 s (✓ built in 321ms) |
| `npm test` (`--test-concurrency=2`, duration_ms 276363) | **4m36s** |
| **Full gate cycle** | **≈ 4m55s** — size the plan budget at ~5–8 min per full cycle (one cycle suffices: single zone commit) |

## Common Pitfalls

### Pitfall 1: Inventing 19 repairs because the ROADMAP says "19"
**What goes wrong:** an executor "repairs" 19 non-broken assertions — every such edit violates
FMT-06 (value edits/skips/widens forbidden) and manufactures churn.
**Avoid:** D-124-1's list is the execution contract and it is EMPTY. Zero repairs; the
`fix(124-01-a)` slot is moot. Plan the zone commit directly.

### Pitfall 2: Scratch formatting without `--config .prettierrc.json`
**What goes wrong:** defaults (double quotes) invalidate every measurement.
**Avoid:** always pass `--config .prettierrc.json` explicitly, run from project root
(re-confirmed this session).

### Pitfall 3: Treating a park-family failure as a re-anchor candidate
**What goes wrong:** backup-scheduler:160 / restore-overwrite "lock released" go red under
concurrency 2 → executor "repairs" a flake.
**Avoid:** D-124-4 protocol: named families only, one re-run, transcript to notes/. Neither
fired during the measured run; both are green today.

### Pitfall 4: Bare `playwright test --list` reporting 0 tests
**What goes wrong:** the e2e-stability check reads "0 tests in 0 files" and panics.
**Avoid:** use `--config e2e/playwright.config.mjs` (159/27 is the contract).

### Pitfall 5: Whole-tree regex census for the D-124-6 audit
**What goes wrong:** the census shifts 413→412 from the reformat itself (3 files above) —
false "regex lines added" findings.
**Avoid:** classify added lines (`git diff` `^+` lines) of the phase's test/ commits, not a
tree-level count.

### Pitfall 6: Expecting `git diff -w` to be empty on the zone commit
**What goes wrong:** 4th consecutive wave where reflow joins/splits survive `-w`.
**Avoid:** round-trip proof per-commit (prettier(parent) byte-equal, 123 precedent);
D-124-7 already supersedes the literal check.

### Pitfall 7: "167 files" (REQUIREMENTS) vs 168 measured
**What goes wrong:** an executor hunts for a missing file.
**Avoid:** 168 is measured (warn list = exactly 168 paths, all test/; `--write test` changed
exactly 168). Annotate the −1 staleness, don't rewrite.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Measuring re-anchor impact | grep-inventories of assertion shapes | the real suite on the real formatted tree (this session's method) | the suite IS the oracle — grep missed nothing, but only the run proves it |
| Purity proof | `git diff -w` emptiness | prettier round-trip byte-equality per commit | proven 85/85 in 123 |
| e2e contract check | re-running e2e | `--list --config e2e/playwright.config.mjs` | D-123-7 scoped the run; --list verifies the gate contract |

## Code Examples

### The zone commit sequence (D-124-2/3/9, adjusted for the empty repair list)
```bash
# 1. reformat (the ONLY content commit)
npx prettier --write --config .prettierrc.json test          # 168 files
git add test && git commit -m "style(124-01): reformat test/ zone (FMT-05)"
# 2. round-trip purity: prettier(parent) byte-equal per file
# 3. full gates (D-123-5 order): scan → lint → npm test (timeout 900) → git status empty
# 4. npx prettier --check .   → exit 0 (FMT-07)
# 5. npm run build            → exit 0 (criterion 4)
```

### D-124-6 added-lines classification (not a census)
```bash
git diff <pre-phase-HEAD> HEAD -- test/ | grep '^+' | grep -E 'new RegExp|/[^/ ]*\\\\' \
  | classify: re-anchor (allowed) vs value edit (defect) vs .* widen (forbidden)
git grep -o '\.skip(' b4774cb1 -- test/ | wc -l   # 3, must equal HEAD's count post-phase
```

### D-124-7 milestone-wide audit (criterion 5 letter)
```bash
git diff -w b4774cb1 -- . ':!.planning'   # whitespace/reflow only across all five zones
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 0-failure result is stable across executor runs (no ordering/time-dependent re-anchor appears only under executor conditions) | Summary | If a single assertion goes red at execution, D-124-4 says ANY non-park failure stops immediately — the planner should carry one generic re-anchor contingency task (matching-strategy only) sized for 1–2 sites, with the 123-PATTERNS class vocabulary as the recipe |
| A2 | `.prettierrc.json` stays byte-identical through execution (verified today; executor must re-verify) | FMT-07 | criterion 2 fails; trivial re-check |

## Open Questions

1. **Does criterion 1's "all 19 passing by name" need a verifier override?**
   - What we know: 0 failures measured; the "19" figure cannot be satisfied literally.
   - Recommendation: same treatment as D-124-5's "2829" — summary annotation, verifier
     override if flagged. No ROADMAP edits.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| prettier (npx, repo-local) | zone reformat | ✓ | repo-pinned | — |
| node --test | npm test | ✓ | current | — |
| playwright CLI | e2e --list | ✓ | ^1.65.1 (package.json) | — |
| eslint / vite | lint / build gates | ✓ | repo-pinned | — |

**Missing dependencies:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (node --test), `npm test` with `--test-concurrency=2` |
| Config file | package.json scripts (no separate config) |
| Quick run command | `node --test --test-concurrency=1 test/<file>` |
| Full suite command | `npm test` (timeout 900; measured 4m36s) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FMT-05 | 168 test files prettier-clean | mechanical | `npx prettier --check test` exit 0 | ✅ |
| FMT-06 | 0 assertion failures post-reformat; no value edits | suite + diff audit | `npm test` + `git diff -w <zone-commit> -- test` review | ✅ |
| FMT-07 | repo-wide check exit 0; prettierrc byte-identical | mechanical | `npx prettier --check .` + `git diff --exit-code b4774cb1 -- .prettierrc.json` | ✅ |
| FMT-09 | milestone-wide whitespace-only diff | mechanical | `git diff -w b4774cb1 -- . ':!.planning'` review | ✅ |

### Sampling Rate
- **Per task commit:** the full gate cycle (only one content commit exists)
- **Phase gate:** full suite 0-fail + `--check .` exit 0 before `/gsd-verify-work`

### Wave 0 Gaps
None — existing test infrastructure covers all phase requirements; this phase ADDS no tests.

## Security Domain

Not applicable in the implementation sense (no auth/session/crypto code touched; pure
reformat). Standing guardrails that DO apply: no assertion weakening (an assertion widened to
`.*` is a security-relevant weakening of the repo's own test suite — D-124-6 audit guards
this); no npm installs (supply-chain constraint T-123-SC); `.prettierrc.json` byte-identity
prevents config-injection drift.

## Sources

### Primary (HIGH confidence)
- Measured this session: scratch-format + full suite run + per-file runs + gates + census
  (transcript: `notes/scratch-format-test-zone-measurement.txt`)
- 123-RESEARCH.md / 123-PATTERNS.md / 123-05-SUMMARY.md (repair rows 1–11, class vocabulary,
  round-trip precedent, flake record)
- ROADMAP §124, REQUIREMENTS FMT-05/06/07/09, 124-CONTEXT.md (D-124-1..9)

### Secondary (MEDIUM confidence)
- None needed — everything load-bearing was measured.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Re-anchor list (empty): HIGH — direct full-suite measurement on the real formatted tree
- Sweep result (all survive): HIGH — per-file isolated runs, 279 tests
- Census/pitfalls: HIGH — measured deltas with named files
- Execution-stability (A1): MEDIUM — single measured run; contingency carried

**Research date:** 2026-11-29
**Valid until:** 2026-12-06 (stable domain — figure only moves if 125 lands early)

## RESEARCH COMPLETE

- Measured re-anchor list: **EMPTY** — 168 test files formatted → 2832/2801/31/**0 fail**; ROADMAP's "19" did not materialize; null result recorded with scratch transcript (D-124-1 specifics).
- D-124-8 sweep: all 11 Phase-123 repair hosts + 3 pin files green on the formatted tree (279 tests, 0 fail) — nothing re-broke.
- Risk inventory: only one cross-file test→test assertion, a content-literal `includes()` — survives by construction; zero non-.mjs files touched; zero walkers over test/.
- Census: `.skip(` = 3 at b4774cb1, HEAD, and formatted tree (anchor holds); regex-line census 413→412 from reflow alone — D-124-6 audit must classify added lines, not tree counts.
- e2e gate contract intact: `--list --config e2e/playwright.config.mjs` = 159/27 (bare --list reports 0/0 — config flag required).
- Gate timing: scan 4.2s + lint 7.3s + build 4.9s + npm test 4m36s ≈ **4m55s/cycle**; single zone commit → one cycle.
- Recommended plan shape: plan 01 = `style(124-01)` zone commit + gates + FMT-07 + round-trip purity; plan 02 = D-124-6 added-lines audit + `.skip` census + D-124-7 FMT-09 milestone audit + criterion-1 null-result summary table. No `fix(124-01-a)` (moot).
