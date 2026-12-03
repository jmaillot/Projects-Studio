/* =====================================================================
   test: oidc-config — the derived, fail-closed auth-mode resolver
   (Phase 130 plan 02, D-130-1 … D-130-9, OIDC-01/04/05/06/07).

   Direct-call unit suite against createOidc(env) — NO spawned server
   anywhere (research Pitfall 2: a throw in a spawned server crashes the
   runner). Every ambiguity case is asserted with assert.throws and a
   regex that names the conflicting env vars verbatim.

   Pinned evaluation order (OQ-3 / D-130-2): OIDC_ENABLED gate → null;
   missing/empty tenant or clientId → null; ONLY THEN credential
   trim-then-judge, ambiguity throws and mode derivation.
   ===================================================================== */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createOidc, resolveEmailTrust, validateIssuerUrl } from '../oidc.js';

/* Phase 139 throw-prefix family (D-139-2), mirrored from CERT_PREFIX so
   the test file pins the same vocabulary the implementation uses. */

/* Committed 131-01 fixtures (D-131-27) — the cert-mode test material. */
const fixture = name => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8').trim();
const TEST_CERT = fixture('oidc-client-test.crt');
const TEST_KEY = fixture('oidc-client-test.key');
const WRONG_KEY = fixture('oidc-client-wrong.key');

/* Real temp files for the *_FILE cases — never mocks (D-130-7/8). */
let tmpDir;
before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oidc-config-test-'));
});

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function credFile(name, content) {
  const p = path.join(tmpDir, name);
  fs.writeFileSync(p, content, 'utf8');
  return p;
}

/* Private-key material on disk must be owner-only (D-131-6 stat check) —
   any *_FILE key case in cert mode needs the 0600 chmod. */
function keyFile(name, content) {
  const p = credFile(name, content);
  fs.chmodSync(p, 0o600);
  return p;
}

const BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

function configOf(env) {
  const oidc = createOidc({ ...BASE, ...env });
  return oidc.enabled ? oidc.config : null;
}

/* Collect exactly what flows through the injected log sink (createOidc's
   optional options.log — server.js injects its logInfo in Task 3). */
function sinkLines(env) {
  const lines = [];
  const oidc = createOidc({ ...BASE, ...env }, { log: msg => lines.push(msg) });
  return { oidc, lines };
}

/* ---- Mode derivation (D-130-1, OIDC-01) ---- */

test('tenant + clientId with NO credential vars derives mode pkce', () => {
  const oidc = createOidc(BASE);
  assert.equal(oidc.enabled, true);
  assert.equal(oidc.config.mode, 'pkce');
  assert.equal(oidc.config.clientSecret, null, 'clientSecret is null when mode is not secret');
});

test('OIDC_CLIENT_SECRET set derives mode secret', () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec' });
  assert.equal(oidc.enabled, true);
  assert.equal(oidc.config.mode, 'secret');
  assert.equal(oidc.config.clientSecret, 'sec');
});

test('cert + key inline derives mode cert (real committed fixtures — the pair is validated at boot, D-131-24)', () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.equal(oidc.config.mode, 'cert');
  assert.equal(oidc.config.clientSecret, null);
});

test('cert + key via *_FILE derives mode cert (key file chmod 0600, D-131-6)', () => {
  const certPath = credFile('cert.pem', `${TEST_CERT}\n`);
  const keyPath = keyFile('key.pem', `\n${TEST_KEY}\n`);
  const oidc = createOidc({
    ...BASE,
    OIDC_CLIENT_CERT_FILE: certPath,
    OIDC_CLIENT_KEY_FILE: keyPath,
  });
  assert.equal(oidc.config.mode, 'cert');
});

/* ---- Cert pair boot validation + x5t#S256 (Phase 131, D-131-19/24) ---- */

test('tracer: the committed matching pair boots to mode=cert with clientCert/clientKey/x5tS256 on config (D-131-19)', () => {
  const keyPath = keyFile('pair-test.key', `${TEST_KEY}\n`);
  const certPath = credFile('pair-test.crt', `${TEST_CERT}\n`);
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_CERT_FILE: certPath, OIDC_CLIENT_KEY_FILE: keyPath });
  assert.equal(oidc.enabled, true);
  const cfg = oidc.config;
  assert.equal(cfg.mode, 'cert');
  assert.equal(cfg.clientCert, TEST_CERT, 'config exposes the cert PEM (D-131-19)');
  assert.equal(cfg.clientKey, TEST_KEY, 'config exposes the key PEM (D-131-19)');
  const expected = crypto.createHash('sha256').update(new crypto.X509Certificate(TEST_CERT).raw).digest('base64url');
  assert.equal(cfg.x5tS256, expected, 'x5t#S256 = base64url(SHA-256(DER)) computed at boot (D-131-5)');
});

test('the disabled/inert object keeps null cert fields (D-131-19)', () => {
  const oidc = createOidc({ ...BASE, OIDC_ENABLED: 'false', OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.equal(oidc.config, null);
});

test('inline cert + key (fixtures) boots to mode=cert with the same x5tS256 as the _FILE form', () => {
  const cfg = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY }).config;
  const expected = crypto.createHash('sha256').update(new crypto.X509Certificate(TEST_CERT).raw).digest('base64url');
  assert.equal(cfg.x5tS256, expected);
});

/* ---- Refusal matrix (Phase 131, D-131-1…6/31, OIDC-10): unit rows only —
   refusals live here, NOT the e2e matrix (D-131-18). Test-only PEM
   literals below were generated ONCE at development time with openssl
   (expired cert, encrypted PKCS#8 key, EC key, RSA-1024 key) — no
   runtime generation (D-131-27 precedent). ---- */

