/* Live-HTTP pin suite for the server.js token-gated internal pass routes
   (Phase 173, PIN-01). Each case spawns a REAL server via startServer and
   proves the gate's observable behaviour: unset token → 404 byte-identical
   to an unknown path (no existence oracle), missing/wrong/prefix-wrong
   header → the same 404, correct token → the pass actually runs.
   Source-tier window pins live in test/pass-token.test.mjs (spawn-free,
   fast); this file is the live tier and pays the ~5.5 s per-spawn cost. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer, withDb } from './helpers/server.mjs';

const UNKNOWN = '/api/internal/definitely-not-a-route';

/* Bare POST with arbitrary headers; returns {status, text} so the gated 404
   body can be BYTE-compared against the unknown-path 404 (a code-only match
   would pass even if the body leaked a distinguishing field). */
async function call(base, path, { headers = {}, body = '{}' } = {}) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
  return { status: res.status, text: await res.text() };
}

test('reminder-pass: unset REMINDER_TEST_TOKEN → 404 byte-identical to an unknown path (no oracle)', async () => {
  const srv = await startServer({ env: { REMINDER_TEST_TOKEN: undefined } });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    const gated = await call(srv.base, '/api/internal/reminder-pass');
    assert.equal(unknown.status, 404, 'the unknown path must 404');
    assert.equal(gated.status, 404, 'the gated route with its env unset must 404 like any unknown route');
    assert.equal(gated.text, unknown.text, 'the gated 404 body is byte-identical to the unknown-path 404 — no existence oracle (ASVS V4)');
  } finally {
    await srv.stop();
  }
});

test('reminder-pass: correct token runs the pass (200 with emitted/digests); missing/wrong/prefix-wrong header still 404s', async () => {
  const TOKEN = 'reminder-pin-token';
  const srv = await startServer({ env: { REMINDER_TEST_TOKEN: TOKEN } });
  try {
    const ok = await call(srv.base, '/api/internal/reminder-pass', { headers: { 'x-reminder-token': TOKEN } });
    assert.equal(ok.status, 200, 'the correct token must run runReminderPass');
    const parsed = JSON.parse(ok.text);
    assert.ok('emitted' in parsed && 'digests' in parsed, 'the pass effect is observable (emitted/digests in the body)');
    for (const bad of [undefined, 'wrong', `${TOKEN}x`]) {
      const r = await call(srv.base, '/api/internal/reminder-pass', {
        headers: bad === undefined ? {} : { 'x-reminder-token': bad },
      });
      assert.equal(r.status, 404, `a ${bad === undefined ? 'missing' : 'wrong/prefix-wrong'} x-reminder-token still 404s (${JSON.stringify(bad ?? null)})`);
    }
  } finally {
    await srv.stop();
  }
});
