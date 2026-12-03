/* Phase 131 assertion builder suite (D-131-13): standalone, direct-call,
   no server — committed GREEN against unchanged exchangeCode BEFORE any
   dispatch wiring (130-01 precedent). Full-JWT golden (D-131-7): the
   deterministic segments (header + payload base64url) are pinned
   byte-exact; the signature segment is pinned via PSS verification.

   Deviation note (131-01 execution, Rule 1): RSA-PSS salts are RANDOM
   per signing (RFC 8017), so a byte-exact literal of the signature
   segment cannot be reproducible — the original plan assumption was
   physically impossible. The golden therefore pins:
     (a) header.b64 + payload.b64 byte-exact vs the committed literal,
     (b) the COMMITTED golden signature verifies (PSS, salt=digest)
         against the committed signed-input — the externally
         openssl-corroborated vector (D-131-9: `openssl dgst -sha256
         -verify <pub> -sigopt rsa_padding_mode:pss -sigopt
         rsa_pss_saltlen:digest` → "Verified OK"),
     (c) every FRESH builder signature verifies under the same strict
         PSS parameters with the fixture public key — catching RS256/
         PKCS1v1.5 drift (Pitfall 2) and any header/claims/serialization
         drift byte-exactly via (a).
   Deterministic across machines because the fixtures are committed
   (D-131-27). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { test } from 'node:test';
import { buildClientAssertion } from '../oidc.js';

const TEST_KEY = readFileSync(new URL('./fixtures/oidc-client-test.key', import.meta.url), 'utf8');
const TEST_CERT = readFileSync(new URL('./fixtures/oidc-client-test.crt', import.meta.url), 'utf8');
const WRONG_KEY = readFileSync(new URL('./fixtures/oidc-client-wrong.key', import.meta.url), 'utf8');

const FIXED_NOW = 1764520000;
const FIXED_JTI = 'fixed-jti-0001';

/* Captured (131-01 execution, openssl-corroborated): full signed JWT
   (header.b64.payload.b64.sig) from the committed fixtures, fixed clock+jti. */
const GOLDEN_ASSERTION =
  'eyJhbGciOiJQUzI1NiIsInR5cCI6IkpXVCIsIng1dCNTMjU2IjoiWkhMTmpPMGhZUzFnMGFyM1NkNnJVRHJ1LS1pUzNaR3lic2c2QXg3SUROUSJ9.eyJpc3MiOiJ0ZXN0LWNsaWVudC1pZCIsInN1YiI6InRlc3QtY2xpZW50LWlkIiwiYXVkIjoiaHR0cHM6Ly9sb2dpbi5taWNyb3NvZnRvbmxpbmUuY29tL3Rlc3QtdGVuYW50LWlkL29hdXRoMi92Mi4wL3Rva2VuIiwiaWF0IjoxNzY0NTIwMDAwLCJleHAiOjE3NjQ1MjA2MDAsImp0aSI6ImZpeGVkLWp0aS0wMDAxIn0.DkHdUnuBEujclG44F722psFYE0Rcow2NTWPEwBMORpzHo3rFYW_YE9N1P-alwwXzKmd7HM42HtkeR1l57P2fW2jw4l1XwZxvnObKhmnsvxJ12yef0y9EQvvRJJNSeT8QornB64i1xSHR1RVPEE6khwC7xaubFdGfBQXKiTIfntvtAWCAR0JeyCkeUvD5utnVCqzjkg4B4ISZ5ufPVBISS5GFqDAqkyHsCRUKaKsllGJ08cDE_NEhQmHikdptvIuvlARdD4EWOC3M-GwfDyUzBaPipaGTK5Fnk6XqXSzk3rxohEv3yym3R90anwJva2bQjZs2vQEpqbJc9DZzYXNpJA';

function pssVerify(signedInputB64, sigB64, publicKeyPem) {
  return crypto.verify(
    'sha256',
    Buffer.from(signedInputB64),
    {
      key: crypto.createPublicKey(publicKeyPem),
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
    },
    Buffer.from(sigB64, 'base64url'),
  );
}

