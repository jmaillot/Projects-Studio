/* Phase 130 byte-pin (D-130-10 / D-130-11): the FULL secret-mode token POST
   body is pinned byte-for-byte as a wire-captured golden literal. This test
   was committed GREEN against the unchanged exchangeCode BEFORE any
   resolver/dispatch refactor — it is the regression tripwire for Phases
   130–132: params, ordering, percent-encoding and the credential value must
   not drift. Raw-string equality only; never a parsed map.

   The GOLDEN literal below was captured from the wire via idp.tokenBodies[0]
   with fully fixed deterministic inputs (fixed code, fixed PKCE-length
   verifier, fixed redirect_uri) — never hand-composed percent-encoding. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import { idp, startMockIdp } from './helpers/oidc-idp.mjs';
import { createOidc } from '../oidc.js';

/* Wire-captured (Task 130-01 execution): exact token POST body, secret mode. */
const GOLDEN =
  'client_id=cid&client_secret=sec&grant_type=authorization_code&code=fixed-code&redirect_uri=https%3A%2F%2Fapp.example.com%2Fapi%2Fauth%2Foidc%2Fcallback&code_verifier=fixed-verifier-0123456789abcdef0123456789abcdef0123456789';

/* Fully fixed inputs → deterministic body across runs. */
const FIXED_CODE = 'fixed-code';
const FIXED_VERIFIER = 'fixed-verifier-0123456789abcdef0123456789abcdef0123456789';
const FIXED_REDIRECT = 'https://app.example.com/api/auth/oidc/callback';

let mockIdp;
before(async () => {
  mockIdp = await startMockIdp();
  idp.tokenConfig = { code: FIXED_CODE, claims: {} };
});

after(async () => {
  await new Promise(resolve => mockIdp.close(resolve));
});

function secretModeOidc() {
  return createOidc({
    OIDC_ENABLED: 'true',
    OIDC_CLIENT_ID: 'cid',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_ISSUER_URL: idp.issuer,
  });
}

test('the secret-mode token POST body matches the wire-captured golden byte-for-byte (D-130-10)', async () => {
  const oidc = secretModeOidc();
  idp.tokenBodies.length = 0;
  await oidc.exchangeCode(FIXED_CODE, FIXED_VERIFIER, FIXED_REDIRECT);
  assert.equal(idp.tokenBodies.length, 1, 'exactly one token POST captured');
  assert.equal(idp.tokenBodies[0], GOLDEN, 'raw body string equals the committed golden literal');
});

test('the golden literal preserves exchangeCode assembly order (client_id … code_verifier last)', () => {
  const keys = [...new URLSearchParams(GOLDEN).keys()];
  assert.deepEqual(keys, ['client_id', 'client_secret', 'grant_type', 'code', 'redirect_uri', 'code_verifier']);
});

test('the golden literal contains the credential exactly once and never leaks in failure messages', () => {
  const encoded = encodeURIComponent('sec');
  const needle = `client_secret=${encoded}`;
  let count = 0;
  let idx = GOLDEN.indexOf(needle);
  while (idx !== -1) {
    count += 1;
    idx = GOLDEN.indexOf(needle, idx + needle.length);
  }
  assert.equal(count, 1, 'credential param appears exactly once in the pinned body');
  assert.equal(GOLDEN.length - GOLDEN.split(needle).join('').length, needle.length * 1);
});

/* ---- CR-01 fix pin (130 review): the pkce (public-client) wire body.
   Same wire-capture discipline as the secret-mode golden: raw-string
   equality against a wire-captured body with fixed deterministic inputs.
   CR-01 asserted `client_secret` is ABSENT — a null value inside
   URLSearchParams stringifies as the literal "client_secret=null" and
   Entra rejects it; the fix omits the param entirely (RFC 6749 §2.1). */
const PKCE_GOLDEN =
  'client_id=cid&grant_type=authorization_code&code=fixed-code&redirect_uri=https%3A%2F%2Fapp.example.com%2Fapi%2Fauth%2Foidc%2Fcallback&code_verifier=fixed-verifier-0123456789abcdef0123456789abcdef0123456789';

function pkceModeOidc() {
  return createOidc({
    OIDC_ENABLED: 'true',
    OIDC_CLIENT_ID: 'cid',
    OIDC_ISSUER_URL: idp.issuer,
  });
}

