/* Salted recovery-code storage unit suite (phase 187 plan 03, LOW-04).
   Pins the D-05 format (`scrypt$N$r$p$salt$key`, per-code 16-byte salt) and
   the F12 (run-2 audit) contract: 128-bit generated codes and legacy
   unsalted sha256 rows are rejected outright. Pure unit — imports directly
   from totp.js, no server. No mocks. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { test } from 'node:test';
import { generateRecoveryCode, hashRecoveryCode, normalizeRecoveryCode, recoveryHash, verifyRecoveryCode } from '../totp.js';

test('D-05: hashRecoveryCode emits the scrypt$N$r$p$salt$key tagged format with a 16-byte salt', () => {
  const stored = hashRecoveryCode(normalizeRecoveryCode('abcd-1234'));
  assert.ok(stored.startsWith('scrypt$'), `expected scrypt$ tag, got: ${stored.slice(0, 12)}`);
  const parts = stored.split('$');
  assert.equal(parts.length, 6, 'five $-separated fields: algo, N, r, p, salt, key');
  assert.equal(parts[0], 'scrypt');
  assert.equal(Buffer.from(parts[4], 'base64').length, 16, 'per-code salt is 16 random bytes');
  assert.equal(Buffer.from(parts[5], 'base64').length, 32, 'derived key is 32 bytes');
});

test('D-05: two hashes of the same code use different salts AND different keys (red pre-fix: bare sha256)', () => {
  const a = hashRecoveryCode(normalizeRecoveryCode('abcd-1234'));
  const b = hashRecoveryCode(normalizeRecoveryCode('abcd-1234'));
  const [, , , , saltA, keyA] = a.split('$');
  const [, , , , saltB, keyB] = b.split('$');
  assert.notEqual(saltA, saltB, 'per-code salt must be fresh random bytes per call');
  assert.notEqual(keyA, keyB, 'same input under different salts must yield different keys');
});

test('D-05: verifyRecoveryCode accepts the matching salted row and rejects a different code', () => {
  const code = normalizeRecoveryCode('abcd-1234');
  const stored = hashRecoveryCode(code);
  assert.equal(verifyRecoveryCode(code, stored), true, 'matching code verifies');
  assert.equal(verifyRecoveryCode(normalizeRecoveryCode('ffff-9999'), stored), false, 'wrong code rejected');
  assert.equal(verifyRecoveryCode('', stored), false, 'empty code rejected');
});

test('F12: legacy unsalted sha256 rows and every non-scrypt format are rejected', () => {
  const code = normalizeRecoveryCode('abcd-1234');
  const legacy = recoveryHash(code); // bare sha256 hex, exactly what pre-187 rows hold
  assert.equal(verifyRecoveryCode(code, legacy), false, 'legacy unsalted sha256 row never authorizes again');
  assert.equal(verifyRecoveryCode(normalizeRecoveryCode('ffff-9999'), legacy), false, 'wrong code against legacy row rejected');
  // Malformed/foreign digests must return false, never throw.
  assert.equal(verifyRecoveryCode(code, 'zz'), false, 'invalid hex digest → false, no throw');
  assert.equal(verifyRecoveryCode(code, ''), false, 'empty digest → false, no throw');
  assert.equal(verifyRecoveryCode(code, 'bcrypt$10$abc'), false, 'foreign format → false, no throw');
});

test('F12: generated recovery codes carry 128 bits (32 hex chars, eight dash-separated groups)', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const code = generateRecoveryCode();
    assert.match(code, /^[0-9a-f]{4}(?:-[0-9a-f]{4}){7}$/, `128-bit grouped lowercase hex, got ${code}`);
    assert.equal(normalizeRecoveryCode(code).length, 32, 'normalized code is 32 hex chars');
    seen.add(code);
  }
  assert.equal(seen.size, 50, 'generated codes are distinct');
});

test('Pitfall 5: verify honors the N/r/p params stored in the tag, under the maxmem guard', () => {
  const code = normalizeRecoveryCode('abcd-1234');
  // Hand-craft a row with non-default params — verify must derive from the
  // STORED values, not assume the hash-time defaults.
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(code, salt, 32, { N: 2048, r: 4, p: 2 });
  const stored = `scrypt$2048$4$2$${salt.toString('base64')}$${key.toString('base64')}`;
  assert.equal(verifyRecoveryCode(code, stored), true, 'stored non-default params honored');
  // Corrupted key material under valid params → false (timing-safe mismatch).
  const bad = `scrypt$2048$4$2$${salt.toString('base64')}$${Buffer.alloc(32).toString('base64')}`;
  assert.equal(verifyRecoveryCode(code, bad), false, 'wrong key under stored params rejected');
});

test('Pitfall 6: verify only matches the normalized surface form of the hashed code', () => {
  // Hash-time and verify-time normalization are the ONE function; distinct
  // raw spellings of the same code verify, and the un-normalized raw form is
  // never what is hashed.
  const stored = hashRecoveryCode(normalizeRecoveryCode('ABCD-1234'));
  assert.equal(verifyRecoveryCode(normalizeRecoveryCode('abcd 1234'), stored), true, 'dashed/upper/spacing variants collapse to one code');
  assert.equal(verifyRecoveryCode('ABCD-1234', stored), false, 'the RAW (un-normalized) code is not what verify compares — callers normalize first');
});
