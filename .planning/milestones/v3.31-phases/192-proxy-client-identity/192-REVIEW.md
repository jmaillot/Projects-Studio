---
phase: 192-proxy-client-identity
reviewed: 2026-12-18T11:03:41Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - server.js
  - docker-compose.yml
  - .env.example
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-proxy-dns.md
  - docs/wiki/fr/deploy-proxy-dns.md
  - docs/wiki/en/deploy-quickstart.md
  - docs/wiki/fr/deploy-quickstart.md
  - docs/wiki/en/deploy-troubleshooting-limits.md
  - docs/wiki/fr/deploy-troubleshooting-limits.md
  - test/proxy-client-identity.test.mjs
  - test/proxy-docs-pin.test.mjs
  - test/compose-config.test.mjs
  - test/error-codes.test.mjs
  - test/login-throttle.test.mjs
  - test/tfa-enrollment.test.mjs
findings:
  critical: 0
  warning: 4
  info: 4
  total: 8
status: issues_found
---

# Phase 192: Code Review Report

**Reviewed:** 2026-12-18T11:03:41Z
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Narrative Findings (AI reviewer)

## Summary

Phase 192 replaces the left-most `X-Forwarded-For` read in `clientIp()` with a
right-anchored, hop-counted selection (`forwardedClientIp()`, `TRUST_PROXY_HOPS`
default 1, integer 1–10, boot-refusing on any other token), flips the compose
interpolation default from `true` to `false`, adds per-account companion
throttles on the 2FA enable/login routes, and updates the operator docs (EN/FR)
plus six test files.

The core hop selection is correct for the documented posture (append-only proxy,
`TRUST_PROXY_HOPS` equal to the number of appending proxies): `parts.length -
TRUST_PROXY_HOPS` yields the last proxy-appended address, short chains (`idx <
0`) and non-IP candidates fall back to `req.socket.remoteAddress`, the boot
refuse exits 1 after naming the variable and the 1-to-10 range, and the compose
default is a plain `false` with `env_file: .env` still carrying
`TRUST_PROXY_HOPS` through. No Critical defect was found in the implementation
itself.

The issues are in the *edges* of the new contract: the docs and `.env.example`
state unconditionally that left-most entries are "never used" / "can never
spoof", while the implementation (and its own test `(c)`) selects a
client-supplied entry as soon as `TRUST_PROXY_HOPS` exceeds the number of
actually appending proxies — the one misconfiguration direction that is
exploitable. Two throttling edge inconsistencies and brittle source-pinning
tests round out the findings.

## Warnings

### WR-01: Docs overclaim that left-most XFF entries are "never used" — over-counting `TRUST_PROXY_HOPS` selects a client-supplied entry

**File:** `.env.example:129-130`, `docs/DEPLOY.md:305-307`, `docs/wiki/en/deploy-proxy-dns.md:68-69`, `docs/wiki/en/deploy-proxy-dns.md:269-270`, `docs/wiki/fr/deploy-proxy-dns.md:282` (evidence: `server.js:7698-7709`, `test/proxy-client-identity.test.mjs:141-153`)

**Issue:** `forwardedClientIp()` selects `parts[parts.length - TRUST_PROXY_HOPS]`
and only guards `idx < 0` (short chain) and `net.isIP(candidate)`. The right
side of the chain is attacker-controlled in the only way that matters here: a
client may send any number of comma-separated values in its own
`X-Forwarded-For`, and each appending proxy only adds one more value to the
right. If `TRUST_PROXY_HOPS` is set **higher** than the number of proxies
actually appending (one proxy + `TRUST_PROXY_HOPS=2`), a client sending
`X-Forwarded-For: 10.9.0.<n>, <anything>` produces `parts.length == 2`, `idx = 0`,
and the selector lands on the client-supplied left entry. Rotating it minted
fresh throttle budgets on every request (no 429 across six sign-up POSTs).
`test/proxy-client-identity.test.mjs:141-153` codifies exactly this outcome as
"operator misconfiguration", which makes it real behaviour, not a theoretical
one.

