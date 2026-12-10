# Phase 171: Carried-Work Discharge & Annotate — Research

**Researched:** 2026-12-10
**Domain:** Process closure / evidence annotation (zero product bytes) — repo-local documentation, git tag mechanics, lint attestation
**Confidence:** HIGH (every load-bearing claim was re-measured against the live tree and git history this session)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Todo 134 / MAIL_REPLY_TO**
- **D-01:** Discharge is **record-only** — the implementation already exists (`mailer.js:278-279` validation, 7 `Reply-To:` emission sites at mailer.js:621/762/858/999/1149/1244/1330) and Phase 166 tests pin all three behaviors (`test/email-outbox.test.mjs:615-687`, comment "MAIL_REPLY_TO is verified-implemented"). No code changes.
- **D-02:** The zero-byte zone list (`server.js`, `src/`, `export/`, `mcp.js`) is **exhaustive as written** — mailer.js is not in it; a hypothetical mailer.js edit would be judged by the pin-count rule, not the zone list.
- **D-03:** Doc trace: `docs/DEPLOY.md:1014-1022` already documents MAIL_REPLY_TO fully. The actual gap is the translated wiki pages — add the MAIL_REPLY_TO paragraph to `docs/wiki/en/deploy-first-run-accounts.md` and `docs/wiki/fr/deploy-first-run-accounts.md` (fr translated, mirroring DEPLOY.md:1014). Wiki ships only en/fr; the ×5-locale rule applies to UI strings, not wiki pages. No wiki test pins that page.

**Terminal records (PROC-02, PROC-03, todo 134, ADM-01)**
- **D-04:** One shared closure record: `.planning/milestones/v3.27-CLOSURE-RECORD.md` with four sections (todo 134, PROC-02 ESLint, PROC-03 wiki debt, ADM-01), each item with pointers and verdicts.
- **D-05:** Every verifiable claim carries a **dual pointer: file:line + commit SHA** measured at (survives line drift, greppable today).
- **D-06 (PROC-02):** A **live measured `npx eslint .` run** is performed during Phase 171 — exit code + HEAD SHA recorded, plus v3.24 repair commit citations.
- **D-07 (PROC-02 run ordering):** The eslint run happens **first, on the untouched carried-baseline HEAD**, and cites that SHA. The record states the phase moves no product bytes, so the result holds at the final push SHA.
- **D-08 (PROC-02 record shape):** Each of the four v3.18 accepted errors gets three pointers: the v3.18 accepted-error identity (`oidc.js:175`/`:177`, `test/oidc-docs.test.mjs:219`/`:225` as recorded then) + the v3.24 repair commit SHA + the current repaired-state file:line. Trace: accepted → repaired → current. Plus "zero edits".
- **D-09 (PROC-03 depth):** All four v3.17 wiki-debt items get **fresh file:line checks against the current tree** (not verbatim copies of old audit rows): `switcherTarget` live at `src/core/wiki-site.js:76` + test pins (`test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` — deleting it breaks `test/wiki-i18n.test.mjs`); WUX-01 search empty state; WUX-02 404 breadcrumb; the Playwright/wiki fence (80/80). The v3.22 audit rows (`v3.22-MILESTONE-AUDIT.md:71-72`) are cited as supporting history, not as the sole evidence.
- **D-10 (MCP parity claim):** The ADM-01 MCP-parity line asserts **same-funnel parity**: the MCP invite door composes the same canonicalizing domain pipeline — `mcp.js:66-69` import of `INVITE_DOMAINS`/`emailDomainRefusal`, `mcp.js:1309-1315` enforcement with identical refusal keys, "NOT a trusted bypass" per the source comment.

**AGENTS.md tag rule (PROC-01)**
- **D-11:** The single Phase-171 push (AGENTS.md edit + wiki edits + closure record + everything) is tagged **`v3.26.2`** (patch bump; `v3.27` stays reserved for the Phase 175 seal+tag release). `package.json` version bumped to `3.26.2` in the same push.
- **D-12:** The amended rule is **effective at its own landing push** — that push carries the v3.26.2 tag, so the rule's first test is its own landing. Clean self-consistency; no stated effective date needed.
- **D-13:** Wording is the **roadmap wording verbatim**: "code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes."
- **D-14:** The v3.26.2 tag triggers a docker-publish of an effectively unchanged image — **accepted without special wording**; the tagging rule exists to keep Docker-publish deterministic.

**ADM-01 evidence walk**
- **D-15:** **Static pointer audit** — every claim gets file:line + SHA showing the shipped code satisfies the seed's requirement. No behavior execution; the carried baseline (3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0) plus per-claim test pointers prove behavior.
- **D-16:** Each seed-requirement claim is backed by **code + covering-test pointer** (two pointers per claim, e.g. the door-matrix suite from Phase 75).
- **D-17:** Doors count: **report what the code shows** — the boot door-matrix log (`server.js:15781`) names 5 domain-gated doors (signup, invite-create, invite-accept, sso-jit, sso-reconcile). The record notes the seed's own vocabulary said "three doors" (SEED-261119) and evolved through Phases 75–76 (SSO doors added). Honest over matching the roadmap's "6".
- **D-18:** The seed file's status line is **edited in place**: `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` line 3 becomes `status: implemented (verified v3.27)` with the closure record as verification pointer.
- **D-19:** Deny-list semantics recorded as deliberately out of scope (carried decision: owner decision 2026-12-10).

**Plan granularity**
- **D-20:** **One plan** for the whole phase: assemble closure record → AGENTS.md edit → wiki ×2 → seed status line → single tagged push. The phase's success is the coherent single push.

### Agent's Discretion
- Exact section ordering inside v3.27-CLOSURE-RECORD.md.
- Exact translated phrasing of the fr wiki paragraph (must mirror DEPLOY.md content, natural French).
- Whether fresh-tree checks for WUX-01/WUX-02/fence cite current code lines, current test lines, or both.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PROC-01 | AGENTS.md release-tagging rule amended: code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt; boundary stated (any change outside `.planning/`, including AGENTS.md itself, is code-bearing) | §AGENTS.md Edit — exact current text (`AGENTS.md:3-39`), insertion point, verbatim D-13 wording; CI tag trigger confirmed at `.github/workflows/ci.yml:136` |
| PROC-02 | ESLint closure recorded: v3.18 "accepted errors" repaired by the v3.24 sweep (measured exit 0 at `ba53609a`); terminal annotation with commit pointers, zero edits | §ESLint Attestation — **live run measured this session: `npx eslint .` exit 0, no output, at HEAD `5666506a`**; §Pitfall 1 documents that the *actual* repair commit is `36afd1a6` (Dec 3 2026, bump 3.18.2), **not** the v3.24 118→0 diagnostics sweep — the record must cite the measured commit |
| PROC-03 | v3.17 wiki debt adjudicated item-by-item: discharged items closed with pointers, live items marked live; zero edits | §Wiki-Debt Adjudication — all four items re-measured with current `file:line` + test pins (switcherTarget, WUX-01 empty state, WUX-02 404 crumb, 8-case × 10 = 80/80 fence) |
| ADM-01 | Shipped v3.0 admission implementation verified against the seed's own requirements with an evidence walk; seed discharged `status: implemented (verified v3.27)`; deny-list out of scope | §Admission Evidence Walk — door-by-door `file:line` map (6 enforcement points), 32 + 18 test counts, tri-state at `domains.js:75-80`, refusal keys ×5 locales, boot log `server.js:15781`, DEPLOY + wiki coverage, MCP parity |

