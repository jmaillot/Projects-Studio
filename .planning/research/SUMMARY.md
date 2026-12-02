# Project Research Summary

**Project:** gr8r v3.18 — SSO Generic-IdP Extension (Projects Studio)
**Domain:** Self-hosted OIDC identity integration for a zero-runtime-dependency Node.js product
**Researched:** 2026-12-02
**Confidence:** HIGH (stack + architecture code-verified line-by-line; features HIGH with MEDIUM provider-doc nuances; pitfalls HIGH with provider-specific claims individually tagged)

## ⚠ Owner Decisions Gating REQUIREMENTS.md (resolve BEFORE requirements freeze)

The design is owner-locked (`docs/draft-sso-generic-idp.md` §9) and was NOT re-litigated. However, research surfaced **three owner decisions that must be resolved before REQUIREMENTS.md is written** — they are internal inconsistencies in the locked draft, not redesigns:

1. **Rule-4 issuer shape (BLOCKING).** Draft §3 rule 4 as literally written refuses issuers with a path ("origin-only"). Verified live/docs: **Keycloak issuers always carry a path** (`/realms/{realm}`), **Okta custom auth servers carry `/oauth2/{id}`**, **Authentik carries `/application/o/{slug}`** — refusing paths makes 3 of 5 named target providers unconfigurable, and contradicts the draft's own §2/§10.1 examples. Additionally, **Auth0 publishes its issuer WITH a trailing slash** (live-verified 2026-12-02). Required restatement: **"path allowed; query/fragment and trailing slash refused"** — and the owner must separately rule on Auth0: (a) accept exactly one trailing slash, (b) document "configure Auth0 without the trailing slash" (note: the discovery `doc.issuer` then disagrees with config → fail-closed refusal, so this option means Auth0 is effectively unsupported), or (c) Auth0 out of scope for v3.18. This changes the wording of §9 locked decision 3 — owner sign-off required.

2. **Mock-IdP loopback carve-out for rule 4 (BLOCKING for the test suite).** The mock IdP issuer is `http://127.0.0.1:<port>`; a verbatim rule-4 implementation boot-throws every flow test. Recommended: explicit documented carve-out accepting `http://127.0.0.1[:port]` / `[::1]` (still refusing path/query/trailing-slash even for loopback). Minimal, fail-closed, zero production exposure. One-line owner question on locked §9.

3. **Generic cert-mode scoping (BLOCKING for docs claims).** The locked `aud` fix is necessary but NOT sufficient for generic cert mode: `buildClientAssertion` carries four Entra-isms — (i) `x5t#S256` key selection without `kid` (Okta/Keycloak/Auth0 select by `kid`), (ii) 600s assertion lifetime (Auth0 caps `exp − iat` at 300s → `invalid_client`), (iii) PS256 vs Auth0's alg-must-match rule, (iv) Google doesn't support `private_key_jwt` for web clients at all. Recommendation: **document cert mode as Entra-only for v3.18** unless the owner funds kid-header + lifetime work AND live smoke tests per provider. Secret/PKCE modes work everywhere.

Also carry into REQUIREMENTS (explicitly requested by milestone context):

- **Real-IdP smoke test is a ship REQUIREMENT, not nice-to-have.** The mock cannot catch Keycloak request-derived issuer mismatch, cert-mode key selection, `email_verified` absence, real key rotation, or foreign error-body shapes. Minimum: Google or Keycloak happy path + discovery-issuer byte-compare; cert-mode check iff generic cert support is claimed. Findings recorded in a VERIFICATION artifact (v3.16 precedent).
- **`entra tid`/`trustTenantEmail` policy extraction.** Extract the `canLink`/`verifiedEmail` decision (server.js:6980–6994) into an exported pure function taking `{ idp, tenantId, trustTenantEmail }` + claims — keeps the callback thin AND preserves entra-mode policy coverage after the override deletion removes the only entra flow harness (research Gap 2).
- **Groups-claim limitation is documented, not coded.** Generic-mode `groups` claims (Keycloak paths, Auth0 namespaced, Google absent) won't match Entra GUID mappings → silently UNMAPPED (fail-closed, no security hole). DEPLOY.md generic section states the limitation; doc-contract test asserts the sentence; one optional boot-log note. No mapping-logic changes this milestone.

## Executive Summary

Projects Studio already runs a hand-rolled, zero-dependency Entra OIDC client (oidc.js) that is **~90% IdP-agnostic** — verified line-by-line against the code. The locked v3.18 design (dual env selector, discovery-driven generic mode, injected `aud`, entra-only tenant-email trust, byte-frozen Entra goldens) lands with **ZERO new dependencies**: `node:crypto` + `node:fs` + global `fetch` cover discovery, JWKS, RS256 verification, all three credential modes, and rule-4 URL validation. The correct posture is to add nothing: `openid-client`/`jose`/etc. would violate the pinned dependency invariant and re-implement golden-pinned behavior. The ecosystem baseline (Gitea, Grafana, Outline, Authelia) confirms the locked design reaches or exceeds parity on the config/auth axis; the only gap being closed is per-provider operator recipes.