The docs and `.env.example` flatly state the opposite:
- `.env.example:129-130`: "The left-most X-Forwarded-For entries are client-supplied and are never used for throttling."
- `docs/DEPLOY.md:305`: "The left-most entries are client-supplied and never used —"
- `docs/wiki/en/deploy-proxy-dns.md:68-69`: "the client-supplied left-most entries cannot spoof the throttles"
- `docs/wiki/en/deploy-proxy-dns.md:269-270`: "the left-most entries, which are client-supplied, can never spoof the throttles."
- `docs/wiki/fr/deploy-proxy-dns.md:282`: "les entrées de gauche, fournies par le client, ne peuvent jamais usurper les limites."

An operator reading that can believe any value in 1–10 is safe, when only
*under*-counting is safe (it degrades to the proxy's address — a shared budget,
which is correct but coarse). Over-counting re-opens the exact spoofing hole
this phase closes. The current prose only says "set it to the number of proxies
that append", which does not warn that the failure mode is client-controlled
and directionally asymmetric.

**Fix:** qualify every "never" claim with the direction and add an explicit
over-count warning, e.g.:

```markdown
The entry is selected `TRUST_PROXY_HOPS` from the right, so the left-most
entries are never used **as long as the hop count does not exceed the number of
proxies that append `X-Forwarded-For`**. Never set `TRUST_PROXY_HOPS` higher
than the real number of appending proxies: an attacker can pad its own
`X-Forwarded-For` with extra entries to make the chain exactly that long, at
which point the selector reaches a client-supplied value and the per-IP
throttles can be evaded. Under-counting (e.g. `1` behind two proxies) is safe —
it resolves to the nearer proxy's address (a shared budget).
```

Apply the same correction in `.env.example:126-130`, `docs/DEPLOY.md:305-307`,
and both wiki `deploy-proxy-dns.md` pages (`en:63-69,264-271`, `fr:276-284`).

### WR-02: `/api/auth/tfa/login` burns both throttle budgets on an empty code or an expired challenge, contradicting its own comment

**File:** `server.js:10043-10060`

**Issue:** The route increments the two throttle counters at lines 10043
(`2fa-login|ip|email`) and 10048 (`2fa-login-acct|user_id`) **before** reading
the body (10049), before the empty-code early return (10050-10053), and before
the transaction that finally checks challenge expiry (`fresh.expires_at <=
now()`, 10056-10060). Two consequences:

1. The comment at 10051-10052 states "an empty code is rejected BEFORE the
   transaction — it consumes neither an attempt nor the challenge." That is
   true for the DB `attempts` column (incremented only inside the tx), but
   false for the throttle maps: two submissions are consumed at 10043/10048
   before the early return.
2. An expired-challenge submission (row still present, `challenge` truthy at
   10036-10041, expiry only detected at 10057) also consumes both budgets,
   including the newly added account-wide `2fa-login-acct` budget, which is
   only cleared on a successful login (10144-10145).

Phase 192 adds the per-account budget with a 5-per-15-minute lockout, so any
client holding the challenge cookie (the legitimate user retrying after
midnight, a stale tab, a double-submit with an empty field) can burn the
account's own 2FA login budget without performing a code attempt. It is
self-limited (temporary, requires the challenge cookie), hence WARNING rather
than Critical, but it is inconsistent with the stated D-67/Pitfall-22b contract
and is newly amplified by the account-level key.

**Fix:** move both budget checks to after the cheap request-shape validation
(and after a pre-tx expiry check), or at minimum after the empty-code guard:

