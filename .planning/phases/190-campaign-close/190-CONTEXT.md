# Phase 190: Campaign Close - Context

**Gathered:** 2026-12-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Close the v3.30 SEC-06+ Medium/Low campaign over phases 185–189:
- Reconcile findings dispositions (MED-01..09, LOW-01..09) into one 20-row ledger and fix stale bookkeeping in the phase/milestone artifacts.
- Resolve open review residuals across 185–189: fix substantive open warnings with pre-fix-failing tests; record remaining info items skipped/deferred with rationale.
- Close process gaps in-phase: flip 185/186/187 VALIDATION.md from draft to validated, and fix the two 188-UI-REVIEW items.
- Run the semgrep re-sweep (`--config auto`, whole repo) and disposition results.
- Run the integrated gate (test + lint + format:check + build), produce the milestone audit artifact and standard 190 verification, and cut the v3.30.0 release (version sync, CHANGELOG, push, tag, docker-publish confirmation).

Out of scope: new capabilities, redesigns, the 8 needs-validation leads, a fresh security-audit re-run or re-running per-finding audit probes, e2e as a close gate.

</domain>

<decisions>
## Implementation Decisions

### Findings ledger & reconciliation

- **D-01:** Create one **20-row disposition ledger** (MED-01..09, LOW-01..09) inside the close artifacts — each row carries phase, fix commit, named regression test, and status. Fix stale bookkeeping **in-place** (not annotate-only): `REQUIREMENTS.md` MED-05 checkbox + SEC-07 traceability row ("Not started" → Complete), `ROADMAP.md` 186 plan checkboxes, and 186/187 review ledgers where gap-closure plans already fixed the item.

### Review residuals 185–189

- **D-02:** **Fix substantive open warnings in-phase** with pre-fix-failing regression tests (e.g. 188 WR-01 `enablePush` unsubscribe-on-failure, WR-02 device-cap race, WR-03 IPv6 deny-list if still valid; triage any other remaining open warning such as 186 WR-07). Verify items already fixed by gap closure get commit citations in the ledger. **Record every remaining info item as `skipped`/`deferred` with rationale** in its phase disposition ledger (185 IN-01..02, 186 IN-01, 188 IN-01..02, 189 IN-01..06). No code change for info-only items.

### Semgrep re-sweep

- **D-03:** Run `npx semgrep --config auto` over the whole repo (respecting `.semgrepignore`), save raw output as phase evidence, and triage every result: fix high/critical findings on touched security surfaces in-phase; record any pre-existing/out-of-scope result as accepted-risk with rationale.

### Release cut

- **D-04:** Release **`v3.30.0`** (minor bump): sync `package.json` + `package-lock.json` to 3.30.0, update the REL-01 pin in `test/release-identity.test.mjs`, add the missing phase-189 CHANGELOG entry and a consolidated `[3.30.0]` close entry (keep existing 3.29.x per-phase entries). Push the 31 local commits + release commit, create an **annotated tag `v3.30.0` by explicit SHA** (the pushed commit — never relative refs), push the tag, and confirm the `docker-publish` job succeeds via `gh run list --repo jmaillot/Projects-Studio --limit 1`.

### Milestone audit form

- **D-05:** Write the milestone audit record at **`.planning/v3.30-MILESTONE-AUDIT.md`** (requirements traceability, 20-row ledger, semgrep evidence, gate counts/exit codes, release/tag facts) plus the standard `190-VERIFICATION.md`. Keep phases 185–190 **in place** (no phase archive move); update `MILESTONES.md`, `PROJECT.md`, `STATE.md`.

### Integrated gate

- **D-06:** The Phase 190 integrated gate is one run at the candidate commit of: **`npm test`** (full suite, fail 0), **`npm run lint`**, **`npm run format:check`**, **`npm run build`** (prebuild runs `i18n:scan`). Record exact counts/exit codes in `190-VERIFICATION.md` + the milestone audit. No separate targeted subset rerun (campaign regression files are inside `test/*.test.mjs`).

### 'Zero findings open' proof

- **D-07:** Closure is proven by **(a)** the 20-row ledger with fix commit + named regression test verified present and green in the full suite, **(b)** semgrep re-sweep + triage, **(c)** the full gate green. No re-running of audit-skill probes and no fresh audit run.

### Validation + UI-review gaps

