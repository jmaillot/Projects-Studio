# Architecture Research — OIDC Multi-Mode Token Auth Integration

**Domain:** Self-hosted zero-dependency OIDC client (Entra ID), token-endpoint auth modes
**Researched:** 2026-11-30
**Confidence:** HIGH

## Standard Architecture

All changes live in one module (`oidc.js`) plus three touchpoints outside it
(`server.js` env header comment, `.env.example`, `docs/DEPLOY.md`). The SPA is
untouched: `/api/config` already exposes only `oidcEnabled` / `oidcSsoOnly`
(D-10), and neither changes — the mode is a server-side deployment concern,
not a UI concern. There is no settings UI work; "settings" here means docs +
env validation messaging (boot log only, following the D-11 five-door
boot-matrix precedent).

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│  readConfig(env) — MODIFIED: credential resolution               │
│                                                                  │
│  OIDC_CLIENT_SECRET ──┐                                          │
│  OIDC_CLIENT_CERT ────┼─► resolveCredential() →                  │
│  *_FILE variants ─────┘   { mode:'secret'|'cert'|'pkce',         │
│                            clientSecret | {cert, key, x5t} }     │
│  ambiguity (>1 family) → return null (fail-closed, D-02)         │
└──────────────┬───────────────────────────────────────────────────┘
               │ config object gains `authMode` field
┌──────────────▼───────────────────────────────────────────────────┐
│  createOidc closure                                              │
│   buildAuthUrl()  — UNCHANGED (PKCE rides always in every mode)  │
│   exchangeCode()  — MODIFIED: token body assembled per mode      │
│   buildClientAssertion() — NEW helper (cert mode only)           │
└──────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Status | Responsibility |
|-----------|--------|----------------|
| `readConfig(env)` | **modified** | Gains credential-mode resolution; same fail-closed no-oracle return contract (null = off) |
| `resolveCredential(env)` | **new** (module-local fn) | Maps env vars → exactly one mode; refuses ambiguity by returning null |
| `loadCertCredential(env)` | **new** (module-local fn) | Inline PEM or `*_FILE` read; builds private key object; computes x5t once at boot |
| `buildClientAssertion(config, tokenEndpoint)` | **new** (module-local fn) | Hand-rolled RS256 JWT over `node:crypto` (Pattern 1 discipline) |
| `exchangeCode()` | **modified** | Body assembly switches on `config.authMode`; `code_verifier` rides unconditionally in all modes |
| `buildAuthUrl()`, `pkcePair()`, `verifyIdToken()` | unchanged | PKCE pair, JWKS, id_token verification are mode-agnostic |
| `server.js` OIDC routes (start/callback, ~:6853–7030) | unchanged | They never see the credential; no route diff |
| `.env.example`, `docs/DEPLOY.md`, `server.js` header comment block (line ~42) | **modified** | Three-mode docs; new env vars documented |
| `test/oidc-sso.test.mjs` | **modified** | Mock IdP already accepts the POST — add mode-matrix tests |

## Integration Points (exact)

1. **`oidc.js:50-65` — `readConfig`**: replace the hard-coded `clientSecret`
   requirement with `resolveCredential()`. Existing line 54–55
   (`clientSecret` present-check) becomes mode resolution.
2. **`oidc.js:211-225` — `exchangeCode`**: the `URLSearchParams` literal is
   the token-body seam. Keep `client_id`, `grant_type`, `code`,
   `redirect_uri`, `code_verifier` as the shared base; append
   mode-specific credential fields via a switch.
3. **`oidc.js:1-32` header comment + D-01/D-02 contract text**: the D-01
   "client_secret rides the token POST body" comment (also at line 207 and
   `server.js:42`) must be amended to describe three modes — same-commit
   contract-annotation discipline.

## New Components

### 1. `resolveCredential(env)` — mode resolution (inside `readConfig`)

Inputs: `OIDC_CLIENT_SECRET`, `OIDC_CLIENT_CERT` (inline PEM, cert),
`OIDC_CLIENT_KEY` (inline PEM, key), `OIDC_CLIENT_CERT_FILE`,
`OIDC_CLIENT_KEY_FILE`.

