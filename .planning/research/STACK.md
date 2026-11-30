# Stack Research — OIDC Multi-Mode Token Auth (PKCE / secret / certificate)

**Domain:** Self-hosted zero-dependency Node.js app — Entra ID OIDC token-endpoint authentication modes
**Researched:** 2026-11-30
**Confidence:** HIGH (Microsoft Learn doc verified 2026-06-updated; node:crypto APIs verified empirically on node v24.21.0; RFCs pinned by section)

## Headline verdict

**Zero new dependencies.** node:crypto + global fetch cover all three modes. The milestone adds no packages — `jsonwebtoken`/`jose`/`openid-client` stay banned (project D-01 invariant, pinned by `test/dependencies.test.mjs`). All changes are confined to `oidc.js` (`readConfig`, token POST body assembly in `exchangeCode`, plus two new small helpers: `clientAssertion()` and a cert/key loader).

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| node:crypto (X509Certificate) | Node ≥ 15.6 (repo runs v24.21.0) | Parse the operator's PEM cert; derive thumbprints | `new crypto.X509Certificate(pem)` gives `.raw` (DER bytes) and `.fingerprint` (SHA-1, colon-hex) — verified on this machine. Everything Entra needs is derivable from `.raw`. |
| node:crypto (createSign / sign) | built-in | Sign the client assertion JWT | `crypto.sign('RSA-SHA256', data, key)` for RS256; `crypto.sign('sha256', data, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 })` for PS256 — both round-trip verified on v24. |
| node:crypto (createHash) | built-in | S256 PKCE challenge (already in `pkcePair()`) + SHA-1/SHA-256 cert thumbprints | Already used; thumbprint is one extra `createHash('sha1').update(cert.raw).digest('base64url')` call. |
| global fetch (existing) | Node ≥ 18 | Token POST per mode | Unchanged — only the body/headers vary per mode. AbortSignal.timeout(10s) house rule stays. |

**No supporting libraries, no dev tools, no new dev dependencies.** Installation section is intentionally empty:

```bash
# Nothing to install — node:crypto only. test/dependencies.test.mjs pin must not move.
```

---

## Mode 1 — PKCE-only (public client, no credential)

**Stack delta: none.** Same S256 pair, same authorize URL (already sends `code_challenge`/`code_challenge_method=S256`), token POST body simply **omits** `client_secret`.

RFC 7636 requirements the implementation must honor (already satisfied by `pkcePair()` — do not change it):

| Requirement | RFC section | Current code |
|---|---|---|
| Verifier length 43–128 chars, unreserved charset `[A-Z / a-z / 0-9 / "-" / "." / "_" / "~"]` | RFC 7636 §4.1 | 64-char base64url (48 random bytes) — base64url emits `A-Z a-z 0-9 - _`, all unreserved. ✔ |
| `code_challenge_method=S256` = BASE64URL(SHA256(verifier)) | RFC 7636 §4.2 | ✔ (oidc.js:71) |
| Authorization request carries `code_challenge` + `code_challenge_method`; token request carries `code_verifier` | RFC 7636 §4.3–4.5 | ✔ already |

**Entra requirement (fail-closed config, not crypto):** the app registration must have **"Allow public client flows" = Yes** in the Entra app manifest (`allowPublicClient: true`). Without it, a secret-less token request is refused. This is a documentation item, not code.

## Mode 2 — Client secret (existing behavior preserved)

**Stack delta: none.** `client_secret_post` (secret in the POST body, RFC 6749 §2.3.1) stays. Entra supports both `client_secret_post` and `client_secret_basic` (HTTP Basic header) — **do not switch to Basic**; keeping POST avoids touching a validated header path and needs no `Authorization: Basic base64(...)` helper. RFC 6749 §2.3.1 note: Basic sends the credentials *in the header* rather than the body — equivalent security, no advantage here.

## Mode 3 — Client certificate (private_key_jwt, RFC 7523)

### Assertion spec (verified against Microsoft Learn "certificate credentials", updated 2026-06)