```js
const body = await readJson(req);
const code = String(body?.code || '');
// D-67/Pitfall 22b: an empty code is rejected BEFORE the throttle budgets and
// the transaction — it consumes neither an attempt, a budget, nor the challenge.
if (!code.trim()) return fail(res, 400, 'invalidTfaCode', 'That code is not valid');
if (challenge.expires_at <= now()) {
  await db.run('delete from login_challenges where challenge_token_hash = ?', [sha256(challengeToken)]);
  clearChallengeCookie(req, res);
  return fail(res, 401, 'challengeExpired', 'Your sign-in challenge has expired — start again');
}
// D-11 budget shape, keyed 2fa-login|ip|email (constants match tfa/enable).
if (tooMany(`2fa-login|${clientIp(req)}|${challenge.email}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
if (tooMany(`2fa-login-acct|${challenge.user_id}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
```

(Keep the in-transaction expiry re-check at 10056-10060 for the race; just do
not charge the budgets for requests that are guaranteed to be rejected on
shape/expiry.) If the ordering is deliberately left as-is, the comment at
10051-10052 must be corrected instead — it currently claims a behaviour the
code does not have.

### WR-03: The shared `2fa-verify-acct` budget is charged before validation and never cleared on a successful enable → self-inflicted 15-minute enrollment lockout

**File:** `server.js:9621-9635`, `server.js:9875-9885` (pinned by `test/proxy-client-identity.test.mjs:370-377`)

**Issue:** Both enable routes check and increment the new companion budget
`2fa-verify-acct|${user.id}` (9627, 9880) **before** reading the body and before
the request can be rejected on payload/pending-state grounds:

- legacy enable: pending-enrollment existence check at 9631-9635, body unread;
- multi-factor enable: strict `^\d{6}$` code check at 9885 and pending lookup
  at 9890-9892, both after the increment.

Because the key is shared between the two routes and is explicitly never
cleared on success (comment 9626, test 370-377), five non-attempts in 15
minutes across *both* routes exhaust the account-level budget. A signed-in user
who opens the MFA settings tab and hits enable with a malformed code (the
multi-factor route returns `codeRejected` at 9885), or whose UI retries a stale
pending-staged id (`noPendingEnrollment` at 9634), can lock themselves out of
2FA enrollment for 15 minutes — and even a *successful* enable in the same
window does not reset the counter, so a correction after four typos still hits
429.

The per-IP `2fa-verify` budget already had this pre-body ordering; phase 192
adds a second, shared, account-level counter that multiplies the scope (global
per account, across both routes) and never resets.

**Fix:** at minimum charge the companion only for submissions that reach the
code comparison (i.e. after the pending/`^\d{6}$` shape validation), and clear
`2fa-verify-acct|${user.id}` on a successful enable just like `login-acct`:

```js
// in both routes, after the pending + shape checks have passed:
if (tooMany(`2fa-verify|${clientIp(req)}|${user.email}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
if (tooMany(`2fa-verify-acct|${user.id}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
// ... verify code ...
// on success:
attempts.delete(`2fa-verify-acct|${user.id}`);
```

If "never cleared on success" is a deliberate choice, keep it, but still move
the increment below the shape/pending validation so malformed or stale requests
do not consume the shared budget, and update the pin at
`test/proxy-client-identity.test.mjs:370-377` accordingly.

### WR-04: Source-text pin tests are brittle — a comment or reformat can make them pass without the behaviour, and the range regex is overly loose

**File:** `test/proxy-client-identity.test.mjs:204-240`, `test/proxy-client-identity.test.mjs:361-378`, `test/proxy-docs-pin.test.mjs:32`

**Issue:** Three pinning techniques can give false greens:

1. `source.includes(...)` pins (`parts.length - TRUST_PROXY_HOPS`,
   `net.isIP(candidate)`, `firstForwardedValue` internals, `2fa-login-acct|...`)
   match anywhere in the 17k-line file — including comments or dead code — so a
   behavioural regression that leaves the string in a comment still passes.
   They also fail on harmless refactors (renaming a local, switching to a
   helper), which is the opposite failure mode of a behaviour test.
2. The `bodyOf()` balanced-brace extractor (210-228) counts `{`/`}` without
   skipping string literals, template literals, or comments. If any extracted
   function ever contains a `{`, `}` (e.g. in an error message or regex), the
   slice terminates early and assertions run on a truncated body — silently
   passing `!clientIpBody.includes('firstForwardedValue')`.
3. `test/proxy-docs-pin.test.mjs:32` asserts the range with `/1.[-–to ]+10/`,
   where `.` matches any character and the class includes `t`, `o`, and space.
   It accepts `1x to 10`, `1.t10`, `-1 to 10`? (no, the leading `1` is required)
   — e.g. `1–10`, `1 to 10`, and also `10to 10`-adjacent strings like `1xto10`.
   It does not actually pin the documented "integer 1 to 10".

**Fix:** Prefer behavioural assertions for every contract that matters (most
already exist in this suite: hop selection, fallback, boot-refuse exit code,
throttle trip). For the remaining source pins, de-risk them:

```js
// strip comments before pinning; require the call, not a bare substring
const code = source
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');
assert.match(code, /tooMany\(`2fa-verify-acct\|\$\{user\.id\}`,/, '...');
```

For `bodyOf()`, extract by locating the next `\nfunction ` / `\nasync function `
instead of brace counting, or use a permissive block scan that skips string
literals. Replace the loose range regex with an exact phrase assertion, e.g.
`assert.match(env, /integer from\s+1 to 10/)` and
`assert.ok(env.includes('refuses to boot'))` (matching the wording actually
shipped in `.env.example:126-127`).

## Info

### IN-01: Duplicated paragraph in `docs/DEPLOY.md` (newly introduced)

**File:** `docs/DEPLOY.md:285-287` and `docs/DEPLOY.md:294-296`

**Issue:** The three-line sentence "Behind a proxy without the opt-in, the login
throttle keys on the proxy's address (a shared budget) and the `Secure` cookie
flag is no longer detected from the request headers." appears twice, a few lines
apart. The second copy was added with the Phase 192 rewrite of the compose-default
paragraph (the pre-phase text ended at "no proxy.").

**Fix:** drop the second copy at 294-296 and end the paragraph at 293.

### IN-02: `sameOrigin` / `proto` still read the left-most `X-Forwarded-Host` / `-Proto` under `TRUST_PROXY`

**File:** `server.js:7638-7644`, `server.js:7719-7724`

**Issue:** Phase 192 reframes left-most `X-Forwarded-For` entries as
client-supplied, but `firstForwardedValue` is deliberately kept byte-for-byte
for `X-Forwarded-Proto` and `X-Forwarded-Host` (used by `proto()` and
`sameOrigin()`). That is correct for overwrite-style proxies (Traefik / Nginx
`$host`), and a browser cannot forge these headers cross-origin (they are not
CORS-safelisted), so exploitability is low — but the docs' "append-only
proxies" framing (which for some proxies also applies to `X-Forwarded-Host`
lists) is in tension with relying on the first value here. Worth an explicit
doc note ("`X-Forwarded-Host`/`-Proto` must be overwritten by the proxy, not
appended") in `docs/DEPLOY.md` §5 and the wiki proxy pages.

**Fix:** document the overwrite requirement for `-Host`/`-Proto` next to the
append requirement for `-For`, or extend the hop selection to `-Host`/`-Proto`
in a follow-up phase.

### IN-03: `tooMany` map has no cap-removal beyond expired-key sweep

**File:** `server.js:7993-8003`

**Issue:** `attempts.size > 5000` only deletes entries whose window has expired;
with active entries above 5000 the map grows without bound. Under the new
hop-aware `clientIp` the keys are proxy-appended addresses (not rotatable by a
client behind a correctly configured proxy), so this is largely a memory
observation rather than a correctness bug — recorded for awareness, out of v1
scope (performance/memory).

**Fix (optional, future):** evict the oldest entry when the sweep frees
nothing, or bound keys with an LRU.

### IN-04: Stale comment above the legacy enable route throttle

**File:** `server.js:9620`

**Issue:** "D-11: this exact budget shape is what Phase 17's login second step
reuses." The login second step actually keys on
`2fa-login|${clientIp(req)}|${challenge.email}` (10043), not
`2fa-verify|...`. Pre-existing, but phase 192 touched the adjacent lines and
added a comment block right below it, so the two now read as contradicting.

**Fix:** update the comment to note the login step uses its own `2fa-login|...`
key shape, or drop the cross-reference.

---

_Reviewed: 2026-12-18T11:03:41Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
