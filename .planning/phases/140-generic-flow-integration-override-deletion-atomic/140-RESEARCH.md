# Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) - Research

**Researched:** 2026-12-02
**Domain:** OIDC integration — discovery-driven authorize URL, private_key_jwt audience, email-trust policy extraction, deletion of a test-only issuer override
**Confidence:** HIGH — every code claim below was read from the working tree this session and carries a `path:line` anchor

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Generic flow: authorize URL + discovery (FLOW-01)
- **D-140-1:** `buildAuthUrl` becomes `async` **unconditionally** (both modes) on the enabled client object. Generic body awaits `ensureDisco()` and builds `new URL(doc.authorization_endpoint)` verbatim with the existing param set (`client_id`, `response_type`, `redirect_uri`, `response_mode=query`, `scope`, `state`, `nonce`, `code_challenge`, `code_challenge_method=S256`, `prompt=select_account`). Entra body stays byte-identical (issuer-shape rewrite `issuer.replace(/\/v2\.0$/, '')`), only the function is now async. Single production caller `server.js:6916` gains one `await` in an already-async route. Chosen over sync-entra/async-generic (a mode-dependent return type is a caller trap). — **Reversibility:** reversible — one method signature + one caller.
- **D-140-2:** `ensureDisco()` completeness requires `authorization_endpoint` **only when `config.idp === 'generic'`**; Entra keeps its current `jwks_uri`/`token_endpoint` check set. Missing field fails closed with the existing `oidc discovery document incomplete` error style. The discovery `issuer` `===` compare is unchanged (exact, no prefix match).
- **D-140-3:** Generic cert `aud` is the **same discovery `token_endpoint`** that `exchangeCode` already destructures and POSTs to — no second fetch, no re-derivation (structurally eliminates the "audience differs from POSTed endpoint" pitfall). The Phase-139 D-139-4 generic guard is deleted. Entra `aud` remains `config.assertionAud` (D-138-1), byte-frozen.

#### Generic email trust + Entra policy extraction (FLOW-03, COMPAT-02)
- **D-140-4:** Generic linking is **verified-email only**. In generic mode `canLink = true`; the existing gate `existing && !(canLink && verifiedEmail)` reduces to `existing && !verifiedEmail`, so a pre-existing local account links iff `claims.email_verified === true`. No `tid` pin and no guest-shape substitution (those are Entra/MSA concepts). Matches draft §5 "claim-literal, full stop". — **Reversibility:** costly — changing the generic linking rule later is an account-security policy change with user-visible sign-in impact.
- **D-140-5:** Generic `verifiedEmail = (claims.email_verified === true)` literally. An omitted claim or any non-`true` value is unverified → no link and no JIT provisioning, fail closed. A mock vector covers the omitted-claim case (FLOW-03).
- **D-140-6:** `OIDC_TRUST_TENANT_EMAIL` is **Entra-only**: `readConfig` keeps forcing `trustTenantEmail: false` in generic mode and emits **one fixed boot note** when the variable is truthy in generic mode (names the variable only — no values, no URL/credential content; once at resolve, only when set). Entra behavior is unchanged. The requirement wording ("ignored with a boot note") rules out a boot throw.
- **D-140-7:** Extract the Entra policy into an exported pure function in `oidc.js`:
  `resolveEmailTrust({ idp, tenantId, trustTenantEmail, claims }) -> { isPinnedTenant, guestShape, canLink, verifiedEmail }`.
  `server.js` callback calls it instead of the inline `:6980–:6994` block. Entra branch reproduces today's expressions exactly (`isPinnedTenant = claims.tid === tenantId`; `guestShape = (claims.idp non-empty && !== issuer) || String(claims.acct ?? '') === '1'`; `canLink = isPinnedTenant && !guestShape`; `verifiedEmail = claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape)`). Generic branch: `isPinnedTenant=false`, `guestShape=false`, `canLink=true`, `verifiedEmail = claims.email_verified === true`. Unit vectors appended to `test/oidc-config.test.mjs` (the readConfig/policy surface's test file). Rationale: deleting the override removes the only Entra-mode flow harness (research Gap 2), so the policy must be unit-testable. — **Reversibility:** reversible — pure extraction + call-site swap.
- **D-140-8:** The already-linked `(issuer, subject)` identity immunity (repeat logins resolve without re-checking the claim) is unchanged in both modes (draft §7: linking/JIT logic otherwise untouched).

#### Override deletion + mock migration (COMPAT-03)
- **D-140-9:** `OIDC_ISSUER_OVERRIDE` is deleted everywhere: the `readConfig` Entra issuer derivation drops the override and always derives `https://login.microsoftonline.com/<tenantId>/v2.0`; the `oidc.js:46` and `server.js:45` comments drop the variable; no production read remains.
- **D-140-10:** Mock IdP reshapes to the **origin form**: `idp.issuer = idp.base` (no path); discovery is served at `/.well-known/openid-configuration`; the discovery document advertises `authorization_endpoint` = `${idp.base}/oauth2/v2.0/authorize` (keep the existing authorize route + `authorizeQueries` capture). The minted token `iss` and the discovery `issuer` are both `${idp.base}`. `validateIssuerUrl` is **not** changed in this phase (no Phase-139 re-open); the mock simply stops carrying the optional path. — **Reversibility:** reversible — test-helper only.
- **D-140-11:** All mock-driven e2e suites migrate to **generic mode** via `OIDC_ISSUER_URL: idp.issuer` and drop `OIDC_TENANT_ID` (setting both trips the Phase-139 ambiguity throw). Sites: 17 across `test/oidc-sso.test.mjs`, `test/oidc-byte-pin.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`; cert-flow expectations set `idp.tokenConfig.assertionAud` to the mock `token_endpoint`. This is the accepted research Gap-2 harness loss: Entra-mode **unit/golden/config** tests (`test/oidc-assertion.test.mjs` goldens, `test/oidc-byte-pin` body assertions, `test/oidc-config.test.mjs` Entra vectors) pass unchanged, and the Entra tid/canLink/trust policy is covered by the D-140-7 unit vectors.
- **D-140-12:** Doc-contract flip is part of the atomic unit: remove the `OIDC_ISSUER_OVERRIDE` row from `docs/DEPLOY.md` and `docs/wiki/en|fr/deploy-sso-oidc.md`, and update `test/oidc-docs.test.mjs` to stop asserting it is documented (assert absence instead). The full generic operator surface, recipes and `.env.example` block remain **Phase 141**.

#### Atomic delivery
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

### Deferred Ideas (OUT OF SCOPE)
- Full generic operator surface: `.env.example` dual-selector block, DEPLOY.md "Generic OIDC providers" section, EN/FR recipes, AADSTS scoping — **Phase 141** (DOCS-01..04).
- COMPAT-04 (generic cert-mode limitations documented/pinned: kid selection, 300s cap, PS256, Google `private_key_jwt`) — **Phase 141**.
- Real-IdP live smoke test (Google + Keycloak) — **Phase 141** ship gate (VERIFY-02).
- Generic `groups` claim → `group_mappings` mapping — **v3.19** candidate (documented as UNMAPPED, not coded).
- Auth0 full recipe — deferred per REQUIREMENTS (table row + trailing-slash note only).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (verbatim from REQUIREMENTS.md) | Research Support |
|----|---------------------------------------------|------------------|
| FLOW-01 | "Generic mode derives all endpoints from discovery — authorize URL from `authorization_endpoint` (completeness-enforced), token + JWKS already discovery-driven — with no provider-specific code branches" | §Concrete Edit Map 1.6 (`ensureDisco` completeness) + 1.9 (async `buildAuthUrl`); unit vectors in §6.3 |
| FLOW-03 | "Generic mode is claim-literal on `email_verified === true` for linking/JIT (no substitution); the omitted-claim case is covered by a mock test vector" | §Concrete Edit Map 1.11 + 2.4 (`resolveEmailTrust`); the existing omitted-claim e2e row (`test/oidc-sso.test.mjs:202-226`) survives migration and satisfies the vector |
| COMPAT-01 | "Entra deployments are byte-identical in behavior and env — absence of `OIDC_ISSUER_URL` selects entra mode; all existing Entra tests pass unchanged" | Entra authorize expression textually preserved (§1.9); `assertionAud` unchanged (§1.4); `test/oidc-assertion.test.mjs` golden untouched |
| COMPAT-02 | "`OIDC_TRUST_TENANT_EMAIL` is entra-only — ignored with a boot note in generic mode; the entra canLink/tid policy is extracted to a pure function so entra coverage survives the mock migration" | §1.7 (boot note beside `oidc.js:496`) + §1.11 (`resolveEmailTrust`); §6.4 Entra equivalence vectors |
| COMPAT-03 | "`OIDC_ISSUER_OVERRIDE` is deleted (production + tests); the mock IdP and all test suites configure via `OIDC_ISSUER_URL`; the generic flow suite runs green against the loopback mock" | §Concrete Edit Map 3 (mock), 4-8 (20 env sites), 9 (docs); §Verification Commands V1 |
</phase_requirements>