const EC_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIHxqQLb9sKrYXLrJyqCjzYf9WoLHB5ny1HSm7o8IkUz1oAoGCCqGSM49
AwEHoUQDQgAEpCxQf3rke2MJBO9d6hKK8I8nfpX26okYL11hRpySBivqT0PSs2Qz
RDIxiYDtT5miIOPfvLeiy05nDrWIMdKzQg==
-----END EC PRIVATE KEY-----`;

const RSA_1024_KEY = `-----BEGIN PRIVATE KEY-----
MIICdQIBADANBgkqhkiG9w0BAQEFAASCAl8wggJbAgEAAoGBAPUsvP6PuKoxMsgD
DMNPRZwYQFHFdd6T+NuQRFPlWugeCFQx9ApQxwIf7CYFnxORnVR09jAiPdJdK9RM
CusYAYFrXfLIqxW0zTooxUgn12C9waQ5o8MjEH1wF6cP3IdJ+LhgkM1df1Cxyy16
hVLm2o8x/sOooCSVs9p+tbfNdEsZAgMBAAECgYBXGhzOx1qQxEfJPSQkox4U1ZzM
MD2u5J0NzBQqRhpkyn6lAtYzb/0zqQmpfGfGeP4PCjqIYTHbcZRnqNhcKzwk/2pv
JuV0ff7ipqB7wH6FmvA8izAdPAEnzYfDBTf1yPnCUf3PUWvYaqpwaIRuC4aZgE3e
lnpfGFzBuYqKGyFKgQJBAP6FOFWO73S1oCx88KF5H6pW5JcQBTXNP+m2yJUtsdc0
Wl3yK5YyGZT7tGUvQr0VKydev9BzE1B/R5PkF1M/MGkCQQD2mZwktTg2Iy7ri+ck
y1Mw13w66yuwpzMHK1mBD3K2bNqFouqprcxmJk/UfRQnpySRTO/XJ2jfIMgbxv+Z
mu8xAkA5ezrSz9oyoIZRJdJulV1aag9sMnkKwpUJondAgbZlZPR3vSas4Bm49POz
2m2XKH27gYGOgT6+clBnDR9bdKzpAkB0Z55lVYXrSEBlv+ykWbYzYASsa0Z8ZPCZ
ecUOPxSPOGMOohDTd878iSk1zLUu4p9IV2D/1wKSEQ9kzVLqV1CBAkBvvjKPxef8
65oOaTJ+cQ0fNlNxXn3nf+LpPK+GVDLjqeCfoL9wPXOA+AqsL6qeXfglCdx+lAXI
txWCif8Ug+BV
-----END PRIVATE KEY-----`;

const ENCRYPTED_KEY = `-----BEGIN ENCRYPTED PRIVATE KEY-----
MIIFNTBfBgkqhkiG9w0BBQ0wUjAxBgkqhkiG9w0BBQwwJAQQVykDPb2rQVN9JvJY
EJ6ilAICCAAwDAYIKoZIhvcNAgkFADAdBglghkgBZQMEASoEEAFOlsAc4PecYEkQ
s82+6ukEggTQIkPrO3vUx9VEVZ5hEX1ClsM6F1Kg7KR14eolfyRhiBSNW5Sw6vH1
qbtzrUIQg+mOZsl7FMb96VbbrklKJMzQOkyEAjLMlOZBRXpqKicSkfESLpR2zv8e
ioea66D45+X4Inp1bR54PT8bRlGB/C9dQ+dKDV3vXWmUkJDXgphEA5Gw+QdVRCf+
r/nohU6rrOdkpsrfezDu2RDqboSByoMfJ6N4/D0WKRXnNhZ2RYlQVmUvfSJVSBqh
64CLuBF/rgHe2VWQflQsdNzLYZ4eK9qq7R7ZXyh1OT36H1kDZbrkdFSOU/PbrMzF
esKWRRdmXtNKAjQCD5A8dTPX8rqRWxWvlS86NzTfiApaGfMPDU5mWTDpeBbXygGp
mPZW9HccB3LMNxLvmKwjVBwpwyuHCbgJM5vRxgJBNGjju7L8040N33QxKHyduDV2
QQeO7HGIw6xjVi7+i3/VmmLJGt+xwRdED6hOiljT886EyqMCUlwQ6LWbzfsRJENR
VXJ3BnLMJo49K/2k4/pBxYNADQPInzIrT4Xt/eU9OX5fW8fFFTQtyyz7kNFROfqC
NjZs9zfOf1q+SPQIl9s0nhZnKJv2kwvYUeXAxgNq/0DIG+ipnGQy2u9JrcZ5MrN9
U9FYuDGYcNPP7tjf9coWIbuz9Uv6CUcHjPsQriCANROr0vZWwbhcl7vbr4d2lO7w
qFTH9O3tER20tBLifdIDqceQqTqS18j6Mmmz8nMn8QR8PeJxZAnQhEnhZFDyiqJY
xgO+QA+EB9YjbQQd3yMvOO3Jggp0OllJtqW4rogwWPgIlMJn0vZdyKEEpIK11iv5
hNdTmMgek7b6VtpRujfRxw7YXhy0d6hqqHYrRKiMVqAhz89RbeWyTBR1GYYWf4KM
hXXkvio2z18Cwj9hTvfqSFIy6oeaYAEBEV+TGDv48s5ASHP11fv65U0oa8mCNZjO
rv5c+qFiDKtZb0Q21qkdOQqt/ITsE2be12XB09T80kKc00Ft2f7vu6oQ3EjvuhdD
gAPZtmlTg32a/sSFxJCkL/iQ+rumcwcgHyi15P5YrqYx2eftHE3zG5RKCfPKsNt0
YvcMEn1VF3ql8GV2co+i5l9p33lD4D1VaGuPOMEd9jyql/N/Ak5kbExEJtEWgist
KzDX6QYbemhS2kYzpD/mwUFP3YZSySLacmUhev46Vj+A4j2ZHqOflwqPWNsA3v8f
btSSH4o5oqmqaRcrdM7s7x9gi5N8R/zs1g+AYgZfNPkqD6Y+zKznlazBG8m8YQTk
leFAYx2C51/7NF96OoD/FCbsWPS0rolGRLY1timDlcdBGxfbVWKPPnGAPzRUpOs3
EggTEbi0U60nVTuWAsgAi+vrDd1tfaJgQfoPf5peRtIY91zK8aY/s4pfan1LNO2J
OOsW90wWanrN1jsdXT12pevW9MSZixFpXVZ/4lqC+BTJw6yi8qh7Et/UevX3zvr2
zgVKOv+KFUXsrqwp4TgODdv5QtTgqCC10ijC5NPS1nAe5anyL8qGPqnLZs2S65Mp
n0rntZeL/OGnLSOzcpK5ZU9WvljLCu093vTCmPhrk1IwS9eV52g6N6bBNSOp/4gw
x8A8jPahFATY0HkbEZiklPGO/czhljA7DgPNtB4VZwZLkWTR3spwb80=
-----END ENCRYPTED PRIVATE KEY-----`;

const EXPIRED_CERT = `-----BEGIN CERTIFICATE-----
MIIDDjCCAfagAwIBAgITCqiIKDn7Z/z7U1rXcRC1FbKuLjANBgkqhkiG9w0BAQsF
ADAXMRUwEwYDVQQDDAxncjhyLWV4cGlyZWQwHhcNMTkwMTAxMDAwMDAwWhcNMjAw
MTAxMDAwMDAwWjAXMRUwEwYDVQQDDAxncjhyLWV4cGlyZWQwggEiMA0GCSqGSIb3
DQEBAQUAA4IBDwAwggEKAoIBAQDQGgaH43s0MK8/jta+Tz7kGHqEfejNVFeeAl+w
+sRRtsvxvp2aMIHVU2PM6Txv5cKYkmKVLSeU/naUIjlN3pmx0xI11lFSiWLDhPDM
oOxCjueq275xV9RWFhUSuOXXjKqp9Ci/8ipx+qllV6BrLd5KhLFvOpyLi2AdCV6B
Cq0bMeo3ayx0aQo4kZINA4OM7fEc1yGRVevJvvFTK5/OTIcRgJiuHMuKp+SxkWVS
9OQq5hye07aedoKkJhcn6lArmYHpDmoDH7WfxpQx39hQP9t3grvwW4QSAdqe5ThB
fTeRNNAwTV93giFwffRXfXv4jZidS+vCUM7W4aShTXYlhae9AgMBAAGjUzBRMB0G
A1UdDgQWBBSlJlXPmL/ulpMUjy0n1WpCfdA/SjAfBgNVHSMEGDAWgBSlJlXPmL/u
lpMUjy0n1WpCfdA/SjAPBgNVHRMBAf8EBTADAQH/MA0GCSqGSIb3DQEBCwUAA4IB
AQB+xff0wKzZ/wDyJscl1i+3VJ4zrL9PMhf/H6//qyOOtMbRZEvSHjKn0owyH8L/
O/Ag0LCog2hw5XD2pa+Tqaosd272h5lgQxw8HONs8hU2pplmF2w/4TxUTA7YQdxW
+NuBzDg5NaELH899xAHELmcOPmjbqV3bvtKH1uudTh/XAE57FfCLvmRkWvDqK272
cXbX+I0SP9+CITLn/TQANHtLLTbwBeovDwrTDmBTtMg3DiE+CPG5JcJFdhoSIKOs
UVfszmQLut9NxUACeOHZGSaFaiw9Zjn3oZsv5n8w3K2i3u5KacKrABejSEhglvCv
1FBi85G4N6WUD3nTql70un7t
-----END CERTIFICATE-----`;

const CERT_REFUSALS = [
  ['mismatched pair (wrong key vs fixture cert)', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: WRONG_KEY }, /not a matching pair/],
  ['EC key', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: EC_KEY }, /only RSA is supported/],
  ['RSA 1024-bit key', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: RSA_1024_KEY }, /at least 2048 required/],
  ['expired cert', { OIDC_CLIENT_CERT: EXPIRED_CERT, OIDC_CLIENT_KEY: TEST_KEY }, /validity window/],
  ['encrypted (passphrase-protected) key PEM', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: ENCRYPTED_KEY }, /encrypted/],
  ['unparseable cert PEM', { OIDC_CLIENT_CERT: 'not a certificate at all', OIDC_CLIENT_KEY: TEST_KEY }, /not a parseable X.509/],
];

for (const [label, env, reason] of CERT_REFUSALS) {
  test(`refusal: ${label} boot-throws with a named reason (D-131-1..4)`, () => {
    assert.throws(
      () => createOidc({ ...BASE, ...env }),
      err => err instanceof Error && reason.test(err.message),
    );
  });
}

test('refusal: world-readable key _FILE (mode & 0o077) boot-throws; inline OIDC_CLIENT_KEY is exempt (D-131-6)', () => {
  const looseKey = credFile('loose.key', `${TEST_KEY}\n`);
  fs.chmodSync(looseKey, 0o644);
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY_FILE: looseKey }),
    err => err instanceof Error && /group\/world-accessible/.test(err.message),
  );
  const cfg = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY }).config;
  assert.equal(cfg.mode, 'cert', 'inline key env skips the stat check');
});

test('docs-style pin: EVERY cert refusal message carries the fixed `oidc: cert config — ` prefix (D-131-31)', () => {
  const shapes = [...CERT_REFUSALS.map(([, env]) => env)];
  for (const env of shapes) {
    try {
      createOidc({ ...BASE, ...env });
      assert.fail(`expected boot throw for ${JSON.stringify(Object.keys(env))}`);
    } catch (err) {
      assert.match(err.message, /^oidc: cert config — /, `prefix missing for: ${err.message}`);
    }
  }
});

/* ---- \n-escape PEM tolerance (Phase 131, D-131-20/21/22): CERT/KEY
   only, SECRET byte-path frozen (D-131-24). Parity is the contract:
   the escaped form boots with the SAME x5tS256 as the raw form. ---- */

const escapePem = pem => pem.split('\n').join('\\n');

test('parity: escaped CERT/KEY (literal \\n) boots with the SAME x5tS256 as the raw inline form (D-131-22)', () => {
  const raw = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY }).config;
  const escaped = createOidc({
    ...BASE,
    OIDC_CLIENT_CERT: escapePem(TEST_CERT),
    OIDC_CLIENT_KEY: escapePem(TEST_KEY),
  }).config;
  assert.equal(escaped.mode, 'cert');
  assert.equal(escaped.x5tS256, raw.x5tS256, 'same SPKI digest / x5t as raw form');
  assert.equal(escaped.clientCert, TEST_CERT, 'config carries the un-escaped PEM');
  assert.equal(escaped.clientKey, TEST_KEY);
});

test('parity: escaped CERT/KEY via _FILE boots identically (D-131-20 — applies to inline AND _FILE)', () => {
  const raw = createOidc({
    ...BASE,
    OIDC_CLIENT_CERT_FILE: credFile('raw-parity.crt', TEST_CERT),
    OIDC_CLIENT_KEY_FILE: keyFile('raw-parity.key', TEST_KEY),
  }).config;
  const escaped = createOidc({
    ...BASE,
    OIDC_CLIENT_CERT_FILE: credFile('esc-parity.crt', `${escapePem(TEST_CERT)}\n`),
    OIDC_CLIENT_KEY_FILE: keyFile('esc-parity.key', `${escapePem(TEST_KEY)}\n`),
  }).config;
  assert.equal(escaped.mode, 'cert');
  assert.equal(escaped.x5tS256, raw.x5tS256);
});

test('mixed content (real newline AND literal \\n) is treated as raw multi-line — no un-escape (D-131-21)', () => {
  const mixed = `${TEST_CERT}\n${escapePem(TEST_KEY)}`;
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: mixed }),
    err => err instanceof Error && /^oidc: cert config — /.test(err.message),
  );
});

test('SECRET is NEVER un-escaped: an escaped SECRET stays byte-identical (D-131-20/24)', () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec\\nret' });
  assert.equal(oidc.config.mode, 'secret');
  assert.equal(oidc.config.clientSecret, 'sec\\nret', 'literal \\n preserved verbatim');
});

/* ---- Mode log line (D-130-9, OIDC-07) ---- */

test('an enabled config emits exactly one `oidc: mode=<derived> idp=<selector>` line through the injected sink (T13, CONFIG-04)', () => {
  const { lines } = sinkLines({ OIDC_CLIENT_SECRET: 'sec' });
  assert.deepEqual(lines, ['oidc: mode=secret idp=entra']);
});

test('the pkce config emits exactly `oidc: mode=pkce idp=entra` (T13 — BASE has OIDC_TENANT_ID, Pitfall 2)', () => {
  const { lines } = sinkLines({});
  assert.deepEqual(lines, ['oidc: mode=pkce idp=entra']);
});

test('a disabled config emits nothing (null path, D-130-2/D-130-9)', () => {
  const lines = [];
  const oidc = createOidc({ ...BASE, OIDC_ENABLED: 'false' }, { log: msg => lines.push(msg) });
  assert.equal(oidc.enabled, false);
  assert.deepEqual(lines, [], 'no mode line for a disabled config');
});

test('an incomplete config (missing tenant) emits nothing', () => {
  const lines = [];
  const oidc = createOidc({ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid' }, { log: msg => lines.push(msg) });
  assert.equal(oidc.enabled, false);
  assert.deepEqual(lines, []);
});

test('no createOidc log sink → emission is skipped, no crash', () => {
  const oidc = createOidc(BASE);
  assert.equal(oidc.config.mode, 'pkce');
});

test('the mode line never contains credential content (Pitfall 5)', () => {
  const { lines } = sinkLines({ OIDC_CLIENT_SECRET: 's3cr3t-CREDENTIAL-value' });
  for (const line of lines) {
    assert.match(line, /^oidc: mode=(pkce|secret|cert) idp=(entra|generic)$/, `fixed-format line only, got: ${line}`);
    assert.ok(!line.includes('s3cr3t-CREDENTIAL-value'), 'no credential value substring in the mode line');
  }
});

/* ---- Ambiguity throws (D-130-6, OIDC-05) ---- */

test('secret + cert both set → boot throw naming both vars', () => {
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec', OIDC_CLIENT_CERT: 'CERT-PEM', OIDC_CLIENT_KEY: 'KEY-PEM' }),
    /OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT/,
  );
});

test('cert without key → boot throw naming the missing var', () => {
  assert.throws(() => createOidc({ ...BASE, OIDC_CLIENT_CERT: 'CERT-PEM' }), /OIDC_CLIENT_CERT.*OIDC_CLIENT_KEY/s);
});

test('inline secret + secret _FILE → boot throw naming both vars', () => {
  const secretPath = credFile('secret.txt', 'sec\n');
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec', OIDC_CLIENT_SECRET_FILE: secretPath }),
    /OIDC_CLIENT_SECRET and OIDC_CLIENT_SECRET_FILE/,
  );
});

test('inline cert + cert _FILE → boot throw naming both vars', () => {
  const certPath = credFile('cert2.pem', 'CERT-PEM\n');
  assert.throws(() => createOidc({ ...BASE, OIDC_CLIENT_CERT: 'CERT-PEM', OIDC_CLIENT_CERT_FILE: certPath }), /OIDC_CLIENT_CERT and OIDC_CLIENT_CERT_FILE/);
});

test('inline key + key _FILE → boot throw naming both vars', () => {
  const keyPath = credFile('key2.pem', 'KEY-PEM\n');
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_CERT: 'CERT-PEM', OIDC_CLIENT_KEY: 'KEY-PEM', OIDC_CLIENT_KEY_FILE: keyPath }),
    /OIDC_CLIENT_KEY and OIDC_CLIENT_KEY_FILE/,
  );
});

/* ---- *_FILE mechanics (D-130-7/8, OIDC-04) ---- */

test('a *_FILE value resolves identically to the same inline value', () => {
  const secretPath = credFile('secret-parity.txt', 'sec');
  const fromFile = createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: secretPath }).config;
  const inline = createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec' }).config;
  assert.equal(fromFile.mode, 'secret');
  assert.equal(fromFile.clientSecret, inline.clientSecret);
  assert.equal(fromFile.clientSecret, 'sec');
});

test('Docker/K8s trailing newline in a secret file trims to the same value (D-130-8)', () => {
  const secretPath = credFile('secret-newline.txt', 'sec\n\n');
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: secretPath });
  assert.equal(oidc.config.clientSecret, 'sec');
  assert.equal(oidc.config.mode, 'secret');
});

test('whitespace-only file content throws (empty after trim)', () => {
  const secretPath = credFile('secret-blank.txt', '   \n\t\n');
  assert.throws(() => createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: secretPath }), /OIDC_CLIENT_SECRET_FILE/);
});

test('missing/unreadable *_FILE path throws naming the var (D-130-7)', () => {
  const missing = path.join(tmpDir, 'does-not-exist.txt');
  assert.throws(() => createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: missing }), /OIDC_CLIENT_SECRET_FILE/);
});

/* ---- Null-first ordering (D-130-2, OQ-3) ---- */

test('OIDC_ENABLED=false returns null even with secret + cert both set', () => {
  const oidc = createOidc({
    OIDC_ENABLED: 'false',
    OIDC_TENANT_ID: 't-1',
    OIDC_CLIENT_ID: 'cid',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_CLIENT_CERT: 'CERT-PEM',
  });
  assert.equal(oidc.enabled, false);
  assert.equal(oidc.config, null);
});

test('enabled but missing tenant returns null even with secret + cert both set', () => {
  const oidc = createOidc({
    OIDC_ENABLED: 'true',
    OIDC_CLIENT_ID: 'cid',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_CLIENT_CERT: 'CERT-PEM',
  });
  assert.equal(oidc.enabled, false);
  assert.equal(oidc.config, null);
});

test('enabled but missing clientId returns null even with secret + cert both set', () => {
  const oidc = createOidc({
    OIDC_ENABLED: 'true',
    OIDC_TENANT_ID: 't-1',
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_CLIENT_CERT: 'CERT-PEM',
  });
  assert.equal(oidc.enabled, false);
  assert.equal(oidc.config, null);
});

/* ---- Phase 139 issuer rule table (CONFIG-02, D-139-2/6/9/10) — direct
   unit vectors against the pure validateIssuerUrl export (Task 1 wires
   it; Task 2 connects it to readConfig's generic selector). Order of
   guard clauses is load-bearing (Pitfall 4): parse → scheme (loopback
   carve-out) → query → fragment → trailing slash on the RAW string. ---- */

const ISSUER_PREFIX = 'oidc: issuer config — ';

const ISSUER_ACCEPTANCES = [
  ['origin form, one trailing slash (D-139-9)', 'https://auth.example.com/'],
  ['path-bearing form, one trailing slash (D-139-9)', 'https://idp.example.com/realms/x/'],
  ['path-bearing form, no trailing slash', 'https://keycloak.example.com/realms/gr8r'],
  ['loopback carve-out, ipv4 + port', 'http://127.0.0.1:8080'],
  ['loopback carve-out, ipv6 + port (brackets kept)', 'http://[::1]:9000'],
];

const ISSUER_REFUSALS = [
  ['two trailing slashes, origin form', 'https://x//', /more than one trailing slash/],
  ['two trailing slashes after path', 'https://x/realms/y//', /more than one trailing slash/],
  ['query string', 'https://x/?a=b', /query/],
  ['fragment', 'https://x/#f', /fragment/],
  ['non-loopback http', 'http://example.com', /scheme/],
  ['localhost is NOT in the carve-out (A4)', 'http://localhost:8080', /scheme/],
  ['schemeless input gets a NAMED reason, never raw `Invalid URL`', 'login.example.com', /not a parseable URL/],
  ['loopback carve-out relaxes scheme ONLY — query still refused (D-139-6)', 'http://127.0.0.1:8080/foo?a=b', /query/],
];

for (const [label, issuer, reason] of ISSUER_REFUSALS) {
  test(`issuer refusal: ${label} throws with a named reason (D-139-6)`, () => {
    assert.throws(
      () => validateIssuerUrl(issuer),
      err => err instanceof Error && reason.test(err.message),
    );
  });
}

for (const [label, issuer] of ISSUER_ACCEPTANCES) {
  test(`issuer acceptance: ${label} returns the raw input verbatim (Pattern 1)`, () => {
    assert.equal(validateIssuerUrl(issuer), issuer, 'stored issuer = trimmed raw VERBATIM, never u.href');
  });
}

test('docs-style pin: EVERY issuer refusal message carries the fixed `oidc: issuer config — ` prefix (D-139-2)', () => {
  for (const [, issuer] of ISSUER_REFUSALS) {
    try {
      validateIssuerUrl(issuer);
      assert.fail(`expected refusal for ${issuer}`);
    } catch (err) {
      assert.ok(err.message.startsWith(ISSUER_PREFIX), `prefix missing for: ${err.message}`);
    }
  }
});

test('value-free: no issuer refusal message quotes the offending value (D-139-10)', () => {
  for (const [, issuer] of ISSUER_REFUSALS) {
    try {
      validateIssuerUrl(issuer);
      assert.fail(`expected refusal for ${issuer}`);
    } catch (err) {
      assert.ok(!err.message.includes(issuer), `value leaked in refusal: ${err.message}`);
    }
  }
});

/* ---- Dual IdP selector (Phase 139, CONFIG-01/03/04, D-139-1/3/4/5/7/8) ---- */

const GENERIC = { OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: 'https://keycloak.example.com/realms/gr8r' };

test('T1: both selectors set → boot throw naming both vars, exactly one IdP selector allowed (D-139-5)', () => {
  assert.throws(
    () => createOidc({ ...BASE, OIDC_ISSUER_URL: 'https://keycloak.example.com/realms/gr8r' }),
    err => err instanceof Error && /OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed/.test(err.message),
  );
});

test('T10: neither selector → SSO off, enabled:false, zero log lines (no-oracle, D-139-5)', () => {
  const lines = [];
  const oidc = createOidc({ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid' }, { log: msg => lines.push(msg) });
  assert.equal(oidc.enabled, false);
  assert.equal(oidc.config, null);
  assert.deepEqual(lines, [], 'SSO off emits nothing (D-139-3)');
});

test('T11: generic boot echo — idp=generic, issuer verbatim, assertionAud undefined, trustTenantEmail forced false, tenantId null (D-139-4/6, Pitfalls 6/8)', () => {
  const cfg = configOf({ ...GENERIC, OIDC_TRUST_TENANT_EMAIL: 'true' });
  assert.equal(cfg.idp, 'generic');
  assert.equal(cfg.issuer, 'https://keycloak.example.com/realms/gr8r', 'stored issuer = raw input VERBATIM (never u.href)');
  assert.equal(
    cfg.assertionAud,
    undefined,
    'generic assertionAud stays undefined in the echo; filled from the discovery token_endpoint at exchange time (D-140-3)',
  );
  assert.equal(cfg.trustTenantEmail, false, 'force-false even with OIDC_TRUST_TENANT_EMAIL truthy (Pitfall 6)');
  assert.equal(cfg.tenantId, null, 'explicit null echo, not text()\'s "" (Pitfall 8)');
  assert.equal(cfg.mode, 'pkce', 'credential enum untouched');
  assert.equal(cfg.clientId, 'cid');
});

test('T12: generic log lines are exactly `oidc: mode=<mode> idp=generic` for secret and pkce (CONFIG-04, D-139-3)', () => {
  const { lines: secretLines } = sinkLines({ ...GENERIC, OIDC_CLIENT_SECRET: 'sec' });
  assert.deepEqual(secretLines, ['oidc: mode=secret idp=generic']);
  const { lines: pkceLines } = sinkLines(GENERIC);
  assert.deepEqual(pkceLines, ['oidc: mode=pkce idp=generic']);
});

test('T12: generic cert boot emits `oidc: mode=cert idp=generic` (log is enum-only even for the future-refused combo)', () => {
  const { lines } = sinkLines({ ...GENERIC, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.deepEqual(lines, ['oidc: mode=cert idp=generic']);
});

/* ---- Phase 140: generic discovery flow + policy extraction ---- */

test('T14: generic + cert signs the client assertion with aud = discovery token_endpoint (D-140-3)', async () => {
  const oidc = createOidc({
    ...BASE,
    ...GENERIC,
    OIDC_CLIENT_CERT: TEST_CERT,
    OIDC_CLIENT_KEY: TEST_KEY,
  });
  assert.equal(oidc.config.mode, 'cert');
  assert.equal(oidc.config.idp, 'generic');
  const cfg = oidc.config;
  const calls = [];
  const realFetch = globalThis.fetch;
  /* Accept (u, init) and capture EVERY call: discovery first, then token.
     The discovery doc MUST carry authorization_endpoint or the generic
     completeness guard throws before the exchange (RESEARCH P11). */
  globalThis.fetch = async (u, init = {}) => {
    calls.push({ url: String(u), init });
    if (String(u).endsWith('/.well-known/openid-configuration')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          issuer: cfg.issuer,
          jwks_uri: `${cfg.issuer}/jwks`,
          token_endpoint: `${cfg.issuer}/token`,
          authorization_endpoint: `${cfg.issuer}/authorize`,
        }),
      };
    }
    return { ok: true, status: 200, json: async () => ({ id_token: 'x' }) };
  };
  try {
    await oidc.exchangeCode('code', 'verifier', 'https://app/cb');
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(calls.length, 2, 'exactly two fetches — discovery then token, no second discovery');
  assert.ok(calls[0].url.endsWith('/.well-known/openid-configuration'), 'first fetch is discovery');
  assert.equal(calls[1].url, `${cfg.issuer}/token`, 'the POST target is the discovery token_endpoint');
  const form = calls[1].init.body instanceof URLSearchParams ? calls[1].init.body : new URLSearchParams(calls[1].init.body);
  assert.ok(!form.has('client_secret'), 'cert mode never sends client_secret');
  const payload = JSON.parse(Buffer.from(form.get('client_assertion').split('.')[1], 'base64url').toString('utf8'));
  assert.equal(payload.aud, `${cfg.issuer}/token`, 'assertion aud = the SAME discovery token_endpoint the body POSTs to');
});

test('T14b: Entra cert exchange POSTs to the discovery token_endpoint but signs aud = config.assertionAud (D-140-3 / D-138-1 byte-frozen)', async () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.equal(oidc.config.mode, 'cert');
  assert.equal(oidc.config.idp, 'entra');
  const cfg = oidc.config;
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, init = {}) => {
    calls.push({ url: String(u), init });
    if (String(u).endsWith('/.well-known/openid-configuration')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          issuer: cfg.issuer,
          jwks_uri: `${cfg.issuer}/jwks`,
          /* Deliberately DIFFERENT from config.assertionAud — proves the
             Entra arm signs the frozen tenant endpoint, not the POST target. */
          token_endpoint: 'https://login.microsoftonline.com/t-1/discovery-token',
        }),
      };
    }
    return { ok: true, status: 200, json: async () => ({ id_token: 'x' }) };
  };
  try {
    await oidc.exchangeCode('code', 'verifier', 'https://app/cb');
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(calls[1].url, 'https://login.microsoftonline.com/t-1/discovery-token', 'POST target is the discovery token_endpoint');
  const form = calls[1].init.body instanceof URLSearchParams ? calls[1].init.body : new URLSearchParams(calls[1].init.body);
  const payload = JSON.parse(Buffer.from(form.get('client_assertion').split('.')[1], 'base64url').toString('utf8'));
  assert.equal(payload.aud, 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token', 'Entra keeps config.assertionAud (byte-frozen per D-138-1)');
});

test('T15: trailing-slash generic issuer — discovery strips ONE slash, config.issuer stays verbatim, mismatch still throws (D-141-14 / owner ruling 5)', async () => {
  /* The validator preserves ONE trailing slash (Authentik/Auth0 publish one);
     the metadata request must strip it (RFC 8414 §3.1 / OIDC Discovery §4.1)
     while the exact `doc.issuer === config.issuer` compare stays on the raw
     configured value (Discovery §4.3 / §7.2). First the happy path, then the
     negative sibling proving the compare is NOT against the stripped URL. */
  const slashedIssuer = 'http://127.0.0.1:9/application/o/slug/';

  // --- happy path: slashed issuer completes discovery via the stripped URL ---
  {
    const oidc = createOidc({ ...BASE, OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: slashedIssuer });
    const cfg = oidc.config;
    assert.equal(cfg.issuer, slashedIssuer, 'configured issuer keeps its trailing slash verbatim');
    const calls = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (u, init = {}) => {
      calls.push({ url: String(u), init });
      if (String(u).endsWith('/.well-known/openid-configuration')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            /* The provider publishes the SLASHED issuer (Authentik/Auth0 shape). */
            issuer: cfg.issuer,
            jwks_uri: `${cfg.issuer}jwks`,
            token_endpoint: `${cfg.issuer}token`,
            authorization_endpoint: `${cfg.issuer}authorize`,
          }),
        };
      }
      throw new Error('unexpected fetch');
    };
    try {
      const loc = await oidc.buildAuthUrl('https://app/cb', { state: 's', nonce: 'n', challenge: 'c' });
      assert.ok(loc.startsWith(`${cfg.issuer}authorize?`), 'authorize base comes from the discovery authorization_endpoint');
    } finally {
      globalThis.fetch = realFetch;
    }
    assert.equal(
      calls[0].url,
      'http://127.0.0.1:9/application/o/slug/.well-known/openid-configuration',
      'exactly one trailing slash is stripped for the metadata request',
    );
    assert.ok(!new URL(calls[0].url).pathname.includes('//'), 'no doubled slash in the discovery path');
  }

  // --- negative sibling: discovery issuer with the slash REMOVED must throw ---
  {
    const oidc = createOidc({ ...BASE, OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: slashedIssuer });
    const cfg = oidc.config;
    const realFetch = globalThis.fetch;
    globalThis.fetch = async u => {
      if (String(u).endsWith('/.well-known/openid-configuration')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            /* Slash REMOVED — proves the exact compare is against the raw configured value. */
            issuer: cfg.issuer.replace(/\/$/, ''),
            jwks_uri: `${cfg.issuer}jwks`,
            token_endpoint: `${cfg.issuer}token`,
            authorization_endpoint: `${cfg.issuer}authorize`,
          }),
        };
      }
      throw new Error('unexpected fetch');
    };
    try {
      await assert.rejects(
        () => oidc.buildAuthUrl('https://app/cb', { state: 's', nonce: 'n', challenge: 'c' }),
        /oidc discovery issuer mismatch/,
        'a slash-mismatched discovery issuer still throws (the exact compare is untouched)',
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  }
});

/* The ten-param authorize order pinned by every buildAuthUrl vector. */
const AUTH_PARAM_ORDER = [
  'client_id',
  'response_type',
  'redirect_uri',
  'response_mode',
  'scope',
  'state',
  'nonce',
  'code_challenge',
  'code_challenge_method',
  'prompt',
];

test('buildAuthUrl (i): generic discovery WITHOUT authorization_endpoint rejects (D-140-2)', async () => {
  const oidc = createOidc({ ...BASE, ...GENERIC });
  const cfg = oidc.config;
  const realFetch = globalThis.fetch;
  /* Missing authorization_endpoint — issuer+jwks+token present so the
     exact-issuer guard passes and the generic completeness guard is what fires. */
  globalThis.fetch = async u => {
    if (String(u).endsWith('/.well-known/openid-configuration')) {
      return { ok: true, status: 200, json: async () => ({ issuer: cfg.issuer, jwks_uri: `${cfg.issuer}/jwks`, token_endpoint: `${cfg.issuer}/token` }) };
    }
    throw new Error('unexpected fetch');
  };
  try {
    await assert.rejects(() => oidc.buildAuthUrl('https://app/cb', { state: 's', nonce: 'n', challenge: 'c' }), /oidc discovery document incomplete/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('buildAuthUrl (ii): Entra resolves WITHOUT a fetch, ten-param order (COMPAT-01)', async () => {
  const oidc = createOidc(BASE);
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('entra buildAuthUrl must never fetch');
  };
  try {
    const loc = await oidc.buildAuthUrl('https://app/cb', { state: 's', nonce: 'n', challenge: 'c' });
    assert.ok(loc.startsWith('https://login.microsoftonline.com/t-1/oauth2/v2.0/authorize?'), 'entra authorize base derived from issuer (no discovery)');
    assert.deepEqual([...new URL(loc).searchParams.keys()], AUTH_PARAM_ORDER);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('buildAuthUrl (iii): generic derives the base from the discovery authorization_endpoint (vendor path honored, ten params) (FLOW-01)', async () => {
  const oidc = createOidc({ ...BASE, ...GENERIC });
  const cfg = oidc.config;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async u => {
    if (String(u).endsWith('/.well-known/openid-configuration')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          issuer: cfg.issuer,
          jwks_uri: `${cfg.issuer}/jwks`,
          token_endpoint: `${cfg.issuer}/token`,
          authorization_endpoint: 'https://idp.example.com/oauth2/v2.0/authorize',
        }),
      };
    }
    throw new Error('unexpected fetch');
  };
  try {
    const loc = await oidc.buildAuthUrl('https://app/cb', { state: 's', nonce: 'n', challenge: 'c' });
    assert.ok(loc.startsWith('https://idp.example.com/oauth2/v2.0/authorize?'), 'discovered vendor authorize path is the base');
    assert.deepEqual([...new URL(loc).searchParams.keys()], AUTH_PARAM_ORDER);
  } finally {
    globalThis.fetch = realFetch;
  }
});

/* ---- resolveEmailTrust data table (D-140-4/5/7, COMPAT-02) ----
   The Entra set reproduces the expressions extracted from server.js
   character-for-character; the generic set proves tid/acct/idp are IGNORED
   and that verifiedEmail is the literal `email_verified === true` (FLOW-03). */
const ENTRA_TRUST = { idp: 'entra', issuer: 'https://login.microsoftonline.com/t-1/v2.0', tenantId: 't-1' };
const GENERIC_TRUST = { idp: 'generic', issuer: 'https://idp.example/realms/x', tenantId: null };
const TRUST_ROWS = [
  [
    'entra pinned + email_verified:true → verified',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1', email_verified: true } },
    { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: true },
  ],
  [
    'entra pinned + omitted, trust OFF → not verified',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1' } },
    { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: false },
  ],
  [
    'entra pinned + omitted, trust ON → verified',
    { ...ENTRA_TRUST, trustTenantEmail: true, claims: { tid: 't-1' } },
    { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: true },
  ],
  [
    'entra idp claim ≠ issuer → guest, cannot link',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1', idp: 'live.com', email_verified: true } },
    { isPinnedTenant: true, guestShape: true, canLink: false, verifiedEmail: true },
  ],
  [
    'entra idp claim === "" → not guest',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1', idp: '' } },
    { isPinnedTenant: true, guestShape: false, canLink: true, verifiedEmail: false },
  ],
  [
    'entra acct === "1" (string) → guest',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1', acct: '1' } },
    { isPinnedTenant: true, guestShape: true, canLink: false, verifiedEmail: false },
  ],
  [
    'entra acct === 1 (number) → guest via String()',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 't-1', acct: 1 } },
    { isPinnedTenant: true, guestShape: true, canLink: false, verifiedEmail: false },
  ],
  [
    'entra foreign tid → not pinned',
    { ...ENTRA_TRUST, trustTenantEmail: false, claims: { tid: 'other' } },
    { isPinnedTenant: false, guestShape: false, canLink: false, verifiedEmail: false },
  ],
  [
    'entra pinned guest + trust ON → still NOT verified',
    { ...ENTRA_TRUST, trustTenantEmail: true, claims: { tid: 't-1', acct: '1' } },
    { isPinnedTenant: true, guestShape: true, canLink: false, verifiedEmail: false },
  ],
  [
    'generic email_verified:true → link+verify, tid/acct/idp ignored',
    { ...GENERIC_TRUST, trustTenantEmail: false, claims: { email_verified: true, tid: 'other', acct: '1', idp: 'live.com' } },
    { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: true },
  ],
  [
    'generic omitted → not verified',
    { ...GENERIC_TRUST, trustTenantEmail: false, claims: { tid: 'other', acct: '1', idp: 'live.com' } },
    { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: false },
  ],
  [
    'generic "true" string → not verified (literal ===)',
    { ...GENERIC_TRUST, trustTenantEmail: false, claims: { email_verified: 'true', tid: 'other', acct: '1', idp: 'live.com' } },
    { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: false },
  ],
  [
    'generic 1 number → not verified',
    { ...GENERIC_TRUST, trustTenantEmail: false, claims: { email_verified: 1, tid: 'other', acct: '1', idp: 'live.com' } },
    { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: false },
  ],
  [
    'generic false → not verified',
    { ...GENERIC_TRUST, trustTenantEmail: false, claims: { email_verified: false, tid: 'other', acct: '1', idp: 'live.com' } },
    { isPinnedTenant: false, guestShape: false, canLink: true, verifiedEmail: false },
  ],
];
for (const [label, args, expected] of TRUST_ROWS) {
  test(`resolveEmailTrust: ${label}`, () => {
    assert.deepEqual(resolveEmailTrust(args), expected);
  });
}

test('D-140-6: generic + OIDC_TRUST_TENANT_EMAIL truthy emits the second literal inert-flag line; bare generic and entra do not (RESEARCH P10)', () => {
  const { lines } = sinkLines({ ...GENERIC, OIDC_TRUST_TENANT_EMAIL: 'true' });
  assert.deepEqual(lines, ['oidc: mode=pkce idp=generic', 'oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode']);
  const { lines: bare } = sinkLines(GENERIC);
  assert.deepEqual(bare, ['oidc: mode=pkce idp=generic'], 'bare generic emits only the mode line (T12)');
  const { lines: entra } = sinkLines({ ...BASE, OIDC_TRUST_TENANT_EMAIL: 'true' });
  assert.deepEqual(entra, ['oidc: mode=pkce idp=entra'], 'entra ignores the flag — no second line');
});

/* ---- Legacy parity (D-130-1, OIDC-06) ---- */

test('inline-secret-only config keeps every legacy field plus mode secret (OIDC-06)', () => {
  const oidc = createOidc({
    ...BASE,
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_SCOPES: 'openid profile',
    OIDC_SSO_ONLY: 'true',
  });
  assert.equal(oidc.enabled, true);
  assert.equal(oidc.ssoOnly, true);
  assert.equal(oidc.config.tenantId, 't-1');
  assert.equal(oidc.config.clientId, 'cid');
  assert.equal(oidc.config.clientSecret, 'sec');
  assert.equal(oidc.config.issuer, 'https://login.microsoftonline.com/t-1/v2.0');
  assert.equal(oidc.config.mode, 'secret');
  assert.equal(oidc.config.mode !== undefined, true, 'mode is always present on the resolved config');
});

/* ---- Trim-then-judge on inline creds (D-130-4) ---- */

test('empty-string inline secret is unset: cert config with OIDC_CLIENT_SECRET="" boots as cert (real fixtures)', () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_SECRET: '', OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.equal(oidc.config.mode, 'cert');
});

test('whitespace-only inline secret is unset: pkce mode, no throw', () => {
  const oidc = createOidc({ ...BASE, OIDC_CLIENT_SECRET: '   ' });
  assert.equal(oidc.config.mode, 'pkce');
});

/* ---- 130 review fixes: WR-01 (presence-first mode selection) + WR-02
   (boot-frozen trustTenantEmail). D-130-5: stale/unreadable CERT/KEY
   material must stay invisible in modes that do not use it. ---- */

test('WR-01: stale unreadable KEY_FILE does NOT boot-refuse a secret-mode config (D-130-5)', () => {
  const oidc = createOidc({
    ...BASE,
    OIDC_CLIENT_SECRET: 'sec',
    OIDC_CLIENT_KEY_FILE: path.join(tmpDir, 'does-not-exist.key'),
  });
  assert.equal(oidc.config.mode, 'secret');
  assert.equal(oidc.config.clientSecret, 'sec');
});

test('WR-01: stale unreadable KEY_FILE alone does NOT boot-refuse a pkce config (D-130-5 — only CERT presence selects cert mode)', () => {
  const oidc = createOidc({
    ...BASE,
    OIDC_CLIENT_CERT_FILE: '',
    OIDC_CLIENT_KEY_FILE: path.join(tmpDir, 'does-not-exist.key'),
  });
  assert.equal(oidc.config.mode, 'pkce');
});

test('WR-01: unreadable CERT_FILE+KEY_FILE in a cert-SELECTED config still throws (presence selected the mode; D-130-7 fires where it matters)', () => {
  assert.throws(
    () =>
      createOidc({
        ...BASE,
        OIDC_CLIENT_CERT_FILE: path.join(tmpDir, 'does-not-exist.pem'),
        OIDC_CLIENT_KEY_FILE: path.join(tmpDir, 'also-missing.key'),
      }),
    /OIDC_CLIENT_CERT_FILE unreadable/,
  );
});

test('WR-01: unreadable CERT_FILE still throws in cert mode (D-130-7 preserved where it matters)', () => {
  assert.throws(
    () =>
      createOidc({
        ...BASE,
        OIDC_CLIENT_CERT_FILE: path.join(tmpDir, 'does-not-exist.pem'),
        OIDC_CLIENT_KEY: 'KEY-PEM',
      }),
    /OIDC_CLIENT_CERT_FILE unreadable/,
  );
});

test('WR-01: inline+FILE ambiguity still throws even for credentials the mode will not load (D-130-6)', () => {
  const keyPath = credFile('key.txt', 'KEY-PEM\n');
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_SECRET: 'sec', OIDC_CLIENT_KEY: 'KEY-PEM', OIDC_CLIENT_KEY_FILE: keyPath }),
    /OIDC_CLIENT_KEY and OIDC_CLIENT_KEY_FILE/,
  );
});

test('WR-02: trustTenantEmail is boot-frozen in config, default false', () => {
  const oidc = createOidc(BASE);
  assert.equal(oidc.config.trustTenantEmail, false);
});

test('WR-02: trustTenantEmail=true boots frozen into config (flag() semantics, one parser)', () => {
  for (const v of ['true', '1', 'yes', 'on']) {
    const oidc = createOidc({ ...BASE, OIDC_TRUST_TENANT_EMAIL: v });
    assert.equal(oidc.config.trustTenantEmail, true, `value ${v}`);
  }
  for (const v of ['false', '0', 'no', 'off', 'garbage', '']) {
    const oidc = createOidc({ ...BASE, OIDC_TRUST_TENANT_EMAIL: v });
    assert.equal(oidc.config.trustTenantEmail, false, `value ${v}`);
  }
});
