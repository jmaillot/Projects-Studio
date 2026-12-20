# Phase 192: Proxy & Client Identity - Research

**Researched:** 2026-12-18
**Domain:** Proxy trust boundary, client-identity resolution, rate-limit keying (Node HTTP server + Docker Compose deployment + operator docs)
**Confidence:** HIGH (every in-repo claim below was read verbatim this session; external proxy behaviour cited from official docs; two design-choice/regression-risk assumptions logged in the Assumptions Log)

## Summary

Phase 192 closes two needs-validation leads from `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (read-only evidence, never modify):

- **NV2** — `docker-compose.yml:77` ships `TRUST_PROXY: ${TRUST_PROXY:-true}`, so the bundled Traefik deployment trusts `X-Forwarded-*` by default whenever `.env` omits `TRUST_PROXY` — on a shared external `traefik` network where any co-attached workload can dial `projects-studio:8080` directly (`docker-compose.yml:104-108`, `server.js:209` `HOST` default `0.0.0.0`). The code default and `.env.example` are already `false` (`server.js:252`, `.env.example:118`); the compose interpolation is the one remaining default-true door, and the docs still advertise `${TRUST_PROXY:-true}` as intentional.
- **NV5** — `clientIp(req)` (`server.js:7669-7672`) returns the **first (left-most)** comma-separated `X-Forwarded-For` element under `TRUST_PROXY`. Every proxy in the docs appends to `X-Forwarded-For` (nginx `$proxy_add_x_forwarded_for`, Caddy default, Traefik default `notAppendXForwardedFor: false`), making the left-most element the **client-supplied** value. Rotating it per request mints a fresh address-keyed throttle budget. Phase 187 already gave login an account-bound second stage (`login-acct|...`, `server.js:8978-8979`), so the live exposure is the remaining IP-keyed calls: `oidc|ip` (8237), `2fa-verify|ip|email` (9576, 9825), `2fa-login|ip|email` (9989), `signup|ip` (14226), `invite|ip` (15874), `unsub|ip` (17025) — plus the failure-consumed `login-ip|ip` stage (8957). The audit's evidence line for `test/error-codes.test.mjs:484` ("11 x 401") predates phase 187 and is stale at HEAD (see Pitfall 12).

**Primary recommendation:**

1. **NV5 — hop-aware `clientIp` + account-bound companion keys for 2FA.** Add `node:net` and a new env `TRUST_PROXY_HOPS` (integer 1–10, default 1, empty = 1, invalid = boot-refuse). Under `TRUST_PROXY`, select the `X-Forwarded-For` element at `parts.length - TRUST_PROXY_HOPS` (the right-most hop added by trusted proxies is at the end; the client identity sits `TRUST_PROXY_HOPS` from the right), validate with `net.isIP`, and **fall back to `req.socket.remoteAddress`** on missing/short/invalid input. Keep `firstForwardedValue` first-value discipline for `X-Forwarded-Proto`/`X-Forwarded-Host` untouched (HARD-05 pins it). Add `2fa-verify-acct|${user.id}` and `2fa-login-acct|${challenge.user_id}` (same 5/15 min budgets) next to the existing IP keys, and add `2fa-login-acct|` to the success-clear list at `server.js:10084`.
2. **NV2 — flip the compose default to explicit opt-in.** Change `docker-compose.yml:77` to `TRUST_PROXY: ${TRUST_PROXY:-false}` (plus a short comment), update `.env.example`, `docs/DEPLOY.md`, and the six EN/FR wiki pages (`deploy-proxy-dns`, `deploy-quickstart`, `deploy-troubleshooting-limits`); add `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` to both Nginx snippets and document `TRUST_PROXY_HOPS` + supported-proxy posture.
3. **Pins.** Add a compose parse/config pin in `test/compose-config.test.mjs`, a docs pin file (`test/proxy-docs-pin.test.mjs`), and red-first named regression tests in `test/proxy-client-identity.test.mjs` that fail on HEAD and pass with the fix. Zero new runtime dependencies.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|--------------|----------------|-----------|
| Compose env default (`TRUST_PROXY` opt-in) | Deployment / config (`docker-compose.yml`, `.env.example`) | Docs | Compose interpolation (`${TRUST_PROXY:-false}`) is the only place the default-true trust grant is granted to network peers; the code default is already false. |
| Forwarded-header trust boundary | API / Backend (`server.js` env parse + boot-refuse) | Deployment | `TRUST_PROXY` and `TRUST_PROXY_HOPS` are read once at boot (`server.js:252`, env block 224-343); config typos must fail closed. |
| Client-identity resolution (`clientIp`) | API / Backend (`server.js:7669-7672` helper region) | — | Single helper feeds all 52 `clientIp(req)` call sites (throttle keys, session `ip` column, audit_log rows, operator logs). Fixing it centrally covers every address-keyed throttle. |
| Address-keyed throttle keying | API / Backend (`tooMany`, `server.js:7944-7958`) | — | Existing in-memory `attempts` Map; no new infrastructure, no external store. |
| 2FA account-bound companion budget | API / Backend (`server.js:9576`, `9825`, `9989`, success-clear `10084`) | — | Defense-in-depth for second factor across multiple source addresses; mirrors the login two-stage pattern from phase 187. |
| Proxy header guidance (`X-Forwarded-For` append/overwrite, hops) | Docs (`docs/DEPLOY.md`, `docs/wiki/{en,fr}/deploy-*.md`, `.env.example`) | — | The decisive proxy behaviour lives in operator config outside the repo; docs must name the supported posture (append or overwrite). |
| Regression + doc/compose pins | Test harness (`test/*.test.mjs`) | — | Existing conventions: `node:test`, real server via `test/helpers/server.mjs`, source pins in `test/compose-config.test.mjs` / `test/unsubscribe-route.test.mjs`. |

## Project Constraints (from AGENTS.md)

From `/home/jmaillot/Projects/Projects-Studio/AGENTS.md` (read this session, lines 1-40):

1. **Release tagging (mandatory for code-bearing pushes).** `.planning`-only pushes are exempt; **any change outside `.planning/` is code-bearing** — this phase changes `server.js`, `docker-compose.yml`, `.env.example`, `docs/`, `test/` → code-bearing. After pushing to `main`, create **one new tag before the session ends** from the latest tag (`git tag --list 'v*' --sort=-v:refname | head -1`; currently `v3.30.2`), tag by **explicit commit SHA** (never `HEAD~1`), keep `package.json` `version` in sync (currently `3.30.2`), push the tag, and confirm `docker-publish` ran via `gh run list --repo jmaillot/Projects-Studio --limit 1` (AGENTS.md:3-40).
2. **Phase gate (zero new runtime deps).** `npm test`, `npm run lint`, `npm run format:check`, `npm run build` must all exit 0; `package.json` `dependencies` must not grow (`@office-kit/xlsx`, `pg`, `web-push` only — read at `package.json:51-55`).
3. **Docs updated at phase end.** Wiki pages are bilingual (EN + FR twins); `docs/` and `README.md` are in `.prettierignore`, so `format:check` does not police markdown, but JS edits must satisfy prettier (`printWidth: 160`, `singleQuote: true`, trailing commas — `.prettierrc.json`).
4. **No opportunistic fixes.** Only the phase scope: do not refactor `firstForwardedValue`/`proto`/`sameOrigin`, do not add strict token validation to `TRUST_PROXY` (its `=== 'true'` parse at `server.js:252` is existing behaviour), do not restructure compose networking.
5. **Security audit reminder (global AGENTS.md).** This phase touches `server.js` security surface (throttle logic); the global instruction is to remind the user once at session end that a one-shot semgrep audit is recommended (`npx semgrep --config auto`) — do **not** install or run it automatically.
6. **Definition of done (global AGENTS.md).** Every verification command run must be cited with its result; re-read the diff before declaring done.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NV2 | the bundled compose file no longer enables `TRUST_PROXY` by default on the shared external `traefik` network (default false or explicit opt-in), with deployment docs updated; pinned by test/doc check. Or accepted-risk with observed rationale. | Compose line identified (`docker-compose.yml:77` `TRUST_PROXY: ${TRUST_PROXY:-true}`); `.env.example:118` already `TRUST_PROXY=false`; docs inventory with exact line spans in `docs/DEPLOY.md` (`207-212`, `276-288`, `1380-1383`), `docs/wiki/en|fr/deploy-proxy-dns.md` (`60-65`, `95-102`, `249-255` / `63-66`, `98-105`, `258-265`), `deploy-quickstart.md` (`82-84` / `86-89`), `deploy-troubleshooting-limits.md` (`96-99` / `102-107`); compose parse/config pin pattern at `test/compose-config.test.mjs:33-80`; doc pin location precedent `test/wiki-validation-134.test.mjs:313-333`. |
| NV5 | address-keyed throttles (login, sign-up, invite accept, unsubscribe, OIDC start, second factor) cannot be evaded by rotating a client-supplied `X-Forwarded-For` value under `TRUST_PROXY` — hop-aware trusted identity or a per-account bound — with deployment guidance for the supported proxies and a named regression test failing without the fix. Or accepted-risk with observed rationale. | `clientIp` at `server.js:7669-7672` (first XFF value) and `firstForwardedValue` at `7617-7620`; complete list of 8 `tooMany(...clientIp(req))` sites (`8237`, `8957`, `9576`, `9825`, `9989`, `14226`, `15874`, `17025`); login two-stage precedent `8957` + `8978-8979` + success-clear `9002`; 2FA routes `9571-9577`, `9819-9826`, `9976-9990`, success-clear list `10084`; boot-refuse precedent `server.js:328-342`; test harness `test/helpers/server.mjs`; existing single-value XFF harnesses preserved (`test/login-throttle.test.mjs:44-60`, `test/error-codes.test.mjs:460-517`); `net.isIP` behaviour verified via node shell (bracketed/port forms rejected); proxy append/overwrite behaviour cited from Nginx/Caddy/Traefik official docs. |

## Standard Stack

### Core

| Library / Tool | Version (verified this session) | Purpose | Why Standard |
|----------------|----------------------------------|---------|--------------|
| Node.js built-in `node:net` (`net.isIP`) | Node `v24.21.0` (`node --version`); `engines.node: ">=24"` (`package.json`) | Validate each XFF candidate is a real IPv4/IPv6 literal | Zero dependency; `net.isIP` returns `4`/`6`/`0` — verified: accepts `10.0.0.1`, `::1`, `2001:db8::1`, `::ffff:127.0.0.1`; rejects `[::1]`, `10.0.0.1:8080`, `not-an-ip`, `''`. |
| Node.js built-in `node:http` | Node `v24.21.0` | Existing server; `req.headers['x-forwarded-for']`, `req.socket.remoteAddress` | Already imported (`server.js:51`). |
| Node.js built-in `node:test` | Node `v24.21.0`; script `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json`) | Regression + doc pins | Project's only test runner; no framework install. |
| Docker Compose (existing, test-time only) | Docker `29.10.2`, Compose `v5.8.1` (verified via `docker --version`, `docker compose version`) | Optional `docker compose config` assertions in `test/compose-config.test.mjs` (skip when absent) | Existing pattern in `test/compose-config.test.mjs:45-80`. |

### Supporting

| Tool | Purpose | When to Use |
|------|---------|-------------|
| Existing `test/helpers/server.mjs` (`startServer`, `client`, `login`, `withDb`, `BASE_ENV`) | Boot real server + SQLite per test | All new regression tests; `startServer({ env: { TRUST_PROXY: 'true', TRUST_PROXY_HOPS: '...' } })` merges over `BASE_ENV` (`test/helpers/server.mjs:25-240`). |
| `npm run lint` / `npm run format:check` | ESLint 10 / Prettier 3 | Gate after JS/test edits; docs are `.prettierignore`d. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-written hop selection + `net.isIP` | npm `proxy-addr` / `ipaddr.js` | Adds a **runtime** dependency — forbidden by phase gate (`AGENTS.md` zero-deps repo; `server.js` header "one process, zero runtime dependencies"). Not needed: one expression + built-in validator. |
| `TRUST_PROXY_HOPS` integer hop count | CIDR allow-list of trusted proxy IPs (`trustedProxies` env) | Requires CIDR parsing, config surface and a trust-anchor bootstrap (the sockets you trust must itself be declared); hop count matches how the supported proxies append and is simpler to document/pin. Note as future hardening if an operator needs mixed trusted/untrusted peers. |
| Right-most hop selection | RFC 7239 `Forwarded` header parsing | No supported proxy in docs emits `Forwarded`; XFF is what nginx/Caddy/Traefik append. Out of scope. |
| New helper only in throttles | Change `clientIp()` once | 52 call sites (`grep -n "clientIp(" server.js` → 52 lines) share the helper: all throttles, `sessions.ip`, `audit_log` rows and logs benefit from one fix. A per-route patch would leave the audit/log/session spoofing open. |

**Installation:** none — zero new packages.

## Package Legitimacy Audit

Not applicable: this phase installs **no external packages** (zero new runtime dependencies; no devDependency changes). No `gsd_run query package-legitimacy check` or registry verification is required. All code is Node built-ins (`node:net` added to the existing import block, `server.js:51-92`).

## Architecture Patterns

### System Architecture Diagram

```
[Internet client]
      │  request; attacker may send X-Forwarded-For: spoof1
      ▼
[Optional outer proxy / CDN]  ── appends or overwrites XFF (trusted hop)
      ▼
[Reverse proxy in front of app]  ── appends its peer address (trusted hop)
   (Traefik on shared network · Caddy · Nginx with proxy_add_x_forwarded_for)
      │  X-Forwarded-For: spoof1, <client-real>, <proxy-peer>   (or single value)
      │  X-Forwarded-Proto / X-Forwarded-Host  (unchanged first-value discipline)
      ▼
[Node server: server.js]
      │
      ├─ TRUST_PROXY !== 'true' ──────────────► clientIp = req.socket.remoteAddress
      │
      └─ TRUST_PROXY === 'true'
            │  parse XFF list (comma-separated, trimmed, non-empty)
            │  idx = parts.length - TRUST_PROXY_HOPS
            ├─ idx < 0 (short chain) ─────────► fall back to socket address
            ├─ net.isIP(parts[idx]) === 0 ────► fall back to socket address
            └─ valid IP ──────────────────────► clientIp = parts[idx]
                    │
                    ├─ throttle keys: oidc|, login-ip|, 2fa-verify|ip|email,
                    │                 signup|, invite|, unsub|
                    ├─ 2FA companion account keys (independent of IP):
                    │     2fa-verify-acct|<user.id>   2fa-login-acct|<challenge.user_id>
                    ├─ session row ip / audit_log ip / log lines
                    └─ proto()/publicBase()/sameOrigin() still read first XFH/XFP value
```

### Recommended Project Structure

No new source files. Changes land in:

```
server.js                     # import node:net; TRUST_PROXY_HOPS parse + boot-refuse;
                              # forwardedClientIp()/clientIp(); two 2FA account-key checks
                              # (enable, factors/enable, login) + success-clear list
docker-compose.yml            # line 77 default false + comment
.env.example                  # TRUST_PROXY comment + TRUST_PROXY_HOPS=1 line
docs/DEPLOY.md                # trust-model paragraphs (207-212, 276-288, 1380-1383)
docs/wiki/en/deploy-proxy-dns.md          # obligations, Nginx snippet, TRUST_PROXY note
docs/wiki/fr/deploy-proxy-dns.md          # FR twin (same edits)
docs/wiki/en/deploy-quickstart.md         # TRUST_PROXY comment (82-84)
docs/wiki/fr/deploy-quickstart.md         # FR twin (86-89)
docs/wiki/en/deploy-troubleshooting-limits.md  # TRUST_PROXY bullet (96-99)
docs/wiki/fr/deploy-troubleshooting-limits.md  # FR twin (102-107)
test/compose-config.test.mjs  # new TRUST_PROXY compose default pin (parse + optional config)
test/proxy-docs-pin.test.mjs  # NEW doc pin (compose postura, hops guidance, nginx XFF line)
test/proxy-client-identity.test.mjs  # NEW red-first NV5 regression suite
```

### Pattern 1: Hop-aware `clientIp`

**What:** Under `TRUST_PROXY`, resolve the client address from the **right-most trusted hop** (`parts[parts.length - TRUST_PROXY_HOPS]`) instead of the left-most element. Standard appending proxies add to the right, so only values at the right edge are proxy-authored. Validate with `net.isIP`; fall back to the socket peer whenever the chain is shorter than the declared hop count or the selected value is not an IP literal — never fall back to a client-controlled element.

**When to use:** Every `clientIp(req)` read (all throttles, session/audit identity, logs). Applied once inside `clientIp` itself.

**Why this is safe with append-only proxies:** With `TRUST_PROXY_HOPS=1` and a client sending `X-Forwarded-For: spoof`, a proxy that **appends** produces `spoof, realClient` → right-most is `realClient`; a proxy that **overwrites** produces `realClient` → same. The stale Nginx snippet (no `X-Forwarded-For` directive) forwarded the client header untouched (or absent) — both cases must be covered by docs (Pitfall 3).

**Important:** Do **not** change `firstForwardedValue`/`proto`/`publicBase`/`sameOrigin` semantics. `test/hardening.test.mjs:89-152` pins first-value for multi-value `x-forwarded-host` ("`a.com, evil.com` matches origin `https://a.com`"), and those headers are not used for address-keyed keys.

### Pattern 2: Two-stage companion throttle for second factor

**What:** Mirror phase 187's login two-stage budget (`server.js:8957` IP stage + `8978-8979` account stage, success-clear only account at `9002`): keep the existing address+email key (now hop-aware) and add an unconditional account-bound key checked before any code comparison, with the same 5/15 min budget and the same 429 response:

- `POST /api/auth/tfa/enable` (`server.js:9571-9577`) → `2fa-verify-acct|${user.id}` (5 / 15 min).
- `POST /api/auth/tfa/factors/enable` (`server.js:9819-9826`) → same `2fa-verify-acct|${user.id}` (intentional shared budget across both verify-pending-secret routes, exactly like the existing shared `2fa-verify|ip|email` key).
- `POST /api/auth/tfa/login` (`server.js:9976-9990`) → `2fa-login-acct|${challenge.user_id}` (5 / 15 min). The challenge query already selects `lc.*, u.email as email` (`server.js:9983`), so `challenge.user_id` is available without a new query.
- On successful `tfa/login`, extend the success-clear loop at `server.js:10084` with `2fa-login-acct|${outcome.user.id}` (and keep clearing `login-acct|...` and the IP+email key; do **not** add the IP-only keys — MAJ-04 failure-consumed rule, see `server.js:10072-10084`). Do not clear `2fa-verify-acct` on successful enable (the existing `2fa-verify` key is never cleared either; `grep -n "attempts.delete" server.js` → only lines 7953, 9002, 10084).

**Ordering invariant:** Keep the existing request order (`sameOrigin` → `requireUser`/challenge lookup → throttle checks → `readJson`). `test/tfa-login.test.mjs` pins Pitfall 22 order/empty-code-before-tx; the account check rides alongside the existing `tooMany` line, not before `sameOrigin` or after body parsing.

### Pattern 3: Compose explicit opt-in + doc/test pin

**What:** `docker-compose.yml:77` becomes `TRUST_PROXY: ${TRUST_PROXY:-false}` with a short comment. Compose's `:-` resolves `false` when unset **or empty**, matching `.env.example:118` `TRUST_PROXY=false` and the code default at `server.js:252`. An explicit `TRUST_PROXY=true` in `.env` still interpolates to `true` (opt-in preserved; `env_file: .env` at `docker-compose.yml:43-46` is overridden by the `environment:` entry, so the `environment:` interpolation is the effective default).

`TRUST_PROXY_HOPS` needs **no compose `environment:` line**: `env_file: .env` already passes every `.env` variable into the container (`docker-compose.yml:43-46` comment states this explicitly), and the code default is 1. If the planner prefers listing it for discoverability, use `TRUST_PROXY_HOPS: ${TRUST_PROXY_HOPS:-1}` (never `${TRUST_PROXY_HOPS}` without `:-1`, which would pass an empty string).

**Docs posture to document (supported proxies):**

| Proxy | Default XFF behaviour | Guidance to document |
|-------|-----------------------|----------------------|
| Traefik (bundled) | `forwardedHeaders.notAppendXForwardedFor` default `false` ⇒ appends the peer `RemoteAddr`; incoming forwarded headers are trusted only per `forwardedHeaders.trustedIPs` / `insecure` ([CITED: https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/]) | Single proxy ⇒ `TRUST_PROXY_HOPS=1` (default); leave `insecure` off; add upstream proxies to `trustedIPs` only when they own the chain and raise `TRUST_PROXY_HOPS` accordingly. |
| Caddy | "By default, Caddy passes through incoming headers—including Host—to the backend without modifications, with three exceptions: It sets or augments the X-Forwarded-For header field … For these X-Forwarded-* headers, by default, the proxy will ignore their values from incoming requests, to prevent spoofing" ([CITED: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy]) | Single proxy ⇒ `TRUST_PROXY_HOPS=1`; if a CDN sits in front, configure `servers > trusted_proxies` and set hops = number of appending proxies. |
| Nginx | `$proxy_add_x_forwarded_for` = "the 'X-Forwarded-For' client request header field with the `$remote_addr` variable appended to it, separated by a comma. If the 'X-Forwarded-For' field is not present in the client request header, the `$proxy_add_x_forwarded_for` variable is equal to the `$remote_addr`" ([CITED: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header]); nginx otherwise forwards headers as received (stale snippet had no XFF directive) | Add `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` to the snippet (EN + FR); never pass through client XFF untouched. |
| Any proxy that passes XFF through untouched | Right-most value is client-supplied | **Unsupported** with `TRUST_PROXY=true`; docs must say the proxy must append or overwrite `X-Forwarded-For`, or better: keep `TRUST_PROXY=false`/use Traefik/Caddy defaults. |

### Anti-Patterns to Avoid

- **Trusting `X-Forwarded-For` element 0 (left-most)** when proxies append — attacker-controlled; fails NV5.
- **Trusting the whole raw header or an unvalidated element** — validate with `net.isIP`, fall back to socket.
- **Clamping an over-short chain to the left-most element** — if `parts.length < TRUST_PROXY_HOPS`, fall back to `req.socket.remoteAddress`, never to `parts[0]`.
- **Changing `firstForwardedValue` for host/proto** — breaks HARD-05 pins (`test/hardening.test.mjs:89-152`).
- **Account-key without the IP-key (or vice versa) for 2FA** — keep both; the IP key remains the NAT-shared co-tenant cap, the account key closes distributed-IP rotation.
- **Editing `server.js:16974-17017` consolidated unsubscribe contract comment** — `test/unsubscribe-route.test.mjs:314-329` pins substrings (`{GET, POST}`, `unsub|<ip>`, `10 attempts / 15 min`, `token-blind`, …). The existing wording "keys on the client IP ONLY" stays true under hop-aware identity; leave the block untouched (or keep every anchor verbatim if comment must be edited).
- **Updating only EN wiki pages** — FR twins are tested for structure/terminology parity (`test/wiki-i18n.test.mjs`); update both, keep headings/slugs unchanged.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| IPv4/IPv6 literal validation | Regex for IPs | `net.isIP(candidate)` from `node:net` | Handles IPv6 compressed/mapped forms; zero deps; rejects `[::1]`, `ip:port`, garbage (verified above). |
| Trusted-hop address extraction | Custom parser library | 8-line `forwardedClientIp(req)` in `server.js` | One comma split + index + validator; no dependency, easy to pin. |
| Rate-limit counters | New limiter/store | Existing `tooMany(key, max, windowMs)` at `server.js:7944-7958` | Existing in-memory attempt map + window semantics are pinned by existing suites; adding keys is the extension point. |
| Compose validation | YAML regex only | Existing parse + `docker compose config` two-layer pattern in `test/compose-config.test.mjs:33-80`; skip config when docker absent | Project precedent; asserts rendered env interpolation (catches wrong default form). |
| Boot-fail for invalid env | Silent fallback | Existing boot-refuse pattern (`server.js:328-342`, tested at `test/creation-gate.test.mjs:107`) | A typo in hop count must not silently change trust depth. |

**Key insight:** The root cause is one helper (`clientIp`) plus one compose interpolation; the rest is documentation of an operator-side trust boundary that cannot be enforced in-repo (which proxy appends what). Both NV2 and NV5 are therefore fixed at the narrowest source of truth and *pinned* against drift instead of adding new machinery.

## Existing Pins / Claims Requiring Update

| File:lines | Current text / behaviour | Action |
|------------|--------------------------|--------|
| `docker-compose.yml:77` | ``TRUST_PROXY: ${TRUST_PROXY:-true}`` | Change to `${TRUST_PROXY:-false}` + comment. |
| `.env.example:112-118` | Comment "The code default is FALSE" + `TRUST_PROXY=false` | Update comment: compose default is now false too; document `TRUST_PROXY_HOPS=1` semantics and proxy append/overwrite requirement; add `TRUST_PROXY_HOPS=1` line. |
| `docs/DEPLOY.md:207-212` | `.env` block comment + `TRUST_PROXY=true`; "See the note below the block." | Keep `TRUST_PROXY=true` (explicit Traefik opt-in); update comment; add `TRUST_PROXY_HOPS=1` line or explain in note. |
| `docs/DEPLOY.md:276-288` | "The bundled `docker-compose.yml` interpolates `${TRUST_PROXY:-true}`, so it lands on `true`…" + `.env.example` explanation | Rewrite: compose default now `${TRUST_PROXY:-false}`; opt in via `.env`; add hop-aware `clientIp` + `TRUST_PROXY_HOPS` + supported-proxy posture. |
| `docs/DEPLOY.md:1380-1383` | "`TRUST_PROXY` defaults to `false` in the code and must be opted into explicitly … Keep the container behind Traefik with `TRUST_PROXY=true`" | Update: compose default false too; mention hops and append/overwrite requirement. |
| `docs/wiki/en/deploy-proxy-dns.md:60-65` | Proxy obligations list sends `X-Forwarded-Proto` and `X-Forwarded-Host` only | Add `X-Forwarded-For` obligation (append/overwrite; `$proxy_add_x_forwarded_for`; hops; `TRUST_PROXY=true` explicit). |
| `docs/wiki/en/deploy-proxy-dns.md:67-71` | Proxy table; Nginx row says "`proxy_set_header` for both forwarded headers" | Update Nginx/Caddy/Traefik rows to mention XFF/hops. |
| `docs/wiki/en/deploy-proxy-dns.md:93-102` | "needs all three directives" + nginx snippet with Proto/Host only | Update wording (count) and add `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. |
| `docs/wiki/en/deploy-proxy-dns.md:249-255` | "The bundled docker-compose passes `TRUST_PROXY=true` explicitly for the Traefik deployment." | Replace with opt-in default posture + `TRUST_PROXY_HOPS` paragraph. |
| `docs/wiki/fr/deploy-proxy-dns.md:63-66, 67-72, 92-105, 258-265` | FR twin of the above | Mirror all four edits; keep French terminology (U+2019 apostrophes). |
| `docs/wiki/en/deploy-quickstart.md:82-84` / `fr:86-89` | Comment "Behind Traefik this must be true…" + `TRUST_PROXY=true` | Update comment: compose default false; explicit `.env` opt-in behind Traefik; mention `TRUST_PROXY_HOPS` default 1. |
| `docs/wiki/en/deploy-troubleshooting-limits.md:96-99` / `fr:102-107` | "`TRUST_PROXY` defaults to `false` in the code and must be opted into explicitly … (the bundled compose file sets it)" | Remove "(the bundled compose file sets it)" claim; state compose default false + opt-in + hops. |
| `server.js:28` header env list | `TRUST_PROXY=false opt-in: read X-Forwarded-* (set true behind Traefik)` | Add `TRUST_PROXY_HOPS=1` line to the env documentation block. |
| `server.js:17499` boot log | `trust proxy: ${TRUST_PROXY}` | Optional: append `(hops: ${TRUST_PROXY_HOPS})` only when true; update no test pin. |
| `test/error-codes.test.mjs:454-459` | Comment claims "With the opt-in … the throttle never trips in 11 attempts" (stale since phase 187) | Correct comment (account budget makes attempt 11 a 429; single-value XFF remains valid); test at 484-517 unchanged. |
| `test/hardening.test.mjs:1-11` | Header comment mentions `invite|ip` budget ledger | Update comment only if wording changes (no assertion); optional. |
| `test/tfa-enrollment.test.mjs:4,59` | Comment says "2fa-verify|ip|email throttle keys (D-11)" | Update comment to mention companion `2fa-verify-acct|user.id`; no assertion change expected. |
| `test/login-throttle.test.mjs:8-9` | Comment describes TRUST_PROXY=true + XFF simulates distinct clients | Add a line noting single-value XFF = hop 0 under hop-aware `clientIp`; harness logic unchanged. |
| `test/unsubscribe-route.test.mjs:314-329` | Source pin anchors on consolidated comment block | No edit needed if the block is untouched (keep `unsub|<ip>` wording). |
| `test/compose-config.test.mjs` | No TRUST_PROXY pin today | Add parse pin: line starts `TRUST_PROXY:` and uses `${TRUST_PROXY:-false}` (never `:-true`); optional `docker compose config` assert `TRUST_PROXY: "false"` when variable unset. |
| `test/wiki-validation-134.test.mjs:313-333` | Deploy-key/clone command check over `deploy-proxy-dns` EN/FR | Do not touch `--repo`/`git clone` lines; passes unchanged. |
| `test/oidc-docs.test.mjs:75-84, 247-280` | `.env.example` OIDC block pins | `TRUST_PROXY` block is separate (line 112); keep OIDC block untouched. |

## Common Pitfalls

### Pitfall 1: Left-most XFF is attacker-supplied under every documented proxy
**What goes wrong:** Keeping `firstForwardedValue(req, 'x-forwarded-for')` leaves rotation evasion on `oidc|ip`, `signup|ip`, `invite|ip`, `unsub|ip`, `2fa-*|ip|email`, and `login-ip|ip` (the account stage already caps login at 11).
**Why it happens:** Nginx `$proxy_add_x_forwarded_for`, Caddy defaults, and Traefik (`notAppendXForwardedFor` default false) all **append**, so element 0 is whatever the client sent.
**How to avoid:** Select `parts[parts.length - TRUST_PROXY_HOPS]`; unit-pin with multi-value rotation test; keep single-value semantics (`parts.length === 1` → `parts[0]`).
**Warning signs:** A test rotates the left element while keeping the right constant and the 6th/11th request is not 429.

### Pitfall 2: `TRUST_PROXY_HOPS` larger than the real appending-proxy chain
**What goes wrong:** Operator sets `TRUST_PROXY_HOPS=2` behind a single Traefik; an attacker sends `X-Forwarded-For: spoof`, Traefik appends real client → `spoof, real`; index `2-2=0` selects `spoof` — attacker-controlled again.
**Why it happens:** Hop count is operator configuration and cannot be proven from the header.
**How to avoid:** Default 1; boot-refuse invalid tokens (`0`, `-1`, non-integer, `>10`) mirroring `WORKSPACE_CREATION` (`server.js:328-334`); short chains (`parts.length < hops`) fall back to socket; documented table says hops = **number of proxies that append X-Forwarded-For** (bundled Traefik = 1); test `hops=2` with a 3-element chain selects element 1.
**Warning signs:** Requests behind the wrong hop count still show distinct keys per spoofed left value.

### Pitfall 3: Pass-through proxy / stale Nginx snippet
**What goes wrong:** The current Nginx location (`docs/wiki/en/deploy-proxy-dns.md:95-102`) sets only Proto/Host; nginx forwards incoming `X-Forwarded-For` untouched. Even with hop-aware selection, a proxy that neither appends nor overwrites leaves the right-most element attacker-supplied.
**Why it happens:** Nginx has no default XFF directive; only `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` appends `$remote_addr` (CITED nginx docs).
**How to avoid:** Fix the snippet (EN/FR) to add the XFF directive; docs state the invariant "proxy MUST append or overwrite `X-Forwarded-For`; with `TRUST_PROXY=true` behind a pass-through proxy, address-keyed identity is client-controlled"; recommend `TRUST_PROXY=false` or Traefik/Caddy defaults otherwise.
**Warning signs:** Deployment log `login failed: ... from 203.0.113.x` shows attacker-chosen values (NEEDS-VALIDATION owner check).

### Pitfall 4: Editing `firstForwardedValue` breaks HARD-05
**What goes wrong:** Making the shared helper hop-aware flips multi-value `x-forwarded-host` semantics and fails `test/hardening.test.mjs:89-152` (first value must win sameOrigin).
**How to avoid:** Add a dedicated `forwardedClientIp(req)` used only by `clientIp`; leave `firstForwardedValue`, `proto`, `publicBase`, `sameOrigin` untouched.

### Pitfall 5: Breaking the single-value XFF test harnesses
**What goes wrong:** `test/login-throttle.test.mjs` boots with `TRUST_PROXY: 'true'` and simulates distinct client IPs by sending a single-value `x-forwarded-for` per request (`raw()`, lines 44-60); `test/error-codes.test.mjs:460-517` does the same. Any change that treats a single value as "chain too short" or applies `net.isIP` rejection to a valid single IPv4 would change their budget assumptions.
**How to avoid:** With default `TRUST_PROXY_HOPS=1`, `parts.length === 1` → index 0 → the single IP value; valid IPv4 strings pass `net.isIP`. Re-run `node --test test/login-throttle.test.mjs test/error-codes.test.mjs test/hardening.test.mjs` after the helper change.

### Pitfall 6: Bracketed / port-suffixed / junk XFF entries
**What goes wrong:** Some proxies or clients emit `[::1]` or `10.0.0.1:443`; `net.isIP` returns 0 for both (verified). Falling back to socket is safe but collapses clients to the proxy address (shared budget) — acceptable fail-closed.
**How to avoid:** Fall back to socket on invalid candidate; document that XFF must carry bare IP literals (Traefik/Caddy/nginx `$remote_addr` do). Do not "clean" attacker strings into a key.

### Pitfall 7: 2FA companion keys — ordering, clearing and thresholds
**What goes wrong:** Adding an account key that is only checked after the IP key means a throttled IP short-circuits and the account counter is not incremented (same as login stage-1 short-circuit — acceptable, it still 429s). Clearing the wrong key on success either resets the failure-consumed IP budget (violates MAJ-04 pattern) or leaves the account budget stuck after a legitimate sign-in.
**How to avoid:** Check IP key then account key at the existing `tooMany` line (both return the identical `tooManyAttempts` 429 body); add `2fa-login-acct|${outcome.user.id}` to the success-clear list at `server.js:10084`; do not clear `2fa-verify-acct` (nor the IP keys) on success.

### Pitfall 8: In-memory throttle isolation in tests
**What goes wrong:** Throttle state is per server process (`attempts` Map, `server.js:7944-7958`); signup is capped at 5/hour per IP (`server.js:14226`) and many suites create accounts.
**How to avoid:** Each new scenario boots its own `startServer(...)` (fresh process + fresh DB) — established pattern in `test/login-throttle.test.mjs:10-12`, `test/hardening.test.mjs:3-11`. New 2FA tests create at most one user per fresh server; use rotating single-value XFF to represent distinct client IPs.

### Pitfall 9: Docs bilingual parity and pinned structure
**What goes wrong:** Editing only EN, renaming headings, or changing wiki slugs trips `test/wiki-structure.test.mjs` (required dev slug `deploy-proxy-dns` at 163) / `test/wiki-i18n.test.mjs` (FR chrome/terminology) / `test/wiki-validation-134.test.mjs` (structure, clone-command grammar).
**How to avoid:** Edit EN and FR twins with identical structure/heading set; keep slugs and headings; use U+2019 apostrophes in FR; keep `--repo`/`git clone` lines untouched.

### Pitfall 10: Compose interpolation `:-` semantics
**What goes wrong:** Using `:?` (required) breaks fresh boot without variable; using `${TRUST_PROXY}` without default lets an empty `.env` value pass `""` (code reads `=== 'true'` → false, fine, but rendered config shows empty, not false); removing the line relies on `env_file` passthrough where missing `.env` is allowed (`required: false`, `docker-compose.yml:43-46`) — still false by code default, but the explicit `:-false` is the pin target.
**How to avoid:** Use `${TRUST_PROXY:-false}`; `.env.example` keeps `TRUST_PROXY=false`; pin both in tests.

### Pitfall 11: Compose doesn't forward `TRUST_PROXY_HOPS` if added wrongly
**What goes wrong:** Adding `TRUST_PROXY_HOPS: ${TRUST_PROXY_HOPS}` without `:-1` in `environment:` overrides `env_file` with empty string when unset (empty is treated as 1 by the code, so harmless, but rendered config is empty); setting it only in `environment:` without `.env` line hides it from operators.
**How to avoid:** Prefer no compose `environment:` entry for `TRUST_PROXY_HOPS` (the existing `env_file: .env` passes it; code default 1); if added, use `${TRUST_PROXY_HOPS:-1}`. Document `TRUST_PROXY_HOPS=1` in `.env.example` and docs.

### Pitfall 12: Stale audit evidence for login
**What goes wrong:** `NEEDS-VALIDATION.md:181` records `test/error-codes.test.mjs:484` as pinning "11 x 401" under `TRUST_PROXY=true`. At HEAD, phase 187 added the account stage (`server.js:8978-8979`), and the test now asserts **429** on attempt 11 (rotated XFF can no longer evade login; only `login-ip` remains IP-keyed and is fixed by hop-aware `clientIp`). `test/error-codes.test.mjs:456-459` comment still says "the throttle never trips in 11 attempts".
**How to avoid:** Don't re-implement login account keying; fix the stale comment; NV5's live exposure is the 7 other IP-keyed sites + `login-ip`.

### Pitfall 13: `TRUST_PROXY_HOPS` strict-token choice vs existing env semantics
**What goes wrong:** Treating `TRUST_PROXY_HOPS=''` as invalid breaks operators whose `.env` has a blank line `TRUST_PROXY_HOPS=` (template copied with blank); treating `'abc'` as 1 silently widens/changes trust semantics.
**How to avoid:** Empty/whitespace → default 1; any non-empty token that is not an integer in `1..10` → boot-refuse with an error naming the variable and range (pattern from `server.js:328-342`); test both.

## Code Examples

### Hop-aware identity (target shape)

```js
// server.js imports (add next to existing default imports at lines 51-57)
import net from 'node:net';

// Env parse near line 252 (existing const TRUST_PROXY = process.env.TRUST_PROXY === 'true';)
/* NV5 (hop-aware client identity): number of trusted proxies that APPEND
   X-Forwarded-For in front of the app. Default 1 (bundled single-proxy Traefik
   posture); unset/empty = 1; any other token boot-refuses below (a typo must
   never silently widen the trust boundary). */
