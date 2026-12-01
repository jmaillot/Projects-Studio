# Phase 131: Assertion Builder & Mode Dispatch - Research

**Researched:** 2026-11-30
**Domain:** OIDC private_key_jwt client assertions (PS256) over node:crypto, boot-time cert validation, mode dispatch in `exchangeCode`
**Confidence:** HIGH (all code contracts read this session; crypto APIs verified against Node 24 docs)

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Boot-Time Cert Pair Validation
- **D-131-1:** Pairing rule — SPKI digest match: SHA-256 digest of the cert's SPKI vs the public key derived from the private key, constant-time compare, at boot.
- **D-131-2:** Key constraints — RSA ≥ 2048 bits only; EC/DSA/ed25519 and weak RSA refused with named reasons; encrypted (passphrase-protected) PEMs refused — no passphrase plumbing exists.
- **D-131-3:** Cert validity — refuse expired certs at boot (read notBefore/notAfter; refuse when outside the validity window).
- **D-131-4:** Refusal style — all cert failures (unparseable PEM, wrong type, size, mismatch, expiry) boot-throw inside createOidc/readConfig scope with named reasons, D-130-6/7 pattern: process exits before accepting traffic.
- **D-131-5:** x5t#S256 = base64url(SHA-256(DER of the leaf cert)), computed at boot from the loaded PEM. No legacy `x5t` header is sent (see D-131-25 for the fallback disposition).
- **D-131-6:** Refuse a world-readable private-key `_FILE` (mode & 0o077 ≠ 0). Inline `OIDC_CLIENT_KEY` env is exempt (no file to stat).

#### Assertion Builder Contract (Standalone)
- **D-131-7:** Golden shape — full-JWT goldens: committed literal signed JWTs (header.b64.payload.b64.sig) with injected clock+jti. Any header/claims/signature drift is caught byte-exact. — **Reversibility:** costly — the goldens become the regression tripwire for Phases 131–132 the same way the 130 body goldens are; replacing them later means re-deriving external openssl corroboration and re-basing the wire pins.
- **D-131-8:** Pure builder function `buildClientAssertion({ key, cert, clientId, tenantId, now, jti })` → signed JWT string. No side effects, explicit deps — matches the pure-function house style (readConfig, pkcePair).
- **D-131-9:** Vectors generated with node:crypto at fixture-generation time, signatures externally verified once with openssl during development, literals committed. Zero-dep safe, deterministic, externally corroborated.
- **D-131-10:** Freshness — two consecutive builds with the same fixed clock differ in jti only; exp = now + 600 pinned exactly.
- **D-131-11:** Claims/headers — minimal standard set: iss = sub = clientId, aud = exact tenant token endpoint URL, iat = now, exp = now + 600, jti fresh; header alg = PS256, typ = JWT, x5t#S256. No `nbf`, no aud array.
- **D-131-12:** Sign failures throw from the builder; exchangeCode lets them propagate — the callback's existing catch redirects to the generic error marker (same contract as fetchJson failures today). No new error shape.
- **D-131-13:** Test layout — standalone suite in its own file (`test/oidc-assertion.test.mjs`), direct-call, no server; green-before-wiring enforced by plan structure (130-01 precedent: commit the golden tests green against unchanged code first).

