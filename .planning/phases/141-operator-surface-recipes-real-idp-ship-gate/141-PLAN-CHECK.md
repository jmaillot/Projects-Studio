# Phase 141 — Plan Check (pre-execution, goal-backward)

**Phase:** 141 — Operator Surface, Recipes & Real-IDP Ship Gate
**Plans checked:** 2 (141-01, 141-02) — revision `30e4c041` (revision round 1)
**Verdict:** **PLAN VERIFIED — 0 blockers, 2 warnings, 4 advisories.** Safe to execute; the two warnings are hardening/scope advisories, not execution gates.
**Checked:** 2026-12-02 (static plan analysis + read-only measurement of the live repo)
**Not edited:** the two PLAN.md files (per instruction).

> Goal-backward method: start from ROADMAP Phase 141 SC 1–4, trace each to a task, then verify the task's `<verify>` actually goes green when its `<action>` is executed. A gate that cannot pass is a blocker even if the prose intent is right. Round 1 found 3 blockers / 4 warnings; this file records the Round 2 re-verification of the revision.

---

## 1. Requirement → task → evidence matrix

ROADMAP `**Requirements:** DOCS-01, DOCS-02, DOCS-03, DOCS-04, COMPAT-04, VERIFY-02` (ROADMAP:64). All six appear in a plan's `requirements:` frontmatter (141-01: DOCS-01..04 + COMPAT-04; 141-02: VERIFY-02). Every requirement has at least one task. Coverage is **complete**.

| SC / Req | Delivering task(s) | Planned evidence (verify path) | Status |
|---|---|---|---|
| **SC-1 / DOCS-01** — `.env.example` dual selector + 5 issuer examples | 141-01 T2 (`.env.example`, A2 rewrite) | `node --test test/oidc-docs.test.mjs`; `grep '^OIDC_ISSUER_URL=$'`=1; TRUST-adjacency node check | **PASS** — `base set` at `.env.example:160-161` is rewritten by 2.2; gate is non-vacuous |
| **SC-2 / DOCS-02** — DEPLOY retitle, `#### Microsoft Entra`, `#### Generic OIDC providers`, AADSTS Entra-only, groups UNMAPPED, selector-aware matrix | 141-01 T3 (+T4, T5, T6) | `oidc-docs` green; heading `grep` counts; `A partial base set` absent; selector-aware matrix pins | **PASS with warning** — action 3.5 rewrites the two false rows + pins new cells (W1); no zero-count on the *old* cells (residual warning) |
| **SC-2 / DOCS-03** — four recipes (Google/Okta/Keycloak/Authentik) + Auth0 row + trailing-slash note | 141-01 T4 | heading `grep`=1 each; Authentik ordering node check; census 11 | **PASS** — recipe facts match RESEARCH §2/§3; Authentik `gr8r email (verified)` literal shared by action 4.4 and pin 4.6(d) |
| **SC-2 / DOCS-03 + DOCS-04** — wiki EN/FR 1:1, `OIDC_ISSUER_URL`, dual selector, census 11, FENCE intact | 141-01 T5 | WIKI-03 pattern run; `wiki-phase-gate`; per-file greps; EN/FR heading-parity node check | **PASS** — B1/B2 fixed; every zero-count string sits in a region the action rewrites (measured line-by-line) |
| **SC-3 / DOCS-04 + COMPAT-04** — `oidc-docs` asserts new sections, 12 Entra pins keep passing, limits table pinned | 141-01 T2, T3, T4 | `node --test test/oidc-docs.test.mjs` (14 baseline tests, only A1/A2 rewritten) | **PASS** — exactly two stale tests exist (A1 `:106`, A2 `:217`); 14−2 = the twelve Entra pins |
| **SC-4 / VERIFY-02** — live Authentik + Google smoke is the ship gate | 141-02 T1, T2, T3 | `141-SMOKE.md` completeness + two `VERIFY-02:` verdicts; never a unit test | **PASS** — B3 fixed (filtered `docs/` gate); both provider blocks required |
| **D-141-14 / owner ruling 5** (not a ROADMAP req ID) — slash-strip only the discovery URL | 141-01 T1 | grep counts + trailing-slash vector + negative sibling | **PASS** — only code change; exact fix, red-first holds |

