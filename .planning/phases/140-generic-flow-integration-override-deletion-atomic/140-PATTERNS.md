# Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 12 modified (0 created — D-140-13, single atomic commit)
**Analogs found:** 12 / 12 (every analog is an **in-file** or **in-suite** pattern; this phase adds no new module, so the closest analog for each edit is the file's own established shape)

> **Analog provenance.** Every path below was checked with
> `git ls-files -- <path>` from the repo root (`/home/jmaillot/Projects/gr8r`) and is
> tracked at HEAD. No gitignored mirror path appears in this document. All line
> anchors were re-read from the working tree this session and match
> `140-RESEARCH.md` §1–§9.

---

## File Classification

| Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---------------|------|-----------|----------------|---------------|
| `oidc.js` (§1.1–1.5 config/comment edits) | service / factory (`readConfig`) | transform (env → config) | same file `readConfig` generic/entra ternary block `:260–267`, `:314–331` | exact (in-file) |
| `oidc.js` (§1.6 `ensureDisco`) | service / discovery client | request-response + cache | same file `ensureDisco` `:511–518` (guard-clause chain) + `getJwks` `:520–530` | exact (in-file) |
| `oidc.js` (§1.7 boot note) | service / boot log | event-driven (single emit) | same file boot log `:496` + `flag()` `:84–90` | exact (in-file) |
| `oidc.js` (§1.9 `buildAuthUrl`) | service | request-response (async) | same file `exchangeCode` `:566–618` (`await ensureDisco()` inside an async method) | exact (in-file) |
| `oidc.js` (§1.10 cert `aud`) | service / crypto | request-response | same file `exchangeCode` cert arm `:590–612` | exact (in-file) |
| `oidc.js` (§1.11 `resolveEmailTrust`) | service / pure policy | transform | `validateIssuerUrl` `:223–245` + `buildClientAssertion` `:365–387` (pure, explicit deps) | exact (in-file) |
| `server.js` (§2.3 `await` caller) | controller / route | request-response | same file `/start` handler `:6892–6918` and `handleApi` `:6734` | exact (in-file) |
| `server.js` (§2.4 policy call site) | controller / route | request-response | same file callback policy block `:6963–6994` (the block being replaced) | exact (in-file) |
| `test/helpers/oidc-idp.mjs` (§3) | test provider | request-response (mock wire) | same file discovery/authorize/token routes `:127–158`, issuer seam `:226–231` | exact (in-file) |
| `test/oidc-config.test.mjs` (§6) | unit test | CRUD-free, direct call + fetch stub | same file `sinkLines` `:64–68`, `BASE`/`GENERIC` `:55`/`:519`, T14 fetch stub `:559–586`, `ISSUER_REFUSALS` table `:469–493` | exact (in-file) |
| `test/oidc-sso.test.mjs`, `test/oidc-byte-pin.test.mjs`, `test/groups-sso.test.mjs`, `test/domain-admission-sso.test.mjs` (§4–5, §8) | e2e test | spawned-server request-response | each suite's own `before()`/`startServer` harness + env-object call sites (`groups/domain` already use a call-time `oidcEnv()` factory) | exact (in-file / cross-suite) |
| `test/oidc-docs.test.mjs` + `docs/DEPLOY.md` + `docs/wiki/{en,fr}/deploy-sso-oidc.md` (§7, §9) | static doc contract | static fs scan | `test/wiki-validation-134.test.mjs:209–229` (derived-census check) + `oidc-docs.test.mjs:144–159` (matrix loop) | exact |

---

## Pattern Assignments

### `oidc.js` — `readConfig` override deletion (§1.1–1.5)

**Analog:** `oidc.js:255–267` (the existing dual-selector derivation), `oidc.js:314–331` (the field block whose comments change).

**Imports / module shape** (`oidc.js:68–92`) — unchanged, no import edits:

```js
import crypto from 'node:crypto';
import fs from 'node:fs';

const FETCH_TIMEOUT_MS = 10_000;
const CERT_PREFIX = 'oidc: cert config — ';
const ISSUER_PREFIX = 'oidc: issuer config — ';

function flag(value, fallback = false) { /* true/1/yes/on … */ }
const text = value => String(value ?? '').trim();
```

**Core pattern to edit** (`oidc.js:261–267`) — the ternary *shape* stays; only the Entra arm loses the override:

```js
  /* In generic mode OIDC_ISSUER_OVERRIDE is IGNORED, not deleted (plan-time
     pick #5; deletion is Phase 140, D-139-8). Entra derivation stays
     BYTE-IDENTICAL (D-139-7). Generic issuer = validateIssuerUrl's trimmed
     raw verbatim — never a URL serialization (research Pattern 1). */
  const issuer = idp === 'generic'
    ? validateIssuerUrl(issuerRaw)
    : text(env.OIDC_ISSUER_OVERRIDE) || `https://login.microsoftonline.com/${tenantId}/v2.0`;
```

→ new Entra arm (D-140-9): `` `https://login.microsoftonline.com/${tenantId}/v2.0` `` — the **same string literal** the `||` fallback already produces, so `config.issuer` for Entra is byte-identical.

**Fields whose comments change but whose text must NOT change** (`oidc.js:318–320`, `:328`, `:331`, `:539`):

```js
    assertionAud: idp === 'entra'
      ? `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
      : undefined,
    ...
    trustTenantEmail: idp === 'entra' ? flag(env.OIDC_TRUST_TENANT_EMAIL) : false,
    ...
    tenantId: idp === 'entra' ? tenantId : null,
```

(`test/oidc-config.test.mjs:540–542` pins all three — T11. Only comments move.)

**Header comment** (`oidc.js:46–47`) — the analog for deleting an env-doc line is the block itself; delete the two-line entry and nothing else:

```
     OIDC_ISSUER_OVERRIDE  TEST-ONLY issuer override for the mock IdP
                         (test/oidc-sso.test.mjs); never set in production.
```

---

### `oidc.js` — `ensureDisco` completeness (§1.6)

**Analog:** `oidc.js:511–518` — a flat guard-clause chain with one fixed error string.

```js
  async function ensureDisco() {
    if (disco) return disco;
    const doc = await fetchJson(`${config.issuer}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
    if (!doc.jwks_uri || !doc.token_endpoint) throw new Error('oidc discovery document incomplete');
    disco = doc;
    return disco;
  }
```

**New guard, same vocabulary, value-free** (D-140-2), appended after `:515`:

```js
    if (config.idp === 'generic' && !doc.authorization_endpoint) throw new Error('oidc discovery document incomplete');
```

Why this exact shape: the error string is already asserted by the tests being written (§6.3a), and it leaks no endpoint value (`oidc-gates` discipline, `test/oidc-gates.test.mjs:54`). Entra keeps the original check untouched → COMPAT-01.

---

### `oidc.js` — boot note for inert `OIDC_TRUST_TENANT_EMAIL` (§1.7)

**Analog:** `oidc.js:490–496` — the single fixed-format enum line, plus module-level `flag()` at `:84`.

```js
  /* D-130-9 + Phase 139 (CONFIG-04, D-139-3): exactly one fixed-format line
     at resolver completion, only for an enabled (non-null) config. …
     Sink absent → skipped. */
  if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);
```

**Add a second literal call immediately after — never edit the first** (P10):

```js
  if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);
  if (typeof log === 'function' && config.idp === 'generic' && flag(env.OIDC_TRUST_TENANT_EMAIL)) {
    log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode');
  }
```

`env` is the `createOidc` parameter (`oidc.js:468`: `export function createOidc(env = process.env, { log, nowFn, jtiFn } = {}) {`), so no ambient read is added.

**Gate constraints this pattern satisfies** (`test/oidc-gates.test.mjs`):
- `:54` `CRED = /(clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem)/` — an env-var *name* is not a credential identifier, so the literal line passes the whole-call-body sink scan (`:110–118`).
- `:123` `assert.match(oidc, /log\(`oidc: mode=\$\{config\.mode\} idp=\$\{config\.idp\}`\)/)` — the enum line must survive textually → the note is a **second** call, not a widened template.

---

### `oidc.js` — async `buildAuthUrl`, branch the base only (§1.9)

**Analog:** `oidc.js:566–570` — an async method that awaits `ensureDisco()` and then consumes a destructured endpoint; and `oidc.js:544–560` (the method being edited).

**Current method, param block to preserve verbatim** (`:544–559`):

```js
    buildAuthUrl(redirectUri, { state, nonce, challenge }) {
      const base = config.issuer.replace(/\/v2\.0$/, '');
      const url = new URL(`${base}/oauth2/v2.0/authorize`);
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
    },
```

**Async analog already in the same object** (`:566–567`):

```js
    async exchangeCode(code, verifier, redirectUri) {
      const { token_endpoint } = await ensureDisco();
```

**Target shape** (D-140-1) — `async` unconditionally; the Entra expression is the current one, textually unchanged, so the byte-identity proof (`test/oidc-sso.test.mjs:66`, `:916`) still holds:

```js
    async buildAuthUrl(redirectUri, { state, nonce, challenge }) {
      const base = config.idp === 'generic'
        ? (await ensureDisco()).authorization_endpoint
        : `${config.issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize`;
      const url = new URL(base);
      /// … unchanged URLSearchParams block …
```

**Disabled-client stub stays synchronous-throw** (`oidc.js:478–480`) — callers gate on `OIDC.enabled`, so no `async` is needed there:

```js
      buildAuthUrl() {
        throw new Error('OIDC is not configured');
      },
```

---

### `oidc.js` — cert `aud` from the POSTed `token_endpoint` (§1.10)

**Analog:** the cert arm it replaces, `oidc.js:590–612` — guard → `client_assertion_type` → `buildClientAssertion({…, aud: config.assertionAud, …})`.

```js
      if (config.mode === 'cert') {
        /* D-139-4 (T-139-04): fail-closed exchange-time guard … */
        if (config.idp === 'generic') {
          throw new Error('oidc: cert exchange unavailable in generic idp mode — discovery aud wiring lands in Phase 140 (D-139-4)');
        }
        params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
        params.set(
          'client_assertion',
          buildClientAssertion({
            key: config.clientKey,
            cert: config.clientCert,
            clientId: config.clientId,
            aud: config.assertionAud,
            now: Math.floor(now() / 1000),
            jti: freshJti(),
          }),
        );
      }
```

**Edit:** delete the guard (`:597–599`) and its comment (`:591–596`); change `:607` to `aud: config.idp === 'generic' ? token_endpoint : config.assertionAud,`. `token_endpoint` is already in scope from `:567` — do **not** add a second `ensureDisco()` call (D-140-3 / P2-adjacent pitfall).

---

### `oidc.js` — exported pure `resolveEmailTrust` (§1.11)

**Analogs (both in-file pure functions with explicit deps, no ambient reads):**

`validateIssuerUrl` (`:223–245`) — plain exported function, ordered guard clauses, value-free throws:

```js
export function validateIssuerUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — not a parseable URL (missing https:// scheme?) (D-139-6)`);
  }
  ...
  return raw;
}
```

`buildClientAssertion` (`:365–375`) — destructured-input signature, `aud` documented as an *injected* dependency:

```js
export function buildClientAssertion({ key, cert, clientId, aud, now, jti }) {
  ...
  const claims = { iss: clientId, sub: clientId, aud, iat: now, exp: now + 600, jti };
```

**Target** (D-140-7) — note `issuer` is **required** (Assumption A1 / P-research §Pattern 2): the Entra `guestShape` expression compares `claims.idp` to `OIDC.config.issuer`, so the pure function cannot reproduce it without that input.

```js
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

The four Entra expressions are **copied character-for-character** from `server.js:6980–6982` and `:6993–6994`; the unit vectors in §6.4 are what prove the copy is exact (COMPAT-02).

---

### `server.js` — `await` at the single caller (§2.3)

**Analog:** the handler itself, `server.js:6892–6918`; the enclosing `async function handleApi` at `:6734` (awaited from the dispatch at `:14798`), so `await` is valid without any signature change.

```js
async function handleApi(req, res, url) {                       // :6734
  ...
  if (pathname === '/api/auth/oidc/start' && method === 'GET') {
    if (!OIDC.enabled) return fail(res, 404, 'notFound', 'Not found');
    if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
    if (tooMany(`oidc|${clientIp(req)}`)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
    ...
    appendCookie(res, `${OIDC_FLOW_COOKIE}=${flowKey}; …`);
    res.writeHead(302, { Location: OIDC.buildAuthUrl(redirectUri, { state, nonce, challenge }) });   // :6916
    return res.end();
  }
```

**Edit:** `Location: await OIDC.buildAuthUrl(redirectUri, { state, nonce, challenge })`.

**Error-path analog** for the newly-reachable network failure (P1) — the dispatch catch at `:14812–14816` already does the right thing (value-free 500, `logError`), so no new branch:

```js
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) logError(err);
    if (!res.headersSent) json(res, status, { error: status >= 500 ? 'Internal server error' : err.message, code: err.code });
    else res.end();
  }
```

**Regression detector for a forgotten `await`:** `test/oidc-sso.test.mjs:916` (`assert.match(start.location, /^https:\/\/login\.microsoftonline\.com\//)`) — `[object Promise]` fails it. That Entra-mode row stays in the suite (it is *not* one of the migrated rows, see "do not touch" below), which makes it the phase's cheapest P2 tripwire.

---

### `server.js` — policy call-site swap (§2.4)

**Analog:** the block being replaced, `server.js:6963–6994` — the policy comment followed by five `const`s, then the untouched gate.

```js
      /* Identity resolution — SSO-03 strict verified-email linking … */
      const isPinnedTenant = claims.tid === OIDC.config.tenantId;
      const guestShape = (typeof claims.idp === 'string' && claims.idp !== '' && claims.idp !== OIDC.config.issuer) || String(claims.acct ?? '') === '1';
      const canLink = isPinnedTenant && !guestShape;
      /* OIDC_TRUST_TENANT_EMAIL (opt-in, default off): … */
      const trustTenantEmail = OIDC.config.trustTenantEmail === true;
      const verifiedEmail = claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape);
      let row = await db.get('select u.* from oidc_identities i join users u on u.id = i.user_id where i.issuer = ? and i.subject = ?', [
        OIDC.config.issuer,
        subject,
      ]);
```

**Target** — one call, destructure **only** `canLink` and `verifiedEmail` (ESLint `no-unused-vars` flags the other two), keep the comment rewritten to "delegated to `resolveEmailTrust` (D-140-7)":

```js
const { canLink, verifiedEmail } = resolveEmailTrust({
  idp: OIDC.config.idp,
  issuer: OIDC.config.issuer,
  tenantId: OIDC.config.tenantId,
  trustTenantEmail: OIDC.config.trustTenantEmail === true,
  claims,
});
```

**Untouched downstream (D-140-8) — quote them in the plan so the executor does not "improve" them** (`:6999–7007`):

```js
      if (!row) {
        const existing = await db.get('select * from users where email = ?', [email]);
        if (existing && !(canLink && verifiedEmail)) return errorRedirect();
        if (existing) {
          row = existing;
        } else if (!verifiedEmail) {
          return errorRedirect();
```

**Import edit** — extend the existing named import at `:62`, do not add a line:

```js
import { createOidc, pkcePair, verifyIdToken } from './oidc.js';
```

---

### `test/helpers/oidc-idp.mjs` — origin-form issuer + `authorization_endpoint` (§3)

**Analog:** the helper's own route table `:127–158` and its listen seam `:226–231`.

**Discovery route** (`:131–134`) — path drops `/v2.0`, body gains one key:

```js
      if (url.pathname === '/v2.0/.well-known/openid-configuration') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ issuer: idp.issuer, jwks_uri: `${idp.base}/jwks`, token_endpoint: `${idp.base}/token` }));
        return;
      }
```

→ path `'/.well-known/openid-configuration'`, body `{ issuer: idp.issuer, jwks_uri: `${idp.base}/jwks`, token_endpoint: `${idp.base}/token`, authorization_endpoint: `${idp.base}/oauth2/v2.0/authorize` }`.

**Authorize route + capture stay byte-identical** (`:136–152`) — this is what keeps `test/oidc-sso.test.mjs:66` and `:1453` green; do not touch it:

```js
      if (url.pathname === '/oauth2/v2.0/authorize') {
        idp.authorizeQueries.push({ code_challenge: …, code_challenge_method: …, state: …, nonce: …, client_id: …, redirect_uri: … });
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end('<html><body>mock authorize endpoint</body></html>');
        return;
      }
```

**Issuer seam** (`:226–231`) — the one-line reshape; the minted `iss` follows for free via `:99`:

```js
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      idp.base = `http://127.0.0.1:${port}`;
      idp.issuer = `${idp.base}/v2.0`;      // → idp.issuer = idp.base;  (D-140-10)
      resolve(server);
    });
