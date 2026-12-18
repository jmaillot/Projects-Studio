/* Phase 192 (NV5) — proxy client-identity regression suite, RED-FIRST:
   this file is written and committed BEFORE the server.js fix, and the named
   signup-rotation test must FAIL on the unfixed tree (the 6th request is a 400
   validation rejection instead of the 429 throttle) — that observed red run is
   the evidence the fix commit answers. Under TRUST_PROXY, every supported
   proxy APPENDS to X-Forwarded-For, so the left-most element is
   client-supplied and rotating it must never mint fresh address-keyed
   throttle budgets. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer } from './helpers/server.mjs';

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
