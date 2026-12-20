/* Phase 192 (NV5) — proxy client-identity regression suite, RED-FIRST:
   this file is written and committed BEFORE the server.js fix, and the named
   signup-rotation test must FAIL on the unfixed tree (the 6th request is a 400
   validation rejection instead of the 429 throttle) — that observed red run is
   the evidence the fix commit answers. Under TRUST_PROXY, every supported
   proxy APPENDS to X-Forwarded-For, so the left-most element is
   client-supplied and rotating it must never mint fresh address-keyed
   throttle budgets. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, signup, startServer, withDb } from './helpers/server.mjs';
import { totpAt } from '../totp.js';

/* One direct child per invalid token (verbatim from test/creation-gate.test.mjs):
   exit code + captured output are the observable — a boot-refusing server never
   serves /api/config, so a test must NOT await a health endpoint that never
   comes up. Only for tokens that cause the server to EXIT: a valid/empty token
   would hang until the SIGKILL backstop. */
function bootAttempt(extraEnv) {
  return new Promise(resolve => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-bootrefuse-'));
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(import.meta.dirname, '..'),
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        SEED_DATA: 'false',
        ALLOW_SIGNUP: 'true',
        ADMIN_EMAIL: ADMIN.email,
        ADMIN_PASSWORD: ADMIN.password,
        ADMIN_NAME: ADMIN.name,
        WORKSPACE_NAME: 'Acme',
        WORKSPACE_SLUG: 'acme',
        PORT: '0',
        DATA_DIR: dir,
        DB_PATH: path.join(dir, 'projects.db'),
        ...extraEnv,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', chunk => (output += chunk));
    child.stderr.on('data', chunk => (output += chunk));
    const backstop = setTimeout(() => {
      if (child.exitCode === null) child.kill('SIGKILL');
    }, 10_000);
    backstop.unref();
    child.on('exit', () => {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        /* best-effort cleanup */
      }
      resolve({ code: child.exitCode, output });
    });
  });
}

/* Six signup attempts against one server, headers built per attempt — the
   returned array carries { status, data } for assertion. One burst per server:
   the throttle map is in-memory, so isolation requires a fresh process. */
async function signupBurst(base, headerFor) {
  const attempts = [];
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': headerFor(attempt),
      },
      body: JSON.stringify({ name: 'X', email: 'not-an-email', password: 'short' }),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* empty body */
    }
    attempts.push({ status: res.status, data });
  }
  return attempts;
}

function assertValidationThenThrottle(attempts) {
  for (let i = 0; i < 5; i++) {
    assert.equal(attempts[i].status, 400, `attempt ${i + 1} must be a validation rejection, not throttled`);
  }
  assert.equal(attempts[5].status, 429, 'the 6th request from the same resolved identity must be throttled');
  assert.equal(attempts[5].data.code, 'tooManyAttempts');
}