</phase_requirements>

---

## Summary

Phase 171 is a **measurement-and-record phase with one product-shaped byte family it must not touch**. Four carried workstreams (todo 134, PROC-02, PROC-03, ADM-01) are already satisfied in the tree; the phase's job is to prove that from live bytes and leave a single dated, dual-pointered record. Everything substantive it does to the repository outside `.planning/` is: an `AGENTS.md` paragraph, four to six lines of wiki markdown in two pages, a version bump, a CHANGELOG section, and one test-string update that the release-identity gate *forces*.

Re-measurement this session confirmed every headline claim — `npx eslint .` is exit 0 with no output at HEAD `5666506a`; `switcherTarget` is live code with three test pins; the search empty state, the 404 crumb opt and the 8-case wiki fence all exist; the admission funnel is wired at six enforcement points with refusal keys in all five catalogues. But it also turned up **three findings that change how the record must be written**, and a planner who copies the roadmap wording into tasks will get them wrong:

1. **The `v3.24` attribution for the ESLint repairs is factually off.** The four accepted errors were repaired by `36afd1a6` ("fix: resolve 15 eslint errors blocking CI lint gate", 2026-12-03, which also bumped to `3.18.2`). v3.24's 118→0 sweep was a *different* error class (`.planning/**/diagnostics/*.mjs`). D-05's dual-pointer rule resolves this cleanly: cite the measured commit, and note the roadmap's label as approximate.
2. **Bumping `package.json` to `3.26.2` is not a one-file edit.** `test/release-identity.test.mjs:36` hard-pins the literal `'3.26.1'`, and the same gate requires `package-lock.json` (root **and** `packages[""]`) plus the **first** `## [x.y.z]` heading in `CHANGELOG.md` to agree. The documented mechanic is `npm version 3.26.2 --no-git-tag-version`.
3. **Line numbers have drifted from every citation in CONTEXT.md and the roadmap** (Phase 76 cited `server.js:8952` for the door matrix; it is `:15781` today; `oidc.js:175/:177` → `:178/:181`; `test/oidc-docs.test.mjs:219/:225` → `:233/:239`). This is precisely why D-05 mandates SHA alongside `file:line` — the record must quote **today's** numbers.

**Primary recommendation:** Build the closure record first from freshly measured pointers (record → AGENTS.md → wiki ×2 → seed status → version/lock/CHANGELOG/release-identity in one commit → one annotated `v3.26.2` tag → push → verify `docker-publish`), never editing a file in `server.js` / `src/` / `export/` / `mcp.js`, and never "fixing" a working item to justify the phase.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Tagging-rule amendment (PROC-01) | Repo governance (root `AGENTS.md`) | CI (`.github/workflows/ci.yml` tag trigger) | The rule describes what the operator must do; CI only reacts to `refs/tags/v*` |
| ESLint attestation (PROC-02) | Local toolchain run (dev machine, `npx eslint .`) | Record (`.planning/milestones/`) | The evidence is a process exit code + SHA; nothing in the product changes |
| Wiki-debt adjudication (PROC-03) | Record only | Source tree (read-only) | Zero edits: the four items are read and classified, not changed |
| Admission evidence walk (ADM-01) | Record only | Server/MCP source + locale catalogues (read-only) | Static pointer audit; behavior is carried by the existing test suite |
| Doc trace for todo 134 (D-03) | Wiki content (`docs/wiki/{en,fr}/`) | Canonical docs (`docs/DEPLOY.md`) | Wiki page states "canonical lives there, any divergence is a defect in this page" — the page must mirror DEPLOY, not invent |
| Release identity (version/tag) | Build metadata (`package.json`, `package-lock.json`, `CHANGELOG.md`, git tag) | CI publish job | Four surfaces must agree or `release-identity` goes red; the tag is what triggers the image |

---

## Standard Stack

**No packages are installed by this phase.** The stack is the repo's existing toolchain, all already present and verified.

### Core

| Tool | Version (verified) | Purpose | Why standard here |
|------|--------------------|---------|-------------------|
| Node.js | `v24.21.0` (`.nvmrc` = `24`, `engines.node` = `>=24`) | Runs the test suite, eslint, prettier | Repo mandate |
| `node --test` | builtin (Node 24) | Test runner: `npm test` = `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json:21`) | Zero-dependency house style |
| ESLint | `^10.15.0` (`devDependencies`), config `eslint.config.js`, `npm run lint` = `eslint .` (`package.json:20`) | PROC-02 attestation | The gate the record attests |
| Prettier | present, `format:check` = `prettier --check .` (`package.json:26`) | Keeps the new markdown/AGENTS/CHANGELOG green | CI format gate |
| git + `gh` | `gh 2.104.0` | Annotated tag, push, `gh run list` confirmation | AGENTS.md rule 3/5 |
| npm | bundled with Node 24 | `npm version 3.26.2 --no-git-tag-version` (writes both lockfile version fields — the D-121-5 mechanic) | Avoids the documented lockfile split-brain class |

### Supporting

| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| `grep -n` / `git show` / `git blame` | — | Re-measure every `file:line` and every repair SHA at record-writing time | Mandatory per D-05; do not copy stale numbers |
| `git tag --list 'v*' --sort=-v:refname` | — | Confirm the next free tag (`v3.26.1` is latest; `v3.26.2` is free) | Before tagging |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `npm version --no-git-tag-version` | hand-editing `package.json` + both lockfile fields | Hand-editing is exactly the v3.13 split-brain defect the release-identity gate exists to catch |
| Annotated tag (`git tag -a`) | lightweight tag | AGENTS.md rule 3 shows `git tag -a` with a message; follow it |

**Installation:** none.

**Version verification performed:**
```bash
node --version           # v24.21.0
gh --version | head -1   # gh version 2.104.0 (2026-11-12)
npx eslint . ; echo $?   # (no output) → 0
npx prettier --check docs/wiki/en/deploy-first-run-accounts.md \
  docs/wiki/fr/deploy-first-run-accounts.md AGENTS.md CHANGELOG.md package.json
                         # All matched files use Prettier code style! (exit 0)
git tag --list 'v*' --sort=-v:refname | head -1   # v3.26.1
```

---

## Package Legitimacy Audit

**Not applicable — this phase installs zero external packages.** It edits markdown, `AGENTS.md`, `package.json`/`package-lock.json` version fields, one `CHANGELOG.md` section, one test literal, one seed status line, and adds one `.planning/` record. `devDependencies` are unchanged.

---

## Architecture Patterns

### System Architecture Diagram

