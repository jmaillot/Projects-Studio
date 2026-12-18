---
phase: 192-proxy-client-identity
plan: 01
subsystem: infra
tags: [proxy, x-forwarded-for, trust-proxy, rate-limit, docker-compose, node-net, security]

# Dependency graph
requires:
  - phase: 187
    provides: login two-stage throttle (login-acct account-bound stage) that keeps login non-evadable while XFF rotates
provides:
  - hop-aware clientIp(req) — under TRUST_PROXY the client identity is the X-Forwarded-For element TRUST_PROXY_HOPS from the right, validated with net.isIP, socket-peer fallback
  - TRUST_PROXY_HOPS env (integer 1-10, default 1, empty=1, invalid boot-refuses with exit 1)
  - compose TRUST_PROXY explicit opt-in (${TRUST_PROXY:-false}) — the shared external traefik network no longer grants forwarded-header trust by default
  - red-first regression suite test/proxy-client-identity.test.mjs (13 tests) pinning rotation resistance, hop selection, fallback, boundaries, and source invariants
affects: [192-02, 192-03 (docs), 196-campaign-close]

# Actuals (#2632)
actuals:
  tokens: 5359        # chars/4 over the realized diff (21437 chars, 6 files, +336/-5)
  tasks: 3
  commits: 4          # measured: git rev-list --count 6ed71970..HEAD

# Tech tracking
tech-stack:
  added: []           # zero new dependencies — node:net is a Node built-in
  patterns:
    - hop-aware forwarded-header identity (right-index selection + net.isIP + socket fallback)
    - sentinel env parse with boot-refuse (TRUST_PROXY_HOPS: empty=1, /^\d+$/ in 1..10, else null → exit 1)

key-files:
  created:
    - test/proxy-client-identity.test.mjs
  modified:
    - server.js
    - docker-compose.yml
    - test/compose-config.test.mjs
    - test/error-codes.test.mjs
    - test/login-throttle.test.mjs

key-decisions:
  - "NV5 fixed at the single clientIp seam (one helper feeds all 8 tooMany(...clientIp(req)) sites plus session/audit/log identity) — no per-route patching"
  - "TRUST_PROXY_HOPS defaults to 1 via .env passthrough; NO compose environment: entry so the compose file cannot shadow .env"
  - "Short chains and non-IP candidates always fall back to the socket peer — never to a client-controlled element"
  - "firstForwardedValue / proto / publicBase / sameOrigin byte-for-byte unchanged (HARD-05 first-value discipline preserved; suite re-run green)"
  - "GREEN commit uses fix(192-01) scope per the plan-mandated message (RED used test(192-01)); same pattern as 191-01"

patterns-established:
  - "Hop-aware XFF identity: parts[parts.length - TRUST_PROXY_HOPS] + net.isIP validation + socket-peer fallback, applied once inside clientIp"
  - "Six-attempt signup burst harness with header-builder for throttle-key rotation tests"

requirements-completed: [NV5, NV2]  # copied verbatim from the plan frontmatter (requirements: [NV5, NV2] order preserved as NV5 first per plan must_haves)

coverage:
  - id: D1
    description: "NV5: under TRUST_PROXY, clientIp resolves the XFF entry TRUST_PROXY_HOPS from the right, validated with net.isIP, falling back to the socket peer — rotating the left-most element can no longer mint fresh address-keyed throttle budgets"
    requirement: NV5
    verification:
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: rotating the left-most X-Forwarded-For hop cannot evade the signup throttle under TRUST_PROXY"
        status: pass
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: an invalid selected X-Forwarded-For candidate falls back to the socket peer"
        status: pass
    human_judgment: false
  - id: D2
    description: "TRUST_PROXY_HOPS semantics: hops=2 selects the second-from-right element; chains shorter than the hop count or invalid selected candidates fall back to the socket peer; exact-length chains select the left (misconfiguration pinned as all-400/never-429); tokens 0/-1/abc/1.5/11/1e1/+2 boot-refuse exit 1 naming the variable and the 1 to 10 range; 1 and 10 boot; empty/whitespace act as hop 1"
    requirement: NV5
    verification:
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: TRUST_PROXY_HOPS=2 selects the second element from the right and short/invalid chains fall back to the socket peer"
        status: pass
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: invalid TRUST_PROXY_HOPS token \"0\" boot-refuses with exit 1 naming the variable and the 1 to 10 range (loop: 0/-1/abc/1.5/11/1e1/+2)"
        status: pass
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: TRUST_PROXY_HOPS boundary tokens 1 and 10 boot healthy"
        status: pass
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: empty and whitespace TRUST_PROXY_HOPS tokens boot and behave as hop 1"
        status: pass
      - kind: unit
        ref: "tests/test/proxy-client-identity.test.mjs#NV5: server source keeps hop-aware selection, socket fallback, and first-value host discipline"
        status: pass
    human_judgment: false
  - id: D3
    description: "NV2: docker-compose.yml interpolates TRUST_PROXY with ${TRUST_PROXY:-false} (unset or empty resolves false), NV2 comment names the shared external traefik network and the .env opt-in, no TRUST_PROXY_HOPS environment entry"
    requirement: NV2
    verification:
      - kind: unit
        ref: "tests/test/compose-config.test.mjs#compose defaults TRUST_PROXY to false (explicit opt-in, NV2)"
        status: pass
      - kind: integration
        ref: "tests/test/compose-config.test.mjs#docker compose config renders TRUST_PROXY as \"false\" with the variable unset (NV2)"
        status: pass
    human_judgment: false
  - id: D4
    description: "HARD-05 and single-value XFF harnesses unchanged: firstForwardedValue/proto/publicBase/sameOrigin byte-identical; stale XFF comments corrected in error-codes and login-throttle with zero assertion changes"
    requirement: NV5
    verification:
      - kind: unit
        ref: "command: node --test test/error-codes.test.mjs test/login-throttle.test.mjs test/hardening.test.mjs (44/44 pass)"
        status: pass
      - kind: unit
        ref: "tests/test/hardening.test.mjs#multi-value x-forwarded-host behaves by its FIRST value in sameOrigin (HARD-05)"
        status: pass
    human_judgment: false

