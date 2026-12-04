# Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-02
**Phase:** 141-Operator Surface, Recipes & Real-IdP Ship Gate
**Areas discussed:** VERIFY-02 scope, smoke execution ownership, recipe placement, smoke artifact shape, `prompt=select_account`, Authentik topology, Google client type

---

## VERIFY-02 scope

| Option | Description | Selected |
|--------|-------------|----------|
| Authentik only + amend the criterion | Treat Authentik as the representative generic IdP; rewrite VERIFY-02 and ROADMAP SC-4 as owner ruling 4. | |
| Authentik + Google | Two independent providers, Google stood up free (Web client, localhost redirect). Closest to the frozen "two IdP" intent. | ✓ |
| Keep Google + Keycloak literally | Stand up Keycloak in Docker; highest fidelity, most infra work. | |

**User's choice:** Authentik + Google
**Notes:** Keycloak is dropped as an infra burden; the criterion keeps its two-provider shape. Both providers are required — a failed Google client creation is a blocker, not a silent downgrade.

---

## Smoke execution ownership

| Option | Description | Selected |
|--------|-------------|----------|
| Agent drives the browser, owner supplies credentials | Agent uses the browse MCP with a test user; captures evidence directly. | |
| Owner executes, agent writes it up | The plan ships a self-contained checklist; the owner runs both sign-ins and pastes observations; the agent fills `141-SMOKE.md`. | ✓ |
| Scripted non-interactive proof | Discovery fetch + issuer compare + authorize-URL construction only; no password login. | |

**User's choice:** Owner executes, agent writes it up
**Notes:** No credentials enter the agent loop. Consequence recorded as a hard requirement: the checklist must be executable without further explanation, with exact commands, exact capture fields and an explicit secret-redaction rule.

---

## Recipe placement

| Option | Description | Selected |
|--------|-------------|----------|
| Sections in `deploy-sso-oidc.md` | Per-provider `###` sections inside the existing wiki page; EN/FR 1:1; Auth0 row fits naturally. | |
| One new wiki page per provider | 8 new files + `134-OUTLINE.md` rows; better deep links, more corpus churn. | |
| DEPLOY.md full recipes, wiki summary + links | Canonical detail in DEPLOY.md; the wiki states the rules and links each provider. | ✓ |

**User's choice:** DEPLOY.md full recipes, wiki summary + links
**Notes:** Keeps one canonical source (consistent with the page's own front-matter contract). DOCS-03's "land in DEPLOY.md + wiki (EN/FR paired 1:1)" is still satisfied: the wiki covers every provider and stays bilingual, without duplicating the recipes. Consequence: `WIKI-03`'s env census still requires `OIDC_ISSUER_URL` in both wiki languages.

---

## Smoke artifact shape

| Option | Description | Selected |
|--------|-------------|---------|
| Dedicated `141-SMOKE.md` | Standalone evidence file (environment, discovery excerpt, issuer compare, redacted id_token, outcome), linked from VERIFICATION. | ✓ |
| Section inside `141-VERIFICATION.md` | One file, no linking; mixes live evidence with the codebase verification table. | |

**User's choice:** Dedicated `141-SMOKE.md`
**Notes:** Evidence stays out of the goal-backward report; redaction is easier to scope to one file.

---

## `prompt=select_account`

| Option | Description | Selected |
|--------|-------------|----------|
| Keep, document as a generic quirk | Zero behavior change; Entra stays byte-identical; Google accepts it, Authentik ignores it. | ✓ |
| Drop it for generic mode only | Cleaner generic authorize URL, but edits `buildAuthUrl` + its vectors inside a docs phase. | |

**User's choice:** Keep, document
**Notes:** Recorded in the generic limitations table next to the COMPAT-04 cert-mode gaps.

---

## Authentik topology (follow-up)

| Option | Description | Selected |
|--------|-------------|----------|
| Local Authentik, loopback + path | e.g. `http://127.0.0.1:9000/application/o/<slug>/`. Accepted by the shipped validator; requires correcting the REQUIREMENTS parenthetical "(still no path/query)". | ✓ |
| Authentik behind HTTPS hostname | No ruling needed; requires DNS/TLS on the IdP. | |
| Not installed yet | Checklist written against the expected shape; smoke lands at UAT. | |

**User's choice:** Local Authentik, loopback + path
**Notes:** Verified in code: `validateIssuerUrl` (`oidc.js:221`) relaxes the scheme for loopback only and allows paths for every issuer — the "(still no path/query)" parenthetical in `REQUIREMENTS.md:7` contradicts what 139 shipped (its own tests accept `http://127.0.0.1:8080` and only refuse the query). Corrected by owner ruling 4, no code change. Phase 140 already chose the same resolution for the mock (simplify the fixture, never tighten the validator).

---

## Google client type (follow-up)

| Option | Description | Selected |
|--------|-------------|----------|
| Web application + `secret` mode | Google's token endpoint requires a client secret for Web clients; localhost redirect allowed. | ✓ |
| Desktop client (`pkce`) | Adds a second auth shape; diverges from what self-hosters run. | |
| Reuse an existing client | Would need its type declared. | |

**User's choice:** Web application + secret mode
**Notes:** The Google recipe documents `secret` mode as required; the secret lives only on the throwaway test instance.

---

## the agent's Discretion

- Prose, heading depth, table layout, recipe ordering.
- What `141-SMOKE.md` shows raw vs redacted (default: redact `sub`, `email`, secrets).
- Whether the wiki summary uses a table or a linked bullet list.
- Test assertion grouping and phrasing.

## Deferred Ideas

- Generic `groups`-claim mapping (v3.19).
- Wiki screenshot guides for the recipes (v3.19 candidate).
- Full Auth0 recipe.
- Cert-mode gap fixes and live cert-mode validation.
- `prompt=select_account` scoping.
- Playwright fence for the wiki (v3.17 debt).

---

## Post-discussion amendment (research, 2026-12-02)

Research found that the shipped discovery join produced `//` for trailing-slash issuers (Auth0 observed 404; Authentik almost certainly the same), so the "no runtime change" boundary was reopened with the owner and approved as **owner ruling 5 / D-141-14**: strip the trailing slash for the discovery URL only, keep the exact issuer compares, add one regression vector, Entra untouched. Recorded in `141-CONTEXT.md` and `REQUIREMENTS.md`; this log is unchanged otherwise.

Plan review (same day) added three operator-surface corrections without changing scope: (1) the activation rule must state that `OIDC_CLIENT_ID` is required in every mode (the rewrite had dropped it, and without it SSO stays off silently); (2) the generic section documents that the sign-in button is still labelled *Continue with Microsoft* in v3.18 (UI branding is not yet provider-aware — verified in `src/locales/*.json`), so a Google operator is not surprised; (3) D-141-6's wiki "links" are inline-code pointers, because the wiki renderer dead-texts escaping hrefs. No new decision ids; all three are accuracy fixes inside the locked decisions.