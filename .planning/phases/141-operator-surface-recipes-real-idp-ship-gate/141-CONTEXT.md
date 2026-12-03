# Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Make generic OIDC usable by a self-hoster and prove it against real IdPs. Concretely: `.env.example` becomes the dual-selector surface; `docs/DEPLOY.md` §5 (the SSO subsection, currently `:339–:601`) is renamed "Optional: single sign-on (OIDC)", keeps the Entra content as a subsection, scopes the AADSTS table to Entra, and gains a "Generic OIDC providers" subsection with four operator recipes (Google, Okta, Keycloak, Authentik) plus an Auth0 table row; the wiki SSO page carries a generic summary that points at DEPLOY.md as canonical (EN/FR paired); `test/oidc-docs.test.mjs` and the wiki gates pin all of it; and a live smoke test against **Authentik + Google** is executed and recorded in `141-SMOKE.md` as the ship gate.

**One runtime change, owner-approved at research (D-141-14 / owner ruling 5).** Everything else in `oidc.js`, `server.js` and the mock is frozen; this is otherwise the phase that documents and validates what 138/139/140 shipped. A smoke finding that would require any *other* code change stops the phase and escalates to the owner (D-141-13); it is never fixed opportunistically inside a docs plan.

**No new capabilities.** No generic `groups`-claim mapping (v3.19), no cert-mode gap fixes (kid selection / 300s cap / PS256 / Google `private_key_jwt` stay documented-only, COMPAT-04), no issuer normalization, no `prompt=select_account` change, no new wiki pages, no dynamic client registration.

Requirements: DOCS-01, DOCS-02, DOCS-03, DOCS-04, COMPAT-04, VERIFY-02 (amended — see D-141-1).
</domain>

<decisions>
## Implementation Decisions

