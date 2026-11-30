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
  return crypto.verify('sha256', Buffer.from(signedInputB64), {
    key: crypto.createPublicKey(publicKeyPem),
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  }, Buffer.from(sigB64, 'base64url'));
}

const fixturePub = crypto.createPublicKey(TEST_KEY).export({ format: 'pem', type: 'spki' });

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

test('header+payload segments match the committed golden literal byte-for-byte; golden signature verifies under strict PSS (D-131-7/9)', () => {
  const jwt = build();
  const parts = jwt.split('.');
  const goldenParts = GOLDEN_ASSERTION.split('.');
  assert.equal(parts.length, 3, 'exactly three JWT segments');
  assert.equal(goldenParts.length, 3, 'golden literal is a full three-segment JWT');
  assert.equal(parts[0], goldenParts[0], 'header segment byte-exact vs committed golden');
  assert.equal(parts[1], goldenParts[1], 'payload segment byte-exact vs committed golden');
  assert.ok(pssVerify(`${goldenParts[0]}.${goldenParts[1]}`, goldenParts[2], fixturePub),
    'the COMMITTED golden signature verifies with PSS/salt=digest — openssl-corroborated vector (D-131-9)');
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