The phase is a **one-way evidence pipeline into a single push**, not a runtime system. Data flow:

```
  live tree (HEAD 5666506a)                    git history
  ────────────────────────                     ───────────
  AGENTS.md:3-39  ─┐
  mailer.js:278-279, :621..:1330 ─┤
  test/email-outbox.test.mjs:615-687 ─┤
  oidc.js:178,:181 ─┤                     36afd1a6 (repair)
  test/oidc-docs.test.mjs:233,:239 ─┼──►  MEASURE  ──►  v3.27-CLOSURE-RECORD.md
  src/core/wiki-site.js:76,:342-346 ─┤     (grep/blame/        (4 sections, each
  src/wiki/search.js:181-192 ─┤             eslint run)         claim = file:line
  e2e/wiki.spec.mjs (8 cases) ─┤                                 + SHA + verdict)
  server.js:15781, domains.js:75-96 ─┤                              │
  src/locales/{en,fr,es,de,nl}.json:339-342 ─┘                      │
                                                                    ▼
  edits (non-product):  AGENTS.md ¶  │ docs/wiki/{en,fr}/…:1 bullet │
                        seed status line │ package.json/lock 3.26.2 │
                        CHANGELOG [3.26.2] │ test/release-identity literal
                                                                    │
                                                                    ▼
                              ONE commit ──► push main ──► tag v3.26.2 ──► push tag
                                                                    │
                                                                    ▼
                                              CI: build/test/format → docker-publish
                                              (if: startsWith(github.ref,'refs/tags/v'))
                                                                    │
                                                                    ▼
                                              gh run list --limit 1 → record verdict
```

Decision points: (a) does a claim get a *measured* pointer or is it dropped? (b) does a wiki-debt item count as "live" (must not be deleted) or "discharged" (closed with pointer)? There is no third branch — "silently dropped" is a failure (success criterion 3).

### Recommended Project Structure (files touched, all named in CONTEXT/decisions)

```
AGENTS.md                                        # PROC-01 (D-13 wording)
CHANGELOG.md                                     # [3.26.2] section, must be FIRST heading
package.json                                     # version 3.26.1 → 3.26.2
package-lock.json                                # root + packages[""].version (via npm version)
test/release-identity.test.mjs                   # :36 literal + reason string (forced by the gate)
docs/wiki/en/deploy-first-run-accounts.md        # one MAIL_REPLY_TO bullet
docs/wiki/fr/deploy-first-run-accounts.md        # same bullet, French, mirroring DEPLOY.md
.planning/milestones/v3.27-CLOSURE-RECORD.md     # NEW — the phase's artifact (D-04)
.planning/seeds/SEED-261119-f3w-…md              # line 3 status → implemented (verified v3.27) (D-18)
.planning/ROADMAP.md, REQUIREMENTS.md, STATE.md  # GSD bookkeeping (mark PROC/ADM, progress)
```

### Pattern 1: Dual pointer (file:line + commit SHA)

