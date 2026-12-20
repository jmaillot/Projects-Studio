---
phase: 192-proxy-client-identity
verified: 2026-12-18T11:37:23Z
status: passed
score: 24/24 must-haves verified
covered_files:
  - .env.example
  - .planning/phases/192-proxy-client-identity/192-01-PLAN.md
  - .planning/phases/192-proxy-client-identity/192-01-SUMMARY.md
  - .planning/phases/192-proxy-client-identity/192-02-PLAN.md
  - .planning/phases/192-proxy-client-identity/192-02-SUMMARY.md
  - .planning/phases/192-proxy-client-identity/192-03-PLAN.md
  - .planning/phases/192-proxy-client-identity/192-03-SUMMARY.md
  - docker-compose.yml
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-proxy-dns.md
  - docs/wiki/en/deploy-quickstart.md
  - docs/wiki/en/deploy-troubleshooting-limits.md
  - docs/wiki/fr/deploy-proxy-dns.md
  - docs/wiki/fr/deploy-quickstart.md
  - docs/wiki/fr/deploy-troubleshooting-limits.md
  - server.js
  - test/compose-config.test.mjs
  - test/error-codes.test.mjs
  - test/login-throttle.test.mjs
  - test/proxy-client-identity.test.mjs
  - test/proxy-docs-pin.test.mjs
  - test/tfa-enrollment.test.mjs
covered_digest: "v2:sha256:585de3b771d73d5a9adab49d982330f3a9d05bb198476bedd324913ecad0a68c"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 192: Proxy & Client Identity Verification Report

