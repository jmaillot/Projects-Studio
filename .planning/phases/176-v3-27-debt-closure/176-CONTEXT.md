# Phase 176: v3.27 Debt Closure - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning

<domain>
## Phase Boundary

Every acknowledged v3.27 debt item is resolved on the tree: WR-01..WR-04 wording/fixture-pin corrections, W-3/W-4 routeWindow slicer gap coverage (test-only, contract unchanged), and task 172-02-02 timer human flows closed via automated e2e pin. All byte-moving work in the v3.28 milestone happens HERE — Phases 177 (evidence) and 178 (gate re-freeze) move zero product/test bytes. No new product features, no retag of v3.27, no gate-mechanism rewrite.

</domain>

<decisions>
## Implementation Decisions

### CHANGELOG wording (WR-01/WR-02)
- **D-01:** Rewrite the false sentences in place inside the existing `[3.27.0] — 2026-12-12` block — no corrigendum section, no revision note, no new heading, no moving facts to a 3.28 entry.
- **D-02:** Corrected wording is evidence-derived: reconstruct the exact facts from the 175 evidence files (`cmp` output, gate logs) and write the corrected sentence from measured facts — do not write it from memory.
- **D-03:** Scope is WR rows only — the edit touches only the two sentences WR-01/WR-02 name; no honesty audit of other 3.27 claims, even if some look shaky (no ledger row = no byte moved).
- **D-04:** Proof lands in the ledger: `175-REVIEW-DISPOSITION.md` WR-01/WR-02 rows flip `disposition: open` → resolved with an on-tree proof line citing the corrected CHANGELOG text; ledger frontmatter must read `open: 0` at phase end.

### eslint exemption pin (WR-03/WR-04)
- **D-05:** "Pinned by assertion" = a new standalone assertion suite (e.g. `test/eslint-config.test.mjs`), matching the repo's dedicated pin-suite pattern (like `test/oidc-gates.test.mjs`).
- **D-06:** Assertion scope: fixtures only — the two pass-token fixture entries in `eslint.config.js` `ignores`; `dist/` and `playwright-report/` are NOT pinned (byte scope discipline; the WR rows define the debt).
- **D-07:** Assertion depth is full claim coverage: (1) both fixture paths present in `ignores`, (2) each fixture genuinely unparseable (top-level `return` present), (3) per-file in-file prettier-ignore status asserted and matching the corrected comment exactly. Every claim the comment makes becomes a tested fact.
- **D-08:** The false comment itself is corrected: rewrite the `eslint.config.js` exemption comment so every claim in it is true. Known fact: `test/fixtures/pass-token-gate-wrapped.mjs` has the `/* prettier-ignore */` marker (line 16); `pass-token-gate-weakened.mjs` does NOT — WR-04 confirmed. — **Reversibility:** reversible — comment + one new test file.

### routeWindow gap tests (W-3/W-4)
- **D-09:** W-3 is closed by contract-pin tests, NOT by extending the slicer: a named case proves the match-shape limitation (`pathname.match(/^…$/)` gates) surfaces as a documented clear throw, not silent behavior. Slicer code untouched — DEBT-02 says "coverage widened without changing the contract".
- **D-10:** W-4 gets a window-shaped per-route named case for the oidc-clock seventh gate (inline sha256 + `timingSafeEqual`, server.js:8376-8392), which currently only has behavioral cover in `test/oidc-sso.test.mjs:1138-1146`.
- **D-11:** Location: new `test(...)` cases appended to `test/pass-token.test.mjs`, where `routeWindow` (line 150) and the brace-bound cases (line 306) already live.
- **D-12:** Exactly two new named cases (suite 3648 → 3650): 'routeWindow rejects a pathname.match-shaped gate with a clear throw' (W-3) and 'the oidc-clock route window covers the full inline sha256+timingSafeEqual gate' (W-4).
- **D-13:** Proof in ledger rows: W-3/W-4 flip to resolved with proof lines citing the new test names + suite count.