test('NV5: rotating the left-most X-Forwarded-For hop cannot evade the signup throttle under TRUST_PROXY', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true' } });
  try {
    const attempts = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      const res = await fetch(`${server.base}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `10.9.0.${attempt}, 10.7.0.1`,
        },
        body: JSON.stringify({ name: 'X', email: 'not-an-email', password: 'short' }),
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        /* empty body */
      }
      attempts.push({ status: res.status, data });
    }
    for (let i = 0; i < 5; i++) {
      assert.equal(attempts[i].status, 400, `attempt ${i + 1} must be a validation rejection, not throttled`);
    }
    assert.equal(attempts[5].status, 429, 'the 6th request from the same trusted hop must be throttled');
    assert.equal(attempts[5].data.code, 'tooManyAttempts');
  } finally {
    await server.stop();
  }
});

test('NV5: TRUST_PROXY_HOPS=2 selects the second element from the right and short/invalid chains fall back to the socket peer', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_HOPS: '2' } });
  try {
    /* (a) three-element chain: idx = 3 - 2 = 1 → the constant middle element
       198.51.100.7 is the resolved identity, so the rotating left value cannot
       mint fresh budgets — the 6th attempt trips the throttle. */
    const constantMiddle = await signupBurst(server.base, attempt => `10.9.0.${attempt}, 198.51.100.7, 10.0.0.1`);
    assertValidationThenThrottle(constantMiddle);
    /* (b) chain SHORTER than the hop count: a single element with hops=2 has
       idx = 1 - 2 = -1 → socket-peer fallback. The socket key is distinct from
       198.51.100.7, so this phase has a fresh budget — and it must still trip
       on the 6th attempt (the rotating left value is never selected). */
    const shortChain = await signupBurst(server.base, attempt => `10.8.0.${attempt}`);
    assertValidationThenThrottle(shortChain);
    /* (c) EXACT-length chain (two elements for hops=2): idx = 2 - 2 = 0 selects
       the LEFT (client-supplied) element — this is operator misconfiguration
       (hops must equal the number of proxies that APPEND X-Forwarded-For), so
       the rotating left value keeps producing fresh budgets: all six attempts
       are validation rejections and none is throttled. */
    const exactLength = await signupBurst(server.base, attempt => `10.9.0.${attempt}, 198.51.100.8`);
    for (let i = 0; i < 6; i++) {
      assert.equal(exactLength[i].status, 400, `exact-length attempt ${i + 1} must be a validation rejection`);
    }
    assert.ok(
      exactLength.every(a => a.status !== 429),
      'no exact-length attempt is throttled — the misconfigured hop count selects the client-supplied element',
    );
  } finally {
    await server.stop();
  }
});

test('NV5: an invalid selected X-Forwarded-For candidate falls back to the socket peer', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true' } });
  try {
    /* Default hops=1 selects the RIGHT-most element — `not-an-ip`, rejected by
       net.isIP → socket-peer fallback, so the rotating left element is never
       consulted and the resolved identity stays the constant socket peer. */
    const attempts = await signupBurst(server.base, attempt => `10.9.0.${attempt}, not-an-ip`);
    assertValidationThenThrottle(attempts);
  } finally {
    await server.stop();
  }
});

for (const token of ['0', '-1', 'abc', '1.5', '11', '1e1', '+2']) {
  test(`NV5: invalid TRUST_PROXY_HOPS token ${JSON.stringify(token)} boot-refuses with exit 1 naming the variable and the 1 to 10 range`, async () => {
    const { code, output } = await bootAttempt({ TRUST_PROXY_HOPS: token });
    assert.equal(code, 1, `must exit 1, got ${code}`);
    assert.match(output, /TRUST_PROXY_HOPS/, 'the error names the variable');
    assert.match(output, /1 to 10/, 'the error states the accepted range');
  });
}

test('NV5: TRUST_PROXY_HOPS boundary tokens 1 and 10 boot healthy', async () => {
  for (const token of ['1', '10']) {
    const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_HOPS: token } });
    try {
      assert.ok(server.port > 0, `TRUST_PROXY_HOPS=${token} boots and serves`);
    } finally {
      await server.stop();
    }
  }
});

test('NV5: empty and whitespace TRUST_PROXY_HOPS tokens boot and behave as hop 1', async () => {
  for (const token of ['', ' ']) {
    const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_HOPS: token } });
    try {
      const attempts = await signupBurst(server.base, attempt => `10.9.0.${attempt}, 10.7.0.1`);
      assertValidationThenThrottle(attempts);
    } finally {
      await server.stop();
    }
  }
});

test('NV5: server source keeps hop-aware selection, socket fallback, and first-value host discipline', () => {
  const rawSource = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'server.js'), 'utf8');
  /* Strip comments before pinning so a string left in a comment (or a commented-out
     call) cannot satisfy the assertion — only executable source counts. */
  const source = rawSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(source.includes('parts.length - TRUST_PROXY_HOPS'), 'hop-aware selection indexes from the right');
  assert.ok(source.includes('net.isIP(candidate)'), 'the selected candidate is validated with net.isIP');

  /* String/comment-aware balanced-brace body extraction: quotes and template
     literals are skipped so a brace inside an error message or regex cannot
     truncate the slice (which would let a negative assertion pass vacuously). */
  const bodyOf = name => {
    const start = source.indexOf(`function ${name}`);
    assert.ok(start !== -1, `function ${name} exists in server.js`);
    const open = source.indexOf('{', start);
    let depth = 0;
    let end = -1;
    let quote = null;
    for (let i = open; i < source.length; i++) {
      const ch = source[i];
      if (quote) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    assert.ok(end !== -1, `function ${name} body extracted`);
    return source.slice(start, end + 1);
  };

  const clientIpBody = bodyOf('clientIp');
  assert.ok(!clientIpBody.includes('firstForwardedValue'), 'clientIp must not route XFF through the first-value helper');
  const firstBody = bodyOf('firstForwardedValue');
  assert.ok(firstBody.includes("String(raw).split(',')[0].trim()"), 'firstForwardedValue keeps the HARD-05 first-value return');

  const refuseIdx = source.indexOf('TRUST_PROXY_HOPS === null');
  assert.ok(refuseIdx !== -1, 'the boot-refuse sentinel check exists');
  const refuseBlock = source.slice(refuseIdx, refuseIdx + 300);
  assert.match(refuseBlock, /TRUST_PROXY_HOPS/, 'the boot-refuse error names the variable');
  assert.match(refuseBlock, /1 to 10/, 'the boot-refuse error states the accepted range');
});

/* Raw POST helper: per-request x-forwarded-for and cookie headers, exactly as
   the two 2FA rotation tests below need (the helpers' client pins one session
   but not per-request spoofed headers). */
async function post(base, pathname, body, { cookie, xff } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (xff) headers['x-forwarded-for'] = xff;
  const res = await fetch(`${base}${pathname}`, { method: 'POST', headers, body: JSON.stringify(body) });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  return { status: res.status, data, cookies: res.headers.getSetCookie?.() || [] };
}

const challengeCookieOf = cookies => cookies.find(c => c.startsWith('projects_tfa_challenge='))?.split(';')[0] || null;

test('NV5: rotating X-Forwarded-For cannot evade the 2FA enable account budget', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true' } });
  try {
    const s = await signup(server.base, { name: 'xffenable', email: 'xffenable@test.local', password: 'correct-horse-9' });
    assert.equal(s.status, 201, 'signup succeeded');
    const cookie = s.client.cookie();
    const enroll = await post(
      server.base,
      '/api/auth/tfa/enroll',
      { currentPassword: 'correct-horse-9' },
      {
        cookie,
        xff: '10.10.0.1',
      },
    );
    assert.equal(enroll.status, 200, 'enroll returned a pending secret');
    assert.ok(enroll.data.secret, 'enroll returned data.secret');

    const attempts = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      attempts.push(
        await post(
          server.base,
          '/api/auth/tfa/enable',
          { code: '000000' },
          {
            cookie,
            xff: `10.10.0.${attempt}`,
          },
        ),
      );
    }
    for (let i = 0; i < 5; i++) {
      assert.equal(attempts[i].status, 400, `enable attempt ${i + 1} must be a code rejection, not throttled`);
      assert.equal(attempts[i].data.code, 'codeRejected');
    }
    assert.equal(attempts[5].status, 429, 'the 6th enable attempt must hit the per-account companion budget');
    assert.equal(attempts[5].data.code, 'tooManyAttempts');
  } finally {
    await server.stop();
  }
});

test('NV5: rotating X-Forwarded-For cannot evade the 2FA login account budget', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', MASTER_KEY: 'proxy-identity-suite-key' } });
  try {
    const EMAIL = 'xfflogin@test.local';
    const PASSWORD = 'correct-horse-9';
    const s = await signup(server.base, { name: 'xfflogin', email: EMAIL, password: PASSWORD });
    assert.equal(s.status, 201, 'signup succeeded');
    const cookie = s.client.cookie();
    const enroll = await post(server.base, '/api/auth/tfa/enroll', { currentPassword: PASSWORD }, { cookie });
    assert.equal(enroll.status, 200, 'enroll returned a pending secret');
    const enabled = await post(server.base, '/api/auth/tfa/enable', { code: totpAt(enroll.data.secret, Date.now() / 1000) }, { cookie });
    assert.equal(enabled.status, 200, '2FA enabled');

    /* Challenge 1: attempts 1-4 (the 4th wrong code kills the challenge). */
    const login1 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.11.0.1' });
    assert.equal(login1.status, 200, 'password login yielded a pending 2FA challenge');
    assert.equal(login1.data.pending2fa, true);
    const challenge1 = challengeCookieOf(login1.cookies);
    assert.ok(challenge1, 'challenge 1 cookie captured');
    const ch1 = [];
    for (let attempt = 1; attempt <= 4; attempt++) {
      ch1.push(
        await post(
          server.base,
          '/api/auth/tfa/login',
          { code: '000000' },
          {
            cookie: challenge1,
            xff: `10.11.0.${attempt}`,
          },
        ),
      );
    }
    for (let i = 0; i < 3; i++) {
      assert.equal(ch1[i].status, 400, `login attempt ${i + 1} must be an invalid-code rejection`);
      assert.equal(ch1[i].data.code, 'invalidTfaCode');
    }
    assert.equal(ch1[3].status, 401, 'the 4th wrong code kills challenge 1');
    assert.equal(ch1[3].data.code, 'challengeExpired');

    /* Challenge 2: a fresh password login — the shared per-account counter carries. */
    const login2 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.11.0.5' });
    assert.equal(login2.status, 200, 'second password login yielded a fresh challenge');
    assert.equal(login2.data.pending2fa, true);
    const challenge2 = challengeCookieOf(login2.cookies);
    assert.ok(challenge2, 'challenge 2 cookie captured');
    const attempt5 = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge2, xff: '10.11.0.5' });
    assert.equal(attempt5.status, 400, 'login attempt 5 (fresh challenge) is still an invalid-code rejection');
    assert.equal(attempt5.data.code, 'invalidTfaCode');
    const attempt6 = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge2, xff: '10.11.0.6' });
    assert.equal(attempt6.status, 429, 'the 6th submission must hit the shared per-account login budget');
    assert.equal(attempt6.data.code, 'tooManyAttempts');
  } finally {
    await server.stop();
  }
});

test('NV5: server source pins the 2FA account companion keys and the login success-clear', () => {
  const rawSource = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'server.js'), 'utf8');
  /* Strip comments and require call-shaped matches so a mention in a comment
     cannot satisfy the pin and a dead/comment-only key cannot keep it green. */
  const source = rawSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  /* Both enable routes share the per-account companion budget and both clear
     it on a successful enable (WR-03, 192 review). */
  const acctChecks = source.match(/tooMany\(`2fa-verify-acct\|\$\{user\.id\}`, 5, 15 \* 60 \* 1000\)/g) || [];
  assert.equal(acctChecks.length, 2, `both enable routes check 2fa-verify-acct|user.id (found ${acctChecks.length})`);
  const acctClears = source.match(/attempts\.delete\(`2fa-verify-acct\|\$\{user\.id\}`\)/g) || [];
  assert.equal(acctClears.length, 2, `both enable routes clear 2fa-verify-acct|user.id on success (found ${acctClears.length})`);
  assert.match(source, /tooMany\(`2fa-login-acct\|\$\{challenge\.user_id\}`, 5, 15 \* 60 \* 1000\)/, 'the login route checks the 2fa-login-acct budget');
  assert.ok(source.includes('`2fa-login-acct|${outcome.user.id}`'), 'the success-clear array deletes 2fa-login-acct|outcome.user.id');

  /* WR-03 ordering: in both enable routes the budgets are charged only after
     the payload/pending validation (the shape gate precedes the 2fa-verify
     check and the pending refusal). */
  for (const marker of ["pathname === '/api/auth/tfa/enable'", "pathname === '/api/auth/tfa/factors/enable'"]) {
    const routeStart = source.indexOf(marker);
    assert.ok(routeStart !== -1, `route ${marker} exists`);
    const slice = source.slice(routeStart, source.indexOf('if (pathname ===', routeStart + 1));
    const shape = slice.indexOf('/^\\d{6}$/');
    const verify = slice.indexOf('tooMany(`2fa-verify|');
    const acct = slice.indexOf('tooMany(`2fa-verify-acct|');
    assert.ok(shape !== -1 && verify !== -1 && acct !== -1, `${marker}: shape gate and both budget checks present`);
    assert.ok(shape < verify && shape < acct, `${marker}: shape validation precedes both budgets`);
  }
  /* WR-02 ordering: the login route rejects empty/expired before both budgets. */
  const loginStart = source.indexOf("pathname === '/api/auth/tfa/login'");
  const loginSlice = source.slice(loginStart, source.indexOf('if (pathname ===', loginStart + 1));
  const emptyGuard = loginSlice.indexOf('if (!code.trim())');
  const expiryGuard = loginSlice.indexOf('if (challenge.expires_at <= now())');
  const loginBudget = loginSlice.indexOf('tooMany(`2fa-login|');
  assert.ok(emptyGuard !== -1 && expiryGuard !== -1 && loginBudget !== -1, 'login route shape/expiry guards and budget present');
  assert.ok(emptyGuard < loginBudget && expiryGuard < loginBudget, 'empty-code and expiry guards precede the login budgets');
});