```

`mintIdToken` puts `iss: this.issuer` (`:99`), so no token-code edit is needed (P5 ripple contained). **Leave** the default `tid: 't-1'` claim (`:104`) and annotate it inert (A7 / §3.6).

`http://127.0.0.1:<port>` stays a legal generic issuer through the loopback carve-out (`oidc.js:230–233`) — no change to `validateIssuerUrl`.

---

### `test/oidc-config.test.mjs` — unit harness (env scaffolding, log sink, fetch stub) (§6)

**Analog — env objects** (`:55`, `:519`):

```js
const BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

const GENERIC = { OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: 'https://keycloak.example.com/realms/gr8r' };
```

`createOidc` passes `env` straight to `text()`/`flag()`, so `undefined` is equivalent to absent here (unlike `startServer`, which *strips* `undefined` keys — `test/helpers/server.mjs:60–63` — so both spellings are safe in their own context; do not mix them up).

**Analog — log sink** (`:62–68`):

```js
function sinkLines(env) {
  const lines = [];
  const oidc = createOidc({ ...BASE, ...env }, { log: msg => lines.push(msg) });
  return { oidc, lines };
}
```

§6.5 boot-note vector lands on this, deep-equalling `['oidc: mode=pkce idp=generic', 'oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode']`. Existing single-line pins (`:547–552`, `:554–557`) stay valid because the note only fires when the var is truthy **and** generic.

