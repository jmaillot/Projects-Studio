---
phase: 166-hardening-carried-debt
reviewed: 2026-12-09T00:37:25Z
depth: deep
base_commit: 3cf6cf1f
files_reviewed: 7
files_reviewed_list:
  - pass-token.mjs
  - server.js
  - test/pass-token.test.mjs
  - test/email-outbox.test.mjs
  - test/compose-config.test.mjs
  - docker-compose.yml
  - docs/DEPLOY.md
findings:
  critical: 1
  major: 2
  minor: 7
  total: 10
status: issues_found
---

# Phase 166: Code Review Report — Hardening & Carried Debt

**Reviewed:** 2026-12-09T00:37:25Z
**Depth:** deep (cross-file: import graph, container packaging, CI publish workflow, deploy docs)
**Files Reviewed:** 7 (+ Dockerfile / test/dependencies.test.mjs / .github/workflows/ci.yml read as call-chain context)
**Status:** issues_found

## Summary

The core hardening work is functionally sound: `passTokenOk` is a correct
fixed-digest `timingSafeEqual` compare, the `claimsEligible` IIFE is a genuine
total-expression restructure with identical behavior (`handleRestoreRunOutcome`
always returns a boolean), and the MAIL_REPLY_TO behavior tests pass against a
real loopback SMTP peer. The 156 driver suppress-pattern removal is clean —
`SERVER_PATCH_TEMPLATE` has no executable reference left
(comments at :100, :106 and the sealed string at :676 only), so no
`ReferenceError` risk.

However, the phase ships **one shipping blocker**: the new root module
`pass-token.mjs` is imported by `server.js` but never copied into the Docker
runtime stage, so every published image now crash-loops at boot with
`ERR_MODULE_NOT_FOUND`. This was proven by reproducing the runtime stage's exact
COPY set in `/tmp` and starting `server.js` (see Verification below). Because
the same phase switched `docker-compose.yml` to `:latest`, this broken image is
exactly what every pulling deployment receives.

Two major items: the timing-safe helper **fails open** when both sides are empty
(`passTokenOk(undefined, undefined) === true`), contradicting its own docstring,
with the entire safety of five routes resting on a copy-pasted out-of-band
precheck that no test pins; and DEPLOY.md/docker-compose.yml document
`ghcr.io/jmaillot/projects-studio:v3.24` as the deterministic-pinning escape
hatch, a tag this repo's publish workflow **never creates**.

## Verification performed

| Command | Result |
| --- | --- |
| `node --test test/pass-token.test.mjs` | 5/5 pass |
| `node --test --test-name-pattern="MAIL_REPLY_TO" test/email-outbox.test.mjs` | 4/4 pass |
| `node --test test/restore-overwrite.test.mjs` | 40/40 pass (HARD-02 behavior identical) |
| `node --test test/dependencies.test.mjs` | 2/2 pass — **and cannot detect CR-01** |
| `npx eslint server.js pass-token.mjs test/*.test.mjs` | clean |
| `npx prettier --check` (all 7 files) | clean |
| Runtime-stage emulation (`/tmp/opencode/rt166`, exact Dockerfile COPY set, `node server.js`) | `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/tmp/opencode/rt166/pass-token.mjs'` |

## Critical Issues

### CR-01: Published container image crashes at boot — `pass-token.mjs` is not shipped in the Docker runtime stage

**Severity:** critical
**File:** `Dockerfile:18-45` (missing COPY) / `server.js:64` (the import)
**Line:** `server.js:64`, `Dockerfile:18-45`, `test/dependencies.test.mjs:119`

**Issue:** `server.js` gained `import { passTokenOk } from './pass-token.mjs';`
but the runtime stage copies root modules **explicitly, one by one**, and
`pass-token.mjs` is not among them. ESM resolves the whole import graph before
executing anything, so the container dies at startup:

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/app/pass-token.mjs'
    imported from /app/server.js
