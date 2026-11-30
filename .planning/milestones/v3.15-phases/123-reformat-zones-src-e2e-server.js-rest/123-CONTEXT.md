# Phase 123: Reformat Zones — src, e2e, server.js, rest - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Reformat four of the five prettier zones, each in its own green commit, gates re-run literally after every zone: `src/` (43 files), `e2e/` (21), `server.js` alone, and the rest remainder (`export/`, `scripts/`, `mailer.js`, `mcp.js`, `groups.js`, `domains.js`, `db-adapter.mjs`, `vite.config.js`, `eslint.config.js`, `webhook-ssrf.js`, `search-terms.mjs`, `integrations/` — 23 files). Zone counts measured this session: 43+21+2(server.js alone counts its 1 file; the 2 figure includes a temp artifact in check output)+23 = ~87 failing files across the four zones; `test/` (168) waits for Phase 124.

**Standing constraints (from ROADMAP.md, binding):** zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change — a zone commit that changes an identifier, string literal, or assertion value is a defect, not a repair.

**Verbs pin live finding (scout, empirical):** prettier reformatting `src/core/api.js` wraps the 260-char `dashboard()` call (src/core/api.js:718, DASH-01) into a multi-line `call(\n  'GET', …)` form, so `test/i18n-core-features.test.mjs:171`'s `call\('(\w+)'/g` regex misses exactly that one site — measured 86 → 85 on a scratch-formatted copy with the real config. This is the FMT-08 `file:line` reconciliation: `src/core/api.js:718`, dashboard GET (Phase 60 DASH-01 client half). It is a regex measurement artefact, not a route change.

**e2e contract inherited:** 122-E2E-BASELINE.md's recorded actuals (159 executed / 154 passed / 5 failures, spec + first-failure signature each) are the regression contract. ROADMAP criterion 5's 155/149/6 figures were pre-repair estimates (deviation already flagged and accepted as an override in 122-VERIFICATION.md).

</domain>

<decisions>
## Implementation Decisions

### Verbs pin reconciliation
- **D-123-1:** Reflow-tolerant regex, pin value never edited. The verbs count stays 86 — the reformat is a measurement artefact. The fix makes the pin's matching strategy whitespace-insensitive (multiline-aware match so `call(\n  'GET', …)` still counts). FMT-08's reconciliation = this named fix, with `src/core/api.js:718` cited as the triggering site.
- **D-123-2:** Pre-zone fix commit in 123. The regex fix touches `test/i18n-core-features.test.mjs`, but criterion 2 requires `npm test` green after every 123 zone commit — so the fix lands as 123's own small commit BEFORE the src zone commit. It is a surgical matching-strategy change only (no reformat of the test file; test/ zone still waits for 124). test/ reformat ordering is preserved: this is a repair 124's reformat depends on, not a reformat.
- **D-123-3:** The regex fix must be proven reflow-tolerant the same way 122-02 proved its rule: a scratch-formatted `src/core/api.js` copy fed through the new regex counts 86 (was 85 with the old regex). Evidence in phase-dir `notes/` (D-121-2 convention, carried through 122).

### Zone ordering
- **D-123-4:** ROADMAP order: `src/` → `e2e/` → `server.js` → rest. Matches the ROADMAP's implicit listing; the scanner-proof (criterion 3) lands early where risk is highest; `server.js` isolated (FMT-03) mid-sequence; the slow e2e run sits at the e2e zone.

### Gate cadence
- **D-123-5:** Literal full gates after EVERY zone commit: `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test` (full suite) → `git status --short` empty, exactly as criterion 2 states. ~20 min of test time across 4 zones — zero interpretation risk. After the e2e zone commit additionally `npm run e2e` (criterion 5).

### E2E contract in 123
- **D-123-6:** Baseline actuals are the contract. The e2e zone commit's `npm run e2e` run must produce exactly 122-E2E-BASELINE.md's list — same 5 spec/test entries with the same first-failure signatures, 159 executed / 154 passed — and no new failures. ROADMAP's 155/149/6 wording is treated as superseded by the recorded actuals (the 122 verifier override already establishes this); the phase summary restates the actuals.
- **D-123-7:** One e2e run, after the e2e zone commit only. Criterion 5 says "after the e2e/ zone commit"; no e2e run after src, server.js, or rest zones (their regressions are caught by the full node:test suite, D-123-5).