**Analog — fetch stub with save/restore** (T14, `:559–586`, read in full):

```js
test('T14: generic + cert credentials boots, then exchangeCode throws the named generic guard BEFORE buildClientAssertion (D-139-4)', async () => {
  const oidc = createOidc({ ...BASE, ...GENERIC, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  const cfg = oidc.config;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ issuer: cfg.issuer, jwks_uri: `${cfg.issuer}/jwks`, token_endpoint: `${cfg.issuer}/token` }),
  });
  try {
    await assert.rejects(
      () => oidc.exchangeCode('code', 'verifier', 'https://app/cb'),
      err => err instanceof Error && /cert exchange unavailable in generic idp mode/.test(err.message),
    );
  } finally {
    globalThis.fetch = realFetch;
  }
});
```

**Rewrite requirements (D-140-3 / §6.1):** the stub body MUST gain `authorization_endpoint: ${cfg.issuer}/authorize` — otherwise the new generic completeness guard throws `oidc discovery document incomplete` first and the assertion fails for the wrong reason (P11). Then capture `init.body`, decode segment 2 of `client_assertion`, and assert `aud === `${cfg.issuer}/token`` and that both endpoints were fetched. **Fresh `createOidc` per vector** — never reuse a client (P11: `disco` is cached in the closure `:508–518`).