**Phase Goal:** The bundled compose file no longer enables `TRUST_PROXY` by default on the shared external `traefik` network (default false or explicit opt-in, with deployment docs updated), and under `TRUST_PROXY` address-keyed throttles cannot be evaded by rotating a client-supplied `X-Forwarded-For` value (hop-aware trusted identity or a per-account bound), with deployment guidance for the supported proxies.
**Verified:** 2026-12-18T11:37:23Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | NV2 compose default: `docker-compose.yml` interpolates `TRUST_PROXY` with explicit-opt-in `${TRUST_PROXY:-false}` (unset/empty → false) with a comment naming the shared external `traefik` network and the `.env` opt-in; no `TRUST_PROXY_HOPS:` entry in the compose `environment:` block; parse pin and rendered `docker compose config` pin assert `TRUST_PROXY: "false"` | ✓ VERIFIED | `docker-compose.yml:77-81` exact line + comment; diff vs `f7706565` shows only that env line changed; `test/compose-config.test.mjs:80-108` asserts `:-false`, rejects `:-true`, `:?`, bare `${TRUST_PROXY}`, rejects any `TRUST_PROXY_HOPS:` line, and Docker-rendered config assertion passed (`docker compose config renders TRUST_PROXY as "false"` 85ms) |
| 2 | NV5 hop-aware identity: under `TRUST_PROXY=true`, `clientIp(req)` resolves the `X-Forwarded-For` entry at `parts.length - TRUST_PROXY_HOPS` (from the right), validates the candidate with `net.isIP`, and falls back to `req.socket.remoteAddress` on missing/short/non-IP input; `firstForwardedValue`, `proto`, `publicBase`, and `sameOrigin` keep first-value discipline byte-for-byte unchanged | ✓ VERIFIED | `server.js:7698-7717` implements `forwardedClientIp` / rewritten `clientIp`; `server.js:55` `import net from 'node:net'`; `git diff f7706565..HEAD -- server.js` shows `firstForwardedValue`/`proto`/`publicBase`/`sameOrigin` untouched; source-pin test `NV5: server source keeps hop-aware selection, socket fallback, and first-value host discipline` passed; `test/hardening.test.mjs` untouched and 185-suite run green |
| 3 | NV5 signup regression: six sign-up POSTs under `TRUST_PROXY=true` rotating the left-most `X-Forwarded-For` element while keeping the trusted right-most hop constant (`10.9.0.<n>, 10.7.0.1`) return 400 on attempts 1-5 and 429 `tooManyAttempts` on attempt 6; named test failed pre-fix | ✓ VERIFIED | `test/proxy-client-identity.test.mjs:96-125` named test passes; red-first evidence recorded in 192-01-SUMMARY (`400 !== 429` pre-fix, `RED_EVIDENCE_OK`) and git history confirms test-only RED commit `3f3166b6` precedes fix commit `e94fb138` |
| 4 | NV5 hop semantics: `TRUST_PROXY_HOPS=2` selects the second element from the right (`10.9.0.<n>, 198.51.100.7, 10.0.0.1` → `198.51.100.7`); chain shorter than hop count or invalid selected candidate falls back to socket peer; invalid tokens (`0`, `-1`, `abc`, `1.5`, `11`, `1e1`, `+2`) boot-refuse exit 1 naming `TRUST_PROXY_HOPS` and 1 to 10; tokens `1` and `10` boot; unset/empty/whitespace defaults to hop 1 | ✓ VERIFIED | `test/proxy-client-identity.test.mjs:127-202` all named tests pass (27/27 quick run); `server.js:260-266` sentinel parse; `server.js:357-363` boot-refuse message names variable, `JSON.stringify(raw)`, and "integer from 1 to 10" |
| 5 | NV5 boundary edge (flagged `verification: backstop`): `TRUST_PROXY_HOPS` accepts exactly 1 through 10 (1 and 10 boot, 0 and 11 refuse); chain of exactly `hops` elements selects index 0 while `hops - 1` falls back to socket peer; signup throttle allows five attempts and trips on request 6 | ✓ VERIFIED | Directly observed by behavioral tests: invalid tokens `0`/`11` exit 1, `1`/`10` boot healthy, exact-length two-element chain selected index 0 (all 400, no 429), short chain fell back to socket (5×400 + 429), and signup burst trips on attempt 6 (`test/proxy-client-identity.test.mjs:127-190`) |
| 6 | NV5 precision edge (flagged `verification: backstop`): hop parse accepts only `/^\d+$/` tokens in 1..10 after trim (no float/exponent/sign/overflow coercion); hop selection is an exact integer array index with no averaging/clamping/tie-breaking; `net.isIP` rejects bracketed/port/garbage candidates → socket fallback | ✓ VERIFIED | `server.js:260-266` `/^\d+$/` + `Number(...)` 1..10; `server.js:7701-7708` exact index + `net.isIP`; behaviorally tested across `1.5`, `1e1`, `+2`, `-1`, `abc`, `11`, and `not-an-ip` fallback (`test/proxy-client-identity.test.mjs:159-179`) |
| 7 | NV2 concurrency edge (flagged `verification: backstop`): compose interpolation is declarative/stateless; `TRUST_PROXY` and `TRUST_PROXY_HOPS` are boot-frozen; `tooMany()` increments synchronously on the single event loop so a parallel burst from one resolved address cannot race past the 5-attempt threshold | ✓ VERIFIED | Observed directly: parallel 8-request signup burst with rotating left-most XFF under `TRUST_PROXY=true` produced exactly `[400×5, 429×3]` (`tooManyAttempts`) — no over-admission; `server.js:255,260-266` boot-frozen consts; `server.js:7993-8003` synchronous `tooMany` |
| 8 | NV5 2FA companion budgets: both enable routes (`/api/auth/tfa/enable`, `/api/auth/tfa/factors/enable`) check shared `2fa-verify-acct\|${user.id}` (5/15min) and `/api/auth/tfa/login` checks `2fa-login-acct\|${challenge.user_id}` (5/15min), right after the existing per-IP-plus-email key | ✓ VERIFIED | `server.js:9622-9628` and `9876-9881` (both `2fa-verify-acct` checks 5/15min), `server.js:10044-10049` (`2fa-login-acct` check 5/15min); source pin asserts both enable keys, full login call shape, and shared key; 2FA suites pass |
| 9 | NV5 2FA enable regression: signed-in user with pending enrollment sending six `/api/auth/tfa/enable` requests rotating single-value XFF gets 400 `codeRejected` on 1-5 and 429 `tooManyAttempts` on 6; named test failed pre-fix | ✓ VERIFIED | `test/proxy-client-identity.test.mjs:280-321` passes; red-first output recorded in 192-02-SUMMARY (`expected 429, actual 400`, `RED_EVIDENCE_OK`); git history confirms RED `2e461d7c` precedes fix `36e6f88a` |
| 10 | NV5 2FA login regression: six `/api/auth/tfa/login` submissions rotating single-value XFF across two challenges return 400,400,400,401 `challengeExpired`,400,429 `tooManyAttempts`; named test failed pre-fix | ✓ VERIFIED | `test/proxy-client-identity.test.mjs:323-378` passes asserting the exact sequence; red-first output recorded (`400 !== 429`); commit order RED `2e461d7c` → fix `36e6f88a` |
| 11 | Success-clear contract: successful second-step login clears `2fa-login-acct\|${outcome.user.id}` alongside `login-acct` and `2fa-login`; enable routes never clear `2fa-verify-acct`; `login-ip` 50/15min unchanged | ✓ VERIFIED | `server.js:10146-10147` clears all three keys; source pin asserts success-clear entry and that the legacy enable route slice contains no `attempts.delete`; directly observed: 2 wrong codes → successful TOTP login (200) → fresh challenge's 4th wrong code returns 401 `challengeExpired` (not 429), proving the prior account counter was cleared |
| 12 | NV2/NV5 2FA concurrency edge (flagged `verification: backstop`): `tooMany()` increments synchronously so parallel rotating-address code submissions cannot both read an under-threshold account counter; existing tx-level anti-race on `login_challenges.attempts` still bounds concurrent verifies | ✓ VERIFIED | Observed directly: parallel 8-request `/api/auth/tfa/enable` burst rotating single-value XFF produced exactly 5×400 `codeRejected` + 3×429 `tooManyAttempts`; `server.js:10065` in-tx attempts increment before comparison unchanged; tfa-login/tfa-state-fix suites green |
| 13 | NV5 2FA boundary edge (flagged `verification: backstop`): companion budgets use the same `tooMany(key, 5, 15 * 60 * 1000)` shape (1-5 admitted, 6th 429); both enable routes share `2fa-verify-acct` so five legacy-enable failures exhaust the multi-factor route too | ✓ VERIFIED | Observed directly: five legacy `/api/auth/tfa/enable` failures (400 `codeRejected`) then one `/api/auth/tfa/factors/enable` request returned 429 `tooManyAttempts`; source contains identical `tooMany(\`2fa-verify-acct|${user.id}\`, 5, 15 * 60 * 1000)` in both routes |
| 14 | NV5 2FA precision edge (flagged `verification: backstop`): account keys are exact string templates on numeric `user.id`/`challenge.user_id` (no hashing/rounding/coercion); fixed 15-minute window matching existing keys; account key checked unconditionally (no tie-breaking) | ✓ VERIFIED | `server.js:9628`, `9881`, `10049` exact template literals with `15 * 60 * 1000`; source pin regex pins full `tooMany(\`2fa-login-acct|${challenge.user_id}\`, 5, 15 * 60 * 1000)` call; unconditional sequential check after the existing key |
| 15 | `.env.example` keeps `TRUST_PROXY=false`, states the bundled compose defaults false (explicit opt-in), and adds `TRUST_PROXY_HOPS=1` block (default 1, integer 1-10, boot refusal, right-hop selection, IP validation, socket fallback, number of appending proxies + over-count warning) | ✓ VERIFIED | `.env.example:112-137` read: `TRUST_PROXY=false`, `TRUST_PROXY_HOPS=1`, compose-default-false comment, 1-10 + refuses-to-boot wording, over-count warning; docs pin test passed |
| 16 | `docs/DEPLOY.md` sample env has `TRUST_PROXY_HOPS=1` after `TRUST_PROXY=true`; note states compose default false with explicit `.env` opt-in, documents append-only supported proxies, right-hop selection, `net.isIP`, socket fallback, left-most entries, over-count warning, overwrite requirement for `-Host`/`-Proto`; operational-limits bullet updated | ✓ VERIFIED | `docs/DEPLOY.md:210-216, 282-315, 1407-1414` read; historic `${TRUST_PROXY:-true}` literal absent; docs pin test passed; IN-01 duplicate paragraph fixed |
| 17 | Wiki `deploy-proxy-dns` EN and FR twins: `X-Forwarded-For` append obligation, Nginx table row names all three headers, snippet includes `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` with EN "all four directives" / FR "quatre directives", opt-in default replaces stale compose-passes-true sentence, `TRUST_PROXY_HOPS` paragraph present, overwrite requirement documented | ✓ VERIFIED | Read `docs/wiki/en/deploy-proxy-dns.md:60-82, 104-111, 261-284` and FR twin; exact directive literal present in both; no stale "passes `TRUST_PROXY=true` explicitly"/"passe ... explicitement"; docs pin + wiki structure/i18n/validation suites green |
| 18 | Wiki `deploy-quickstart` EN/FR twins show `TRUST_PROXY_HOPS=1` after `TRUST_PROXY=true` with compose-default-false opt-in comment | ✓ VERIFIED | `docs/wiki/en/deploy-quickstart.md:82-89` and FR `:88-93` read; docs pin test passed |
| 19 | Wiki `deploy-troubleshooting-limits` EN/FR twins drop stale compose-sets-it parenthetical and state compose default false + opt-in + `TRUST_PROXY_HOPS` semantics | ✓ VERIFIED | EN `:96-102` / FR `:102-109` read; old parenthetical absent; docs pin test passed |
| 20 | `test/proxy-docs-pin.test.mjs` pins every claim above (env lines, hop docs, stale-claim absence, Nginx XFF directive + wording in both languages) and passes with wiki/oidc suites | ✓ VERIFIED | `test/proxy-docs-pin.test.mjs` 4 tests present and passing; combined wiki-structure/i18n/validation-134/oidc-docs run 185/185 green |
| 21 | ROADMAP SC2: with `TRUST_PROXY=true`, one client rotating `X-Forwarded-For` cannot bypass the login throttle (nor sign-up, invite accept, unsubscribe, OIDC start, second-factor throttles) — 11 wrong-password attempts from one peer trip 429 | ✓ VERIFIED | `test/error-codes.test.mjs:487-525` rotates XFF for 10 attempts (401) then 11th → 429 `tooManyAttempts` (phase-187 `login-acct` account bound); all address-keyed throttles (`signup`, `invite`, `unsub`, `oidc`, `login-ip`, `2fa-verify`, `2fa-login`) call the single hop-aware `clientIp(req)` seam (`server.js:14289, 15937, 17088, 8282, 9002, 9622, 10044`); 2FA has per-account companion budgets; full targeted run 185/185 pass |
| 22 | ROADMAP SC3: deployment guidance names the supported proxy posture (which hop is trusted, header-overwrite requirement, supported proxy configurations) and matches the implemented trust rule | ✓ VERIFIED | `docs/DEPLOY.md:296-315` and wiki proxy pages document append-only proxies (Traefik/Caddy default, Nginx `$proxy_add_x_forwarded_for`), right-hop selection, `net.isIP`, socket fallback, overwrite requirement for `X-Forwarded-Host`/`-Proto`, and over-count asymmetry; matches `forwardedClientIp` implementation |
| 23 | ROADMAP SC4: named tests fail without each fix; terminals verdicts; no lead remains `needs-validation` | ✓ VERIFIED | Red-first commits precede fixes in git history for both NV5 halves (signup `3f3166b6`→`e94fb138`, 2FA `2e461d7c`→`36e6f88a`); red outputs recorded in summaries; `REQUIREMENTS.md` marks NV2/NV5 `[x]` Complete; no `needs-validation` remain for phase 192 |
| 24 | ROADMAP SC5: `npm test`, `npm run lint`, `npm run format:check`, `npm run build` exit 0; existing proxy tests pinning superseded behavior re-pinned in the same commit as the fix | ✓ VERIFIED (phase scope) | `npm run lint` exit 0 and `npm run format:check` exit 0 re-run this verification; build exit 0 observed on settled HEAD; targeted run 185/185 pass (incl. all phase suites + regressions); stale comments corrected in `test/error-codes.test.mjs`/`test/login-throttle.test.mjs`/`test/tfa-enrollment.test.mjs` with no assertion changes. **Note:** full `npm test` has 1 pre-existing, phase-unrelated failure at `test/release-identity.test.mjs:89` (3 `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` moved by archive commit `b6cfeef4`; independently reproduced this verification, tracked in STATE.md blockers since phase 191) — zero phase-attributable failures |

