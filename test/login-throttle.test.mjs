/* Login throttle two-stage regression suite (phase 187 plan 01, MED-05 / D-01):
   real server, real SQLite, no mocks. Stage 1 is an IP-keyed budget checked
   before any DB lookup or scrypt work (caps attacker-controlled email
   cardinality); stage 2 is keyed on the resolved user.id and checked BEFORE
   verifyPassword (a locked account spends no scrypt). D-02 (DUMMY_HASH
   constant work for unknown emails) is kept; D-68 (the 2FA-challenge branch
   clears neither counter) is pinned by test.
   TRUST_PROXY=true is set per server so X-Forwarded-For simulates distinct
   client IPs deterministically (clientIp only honors XFF behind TRUST_PROXY).
   A single-value X-Forwarded-For resolves to that value under hop-aware
   clientIp (phase 192) with the default hop count of 1 (TRUST_PROXY_HOPS
   defaults to 1), so this harness is unchanged.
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

async function boot(name, extraEnv = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `projects-login-throttle-${name}-`));
  const srv = await startServer({
    dataDir: dir,
    env: { MASTER_KEY: 'login-throttle-suite-key', TRUST_PROXY: 'true', ...extraEnv },
  });
  return srv;
}

/* Shift the throttle machinery's clock via the D-132-10 test-token-gated
   internal clock route (same discipline as the OIDC_FLOWS TTL clock): no
   sleeping, no fake timers. */
async function advanceThrottleClock(base, ms) {
  const res = await fetch(base + '/api/internal/oidc-clock', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-oidc-clock-token': 'throttle-clock-token' },
    body: JSON.stringify({ throttleSkewMs: ms }),
  });
  return res.status;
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
    // Budget is 50 per IP per 15 min (MAJ-03 sizing): the first fifty attempts —
    // every one with a DIFFERENT (unknown) email — are normal 401s.
    for (let i = 1; i <= 50; i++) {
      const r = await raw(srv.base, `flood-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `attempt ${i} under the IP budget is a normal 401`);
    }
    // The 51st attempt, again with a fresh email, must NOT earn a new budget.
    const last = await raw(srv.base, 'flood-51@test.local', WRONG, ip);
    assert.ok(throttled(last), '51st varied-email attempt from the same IP is 429 tooManyAttempts');
  } finally {
    await srv.stop();
  }
});

test('F15: malformed login bodies consume the shared IP budget BEFORE the body parse — the 51st answers 429 after draining the body', async () => {
  const srv = await boot('malformed');
  try {
    const ip = '9.9.9.11';
    const malformed = async () => {
      const res = await fetch(srv.base + '/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, connection: 'close' },
        body: '{not-json',
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        /* empty body */
      }
      return { status: res.status, data };
    };
    for (let i = 1; i <= 50; i++) {
      const r = await malformed();
      assert.equal(r.status, 400, `malformed attempt ${i} under the budget is a normal 400: ${JSON.stringify(r.data)}`);
      assert.equal(r.data.code, 'invalidJson');
    }
    const last = await malformed();
    assert.ok(throttled(last), `51st malformed attempt is 429 tooManyAttempts (got ${last.status}: ${JSON.stringify(last.data)})`);
  } finally {
    await srv.stop();
  }
});

test('known and unknown emails drain the SAME IP budget (MED-05a cross-email)', async () => {
  const srv = await boot('mixed');
  try {
    const ip = '9.9.9.10';
    // Ten wrong-password attempts on the real admin account (its full stage-2
    // budget — the 11th admin attempt would trip the account lock instead)…
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, ip);
      assert.equal(r.status, 401, `admin attempt ${i} is a normal 401`);
    }
    // …plus forty on unknown emails — all from the same IP…
    for (let i = 1; i <= 40; i++) {
      const r = await raw(srv.base, `unknown-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `unknown attempt ${i} is a normal 401`);
    }
    // …exhaust ONE shared budget (50, MAJ-03 sizing): the 51st attempt (any
    // email) is throttled.
    const last = await raw(srv.base, 'one-more@test.local', WRONG, ip);
    assert.ok(throttled(last), '51st attempt mixing known and unknown emails is 429');
  } finally {
    await srv.stop();
  }
});

