# Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire generic mode through the full OIDC flow from discovery and retire the test-only issuer override. Concretely: `buildAuthUrl` derives the authorize URL from the discovery `authorization_endpoint` (async, completeness-enforced in generic mode only); generic cert mode audiences its client assertion on the discovery `token_endpoint` (replacing the Phase-139 D-139-4 guard); the callback email-trust policy becomes Entra-only via an exported pure function, with generic mode claim-literal on `email_verified === true`; and `OIDC_ISSUER_OVERRIDE` is deleted from production, the mock IdP, all suites, and the operator docs in one atomic unit.

**No new capabilities.** This is the integration phase: no generic `groups` mapping, no dynamic client registration, no issuer normalization, no new credential modes, and no full operator recipes — those stay deferred (141 / v3.19). Entra behavior and env remain byte-identical; the only Entra-shaped artifact removed is the override.

Requirements: FLOW-01, FLOW-03, COMPAT-01, COMPAT-02, COMPAT-03.
</domain>

<decisions>
## Implementation Decisions

### Generic flow: authorize URL + discovery (FLOW-01)
- **D-140-1:** `buildAuthUrl` becomes `async` **unconditionally** (both modes) on the enabled client object. Generic body awaits `ensureDisco()` and builds `new URL(doc.authorization_endpoint)` verbatim with the existing param set (`client_id`, `response_type`, `redirect_uri`, `response_mode=query`, `scope`, `state`, `nonce`, `code_challenge`, `code_challenge_method=S256`, `prompt=select_account`). Entra body stays byte-identical (issuer-shape rewrite `issuer.replace(/\/v2\.0$/, '')`), only the function is now async. Single production caller `server.js:6916` gains one `await` in an already-async route. Chosen over sync-entra/async-generic (a mode-dependent return type is a caller trap). — **Reversibility:** reversible — one method signature + one caller.
- **D-140-2:** `ensureDisco()` completeness requires `authorization_endpoint` **only when `config.idp === 'generic'`**; Entra keeps its current `jwks_uri`/`token_endpoint` check set. Missing field fails closed with the existing `oidc discovery document incomplete` error style. The discovery `issuer` `===` compare is unchanged (exact, no prefix match).
- **D-140-3:** Generic cert `aud` is the **same discovery `token_endpoint`** that `exchangeCode` already destructures and POSTs to — no second fetch, no re-derivation (structurally eliminates the "audience differs from POSTed endpoint" pitfall). The Phase-139 D-139-4 generic guard is deleted. Entra `aud` remains `config.assertionAud` (D-138-1), byte-frozen.

### Generic email trust + Entra policy extraction (FLOW-03, COMPAT-02)
- **D-140-4:** Generic linking is **verified-email only**. In generic mode `canLink = true`; the existing gate `existing && !(canLink && verifiedEmail)` reduces to `existing && !verifiedEmail`, so a pre-existing local account links iff `claims.email_verified === true`. No `tid` pin and no guest-shape substitution (those are Entra/MSA concepts). Matches draft §5 "claim-literal, full stop". — **Reversibility:** costly — changing the generic linking rule later is an account-security policy change with user-visible sign-in impact.
- **D-140-5:** Generic `verifiedEmail = (claims.email_verified === true)` literally. An omitted claim or any non-`true` value is unverified → no link and no JIT provisioning, fail closed. A mock vector covers the omitted-claim case (FLOW-03).
- **D-140-6:** `OIDC_TRUST_TENANT_EMAIL` is **Entra-only**: `readConfig` keeps forcing `trustTenantEmail: false` in generic mode and emits **one fixed boot note** when the variable is truthy in generic mode (names the variable only — no values, no URL/credential content; once at resolve, only when set). Entra behavior is unchanged. The requirement wording ("ignored with a boot note") rules out a boot throw.
- **D-140-7:** Extract the Entra policy into an exported pure function in `oidc.js`:
  `resolveEmailTrust({ idp, tenantId, trustTenantEmail, claims }) -> { isPinnedTenant, guestShape, canLink, verifiedEmail }`.
  `server.js` callback calls it instead of the inline `:6980–:6994` block. Entra branch reproduces today's expressions exactly (`isPinnedTenant = claims.tid === tenantId`; `guestShape = (claims.idp non-empty && !== issuer) || String(claims.acct ?? '') === '1'`; `canLink = isPinnedTenant && !guestShape`; `verifiedEmail = claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape)`). Generic branch: `isPinnedTenant=false`, `guestShape=false`, `canLink=true`, `verifiedEmail = claims.email_verified === true`. Unit vectors appended to `test/oidc-config.test.mjs` (the readConfig/policy surface's test file). Rationale: deleting the override removes the only Entra-mode flow harness (research Gap 2), so the policy must be unit-testable. — **Reversibility:** reversible — pure extraction + call-site swap.