**Token POST body** (replaces `client_secret`):

| Parameter | Value |
|---|---|
| `client_assertion_type` | `urn:ietf:params:oauth:client-assertion-type:jwt-bearer` (fixed, per RFC 7523 §2.2) |
| `client_assertion` | the signed JWT below |

Everything else in the existing `exchangeCode()` body (client_id, grant_type, code, redirect_uri, code_verifier) is unchanged.

**JWT header:**

| Param | Value | Notes |
|---|---|---|
| `alg` | `PS256` | Microsoft's current documented value ("should be PS256"). Entra also accepts `RS256` (PKCS#1 v1.5) — but the current doc leads with PS256; use PS256. |
| `typ` | `JWT` | |
| `x5t#S256` | base64url(SHA-256(cert.raw DER)) | Current doc's thumbprint parameter. |

**⚠ Legacy `x5t` (SHA-1) compatibility:** much older guidance and many libraries (including older MSAL output) use `x5t` = base64url(SHA-1(DER)). Empirically verified on this machine that both are one-liners from `crypto.X509Certificate`:

```js
const cert = new crypto.X509Certificate(certPem);
const x5tS256 = crypto.createHash('sha256').update(cert.raw).digest('base64url');  // x5t#S256
const x5tSha1  = crypto.createHash('sha1').update(cert.raw).digest('base64url');   // legacy x5t
// (cross-check: Buffer.from(cert.fingerprint.replaceAll(':',''), 'hex') is the same SHA-1 digest)
```

**Recommendation: send `alg: PS256` + `x5t#S256` (current documented shape).** If UAT against a real tenant ever rejects it, falling back to `alg: RS256` + `x5t` (SHA-1) is a two-line change — document the fallback, don't ship both headers.

**JWT claims (RFC 7523 §3 + Microsoft doc):**

| Claim | Value | Entra behavior (verified) |
|---|---|---|
| `iss` | `clientId` (the app GUID) | |
| `sub` | `clientId` — same value as iss | |
| `aud` | `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` — **the token endpoint URL, not the issuer** | Confirmed by current Microsoft doc; use the tenant-specific endpoint (the same `token_endpoint` from the existing discovery doc is ideal — it already equals this value). |
| `exp` | now + 10 min (600 s) | Microsoft: "keep it short — 5–10 minutes after nbf at most. Entra doesn't place restrictions on exp currently." 10 min is the documented ceiling — don't exceed it. |
| `nbf` | now (current time is appropriate per MS doc) | |
| `iat` | now | |
| `jti` | unique per assertion | `crypto.randomUUID()` — negligible-collision requirement of RFC 7519 §4.1.7. |

**Entra admin setup (documentation phase):** App registrations → Certificates & secrets → **Certificates** → Upload certificate (.cer). The uploaded cert's public key is what Entra verifies the assertion against. (Manifest route: `keyCredentials[].customKeyIdentifier` = base64(SHA-1 of DER) — crypto can compute it, but the portal upload is the self-hoster path to document.)

### Signing with node:crypto (no library — verified pattern)

```js
const input = `${b64u(header)}.${b64u(claims)}`;
const sig = crypto.sign('sha256', Buffer.from(input), {
  key: privateKey,                                     // crypto.createPrivateKey(keyPem) or the PEM string
  padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
  saltLength: 32,
});
const assertion = `${input}.${bufToB64u(sig)}`;
```

`crypto.sign('RSA-SHA256', ...)` is the drop-in RS256 variant if the fallback is ever needed.

### Credential source: inline PEM vs file path