- **D-08:** Close both **in-phase**: flip `185/186/187-VALIDATION.md` from `draft` to `validated` (Nyquist fill/audit) AND fix the two `188-UI-REVIEW.md` items — pending/`aria-busy` state on the push "Test send" and enable buttons (`src/actions/actions.js`), and `refreshPushState()` after a test send — with tests. No carried process debt.

### CHANGELOG & release bookkeeping

- **D-09:** Keep existing 3.29.x CHANGELOG entries, backfill the missing phase-189 entry at its release slot, and add a consolidated `## [3.30.0]` close entry covering campaign close + phase 190. Sync `package.json` + `package-lock.json` + REL-01 pin in the same release commit **before** tagging.

### the agent's Discretion

- Exact 20-row ledger table layout and placement inside `.planning/v3.30-MILESTONE-AUDIT.md` (or phase-dir companion).
- Exact audit-document headings/wording and evidence formatting for semgrep + gate.
- How to flip 185–187 VALIDATION.md to `validated` (evidence check / validate-phase mechanics) and how to record triage rationale for open info rows.
- Implementation details of the two 188 UI fixes (follow the existing `aria-busy` loading pattern; add the minimal tests).
- Commit granularity and CHANGELOG wording within the locked release sequence.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap

- `.planning/ROADMAP.md` §Phase 190 — goal and SC1–SC4 success criteria
- `.planning/REQUIREMENTS.md` — SEC-06..10, traceability table, campaign close condition ("zero confirmed findings left open"); stale rows MED-05 checkbox + SEC-07 traceability
- `.planning/PROJECT.md` · `.planning/STATE.md` — milestone constraints (no new deps, pins discipline, locale ×5, named pre-fix-failing regression tests), release posture, 31 unpushed commits, milestone release is Phase 190
- `.planning/MILESTONES.md` — milestone index to update at close

### Audit evidence base (read-only)