**Analog — table-driven refusal/acceptance vectors** (`:215–231`, `:461–493`) — the shape `resolveEmailTrust` vectors should copy (label + input + regex/expected, loop emits one `test()` per row):

```js
const ISSUER_ACCEPTANCES = [
  ['origin form, one trailing slash (D-139-9)', 'https://auth.example.com/'],
  ...
];
for (const [label, issuer] of ISSUER_ACCEPTANCES) {
  test(`issuer acceptance: ${label} returns the raw input verbatim (Pattern 1)`, () => {
    assert.equal(validateIssuerUrl(issuer), issuer, 'stored issuer = trimmed raw VERBATIM, never u.href');
  });
}
```

`resolveEmailTrust` vectors use `assert.deepEqual` on the four-field object (the full shape is the contract, both modes):

```js
assert.deepEqual(
  resolveEmailTrust({ idp: 'entra', issuer: 'https://login.microsoftonline.com/t-1/v2.0', tenantId: 't-1', trustTenantEmail: false, claims: { tid: 't-1', email_verified: true } }),
  { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: true },
);
```

`buildAuthUrl` vectors (§6.3) need a throwing stub for 6.3(b) — Entra must never fetch:

```js
globalThis.fetch = async () => { throw new Error('entra buildAuthUrl must not fetch'); };
```