- **File path** (recommended primary): `fs.readFileSync(path, 'utf8')` → straight into `crypto.createPrivateKey()` / `new crypto.X509Certificate()`. No escaping problems.
- **Inline env value**: PEM bodies are multi-line; `.env`-style files require quoted values with `\n` escapes. The loader should (a) accept the raw PEM, (b) tolerate `\n`-escaped values by unescaping `\\n` → `\n` and (c) tolerate the base64 re-flowed onto one line. `crypto.createPrivateKey` accepts a PEM *string* directly with header/footer lines — no stripping needed.
- **Suggested env names**: `OIDC_TLS_CERT` / `OIDC_TLS_KEY` (inline) and `OIDC_TLS_CERT_FILE` / `OIDC_TLS_KEY_FILE` (paths), resolved by the same fail-closed D-02 no-oracle pattern: exactly one mode resolvable, ambiguous config (secret AND cert present, or cert without key) refused at boot.

### Config resolution (fail-closed, D-02 extension)

| Resolved mode | Condition |
|---|---|
| none → disabled | as today, all three of tenant/client-id/credential missing |
| `certificate` | cert + key present (both file or both inline), **no** `OIDC_CLIENT_SECRET` |
| `secret` | `OIDC_CLIENT_SECRET` present, no cert/key |
| `pkce` | neither secret nor cert/key |
| **refused at boot** | secret AND cert present; cert without key; key without cert; exactly-one-mode violated |

PKCE is **always** sent in all three modes (constant layer) — the authorize URL and `code_verifier` stay untouched.

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `jsonwebtoken` / `jose` | Banned: zero-dependency D-01 invariant; assertion is ~15 lines of node:crypto | Hand-rolled assertion, mirroring the existing `verifyIdToken` style |
| `openid-client` | Full client library, drags deps + abstraction mismatch with hand-rolled flow | Extend `exchangeCode()` body |
| `client_secret_basic` | Works with Entra but changes a validated path for zero gain | Keep `client_secret_post` |
| `x5t` (SHA-1) as the primary header | Legacy; current Microsoft doc specifies `x5t#S256` | `x5t#S256` (keep SHA-1 as documented fallback) |
| `exp` > 10 min on the assertion | Microsoft guidance ceiling | 600 s |
| Reusing the id_token verify RSA path for the assertion | Wrong direction (verify vs sign) and hardcodes RS256 | Separate `clientAssertion()` helper |

## Integration Points in oidc.js

| Site | Change |
|---|---|
| `readConfig()` (oidc.js:50) | Add mode resolution per table above; expose `mode`, cert/key material, keep no-oracle (never log which var was wrong) |
| `pkcePair()` (oidc.js:69) | **Unchanged** — already RFC 7636-conformant |
| `buildAuthUrl()` (oidc.js:189) | **Unchanged** — PKCE already always sent |
| `exchangeCode()` (oidc.js:211) | Branch on mode: secret mode = current body; pkce mode = drop `client_secret`; cert mode = replace `client_secret` with `client_assertion` + `client_assertion_type` (fresh assertion per token call — new `jti`, new timestamps) |
| new `clientAssertion()` helper | Header + claims + PS256 sign, per spec above; per-call generation, no caching (jti uniqueness) |
| new cert/key loader | file-or-inline resolution, fail-closed |

## Sources

- Microsoft Learn — *Microsoft identity platform certificate credentials* (learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials, updated 2026-06-15): assertion header/claims table, aud = token endpoint, exp ≤ 10 min guidance, `client_assertion_type` value, x5t#S256 = base64url SHA-256 of DER — **HIGH**
- RFC 7636 §4.1–4.5 (PKCE verifier charset/length, S256), RFC 7523 §2.2/§3 (jwt-bearer client authentication), RFC 6749 §2.3.1 (client auth methods), RFC 7519 §4.1.7 (jti) — **HIGH** (pinned sections)
- Local empirical verification (node v24.21.0): `crypto.X509Certificate` fingerprint/raw, SHA-1 vs SHA-256 thumbprint derivation, PS256 + RS256 sign/verify round-trips, self-signed PEM load — **HIGH**
- Entra "Allow public client flows" requirement: Microsoft Entra app manifest docs — **MEDIUM** (doc read; behavior not tested against a live tenant)

---
*Stack research for: OIDC multi-mode token auth (PKCE / client secret / client certificate)*
*Researched: 2026-11-30*