```

Proof: I rebuilt the runtime stage's exact COPY set in
`/tmp/opencode/rt166` (server.js, tz.js, mcp.js, domains.js, groups.js,
roles.js, db-adapter.mjs, search-terms.mjs, oidc.js, totp.js, mailer.js,
webhook-*.js, seed.json, src, export, dist, docs) and ran `node server.js` —
it fails with the error above. `grep -c pass-token Dockerfile` → `0`.

Impact chain:
1. `docker build .` produces a non-booting image (the `docker-build` CI job does
   run the container and wait for `/api/health`, so CI will go red — but only
   on the next push; the phase's 3418-test `npm test` pass cannot see this).
2. The same phase set `docker-compose.yml` to
   `ghcr.io/jmaillot/projects-studio:latest`, so every deployment that runs
   `docker compose pull && docker compose up -d` (the exact recipe the new
   DEPLOY.md §10 paragraph recommends) replaces a working `:3.18` container
   with a crash-looping one.
3. `restart: unless-stopped` turns that into a permanent restart loop.

The D-12 guard in `test/dependencies.test.mjs:68-133` cannot catch this: it
asserts the COPY list equals a hardcoded array, so a *missing* entry passes
silently. Its own comment block documents this exact failure class four times
("boot crash without it") for previously added modules — the pattern was
followed for the module list but not for the new module.

**Suggestion:** add the COPY next to the other root modules and update the
pinned expectation, then harden the guard so the class cannot recur:

```dockerfile
# Phase 166 (HARD-03): server.js imports the shared timing-safe pass-token
# helper — ship it too (boot crash without it).
COPY --from=build /app/pass-token.mjs ./pass-token.mjs
```

```js
// test/dependencies.test.mjs — insert alphabetically between node_modules and oidc.js
'node_modules',
'pass-token.mjs',
'oidc.js',
```

```js
// test/dependencies.test.mjs — new guard (catches CR-01 class from now on)
test('every relative server.js import resolves inside the runtime stage', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
  const imports = [...src.matchAll(/from '\.\/([^']+)'/g)].map(m => m[1]);
  const runtime = fs.readFileSync(path.join(REPO_ROOT, 'Dockerfile'), 'utf8').split(/^FROM\s+.*\s+AS\s+runtime\s*$/m)[1];
  const copied = [...runtime.matchAll(/^COPY(?:\s+--from=\S+)?\s+\S+\s+\.\/(\S+)$/gm)].map(m => m[1].replace(/\/$/, ''));
  for (const imp of imports) {
    const ok = copied.some(c => imp === c || imp.startsWith(`${c}/`));
    assert.ok(ok, `server.js imports ./${imp} but the runtime stage never copies it (boot crash)`);
  }
});
```

## Major Issues

### MJ-01: `passTokenOk` fails open for two empty inputs — contradicts its own contract, unpinned by tests, precheck duplicated 5×

**Severity:** major
**File:** `pass-token.mjs:10`, `pass-token.mjs:17-26`
**Line:** 10 (false claim), 17-26 (implementation); call sites `server.js:7237, 7250, 7282, 7303, 7315`

**Issue:** Both sides hash `''`, so the digests are equal and the helper returns
`true`:

```
node -e "import('./pass-token.mjs').then(m=>console.log(
  m.passTokenOk(undefined, undefined),   // true
  m.passTokenOk('', ''),                 // true
  m.passTokenOk(undefined, '')))"        // true