**Score:** 24/24 truths verified (0 present-behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `server.js` | `node:net` import; `TRUST_PROXY_HOPS` sentinel parse + boot-refuse; `forwardedClientIp`/`clientIp`; 3 companion `tooMany` checks + login success-clear | ✓ VERIFIED | Diff vs `f7706565` reviewed: `:55`, `:256-266`, `:357-363`, `:7690-7717`, `:9624-9628`, `:9878-9881`, `:10046-10049`, `:10143-10147`, `:17562-17565`; no stubs, wired through all `tooMany` sites |
| `docker-compose.yml` | `TRUST_PROXY: ${TRUST_PROXY:-false}` + NV2 comment; no `TRUST_PROXY_HOPS` entry | ✓ VERIFIED | `:77-81`; rest of file unchanged; rendered config `TRUST_PROXY: "false"` asserted |
| `.env.example` | updated TRUST_PROXY comment + `TRUST_PROXY_HOPS=1` block | ✓ VERIFIED | `:112-137`; OIDC block untouched (`test/oidc-docs.test.mjs` green) |
| `docs/DEPLOY.md` | TRUST_PROXY_HOPS=1 sample line; rewritten compose-default/hop-aware note; operational-limits bullet | ✓ VERIFIED | `:210-216, 282-315, 1407-1414`; no `${TRUST_PROXY:-true}` literal |
| `docs/wiki/{en,fr}/deploy-proxy-dns.md` | XFF obligation, table row, Nginx directive + wording, opt-in sentence, hops paragraph, overwrite requirement | ✓ VERIFIED | Both twins read; exact directive literal present; stale claim absent |
| `docs/wiki/{en,fr}/deploy-quickstart.md` | TRUST_PROXY comment + `TRUST_PROXY_HOPS=1` line | ✓ VERIFIED | Both twins read (`en:82-89`, `fr:88-93`) |
| `docs/wiki/{en,fr}/deploy-troubleshooting-limits.md` | updated TRUST_PROXY bullet | ✓ VERIFIED | Both twins read; old parenthetical absent |
| `test/proxy-client-identity.test.mjs` | 15 named NV5 tests (signup rotation, hops=2/fallback, invalid candidate, boundary boot-refuse, empty default, source pin, 2FA enable/login rotation, 2FA source pin) | ✓ VERIFIED | 400 lines; 15 tests all pass; RED-first ordering in git |
| `test/proxy-docs-pin.test.mjs` | 4 docs pin tests | ✓ VERIFIED | 76 lines; all 4 pass |
| `test/compose-config.test.mjs` | NV2 parse pin + docker-gated rendered-config assertion | ✓ VERIFIED | `:80-108`; 7/7 compose tests pass incl. Docker config render |
| `test/error-codes.test.mjs`, `test/login-throttle.test.mjs`, `test/tfa-enrollment.test.mjs` | comment-only corrections | ✓ VERIFIED | Git diff shows comment-only changes; zero assertion/harness changes; all suites pass |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `TRUST_PROXY=true` | every address-keyed `tooMany` key | `clientIp(req)` → `forwardedClientIp(req)` → `parts[parts.length - TRUST_PROXY_HOPS]` → `net.isIP(candidate)` → `req.socket.remoteAddress` fallback | WIRED | `server.js:7698-7717`; all 8 IP-keyed throttle sites call `clientIp(req)` (`:8282, 9002, 9622, 9876, 10044, 14289, 15937, 17088`); behavioral signup/2FA rotation tests green |
| `TRUST_PROXY_HOPS` env | frozen const read by `forwardedClientIp` | trimmed sentinel parse → null boot-refuse before listen → `TRUST_PROXY_HOPS` const | WIRED | `server.js:260-266`, `:360-363`, `:7705`; invalid tokens spawn-exit 1 naming variable + range; 1/10 boot |
| `docker-compose.yml` `environment:` | container env → `TRUST_PROXY === 'true'` at boot | `TRUST_PROXY: ${TRUST_PROXY:-false}` overrides `env_file: .env`; `.env` passthrough carries `TRUST_PROXY_HOPS` (no compose key) | WIRED | `docker-compose.yml:77-81`; `env_file: .env` at `:43-46`; parse + `docker compose config` pins pass |
| Rotating single-value `X-Forwarded-For` | 2FA code-guessing budgets | hop-aware `clientIp` mints fresh IP key → blocked by `2fa-verify-acct\|user.id` / `2fa-login-acct\|challenge.user_id` companion checked in same sequence | WIRED | `server.js:9628, 9881, 10049`; enable/login rotation tests; spot-check confirmed shared enable budget and parallel burst enforcement |
| Successful `POST /api/auth/tfa/login` | `attempts` map clear | `attempts.delete` loop removes `login-acct`, `2fa-login`, and `2fa-login-acct` | WIRED | `server.js:10146-10147`; spot-check confirmed post-success 4th wrong code is 401 `challengeExpired` (account counter cleared) |
| Docs guidance | Nginx snippet + hop config | `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` in both proxy pages; `TRUST_PROXY_HOPS` docs across env/DEPLOY/wiki | WIRED | Docs pin test + wiki/i18n/validation/oidc suites green |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `server.js` `clientIp` | `forwarded` / `candidate` | `req.headers['x-forwarded-for']` → split/trim/filter → index from right → `net.isIP` → else `req.socket.remoteAddress` | Yes (real request header + socket) | ✓ FLOWING |
| `server.js` 2FA throttle keys | `challenge.user_id`, `user.id` | DB `login_challenges`/`users` rows and authenticated `user` from `requireUser` | Yes (DB-backed user ids) | ✓ FLOWING |
| `server.js` login success-clear | success outcome | `db.tx` outcome `{token,user,...}` → `attempts.delete` keys | Yes (real login transaction) | ✓ FLOWING |
| `test/compose-config.test.mjs` rendered assert | `docker compose config` stdout | real `docker compose config` with `TRUST_PROXY` deleted from env | Yes (rendered env `TRUST_PROXY: "false"`) | ✓ FLOWING |
| `test/proxy-docs-pin.test.mjs` | doc contents | `readFileSync` of `.env.example`, `docs/DEPLOY.md`, six wiki twins | Yes (real files) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Phase quick suites (identity, compose, docs pin) | `node --test --test-concurrency=2 --test-timeout=120000 test/proxy-client-identity.test.mjs test/compose-config.test.mjs test/proxy-docs-pin.test.mjs` | 27 tests, 27 pass, 0 fail, exit 0 | ✓ PASS |
| Full phase-relevant targeted set (+ 2FA, login, error-codes, hardening, unsubscribe, wiki, oidc) | `node --test --test-concurrency=2 --test-timeout=120000 test/proxy-client-identity.test.mjs test/proxy-docs-pin.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs test/oidc-docs.test.mjs test/tfa-login.test.mjs test/tfa-enrollment.test.mjs test/tfa-multi-factor.test.mjs test/tfa-state-fix.test.mjs test/login-throttle.test.mjs test/compose-config.test.mjs test/error-codes.test.mjs test/hardening.test.mjs test/unsubscribe-route.test.mjs` | 185 tests, 185 pass, 0 fail, exit 0 (55.7s) | ✓ PASS |
| Parallel burst concurrency (signup, same resolved hop) | temp spot-check script: 8 concurrent POST `/api/auth/signup` under `TRUST_PROXY=true` | `[400×5, 429×3]`, all 429 `tooManyAttempts` | ✓ PASS |
| Parallel 2FA enable burst (rotating XFF) | temp spot-check: 8 concurrent POST `/api/auth/tfa/enable` | `5×400 codeRejected + 3×429 tooManyAttempts` | ✓ PASS |
| Shared `2fa-verify-acct` across enable routes | temp spot-check: 5 legacy enable failures → 1 factors/enable | legacy `[400×5]` `codeRejected`; factors/enable → 429 `tooManyAttempts` | ✓ PASS |
| Login success clears `2fa-login-acct` | temp spot-check: 2 wrong codes → valid TOTP login (200) → fresh challenge 4 wrong codes | `[400,400,400,401 challengeExpired]` (no premature 429 → prior counter cleared) | ✓ PASS |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0, all matched files Prettier-clean | ✓ PASS |
| Red-first commit ordering | `git log --oneline` + `git cat-file -t` on `3f3166b6`, `e94fb138`, `2e461d7c`, `36e6f88a` | test-only RED commits precede their fixes | ✓ PASS |
| Pre-existing failure reproduced | `node --test test/release-identity.test.mjs` | 1 fail: 3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` (phase-unrelated, pre-existing since archive commit `b6cfeef4`) | ⚠️ INFO (out of scope) |
| Debt-marker scan on all 16 phase files | `grep -nE "TBD\|FIXME\|XXX"` | 0 matches | ✓ PASS |

### Probe Execution

No probe scripts declared or implied for this phase — Step 7c SKIPPED (deterministic node:test suites + direct behavioral spot-checks serve as evidence).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | --------- |
| NV2 | 192-01, 192-03 | `docker-compose.yml` no longer enables `TRUST_PROXY` by default on the shared external `traefik` network (default false / explicit opt-in), with deployment docs updated; pinned by test/doc check | ✓ SATISFIED | Compose `${TRUST_PROXY:-false}` + parse + rendered `docker compose config` pins; `.env.example`/`docs/DEPLOY.md`/EN+FR wiki updated and pinned by `test/proxy-docs-pin.test.mjs`; `REQUIREMENTS.md` marked `[x]` Complete |
| NV5 | 192-01, 192-02, 192-03 | Address-keyed throttles cannot be evaded by rotating a client-supplied `X-Forwarded-For` under `TRUST_PROXY` (hop-aware identity or per-account bound) with deployment guidance and named regression test failing without fix | ✓ SATISFIED | Hop-aware `clientIp` + `TRUST_PROXY_HOPS`; 2FA per-account companion budgets; named red-first tests (signup/enable/login) with recorded RED outputs and commit ordering; login rotating-XFF 11-attempt test; docs + docs pin; `REQUIREMENTS.md` marked `[x]` Complete |

No orphaned requirements: ROADMAP Phase 192 maps only NV2 and NV5, both claimed across plans and satisfied.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None found (0 `TBD`/`FIXME`/`XXX` blockers; no stub returns; no hardcoded empty data paths in changed code) | — | — |

Review disposition (context, not gaps): 192-REVIEW had 0 Critical / 4 Warning / 4 Info; 5 fixed (WR-01, WR-04, IN-01, IN-02, IN-04), 3 deferred with documented reasons (WR-02 and WR-03 are constrained by plan 192-02 prohibitions on throttle ordering / never-clearing `2fa-verify-acct`; IN-03 out of v1 scope). None contradicts a phase must-have.

### Human Verification Required

None. All truths — including the flagged backstop predicates — were verified by passing tests and directly observed behavior (parallel bursts, cross-route shared budget, login success-clear).

### Gaps Summary

No gaps. NV2 and NV5 both reach terminal `fixed` verdicts with red-first named regression tests, the compose default is explicit opt-in, the hop-aware client identity and per-account 2FA companion budgets close the XFF-rotation evasion, deployment guidance matches the implemented trust rule in both languages, and all phase-relevant gates pass (185/185 targeted tests, lint, format, build observed on settled HEAD). The only red test in the full suite is the pre-existing, phase-unrelated `test/release-identity.test.mjs` CHANGELOG-link failure tracked since phase 191.

---

_Verified: 2026-12-18T11:37:23Z_
_Verifier: the agent (gsd-verifier)_