**Context compliance (D-141-1 … D-141-14):** all fourteen decisions have an implementing task. Deferred Ideas (CONTEXT:122-131 — groups mapping, wiki screenshots, full Auth0 recipe, cert-gap fixes, `prompt=select_account` scoping, live cert-mode, Playwright fence) are excluded or documented-only. No task implements a deferred idea. **No contradiction with a locked decision.**

---

## 2. What was verified as correct (carried from Round 1)

- **D-141-14 fix is exactly right.** `ensureDisco` is `oidc.js:552-564`; the join is `:554`, the exact compare `:555`, the id\_token `iss` compare `:464`. The plan's `const discoBase = config.issuer.replace(/\/$/, '')` + `${discoBase}/.well-known/...` leaves `config.issuer`, `doc.issuer !== config.issuer`, and `claims.iss !== issuer` untouched. `validateIssuerUrl` (`:221-243`) guarantees at most one trailing slash, so one `replace` is sufficient and Entra (no slash) is a no-op.
- **Red-first holds.** The positive assertion `calls[0].url === 'http://127.0.0.1:9/application/o/slug/.well-known/openid-configuration'` fails on today's code (`...slug//.well-known...`). The stub supplies `jwks_uri`, `token_endpoint`, `authorization_endpoint`; `buildAuthUrl` triggers `ensureDisco` for generic. The negative sibling (configured keeps slash, discovery drops it) throws `/oidc discovery issuer mismatch/` and catches the two wrong fixes.
- **Only two stale assertions exist.** `test/oidc-docs.test.mjs` has 14 `test(` blocks; the only two referencing the base-set wording are A1 (`:106-118`) and A2 (`:217-231`). The other 12 (including the wrap-sensitive regexes) are Entra-behaviour pins the plan marks byte-preserving.
- **Census is genuinely 10 today**; adding `OIDC_ISSUER_URL` → 11. Both the Task 4 and Task 5 node gates derive the set from `docs/DEPLOY.md` then assert `=== 11` (derived + literal agree).
- **Recipe facts match RESEARCH §2/§3** — Google `https://accounts.google.com` + Web client + `secret`; Okta `https://<org>.okta.com` (+custom AS) + `secret`; Keycloak `https://<host>/realms/<realm>`; Authentik per-provider `…/application/o/<slug>/` (global mode incompatible) + ≥2025.10 `email_verified=false` + property-mapping-before-run; Auth0 `https://<tenant>.auth0.com/` + `secret`. No invented/contradicted provider claim found.
- **Dependency graph valid.** 141-02 `depends_on: [141-01]`, wave 2; 141-01 wave 1 `[]`. No cycle, no forward ref. `files_modified` disjoint across plans.
- **Atomicity/commit order.** 141-01 T1 is the only code commit (`oidc.js` + config test); T2–T6 are docs/doc-contract commits. The WIKI-03 red window (between DEPLOY gaining `OIDC_ISSUER_URL` in T3 and the wiki edit in T5) is explicitly acknowledged in T3's `<fails_when>`; T2–T4 gate only `test/oidc-docs.test.mjs`. Order is safe and the wave-1 plan is self-contained.
- **141-02 is the only non-autonomous step** (`autonomous: false`), it never claims VERIFY-02 from tests, classifies failures (a)/(b)/(c) per D-141-13, freezes `oidc.js`/`server.js`, and the checkpoint is executable as written.
- **8f:** every `<automated>` block has a `<fails_when>` naming an observable signal; the `!url.includes('//')` trap is explicitly forbidden and replaced with exact-URL/pathname assertions.
- **Architectural tier (7c) PASS:** the only runtime change (discovery join) stays in the server OIDC module (`oidc.js`), matching the Responsibility Map; docs stay docs.

---

## 3. Round 2 — revision audit (B1–B3, W1–W4)

All `bash -n` checks pass on the 6 automated blocks in 141-01 and the 4 automated/sh blocks in 141-02 (rc=0 each). Both frontmatters parse as YAML.