test('account budget keys on user.id, checked before verifyPassword (MED-05 invalid-email-key edge)', async () => {
  const srv = await boot('acct');
  try {
    const from = ip => raw(srv.base, ADMIN.email, WRONG, ip);
    // Ten wrong passwords drain the per-account budget (10 per window — the
    // legacy D-68/D-03 allowance).
    for (let i = 1; i <= 10; i++) {
      const r = await from('8.8.8.1');
      assert.equal(r.status, 401, `wrong attempt ${i} is a normal 401`);
    }
    // 11th attempt from the same IP: throttled (both budgets are exhausted).
    const eleventh = await from('8.8.8.1');
    assert.ok(throttled(eleventh), '11th attempt on the same account is 429 (budget exhausted)');
    // From a FRESH IP — varying IP or email must not mint account budget.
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

/* MAJ-04 (187-04): the success path used to delete `login-ip|<ip>` too, so any
   valid credential reset the shared per-IP scrypt budget. The IP counter is now
   failure-consumed only — success clears ONLY the account key. MIN-04 (wrong
   IP key cleared on completed 2FA when the IP changed) is resolved as a side
   effect: no IP-key delete exists anywhere on a success path anymore. */
test('MAJ-04: a successful login does NOT reset the shared per-IP budget', async () => {
  const srv = await boot('interleave');
  try {
    const ip = '5.5.5.5';
    // Forty-eight failed attempts drain the IP budget to 48 of 50.
    for (let i = 1; i <= 48; i++) {
      const r = await raw(srv.base, `burn-${i}@test.local`, WRONG, ip);
      assert.equal(r.status, 401, `burn attempt ${i} is 401`);
    }
    // A VALID login from the same IP — at HEAD this wiped the IP key. (The
    // success request itself also consumes its own slot: the budget counts
    // requests, it just never gets reset.)
    const ok = await raw(srv.base, ADMIN.email, GOOD, ip);
    assert.equal(ok.status, 200, 'valid credentials still log in');
    // The next failed attempt is the 50th IP-budget slot — still 401…
    assert.equal((await raw(srv.base, 'after-1@test.local', WRONG, ip)).status, 401, '50th IP-budget slot is 401');
    // …and the 51st failed attempt must STILL 429: the success consumed
    // nothing. If the success reset the IP key, this is a plain 401.
    const eleventh = await raw(srv.base, 'after-2@test.local', WRONG, ip);
    assert.ok(throttled(eleventh), '51st failed attempt after an interleaved success is 429 — the IP budget was not reset');
  } finally {
    await srv.stop();
  }
});

/* MAJ-04 re-pin (187-04): success clears ONLY the account key. The IP key
   keeps its count across a success (first segment); the account key really is
   cleared (second segment — from a fresh IP the post-success wrong attempts
   run to a full clean budget of 10 before tripping; had the account key NOT
   been cleared, its prior 2 failures would trip the lock at the 9th). */
test('successful non-2FA login clears ONLY the account key — the IP key stays failure-consumed', async () => {
  const srv = await boot('clear');
  try {
    const ipB = '4.4.4.5';
    for (let i = 1; i <= 3; i++) {
      assert.equal((await raw(srv.base, `pre-${i}@test.local`, WRONG, ipB)).status, 401);
    }
    assert.equal((await raw(srv.base, ADMIN.email, GOOD, ipB)).status, 200, 'success from ipB');
    // IP count continues across the success (3 failures + the success request
    // itself = 4 slots): the next 46 failures are 401s (n=5..50), the 51st
    // request from ipB trips stage 1 at the MAJ-03 cap of 50.
    for (let i = 1; i <= 46; i++) {
      const r = await raw(srv.base, `post-${i}@test.local`, WRONG, ipB);
      assert.equal(r.status, 401, `post-success unknown attempt ${i} is 401 — still inside the failure-consumed IP budget`);
    }
    const tripped = await raw(srv.base, 'post-47@test.local', WRONG, ipB);
    assert.ok(throttled(tripped), '11th request from ipB is 429 — the success did NOT reset the IP budget');
    // Account key IS cleared: 2 failures, a success, then from a FRESH IP ten
    // more failures all answer 401 (a clean post-clear account budget). If the
    // account key were NOT cleared, its prior count of 2 would trip the lock
    // at the 9th attempt from ipA2.
    const ipA = '4.4.4.4';
    assert.equal((await raw(srv.base, ADMIN.email, WRONG, ipA)).status, 401);
    assert.equal((await raw(srv.base, ADMIN.email, WRONG, ipA)).status, 401);
    const ok = await raw(srv.base, ADMIN.email, GOOD, ipA);
    assert.equal(ok.status, 200, 'correct credentials log in');
    const ipA2 = '4.4.4.6';
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, ipA2);
      assert.equal(r.status, 401, `post-success account attempt ${i} is 401 — the account key was cleared`);
    }
    assert.ok(throttled(await raw(srv.base, ADMIN.email, WRONG, ipA2)), '11th account attempt from ipA2 is 429 — clean budget ran out');
  } finally {
    await srv.stop();
  }
});

/* MAJ-01 (187-04): stage 2 was row-guarded (`if (row && tooMany(...))`), so a
   known account locked after 10 failures while an unknown email kept answering
   401 + scrypt forever — a clean email-existence oracle. The fix gives unknown
   emails a hashed stage-2 key (`login-acct|h:<sha256(email)>`) checked the same
   way: both shapes flip to 429 at the same threshold with no scrypt past trip. */
test('MAJ-01: an unknown email locks like a known one — 10 failures trip a stage-2 429 from a fresh IP (no enumeration oracle)', async () => {
  const srv = await boot('oracle');
  try {
    // Ten wrong-password attempts against an UNKNOWN email, a distinct IP per
    // attempt so stage 1 never comes near its budget — only the account-stage
    // counter for this email accumulates.
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, 'ghost@test.local', WRONG, `10.10.0.${i}`);
      assert.equal(r.status, 401, `unknown-email attempt ${i} is a plain 401`);
    }
    // The 11th attempt against the SAME unknown email from a FRESH IP must be
    // 429 — the identical status shape a locked KNOWN account returns. A 401
    // here (plus the scrypt it spends) is the oracle this test pins shut.
    const eleventh = await raw(srv.base, 'ghost@test.local', WRONG, '10.10.9.9');
    assert.ok(throttled(eleventh), '11th probe on the unknown email from a fresh IP is 429, matching a locked known account');
  } finally {
    await srv.stop();
  }
});

