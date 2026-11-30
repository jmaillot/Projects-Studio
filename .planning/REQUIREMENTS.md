# Requirements: Projects Studio — v3.14 Backlog Debt Clearance

**Defined:** 2026-11-29
**Core Value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
**Milestone charter:** close verified backlog debt with **zero product behaviour change**.

## v3.14 Requirements

### Release identity (REL)

The release record for v3.13 was never written: the tag exists, the version does not.

- [x] **REL-01**: `CHANGELOG.md` carries a `## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` entry immediately above `3.12.0`, written from the shipped record (`MILESTONES.md` + `PROJECT.md` §v3.13) and covering SF-01…04 and PK-01…03
- [x] **REL-02**: `package.json` and `package-lock.json` (root `version` **and** `packages[""]`) all read `3.13.0` — not `3.14.0`, which would erase the release that actually shipped
- [x] **REL-03**: `test/release-identity.test.mjs` asserts `package.json.version` === `package-lock.json.version` === the first `## [` heading in `CHANGELOG.md`, and fails when they diverge
- [x] **REL-04**: the `v3.13` tag / `3.12.0` discrepancy is annotated in `milestones/v3.13-ROADMAP.md`; the tag is **not** re-pointed

### Archive & planning hygiene (ARC)

`.planning/phases/` holds six milestones' directories; one command cannot archive them.

- [x] **ARC-01**: phases `106`→`118` moved by `git mv` into six destination folders — `106,107,108 → v3.7-phases` · `109,110 → v3.8` · `111,112,113 → v3.9` · `114,115 → v3.10` · `116,117 → v3.11` · `118 → v3.12` — with rename detection preserved
- [x] **ARC-02**: phases `101`→`105` deleted after a recorded `diff -rq` proving byte-identity with `milestones/v3.6-phases/`, with the decision written down
- [x] **ARC-03**: `phases clear --confirm` reports `{"cleared": 0}` — the positive proof that `.planning/phases/` holds no stale milestone directory
- [x] **ARC-04**: the stale `.planning/milestone.lock` (phase 100, dead pid) is deleted, not re-pointed
- [x] **ARC-05**: the three dead `Active` entries are purged from `PROJECT.md`, each leaving a one-line disposition — 56-02 → closed v3.2 · 999.1/Phase 57 → grep-verified dangling · chip-input → superseded by v3.13's `.pk` rows

### Reformat carve-outs (CAR)

Four paths must be excluded, for four different measured reasons.

- [x] **CAR-01**: `.prettierignore` excludes `public/sw.js`, `src/lib/timezones.js`, `docs/` and `README.md`, each with a justification comment naming its reason
- [x] **CAR-02**: `test/sw-contract.test.mjs` is fully green and `SW_HASH_PIN` is byte-identical to its pre-milestone value
- [x] **CAR-03**: `node scripts/gen-timezones.mjs` then `git diff --exit-code src/lib/timezones.js` exits 0 — generator and artifact agree
- [x] **CAR-04**: `docs/DEPLOY.md` §19's `docker-compose.yml` fragment still nests under `services:` (4-space indent intact) and the symptom→cause table header is still asserted verbatim

### Scanner repair (SCN)

The i18n scanner's positional rule misfires on a semantically-neutral reformat.

- [x] **SCN-01**: `scripts/i18n-scan.mjs` no longer classifies the paren-stripped lookup at `src/pages/inbox.js:65` as a display table — `npm run i18n:scan` exits 0 and `npm run build` succeeds
- [x] **SCN-02**: the scanner's existing test suite stays green and gains one regression case for the paren-stripped form
- [x] **SCN-03**: `test/fixtures/i18n-pending.json` remains **empty** — the allow-list is not used to absorb a false positive

### Zone reformat (FMT)

Five commits, each green on its own, `test/` last.

