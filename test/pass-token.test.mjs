/* Unit suite for the passTokenOk helper (Phase 166, HARD-03 / D-04).
   The helper is the shared timing-safe compare behind the five internal
   pass routes: SHA-256 both sides, timingSafeEqual on fixed 32-byte
   digests. Deliberately asserts only observable boolean semantics —
   no length-dependent behavior may leak (same verdict for short vs long
   wrong tokens). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { passTokenOk } from '../pass-token.mjs';

test('passTokenOk: matching tokens compare equal', () => {
  assert.equal(passTokenOk('secret', 'secret'), true);
  assert.equal(passTokenOk('correct-horse-9', 'correct-horse-9'), true);
});

test('passTokenOk: wrong token compares unequal', () => {
  assert.equal(passTokenOk('wrong', 'secret'), false);
});

test('passTokenOk: undefined / empty header never throws', () => {
  assert.equal(passTokenOk(undefined, 'secret'), false);
  assert.equal(passTokenOk('', 'secret'), false);
});

test('passTokenOk: unset env never throws', () => {
  assert.equal(passTokenOk('secret', undefined), false);
});

test('passTokenOk: two empty inputs never authenticate (fail closed, MJ-01)', () => {
  assert.equal(passTokenOk(undefined, undefined), false);
  assert.equal(passTokenOk('', ''), false);
  assert.equal(passTokenOk(undefined, ''), false);
  assert.equal(passTokenOk('', undefined), false);
  // A populated token still authenticates against itself — the belt only
  // closes the empty-env hole, it does not weaken the populated case.
  assert.equal(passTokenOk('secret', 'secret'), true);
});

test('every server.js passTokenOk call site carries an env-existence precheck (MJ-01)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const sites = src
    .split('\n')
    .map((line, i) => [i + 1, line])
    .filter(([, line]) => line.includes('passTokenOk(') && !line.trim().startsWith('//'));
  assert.ok(sites.length >= 5, `expected the internal pass routes to call passTokenOk — found only ${sites.length} call site(s)`);
  for (const [ln, line] of sites) {
    assert.ok(
      /!\s*process\.env\.[A-Z_]+\s*\|\|/.test(line),
      `server.js:${ln} calls passTokenOk without the "unset env fails first" precheck — a dropped precheck + unset env would become an auth bypass`,
    );
  }
});

test('passTokenOk: no length-dependent behavior (short vs long wrong token)', () => {
  const env = 'secret';
  const short = passTokenOk('a', env);
  const long = passTokenOk('a'.repeat(512), env);
  assert.equal(short, false);
  assert.equal(long, short); // same verdict regardless of wrong-token length
});