# Metrics
duration: 12 min
completed: 2026-12-18
status: complete
plan_head_before: 6ed71970e0f14883a36abe8746a28c369d333162
plan_head_after: e1931b752f6e2147bdb0d6fbcd9973c5cd9adbee
commits: 4
---

# Phase 192 Plan 01: Proxy & Client Identity Summary

**Hop-aware `clientIp` (TRUST_PROXY_HOPS from the right, net.isIP-validated, socket fallback) closes the XFF-rotation throttle evasion, and compose TRUST_PROXY flips to explicit `${TRUST_PROXY:-false}` opt-in — both red-first pinned.**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-18T09:40:24Z
- **Completed:** 2026-12-18T09:52:35Z
- **Tasks:** 3
- **Files modified:** 6

## Red-First Evidence (NV5)

Recorded on the unfixed tree BEFORE the server fix commit (RED gate: `gsd_run check tdd-red-evidence` → **RED_EVIDENCE_OK**):

```
$ node --test --test-reporter=tap test/proxy-client-identity.test.mjs   # exit 1
not ok 1 - NV5: rotating the left-most X-Forwarded-For hop cannot evade the signup throttle under TRUST_PROXY
# tests 1  # pass 0  # fail 1
  AssertionError [ERR_ASSERTION]: the 6th request from the same trusted hop must be throttled
  400 !== 429
```

Attempts 1-5 were 400 validation rejections and the 6th was 400 (`passwordTooWeak`) instead of 429 `tooManyAttempts` — the unfixed left-most read minted a fresh `signup|10.9.0.<n>` budget per request. Post-fix the 6th is 429 `tooManyAttempts` and the suite is 13/13 green.

## Accomplishments

- **NV5 fixed at the client-identity seam:** `server.js` gains `import net from 'node:net'`, the `TRUST_PROXY_HOPS` sentinel parse (empty → 1, `/^\d+$/` in 1..10 → that number, anything else → null), a boot-refuse naming the variable/rejected value/accepted range, and `forwardedClientIp(req)` selecting `parts[parts.length - TRUST_PROXY_HOPS]` with `net.isIP` validation and socket-peer fallback. `clientIp(req)` uses it only under `TRUST_PROXY`; every address-keyed throttle (`signup|`, `invite|`, `unsub|`, `oidc|`, `login-ip|`, `2fa-*`) is covered by the one seam.
- **NV2 compose posture:** `docker-compose.yml` now interpolates `TRUST_PROXY: ${TRUST_PROXY:-false}` (unset or empty resolves false) with the NV2 comment; no `TRUST_PROXY_HOPS` environment entry (`.env` passthrough + code default 1); networks/labels/volumes/other env lines untouched.
- **Pins:** new 13-test suite `test/proxy-client-identity.test.mjs` (signup left-most rotation, hops=2 three-element/short-chain/exact-length selection, invalid-candidate fallback, 7 invalid-token boot-refuses, boundary 1/10, empty/whitespace-as-1, source pin asserting hop-aware selection + `net.isIP(candidate)` + a `clientIp` body with no `firstForwardedValue` call + unchanged HARD-05 first-value return); `test/compose-config.test.mjs` gains the NV2 parse pin (asserts `:-false`, rejects `:-true`/`:?`/bare `${TRUST_PROXY}`/any `TRUST_PROXY_HOPS:` key) and a docker-gated rendered-config assertion `TRUST_PROXY: "false"` (ran for real — Docker available).
- **Comment-only corrections:** `test/error-codes.test.mjs` (phase-187 `login-acct` stage makes the 11th attempt a 429 while XFF rotates; single-value XFF still simulates distinct addresses under hop-aware `clientIp`) and `test/login-throttle.test.mjs` (single-value XFF resolves to that value at default hops=1). No assertion or harness-logic change; `test/hardening.test.mjs` untouched.