### Real-IdP ship gate (VERIFY-02, amended)
- **D-141-1 (owner ruling 4):** VERIFY-02's provider list is amended from "Google + Keycloak" to **Authentik + Google**, because Authentik is the only IdP the owner operates and Google is the only second provider that can be stood up without new infrastructure. Both are **required**; neither can be silently downgraded to a unit test. The amendment lands in `REQUIREMENTS.md` (VERIFY-02 text + owner-rulings list) and `ROADMAP.md` (Phase 141 success criterion 4) as part of this phase, with the same "owner ruling" framing as rulings 1–3. — **Reversibility:** reversible, text-only.
- **D-141-2:** **The owner executes the live sign-ins; the agent writes the checklist and the report.** The plan therefore ships a self-contained, redaction-safe checklist (exact commands, exact fields to capture, "never paste a secret" rule) and `141-SMOKE.md` is filled from the owner's observations. The agent does not drive a browser for this and does not receive credentials. A checklist that cannot be executed without further explanation is a defect.
- **D-141-3:** The evidence artifact is a dedicated `141-SMOKE.md` in the phase directory; `141-VERIFICATION.md` links it and does not duplicate it. Required evidence per provider: environment (provider, issuer URL, app base URL, mode, non-secret `OIDC_*` set), boot log line `oidc: mode=<mode> idp=generic`, discovery-issuer byte-compare (configured `OIDC_ISSUER_URL` === discovery `issuer` === id_token `iss`, byte-for-byte including any trailing slash), a decoded id_token payload with `sub`/`email` redacted, the linking or JIT outcome, and `email_verified` behavior (present-true path; absent-claim path only if the IdP exposes it without reconfiguration). Cert mode is **not** live-tested (Entra-validated-only, COMPAT-04).
- **D-141-4:** Authentik runs at a **loopback `http://127.0.0.1:<port>` issuer with a path** (`/application/o/<slug>/`). This is accepted by the shipped `validateIssuerUrl` (`oidc.js:221`): loopback relaxes the scheme rule only, and paths are allowed for every issuer. The REQUIREMENTS owner-ruling parenthetical "(still no path/query)" is inaccurate against shipped behavior and is corrected in the same amendment as D-141-1 — **no code change**, the shipped validator stays as verified in 139.
- **D-141-5:** Google is a **Web application OAuth client in `secret` mode** (Google's token endpoint requires a client secret for that client type), issuer `https://accounts.google.com`, redirect `http://localhost:<port>/api/auth/oidc/callback` (Google allows loopback HTTP redirects for Web clients). The client secret lives only on the throwaway test instance and is never recorded in any artifact.

### Operator surface and recipes (DOCS-01/02/03)
- **D-141-6:** **Recipes are canonical in `docs/DEPLOY.md`; the wiki carries a summary and links.** The DEPLOY.md structure inside §5 becomes: `#### Microsoft Entra` (existing content moved down intact, including the group-mapping subsection) and `#### Generic OIDC providers` containing the behavior differences (claim-literal `email_verified` → "fix it at the IdP"; `OIDC_TRUST_TENANT_EMAIL` has no effect; AADSTS table is Entra-only) followed by one `##### <Provider>` recipe each for Google, Okta, Keycloak, Authentik, with Auth0 as a table row + trailing-slash note. The wiki page keeps its existing sections, gains a "Generic OIDC providers" section that states the rules and links each provider to DEPLOY.md, and remains EN/FR 1:1. No new wiki pages, so `134-OUTLINE.md` is untouched. **Execution-time amendment (2026-12-02, plan review):** "links" is realized as inline-code pointers (`docs/DEPLOY.md` → `Generic OIDC providers` → `##### <Provider>`), not markdown links, because the shipped wiki renderer turns any href outside `http(s)://` / `/` / `#` / `mailto:` into dead text (`src/core/wiki-md.js:116-126`), `../../DEPLOY.md` escapes the served `/wiki/` tree, and the renderer's D-01 forbids inventing GitHub URLs. Intent unchanged: the summary names the canonical location; no recipe is duplicated and no page is added.
- **D-141-7:** The stale activation sentence is rewritten, not preserved. DEPLOY.md `:370` and `.env.example` `:160` still say SSO requires the base set (`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) — factually superseded by Phase 139's selector. Both become the dual-selector rule ("exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL`; both set → boot refusal; neither → SSO off"). The two doc-contract assertions that pin the old wording (`test/oidc-docs.test.mjs` activation test + `.env.example` block test) are **updated to the new sentence in the same commit** — DOCS-04's "existing Entra assertions keep passing" applies to the Entra *behavior* assertions, which stay verbatim; this one is a factual correction, not a weakening.
- **D-141-8:** Companion accuracy fixes inside the same surface: `docs/wiki/{en,fr}/deploy-quickstart.md` "optional single sign-on with Microsoft Entra" becomes provider-neutral (EN `:131`; FR equivalent), and README's "Microsoft Entra SSO" mention (`README.md:27`) becomes "Microsoft Entra or any standard OIDC provider". Both are one-line edits with no test pin; they exist so the docs do not contradict the new section title.
- **D-141-9:** COMPAT-04's generic cert-mode limits get one consolidated operator-facing table in DEPLOY.md's generic subsection (kid selection is Entra-only / assertion lifetime may exceed IdPs' 300s cap / PS256 is the only alg / Google `private_key_jwt` unsupported), mirrored as prose in the wiki summary, and pinned by `oidc-docs`. The `prompt=select_account` hardcode is documented there as a known generic quirk (harmless on Google/Authentik; kept to preserve Entra byte-identity).

### Doc-contract and gate mechanics (DOCS-04)
- **D-141-10:** All new assertions go into `test/oidc-docs.test.mjs` (DOCS-04). Adding `OIDC_ISSUER_URL` to DEPLOY.md automatically raises the `WIKI-03` census (`test/wiki-validation-134.test.mjs:212`: every `OIDC_*` in DEPLOY must appear in both wiki pages, and no invented names) from 10 to 11 — both wiki languages must name it, and the recipes must not mention any `OIDC_*` variable that DEPLOY.md does not define. Do not add `no-regex-spaces` violations (pre-existing at `:203/:209`); do not touch those lines.
- **D-141-11:** The `WIKI-15` FENCE assertions on the SSO pages are load-bearing and must survive the restructure: the EN sentence "mode disclosure lives in the documentation and the boot log only … never in the UI" and the FR counterpart stay verbatim in both pages, and no page may claim the mode is visible in the UI.
- **D-141-12:** Commits are per-task and reviewable, except the smoke artifact which lands once both provider runs are recorded. Planning docs, `141-SMOKE.md` and the REQUIREMENTS/ROADMAP amendment are separate docs commits. The only code commit is the D-141-14 discovery-join fix plus its regression vector (`oidc.js` + `test/oidc-config.test.mjs`), kept standalone so the docs commits stay docs-only.

### Smoke-finding policy
- **D-141-13:** The plan executes the docs work first and the live smoke last. If a run fails, the cause is classified before anything else: (a) operator setup error → fix the checklist/recipe wording, re-run; (b) missing claim mapping at the IdP → fix the recipe (that is the documented remedy) and re-run; (c) a product defect → **stop**, record it in `141-SMOKE.md`, and escalate to the owner with the evidence; do not patch `oidc.js`/`server.js` inside this phase. A ship gate that is "made green" by weakening the check is not passed.
- **D-141-14 (owner ruling 5, research-time defect):** the Phase-141 research found that the shipped discovery join is wrong for every trailing-slash issuer: `ensureDisco` fetches `` `${config.issuer}/.well-known/openid-configuration` `` (`oidc.js:554`) while `validateIssuerUrl` deliberately keeps one trailing slash (`oidc.js:239`). RFC 8414 §3.1 and OIDC Discovery §4.1 require the terminating `/` to be stripped before appending. Auth0's published issuer (`https://<tenant>.auth0.com/`) therefore **404s today**, and Authentik's (also trailing-slash) almost certainly does. Owner approved widening the phase by exactly this defect: **the fix is `config.issuer.replace(/\/$/, '')` for the discovery URL only; the exact `doc.issuer === config.issuer` compare (`:555`) and the `iss` compare (`:464`) stay untouched.** Entra is a no-op (its derived issuer has no trailing slash), so COMPAT-01 stays byte-identical. One regression vector is added (trailing-slash issuer → fetched URL contains no `//`, raw issuer still matches `doc.issuer` exactly, discovery succeeds). Recorded as owner ruling 5 in `REQUIREMENTS.md`. — **Reversibility:** reversible — one expression + one test vector.

### the agent's Discretion
- Exact prose, heading depth, table column set, ordering of the four recipes (alphabetical vs Google-first), and the precise wording of the limitations table.
- Which discovery/id_token fields to show raw vs redacted in `141-SMOKE.md` (default: redact `sub`, `email`, anything with a secret; keep `iss`, `aud`, `email_verified`, `exp` shape).
- Whether the wiki summary embeds a short per-provider table or a linked bullet list.
- Test assertion phrasing and how many assertions are grouped per `test()` block.

### Locked invariants (carried, pre-decided — not re-asked)
- **`OIDC_ISSUER_URL` bare (no `OIDC_TENANT_ID`) is the only generic selector; both set is a boot refusal (`oidc.js:289`). The configured issuer is pinned verbatim (one trailing slash allowed) and compared exactly against `doc.issuer` and `claims.iss` — only the discovery URL construction strips the trailing slash (D-141-14).
- Generic linking is claim-literal `email_verified === true`; no substitution, no `tid` pin, no guest carve-out (`resolveEmailTrust`, `oidc.js:260`).
- `OIDC_TRUST_TENANT_EMAIL` is Entra-only and ignored with a value-free boot note in generic mode (`oidc.js:531–536`).
- Entra behavior, authorize URL and assertion payload remain byte-identical; `test/oidc-assertion.test.mjs` is not edited.
- Generic cert mode is "Entra-validated-only for v3.18" — documented, not fixed.
- Generic `groups` claims resolve UNMAPPED — documented, not coded.
- DEPLOY.md keeps its 0–22 numbered sections (`WIKI-16`); the SSO block stays a `###` subsection of §5 and gains `#####` only.
</decisions>

<canonical_refs>
## Canonical References

### Owner-locked design
- `.planning/research/draft-sso-generic-idp.md` §10.1 (`.env.example` block), §10.2 (DEPLOY/wiki section + recipe skeletons), §10.3 (doc-contract expectations) — **untracked**, read-only, never edited (its presence causes the accepted `WIKI-01` red). [Phase 142 W1: moved from `docs/draft-sso-generic-idp.md`; WIKI-01 green by absence.]
- Its §10.2 says "two subsections"; D-141-6 refines that into `#### Microsoft Entra` + `#### Generic OIDC providers` with per-provider `#####` recipes.

### Milestone artifacts
- `.planning/REQUIREMENTS.md` — DOCS-01..04, COMPAT-04, VERIFY-02; owner rulings list (ruling 4 goes here).
- `.planning/ROADMAP.md` — Phase 141 goal + success criteria 1–4; progress table row.
- `.planning/STATE.md` — position after 140 (verified, 3/4 phases).
- `.planning/phases/139-.../139-CONTEXT.md` D-139-6/7 (issuer shape + Entra derivation).
- `.planning/phases/140-.../140-CONTEXT.md` D-140-1..13 (generic flow, policy extraction, override deletion).

### Code and docs ground truth
- `oidc.js:221–243` `validateIssuerUrl` (loopback relaxes scheme only; path allowed; query/fragment refused; one trailing slash).
- `oidc.js:279–300` `readConfig` selector + ambiguity throw; `:531–536` generic boot note.
- `server.js:6415` `appBase(req)` → redirect URI is `${appBase}/api/auth/oidc/callback`.
- `docs/DEPLOY.md:24` TOC anchor, `:339` section start, `:370` activation rule, `:544` Entra group mapping (last subsection before `## 6` at `:602`).
- `.env.example:158–201` the current Entra-only SSO block (`:160` activation comment).
- `docs/wiki/en/deploy-sso-oidc.md` (13 sections, `:247` Smoke-test checklist), `docs/wiki/fr/deploy-sso-oidc.md` (FR mirror, `:260`).
- `docs/wiki/{en,fr}/deploy-quickstart.md:131` (EN) — provider-neutral fix (D-141-8).
- `README.md:27` — Entra-only phrasing.

### Tests that gate this phase
- `test/oidc-docs.test.mjs` — the doc-contract file (activation `:105`, matrix `:139`, `.env.example` block `:216`, guest rows `:46`).
- `test/wiki-validation-134.test.mjs:205–240` — `WIKI-03` env-var census (DEPLOY → both wiki languages, no invention), AADSTS/rotation fidelity.
- `test/wiki-validation-134.test.mjs:273–300` — `WIKI-16` README mirror + DEPLOY 0–22 section numbering.
- `test/wiki-phase-gate.test.mjs:544+` — `WIKI-15` FENCE mode-disclosure sentences.
- `test/wiki-structure.test.mjs:164`, `test/wiki-screenshots.test.mjs:24/104` — SSO page registration and screenshot mapping (no change expected).
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `.env.example` already carries a complete, test-pinned credential-mode comment block — the generic selector is spliced into it, not rewritten around it.
- DEPLOY.md's three-mode framing ("Choosing a mode", boot-time validation, per-mode checklists, `Why PKCE always`, rotation runbook) is provider-independent and is reused verbatim under `#### Microsoft Entra`.
- The wiki page has a canonical-source note in its front matter ("canonical lives in DEPLOY.md, any divergence is a defect in this page") — D-141-6 is consistent with the page's own contract.

### Established Patterns
- Doc-contract tests read the real files and assert exact sentences; a docs edit without a matching assertion is a review smell in this repo.
- Cross-file census tests (WIKI-03 derives `OIDC_VARS` from DEPLOY) mean adding one env var has a three-file blast radius: DEPLOY EN + wiki EN + wiki FR.
- Owner rulings are recorded in `REQUIREMENTS.md` as numbered amendments, then referenced by decision id in CONTEXT/PLAN.

### Integration Points
- `test/oidc-docs.test.mjs` holds both DEPLOY and `.env.example` fixtures; both live in the same file, so D-141-7's two assertion updates are one edit site.
- `OIDC_VARS` in `test/wiki-validation-134.test.mjs` is computed from DEPLOY at module load — adding `OIDC_ISSUER_URL` to DEPLOY changes the wiki requirement automatically (no test edit needed there, but a red test until the wiki is updated).
- The `.env.example` `OIDC_TRUST_TENANT_EMAIL` comment-block assertion (`oidc-docs:74–86`) requires the comment to sit directly above the variable; inserting the generic examples must not break that adjacency.
</code_context>

<specifics>
## Specific Ideas

- **Smoke checklist shape** (owner-facing, no agent in the loop): numbered steps per provider; each step says what to run (`docker compose ...` / `curl -s <issuer>/.well-known/openid-configuration`), what to copy, and into which `141-SMOKE.md` field; a final "paste here" table with one row per provider and columns `happy path | issuer byte-compare | email_verified | notes`. A "never paste" callout lists `OIDC_CLIENT_SECRET`, private keys and cookies.
- **Authentik recipe** must include the `email_verified` mapping step, because Authentik's default `openid`/`email` scopes do not guarantee the claim — the recipe's remedy ("add a property mapping that returns `email_verified: true`") is exactly the "fix it at the IdP" instruction the generic docs promise.
- **Google recipe** states: Web application client, authorized redirect `http://localhost:<port>/api/auth/oidc/callback` for the smoke and `https://<host>/...` in production, `secret` mode mandatory, `email_verified` always present.
- **Keycloak recipe** uses `https://<host>/realms/<realm>` (path issuer, no trailing slash in Keycloak's published value) and "Client authentication" on for secret/cert, off for pkce.
- **Okta recipe** uses the org authorization server `https://<org>.okta.com` or a custom AS `https://<org>.okta.com/oauth2/<id>` and "OIDC - Web Application".
- **Auth0 row**: issuer `https://<tenant>.auth0.com/` **with** the trailing slash, no full recipe (v3.19 candidate).
</specifics>

<deferred>
## Deferred Ideas

- Generic `groups`-claim → `group_mappings` (v3.19; substrate already IdP-agnostic).
- Wiki screenshot guides for the four recipes (v3.17 pipeline exists; v3.19 candidate).
- Full Auth0 recipe (on demand).
- Cert-mode gap fixes: kid selection, assertion lifetime vs provider caps, PS256 alternatives, Google `private_key_jwt`.
- `prompt=select_account` scoping for generic mode (kept as-is; documented quirk).
- Live cert-mode validation against a non-Entra IdP.
- Playwright fence for the wiki (carried v3.17 debt).
</deferred>