- **D-140-8:** The already-linked `(issuer, subject)` identity immunity (repeat logins resolve without re-checking the claim) is unchanged in both modes (draft §7: linking/JIT logic otherwise untouched).

### Override deletion + mock migration (COMPAT-03)
- **D-140-9:** `OIDC_ISSUER_OVERRIDE` is deleted everywhere: the `readConfig` Entra issuer derivation drops the override and always derives `https://login.microsoftonline.com/<tenantId>/v2.0`; the `oidc.js:46` and `server.js:45` comments drop the variable; no production read remains.
- **D-140-10:** Mock IdP reshapes to the **origin form**: `idp.issuer = idp.base` (no path); discovery is served at `/.well-known/openid-configuration`; the discovery document advertises `authorization_endpoint` = `${idp.base}/oauth2/v2.0/authorize` (keep the existing authorize route + `authorizeQueries` capture). The minted token `iss` and the discovery `issuer` are both `${idp.base}`. `validateIssuerUrl` is **not** changed in this phase (no Phase-139 re-open); the mock simply stops carrying the optional path. — **Reversibility:** reversible — test-helper only.
- **D-140-11:** All mock-driven e2e suites migrate to **generic mode** via `OIDC_ISSUER_URL: idp.issuer` and drop `OIDC_TENANT_ID` (setting both trips the Phase-139 ambiguity throw). Sites: 17 across `test/oidc-sso.test.mjs`, `test/oidc-byte-pin.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`; cert-flow expectations set `idp.tokenConfig.assertionAud` to the mock `token_endpoint`. This is the accepted research Gap-2 harness loss: Entra-mode **unit/golden/config** tests (`test/oidc-assertion.test.mjs` goldens, `test/oidc-byte-pin` body assertions, `test/oidc-config.test.mjs` Entra vectors) pass unchanged, and the Entra tid/canLink/trust policy is covered by the D-140-7 unit vectors.
- **D-140-12:** Doc-contract flip is part of the atomic unit: remove the `OIDC_ISSUER_OVERRIDE` row from `docs/DEPLOY.md` and `docs/wiki/en|fr/deploy-sso-oidc.md`, and update `test/oidc-docs.test.mjs` to stop asserting it is documented (assert absence instead). The full generic operator surface, recipes and `.env.example` block remain **Phase 141**.

### Atomic delivery
- **D-140-13:** **One plan, one atomic commit.** Tasks may be ordered for reviewability, but the override deletion + mock reshape + 17-site env migration + doc-contract flip land together after a green local full-suite run. No intermediate red commit is created or pushed. — **Reversibility:** one-way in practice — an intermediate split leaves `main` red and bisect-broken, so the atomic shape is treated as a release constraint.

