# Phase 138: Cert-mode `aud` Injection - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 2 modified (oidc.js, test/oidc-assertion.test.mjs) — no new files
**Analogs found:** 2 / 2 (the files to modify ARE the analogs; pattern = their current shape)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `oidc.js` (readConfig :233–248, buildClientAssertion :278–300, exchangeCode cert branch :496–509) | service (token-crypto module) | request-response (token exchange) | itself — dep-injection seam precedent from `now`/`jti` (D-131-8) | exact |
| `test/oidc-assertion.test.mjs` (extend `build()` helper :51–61, append generic vector) | test (node:test) | transform (JWT assembly) | itself — golden byte-pin discipline (D-131-7/9) | exact |

**Tracked-source gate:** both paths confirmed git-tracked (`git ls-files` → `oidc.js`, `test/oidc-assertion.test.mjs`, `test/oidc-byte-pin.test.mjs`).

No new files are created this phase. There is no "No Analog Found" case — the pattern sources are the exact files being modified.

## Pattern Assignments

### `oidc.js` — `buildClientAssertion` (service, transform) — signature change

**Analog:** current `now`/`jti` injected-dep shape at oidc.js:278–300 (D-131-8 precedent)

**Current signature + claims object** (lines 278–291):
```js
export function buildClientAssertion({ key, cert, clientId, tenantId, now, jti }) {
  const x5tS256 = crypto
    .createHash('sha256')
    .update(new crypto.X509Certificate(cert).raw)
    .digest('base64url');
  const header = { alg: 'PS256', typ: 'JWT', 'x5t#S256': x5tS256 };
  const claims = {
    iss: clientId,
    sub: clientId,
    aud: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,   // ← the hardcode, :287
    iat: now,
    exp: now + 600,
    jti,
  };
```

**Target change** (copy the `now`/`jti` dep pattern; keep `aud` at the exact 3rd key position — `JSON.stringify` is insertion-order sensitive and GOLDEN_ASSERTION pins the payload bytes):
```js
export function buildClientAssertion({ key, cert, clientId, aud, now, jti }) {
  // ...
  const claims = {
    iss: clientId,
    sub: clientId,
    aud,          // ← same position (3rd, between sub and iat). Injected dep: NO default, no env read (D-138-5)
    iat: now,
    exp: now + 600,
    jti,
  };
```
- Drop `tenantId` from the signature (dead param — R-19 dead-param precedent).
- Sign path (lines 292–300, PS256 OPTIONS-OBJECT) is **untouched** — golden vectors pin it.

### `oidc.js` — `readConfig` (config, batch) — add `assertionAud` field

**Analog:** `issuer` derivation + config-object return at oidc.js:232–248

