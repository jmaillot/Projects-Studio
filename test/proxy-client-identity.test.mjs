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
import { ADMIN, startServer } from './helpers/server.mjs';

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
  const source = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'server.js'), 'utf8');
  assert.ok(source.includes('parts.length - TRUST_PROXY_HOPS'), 'hop-aware selection indexes from the right');
  assert.ok(source.includes('net.isIP(candidate)'), 'the selected candidate is validated with net.isIP');

  /* Balanced-brace body extraction: finds the function's own closing brace. */
  const bodyOf = name => {
    const start = source.indexOf(`function ${name}`);
    assert.ok(start !== -1, `function ${name} exists in server.js`);
    const open = source.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') depth++;
      else if (source[i] === '}') {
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