The implementation surface is small and precisely mapped: five localized changes — a selector branch in `readConfig` (oidc.js:191–249), an async discovery-driven `buildAuthUrl` (oidc.js:450–466, one caller, route already async-capable), an injected `aud` on `buildClientAssertion` (oidc.js:278, goldens reproducible by passing the current value to the helper), a ~4–6-line entra-only branch in the callback policy (server.js:6980–6994), and one atomic test-harness migration (mock IdP + 17 env sites across 5 test files + doc-contract flip). The safest build order discharges the golden-touch risk first (aud injection), then config branching, then flow integration + override deletion as one atomic phase, then docs.

The key risks are (1) the three owner decisions above — rule-4 wording, loopback carve-out, cert-mode scoping — which gate requirements and test-suite shape; (2) mock-IdP blind spots, mitigated by making the real-IdP smoke test a ship gate; (3) operator-facing failure modes (Keycloak proxy issuer mismatch, `email_verified` absence lockout on SSO_ONLY instances, redirect-URI registration traps), all mitigated in docs recipes rather than code — the fail-closed behavior is already correct.

## Key Findings

### Recommended Stack (from STACK.md)

**Verdict: zero new dependencies — verified against the code.** All 8 locked §9 decisions are implementable with existing machinery:

- **Existing `oidc.js` machinery** — discovery (`ensureDisco` with fail-closed issuer pin), JWKS cache with exactly-one refetch-on-unknown-kid, RS256 `id_token` verification, PKCE/secret/cert token exchange, `oidcHttpError` handling both RFC 6749 and AADSTS error shapes.
- **What NOT to add:** `openid-client`, `jose`, `jsonwebtoken`, `oauth4webapi`, any JWKS lib — all violate `test/dependencies.test.mjs` pin and duplicate golden-pinned behavior.
- **Live-verified issuer forms:** Google `https://accounts.google.com` (no path/slash); Okta org `https://{org}.okta.com`, custom `…/oauth2/{id}`; Keycloak always `…/realms/{realm}`; Authentik `…/application/o/{slug}`; **Auth0 `https://{tenant}/` WITH trailing slash** (live-fetched); Entra `…/{tid}/v2.0`.
- **`email_verified` reality:** Google always present/true; Keycloak frequently false/absent (the #1 anticipated support case — the doc row is essential); Authentik default mapping sets it, custom mappings may omit; Okta/Auth0 present with `email` scope. Claim-literal `=== true` in generic mode is correct; no code change needed.
- **One planning quirk:** `prompt=select_account` is hardcoded; Keycloak documents only `login|consent|none`. Confirm in smoke test; if problematic, a 1-line generic-mode branch drops it.
- **Node global `fetch` works against all target providers** (live-verified against Google and Auth0 this session).

### Expected Features (from FEATURES.md)

**Must have (table stakes — the locked scope):**
- Dual-selector env config (`OIDC_TENANT_ID` / `OIDC_ISSUER_URL`) with fail-closed mutual-exclusion throw
- Discovery-driven generic mode: authorize URL + token + JWKS from `.well-known/openid-configuration`; `authorization_endpoint` added to the completeness check
- Entra mode byte-unchanged (byte-frozen goldens as the regression surface)
- Generic cert-mode `aud` = discovery `token_endpoint` (RFC 7523)
- `email_verified` claim-literal + "fix it at the IdP" doc row
- Per-provider setup recipes — **recommend Google, Keycloak, Okta, Authentik** first-class; Auth0 as a table row (pending owner ruling on trailing slash)
- Entra-only scoping of AADSTS table / tenant-pin docs / `trustTenantEmail` + boot log `idp=entra|generic`
- Real-IdP smoke test as a ship gate (Google recommended first — simplest, always-true email_verified; Keycloak as the self-hosted pathology check)

**Should have (v3.19 backlog):** wiki screenshot guides (rides v3.17 pipeline); generic `groups`-claim mapping (substrate already IdP-agnostic); Auth0 full recipe.

**Anti-features (build only on explicit owner request):** SAML; per-IdP code special cases; generic `OIDC_TRUST_EMAIL` flag (account-takeover vector); issuer normalization; `http://` issuers; dynamic client registration.

### Architecture Approach (from ARCHITECTURE.md)

Five localized changes; everything else (verifyIdToken, JWKS rotation, `oidc_identities` keyed issuer+subject, credential pipeline) is untouched — draft §7 confirmed true against the code. `buildAuthUrl` becomes async unconditionally (no mode-dependent return type); the entra body stays byte-identical; the single production caller (server.js:6916) gains one `await` in an already-async route. The mock IdP must advertise `authorization_endpoint` in its discovery doc (required change) and its issuer simplifies to `${idp.base}`. The override deletion, mock reshape, and env migration across 4 test files (17 sites) must land **atomically** or the suite goes red mid-flight.

**Major components touched:**
1. `readConfig` (oidc.js:191–249) — selector branch inserted after clientId check, before credential judging; rules 3–7; config gains `idp`; boot log gains `idp=` suffix (audit tests asserting the exact line)
2. `buildClientAssertion` (oidc.js:278) — `aud` injected like `now`/`jti`; entra callers inject the current hardcode verbatim; generic uses discovery `token_endpoint`; GOLDEN_ASSERTION unchanged, helper gains one `aud:` line
3. `buildAuthUrl` + `ensureDisco` — async, discovery-driven in generic mode; completeness check extended
4. Callback policy (server.js:6956–7007) — entra-only branch; **recommend pure-function extraction of `canLink`/`verifiedEmail`** (owner-carried item)
5. Test harness — mock IdP reshape + env migration + doc-contract flip, one atomic phase

### Critical Pitfalls (from PITFALLS.md)

1. **Generic cert mode is NOT portable as-is** — kid vs x5t#S256, Auth0's 300s cap, PS256/alg-match, Google no private_key_jwt. Avoid: document cert mode as Entra-only unless smoke-tested (owner decision 3).
2. **Keycloak request-derived issuer mismatch** — behind proxies, discovery `issuer` and token `iss` disagree; fail-closed refusal reads as total outage. Avoid: Keycloak recipe leads with `KC_HOSTNAME`/proxy-headers fix + "copy issuer byte-exact from your realm's `.well-known`" + symptom row.
3. **`email_verified` absence → silent JIT lockout** on `OIDC_SSO_ONLY=true`. Avoid: doc row + per-provider notes + mock vector with the claim **absent** (not just false).
4. **Golden byte-pin drift** while threading `aud` — treat any golden diff as STOP-and-justify; write/confirm goldens before the refactor; never split the refactor from its goldens.
5. **Mock blind spots** — mock validates branching, not providers. Avoid: real-IdP smoke test as a ship requirement with findings recorded.
6. **Redirect-URI registration traps** — Keycloak wildcards widen attack surface; Auth0 trailing-slash mismatch; Google exact-match https. Recipes repeat the exact URI + caution note.

## Implications for Roadmap

Based on research, suggested phase structure (maps to ARCHITECTURE.md's build order and the draft's ~2–3-session estimate):

### Phase 1: Cert-mode `aud` injection (golden discipline discharged first)
**Rationale:** smallest blast radius; pure-function change touching no config, no server.js, no harness; proves byte-frozen discipline in the first commit.
**Delivers:** `buildClientAssertion` signature with injected `aud`; entra injection verbatim in `exchangeCode` cert branch; generic `token_endpoint` aud; helper `aud:` line + new generic-aud vectors appended (Entra golden untouched).
**Addresses:** FEATURES table-stakes "generic cert-mode aud correctness".
**Avoids:** Pitfall 7 (golden drift) — goldens written/confirmed before refactor, never split from it.

### Phase 2: `readConfig` selector branch
**Rationale:** the mode switch everything else hangs off; disjoint from Phase 1's region but same file — sequential is house-safe.
**Delivers:** rules 3–7 (clientId-only null check, ambiguity throw, rule-4 issuer validation **with owner-resolved wording + loopback carve-out**, generic/entra/no-oracle), `idp` config field, `trustTenantEmail` disposition (plan-time pick: force-false or refuse), boot-log suffix; new oidc-config.test.mjs vectors.
**Addresses:** dual-selector config, fail-closed mutual exclusion.
**Avoids:** rule-3 ordering bugs (ambiguity must throw before credential judging).

### Phase 3: Flow integration + override deletion (ATOMIC)
**Rationale:** the only phase where the suite can go red mid-flight; depends on Phases 1+2.
**Delivers:** async discovery-driven `buildAuthUrl` + `ensureDisco` completeness + server.js `await`; entra-only callback branch with **pure-function policy extraction** (owner-carried); atomic override deletion — oidc.js:232/:46, server.js:45, mock IdP reshape (`authorization_endpoint`, issuer simplification), 17 env sites across 4 test files, doc-contract test flip; `email_verified`-absent mock vector; repeated unknown-kid refetch pin.
**Addresses:** discovery-driven generic mode, entra byte-unchanged guarantee, entra-only tenant-email trust.
**Avoids:** Pitfalls 3, 4, 8 (test-level portions).

### Phase 4: Docs & operator surface + real-IdP smoke test
**Rationale:** docs describe shipped behavior; smoke test is the ship gate and can only run after everything lands.
**Delivers:** `.env.example` block, DEPLOY.md generic section, wiki EN/FR, 4 provider recipes (Google/Keycloak/Okta/Authentik) + Auth0 table row (per owner ruling), doc-contract assertions for new sentences (mutual exclusion, email_verified no-substitute, groups UNMAPPED limitation, cert-mode Entra-only scoping), CHANGELOG; **real-IdP smoke test executed with findings recorded in a VERIFICATION artifact** (minimum: Google or Keycloak happy path + discovery-issuer byte-compare; cert-mode check iff generic cert claimed).
**Addresses:** recipes, Entra-only doc scoping, groups limitation, smoke-test requirement.
**Avoids:** Pitfalls 1, 2, 5, 6, 8, 9 (docs portions).

### Phase Ordering Rationale

- Strictly sequential A→B→C→D is the safe default: Phases 1–3 all edit oidc.js. If parallelism is wanted: Phase 4's docs *drafting* can start early, but doc-contract assertions wait for Phase 3.
- Risk discharged first (goldens), then config, then the red-suite-risky atomic integration, then operator surface.
- The three owner decisions gate Phases 2 (rule-4 wording + carve-out), 4 (Auth0 row, cert-mode scoping sentence) — resolve before requirements, not mid-execution.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2:** rule-4 implementation edge cases + `trustTenantEmail` force-vs-refuse pick + `tenantId` null-or-absent config-echo pick — small but decision-dense; plan-phase should pin each.
- **Phase 3:** the pure-function extraction shape (signature, test vectors for entra-policy trio) needs design at plan time; also audit tests asserting the exact `oidc: mode=` log line.

Phases with standard patterns (skip research-phase):
- **Phase 1:** pure-function injection with golden discipline — D-130/131 precedent covers it fully.
- **Phase 4:** docs + doc-contract tests — established house pattern (v3.16/v3.17).

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Zero-dep verdict code-verified; Google/Auth0 issuers live-fetched; Okta/Keycloak docs HIGH |
| Features | HIGH | Locked design is the primary source; ecosystem baseline well-sourced; Authentik default-mapping claim behavior MEDIUM (verify during docs phase) |
| Architecture | HIGH | Every claim traced to file:line in the working tree; two integration gaps explicitly resolved as owner decisions |
| Pitfalls | HIGH | Cross-checked against official docs + operator post-mortems; provider-specific claims individually tagged (kid-selection MEDIUM-HIGH) |

**Overall confidence:** HIGH

### Gaps to Address

- **Rule-4 wording + Auth0 trailing slash:** owner decision (see top). Restate as "path allowed, query/fragment and trailing slash refused"; Auth0 fate ruled separately.
- **Loopback carve-out:** owner one-liner; required for the test suite to boot.
- **Generic cert mode:** owner scoping decision; recommend document-as-Entra-only unless smoke-tested.
- **Authentik `email_verified` default mapping behavior:** MEDIUM — verify during docs phase or smoke test.
- **`prompt=select_account` vs Keycloak:** confirm in smoke test; 1-line fallback branch if needed.
- **Okta/Keycloak/Authentik `email_verified` nuances:** docs not fully fetchable — folded into the pre-ship live smoke test.
- **`trustTenantEmail` generic disposition + `tenantId` echo semantics:** plan-time picks, both trivial, pin in oidc-config tests.

## Sources

### Primary (HIGH confidence)
- `docs/draft-sso-generic-idp.md` §1–§10 — owner-locked design (constraint source)
- Code-read: `oidc.js` (full 519 lines), `server.js` OIDC routes/callback, all 5 affected test files, `test/helpers/oidc-idp.mjs`, grep censuses (57+66 matches)
- Live fetches 2026-12-02: Google + Auth0 `/.well-known/openid-configuration` (issuer forms, RS256, auth methods)
- developers.google.com OIDC docs; developer.okta.com auth-server/OIDC docs; keycloak.org hostname/reverse-proxy docs + keycloak#27660; Auth0 private_key_jwt support article (300s cap)

### Secondary (MEDIUM confidence)
- Authentik docs (per-application issuer; default property-mapping claim behavior)
- opensearch-project/ml-commons#5171 (kid-based key selection across providers; x5t#S256 as Entra convention)
- Ecosystem comparisons (Gitea/Grafana/Outline/Authelia config models)
- Keycloak/Authentik/Okta `email_verified` nuances (fold into smoke test)

### Tertiary (contextual)
- House precedents: `.planning/milestones/v3.16-phases/130-*`, 131 (golden discipline), 132-02, 76-01; `.planning/PROJECT.md` v3.16 live-tenant findings

---
*Research completed: 2026-12-02*
*Ready for roadmap: yes (pending the three owner decisions, which gate REQUIREMENTS.md)*