| ID | Round-1 finding | Round-2 evidence | Result |
|---|---|---|---|
| **B1** | Multi-file `grep -c` in a `<verify>` can never equal `"0"` | Programmatic scan of every `grep -c` in both plans: **every target is a single file** (`oidc.js`, `.env.example`, `docs/DEPLOY.md`, each wiki page, each quickstart, `README.md`, `"$F"`). The round-1 multi-file quickstart grep is gone; the split into T5 (wiki) + T6 (quickstart/README) replaced it with per-file chains (141-01:399 and :439). | **VERIFIED — FIXED** |
| **B2** | Gates demanded removal of strings the action never edited | Line-by-line: every zero-count literal now lives in a region the action rewrites. EN `base set` at 22 (5.3), 56/58 (5.2), **272** (5.6 step 6); FR `ensemble de base` at 23 (5.3), 60/62/63 (5.2), **289** (5.6 step 6). `tenant account` EN 153 (5.5) + **271** (5.6 step 5), FR 160 (5.5) + 288 (5.6 step 5). `In the Azure portal…` EN 256 / FR 270 (5.6 step 2). `fill OIDC_TENANT_ID and` EN 251 / FR 265 (5.6 step 1). README `Microsoft Entra SSO` at **27** (6.3) and **151** (6.4). Each zero-string is non-zero today; each action rewrites it; positive literals equal the exact prescribed text. | **VERIFIED — FIXED** |
| **B3** | `git status --porcelain docs/` gate false at baseline | Measured: `git status --porcelain docs/` = `?? docs/draft-sso-generic-idp.md` only. Both 141-02 gates now use `git status --porcelain docs/ \| grep -v '^?? docs/draft-sso-generic-idp\.md$' \| wc -l` = 0 (verified: filtered count is 0 today). Any *new* path still trips it. | **VERIFIED — FIXED** |
| **W1** | Matrix rows still assert the superseded "tenant required / all modes" rule | Core fixed: action 3.5 (DEPLOY) and 5.1 (both wikis) rewrite the `OIDC_TENANT_ID` row to `Entra selector`/`— (one selector required)`, insert `OIDC_ISSUER_URL` = `generic selector`, and change `OIDC_TRUST_TENANT_EMAIL` to `Entra only`. Pins exist at 3.9 (DEPLOY `assert.match`) and in the T5 verify (`grep -c '… Entra selector …'` = 1 per file). **Residual gap:** no gate counts the *old* cells (`\| OIDC_TENANT_ID \| all \|`, `\| OIDC_TRUST_TENANT_EMAIL \| all \|`) at 0 — a coexisting old row would pass every gate. See residual warning R1. | **PARTIAL — residual WARNING (R1)** |
| **W2** | FR quickstart neutrality never asserted | Fixed: T6 verify gates `authentification unique optionnelle avec Microsoft` = 0, `authentification unique optionnelle` = 1, `tout fournisseur OIDC standard` = 1 (measured today: the stale phrase is the only occurrence, exactly 1). | **VERIFIED — FIXED** |
| **W3** | 5 tasks / 10 files / 150 k uncalibrated estimate | Split into 6 tasks (T5 wiki / T6 quickstart+README) with an explicit shape note (141-01:67-69) and per-task file-scoped gates. Task count rose 5→6 but each task is smaller and independently re-runnable. Estimate stays 150 k / 10 files → still over the 100 k smart-zone (ADR-2629: **warning, never a blocker**). See residual warning R2. | **ADDRESSED — residual WARNING (R2)** |
| **W4** | Full-suite gate's "only WIKI-01 red" not deterministic | Fixed: 141-01 V8 and 141-02 block B pin `--test-concurrency=1`; the abort rule (`if ! flock … node --test …; then if grep -E '^test at ' "$S" \| grep -qv 'test/wiki-validation-134.test.mjs'; then … exit 1`) fails only on a non-WIKI failing file. Verified `node --test` emits `test at <file>:<line>` for load failures too, so the filter is functional. Residual edge: a nonzero exit with *zero* `test at` lines falls through to the "accepted" branch (see advisory A2). | **VERIFIED — FIXED (advisory A2)** |