#### exchangeCode Mode Dispatch
- **D-131-14:** Conditional params inside exchangeCode — pkce/secret bodies byte-frozen (GOLDEN and PKCE_GOLDEN untouched); cert mode appends `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer` and `client_assertion=<JWT>` to the pkce shape. — **Reversibility:** costly — the pinned wire bodies are committed tripwires; a structural refactor (per-mode builders) would force re-deriving all three goldens.
- **D-131-15:** Cert-mode body pinned as a wire-captured committed literal (fixed fixtures + injected clock/jti make the assertion deterministic). Transport (form-urlencoded content-type, AbortSignal timeout) unchanged.
- **D-131-16:** Assertion built fresh per exchange (no caching). One boot-time assertion is rejected (violates per-exchange jti/exp freshness).
- **D-131-17:** IdP assertion rejection → 400 → throw → EXISTING generic error marker redirect. No new error surface, no flow-cookie clearing (that's IN-02's deferred hygiene scope).
- **D-131-18:** Gating matrix — adjacent pkce/secret/cert happy-path rows in oidc-sso.test.mjs (cert row commented as Phase 131's addition); refusal rows live in the unit suites, not the matrix.
- **D-131-19:** Cert material on config — config exposes clientCert/clientKey (PEM strings) + x5t thumbprint, mirroring the clientSecret precedent; the disabled/inert object keeps nulls.

#### `\n`-Escaped PEM Tolerance (Owner Ruling, OIDC-10)
- **D-131-20:** Scope — un-escape literal `\n` sequences inside loadCredential, CERT+KEY only (secret untouched); applies to inline AND `_FILE` values.
- **D-131-21:** Mixed rule — real newlines win: content with both real newlines and literal `\n` is treated as raw multi-line, no un-escape.
- **D-131-22:** Canonical order — read raw → un-escape (only when no real newlines present) → trim → parse → validate. Parity tests prove escaped and raw forms resolve identically (same SPKI digest, same boot mode).
- **D-131-23:** Docs — parity tests now in oidc-config; `.env.example`/DEPLOY.md wording deferred to Phase 133 (resolver var names already match what those files will document — same contract as 130).

#### Cert Pipeline Seam
- **D-131-24:** The cert load→parse→validate→x5t pipeline lives inside readConfig; all failures boot-throw named reasons. pkce/secret loader behavior stays byte-identical to 130 (their tests frozen).
- **D-131-25:** RS256/SHA-1 `x5t` fallback (OIDC-03) is docs-only — DEPLOY.md in Phase 133 documents it as an edge-case fallback gr8r does not send. Zero code support in 131.
- **D-131-26:** Validation depth summary — SPKI digest pairing, RSA ≥ 2048 only, refuse expired certs, refuse world-readable key `_FILE`, x5t#S256 computed at boot.

#### Test Infrastructure
- **D-131-27:** Key provisioning — committed PEM fixtures in `test/fixtures/` (2048-bit RSA test key + matching cert + a mismatched key for refusal tests); clearly non-production material. Committed keys make goldens reproducible across machines (generated keys would collapse the golden strategy).
- **D-131-28:** Mock IdP plumbing — the IdP verifies assertion signatures with the SAME fixture public key (one source of truth); new tokenConfig knobs for expectations only (aud/iss), matching the `secret: null` knob pattern.
- **D-131-29:** jti replay — the mock IdP keeps a seen-jti Set for the test run; a replayed jti → 400. Proves per-exchange freshness e2e (catches a static/cached assertion in the dispatch path).
- **D-131-30:** authorize + boot log — buildAuthUrl untouched (PKCE S256 in all modes); boot log stays exactly `oidc: mode=cert` via the D-130-9 line. No new log formats, no thumbprint in logs.

#### Error & Tracking Conventions
- **D-131-31:** Error prefix family — all cert boot refusals use one fixed prefix: `oidc: cert config — <named reason>`, pinned by a docs-style test (like D-130-9's mode line). Consistent with 130's `oidc: ambiguous config — ...` family.
- **D-131-32:** REQUIREMENTS.md status table — OIDC-03/09/10 flip to Complete as post-execution workflow housekeeping (like ROADMAP checkboxes in 130's tail), not as in-plan tasks.
- **D-131-33:** Performance — no explicit budget and no perf test; "build per exchange, no caching" implicitly requires microseconds; e2e timeouts would catch a regression.
- **D-131-34:** JWKS — getJwks/id_token verification is completely mode-agnostic; cert mode changes ONLY the token-request auth. Discovery, JWKS cache, unknown-kid refetch logic untouched.

### the agent's Discretion
- Internal file organization of the builder module (new file vs oidc.js section) — planner's call, subject to the standalone-suite layout (D-131-13).
- Exact wording of named reasons beyond the pinned `oidc: cert config — ` prefix.
- Fixture file naming within test/fixtures/.

### Deferred Ideas (OUT OF SCOPE)
- RS256/SHA-1 `x5t` fallback — documented in DEPLOY.md (Phase 133) only; zero code support (D-131-25).
- Flow-cookie hygiene on the disabled-OIDC callback path (130 review IN-02) — belongs in a hygiene/133 task.
- `nbf` check in verifyIdToken (130 review IN-01) — latent, hygiene backlog.
- Assertion-rejection dedicated error marker — rejected as error-taxonomy scope (Phase 133 territory); existing generic marker stays.

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OIDC-03 | Cert mode: private_key_jwt, PS256, `x5t#S256` = base64url(SHA-256(DER)), aud = exact tenant token endpoint URL, jti per exchange, exp ≤ 10 min | Builder contract D-131-8/10/11; x5t pipeline D-131-5/24; node:crypto PSS signing API verified below |
| OIDC-09 | Assertion builder via node:crypto only, golden-vector-proven standalone before wiring | D-131-7/9/13; green-before-wiring sequencing (130-01 precedent); committed PEM fixtures (D-131-27) |
| OIDC-10 | Inline PEM tolerates raw AND `\n`-escaped forms; cert+key validated at boot — no lazy failure | D-131-20/21/22 un-escape rule in loadCredential; D-131-1..6, D-131-24 boot validation pipeline |

</phase_requirements>

## Summary

Phase 131 extends the existing cert-mode skeleton in `oidc.js` with real cryptography. Today `readConfig` derives `mode='cert'` and loads CERT/KEY PEM strings (`oidc.js:140-143`) but nothing validates them or signs anything — `exchangeCode` (`oidc.js:309-329`) treats cert mode exactly like pkce mode (no credential params at all). This phase adds four things, in the owner-mandated order: (1) a pure `buildClientAssertion({ key, cert, clientId, tenantId, now, jti })` function producing a PS256-signed JWT with `x5t#S256` header, proven standalone against committed full-JWT goldens with openssl-corroborated signatures; (2) a boot-time cert pipeline inside `readConfig` (pair via SPKI digest, RSA ≥ 2048 only, expiry window, key-file permissions, all throwing `oidc: cert config — <reason>`); (3) `\n`-escape tolerance inside `loadCredential` for CERT/KEY only; (4) cert-mode dispatch in `exchangeCode` appending the two RFC 7521 params to the pkce body shape, with a third wire-captured golden literal pinning the cert body byte-for-byte.

The critical sequencing constraint (owner-ruled, 130-01 precedent): the standalone golden suite (`test/oidc-assertion.test.mjs`) must commit GREEN against unchanged code before any wiring touches `exchangeCode` — exactly how the 130 byte-pin was done (`test/oidc-byte-pin.test.mjs:2-6` states this discipline verbatim). The `exchangeCode` dispatch then is a minimal conditional append, NOT a refactor: the pkce/secret shapes are frozen tripwires, and per-mode builder restructuring was explicitly rejected as costly-to-reverse (D-131-14).

Everything is node:crypto only (zero-dep invariant pinned by `test/dependencies.test.mjs`). The crypto surface needed is small and verified against Node 24 docs: `crypto.sign('sha256', data, { key, padding: RSA_PKCS1_PSS_PADDING, saltLength: <digest-length> })` for PS256, `crypto.createHash('sha256')` for the thumbprint and SPKI pairing, `X509Certificate` for notBefore/notAfter/SPKI extraction.

**Primary recommendation:** Standalone builder + goldens first (Task 1, green on unchanged code), then boot-validation pipeline + `\n`-escape parity in readConfig, then cert-mode dispatch with a CERT_GOLDEN wire pin, then mock-IdP assertion verification + jti replay for e2e. Keep `exchangeCode` structurally frozen; append params conditionally.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Assertion builder (JWT signing) | API/Backend (oidc.js) | — | Server-side only; node:crypto; never bundled by Vite (same rule as totp.js) |
| Boot cert validation | API/Backend (readConfig via createOidc) | — | Boot-throw fail-closed before listen(); createOidc runs at server.js module scope |
| `\n`-escape PEM tolerance | API/Backend (loadCredential) | — | The single credential-loading seam; secret path untouched |
| Token-request auth dispatch | API/Backend (exchangeCode) | — | Existing token POST assembly; frozen body shapes |
| Assertion verification + jti replay | Test infra (mock IdP) | — | Test-only IdP extension; mirrors what Entra does |
| x5t/SPKI digest computation | API/Backend (readConfig) | — | Computed once at boot, cached on config |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| node:crypto | built-in (Node v24.21.0 present [VERIFIED: env probe]) | PS256 PSS signing, SHA-256 digests, X509Certificate parsing, timingSafeEqual | Zero-dep invariant (MUST — pinned by test/dependencies.test.mjs); no JWT libraries allowed (REQUIREMENTS.md Out of Scope) [VERIFIED: .planning/REQUIREMENTS.md:50] |
| node:fs | built-in | synchronous `_FILE` reads + statSync for permission checks (D-131-6) | Already imported in oidc.js [VERIFIED: oidc.js:69] |
| node:test | built-in | standalone assertion suite + IdP extension | Project test framework — `npm test` = `node --test --test-concurrency=2 test/*.test.mjs` [VERIFIED: package.json:19] |
| openssl CLI | OpenSSL 3.5.5 present [VERIFIED: env probe] | ONE-TIME development corroboration of golden signatures (D-131-9) — NOT a runtime dep | External verification of node:crypto output per the owner's corroboration requirement |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none) | — | — | Zero new dependencies; zero new packages |

**Installation:**
```bash
# nothing to install — zero-dep invariant
```

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| node:crypto PSS sign | jpsw/jose/jsonwebtoken libs | BANNED — zero-dep invariant + REQUIREMENTS Out of Scope |
| X509Certificate for cert parsing | crypto.verify against cert-as-public-key only | X509Certificate needed anyway for notBefore/notAfter (D-131-3) and SPKI digest (D-131-1) |

## Package Legitimacy Audit

**No external packages installed in this phase** — zero-dep invariant makes the audit trivially empty. node:crypto, node:fs, node:test are stdlib; openssl is used only as a development-time verification tool.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
                       ┌──────────────────────────────────────────────┐
                       │                  BOOT TIME                   │
                       │                                              │
  env (CERT/KEY vars) ──► loadCredential (un-escape \n if no real NL,   │
                       │  trim)  ──► readConfig cert pipeline:        │
                       │    parse cert (X509Certificate) ──┐          │
                       │    parse key ──► RSA≥2048? not-   │          │
                       │    encrypted? SPKI-match? not-    │          │
                       │    expired? key _FILE perms 0o077?│          │
                       │        any fail ──► boot-throw    │          │
                       │        `oidc: cert config — …`    │          │
                       │    all pass ──► x5t#S256 thumb    │          │
                       │  ──► config { clientCert, clientKey, x5t }   │
                       │  ──► log `oidc: mode=cert` ──► listen()      │
                       └──────────────────────────────────────────────┘
                                        │
                       ┌────────────────▼─────────────────────────────┐
                       │            LOGIN / TOKEN EXCHANGE            │
                       │                                              │
  callback(code) ──────► exchangeCode:                                 │
                       │    mode secret → client_secret param (FROZEN)│
                       │    mode pkce   → no credential param (FROZEN)│
                       │    mode cert   → buildClientAssertion(       │
                       │        { key, cert, clientId, tenantId,      │
                       │          now: Date.now()/1000,               │
                       │          jti: fresh random })                │
                       │        → append client_assertion_type=       │
                       │          urn:…jwt-bearer + client_assertion  │
                       │        POST form-urlencoded, 10s timeout     │
                       └────────────────┬─────────────────────────────┘
                                        │ token endpoint
                       ┌────────────────▼──────────────┐
                       │ IdP (Entra or mock):          │
                       │ verify PS256 sig via uploaded │
                       │ cert, aud/iss/exp, jti replay │
                       │ reject → 400 → throw →        │
                       │ generic /login?sso=error      │
                       │ accept  → tokens (unchanged   │
                       │ JWKS/id_token verify path)    │
                       └───────────────────────────────┘
```

### Recommended Project Structure

```
oidc.js                          # readConfig cert pipeline, loadCredential un-escape,
                                 # buildClientAssertion, exchangeCode dispatch
                                 # (builder in oidc.js is the recommended default —
                                 # discretion area, but a new file splits the
                                 # existing single-module convention for no gain)
test/
├── oidc-assertion.test.mjs      # NEW — standalone builder suite (goldens, direct-call)
├── oidc-byte-pin.test.mjs       # FROZEN — GOLDEN + PKCE_GOLDEN stay green; CERT_GOLDEN may
│                                # be added here or in oidc-assertion.test.mjs (planner's call)
├── oidc-config.test.mjs         # EXTEND — parity tests (\n-escaped vs raw), boot refusals
├── oidc-sso.test.mjs            # EXTEND — cert happy-path e2e row + jti replay row
├── helpers/oidc-idp.mjs         # EXTEND — assertion verify + seen-jti Set + knobs
└── fixtures/
    ├── oidc-client-test.key     # NEW — committed 2048-bit RSA private PEM (non-production)
    ├── oidc-client-test.crt     # NEW — matching self-signed cert
    └── oidc-client-wrong.key    # NEW — mismatched RSA key for refusal tests
```

### Pattern 1: PS256 signing with node:crypto

PS256 = RSASSA-PSS with SHA-256, salt length = digest length (32). node:crypto supports this via options-object `crypto.sign` [CITED: https://nodejs.org/api/crypto.html#cryptosignalgorithm-data-key-callback]:

```javascript
// PS256 (RSASSA-PSS, SHA-256, saltLength = 32)
const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), {
  key: crypto.createPrivateKey(privatePem),
  padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
  saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST, // 32 — matches PS256 spec
}).toString('base64url');
```

Verification side (mock IdP) mirrors it: `crypto.verify('sha256', data, { key: publicKey, padding: RSA_PKCS1_PSS_PADDING, saltLength: RSA_PSS_SALTLEN_DIGEST }, sig)`. Entra's PS256 verification accepts saltLength = digest length; the mock IdP should verify with the same standard parameters.

### Pattern 2: x5t#S256 thumbprint

```javascript
// base64url(SHA-256(DER of the leaf cert)) — D-131-5
const cert = new crypto.X509Certificate(certPem);
const x5tS256 = crypto.createHash('sha256').update(cert.raw).digest('base64url');
```

`X509Certificate.raw` is the DER encoding [CITED: https://nodejs.org/api/crypto.html#class-x509certificate]. This is exactly the Microsoft identity-platform definition of x5t#S256 [CITED: Microsoft Entra client-assertion docs — x5t#S256 = base64url SHA-256 thumbprint of the certificate DER].

### Pattern 3: SPKI digest pairing (D-131-1)

```javascript
// Pairing: SHA-256 of the cert's SPKI vs the public key derived from the private key.
const certSpki = new crypto.X509Certificate(certPem).publicKey.export({ format: 'der', type: 'spki' });
const keySpki  = crypto.createPublicKey(privatePem).export({ format: 'der', type: 'spki' });
// constant-time compare (timingSafeEq house pattern already exists in oidc.js:170-175 —
// NOTE: it takes Strings; for Buffers use crypto.timingSafeEqual directly on the DER)
const paired = certSpki.length === keySpki.length && crypto.timingSafeEqual(certSpki, keySpki);
```

DER SPKI export is canonical — identical bytes for the same key regardless of which handle it came from, so exact byte equality is correct here.

### Pattern 4: Key type / size / encryption checks (D-131-2)

```javascript
const keyObj = crypto.createPrivateKey(pem); // throws on unparseable / encrypted w/o passphrase
// encrypted PEM: createPrivateKey throws ERR_MISSING_PASSPHRASE when no passphrase supplied —
// catch and re-throw the named `oidc: cert config — encrypted private key` reason.
const { asymmetricKeyType, asymmetricKeySize } = keyObj;
// asymmetricKeyType === 'rsa' only; anything else ('ec','dsa','ed25519',…) → named refusal
// asymmetricKeySize >= 2048 or → named refusal
```

`asymmetricKeyType` and `asymmetricKeySize` on KeyObject are the documented inspection surface [CITED: https://nodejs.org/api/crypto.html#keyobjectasymmetrickeysize].

### Pattern 5: Cert validity window (D-131-3)

`X509Certificate.validFrom` / `validTo` are Date-accessible; safest check uses epoch millis via `Date.parse()` on the ISO strings, or better: compare against `cert.validFrom < now && now < cert.validTo` using the Date objects Node exposes (`validFromDate` / `validToDate` in modern Node). Verify against the local Node version at implementation time; a `new Date(cert.validTo).getTime() < Date.now()` check is the conservative portable form.

### Pattern 6: `\n`-escape tolerance in loadCredential (D-131-20/21/22)

The un-escape rule applies INSIDE loadCredential after read, before trim, CERT+KEY only:

```javascript
// D-131-22 canonical order: read raw → un-escape (only when no real newlines) → trim → parse
const hasRealNewline = raw.includes('\n');
const material = hasRealNewline ? raw : raw.replaceAll('\\n', '\n');
const value = material.trim();
```

Wait — order check against D-131-22: "read raw → un-escape (only when no real newlines present) → trim → parse". The literal-`\n` detection must run on the raw content BEFORE trim. Implementation detail: the existing code trims first (`oidc.js:103`); the new rule keys on raw content shape, so un-escape must precede trim or the parity test must key on the pre-trim form. Simplest compliant order: detect/unescape on raw, then trim. Scope guard: pass a flag (`loadCredential(env, base, { unescapeNewlines })`) or branch on `base === 'CERT' || base === 'KEY'` — secret MUST stay byte-identical (its tests frozen, D-131-24).

### Pattern 7: Green-before-wiring sequencing (130-01 precedent)

The plan MUST structure tasks so `test/oidc-assertion.test.mjs` commits GREEN against unchanged `exchangeCode` first — the builder is exported and directly called, so this is achievable without any dispatch change. Only then does the dispatch task touch `exchangeCode`, with CERT_GOLDEN pinned in the same task as the dispatch change (wire-captured via `idp.tokenBodies[0]`, identical discipline to the 130 goldens).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| PSS signature | Custom modular exponentiation / padding | `crypto.sign` with PSS options | Hand-rolled RSA is a security disaster; stdlib is exact |
| Cert parsing / expiry / SPKI | Regex over PEM text, manual ASN.1 | `crypto.X509Certificate` | ASN.1 parsing is subtle; X509Certificate exposes raw/publicKey/validTo |
| Constant-time compares | `===` on digests | `crypto.timingSafeEqual` (house pattern exists: oidc.js:170-175) | Timing side channels |
| PEM fixture generation | Hand-writing PEM text | `openssl req -x509 -newkey rsa:2048` once during development, commit output | Committed fixtures make goldens reproducible (D-131-27) |
| JWT base64url encoding | Custom base64 tweaks | `Buffer.toString('base64url')` (already used in oidc.js) | Handles padding-free alphabet correctly |

**Key insight:** every crypto primitive needed is already in node:crypto and the house style already hand-rolls RS256 verification (oidc.js:181-217) — the assertion builder is the mirror image (signing instead of verifying, PSS instead of PKCS1). Copy the structure, not new machinery.

## Common Pitfalls

### Pitfall 1: URLSearchParams stringifies a null as "client_secret=null"
**What goes wrong:** a null credential param on the wire breaks the IdP and the golden. Already hit and fixed in 130 (CR-01, oidc.js:311-319).
**Why it happens:** URLSearchParams coerces everything through String().
**How to avoid:** cert mode OMITS client_secret entirely (append assertion params to the pkce shape, per D-131-14) — never `params.set('client_secret', null)`.
**Warning signs:** a body literal containing `=null`.

### Pitfall 2: PSS salt length mismatch
**What goes wrong:** `crypto.sign('sha256', data, key)` without the options object does PKCS1v1.5 (RS256), not PSS — a valid-looking RS256 signature labeled PS256. The mock IdP verifying with PSS options would reject it; Entra would too.
**Why it happens:** the string-key overload of crypto.sign is PKCS1v1.5; the options-object overload is required for PSS.
**How to avoid:** always sign/verify with `{ padding: RSA_PKCS1_PSS_PADDING, saltLength: RSA_PSS_SALTLEN_DIGEST }`; golden vectors catch this byte-exactly.
**Warning signs:** header says PS256 but the openssl `dgst -sha256 -sigopt rsa_padding_mode:pss` verification fails.

### Pitfall 3: Encrypted (passphrase-protected) private key
**What goes wrong:** `crypto.createPrivateKey` on an encrypted PEM throws `ERR_MISSING_PASSPHRASE` with a generic message — must be caught and re-thrown as a named `oidc: cert config — …` reason (D-131-2/D-131-31), not leaked raw.
**How to avoid:** try/catch around createPrivateKey, map error codes to named reasons.
**Warning signs:** stack trace mentioning passphrase in boot output.

### Pitfall 4: Detecting encrypted PEMs vs unparseable PEMs
**What goes wrong:** both throw from createPrivateKey; conflating them gives wrong named reasons.
**How to avoid:** distinguish by error code (`ERR_MISSING_PASSPHRASE` = encrypted; other = unparseable). If the code is not distinguishable on Node 24, fall back to a PEM-body pre-scan for `ENCRYPTED` Proc-Type header — document which mechanism the test pins.

### Pitfall 5: `\n`-escape applied to the wrong credential or in the wrong order
**What goes wrong:** un-escaping SECRET would be a behavior change to a frozen path (D-131-24); un-escaping after trim changes mixed-form behavior.
**How to avoid:** scope strictly to CERT/KEY; run detect/unescape before trim (D-131-22 canonical order); parity tests prove escaped and raw forms yield the same SPKI digest and boot mode.
**Warning signs:** oidc-config secret tests red after the change.

### Pitfall 6: `x5t` vs `x5t#S256` header confusion
**What goes wrong:** sending the legacy SHA-1 `x5t` header (Phase 133 docs-only fallback, D-131-25) or computing x5t#S256 over the PEM text instead of DER.
**How to avoid:** compute over `cert.raw` (DER) only; the golden pins the header literally so any drift is caught byte-exactly.
**Warning signs:** golden test failure on the header object.

### Pitfall 7: aud = token endpoint URL must be the EXACT tenant URL
**What goes wrong:** Entra requires aud = `https://login.microsoftonline.com/<tenant>/oauth2/v2.0/token` (the token endpoint), not the issuer (`…/<tenant>/v2.0`, which is what config.issuer holds).
**Why it matters:** config.issuer is `https://login.microsoftonline.com/${tenantId}/v2.0` (oidc.js:144) — that is NOT the token endpoint.
**How to avoid:** derive aud from `ensureDisco().token_endpoint`-equivalent for the real Entra case; for the mock IdP, `idp.base + '/token'` is the token endpoint — aud must be the exact URL the POST goes to. In production the aud is the static Entra token endpoint per tenant. In readConfig, the aud can be computed deterministically: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`. For the mock-IdP path the ISSUER_OVERRIDE rewrites the issuer, so the assertion's aud must follow the override too — recommend computing aud from the config issuer base: replace `/v2.0` with `/oauth2/v2.0/token` (mirrors buildAuthUrl's `issuer.replace(/\/v2\.0$/, '')` pattern at oidc.js:288). Pin this in the golden so the derivation is explicit. [ASSUMED: the exact aud derivation rule for the override path — planner should confirm with a test row in the matrix; the mock IdP knob (D-131-28) makes the expectation configurable, which de-risks it.]
**Warning signs:** Entra AADSTS50027 / mock 400 on otherwise-valid assertion.

### Pitfall 8: jti collisions / non-freshness
**What goes wrong:** two builds with the same fixed clock must differ in jti only (D-131-10); a cached/boot-time assertion fails the mock IdP's replay check (D-131-29).
**How to avoid:** jti injected as a builder param (D-131-8) — call sites pass `crypto.randomUUID()` or randomBytes per exchange; tests pass fixed jtis.
**Warning signs:** mock IdP 400 on the second login in one test run.

### Pitfall 9: mutating the frozen pkce/secret paths
**What goes wrong:** refactoring param assembly into per-mode builders forces re-deriving all three goldens (D-131-14 explicitly flags this as costly-to-reverse).
**How to avoid:** keep the existing sequential `params.set` block untouched; cert mode appends two params after `code_verifier`. Note D-131-14 says "appends to the pkce shape" — so the cert body ordering is pkce-order + assertion params appended last. The CERT_GOLDEN literal pins whatever order is actually produced.
**Warning signs:** GOLDEN/PKCE_GOLDEN test failures.

### Pitfall 10: permission check on the wrong stat
**What goes wrong:** `mode & 0o077 !== 0` (D-131-6) must run on the KEY `_FILE` only, and the check happens on the file path (statSync), not on content. A symlinked key file resolves to target perms via statSync (correct — stat, not lstat, follows the link to the real key).
**How to avoid:** statSync the resolved path, check `(stat.mode & 0o077) !== 0` → named refusal. Inline env KEY is exempt (D-131-6 verbatim).
**Warning signs:** CI runners where a fixture is world-readable but tests expect boot success — committed test fixtures under test/fixtures/ may be mode 0644; the permission-refusal tests must chmod-then-boot with temp files, NOT use the committed fixtures (or the fixture files must be committed with restrictive modes, which git cannot fully enforce on all platforms — prefer chmod in-test on copies).

## Code Examples

### buildClientAssertion skeleton (matches D-131-8 signature exactly)

```javascript
// oidc.js — pure, explicit deps (D-131-8); claims/headers per D-131-11
export function buildClientAssertion({ key, cert, clientId, tenantId, now, jti, x5tS256 }) {
  const header = { alg: 'PS256', typ: 'JWT', 'x5t#S256': x5tS256 };
  const claims = {
    iss: clientId,
    sub: clientId,
    aud: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, // exact token endpoint (D-131-11)
    iat: now,
    exp: now + 600,   // pinned exactly (D-131-10)
    jti,
  };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), {
    key: crypto.createPrivateKey(key),
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
```

Note: D-131-8's stated signature does not list `x5tS256`; the thumbprint must reach the header somehow. Either pass it as an explicit param (recommended — keeps the builder pure and lets goldens inject it) or derive it from `cert` inside the builder (also pure). Planner's call under the agent's-discretion clause; derive-from-cert keeps the caller surface exactly as locked.

### exchangeCode dispatch (structural freeze)

```javascript
// oidc.js:309-329 shape UNCHANGED except the cert branch (D-131-14):
const params = new URLSearchParams();
params.set('client_id', config.clientId);
if (config.clientSecret != null) params.set('client_secret', config.clientSecret);
params.set('grant_type', 'authorization_code');
params.set('code', code);
params.set('redirect_uri', redirectUri);
params.set('code_verifier', verifier);
if (config.mode === 'cert') {
  const assertion = buildClientAssertion({
    key: config.clientKey,
    cert: config.clientCert,
    clientId: config.clientId,
    tenantId: config.tenantId,
    now: Math.floor(Date.now() / 1000),        // fresh per exchange (D-131-16)
    jti: crypto.randomUUID(),                  // fresh per exchange (D-131-16)
  });
  params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
  params.set('client_assertion', assertion);
}
return fetchJson(token_endpoint, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: params });
```

Note the dispatch needs `config.mode` — the outer returned `config` object (oidc.js:282) currently exposes mode; exchangeCode closes over the internal `config` which already has `.mode`. Also note the `exchangeCode` in production cannot take an injected clock — the CERT_GOLDEN wire test must therefore inject determinism via the mock IdP capture + fixed fixture + either a test-only clock seam or acceptance that the cert golden pins structure (params/order/percent-encoding of the assertion TYPE param) rather than the full literal, with the full-JWT literal pinned in the standalone suite instead. **The planner must decide this seam**: D-131-15 requires a wire-captured committed literal for the cert body — this forces a test-injectable clock/jti seam into exchangeCode (e.g., optional `now/jti` overrides on the internal exchangeCode, or an injectable `nowFn` on createOidc options). The simplest compliant option: `createOidc(env, { log, nowFn })` with a default `() => Date.now()` — but D-131-30 restricts new log formats, not options; and 130 already established the options-bag precedent (`{ log }`). Alternatively build the assertion via an injectable assertionFn. Flag for planner.

### Mock IdP assertion verification (extends test/helpers/oidc-idp.mjs)

```javascript
// tokenConfig knobs (D-131-28 pattern, matching secret: null at oidc-idp.mjs:99-104):
//   assertionPublicKey: Buffer|PEM — the fixture public key (same source of truth as server env)
//   assertionAud / assertionIss: expected values (knobs for expectations only)
//   seenJtis: Set — persists per test run (D-131-29); replay → 400
const assertion = form.get('client_assertion');
if (config.mode === 'cert') {
  // verify: 3 parts, header alg === 'PS256', verify with PSS options against fixture pubkey,
  // aud === expected, iss === expected, exp > now, jti not in seenJtis → else 400
}
```

The IdP must load the SAME fixture PEM public key the server booted with (one source of truth, D-131-28).

## Runtime State Inventory

Not applicable — this is a feature phase, not a rename/refactor/migration. (No stored data, live service config, OS-registered state, secrets, or build artifacts carry renamed strings. The only new runtime artifacts are committed test fixtures.)

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js ≥ 20 (X509Certificate, base64url, PSS options) | everything | ✓ | v24.21.0 [VERIFIED: env probe] | — |
| openssl CLI (one-time golden corroboration only, D-131-9) | fixture generation + signature verification | ✓ | OpenSSL 3.5.5 [VERIFIED: env probe] | node:crypto double-implementation check (weaker corroboration; openssl present so not needed) |
| node:test | all test files | ✓ (stdlib) | — | — |

**Missing dependencies with no fallback:** none
**Missing dependencies with fallback:** none

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (stdlib), Node v24.21.0 |
| Config file | none — glob-based: `node --test --test-concurrency=2 test/*.test.mjs` |
| Quick run command | `node --test test/oidc-assertion.test.mjs test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OIDC-09 | Builder produces golden JWT byte-exact; freshness (same clock → jti-only diff); exp=now+600 | unit (standalone, direct-call, no server) | `node --test test/oidc-assertion.test.mjs` | ❌ Wave 0 |
| OIDC-09 | Sign failure throws; exchangeCode propagates → generic error marker | unit + e2e row | `node --test test/oidc-assertion.test.mjs` | ❌ Wave 0 |
| OIDC-03 | x5t#S256 correct (base64url SHA-256 of DER) | unit | `node --test test/oidc-assertion.test.mjs` | ❌ Wave 0 |
| OIDC-03 | Cert body wire-captured CERT_GOLDEN byte-exact; params appended to pkce shape | integration | `node --test test/oidc-byte-pin.test.mjs` (or wherever CERT_GOLDEN lands) | ❌ Wave 0 |
| OIDC-03 | Cert-mode SSO login end-to-end; jti replay → 400 | e2e | `node --test test/oidc-sso.test.mjs` | ✅ (extend) |
| OIDC-10 | `\n`-escaped vs raw PEM parity (same SPKI digest, same boot mode) | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| OIDC-10 | Boot refusals: mismatched pair, EC key, weak RSA, expired cert, world-readable key `_FILE`, encrypted PEM, unparseable PEM — all `oidc: cert config — <reason>` | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| OIDC-03/09/10 | pkce/secret goldens untouched | regression | `node --test test/oidc-byte-pin.test.mjs` | ✅ |

### Sampling Rate
- **Per task commit:** `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs test/oidc-config.test.mjs`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `test/fixtures/oidc-client-test.key` + `.crt` + wrong key — committed PEM fixtures (D-131-27); generate once with openssl during development, commit. NOTE: committed key files likely land with mode 0644 in git; permission-refusal tests must chmod copies in-test (see Pitfall 10).
- [ ] `test/oidc-assertion.test.mjs` — standalone golden suite (D-131-13)
- [ ] CERT_GOLDEN wire literal — wherever the cert body pin lands
- [ ] `openssl` corroboration step is a development-time action (run once, paste result into the fixture-generation task), not a test assertion

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V6 Cryptography | yes | node:crypto only (never hand-roll); PSS padding standard params; timingSafeEqual for SPKI compare; SHA-256 everywhere (SHA-1 only as a documented non-sent fallback, Phase 133) |
| V2 Authentication | yes | private_key_jwt per RFC 7523; Entra's uploaded-cert verification is the relying party; per-exchange jti freshness |
| V3 Session Management | no | unchanged from Phase 130 (JWKS/id_token path mode-agnostic, D-131-34) |
| V4 Access Control | no | unchanged |
| V5 Input Validation | yes | boot-time PEM validation fail-closed with named reasons (no-oracle style preserved — refusals name the reason but boot only happens for the operator) |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| World-readable private key file | Information Disclosure | statSync mode check `& 0o077` at boot (D-131-6), fail-closed |
| Replayed client assertion | Spoofing | fresh jti per exchange + mock IdP replay Set proving it e2e (D-131-29); Entra enforces the same |
| Weak/undersized key | Spoofing | RSA ≥ 2048 gate, EC/DSA/ed25519 refused (D-131-2) |
| Expired cert silently accepted | Spoofing | boot refusal on validity window (D-131-3) |
| Timing oracle on SPKI compare | Tampering | crypto.timingSafeEqual on fixed-length DER (length-check first, as house pattern does) |
| Assertion leakage into logs | Information Disclosure | D-131-30: mode line only; no thumbprint/assertion in logs; golden tests pin non-leak discipline |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | aud derivation for the ISSUER_OVERRIDE path: token endpoint derived from issuer base (`/v2.0` → `/oauth2/v2.0/token`), mirroring buildAuthUrl's replace pattern | Pitfall 7 / Code Examples | Wrong aud → Entra AADSTS rejection in real deployments; mock knobs (D-131-28) make this adjustable, but the production derivation should be confirmed — golden pins whichever rule is chosen |
| A2 | The full CERT_GOLDEN wire literal requires a test-injectable clock/jti seam in exchangeCode (e.g. `nowFn` in the createOidc options bag); D-131-15 mandates the literal but no seam is locked | Code Examples / Pitfall 9 | If the planner instead pins structure-only in the wire test, the FULL body literal requirement is weakened — planner must pick one and state it in the plan |
| A3 | Encrypted-PEM detection via `ERR_MISSING_PASSPHRASE` error code (fallback: `ENCRYPTED` PEM header scan) | Pitfall 4 | Misclassification gives a wrong named reason (cosmetic, not security) |
| A4 | `X509Certificate.validTo` date comparison is portable on Node 24 (`validFromDate`/`validToDate` also exist) | Pattern 5 | Wrong comparison form fails one unit test — trivially fixable at execution |
| A5 | Committed fixture PEMs survive git with restrictive modes unreliable across platforms; permission-refusal tests chmod copies rather than rely on committed modes | Pitfall 10 | If fixtures are committed mode 0600, boot-success tests could accidentally trip the world-readable refusal — chmod-in-test sidesteps entirely |

## Open Questions

1. **CERT_GOLDEN determinism seam (A2)** — D-131-15 demands a wire-captured literal cert body, but `exchangeCode` uses `Date.now()` internally. What we know: 130's goldens used fixed deterministic inputs passed as arguments (code, verifier, redirect_uri are exchangeCode parameters); the assertion adds clock+jti which are NOT parameters. Recommendation: add an injectable clock/jti source to the createOidc options bag (defaulting to real time), used ONLY by exchangeCode's cert branch; tests inject fixed values. This is the minimal seam and does not disturb the frozen pkce/secret paths (which never call the clock). Planner decision. **(RESOLVED → 131-03-PLAN Task 1: injectable nowFn/jti in the createOidc options bag, cert branch only)**
2. **Where CERT_GOLDEN lives** — oidc-byte-pin.test.mjs (alongside GOLDEN/PKCE_GOLDEN) vs oidc-assertion.test.mjs. What we know: byte-pin file is the established home of wire-body literals. Recommendation: byte-pin file; planner's call (discretion). **(RESOLVED → 131-03-PLAN Task 1: test/oidc-byte-pin.test.mjs)**
3. **Fixture generation as a plan task** — the PEM fixtures must be generated once with openssl and committed; the plan should include the exact generation commands (e.g. `openssl req -x509 -newkey rsa:2048 -nodes -keyout test/fixtures/oidc-client-test.key -out test/fixtures/oidc-client-test.crt -days 3650 -subj "/CN=gr8r-test"` plus the mismatched key) and the one-time openssl signature-corroboration step for the golden JWT. This is development-time work, not runtime code. **(RESOLVED → 131-01-PLAN Task 1: committed fixtures + openssl corroboration recorded in SUMMARY)**

## Sources

### Primary (HIGH confidence)
- `oidc.js` (read this session, full file) — readConfig resolver (89-158), loadCredential (89-106), pkcePair (162-166), verifyIdToken RS256 house pattern (181-217), timingSafeEq (170-175), exchangeCode param assembly (309-329), boot log (247-250)
- `test/oidc-byte-pin.test.mjs` (read, full) — GOLDEN (17-18), PKCE_GOLDEN (77-78), wire-capture discipline and green-before-wiring statement (1-10)
- `test/helpers/oidc-idp.mjs` (read, full) — tokenConfig knob pattern (99-104), raw tokenBodies capture (88-92), mintIdToken RS256 signing (64-66), the token endpoint verification block to extend (84-116)
- `test/oidc-sso.test.mjs` (read, key sections) — e2e flow shape (61-117), gating matrix (723-777), pkce-mode enabled row (761-777)
- `.planning/phases/131-…/131-CONTEXT.md` — all D-131-* decisions (source of every locked choice above)
- `.planning/REQUIREMENTS.md` — OIDC-03/09/10 text; zero-dep Out-of-Scope (line 50)

### Secondary (MEDIUM confidence)
- Node.js crypto API docs (crypto.sign PSS options, X509Certificate, KeyObject.asymmetricKeyType/Size) — [CITED: https://nodejs.org/api/crypto.html] [ASSUMED exact option names against Node 24; the plan's first task should smoke-test one PS256 sign/verify round-trip]
- Microsoft identity platform client-assertion docs — [CITED: learn.microsoft.com entra id platform] for x5t#S256 definition, aud = token endpoint, 10-min assertion lifetime; consistent with REQUIREMENTS.md OIDC-03 wording

### Tertiary (LOW confidence)
- none

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero deps, stdlib only, all contracts read in-repo this session
- Architecture: HIGH — dispatch/builder/validation seams all read in oidc.js; sequencing locked by CONTEXT
- Pitfalls: MEDIUM — PSS/saltLength/aud derivation details verified against docs-level knowledge, not executed code this session (smoke-test recommended as first plan task)

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (stable domain; Node/stdlib APIs)
