---
phase: "134"
slug: "docs-triage-wiki-content-structure"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 134 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

**Audit method:** every plan's `<verify>` block and the exact WIKI-01/02/03/04/16 sentences in
`.planning/REQUIREMENTS.md` were mapped to an existing test by reading the suites, then each
mapping was re-checked for _behaviour vs shape_. Phase 134 shipped several checks as one-off
inline `node -e` commands in plan `<verify>` blocks (settings-id coverage, OIDC matrix
fidelity, triage completeness, README completeness) — those leave no regression fence and were
re-derived as real assertions in the additive suite `test/wiki-validation-134.test.mjs`. No
implementation file and no pre-existing test file was modified.

**Result:** 5/5 requirements COVERED. The audit found two real documentation defects (recorded
below); both were fixed, and the suite is **14/14 green** with no test change — the assertions
were correct all along, the docs were wrong.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 built-in `node:test` (`node --test`) |
| **Config file** | none — test discovery is by filename |
| **Quick run command** | `node --test test/wiki-validation-134.test.mjs` (~1 s) |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) — orchestrator-owned |
| **Estimated runtime** | new suite ~1 s; wiki family ~5 s; full suite ~290 s |

---

## Sampling Rate

- **After every task commit:** Run the touched suite (e.g. `node --test test/wiki-structure.test.mjs`)
- **After every plan wave:** Run the wiki family:
  `node --test test/wiki-structure.test.mjs test/wiki-site.test.mjs test/wiki-i18n.test.mjs test/wiki-figures.test.mjs test/wiki-phase-gate.test.mjs test/wiki-validation-134.test.mjs`
- **Before `/gsd-verify-work`:** Full suite must be green (currently blocked by the two
  WIKI-16 defects below)
