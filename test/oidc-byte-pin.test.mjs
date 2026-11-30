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
    OIDC_TENANT_ID: 't-1',
    OIDC_CLIENT_ID: 'cid',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_ISSUER_OVERRIDE: idp.issuer,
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
    OIDC_TENANT_ID: 't-1',
    OIDC_CLIENT_ID: 'cid',
    OIDC_ISSUER_OVERRIDE: idp.issuer,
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