## Summary

The codebase is already discovery-driven for the token and JWKS legs. `ensureDisco()` fetches once, pins the document by exact `doc.issuer === config.issuer`, requires `jwks_uri` + `token_endpoint`, and both `exchangeCode` and `getJwks` consume the cached result. Phase 140 closes the two remaining Entra-shaped gaps — the **authorize URL** (built today from `config.issuer` by string rewrite, not from discovery) and the **client-assertion audience** (unreachable in generic mode behind the Phase-139 guard at `oidc.js:597-599`) — and then deletes the test-only `OIDC_ISSUER_OVERRIDE` escape hatch that the entire mock harness depends on. Deletion is the hard part: the mock, four spawned-server suites, the operator-doc matrix and two doc-contract test pins are mutually entangled, so the change can only land green as one unit.

Three findings dominate planning. **(1)** The locked `resolveEmailTrust({ idp, tenantId, trustTenantEmail, claims })` signature is missing a dependency: the Entra `guestShape` expression compares `claims.idp` against `OIDC.config.issuer` (`[VERIFIED: server.js:6981]`), so the pure function needs `issuer` as well. Reproducing the expression "exactly" without it is impossible. **(2)** The cert-mode wire pin `CERT_PAYLOAD_B64` cannot survive migration as a fixed literal: it encodes `aud` = `https://login.microsoftonline.com/t-1/oauth2/v2.0/token` (`[VERIFIED: test/oidc-byte-pin.test.mjs:131-132]`), while generic mode audiences on `http://127.0.0.1:<ephemeral-port>/token`. The payload expectation must become computed; the byte-exact *claim-set* pin survives unchanged at the builder level in `test/oidc-assertion.test.mjs`. **(3)** Three Entra-guest e2e rows (`[VERIFIED: test/oidc-sso.test.mjs:228-256]`) change outcome under generic mode — `idp`, `acct` and `tid` are ignored, so a verified guest email now links. Those rows must be replaced by `resolveEmailTrust` unit vectors, which is exactly what D-140-7 exists for; deleting them without replacement would silently drop account-takeover coverage.

The atomic boundary is also mechanically enforced by a test we did not have to write: `[VERIFIED: test/wiki-validation-134.test.mjs:212-229]` derives the canonical `OIDC_*` set from `docs/DEPLOY.md` (`:210`), requires `OIDC_VARS.length >= 10` (`:213`), requires both wiki pages to mention every one (`:224-225`) and forbids them from mentioning any var absent from DEPLOY.md (`:226-227`). Before this phase there are 11 vars; removing the override row leaves **exactly 10** `[VERIFIED: node -e census over docs/DEPLOY.md → 11, then 10]`. The doc-contract boundary is one variable wide in both directions.

**Primary recommendation:** one plan, five ordered tasks — (1) `oidc.js` (generic flow, `resolveEmailTrust`, boot note), (2) `server.js` call sites, (3) mock IdP reshape, (4) env migration + cert-aud expectations + guest-row→unit-vector move, (5) docs + doc-contract flip — then the full-suite gate before the single commit.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Authorize-URL derivation (FLOW-01) | API / backend (`oidc.js` client object) | — | Built server-side; the browser only receives a 302 `Location`. Moving the discovery fetch to the client would leak the fetch to a hostile context. |
| Discovery fetch + cache + issuer pin | API / backend (`ensureDisco` closure) | — | One shared cache warms `/start` and the callback; a second fetch path would create two failure modes and a pre-warm ordering hazard. |
| Client-assertion signing (carry-in) | API / backend (`buildClientAssertion` call site) | — | Private key never leaves the process; `aud` is an injected dep, not derived inside the builder. |
| Email-trust / linking policy (FLOW-03, COMPAT-02) | API / backend (`server.js` callback) | Pure module export (`oidc.js`) | The decision is authorization, so it stays server-side; extraction exists for testability after the Entra harness is deleted, not for relocation. |
| Mock IdP (COMPAT-03) | Test harness (in-process `node:http`) | — | Speaks the wire protocol only; its knowledge of production is `OIDC_ISSUER_URL`. |
| Operator doc contract | Docs (`docs/DEPLOY.md`, wiki EN/FR) | Doc-contract tests | Docs are pinned by suites, so they belong to the atomic unit, not a follow-up. |

## Standard Stack

**No new dependencies.** D-140-L3 forbids them; the phase is implemented entirely with what is already in the tree.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | v24.21.0 `[VERIFIED: node --version]` | Runtime; `package.json` declares `"node": ">=24"` `[VERIFIED: package.json:30]` | Project baseline; the suites and the server run on it |
| `node:test` + `node:assert/strict` | built-in | Unit and spawned-server e2e suites | House test stack — `[VERIFIED: package.json:20]` → `"test": "node --test --test-concurrency=2 test/*.test.mjs"` |
| `node:http` | built-in | Mock IdP (`test/helpers/oidc-idp.mjs`) | Existing harness; zero external infrastructure |
| `node:crypto` | built-in | PS256 signing, `x5t#S256`, timing-safe compares | Already the only crypto surface (`oidc.js:365-386`) |
| global `fetch` + `AbortSignal.timeout` | built-in | Discovery / JWKS / token transport (`oidc.js:440-443`) | Already used; no HTTP client dependency |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `node:sqlite` (`DatabaseSync`) | built-in | e2e DB assertions | Only inside spawned-server suites |
| `flock` | `/usr/bin/flock` `[VERIFIED: command -v flock]` | Serialize the full-suite gate | Phase-gate runs only |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `resolveEmailTrust` as a pure export | An inline branch in `server.js` | Rejected by D-140-7: override deletion kills the Entra e2e harness, so the policy must be unit-testable |
| Computed cert payload expectation | Keep `CERT_PAYLOAD_B64` as a literal | Impossible: generic `aud` embeds an ephemeral port (Pitfall P2) |
| Computed cert payload expectation | Re-pin the literal at runtime | Forbidden — a pin that regenerates itself proves nothing |

**Installation:** none. `package.json` is not modified.

## Package Legitimacy Audit

**Skipped — this phase installs no external packages.** D-140-L3 forbids new dependencies and pin moves; `test/dependencies.test.mjs` continues to enforce the dependency fence, and no task contains an `npm install` step.

## Architecture Patterns

### System Architecture Diagram

```
Browser                   server.js (API tier)                        IdP (mock / real)
  |                            |                                           |
  |-- GET /api/auth/oidc/start >|                                           |
  |                            |-- OIDC.buildAuthUrl()  [async] ---------->|
  |                            |     generic: await ensureDisco() -------->| GET {issuer}/.well-known/openid-configuration
  |                            |     entra : issuer.replace(/\/v2\.0$/,'') |     (no fetch)
  |                            |<-- { issuer, jwks_uri, token_endpoint,     |
  |                            |      authorization_endpoint (generic) }    |
  |<-- 302 Location: authorize -|    URL built from authorization_endpoint   |
  |                                                                        |
  |-- GET /api/auth/oidc/callback?code&state >|                            |
  |                            |-- state-hash compare (delete-on-use)      |
  |                            |-- OIDC.exchangeCode() ------------------->| POST {token_endpoint}
  |                            |     cert: aud = discovery token_endpoint   |
  |                            |           (generic) | config.assertionAud |
  |                            |           (entra)                          |
  |                            |<-- { id_token } ---------------------------|
  |                            |-- OIDC.getJwks() (cached discovery) ----->| GET {jwks_uri}
  |                            |-- verifyIdToken(iss/aud/exp/nonce)         |
  |                            |-- resolveEmailTrust() -> {canLink, verifiedEmail}
  |                            |-- link / JIT / refuse (logic unchanged)    |
  |<-- 302 "/" or "/login?sso=error"                                        |
```

The one new failure edge: in generic mode `/start` now depends on remote metadata, so an unreachable IdP surfaces as the dispatch's JSON 500 (Pitfall P8). Entra never fetches in `buildAuthUrl`.

### Recommended Project Structure

No new files. One pure export moves into an existing module; one test block moves between existing files.

```
oidc.js                              # generic flow branch, ensureDisco completeness,
                                     # resolveEmailTrust, boot note
server.js                            # await buildAuthUrl, resolveEmailTrust call site
test/helpers/oidc-idp.mjs            # origin-form issuer + authorization_endpoint
test/oidc-sso.test.mjs               # env migration, cert aud expectation, guest rows removed
test/oidc-byte-pin.test.mjs          # env migration, computed cert payload
test/oidc-config.test.mjs            # resolveEmailTrust vectors, buildAuthUrl vectors, boot note
test/oidc-docs.test.mjs              # override asserted absent
test/groups-sso.test.mjs             # env migration
test/domain-admission-sso.test.mjs   # env migration
docs/DEPLOY.md                       # override row deleted
docs/wiki/{en,fr}/deploy-sso-oidc.md # override row deleted
```