/* MAJ-02 (187-04): the stage-2 account lockout must be a SHORT NON-EXTENDABLE
   cooldown — 5 minutes, pinned at trip time — so an unauthenticated flood
   cannot deny password login to a known account indefinitely (bounded blast
   radius; trade-off recorded in D-01). This test also proves the account
   window is distinct from the 15-minute IP window: the lock lifts at ~6 min
   elapsed, well inside a still-live IP window. */
test('MAJ-02: the account lock is a 5-minute non-extendable cooldown, distinct from the 15-min IP window', async () => {
  const srv = await boot('cooldown', { OIDC_TEST_CLOCK_TOKEN: 'throttle-clock-token' });
  try {
    // Ten wrong passwords drain the account budget (10 per window).
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, `6.6.6.${i}`);
      assert.equal(r.status, 401, `wrong attempt ${i} is 401`);
    }
    // The 11th attempt trips the lock (fresh IP so stage 1 has room).
    assert.ok(throttled(await raw(srv.base, ADMIN.email, WRONG, '6.6.6.20')), '11th attempt trips the account lock');
    // Advance ~4.5 min and hammer: every further failure must 429, and none
    // of them may drag the lock's expiry forward.
    assert.equal(await advanceThrottleClock(srv.base, 4.5 * 60 * 1000), 200, 'throttle clock advanced');
    for (let i = 1; i <= 3; i++) {
      assert.ok(throttled(await raw(srv.base, ADMIN.email, WRONG, `6.6.7.${i}`)), `post-trip hammer ${i} is still 429`);
    }
    // Advance past the original trip + 5 min (6 min elapsed total — the skew
    // is ABSOLUTE, so send the cumulative value): the lock
    // has expired — correct credentials log in from a fresh IP. Elapsed 6 min
    // < 15 min proves the account window is NOT the IP window (a 15-min
    // account lock would still deny here — and at HEAD it does).
    assert.equal(await advanceThrottleClock(srv.base, 6 * 60 * 1000), 200, 'throttle clock advanced past trip+5min');
    const ok = await raw(srv.base, ADMIN.email, GOOD, '6.6.8.1');
    assert.equal(ok.status, 200, `lock expired at trip+5min, not last-failure+5min: ${JSON.stringify(ok.data)}`);
  } finally {
    await srv.stop();
  }
});