const _TRUST_PROXY_HOPS_RAW = String(process.env.TRUST_PROXY_HOPS ?? '').trim();
const TRUST_PROXY_HOPS =
  _TRUST_PROXY_HOPS_RAW === ''
    ? 1
    : /^\d+$/.test(_TRUST_PROXY_HOPS_RAW) && Number(_TRUST_PROXY_HOPS_RAW) >= 1 && Number(_TRUST_PROXY_HOPS_RAW) <= 10
      ? Number(_TRUST_PROXY_HOPS_RAW)
      : null;

// Boot-refuse block next to WORKSPACE_CREATION/SUPER_ACCESS/S3_PATH_STYLE (server.js:328-342)
if (TRUST_PROXY_HOPS === null) {
  logError(`TRUST_PROXY_HOPS: invalid value ${JSON.stringify(_TRUST_PROXY_HOPS_RAW)} — must be an integer from 1 to 10 (unset or empty defaults to 1)`);
  process.exit(1);
}
```

```js
// server.js helper region (replaces clientIp at lines 7669-7672; firstForwardedValue untouched)
/* NV5: under TRUST_PROXY, each trusted proxy APPENDS the address it saw to
   X-Forwarded-For, so the client identity is the element TRUST_PROXY_HOPS from
   the RIGHT. The old left-most value was client-supplied under every supported
   proxy (nginx $proxy_add_x_forwarded_for, Caddy, Traefik default append) and
   could be rotated per request to mint fresh address-keyed throttle budgets.
   Short chains and non-IP values fall back to the socket peer — never to a
   client-controlled element. Deployment guidance requires the proxy to append
   or overwrite X-Forwarded-For; a pass-through proxy is unsupported. */