- [x] **FMT-01**: the `src/` zone reformats and carries its own repairs; `i18n:scan` → `lint` → `npm test` → clean `git status` all green
- [x] **FMT-02**: the `e2e/` zone reformats; gates green (Playwright run once)
- [x] **FMT-03**: `server.js` reformats **alone**, in its own commit — never bundled with other files
- [x] **FMT-04**: the rest remainder (`export/`, `scripts/`, `mailer.js`, `mcp.js`, `groups.js`, `domains.js`, `db-adapter.mjs`, `vite.config.js`, `eslint.config.js`, `webhook-ssrf.js`, `search-terms.mjs`, `integrations/`) reformats; gates green
- [x] **FMT-05**: the `test/` zone reformats **last** (167 files) — after every repair it hosts has landed *(measured: 168 files; stale-by-1 figure annotated record-don't-rewrite per D-124-5 — evidence: 124-02-null-result-record.txt)*
- [x] **FMT-06**: the 19 reformat-caused failures are repaired by re-anchoring each assertion's **matching strategy** (e.g. `split('\n').find(…)` → bounded slice, `(e) =>` → paren-agnostic, padded table regex → whitespace-tolerant); no expected *value* changes and no assertion is skipped or widened to `.*` *(measured: 0 reformat-caused failures, zero re-anchors needed — vacuously satisfied; annotated per D-124-1/D-124-5 — evidence: 124-02-d124-6-added-lines-audit.txt)*
- [x] **FMT-07**: `npx prettier --check .` exits 0 and `.prettierrc.json` is byte-identical to `b4774cb1`
- [x] **FMT-08**: pins `data-a 634 / data-v 95 / data-r 64` are unmoved and `verbs 86` is reconciled to a named `file:line` before any pin edit
- [x] **FMT-09**: `git diff -w` per zone shows whitespace/reflow only; no identifier, string literal or assertion value altered outside the ratified repairs

### E2E gate restoration (E2E)

The e2e gate is dead at `HEAD`: a v3.13 regression, not this milestone's, but squarely in its scope.

- [x] **E2E-01**: `e2e/await-access.spec.mjs` asserts the catalogue keys that actually exist — `settings.operator.demoteNote`, `settings.operator.demoteConfirmBody`, `settings.operator.confirm` — not `demoteShort` / `demoteConfirm`, which `e285e9f4` (v3.13, phase 120-01) renamed and left the spec pointing at
- [x] **E2E-02**: `npm run e2e` executes **all 155 tests** (0 aborted at import); the 6 pre-existing failures (`backup-console-restore-op`, `dashboard`, `flows` 2FA-fr, `french-overflow` 21-route sweep, `operator-revoke-cycle` en+fr) are recorded as carried debt, not fixed here
- [x] **E2E-03**: a missing catalogue key fails **one** test instead of aborting the whole run — the module-top-level assertion pattern that let 155 tests die silently is moved inside a `test()`

### Park closure (PARK)

Isolated green is the expected null result for a contention flake, not evidence.

- [x] **PARK-01**: each of the three parks is **classified first** — does a code path make the failure deterministic? — with the finding recorded per park
- [x] **PARK-02**: the parks are keyed on **test name**, with line numbers demoted to hints; all three recorded coordinates are corrected (they are currently stale: `:48` is a comment, `:242` is inside the test at `197`, `locale-registry-fixture` has no line)
- [x] **PARK-03**: each park is closed with the evidence tier its result supports — Tier-1 (a deterministic reproduction, or `×3` consecutive full-suite green at `--test-concurrency=2`) closes it; otherwise it closes as "documented, cause identified, unfixed". Isolated green alone never closes a park
- [x] **PARK-04**: `WINDOWS.md` carries a closure row per park, matching the F1 row's shape
- [x] **PARK-05**: no test is `skip`ped, no retry added, and `--test-concurrency=2` is unchanged

## Future Requirements

- The two other known transients (`restore-overwrite` restore-lock family, `oidc-sso` port collision) — outside this milestone's three parks
- MS Project / xlsx visual checks — needs a Project-equipped machine
- UI round-3 invite follow-ups (`53-VERIFICATION.md`)
- `PROJECT.md` Context §"Known deferred items" second 56-02 reference — annotation decision deferred to a later housekeeping pass

## Out of Scope

| Feature | Reason |
|---|---|
| Runner serialization (`--test-concurrency=1`) | R-20, parked three times with a measured cost (4m36 vs +60% serial). Adopting it through a housekeeping door smuggles in a rejected decision |
| Chip-input picker work | Superseded by v3.13's `.pk` rows plus the existing search input + chip + Backspace contract |
| Any `src/` / `server.js` / route behaviour change | "Reformatted, never rewritten" — the milestone's charter |
| A git tag or release object for `3.13.0` | REL-01..03 are file-level records; publishing a release object was not asked for |
| Bumping to `3.14.0` | Would erase the release that actually shipped and falsify the CHANGELOG sequence |
| Rewriting prior CHANGELOG entries | Silent rewrite of shipped records; `annotate-not-rewrite` (D-119-6) |
| Adding npm dependencies | Hard project rule; the research confirms none are needed |
| Bumping prettier or eslint | A different version produces a different diff than CI resolves |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REL-01 | 121 | Complete |
| REL-02 | 121 | Complete |
| REL-03 | 121 | Complete |
| REL-04 | 121 | Complete |
| ARC-01 | 121 | Complete |
| ARC-02 | 121 | Complete |
| ARC-03 | 121 | Complete |
| ARC-04 | 121 | Complete |
| ARC-05 | 121 | Complete |
| CAR-01 | 122 | Complete |
| CAR-02 | 122 | Complete |
| CAR-03 | 122 | Complete |
| CAR-04 | 122 | Complete |
| SCN-01 | 122 | Complete |
| SCN-02 | 122 | Complete |
| SCN-03 | 122 | Complete |
| E2E-01 | 122 | Complete |
| E2E-02 | 122 | Complete |
| E2E-03 | 122 | Complete |
| FMT-01 | 123 | Complete |
| FMT-02 | 123 | Complete |
| FMT-03 | 123 | Complete |
| FMT-04 | 123 | Complete |
| FMT-08 | 123 | Complete |
| FMT-05 | 124 | Complete |
| FMT-06 | 124 | Complete |
| FMT-07 | 124 | Complete |
| FMT-09 | 124 | Complete |
| PARK-01 | 121 | Complete |
| PARK-02 | 125 | Complete |
| PARK-03 | 125 | Complete |
| PARK-04 | 125 | Complete |
| PARK-05 | 125 | Complete |

**Coverage:**
- v3.14 requirements: 33 total
- Mapped to phases: 33 ✓
- Unmapped: 0

**Phase load:** 121 → 10 (REL-01..04, ARC-01..05, PARK-01) · 122 → 10 (CAR-01..04, SCN-01..03,
E2E-01..03) · 123 → 5 (FMT-01..04, FMT-08) · 124 → 4 (FMT-05, FMT-06, FMT-07, FMT-09) ·
125 → 4 (PARK-02..05).

**Mapping notes:**
- **E2E-01..03 sit in Phase 122, not a new phase.** The e2e gate is dead at `HEAD` for a v3.13
  reason (a spec asserting two renamed catalogue keys), so it is *pre-flight* work: Phase 123's
  e2e zone commit cannot be verified at all until the suite executes again. Folding it into 122
  keeps the phase count at five and puts both "unblock the gates before the reformat" repairs in
  the same phase. The 6 pre-existing e2e failures are recorded debt, not this milestone's work.
- **PARK-01 sits in Phase 121, not 125.** The research's §7 resolution splits the park work:
  classification is read-only and decides whether a real *code fix* is needed, and a code fix must
  never be entangled with a reformat commit — so it lands with the bookkeeping. PARK-02..05 (keying,
  verdicts, evidence) land in 125, on the settled tree. If classification finds a deterministic
  path, INSERTED phase `121.1` runs before Phase 122.
- **FMT-08 is in 123**, where the pins are actually read per zone (the `verbs` `86 → 85` delta is a
  `src/` reformat artefact and must be reconciled to a named `file:line` before any pin edit).
- **FMT-09 is in 124**, because "per zone shows whitespace/reflow only" can only be asserted over
  the complete zone sequence — the last zone is what makes the audit whole. Phase 123 still gates
  each of its own four commits on `git diff -w --stat` being empty.

---
*Requirements defined: 2026-11-29*