### the agent's Discretion
- Exact `resolveEmailTrust` field names (suggested above); prefer an explicit stable object shape (`isPinnedTenant:false`/`guestShape:false` in generic) over omitted keys.
- Exact boot-note wording (`OIDC_TRUST_TENANT_EMAIL` named, no values; one line, only when truthy in generic mode).
- Disabled-client `buildAuthUrl` stub stays a synchronous throw (routes gate on `OIDC.enabled`).
- Mock authorize path: keep `/oauth2/v2.0/authorize` (recommended, route/capture unchanged) or simplify to `/authorize`.
- Placement of the generic `email_verified`-omitted vector: `test/oidc-sso.test.mjs` beside the existing SSO-03 negatives.
- Whether the purity extraction lives near `validateIssuerUrl` or near the callback-policy comment in `oidc.js`.

### Locked invariants (carried, pre-decided — not re-asked)
- **D-140-L1:** Entra byte-identical: no `OIDC_ISSUER_URL` → Entra mode; issuer derivation, `assertionAud`, credential pipeline, `verifyIdToken`, and all goldens unchanged (COMPAT-01).
- **D-140-L2:** Generic issuer validation stays exactly as shipped in Phase 139 (https, path allowed, query/fragment refused, exactly one trailing slash, loopback carve-out); this phase adds no normalization.
- **D-140-L3:** No new runtime dependencies, no DDL, no pin moves (milestone targets).
- **D-140-L4:** `WIKI-01` (untracked `docs/draft-sso-generic-idp.md`) is the accepted red — do not "fix" it.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Owner-locked design
- `docs/draft-sso-generic-idp.md` — §4 (endpoint matrix, async `buildAuthUrl`, discovery completeness, cert `aud`), §5 (generic claim-literal email trust), §7 (what does not change), §9 (locked decisions), §10 (file-level examples). **Note:** §10.1's "origin-only, no path" issuer wording is superseded by the owner rulings in REQUIREMENTS.md (path allowed; exactly one trailing slash accepted).

### Milestone artifacts
- `.planning/REQUIREMENTS.md` — FLOW-01, FLOW-03, COMPAT-01..03, plus the three owner rulings header (issuer shape, cert-mode scope, real-IdP ship gate).
- `.planning/ROADMAP.md` — Phase 140 goal + 5 success criteria; suite baseline (`WIKI-01` do-not-fix).
- `.planning/phases/138-cert-mode-aud-injection/138-CONTEXT.md` — D-138-1 (`assertionAud` field), D-138-6.
- `.planning/phases/139-dual-selector-config-readconfig/139-CONTEXT.md` — D-139-3 (boot log), D-139-4 (cert guard this phase replaces), D-139-7/8 (Entra byte-identical; override deletion was deferred to 140).
- `.planning/phases/139-dual-selector-config-readconfig/139-01-SUMMARY.md` — post-139 code state + "notes for next phase".

### Research (pre-planning, high-value)
- `.planning/research/ARCHITECTURE.md` — §(b) async `buildAuthUrl` + completeness + caller, §(c) cert `aud` injection and golden touchpoints, §(d) `trustTenantEmail` and the **generic canLink gap**, **Gap 2** (Entra harness loss after override deletion), anti-patterns (mode-dependent return types, atomic split).
- `.planning/research/PITFALLS.md` — discovery issuer exactness, audience-equals-POSTed-endpoint, mock issuer pitfalls.
- `.planning/research/SUMMARY.md` — the atomic-unit paragraph (override deletion + mock reshape + 17 sites + doc-contract flip).

