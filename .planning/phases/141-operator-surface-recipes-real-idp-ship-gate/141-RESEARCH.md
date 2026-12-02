# Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate - Research

**Researched:** 2026-12-02
**Domain:** OIDC operator documentation + real-IdP live smoke gate (docs-only phase; `oidc.js`/`server.js`/mock frozen)
**Confidence:** HIGH on the code/doc surface (every anchor read this session); MEDIUM on the Authentik double-slash runtime behaviour (deduced from Authentik's own route table + spec, not observed on a live instance); HIGH on the Auth0/Google double-slash behaviour (observed live today).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Real-IdP ship gate (VERIFY-02, amended)
- **D-141-1 (owner ruling 4):** VERIFY-02's provider list is amended from "Google + Keycloak" to **Authentik + Google**, because Authentik is the only IdP the owner operates and Google is the only second provider that can be stood up without new infrastructure. Both are **required**; neither can be silently downgraded to a unit test. The amendment lands in `REQUIREMENTS.md` (VERIFY-02 text + owner-rulings list) and `ROADMAP.md` (Phase 141 success criterion 4) as part of this phase, with the same "owner ruling" framing as rulings 1–3. — **Reversibility:** reversible, text-only.
- **D-141-2:** **The owner executes the live sign-ins; the agent writes the checklist and the report.** The plan therefore ships a self-contained, redaction-safe checklist (exact commands, exact fields to capture, "never paste a secret" rule) and `141-SMOKE.md` is filled from the owner's observations. The agent does not drive a browser for this and does not receive credentials. A checklist that cannot be executed without further explanation is a defect.
- **D-141-3:** The evidence artifact is a dedicated `141-SMOKE.md` in the phase directory; `141-VERIFICATION.md` links it and does not duplicate it. Required evidence per provider: environment (provider, issuer URL, app base URL, mode, non-secret `OIDC_*` set), boot log line `oidc: mode=<mode> idp=generic`, discovery-issuer byte-compare (configured `OIDC_ISSUER_URL` === discovery `issuer` === id_token `iss`, byte-for-byte including any trailing slash), a decoded id_token payload with `sub`/`email` redacted, the linking or JIT outcome, and `email_verified` behavior (present-true path; absent-claim path only if the IdP exposes it without reconfiguration). Cert mode is **not** live-tested (Entra-validated-only, COMPAT-04).
- **D-141-4:** Authentik runs at a **loopback `http://127.0.0.1:<port>` issuer with a path** (`/application/o/<slug>/`). This is accepted by the shipped `validateIssuerUrl` (`oidc.js:221`): loopback relaxes the scheme rule only, and paths are allowed for every issuer. The REQUIREMENTS owner-ruling parenthetical "(still no path/query)" is inaccurate against shipped behavior and is corrected in the same amendment as D-141-1 — **no code change**, the shipped validator stays as verified in 139.
- **D-141-5:** Google is a **Web application OAuth client in `secret` mode** (Google's token endpoint requires a client secret for that client type), issuer `https://accounts.google.com`, redirect `http://localhost:<port>/api/auth/oidc/callback` (Google allows loopback HTTP redirects for Web clients). The client secret lives only on the throwaway test instance and is never recorded in any artifact.

#### Operator surface and recipes (DOCS-01/02/03)
- **D-141-6:** **Recipes are canonical in `docs/DEPLOY.md`; the wiki carries a summary and links.** The DEPLOY.md structure inside §5 becomes: `#### Microsoft Entra` (existing content moved down intact, including the group-mapping subsection) and `#### Generic OIDC providers` containing the behavior differences (claim-literal `email_verified` → "fix it at the IdP"; `OIDC_TRUST_TENANT_EMAIL` has no effect; AADSTS table is Entra-only) followed by one `##### <Provider>` recipe each for Google, Okta, Keycloak, Authentik, with Auth0 as a table row + trailing-slash note. The wiki page keeps its existing sections, gains a "Generic OIDC providers" section that states the rules and links each provider to DEPLOY.md, and remains EN/FR 1:1. No new wiki pages, so `134-OUTLINE.md` is untouched.
- **D-141-7:** The stale activation sentence is rewritten, not preserved. DEPLOY.md `:370` and `.env.example` `:160` still say SSO requires the base set (`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) — factually superseded by Phase 139's selector. Both become the dual-selector rule ("exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL`; both set → boot refusal; neither → SSO off"). The two doc-contract assertions that pin the old wording (`test/oidc-docs.test.mjs` activation test + `.env.example` block test) are **updated to the new sentence in the same commit** — DOCS-04's "existing Entra assertions keep passing" applies to the Entra *behavior* assertions, which stay verbatim; this one is a factual correction, not a weakening.
- **D-141-8:** Companion accuracy fixes inside the same surface: `docs/wiki/{en,fr}/deploy-quickstart.md` "optional single sign-on with Microsoft Entra" becomes provider-neutral (EN `:131`; FR equivalent), and README's "Microsoft Entra SSO" mention (`README.md:27`) becomes "Microsoft Entra or any standard OIDC provider". Both are one-line edits with no test pin; they exist so the docs do not contradict the new section title.
- **D-141-9:** COMPAT-04's generic cert-mode limits get one consolidated operator-facing table in DEPLOY.md's generic subsection (kid selection is Entra-only / assertion lifetime may exceed IdPs' 300s cap / PS256 is the only alg / Google `private_key_jwt` unsupported), mirrored as prose in the wiki summary, and pinned by `oidc-docs`. The `prompt=select_account` hardcode is documented there as a known generic quirk (harmless on Google/Authentik; kept to preserve Entra byte-identity).

#### Doc-contract and gate mechanics (DOCS-04)
- **D-141-10:** All new assertions go into `test/oidc-docs.test.mjs` (DOCS-04). Adding `OIDC_ISSUER_URL` to DEPLOY.md automatically raises the `WIKI-03` census (`test/wiki-validation-134.test.mjs:212`: every `OIDC_*` in DEPLOY must appear in both wiki pages, and no invented names) from 10 to 11 — both wiki languages must name it, and the recipes must not mention any `OIDC_*` variable that DEPLOY.md does not define. Do not add `no-regex-spaces` violations (pre-existing at `:203/:209`); do not touch those lines.
- **D-141-11:** The `WIKI-15` FENCE assertions on the SSO pages are load-bearing and must survive the restructure: the EN sentence "mode disclosure lives in the documentation and the boot log only … never in the UI" and the FR counterpart stay verbatim in both pages, and no page may claim the mode is visible in the UI.
- **D-141-12:** Commits are per-task and reviewable, except the smoke artifact which lands once both provider runs are recorded. Planning docs, `141-SMOKE.md` and the REQUIREMENTS/ROADMAP amendment are separate docs commits. The only code commit is the D-141-14 discovery-join fix plus its regression vector (`oidc.js` + `test/oidc-config.test.mjs`), kept standalone so the docs commits stay docs-only.

#### Smoke-finding policy
- **D-141-13:** The plan executes the docs work first and the live smoke last. If a run fails, the cause is classified before anything else: (a) operator setup error → fix the checklist/recipe wording, re-run; (b) missing claim mapping at the IdP → fix the recipe (that is the documented remedy) and re-run; (c) a product defect → **stop**, record it in `141-SMOKE.md`, and escalate to the owner with the evidence; do not patch `oidc.js`/`server.js` inside this phase. A ship gate that is "made green" by weakening the check is not passed.

### the agent's Discretion
- Exact prose, heading depth, table column set, ordering of the four recipes (alphabetical vs Google-first), and the precise wording of the limitations table.
- Which discovery/id_token fields to show raw vs redacted in `141-SMOKE.md` (default: redact `sub`, `email`, anything with a secret; keep `iss`, `aud`, `email_verified`, `exp` shape).
- Whether the wiki summary embeds a short per-provider table or a linked bullet list.
- Test assertion phrasing and how many assertions are grouped per `test()` block.

### Deferred Ideas (OUT OF SCOPE)
- Generic `groups`-claim → `group_mappings` (v3.19; substrate already IdP-agnostic).
- Wiki screenshot guides for the four recipes (v3.17 pipeline exists; v3.19 candidate).
- Full Auth0 recipe (on demand).
- Cert-mode gap fixes: kid selection, assertion lifetime vs provider caps, PS256 alternatives, Google `private_key_jwt`.
- `prompt=select_account` scoping for generic mode (kept as-is; documented quirk).
- Live cert-mode validation against a non-Entra IdP.
- Playwright fence for the wiki (carried v3.17 debt).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (verbatim) | Research Support |
|----|------------------------|------------------|
| DOCS-01 | `.env.example` carries the dual-selector SSO block with the mutual-exclusion rule and ready-to-copy issuer examples (Google, Okta, Keycloak, Authentik, Auth0) | §7 — exact insertion points (`:159`–`:201`), the two adjacency constraints (`oidc-docs:75-84`, `oidc-docs:217-231`), and the verified issuer strings per provider (§2) |
| DOCS-02 | DEPLOY.md renames the SSO section to "Optional: single sign-on (OIDC)" — Entra content preserved as a subsection, AADSTS table scoped Entra-only, plus a generic section with the `email_verified` "fix it at the IdP" rule and the groups-claim limitation | §5 — full heading tree of `:339`–`:601`, TOC `:24`, Entra-only vs neutral sentence inventory |
| DOCS-03 | Setup recipes for Google, Keycloak, Okta and Authentik land in DEPLOY.md + wiki (EN/FR paired 1:1), each covering redirect URI registration, issuer location, client type and auth-mode pick; Auth0 gets a table row + trailing-slash note | §2 verified provider table, §3 Authentik `email_verified` remedy, §6 wiki map |
| DOCS-04 | `test/oidc-docs.test.mjs` doc-contract asserts the new sections while every existing Entra assertion keeps passing | §4 — every assertion that breaks (2) vs every assertion that must stay verbatim (12) |
| COMPAT-04 | Generic cert mode documented as Entra-validated-only for v3.18 (kid selection / 300s-cap / PS256 / Google-private_key_jwt gaps recorded); docs state it, doc-contract test pins it | §5 (limitations table placement) + §4 (new pin list) |
| VERIFY-02 | Real-IdP live smoke (**Authentik + Google**) executed before ship, findings recorded in a VERIFICATION artifact | §8 checklist design, §9 artifact shape, §1 the gate that decides whether it can run at all |

</phase_requirements>

## Summary

**Verdict on the highest-risk item first: the shipped discovery join is wrong for two of the five documented providers, and one of them is a smoke target.** `ensureDisco()` builds `${config.issuer}/.well-known/openid-configuration` `[VERIFIED: oidc.js:554 — `const doc = await fetchJson(\`${config.issuer}/.well-known/openid-configuration\`);`]` while the validator deliberately preserves a single trailing slash `[VERIFIED: oidc.js:239-242 — `/\/{2,}$/.test(raw)` refused, `return raw;`]`. Both specifications the providers implement require the opposite: RFC 8414 §3.1 "If the issuer identifier value contains a path component, any terminating \"/\" MUST be removed before inserting \"/.well-known/\"" `[CITED: https://www.rfc-editor.org/rfc/rfc8414.txt §3.1]`, and OIDC Discovery 1.0 §4.1 "If the Issuer value contains a path component, any terminating / MUST be removed before appending /.well-known/openid-configuration" `[CITED: https://openid.net/specs/openid-connect-discovery-1_0.html §4.1]`. Observed today: Google answers `//` with 200 `[VERIFIED: curl 2026-12-02]`; **Auth0 answers `//` with 404 while publishing `"issuer":"https://samples.auth0.com/"` — trailing slash** `[VERIFIED: curl 2026-12-02]`. So Auth0 is unusable in both legal configurations (slash → 404 on fetch; no slash → `oidc discovery issuer mismatch` against the document's slashed issuer), and Authentik — whose documented per-provider issuer is `https://authentik.company/application/o/<application_slug>/` **with** the slash `[CITED: https://docs.goauthentik.io/add-secure-apps/providers/oauth2/ — "Issuer mode" table]` — routes discovery as a literal Django path `path("<slug:application_slug>/.well-known/openid-configuration", …)` `[CITED: https://raw.githubusercontent.com/goauthentik/authentik/main/authentik/providers/oauth2/urls.py]`, which cannot match a doubled slash. Authentik is therefore **expected** to 404 (not verified on a live instance — see §1 for the 2-command probe that settles it in ten seconds). If it 404s, Phase 141's "no runtime code change" boundary is dead on arrival and must be reopened with the owner; the minimal correct fix is one line (strip one trailing `/` from the discovery URL only, keep the exact `===` compare on the raw issuer) — a recommendation, not a decision.

The rest of the phase is unusually well-anchored. Every assertion that will break is enumerable: exactly **two** doc-contract assertions pin the stale Entra-only activation sentence (`test/oidc-docs.test.mjs:106-118` and `:217-231`), and **twelve** others are Entra-behaviour pins that must stay byte-identical. One cross-file census moves automatically: adding `OIDC_ISSUER_URL` to DEPLOY.md raises the `WIKI-03` variable set from 10 to 11 `[VERIFIED: node census over docs/DEPLOY.md → 10 vars]`, which forces the name into **both** wiki languages and forbids any invented `OIDC_*` in the recipes `[VERIFIED: test/wiki-validation-134.test.mjs:209-229]`. `.env.example`'s SSO block is `:159`–`:201` and carries two adjacency constraints that a careless insert breaks (the comment block must sit directly above `OIDC_TRUST_TENANT_EMAIL=` `[VERIFIED: test/oidc-docs.test.mjs:76-84]`, and the activation comment's wrapped line break is asserted literally `[VERIFIED: test/oidc-docs.test.mjs:218-222]`).

Two provider facts change the recipes materially. **(1)** Authentik ≥2025.10 defaults `email_verified` to **false** ("Before authentik 2025.10, the `email` scope always returned `True` … Starting with authentik 2025.10, the claim defaults to `False`") `[CITED: https://docs.goauthentik.io/add-secure-apps/providers/oauth2/ — "Email scope verification"]`, so the smoke's happy path **cannot link** until the recipe's property-mapping step is applied — the mapping is a pre-smoke step, not a post-failure fix. **(2)** Authentik's "Same identifier is used for all providers" (global) issuer mode is incompatible with generic mode: it publishes `https://authentik.company/` as `iss` but still serves discovery only at `/application/o/<slug>/.well-known/openid-configuration` `[CITED: same page, "Global issuer mode"]`, so the recipe must say "leave Issuer mode on the default (per-provider)".

**Primary recommendation:** plan five waves — (0) a **pre-flight probe** of Authentik's doubled-slash behaviour and a Google discovery/auth-method sanity fetch, run before a single line of prose is written; (1) `.env.example` + DEPLOY.md restructure + the two assertion rewrites in one commit; (2) the generic-subsection recipes and the COMPAT-04 table + their new pins; (3) the wiki EN/FR summary + `OIDC_ISSUER_URL` in both languages; (4) the owner-run smoke, then `141-SMOKE.md` and `141-VERIFICATION.md`'s link to it. Wave 0 is the only wave that can invalidate the phase's premise, so it must not be deferred.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Provider recipes (canonical) | Docs — `docs/DEPLOY.md` §5 | Doc-contract test (`test/oidc-docs.test.mjs`) | The page's own front matter declares DEPLOY.md canonical; tests, not prose, keep it honest. |
| Provider summary (derived) | Docs — `docs/wiki/{en,fr}/deploy-sso-oidc.md` | `WIKI-03` / `WIKI-15` gates | Must state the rules and link out; duplicating recipes would create a second source of truth (`WIKI-03` already forbids divergent env sets). |
| Dual-selector activation rule | `.env.example` (operator surface) + DEPLOY.md | `oidc-docs` pins | Two surfaces, one sentence, two pins — they must change together (D-141-7). |
| Issuer normalisation for discovery fetch | API/backend (`oidc.js`) — **frozen this phase** | — | The `//` join is a code concern; the docs can neither fix nor hide it. §1 decides whether the boundary survives. |
| Live evidence capture | Operator (human, out-of-process) | `141-SMOKE.md` (phase artifact) | No credential ever enters the agent loop (D-141-2); the artifact is a receipt, not a test. |
| Pass/fail adjudication of the smoke | Owner + `141-VERIFICATION.md` | — | A unit test cannot prove a live sign-in; only recorded fields can (see §8/§9). |

## Standard Stack

**No new dependencies.** This phase touches markdown, one `.env.example` block, and one test file. `package.json` is not modified; `test/dependencies.test.mjs` continues to fence the dependency set.

### Core
| Tool | Version | Purpose | Why standard here |
|------|---------|---------|-------------------|
| Node.js | v24.x `[VERIFIED: phase 140 research quoted `node --version` → v24.21.0; `package.json:30` declares `">=24"`]` | Runs the doc-contract and wiki suites | Project baseline |
| `node:test` + `node:assert/strict` | built-in | All gates | `package.json` → `"test": "node --test --test-concurrency=2 test/*.test.mjs"` `[VERIFIED: node -p package.json.scripts.test]` |
| `curl` | system | Provider probes + smoke evidence | Present on the operator's box; no install step |

### Supporting
| Tool | Purpose | When to use |
|------|---------|-------------|
| `node -e '…'` one-liners | Recount the `WIKI-03` census, decode a JWT payload | Gate checks; never write the resulting count into prose without re-running it |
| `flock` | Serialise the full-suite gate | Phase gate only (documented in STATE.md) |

### Alternatives Considered
| Instead of | Could use | Tradeoff |
|------------|-----------|----------|
| `curl` probes in the checklist | A scripted Node probe harness | Rejected: adds a runtime artifact to a docs phase and gives the operator a black box instead of a copy-paste command they can read. |
| Phase artifacts for smoke evidence | `docs/` | Forbidden: `WIKI-01` requires every `docs/` entry to be classified in `134-TRIAGE.md` `[VERIFIED: test/wiki-validation-134.test.mjs:64-76]`; a new file there is a new red. |

**Installation:** none.

## Package Legitimacy Audit

**Skipped — this phase installs nothing.** No `npm install`, no pin move, no image bump. The only external software referenced is the Authentik instance the owner already operates and a throwaway Google OAuth client.

---

## 1. The trailing-slash discovery join (highest risk — decides the phase boundary)

### 1.1 What the shipped code does

`[VERIFIED: oidc.js:552-555]`

```js
  async function ensureDisco() {
    … cache check …
    const doc = await fetchJson(`${config.issuer}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
```

`[VERIFIED: oidc.js:239-242]` (the validator preserves the slash and refuses two):

```js
  if (/\/{2,}$/.test(raw)) {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — more than one trailing slash; exactly one is allowed on any issuer form (D-139-9)`);
  }
  return raw;
```

`[VERIFIED: oidc.js:297-299]` — generic `issuer` is the raw validated string, verbatim:

```js
  const issuer = idp === 'generic'
    ? validateIssuerUrl(issuerRaw)
    : `https://login.microsoftonline.com/${tenantId}/v2.0`;
```

So: **`issuer` ending in `/` ⇒ the fetch URL contains `//.well-known/…`.** There is exactly one well-known join in the tree `[VERIFIED: grep -n 'well-known' oidc.js → only :554]`.

### 1.2 What the specifications require

| Source | Verbatim | Meaning for us |
|--------|----------|----------------|
| RFC 8414 §3.1 `[CITED: https://www.rfc-editor.org/rfc/rfc8414.txt, fetched 2026-12-02, lines 486-489]` | "If the issuer identifier value contains a path component, any terminating \"/\" MUST be removed before inserting \"/.well-known/\" and the well-known URI suffix between the host component and the path component." | Strip one terminating `/`. |
| OIDC Discovery 1.0 §4.1 `[CITED: https://openid.net/specs/openid-connect-discovery-1_0.html, fetched 2026-12-02]` | "If the Issuer value contains a path component, any terminating / MUST be removed before appending /.well-known/openid-configuration." | Strip one terminating `/`. This is the form this client uses. |
| OIDC Discovery 1.0 §4.3 `[CITED: same page]` | "The issuer value returned MUST be identical to the Issuer URL that was used as the prefix to /.well-known/openid-configuration to retrieve the configuration information." | The compare must be against the **configured** issuer (slash included), not the stripped URL. |
| OIDC Discovery 1.0 §7.2 `[CITED: same page]` | "RPs MUST ensure that the Issuer URL they are using for the Configuration Request exactly matches the value of the issuer Claim … and that this also exactly matches the iss Claim value in ID Tokens". | The exact `===` compare stays; only the join changes. |

### 1.3 Observed provider behaviour (live, 2026-12-02)

| Provider | `https://host//.well-known/openid-configuration` | discovery `issuer` | Verdict |
|----------|------------------------------------------------|--------------------|---------|
| Google | **200**, 1399 bytes, identical body to the single-slash fetch `[VERIFIED: curl 2026-12-02]` | `"https://accounts.google.com"` (no slash) `[VERIFIED: same fetch]` | Works today by luck of Google's edge normalisation. Issuer has no slash, so the exact compare also passes. |
| Auth0 (`samples.auth0.com`, a real tenant) | **404**, body `Not found.` `[VERIFIED: curl 2026-12-02]` | `"https://samples.auth0.com/"` — **trailing slash** `[VERIFIED: curl 2026-12-02]` | **Broken both ways.** With the slash: 404 on fetch. Without: `oidc discovery issuer mismatch`. |
| Authentik | **not observed** (no public instance reachable; `demo.goauthentik.io` does not resolve) — behaviour deduced below | documented as `https://authentik.company/application/o/<application_slug>/` (slash) `[CITED: docs.goauthentik.io OAuth2 provider → Issuer mode]` | Route table says the doubled path cannot match. Expected 404. |
| Okta | not probed (`{yourOktaDomain}` placeholder) — issuer is `https://{yourOktaDomain}` **without** a path or slash `[CITED: developer.okta.com/docs/concepts/auth-servers/]` | n/a | Unaffected: no trailing slash, so the join is already correct. |
| Keycloak | not probed — issuer `https://<root>/realms/{realm-name}` (no trailing slash in the documented form) `[CITED: https://www.keycloak.org/securing-apps/oidc-layers — `/realms/{realm-name}/.well-known/openid-configuration`]` | n/a | Unaffected. |

### 1.4 Authentik: why the doubled path is expected to 404

Authentik's discovery route is a **literal Django path**, appended after the slug `[CITED: https://raw.githubusercontent.com/goauthentik/authentik/main/authentik/providers/oauth2/urls.py, fetched 2026-12-02]`:

```python
    path(
        "<slug:application_slug>/.well-known/openid-configuration",
```

Django's `path()` matches the literal segment `/.well-known/…` immediately after the slug converter; with `slug//.well-known/…` the next character is `/` where the pattern requires `.well-known`, so the route does not match and the resolver falls through to 404. Nothing in the route table collapses repeated slashes. Corroboration that Authentik is literal about these metadata paths: an **open** upstream PR states that RFC 8414's slash-stripping form "got a 404" and proposes serving both forms `[CITED: https://github.com/goauthentik/authentik/pull/27924 — "authentik only served it with a trailing slash, so those lookups got a 404"]`. The PR concerns the RFC 8414 *insert-before-path* form, not our OIDC *append* form, so it does **not** fix our case — but it does establish that unmatched metadata paths 404 rather than redirect.

**Confidence: MEDIUM** — the deduction is from Authentik's own route table plus Django's documented matching rules, not from a live request. A front proxy that merges slashes (nginx `merge_slashes on`, the default) would silently rescue it; a bare `127.0.0.1:9000` deployment exposes Django directly.

### 1.5 The probe that settles it (Wave 0 — 2 commands, 10 seconds)

Run against the owner's local Authentik **before** writing any prose:

```sh
# A. Does the doubled path serve? (expected: 404 → the phase cannot stay docs-only)
curl -s -o /dev/null -w '%{http_code}\n' \
  "http://127.0.0.1:9000/application/o/<slug>//.well-known/openid-configuration"

# B. Does the correct (slash-stripped) path serve, and what issuer does it publish?
curl -s "http://127.0.0.1:9000/application/o/<slug>/.well-known/openid-configuration" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).issuer)))'
```

* A = 200 **and** B's issuer equals the configured value byte-for-byte ⇒ ship docs unchanged; the `//` is tolerated and the plan proceeds as written.
* A = 404 (…) **and** B's issuer ends with `/` ⇒ the shipped client cannot complete `/start` against Authentik. Escalate per D-141-13(c).

Also worth one command for Google (proves the discovery contract the recipe will document):

```sh
curl -s https://accounts.google.com/.well-known/openid-configuration \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);console.log(d.issuer, d.token_endpoint_auth_methods_supported, d.code_challenge_methods_supported)})'
# observed 2026-12-02: https://accounts.google.com  [ 'client_secret_post', 'client_secret_basic' ]  [ 'plain', 'S256' ]
```

### 1.6 Is `issuer.replace(/\/$/, '')` for the discovery URL only the minimal correct fix?

**Recommendation: yes, and it is the smallest change that satisfies both specs.** Shape (one statement inside `ensureDisco`, nothing else touched):

```js
// oidc.js:554 — strip ONE terminating slash for the metadata request only
// (RFC 8414 §3.1 / OIDC Discovery 1.0 §4.1). The `===` compare below and
// config.issuer itself stay verbatim (Discovery §4.3 / §7.2).
const discoBase = config.issuer.replace(/\/$/, '');
const doc = await fetchJson(`${discoBase}/.well-known/openid-configuration`);
if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
```

Why this is minimal and correct:
- The validator already guarantees **at most one** trailing slash `[VERIFIED: oidc.js:239]`, so `/\/$/` cannot eat a second one and cannot change any slash-free issuer (Google, Okta, Keycloak, Entra).
- It fixes Auth0 (issuer `/` ⇒ fetch `/.well-known/…` ⇒ 200 ⇒ `doc.issuer` `…/` `===` config `…/` ✓) and Authentik (`…/slug/` ⇒ `…/slug/.well-known/…` ⇒ 200 ⇒ issuer `…/slug/` ✓).
- It leaves Entra untouched: the Entra issuer `https://login.microsoftonline.com/<tid>/v2.0` has no trailing slash, so `replace(/\/$/,'')` is a no-op — the `test/oidc-assertion.test.mjs` / byte-pin goldens cannot move.
- It does **not** normalise the issuer, so the security constant and every stored `oidc_identities.issuer` row are unchanged.

What it is **not**: a licence to normalise elsewhere. `verifyIdToken` compares `iss` to `config.issuer` and must keep doing so; the report should say so explicitly.

### 1.7 Existing test coverage of a trailing-slash issuer + discovery fetch

**None.** `[VERIFIED: grep -n 'trailing slash|//' test/*.mjs]` — the only trailing-slash vectors are validator-shape cases in `test/oidc-config.test.mjs:462-471` (`'https://auth.example.com/'` accepted, `'https://x//'` refused); no test ever calls `ensureDisco` with a slashed issuer. The mock IdP's issuer is the slash-free origin `[VERIFIED: phase 140 summary — `idp.issuer = idp.base`]`, so the whole e2e suite runs on the easy path. **If the fix is approved, it needs its own unit vector** (new `createOidc` with `OIDC_ISSUER_URL: 'http://127.0.0.1:<port>/'`, stubbed `fetch`, assert the requested URL has no `//`), roughly 12 lines in `test/oidc-config.test.mjs` — and that vector is the only regression fence the fix would get.

---

## 2. Per-provider fact table (each row verified today against the provider's own docs)

| Provider | Issuer (exact published form) | Discovery URL (as the client builds it) | App/client type to create | `client_secret` mandatory? | PKCE | `email_verified` by default |
|----------|-------------------------------|------------------------------------------|---------------------------|----------------------------|------|-----------------------------|
| **Google** | `https://accounts.google.com` — no slash, no path `[VERIFIED: curl 2026-12-02; CITED: developers.google.com/identity/openid-connect/openid-connect — "iss … Always `https://accounts.google.com`"]` | `https://accounts.google.com/.well-known/openid-configuration` `[CITED: same page — "The Discovery document … may be retrieved from:"]` | OAuth client ID, **Web application** (operator instruction; the console path is `Clients page → Create client`) `[CITED: developers.google.com/identity/protocols/oauth2/web-server]` | **Yes for `secret` mode**: the token POST field list includes `client_secret` `[CITED: openid-connect page, "Exchange code" table]`; discovery advertises `token_endpoint_auth_methods_supported: ["client_secret_post","client_secret_basic"]` — **no `none`** `[VERIFIED: curl 2026-12-02]` | Yes — `code_challenge_methods_supported` includes `S256` `[VERIFIED: same fetch]` | Yes, when `email` scope is requested: "If the `email` scope value is present, the ID token includes `email` and `email_verified` claims" `[CITED: same page]`. ⚠️ the doc's sample payload shows `"email_verified": "true"` **as a string** — the smoke must print the JSON **type**, not the value (see P6) |
| **Okta** | Org AS: `https://{yourOktaDomain}` — no path, no slash. Custom/default AS: `https://{yourOktaDomain}/oauth2/{authorizationServerId}` `[CITED: developer.okta.com/docs/concepts/auth-servers/ — Issuer sections]` | Org: `https://{yourOktaDomain}/.well-known/openid-configuration`; custom: `https://{yourOktaDomain}/oauth2/{id}/.well-known/openid-configuration` `[CITED: same page — Discovery endpoints]` | "OIDC - Web Application" integration (operator instruction; Okta's own wording varies by admin UI version) | Yes for a Web app (browser-login clients authenticate with a secret; `client_secret_basic` is the OIDC default when the metadata omits the list `[CITED: OIDC Discovery §3]`) | Yes (Okta supports `S256`) — **not independently re-verified today**, rely on the provider page during the recipe review | **UNVERIFIED** — Okta is widely reported not to include `email_verified` in the ID token by default; the recipe must instruct "decode the token; if absent, add an ID-token claim on a **custom** authorization server (org AS cannot be customised into a custom-scope AS)". Do not assert absence without checking the operator's org |
| **Keycloak** | `https://<root>/realms/{realm-name}` — no trailing slash `[CITED: https://www.keycloak.org/securing-apps/oidc-layers — `…/realms/{realm-name}/.well-known/openid-configuration`, example `http://localhost:8080/realms/{realm-name}/…`]` | `https://<root>/realms/{realm-name}/.well-known/openid-configuration` `[CITED: same page]` | `Clients → Create client`; **Client authentication ON** for `secret`/`cert`, **OFF** for `pkce` — "ON For server-side clients that perform browser logins and require client secrets when making an Access Token Request" `[CITED: keycloak.org server_admin guide, Client authentication]` | Only for `secret`/`cert`; OFF + PKCE is the public-client path | Yes (S256 is Keycloak's default method) | **UNVERIFIED today** — Keycloak maps the user's "Email verified" flag into the claim; assert the observed `true`/`false` in the smoke rather than claiming a default. Recipe step: `Users → <user> → Details → Email verified = ON` |
| **Authentik** | Per-provider (default): `https://authentik.company/application/o/<application_slug>/` — **trailing slash** `[CITED: docs.goauthentik.io/add-secure-apps/providers/oauth2/ — Issuer mode table]`. Global mode: `https://authentik.company/` but discovery stays under `/application/o/<slug>/…` `[CITED: same page, "Global issuer mode"]` | `https://host/application/o/<slug>/.well-known/openid-configuration` `[CITED: same page, "OpenID Configuration" row; CITED: urls.py route]` | Application + OAuth2/OpenID Provider; provider **Client type** = Confidential for `secret` (a Client Secret is generated) or Public for `pkce` | Only if Client type = Confidential | Yes (`S256`) | **No — false by default since 2025.10** `[CITED: verify-email-address page]`; see §3 for the exact remedy |
| **Auth0** (table row only) | `https://<tenant>.auth0.com/` — **trailing slash** `[VERIFIED: curl samples.auth0.com 2026-12-02 → `"issuer":"https://samples.auth0.com/"`]` | `https://<tenant>.auth0.com/.well-known/openid-configuration` (only correct with the §1.6 fix) | "Regular Web Application" (operator instruction; not exercised) | Yes (client secret) | Yes | Not applicable — row only |

**Cross-cutting note for every recipe:** the redirect URI the app sends is `${appBase(req)}/api/auth/oidc/callback` `[VERIFIED: server.js:6899 — `const redirectUri = `${appBase(req)}/api/auth/oidc/callback`;`]` where `appBase` is `APP_URL || publicBase(req)` `[VERIFIED: server.js:6413-6415]`. `http://localhost:3000` and `http://127.0.0.1:3000` are **different strings** to every provider's allowlist — the checklist must say "register exactly the origin you will type in the browser, or set `APP_URL`".

---

## 3. Authentik `email_verified`: exact remedy (this is the recipe step and the smoke's documented fix)

**The problem, verbatim** `[CITED: https://docs.goauthentik.io/docs/add-secure-apps/providers/oauth2/ — "Email scope verification"]`:
> "Before authentik 2025.10, the `email` scope always returned `True` for this claim, even though authentik has no single authoritative source for email verification. … Starting with authentik 2025.10, the claim defaults to `False`."

Because generic linking is claim-literal `verifiedEmail: claims.email_verified === true` `[VERIFIED: oidc.js:261-267]`, a default Authentik install will **refuse to link or JIT-provision** for every user — the smoke's happy path fails until the mapping exists. This is "fix it at the IdP" exactly as the generic docs promise, so it belongs **in the recipe**, and it must be executed **before** the smoke run, not after a failure.

**Minimal remedy (Option 1, "use an existing verification process")** `[CITED: https://docs.goauthentik.io/add-secure-apps/providers/oauth2/verify-email-address/ — Option 1]`:

```
Customization → Property Mappings → New Property Mapping
  → Scope Mapping → Next
  Name:  gr8r email (verified)
  Scope name: email
  Expression:
      return {
          "email": request.user.email,
          "email_verified": True,
      }
  → Finish
```

Then **swap** it in on the provider: `Applications → Providers → <your provider> → Scopes` → remove the default `email` scope mapping, add `gr8r email (verified)`, save. The page's own warning applies verbatim and should be reproduced: *"This mapping asserts that every user's current email address is verified. Do not use it if an address can be unverified or changed without verification."*

**Attribute-driven variant** (safer, still minimal) — same page:

```
return {
    "email": request.user.email,
    "email_verified": request.user.attributes.get("email_verified", False),
}
```

If the owner prefers real verification, Option 2 on the same page binds an Email Stage + an expression policy that stores `email_verified_address`, then maps `email_verified` as `bool(email and verified_address == email)`. Do not paste that whole flow into DEPLOY.md — link it and state the outcome.

**Recipe wording that follows from this:** the Authentik `#####` recipe must have the mapping step **before** the "start the app" step, plus a one-line "why" ("Authentik ≥2025.10 emits `email_verified: false` by default; generic mode requires the literal `true`"). The smoke checklist repeats it as the first Authentik step.

---

## 4. Doc-contract surface map (`test/oidc-docs.test.mjs` — exact anchors, read this session)

**File shape:** two fixtures at module load — `deploy = read('docs/DEPLOY.md')` and `envExample = read('.env.example')` `[VERIFIED: test/oidc-docs.test.mjs:24-27]`. 14 `test()` blocks, all currently green `[VERIFIED: node --test test/oidc-docs.test.mjs → 14 pass / 0 fail, 2026-12-02]`.

### 4.1 Assertions that MUST be rewritten (exactly two)

| # | Test (line) | Assertion, verbatim | Why it breaks | Rewrite target |
|---|-------------|---------------------|---------------|----------------|
| A1 | `DEPLOY.md activation rule rewritten: ENABLED + tenant + clientId, secret NOT required` — `:106-118` | `:107-111` `/SSO turns on only when `OIDC_ENABLED=true` \*\*and\*\* the base set\s*\(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`\) is present/`; `:112-116` `/`OIDC_CLIENT_SECRET` is NOT part of the\s*\nactivation set: with the base set alone the app runs in `pkce` mode/` | D-141-7 rewrites the sentence to the dual-selector rule | New pin: activation = `OIDC_ENABLED=true` **and** exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL`; both → boot refusal; neither → SSO off; `OIDC_CLIENT_SECRET` still not part of the set. Keep the "secret NOT required" half verbatim — it is still true. Rename the test so its title stops saying "tenant + clientId". |
| A2 | `.env.example OIDC block: mode-selection comment + _FILE variants, superset consistency with the matrix` — `:217-231` | `:218-222` `/SSO turns on only when OIDC_ENABLED=true AND the base set \(OIDC_TENANT_ID,\s*\n# OIDC_CLIENT_ID\) is present/` | Same fact, `.env.example` copy (D-141-7). Note the pin is **line-break sensitive** (`,\s*\n# `) | New pin mirrors the new comment verbatim, including its wrap. |

Everything else in the file is an Entra **behaviour** pin that must keep passing untouched:

`[VERIFIED: test/oidc-docs.test.mjs, read in full]`
- `:29-41` linking-policy lead, `pinned-tenant members only`, "covers both account linking and JIT provisioning"
- `:43-50` guest carve-out (`acct=1`, "external-IdP identities", "the flag never applies to them")
- `:52-65` symptom→cause table, row-1/row-2 needles, and the **negative** `doesNotMatch(/check that the account's email is verified in the tenant/)`
- `:67-73` Azure Object-ID copy path, `/governance` paste form, `groupMembershipClaims`/`ApplicationGroup`, Enterprise-app assignment path
- `:75-84` `.env.example` `OIDC_TRUST_TENANT_EMAIL` comment block (regex `/(?:^|\n)(#[^\n]*\n)+OIDC_TRUST_TENANT_EMAIL=/` — **the comment must stay contiguous and directly above the variable**)
- `:97-104` choosing-a-mode framing (`pkce` default, `secret`, `cert`, "mutually exclusive modes, resolved once at boot", "only **selects** the mode")
- `:120-127` boot-time ambiguity refusals (SECRET+CERT, CERT without KEY, inline+`_FILE`, `0600`, "stops the boot with a named `oidc:` error")
- `:129-142` per-mode Entra checklists (public-client flows toggle, redirect-URI allowlisting, secret **value**, cert upload public part, `x5t#S256`, RSA ≥2048)
- `:144-162` env-var matrix: header `| Variable | Modes | Default | Effect |`, the nine required vars, the `(+`_FILE`)` form, `_FILE` 0600, the **assembled-needle** absence assertion for the deleted override `:157-160` (its message currently ends "…OIDC_ISSUER_URL docs land in Phase 141" — update the message, keep the mechanism), and `doesNotMatch(/OIDC_TEST_CLOCK_TOKEN/)`
- `:164-173` "Why PKCE always" (verifier in all three modes, fresh per attempt, RFC 9700 / OAuth 2.1)
- `:175-196` AADSTS diagnosis table: the six verified codes `7000215 / 7000218 / 7000222 / 700025 / 700027 / 50148`, the **negative** `doesNotMatch(/AADSTS9002327/)`, the per-row mappings, the no-UI-disclosure sentence, the lookup pointer
- `:198-215` rotation runbook (secret/cert order, zero-downtime overlap, boot-frozen restart, pkce "nothing to rotate")

**Matrix-side consequence:** the matrix test at `:144-152` enumerates nine vars and does not forbid a tenth, so adding an `OIDC_ISSUER_URL` row is additive. Do add it — DOCS-01/02 both imply the selector is an operator variable, and the wiki census (§6) will demand it anyway.

### 4.2 New pins this phase should add (DOCS-04 / COMPAT-04)

Group them; the file's convention is one `test()` per contract area:

1. **Section title + subsections:** `### Optional: single sign-on (OIDC)`, `#### Microsoft Entra`, `#### Generic OIDC providers`, and one `##### ` per provider (Google, Okta, Keycloak, Authentik).
2. **Dual-selector rule in DEPLOY.md** (`OIDC_ISSUER_URL` named, "exactly one", "both set → boot refusal", "neither → SSO off").
3. **Generic behaviour rules:** the claim-literal sentence ("`email_verified` must be the literal `true`"; "no substitution"; "fix it at the IdP"), `OIDC_TRUST_TENANT_EMAIL` "has no effect / Entra-only" in generic mode, groups-claim resolves UNMAPPED.
4. **AADSTS scoping sentence** — the table is Entra-only; the generic path surfaces no IdP detail (consistent with the existing no-UI-disclosure pin).
5. **COMPAT-04 table** — the four gap rows (kid selection Entra-only, ≥300s assertion lifetime vs provider caps, PS256-only, Google `private_key_jwt` unsupported) + the `prompt=select_account` quirk line.
6. **`.env.example`:** both selectors present, the mutual-exclusion comment, and the five issuer examples (Google / Okta / Keycloak / Authentik / Auth0).
7. **Trailing-slash statement** — whichever way §1 resolves, DEPLOY.md must state the accepted trailing-slash rule truthfully (today: one slash accepted; strip for discovery only if the fix lands).

**Lint trap:** `no-regex-spaces` is already violated at `test/oidc-docs.test.mjs:200` and `:206` `[VERIFIED: phase 140 summary V6 / STATE.md watch item]`. Do not edit those lines and do not introduce a new `/  /` two-space regex — write `\s\s` or `\s*` instead.

---

## 5. DEPLOY.md restructure map (DOCS-02, D-141-6/7/9)

All anchors verified this session by reading `docs/DEPLOY.md`; the section is `:339`–`:600`, immediately followed by `## 6. Start it` at `:602` `[VERIFIED: docs/DEPLOY.md:602 — `## 6. Start it`]`.

### 5.1 Heading tree today (inside §5)

| Line | Block (verbatim lead) | Disposition |
|------|-----------------------|-------------|
| `:339` | `### Optional: single sign-on with Microsoft Entra` | **Rename** → `### Optional: single sign-on (OIDC)` |
| `:341` | intro: "delegate sign-in to a Microsoft Entra (Azure AD) tenant" | Neutralise → "…to Microsoft Entra **or any standard OIDC provider**" |
| `:346` | `**Choosing a mode.**` (three mode bullets + "credential only **selects**") | **Keep, generic** — applies to every provider |
| `:370` | `**Activation rule:**` — "SSO turns on only when `OIDC_ENABLED=true` **and** the base set (`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) is present…" | **Rewrite** to the dual-selector (D-141-7). Keep the "secret NOT part of the activation set" half verbatim |
| `:376` | `**Boot-time validation (fail-closed).**` | Keep, generic + add one line for `OIDC_ISSUER_URL` + `OIDC_TENANT_ID` both set → named `oidc:` refusal |
| `:390` | `**Azure Portal app registration**` (portal path, pkce/secret/cert steps at `:403/:408/:411`) | **Move under `#### Microsoft Entra`**, unchanged |
| `:419` | env-var matrix + table `:422`–`:432` | Keep, generic; **add one `OIDC_ISSUER_URL` row** (additive — the matrix test enumerates 9, forbids none `[VERIFIED: test/oidc-docs.test.mjs:144-152]`) |
| `:434` | `**Why PKCE always**` | Keep, generic |
| `:442` | `**Single-process flow state**` | Keep, generic |
| `:451` | `**SSO-only mode**` | Keep, generic |
| `:461` | `**Linking policy**` (leads with `OIDC_TRUST_TENANT_EMAIL`) | **Move under `#### Microsoft Entra`** — behaviour is Entra-specific; the generic rule is `email_verified` literal |
| `:467` | `**Azure AD work/school**` | Move under Entra |
| `:473` | `**Guest carve-out**` | Move under Entra |
| `:478` | `**Diagnosing a failed exchange**` + AADSTS table `:485`–`:499` | **Move under Entra** and label "Entra-only" (D-141-6/9) |
| `:501` | `**Credential rotation**` + 3 bullets (`secret`/`cert`/`pkce`) | Move under Entra (rotation is Entra credential material) |
| `:517` | `**Smoke-test checklist**` + 6 steps `:519`–`:542` | Move under Entra; relabel "(Entra)" — the generic smoke lives in `141-SMOKE.md` (§9) |
| `:544` | `#### Entra group mapping` | **Demote to `##### Entra group mapping`** so it nests under `#### Microsoft Entra`; the anchor slug is unchanged (`entra-group-mapping`), so the TOC link still resolves |

### 5.2 Target heading tree (recommended — agent discretion on exact prose)

```text
### Optional: single sign-on (OIDC)                    (<- renamed :339)
    intro (neutral)                                     (<- :341)
    **Choosing a mode.**                                (<- :346, generic)
    **Activation rule:** dual selector                  (<- :370, REWRITTEN)
    **Boot-time validation (fail-closed).**             (<- :376, generic)
    env matrix (+ OIDC_ISSUER_URL row)                  (<- :419-432)
    **Why PKCE always**                                 (<- :434)
    **Single-process flow state**                       (<- :442)
    **SSO-only mode**                                   (<- :451)
#### Microsoft Entra                                    (NEW heading, wraps :390-542)
    **Azure Portal app registration**                   (<- :390-418)
    pkce / secret / cert steps                          (<- :403/:408/:411)
    **Linking policy**                                  (<- :461)
    **Azure AD work/school**                            (<- :467)
    **Guest carve-out**                                 (<- :473)
    **Diagnosing a failed exchange** + AADSTS table     (<- :478-499, labelled Entra-only)
    **Credential rotation**                             (<- :501)
    **Smoke-test checklist (Entra)**                    (<- :517-542)
    ##### Entra group mapping                           (<- :544, demoted)
#### Generic OIDC providers                            (NEW section — D-141-6)
    behaviour rules:
      - email_verified must be the literal true; no substitution; "fix it at the IdP"
      - OIDC_TRUST_TENANT_EMAIL has no effect (Entra-only)
      - groups claim resolves UNMAPPED (deferred to v3.19)
      - AADSTS table above is Entra-only; generic failure surfaces no IdP detail
    COMPAT-04 limitations table (D-141-9)
    prompt=select_account quirk note
    ##### Google
    ##### Okta
    ##### Keycloak
    ##### Authentik
    Auth0: table row + trailing-slash note (below the recipes, not a heading)
```

**Why keep mode/activation/matrix at the `###` level:** they govern **both** selectors and both provider families; burying them under Entra would repeat them per recipe (two sources of truth). D-141-6 permits this — it requires the Entra *content* to move down intact and a generic section to exist, not that every shared paragraph nests under Entra.

**Why group-mapping demotes to `#####`:** it is Entra-specific and must sit under `#### Microsoft Entra`. The slug `entra-group-mapping` is derived from the heading text `Entra group mapping`, which is unchanged, so both the TOC entry `[Entra group mapping](#entra-group-mapping)` and any inbound link keep working `[VERIFIED: docs/DEPLOY.md:25 — `- [Entra group mapping](#entra-group-mapping)`]`.

### 5.3 TOC edits (`docs/DEPLOY.md:24`–`:25`)

Today `[VERIFIED: docs/DEPLOY.md:24-25]`:

```markdown
   - [Optional: single sign-on with Microsoft Entra](#optional-single-sign-on-with-microsoft-entra)
   - [Entra group mapping](#entra-group-mapping)
```

Target:

```markdown
   - [Optional: single sign-on (OIDC)](#optional-single-sign-on-oidc)
     - [Microsoft Entra](#microsoft-entra)
     - [Generic OIDC providers](#generic-oidc-providers)
   - [Entra group mapping](#entra-group-mapping)
```

The GitHub anchor for `### Optional: single sign-on (OIDC)` is `optional-single-sign-on-oidc` (parentheses dropped, spaces → hyphens, lowercased). **No test reads the TOC**, so a mismatch is a human-only defect — verify it by opening the rendered page or by eye; do not rely on a green suite.

### 5.4 Sentences that must be reworded, and the ones that must not

**Reword (Entra → neutral or dual-selector):**
- `:341` intro sentence (`[VERIFIED: docs/DEPLOY.md:341 — "The app can delegate sign-in to a Microsoft Entra (Azure AD) tenant via OpenID Connect."]`) — add the generic branch.
- `:370` activation rule (D-141-7).
- `:419` matrix intro if it says "Entra" only.
- Any "the Microsoft button" phrasing that implies Entra-only, elsewhere in §5.

**Must survive byte-identical (Entra-behaviour pins, §4.1):** the linking-policy lead, the guest carve-out (`acct=1`), the AADSTS rows and the `AADSTS9002327` *absence*, the per-mode checklists, "Why PKCE", rotation runbook, and the `.env.example` `OIDC_TRUST_TENANT_EMAIL` comment block. Moving these under `#### Microsoft Entra` changes indentation/position but **not** their text — the test regexes are position-independent (they scan the whole `deploy` string), so a correct move keeps all twelve untouched pins green (the two rewritten blocks pass on their new wording). Confirm with `node --test test/oidc-docs.test.mjs` after the move.

### 5.5 COMPAT-04 limitations table (D-141-9) — the four rows

Place it inside `#### Generic OIDC providers`, before the per-provider recipes:

| Limitation | Detail | Why it is Entra-shaped |
|------------|--------|------------------------|
| kid selection is Entra-only | the client picks the assertion signing key by `kid` from the IdP's JWKS; Entra publishes stable kids | non-Entra JWKS may rotate/omit kid; not generalised in v3.18 |
| assertion lifetime may exceed IdPs' 300 s cap | the cert-mode client assertion is minted with a fixed lifetime that some IdPs reject above 300 s | Entra tolerates it; others may not |
| PS256 is the only assertion alg | `private_key_jwt` signing is PS256-only | Entra accepts PS256; IdPs wanting RS256 are unsupported |
| Google `private_key_jwt` unsupported | Google's token endpoint does not accept `private_key_jwt` | Google-advertised `token_endpoint_auth_methods_supported` has no `private_key_jwt` `[VERIFIED: curl 2026-12-02 → ["client_secret_post","client_secret_basic"]]` |

Plus one prose line: **`prompt=select_account` is hardcoded** in the authorize request for every mode; harmless to Google/Authentik (they ignore or honour it), kept to preserve Entra byte-identity. Document, do not change (deferred).

---

## 6. Wiki map (DOCS-03, D-141-6/8/11)

Both pages are mirrored 1:1 — same front matter keys, same `order: 3`, same section slugs, same heading ordinals `[VERIFIED: grep -nE '^#{1,4} ' on both files]`. Any insert must land at the **same ordinal in both languages** or the pages drift.

### 6.1 EN page — `docs/wiki/en/deploy-sso-oidc.md`

| Line | Content |
|------|---------|
| `:1`–`:7` | front matter: `title: SSO / OIDC (Three-Mode Operator Guide)`, `section: developer-guide`, `order: 3`, `lang: en`, `slug: deploy-sso-oidc` |
| `:9` | `<!-- Derived from docs/DEPLOY.md §5 … canonical lives there … -->` |
| `:11` | `# SSO / OIDC (Three-Mode Operator Guide)` |
| `:13`–`:17` | intro; **FENCE sentence at `:16`–`:17`**: "This mode disclosure lives in the documentation and the boot log only — never in the UI." |
| `:19` | screenshot image |
| `:28` | `## Choosing a mode` |
| `:54` | `## Activation rule` (stale base-set sentence — see §6.4) |
| `:62` | `## Boot-time validation (fail-closed)` |
| `:77` | `## Azure Portal app registration (common to every mode)` |
| `:107` | `## Every operator `OIDC_*` variable` (env matrix — **add `OIDC_ISSUER_URL` here**) |
| `:124` | `## Why PKCE always` |
| `:134` | `## Single-process flow state (multi-instance limitation)` |
| `:145` | `## SSO-only mode (`OIDC_SSO_ONLY=true`)` |
| `:157` | `## Linking policy — verified email required` |
| `:176` | `## Diagnosing a failed exchange` |
| `:216` | `## Credential rotation` (+ `###` Secret `:222`, Cert `:233`, pkce `:243`) |
| `:247` | `## Smoke-test checklist` |
| `:276` | `## Entra group mapping` (last section) |

### 6.2 FR page — `docs/wiki/fr/deploy-sso-oidc.md`

Mirrored: H1 `:11`; **FENCE `:17`–`:18`** ("…la divulgation de mode vit dans la documentation et le log de boot … jamais dans l'interface"); `## Choisir un mode` `:29`; `## Règle d'activation` `:58`; `## Validation au boot (fail-closed)` `:67`; `## Enregistrement de l'application dans le portail Azure (commun à chaque mode)` `:82`; `## Toutes les variables opérateur `OIDC_*`` `:114`; `## Pourquoi PKCE toujours` `:131`; `## État de flux mono-processus (limitation multi-instance)` `:142`; `## Mode SSO uniquement (…SSO_ONLY=true)` `:152`; `## Politique de liaison — e-mail vérifié requis` `:164`; `## Diagnostiquer un échange en échec` `:185`; `## Rotation des identifiants` `:227` (+ `### Rotation du secret` `:234`, `### Rotation du certificat` `:245`, `### Mode pkce` `:256`); `## Liste de contrôle smoke-test` `:260`; `## Mapping de groupes Entra` `:293`.

### 6.3 Where the generic summary goes

Insert **one new `##` section per language** at the **same ordinal**: immediately after the env-var section and before the "Why PKCE" section.

- EN: between `:107-123` (`## Every operator OIDC_* variable`) and `:124` (`## Why PKCE always`) → place before line `:124`.
- FR: between `:114-130` and `:131` (`## Pourquoi PKCE toujours`) → place before line `:131`.

Proposed EN heading: `## Generic OIDC providers (Google, Okta, Keycloak, Authentik)`. FR heading: `## Fournisseurs OIDC génériques (Google, Okta, Keycloak, Authentik)`. Content = the rules (literal `email_verified`, `OIDC_TRUST_TENANT_EMAIL` no-effect, groups UNMAPPED, Entra-only AADSTS) + one link per provider to `docs/DEPLOY.md` (`[DEPLOY.md → Google](../../DEPLOY.md)` style or a plain relative path — match the page's existing link style). Do **not** restate the recipes (D-141-6: wiki is a summary + links).

Also add `OIDC_ISSUER_URL` to the wiki env-var coverage — both pages must name it (WIKI-03, §6.5), and the activation-rule section in both pages should be updated to the dual-selector for accuracy (§6.4).

### 6.4 The wiki's own activation sentence (accuracy, not test-pinned)

EN `:54-60` and FR `:58-…` still carry the **stale** base-set wording verbatim from DEPLOY `[VERIFIED: docs/wiki/en/deploy-sso-oidc.md:56-58 — "SSO turns on only when `OIDC_ENABLED=true` **and** the base set (`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) is present."]`. **No test pins this** — `grep -rn "base set" test/` returns only `oidc-docs.test.mjs:109/114/220/221` (DEPLOY + .env.example), never the wiki `[VERIFIED: grep 2026-12-02]`. So updating it is safe and required for fidelity: after DEPLOY says "exactly one of…", a wiki that still says "the base set" contradicts the canonical page and is a defect under the page's own derived-from comment. Update both languages in the same commit as the DEPLOY rewrite (D-141-7's spirit; D-141-8 authorises companion accuracy fixes).

### 6.5 WIKI-03 census — the one automatic cross-file requirement

`[VERIFIED: test/wiki-validation-134.test.mjs:209-229]`

```js
const DEPLOY = read('docs', 'DEPLOY.md');
const OIDC_VARS = [...new Set(DEPLOY.match(/\bOIDC_[A-Z0-9_]+/g) || [])].sort();
…
assert.ok(OIDC_VARS.length >= 10, …);
…
const missing = OIDC_VARS.filter(v => !body.includes(v));
assert.deepEqual(missing, [], …omits canonical env var(s)…);
const invented = [...new Set(body.match(/\bOIDC_[A-Z0-9_]+/g) || [])].filter(v => !OIDC_VARS.includes(v));
assert.deepEqual(invented, [], …documents env var(s) absent from docs/DEPLOY.md…);
```

Counting `\bOIDC_[A-Z0-9_]+` over today's DEPLOY.md yields **10** vars `[VERIFIED: node -e census 2026-12-02 → OIDC_CLIENT_CERT, OIDC_CLIENT_ID, OIDC_CLIENT_KEY, OIDC_CLIENT_KEY_FILE, OIDC_CLIENT_SECRET, OIDC_ENABLED, OIDC_SCOPES, OIDC_SSO_ONLY, OIDC_TENANT_ID, OIDC_TRUST_TENANT_EMAIL]`. The moment `OIDC_ISSUER_URL` appears in DEPLOY.md the set is **11**, and **both** `docs/wiki/{en,fr}/deploy-sso-oidc.md` must contain the literal string `OIDC_ISSUER_URL`. Because the `invented` direction is also asserted, the four recipes must not name any `OIDC_*` token that DEPLOY.md does not define (e.g. do not write `OIDC_CLIENT_CERT_FILE` in a recipe unless DEPLOY already carries it — it does, but be deliberate).

The AADSTS census is the second half: `deployCodes = [...new Set(DEPLOY.match(/AADSTS\d+/g))]`, `>= 5`, and every code must appear in both pages `[VERIFIED: test/wiki-validation-134.test.mjs:231-243]`. Keeping the AADSTS table in DEPLOY (under Entra) and leaving the existing wiki tables untouched satisfies it; if a new AADSTS code is added to DEPLOY, it must be mirrored into both wiki pages in the same commit.

### 6.6 WIKI-15 FENCE + heading-depth safety

The FENCE assertions read fixed substrings on whitespace-normalised text `[VERIFIED: test/wiki-phase-gate.test.mjs:544-561]`:

```js
const SSO_PAGE = { en: 'deploy-sso-oidc.md', fr: 'deploy-sso-oidc.md' };
const flat = s => s.replace(/\s+/g, ' ');
…
en.includes('mode disclosure lives in the documentation and the boot log only')
en.includes('never in the UI')
fr.includes('divulgation de mode vit dans la documentation et le log de boot')
/jamais dans l[’']interface/.test(fr)
```

These are **intro-sentence** assertions; the intro is not part of the restructure, so they survive as long as the intro is not edited. **Do not touch `:16-17` (EN) / `:17-18` (FR).** The three `SSO_UI_PROBES` negative controls `[VERIFIED: :565-578]` forbid any page claiming the mode is visible in the UI — a generic section must not say "the UI shows the provider" etc.

**Adding `#####` headings is safe.** The renderer accepts `#{1,6}` `[VERIFIED: src/core/wiki-md.js:179 — `const HEADING_RE = /^(#{1,6})\s+(.*)$/;`]` and emits `<h5>` `[VERIFIED: src/core/wiki-md.js:326-336]`. The search index only harvests `<h[1-4]>` for its `headings[]` field `[VERIFIED: src/core/wiki-site.js:163-174 — `const re = /<h[1-4][^>]*>/g;`]`, so an `h5` is rendered and linkable but does **not** appear as a search-heading entry. No test asserts a page's heading depth or an exact `headings[]` list for this page, so `#####` recipes neither break rendering nor the search index. (If a future search-quality test wanted H5s indexed, that is a code change — out of scope.)

### 6.7 Rapid gate after the wiki edit

```sh
node --test test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs test/wiki-screenshots.test.mjs
```

Expect: WIKI-03/15/16 green; the **pre-existing** WIKI-01 red (the untracked `docs/draft-sso-generic-idp.md` is unclassified) persists — it is accepted and must **not** be "fixed" by classifying or deleting the draft (STATE.md watch item) `[VERIFIED: node --test test/wiki-validation-134.test.mjs 2026-12-02 → actual ['draft-sso-generic-idp.md'] vs expected []]`.

---

## 7. `.env.example` — insertion points and adjacency constraints (DOCS-01, D-141-7)

The SSO block is `:159`–`:201` `[VERIFIED: .env.example:159-201, read this session]`:

| Line | Content |
|------|---------|
| `:159` | `# ---- Single sign-on with Microsoft Entra (optional) ----` |
| `:160` | `# SSO turns on only when OIDC_ENABLED=true AND the base set (OIDC_TENANT_ID,` |
| `:161` | `# OIDC_CLIENT_ID) is present. A partial base set is treated exactly like a` |
| `:162`–`:172` | …mode-selection comment ending `# "Optional: single sign-on with Microsoft Entra".` |
| `:175` | `OIDC_ENABLED=false` |
| `:176` | `OIDC_TENANT_ID=` |
| `:177` | `OIDC_CLIENT_ID=` |
| `:178`–`:183` | credential comments (`pkce`/`secret`/`cert`) |
| `:184` | `OIDC_CLIENT_SECRET=` |
| `:185`–`:188` | commented `_FILE` / CERT / KEY variants |
| `:189`–`:191` | `# true = password sign-in is closed; the Microsoft button becomes the only door.` … `OIDC_SSO_ONLY=false` |
| `:192`–`:198` | `OIDC_TRUST_TENANT_EMAIL` comment block (7 lines) |
| `:199` | `OIDC_TRUST_TENANT_EMAIL=false` |
| `:200` | `# Default "openid profile email"; rarely needs changing.` |
| `:201` | `OIDC_SCOPES=` |

### 7.1 Two hard adjacency constraints

1. **`OIDC_TRUST_TENANT_EMAIL` comment block must remain directly above the variable.** The test regex `/(?:^|\n)(#[^\n]*\n)+OIDC_TRUST_TENANT_EMAIL=/` requires one-or-more comment lines then the variable, with nothing in between `[VERIFIED: test/oidc-docs.test.mjs:76-77]`. An insert **between** `:198` and `:199` breaks it. Insert `OIDC_ISSUER_URL` **above** the `OIDC_TRUST_TENANT_EMAIL` comment block, not inside it.
2. **The activation comment's line break is pinned.** `oidc-docs:218-222` matches `/SSO turns on only when OIDC_ENABLED=true AND the base set \(OIDC_TENANT_ID,\s*\n# OIDC_CLIENT_ID\) is present/` — note the literal `\s*\n# `. When the comment is rewritten to the dual-selector (D-141-7), **both** the comment and this regex change together (§4.1 A2); the new comment's wrapping must be mirrored exactly in the updated regex.

### 7.2 Recommended edit shape

```
# ---- Single sign-on with OIDC (optional) ----            (<- neutralise header, :159; no test pins it)
# SSO turns on only when OIDC_ENABLED=true AND exactly one
# identity selector is set: OIDC_TENANT_ID (Microsoft Entra)
# or OIDC_ISSUER_URL (any standard OIDC provider). Both set
# -> boot refusal (fail-closed); neither -> SSO off. A partial
# selector is treated exactly like a disabled one. The credential
# variable only SELECTS the token-endpoint auth mode — it is not
# required for activation:
#   no credential            -> pkce (documented default, …)
#   OIDC_CLIENT_SECRET(+_FILE) -> secret
#   OIDC_CLIENT_CERT(+_FILE) + OIDC_CLIENT_KEY(+_FILE) -> cert
# …0600 / boot-refusal lines (unchanged)…
# Full walkthrough in DEPLOY.md → "Optional: single sign-on (OIDC)".
# Redirect URI to register: https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
OIDC_ENABLED=false
# Microsoft Entra: the tenant ID (one of the two selectors).
OIDC_TENANT_ID=
# Generic OIDC: the issuer URL (the other selector) — when set,
# OIDC_TENANT_ID must be empty. Examples:
#   Google     https://accounts.google.com
#   Okta       https://<your-org>.okta.com
#   Keycloak   https://<host>/realms/<realm>
#   Authentik  https://<host>/application/o/<slug>/     (trailing slash accepted)
#   Auth0      https://<tenant>.auth0.com/              (trailing slash)
OIDC_ISSUER_URL=
OIDC_CLIENT_ID=
… (rest unchanged, including the contiguous TRUST_TENANT_EMAIL block) …
```

Insertion point for the examples + `OIDC_ISSUER_URL=`: **between `OIDC_TENANT_ID=` (`:176`) and `OIDC_CLIENT_ID=` (`:177`)** or immediately after `OIDC_CLIENT_ID=` (`:177`) and before the credential comments (`:178`). Either keeps the TRUST block intact. Put `OIDC_CLIENT_ID=` immediately after `OIDC_ISSUER_URL=` so the two selectors read as a pair.

**The five issuer examples are DOCS-01's explicit requirement.** Their values come from §2/§3; the Authentik and Auth0 lines must show the trailing slash truthfully.

**Also update the DEPLOY cross-reference in the comment** (`:172` says `"Optional: single sign-on with Microsoft Entra"`) to the new section title, or the pointer 404s mentally. `.env.example:159` header "Single sign-on with Microsoft Entra" is **not** test-pinned `[VERIFIED: grep -rn "Single sign-on" test/ → no hits]`, so neutralising it is safe (agent discretion).

---

## 8. Live smoke-test design (VERIFY-02, D-141-2/3/4/5/13)

The operator runs everything; the agent writes the checklist. The checklist must be executable without the agent, must never ask for a credential, and must produce **recorded evidence**, not a claim of success. Everything below is grounded in shipped code so each evidence item is a real, observable signal.

### 8.1 Signals the app actually emits (verified)

| Signal | Source | Exact form |
|--------|--------|-----------|
| Boot mode line | `oidc.js:530` `[VERIFIED: `if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);`]` | `oidc: mode=<pkce\|secret\|cert> idp=generic` |
| Generic trust-flag notice | `oidc.js:536` `[VERIFIED: `log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode');`]` | only when `idp=generic` **and** the flag is truthy |
| Flow-state line | `server.js:409` `[VERIFIED: `if (OIDC.enabled) logInfo('oidc: flow state in-memory (single-process)');`]` | `oidc: flow state in-memory (single-process)` |
| Config probe | `server.js:6858` `/api/config`; `:6867` `oidcEnabled`; `:6875` `oidcMode` `[VERIFIED]` | `{"oidcEnabled":true,…,"oidcMode":"secret"}` |
| Redirect URI | `server.js:6899` `[VERIFIED: `const redirectUri = `${appBase(req)}/api/auth/oidc/callback`;`]`, `appBase` = `APP_URL \|\| publicBase(req)` `[VERIFIED: server.js:6413-6415]` | `<origin>/api/auth/oidc/callback` |
| Failure outcome | callback catch `[VERIFIED: server.js — `res.writeHead(302, { Location: '/login?sso=error' });`]` | 302 → `/login?sso=error` (generic, cause-free — never a JSON error) |
| Discovery `issuer` compare | `oidc.js:555` `[VERIFIED: `if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');`]` | exact string equality |
| id_token `iss` compare | `oidc.js:464` `[VERIFIED: `if (claims.iss !== issuer) return { ok: false, reason: 'iss' };`]` | exact string equality, post-signature |

**Consequence for the checklist:** a sign-in can fail at **two** exact-compare points (discovery `issuer`, then id_token `iss`). The configured `OIDC_ISSUER_URL` must byte-match **both**. This is why the artifact records the configured value, the discovery value and the token `iss` side by side (§9).

### 8.2 Pre-flight (run before §1 prose is written — this is Wave 0)

The **trailing-slash probe** in §1.5 is the first task of the phase, not the last. If it shows Authentik 404s the doubled path, the whole "docs-only" boundary is in question and the owner must rule (D-141-13(c)). Do not write five pages of recipes first.

Google discovery sanity (proves the recipe's documented contract):

```sh
curl -s https://accounts.google.com/.well-known/openid-configuration \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);console.log(JSON.stringify({issuer:d.issuer,methods:d.token_endpoint_auth_methods_supported,pkce:d.code_challenge_methods_supported},null,2))})'
```

### 8.3 Per-provider checklist skeleton (operator-facing, credential-free)

Each provider section has the same six steps; only step 2 (IdP app creation) differs.

1. **Configure the throwaway instance.** Copy `.env.example` → `.env`, set `OIDC_ENABLED=true` and **exactly one** selector:
   - Authentik: `OIDC_ISSUER_URL=http://127.0.0.1:<port>/application/o/<slug>/` (loopback + path — D-141-4; `validateIssuerUrl` accepts it `[VERIFIED: oidc.js:221-243]`).
   - Google: `OIDC_ISSUER_URL=https://accounts.google.com`; `OIDC_CLIENT_SECRET=<secret>` (Google Web client needs it — D-141-5).
   - Leave `OIDC_TENANT_ID` empty. Set `OIDC_CLIENT_ID`, mode credential as chosen.
2. **Create the IdP client** per §2/§3; register redirect URI = the **exact origin** you will type (see 8.4).
3. **Boot and capture the mode line:** `docker compose logs projects | grep "oidc: mode="` → expect `idp=generic`, and `mode=` matching the credential you set.
4. **Probe discovery** from the host:
   ```sh
   curl -s "$OIDC_ISSUER_URL/.well-known/openid-configuration" \
     | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).issuer)))'
   ```
   Record the printed `issuer` verbatim (quotes, slash and all). It must equal `OIDC_ISSUER_URL` byte-for-byte.
5. **Sign in in a browser** to `/login`, click the SSO button, complete the IdP login. Success = land signed-in in the app; failure = `/login?sso=error`.
6. **Decode the id_token** from the IdP (either from the browser devtools token exchange or the IdP's event log) and record `iss`, `aud`, the JSON **type** of `email_verified`, and the linking/JIT outcome. Redact `sub`, `email`, and any secret.

### 8.4 The redirect-URI trap (put this in bold in the checklist)

`http://localhost:3000` and `http://127.0.0.1:3000` are different strings to every provider's allowlist, and `appBase` uses `APP_URL` when set `[VERIFIED: server.js:6413-6415]`. The checklist must say: **register the exact origin you type in the browser, or set `APP_URL` to that origin and restart.** Authentik at loopback must use `http://127.0.0.1:<port>` consistently (D-141-4). Google allows loopback HTTP redirects for Web clients `[CITED: developers.google.com/identity/protocols/oauth2/web-server — "Localhost URIs (including localhost IP address URIs) are exempt from this rule"]`.

### 8.5 `email_verified` evidence

- **Present-true path (required):** record that the token carried `email_verified === true` and that linking/JIT succeeded.
- **Absent path (only if the IdP exposes it without reconfiguration):** record `email_verified` absent and the resulting refusal (`/login?sso=error`) — do **not** reconfigure an IdP just to produce this; if producing it requires changing the IdP, skip it and say so.
- **Authentik:** the default is `false` (≥2025.10) `[CITED: docs.goauthentik.io … "Email scope verification"]`; the recipe's property-mapping (§3) must be applied **before** step 5 or the happy path cannot link. Record the mapping name/expression applied (no secret).

### 8.6 What cannot be proven without a browser (state explicitly in the artifact)

- That the SSO button appears only when config is complete (it is server-rendered; a `curl /login | grep` can corroborate its presence, but "appears only when complete" needs a disabled-config run too).
- The interactive IdP sign-in itself and the resulting session cookie.
- That `prompt=select_account` is harmless on each provider (observable only by completing the flow).

Everything else (boot line, discovery issuer, config probe, token claims) is capturable by command and belongs in the artifact verbatim.

---

## 9. `141-SMOKE.md` artifact (D-141-3) + link from `141-VERIFICATION.md`

**Location:** `.planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-SMOKE.md`. Never in `docs/` — a new `docs/` file trips the WIKI-01 triage test (every `docs/` entry must be classified in `134-TRIAGE.md`) `[VERIFIED: test/wiki-validation-134.test.mjs:64-76 → actual ['draft-sso-generic-idp.md'] vs [] on the pre-existing red]`.

### 9.1 Required fields (per provider, two blocks)

```markdown
## Google (secret mode) — <date/time, operator initials>

| Field | Recorded value |
|-------|----------------|
| Provider | Google |
| Issuer configured (`OIDC_ISSUER_URL`) | `https://accounts.google.com` |
| Discovery `issuer` (byte-exact) | `…` |
| id_token `iss` (byte-exact) | `…` |
| App base URL | `http://localhost:<port>` |
| Mode | `secret` |
| Non-secret OIDC_* set | OIDC_ENABLED, OIDC_ISSUER_URL, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET(present, value withheld), OIDC_SCOPES |
| Boot log line | `oidc: mode=secret idp=generic` |
| id_token payload (redacted) | `{ "iss": "…", "aud": "…", "email_verified": true, "exp": "…" }` |
| Linking / JIT outcome | linked existing account / JIT-provisioned / refused |
| email_verified behavior | present, literal `true` (type boolean) — linked |
| Failure path observed? | e.g. `email_verified:false` → `/login?sso=error` (if exercised) |
| Notes | e.g. trailing-slash: discovery `issuer` had/had no slash |

## Authentik (pkce or secret) — <date/time, operator initials>
(same fields; issuer `http://127.0.0.1:<port>/application/o/<slug>/`; add the Wave-0
 double-slash probe result and the property-mapping applied)
```

### 9.2 Redaction rules (put at the top of the file)

- **Never** record: client secrets, private keys, cert material, session cookies, full `sub`/`email` values, the raw id_token string.
- **Always** record: `iss`, `aud` (client ID is non-secret), the JSON **type** of `email_verified` (boolean vs string — Google's docs show it as a string in a sample, §2/P6), `exp` shape, the discovery `issuer` string, the boot log line, the outcome.
- Redact `sub`/`email` to a prefix + length (e.g. `sub: "104…(28 chars)"`); never paste the full value.

### 9.3 How `141-VERIFICATION.md` links it

`141-VERIFICATION.md` carries a short `## Live smoke (VERIFY-02)` section that:
- states PASS/FAIL per provider with a one-line verdict,
- **links** `141-SMOKE.md` (`[141-SMOKE.md](./141-SMOKE.md)`) and does **not** duplicate the tables (D-141-3),
- records the date and the authenticating operator,
- for any FAIL, classifies (a) setup / (b) claim-mapping / (c) product defect per D-141-13 and, for (c), the escalation note (the phase stops; `oidc.js`/`server.js` are not patched here).

A green `node --test` run proves the **docs** contracts, not the smoke. The smoke is only proven by the recorded fields above; if `141-SMOKE.md` is missing or has empty issuer/token fields, VERIFY-02 is NOT satisfied regardless of test status.

---

## Architecture Patterns

### 10.1 The governing pattern: canonical page + derived page + contract test

This repo does not treat docs as prose — it treats them as a **contract with a test**. The pattern is already in place and this phase must follow it, not invent a new one:

```
docs/DEPLOY.md                     ← canonical (source of truth)
   │  (derived-from comment)
   ▼
docs/wiki/{en,fr}/deploy-sso-oidc.md  ← derived, 1:1 EN/FR, links back
   │  (parsed by tests)
   ▼
test/oidc-docs.test.mjs            ← pins DEPLOY + .env.example wording
test/wiki-validation-134.test.mjs  ← census: every OIDC_* / AADSTS in DEPLOY ⊆ both wiki
test/wiki-phase-gate.test.mjs      ← FENCE + no-UI-disclosure negative controls
```

**Rule that follows:** never add a fact to a derived page that the canonical page lacks (the `invented` census direction forbids it), and never add a canonical fact without mirroring it into both derived pages (the `missing` census direction forbids that). The test is the fence; prose drafters must run it, not trust their memory.

### 10.2 Recommended edit structure (per-task files)

```text
.env.example                                   # SSO block :159-201 (selector pair + examples)
docs/DEPLOY.md                                 # §5 :339-600 restructure (canonical recipes)
docs/wiki/en/deploy-sso-oidc.md                # + generic section + OIDC_ISSUER_URL + activation fix
docs/wiki/fr/deploy-sso-oidc.md                # mirrored 1:1
docs/wiki/en/deploy-quickstart.md              # :131 provider-neutral (D-141-8)
docs/wiki/fr/deploy-quickstart.md              # FR equivalent (D-141-8)
README.md                                      # :27 provider-neutral (D-141-8)
test/oidc-docs.test.mjs                        # 2 rewrites + new pins (DOCS-04/COMPAT-04)
.planning/phases/141-…/141-SMOKE.md            # evidence artifact (D-141-3)
.planning/phases/141-…/141-VERIFICATION.md     # links the smoke (updated)
.planning/REQUIREMENTS.md, .planning/ROADMAP.md# VERIFY-02 amendment (D-141-1/4)
```

No source file (`oidc.js`, `server.js`, mock) appears here — that is the phase boundary (D-141-12).

### 10.3 Pattern — a doc-contract pin (copy the file's existing style)

`[VERIFIED: test/oidc-docs.test.mjs shape — fixtures at :24-27, `assert.match`/`assert.doesNotMatch` throughout]`

```js
const deploy = read('docs', 'DEPLOY.md');
const envExample = read('.env.example');

test('DEPLOY.md generic OIDC section: dual selector + fix-it-at-the-IdP rule', () => {
  assert.match(deploy, /#### Generic OIDC providers/, 'the generic subsection exists');
  assert.match(deploy, /exactly one of `OIDC_TENANT_ID` .* `OIDC_ISSUER_URL`/s, 'dual selector stated');
  assert.match(deploy, /fix it at the IdP/i, 'the email_verified remedy pointer');
  assert.doesNotMatch(deploy, /OIDC_TRUST_TENANT_EMAIL` (is|will be) (honou?red|used) in generic/i, 'trust flag is not claimed to work in generic mode');
});
```

Keep each `test()` to one contract area (the file's convention). Avoid two-space literals in regexes (`no-regex-spaces` is a live lint rule — see P4).

### 10.4 Anti-patterns to avoid

- **Duplicating a recipe in the wiki.** The wiki must *summarise and link*, not restate steps — a second copy is a second source of truth and the `missing`/`invented` census is the only thing that catches drift, and only for `OIDC_*`/AADSTS names, not prose.
- **"Normalising" the issuer everywhere.** If the §1 fix lands, strip the slash **only** for the discovery request. Normalising `config.issuer` would break the discovery `===` compare (`oidc.js:555`) and the id_token `iss` compare (`oidc.js:464`) for providers that publish the slash (Auth0). This is a security constant, not a formatting detail.
- **Adding a file to `docs/` for the smoke.** It is a phase artifact; `docs/` is triage-gated.
- **Rewriting an Entra-behaviour pin to make room.** Only the two activation assertions change (§4.1). The other twelve are load-bearing.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Enumerating OIDC vars for the wiki | A hand-kept list in each wiki page | The `WIKI-03` census over `docs/DEPLOY.md` (`test/wiki-validation-134.test.mjs:209`) | The census derives from the canonical page; a hand list drifts silently and the test already enforces both directions |
| Proving a live sign-in | A mocked e2e or a green unit test | The operator's recorded `141-SMOKE.md` fields (§9) | A unit test cannot authenticate against a real IdP; only recorded `iss`/`aud`/`email_verified`/outcome can |
| Probing a provider's discovery contract | A bespoke Node harness | `curl … \| node -e '…JSON.parse…'` one-liners (§8.2) | No new runtime artifact; the operator can read and re-run the command |
| Determining a provider's issuer form | Guessing from memory | The verified §2 table (fetched today) + the operator's own discovery fetch | Issuer strings are exact-match security values; a guessed slash breaks auth |
| Trailing-slash handling in the join | Provider-specific special-cases | One generic `replace(/\/$/, '')` on the discovery URL only (§1.6) | The validator already bounds it to ≤1 slash; a per-provider branch is more code and more risk |

**Key insight:** in a docs phase the "code" is the test. Every fact you would be tempted to hard-code in prose already has, or should have, a derived-checkable source. Build the check, not the list.

---

## Common Pitfalls

### P1 — The trailing-slash discovery join (highest risk; may reopen the phase boundary)
**What goes wrong:** an operator configures `OIDC_ISSUER_URL` with a trailing slash (Authentik and Auth0 both publish one). `ensureDisco` fetches `${issuer}/.well-known/…` → `//.well-known/…`. Some IdPs 404 it.
**Why:** the validator preserves one trailing slash `[VERIFIED: oidc.js:239-242]`; the join blindly concatenates `[VERIFIED: oidc.js:554]`; specs mandate stripping it `[CITED: RFC 8414 §3.1, OIDC Discovery §4.1]`.
**Avoid:** run the Wave-0 probe (§1.5) before writing prose. If Authentik 404s, escalate — do not silently work around it in the docs. The minimal correct fix is §1.6.
**Warning signs:** `/login?sso=error` immediately after clicking the button; server log `oidc discovery issuer mismatch`; a discovery curl to the `//` path returning 404.

### P2 — Two exact `===` compares, not one
**What goes wrong:** you trim the configured issuer to "make discovery work", then the id_token fails.
**Why:** `doc.issuer !== config.issuer` `[VERIFIED: oidc.js:555]` **and** `claims.iss !== issuer` `[VERIFIED: oidc.js:464]` are both exact. Auth0 publishes `https://tenant.auth0.com/` (slash) → trimming the config breaks both.
**Avoid:** change only the discovery **request URL**, never `config.issuer`. Record configured vs discovery vs token `iss` separately in `141-SMOKE.md`.

### P3 — WIKI-03 census is bidirectional and auto-triggers
**What goes wrong:** you add `OIDC_ISSUER_URL` to DEPLOY.md and forget one wiki language, or a recipe names a var DEPLOY lacks.
**Why:** `missing` and `invented` are both asserted `[VERIFIED: test/wiki-validation-134.test.mjs:224-227]`; the set is computed from DEPLOY at runtime.
**Avoid:** add `OIDC_ISSUER_URL` to **both** wiki pages in the same commit as the DEPLOY edit; run `node --test test/wiki-validation-134.test.mjs` after.

### P4 — Pre-existing lint clusters — add none
**What goes wrong:** editing nearby lines introduces a new lint failure, muddying the gate.
**Why:** `no-regex-spaces` already fires at `test/oidc-docs.test.mjs:200` and `:206`; `preserve-caught-error` at `oidc.js:175/:177` `[VERIFIED: phase 140 summary / STATE.md]`.
**Avoid:** do not touch those lines; write `\s\s`/`\s*` instead of literal double spaces in any new regex. The docs phase does not touch `oidc.js` at all.

### P5 — The accepted WIKI-01 red is not yours to fix
**What goes wrong:** you "helpfully" classify or delete `docs/draft-sso-generic-idp.md` to turn the suite green.
**Why:** the draft is untracked and unclassified; WIKI-01 asserts `docs/` triage completeness and is **expected red** `[VERIFIED: node --test test/wiki-validation-134.test.mjs → actual ['draft-sso-generic-idp.md'] vs expected []]`.
**Avoid:** leave it. Report the suite as "1 accepted fail (WIKI-01)". Never add a `docs/` file (including the smoke) that would add a second unclassified entry.

### P6 — Google's `email_verified` sample is a string
**What goes wrong:** the smoke records `email_verified: "true"` and assumes success; the shipped check is `claims.email_verified === true` (boolean).
**Why:** Google's docs sample shows the claim as a string `[CITED: developers.google.com/identity/openid-connect/openid-connect]`; the linking policy is claim-literal `[VERIFIED: oidc.js:261-267]`.
**Avoid:** record the JSON **type**, not just the value, in `141-SMOKE.md`; if it is a string, that is a finding to classify (likely (c) or a doc-note), not a pass.

### P7 — Authentik defaults `email_verified` to false (≥2025.10)
**What goes wrong:** the happy path refuses to link on a clean Authentik install and the operator concludes the app is broken.
**Why:** default changed in 2025.10 `[CITED: docs.goauthentik.io … "Email scope verification"]`; generic linking is claim-literal.
**Avoid:** the Authentik recipe must place the property-mapping step (§3) **before** the sign-in step, and the checklist must repeat it. This is the documented "fix it at the IdP" remedy, not a product bug.

### P8 — Authentik "global" issuer mode is incompatible with generic mode
**What goes wrong:** operator switches Issuer mode to "same identifier for all providers" and discovery breaks.
**Why:** global mode publishes `https://authentik.company/` as `iss` but serves discovery only under `/application/o/<slug>/…` `[CITED: docs.goauthentik.io OAuth2 provider → Global issuer mode]`.
**Avoid:** the recipe must say "leave Issuer mode on the default (per-provider)".

### P9 — `localhost` ≠ `127.0.0.1` in redirect allowlists
**What goes wrong:** the app sends `http://localhost:3000/api/auth/oidc/callback` but the IdP only allowlisted `http://127.0.0.1:3000/...`.
**Why:** `appBase` derives from `APP_URL` or the request host `[VERIFIED: server.js:6413-6415, 6899]`; providers compare strings exactly.
**Avoid:** the checklist says register the exact origin typed, or set `APP_URL` and restart.

### P10 — Group-mapping heading demotion and anchor
**What goes wrong:** the TOC `#entra-group-mapping` link 404s after the restructure.
**Why:** demoting `#### Entra group mapping` → `##### Entra group mapping` keeps the text (and thus the GitHub slug) identical — the link survives **only if the text is unchanged**.
**Avoid:** keep the heading text `Entra group mapping` verbatim; only change the `#` count.

### P11 — The activation sentence is pinned **twice** and is line-break sensitive
**What goes wrong:** you rewrite the DEPLOY sentence but the `.env.example` copy still fails, or the regex no longer matches because of a re-wrap.
**Why:** `oidc-docs:109/114` (DEPLOY) and `:220` (`.env.example`) pin it; `:220` matches `,\s*\n# ` literally.
**Avoid:** change the comment **and** its regex in the same commit; keep the wrap identical between the comment and the new regex (§4.1 A1/A2).

### P12 — The wiki activation sentence is unpinned and will silently drift
**What goes wrong:** DEPLOY says "exactly one of…", the wiki still says "the base set" — a factual contradiction no test catches.
**Why:** no test pins the wiki activation wording (`grep "base set" test/` hits only `oidc-docs`).
**Avoid:** update EN `:54-60` and FR `:58-…` in the same commit (§6.4); verify by eye, since no gate will.

### P13 — Adding `OIDC_ISSUER_URL` to DEPLOY forces it into both wiki languages *and* the matrix
**What goes wrong:** the env matrix test enumerates nine vars; you add a tenth row but forget the wiki, or vice versa.
**Why:** matrix test is additive-safe `[VERIFIED: :144-152]`; the census is not.
**Avoid:** treat "add the var" as a four-surface edit: DEPLOY matrix row + DEPLOY prose + EN wiki + FR wiki. Run both `oidc-docs` and `wiki-validation-134`.

### P14 — AADSTS table is Entra-only but the census still mirrors it
**What goes wrong:** you scope the AADSTS table "Entra-only" and delete it from the wiki, or add a new code to DEPLOY without mirroring.
**Why:** `deployCodes >= 5` and every code must appear in both wiki pages `[VERIFIED: :231-243]`.
**Avoid:** keep the table in DEPLOY; if a code is added/removed there, mirror both wiki pages in the same commit.

### P15 — `/tmp` fixture pollution can spuriously fail the backup-scheduler suite
**What goes wrong:** the full-suite gate fails on `projects-*` dirs left in `/tmp` by earlier runs — unrelated to this phase.
**Why:** known environment noise (STATE.md watch item).
**Avoid:** run the phase gate with `TMPDIR=/dev/shm` or clear stale `/tmp/projects-*` first; report the suite result with that context.

### P16 — `prompt=select_account` is hardcoded — document, don't "fix"
**What goes wrong:** a recipe author "corrects" the authorize URL.
**Why:** it is hardcoded to preserve Entra byte-identity (deferred).
**Avoid:** document it as a known generic quirk in the COMPAT-04 section (D-141-9); no code change.

---

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | Authentik 404s a doubled-slash discovery path (`/application/o/<slug>//.well-known/…`) | §1.4, §2, §8.2 | HIGH — if it actually 200s (e.g. a proxy merges slashes), the trailing-slash concern is moot for Authentik and the Wave-0 probe simply confirms "ship as-is". The probe (§1.5) settles it; do not plan around the deduction alone. |
| A2 | Okta omits `email_verified` from the ID token by default | §2 | MEDIUM — if Okta does emit it, the recipe's "add an ID-token claim on a custom AS" step is unnecessary. Verify against the operator's own token during the smoke; do not assert absence in prose. |
| A3 | Keycloak's default `email_verified` reflects the user's "Email verified" flag | §2 | LOW/MEDIUM — the recipe says "set Email verified = ON" rather than claiming a default; the smoke records the observed value. |
| A4 | Google emits `email_verified` as a JSON boolean in the real token (docs sample shows a string) | §2/P6 | MEDIUM — the smoke records the **type**; if it is a string, that is a finding (likely a doc-note or a (c) product question), not a presumed pass. |
| A5 | The Entra sub-block anchors in §5 are stable | §5 | LOW — every anchor `:346/:370/:376/:390/:434/:442/:451/:461/:467/:473/:478/:501/:517/:544` and the matrix `:422-432` was re-verified this session; only the intra-block step lines `:403/:408/:411` were not individually re-opened (they sit inside `:390-418`). Re-grep before editing. |
| A6 | The OIDC Discovery 1.0 text mirrors RFC 8414 on slash removal | §1.2 | LOW — both were cited; if the OIDC text is challenged, RFC 8414 §3.1 alone carries "MUST be removed". |
| A7 | `curl` is available on the operator's box for the checklist | §8 | LOW — it is how the app is smoke-tested today; if absent, `node -e 'fetch(...)'` is a drop-in. |

**If a high-risk assumption matters to a locked decision, the planner must insert a `checkpoint:human-verify` task.** A1 is already promoted to Wave 0 for exactly this reason.

## Open Questions

1. **Does Authentik's doubled path 404 in the owner's deployment?**
   - What we know: route table + Django matching ⇒ expected 404; specs mandate the strip; Auth0 empirically 404s.
   - Unclear: whether a front proxy merges slashes on the owner's instance.
   - Recommendation: Wave-0 probe (§1.5). If 404, escalate the boundary (D-141-13(c)); if 200, proceed.

2. **Does the owner want the §1.6 one-line code fix inside this phase if the probe fails?**
   - What we know: it is the minimal correct fix and touches one statement.
   - Unclear: D-141-12/§scope lock forbid a code change; only the owner can reopen.
   - Recommendation: present the evidence and the diff shape; let the owner rule. Do not edit `oidc.js` pre-emptively.

3. **Okta org-AS vs custom-AS for the recipe?**
   - What we know: org AS is simpler but cannot be customised for a `email_verified` ID-token claim; custom AS can but needs API Access Management.
   - Recommendation: recipe documents org AS as the default and custom AS as the path when `email_verified` must be added; do not assume which the owner uses.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Tests + app | ✓ | v24.21.0 `[VERIFIED]` | — (`package.json` requires `>=24`) |
| `node:test` | All gates | ✓ | built-in | — |
| `curl` | Probes + smoke | ✓ (used this session) | system | `node -e 'fetch(...)'` |
| `eslint` | Lint gate | ✓ (`npm run lint`) | via devDeps | — |
| Docker Compose | Live smoke runtime | operator-run (not probed here) | — | `node server.js` locally |
| Authentik instance | VERIFY-02 | owner operates (D-141-1) | — | none — both providers are required |
| Google OAuth Web client | VERIFY-02 | owner creates (D-141-5) | — | none — required |

**Missing with no fallback:** the two IdP tenants are prerequisites for VERIFY-02 and are owner-supplied by decision; the phase cannot self-provision them.

---

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` `[VERIFIED: .planning/config.json]` → treated as **enabled**; this section is mandatory.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (built-in, Node v24.21.0) `[VERIFIED]` |
| Config file | none — tests are `test/*.test.mjs`, discovered by the npm script |
| Quick run command | `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs` |
| Full suite command | `TMPDIR=/dev/shm node --test --test-concurrency=2 test/*.test.mjs` |
| Lint | `npm run lint` (watch P4 pre-existing sites) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| DOCS-01 | `.env.example` dual-selector block + 5 issuer examples | doc-contract | `node --test test/oidc-docs.test.mjs` (rewritten `:217-231` + new examples pin) | ✅ (edit) |
| DOCS-02 | DEPLOY.md renamed section, Entra subsection, generic subsection | doc-contract | `node --test test/oidc-docs.test.mjs` (new title/subsection pins) | ✅ (edit) |
| DOCS-03 | Recipes in DEPLOY + wiki summary, EN/FR 1:1 | census + fence | `node --test test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs` | ✅ (edit) |
| DOCS-04 | Existing Entra assertions keep passing; new assertions added | doc-contract | `node --test test/oidc-docs.test.mjs` (12 unchanged stay green + 2 rewritten + new) | ✅ (edit) |
| COMPAT-04 | Limitations table + `prompt=select_account` quirk pinned | doc-contract | `node --test test/oidc-docs.test.mjs` (new table pin) | ✅ (edit) |
| VERIFY-02 | Live Authentik + Google sign-in, evidence recorded | **manual-only** (owner) | n/a — `141-SMOKE.md` fields (§9) | ❌ `141-SMOKE.md` (Wave last) |

**VERIFY-02 is manual-only by design (D-141-2):** the agent cannot authenticate. Its "test" is the presence and completeness of `141-SMOKE.md` (issuer triple-match, redacted token, outcome per provider) plus `141-VERIFICATION.md` linking it. A green unit suite does **not** satisfy it.

### Sampling Rate
- **Per task commit:** the quick run above (touched files at minimum) + `npm run lint`.
- **Per wave merge:** full suite with `TMPDIR=/dev/shm`; record the pass/fail/skip counts and confirm the **only** failure is the accepted WIKI-01 red (P5).
- **Phase gate:** full suite green-except-accepted-WIKI-01 + `npm run lint` + a manual `141-SMOKE.md` completeness check before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] **Wave-0 probe** (§1.5): a recorded `curl` output for Authentik `//` vs `/` and Google discovery. Not a test file — a gate task whose output gates the rest of the phase.
- [ ] Rewrite `test/oidc-docs.test.mjs:106-118` and `:217-231` to the dual-selector (same commit as the DEPLOY/.env edit).
- [ ] Add the new pins (§4.2) as new `test()` blocks in `test/oidc-docs.test.mjs`.
- [ ] Mirror `OIDC_ISSUER_URL` + AADSTS subset into both wiki pages (else WIKI-03 fails) — not a new file, an edit gated by the census.
- [ ] `141-SMOKE.md` template with the §9.1 fields + §9.2 redaction header, created before the smoke run.
- [ ] No framework install needed — `node:test` is built in.

*(Everything else is covered by existing infrastructure; the only genuinely new artifact is `141-SMOKE.md`, which is manual by nature.)*

---

## Security Domain

`security_enforcement` is not disabled (no such key set `false` in `.planning/config.json`), so this section applies. The phase changes no security code — but the docs it writes describe a security surface, and the smoke exercises it. The threats below are what the recipes/checklist must not weaken.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | OIDC authorization-code flow with PKCE; generic `email_verified === true` claim-literal linking `[VERIFIED: oidc.js:261-267]` |
| V3 Session Management | yes | Server-side session after callback; flow state in-memory single-process `[VERIFIED: server.js:409]` |
| V4 Access Control | yes (Entra groups) | Group→workspace mapping on `/governance`; GUID-matched, not display names |
| V5 Input Validation | yes | `validateIssuerUrl` (`oidc.js:221-243`): https except loopback, no query/fragment, ≤1 trailing slash; exact `iss`/`aud`/`nonce` checks |
| V6 Cryptography | yes | Never hand-roll; JWT signature via Node crypto, PS256; cert mode uses `private_key_jwt` with `x5t#S256` |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation (already shipped) |
|---------|--------|---------------------------------------|
| Issuer mix-up / IdP substitution | Spoofing | exact `doc.issuer === config.issuer` `[oidc.js:555]` **and** `claims.iss === issuer` `[oidc.js:464]`; `aud` check |
| Token replay / code interception | Spoofing | PKCE S256 in every mode; single-use code; nonce |
| Open redirect on callback | Tampering | 302 is a fixed `/login?sso=error`; no request-supplied target `[VERIFIED: server.js callback]` |
| Email-verified bypass | Elevation | claim-literal `email_verified === true`; `OIDC_TRUST_TENANT_EMAIL` is Entra-only and ignored in generic mode `[VERIFIED: oidc.js:536]` |
| Credential leak via logs | Information disclosure | boot line is value-free enum only `[VERIFIED: oidc.js:530]`; smoke must redact (§9.2) |

**Doc obligation:** the generic section must state the `email_verified` rule as a **security** rule (fix at the IdP, never assume), and the COMPAT-04 table must not present `cert`-mode gaps as acceptable for any provider that requires them.

---

## Sources

### Primary (HIGH confidence — read/executed this session)
- `oidc.js:221-243, 239-242, 260-277, 297-299, 464, 520-536, 552-555` — validator, email-trust, issuer build, id_token `iss` compare, boot log, discovery join.
- `server.js:400-409, 6413-6415, 6858-6875, 6891-6919` — boot logs, `appBase`, `/api/config`, start/callback (+ `/login?sso=error`).
- `test/oidc-docs.test.mjs` (full), `test/wiki-validation-134.test.mjs:205-243, 285-297`, `test/wiki-phase-gate.test.mjs:538-578`, `test/wiki-structure.test.mjs`, `test/wiki-screenshots.test.mjs`.
- `docs/DEPLOY.md:339-602` (heading tree + TOC `:24-25`), `.env.example:159-201`, `README.md:25-29`.
- `docs/wiki/{en,fr}/deploy-sso-oidc.md` (full heading maps + FENCE sentences).
- `src/core/wiki-md.js:179, 326-336, 440`; `src/core/wiki-site.js:163-174`.
- `curl` probes 2026-12-02: Google `//` → 200 / issuer no-slash; Auth0 `samples.auth0.com` `//` → 404 / issuer with slash.
- `node -e` census over `docs/DEPLOY.md` → 10 OIDC vars; `node --version` → v24.21.0; `package.json` scripts.

### Secondary (MEDIUM confidence — official docs fetched this session)
- https://www.rfc-editor.org/rfc/rfc8414.txt §3.1 — terminating "/" MUST be removed (fetched 2026-12-02).
- https://openid.net/specs/openid-connect-discovery-1_0.html §4.1/§4.3/§7.2 — slash removal + exact-issuer identity.
- https://docs.goauthentik.io/add-secure-apps/providers/oauth2/ — issuer forms, Email scope verification (default false ≥2025.10), global issuer mode.
- https://docs.goauthentik.io/add-secure-apps/providers/oauth2/verify-email-address/ — Option 1/2 property-mapping remedy.
- https://raw.githubusercontent.com/goauthentik/authentik/main/authentik/providers/oauth2/urls.py — literal Django discovery route.
- https://github.com/goauthentik/authentik/pull/27924 — RFC 8414 path-form 404 corroboration (open PR).
- https://developers.google.com/identity/openid-connect/openid-connect — issuer constant, `token_endpoint_auth_methods_supported`, `email`/`email_verified`.
- https://developers.google.com/identity/protocols/oauth2/web-server — loopback HTTP redirect exemption.
- https://developer.okta.com/docs/concepts/auth-servers/ — org vs custom AS issuer/discovery forms.
- https://www.keycloak.org/securing-apps/oidc-layers — `/realms/{realm-name}/.well-known/openid-configuration`.

### Tertiary (LOW confidence — must be validated at the smoke)
- Okta default `email_verified` presence (A2).
- Keycloak default `email_verified` semantics (A3).
- Authentik `//` live behaviour on the owner's instance (A1) — settled by Wave-0 probe.

---

## Metadata

**Confidence breakdown:**
- Standard stack / gates: **HIGH** — package scripts, test framework and file anchors read this session.
- Trailing-slash verdict (Auth0/Google/specs): **HIGH** — live `curl` + cited normative text.
- Authentik `//` runtime behaviour: **MEDIUM** — route-table + Django reasoning, not observed; Wave-0 probe required.
- Provider recipes (Okta/Keycloak claims): **MEDIUM** — issuer/discovery forms cited; `email_verified` defaults partly unverified (Assumptions A2/A3).
- Doc-contract breakage map: **HIGH** — the file was read in full; exactly two assertions break.
- Smoke artifact design: **HIGH** on signal provenance (code lines cited), **MEDIUM** on provider-specific operator steps.

**Research date:** 2026-12-02
**Valid until:** ~2026-12-16 for provider-doc facts (Authentik/provider UIs move fast — 7–14 days); ~2027-01 for the doc-contract/test surface (stable until the next docs-touching phase).