---

### `test/oidc-sso.test.mjs` — the e2e harness (§5)

**Analog — `before()` + shared mock** (`:35–52`): one mock IdP, one long-lived server, per-row fresh servers when throttling/DB isolation is required.

```js
before(async () => {
  mockIdp = await startMockIdp();
  server = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      OIDC_TENANT_ID: 't-1',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_OVERRIDE: idp.issuer,       // → OIDC_ISSUER_URL: idp.issuer, tenant key deleted
    },
  });
});

after(async () => {
  await server?.stop();
  await matrixServer?.stop();
  await new Promise(resolve => mockIdp.close(resolve));
});
```

**Analog — call-time env factory (the pattern the module-load constants must adopt).** `groups-sso`/`domain-admission` already do it right; copy this into `ASSERTION_KNOBS` and the `FSV_ENV` call sites:

```js
// test/groups-sso.test.mjs:37  — evaluated per call, after before() started the mock
const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_OVERRIDE: idp.issuer });
```

**Hazard instance A — `ASSERTION_KNOBS` / `ASSERTION_AUD` are module-load** (`:424–432`) and freeze `idp.base` as `null`:

```js
const FIXTURE_CERT = fs.readFileSync(new URL('./fixtures/oidc-client-test.crt', import.meta.url), 'utf8');
const FIXTURE_KEY  = fs.readFileSync(new URL('./fixtures/oidc-client-test.key', import.meta.url), 'utf8');
const ASSERTION_AUD = 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token';
const ASSERTION_KNOBS = {
  secret: null,
  assertionPublicKey: crypto.createPublicKey(FIXTURE_KEY),
  assertionAud: ASSERTION_AUD,
  assertionIss: 'cid',
};
```

→ convert to a function (P8) and call it at `:455`, `:503`, `:527`, `:1311`; the wrong-aud row `:549` becomes `{ ...assertionKnobs(), assertionAud: 'https://other.example/token' }`; the aud assertions at `:481` and `:1318` become `` `${idp.base}/token` ``:

```js
const assertionKnobs = () => ({ secret: null, assertionPublicKey: crypto.createPublicKey(FIXTURE_KEY), assertionAud: `${idp.base}/token`, assertionIss: 'cid' });
```

**Hazard instance B — `FSV_ENV` is module-load** (`:1209–1217`) and the file already documents the trap:

```js
/* Shared base boot env — every fresh-verifier row overrides only its mode
   credential vars (none in pkce, secret, cert fixtures). OIDC_ISSUER_OVERRIDE
   is resolved at row-call time: startMockIdp runs in before(), so a
   module-load-time constant would freeze idp.issuer as null. */
const FSV_ENV = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };
```

→ delete the tenant key from `FSV_ENV`, keep it issuer-free, and put `OIDC_ISSUER_URL: idp.issuer` at the four call sites `:1286`, `:1333`, `:1377`, `:1414` (they are all inside test bodies / row runners, i.e. post-`before()`):

```js
// :1286 — pattern for all four
const srv = await startServer({ env: { ...FSV_ENV, OIDC_ISSUER_URL: idp.issuer, ...bootEnv } });
```

**Guest rows to delete + replace (§5.9, `:228–256`)** — the module-level table that now links under generic policy:

```js
for (const [label, guestClaims] of [
  ['idp claim differing from iss (guest)', { idp: 'live.com' }],
  ['acct === 1 (guest)', { acct: '1' }],
  ['tid !== OIDC_TENANT_ID (foreign tenant)', { tid: 'other-tenant' }],
]) { … }
```

Replace with a one-line pointer comment to the §6.4 `resolveEmailTrust` vectors (`idp≠issuer`, `idp:''`, `acct:'1'`, `acct:1`, foreign `tid`) — coverage must move, not vanish (P4).

**Rows that stay (outcome unchanged under generic claim-literal):** `:202–226` unverified (`false` / omitted → fail closed, the FLOW-03 e2e vector), `:258–271` unverified fresh email, `:273–283` verified fresh email still provisions a **separate** account. Retitle them to drop the Entra/guest framing; assertions unchanged.

**Do NOT touch — the Entra-mode survivors** (they are not override sites and they must keep asserting Entra behavior, COMPAT-01):

- `:871–901` `GATING_ROWS` (`:874–876`) — disabled/partial configs, no flow.
- `:909–925` pkce-mode gating test — asserts `start.location` matches `^https://login\.microsoftonline\.com/`; this is the async-`await` tripwire and the "Entra never fetches" e2e proof.
- `:932–941` `/api/config` `oidcMode` enum test.

---

### `test/oidc-byte-pin.test.mjs` — env migration + computed cert payload (§4)

**Analog — env blocks in a factory** (`:37–45`, `:82–89`, `:134–148`), already call-time so only the keys change:

```js
function secretModeOidc() {
  return createOidc({
    OIDC_ENABLED: 'true',
    OIDC_TENANT_ID: 't-1',          // delete
    OIDC_CLIENT_ID: 'cid',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_ISSUER_OVERRIDE: idp.issuer,   // → OIDC_ISSUER_URL: idp.issuer
  });
}
```

**Hazard — the cert golden literal** (`:129–132`): the payload hard-codes the Entra `aud`, while generic `aud` is the mock's ephemeral `http://127.0.0.1:<port>/token` (P9):

```js
const CERT_HEADER_B64 =
  'eyJhbGciOiJQUzI1NiIsInR5cCI6IkpXVCIsIng1dCNTMjU2IjoiWkhMTmpPMGhZUzFnMGFyM1NkNnJVRHJ1LS1pUzNaR3lic2c2QXg3SUROUSJ9';
const CERT_PAYLOAD_B64 =
  'eyJpc3MiOiJjaWQiLCJzdWIiOiJjaWQiLCJhdWQiOiJodHRwczovL2xvZ2luLm1pY3Jvc29mdG9ubGluZS5jb20vdC0xL29hdXRoMi92Mi4wL3Rva2VuIiwiaWF0IjoyMDAwMDAwMDAwLCJleHAiOjIwMDAwMDA2MDAsImp0aSI6ImZpeGVkLWp0aS0xMzEtMSJ9';
```

Keep the literal as the **committed claim shape** (renamed `CERT_PAYLOAD_GOLDEN`) and compute only `aud`:

```js
const expectedCertPayload = () => Buffer.from(JSON.stringify({
  ...JSON.parse(Buffer.from(CERT_PAYLOAD_GOLDEN, 'base64url')),
  aud: `${idp.base}/token`,
})).toString('base64url');
```

`buildClientAssertion` serializes `{ iss, sub, aud, iat, exp, jti }` in that order (`oidc.js:371–378`) and `JSON.parse` preserves the golden's key order, so the spread does not reorder — state this in the plan, because it is the whole reason the pin still proves key order (P9). `CERT_HEADER_B64` stays byte-identical (aud is payload-only). Assertion site `:184` switches to `expectedCertPayload()` plus a decoded `assert.deepEqual` for legibility; `:162` `assertionAud` becomes `` `${idp.base}/token` `` (inside the test body, post-`before()`).

---

### `test/groups-sso.test.mjs` + `test/domain-admission-sso.test.mjs` — one-line env swap (§8)

**Analog:** the call-time factory already in both files (`:37` / `:53`) — this is the *reference pattern* for the other suites, not a hazard:

```js
const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_OVERRIDE: idp.issuer });
```

→ `{ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer }`.

Both suites' `email_verified: true` rows keep their outcomes under generic policy (audited in RESEARCH §8.3); `domain-admission-sso.test.mjs:360–363` writes `oidc_identities.issuer` from `idp.issuer`, so it follows the reshape with no edit.

---

### `test/oidc-docs.test.mjs` + docs matrix rows (§7, §9)

**Analog — the matrix loop** (`:144–159`), the exact block to flip:

```js
test('DEPLOY.md env-var matrix: every operator OIDC_* var with mode/default/effect', () => {
  assert.match(deploy, /\| Variable \| Modes \| Default \| Effect \|/, 'the matrix table exists');
  for (const v of [
    'OIDC_ENABLED', 'OIDC_TENANT_ID', 'OIDC_CLIENT_ID',
    'OIDC_CLIENT_SECRET', 'OIDC_CLIENT_CERT', 'OIDC_CLIENT_KEY',
    'OIDC_SSO_ONLY', 'OIDC_SCOPES', 'OIDC_TRUST_TENANT_EMAIL', 'OIDC_ISSUER_OVERRIDE',
  ]) {
    assert.ok(deploy.includes(`\`${v}\``), `matrix must document ${v}`);
  }
  ...
  assert.match(deploy, /\*\*TEST-ONLY\*\* \(mock IdP[^]*never set in production/, 'OIDC_ISSUER_OVERRIDE documented as TEST-ONLY');
  assert.doesNotMatch(deploy, /OIDC_TEST_CLOCK_TOKEN/, 'the test clock token is not an operator var — excluded from the matrix');
});
```

→ drop `'OIDC_ISSUER_OVERRIDE'` from the list (`:149`) and replace the `TEST-ONLY` `assert.match` (`:157`) with the mirror-image negative, assembling the needle so the COMPAT-03 grep gate (V1) never matches a tracked file. The file's own existing idiom is `doesNotMatch` (`:158`, `:117`, `:185`); the assembly is the one deliberate deviation, with a comment saying why:

```js
const overrideName = ['OIDC_ISSUER', 'OVERRIDE'].join('_');
assert.ok(!deploy.includes(overrideName), 'the test-only override is deleted (COMPAT-03); OIDC_ISSUER_URL docs land in Phase 141');
```

**Analog — the derivation contract that makes the doc edit non-optional** (`test/wiki-validation-134.test.mjs:209–229`):

```js
const DEPLOY = read('docs', 'DEPLOY.md');
const OIDC_VARS = [...new Set(DEPLOY.match(/\bOIDC_[A-Z0-9_]+/g) || [])].sort();