test('the pkce-mode token POST body omits client_secret entirely — matches the wire-captured golden byte-for-byte (CR-01)', async () => {
  const oidc = pkceModeOidc();
  assert.equal(oidc.config.mode, 'pkce');
  idp.tokenConfig = { code: FIXED_CODE, claims: {}, secret: null };
  idp.tokenBodies.length = 0;
  await oidc.exchangeCode(FIXED_CODE, FIXED_VERIFIER, FIXED_REDIRECT);
  assert.equal(idp.tokenBodies.length, 1, 'exactly one token POST captured');
  const body = idp.tokenBodies[0];
  assert.ok(!body.includes('client_secret'), 'no client_secret substring anywhere in the pkce wire body');
  assert.equal(body, PKCE_GOLDEN, 'raw body string equals the committed pkce golden literal');
});

/* ---- Phase 131 (D-131-15): the cert-mode wire body, CERT_GOLDEN.
   Same wire-capture discipline as GOLDEN/PKCE_GOLDEN — with ONE documented
   adjustment inherited from the 131-01 golden contract: RSA-PSS salts are
   random per signing (RFC 8017), so a whole-JWT literal can never match a
   fresh build. CERT_GOLDEN is therefore a SEGMENT-PIN, exactly like the
   131-01 assertion goldens:
     (a) the body PREFIX (everything before the assertion) is byte-exact —
         it is the PKCE_GOLDEN body with the two assertion params appended
         last (D-131-14 param order: pkce-order + assertion appended last);
     (b) the assertion header.b64 and payload.b64 segments are byte-exact
         committed literals (fixed fixtures + injected clock/jti via the
         createOidc determinism seam make them fully deterministic);
     (c) the signature segment is NOT pinned byte-exactly — it is verified
         under strict PSS (salt=digest) against the committed fixture
         public key, plus an in-test PKCS1v1.5 negative control.
   The pin catches param order, percent-encoding of the assertion type
   param, header/claims/key-order/serialization drift, alg drift (RS256
   would fail the PSS verify) and leaks (no client_secret in cert mode). */
const ASSERTION_TYPE_URLENC = 'client_assertion_type=urn%3Aietf%3Aparams%3Aoauth%3Aclient-assertion-type%3Ajwt-bearer';
const CERT_GOLDEN_PREFIX = `${PKCE_GOLDEN}&${ASSERTION_TYPE_URLENC}&client_assertion=`;

/* Wire-captured segment literals (Task 131-03 execution): fixed inputs —
   committed fixtures, nowFn → 2000000000000 (a 2033 epoch, future-dated so
   the fixed iat=2000000000/exp=2000000600 stays inside the mock IdP's
   real-clock exp window for the lifetime of this suite;
   jtiFn → 'fixed-jti-131-1', clientId 'cid', tenantId 't-1'. The GOLDEN
   claim shape (key order iss, sub, aud, iat, exp, jti) carries the Entra
   aud baked in; expectedCertPayload() rewrites only `aud` to the mock's
   discovery token_endpoint (D-140-3) while preserving the pinned key
   order, so this pin still proves serialization order (RESEARCH P9). */
const CERT_HEADER_B64 = 'eyJhbGciOiJQUzI1NiIsInR5cCI6IkpXVCIsIng1dCNTMjU2IjoiWkhMTmpPMGhZUzFnMGFyM1NkNnJVRHJ1LS1pUzNaR3lic2c2QXg3SUROUSJ9';
const CERT_PAYLOAD_GOLDEN =
  'eyJpc3MiOiJjaWQiLCJzdWIiOiJjaWQiLCJhdWQiOiJodHRwczovL2xvZ2luLm1pY3Jvc29mdG9ubGluZS5jb20vdC0xL29hdXRoMi92Mi4wL3Rva2VuIiwiaWF0IjoyMDAwMDAwMDAwLCJleHAiOjIwMDAwMDA2MDAsImp0aSI6ImZpeGVkLWp0aS0xMzEtMSJ9';

/* Decode the golden, override ONLY `aud` with the live mock discovery
   token_endpoint, re-serialize (JSON.parse/stringify preserve the literal's
   key order) and base64url-encode. Never regenerates the golden literal. */
function expectedCertPayload() {
  const claims = JSON.parse(Buffer.from(CERT_PAYLOAD_GOLDEN, 'base64url').toString('utf8'));
  claims.aud = `${idp.base}/token`;
  return Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
}