**What:** Every verifiable claim in the closure record carries the current line location *and* the SHA at which it was measured.
**When to use:** Every row of all four record sections (D-05).
**Example shape (proven by this session's measurements):**

| Claim | file:line today | SHA | Note |
|---|---|---|---|
| door matrix log names 5 doors | `server.js:15781` | `5666506a` | Phase 76 record cited `server.js:8952` — drift proves the SHA's value |
| eslint exit 0 | n/a (process) | `5666506a` | run first, on the untouched baseline (D-07) |
| `preserve-caught-error` repaired | `oidc.js:178`, `:181` | `36afd1a6` | was `:175`/`:177` at v3.18 |
| `no-regex-spaces` repaired | `test/oidc-docs.test.mjs:233`, `:239` | `36afd1a6` | was `:219`/`:225` at v3.18 |
| `switcherTarget` live | `src/core/wiki-site.js:76` | `5666506a` | deleting it breaks `test/wiki-i18n.test.mjs` |

### Pattern 2: Terminal record with per-item verdicts

**What:** The record is not prose — each carried item is a row/block with an explicit verdict vocabulary (`discharged`, `live — do not delete`, `satisfied`, `out of scope`) plus its pointers.
**When to use:** All four sections. The failure mode this prevents is a record that says "handled" without saying what was checked.
**Precedent in-repo:** `.planning/milestones/v3.22-MILESTONE-AUDIT.md` (per-REQ table with `satisfied` verdicts + WARNING annotations) and `v3.24-phases/167-…/167-DISPOSITION-LEDGER.md` (per-row disposition). Neither is a `*-CLOSURE-RECORD.md` — D-04's filename is new but follows the `vX.Y-*` milestone-root convention (`v3.26-MILESTONE-AUDIT.md`, `v3.26-REQUIREMENTS.md`, …).

### Pattern 3: Release-identity four-surface bump

**What:** Four surfaces must agree or `test/release-identity.test.mjs` fails: `package.json.version`, `package-lock.json.version`, `package-lock.json.packages[""].version`, and the **first** `## [x.y.z]` heading in `CHANGELOG.md`.
**When to use:** This phase, because D-11 bumps the version.
**Why:** The test exists because v3.13 shipped tagged `v3.13` with `package.json` at `3.12.0` and a lockfile split-brain (`test/release-identity.test.mjs:1-19`).

### Anti-Patterns to Avoid

- **"Fixing" working code to justify the phase.** Deleting `switcherTarget`, adding a search empty state that already exists, or re-adding a 404 crumb opt is the documented failure mode (`.planning/research/PITFALLS.md:240,254`).
- **Copying old line numbers.** Every `file:line` in CONTEXT.md's canonical-refs block was checked this session and at least five have drifted. Re-grep at write time.
- **Running eslint, then editing, then claiming the exit code.** D-07 fixes the order: run on the untouched baseline, cite that SHA, state that the phase moves no product bytes.
- **Tagging before the version commit lands.** The tag must point at a commit whose tree already has `3.26.2` + the CHANGELOG heading, or the tag/repo disagree (the exact class REL-01..03 was built for).
- **Editing a sealed milestone tree.** `.planning/milestones/v3.24-*` and `v3.26-*` evidence are append-only byte-identity targets. The new record goes at milestone *root*, not inside a sealed phase dir.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Version + lockfile bump | Hand-editing three version fields | `npm version 3.26.2 --no-git-tag-version` | Writes `package.json` + both lockfile fields atomically — the documented cure for the split-brain class (`test/release-identity.test.mjs:44-48`) |
| Evidence collection | A script that "audits" the repo for the record | `grep -n`, `git show`, `git blame -L`, one `npx eslint .` | The record is four hand-measured sections inside one plan (D-20); a new instrument is scope creep and a second thing to seal |
| Wiki page text | Authoring new SMAIL prose from scratch | Mirror the existing `DEPLOY.md` paragraph (`:1016-1027`) into the wiki bullet list | The page's own header comment makes divergence a defect: *"canonical lives there, any divergence is a defect in this page"* (`docs/wiki/en/deploy-first-run-accounts.md:9`) |
| ADM-01 behavior proof | Writing new admission tests | Cite the shipped suites (`test/domain-admission.test.mjs` 32 cases, `test/domain-admission-sso.test.mjs` 18 cases) + the carried baseline | D-15/D-16: static pointer audit; the behavior is already pinned |
| Lint attestation | `eslint --format json` pipelines or "accepted" annotations | One `npx eslint .` run, record exit code + SHA | PROC-02 asks for a measured run, "zero edits" |

**Key insight:** In this phase every "build it properly" instinct is wrong. The deliverable is *proof*, and the cheapest sound proof is a command whose output nobody can argue with, quoted next to the line it concerns.

---

## Runtime State Inventory

> This is not a rename phase, but the phase lands a **git tag** and triggers a **registry publish** — the two pieces of state that outlive the commit. Answering the categories that actually apply:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — no datastore is touched; `data/` untouched | None |
| Live service config | None — no external service config is edited | None |
| OS-registered state | None | None |
| Secrets / env vars | None — `MAIL_REPLY_TO` docs only describe an already-implemented var; `.env.example:96` already carries `MAIL_REPLY_TO=` | None (do **not** edit `.env.example`) |
| Build artifacts | `dist/` present but not rebuilt by this phase (`vite build` not required for markdown/AGENTS/version) | None — but do not run `npm run build` unless the gate needs it; a rebuilt `dist/` is untracked noise |
| **Git tags (new state)** | `v3.26.1` is latest; `v3.26.2` is free; annotated tag must be created and pushed | Create + push `v3.26.2` at the landing commit (AGENTS.md rule 3) |
| **Registry / CI state (new state)** | Pushing a `v*` tag triggers `docker-publish` (`ci.yml:136`); image `ghcr.io/jmaillot/projects-studio` republished from an effectively unchanged tree — accepted per D-14 | Confirm with `gh run list --repo jmaillot/Projects-Studio --limit 1`; report failure, do not retag |
| Sealed evidence trees | `.planning/milestones/v3.24-*/` and `v3.26-*/` evidence trees are byte-identity targets (1,273-file proof in `v3.26-MILESTONE-AUDIT.md:69`) | **Do not modify any sealed file.** A new `v3.27-CLOSURE-RECORD.md` at milestone root is outside those trees |

**Canonical question — after the push, what state still carries the old story?** Nothing except the tag list itself: `v3.26.1` remains the previous release; `v3.26.2` becomes the new one. `v3.27` must stay untagged (reserved for Phase 175).

---

## Common Pitfalls

### Pitfall 1: Citing `v3.24` as the repair commit for the four accepted ESLint errors

**What goes wrong:** Success criterion 2 and D-08 both say "the v3.24 commit(s) that repaired them". Measured history says otherwise. `git show 36afd1a6` — *"fix: resolve 15 eslint errors blocking CI lint gate … bump 3.18.2"*, dated 2026-12-03 — is the commit that added `{ cause: err }` to `oidc.js` and the `{2}` quantifier to `test/oidc-docs.test.mjs`. The v3.24 lint work was a different class: 118 errors, all under `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs` (`167-01-SUMMARY.md:12,94,104`; `167-DECISION-Q1.md:13`).
**Why it happens:** Two independent "lint closure" stories in adjacent milestones; research prose (`PITFALLS.md:14`) folded them into one.
**How to avoid:** Record the *measured* SHA (`36afd1a6`, contained in `v3.18.2`…`v3.26.1`) as the repair pointer, and add one honest sentence: the roadmap's "v3.24" label conflates the four accepted-error repairs (`36afd1a6`, v3.18.2) with the later 118→0 diagnostics sweep. Optionally cite the v3.24 sweep as *related* history, never as the repair.
**Warning signs:** A record row whose SHA, when `git show`n, touches no `oidc.js` or `test/oidc-docs.test.mjs` line.

### Pitfall 2: Bumping the version without the release-identity surfaces

**What goes wrong:** `test/release-identity.test.mjs:33-55` asserts four-way equality and hard-codes the expected literal:
```js
assert.equal(
  pkg.version,
  '3.26.1',
```
Bump `package.json` alone and the suite goes red; bump the literal but leave `CHANGELOG.md` without a `## [3.26.2]` heading and `firstHeading[1]` (`:49-54`) fails; hand-edit `package.json` and not `package-lock.json` and `lock.packages[''].version` (`:44-48`) fails.
**Why it happens:** The gate is deliberately strict — it was written because v3.13 shipped a false account of itself.
**How to avoid:** One atomic step: `npm version 3.26.2 --no-git-tag-version` → update the literal **and** its long reason string at `test/release-identity.test.mjs:36-37` → add the `## [3.26.2] — 2026-12-10 — …` section as the **first** heading (before `## [3.26.1]`) → run the suite. Any relative link in the new CHANGELOG section must resolve from repo root (`:77-94`).
**Warning signs:** `release-identity` red; `package-lock.json` diff touching only one of its two version fields.

### Pitfall 3: Writing the record from stale line numbers

**What goes wrong:** Every citation in CONTEXT.md's canonical-refs block was measured against an older tree. Confirmed drift this session: `oidc.js:175/:177` → `:178/:181`; `test/oidc-docs.test.mjs:219/:225` → `:233/:239`; `docs/DEPLOY.md:1014-1022` → the paragraph now starts at `:1016`; Phase 76's `server.js:8952` → `:15781`. A record with stale numbers is unverifiable in the exact way REL-03 was written to prevent.
**Why it happens:** Multi-milestone drift; prettier reflows; imports grow.
**How to avoid:** D-05's dual pointer, executed literally — `grep -n` each claim immediately before writing the row, paste the SHA from `git rev-parse HEAD`, and put the *v3.18-then* numbers in a separate "accepted identity" column (D-08's three-pointer shape).
**Warning signs:** Two record rows citing the same line for different claims; a row whose line no longer contains the quoted string.

### Pitfall 4: The eslint run ordered after edits

**What goes wrong:** Run eslint after touching markdown/AGENTS/CHANGELOG and the recorded SHA no longer describes the tree that produced "exit 0" — the attestation is unpinnable. D-07 forecloses this: run **first**, on the untouched carried-baseline HEAD, cite that SHA, and state the phase moves no product bytes.
**Why it happens:** Natural work order is "edit, then verify".
**How to avoid:** Task 1 of the plan is the measurement run, captured verbatim (exit code + `git rev-parse HEAD`). This session's probe: `npx eslint .` → **no output, exit 0** at `5666506a0038c30e042423f6a62bfbde0ed86bec`. Note that `HEAD` is already ahead of `STATE.md`'s `state_head: fde98196…` by two **`.planning`-only** commits (`fde98196 docs(171): capture phase context`, `5666506a docs(state): record phase 171 context session`) — the record should say so, since it is itself the first worked example of the new `.planning` exemption.
**Warning signs:** A record with an eslint SHA that post-dates the doc edits.

### Pitfall 5: Touching the wiki pages in a way that moves a pin

