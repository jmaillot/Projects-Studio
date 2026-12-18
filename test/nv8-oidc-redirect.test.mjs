/* Phase 193 (NV8): the OIDC authorize redirect_uri and the token-POST redirect_uri
   are both built from appBase(req) — `APP_URL || publicBase(req)`. Without APP_URL
   that base is the request Host / x-forwarded-host, so a forged header could point
   the callback at an attacker's domain (RFC 6749 §3.1.2.3 compares redirect_uri by
   exact string comparison). RED-FIRST suite: the boot-gate test below is committed
   and observed FAILING on the unfixed tree BEFORE server.js gains the fail-closed
   gate (mirroring the WR-04 SMTP_HOST gate), then GREEN after the fix. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT, startServer } from './helpers/server.mjs';

/* Entra tenant mode: buildAuthUrl constructs the authorize URL locally (no discovery
   fetch), so both tests stay offline. */
const OIDC_BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

test('NV8 boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables', async () => {
  /* The harness strips undefined keys, so APP_URL is truly unset. Captured (not
     assert.rejects) so a server that BOOTS — the RED state — is stopped in the
     finally instead of leaking live pipes that would hang the test process after
     the assertion fails. */
  let booted;
  let bootError = null;
  try {
    booted = await startServer({ env: { ...OIDC_BASE, APP_URL: undefined } });
  } catch (err) {
    bootError = err;
  } finally {
    await booted?.stop();
  }
  assert.ok(bootError, 'an OIDC-enabled boot without APP_URL must abort before listening');
  assert.match(bootError.message, /did not start|APP_URL/, 'the boot refusal names APP_URL');
  /* The harness only reports the summary error message; spawn the real boot once to
     capture the operator's stderr and the exit code directly. */
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'projects-oidc-gate-'));
  try {
    const result = spawnSync(process.execPath, ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '47193', DATA_DIR: dir, ...OIDC_BASE, APP_URL: '' },
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(result.status, 1, 'the process exits 1 before opening the listener');
    assert.match(result.stderr, /OIDC_ENABLED/, 'the message names OIDC_ENABLED');
    assert.match(result.stderr, /APP_URL/, 'the message names APP_URL');
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
});

test('NV8 positive control: APP_URL pins redirect_uri and ignores a forged x-forwarded-host', async () => {
  /* TRUST_PROXY=true so publicBase WOULD honour x-forwarded-host; APP_URL must still
     win (appBase = APP_URL || publicBase). Plain fetch sends no Origin header, so
     sameOrigin takes its absent-Origin pass (non-browser clients — CSRF needs a
     browser). For a forged Host (not x-forwarded-host) leg, node:http is the
     reliable client — Host is a forbidden header in fetch. */
  const server = await startServer({ env: { ...OIDC_BASE, APP_URL: 'https://app.test', TRUST_PROXY: 'true' } });
  try {
    const res = await fetch(`${server.base}/api/auth/oidc/start`, {
      redirect: 'manual',
      headers: { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' },
    });
    assert.equal(res.status, 302, 'the start route 302s to the authorize URL');
    const location = res.headers.get('location');
    const redirectUri = new URL(location).searchParams.get('redirect_uri');
    assert.equal(redirectUri, 'https://app.test/api/auth/oidc/callback', 'APP_URL pins the redirect_uri');
    assert.ok(!location.includes('evil.example'), 'the forged host never reaches the authorize URL');
  } finally {
    await server.stop();
  }
});

test('NV8 gate placement and variable naming: OIDC gate sits after the WR-04 MAILER gate and before server.listen', () => {
  /* server.js cannot be imported by a test (it boots on load) — house static-
     extraction pattern (cf. test/notif-email-link.test.mjs). The listener is
     anchored as `server.listen(PORT` because a comment higher in the file also
     mentions "server.listen()". */
  const source = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const mailerIdx = source.indexOf('if (MAILER.enabled && !APP_URL)');
  const oidcIdx = source.indexOf('if (OIDC.enabled && !APP_URL)');
  const listenIdx = source.indexOf('server.listen(PORT');
  assert.ok(mailerIdx !== -1, 'the WR-04 MAILER boot gate moved');
  assert.ok(oidcIdx !== -1, 'the NV8 OIDC boot gate is missing');
  assert.ok(listenIdx !== -1, 'server.listen moved');
  assert.ok(oidcIdx > mailerIdx, 'the OIDC gate must sit AFTER the WR-04 MAILER gate');
  assert.ok(mailerIdx < listenIdx, 'the WR-04 gate stays before server.listen');
  assert.ok(oidcIdx < listenIdx, 'the OIDC gate must fire BEFORE server.listen opens the port');
  /* The gate block, from its `if` through the following process.exit(1), must
     name both variables so the operator's stderr stays grep-able. */
  const exitIdx = source.indexOf('process.exit(1)', oidcIdx);
  assert.ok(exitIdx !== -1, 'the OIDC gate lost its fail-closed exit');
  const gate = source.slice(oidcIdx, exitIdx + 'process.exit(1)'.length);
  assert.match(gate, /process\.exit\(1\)/, 'the gate block keeps its process.exit(1)');
  assert.match(gate, /OIDC_ENABLED/, 'the refusal names OIDC_ENABLED');
  assert.match(gate, /APP_URL/, 'the refusal names APP_URL');
});

test('NV8 gate does not fire when OIDC is disabled or incomplete', async () => {
  /* Disabled flag and incomplete config (tenant but no client id →
     OIDC.enabled false) must both boot with APP_URL unset — the gate is
     keyed on OIDC.enabled, never on OIDC_ENABLED alone. */
  const disabled = await startServer({ env: { APP_URL: undefined } });
  const incomplete = await startServer({ env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', APP_URL: undefined } });
  try {
    for (const srv of [disabled, incomplete]) {
      const res = await fetch(`${srv.base}/api/config`);
      assert.equal(res.status, 200, 'the boot is not refused');
      const body = await res.json();
      assert.equal(body.oidcEnabled, false, 'OIDC stays disabled');
    }
  } finally {
    await disabled.stop();
    await incomplete.stop();
  }
});