function forwardedClientIp(req) {
  const raw = req.headers['x-forwarded-for'];
  if (!raw) return '';
  const parts = String(raw)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
  const idx = parts.length - TRUST_PROXY_HOPS;
  if (idx < 0) return '';
  const candidate = parts[idx];
  return net.isIP(candidate) ? candidate : '';
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const forwarded = forwardedClientIp(req);
    if (forwarded) return forwarded;
  }
  return req.socket.remoteAddress || 'unknown';
}
```

### 2FA companion account budgets

```js
// /api/auth/tfa/enable (server.js:9571-9577) — same pattern at /api/auth/tfa/factors/enable (9819-9826)
if (tooMany(`2fa-verify|${clientIp(req)}|${user.email}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
if (tooMany(`2fa-verify-acct|${user.id}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');

// /api/auth/tfa/login (server.js:9989)
if (tooMany(`2fa-login|${clientIp(req)}|${challenge.email}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
if (tooMany(`2fa-login-acct|${challenge.user_id}`, 5, 15 * 60 * 1000))
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');

// success-clear list (server.js:10084)
for (const key of [`login-acct|${outcome.user.id}`, `2fa-login|${clientIp(req)}|${challenge.email}`, `2fa-login-acct|${outcome.user.id}`]) attempts.delete(key);
```

### Compose line + Nginx snippet

```yaml
# docker-compose.yml:77 — explicit opt-in: unset or empty resolves false
      # Phase 192 (NV2): default false — the shared external traefik network must
      # not grant forwarded-header trust by default. Set TRUST_PROXY=true in .env
      # behind Traefik; TRUST_PROXY_HOPS defaults to 1 (proxies appending X-Forwarded-For).
      TRUST_PROXY: ${TRUST_PROXY:-false}
```

```nginx
# docs/wiki/en/deploy-proxy-dns.md:95-102 and fr:98-105 (both snippets)
location / {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-Host  $host;
  proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
  proxy_buffering off;
}
```

### Red-first named regression tests (target shape)

```js
// test/proxy-client-identity.test.mjs — NV5
test('NV5: rotating the left-most X-Forwarded-For hop cannot evade the signup throttle under TRUST_PROXY', async () => {
  const server = await startServer({ env: { TRUST_PROXY: 'true' } }); // hop-aware: right-most 10.7.0.1 stays the key
  try {
    let last;
    for (let attempt = 1; attempt <= 6; attempt++) {
      last = await fetch(`${server.base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.9.0.${attempt}, 10.7.0.1` },
        body: JSON.stringify({ name: 'X', email: 'not-an-email', password: 'short' }),
      });
    }
    // HEAD: firstForwardedValue picks 10.9.0.<n> → 6 distinct keys → 6th is 400, never 429.
    assert.equal(last.status, 429, 'the 6th request from the same trusted hop must be throttled');
  } finally {
    await server.stop();
  }
});

test('NV5: rotating single-value X-Forwarded-For cannot evade the 2FA enable account budget (2fa-verify-acct)', async () => {
  // fresh server; signup one user; enroll (pending secret); 6 wrong /api/auth/tfa/enable codes
  // each with a distinct single-value x-forwarded-for → HEAD: 6 × 400 codeRejected; fixed: 6th 429
});

test('NV5: rotating single-value X-Forwarded-For cannot evade the 2FA login account budget (2fa-login-acct)', async () => {
  // fresh server; user with 2FA enabled; 6 × [password login GOOD → pending challenge, tfa/login wrong code with fresh XFF]
  // HEAD: 6 × 400 invalidTfaCode; fixed: 6th 429 (login-acct|user.id stays under its 10/5min budget: 6 pending logins)
});

test('NV5: TRUST_PROXY_HOPS=2 selects the second element from the right and a short chain falls back to the socket peer', async () => {
  // hops=2, header "spoof-<n>, 198.51.100.7, 10.0.0.1" → constant key 198.51.100.7 → 6th 429;
  // single-element header "10.0.0.1" (chain shorter than hops) → socket fallback → constant key → 6th 429
});

test('NV5: invalid TRUST_PROXY_HOPS tokens boot-refuse; empty defaults to 1', async () => {
  // spawn server.js like test/creation-gate.test.mjs:107 with TRUST_PROXY_HOPS in ['0','-1','abc','1.5','11']
  // → exit 1, stderr names TRUST_PROXY_HOPS and the valid range; '' behaves as default 1
});
```

```js
// test/compose-config.test.mjs — NV2 parse pin (no docker needed)
test('compose defaults TRUST_PROXY to false (explicit opt-in, NV2)', () => {
  const line = readFileSync(COMPOSE, 'utf8')
    .split('\n')
    .find(l => l.trim().startsWith('TRUST_PROXY:'));
  assert.ok(line, 'TRUST_PROXY line exists in docker-compose.yml');
  assert.ok(line.includes('${TRUST_PROXY:-false}'), 'compose default is false — the shared traefik network must not enable forwarded-header trust by default');
  assert.ok(!line.includes(':-true'), 'never default true');
});
// Optional config layer (same skip-when-docker-absent pattern as lines 45-80):
// env = BASE_ENV (no TRUST_PROXY) → `docker compose config` rendered service env carries TRUST_PROXY: "false".
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Trust first (left-most) `X-Forwarded-For` value under `TRUST_PROXY` (`server.js:7670`) | Hop-aware right-most selection (`TRUST_PROXY_HOPS`, default 1) + `net.isIP` validation + socket fallback | This phase (NV5) | Rotation of client-supplied XFF stops minting fresh budgets on every address-keyed throttle; matches how appending proxies actually build XFF. |
| Login throttle single IP+email band | IP stage 1 (`login-ip|ip`, 50/15 min) + account stage 2 (`login-acct|user.id` / `login-acct|h:<sha256(email)>`, 10/5 min); success clears only account | Phase 187 (v3.30, `server.js:8957-9002`) | Login was already non-evadable; 2FA still used IP+email only — this phase brings the 2FA pair to the same two-stage discipline. |
| Compose `${TRUST_PROXY:-true}` default-true trust grant | `${TRUST_PROXY:-false}` explicit opt-in | This phase (NV2) | A `.env` omitting `TRUST_PROXY` no longer turns on forwarded-header trust for peers on the shared external `traefik` network; deployment docs describe the opt-in and hop posture. |

**Deprecated/outdated:**
- The Nginx snippet without `X-Forwarded-For` (pass-through XFF) — unsupported for `TRUST_PROXY=true` address-keyed identity.
- Audit evidence line `NEEDS-VALIDATION.md:181` ("11 x 401" pinned at `test/error-codes.test.mjs:484`) — stale since phase 187; the test now asserts 429 at attempt 11 via the account budget.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Adding `2fa-verify-acct|${user.id}` and `2fa-login-acct|${challenge.user_id}` with the same 5/15 min thresholds does not break existing 2FA suites: under a fixed client IP the new account key trips on the same Nth request as the existing `|ip|email` key (`test/tfa-enrollment.test.mjs:183-204` 6th = 429; `test/tfa-login.test.mjs` D-66/D-03 call counts stay at ≤4 per user). | Pattern 2 | If an existing suite issues >5 `tfa/login` submissions for one user from one IP while old key also counted 5, both keys trip identically; risk is only if an existing test expected the old key to be cleared by a success while the new key is not (mitigated by adding the success-clear for `2fa-login-acct`, matching `2fa-login|ip|email`). Verify by running full `npm test`. |
| A2 | `TRUST_PROXY_HOPS` as the env var name, default 1, range 1–10 with empty→1 and invalid→boot-refuse is the right operator contract (no CONTEXT.md exists to override; milestone requirement leaves the mechanism to the planner). | Code Examples / Pattern 1 | A planner/user preferring a CIDR allow-list or clamping semantics would need to revise the env contract and tests; the hop count still satisfies NV5's "hop-aware trusted identity". |
| A3 | Traefik's `forwardedHeaders.trustedIPs` / `insecure` are the only relevant static-config knobs for operator guidance; the bundled compose labels do not configure them (`NEEDS-VALIDATION.md:187`, `docker-compose.yml:109-126`). | Pattern 3 | Operators behind a CDN must also configure `trusted_proxies`/`trustedIPs`; docs guidance covers the chain rule ("hops = number of proxies that append XFF"). If an operator's Traefik is configured with `insecure: true` or broad `trustedIPs`, hop-aware selection alone cannot distinguish spoofed left entries from a real upstream chain — docs must tell them to keep `insecure` off. |

**If this table is empty:** not the case — A1/A2/A3 above are `[ASSUMED]` (design/regression-risk assumptions, not verified facts).

## Open Questions (RESOLVED)

1. **Should `login-ip` stage-1 budget be re-sized after hop-aware identity?**
   - What we know: `login-ip|${clientIp(req)}` is 50/15 min (`server.js:8957`), sized for NAT/shared egress per the in-code comment; account stage remains 10/5 min.
   - What's unclear: Whether hop-aware resolution changes behavior for single-proxy deployments (it does not for valid single-value XFF or Traefik append: right-most = client as before docs claimed); only multi-hop chains change.
   - RESOLVED: Keep budgets unchanged — NV5 is about identity resolution, not thresholds; no test changes.

2. **Should `2fa/enable` and `2fa/factors/enable` share one account key (`2fa-verify-acct|user.id`)?**
   - What we know: both routes already share the exact same `2fa-verify|${clientIp(req)}|${user.email}` key (`server.js:9576`, `9825`) and both expire pending stages; a user has both routes only in distinct flows (first factor vs additional factor).
   - What's unclear: nothing functionally blocking; sharing keeps the existing budget semantics.
   - RESOLVED: Share the key (`2fa-verify-acct|user.id`) across both enable routes.

3. **Does the repo want `TRUST_PROXY_HOPS` listed in `docker-compose.yml` `environment:`?**
   - What we know: `env_file: .env` passes all `.env` variables (`docker-compose.yml:43-46`); code default is 1; `environment:` entries override `env_file`.
   - RESOLVED: Do not add an `environment:` entry (minimal diff); document `TRUST_PROXY_HOPS=1` in `.env.example`. If added, use `${TRUST_PROXY_HOPS:-1}`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Node.js | Server runtime + `node:test` | ✓ | `v24.21.0` (`node --version`) | — |
| npm | Scripts (`test`, `lint`, `format:check`, `build`) | ✓ | `11.19.0` (`npm --version`) | — |
| Docker / Docker Compose | Optional `docker compose config` pin in `test/compose-config.test.mjs` | ✓ | Docker `29.10.2`, Compose `v5.8.1` | Test skips with explicit reason when `docker` ENOENT (existing pattern `test/compose-config.test.mjs:45-80`) |
| git | Commit/tag workflow | ✓ (repo present, HEAD `9eb3f538`) | — | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

`workflow.nyquist_validation` is absent from `.planning/config.json` (read this session: `workflow` keys are `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout`) → treated as enabled.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (Node built-in, v24.21.0) |
| Config file | none — discovery is `test/*.test.mjs` via `package.json` script |
| Quick run command | `node --test --test-concurrency=2 --test-timeout=120000 test/proxy-client-identity.test.mjs test/compose-config.test.mjs test/proxy-docs-pin.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| NV2 | compose default is `${TRUST_PROXY:-false}` (parse + rendered env) | unit/config | `node --test test/compose-config.test.mjs` | ❌ Wave 0 (add test to existing file) |
| NV2 | `.env.example` ships `TRUST_PROXY=false`; docs no longer claim compose sets true and describe opt-in + hops + XFF obligation; EN/FR Nginx snippets include `proxy_set_header X-Forwarded-For` | doc/static | `node --test test/proxy-docs-pin.test.mjs` | ❌ Wave 0 |
| NV5 | rotating left-most XFF under `TRUST_PROXY=true` trips signup throttle at 6th (429) — fails on HEAD (all 400/never 429) | regression | `node --test test/proxy-client-identity.test.mjs` (named test, see Code Examples) | ❌ Wave 0 |
| NV5 | rotating single-value XFF trips `2fa-verify-acct|user.id` on 6th enable attempt (429) — fails on HEAD (400) | regression | `node --test test/proxy-client-identity.test.mjs` | ❌ Wave 0 |
| NV5 | rotating single-value XFF trips `2fa-login-acct|user.id` on 6th tfa/login attempt (429) — fails on HEAD (400) | regression | `node --test test/proxy-client-identity.test.mjs` | ❌ Wave 0 |
| NV5 | `TRUST_PROXY_HOPS=2` selects second-from-right; short chain/invalid candidate falls back to socket; invalid tokens boot-refuse (exit 1), empty = 1 | unit | `node --test test/proxy-client-identity.test.mjs` | ❌ Wave 0 |
| NV5 | existing single-value harnesses unchanged; HARD-05 host first-value intact; unsubscribe source pin intact | regression | `node --test test/login-throttle.test.mjs test/error-codes.test.mjs test/hardening.test.mjs test/tfa-enrollment.test.mjs test/tfa-login.test.mjs test/unsubscribe-route.test.mjs` | ✅ existing |
| NV2/NV5 | wiki structure/i18n/clone-command pins stay green after doc edits | doc/static | `node --test test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs` | ✅ existing |

### Sampling Rate

- **Per task commit:** `node --test` on the touched test files (e.g. `test/proxy-client-identity.test.mjs`, `test/compose-config.test.mjs`, `test/proxy-docs-pin.test.mjs`) plus `npm run lint` for JS changes.
- **Per wave merge:** `npm test` (full suite; ~all existing suites including wiki/doc pins) and `npm run format:check`.
- **Phase gate:** full suite green + `npm run lint` + `npm run format:check` + `npm run build` all exit 0 before `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] `test/proxy-client-identity.test.mjs` — NEW; covers NV5 hop-aware rotation (signup), 2FA companion budgets (enable + login), `TRUST_PROXY_HOPS` semantics and boot-refuse.
- [ ] `test/proxy-docs-pin.test.mjs` — NEW; covers NV2 doc/compose posture pins across `.env.example`, `docs/DEPLOY.md`, six wiki pages (EN/FR), Nginx XFF line.
- [ ] `test/compose-config.test.mjs` — ADD parse pin for `TRUST_PROXY: ${TRUST_PROXY:-false}` (+ optional `docker compose config` rendered-value assert).
- [ ] No shared fixture changes required: `test/helpers/server.mjs` `startServer({ env })` already merges `BASE_ENV` (`test/helpers/server.mjs:25-240`); boot-refuse spawn pattern copied from `test/creation-gate.test.mjs:107`.
- [ ] Framework install: none — `node:test` built in.

## Security Domain

Security enforcement is enabled (key absent in `.planning/config.json` ⇒ enabled).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Account-bound companion budgets for second factor (`2fa-verify-acct|user.id`, `2fa-login-acct|user_id`, 5/15 min) alongside existing login two-stage (`login-ip` + `login-acct`, `server.js:8957-8979`). |
| V3 Session Management | yes (indirect) | `Secure` cookie detection depends on `X-Forwarded-Proto` under `TRUST_PROXY` (`proto()` 7622-7625); unchanged, but NV2 default-false means direct exposure no longer silently trusts forwarded proto. |
| V4 Access Control | yes | Throttles are abuse/access controls; rate-limit evasion via spoofed client identity is closed (hop-aware `clientIp`). |
| V5 Input Validation | yes | `X-Forwarded-For` parsed as untrusted input: split/trim, element by hop count from right, validated with `net.isIP`, fallback to socket; `TRUST_PROXY_HOPS` strict integer 1–10 with boot-refuse on invalid token (`server.js:328-342` pattern). |
| V6 Cryptography | no | No crypto changes; unsubscribe HMAC token path untouched. |

### Known Threat Patterns for Node HTTP + reverse-proxy stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `X-Forwarded-For` spoofing/rotation to evade per-IP throttles (NV5) | Spoofing / Tampering | Hop-aware right-most selection (`TRUST_PROXY_HOPS`, default 1) + `net.isIP` validation + socket fallback; account-bound companion keys for 2FA; named red-first regression tests. |
| Compose default grants forwarded-header trust to co-attached peers on shared `traefik` network (NV2) | Spoofing / Elevation of privilege | Compose default `${TRUST_PROXY:-false}`; `.env.example` false; docs + tests pin opt-in. |
| Pass-through/unconfigured proxy leaves right-most XFF client-supplied | Spoofing | Docs require append or overwrite (`$proxy_add_x_forwarded_for`, Caddy defaults, Traefik default append); Nginx snippet fixed; pass-through called out as unsupported with `TRUST_PROXY=true`. |
| Hop-count misconfiguration (`TRUST_PROXY_HOPS` > appending proxies) | Tampering | Default 1; boot-refuse invalid tokens; short-chain fallback to socket; docs table maps proxy topology → hops; test `hops=2` chain selection. |
| Shared address budget DoS when chain invalid/too short (fallback to proxy address) | Denial of Service | Fail-closed by design; documented; account-bound 2FA budgets unaffected by IP fallback. |
| Environment variable typo silently changes trust boundary | Tampering | Strict integer validation + boot-refuse naming variable and valid range (mirrors `WORKSPACE_CREATION`/`SUPER_ACCESS`/`S3_PATH_STYLE` at `server.js:328-342`). |

## Sources

### Primary (HIGH confidence — read verbatim this session)

- `server.js:51-92` — imports (no `node:net` today; `http/fs/path/crypto/zlib/url/pipeline`).
- `server.js:209` — `const HOST = process.env.HOST || '0.0.0.0'` (quoted in `NEEDS-VALIDATION.md:60`; line verified via code context).
- `server.js:224-252` — env parse; `const TRUST_PROXY = process.env.TRUST_PROXY === 'true';` (line 252).
- `server.js:328-342` — boot-refuse block for invalid `WORKSPACE_CREATION`/`SUPER_ACCESS`/`S3_PATH_STYLE`.
- `server.js:7617-7620` — `function firstForwardedValue(req, header) { const raw = req.headers[header]; return raw ? String(raw).split(',')[0].trim() : ''; }`.
- `server.js:7622-7634` — `proto()` / `publicBase()` (first-value XFH/XFP).
- `server.js:7669-7672` — `function clientIp(req) { if (TRUST_PROXY && firstForwardedValue(req, 'x-forwarded-for')) return firstForwardedValue(req, 'x-forwarded-for'); return req.socket.remoteAddress || 'unknown'; }`.
- `server.js:7674-7679` — `sameOrigin` (first-value XFH).
- `server.js:7944-7958` — `tooMany` in-memory throttle (`attempts` Map, write-on-new-window, `n > max`).
- `server.js:8237` — `if (tooMany(`oidc|${clientIp(req)}`)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');`.
- `server.js:8957-9002` — login stage 1 `login-ip|${clientIp(req)}` 50/15 min; stage 2 `const acctKey = row ? `login-acct|${row.id}` : `login-acct|h:${sha256(email)}`;` 10/5 min; success `attempts.delete(acctKey);`.
- `server.js:9571-9577` / `9819-9826` — `tooMany(`2fa-verify|${clientIp(req)}|${user.email}`, 5, 15 * 60 * 1000)`.
- `server.js:9976-9990` — tfa/login challenge query `select lc.*, u.email as email from login_challenges lc join users u on u.id = lc.user_id where lc.challenge_token_hash = ?`; `tooMany(`2fa-login|${clientIp(req)}|${challenge.email}`, 5, 15 * 60 * 1000)`.
- `server.js:10072-10084` — success-clear `for (const key of [`login-acct|${outcome.user.id}`, `2fa-login|${clientIp(req)}|${challenge.email}`]) attempts.delete(key);` and MAJ-04 comment (IP budget not deleted).
- `server.js:14226` — `tooMany(`signup|${clientIp(req)}`, 5, 60 * 60 * 1000)`.
- `server.js:15874` — `tooMany(`invite|${clientIp(req)}`, 5, 60 * 60 * 1000)`.
- `server.js:16974-17026` — unsubscribe security contract comment + `tooMany(`unsub|${clientIp(req)}`, 10, 15 * 60 * 1000)`.
- `server.js:17499` — boot log `trust proxy: ${TRUST_PROXY}`.
- `docker-compose.yml:43-46` — `env_file: - path: .env / required: false`; `docker-compose.yml:77` — `TRUST_PROXY: ${TRUST_PROXY:-true}`; `docker-compose.yml:104-108` — `expose: - '8080'` / `networks: - traefik`; labels 109-126.
- `.env.example:112-118` — comment "The code default is FALSE…" + `TRUST_PROXY=false`.
- `docs/DEPLOY.md:207-212`, `276-288`, `1380-1383` — trust model paragraphs (quoted in Existing Pins table).
- `docs/wiki/en/deploy-proxy-dns.md:55-110`, `249-255`; `docs/wiki/fr/deploy-proxy-dns.md:58-112`, `258-265`; `docs/wiki/en/deploy-quickstart.md:82-84`; `docs/wiki/fr/deploy-quickstart.md:86-89`; `docs/wiki/en/deploy-troubleshooting-limits.md:96-99`; `docs/wiki/fr/deploy-troubleshooting-limits.md:102-107`.
- `test/error-codes.test.mjs:454-517` — WR-03 tests and stale comment.
- `test/login-throttle.test.mjs:1-70`, `285-333` — harness (`TRUST_PROXY: 'true'`, single-value XFF) and D-68 test.
- `test/hardening.test.mjs:1-15`, `82-152`, `154-279` — `invite|ip` ledger comment, `trustProxyServer()` helper, HARD-05 first-value XFH tests, HARD-04/03/02 tests.
- `test/tfa-enrollment.test.mjs:1-67`, `180-204`, `255-339` — D-11 6th-attempt lockout, comments.
- `test/tfa-login.test.mjs:1-100`, `225-333` — raw helper, D-66 challenge death, D-03 budget carry-over.
- `test/unsubscribe-route.test.mjs:310-345` — source pin anchors.
- `test/compose-config.test.mjs:1-110` — compose parse/config two-layer pattern, image guard.
- `test/wiki-validation-134.test.mjs:300-340` — deploy-key/clone command check for `deploy-proxy-dns` EN/FR.
- `test/wiki-structure.test.mjs:163` — `deploy-proxy-dns` required dev slug.
- `test/wiki-i18n.test.mjs:36-193` — switcher/chrome/FR terminology checks.
- `test/creation-gate.test.mjs:107` — boot-refuse test precedent.
- `test/helpers/server.mjs:25-240` — `BASE_ENV`, `startServer({env})`, readiness gate, `client()`, `login()`.
- `test/oidc-docs.test.mjs:75-84`, `247-280` — `.env.example` OIDC comment pin (separate block).
- `package.json:1-80` — scripts, `engines.node >=24`, dependencies, devDependencies.
- `.prettierrc.json` / `.prettierignore` — printWidth 160, singleQuote; `docs`, `README.md` ignored.
- `.planning/config.json` — no `workflow.nyquist_validation` key.
- `.planning/REQUIREMENTS.md:1-30` — NV2/NV5 verbatim requirement text; `.planning/ROADMAP.md:20-45` — Phase 192 name/scope.
- `AGENTS.md:1-40` — release tagging rules.
- `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md:43-78` (NV2), `156-198` (NV5) — read-only evidence base; never modify.
- Shell verifications: `node --version` → `v24.21.0`; `npm --version` → `11.19.0`; `docker --version` → `Docker version 29.10.2`; `docker compose version` → `Docker Compose version v5.8.1`; `git tag --list 'v*' --sort=-v:refname | head -3` → `v3.30.2 / v3.30.1 / v3.30.0`; `node -e "…net.isIP…"` → `10.0.0.1` 4, `::1` 6, `2001:db8::1` 6, `::ffff:127.0.0.1` 6, `[::1]` 0, `10.0.0.1:8080` 0, `not-an-ip` 0, `''` 0.

### Secondary (MEDIUM confidence — official docs fetched this session)

- [CITED: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header] — `$proxy_add_x_forwarded_for` definition (appends `$remote_addr` to the client's X-Forwarded-For, comma-separated; equals `$remote_addr` when absent).
- [CITED: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy] — default sets/augments X-Forwarded-For, Proto, Host; ignores incoming X-Forwarded-* values to prevent spoofing unless `servers > trusted_proxies` admits the peer.
- [CITED: https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/] — `forwardedHeaders.notAppendXForwardedFor` default `false`; `forwardedHeaders.trustedIPs` / `insecure` options.

### Tertiary (LOW confidence)

- Operator deployment topology (whether a CDN sits in front of Traefik, whether `.env` sets `TRUST_PROXY`) is outside the repository — covered by deployment guidance and owner-observed checks in `NEEDS-VALIDATION.md:195-197`; not verifiable here.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new dependencies; Node built-ins verified (`node --version`, `net.isIP` probe); scripts and engine read from `package.json`.
- Architecture: HIGH — all identity/throttle code, compose, docs and test pins read verbatim with line ranges this session; hop-aware selection rationale grounded in official proxy docs (CITED) and in-repo first-value helper.
- Pitfalls: HIGH — derived from read test harnesses, pinned source comments (`test/unsubscribe-route.test.mjs:314-329`, `test/hardening.test.mjs:89-152`) and verified `net.isIP` edge cases; regression-risk of new 2FA keys is logged as Assumption A1 to be confirmed by full `npm test`.

**Research date:** 2026-12-18
**Valid until:** 2027-01-17 (30 days — stable in-repo code; proxy docs stable)