```

The module docstring asserts the opposite — "Empty or undefined inputs coerce to
`''` and simply compare unequal — never throw" — so the documented contract of
the phase's new security primitive is false. The five call sites are safe today
only because each repeats `!process.env.X_TEST_TOKEN ||` *before* the helper,
and that guard is copy-pasted boilerplate (the same template that produced
`restore-probe` at `server.js:7333`). Any future route added by copying the
pattern and dropping the precheck — the most likely way this code is extended —
becomes an authentication bypass triggered by simply omitting the header when
the env var is unset. `test/pass-token.test.mjs` deliberately covers
`('secret', undefined)` and `(undefined, 'secret')` but never the both-empty
case, so the trap is invisible to the suite.

**Suggestion:** make the helper fail closed (the env-existence check is not
secret-dependent — D-04 says so itself — so the timing channel stays closed) and
pin it:

```js
export function passTokenOk(headerValue, envValue) {
  const a = crypto.createHash('sha256').update(String(headerValue ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(envValue ?? '')).digest();
  const equal = crypto.timingSafeEqual(a, b);
  // Fail closed when the expected value is absent: the call-site prechecks stay
  // (they keep the production timing channel shut), this is the belt to that
  // suspenders — an unset token must never authenticate.
  return equal && Boolean(envValue);
}
```

```js
test('passTokenOk: two empty inputs never authenticate (fail closed)', () => {
  assert.equal(passTokenOk(undefined, undefined), false);
  assert.equal(passTokenOk('', ''), false);
});
```

### MJ-02: Documented deterministic pin `:v3.24` does not exist in the registry — the follow-the-docs rollback/pin path fails

**Severity:** major
**File:** `docs/DEPLOY.md:1209`, `docker-compose.yml:26-28`
**Line:** `docs/DEPLOY.md:1209`, `docker-compose.yml:28`

**Issue:** Both the new DEPLOY.md §10 paragraph and the new compose comment tell
operators that deterministic pinning is available via an explicit tag "such as
`ghcr.io/jmaillot/projects-studio:v3.24`". That tag is never published:

- `.github/workflows/ci.yml:157-161` publishes `type=semver,pattern={{version}}`,
  `type=semver,pattern={{major}}.{{minor}}`, and `type=raw,value=latest` on
  `v*` tags. metadata-action's `{{version}}` **strips the `v` prefix**, so a
  `v3.24.7` tag yields `:3.24.7` and `:3.24` — never `:v3.24`.
- Worse, this repo's release convention (AGENTS.md:20-21) allows two-component
  tags such as `v3.24`. Those are not valid semver, so the semver rules emit
  nothing; the workflow's own recorded evidence is explicit: the v3.21 publish
  log carried `##[warning]v3.21 is not a valid semver` twice and
  `DOCKER_METADATA_OUTPUT_TAGS: ghcr.io/jmaillot/projects-studio:latest` — only
  `latest` (`153-EVIDENCE.md:597, 663-664`, `153-RESEARCH.md:148`).

An operator following §10 during an incident gets
`manifest unknown` on `docker compose pull`, i.e. the *rollback* path is the one
that breaks — the worst possible place for a documentation bug. This also
silently undercuts the mitigation for D-07's accepted supply-chain exposure:
the "escape hatch" that justified moving to a mutable `:latest` does not work as
written.

Note the compose file also carries `build: .` alongside the `:latest` image, so
the update recipe directly below (`git pull; docker compose up -d --build`)
builds locally and re-tags the same mutable `:latest` name — two different
images can occupy one tag on the same host with no way to tell them apart.

**Suggestion:** document what actually exists, and prefer the immutable form:

```markdown
For deterministic pinning, use a three-component release tag (no `v` prefix —
CI's semver rule strips it) or, better, the registry digest:

  image: ghcr.io/jmaillot/projects-studio:3.24.7
  # or, immune to any tag mutation:
  image: ghcr.io/jmaillot/projects-studio@sha256:<index-digest>

Two-component tags (`v3.24`) publish **only** `:latest`; they are not valid
semver and produce no version alias.
```

Apply the same correction to the `docker-compose.yml:28` comment (`(e.g. :v3.24)`
→ `(digest or a three-component tag, e.g. :3.24.7)`).

## Minor Issues

### MN-01: The new compose-config test cannot detect the regression it was written for

**Severity:** minor
**File:** `test/compose-config.test.mjs:80-85`
**Line:** 84

**Issue:** `assert.ok(!/image:\s*ghcr\.io\/jmaillot\/projects-studio:\s*$/.test(line.trim()), 'the image line carries a tag')`
only fails for a trailing colon with no tag at all. Verified against all four
candidate values: `:latest` → passes, **`:3.18` → passes**, tagless → passes,
trailing `:` → fails. So the phase's only automated guard on the D-07 change
stays green if someone re-stales the pin to `:3.18`, which is precisely the debt
DEBT-01 closed. The assertion also claims to prove "carries a tag" while proving
nothing about tags.

**Suggestion:** assert the actual convention (that is what the phase decided),
and keep the "explicit pin still allowed" case as an explicit alternative:

```js
assert.match(line.trim(), /^image: ghcr\.io\/jmaillot\/projects-studio(:[A-Za-z0-9._-]+|@sha256:[0-9a-f]{64})$/, 'image carries an explicit :tag or @digest');
assert.ok(!/^image: ghcr\.io\/jmaillot\/projects-studio:3\.18$/.test(line.trim()), 'the stale :3.18 pin is gone (D-07)');
```

### MN-02: `pass-token.test.mjs` yields identical verdicts under the pre-hardening `===` compare

**Severity:** minor
**File:** `test/pass-token.test.mjs:11-35`
**Line:** 29-35

**Issue:** Every assertion is on the boolean verdict, and a naive
`header === env` returns exactly the same booleans for all five cases — so the
suite would pass unchanged against the unhardened implementation and provides
zero regression protection for the timing property the phase exists to add.
`assert.equal(long, short)` (line 34) compares `false` to `false`, adding no
information. Testing timing directly is flaky, but the suite can at least pin
the mechanism and the fail-closed contract.

**Suggestion:** keep the behavioral cases, add the MJ-01 fail-closed pins, and
add one structural assertion that the helper is not a plain compare, e.g. assert
the module source contains no `===`/`!==` on the arguments, or unit-test that a
1-byte and a 4 KB header both go through `createHash` (wrap the hash in an
exported seam, or `assert.match(readFileSync('pass-token.mjs','utf8'), /timingSafeEqual/)`).

### MN-03: The sixth `WEBHOOK_TEST_TOKEN` compare (`server.js:9512`) still uses `===` on the same secret

**Severity:** minor
**File:** `server.js:9512`
**Line:** 9512

**Issue:** HARD-03 hardened five routes, but the webhook **test-send** route
compares the *same* env var against the *same* header
(`x-webhook-token`) with plain string equality:
`const tokenOk = process.env.WEBHOOK_TEST_TOKEN && req.headers['x-webhook-token'] === process.env.WEBHOOK_TEST_TOKEN;`
The timing oracle the phase closed on `/api/internal/webhook-pass` is still open
here, and `tokenOk` also has a non-boolean type (`''` when unset). Exposure is
bounded (the route is behind `requireWorkspace` + `sameOrigin` +
`canManageProject`), and the executor honestly logged it in `deferred-items.md:7`
— but it means the "shared helper behind every pass-route compare" claim is
scoped to a route family, not to the secret.

**Suggestion:** reuse the helper once MJ-01 is fixed:
`const tokenOk = Boolean(process.env.WEBHOOK_TEST_TOKEN) && passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);`

### MN-04: `fakeSmtp` is copy-pasted a ninth time instead of shared

**Severity:** minor
**File:** `test/email-outbox.test.mjs:622-664`
**Line:** 622-664

**Issue:** The helper is byte-identical to `test/notif-email-link.test.mjs:170-208`
(only `server` → `srv`), and `grep -rln "function fakeSmtp" test/` already finds
eight prior copies. It also omits a `socket.on('error', …)` handler, so an SMTP
client reset surfaces as an unhandled `'error'` event and can flake the suite.
Adding a ninth copy compounds an existing maintenance defect rather than fixing
it.

**Suggestion:** move it to `test/helpers/fake-smtp.mjs` (the directory already
holds `mock-smb-server.mjs`, `oidc-idp.mjs`) with an error handler, and import it
from the existing eight call sites in a follow-up; at minimum add the handler in
the new copy.

### MN-05: `import` placed mid-file in `test/email-outbox.test.mjs`

**Severity:** minor
**File:** `test/email-outbox.test.mjs:665`
**Line:** 665

**Issue:** `import { createMailer } from '../mailer.js';` sits after the
`fakeSmtp` function declaration, ~650 lines below the file's import block. It
works because ESM hoists, but it breaks the file's own convention and would trip
`import/first` the moment that rule is enabled.

**Suggestion:** move the import up with the other imports (line 15 area) — no
behavior change.

### MN-06: DEPLOY.md states the invalid-address behavior more strongly than the test proves

**Severity:** minor
**File:** `docs/DEPLOY.md:1016-1020`, `test/email-outbox.test.mjs:723-735`
**Line:** `docs/DEPLOY.md:1018`

**Issue:** The doc says an invalid `MAIL_REPLY_TO` means "sending is refused with
`MAIL_REPLY_TO must be a valid email address`", and cites the new test as proof.
The test asserts only `mailer.enabled === false` and `mailer.error === '…'`; it
never calls a send. In practice only `sendInvite`/`sendSecurityAlert`/`sendDigest`
throw that message — notification and alert kinds are silently skipped at the
`if (!MAILER.enabled) return` gate (`server.js:4031, 4415, 4804`), and
`createMailer`'s disabled stub does not even define `sendNotif`/`sendRestoreAlert`
(`mailer.js:1387-1401`). The only operator-visible signal is the boot warning at
`server.js:15760`. An operator debugging "no mail is being sent" will not find a
send-time refusal the doc promised.

**Suggestion:** say what happens — "invalid → the mailer is disabled at boot with
`MAIL_REPLY_TO must be a valid email address` (logged as a warning); invitation
sends throw that error, notification/alert kinds are skipped" — or extend the test
to assert the thrown message from `sendInvite` on the disabled mailer.

### MN-07: The new §10 paragraph and the update recipe immediately below it describe two different deploy paths

**Severity:** minor
**File:** `docs/DEPLOY.md:1203-1218`
**Line:** 1205-1218

**Issue:** The added paragraph says a plain `docker compose pull && docker compose up -d`
"stays current", while the recipe right underneath is `git pull; docker compose up -d --build`,
which ignores the registry and builds the local Dockerfile, re-tagging the same
`ghcr.io/...:latest` name. Because the service declares both `build:` and
`image:` (`docker-compose.yml:25,29`), the two paths leave indistinguishable but
potentially different images under one tag, and `docker compose pull` can silently
overwrite a locally built image (or vice versa). Nothing in the docs tells an
operator which path is authoritative.

**Suggestion:** pick one documented path and say so explicitly (e.g. "production
runs the published image: `docker compose pull && docker compose up -d`; `--build`
is only for developing the compose/Dockerfile changes locally"), and consider
`pull_policy: always` on the service so `up -d` cannot silently run a stale local
`:latest`.

---

## Verified clean (no finding)

- **HARD-02 restructure** (`server.js:4364-4392`): every path of the IIFE returns a
  value, `handleRestoreRunOutcome` always returns a boolean
  (`server.js:4415, 4420, 4454`), the 156-03 `logWarn` + best-effort re-land is
  preserved verbatim, and `test/restore-overwrite.test.mjs` passes 40/40.
- **HARD-01 driver edit** (`.planning/milestones/v3.23-phases/156-…/diagnostics/driver.mjs`):
  no executable reference to `SERVER_PATCH_TEMPLATE` remains (lines 100 and 106
  are comments, line 676 is the sealed evidence string), so no `ReferenceError`;
  the edit is −27/+9 and leaves the sealed `serverPatchNote` byte-identical.
- **MAIL_REPLY_TO is genuinely implemented** (`mailer.js:278-279`) with the header
  emitted at all seven sites (`mailer.js:621, 762, 858, 999, 1149, 1244, 1330`);
  the three new behavior tests pass.
- **Lint/format**: eslint and prettier clean on all seven changed files.

---

_Reviewed: 2026-12-09T00:37:25Z_
_Reviewer: gsd-code-reviewer (adversarial pass)_
_Depth: deep_