**What goes wrong:** The wiki corpus has hard counts: `assert.equal(CORPUS[lang].length, 31, …)` (`test/wiki-phase-gate.test.mjs:148`), `assert.equal(index.length, 31, …)` (`:316`), and `test/wiki-route.test.mjs:199`. A new *page* would break them; a new *bullet on an existing page* does not. Adding prose cannot break `format:check`: `.prettierignore` lists `docs` (measured), so prettier never formats these pages — the sentence claiming it does is superseded by the measured ignore list.
**Why it happens:** Fear of the corpus pins leads either to over-caution (skipping the fix) or to a new page (which is the actual break).
**How to avoid:** Insert one bullet in each of `docs/wiki/en/deploy-first-run-accounts.md` and `docs/wiki/fr/deploy-first-run-accounts.md`, mirroring `docs/DEPLOY.md:1016-1027`; keep the front matter untouched (required keys only — `title/section/order/lang/slug`, `test/wiki-structure.test.mjs:57`); `npx prettier --check` on these files is vacuous because `.prettierignore` lists `docs` (measured), so match the surrounding page's hard-wrap width and backtick style instead of running a formatter. No test pins this page's body (verified: only `test/wiki-screenshots.test.mjs:22` and `test/wiki-structure.test.mjs:165` reference the slug, both by name only).
**Warning signs:** `corpus has 31 … pages` failing; a prettier reformat of neighbouring lines.

### Pitfall 6: Treating `switcherTarget` as dead code

**What goes wrong:** v3.17 recorded it as "exported and tested but never called" (`.planning/milestones/v3.17-ROADMAP.md:137`). It is live today: `src/core/wiki-site.js:76` exports it, the renderer's doc comment references it (`:197-200`), and three suites pin it (`test/wiki-i18n.test.mjs:14,36-52,152,180`; `test/wiki-phase-gate.test.mjs:35,87,220`). Deleting it breaks the suite.
**Why it happens:** The debt list is 8 milestones old and was never re-read.
**How to avoid:** Mark it **live — do not delete** with the `:76` pointer and the test list; that is exactly the wording PROC-03 and success criterion 3 require.
**Warning signs:** Any task that proposes a `src/` edit.

### Pitfall 7: Editing a file inside the zero-byte zone by accident

**What goes wrong:** Success criterion 5 checks `git diff` for `server.js`, `src/`, `export/`, `mcp.js` and the legacy pin counts. One "while I'm here" touch (a comment, a locale key) invalidates the byte-free claim and drags Phase 172 into a second seal.
**Why it happens:** Prettier/formatter runs across the tree (`npm run format` would rewrite `src/`).
**How to avoid:** Never run `npm run format` (write-mode); use `npm run format:check` only, on the specific files edited. Verify at the end with `git diff --name-only <baseline>..HEAD` and `git diff --stat -- server.js src export mcp.js` (must be empty). Pin counts to re-verify: `data-a` **634**, `data-v` **96**, `data-r` **64** (`test/i18n-shell.test.mjs:355-357`, mirrored at `test/i18n-toast.test.mjs:303-305`) and the verb pin `['timeOpenTask', 'confirmOk', 'confirmOk']` (`test/i18n-toast.test.mjs:311`).
**Warning signs:** Any `src/` or `server.js` path in `git status`.

---

## Code Examples

### The AGENTS.md amendment (PROC-01, D-13 verbatim)

Current opening (`AGENTS.md:1-8`, verified this session):
```markdown
# AGENTS.md — Projects Studio

## Release tagging (mandatory, every session)

Every session that pushes a new fix or update to `main` MUST also create and
push a new release tag. This is what triggers the Docker publish job
(`docker-publish` in `.github/workflows/ci.yml`) — without a `v*` tag push,
no image is published to `ghcr.io/jmaillot/projects-studio`.
```

The rule to land (D-13, verbatim): *"code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes."*

Rules 1–5 (`:12-39`) stay byte-identical; the paragraph above them is rewritten. Keep rule 4 (`:34-36`, `package.json` version sync) and rule 5 (`:37-39`, `gh run list`) — they are satisfied by this phase's own push and remain the operative mechanics.

**Self-consistency check the record should state:** this push edits `AGENTS.md`, `docs/wiki/`, `package.json`, `CHANGELOG.md`, `test/` and `.planning/` — therefore code-bearing — therefore it carries `v3.26.2`. Its first test is itself (D-12).

### The wiki bullet (D-03) — EN insertion point

`docs/wiki/en/deploy-first-run-accounts.md:168-174`, verified:
```markdown
- `MAIL_FROM` must be an address the SMTP server allows you to send from. Some providers
  require it to match `SMTP_USER`.
- `SMTP_REJECT_UNAUTHORIZED=true` (default) verifies the server certificate. Only set it to
  `false` for a self-signed test server.
```
New bullet goes **between** `MAIL_FROM` and `SMTP_REJECT_UNAUTHORIZED`, mirroring `docs/DEPLOY.md:1016-1027` (three behaviours: invalid ⇒ mailer disabled at boot with the exact error; configured ⇒ `Reply-To` on every outgoing mail; unset ⇒ no header; plus the "replies should reach a human inbox" rationale and the `test/email-outbox.test.mjs` pointer).

### The wiki bullet (D-03) — FR insertion point

`docs/wiki/fr/deploy-first-run-accounts.md:187-190`, verified:
```markdown
- `MAIL_FROM` doit être une adresse que le serveur SMTP vous autorise à envoyer. Certains
  fournisseurs exigent qu’elle corresponde à `SMTP_USER`.
- `SMTP_REJECT_UNAUTHORIZED=true` (défaut) vérifie le certificat du serveur. Ne le mettez
```
Same position. Glossary constraint: `docs/i18n-fr-glossary.md:173` pins **e-mail** (not "courriel"); use the page's existing typographic apostrophe (`’`) and non-breaking spacing style so prettier and the FR chrome checks stay quiet.

### Release-identity bump mechanics (forced by D-11)