## Task Commits

Each task was committed atomically (TDD RED → GREEN for Task 1):

1. **Task 1 (RED): red-first NV5 signup XFF rotation regression** - `3f3166b6` (test)
2. **Task 1 (GREEN): hop-aware clientIp fix** - `e94fb138` (fix)
3. **Task 2: TRUST_PROXY_HOPS semantics/boundary pins + stale XFF comments** - `f1c95c84` (test)
4. **Task 3: compose TRUST_PROXY default flip + parse/rendered pins** - `e1931b75` (fix)

**Plan metadata:** committed separately after this SUMMARY.

## Files Created/Modified

- `server.js` — `node:net` import; `TRUST_PROXY_HOPS` sentinel parse + boot-refuse; `forwardedClientIp(req)`/`clientIp(req)` rewrite; env header `TRUST_PROXY_HOPS=1` doc line; optional `(hops: N)` boot-log segment
- `docker-compose.yml` — `TRUST_PROXY: ${TRUST_PROXY:-false}` + NV2 comment; no `TRUST_PROXY_HOPS` entry
- `test/proxy-client-identity.test.mjs` — NEW 13-test NV5 regression suite (red-first signup rotation + hops/boundary/fallback/boot-refuse/source pins)
- `test/compose-config.test.mjs` — NV2 parse pin + docker-gated rendered-config assertion
- `test/error-codes.test.mjs` — stale XFF/login-budget comment corrected (comment only)
- `test/login-throttle.test.mjs` — harness header comment extended for hop-aware identity (comment only)

## Verification Results (final runs)

| Command | Result |
|---|---|
| `node --test test/proxy-client-identity.test.mjs` | 13/13 pass, exit 0 |
| `node --test test/compose-config.test.mjs` | 7/7 pass, exit 0 (rendered-config ran with Docker 29.x, no skip) |
| `node --test test/error-codes.test.mjs test/login-throttle.test.mjs test/hardening.test.mjs` | 44/44 pass, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 |

**Known pre-existing failure (out of scope, NOT introduced by this plan, not fixed here per plan instruction):** `node --test test/release-identity.test.mjs` → 1/2 pass, 1 fail — the three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (moved by archive commit b6cfeef4, tracked in STATE.md blockers since 191-01). This is why the full `npm test` exit 0 is not this plan's gate; targeted suites were run instead.

## Decisions Made

- NV5 fixed at the single `clientIp` seam (52 call sites: all throttles, sessions, audit_log, logs) rather than per-route patches — one fix covers every address-keyed surface.
- `TRUST_PROXY_HOPS` is NOT added to the compose `environment:` block — `env_file: .env` passes it and the code default is 1; an entry would shadow `.env`.
- Fallback is always the socket peer — never the left-most or any client-supplied element, even when the chain is short or the candidate is not a bare IP literal.
- `firstForwardedValue`/`proto`/`publicBase`/`sameOrigin` left byte-for-byte unchanged (HARD-05 pins re-run green); the unsubscribe contract comment untouched.
- GREEN commit used `fix(192-01)` scope (plan-mandated message) instead of the generic TDD `feat` prefix — same precedent as 191-01.

## Deviations from Plan

None - plan executed exactly as written. (One formatting-only prettier pass applied to `server.js` and `test/compose-config.test.mjs` before their respective commits to satisfy `npm run format:check` — no semantic change, within the task's own verify gate.)

## Issues Encountered

- The TDD RED-evidence gate initially classified the first record `INVALID_RED (zero_tests_discovered)` because Node 24's default spec reporter is not TAP; re-ran with `--test-reporter=tap` and the gate returned `RED_EVIDENCE_OK`. No code change involved.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `TRUST_PROXY_HOPS` + hop-aware identity shipped and pinned; docs work (`.env.example`, `docs/DEPLOY.md`, six EN/FR wiki pages, `test/proxy-docs-pin.test.mjs`) is planned separately in 192-03 per this plan's scope.
- The 2FA companion account budgets (`2fa-verify-acct|`/`2fa-login-acct|`) named in the research are NOT part of this plan — verify they are covered by another plan in the phase before phase close.
- Ready for 192-02 (per wave order) / 192-03.

---
*Phase: 192-proxy-client-identity*
*Completed: 2026-12-18*

## Self-Check: PASSED

- Created files verified on disk: `test/proxy-client-identity.test.mjs`, `docker-compose.yml`, `server.js` (modified), `test/compose-config.test.mjs`, `test/error-codes.test.mjs`, `test/login-throttle.test.mjs` (modified).
- All 5 commits verified in git log: `3f3166b6`, `e94fb138`, `f1c95c84`, `e1931b75`, `25b4a7d2`.
- All task-level acceptance criteria re-run: 13/13 + 7/7 + 44/44 targeted tests, lint exit 0, format:check exit 0.
- Plan-level `<verification>` block executed and recorded above; known pre-existing `test/release-identity.test.mjs` failure documented (out of scope).

