# Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the reformat safe to run before Phase 123 touches a line of source: four `.prettierignore` carve-outs with measured reasons, the i18n scanner fixed so a paren-stripped lookup is not misread as a display table, and the dead e2e gate resurrected (all 155 tests executing, the import-abort pattern killed, the 6 pre-existing failures recorded as a baseline Phase 123 can compare against). No new capabilities — this phase is pure pre-flight repair.

**Standing constraints (from ROADMAP.md, binding):** zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change (the scanner lives in `scripts/`, so the reformat-only constraint does not bind it, and `src/` is not edited to dodge a scanner bug).

**Carried debt boundary:** the 6 pre-existing e2e failures (`backup-console-restore-op`, `dashboard`, `flows` 2FA-fr, `french-overflow` 21-route sweep, `operator-revoke-cycle` en+fr) are recorded, NOT fixed here.

</domain>

<decisions>
## Implementation Decisions

### Scanner fix approach
- **D-122-1:** Targeted rule, not structural rewrite. Add a narrow rule to `scripts/i18n-scan.mjs` recognizing concatenation-into-key forms (`'prefix.' + var`) as catalogue lookups, not display tables. Smallest diff inside the ~1300-line heuristic engine, directly provable by the regression case. The next unknown reflow shape may need another rule — accepted trade-off. — **Reversibility:** reversible — local rule addition in scripts/
- **D-122-2:** Revert-verified regression evidence. The new regression case must fail against the pre-fix scanner; the red run is recorded in `notes/` (Phase 121-01 mutation-evidence style, D-121-5).
- **D-122-3:** Scratch proof stored in phase dir. The criterion-4 scratch check (scanner vs reformatted `src/pages/inbox.js` copy reporting 0 unlisted) is stored under `notes/` per the D-121-2 phase-dir-only proof convention.

### E2E repair scope
- **D-122-4:** Narrow repair: `e2e/await-access.spec.mjs` only. It is the sole spec carrying the module-top-level assertion loop (lines 46–57); other specs already wrap in `test.describe`. No structural guard helper, no other-spec audit.
- **D-122-5:** One `test()`, loop inside. The key×catalogue existence loop becomes a single test containing the loop, keeping the WSG-11 comment block. Smallest diff; granular per-key/per-lang tests rejected.
- **D-122-6:** One recorded baseline run. `npm run e2e` runs once; the failure list is recorded verbatim; Phase 123 compares against exactly that list. No two-run intersection, no reuse of the v3.13 audit list (the tree has moved since `b4774cb1`).
- **D-122-7:** E2E-01 key truth confirmed at discuss time: the catalogue carries `settings.operator.demoteNote`, `settings.operator.demoteConfirmBody`, `settings.operator.confirm` (src/locales/en.json:1494-1495,1497); the spec's `demoteShort`/`demoteConfirm` do not exist. The key list is updated to the real keys.

### Carried-debt record
- **D-122-8:** Dedicated baseline file in the phase dir (e.g. `122-E2E-BASELINE.md`), phase-dir-only per D-121-2. Phase 123's plan cites it.
- **D-122-9:** Spec name + failure signature. Each baseline failure is listed by spec name AND its recorded failure signature (first failure line), so Phase 123 can distinguish "same failure" from "different failure with the same spec name".

### Prettierignore comment style
- **D-122-10:** Per-entry comments. Each of the four new entries gets its own comment line immediately above it — entry and reason never separate; diff shows both. Group block header rejected.
- **D-122-11:** Measured values inline. Each comment cites its measured reason (sha256 pin · generator drift · copy-paste snippet contract · same class as docs/) with the actual measured value where one exists.
- **D-122-12:** Measure-first. The executor runs `npx prettier --write` over the four paths FIRST, confirms `git status --short` stays empty (outputs byte-identical), THEN writes the ignore entries. Proves the carve-outs are genuinely unreachable rather than assumed.

### Commit structure
- **D-122-13:** Three operation-typed commits, mirroring 121-02's shape: (1) carve-outs CAR-01..04, (2) scanner repair SCN-01..03, (3) e2e repair + baseline E2E-01..03. Each commit independently green.