Verified test contract (`test/release-identity.test.mjs:33-54`):
```js
assert.equal(
  pkg.version,
  '3.26.1',
  'package.json version must be 3.26.1 (REL-01, D-121-5): …',
);
assert.equal(lock.version, pkg.version, '…');
assert.equal(lock.packages[''].version, pkg.version, '…');
assert.ok(firstHeading, 'CHANGELOG.md has no `## [x.y.z]` heading …');
assert.equal(firstHeading[1], pkg.version, '…');
```

Sequence:
```bash
npm version 3.26.2 --no-git-tag-version      # package.json + both lockfile fields
# edit test/release-identity.test.mjs:36-37  → '3.26.2' + updated reason string
# prepend CHANGELOG.md section: "## [3.26.2] — 2026-12-10 — Phase 171 carried-work discharge (zero product bytes)"
npx prettier --check package.json package-lock.json CHANGELOG.md test/release-identity.test.mjs
node --test test/release-identity.test.mjs    # expect green
```

### Seal

```bash
git tag -a v3.26.2 -m "Phase 171: carried-work discharge & annotate (zero product bytes)" <landing-sha>
git push origin main
git push origin v3.26.2
gh run list --repo jmaillot/Projects-Studio --limit 1    # docker-publish must succeed
```

### Admission evidence walk — the door map (ADM-01, D-15/D-16/D-17)

Measured this session, one row per seed requirement. This table is **research output the planner can lift into the record**; re-grep before committing it.

| # | Seed requirement | Code pointer(s) | Covering test pointer(s) |
|---|---|---|---|
| 1 | Signup door (`ALLOW_SIGNUP_DOMAINS`) | `server.js:13012-13018` (DP-1, `emailDomainRefusal(email, SIGNUP_DOMAINS)`) | `test/domain-admission.test.mjs` (first test: in-list 201 / out-list 400 `signupDomainNotAllowed`, no list reveal) |
| 2 | Invite-create door (`ALLOW_INVITE_DOMAINS`, zero-side-effect) | `server.js:14159-14168` (DP-2, per-email loop before `db.tx`) | `test/domain-admission.test.mjs` (DP-2 matrix) |
| 3 | Invite-accept door (fail-closed re-derivation; accept + link-only + session-accept) | `server.js:14341-14398` (DP-3, `inviteDomainNoLonger`), plus `:14265-14274` (revoke) and `:14276-14291` (inspect) | `test/domain-admission.test.mjs` (tighten/loosen, gmail SC3) |
| 4 | JIT / signup-on-SSO door | `server.js:7505-7512` (DP-4, "the signup door gates JIT provisioning") | `test/domain-admission-sso.test.mjs` |
| 5 | SSO invite reconciliation door | `server.js:7935-7946` (DP-5, filters invites through `emailDomainRefusal(invite.email, INVITE_DOMAINS)`) | `test/domain-admission-sso.test.mjs` |
| 6 | MCP `invite_member` door — same funnel, no bypass | `mcp.js:66-69` (import `INVITE_DOMAINS, emailDomainRefusal`), `mcp.js:1309-1315` (`emailDomainRefusal(email, INVITE_DOMAINS, 'inviteDomainNotAllowed', …)`) | `test/mcp*` suite + Phase 75 UAT row 11 |
| — | Tri-state `INVITE_DOMAINS` (unset inherits; set-empty deny-all; wildcard) | `domains.js:75-80` (`parseDomainList(...) ?? SIGNUP_DOMAINS`), `:18` (wildcard sentinel), `:43` (tri-state matrix) | `test/domain-admission.test.mjs` env matrix cell; `test/domain-admission-sso.test.mjs:468-512` |
| — | Refusal keys ×5 locales | `src/locales/{en,de,nl}.json:339-341`, `{es}.json:339-341`, `{fr}.json:340-342` — `err.signupDomainNotAllowed`, `err.inviteDomainNotAllowed`, `err.inviteDomainNoLonger` | `test/catalogue.test.mjs` (key parity) |
| — | Boot log (per-var + combined matrix) | `server.js:15772-15782`; the door-matrix line is `server.js:15781` naming **5** doors: `signup · invite-create · invite-accept · sso-jit · sso-reconcile` | `test/domain-admission-sso.test.mjs:468-512` (`domains: door matrix` line) |
| — | DEPLOY coverage | `docs/DEPLOY.md:202-203` (env block), `:237-265` (semantics, inheritance, SSO notes) | `test/oidc-docs.test.mjs`-class doc assertions; no dedicated admission doc test |
| — | Wiki coverage | `docs/wiki/{en,fr}/deploy-quickstart.md`, `docs/wiki/{en,fr}/deploy-proxy-dns.md` mention both vars | none |

**Door-count reconciliation (D-17, stated honestly):** the seed said *"three doors"*; Phase 75 added the MCP door (called "the fourth door" in `75-02-SUMMARY.md:145`, `75-VERIFICATION.md:83`) and Phase 76 added the two SSO doors. The **boot log names five** (HTTP/OIDC); the **MCP door is the sixth enforcement point and is not in the boot line** because it runs in the MCP process path, not the HTTP boot. The roadmap's "6 doors" therefore = 5 boot-log doors + MCP. Record both numbers with their evidence rather than asserting either alone.

**Two honest adjudications the walk must not skip:**
- The seed lists an *"invite edit"* door. There is no invite-edit endpoint — invites are revoked (`server.js:14265-14274`, `DELETE`) and re-issued, and re-issue rides DP-2's refusal loop (`:14159-14168`). Say so.
- The seed's *"existing accounts are never touched"* clause is an **immunity** claim, proven by the Phase 76 immunity rows (`.planning/milestones/v3.0-phases/76-…/76-VERIFICATION.md:47`: identity short-circuit precedes all doors) — pointer it, don't re-derive it.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| "Every session that pushes to main needs a tag" | "Code-bearing pushes require a tag; `.planning`-only pushes are exempt" | This phase (v3.26.2) | Documentation-only session pushes stop forcing image republishes; the exemption line is stated so it cannot be stretched |
| "v3.18 accepted eslint errors" (4 errors tolerated) | Zero tolerated errors; whole-tree `eslint .` exit 0 | `36afd1a6` (v3.18.2) for the four; v3.24 `167-01` for the 118 diagnostics modules | The v3.27 "resolve rather than accept" target is already met — the record's job is provenance, not repair |
| "Wiki debt: dead `switcherTarget`, no empty state, empty crumb, no fence" (v3.17) | All four addressed or live | v3.22 (WUX-01/WUX-02, empty state + crumb) / v3.22 Phase 145 (switcher dedupe) / Phase 146 (`e2e/run-wiki.mjs` fence) | The debt list is 8 milestones stale; adjudication must be per-item against today's tree |
| Line-number citations in milestone records | `file:line` **+ commit SHA** dual pointers | This phase (D-05) | Survives drift — proven necessary: the door-matrix line moved `:8952 → :15781` since Phase 76 |

**Deprecated/outdated:**
- `.planning/research/PITFALLS.md:14`'s claim that v3.24's sweep repaired the four accepted errors — superseded by measured git history (see Pitfall 1). Do not quote it as authority in the record.
- `.planning/research/PITFALLS.md:254`'s file list mentions `e2e/wiki.spec.mjs` + `e2e/wiki.playwright.config.mjs` + `e2e:wiki` — all three exist and are correct; it omits the runner (`e2e/run-wiki.mjs`), which is what `e2e:wiki` actually invokes (`package.json:24`).

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The carried baseline (3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0) still holds at HEAD `5666506a` | ADM-01 / Validation | The full suite was **not** run this session (only 5 suites, 52/52 green). If HEAD's count differs, the record's baseline sentence and QUAL-01's prediction both need the true number — measure `npm test` before writing the baseline line |
| A2 | `docker-publish` will accept a tag on an effectively-unchanged tree | Seal | Accepted per D-14, but unverified this session (no tag pushed). If the workflow requires a changelog/build artifact it could fail; the AGENTS.md rule 5 path handles it (report, don't retag) |
| A3 | Adding a bullet to the two wiki pages moves no test | PROC-03 / todo 134 | Based on reading the 31-page count pins and the slug-only references. If a hidden content pin exists, the suite will say so; the fallback is to shorten the bullet, never to add a page |
| A4 | `36afd1a6` is *the* repair commit (single commit, not a series) | PROC-02 | Verified by `git show --stat` (it touches `oidc.js`, `test/oidc-docs.test.mjs`, `mcp.js`, two mcp tests, `oidc-gates`, `package.json`). If a second commit later re-touched those lines, cite both — `git log -L` on the two ranges is the check |
| A5 | The `.planning`-only exemption does not change CI (build/test still runs on every main push) | PROC-01 | Read from `ci.yml:3-5` (`on.push.branches: [main]`). Only *publishing* is tag-gated (`:136`). If the owner expects CI to skip `.planning` pushes, that is a separate change and out of scope |

---

## Open Questions (RESOLVED)

All three were answered during planning; each carries its resolution inline and the plan location that implements it. No open planning unknown remains.

1. **Does the closure record cite the roadmap's "v3.24" wording or correct it?** — **RESOLVED: correct it**, citing the measured commit `36afd1a6` and, in the same sentence, the v3.24 sweep's own pointer (`167-01-SUMMARY.md:104`, `167-DECISION-Q1.md:13`, commits `edd4721f`/`22f51578`). Implemented at `171-01-PLAN.md` → truth #4 and Task 2 Section 2 (+ its sweep-pointer verify).
   - What we know: measured history says `36afd1a6` (v3.18.2 era); roadmap criterion 2 and D-08 say "v3.24".
   - What's unclear: whether the owner wants the record to *preserve* the roadmap's phrasing (for traceability) or *correct* it (honesty, matching D-17's "honest over matching" spirit).
   - Recommendation: **correct it with the measured SHA, and keep one line explaining the conflation.** This is the same disposition D-17 already chose for the door count, so it is consistent with the phase's own philosophy. No user checkpoint needed — but the record must be explicit, not silent.

2. **Should `.planning/todos/134-deferred-mail-reply-to.md` be moved to `.planning/todos/completed/`?** — **RESOLVED: move it** (`git mv` to `2026-12-10-deferred-mail-reply-to.md`, frontmatter `status: completed` + `resolves_phase: ""`), the closure record pointing at the new path. Implemented at `171-01-PLAN.md` Task 3 (todo move + its verify).
   - What we know: the file carries `resolves_phase: 171` (front-matter line 2) and `.planning/todos/completed/` exists with one precedent (`2026-11-16-template-picker-tabs.md`). CONTEXT.md does not mandate a move; D-01 only mandates the record.
   - What's unclear: whether the discharge is "recorded in the closure record" or "the todo file itself leaves the open list".
   - Recommendation: **move it** (rename with a date prefix, per the existing precedent) *inside the same `.planning`-only commit*, and have the closure record point at the new path. It makes "carried work left the code path" auditable by `ls .planning/todos/`. If the planner prefers minimalism, the fallback is: leave it, and let the closure record be the single discharge artifact — but then `resolves_phase` dangles.

3. **Does Phase 171 update `.planning/STATE.md` progress / ROADMAP checkboxes?** — **RESOLVED: yes**, in the same `.planning`-only push, as the milestone's other phases do. Implemented at `171-01-PLAN.md` Task 3 (bookkeeping paragraph + its verify).
   - What we know: GSD bookkeeping normally does this at execute/verify time; `STATE.md` is `.planning`-only (exempt).
   - What's unclear: nothing material — it rides the same push.
   - Recommendation: update `ROADMAP.md` Phase 171 `**Plans**` + requirement checkboxes and `STATE.md` progress in the same `.planning` commit, as the milestone's other phases will.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | suite, eslint, prettier | ✓ | v24.21.0 (`.nvmrc` 24, `engines >=24`) | — |
| `npx eslint` | PROC-02 attestation | ✓ | eslint `^10.15.0` (local devDependency); measured exit 0 | — |
| `npx prettier` | format gate | ✓ | local devDependency; `--check` on the 5 target files exit 0 | — |
| `git` | tag + push | ✓ | repo on `main`, remote `origin git@github.com:jmaillot/Projects-Studio.git` | — |
| `gh` | publish confirmation (rule 5) | ✓ | 2.104.0 at `/usr/bin/gh` | `git push` output + GitHub UI |
| Network / SSH to origin | push + tag push | not probed | — | If push fails, the phase is incomplete; report rather than retag |
| Playwright browsers | **not needed** — the 80/80 fence is *cited*, not re-run | — | `@playwright/test ^1.65.1` installed | n/a (D-09 cites the existing 80/80 evidence; re-running `npm run e2e:wiki` is optional and would take ~30 s × repeats) |

**Missing dependencies with no fallback:** none identified.
**Missing dependencies with fallback:** network/SSH (unprobed; `gh` and remote config are present).

---

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled**.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (Node 24 builtin) + `node:assert/strict` |
| Config file | none — the runner is the CLI; suites are `test/*.test.mjs` |
| Quick run command | `node --test test/release-identity.test.mjs test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` (measured this session: **52 tests, 52 pass, 0 fail, 7.2 s**) |
| Full suite command | `npm test` → `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| Lint / format | `npm run lint` (`eslint .`), `npm run format:check` (`prettier --check .`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| PROC-01 | AGENTS.md carries the scoped rule; push is tagged | smoke (grep) + manual gate | `grep -n "code-bearing pushes" AGENTS.md` and `git tag --list 'v3.26.2'` | ✅ (grep) / tag check in the plan's final task |
| PROC-02 | `eslint .` exits 0 on the recorded SHA | measurement | `npx eslint . ; echo $?` → `0`, no output | ✅ measured |
| PROC-02 | record rows' pointers resolve | smoke (grep) | `grep -n "cause: err" oidc.js`, `grep -n '{2}' test/oidc-docs.test.mjs` | ✅ |
| PROC-03 | `switcherTarget` still exported and pinned | unit | `node --test test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs` | ✅ |
| PROC-03 | search empty state / 404 crumb still implemented | unit | `node --test test/wiki-search.test.mjs test/wiki-site.test.mjs` | ✅ |
| PROC-03 | wiki fence is 8 cases (×10 = 80/80) | static | `grep -c "^test(" e2e/wiki.spec.mjs` → `8` | ✅ |
| ADM-01 | admission suites green (32 + 18) | integration | `node --test test/domain-admission.test.mjs test/domain-admission-sso.test.mjs` | ✅ |
| ADM-01 | seed status line | smoke (grep) | `sed -n '3p' .planning/seeds/SEED-261119-f3w-domain-admission-rules.md` → `status: implemented (verified v3.27)` | after edit |
| ADM-01 | refusal keys ×5 | unit | `node --test test/catalogue.test.mjs` | ✅ |
| Zero-byte (SC5) | no product diff | gate (git) | `git diff --stat <baseline>..HEAD -- server.js src export mcp.js` → empty | ✅ |
| Zero-byte (SC5) | legacy pins unchanged | unit | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` (634/96/64 + verb triple) | ✅ |
| Version (D-11) | four release surfaces agree | unit | `node --test test/release-identity.test.mjs` | ✅ (must be edited in the same commit) |

### Sampling Rate

- **Per task commit:** the quick run command above (5 suites, ~7 s) + `npx prettier --check <edited files>`.
- **Per wave merge:** `npm test` + `npm run lint` + `npm run format:check` (this is also the milestone gate; QUAL-01 re-freezes it later, so this phase's run is *informational*, not the sealed gate row).
- **Phase gate:** full suite green, `git diff` over the zero-byte zone empty, tag pushed, `docker-publish` concluded success.

### Wave 0 Gaps

- None — the phase adds no test file and needs no new fixture. The only test-file edit is the forced literal at `test/release-identity.test.mjs:36-37`, which is *not* a gap but a same-commit requirement.
- One expectation to set: **the recorded baseline is `A1` (assumed, not re-measured)**. If the plan wants a measured baseline sentence in the record, it must run `npm test` once and paste the counts; otherwise the record cites the carried baseline with its provenance (`v3.26` close, digest `7b68e6aa…`).

---

## Security Domain

> `security_enforcement` is not disabled in config → included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No (untouched) — but the record *describes* the SSO/JIT doors | Cite the shipped gates; change nothing |
| V3 Session Management | No | — |
| V4 Access Control | **Indirectly yes** — ADM-01 documents an admission-control surface | The evidence walk must not overstate: no claim of deny-list support (D-19), no claim that the MCP door is a bypass (it is not: `mcp.js:1307-1315`) |
| V5 Input Validation | No new input paths | — |
| V6 Cryptography | No | — |

**Phase-specific risk:** the *documentation* is the security artifact here. The failure mode is a record that claims a control exists where it does not (e.g. asserting wildcard/deny-list semantics, or asserting "6 doors" when the boot log names 5 and the 6th is in the MCP path). Every claim must be pointer-backed; unprovable claims are dropped, not softened.

**Also:** the closure record and wiki text must not leak operator-relevant secrets or reveal the configured allow-list — the code deliberately returns generic refusal copy (`server.js:14167-14168`, `test/domain-admission.test.mjs` asserts *"the refusal copy must not reveal the allowed domain"*). Do not quote real domains in docs; use `company.com`-style examples like the existing pages.

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Record drifting from code (stale pointers) | Repudiation | D-05 dual pointers; re-grep at write time |
| Documentation implying a control that isn't enforced | Spoofing (of assurance) | D-17 honest door count; separate "accepted identity" from "current line" columns |
| Tag/version mismatch (release claims ≠ repo) | Tampering | `release-identity` four-surface gate; one atomic bump |
| Tag pushed before the version commit | Tampering | Tag the landing SHA, after the commit that carries `3.26.2` |

---

## Sources

### Primary (HIGH confidence — measured this session against the live tree)

- `npx eslint .` at HEAD `5666506a0038c30e042423f6a62bfbde0ed86bec` → **no output, exit 0**
- `git show 36afd1a6 --stat` / `-- test/oidc-docs.test.mjs` — the repair commit and its exact diff (`{ cause: err }`, `{2}` quantifiers, bump 3.18.2)
- `git log -L 176,184:oidc.js` — `84419a7a` introduced the throws, `36afd1a6` attached causes, `b57a1c06` reflowed
- `git tag --contains 36afd1a6` → `v3.18.2` … `v3.26.1`
- `grep -n` / `sed -n` reads: `AGENTS.md:1-39`; `mailer.js:270-290, 621, 762, 858, 999, 1149, 1244, 1330`; `test/email-outbox.test.mjs:615-687`; `src/core/wiki-site.js:76, 197-200, 336-348`; `src/wiki/search.js:176-195`; `e2e/wiki.spec.mjs:23-179` (8 tests); `server.js:13012-13018, 14159-14168, 14265-14298, 14341-14398, 7505-7512, 7935-7946, 15772-15782`; `mcp.js:66-69, 1300-1316`; `domains.js:18, 43, 75-96`; `src/locales/*.json:339-342`; `oidc.js:178, 181`; `test/oidc-docs.test.mjs:233, 239`
- `test/release-identity.test.mjs:1-94` (full read) — four-surface contract + CHANGELOG link sweep
- `test/i18n-shell.test.mjs:338-357`, `test/i18n-toast.test.mjs:286-311` — pin counts 634 / 96 / 64 + verb triple
- `test/wiki-phase-gate.test.mjs:148, 316`; `test/wiki-route.test.mjs:199` — 31-page corpus/index pins
- `test/wiki-structure.test.mjs:146-170`; `test/wiki-screenshots.test.mjs:1-45` — slug lists only, no body pins
- `.github/workflows/ci.yml:1-20, 134-146` — `on.push` triggers; `docker-publish` gated on `refs/tags/v`
- `package.json:1-35` — scripts, engines, devDependencies, `"version": "3.26.1"`
- `node --test` on 5 suites → **52 tests / 52 pass / 0 fail**
- `npx prettier --check` on the 5 target files → exit 0
- `.planning/` reads: `ROADMAP.md:40-60`, `REQUIREMENTS.md:15-63`, `STATE.md:1-98`, `seeds/SEED-261119-…md:1-140`, `todos/134-deferred-mail-reply-to.md`, `milestones/v3.22-MILESTONE-AUDIT.md:55-95`, `milestones/v3.17-ROADMAP.md:137`, `milestones/v3.18-phases/141-…/141-VERIFICATION.md:107`, `milestones/v3.24-phases/167-…/167-01-SUMMARY.md:12,94,104`, `167-DECISION-Q1.md:13`, `milestones/v3.0-phases/75-…/75-02-SUMMARY.md:145`, `75-VERIFICATION.md:83`, `76-…/76-VERIFICATION.md:29-48`, `research/PITFALLS.md:14, 240, 254`, `research/ARCHITECTURE.md:21, 377`, `research/SUMMARY.md:12, 30, 83`

### Secondary (MEDIUM confidence)

- `.planning/research/SUMMARY.md` / `ARCHITECTURE.md` — corroborating narrative; two of its ESLint claims are corrected above by direct git measurement
- `docs/i18n-fr-glossary.md:173` — `e-mail` terminology pin

### Tertiary (LOW confidence)

- None. No claim in this document rests on web search or training memory; the phase needs no external documentation.

---

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — versions read from `package.json`/`.nvmrc`/`node --version`/`gh --version`; no installs.
- Architecture (record shape, push sequence, tag mechanics): **HIGH** — the four-surface gate and the CI tag trigger were read verbatim and the lint run was executed.
- Pitfalls: **HIGH** — every pitfall is backed by a file read or a git command run in this session; the `v3.24`-attribution pitfall is a *correction* of prior research proven by `git show`.
- Baseline test counts: **MEDIUM** (A1) — carried from STATE/`v3.26` close, not re-measured at HEAD.

**Research date:** 2026-12-10
**Valid until:** 2027-01-09 (30 days — stable subject: docs, git, and a frozen implementation; only line numbers drift, which is why every pointer is re-measured at execution time)
