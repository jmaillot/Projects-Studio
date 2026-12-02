# Pitfalls Research — SSO Generic-IdP Extension (v3.18)

**Domain:** Adding generic OIDC IdP support to an existing single-IdP hand-rolled client (Projects Studio, zero-dependency Node.js)
**Researched:** 2026-12-02
**Confidence:** HIGH overall (integration pitfalls cross-checked against official provider docs + operator post-mortems; provider-specific claims individually tagged)

Context: the design is owner-locked (`docs/draft-sso-generic-idp.md` §9) — these pitfalls are
for the roadmap/executor, not for re-litigating decisions. The existing client (oidc.js) already
survived the Entra-specific traps (AADSTS 7000218, email_verified omission, guest idp shapes,
issuer pinning `===`, timing-safe nonce, refetch-once rollover). Every pitfall below is
**specific to what changes when the second IdP selector ships**.

---

## Critical Pitfalls

### Pitfall 1: Cert mode (private_key_jwt) is NOT portable to generic IdPs — three independent breakers

**What goes wrong:**
The locked design extends cert mode to generic mode with `aud` = discovery `token_endpoint`
(RFC 7523-correct). That fixes *one* of at least four Entra-isms in `buildClientAssertion`.
Against real generic IdPs the cert-mode exchange fails with `invalid_client`, for reasons
unrelated to `aud`:

1. **Key selection by `kid`.** Our assertion header carries `x5t#S256` (SHA-256 thumbprint) and
   no `kid`. Okta, Keycloak and Auth0 select the verification key by the `kid` header field;
   Auth0's own docs show `kid` in the example header and treat x5t#S256 as an Entra convention.
   A generic IdP that can't find a key for `x5t#S256` refuses the assertion.
   *(Source: Auth0 private_key_jwt docs — kid in header example; Okta/Keycloak/Auth0 kid-based
   selection per opensearch-project/ml-commons#5171 research note. Confidence: MEDIUM-HIGH.)*
2. **Assertion lifetime cap.** D-131-10 pins `exp = now + 600` (10 minutes). **Auth0 enforces
   `exp − iat ≤ 300 seconds`** and rejects longer assertions as `invalid_client`
   ("'exp' claim must specify a time that is no more than 5 minutes after 'iat'"). Entra accepts
   600s; Auth0 does not. *(Source: Auth0 Support Center, "Invalid Client Error With Private Key
   JWT Authentication". Confidence: HIGH — official support article.)*
3. **alg must match the configured credential.** Auth0 requires the assertion `alg` to match the
   algorithm chosen when the credential was created (RS256 in their examples); our pinned alg is
   PS256. Keycloak supports PS256; Auth0's credential configuration may not.
   *(Confidence: HIGH for the rule, MEDIUM for PS256 rejection specifics.)*
4. **Google doesn't support private_key_jwt for OAuth web clients at all** (its discovery doc
   lists only `client_secret_post` / `client_secret_basic`; service-account JWTs are a different,
   Google-proprietary mechanism). *(Confidence: HIGH — Google OIDC discovery document.)*

**Why it happens:** cert mode was built and live-validated against Entra only (v3.16). Entra is
the outlier that accepts x5t#S256 without kid and 10-minute assertions; the RFC 7523 aud fix the
design locked is necessary but nowhere near sufficient.

**How to avoid:** Do **not** document cert mode as "works with generic IdPs" without per-provider
proof. Recommended posture for DEPLOY.md: *cert mode in generic mode is supported only where
smoke-tested* (Keycloak is the best candidate — PS256 + x5t#S256 accepted; Okta possible with a
`kid` header addition). Minimum viable fix if the roadmap wants generic cert mode: add `kid`
(same x5t#S256 value is **not** a valid kid — kid must be the IdP's key id) and shrink the
assertion lifetime for generic mode. Both are behavior changes; if the owner keeps the design
frozen, the honest alternative is **cert mode = Entra-only**, documented as such.

**Warning signs:** live smoke test returns `401 … (invalid_client)` on a generic IdP while the
same cert config works on Entra; the generic `oidc fetch failed: 401` log line with no code
beyond `invalid_client`.

**Phase to address:** the phase implementing `aud` injection must also make the cert-mode
generic story an explicit, documented scoping decision (docs phase or same phase); the real-IdP
smoke test must cover cert mode if generic cert support is claimed.

---

### Pitfall 2: Issuer-vs-discovery mismatch — Keycloak's front-channel issuer is request-derived

**What goes wrong:**
Keycloak does not store its issuer; it **computes it** from its `hostname` config, or when that
is unset, from the incoming request. Behind a reverse proxy / in Docker/K8s without proxy headers,
the discovery document fetched at the configured `OIDC_ISSUER_URL` can advertise issuer
`https://idp.example.com/realms/main` while id_tokens (issued via the front channel the browser
saw) carry `http://internal-host:8080/realms/main` — or vice versa. Our strict
`claims.iss === issuer` and `doc.issuer !== config.issuer` checks then fail-closed on *every*
login with reason `iss`, which is correct behavior but reads to the operator as a total outage.
*(Source: phasetwo.io OIDC Discovery Inspector docs; keycloak/keycloak#27660; Keycloak forum
"Invalid token issuer" threads; multiple operator post-mortems. Confidence: HIGH.)*

Related shape: **trailing-slash issuers.** Some IdPs publish an issuer *with* a trailing slash in
their discovery document. The locked design refuses a trailing slash in `OIDC_ISSUER_URL`
(never normalizes) — fail-closed and correct — but it means such providers are simply unusable
unless the operator's IdP is reconfigured. This is a deliberate design consequence, not a bug;
it must appear in docs so it isn't filed as one.

**Why it happens:** self-hosters routinely deploy Keycloak behind nginx/Traefik/Caddy; the
Keycloak default (`hostname-strict=false` + dynamic request resolution) is the pitfall.

**How to avoid:**
- DEPLOY.md Keycloak recipe leads with the server-side fix: set `KC_HOSTNAME` (full URL with
  scheme) / realm Frontend URL to the exact public URL, enable `proxy-headers=xforwarded`,
  and state that `OIDC_ISSUER_URL` must byte-match the issuer published in the realm's
  `.well-known/openid-configuration` — including scheme, host and absence of trailing slash.
- The existing `iss`-mismatch fail-closed reason chain already surfaces this diagnostically; the
  docs phase should add a one-line "issuer mismatch → check your IdP's hostname/proxy config,
  not gr8r" symptom row (mirroring the AADSTS table pattern, scoped to generic mode).
- Do NOT add issuer-normalization or multi-issuer acceptance to `verifyIdToken` — the `===` pin
  is a security invariant (Phase 30-era discipline) and Google/Okta/Keycloak all publish
  slash-free issuers when configured correctly.

**Warning signs:** mock tests all green, first real Keycloak login fails `verifyIdToken` reason
`iss`; discovery-doc `issuer` differs from `OIDC_ISSUER_URL` (a diagnostic curl should be in
DEPLOY.md).

**Phase to address:** code phase (no change needed — confirm fail-closed preserved) + docs phase
(Keycloak recipe + trailing-slash consequence).

---

### Pitfall 3: email_verified variance in generic mode → silent JIT-provisioning lockout

**What goes wrong:**
Generic mode is claim-literal (locked decision 6): linking and JIT require
`email_verified === true`, no substitutes. Provider variance is real:
Google always sets it (true/false — HIGH confidence); Keycloak/Authentik usually set it (locked
draft's own assessment); but many providers (and misconfigured realms/mappings) **omit the
claim entirely**, and some set it only when the upstream connector verified the address.
Consequence is not a wrong value — it's an *absent* claim: `claims.email_verified === true` is
false, every login ends in the linking/JIT refusal, and on an `OIDC_SSO_ONLY=true` instance that
is a **complete sign-in lockout** with a generic error message.

**Why it happens:** the Entra work/school omission was solved with `OIDC_TRUST_TENANT_EMAIL`,
which is exactly the mechanism generic mode refuses to extend (deliberately, to avoid trusting
unverified emails from arbitrary IdPs).

**How to avoid:**
- Docs (locked): "IdP doesn't set `email_verified`? Map/set the claim at the IdP — gr8r won't
  substitute." Add per-provider notes: Google fine; Keycloak — check the realm's email-verified
  attribute mapping; Authentik — mapping flow.
- The callback failure path should keep the existing generic error marker (no claim-shape
  leakage), but DEPLOY.md should name the *symptom*: "all new users fail to link while existing
  linked users keep working → email_verified missing at the IdP".
- Test: add a mock-IdP vector with `email_verified` absent (not just false) — an omission
  exercises the `=== true` literal differently than `false` and is the shape real IdPs produce.

**Warning signs:** post-ship: logins succeed (token verified) but identity linking fails for
every new user; existing SSO-linked accounts unaffected.

**Phase to address:** test discipline in the code phase (absent-claim vector); docs phase
(per-provider recipes + symptom row).

---

### Pitfall 4: Discovery/JWKS cache vs provider key rotation — refetch-once is a one-shot budget

**What goes wrong:**
`ensureDisco()` caches the discovery document for the process lifetime; JWKS is cached with
exactly ONE refetch on unknown `kid`. This handles the *common* rotation flow: Okta and
Keycloak publish old+new keys during overlap, new tokens carry the new `kid`, our refetch picks
it up. What it does not handle:
- **Discovery staleness:** if a generic IdP rotates its `jwks_uri` or moves `token_endpoint`
  (rare; Okta custom-auth-server changes, Keycloak realm recreation), the frozen discovery
  doc points at a dead endpoint until restart. Entra never does this, so nothing in the suite
  exercises it.
- **Double rotation between restarts:** a second unknown `kid` after the first refetch still
  gets its own refetch attempt per verification (the force flag is per-call), but an IdP that
  swaps keys *without overlap* (some self-hosted setups delete the old key immediately —
  Keycloak realm admins can rotate-and-purge) can fail in-flight tokens that were issued
  seconds before the swap. *(Confidence: MEDIUM — overlap behavior varies by provider.)*
- **No `token_endpoint_auth_methods_supported` negotiation:** we always send
  `client_secret_post` (body params). See Pitfall 5 — this works for the target providers, but
  the code never checks the advertised method, so a provider that only accepts
  `client_secret_basic` fails with `invalid_client` at first secret-mode exchange.

**Why it happens:** the cache design was tuned against Entra's well-behaved, overlapping
rotation and rock-stable discovery doc.

**How to avoid:**
- Accept process-lifetime discovery caching for v3.18 (restart is a documented operator action;
  do not add TTL complexity) — but document "endpoint moved / keys rotated twice → restart" in
  the generic troubleshooting row.
- Keep refetch-once exactly as is (Entra-proven); add a mock test for *repeated* unknown-kid
  logins to pin the per-call refetch semantics so a future refactor can't silently make the
  force flag a one-shot module-level latch.
- Optional cheap hardening: log a named warning when the discovery doc's
  `token_endpoint_auth_methods_supported` (if present) excludes `client_secret_post` while
  secret mode is configured — turns an opaque `invalid_client` into a diagnosis.

**Warning signs:** sudden batch of `verifyIdToken` reason `kid` failures after an IdP-side key
change; secret-mode exchange 401 `invalid_client` only on one provider.

**Phase to address:** code phase (test pinning + optional warning); docs phase (troubleshooting).

---

### Pitfall 5: Token-endpoint auth differences — client_secret_post is safe for the target set, but verify per provider, never assume

**What goes wrong:**
The existing `exchangeCode` sends credentials as POST body params (`client_secret_post`). If
a provider accepted only `client_secret_basic` (Authorization header), secret mode would fail
with a confusing `invalid_client`. Per-provider status for the locked target set:
- **Google:** discovery `token_endpoint_auth_methods_supported` includes
  `client_secret_post` — body params accepted. *(Verified against Google's OIDC discovery doc.
  Confidence: HIGH.)*
- **Okta:** supports both `client_secret_basic` and `client_secret_post` per its client-auth
  guide. *(Confidence: HIGH.)*
- **Keycloak:** supports all methods including post/basic/jwt. *(Confidence: HIGH.)*
- **Auth0:** supports basic and post for confidential clients. *(Confidence: MEDIUM-HIGH.)*

**How to avoid:** the design's default (send body params, like today) is correct for the target
set — **do not** "fix" it by adding an Authorization Basic header "for compatibility": that
would break the byte-pinned secret-mode golden bodies for Entra and duplicate credentials on
providers that honor both. If a future provider ever needs basic, gate it on a new mode — never
mutate the existing wire shape.

**Warning signs:** one provider's secret mode 401s while pkce mode works → check that
provider's `token_endpoint_auth_methods_supported` first.

**Phase to address:** docs phase (one-line note per provider recipe); code phase untouched
(golden discipline).

---

### Pitfall 6: Redirect-URI registration traps differ per provider

**What goes wrong:** the redirect URI is fixed server-side
(`https://<PRJSTUDIO_HOST>/api/auth/oidc/callback`), which is the right shape — but each
provider's registration UI has its own refusal modes:
- **Google:** requires `https://` for web clients (loopback `http://localhost`/`127.0.0.1` only
  for dev); no wildcards; exact string match. *(Confidence: HIGH.)*
- **Auth0:** comma-separated "Allowed Callback URLs", exact match, no port wildcards. A
  trailing-slash mismatch between registered and sent URI → `redirect_uri` mismatch error at
  authorize time. *(Confidence: HIGH.)*
- **Keycloak:** "Valid Redirect URIs" *allows* wildcards (`*`) — the trap is the opposite: an
  operator pasting a too-wide pattern (e.g. `https://host/*`) silently widens the attack
  surface. *(Confidence: HIGH.)*

**Why it happens:** the callback path is only visible in gr8r's docs; operators guess at the
URI or reuse another app's entry.

**How to avoid:** every generic recipe repeats the exact URI string (the draft already does);
DEPLOY.md adds one caution line: register exactly, and on Keycloak resist wildcard patterns.
The server must keep ignoring any redirect parameter coming back (existing invariant — confirm
no generic-mode branch regresses it).

**Phase to address:** docs phase; code phase adds a regression test that the callback never
honors redirect params (if not already pinned).

---

### Pitfall 7: Golden byte-pin drift while threading `aud` through `buildClientAssertion`

**What goes wrong:** the locked design converts `aud` into an injected dep so entra goldens stay
byte-frozen. The risk is mechanical, not conceptual: any refactor that also touches param
assembly (e.g. "while we're in here, add an Authorization header" — see Pitfall 5, or reorder
URLSearchParams entries, or change JSON key order in the assertion claims) silently breaks the
byte-pinned golden bodies in `test/oidc-assertion.test.mjs`, and worse, the *live* Entra wire
contract, in ways the generic-mode vectors won't catch (they assert a different `aud` anyway).

**Why it happens:** threading a dependency through a pure function invites touching its
neighbors; generic-mode test vectors mask entra regressions.

**How to avoid:**
- Write the entra golden *before* the refactor (v3.16 discipline — byte-pin written first) and
  treat any golden diff as STOP-and-justify.
- Entra mode injects the existing hardcoded string exactly; assert `tenantId` is still required
  in entra mode so the template literal can't silently become undefined.
- New generic `aud` vectors assert the *discovery* `token_endpoint` value and that no
  entra-specific literal remains reachable in generic mode.
- Doc-contract tests (oidc-docs) keep existing Entra assertions untouched per the draft.

**Phase to address:** the code phase implementing the `aud` injection (single phase — never
split the refactor from its goldens).

---

### Pitfall 8: Mock-IdP blind spots — what only the real-IdP smoke test can catch

**What goes wrong:** the bundled mock IdP is discovery-driven and, after the env migration, sets
`OIDC_ISSUER_URL` exactly as production would — that validates the *branching*, not the
*providers*. The mock cannot catch:

| Blind spot | Why the mock can't see it | Real-IdP check |
|---|---|---|
| Discovery issuer quirks (Keycloak request-derived iss, trailing-slash publishers) | mock publishes a well-formed, stable issuer | live discovery curl vs `OIDC_ISSUER_URL` byte-compare |
| Cert-mode key selection (kid vs x5t#S256), Auth0's 300s cap, PS256 acceptance | mock verifies whatever header we send | one live cert-mode exchange per claimed provider (Pitfall 1) |
| `email_verified` presence/absence variance | mock always sets it | live token claim inspection per provider |
| Real key rotation timing (overlap windows, purge-on-rotate) | mock keys never rotate | observe JWKS after an IdP-side rotation (can be a manual checklist item, not automated) |
| Token-endpoint auth negotiation (Pitfall 5) | mock accepts any body | live secret-mode exchange per provider |
| TLS/proxy hostname behavior | mock is plain HTTP on localhost | the Keycloak-behind-proxy issuer scenario (Pitfall 2) |
| Provider-specific errors (non-AADSTS error bodies) | mock returns Entra-ish shapes | confirm `oidcHttpError` degrades gracefully on foreign error JSON (non-JSON / no `error_codes`) |

**How to avoid:** scope the smoke test explicitly (the draft already flags it: "needs one live
check before ship"). Minimum set: Google *or* Keycloak happy path (authorize → callback →
verify → link), the discovery-issuer byte-compare, and cert mode *if and only if* generic cert
support is claimed. Record results in the phase VERIFICATION artifact like v3.16's
live-tenant findings.

**Phase to address:** dedicated verification step in the final code phase or its own
verification plan — the milestone audit should treat "smoke test done + findings recorded" as a
requirement, not a nice-to-have (v3.16 precedent: live-tenant findings shipped as improvements).

---

### Pitfall 9: Groups-claim semantics in generic mode are undefined — silent mapping misbehavior

**What goes wrong:** the draft's "what does NOT change" list preserves the Entra group→workspace
mapping machinery, but the `groups` claim is only GUID-shaped in Entra. Keycloak emits group
*paths* (`/engineering`), Auth0 emits custom namespaced claims, Google omits `groups` entirely
(needs a separate Directory API — out of reach for a claims-first zero-dep design). The existing
mapping code would try to match Keycloak paths against Entra GUID mappings and resolve
everything as UNMAPPED — fail-closed, so no security hole, but an operator who set up mappings
under Entra and switches to generic mode gets *silently dead* mappings with no explanation.
*(Confidence: HIGH on claim shapes, MEDIUM on exact Keycloak/ Auth0 claim naming.)*

**How to avoid:** decide (docs level, no code needed for v3.18): group mappings are Entra-mode
only in practice; DEPLOY.md generic section states "group → workspace mappings match Entra GUID
claims; other providers' group claims will not match — leave mappings empty or expect UNMAPPED".
Optionally one boot-log note in generic mode when mappings exist. Do NOT extend the mapping
matching logic this milestone — scope creep.

**Warning signs:** operator report "mappings stopped working after switching IdP" with zero
errors.

**Phase to address:** docs phase; flag for the roadmap as a deliberate, documented limitation.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Normalizing the issuer (strip slash, lowercase host) before compare | "just works" for sloppy configs | defeats the security pin; silent acceptance of spoof-adjacent shapes | never — the locked refusal is correct |
| Adding Basic-auth fallback "for all providers" | covers hypothetical basic-only IdPs | breaks Entra byte-goldens; duplicate credentials on the wire | never for v3.18; per-provider mode later if ever needed |
| Extending `OIDC_TRUST_TENANT_EMAIL` semantics to generic mode | fewer support tickets for unverified-email IdPs | trusts arbitrary IdPs' email claims — the exact hole the design closed | never (locked decision 6) |
| TTL refresh on the discovery cache | handles endpoint moves | new failure modes (mid-request doc swaps) for a near-never event | not now; restart is a fine operator action |
| Multi-issuer acceptance in `verifyIdToken` (e.g. Entra `{tenantid}` template) | would allow multi-tenant apps | breaks the exact-match pin; audit surface | never in this milestone |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Google | assuming trailing-slash tolerance or path issuers | issuer is exactly `https://accounts.google.com`; refusal in the design matches reality |
| Keycloak | blaming gr8r for `iss` mismatch | fix `KC_HOSTNAME` / realm Frontend URL / proxy-headers server-side; docs lead with this |
| Okta | using the org AS issuer (`https://org.okta.com`) when the app lives on a custom AS | `OIDC_ISSUER_URL` must be the custom AS issuer (`/oauth2/<id>`); recipe shows where to copy it from |
| Auth0 | cert mode with 600s assertion | Auth0 caps `exp − iat` at 300s (Pitfall 1); don't claim generic cert support for Auth0 |
| Authentik | assuming issuer = base URL | Authentik's issuer includes the application slug path (`/application/o/<slug>`) — the draft's example already reflects this; keep it |
| All | deleting `OIDC_ISSUER_OVERRIDE` before tests migrate | the draft sequences this; executor must migrate mock env in the same phase, or the SSO suites go red |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Widening Keycloak "Valid Redirect URIs" with wildcards | open-redirect style callback abuse | exact URI in recipe + caution note (Pitfall 6) |
| Accepting discovery `issuer` loosely (prefix match) | provider impersonation across realms/hosts | keep `doc.issuer !== config.issuer` exact; extend the completeness check only (add `authorization_endpoint` in generic mode, per locked design) |
| Trusting `email` without `email_verified` in generic mode | account takeover via unverified address at a weak IdP | locked claim-literal rule; absent-claim test vector (Pitfall 3) |
| Logging provider error bodies verbatim | token fragments / tenant hints in logs | existing `oidcHttpError` discipline already sanitizes (digits + `error` slug only) — keep the pattern for generic error shapes (Pitfall 8 last row) |
| Sending `client_secret` to an IdP whose discovery doc advertises different methods | benign for target set, but credential exposure on Basic-only-plus-logging setups | optional advertised-methods warning (Pitfall 4) |

## "Looks Done But Isn't" Checklist

- [ ] **Generic config branch:** verify rule 3 ambiguity throw fires *before* credential judging; a both-selectors config must never reach secret/cert derivation
- [ ] **Authorize URL in generic mode:** verify discovery is awaited inside `buildAuthUrl` and `authorization_endpoint` is in the completeness check — mock-IdP tests with a discovery doc *missing* `authorization_endpoint` must fail closed
- [ ] **Cert-mode `aud`:** verify entra goldens byte-identical AND generic vector uses the discovery token endpoint (not the issuer)
- [ ] **`OIDC_ISSUER_OVERRIDE` deletion:** verify zero references remain (grep) and mock suites pass with `OIDC_ISSUER_URL`
- [ ] **`trustTenantEmail` in generic mode:** verify forced `false` on the config object AND the boot note; server.js `tid` guard paths exercised
- [ ] **`email_verified` absent vector:** mock test with the claim omitted (not `false`)
- [ ] **`groups` in generic mode:** documented as UNMAPPED — no code change claimed
- [ ] **Real-IdP smoke test:** executed, findings recorded in the phase artifact (not just "planned")
- [ ] **Doc-contract tests:** existing Entra assertions unchanged; new generic assertions added

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Generic cert mode rejected by IdP (Pitfall 1) | LOW | document Entra-only (or per-provider) cert support; secret/pkce mode still works everywhere |
| Keycloak iss mismatch (Pitfall 2) | LOW | fix IdP hostname/proxy config; no gr8r redeploy |
| email_verified omission lockout (Pitfall 3) | LOW | map the claim at the IdP; password sign-in resumes via `OIDC_SSO_ONLY=false` |
| Discovery staleness after endpoint move (Pitfall 4) | LOW | restart the container |
| Golden drift (Pitfall 7) | MEDIUM | STOP-and-justify per house discipline; revert refactor if not explainable byte-for-byte |
| Redirect-URI mismatch (Pitfall 6) | LOW | re-register exact URI at provider |

## Pitfall-to-Phase Mapping

Phase numbers TBD by the roadmap; expected shape per the draft's 2–3-session estimate:

| Pitfall | Prevention Phase (expected) | Verification |
|---------|------------------------------|--------------|
| 1 cert-mode portability | config/aud code phase + docs | smoke test only if claimed; else docs state Entra-only |
| 2 issuer/discovery mismatch | docs (recipe) + code (completeness check) | Keycloak recipe symptom row; discovery byte-compare in smoke test |
| 3 email_verified variance | code tests + docs | absent-claim mock vector; doc-contract test for the no-substitute sentence |
| 4 discovery/JWKS cache | code tests (per-call refetch pin) + docs | unknown-kid repeat test green |
| 5 token-endpoint auth | docs only | per-provider note; goldens untouched |
| 6 redirect-URI traps | docs | exact URI in every recipe |
| 7 golden drift | aud-injection code phase | entra goldens byte-identical pre/post |
| 8 mock blind spots | final verification step | smoke-test findings recorded in VERIFICATION artifact |
| 9 groups claim semantics | docs (+optional boot note) | doc-contract test asserts the limitation sentence |

## Sources

- Auth0 Support Center — "Invalid Client Error With Private Key JWT Authentication" (exp−iat ≤ 300s). HIGH.
- Auth0 docs — "Authenticate with Private Key JWT" (kid header, alg-must-match, aud = token endpoint). HIGH.
- Google OIDC discovery document (issuer `https://accounts.google.com`; RS256-only;
  `token_endpoint_auth_methods_supported` incl. client_secret_post). HIGH.
- Okta docs — OAuth client authentication (basic + post supported). HIGH.
- phasetwo.io OIDC Discovery Inspector; keycloak/keycloak#27660; Keycloak forum issuer threads
  (request-derived issuer, frontendUrl/proxy-headers fixes). HIGH.
- opensearch-project/ml-commons#5171 research note (kid-based key selection across
  Okta/Keycloak/PingOne/Auth0; x5t#S256 as Entra convention). MEDIUM.
- `docs/draft-sso-generic-idp.md` (locked design), `oidc.js` (existing failure-reason chain,
  refetch-once, golden discipline), `.planning/PROJECT.md` v3.16 live-tenant precedent.
- House precedents: byte-pin discipline (D-130/131), D-130-9 log invariant, T-108-06 error-body
  hygiene.

---
*Pitfalls research for: SSO Generic-IdP Extension (v3.18)*
*Researched: 2026-12-02*