**Issuer derivation pattern** (line 232 — the exact shape `assertionAud` should mirror):
```js
const issuer = text(env.OIDC_ISSUER_OVERRIDE) || `https://login.microsoftonline.com/${tenantId}/v2.0`;
```

**Config return object** (lines 233–248, verbatim head):
```js
  return {
    tenantId,
    clientId,
    clientSecret: mode === 'secret' ? clientSecret : null,
    clientCert,                                            // D-131-19: cert material on config
    clientKey,                                             // D-131-19
    x5tS256,                                               // D-131-5/19
    issuer,
    scopes: text(env.OIDC_SCOPES) || 'openid profile email',
    ssoOnly: flag(env.OIDC_SSO_ONLY),
    /* WR-02 fix (130 review): boot-frozen here once — the callback must
       never read process.env per request ... */
```

**Target:** compute `assertionAud` from `tenantId` beside `issuer` (research recommendation; byte-pin arbitrates — both forms produce identical strings for fixtures `t-1` / `test-tenant-id`):
```js
assertionAud: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
```
- Null-gate guarantee (line 195: `if (!tenantId || !clientId) return null;`) means entra mode always has a `tenantId` — computed aud can never be `undefined`.
- Field addition rides with the builder refactor as one commit unit (D-138-6 interpretation); no behavior change to config resolution.

### `oidc.js` — `exchangeCode` cert branch (service, request-response) — call site injects `aud`

**Analog:** current cert branch at oidc.js:496–509 (the only production caller — grep census: def :278, call :500, test import/helper)

```js
      if (config.mode === 'cert') {
        params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
        params.set(
          'client_assertion',
          buildClientAssertion({
            key: config.clientKey,
            cert: config.clientCert,
            clientId: config.clientId,
            tenantId: config.tenantId,          // ← replaced by: aud: config.assertionAud,
            now: Math.floor(now() / 1000),
            jti: freshJti(),
          }),
        );
      }
```

**Target:** swap one line — `tenantId: config.tenantId` → `aud: config.assertionAud`. The generic `?? token_endpoint` fallback is Phase 140; do NOT wire it now (D-138-6, dead-code anti-pattern). `ensureDisco` already caches and `exchangeCode` already destructures `token_endpoint` at :473 — zero new state needed later.

### `test/oidc-assertion.test.mjs` — `build()` helper + generic vector (test, transform)

**Analog:** the existing `build()` helper and property-test override pattern at :51–61, :94–100

**Current helper** (lines 51–61):
```js
function build(overrides = {}) {
  return buildClientAssertion({
    key: TEST_KEY,
    cert: TEST_CERT,
    clientId: 'test-client-id',
    tenantId: 'test-tenant-id',
    now: FIXED_NOW,
    jti: FIXED_JTI,
    ...overrides,
  });
}
```

**Target edit** (the ONLY edit to existing test content — D-138-3): replace `tenantId: 'test-tenant-id',` with the explicit `aud:` line:
```js
    aud: 'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token',
```
(Optionally remove the now-ignored `tenantId` line for lint consistency — helper arg order does not affect claim order; the builder's object literal does.)

**Override pattern in existing tests** (lines 94–97) — the generic vector copies this:
```js
  const b = build({ jti: 'fixed-jti-0002' }).split('.');
```

**New generic-aud vector** (D-138-3, VERIFY-01 cert-vector half — append to the file):
```js
test('generic-mode aud: assertion audiences the injected token_endpoint (FLOW-02, VERIFY-01 cert-vector)', () => {
  const jwt = build({ aud: 'https://idp.example.com/token' }).split('.');
  const claims = JSON.parse(Buffer.from(jwt[1], 'base64url').toString('utf8'));
  assert.equal(claims.aud, 'https://idp.example.com/token');
  assert.ok(pssVerify(`${jwt[0]}.${jwt[1]}`, jwt[2], fixturePub), 'strict PSS verify holds for the generic vector');
  assert.equal(jwt[0], GOLDEN_ASSERTION.split('.')[0], 'header byte-identical — aud does not touch the header');
});
```

**Untouchable:** `GOLDEN_ASSERTION` literal at :38–39 (byte-frozen contract). Claims decode order `iss, sub, aud, iat, exp, jti` must survive exactly.

## Shared Patterns

### Injected-dep pure function (D-131-8)
**Source:** `buildClientAssertion` signature (`now`, `jti` with no env/module reads)
**Apply to:** the new `aud` dep — joins `now`/`jti`; NO default value (a default re-hardcodes the Entra URL and violates D-138-5's grep check).

### Config-object field pattern
**Source:** `issuer` / `mode` / `x5tS256` on the `readConfig` return (oidc.js:233–248)
**Apply to:** `assertionAud` — boot-frozen at boot (WR-02), never env-read per request.

### Golden byte-pin discipline (v3.16)
**Source:** test/oidc-assertion.test.mjs:38–39 (`GOLDEN_ASSERTION`), test/oidc-byte-pin.test.mjs:140–190 (`CERT_GOLDEN`, including its `assertionAud: 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token'` mock expectation at :162 — passes unchanged with zero edits because entra mode + tenantId 't-1' reproduce the identical computed string)
**Apply to:** run `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs` immediately after the builder edit, before anything else. Goldens are never rewritten to match new output.

### Param-order / byte-freeze invariants
**Source:** exchangeCode CR-01 comment block (oidc.js:474–479) and D-131-14/16 cert-branch comments (oidc.js:487–495)
**Apply to:** claim key insertion order in `claims` is load-bearing — `aud` stays exactly between `sub` and `iat`; no spread/Object.assign/reorder of the object literal.

## No Analog Found

None — both modified files are their own best analogs; all patterns (dep injection, config field, golden discipline) have concrete committed precedents in the files being edited.

## Metadata

**Analog search scope:** `oidc.js` (targeted ranges 185–244, 270–319, 460–514), `test/oidc-assertion.test.mjs` (1–100)
**Files scanned:** 3 (oidc.js, test/oidc-assertion.test.mjs, tracked-check on test/oidc-byte-pin.test.mjs)
**Pattern extraction date:** 2026-12-02