### Pattern 1: Branch-don't-refactor inside an existing method

**What:** add a `config.idp` branch *inside* `buildAuthUrl`, `ensureDisco` and the `exchangeCode` cert arm; leave the Entra expression textually identical.
**When to use:** every code edit in this phase.
**Why:** Entra byte-identity (COMPAT-01) is proven by unchanged goldens. A refactor that reorders Entra's URL construction invalidates `test/oidc-assertion.test.mjs` and `test/oidc-byte-pin.test.mjs` for no benefit.

Current Entra expression, to be preserved verbatim `[VERIFIED: oidc.js:545-546]`:

```js
      const base = config.issuer.replace(/\/v2\.0$/, '');
      const url = new URL(`${base}/oauth2/v2.0/authorize`);
```

Current discovery completeness check `[VERIFIED: oidc.js:513-515]`:

```js
    const doc = await fetchJson(`${config.issuer}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
    if (!doc.jwks_uri || !doc.token_endpoint) throw new Error('oidc discovery document incomplete');
```

### Pattern 2: Pure policy function with explicit dependencies

**What:** mirror `buildClientAssertion({ key, cert, clientId, aud, now, jti })` `[VERIFIED: oidc.js:365]` and `validateIssuerUrl(raw)` `[VERIFIED: oidc.js:223]` — no ambient reads, no `process.env`, no config object.
**When to use:** `resolveEmailTrust`.
**Why:** it makes the Entra policy provable *after* the Entra e2e harness is deleted.

Exact expressions to reproduce `[VERIFIED: server.js:6980-6982]` and `[VERIFIED: server.js:6993-6994]`:

```js
      const isPinnedTenant = claims.tid === OIDC.config.tenantId;
      const guestShape = (typeof claims.idp === 'string' && claims.idp !== '' && claims.idp !== OIDC.config.issuer) || String(claims.acct ?? '') === '1';
      const canLink = isPinnedTenant && !guestShape;
      const trustTenantEmail = OIDC.config.trustTenantEmail === true;
      const verifiedEmail = claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape);