const fixturePub = crypto.createPublicKey(TEST_KEY).export({ format: 'pem', type: 'spki' });

function build(overrides = {}) {
  return buildClientAssertion({
    key: TEST_KEY,
    cert: TEST_CERT,
    clientId: 'test-client-id',
    aud: 'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token',
    now: FIXED_NOW,
    jti: FIXED_JTI,
    ...overrides,
  });
}

test('header+payload segments match the committed golden literal byte-for-byte; golden signature verifies under strict PSS (D-131-7/9)', () => {
  const jwt = build();
  const parts = jwt.split('.');
  const goldenParts = GOLDEN_ASSERTION.split('.');
  assert.equal(parts.length, 3, 'exactly three JWT segments');
  assert.equal(goldenParts.length, 3, 'golden literal is a full three-segment JWT');
  assert.equal(parts[0], goldenParts[0], 'header segment byte-exact vs committed golden');
  assert.equal(parts[1], goldenParts[1], 'payload segment byte-exact vs committed golden');
  assert.ok(
    pssVerify(`${goldenParts[0]}.${goldenParts[1]}`, goldenParts[2], fixturePub),
    'the COMMITTED golden signature verifies with PSS/salt=digest — openssl-corroborated vector (D-131-9)',
  );
});

test('every fresh builder signature verifies under strict PSS options with the fixture public key (PS256, not RS256 — Pitfall 2)', () => {
  const [h, p, s] = build().split('.');
  assert.ok(pssVerify(`${h}.${p}`, s, fixturePub), 'fresh signature verifies with RSA_PKCS1_PSS_PADDING + saltLength digest');
  /* Negative control: the same payload signed PKCS1v1.5 (RS256 shape) must NOT verify under PSS. */
  const rs256Sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), crypto.createPrivateKey(TEST_KEY)).toString('base64url');
  assert.ok(!pssVerify(`${h}.${p}`, rs256Sig, fixturePub), 'PKCS1v1.5 signature rejected by PSS verification — padding drift caught');
});

test('header and claims are deterministic across rebuilds with identical inputs (pure builder, D-131-8)', () => {
  const a = build().split('.');
  const b = build().split('.');
  assert.equal(a[0], b[0], 'header deterministic');
  assert.equal(a[1], b[1], 'claims deterministic');
});

/* ---- Expansion contract (Task 2, D-131-10/11/12, D-131-5, D-131-25):
   the property proofs the golden literal cannot carry alone — freshness,
   exp pin, x5t correctness, sign-failure throw, forbidden-claim absence. */

test('two builds with the same fixed clock but different jtis differ ONLY in the jti claim (D-131-10)', () => {
  const a = build().split('.');
  const b = build({ jti: 'fixed-jti-0002' }).split('.');
  assert.equal(a[0], b[0], 'header identical for different jtis');
  const claimsA = JSON.parse(Buffer.from(a[1], 'base64url').toString('utf8'));
  const claimsB = JSON.parse(Buffer.from(b[1], 'base64url').toString('utf8'));
  const keysA = Object.keys(claimsA).sort();
  const keysB = Object.keys(claimsB).sort();
  assert.deepEqual(keysA, keysB, 'same claim key set');
  for (const k of keysA) {
    if (k !== 'jti') assert.equal(claimsA[k], claimsB[k], `claim ${k} identical across jtis`);
  }
  assert.notEqual(claimsA.jti, claimsB.jti, 'jti differs');
});

test('exp equals now + 600 exactly and iat equals now (D-131-10/11)', () => {
  const claims = JSON.parse(Buffer.from(build().split('.')[1], 'base64url').toString('utf8'));
  assert.equal(claims.exp, FIXED_NOW + 600);
  assert.equal(claims.iat, FIXED_NOW);
});

