/* Login throttle two-stage regression suite (phase 187 plan 01, MED-05 / D-01):
   real server, real SQLite, no mocks. Stage 1 is an IP-keyed budget checked
   before any DB lookup or scrypt work (caps attacker-controlled email
   cardinality); stage 2 is keyed on the resolved user.id and checked BEFORE
   verifyPassword (a locked account spends no scrypt). D-02 (DUMMY_HASH
   constant work for unknown emails) is kept; D-68 (the 2FA-challenge branch
   clears neither counter) is pinned by test.
   TRUST_PROXY=true is set per server so X-Forwarded-For simulates distinct
   client IPs deterministically (clientIp only honors XFF behind TRUST_PROXY).
   Each test boots its own server process: the throttle map is in-memory, so
   isolation requires a fresh process per budget scenario. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { totpAt } from '../totp.js';
import { ADMIN, signup, startServer } from './helpers/server.mjs';

const GOOD = ADMIN.password; // owner-password-1 (created by ensureAdmin at boot)
const WRONG = 'definitely-not-the-password';

async function boot(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `projects-login-throttle-${name}-`));
  const srv = await startServer({
    dataDir: dir,
    env: { MASTER_KEY: 'login-throttle-suite-key', TRUST_PROXY: 'true' },
  });
  return srv;
}

async function raw(base, email, password, ip) {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
      connection: 'close',
    },
    body: JSON.stringify({ email, password }),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  return { status: res.status, data };
}

const throttled = r => r.status === 429 && r.data?.code === 'tooManyAttempts';

test('varied-email flood from one IP exhausts the shared IP budget (MED-05a)', async () => {
  const srv = await boot('flood');
  try {
    const ip = '9.9.9.9';
    // Budget is 10 per IP per 15 min: the first ten attempts — every one with a
    // DIFFERENT (unknown) email — are normal 401s.
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, `flood-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `attempt ${i} under the IP budget is a normal 401`);
    }
    // The 11th attempt, again with a fresh email, must NOT earn a new budget.
    const last = await raw(srv.base, 'flood-11@test.local', WRONG, ip);
    assert.ok(throttled(last), '11th varied-email attempt from the same IP is 429 tooManyAttempts');
  } finally {
    await srv.stop();
  }
});

test('known and unknown emails drain the SAME IP budget (MED-05a cross-email)', async () => {
  const srv = await boot('mixed');
  try {
    const ip = '9.9.9.10';
    // Five wrong-password attempts on the real admin account…
    for (let i = 1; i <= 5; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, ip);
      assert.equal(r.status, 401, `admin attempt ${i} is a normal 401`);
    }
    // …plus five on unknown emails — all from the same IP…
    for (let i = 1; i <= 5; i++) {
      const r = await raw(srv.base, `unknown-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `unknown attempt ${i} is a normal 401`);
    }
    // …exhaust ONE shared budget: the 11th attempt (any email) is throttled.
    const last = await raw(srv.base, 'one-more@test.local', WRONG, ip);
    assert.ok(throttled(last), '11th attempt mixing known and unknown emails is 429');
  } finally {
    await srv.stop();
  }
});

test('account budget keys on user.id, checked before verifyPassword (MED-05 invalid-email-key edge)', async () => {
  const srv = await boot('acct');
  try {
    const from = ip => raw(srv.base, ADMIN.email, WRONG, ip);
    // Five wrong passwords drain the per-account budget (5 per window).
    for (let i = 1; i <= 5; i++) {
      const r = await from('8.8.8.1');
      assert.equal(r.status, 401, `wrong attempt ${i} is a normal 401`);
    }
    // Sixth attempt: IP budget still has room (6 <= 10) but the ACCOUNT budget
    // is exhausted → 429 before any scrypt work.
    const sixth = await from('8.8.8.1');
    assert.ok(throttled(sixth), '6th attempt on the same account is 429 (account budget)');
    // Even from a FRESH IP — varying IP or email must not mint account budget.
    // Correct credentials prove the lock is account-bound: the response is a
    // throttle rejection, never a successful login path.
    const freshIp = await raw(srv.base, ADMIN.email, GOOD, '8.8.8.2');
    assert.ok(throttled(freshIp), 'exhausted account stays locked from a fresh IP');
    const freshEmailCase = await raw(srv.base, ADMIN.email.toUpperCase(), GOOD, '8.8.8.3');
    assert.ok(throttled(freshEmailCase), 'case-variant email resolves to the same account key → 429');
  } finally {
    await srv.stop();
  }
});

test('successful non-2FA login clears BOTH the IP key and the account key', async () => {
  const srv = await boot('clear');
  try {
    const ipA = '4.4.4.4';
    // Two failures, then a success — success must wipe both counters.
    assert.equal((await raw(srv.base, ADMIN.email, WRONG, ipA)).status, 401);
    assert.equal((await raw(srv.base, ADMIN.email, WRONG, ipA)).status, 401);
    const ok = await raw(srv.base, ADMIN.email, GOOD, ipA);
    assert.equal(ok.status, 200, 'correct credentials log in');
    // Account budget fresh: five more failures still answer 401 (not 429).
    // Without the clear, these attempts would accumulate on the old count and
    // the 4th would trip the 5-per-window account budget.
    for (let i = 1; i <= 5; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, ipA);
      assert.equal(r.status, 401, `post-success attempt ${i} is 401 — account key was cleared`);
    }
    // IP budget fresh on another IP: 3 unknown failures, a success (which would
    // have been at IP count 4), then 7 more unknown failures — all 401. Without
    // the IP-key clear the 7th unknown would hit the 10-per-window budget.
    const ipB = '4.4.4.5';
    for (let i = 1; i <= 3; i++) {
      assert.equal((await raw(srv.base, `pre-${i}@test.local`, WRONG, ipB)).status, 401);
    }
    assert.equal((await raw(srv.base, ADMIN.email, GOOD, ipB)).status, 200, 'second success from ipB');
    for (let i = 1; i <= 7; i++) {
      const r = await raw(srv.base, `post-${i}@test.local`, WRONG, ipB);
      assert.equal(r.status, 401, `post-success unknown attempt ${i} is 401 — IP key was cleared`);
    }
  } finally {
    await srv.stop();
  }
});

test('2FA-challenge branch clears NEITHER counter (D-68 one-budget discipline)', async () => {
  const srv = await boot('d68');
  try {
    // Enroll + enable 2FA on a fresh account (signup IP budget: one account only).
    const s = await signup(srv.base, { name: 'Tfa User', email: 'tfa-d68@test.local', password: GOOD });
    assert.equal(s.status, 201, '2FA account created');
    const { secret } = (await s.client.post('/api/auth/tfa/enroll', { currentPassword: GOOD })).data;
    const enabled = await s.client.post('/api/auth/tfa/enable', { code: totpAt(secret, Date.now() / 1000) });
    assert.equal(enabled.status, 200, '2FA enabled');

    const ip = '7.7.7.7';
    // Four wrong passwords (account count at 4 of 5; IP count 4 of 10).
    for (let i = 1; i <= 4; i++) {
      const r = await raw(srv.base, 'tfa-d68@test.local', WRONG, ip);
      assert.equal(r.status, 401, `wrong attempt ${i} is 401`);
    }
    // Top the IP budget up to 10 with unknown-email attempts (they never touch
    // the account counter) so the IP key is at its limit for the final check.
    for (let i = 1; i <= 6; i++) {
      const r = await raw(srv.base, `topup-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `IP top-up attempt ${i} is 401`);
    }
    // Correct password → 200 pending2fa challenge (fresh IP so stage 1 has
    // room; stage 2 lands exactly on the account budget's last slot). D-68:
    // this branch touches neither counter — the password→code steps share ONE
    // budget.
    const challenge = await raw(srv.base, 'tfa-d68@test.local', GOOD, '7.7.7.8');
    assert.equal(challenge.status, 200, 'correct password issues the 2FA challenge');
    assert.equal(challenge.data?.pending2fa, true, 'challenge (not a session) is issued');
    // Next password attempt is throttled: the account budget hit its limit at
    // the challenge — the challenge cleared nothing.
    const next = await raw(srv.base, 'tfa-d68@test.local', GOOD, '7.7.7.9');
    assert.ok(throttled(next), 'post-challenge password attempt is 429 — challenge cleared nothing');
    // IP key intact too: 10 attempts accumulated on 7.7.7.7 before the
    // challenge and none were wiped, so ANY email from that IP now throttles.
    const ipCheck = await raw(srv.base, 'someone-else@test.local', WRONG, ip);
    assert.ok(throttled(ipCheck), 'IP budget also untouched by the challenge branch (10 prior → 11th → 429)');
  } finally {
    await srv.stop();
  }
});
