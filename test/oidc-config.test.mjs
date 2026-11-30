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
import { createOidc } from '../oidc.js';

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
  const expected = crypto
    .createHash('sha256')
    .update(new crypto.X509Certificate(TEST_CERT).raw)
    .digest('base64url');
  assert.equal(cfg.x5tS256, expected, 'x5t#S256 = base64url(SHA-256(DER)) computed at boot (D-131-5)');
});

test('the disabled/inert object keeps null cert fields (D-131-19)', () => {
  const oidc = createOidc({ ...BASE, OIDC_ENABLED: 'false', OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY });
  assert.equal(oidc.config, null);
});

test('inline cert + key (fixtures) boots to mode=cert with the same x5tS256 as the _FILE form', () => {
  const cfg = createOidc({ ...BASE, OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: TEST_KEY }).config;
  const expected = crypto
    .createHash('sha256')
    .update(new crypto.X509Certificate(TEST_CERT).raw)
    .digest('base64url');
  assert.equal(cfg.x5tS256, expected);
});

/* ---- Mode log line (D-130-9, OIDC-07) ---- */

test('an enabled config emits exactly one `oidc: mode=<derived>` line through the injected sink', () => {
  const { lines } = sinkLines({ OIDC_CLIENT_SECRET: 'sec' });
  assert.deepEqual(lines, ['oidc: mode=secret']);
});

test('the pkce config emits exactly `oidc: mode=pkce`', () => {
  const { lines } = sinkLines({});
  assert.deepEqual(lines, ['oidc: mode=pkce']);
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
    assert.match(line, /^oidc: mode=(pkce|secret|cert)$/, `fixed-format line only, got: ${line}`);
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
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_CERT: 'CERT-PEM' }),
    /OIDC_CLIENT_CERT.*OIDC_CLIENT_KEY/s,
  );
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
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_CERT: 'CERT-PEM', OIDC_CLIENT_CERT_FILE: certPath }),
    /OIDC_CLIENT_CERT and OIDC_CLIENT_CERT_FILE/,
  );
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
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: secretPath }),
    /OIDC_CLIENT_SECRET_FILE/,
  );
});

test('missing/unreadable *_FILE path throws naming the var (D-130-7)', () => {
  const missing = path.join(tmpDir, 'does-not-exist.txt');
  assert.throws(
    () => createOidc({ ...BASE, OIDC_CLIENT_SECRET_FILE: missing }),
    /OIDC_CLIENT_SECRET_FILE/,
  );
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
    () => createOidc({
      ...BASE,
      OIDC_CLIENT_CERT_FILE: path.join(tmpDir, 'does-not-exist.pem'),
      OIDC_CLIENT_KEY_FILE: path.join(tmpDir, 'also-missing.key'),
    }),
    /OIDC_CLIENT_CERT_FILE unreadable/,
  );
});

test('WR-01: unreadable CERT_FILE still throws in cert mode (D-130-7 preserved where it matters)', () => {
  assert.throws(
    () => createOidc({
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