test('x5t#S256 header equals base64url(SHA-256 of the cert DER) computed independently (D-131-5, OIDC-03)', () => {
  const header = JSON.parse(Buffer.from(build().split('.')[0], 'base64url').toString('utf8'));
  const expected = crypto.createHash('sha256').update(new crypto.X509Certificate(TEST_CERT).raw).digest('base64url');
  assert.equal(header['x5t#S256'], expected);
});

test('minimal claims/headers: no nbf, aud is the exact token-endpoint string (not an array), no legacy x5t (D-131-11/D-131-25)', () => {
  const [h, p] = build().split('.');
  const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'));
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  assert.equal(header.alg, 'PS256');
  assert.equal(header.typ, 'JWT');
  assert.equal(header.x5t, undefined, 'no legacy SHA-1 x5t header (D-131-25)');
  assert.deepEqual(Object.keys(header).sort(), ['alg', 'typ', 'x5t#S256']);
  assert.equal(claims.nbf, undefined, 'no nbf claim');
  assert.ok(!Array.isArray(claims.aud), 'aud is a string, not an array');
  assert.equal(
    claims.aud,
    'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token',
    'aud is the exact Entra tenant token endpoint URL (Pitfall 7)',
  );
  assert.equal(claims.iss, 'test-client-id');
  assert.equal(claims.sub, 'test-client-id');
});

test('a mismatched (wrong) key against the matching cert still builds a syntactically valid JWT — pairing is a boot concern (Plan 02)', () => {
  const jwt = build({ key: WRONG_KEY });
  const parts = jwt.split('.');
  assert.equal(parts.length, 3);
  assert.ok(
    pssVerify(`${parts[0]}.${parts[1]}`, parts[2], crypto.createPublicKey(WRONG_KEY).export({ format: 'pem', type: 'spki' })),
    'the signature verifies against the WRONG key used to sign',
  );
});

test('building with an invalid PEM throws from the builder (D-131-12)', () => {
  assert.throws(() => build({ key: 'not-a-key' }));
  assert.throws(() => build({ cert: 'not-a-cert' }));
});

/* Phase 138 (D-138-3, FLOW-02): generic-aud vector — the builder audiences
   whatever token_endpoint is injected (Phase 140 wires the cached discovery
   value through this seam). Header byte-identity with the entra golden
   proves aud is payload-only and the header/signing path is untouched. */
test('a generic injected aud flows through as claims.aud with strict PSS verify and an entra-identical header (D-138-3/5, VERIFY-01 cert-vector half)', () => {
  const jwt = build({ aud: 'https://idp.example.com/token' }).split('.');
  const claims = JSON.parse(Buffer.from(jwt[1], 'base64url').toString('utf8'));
  assert.equal(claims.aud, 'https://idp.example.com/token', 'claims.aud is the injected generic token_endpoint');
  assert.ok(pssVerify(`${jwt[0]}.${jwt[1]}`, jwt[2], fixturePub), 'the generic assertion verifies under strict PSS (PS256, salt=digest) — signing path intact');
  assert.equal(jwt[0], GOLDEN_ASSERTION.split('.')[0], 'header byte-identical to the entra golden — aud did not leak into the header');
});

/* Phase 138 Nyquist backfill (FLOW-02 criterion 3, Phase 142 Task 4/D-12):
   the Manual-Only grep gate is automated — the entra token-endpoint string
   lives ONLY in readConfig (:351), never in the builder body. A regression
   that re-hardcodes the entra audience into the builder flips this red. */
test('grep gate: the entra token-endpoint string appears exactly once in oidc.js — readConfig only, never the builder (FLOW-02 criterion 3)', () => {
  const src = readFileSync(new URL('../oidc.js', import.meta.url), 'utf8');
  const hits = src.split('\n').filter(line => line.includes('oauth2/v2.0/token'));
  assert.equal(hits.length, 1, `expected exactly one entra token-endpoint occurrence (readConfig), got ${hits.length}`);
  assert.match(hits[0], /login\.microsoftonline\.com/, 'the single occurrence is the entra endpoint derivation in readConfig');
});