### the agent's Discretion
- Exact shape of the reflow-tolerant regex (any implementation that counts 86 pre- AND post-reformat and still fails when a call site genuinely moves/disappears).
- Commit message wording within the op-typed convention (`fix(123-00)` / `style(123-0N)` style per 121/122 precedent).
- Internal verification order within each zone (scratch-check pins before committing vs after).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone / phase definition
- `.planning/ROADMAP.md` § Phase 123 — goal, standing constraints, 5 success criteria
- `.planning/REQUIREMENTS.md` § FMT-01..04, FMT-08 — requirement-level acceptance criteria
- `.planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-CONTEXT.md` (D-122-1..15) — inherited proof conventions: notes/ phase-dir-only (D-121-2 via D-122-3), revert-verified evidence style (D-121-5 via D-122-2)
- `.planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-E2E-BASELINE.md` — THE e2e regression contract (D-123-6)

### Code under reformat
- `src/core/api.js:718` — the dashboard GET call whose reformat triggers the verbs-pin miss (FMT-08's named file:line)
- `test/i18n-core-features.test.mjs:171` — the verbs pin assertion + its audit-trail comment (the regex lives here; the fix lands in the pre-zone commit)
- `.prettierrc.json` — byte-identical to `b4774cb1`; `printWidth 160 / singleQuote / trailingComma all / arrowParens avoid` — do NOT pass `--config` differently; prettier must resolve this file from the project root (lesson: a scratch copy in /tmp without `--config .prettierrc.json` formats with defaults — double quotes — invalidating measurements; always pass `--config` explicitly for scratch proofs)
- `scripts/i18n-scan.mjs` — the repaired scanner (122-02's `feedsDottedKeyConcatenation` rule) that must survive the src zone
- `.prettierignore` — 122's four carve-outs; the zone checks must confirm repo-wide `--check .` fails ONLY on `test/` paths (criterion 1)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 122's proof conventions: phase-dir `notes/` transcripts, measure-first scratch workflows, grep-gated anti-fabrication gates
- 122-E2E-BASELINE.md — the verbatim comparison list for criterion 5
- The pins' audit-trail comments (test/i18n-shell.test.mjs:349-350, test/i18n-toast.test.mjs:301) — the format for any future pin delta annotation
- Scratch-proof technique: copy → `npx prettier --write --config .prettierrc.json <scratch>` → measure → discard

### Established Patterns
- Op-typed commits: `style(123-0N): reformat <zone> (FMT-0N)` per zone, `fix(123-00)` for the pre-zone regex repair
- Gates-after-every-commit discipline (criterion 2 is already the 122 gate style, now literal ×4)
- Record-don't-delete: if a gate goes red mid-zone, the failure is documented, not skipped

### Integration Points
- Pre-zone regex commit → Phase 124's test/ zone (the reflow-tolerant regex must be in place before test/ reformats)
- Zone commits → Phase 124's FMT-09 audit (git diff -w per zone across the complete sequence)
- src zone commit → the scanner repair proof (criterion 3: scan exits 0 AGAINST THE FORMATTED src/ tree — the 122-02 rule proven under the reformat, not beside it)
- e2e zone commit → 122-E2E-BASELINE.md comparison (exactly 5 failures, same signatures)

</code_context>

<specifics>
## Specific Ideas

- Criterion 1's proof: after the rest zone, repo-wide `npx prettier --check .` must fail ONLY on `test/` paths — assert the warn list contains no non-test path.
- Pin counts are reflow-stable for data-a/data-v/data-r (verified: governance.js 30→30 scratch) — only the verbs regex needs the fix.
- Every zone commit runs gates in this order per criterion 2: scan → lint → test → git-status. A red gate stops the zone; the failure is diagnosed before proceeding (record-don't-skip).
- The `data-a 634 / data-v 95 / data-r 64` pins are asserted in THREE test files (i18n-shell, i18n-toast, and creation-gate for data-a) — the pre-zone commit should scratch-verify all three remain green post-reformat before the src zone commit lands.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 123-reformat-zones—src,-e2e,-server.js,-rest*
*Context gathered: 2026-11-29*