/* WR-02 (192 review): empty codes and expired challenges are rejected before
   the budgets are charged — the shared 2fa-login-acct counter is untouched. */
test('WR-02: empty code and expired challenge do not charge the 2FA login budgets', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', MASTER_KEY: 'proxy-identity-suite-key' } });
  try {
    const EMAIL = 'wr02login@test.local';
    const PASSWORD = 'correct-horse-9';
    const s = await signup(server.base, { name: 'wr02login', email: EMAIL, password: PASSWORD });
    assert.equal(s.status, 201, 'signup succeeded');
    const cookie = s.client.cookie();
    const enroll = await post(server.base, '/api/auth/tfa/enroll', { currentPassword: PASSWORD }, { cookie });
    assert.equal(enroll.status, 200, 'enroll returned a pending secret');
    const enabled = await post(server.base, '/api/auth/tfa/enable', { code: totpAt(enroll.data.secret, Date.now() / 1000) }, { cookie });
    assert.equal(enabled.status, 200, '2FA enabled');

    const login1 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.12.0.1' });
    const challenge1 = challengeCookieOf(login1.cookies);
    assert.ok(challenge1, 'challenge 1 cookie captured');
    for (let i = 0; i < 5; i++) {
      const empty = await post(server.base, '/api/auth/tfa/login', { code: '   ' }, { cookie: challenge1, xff: `10.12.1.${i}` });
      assert.equal(empty.status, 400, `empty submission ${i + 1} is rejected`);
      assert.equal(empty.data.code, 'invalidTfaCode');
    }
    // Five empty submissions must not have burned the 2fa-login-acct budget:
    // a real wrong-code submission is only the first charge.
    const wrong = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge1, xff: '10.12.2.1' });
    assert.equal(wrong.status, 400, 'the first real attempt is not throttled after five empty codes');
    assert.equal(wrong.data.code, 'invalidTfaCode');

    // Expired challenge: still-present row whose expires_at is in the past.
    const login2 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.12.0.2' });
    const challenge2 = challengeCookieOf(login2.cookies);
    assert.ok(challenge2, 'challenge 2 cookie captured');
    withDb(server.dbPath, db => db.prepare('update login_challenges set expires_at = ?').run(Date.now() - 60_000));
    const expired = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge2, xff: '10.12.2.2' });
    assert.equal(expired.status, 401, 'the expired challenge is refused');
    assert.equal(expired.data.code, 'challengeExpired');

    // Prove the expired submission did not charge the account budget: the
    // shared counter is at exactly 5 after one wrong submission + three wrong
    // on a fresh challenge + the kill attempt (charge #5). Had the expired
    // submission charged, the kill attempt would already have been 429.
    const login3 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.12.0.3' });
    const challenge3 = challengeCookieOf(login3.cookies);
    assert.ok(challenge3, 'challenge 3 cookie captured');
    for (let i = 0; i < 3; i++) {
      const r = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge3, xff: `10.12.3.${i}` });
      assert.equal(r.status, 400, `wrong attempt ${i + 2} is still a code rejection`);
      assert.equal(r.data.code, 'invalidTfaCode');
    }
    const kill = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge3, xff: '10.12.3.9' });
    assert.equal(kill.status, 401, 'the 5th charge (4th wrong code) still runs and kills challenge 3 — expired did not charge');
    const login4 = await post(server.base, '/api/auth/login', { email: EMAIL, password: PASSWORD }, { xff: '10.12.0.4' });
    const challenge4 = challengeCookieOf(login4.cookies);
    assert.ok(challenge4, 'challenge 4 cookie captured');
    const sixth = await post(server.base, '/api/auth/tfa/login', { code: '000000' }, { cookie: challenge4, xff: '10.12.4.1' });
    assert.equal(sixth.status, 429, 'the 6th charge trips the shared account budget');
    assert.equal(sixth.data.code, 'tooManyAttempts');
  } finally {
    await server.stop();
  }
});