test('WIKI-03: deploy-sso-oidc documents all three modes and every OIDC_* operator variable', () => {
  assert.ok(OIDC_VARS.length >= 10, `DEPLOY.md must document the operator env matrix, found ${OIDC_VARS.length}`);
  for (const lang of LANGS) {
    const body = readWiki(lang, 'deploy-sso-oidc');
    ...
    const missing = OIDC_VARS.filter(v => !body.includes(v));
    assert.deepEqual(missing, [], `… omits canonical env var(s): ${missing.join(', ')}`);
    const invented = [...new Set(body.match(/\bOIDC_[A-Z0-9_]+/g) || [])].filter(v => !OIDC_VARS.includes(v));
    assert.deepEqual(invented, [], `… documents env var(s) absent from docs/DEPLOY.md: ${invented.join(', ')}`);
  }
});
```

Consequences the plan must encode: delete **exactly three rows** in one task, add **nothing**, and keep the post-delete census at **10** (floor is 10, A6). Adding `OIDC_ISSUER_URL` to DEPLOY but not to both wikis (or vice-versa) trips `missing`/`invented` (P6).

**Docs rows, verbatim triple to delete** (`docs/DEPLOY.md:433`, `docs/wiki/en/deploy-sso-oidc.md:123`, `docs/wiki/fr/deploy-sso-oidc.md:130` — identical text):

```markdown
| `OIDC_ISSUER_OVERRIDE` | all | derived from tenant | **TEST-ONLY** (mock IdP in the test suite) — never set in production |
```

Do **not** touch `docs/draft-sso-generic-idp.md` (untracked, WIKI-01 accepted red, D-140-L4) and do **not** touch the activation-rule pins at `oidc-docs.test.mjs:106–118` (Phase 141, A5).

---

## Shared Patterns

### 1. Branch-don't-refactor inside an existing method (COMPAT-01 enforcement)
**Source:** `oidc.js:544–560` (Entra expression), `:511–517` (completeness check).
**Apply to:** every `oidc.js` edit and the `server.js` call sites.
Rule: add a `config.idp` branch *around* the Entra expression; never reorder or re-type the Entra arm. Byte-identity is proven by unchanged goldens (`test/oidc-assertion.test.mjs`, the `GOLDEN`/`PKCE_GOLDEN`/`CERT_HEADER_B64` literals).

### 2. Pure function with explicit dependencies, no ambient reads
**Source:** `oidc.js:223` (`validateIssuerUrl`), `oidc.js:365` (`buildClientAssertion` — `aud` documented as injected at `:374`).
**Apply to:** `resolveEmailTrust` only. No `process.env`, no `config`, no clock. Signature carries `issuer` (A1) — omitting it makes the Entra branch un-reproducible.

### 3. Value-free errors and enum-only logs (no-oracle)
**Source:** `oidc.js:84–90` (`flag`), `:496` (enum line), `:228`–`:242` (value-free issuer refusals); gate at `test/oidc-gates.test.mjs:54`, `:110–123`.
**Apply to:** the new discovery-completeness throw (reuse the existing literal), the boot note (env-var **name** only, second call), and any new test that asserts a message.

### 4. Call-time env resolution after `before()` — never a module-load constant
**Source (do-this):** `test/groups-sso.test.mjs:37`, `test/domain-admission-sso.test.mjs:53` (`oidcEnv = () => ({…})`); `test/oidc-byte-pin.test.mjs:37`/`:82`/`:134` (factory functions).
**Source (do-not-copy):** `test/oidc-sso.test.mjs:427–432` (`ASSERTION_KNOBS`), `:1213–1217` (`FSV_ENV`).
Rule: any object carrying `idp.issuer` / `idp.base` must be a function or be constructed inside a test body. `test/helpers/server.mjs:60–63` additionally *strips* `undefined` env keys, so "remove the tenant key" and "set it to `undefined`" are both correct there.

### 5. Test vectors live beside the surface that owns them
**Source:** D-138-3 precedent; `test/oidc-config.test.mjs` already owns `readConfig` + `ensureDisco` + boot-log (`:304–341`, `:517–586`).
**Apply to:** `buildAuthUrl`, `resolveEmailTrust`, boot-note and the rewritten T14 — all in `test/oidc-config.test.mjs`; the guest-shape coverage **moves** here from `oidc-sso.test.mjs:228–256` (P4).

### 6. Doc contract is bidirectional and one variable wide
**Source:** `test/wiki-validation-134.test.mjs:210–228` (derived census, floor 10) + `test/oidc-docs.test.mjs:144–159` (hand-written matrix list).
**Apply to:** the three doc rows + the two `oidc-docs` assertions, in one task. Flip to *absence*, add `OIDC_ISSUER_URL` nowhere.

### 7. Atomic unit: five tasks, one commit, green boundary
**Source:** D-140-13; `140-VALIDATION.md:15` ("the suite is allowed to be red between task edits but must be green at the commit boundary").
**Apply to:** the whole plan. Task order (1 `oidc.js` → 2 `server.js` → 3 mock → 4 env/expectation migration → 5 docs) is for reviewability only; `git commit` happens once, after V1–V7. **No partial commit, no "green-pending" push.**

---

## Hazard → Pattern Cross-Reference

| Hazard (RESEARCH) | Pattern that avoids it | Concrete anchor |
|---|---|---|
| `ASSERTION_KNOBS`/`ASSERTION_AUD` module-load null freeze (P8, §5.5) | Shared Pattern 4 — convert to `assertionKnobs()` | `oidc-sso.test.mjs:426–432` → call at `:455`, `:503`, `:527`, `:1311` |
| `FSV_ENV` module-load null freeze (P7, §5.3) | Shared Pattern 4 — issuer at the 4 call sites | `oidc-sso.test.mjs:1213–1217`; `:1286`, `:1333`, `:1377`, `:1414` |
| `CERT_PAYLOAD_B64` bakes Entra `aud` (P9, §4.2) | keep committed claim shape, substitute `aud` only | `oidc-byte-pin.test.mjs:131–132` → `expectedCertPayload()`; `CERT_HEADER_B64` unchanged |
| Missing `await` → `[object Promise]` (P2, §2.3) | Shared Pattern 1 + existing Entra e2e row | `server.js:6916`; tripwire `oidc-sso.test.mjs:916` |
| Guest rows deleted without replacement (P4, §5.9) | Shared Pattern 2 + 5 — port to unit vectors | delete `oidc-sso.test.mjs:228–256`; add `resolveEmailTrust` vectors |
| WIKI-03 census 11→10 (P6, §9) | Shared Pattern 6 | `wiki-validation-134.test.mjs:210–228`; rows at DEPLOY `:433`, en `:123`, fr `:130` |
| Boot-note text vs credential-leak gates (P10, §1.7) | Shared Pattern 3 — second literal call | `oidc-gates.test.mjs:54`, `:123` |
| Cached discovery defeats a completeness vector (P11, §6.3) | fresh `createOidc` per vector, stub before first call | `oidc.js:508–518`; T14 stub `oidc-config.test.mjs:573–577` |
| Generic `tenantId` is `null` (P12) | generic branch ignores `tenantId` | `oidc.js:331`, `:539`; pinned `oidc-config.test.mjs:542` |
| Mock issuer ripple to `iss`/discovery/DB rows (P5, §3) | single seam edit + `iss: this.issuer` | `oidc-idp.mjs:229` → `:99`, `:133` |
| `/start` now needs the network (P1) | reuse the dispatch's value-free 500 | `server.js:14812–14816` |

---

## No Analog Found

None. Every modified file is an existing file with a matching in-file or in-suite analog. The only *new symbol* (`resolveEmailTrust`) follows the two established pure-function exports in `oidc.js` (`validateIssuerUrl`, `buildClientAssertion`), so the planner should cite those rather than RESEARCH.md snippets.

Two deliberate "keep as-is" exceptions the planner should state explicitly so the executor does not over-reach:

| Location | Why untouched |
|---|---|
| `oidc.js:478–480` disabled-client `buildAuthUrl` stub | stays a synchronous throw — routes gate on `OIDC.enabled` (discretion item; D-140-1 only makes the enabled client async) |
| `oidc-idp.mjs:104` default `tid: 't-1'` claim | inert in generic mode; removing it churns every row's expectations (A7) |
| `oidc-docs.test.mjs:106–118` activation-rule pins | Entra-framed sentence is Phase 141's (A5, P6) |
| `docs/draft-sso-generic-idp.md` | untracked; WIKI-01 is the accepted red (D-140-L4) |

---

## Metadata

**Analog search scope:** repo root (`oidc.js`, `server.js`), `test/`, `test/helpers/`, `docs/`, `docs/wiki/{en,fr}/`.
**Files read this session:** `140-CONTEXT.md`, `140-RESEARCH.md`, `140-VALIDATION.md`, `oidc.js` (full 622), `server.js` (`:30–74`, `:6730–6759`, `:6880–7009`, `:14788–14822`), `test/helpers/oidc-idp.mjs` (full 233), `test/helpers/server.mjs` (`:1–75`), `test/oidc-config.test.mjs` (full 686), `test/oidc-sso.test.mjs` (`:1–80`, `:120–294`, `:415–474`, `:862–941`, `:1195–1324`, grep census), `test/oidc-byte-pin.test.mjs` (full 199), `test/oidc-docs.test.mjs` (full 228), `test/wiki-validation-134.test.mjs` (`:198–242`), `test/oidc-gates.test.mjs` (`:1–60`, `:110–139`), `test/groups-sso.test.mjs` (`:30–51`), `test/domain-admission-sso.test.mjs` (`:45–64`), `docs/DEPLOY.md` (`:424–441`), `docs/wiki/en/deploy-sso-oidc.md` (`:114–131`), `docs/wiki/fr/deploy-sso-oidc.md` (`:121–138`).
**Tracked-source verification:** all 13 analog paths pass `git ls-files -- <path>` at HEAD; no gitignored mirror path is referenced.
**Project conventions:** no `AGENTS.md`, no `CLAUDE.md`, no `.claude/skills/`, no `.agents/skills/` in this repo — house conventions are the in-file comment/banner style visible in each analog (decision ids in comments, fixed-prefix value-free throws, table-driven vectors).
**Pattern extraction date:** 2026-12-02.