### Code
- `oidc.js` — `readConfig` (:247), `validateIssuerUrl` (:223), `createOidc` boot log (:496), `ensureDisco` (:511), `buildAuthUrl` (:544), `exchangeCode` cert branch (:590–611), header comment (:46).
- `server.js` — `:45` header comment; `:6916` `buildAuthUrl` caller; `:6980–6994` Entra policy block to extract; `:6963–6979` policy comment.
- `test/helpers/oidc-idp.mjs` — issuer (`:229`), discovery doc (`:131–134`), authorize route/capture (`:136–152`), token `iss` default (`:99`).
- `test/oidc-sso.test.mjs` (17 override sites), `test/oidc-byte-pin.test.mjs` (3), `test/domain-admission-sso.test.mjs` (1), `test/groups-sso.test.mjs` (1).
- `test/oidc-config.test.mjs` — policy unit vectors land here; Entra config vectors must stay green.
- `test/oidc-docs.test.mjs` — `:149`/`:157` override doc assertions to flip.
- `docs/DEPLOY.md`, `docs/wiki/en/deploy-sso-oidc.md`, `docs/wiki/fr/deploy-sso-oidc.md` — the override matrix row to remove.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ensureDisco()` cache — `buildAuthUrl` (generic) and `exchangeCode` share it, so the `/start` fetch warms the callback's discovery (one fetch, no pre-warm ordering hazard).
- `config.assertionAud` (D-138-1) — Entra cert `aud`, unchanged; generic gets `token_endpoint` from the same `ensureDisco()` result.
- `validateIssuerUrl` (D-139-2) — already validates the generic issuer and is reused verbatim; no change needed.
- Boot log emit (`oidc.js:496`) — the `OIDC_TRUST_TENANT_EMAIL` ignore-note can sit beside it (one line, enum/var-name only).
- `test/oidc-config.test.mjs` env scaffolding — reuse for `resolveEmailTrust` unit vectors.

### Established Patterns
- Fail-closed boot throws with named reasons; enum-only / value-free log lines (D-139-3/10).
- Branch-don't-refactor: mode check *inside* an existing method; the Entra body stays byte-identical (research Pattern 2).
- Pure functions with explicit deps (`buildClientAssertion`, `validateIssuerUrl`) — `resolveEmailTrust` follows.
- Test vectors appended to the file owning the surface (D-138-3 precedent).
- Atomic migrations: no commit may leave the suite red (roadmap 140 constraint).

### Integration Points
- `server.js:6916` — `Location: await OIDC.buildAuthUrl(...)` (the only production caller).
- `server.js:6980–6994` — replace the inline policy with `resolveEmailTrust(...)`; keep the surrounding identity/JIT/domain logic untouched.
- `exchangeCode` cert branch — replace the D-139-4 guard with `aud: token_endpoint`.
- Mock discovery doc — add `authorization_endpoint`; issuer origin change ripples to token `iss` and the helper comment.
- 4 test files — env swap (`OIDC_TENANT_ID` + `OIDC_ISSUER_OVERRIDE` → `OIDC_ISSUER_URL`).
</code_context>

<specifics>
## Specific Ideas

- The generic linking decision is **verified-email only** (`canLink = true`, gate on `email_verified === true`) — normal "sign in with Google to my existing account" behavior, per draft §5.
- The extraction must keep the Entra expressions byte-equivalent so the unit vectors prove the migration did not change policy.
- The mock keeps its `/oauth2/v2.0/authorize` route (only the *issuer* drops the path), so `authorizeQueries` capture and existing authorize assertions keep working.
- The atomic commit is a release constraint: if execution ever needs a red window, stop and re-plan rather than committing it.
</specifics>

<deferred>
## Deferred Ideas

- Full generic operator surface: `.env.example` dual-selector block, DEPLOY.md "Generic OIDC providers" section, EN/FR recipes, AADSTS scoping — **Phase 141** (DOCS-01..04).
- COMPAT-04 (generic cert-mode limitations documented/pinned: kid selection, 300s cap, PS256, Google `private_key_jwt`) — **Phase 141**.
- Real-IdP live smoke test (Google + Keycloak) — **Phase 141** ship gate (VERIFY-02).
- Generic `groups` claim → `group_mappings` mapping — **v3.19** candidate (documented as UNMAPPED, not coded).
- Auth0 full recipe — deferred per REQUIREMENTS (table row + trailing-slash note only).
</deferred>

---

*Phase: 140-Generic Flow Integration + Override Deletion (ATOMIC)*
*Context gathered: 2026-12-02*