- `~/security-audit-skill/Projects-Studio/run-1/REPORT.md` — findings report / F-number trace
- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` — per-finding fingerprints and fix citations
- `~/security-audit-skill/Projects-Studio/run-1/findings.json` — 27-row findings pool (source for the 20-row ledger cross-check)

### Release & tagging rules

- `AGENTS.md` §Release tagging — code-bearing pushes require a release tag; version bump rules; tag by explicit SHA; `package.json` sync; docker-publish confirmation via `gh run list`
- `CHANGELOG.md` — existing 3.29.x entries (phase 189 entry missing)
- `package.json` · `package-lock.json` — version 3.29.14 → 3.30.0
- `test/release-identity.test.mjs` — REL-01 pin (hard-pinned version + CHANGELOG history)
- `.planning/v3.28-CLOSURE-RECORD.md` — closure-record precedent (measured candidate, tag facts, release identity)
- `.semgrepignore` — semgrep scope exclusions

### Phase 185–189 artifacts to reconcile

- `.planning/phases/185-mcp-residual-gates/185-REVIEW-DISPOSITION.md` (IN-01, IN-02 open) · `185-SECURITY.md` · `185-VALIDATION.md` (draft)
- `.planning/phases/186-doc-put-merge-integrity/186-REVIEW-DISPOSITION.md` (rows still `open` though 186-05 fixed CR-01/CR-02/WR-01..06; gap-closure rows WR-07/IN-01 in same file) · `186-VALIDATION.md` (draft)
- `.planning/phases/187-auth-surfaces/187-REVIEW-DISPOSITION.md` (9 rows `open` though v3.29.9 gap closure fixed MAJ-01..04; MIN-01..05) · `187-VALIDATION.md` (draft)
- `.planning/phases/188-push-email-hygiene/188-REVIEW-DISPOSITION.md` (WR-01..03 + IN-01..02 open) · `188-UI-REVIEW.md` (22/24, two concrete fixes) · `188-VERIFICATION.md`
- `.planning/phases/189-upload-retention-timer-gate/189-REVIEW-DISPOSITION.md` (IN-01..06 open) · `189-VERIFICATION.md` · `189-SECURITY.md`
- `.planning/phases/184-campaign-residue-hardening/184-01-PLAN.md` — precedent for closing review residuals in-phase (red-first, disposition reconciliation)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- Per-phase review disposition ledgers (`18x-REVIEW-DISPOSITION.md`) — the rows to reconcile/triage; existing status vocabulary `open` / `fixed` / `skipped` / `deferred`.
- `test/release-identity.test.mjs` — REL-01 pin chain that forces `package.json`, `package-lock.json`, CHANGELOG heading and pin comment into sync.
- `.semgrepignore` — already excludes `.planning/`, `node_modules/`, `dist/`, `coverage/`, `src/lib/vendor/`, `docs/`, `public/vendor/`.
- `package.json` scripts: `test`, `lint`, `format:check`, `build` (prebuild = `node scripts/i18n-scan.mjs`).
- `gh run list --repo jmaillot/Projects-Studio --limit 1` — docker-publish confirmation handle.

### Established Patterns

- Red-first regression discipline: add failing test, observe red, commit, then fix; named tests cite finding IDs.
- Gap-closure wave precedent (186-05, 187-04, 188-03, 189 review-fix) — fixes already exist in-tree; ledgers often lag behind.
- Release sequence: release-identity commit (package/lock/CHANGELOG/pin) → push commits → annotated tag by explicit SHA (`git tag -a vX.Y.Z -m "..." <sha>`) → push tag → verify docker-publish.
- Gate evidence recorded in `VERIFICATION.md`/audit with exact `ℹ tests/pass/fail/skipped` counts and exit codes.
- Prior closure record (`v3.28-CLOSURE-RECORD.md`) records measured candidate, tag object facts, remote equality, docker-publish verdict.

### Integration Points

- Bookkeeping edits: `.planning/REQUIREMENTS.md` (MED-05 checkbox, SEC-07 traceability row, campaign close row), `.planning/ROADMAP.md` (186 plan checkboxes, Phase 190 plans/status), `.planning/MILESTONES.md`, `.planning/PROJECT.md`, `.planning/STATE.md`.
- Disposition ledgers for 185–189 (rows and counts/status frontmatter) and `185/186/187-VALIDATION.md` status fields.
- Client fixes in `src/actions/actions.js` (`A.pushTest`, `A.pushEnableConfirm`) per `188-UI-REVIEW.md`.
- Release surfaces: `CHANGELOG.md`, `package.json`, `package-lock.json`, `test/release-identity.test.mjs`, git push/tag, GitHub Actions `docker-publish`.
- New artifacts: `.planning/phases/190-campaign-close/190-VERIFICATION.md`, `.planning/v3.30-MILESTONE-AUDIT.md`, semgrep evidence file.

</code_context>

<specifics>
## Specific Ideas

- Stale bookkeeping facts observed during discussion (verify against the tree before editing):
  - `REQUIREMENTS.md`: MED-05 still `[ ]`; SEC-07 traceability row says "Not started" despite MED-04/LOW-01..03 checked; campaign close row "Not started".
  - `ROADMAP.md`: Phase 186 plans listed `[ ]`; 186/187/188/189 plans checkboxes vary.
  - `186-REVIEW-DISPOSITION.md`: CR-01, CR-02, WR-01..06 still `open` although 186-05 gap-closure was executed (CHANGELOG v3.29.4/186 record); WR-07 (warning) and IN-01 (info) listed in gap-closure disposition still open.
  - `187-REVIEW-DISPOSITION.md`: 9 rows `open` (4 major, 5 minor) although v3.29.9 CHANGELOG says MAJ-01..04 gap-closed; MIN-01..05 remain.
  - `188-REVIEW-DISPOSITION.md`: WR-01..03 (warning), IN-01..02 (info) open; `188-UI-REVIEW.md` 22/24 with two fixes (push pending state, refreshPushState after test send).
  - `189-REVIEW-DISPOSITION.md`: WR-01..03 fixed; IN-01..06 open.
  - `185/186/187-VALIDATION.md` `status: draft`; 188/189 `validated`.
  - No CHANGELOG entry for phase 189; package version 3.29.14; 31 commits ahead of `origin/main`; no `v3.30*` tag.
- Release facts to record: measured candidate SHA, gate counts/exit codes, tag object id + `^{commit}` equality, remote tag equality, docker-publish run conclusion.

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope. Explicitly rejected alternatives (not deferred): fresh security-audit re-run, per-finding audit-skill probe replay, e2e in the close gate, archiving phase directories at close, and fixing every info-level review item.

</deferred>

---

*Phase: 190-campaign-close*
*Context gathered: 2026-12-16*