/* WR-03 (192 review): malformed/stale enable submissions do not charge the
   shared account budget, and a successful enable clears it. */
test('WR-03: malformed enable does not burn the account budget and success clears it', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', MASTER_KEY: 'proxy-identity-suite-key' } });
  try {
    const EMAIL = 'wr03enable@test.local';
    const PASSWORD = 'correct-horse-9';
    const s = await signup(server.base, { name: 'wr03enable', email: EMAIL, password: PASSWORD });
    assert.equal(s.status, 201, 'signup succeeded');
    const cookie = s.client.cookie();

    // No pending enrollment yet: five stale requestions must not charge the budget.
    for (let i = 0; i < 5; i++) {
      const stale = await post(server.base, '/api/auth/tfa/enable', { code: '000000' }, { cookie, xff: `10.13.0.${i}` });
      assert.equal(stale.status, 409, 'no pending enrollment is refused');
      assert.equal(stale.data.code, 'noPendingEnrollment');
    }
    const enroll = await post(server.base, '/api/auth/tfa/enroll', { currentPassword: PASSWORD }, { cookie });
    assert.equal(enroll.status, 200, 'enroll returned a pending secret');
    const secret = enroll.data.secret;
    // Five malformed (non 6-digit) codes must not charge the budget either.
    for (let i = 0; i < 5; i++) {
      const malformed = await post(server.base, '/api/auth/tfa/enable', { code: 'abc' }, { cookie, xff: `10.13.1.${i}` });
      assert.equal(malformed.status, 400, 'malformed code is rejected');
      assert.equal(malformed.data.code, 'codeRejected');
    }
    // Four wrong 6-digit codes and a successful enable: the 5th budget charge
    // is admitted, then success clears the shared account counter.
    for (let i = 0; i < 4; i++) {
      const wrong = await post(server.base, '/api/auth/tfa/enable', { code: '000000' }, { cookie, xff: `10.13.2.${i}` });
      assert.equal(wrong.status, 400, `wrong code ${i + 1} is a code rejection`);
      assert.equal(wrong.data.code, 'codeRejected');
    }
    const enabled = await post(server.base, '/api/auth/tfa/enable', { code: totpAt(secret, Date.now() / 1000) }, { cookie, xff: '10.13.3.1' });
    assert.equal(enabled.status, 200, `successful enable: ${JSON.stringify(enabled.data)}`);

    // Stage an additional factor (zero the replay baseline so the step-up code
    // is deterministic), then a wrong code on factors/enable must be the
    // first charge — not the 6th (the success above cleared the shared counter).
    withDb(server.dbPath, db => db.prepare('update totp_factors set last_step = 0 where user_id = (select id from users where email = ?)').run(EMAIL));
    const addEnroll = await post(
      server.base,
      '/api/auth/tfa/factors/enroll',
      { currentPassword: PASSWORD, code: totpAt(secret, Date.now() / 1000 + 30), label: 'Tablet' },
      { cookie, xff: '10.13.3.2' },
    );
    assert.equal(addEnroll.status, 200, `add-factor enroll: ${JSON.stringify(addEnroll.data)}`);
    const wrongAfter = await post(
      server.base,
      '/api/auth/tfa/factors/enable',
      { stagedId: addEnroll.data.stagedId, code: '000000' },
      { cookie, xff: '10.13.3.3' },
    );
    assert.equal(wrongAfter.status, 400, 'the first factors/enable attempt after success is not throttled');
    assert.equal(wrongAfter.data.code, 'codeRejected');
  } finally {
    await server.stop();
  }
});

