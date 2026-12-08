/* Unit suite for the passTokenOk helper (Phase 166, HARD-03 / D-04).
   The helper is the shared timing-safe compare behind the five internal
   pass routes: SHA-256 both sides, timingSafeEqual on fixed 32-byte
   digests. Deliberately asserts only observable boolean semantics —
   no length-dependent behavior may leak (same verdict for short vs long
   wrong tokens). */
import assert from 'node:assert/strict';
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

test('passTokenOk: no length-dependent behavior (short vs long wrong token)', () => {
  const env = 'secret';
  const short = passTokenOk('a', env);
  const long = passTokenOk('a'.repeat(512), env);
  assert.equal(short, false);
  assert.equal(long, short); // same verdict regardless of wrong-token length
});