/* MAJ-03 (187-04): stage 1 caps 10/15min shared by ALL accounts behind one
   egress address, so one account's failures lock every co-tenant on the same
   NAT/shared IP out of password login. The fix sizes stage 1 at 50/15min:
   co-tenant availability survives another account exhausting its 10-attempt
   account budget. */
test('MAJ-03: a co-tenant logs in with correct credentials on the same IP after another account burns 10 failures', async () => {
  const srv = await boot('cotenant');
  try {
    // Second account on the same server (socket-IP signup budget untouched).
    const s = await signup(srv.base, { name: 'Co Tenant', email: 'cotenant@test.local', password: GOOD });
    assert.equal(s.status, 201, 'co-tenant account created');
    // Account A (admin) burns its full 10-attempt account budget from IP X.
    const ip = '3.3.3.3';
    for (let i = 1; i <= 10; i++) {
      const r = await raw(srv.base, ADMIN.email, WRONG, ip);
      assert.equal(r.status, 401, `account A burn ${i} is 401`);
    }
    // Account B — DIFFERENT email, CORRECT credentials, SAME IP — must still
    // log in: 11 total requests sit far under the shared-egress budget. At
    // HEAD (10-request IP cap) stage 1 429s this exact request.
    const cotenant = await raw(srv.base, 'cotenant@test.local', GOOD, ip);
    assert.equal(cotenant.status, 200, `co-tenant login succeeds on the shared IP: ${JSON.stringify(cotenant.data)}`);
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
    // Nine wrong passwords (account count at 9 of 10).
    for (let i = 1; i <= 9; i++) {
      const r = await raw(srv.base, 'tfa-d68@test.local', WRONG, ip);
      assert.equal(r.status, 401, `wrong attempt ${i} is 401`);
    }
    // Forty-one unknown-email attempts top the IP budget up to exactly 50
    // (MAJ-03 cap) — they never touch the 2FA account's counter (hashed keys,
    // one per address).
    for (let i = 1; i <= 41; i++) {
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
    // IP key intact too: 50 attempts accumulated on 7.7.7.7 before the
    // challenge (9 wrong + 41 top-ups) and none were wiped, so ANY email from
    // that IP now throttles at the MAJ-03 cap of 50.
    const ipCheck = await raw(srv.base, 'someone-else@test.local', WRONG, ip);
    assert.ok(throttled(ipCheck), 'IP budget also untouched by the challenge branch (50 prior → 51st → 429)');
  } finally {
    await srv.stop();
  }
});
