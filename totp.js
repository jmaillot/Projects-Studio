// TOTP core (TFA-01) — RFC 4226 / RFC 6238 SHA-1 via node:crypto.
// Zero runtime dependencies. Server-side only: NOT under src/ so Vite
// never bundles server crypto. Phase 16-02 (routes) and Phase 17 (login
// second step) import these exact functions verbatim.
//
// Contracts honored here (13-DECISIONS / 16-CONTEXT):
// - D-04: verifyTotpCode compares AND returns the matched time step; callers
//   persist it to users.two_fa_last_step. The guard rejects when the matched
//   step is <= the stored step (not just equal) — replay of the same code or
//   an earlier-window code is refused.
// - D-54: otpauth URI identity is
//   otpauth://totp/Projects Studio:<encodeURIComponent(email)>?secret=…&issuer=Projects Studio&algorithm=SHA1&digits=6&period=30
// - D-51: recovery codes are lowercase hex xxxx-xxxx, hashed whole — never
//   encrypted (D-09 — survive MASTER_KEY loss). Storage is format-tagged:
//   new rows carry salted scrypt (LOW-04, D-05); legacy unsalted sha256 rows
//   verify until consumed (D-06).
// - Secrets and otpauth URIs are never logged (T-16-07).
import crypto from 'node:crypto';

const A32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const sha256hex = s => crypto.createHash('sha256').update(s).digest('hex');

// Case-insensitive, padding-tolerant Base32 decode (Pitfall 4): skips '='
// and any non-alphabet character.
export function base32Decode(s) {
  let bits = 0,
    val = 0;
  const out = [];
  for (const c of String(s).toUpperCase()) {
    const i = A32.indexOf(c);
    if (i < 0) continue;
    val = (val << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

// RFC 4226 HOTP. The dynamic truncation masks h[off] with 0x7f — the
// signed-byte trap (Pitfall 2) that produces wrong codes when the top bit
// is set. Proven by all 10 RFC 4226 + 5 RFC 6238 fixture vectors.
export function hotp(keyBuf, counter, digits = 6) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', keyBuf).update(buf).digest();
  const off = h[h.length - 1] & 0xf;
  const code = (((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]) % 10 ** digits;
  return code.toString().padStart(digits, '0');
}

export const totpAt = (secretB32, timeSec, period = 30) => hotp(base32Decode(secretB32), Math.floor(timeSec / period), 6);

// TOTP verify with ±1 step window and the D-04 matched-step replay guard.
// The /^\d{6}$/ format gate runs BEFORE timingSafeEqual, which THROWS
// ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH on length mismatch (Pitfall 1) —
// malformed input returns { ok:false, reason:'format' }, never a 500.
// Returns { ok:true, matchedStep } on success; the caller stores
// matchedStep in two_fa_last_step.
export function verifyTotpCode(secretB32, code, lastStep, nowSec, period = 30) {
  const target = String(code).trim();
  if (!/^\d{6}$/.test(target)) return { ok: false, reason: 'format' };
  const key = base32Decode(secretB32);
  const step = Math.floor(nowSec / period);
  for (const delta of [0, -1, 1]) {
    const s = step + delta;
    const candidate = Buffer.from(hotp(key, s, 6));
    if (crypto.timingSafeEqual(candidate, Buffer.from(target))) {
      if (lastStep !== null && lastStep !== undefined && s <= lastStep) {
        return { ok: false, reason: 'replay' };
      }
      return { ok: true, matchedStep: s };
    }
  }
  return { ok: false, reason: 'no-match' };
}

// D-54: the label (Projects Studio:<email>) is fully encodeURIComponent-ed so emails
// containing ':', '?', '&', or spaces cannot break the issuer/label split
// (Pitfall 5). Issuer appears both as the label prefix and the issuer= param.
export function buildOtpauthUri(email, secretB32) {
  const label = `Projects Studio:${encodeURIComponent(email)}`;
  return `otpauth://totp/${label}?secret=${secretB32}&issuer=Projects Studio&algorithm=SHA1&digits=6&period=30`;
}

// D-51: 4 random bytes → 8 lowercase hex chars → dash-grouped xxxx-xxxx.
export function generateRecoveryCode() {
  const hex = crypto.randomBytes(4).toString('hex');
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}

// Pitfall 6 — the ONE normalization, used identically at generation-hash
// time (16-02 enable) and at every future burn/verify site (Phase 17 login,
// 16-02 disable). Phase 17 imports this verbatim.
export const normalizeRecoveryCode = s => String(s).trim().toLowerCase().replace(/[\s-]/g, '');

// D-09: whole-code sha256 hex — hash-only, never encrypted. LEGACY format
// (pre-187 rows); kept for D-06 verification of unconsumed rows and for test
// fixtures. New rows are written by hashRecoveryCode (LOW-04, salted scrypt).
export const recoveryHash = normalized => sha256hex(normalized);

/* LOW-04 (D-05): salted recovery-code storage — per-code 16-byte random salt
   + scrypt, in the SAME `scrypt$N$r$p$salt$key` family as server.js
   hashPassword (N=16384/r=8/p=1 here; burn-once codes, dkLen 32). Hash-only
   (D-09 — survives MASTER_KEY loss); the plaintext code is never stored. */
export const hashRecoveryCode = normalized => {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(normalized, salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
};

/* LOW-04 (D-05/D-06) verify: format-tagged discrimination, mirroring
   server.js verifyPassword. `scrypt$` rows derive under the STORED N/r/p
   params (Pitfall 5) with the 128MB maxmem guard, compared via
   timingSafeEqual. Anything else is a legacy bare sha256 hex row — verified
   with a length guard before timingSafeEqual (Pitfall 4) so malformed or
   foreign-format digests return false instead of throwing. Unsalted rows
   stay verifiable until naturally consumed at the burn (D-06 — no boot
   invalidation sweep). Callers MUST pass normalizeRecoveryCode output (the
   ONE normalization, Pitfall 6); the stored hash is of the normalized code. */
export const verifyRecoveryCode = (normalized, stored) => {
  const s = String(stored);
  if (s.startsWith('scrypt$')) {
    try {
      const [, n, r, p, salt, key] = s.split('$');
      const want = Buffer.from(key, 'base64');
      const got = crypto.scryptSync(normalized, Buffer.from(salt, 'base64'), want.length, {
        N: Number(n),
        r: Number(r),
        p: Number(p),
        maxmem: 128 * 1024 * 1024,
      });
      return got.length === want.length && crypto.timingSafeEqual(got, want);
    } catch {
      return false;
    }
  }
  // legacy unsalted sha256 hex (D-06)
  const want = Buffer.from(s, 'hex');
  const got = Buffer.from(sha256hex(normalized), 'hex');
  return want.length === got.length && crypto.timingSafeEqual(want, got);
};

// 20 random bytes (160-bit) → unpadded uppercase Base32 (32 chars), the
// standard Google Authenticator-compatible secret shape (RESEARCH A1).
export function generateTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

function base32Encode(buf) {
  let bits = 0,
    val = 0;
  let out = '';
  for (const b of buf) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += A32[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}