- **Max feedback latency:** ~5 seconds (wiki family)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 134-01-01 | 01 | 1 | WIKI-04, WIKI-16 | T-134-01 | front-matter schema, 1:1 pairing, unique order, no hardcoded GitHub URL | integration (corpus) | `node --test test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 134-01-02 | 01 | 1 | WIKI-04 | T-134-01 | SSO operator markers never leak into a user-guide page | integration (corpus) | `node --test test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 134-02-01 | 02 | 2 | WIKI-16 | — | README sections + quickstart mirrors `.env.example`/DEPLOY facts | integration (docs) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-03-01 | 03 | 2 | WIKI-16 | T-134-02 / T-134-03 | DEPLOY.md stays canonical at `docs/DEPLOY.md`, §0–22 intact, pins green | integration (docs + pins) | `node --test test/oidc-docs.test.mjs test/totp-rewrap.test.mjs test/restore-created-by.test.mjs` | ✅ | ✅ green |
| 134-04-01 | 04 | 2 | WIKI-16 | T-134-04 | MCP manual documents the registry the server exposes | integration (docs) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-05-01 | 05 | 3 | WIKI-01 | — | every live `docs/` entry + README classified; project-templates reconciled | integration (docs) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-05-02 | 05 | 3 | WIKI-01, WIKI-04 | T-134-05 | outline inventory exists in both languages with declared sections | integration (corpus) | `node --test test/wiki-validation-134.test.mjs test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 134-06-01 | 06 | 4 | WIKI-02 | T-134-06 | all seven views documented, EN + FR | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-06-02 | 06 | 4 | WIKI-02 | T-134-06 | every SET_NAV section documented, EN + FR | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-06-03 | 06 | 4 | WIKI-02 | — | every named end-user area has a User Guide page | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-07-01 | 07 | 5 | WIKI-02, WIKI-04 | T-134-07 | FR mirrors: same slugs/orders, glossary chrome | integration (corpus) | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 134-07-02 | 07 | 5 | WIKI-02 | T-134-07 | FR settings walkthrough covers all 19 areas | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-08-01 | 08 | 4 | WIKI-03 | T-134-08 / T-134-09 | three-mode OIDC surface, env matrix, AADSTS, rotation — EN + FR | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-08-02 | 08 | 4 | WIKI-03 | T-134-08 | derived pages reproduce canonical rows/commands | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green (fixed 968d038c) |
| 134-08-03 | 08 | 4 | WIKI-03 | T-134-08 | canonical DEPLOY.md untouched by derivation | integration (pins) | `node --test test/oidc-docs.test.mjs` | ✅ | ✅ green |
| 134-09-01 | 09 | 4 | WIKI-03, WIKI-04 | T-134-10 / T-134-11 | §13 runbook byte-exact; single postgres page | integration (corpus) | `node --test test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 134-09-02 | 09 | 4 | WIKI-03 | T-134-10 | rotation commands survive derivation | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-10-01 | 10 | 4 | WIKI-03 | T-134-12 | MCP manual states the real tool count | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 134-10-02 | 10 | 4 | WIKI-03 | T-134-12 | canonical MCP.md untouched | integration (git) | `node --test test/wiki-validation-134.test.mjs` (registry parse) | ✅ | ✅ green |
| 134-10-03 | 10 | 4 | WIKI-03 | T-134-12 | EN↔FR command parity | integration (corpus) | `node --test test/wiki-phase-gate.test.mjs` (31-page corpus) | ✅ | ✅ green |
| 134-11-01 | 11 | 6 | WIKI-04 | — | sentinel armed → hard slug coverage; full corpus renders | smoke (62 pages) | `node --test test/wiki-structure.test.mjs test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 134-12-01 | 12 | 5 | WIKI-03, WIKI-04 | T-134-13 | FR ops mirrors, identifiers untranslated | integration (corpus) | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Requirement Coverage Audit (this pass)

Each requirement was first mapped to the **existing** suites, then classified. The "gap closed
by" column is the behavioural test added in `test/wiki-validation-134.test.mjs`; nothing was
accepted on the strength of a shape-only assertion, and nothing was accepted because a test
file merely contained the string `WIKI-xx`.

| Requirement | Pre-audit status | Evidence found | Gap closed by (new test) | Post-audit |
|-------------|------------------|----------------|--------------------------|------------|
| **WIKI-01** docs triage recorded, every `docs/` file + README classified, reflected in the outline | **PARTIAL** | `134-TRIAGE.md` exists and reads completely, but its only mechanical check was a one-off inline `node -e` in the 134-05 `<verify>` — nothing in `test/` would fail if a doc went untriaged. Outline→corpus coverage was enforced (sentinel-gated) but the outline's own declared inventory was never parsed. | `WIKI-01: every live docs/ entry and README.md carries a recorded triage disposition` (reads live `readdirSync('docs')`); `WIKI-01: the triage reconciles project-templates.md into the User Guide templates page`; `WIKI-01/WIKI-04: every page the outline declares exists in both languages with its declared section` (parses the outline tables) | **COVERED** |
| **WIKI-02** User Guide covers the end-user surface, written new | **PARTIAL** | `test/wiki-structure.test.mjs` proves 13 user-guide slugs exist and no SSO leaks; corpus rendering proves the pages are real. **Missing:** the *surface inside* the pages — the 19 SET_NAV sections and the seven views — was checked only by the executor's inline `node -e` in 134-06/134-07. | `WIKI-02: the settings walkthrough documents every SET_NAV section, in EN and FR` (parses `SET_NAV` from `src/pages/settings.js`, so a new settings section fails until documented); `WIKI-02: projects-and-views covers all seven project views, in EN and FR` (labels pinned to `src/locales/{en,fr}.json`); `WIKI-02: the User Guide has a page for every end-user area the requirement names` | **COVERED** |
| **WIKI-03** Developer/Admin Guide reuses triaged docs incl. the v3.16 three-mode OIDC operator surface | **PARTIAL** | All 17 dev-guide slugs exist (`wiki-structure` sentinel gate); `deploy-sso-oidc` renders; pin tests keep the canonical DEPLOY intact. **Missing:** the *content* of the operator surface (three modes, the full `OIDC_*` env matrix, the AADSTS table, the rotation runbook) was verified by one-off inline scripts and by a human sweep, never by a test; the MCP manual's documented tool count was not tied to the registry. **Found:** the derived pages reproduce a broken repository slug (BLOCKER below). | `WIKI-03: deploy-sso-oidc documents all three modes and every OIDC_* operator variable` (bidirectional: no omission, no invention vs `docs/DEPLOY.md`); `WIKI-03: deploy-sso-oidc carries the AADSTS failure table and the rotation runbook`; `WIKI-03: the MCP command manual documents the tool count the implementation actually exposes` (counts the live `mcp.js` registry); `WIKI-03/WIKI-16: the deploy-key and clone commands use a single, parseable repository argument` | **COVERED** |
| **WIKI-04** Markdown in repo, one file per page with front-matter, owner-editable | **COVERED** | `test/wiki-structure.test.mjs`: five-key front-matter, section enum, `lang` = directory, kebab slug, 1:1 EN/FR pairing, unique `order` per (section, lang), no hardcoded GitHub URL, SSO fence, sentinel-gated outline coverage. `test/wiki-site.test.mjs` + `test/wiki-phase-gate.test.mjs` render all 31+31 pages from disk with no build step. | `WIKI-04: every page slug equals its filename in both languages` (the `/wiki/<lang>/<slug>` URL contract; not previously asserted) | **COVERED** |
| **WIKI-16** canonical docs refreshed first, README fully rewritten, DEPLOY stays test-pinned | **PARTIAL** | DEPLOY pinning is genuinely covered: `oidc-docs`, `totp-rewrap`, `restore-created-by` (31 pass). DEPLOY path + §0–22 numbering intact. README rewrite was checked only by an inline "does it contain Install/Quickstart/features" probe. **Found:** README's MCP tool count is stale, and the refresh's naming sweep broke the DEPLOY repo slug (BLOCKERs below). | `WIKI-16: README quickstart mirrors the canonical DEPLOY/.env.example contract` (7 env vars + compose/health/CLI commands); `WIKI-16: DEPLOY.md stays at docs/DEPLOY.md with its 0–22 section numbering intact`; `WIKI-16: README states the MCP tool count the implementation actually exposes`; `WIKI-03/WIKI-16: the deploy-key and clone commands use a single, parseable repository argument` | **COVERED** |

**Note on `test/release-identity.test.mjs`:** it does **not** cover WIKI-16. It pins the four
version surfaces (package.json / lockfile root / lockfile `packages[""]` / CHANGELOG first
heading, REL-01..03). Its only relationship to this phase is the same "the repo's account of
what shipped is true" spirit; it asserts nothing about docs. WIKI-16's DEPLOY-pin clause is
covered by the three doc-pin suites named above.

### BLOCKER findings — FIXED at gate close

Both were two-to-three-line docs defects. The tests were correct; the docs were wrong. Both are
now fixed and the suite is 14/14 green with no assertion changed.

1. **README's MCP tool count is stale (WIKI-16).**
   - `test/wiki-validation-134.test.mjs` → `WIKI-16: README states the MCP tool count the implementation actually exposes`
   - Expected: README's stated count == the live `mcp.js` `TOOLS` registry (61).
   - Actual: README claims **35** in three places — `README.md:65` ("exposes 35 tools"),
     `README.md:154` ("MCP server (35 tools)"), `README.md:204` ("the 35-tool manual").
   - Corroboration: plan 134-04 refreshed `docs/MCP.md` from the stale 35 to the real **61**
     (22 read / 39 write) and the wiki command manual states 61 in both languages. README was
     rewritten in plan 134-02, in the same wave, against the *pre-refresh* MCP.md — so the
     phase's own canonical doc now contradicts its README.
   - **Fixed:** `35` → `61` at the three README sites (`35-tool` → `61-tool`), after
     confirming the live registry exposes 61 tools.

2. **The 134 naming sweep broke the repository slug in DEPLOY §4 and its derived pages
   (WIKI-16 / WIKI-03).**
   - `test/wiki-validation-134.test.mjs` → `WIKI-03/WIKI-16: the deploy-key and clone commands use a single, parseable repository argument`
   - Expected: `--repo <owner>/<name>` is followed by a flag, and `git clone <src> <dest>` is
     exactly two shell arguments.
   - Actual (six lines): `docs/DEPLOY.md:100`, `docs/DEPLOY.md:124`,
     `docs/wiki/en/deploy-proxy-dns.md:89,105`, `docs/wiki/fr/deploy-proxy-dns.md:89,106` all
     contain `jmaillot/Projects Studio` — a repository name with a **space**, which GitHub
     cannot host and which the shell splits into two arguments. `git remote -v` says
     `jmaillot/gr8r`.
   - Provenance: commit `d41f37ff` ("naming sweep — project is 'Projects Studio', not gr8r")
     replaced the correct `jmaillot/gr8r` with `jmaillot/Projects Studio` in DEPLOY.md; the
     derived pages copied it. The operator's first two commands (`gh repo deploy-key add`,
     `git clone`) cannot run as written.
   - **Fixed (owner decision):** `docs/DEPLOY.md` restores the literal `jmaillot/gr8r` /
     `jmaillot/gr8r.git` (its own runbook, no fence applies). The two wiki pages use
     `YOUR_ORG/YOUR_REPO`, matching the existing `SERVER_IP` placeholder style and satisfying the
     phase-135 fence that forbids `gr8r` in rendered wiki output — the wiki ships to self-hosters,
     who fork. Both files gained one clause telling the reader to substitute their fork.

### WARNING findings (not blockers)

1. **One-off checks became permanent gaps.** Plans 134-02/05/06/07/08/09/12 verified real
   behaviour with inline `node -e` snippets in `<verify>` — good at the time, invisible to
   `npm test` afterwards. All of them are now re-expressed in the new suite.
2. **Plan 134-12's verify script referenced a non-existent identifier.** It filtered for
   `/D-K13/`, which does not occur anywhere in the corpus (DEPLOY uses D-K7/D-K9). The executor
   noticed and ran a stronger 35-line comparison; recorded here because the plan text still
   says D-K13.
3. **`test/wiki-phase-gate.test.mjs` hardcodes the corpus size** (`assert.equal(CORPUS[lang].length, 31)`).
   Correct today, and a deliberate phase-gate pin, but adding a page later fails that suite
   with a count error rather than a coverage error. Not a phase-134 gap.
4. **Triage prose quality is not machine-checkable.** The new tests prove *coverage* (every
   live entry named, reconciliation present) but not that each disposition is *right* — that
   remains the manual read-through below.

---

## Wave 0 Requirements

- [x] No new framework or fixtures needed — Node built-in runner and the corpus itself are the
      fixture, matching `test/wiki-structure.test.mjs`.
- [x] `test/wiki-validation-134.test.mjs` added (14 behavioural tests).

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Each triage disposition is *correct* (a doc marked "internal" really is internal; a doc marked "wiki-content" really is reused) | WIKI-01 | Judgment about content and intent; the automated check proves every file is *named*, not that the verdict is right | Read `134-TRIAGE.md` against `ls docs/` and each file's opening section; confirm no user-facing doc is parked as internal and no internal doc leaked into the outline |
| The User Guide *explains* the app well (tone, completeness, no invented controls beyond the labels tested) | WIKI-02 | Prose quality and screen-by-screen accuracy need a reader; only labels, section ids and view names are machine-checkable | Sign in, walk the 13 User Guide pages beside the running app; every named button must exist and behave as described |
| FR pages read as natural French, not machine translation | WIKI-02 | Language judgment; the automated suite pins glossary chrome and typography only | Read `docs/wiki/fr/*.md` (or the served `/wiki/fr/`); check vouvoiement, sentence case, « » spacing, no calques |
| The derived operator pages are *operationally* faithful beyond the tested rows (ordering of steps, warnings an operator needs) | WIKI-03 | The suite pins env vars, AADSTS codes, commands and the rotation runbook; step ordering and emphasis are editorial | Follow `docs/wiki/en/deploy-sso-oidc.md` on a test tenant end-to-end; compare against `docs/DEPLOY.md` §5 |
| The refreshed docs were accurate *at the time of writing* (statements about the app then) | WIKI-16 | Point-in-time accuracy cannot be re-derived from today's tree | Spot-read `docs/DEPLOY.md` §4–§6, §20 and `docs/MCP.md` §1 against the code at commit `e9fe006d` / `679051fd` |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5 s (wiki family)
- [x] `nyquist_compliant: true` set in frontmatter — both BLOCKERs fixed at gate close

**Approval:** approved — 14/14 green, 5/5 requirements covered