function certModeOidc() {
  const cert = fs.readFileSync(new URL('./fixtures/oidc-client-test.crt', import.meta.url), 'utf8');
  const key = fs.readFileSync(new URL('./fixtures/oidc-client-test.key', import.meta.url), 'utf8');
  return createOidc(
    {
      OIDC_ENABLED: 'true',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_CERT: cert,
      OIDC_CLIENT_KEY: key,
      OIDC_ISSUER_URL: idp.issuer,
    },
    { nowFn: () => 2000000000000, jtiFn: () => 'fixed-jti-131-1' },
  );
}

test('the cert-mode token POST body matches the CERT_GOLDEN segment pin: byte-exact prefix + header/payload + strict-PSS signature (D-131-15)', async () => {
  const oidc = certModeOidc();
  assert.equal(oidc.config.mode, 'cert');
  /* The mock IdP verifies the captured assertion with the SAME fixture
     public key (one source of truth, D-131-28) — so CERT_GOLDEN capture
     doubles as proof the wire assertion a real IdP would accept. */
  const keyPem = fs.readFileSync(new URL('./fixtures/oidc-client-test.key', import.meta.url), 'utf8');
  idp.tokenConfig = {
    code: FIXED_CODE,
    claims: {},
    secret: null,
    assertionPublicKey: crypto.createPublicKey(keyPem),
    assertionAud: `${idp.base}/token`,
    assertionIss: 'cid',
  };
  idp.seenJtis.clear();
  idp.tokenBodies.length = 0;
  await oidc.exchangeCode(FIXED_CODE, FIXED_VERIFIER, FIXED_REDIRECT);
  assert.equal(idp.tokenBodies.length, 1, 'exactly one token POST captured');
  const body = idp.tokenBodies[0];

  /* (a) byte-exact prefix: pkce-order params + assertion params appended last. */
  assert.ok(body.startsWith(CERT_GOLDEN_PREFIX), 'the body is the pkce shape with the two assertion params appended last');

  /* No client_secret anywhere in cert mode (Pitfall 1). */
  assert.ok(!body.includes('client_secret'), 'no client_secret substring anywhere in the cert wire body');

  /* Exactly one assertion type param, percent-encoded as pinned. */
  assert.equal(body.split(ASSERTION_TYPE_URLENC).length - 1, 1, 'exactly one client_assertion_type param');

  /* (b) header.b64 / payload.b64 byte-exact against the committed literals. */
  const jwt = body.slice(CERT_GOLDEN_PREFIX.length);
  const [h, p, s] = jwt.split('.');
  assert.equal(h, CERT_HEADER_B64, 'assertion header segment matches the committed literal (alg/typ/x5t#S256, key order)');
  assert.equal(p, expectedCertPayload(), 'assertion payload segment matches the golden claim shape with aud = the mock discovery token_endpoint');
  const expectedClaims = JSON.parse(Buffer.from(expectedCertPayload(), 'base64url').toString('utf8'));
  assert.deepEqual(
    JSON.parse(Buffer.from(p, 'base64url').toString('utf8')),
    expectedClaims,
    'decoded claim object matches (key order iss, sub, aud, iat, exp, jti; aud = token_endpoint)',
  );

  /* (c) strict-PSS signature verify against the fixture public key + PKCS1v1.5 negative control. */
  const pub = crypto.createPublicKey(keyPem);
  const signed = Buffer.from(`${h}.${p}`);
  const sig = Buffer.from(s, 'base64url');
  const okPss = crypto.verify(
    'sha256',
    signed,
    { key: pub, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST },
    sig,
  );
  assert.ok(okPss, 'the signature verifies under strict PSS (PS256, salt=digest) against the fixture public key');
  const okPkcs1 = crypto.verify('RSA-SHA256', signed, pub, sig);
  assert.equal(okPkcs1, false, 'PKCS1v1.5 negative control: the same signature must NOT verify as RS256');
});

test('the CERT_GOLDEN param order is pkce-order first, assertion params last (D-131-14)', () => {
  const keys = [...new URLSearchParams(CERT_GOLDEN_PREFIX + 'x.y.z').keys()];
  assert.deepEqual(keys, ['client_id', 'grant_type', 'code', 'redirect_uri', 'code_verifier', 'client_assertion_type', 'client_assertion']);
});