Fail-closed precedence rules (recommendation):

1. Read both families: secret family = `OIDC_CLIENT_SECRET` (or
   `OIDC_CLIENT_SECRET_FILE`); cert family = cert+key present in the same
   *form* (both inline, or both `_FILE`) with non-empty content.
2. **Ambiguity refusal**: if more than one credential family (or more than
   one *form* within the cert family, e.g. inline cert AND cert file) is
   set → return `null` (indistinguishable from "off", D-02 no-oracle).
   Do NOT log which combination was seen. A dedicated ambiguity reason
   would itself be an oracle; keep the whole config off.
3. Exactly one family → `mode: 'secret'` or `mode: 'cert'`.
4. Zero families → `mode: 'pkce'` (public client) — the documented default.
5. Pre-existing tenant/clientId checks unchanged (lines 52–55).

Cert file form: `_FILE` values are file *paths* read via
`fs.readFileSync(path, 'utf8')` at boot (boot-frozen custody, S3
boot-frozen env precedent). Missing/unreadable file → `null` (fail-closed),
not a throw.

Recommended config shape:

```js
{
  authMode: 'secret' | 'cert' | 'pkce',
  clientSecret,          // secret mode only, else undefined
  credential: { key, x5t }, // cert mode only, else undefined
}
```

### 2. `buildClientAssertion()` — private_key_jwt builder