### E2E run budget
- **D-122-14:** Explicit timeout + single retry. The full 155-test e2e run gets a generous explicit timeout (15–20 min); on exceed, record partial and retry once before treating as an executor deviation. Wall clock reported in SUMMARY.

### Regression test placement
- **D-122-15:** Extend the existing `test/i18n-scan.test.mjs` — the scanner's suite stays in one file, as criterion 5 names it explicitly.

### the agent's Discretion
- Exact wording of `.prettierignore` comments and baseline file format (decisions above fix content, not prose).
- The concrete shape of the targeted scanner rule (concatenation recognition) within D-122-1's narrow scope.
- Internal task ordering within each of the three commits.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone / phase definition
- `.planning/ROADMAP.md` § Phase 122 — goal, standing constraints, 7 success criteria (the WHAT is locked here; the decisions above only fix HOW)
- `.planning/REQUIREMENTS.md` § CAR-01..04, SCN-01..03, E2E-01..03 — requirement-level acceptance criteria
- `.planning/phases/121-release-identity-archive-hygiene-park-classification/121-CONTEXT.md` — D-121-2 (proofs phase-dir-only) and D-121-5 (mutation-red evidence) conventions this phase inherits

### Code under repair
- `scripts/i18n-scan.mjs` — the scanner engine; DISPLAY_PROPERTIES/DISPLAY_ATTRIBUTES sets and positional heuristics; the misfire target
- `test/i18n-scan.test.mjs` — existing scanner suite; hosts the new regression case (D-122-15)
- `src/pages/inbox.js:65` — the paren-stripped lookup (`'notif.burst.' + tName`) that triggers the misfire post-reformat
- `e2e/await-access.spec.mjs:40-57` — the module-top-level key loop (import-abort pattern) and its stale keys
- `src/locales/en.json` § settings.operator — catalogue truth for E2E-01 (`demoteNote`, `demoteConfirmBody`, `confirm`)
- `.prettierignore` — current entries incl. the planning-artifacts block; gains the four carve-outs
- `test/sw-contract.test.mjs` — SW_HASH_PIN gate (CAR-02); pin must remain byte-identical to `b4774cb1`
- `scripts/gen-timezones.mjs` + `src/lib/timezones.js` — generator/artifact agreement gate (CAR-03)
- `docs/DEPLOY.md` §19 + `test/oidc-docs.test.mjs` — docker-compose fragment nesting contract (CAR-04)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/i18n-scan.mjs` scanner suite + `scanSource` export (used by `test/i18n-actions-modules.test.mjs`) — the regression case can test the rule at unit level via `scanSource`
- Existing `.prettierignore` block-comment pattern — style precedent for the new entries
- Phase 121 proof conventions (`notes/` dir, mutation-red transcripts) — reuse verbatim

### Established Patterns
- Operation-typed commits per requirement group (D-121-1 shape, carried into D-122-13)
- Record-don't-delete / measure-before-write instinct (121-02's milestone.lock; D-122-12)
- KNOWN-FLAKE header comments must carry source-verified line refs (WR-01 lesson from 121 review)

### Integration Points
- `122-E2E-BASELINE.md` → Phase 123's e2e zone commit verification (criterion: exactly the recorded 6 failures)
- Scanner rule → Phase 123's src zone commit (`npm run i18n:scan` must exit 0 on the reformatted tree)
- `.prettierignore` → Phase 123's `prettier --write` invocation (carve-outs make the four paths unreachable)

</code_context>

<specifics>
## Specific Ideas

- The scanner fix must keep `test/fixtures/i18n-pending.json` empty — the allow-list absorbs nothing (SCN-03).
- The e2e repair must be proven by a deliberate removal of one catalogue key → exactly one test fails, then restored (criterion 7).
- E2E-02's executed-count proof is versus 0 executed at `b4774cb1` — the run must show 155 executed / 149 pass / 6 known failures.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair*
*Context gathered: 2026-11-29*