**Extra-hardening non-vacuity (all confirmed):**
- `idp=generic` = 0 in the T1 skeleton is intentional and non-vacuous: action 1.5/1.6 forbids the literal (uses `<idp>`), and T3 requires `>= 2` observed values — so a pre-written literal would be caught at T1 and the T3 count cannot self-satisfy.
- `[[FILL:` `>= 20` (T1) then `= 0` (T3) is non-vacuous: the artifact must carry placeholders before the run and none after.
- Authentik `gr8r email (verified)` is the same literal in action 4.4 and pin 4.6(d) (no "or the chosen name" looseness).
- README parenthesis: today `:27` has one `(` and closes on `:28`; edit 6.3 adds no parenthesis and preserves balance (no machine gate; advisory A1).

**Regression checks (none weakened):**
- `files_modified` (10) equals the union of task `<files>`; the 6-task split did not add or drop a file.
- Wave map / `depends_on` unchanged and acyclic (141-01 wave 1 `[]`, 141-02 wave 2 `[141-01]`).
- Requirement coverage complete: DOCS-01 (T2), DOCS-02 (T3–T6), DOCS-03 (T4–T6), DOCS-04 (T1–T4), COMPAT-04 (T3–T4), VERIFY-02 (141-02).
- 141-01 is self-contained: WIKI-03 is red between T3 and T5 **by design**, documented in T3 `<fails_when>`; T2–T4 gate only `test/oidc-docs.test.mjs`; T5 restores it.
- D-141-14 remains the only code change; VERIFY-02 still requires both provider blocks; only the two stale activation pins (A1, A2) are rewritten among the 14 doc-tests; no `REQUIREMENTS.md`/`ROADMAP.md` rewrite (gate present in 141-02 and `git status` confirms 0).

---

## 4. Residual warnings (non-blocking)

### R1 — [141-01 / verification_derivation] The old matrix cells are not counted at 0

- **Plan/Task:** 141-01 Task 3.5 / 3.9 (DEPLOY) and Task 5.1 (both wikis).
- **Required property:** *The shipped matrix cannot contain both the superseded row and the corrected row.*
- **Evidence:** today `docs/DEPLOY.md:425`, `wiki/en:115`, `wiki/fr:122` carry `| \`OIDC_TENANT_ID\` | all | — (required) | …`; `DEPLOY:432`, `wiki/en`/`wiki/fr` carry `| \`OIDC_TRUST_TENANT_EMAIL\` | all | …`. The action rewrites them, and the new-cell greps force `Entra selector` / `generic selector` / `Entra only` to exist — but no gate matches the old `| all |` cells, so an executor that *adds* a corrected row while leaving the old one would still pass every gate. No `— (required)` / `| all |` literal appears anywhere in either plan.
- **Mitigation already in the plan:** the action says "Rewrite the two now-false rows" and the new-cell pins cannot be satisfied without the corrected rows, so the plain "leave old, add nothing" path is impossible.
- **Example fix (non-binding):** add `grep -c '| \`OIDC_TENANT_ID\` | all | — (required)'` = 0 and `grep -c '| \`OIDC_TRUST_TENANT_EMAIL\` | all |'` = 0 per file.

### R2 — [141-01 / scope_sanity] 6 tasks / 10 files / 150 k smart-zone estimate

- **Plan/Task:** whole plan (`estimate: {tokens: 150000, raw_tokens: 75000, tasks: 6, confidence: low}`).
- **Required property:** *A plan fits the per-plan context budget so execution quality does not degrade.*
- **Evidence:** `estimate-check --calibrated` on 150000 → `over_budget: true`, ratio 1.5, recommendation "split into about 2 slices"; 6 tasks is above the 2–3 target and 10 files is at the 10-file warning line. The single-chain justification (T2/T3/T4 share `test/oidc-docs.test.mjs`; T3/T4 share DEPLOY) is coherent and the phase already has two plans, so this is an advisory per ADR-2629 Decision 5 (over-budget is a warning, never a blocker).
- **Example fix (non-binding):** run 141-01 as one dedicated execution context (the plan already says this) or split T1–T2 / T3–T6 with a checkpoint.