/* NV2 (run-2 audit docker-compose traefik shared-network spoof): forwarded
   headers are gated on the socket peer via TRUST_PROXY_IPS. Unset/empty =
   loopback only; a non-loopback peer (e.g. co-attached Docker workload) is
   ignored unless explicitly allowlisted. */
test('NV2: default loopback peer is trusted under TRUST_PROXY=true (rotating single XFF is honoured)', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true' } });
  try {
    const attempts = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      const res = await fetch(`${server.base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.9.0.${attempt}` },
        body: JSON.stringify({ name: 'X', email: 'not-an-email', password: 'short' }),
      });
      attempts.push({ status: res.status });
    }
    assert.ok(
      attempts.every(a => a.status === 400),
      'loopback is on the default trusted-peer allowlist — each distinct forwarded IP gets its own budget (no 429 in 6 attempts)',
    );
  } finally {
    await server.stop();
  }
});

test('NV2: a peer outside TRUST_PROXY_IPS has X-Forwarded-* ignored (rotating XFF cannot mint fresh budgets)', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_IPS: '10.0.0.0/8' } });
  try {
    const attempts = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      const res = await fetch(`${server.base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.9.0.${attempt}` },
        body: JSON.stringify({ name: 'X', email: 'not-an-email', password: 'short' }),
      });
      attempts.push({ status: res.status });
    }
    for (let i = 0; i < 5; i++) assert.equal(attempts[i].status, 400, `attempt ${i + 1} is a validation rejection`);
    assert.equal(attempts[5].status, 429, 'the untrusted loopback peer falls back to the socket address — shared budget throttles the 6th attempt');
  } finally {
    await server.stop();
  }
});

