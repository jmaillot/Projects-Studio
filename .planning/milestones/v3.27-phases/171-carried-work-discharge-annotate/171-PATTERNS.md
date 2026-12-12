# Phase 171: Carried-Work Discharge & Annotate - Pattern Map

**Mapped:** 2026-12-10
**Files analyzed:** 13 distinct files (1 new record, 3 records edited/moved, 1 governance doc, 2 wiki pages, 4 release-identity surfaces incl. the forced test literal, 3 GSD bookkeeping files)
**Analogs found:** 13 / 13 (11 exact/self matches, 2 role-match; the new record's *filename class* is new but its content shape is triple-sourced)

**Phase shape:** documentation/adjudication. No runtime code, no controller/service/component. Every "pattern" here is a **record shape** (verdict table + dual pointer), a **release-metadata bump mechanic**, or a **wiki bullet insert**. All analog paths below were verified git-tracked (`git ls-files -- <path>` non-empty) — no `.gsd/capabilities` mirror is referenced anywhere in this file.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `.planning/milestones/v3.27-CLOSURE-RECORD.md` (NEW) | record (milestone-root terminal record) | batch adjudication (N items → verdict rows) | `.planning/milestones/v3.22-MILESTONE-AUDIT.md` | role-match |
| ″ (same file) — per-row disposition table + evidence links | record | batch adjudication | `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` | role-match |
| ″ (same file) — frontmatter/verdict header | record | transform | `.planning/milestones/v3.26-MILESTONE-AUDIT.md` | role-match |
| `AGENTS.md` (§Release tagging paragraph, `:3-8`) | governance doc | rule statement (transform of prose) | `AGENTS.md` itself — the block being amended | exact (self) |
| `docs/wiki/en/deploy-first-run-accounts.md` | doc content (wiki page) | bullet insert (transform) | same page §Configure SMTP bullets `:168-175` + canonical `docs/DEPLOY.md:1016-1026` | exact |
| `docs/wiki/fr/deploy-first-run-accounts.md` | doc content (wiki page) | bullet insert (transform) | same page `:181-190` (structural mirror of EN) | exact |
| `CHANGELOG.md` | record (release log) | prepend section | `CHANGELOG.md:8-10` (`## [3.26.1]` section) + heal entries `:25-27`, `:45-46` | exact |
| `package.json` | config (build metadata) | version literal | `npm version --no-git-tag-version` mechanic; prior heals in CHANGELOG `:45-46` | exact |
| `package-lock.json` | config (build metadata) | version literal ×2 | same mechanic (`test/release-identity.test.mjs:44-48` is the gate) | exact |
| `test/release-identity.test.mjs` | test (version gate) | assertion literal + reason string | same file `:33-38` (last bump's literal + chained reason string) | exact (self) |
| `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` (line 3) | record (seed frontmatter) | single-line state transition | same file `:2-3`; sibling seeds' `status:` vocabulary | exact (self) |
| `.planning/todos/completed/<date>-deferred-mail-reply-to.md` (moved from `.planning/todos/134-…`) | record (todo frontmatter) | state transition (move) | `.planning/todos/completed/2026-11-16-template-picker-tabs.md` | role-match |
| `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`, `.planning/STATE.md` | bookkeeping | checkbox/progress update | their own current format (`REQUIREMENTS.md:16,23-25,53-58`; `ROADMAP.md:35,43,54`; `STATE.md:1-18`) | exact (self) |

## Pattern Assignments

### `.planning/milestones/v3.27-CLOSURE-RECORD.md` (NEW — record, batch adjudication)

**Analog A:** `.planning/milestones/v3.22-MILESTONE-AUDIT.md` (closest for the *whole-file* shape: frontmatter → verdict → numbered sections → per-REQ table with `satisfied` verdicts → citations section).
**Analog B:** `159-LEDGER.md` (closest for the *row* shape: disposition vocabulary + evidence links + fix SHA + reopening trigger).
**Analog C:** `v3.26-MILESTONE-AUDIT.md:1-31` (closest for the *header*: `milestone`/`audited`/`status`/`scores`/`gaps` frontmatter, then `# …` + `**Audited:** … · **Phases:** … · **Plans:** …` + `## Verdict: …`).

**Frontmatter + verdict header** (from `v3.26-MILESTONE-AUDIT.md:1-38`):
```markdown
---
milestone: v3.26
audited: 2026-12-10T19:55:00Z
status: passed
scores:
  requirements: 4/4
  phases: 3/3
  integration: 5/5
  flows: 5/5
gaps:
  requirements: []
  integration: []
  flows: []
tech_debt:
  - phase: 169
    items:
      - "…"
nyquist: …
---

# Milestone Audit: v3.26 — Fix the Candidates

**Audited:** 2026-12-10 · **Phases:** 168–170 · **Plans:** 13 (5/2/6)

## Verdict: PASSED
```
For v3.27-CLOSURE-RECORD.md the frontmatter keys should be the same family with `status:` carrying the phase's four verdicts (`discharged` / `recorded` / `adjudicated`), plus a `product_bytes: none` style field, since D-04's four sections *are* the record and success criterion 5 is "zero product bytes".

**Per-requirement verdict table with evidence column** (from `v3.22-MILESTONE-AUDIT.md:69-78`):
```markdown
| REQ-ID | Description (short) | Phase | REQUIREMENTS.md | VERIFICATION | Final |
|--------|--------------------|-------|-----------------|--------------|-------|
| WUX-01 | Localized zero-hit search empty state, live-region, recovery path | 148 | [x] Complete | ✓ SATISFIED (153-VERIF reqs table; parity carve-out + 80/80 fence) | **satisfied** |
| FLK-02 | D-89 diagnose with captured evidence; retain if inconclusive | 150 (diag) + 152 (fix) | [x] Complete — diagnosed-and-retained | ✓ SATISFIED (per its own inconclusive clause) | **satisfied** — but the evidence seam for the NEXT occurrence is broken (BLOCKER-1) |

**Score: 6/6 satisfied. No orphaned requirements. FAIL gate not triggered.**
```
Note the analog's honesty convention: a verdict cell that carries a **caveat inline** rather than a softened verdict (`**satisfied** — but the evidence seam … is broken`). This is the same disposition D-17 chooses ("honest over matching the roadmap's 6").

**Per-item row shape with explicit verdict vocabulary + links + SHA** (from `159-LEDGER.md:5-16`):
```markdown
- **Milestone anchor (unchanged-baseline coordinate):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537`
- **Plan-entry SHA (comparison pin for this ingest):** `cefef62ca72080cecdffa3d93d939083f916bf12`
- **Ingest rules:** D-01/D-02/D-03 — one file, one full row per tracked item, fields per D-01; sealed records linked, never re-derived or rewritten
- **Sealed upstream evidence is read-only.** No product bytes, tests, diagnostics, CHANGELOG, wiki, release metadata or dormant seeds change in this plan

## Disposition ledger (eight tracked items)

| Item | Disposition type | Cause class | Confidence & basis | Evidence links | Fix SHA | Owner | Reopening trigger | SC3 applicability |
|---|---|---|---|---|---|---|---|---|
| FLK-05 | **fixed** — qualified at the exact fix SHA; … | `product-bug` — … | **high** — sealed natural red … | [154 FLK-05.md](…) · [156-ROUTE.md](…) | `67670df1e8ef7be04671be58cd891f18aacab057` (server.js only; diff vs anchor `91f0fc8f` = exactly `[server.js]`) | @jmaillot … | See [§FLK-05](#…) — verbatim 156-ROUTE trigger | **Applicable — the sole SC3 worked example** … |
```
D-04/D-05 require the closure record's four sections to use this shape, with the columns adapted to the phase's own vocabulary: `Item | Verdict | file:line today | SHA measured | Prior-record pointer | Note`. The `159-LEDGER.md` conventions to keep verbatim: **verdict is a bolded controlled term** (`**fixed**`, `**keep-open**`, `**not applicable**`), and every row states **what it is not** when it is not a fix ("NOT fixed, zero proof credit").

**Citations section at file end** (from `v3.22-MILESTONE-AUDIT.md:148-153`):
```markdown
## 6. Verification Citations

- 152-VERIFICATION.md — passed, 4/4 (independent re-execution incl. zero-diff audit vs BASE `4ca6e874`)
- Integration checker report — 2026-12-06, live-verified seams at `feefd23b…`; commands cited per protocol (grep poll contract 3/0+1/2, WAL gate skip live-run, wc JSONLs 24+20, 17-file diff, `git ls-remote`, `gh run view` both runs)
- Release identity: main = peeled v3.22 = `feefd23bc89e2b1f714a3b557de7074cfdb407f3`
```
This is the place to record the PROC-02 eslint run (`exit 0`, no output, at the baseline SHA) verbatim, and the `git diff --stat <baseline>..HEAD -- server.js src export mcp.js` → empty result for success criterion 5.

**Mismatch to be aware of:** no file in the repo is named `*-CLOSURE-RECORD.md` (checked: `ls .planning/milestones | grep v3.27` → empty; no `*CLOSURE*` in `.planning/`). The filename is new per D-04, but it lands at milestone *root* alongside `v3.2X-MILESTONE-AUDIT.md` / `v3.2X-REQUIREMENTS.md` / `v3.2X-ROADMAP.md`, which is the established layout.

---

### `AGENTS.md` (governance doc — amend the §Release tagging paragraph)

**Analog:** itself. Current block, `AGENTS.md:1-8` (measured):
```markdown
# AGENTS.md — Projects-Studio

## Release tagging (mandatory, every session)

Every session that pushes a new fix or update to `main` MUST also create and
push a new release tag. This is what triggers the Docker publish job
(`docker-publish` in `.github/workflows/ci.yml`) — without a `v*` tag push,
no image is published to `ghcr.io/jmaillot/projects-studio`.
```

**Insertion mechanics:** only the paragraph at `:5-8` is rewritten. `### Rules` (`:10`) and rules 1–5 (`:12-39`) stay byte-identical — research confirms rule 4 (`:34-36`, version sync) and rule 5 (`:37-39`, `gh run list`) are the operative mechanics this phase satisfies. D-13 fixes the wording verbatim:

> code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes.

**Formatting constraint:** `AGENTS.md` **is** prettier-checked (root markdown, not in `.prettierignore`; `npx prettier --check AGENTS.md` → exit 0 today). Mirror the existing wrap style (short hard-wrapped lines, em dash `—`, backticked paths) so the check stays green. **Never** run `npm run format` (write mode rewrites `src/`).

---

### `docs/wiki/en/deploy-first-run-accounts.md` (doc content — one bullet)

**Analog A (structure/target):** same page, §Configure SMTP bullet list, `:168-175` (measured):
```markdown
- Use port **587** with `SMTP_SECURE=false` for STARTTLS (the usual choice), or port **465**
  with `SMTP_SECURE=true` for implicit TLS. Leave `SMTP_SECURE` empty to infer it from the port.
- `SMTP_USER`/`SMTP_PASS` are optional for a trusted relay. When set, the app authenticates
  with AUTH PLAIN or LOGIN. Use an app password, not your main account password.
- `MAIL_FROM` must be an address the SMTP server allows you to send from. Some providers
  require it to match `SMTP_USER`.
- `SMTP_REJECT_UNAUTHORIZED=true` (default) verifies the server certificate. Only set it to
  `false` for a self-signed test server.
```
New bullet goes **between `:173` and `:174`** (after `MAIL_FROM`, before `SMTP_REJECT_UNAUTHORIZED`).

**Analog B (source of truth to mirror):** `docs/DEPLOY.md:1016-1026` (measured; D-03's `:1014-1022` has drifted):
```markdown
- `MAIL_REPLY_TO` (optional) sets the Reply-To header on outgoing mail. Three behaviors,
  verified in `test/email-outbox.test.mjs`: a **valid address** is required — an invalid
  value disables the mailer at boot (`mailer.js` records `MAIL_REPLY_TO must be a valid
  email address` as the config error), the startup log names that exact error
  (`invite email: disabled — MAIL_REPLY_TO must be a valid email address`), the invitation
  email is not sent, and notification/alert email kinds are silently skipped rather than
  thrown, because every enqueue path is gated on `MAILER.enabled`. A **configured**
  address emits `Reply-To` on every outgoing email, and **unset** (the default) sends no
  Reply-To header at all. Set it when replies should reach a human inbox instead of the
  sending address.
```

**Hard rule from the page's own header (`:9`):**
```markdown
<!-- Derived from docs/DEPLOY.md §7 and §8 (first-run checks, accounts/workspaces, SMTP); canonical lives there, any divergence is a defect in this page. -->
```

**Constraints (measured, do not break):** front matter `:1-7` carries only `title/section/order/lang/slug` (required keys — `test/wiki-structure.test.mjs:57`); corpus count pins are `31` (`test/wiki-phase-gate.test.mjs:148`, `:316`; `test/wiki-route.test.mjs:199`) so **a new bullet is safe, a new page is not**; no test pins this page body (only the slug, by name, in `test/wiki-screenshots.test.mjs:22` / `test/wiki-structure.test.mjs:165`).

---

### `docs/wiki/fr/deploy-first-run-accounts.md` (doc content — same bullet, French)

**Analog:** the EN twin above for structure; same page `:181-190` for tone/typography (measured):
```markdown
- Utilisez le port **587** avec `SMTP_SECURE=false` pour STARTTLS (le choix habituel), ou
  le port **465** avec `SMTP_SECURE=true` pour TLS implicite. Laissez `SMTP_SECURE` vide
  pour l’inférer du port.
- `SMTP_USER`/`SMTP_PASS` sont optionnels pour un relais de confiance. Quand ils sont
  définis, l’application s’authentifie avec AUTH PLAIN ou LOGIN. Utilisez un mot de passe
  d’application, pas celui de votre compte principal.
- `MAIL_FROM` doit être une adresse que le serveur SMTP vous autorise à envoyer. Certains
  fournisseurs exigent qu’elle corresponde à `SMTP_USER`.
- `SMTP_REJECT_UNAUTHORIZED=true` (défaut) vérifie le certificat du serveur. Ne le mettez
  à `false` que pour un serveur de test auto-signé.
```
Insert **between `:188` and `:189`**. Typography constraints, copied from the page: curly apostrophe `’` (not `'`), space before `:` only where the page already does it, hard wrap at the same width, no « courriel » — `docs/i18n-fr-glossary.md:173` pins **e-mail**.

---

### `CHANGELOG.md` (record — prepend one section)

**Analog:** the newest section, `CHANGELOG.md:8-10` (measured — first heading is at **`:8`**, not `:7`):
```markdown
## [3.26.1] — 2026-12-10 — Post-release review fixes: HARD-01 pin robustness (IN-01/IN-02 from 170-REVIEW)

- `test/pass-token.test.mjs` — the hardened WEBHOOK_TEST_TOKEN gate-count pin now excludes every comment-line shape (…); … no test case count changed (10/10 pass-token).
```

**Pattern:** `## [X.Y.Z] — YYYY-MM-DD — <one-line scope>` followed by one blank line and `- \`path\` — <what changed and why>` bullets. The new `## [3.26.2] — 2026-12-10 — …` section must be the **first** `^## \[` heading (the gate matches `^## \[(\d+\.\d+\.\d+)\]` at `test/release-identity.test.mjs:31`), inserted after line 6, keeping exactly one blank line before the old `:8` heading.

**Closest sibling precedent for *this phase's* content** — a metadata-only bump section, `CHANGELOG.md:25-27`:
```markdown
## [3.25.4] — 2026-12-09 — Release-identity heal for the Phase 165 gap-closure close (v3.25.3→v3.25.4)

- Phase 165 gap closure landed (…) with only diagnostics/evidence bytes; no product change.
- v3.25.3 bumped `package.json` alone, breaking the REL-01 four-surface identity gate; healed via `npm version 3.25.4 --no-git-tag-version` (D-121-5 mechanics) + this entry (D-121-4).
```
Copy its two-sentence habit: **state what moved and nothing else** ("no product bytes changed").

**Link rule:** every relative link in the new section must resolve from the **repo root** (`test/release-identity.test.mjs:77-94` sweeps *all* sections). So `.planning/milestones/v3.27-CLOSURE-RECORD.md` is written as `.planning/milestones/v3.27-CLOSURE-RECORD.md`, never `milestones/…`.

---

### `package.json` + `package-lock.json` (config — version surfaces)

**Analog:** the gate that defines the contract, `test/release-identity.test.mjs:44-48`:
```js
  assert.equal(
    lock.packages[''].version,
    pkg.version,
    'package-lock.json packages[""].version must equal package.json version (REL-02, D-121-5): the lockfile split-brain class (3.6.0 vs 3.12.0) must never reappear — always bump via npm version',
  );
```

**Mechanic (do not hand-edit):**
```bash
npm version 3.26.2 --no-git-tag-version
```
Rationale is documented in the same file's header (`:4-16`) and in the heal entries `CHANGELOG.md:25-27` / `:45-46`: hand-editing one of the three fields is the exact v3.13 split-brain defect the gate exists for.

---

### `test/release-identity.test.mjs` (test — forced literal + reason string)

**Analog:** itself, `:33-38` (measured):
```js
test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(
    pkg.version,
    '3.26.1',
    'package.json version must be 3.26.1 (REL-01, D-121-5): every shipped milestone bumps the manifest in the same session (v3.13 shipped at 3.12.0 — healed in Phase 121; … v3.26.0 closes the v3.26 Fix the Candidates milestone — phases 168–170: …; v3.26.1 carries the post-release 170-REVIEW info fixes IN-01/IN-02 — HARD-01 pin comment-shape exclusion + coarse-count backstop)',
  );
```

**Pattern to copy:** two edits in one hunk — (a) the literal `'3.26.1'` → `'3.26.2'`; (b) the reason string's **leading literal** `must be 3.26.1` → `must be 3.26.2` **and** an appended clause describing what this bump carries. The reason string is an append-only release history: every past bump added `; vX.Y.Z carries …`. Keep that shape:

```
… ; v3.26.2 carries the Phase 171 carried-work discharge (todo 134 record, PROC-01 tagging scope, PROC-02 eslint attestation, PROC-03 wiki-debt adjudication, ADM-01 admission evidence walk) — zero product bytes
```

Note the string is one very long single-line literal (prettier leaves it); do not wrap it into concatenation or `format:check` and the file's style diverge. `node --test test/release-identity.test.mjs` must be green **in the same commit** as the bump.

---

### `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` (record — line 3)

**Analog:** itself, `:1-8` (measured):
```yaml
---
id: SEED-261119-f3w
status: implemented (v3.0 Phases 75-76, shipped 2026-11-19 — door matrix DP-1..DP-5, owner-validated design realized)
planted: 2026-11-19
planted_during: post-v2.7 (between milestones)
trigger_when: when the next milestone includes access control, invitations, or OIDC/SSO work
scope: small — one shared validator + 2 env vars + JIT hook + localized refusal keys
---
```

**Pattern:** sibling seeds use a status vocabulary of `implemented (…)` / `shipped (…)` / `dormant` (measured across `.planning/seeds/*.md`). D-18's target value, `status: implemented (verified v3.27)`, fits that vocabulary; the closure record is the verification pointer named in the record body, not inline. Edit **only line 3** — the `---` fence, key order and all other fields stay byte-identical.

---

### `.planning/todos/completed/2026-11-16-template-picker-tabs.md` (record — moved todo)

**Analog:** the one existing completed todo (measured `:1-8`):
```yaml
---
created: "2026-11-16T13:00:00Z"
status: completed
area: ui
severity: minor
resolves_phase: ""
source: session
title: "Template picker: separate Tasks / Project tabs in Settings"
---
```

**Pattern:** moving `.planning/todos/134-deferred-mail-reply-to.md` → `.planning/todos/completed/2026-12-10-deferred-mail-reply-to.md` (date-prefix rename, per the precedent's filename) carries **three frontmatter edits**: `status: completed` (new key), `resolves_phase: 171` → `resolves_phase: ""` (the field means *pending* resolution elsewhere — the precedent clears it), and `created:` retained as-is. Source file frontmatter for reference (`134-deferred-mail-reply-to.md:1-3`):
```yaml
---
resolves_phase: 171
---
```
This is RESEARCH Open Question 2's recommended disposition; it makes "carried work left the code path" auditable by `ls .planning/todos/`. It is `.planning`-only → exempt under the amended PROC-01 rule (first worked example of the exemption).

---

### `.planning/ROADMAP.md` / `.planning/REQUIREMENTS.md` / `.planning/STATE.md` (bookkeeping)

**Analog:** their own current format (all line numbers measured this session).

- `REQUIREMENTS.md` — requirement bullet `- [ ] **PROC-01**: …` at `:23-25` (ADM-01 at `:16`), plus the traceability row `| PROC-01 | 171 — Carried-Work Discharge & Annotate | Pending |` at `:53-58`. Discharge = flip `[ ]`→`[x]` and `Pending`→`Complete` in **both** places.
- `ROADMAP.md` — phase-list checkbox `- [ ] **Phase 171: …` at `:35`; detail block `### Phase 171:` at `:43` with success criteria `:49-53` and `**Plans**: TBD` at `:54` → replace with the shipped plan id(s).
- Convention to copy at milestone close (not this phase): completed milestones collapse into a `<details>` block with a `Full detail: [milestones/vX.Y-ROADMAP.md](…)` line — see `ROADMAP.md:10-28` (v3.24/v3.26 blocks). Phase 171 stops at the in-progress form (`ROADMAP.md:30-34`).
- `STATE.md:1-18` frontmatter (`progress.*`, `stopped_at`, `last_activity_desc`, `state_head`) is written by the GSD workflow itself — do not hand-invent values, and note that `state_head` intentionally trails HEAD by the `.planning`-only commits (research measured `fde98196` vs HEAD `5666506a`).

## Shared Patterns

### Dual pointer (file:line + commit SHA)
**Source convention:** `v3.22-MILESTONE-AUDIT.md:84`, `:153`; `159-LEDGER.md:5-7`; mandated by D-05.
**Apply to:** every verifiable claim in the closure record (all four sections).
```markdown
- **Milestone anchor (unchanged-baseline coordinate):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537`
- **Plan-entry SHA (comparison pin for this ingest):** `cefef62ca72080cecdffa3d93d939083f916bf12`
```
Re-grep every line number at write time (`grep -n`), paste `git rev-parse HEAD` as the SHA. The record must also state *why* the SHA is load-bearing — the analog's own phrasing is the model: `live-verified at main = v3.22 peeled = feefd23b…`.

### Terminal-record verdict vocabulary
**Source:** `v3.22-MILESTONE-AUDIT.md:69-76` (`satisfied`), `159-LEDGER.md:12-16` (`fixed` / `keep-open` / `not applicable`, plus "NOT fixed, zero proof credit").
**Apply to:** all four closure-record sections. Use bolded controlled terms and, for every item that is *not* discharged, say so explicitly with the reason ("live — do not delete", "deliberately out of scope"). The documented failure mode is a row that says "handled" without saying what was checked → success criterion 3's "no item silently dropped".

### Three-pointer "accepted → repaired → current" trace (PROC-02 only)
**Source of shape:** `v3.22-MILESTONE-AUDIT.md:74` (a verdict cell carrying its own caveat) + D-08.
**Apply to:** each of the four v3.18 accepted errors. One row, three columns of pointers:
```markdown
| Accepted (v3.18 record) | Repair commit | Current state (measured today) |
|---|---|---|
| `oidc.js:175`, `:177` | `36afd1a6` (2026-12-03, bump 3.18.2) | `oidc.js:178`, `:181` — `{ cause: err }` present |
| `test/oidc-docs.test.mjs:219`, `:225` | `36afd1a6` | `test/oidc-docs.test.mjs:233`, `:239` — `{2}` quantifiers present |
```
Plus one honest sentence that the roadmap's "v3.24" label conflates `36afd1a6` with the later 118→0 `diagnostics/*.mjs` sweep — same disposition style as `v3.22-MILESTONE-AUDIT.md:39` (`WARNING-1: … never annotated in REQUIREMENTS.md — annotate the WUX-02 row as was done for …`).

### Release-identity four-surface bump
**Source:** `test/release-identity.test.mjs:33-55` (the contract), `CHANGELOG.md:25-27` + `:45-46` (the precedent prose).
**Apply to:** `package.json`, `package-lock.json` (root + `packages[""]`), `CHANGELOG.md` first heading, and the test literal — all in **one commit**, before the tag.
```bash
npm version 3.26.2 --no-git-tag-version   # writes package.json + BOTH lockfile fields (lockfile is prettier-ignored)
# edit test/release-identity.test.mjs:36-37 (literal + reason string)
# prepend CHANGELOG.md "## [3.26.2] — 2026-12-10 — …" as the FIRST `## [` heading
npx prettier --check package.json CHANGELOG.md test/release-identity.test.mjs
node --test test/release-identity.test.mjs
```

### Format gate (measured scope — most of this phase's files are prettier-ignored)
**Source:** `package.json:26` (`format:check` = `prettier --check .`) + `.prettierignore` (measured this session).
**Measured scope — this corrects an assumption in 171-RESEARCH.md Pitfall 5/Assumption A3:**

| Path family | prettier-checked? | Consequence |
|---|---|---|
| `.planning/**` (closure record, seed, todo) | **no** (`.prettierignore` line `.planning`) | no CI format risk; style is a readability choice |
| `docs/**` (both wiki pages, `docs/DEPLOY.md`) | **no** (`.prettierignore` line `docs`) | a direct `npx prettier --check docs/wiki/…` prints "All matched files use Prettier code style!" **because the file is ignored** — that run is vacuous, not a green light |
| `package-lock.json` | **no** | — |
| `AGENTS.md`, `CHANGELOG.md`, `package.json`, `test/release-identity.test.mjs` | **yes** (verified: `npx prettier --check` on all four → exit 0) | these four must stay clean |

So: run `npx prettier --check AGENTS.md CHANGELOG.md package.json test/release-identity.test.mjs` (the four checked surfaces) and treat wiki/`.planning` edits as **style-consistency** work — match the surrounding page style, but no gate will fail either way. Never run `npm run format` (write mode): `src/` is *not* ignored and would be reflowed, breaking success criterion 5.

### Zero-byte zone gate
**Source:** ROADMAP success criterion 5; `test/i18n-shell.test.mjs:355-357` (pins 634/96/64), `test/i18n-toast.test.mjs:303-311` (pins + verb triple).
**Apply to:** the final task of the plan.
```bash
git diff --stat <baseline>..HEAD -- server.js src export mcp.js   # must be empty
node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs      # pins unchanged
```
Any non-empty result means an edit strayed into the product zone — revert it, do not "keep it since it's small".

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| git tag `v3.26.2` + push (not a file) | release action | one-shot state mutation | No in-repo analog can be *copied*; the mechanic is prescribed by `AGENTS.md:27-32` (rule 3) and confirmed via `gh run list` (rule 5). Treat `AGENTS.md:27-39` as the pattern source, not a prior tag. |
| `.planning/milestones/v3.27-CLOSURE-RECORD.md` (filename class only) | record | batch adjudication | No `*-CLOSURE-RECORD.md` exists yet (verified). Content shape is covered by the three analogs above; only the name is new (D-04 mandates it). |

## Metadata

**Analog search scope:** repo root (`AGENTS.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`), `test/`, `docs/` + `docs/wiki/{en,fr}/`, `.planning/milestones/` (v3.0…v3.26 roots and phase dirs), `.planning/seeds/`, `.planning/todos/`, `.planning/{ROADMAP,REQUIREMENTS,STATE}.md`.
**Files scanned:** ~25 (full reads: 5; targeted `sed`/`grep -n` reads: ~20; line numbers re-measured this session, not copied from CONTEXT/RESEARCH).
**Pattern extraction date:** 2026-12-10
**Tracked-source check:** `git ls-files -- <path>` returned 1 line for all 17 analog paths named in this document — none is a gitignored mirror.