---

## 5. Advisories (info — no revision required)

1. **[141-01 / verification] README parenthesis balance has no machine gate.** Edit 6.3 states the parenthesis still closes once; today `README.md:27` has one `(` closed on `:28` and the edit adds none, so balance holds — but the verify only greps `Microsoft Entra SSO` = 0 / `any standard OIDC provider` = 2. Optional: assert `(`/`)` counts on the line pair.
2. **[141-02 / verification] Full-suite abort rule's zero-`test at` edge.** If `node --test` exits nonzero without emitting any `^test at ` line (e.g. an argument error), `grep -v` returns 1 and the script echoes "only accepted WIKI-01 red: 0 occurrence(s)" and exits 0. `node --test` does emit `test at` for load/assert failures (verified), so this is defensive-only; optional `test "$(grep -c '^test at ' "$S")" -ge 1` in the failure branch.
3. **[141-01 / task_completeness] The recipe pin checks 4 of the 6 bold leads.** Action 4 says six leads (`Client`, `Redirect URI`, `Issuer`, `Mode`, `email_verified`, `Run it`) but 4.6(b) only asserts `Client`, `Redirect URI`, `Issuer`, `Run it`. Optional: add `Mode` and `email_verified` to the section slice check.
4. **[141-01 / verification] The census gate asserts a literal `11` after deriving the set from DEPLOY.** Legitimate (derived + literal agree), but still a fixed expectation any future `OIDC_*` addition must update.

---

## 6. Structured issues