test('NV2: an explicit TRUST_PROXY_IPS entry including loopback re-enables forwarded trust', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_IPS: '127.0.0.0/8, ::1/128' } });
  try {
    const attempts = await signupBurst(server.base, attempt => `10.9.0.${attempt}`);
    assert.ok(
      attempts.every(a => a.status === 400),
      'allowlisted peer: distinct forwarded addresses are honoured (no 429)',
    );
  } finally {
    await server.stop();
  }
});

for (const token of ['not-an-ip', '10.0.0.0/33', '10.0.0.0/', '10.0.0.0/8,', ',10.0.0.0/8', '2001:db8::/129', '10.0.0.0/-1']) {
  test(`NV2: invalid TRUST_PROXY_IPS token ${JSON.stringify(token)} boot-refuses with exit 1 naming the variable`, async () => {
    const { code, output } = await bootAttempt({ TRUST_PROXY: 'true', TRUST_PROXY_IPS: token });
    assert.equal(code, 1, `must exit 1, got ${code}`);
    assert.match(output, /TRUST_PROXY_IPS/, 'the error names the variable');
  });
}

test('NV2: valid TRUST_PROXY_IPS entries (IPs, CIDRs, IPv6) boot healthy', async () => {
  for (const token of ['127.0.0.0/8', '10.0.0.0/8', '10.0.0.5', '2001:db8::/32, 127.0.0.1']) {
    const server = await startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_IPS: token } });
    try {
      assert.ok(server.port > 0, `TRUST_PROXY_IPS=${JSON.stringify(token)} boots and serves`);
    } finally {
      await server.stop();
    }
  }
});
