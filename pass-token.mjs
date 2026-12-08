/* passTokenOk (Phase 166, HARD-03 / D-04): the shared timing-safe compare
   behind the five internal pass routes (reminder-pass, webhook-pass,
   email-pass, backup-scheduler-pass, backup-rotation-pass). Both sides are
   SHA-256 hashed and compared with crypto.timingSafeEqual on the fixed
   32-byte digests — plain string inequality would leak token prefix
   information via response-time deltas (the oidc-clock precedent,
   server.js CR-fix 132 M-01). No secret-dependent prechecks and no length
   compare precede the digest: hashing spends identical work regardless of
   input, so short and long wrong tokens are indistinguishable. Empty or
   undefined inputs coerce to '' and simply compare unequal — never throw.
   The unset-env existence precheck stays at each call site (it is not
   secret-dependent; removing it would expose the timing channel in
   production). Kept in its own module because server.js boots a real
   server on import — the unit test imports this file directly. */
import crypto from 'node:crypto';

export function passTokenOk(headerValue, envValue) {
  const a = crypto
    .createHash('sha256')
    .update(String(headerValue ?? ''))
    .digest();
  const b = crypto
    .createHash('sha256')
    .update(String(envValue ?? ''))
    .digest();
  return crypto.timingSafeEqual(a, b);
}