```

Note the third line's dependency on `OIDC.config.issuer` — the reason `issuer` must join the pure function's inputs (Pitfall P1).

### Anti-Patterns to Avoid
- **Mode-dependent return type on `buildAuthUrl`** (sync entra / async generic): `await` works on both, so a missing `await` silently yields a string in entra mode and `[object Promise]` in generic — a bug that never reproduces locally in entra mode. `async` unconditionally (D-140-1).
- **Resolving the generic `assertionAud` at boot**: adds a discovery fetch inside `createOidc`, breaks the "SSO off emits nothing" boot purity, and contradicts `T11`, which pins `assertionAud === undefined` in the echo (`[VERIFIED: test/oidc-config.test.mjs:540]`).
- **Re-deriving the audience as `${issuer}/token`**: structurally wrong for providers whose token endpoint is not issuer-relative, and it reintroduces the audience-vs-POSTed-endpoint divergence D-140-3 removes.
- **Deleting the guest e2e rows without replacement**: silently drops account-takeover coverage (Pitfall P7).
- **Adding `OIDC_ISSUER_URL` to DEPLOY.md/wiki in this phase**: trips WIKI-03's bidirectional fidelity check and belongs to Phase 141 (Pitfall P6).
- **Regenerating `CERT_PAYLOAD_B64` in place**: a pin that updates itself proves nothing.

## Concrete Edit Map

Every anchor below was read from the working tree this session. Line numbers are HEAD as of 2026-12-02.

**Census note (CONTEXT says "17 sites"):** that figure counts `OIDC_ISSUER_OVERRIDE` occurrences in `test/oidc-sso.test.mjs` alone — **15 env literals + 2 comments** (`:4`, `:1210`) `[VERIFIED: grep -n OIDC_ISSUER_OVERRIDE test/oidc-sso.test.mjs]`. The full code-surface census is **20 env literals** across four files: 15 in `oidc-sso`, 3 in `oidc-byte-pin` (`:43`, `:87`, `:144`), 1 in `groups-sso` (`:37`), 1 in `domain-admission-sso` (`:53`). Plan 20 env edits plus the comments and the three operator-doc rows.

### 1. `oidc.js`

| # | Location | Change |
|---|----------|--------|
| 1.1 | `:46-47` header comment | Delete the override entry. Current text `[VERIFIED: oidc.js:46-47]`: `OIDC_ISSUER_OVERRIDE  TEST-ONLY issuer override for the mock IdP` / `(test/oidc-sso.test.mjs); never set in production.` |
| 1.2 | `:261-264` comment | Replace the "IGNORED, not deleted (deletion is Phase 140, D-139-8)" note with: generic issuer = `validateIssuerUrl`'s trimmed raw; entra issuer is always derived from `tenantId`. |
| 1.3 | `:265-267` issuer derivation | Drop the override read. Current `[VERIFIED: oidc.js:265-267]`:<br>`const issuer = idp === 'generic'`<br>`  ? validateIssuerUrl(issuerRaw)`<br>`  : text(env.OIDC_ISSUER_OVERRIDE) \|\| \`https://login.microsoftonline.com/${tenantId}/v2.0\`;`<br>New Entra arm: `` `https://login.microsoftonline.com/${tenantId}/v2.0` ``. |
| 1.4 | `:314-320` comment + `assertionAud` | Field text unchanged `[VERIFIED: oidc.js:318-320]`: `assertionAud: idp === 'entra'` / ``  ? `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token` `` / `  : undefined,`. Update only the comment: generic `aud` is supplied from the discovery `token_endpoint` at exchange time; the echo stays `undefined`. |
| 1.5 | `:326-328` comment + `trustTenantEmail` | Line unchanged `[VERIFIED: oidc.js:328]`: `trustTenantEmail: idp === 'entra' ? flag(env.OIDC_TRUST_TENANT_EMAIL) : false,`. Extend the comment: the boot note (1.7) is the operator signal that the variable is inert in generic mode. |
| 1.6 | `:511-517` `ensureDisco` | After the existing `if (!doc.jwks_uri \|\| !doc.token_endpoint) throw new Error('oidc discovery document incomplete');` `[VERIFIED: oidc.js:515]`, add:<br>`if (config.idp === 'generic' && !doc.authorization_endpoint) throw new Error('oidc discovery document incomplete');`<br>Same message, no new vocabulary, value-free. |
| 1.7 | `:496` boot log | Keep the enum line verbatim `[VERIFIED: oidc.js:496]`: ``if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);`` — then add the generic trust note immediately after:<br>``if (typeof log === 'function' && config.idp === 'generic' && flag(env.OIDC_TRUST_TENANT_EMAIL)) log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode');``<br>`env` is the `createOidc` parameter `[VERIFIED: oidc.js:468]` → `export function createOidc(env = process.env, { log, nowFn, jtiFn } = {}) {`; `flag` is module-level `[VERIFIED: oidc.js:84]` → `function flag(value, fallback = false) {`. The `CRED` regex `[VERIFIED: test/oidc-gates.test.mjs:54]` → `/(clientSecret\|clientCert\|clientKey\|x5tS256\|client_assertion\|keyPem\|certPem)/` does **not** match an env-var name, and the enum-template pin `[VERIFIED: test/oidc-gates.test.mjs:123]` only requires that the original line remain. |
| 1.8 | `:532-537` public-echo comment | Update the stale "Generic-mode assertionAud stays undefined (D-139-4)" wording `[VERIFIED: oidc.js:535-537]`. Do **not** change the echo object `[VERIFIED: oidc.js:539]` — `T11` pins individual fields and the echo is a manual allow-list. |
| 1.9 | `:544` `buildAuthUrl` | Mark `async`; branch only the base:<br>`async buildAuthUrl(redirectUri, { state, nonce, challenge }) {`<br>`  const base = config.idp === 'generic'`<br>`    ? (await ensureDisco()).authorization_endpoint`<br>`    : `${config.issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize`;`<br>`  const url = new URL(base);`<br>…then the existing `url.search = new URLSearchParams({…}).toString(); return url.toString();` `[VERIFIED: oidc.js:547-559]` untouched. Entra byte-identity holds because the Entra string expression is textually identical to today's. |
| 1.10 | `:590-612` cert branch | Delete the guard `[VERIFIED: oidc.js:597-599]` → `if (config.idp === 'generic') {` / `  throw new Error('oidc: cert exchange unavailable in generic idp mode — discovery aud wiring lands in Phase 140 (D-139-4)');` / `}`. Change `[VERIFIED: oidc.js:607]` → `aud: config.assertionAud,` to `aud: config.idp === 'generic' ? token_endpoint : config.assertionAud,`. `token_endpoint` is already destructured `[VERIFIED: oidc.js:567]` → `const { token_endpoint } = await ensureDisco();`. Update the guard comment block (`:591-596`). |
| 1.11 | new export (near `validateIssuerUrl`, `:223`, or near `buildClientAssertion`) | Add `resolveEmailTrust({ idp, issuer, tenantId, trustTenantEmail, claims })` → `{ isPinnedTenant, guestShape, canLink, verifiedEmail }`. Entra branch reproduces the five expressions quoted in Pattern 2 verbatim; generic returns `{ isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: claims.email_verified === true }`. **`issuer` is required** — see Pitfall P1. |

### 2. `server.js`

| # | Location | Change |
|---|----------|--------|
| 2.1 | `:45` header comment | Delete `OIDC_ISSUER_OVERRIDE   TEST-ONLY issuer override for the mock IdP — never in production` `[VERIFIED: server.js:45]`. |
| 2.2 | `:62` import | Add `resolveEmailTrust` to the existing oidc import. |
| 2.3 | `:6916` caller | `res.writeHead(302, { Location: await OIDC.buildAuthUrl(redirectUri, { state, nonce, challenge }) });` — the enclosing `async function handleApi` is at `:6734`, awaited from the dispatch at `:14798` `[VERIFIED: server.js:6734,6916,14798]`, so `await` is valid. |
| 2.4 | `:6963-6994` policy block | Replace the inline comment + five consts with one call. Keep `errorRedirect`, the identity lookup, the `:7001` gate, and the JIT/domain logic untouched. Destructure **only** `canLink` and `verifiedEmail` — ESLint `no-unused-vars` flags the other two. |

Call-site shape:

```js
const { canLink, verifiedEmail } = resolveEmailTrust({
  idp: OIDC.config.idp,
  issuer: OIDC.config.issuer,
  tenantId: OIDC.config.tenantId,
  trustTenantEmail: OIDC.config.trustTenantEmail === true,
  claims,
});
```

The gate downstream is unchanged `[VERIFIED: server.js:7001,7004]`: `if (existing && !(canLink && verifiedEmail)) return errorRedirect();` / `} else if (!verifiedEmail) {`.

### 3. `test/helpers/oidc-idp.mjs`

| # | Location | Change |
|---|----------|--------|
| 3.1 | `:5-6` header comment | Replace the "test-only OIDC_ISSUER_OVERRIDE knob" wording `[VERIFIED: test/helpers/oidc-idp.mjs:6]` with `OIDC_ISSUER_URL`, exactly as production configures generic mode. |
| 3.2 | `:131` discovery path | `if (url.pathname === '/v2.0/.well-known/openid-configuration')` → `'/.well-known/openid-configuration'` `[VERIFIED: test/helpers/oidc-idp.mjs:131]`. |
| 3.3 | `:133` discovery body | Add `authorization_endpoint: `${idp.base}/oauth2/v2.0/authorize`` alongside `issuer`/`jwks_uri`/`token_endpoint` `[VERIFIED: test/helpers/oidc-idp.mjs:133]`. |
| 3.4 | `:136-152` authorize route | **Unchanged** (`/oauth2/v2.0/authorize` + `authorizeQueries` capture) — this keeps the two `location.startsWith(`${idp.base}/oauth2/v2.0/authorize`)` assertions green (`test/oidc-sso.test.mjs:66`, `:1453`). |
| 3.5 | `:229` issuer | `idp.issuer = `${idp.base}/v2.0`;` → `idp.issuer = idp.base;` `[VERIFIED: test/helpers/oidc-idp.mjs:229]`. The minted token follows automatically via `iss: this.issuer` `[VERIFIED: test/helpers/oidc-idp.mjs:99]`. |
| 3.6 | `:97-110` default claims (optional) | The default payload still carries `tid: 't-1'` `[VERIFIED: test/helpers/oidc-idp.mjs:104]`. Under generic mode it is inert. Leaving it is harmless; removing it is cleaner but touches every row's expectations — **leave it**, and say so in a comment so the inert claim is not mistaken for policy. |

`http://127.0.0.1:<port>` passes `validateIssuerUrl` through the loopback carve-out `[VERIFIED: oidc.js:230-233]`:

```js
  const loopback = u.protocol === 'http:'
    && (u.hostname === '127.0.0.1' || u.hostname === '[::1]');
  if (u.protocol !== 'https:' && !loopback) {
```

### 4. `test/oidc-byte-pin.test.mjs`

| # | Location | Change |
|---|----------|--------|
| 4.1 | `:40-43`, `:85-87`, `:140-144` | In each env block replace `OIDC_TENANT_ID: 't-1',` + `OIDC_ISSUER_OVERRIDE: idp.issuer,` with `OIDC_ISSUER_URL: idp.issuer,` `[VERIFIED: grep -n OIDC_TENANT_ID/OIDC_ISSUER_OVERRIDE]`. |
| 4.2 | `:131-132` | Delete `CERT_PAYLOAD_B64` `[VERIFIED: test/oidc-byte-pin.test.mjs:131-132]`. Replace with a computed expectation that keeps the committed claim **shape** and swaps only `aud`:<br>`const expectedCertPayload = () => Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(CERT_PAYLOAD_GOLDEN, 'base64url')), aud: `${idp.base}/token` })).toString('base64url');`<br>Keep the original literal as `CERT_PAYLOAD_GOLDEN` so key order and every non-`aud` claim stay pinned by a committed artifact. `buildClientAssertion` serializes `{ iss, sub, aud, iat, exp, jti }` in that order `[VERIFIED: oidc.js:371-378]`, and `JSON.parse` preserves the literal's key order, so the spread does not reorder. |
| 4.3 | `:184` | `assert.equal(p, CERT_PAYLOAD_B64, …)` → `assert.equal(p, expectedCertPayload(), 'payload = committed claim shape with the live discovery token_endpoint as aud');` and add a decoded `assert.deepEqual(...)` of the same claim object for legibility. |
| 4.4 | `:162` | `assertionAud: 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token',` → `` assertionAud: `${idp.base}/token`, `` — evaluated inside the test body, after `before()` starts the mock `[VERIFIED: test/oidc-byte-pin.test.mjs:162]`. |
| 4.5 | `:127-128` comment | Describe `aud` as the mock's discovery `token_endpoint` (drop the `t-1` framing). |

`CERT_HEADER_B64` `[VERIFIED: test/oidc-byte-pin.test.mjs:129-130]` stays byte-identical — `aud` is payload-only. The strict-PSS signature verify and the Entra builder golden live elsewhere; see Pitfall P9 for what remains pinned where.

### 5. `test/oidc-sso.test.mjs`

Env sites, all read this session `[VERIFIED: test/oidc-sso.test.mjs]`: `:43`, `:135`, `:442`, `:593`, `:735`, `:975`, `:995`, `:1029`, `:1062`, `:1080`, `:1133` (each a `startServer` env object with `OIDC_TENANT_ID: 't-1'` + `OIDC_ISSUER_OVERRIDE: idp.issuer`), and `:1286`, `:1333`, `:1377`, `:1414` (each `{ ...FSV_ENV, OIDC_ISSUER_OVERRIDE: idp.issuer }`).

| # | Location | Change |
|---|----------|--------|
| 5.1 | `:4` header comment | Drop the `OIDC_ISSUER_OVERRIDE knob` wording. |
| 5.2 | `:43`, `:135`, `:442`, `:593`, `:735`, `:975`, `:995`, `:1029`, `:1062`, `:1080`, `:1133` | Swap `OIDC_TENANT_ID: 't-1'` + `OIDC_ISSUER_OVERRIDE: idp.issuer` for `OIDC_ISSUER_URL: idp.issuer`. These are call-time expressions, so `idp.issuer` is resolved. |
| 5.3 | `:1213-1217` `FSV_ENV` | Remove `OIDC_TENANT_ID: 't-1'` `[VERIFIED: test/oidc-sso.test.mjs:1215]`. Do **not** add `OIDC_ISSUER_URL` here — `FSV_ENV` is a module-load constant and `idp.issuer` is `null` then; the file's own comment `[VERIFIED: test/oidc-sso.test.mjs:1210-1212]` says exactly that. |
| 5.4 | `:1286`, `:1333`, `:1377`, `:1414` | `OIDC_ISSUER_OVERRIDE: idp.issuer` → `OIDC_ISSUER_URL: idp.issuer`. |
| 5.5 | `:426-432` | Delete module-level `ASSERTION_AUD` `[VERIFIED: test/oidc-sso.test.mjs:426]` → `const ASSERTION_AUD = 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token';` and turn `ASSERTION_KNOBS` `[VERIFIED: test/oidc-sso.test.mjs:427-432]` into `const assertionKnobs = () => ({ secret: null, assertionPublicKey: crypto.createPublicKey(FIXTURE_KEY), assertionAud: `${idp.base}/token`, assertionIss: 'cid' });`. Module-level evaluation would freeze `idp.base` as `null` (Pitfall P8). |
| 5.6 | `:455`, `:503`, `:527`, `:1311` | `assertionKnobs: ASSERTION_KNOBS` → `assertionKnobs: assertionKnobs()`. |
| 5.7 | `:549` | `{ ...ASSERTION_KNOBS, assertionAud: 'https://login.microsoftonline.com/other-tenant/oauth2/v2.0/token' }` → `{ ...assertionKnobs(), assertionAud: 'https://other.example/token' }` — any value ≠ the live `token_endpoint`. The wrong-aud row's intent (mock rejects a mismatched aud) is preserved. |
| 5.8 | `:481`, `:1318` | `assert.equal(jwtClaims.aud, ASSERTION_AUD, …)` and `assert.equal(aud, ASSERTION_AUD, …)` → `` assert.equal(…, `${idp.base}/token`, …) ``. |
| 5.9 | `:228-256` guest rows | **Delete the three-row loop.** Its claims (`idp: 'live.com'`, `acct: '1'`, `tid: 'other-tenant'` with `email_verified: true`) now LINK in generic mode, which is the intended flip (D-140-4). Move the coverage to `resolveEmailTrust` vectors (§6.4) in the same task and leave a one-line pointer comment (Pitfall P4). |
| 5.10 | `:202-226` unverified rows | **Keep.** `email_verified: false` and omitted both still fail closed under generic policy `[VERIFIED: test/oidc-sso.test.mjs:202-226]`. This is the FLOW-03 omitted-claim e2e vector; retitle from "pinned-tenant member" to "unverified email (generic claim-literal)". |
| 5.11 | `:258-283` fresh-email rows | **Keep** — outcomes unchanged: unverified fresh email → error `[VERIFIED: test/oidc-sso.test.mjs:258-271]`; verified fresh email → separate JIT account `[VERIFIED: test/oidc-sso.test.mjs:273-283]`. Retitle to drop the "guest" framing. |
| 5.12 | `:66`, `:1453` | **Unchanged** — discovery advertises `${idp.base}/oauth2/v2.0/authorize`. |

### 6. `test/oidc-config.test.mjs`

| # | Location | Change |
|---|----------|--------|
| 6.1 | `:559-586` `T14` | Replace the "generic + cert throws the D-139-4 guard" row with "generic + cert signs `aud` = discovery `token_endpoint`". The existing stub `[VERIFIED: test/oidc-config.test.mjs:576]` returns `{ issuer, jwks_uri, token_endpoint }` — it **must now also return `authorization_endpoint`**, or the rewritten `ensureDisco` throws `oidc discovery document incomplete` before the cert branch is reached. Capture `init.body`, decode the `client_assertion` payload and assert `aud` equals the stubbed `token_endpoint`; also assert both endpoints were fetched. |
| 6.2 | `:536-545` `T11` | **Unchanged** — `assertionAud` stays `undefined` in the boot echo `[VERIFIED: test/oidc-config.test.mjs:540]` → `assert.equal(cfg.assertionAud, undefined, 'generic assertionAud stays undefined in 139 (D-139-4)');`. |
| 6.3 | new block | `buildAuthUrl` vectors: (a) generic discovery missing `authorization_endpoint` → `assert.rejects(..., /oidc discovery document incomplete/)`; (b) entra `buildAuthUrl` **never fetches** (stub `fetch` that throws) and resolves to `https://login.microsoftonline.com/t-1/oauth2/v2.0/authorize?…` with exactly the ten documented params; (c) generic resolves to the discovery `authorization_endpoint` origin+path with the same ten params. |
| 6.4 | new block | `resolveEmailTrust` vectors. **Entra equivalence set:** pinned+verified; pinned+omitted with trust off → unverified; pinned+omitted with trust on → verified; `idp` claim ≠ issuer (guest); `idp` claim `''` (not guest); `acct: '1'`; `acct: 1` (number, `String()` path); foreign `tid`; already-`!isPinnedTenant`. These three (`idp`/`acct`/foreign-`tid`) are the migrated §5.9 rows. **Generic set:** `email_verified: true`; omitted; `'true'` string; `1`; `false` — each with `tid`/`acct`/`idp` present to prove they are ignored. |
| 6.5 | new block | Boot note: a `sinkLines({ ...GENERIC, OIDC_TRUST_TENANT_EMAIL: 'true' })` capture deep-equals `['oidc: mode=pkce idp=generic', 'oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode']`; the same env without the var emits only the mode line; entra + truthy emits only the mode line. Pin the exact string implemented in §1.7 (Pitfall P10). |

### 7. `test/oidc-docs.test.mjs`

| # | Location | Change |
|---|----------|--------|
| 7.1 | `:146-150` | Remove the `'OIDC_ISSUER_OVERRIDE'` entry at `[VERIFIED: test/oidc-docs.test.mjs:149]` from the required matrix list (the list spans `:146-150`). |
| 7.2 | `:157` | Replace the `TEST-ONLY` `assert.match` with an absence assertion whose needle is assembled so the COMPAT-03 grep gate (V1) stays clean: `const overrideName = ['OIDC_ISSUER', 'OVERRIDE'].join('_'); assert.ok(!deploy.includes(overrideName), '…')`. Never write the contiguous literal into a tracked `*.mjs`/`*.js`/`*.md` `[VERIFIED: test/oidc-docs.test.mjs:157]`. |
| 7.3 | `:109-117` activation-rule pins | **Do not touch** in this phase — they pin the current Entra-framed sentence and belong to Phase 141 (Pitfall P6, Assumption A5). |

### 8. `test/groups-sso.test.mjs`, `test/domain-admission-sso.test.mjs`

| # | Location | Change |
|---|----------|--------|
| 8.1 | `groups-sso.test.mjs:37` | `const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_OVERRIDE: idp.issuer });` → drop the tenant var, `OIDC_ISSUER_OVERRIDE` → `OIDC_ISSUER_URL` `[VERIFIED: test/groups-sso.test.mjs:37]`. |
| 8.2 | `domain-admission-sso.test.mjs:53` | Identical swap `[VERIFIED: test/domain-admission-sso.test.mjs:53]`. |
| 8.3 | audit note | Both suites were grepped for Entra-only claim shapes: the only `idp`/`acct`/`tid` hits are a comment (`groups-sso.test.mjs:914`) and the `oidc_identities.issuer` insert (`domain-admission-sso.test.mjs:360-363`, which uses `idp.issuer` and follows the reshape) `[VERIFIED: grep]`. Their `email_verified: true` rows keep their outcomes under generic policy. |

### 9. Docs

| # | Location | Change |
|---|----------|--------|
| 9.1 | `docs/DEPLOY.md:433` | Delete the `OIDC_ISSUER_OVERRIDE` matrix row `[VERIFIED: docs/DEPLOY.md:433]`. |
| 9.2 | `docs/wiki/en/deploy-sso-oidc.md:123` | Delete the same row `[VERIFIED]`. |
| 9.3 | `docs/wiki/fr/deploy-sso-oidc.md:130` | Delete the same row `[VERIFIED]`. |
| 9.4 | — | Do **not** add `OIDC_ISSUER_URL` anywhere (WIKI-03 boundary, Pitfall P6). |
| 9.5 | `docs/draft-sso-generic-idp.md` | **Do not touch** — untracked, and `WIKI-01` is the accepted red (D-140-L4). |

## Common Pitfalls

### Pitfall P1: `/start` gains a network dependency in generic mode
**What goes wrong:** `buildAuthUrl` now awaits `ensureDisco()`. If the IdP is unreachable, the throw propagates out of the `/api/auth/oidc/start` handler into the dispatch's generic error path, which answers a JSON 500 instead of the 302 a browser expects.
**Why it happens:** the authorize URL now depends on remote metadata (D-140-1: fetch inside `buildAuthUrl`, no boot pre-warm).
**How to avoid:** keep the error message value-free. The HTTP path already is (`fetchJson` throws `await oidcHttpError(res)`); a network failure throws a bare `fetch failed` TypeError. The dispatch catch `[VERIFIED: server.js:14812-14816]` logs via `logError(err)` and answers `{ error: 'Internal server error' }` — no credential material, though the operator-supplied issuer URL may appear in the server log (not secret). Do not add an ad-hoc redirect; a friendlier surface is a separate decision (Open Question 1).
**Warning signs:** a `/start` response that is 500 JSON while the IdP is down; entra mode unaffected (it never fetches).

### Pitfall P2: forgetting `await` at the single caller
**What goes wrong:** `Location: OIDC.buildAuthUrl(...)` without `await` sets the header to `[object Promise]`, and the browser is sent to a relative path named `[object Promise]`.
**Why it happens:** the method was synchronous before this phase; the call site is the one place that must change.
**How to avoid:** update `server.js:6916` in the same task as the `oidc.js` signature change, and rely on the existing happy-path assertion `location.startsWith(`${idp.base}/oauth2/v2.0/authorize`)` `[VERIFIED: test/oidc-sso.test.mjs:66]` to catch a Promise.
**Warning signs:** a 302 whose Location is `[object Promise]`; `test/oidc-sso.test.mjs` happy path fails at the prefix assertion.

### Pitfall P3: `url.search =` clobbers any query on the discovered endpoint
**What goes wrong:** `url.search = new URLSearchParams({...}).toString()` `[VERIFIED: oidc.js:547]` replaces the entire query string. If a provider's `authorization_endpoint` ships its own query parameters, they are dropped.
**Why it happens:** Entra's endpoint has no query, so the pre-existing code never faced this.
**How to avoid:** accept it for this phase — the ten params are entirely ours, and Entra must stay byte-identical, so switching to `searchParams.set` per key is a behavioural change for no gain here. Record it as an Assumption (A2) and a Phase-141 real-IdP concern.
**Warning signs:** a provider rejecting the authorize request for a parameter it embeds in its published endpoint.

### Pitfall P4: deleting the guest rows without replacement drops takeover coverage
**What goes wrong:** the `:228-256` loop is the only automated proof that an Entra guest (`idp`, `acct=1`, foreign `tid`) with `email_verified: true` never links. Generic mode ignores those claims, so the rows now link; deleting them to go green removes the coverage.
**Why it happens:** the override deletion removes the only way to run an Entra-mode flow against the mock.
**How to avoid:** port the three rows into `resolveEmailTrust` unit vectors (§6.4) in the same task. That is precisely D-140-7's rationale.
**Warning signs:** the diff deletes assertions with no new vectors.

### Pitfall P5: mock issuer origin change ripples further than expected
**What goes wrong:** `idp.issuer = idp.base` changes the minted `iss` claim `[VERIFIED: test/helpers/oidc-idp.mjs:99]`, the discovery `issuer` `[VERIFIED: test/helpers/oidc-idp.mjs:133]`, and every `oidc_identities.issuer` row written in tests.
**Why it happens:** one field feeds three consumers.
**How to avoid:** the only hardcoded `/v2.0` sites in tests were audited `[VERIFIED: grep -rn "v2\.0" test/*.mjs test/helpers/*.mjs]`: `oidc-sso.test.mjs:66`, `:1453` (authorize path — unchanged), `oidc-idp.mjs:131` (discovery path — changed), `:136` (authorize route — unchanged), `:229` (issuer — changed). No test asserts the issuer column against a `/v2.0` literal; `domain-admission-sso.test.mjs:360-363` uses `idp.issuer`.
**Warning signs:** `verifyIdToken` issuer-mismatch failures across suites after the reshape — usually a discovery doc still advertising the old form.

### Pitfall P6: the WIKI-03 doc contract is bidirectional and one var wide
**What goes wrong:** `test/wiki-validation-134.test.mjs` derives `OIDC_VARS` from `docs/DEPLOY.md`, requires `length >= 10`, requires both wiki pages to mention every one, and forbids them from mentioning any var absent from DEPLOY.md. There are 11 vars today; removing the override row leaves exactly 10. Removing one row too many (9) fails the floor; adding `OIDC_ISSUER_URL` to one doc but not the other fails `invented`/`missing`.
**Why it happens:** the check is generated, not hand-maintained.
**How to avoid:** delete exactly three rows (DEPLOY, EN, FR) in one task and add nothing. `test/oidc-docs.test.mjs:146-150` and `:157` must flip in the same task or they fail first.
**Warning signs:** WIKI-03 names a `missing` or `invented` variable; the derived length prints 9.

### Pitfall P7: `FSV_ENV` is a module-load constant
**What goes wrong:** adding `OIDC_ISSUER_URL: idp.issuer` to `FSV_ENV` freezes the value as `null` (or `"null"`) because `before()` has not started the mock yet.
**Why it happens:** module top-level evaluates before any hook.
**How to avoid:** remove `OIDC_TENANT_ID` from `FSV_ENV` and pass `OIDC_ISSUER_URL: idp.issuer` at each of the four call sites `[VERIFIED: test/oidc-sso.test.mjs:1286,1333,1377,1414]`; the file's own comment `[VERIFIED: test/oidc-sso.test.mjs:1210-1212]` documents this trap.
**Warning signs:** every fresh-verifier row fails at boot with an issuer validation error on `null`.

### Pitfall P8: `ASSERTION_KNOBS` is also module-load
**What goes wrong:** the object is evaluated at import, so `assertionAud: `${idp.base}/token`` becomes `"null/token"` and every cert login is rejected by the mock's strict-PSS verifier expecting a specific `aud`.
**Why it happens:** same timing issue as P7, but inside an object literal — easy to miss because the syntax looks like it is evaluated per test.
**How to avoid:** convert to a function (`assertionKnobs()`) called inside each test (§5.5-5.8).
**Warning signs:** the mock rejects `client_assertion` with an audience error in every cert row.

### Pitfall P9: the cert payload literal cannot survive
**What goes wrong:** `CERT_PAYLOAD_B64` bakes in `aud: https://login.microsoftonline.com/t-1/oauth2/v2.0/token` `[VERIFIED: test/oidc-byte-pin.test.mjs:131-132]`; generic `aud` is the mock's ephemeral `http://127.0.0.1:<port>/token`.
**Why it happens:** the literal was captured in the only mode that could reach the mock before this phase.
**How to avoid:** keep the literal as a *golden claim shape* and compute the expected base64 with a substituted `aud` (§4.2). Do not delete the byte-pin test; its purpose (payload serialization + key order + signature verify) survives.
**Warning signs:** a test that regenerates its own expectation — that is a tautology, not a pin.

### Pitfall P10: boot-note text versus the credential-leak gates
**What goes wrong:** `test/oidc-gates.test.mjs` scans every log call body for `CRED` and pins the enum line. A note that interpolates a value fails the scan; a note that replaces the enum line fails the pin.
**Why it happens:** the gate is whole-call-body and the enum line is asserted literally.
**How to avoid:** emit a second, separate, literal line with no interpolation, keeping the enum line untouched (§1.7).
**Warning signs:** gate (a) reports a leaking sink, or `:123`'s `assert.match` fails.

### Pitfall P11: `assert.rejects` against a cached discovery
**What goes wrong:** a completeness vector that mutates the stubbed discovery document after a successful call sees the cached `disco` and never re-fetches, so the assertion passes/fails for the wrong reason.
**Why it happens:** `ensureDisco` caches per client instance.
**How to avoid:** construct a fresh `createOidc` per vector (§6.3) and stub `fetch` before the first call; never reuse a client across vectors.
**Warning signs:** a missing-field vector that resolves instead of rejecting.

### Pitfall P12: generic `tenantId` is `null`, not absent
**What goes wrong:** `readConfig` echoes `tenantId: idp === 'entra' ? tenantId : null` `[VERIFIED: oidc.js:331]`. Code that assumes a string (template interpolation into a URL, `.replace`) produces `"null"` in generic mode.
**Why it happens:** the explicit-null echo is intentional (Pitfall 8 of Phase 139) and T11 pins it `[VERIFIED: test/oidc-config.test.mjs:542]`.
**How to avoid:** `resolveEmailTrust`'s generic branch ignores `tenantId`; nothing else may read it in the generic path.
**Warning signs:** a discovery URL or log line containing `null`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Authorize URL per provider | A URL template map (`/authorize`, `/oauth2/v2.0/authorize`, `/protocol/openid-connect/auth`…) | `doc.authorization_endpoint` | That is exactly the provider-specific branch FLOW-01 forbids; the provider already publishes it |
| JWT signing for the client assertion | A new signer or a JWT library | existing `buildClientAssertion` | PS256 + `x5t#S256` + claim order are byte-pinned; a new signer breaks goldens and the mock's strict verifier |
| Email-verification heuristics | `verified_email`, `email_verified` coercion (`== true`, `"true"`), domain allowlists | literal `=== true` | Locked by D-140-5; any coercion is an account-takeover surface |
| A second discovery fetch path | A boot-time pre-warm or a parallel fetch in the callback | the existing `ensureDisco` cache | Two paths create ordering hazards and double the failure modes |
| A new mock IdP | nock / msw / a second helper | `test/helpers/oidc-idp.mjs` | In-process, wire-level capture, zero deps, already models fail-closed rows |
| Constant-time secret comparison | manual `===` | existing timing-safe helpers | House rule enforced by `test/oidc-gates.test.mjs` |

**Key insight:** nothing here is new construction. The phase branches existing code and deletes an escape hatch; that is what makes a single green atomic commit realistic.

## Runtime State Inventory

> Rename/deletion phase: an env var disappears and a mock-derived value changes.

| Category | Items Found | Action Required |
|----------|-------------|-----------------|
| **Stored data** | `oidc_identities.issuer` in *test* databases changes from `http://127.0.0.1:<port>/v2.0` to `http://127.0.0.1:<port>`. Test DBs are created per run under a temp dir, so no migration. Production Entra rows keep `https://login.microsoftonline.com/<tenantId>/v2.0`. | None (test-only, recreated per run) |
| **Live service config** | None — `OIDC_ISSUER_OVERRIDE` was never a production knob (documented TEST-ONLY); no deployed config references it. | None |
| **OS-registered state** | None — no systemd unit, cron, pm2 name, launchd plist or Task Scheduler entry references the var. | None |
| **Secrets/env vars** | The var name `OIDC_ISSUER_OVERRIDE` is removed from `readConfig` and all suites. No secret *value* moves; cert/secret handling unchanged. | Code edit only |
| **Build artifacts** | None — no compiled artifact embeds the name; `package.json` untouched. | None |

**Canonical check:** after the phase, `grep -rn OIDC_ISSUER_OVERRIDE` returns hits only under `.planning/` (history) and the untracked `docs/draft-sso-generic-idp.md` (accepted-red source).

## Code Examples

The two production snippets are in §1.9 (`buildAuthUrl`) and §6.4-era shape below. These are the shapes the planner should hand to the executor.

### Async `buildAuthUrl` — branch the base only, keep everything else

```js
// oidc.js — entra expression preserved verbatim from oidc.js:545-546
async buildAuthUrl(redirectUri, { state, nonce, challenge }) {
  const base = config.idp === 'generic'
    ? (await ensureDisco()).authorization_endpoint
    : `${config.issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize`;
  const url = new URL(base);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    response_mode: 'query',
    scope: config.scopes,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}
```

### `resolveEmailTrust` — exact Entra expressions, explicit generic branch

```js
// oidc.js — expressions copied verbatim from server.js:6980-6982,6993-6994
export function resolveEmailTrust({ idp, issuer, tenantId, trustTenantEmail, claims }) {
  if (idp === 'generic') {
    return {
      isPinnedTenant: false,
      guestShape: false,
      canLink: true,
      verifiedEmail: claims.email_verified === true,
    };
  }
  const isPinnedTenant = claims.tid === tenantId;
  const guestShape =
    (typeof claims.idp === 'string' && claims.idp !== '' && claims.idp !== issuer) ||
    String(claims.acct ?? '') === '1';
  const canLink = isPinnedTenant && !guestShape;
  const verifiedEmail =
    claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape);
  return { isPinnedTenant, guestShape, canLink, verifiedEmail };
}
```

### Cert audience — the endpoint we are POSTing to

```js
// oidc.js exchangeCode — token_endpoint already destructured at oidc.js:567
const { token_endpoint } = await ensureDisco();
// … inside if (config.mode === 'cert'):
buildClientAssertion({
  key: config.clientKey,
  cert: config.clientCert,
  clientId: config.clientId,
  aud: config.idp === 'generic' ? token_endpoint : config.assertionAud,
  now: Math.floor(now() / 1000),
  jti: freshJti(),
});
```

### Unit-vector shape for the extracted policy

```js
// test/oidc-config.test.mjs — one table, both modes
const pinned = { tid: 't-1', email_verified: true };
assert.deepEqual(
  resolveEmailTrust({ idp: 'entra', issuer: 'https://login.microsoftonline.com/t-1/v2.0', tenantId: 't-1', trustTenantEmail: false, claims: pinned }),
  { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: true },
);
assert.deepEqual(
  resolveEmailTrust({ idp: 'generic', issuer: 'https://idp.example', tenantId: null, trustTenantEmail: false, claims: { tid: 'other', acct: '1', idp: 'live.com', email_verified: true } }),
  { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: true },
);
```

### Boot note — literal, value-free, beside the enum line

```js
// oidc.js:496 keeps its exact form; the note is a second call
if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);
if (typeof log === 'function' && config.idp === 'generic' && flag(env.OIDC_TRUST_TENANT_EMAIL)) {
  log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode');
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Hardcode or template the authorize endpoint per provider | Read `authorization_endpoint` from the discovery document | Phase 140 | Removes the last provider-specific URL branch (FLOW-01) |
| Static audience for a client assertion | Audience the assertion to the exact token endpoint it is POSTed to (RFC 7523 §2.2 intent) | Phase 140 | Structurally prevents audience confusion |
| Entra-only testability via a production-read override | Generic mode + loopback issuer validation + pure policy function | Phase 140 | Tests exercise the production path; policy proven by unit vectors |

**Deprecated/outdated:**
- `OIDC_ISSUER_OVERRIDE` — removed from production, tests and docs.
- The D-139-4 generic-cert guard — replaced by discovery-driven `aud`.

## Assumptions Log

> Claims below are `[ASSUMED]` — judgement calls not verified against a source authoritative for the specific claim. The planner/discuss-phase should confirm any that would become locked decisions.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `resolveEmailTrust` needs `issuer` in addition to the locked fields | Pitfall P1, §1.11 | Without it the Entra `guestShape` expression cannot be reproduced; Entra policy silently changes (COMPAT-01/02). |
| A2 | Clobbering a discovered endpoint's own query is acceptable this phase | Pitfall P3 | A query-bearing `authorization_endpoint` would be mis-invoked; Phase-141 real-IdP test is the detection point. |
| A3 | A discovery failure at `/start` may surface as the dispatch's JSON 500 | Pitfall P1, Open Question 1 | Operators see a 500 instead of `sso=error`; no test contract exists either way. |
| A4 | The three guest e2e rows are replaced by unit vectors, not preserved | Pitfall P4, §5.9 | Guest-linking coverage silently lost if vectors are skipped. |
| A5 | `OIDC_ISSUER_URL` is not documented in DEPLOY/wiki this phase (Phase 141) | Pitfall P6, §7.3, §9.4 | DEPLOY's activation sentence stays Entra-framed and slightly inaccurate for generic mode until 141. |
| A6 | Deleting the DEPLOY row leaves exactly 10 canonical vars (floor is 10) | Pitfall P6 | Confirmed by census this session (11 → 10); if another var is touched the floor fails. |
| A7 | The mock's default `tid: 't-1'` claim can stay | §3.6 | Harmless in generic mode, but misleading; no test depends on removing it. |
| A8 | Boot-note string is discretionary and must be pinned in the same task as the implementation | §1.7, §6.5 | A mismatch between implementation and test reds the suite. |
| A9 | Cert-key JWT signing (PS256, `x5t#S256`) is unchanged; no new crypto is introduced | Security Domain | If a generic provider requires `kid` instead of `x5t#S256`, that is COMPAT-04 / Phase 141, not this phase. |

## Open Questions (RESOLVED)

1. **Should `/start` map a discovery failure to `/login?sso=error`?** — **RESOLVED:** no; defer to Phase 141. The plan keeps the existing dispatch JSON 500 (Task 2 §2.3, RESEARCH P1/A3).
   - What we know: today the handler lets the throw reach the dispatch (JSON 500); entra never fetches.
   - Unclear: whether a value-free 500 on a browser-initiated route is acceptable UX.
   - Recommendation: do not add the branch in 140; raise it in Phase 141 alongside the real-IdP failure-mode docs.

2. **Should the mock drop its default `tid: 't-1'` claim?** — **RESOLVED:** keep it, commented as inert in generic mode (Task 3 §3.4).
   - What we know: `[VERIFIED: test/helpers/oidc-idp.mjs:104]` mints it on every token; generic mode ignores it.
   - Unclear: whether keeping it obscures the "generic ignores tid" intent.
   - Recommendation: keep it (fewer edited rows) and comment that it is inert.

3. **Does the boot note need an entra counterpart when the var is unset?** — **RESOLVED:** no; the boot-note vector pins generic-only emission (Task 4 §4.8e).
   - What we know: entra behaviour is unchanged and the enum line already reports `idp=entra`.
   - Recommendation: no extra note; silence is the existing contract (`SSO off emits nothing`).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Everything | ✓ | v24.21.0 | — |
| npm | Suite runs | ✓ | 11.19.0 | — |
| git | Atomic commit | ✓ | present | — |
| `flock` | Serialized full-suite | ✓ | `/usr/bin/flock` | run `npm test` directly (more flake risk) |
| Loopback TCP | Mock IdP + spawned servers | ✓ | — | — |
| Network | **Not required** | — | — | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as enabled.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in) on Node v24.21.0 |
| Config file | none — glob in `package.json:20` |
| Quick run command | `node --test test/oidc-config.test.mjs` |
| Full suite command | `rm -rf /tmp/projects-*; flock /tmp/gr8r-test.lock -c 'npm test'` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| FLOW-01 | authorize URL from discovery `authorization_endpoint`; missing field → `oidc discovery document incomplete` | unit | `node --test test/oidc-config.test.mjs` | ✅ new vectors |
| FLOW-01 | generic sign-in completes end-to-end against the mock | e2e | `node --test test/oidc-sso.test.mjs` (happy path `:62`) | ✅ |
| FLOW-03 | omitted/`false`/non-`true` `email_verified` never links or provisions | unit + e2e | `test/oidc-config.test.mjs` + `test/oidc-sso.test.mjs:202-226` | ✅ (e2e row exists) |
| FLOW-03 | generic ignores `tid`/`acct`/`idp` | unit | `test/oidc-config.test.mjs` §6.4 | ❌ Wave 0 (new vectors) |
| COMPAT-01 | Entra assertion golden byte-identical | unit | `node --test test/oidc-assertion.test.mjs` | ✅ unchanged |
| COMPAT-01 | Entra authorize URL shape unchanged (no fetch on entra path) | unit | `test/oidc-config.test.mjs` §6.3(b) | ❌ Wave 0 |
| COMPAT-02 | Entra policy byte-equivalent after extraction | unit | `test/oidc-config.test.mjs` §6.4 | ❌ Wave 0 |
| COMPAT-02 | boot note only when generic + truthy | unit | `test/oidc-config.test.mjs` §6.5 | ❌ Wave 0 |
| COMPAT-03 | override absent from code/tests/docs | static | `grep -rn OIDC_ISSUER_OVERRIDE` (V1) | ✅ command |
| COMPAT-03 | mock + all suites boot generic from `OIDC_ISSUER_URL` | e2e | `node --test test/oidc-byte-pin.test.mjs test/oidc-sso.test.mjs test/groups-sso.test.mjs test/domain-admission-sso.test.mjs` | ✅ |
| COMPAT-03 | docs matrix fidelity both directions | static | `node --test test/wiki-validation-134.test.mjs test/oidc-docs.test.mjs` | ✅ |

### Sampling Rate
- **Per task commit:** `node --test test/oidc-config.test.mjs` (< 1 s).
- **Per wave merge:** the four spawned suites + `test/oidc-assertion.test.mjs`.
- **Phase gate:** full `npm test` green except `WIKI-01`, plus `npx eslint` on the touched files.

### Wave 0 Gaps
- [ ] `test/oidc-config.test.mjs` — `resolveEmailTrust` vectors (§6.4)
- [ ] `test/oidc-config.test.mjs` — `buildAuthUrl` async/discovery/completeness vectors (§6.3)
- [ ] `test/oidc-config.test.mjs` — boot-note vector (§6.5)
- [ ] `test/oidc-config.test.mjs` — T14 rewrite (§6.1)
- [ ] No framework install, no new fixture, no config file.

## Verification Commands

```bash
# V1 — override gone from production, tests and docs (history + untracked draft excluded)
grep -rn OIDC_ISSUER_OVERRIDE --include='*.js' --include='*.mjs' --include='*.md' . \
  | grep -v node_modules | grep -v '^./.planning' | grep -v 'docs/draft-sso-generic-idp.md'
# expect: no output

# V2 — unit + doc-contract surface
node --test test/oidc-config.test.mjs test/oidc-assertion.test.mjs \
            test/oidc-docs.test.mjs test/oidc-gates.test.mjs
# expect: fail 0

# V3 — spawned-server e2e surface
rm -rf /tmp/projects-* 2>/dev/null
node --test test/oidc-byte-pin.test.mjs test/oidc-sso.test.mjs \
            test/groups-sso.test.mjs test/domain-admission-sso.test.mjs
# expect: fail 0

# V4 — WIKI-03 green; WIKI-01 remains the ONLY red
node --test test/wiki-validation-134.test.mjs
# expect: all pass except "WIKI-01: every live docs/ entry and README.md …"

# V5 — phase gate
rm -rf /tmp/projects-* 2>/dev/null
flock /tmp/gr8r-test.lock -c 'npm test'
# expect: only the accepted WIKI-01 red

# V6 — lint the touched surface
npx eslint oidc.js server.js test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs \
            test/oidc-sso.test.mjs test/helpers/oidc-idp.mjs \
            test/groups-sso.test.mjs test/domain-admission-sso.test.mjs
# expect: 0 errors (pre-existing issues, if any, are out of scope — record them)

# V7 — the untracked draft stays untracked
git status --porcelain docs/draft-sso-generic-idp.md
# expect: "?? docs/draft-sso-generic-idp.md"
```

Observed baselines this session: `node --version` → `v24.21.0`; `node --test test/oidc-config.test.mjs test/oidc-assertion.test.mjs test/oidc-docs.test.mjs` → **92 pass / 0 fail**; `test/oidc-byte-pin.test.mjs` → **6 pass / 0 fail**; `test/wiki-validation-134.test.mjs` → **13 pass / 1 fail (WIKI-01)**.

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | authorization-code + PKCE + state/nonce; this phase only changes the authorize URL source |
| V3 Session Management | yes | session minted only after `verifyIdToken`; unchanged |
| V4 Access Control | yes | `resolveEmailTrust` gates linking/JIT; generic is claim-literal; entra carve-out preserved |
| V5 Input Validation | yes | `validateIssuerUrl` unchanged; discovery document checks: exact issuer, `jwks_uri`+`token_endpoint`, plus generic `authorization_endpoint` |
| V6 Cryptography | yes | `node:crypto` PS256 + `x5t#S256`; no new crypto, nothing hand-rolled |

| Threat pattern | STRIDE | Mitigation |
|----------------|--------|------------|
| Spoofed/mismatched discovery document | Spoofing | exact `doc.issuer !== config.issuer` throw; endpoints trusted only from that pinned doc |
| Audience confusion (assertion to A replayed to B) | Tampering | generic `aud` **is** the POSTed `token_endpoint` |
| Account takeover via omitted `email_verified` | Elevation of privilege | generic requires literal `true`; no substitution |
| Entra guest/foreign-tenant regression during extraction | Elevation of privilege | byte-equivalent expressions + unit vectors replacing the deleted e2e rows |
| Open redirect via authorize URL | Tampering | `redirect_uri` server-derived; unchanged |
| Credential/PII leak in logs | Information disclosure | value-free errors, enum-only boot line, `oidc-gates` scan (note is env-var name only) |
| Test escape hatch in production | Repudiation/Elevation | override deleted |

No new attack surface: the phase replaces an Entra-shaped derivation with provider metadata and removes a test-only bypass.

## Sources

### Primary (HIGH — read from the working tree this session)
- `oidc.js`: `:46-47`, `:84`, `:223-244`, `:247-334` (incl. `:265-267`, `:314-320`, `:328`, `:331`), `:365-386`, `:440-443`, `:468`, `:496`, `:511-517`, `:524-539`, `:544-559`, `:567`, `:590-612`
- `server.js`: `:45`, `:62`, `:6734`, `:6916`, `:6980-6994`, `:7001`, `:7004`, `:14798`
- `test/helpers/oidc-idp.mjs`: `:1-12`, `:60-130`, `:131-152`, `:155-240`
- `test/helpers/server.mjs`: `:16-70`
- `test/oidc-sso.test.mjs`: `:4`, `:43`, `:62-70`, `:135`, `:202-283`, `:424-431`, `:442`, `:455`, `:481`, `:503`, `:527`, `:549`, `:593`, `:735`, `:975-1133`, `:1210-1218`, `:1286`, `:1311-1318`, `:1333`, `:1377`, `:1414`, `:1453`
- `test/oidc-byte-pin.test.mjs`: `:40-43`, `:85-87`, `:127-132`, `:140-144`, `:162`, `:184`
- `test/oidc-assertion.test.mjs` (golden byte-pin, unchanged)
- `test/oidc-config.test.mjs`: `:530-590`
- `test/oidc-docs.test.mjs`: `:140-160`
- `test/oidc-gates.test.mjs`: `:5-17`, `:54`, `:123`
- `test/wiki-validation-134.test.mjs`: `:206-229`
- `docs/DEPLOY.md:428-438`; `docs/wiki/en/deploy-sso-oidc.md:118-128`; `docs/wiki/fr/deploy-sso-oidc.md:125-135`
- `package.json` (scripts, engines)

### Secondary (MEDIUM — planning artifacts)
- `.planning/phases/140-…/140-CONTEXT.md` (D-140-1..13, L1..L4, discretion, deferred)
- `.planning/REQUIREMENTS.md:20-28`, `:64-68`
- `.planning/ROADMAP.md` Phase 140 goal + success criteria
- `.planning/research/ARCHITECTURE.md`, `PITFALLS.md`, `SUMMARY.md`
- `.planning/phases/139-…/139-01-SUMMARY.md`

### Tertiary (LOW)
- RFC 7523 / OIDC Discovery best-practice framing (State of the Art) — not fetched this session; `[ASSUMED]`.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; every runtime/test primitive executed or read this session.
- Architecture: HIGH — every edit anchor is a line range read from the tree; the Entra expression is preserved textually.
- Pitfalls: HIGH — P5/P8/P9 were derived from the actual literals and module-load semantics; P6 was proven by the WIKI-03 derivation (11 vars → 10).

**Research date:** 2026-12-02
**Valid until:** HEAD moves. This file is a map of exact line numbers; treat it as stale after any commit touching `oidc.js`, `server.js`, `test/helpers/oidc-idp.mjs` or the OIDC suites. Re-verify anchors with V1 before executing.