Per RFC 7523, Entra-style: claims `iss` = `aud` = token endpoint,
`sub` = client_id, `jti` = random UUID, `iat`/`exp` (5-minute lifetime —
assertions are single-use per POST; build fresh per call, don't cache).

```js
// verified empirically on Node v24.21.0 (also ≥18 LTS valid)
function buildClientAssertion(config, aud) {
  const header = { alg: 'RS256', typ: 'JWT', x5t: config.credential.x5t };
  const now = Math.floor(Date.now() / 1000);
  const payload = { iss: aud, sub: config.clientId, aud, jti: crypto.randomUUID(), iat: now, exp: now + 300 };
  const input = `${b64u(JSON.stringify(header))}.${b64u(JSON.stringify(payload))}`;
  const signature = crypto.createSign('RSA-SHA256')
    .update(input)
    .sign(config.credential.key);          // crypto.createPrivateKey(pem) result
  return `${input}.${Buffer.from(signature).toString('base64url')}`;
}
```

**x5t computation** — SHA-1 thumbprint of the DER cert, base64url.
`crypto.X509Certificate` (Node ≥15.6, present in Node 24 LTS — verified)
exposes `.fingerprint` = SHA-1 as colon-separated hex:

```js
const cert = new crypto.X509Certificate(pem);
const x5t = Buffer.from(cert.fingerprint.replaceAll(':', ''), 'hex').toString('base64url');
```

Cert/key parsing at boot: `crypto.createPrivateKey(keyPem)` once in
`loadCertCredential`; failure → `null` (fail-closed, same no-oracle rule).

### 3. Token POST body switch (`exchangeCode`)

```js
const base = {
  client_id: config.clientId,
  grant_type: 'authorization_code',
  code,
  redirect_uri: redirectUri,
  code_verifier: verifier,            // rides ALWAYS, every mode
};
if (config.authMode === 'secret')  base.client_secret = config.clientSecret;
if (config.authMode === 'cert') {
  base.client_assertion_type =
    'urn:ietf:params:oauth:client-assertion-type:jwt-bearer';
  base.client_assertion = buildClientAssertion(config, token_endpoint);
}
// 'pkce': nothing — public client
```

Note `client_assertion` must be built AFTER discovery resolves
`token_endpoint` (it is the `aud`) — the builder call sits below
`ensureDisco()` in `exchangeCode`, no ordering problem.

## Patterns to Follow

- **D-02 no-oracle preserved end-to-end**: any credential ambiguity,
  malformed PEM, missing file, unreadable key → whole SSO disabled, no
  distinguishing signal. A `logInfo`-style boot matrix line is acceptable
  only for the success case ("oidc: mode=cert") — Entra admins need the
  affirmation; refusals stay silent like every other disabled-config path.
- **Boot-frozen custody**: cert/key parsed once in `createOidc`'s
  `readConfig` path, never re-read per request.
- **Hand-rolled crypto only** (Pattern 1, zero-dependency invariant pinned
  by `test/dependencies.test.mjs`): `crypto.createSign`/`crypto.verify`
  already proven in `verifyIdToken`; the assertion builder is the same
  discipline in the sign direction.
- **Fail-closed reason chain, never throw**: `exchangeCode` keeps its
  throw-to-callback contract; config resolution keeps the null contract.

## Anti-Patterns to Avoid

- **Mode as env var** (`OIDC_AUTH_MODE=pkce`): rejected — mode is derived
  from what the operator supplied, never declared. Declared modes that
  disagree with supplied vars recreate the oracle problem.
- **Logging the refusal reason at boot**: leaks which credential family was
  ambiguous — violates D-02.
- **Caching the assertion**: it embeds `exp`; a cached one can expire
  mid-flight. Build per POST (cheap: one RSA sign).
- **Accepting cert+key in mixed forms** (inline cert, file key): forces the
  ambiguity refusal. Same form or nothing.

## Data Flow Changes

Config object: `readConfig` return gains `authMode` + credential fields;
`createOidc`'s public `config` exposure (line 184: `{tenantId, clientId,
issuer}`) must NOT gain `clientSecret`/credential material — keep the
public surface free of secrets (it feeds routes/UI). Nothing in server.js
reads `clientSecret` today; grep confirms only the header comment.

## Build Order (dependency-driven)

1. **Mode resolver** (`resolveCredential` + config shape) — pure function,
   fully unit-testable against the mock env; secret mode is a passthrough,
   so existing tests stay green (backward compat: secret-only env yields
   `mode:'secret'`, byte-identical POST body).
2. **PKCE-only mode** — trivially just "omit credential fields"; test with
   mock IdP accepting no-credential POST. Lowest-risk shipping step.
3. **Assertion builder + x5t** (`buildClientAssertion`, cert loader) —
   golden-vector unit tests: known RSA keypair → verify signature with
   `crypto.verify`, decode claims, check x5t against a known cert's
   SHA-1. Proven standalone BEFORE touching the POST path.
4. **Cert mode wiring** in `exchangeCode` — connects step 3's proven
   builder; mock IdP verifies the assertion like an id_token (reuse
   `verifyIdToken`'s shape→alg→signature chain in test).
5. **Ambiguity matrix + boot docs test** — env-combination matrix test
   (both families set → disabled; mixed cert forms → disabled), plus the
   `oidc-docs.test.mjs` harness (exists at `test/oidc-docs.test.mjs`)
   asserting DEPLOY.md documents every new env var.
6. **Docs** (`.env.example`, `docs/DEPLOY.md` three-mode Entra setup,
   `server.js` header comment) — last, after the contract text is stable.

Phases 1–2 could be one plan; 3–4 one plan; 5–6 one plan. Zero new
dependencies, zero DDL, zero SPA diff, zero locale key (no user-facing
refusal strings — config never half-enables).

## Sources

- Empirical verification on Node v24.21.0 (repo runtime): `crypto.createSign('RSA-SHA256')` sign/verify round-trip PASS; `crypto.X509Certificate` constructor present. `.fingerprint` = SHA-1 colon-hex is stable documented API since Node 15.6. — HIGH
- RFC 7636 (PKCE, existing `pkcePair`), RFC 7523 (private_key_jwt assertion shape: iss=aud=token endpoint, sub=client_id) — HIGH
- Codebase: `oidc.js` (full read), `server.js:42,62,6836-7030`, `.env.example:160-182`, `docs/DEPLOY.md:301-357`, `test/oidc-sso.test.mjs`, `test/oidc-docs.test.mjs` — HIGH