```yaml
issues:
  - plan: "141-01"
    dimension: "verification_derivation"
    severity: "warning"
    required_property: "The shipped matrix cannot contain both the superseded row and the corrected row."
    description: "Action 3.5/5.1 rewrites the OIDC_TENANT_ID (`all | — (required)`) and OIDC_TRUST_TENANT_EMAIL (`all`) rows and pins the new `Entra selector`/`generic selector`/`Entra only` cells, but no gate counts the OLD `| all |` cells at 0. Stale rows at DEPLOY:425/432, wiki/en:115/122, wiki/fr:122/129 could coexist with new rows and all gates still pass."
    task: 3
    fix_hint: "Add zero-count greps for the old `| OIDC_TENANT_ID | all | — (required) |` and `| OIDC_TRUST_TENANT_EMAIL | all |` cells per file."
  - plan: "141-01"
    dimension: "scope_sanity"
    severity: "warning"
    required_property: "The plan fits the per-plan context budget."
    description: "6 tasks / 10 files / estimate 150k tokens (raw 75k, confidence low); estimate-check --calibrated reports over_budget=true (1.5x) recommending a split into ~2 slices. Per ADR-2629 this is a warning, never a blocker."
    task: null
    fix_hint: "Run as one dedicated execution context (already stated) or split T1-T2 / T3-T6 with a checkpoint."
  - plan: "141-01"
    dimension: "verification_derivation"
    severity: "info"
    required_property: "A balance-sensitive edit has a machine check."
    description: "README paren balance is prose-only; edit 6.3 preserves it (one `(` on :27 closed on :28) but the verify does not assert paren counts."
    task: 6
    fix_hint: "Optional: assert equal `(`/`)` counts on the edited line pair."
  - plan: "141-02"
    dimension: "verification_derivation"
    severity: "info"
    required_property: "A nonzero suite exit always routes through the regression check."
    description: "If node --test exits nonzero with zero `^test at ` lines, the abort script falls through to the accepted-WIKI-01 branch and exits 0. Node emits `test at` for real failures (verified), so this is defensive-only."
    task: 3
    fix_hint: "Optional: `test \"$(grep -c '^test at ' \"$S\")\" -ge 1` before accepting."
  - plan: "141-01"
    dimension: "task_completeness"
    severity: "info"
    required_property: "Every declared recipe lead is pinned."
    description: "Action 4 declares six bold leads but 4.6(b) pins only four (Client, Redirect URI, Issuer, Run it); Mode and email_verified are unpinned."
    task: 4
    fix_hint: "Optional: add Mode and email_verified to the section-slice assertions."
```

---

## 7. Per-plan verdict

| Plan | Wave | Tasks | Verdict | Reason |
|---|---|---|---|---|
| **141-01** | 1 | 6 | **PASS** — 0 blockers, 2 warnings, 4 info | B1/B2 fixed; W2/W4 fixed; W1 core fixed with a residual hardening warning (R1); scope advisory (R2). No gate is unsatisfiable. |
| **141-02** | 2 | 3 | **PASS** — 0 blockers | B3 fixed (filtered `docs/` gate); both provider blocks and two verdicts required; serial full-suite gate + abort rule. |

**Overall: PLAN VERIFIED.** Round-1 blockers B1, B2, B3 are fixed and verified against the live repo. W1/W3 are reduced to non-blocking advisories. The phase's design (D-141-14 fix, recipe facts, doc-contract strategy, smoke gate) is complete and executable. `## PLAN VERIFIED` — proceed to `/gsd-execute-phase 141`.
---

## 8. Orchestrator review addendum (post-check, 2026-12-02)

Three defects the checker's dimensions did not cover were found by reading the target files and the renderer, and are fixed in `141-01-PLAN.md` / `141-CONTEXT.md` / `141-DISCUSSION-LOG.md`. None changes scope, the single code change, or the smoke gate.

| # | Defect | Evidence | Fix |
|---|--------|----------|-----|
| O1 | The activation rewrite dropped `OIDC_CLIENT_ID` from the activation set. `readConfig` returns `null` (SSO off, silent) when `clientId` is missing even with a selector set — so the new sentence was as false as the one it replaced, in a new way. | `oidc.js:283-286` (`if (!clientId || (!tenantId && !issuerRaw)) return null;` runs **before** the ambiguity throw) | Task 2.4 adds `# OIDC_CLIENT_ID is required in every mode — a selector without it leaves SSO off.` beside the selector pair + an A2 pin; Task 3.3 adds the same sentence and an A1 pin; Task 5.2 carries it in EN/FR. Verified by simulation: A2's regex still matches the unchanged wrap, and all five A1 regexes match the prescribed prose. |
| O2 | Nothing told a Google/Authentik operator that the sign-in button is labelled *Continue with Microsoft*. | `src/locales/en.json:981` (`page.auth.continueMicrosoft`), `fr.json:981` (`Continuer avec Microsoft`) — the label is provider-agnostic at runtime | Task 3.7 adds a **UI label** note in the generic subsection + a slice pin in 3.8; Task 5.4 carries the clause (localised) in both wiki languages. |
| O3 | D-141-6 prescribed wiki "links to DEPLOY.md", but the renderer dead-texts every href that is not `http(s)://`, `/`, `#` or `mailto:`, `../../DEPLOY.md` escapes the served `/wiki/` tree, and the same file's D-01 forbids invented GitHub URLs. The prescribed link would ship as non-clickable text while the acceptance claimed a link. | `src/core/wiki-md.js:116-126`; `server.js:13979-13986` (`WIKI_DOCS_DIR` is the only served tree) | Task 5.4 and its acceptance criteria now specify inline-code pointers (`docs/DEPLOY.md` → section → `#####` heading), recorded as an execution-time amendment in `141-CONTEXT.md` D-141-6 and the discussion log. Intent (summary points at the canonical recipes, no duplication, no new page) is unchanged. |

Also folded in: Task 4.6(b) now pins all six recipe leads (closes info finding I-3); Task 3's structural test pins the UI-label note and the client-ID sentence. W1's residual is closed too: Task 3 and Task 5 now count the old `| all |` matrix rows at exactly 0 (DEPLOY + both wiki languages), so a leave-old-and-add-new rewrite fails instead of passing on the new-cell pins alone.

Post-edit structural check: `141-01` YAML frontmatter loads, 6 tasks, all scanned tags balanced; `141-02` loads, 3 tasks, tags balanced. Decision coverage re-run after the edits: **14/14**. Verify-command gate: 8 commands, 0 blockers.