### Timer flows route (DEBT-03 — 172-02-02)
- **D-14:** Route: automated Playwright e2e pin (toolchain already in repo: `@playwright/test` ^1.65.1, `npm run e2e` via `e2e/playwright.config.mjs`). Converts the human items into permanently executable truth — strongest closure of "zero `human_needed`".
- **D-15:** Platform limitation is documented, not hacked around: Playwright cannot flip `document.hidden` (precedent: `e2e/await-access.spec.mjs:24-27`). The spec covers everything automatable — bar tick discipline, deep-link F5 remount, project tab-switch teardown/re-mount, and the `visibilitychange` RESUME path — and records the document.hidden PAUSE side as a documented platform limitation, citing the await-access precedent.
- **D-16:** One new spec `e2e/time-timer-flows.spec.mjs` in the main API-backed config; runs in the standard `npm run e2e` suite.
- **D-17:** Tick discipline asserted by monotonicity + DOM churn scope, NOT a real 90 s wait: sample `.tb-elapsed` at 3 points a few seconds apart, assert strictly increasing and that only `.tb-elapsed` mutates. Deep-link/tab-switch flows run at full speed.
- **D-18:** Fixtures: reuse the existing e2e bootstrap (`e2e/server.mjs` + tenancy fixtures) as-is, with a throwaway member account via the same signup path other specs use. No new fixture machinery.
- **D-19:** Closure recording: flip 172-02-02's `human_needed` status in `172-VERIFICATION.md` to executed/closed with proof lines citing the spec name + run outcome + the platform-limitation note verbatim.
- **D-20:** Evidence: run + record — the spec itself is the reproducible artifact; outcome recorded in the 176 phase record. No archived Playwright trace/report artifacts in `.planning`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Disposition ledger & review findings
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md` — WR-01..04 rows (the debt being resolved); ledger frontmatter `open: 0` is a success criterion
- `.planning/v3.27-INTEGRATION-CHECK.md` — W-3/W-4 exact definitions (§ findings table) and W-3 closure constraint ("must be written `pathname === '<path>'` or the slicer extended in the same commit")

### Timer human-flow record (DEBT-03)
- `.planning/milestones/v3.27-phases/172-start-stop-timer-admission-policy-read/172-VERIFICATION.md` — the two `human_needed` items ("Bar tick discipline", "Live reload/deep-link/tab-switch flows") that the e2e spec must cover; record to flip when closed

### Evidence sources for the CHANGELOG correction
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-02-PLAN.md` — gate mechanics: `cmp` silent at 1,273 lines, sealed-listing aggregate, gate-row judge (`GATE_ROW_OK`), allowance added 2 / removed 1
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-PREDICTION.md` and `175-GATE.md` — predicted-vs-observed pair, red-first-invocation record (WR-02 facts)

### Pin-suite & e2e patterns
- `test/oidc-gates.test.mjs` — model for the new standalone pin suite (grep-gate suite shape)
- `e2e/playwright.config.mjs` + `e2e/await-access.spec.mjs` (§ document.hidden limitation note) — e2e config, fixtures bootstrap, and the platform-limitation precedent to cite in D-15

### Milestone frame
- `.planning/ROADMAP.md` § Phase 176 — goal, success criteria, byte-stability ladder
- `.planning/REQUIREMENTS.md` § DEBT-01..03 — requirement wording
- `CHANGELOG.md` § `[3.27.0]` — the entry holding the WR-01/WR-02 sentences to correct

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `routeWindow` slicer (`test/pass-token.test.mjs:150-160`) — already in the suite with brace-bound + throw-on-unknown cases (line 306+); new cases extend this file directly
- `test/fixtures/pass-token-gate-wrapped.mjs` line 16 `/* prettier-ignore */` — the WR-04 ground truth for the per-file prettier assertion
- `eslint.config.js` fixture `ignores` entry + exemption comment — the object of the WR-03/04 pin and comment fix
- Playwright toolchain (`@playwright/test`, `e2e/server.mjs` webServer boot, tenancy fixtures, locale pin `en-US`) — everything the timer e2e spec needs already exists

### Established Patterns
- Dedicated pin suites (`test/oidc-gates.test.mjs` shape) — grep-gate, named regression cases
- e2e specs carry their constraints as block comments citing the verification record (await-access precedent)
- Ledger discipline: dispositions flip with on-tree proof lines; no silent carries

### Integration Points
- `175-REVIEW-DISPOSITION.md` frontmatter + rows — must read `open: 0` at phase end
- `172-VERIFICATION.md` § Human Verification Required — the status field flipped by D-19
- Suite count arithmetic: 3648 → 3650 (+2 pass-token cases); the new eslint-config suite adds its own count (predicted before the gate run in Phase 178)

</code_context>

<specifics>
## Specific Ideas

- W-3's throw must be a *documented clear throw* ("route … not found"), asserted with `assert.throws` like the existing unknown-route case — the limitation is pinned as contract, not silently tolerated.
- The corrected CHANGELOG sentence must state exactly: allowance NOT byte-identical, first invocation red (D-14 halt, candidate `86c7b57d`), re-seal green on the authorized second run (`da66fe9e`) — derived from 175 evidence, not memory.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 176-v3.27 Debt Closure*
*Context gathered: 2026-12-12*
