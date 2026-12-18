---
phase: 192-proxy-client-identity
plan: 03
subsystem: docs
tags: [trust-proxy, x-forwarded-for, nginx, traefik, docs, wiki, node-test, security]

# Dependency graph
requires:
  - phase: 192-01
    provides: hop-aware clientIp (TRUST_PROXY_HOPS from the right, net.isIP, socket-peer fallback) and compose TRUST_PROXY explicit opt-in ${TRUST_PROXY:-false} — the exact contract these docs must describe
provides:
  - operator-facing NV2/NV5 deployment guidance: .env.example TRUST_PROXY comment + TRUST_PROXY_HOPS=1 block; docs/DEPLOY.md sample env hops line, rewritten compose-default/hop-aware note, updated operational-limits bullet
  - six EN/FR wiki pages documenting the X-Forwarded-For append obligation, the corrected Nginx snippet ($proxy_add_x_forwarded_for, four directives), the compose opt-in default posture, and TRUST_PROXY_HOPS semantics
  - test/proxy-docs-pin.test.mjs — 4-test docs pin suite preventing regression of the stale compose-defaults-true claims and the missing-Nginx-XFF directive
affects: [196-campaign-close (NV2/NV5 terminal verdicts)]

# Actuals (#2632)
actuals:
  tokens: 6800        # chars/4 over the realized diff (27199 chars, 9 files, +207/-43)
  tasks: 3
  commits: 3          # measured: git rev-list --count 7d1fa12b..HEAD

# Tech tracking
tech-stack:
  added: []           # zero new dependencies — node:test / node:assert / node:fs only
  patterns:
    - docs-pinning discipline (fs-read the real guidance, pin claims + stale-claim absence, twin-language parity)

key-files:
  created:
    - test/proxy-docs-pin.test.mjs
  modified:
    - .env.example
    - docs/DEPLOY.md
    - docs/wiki/en/deploy-proxy-dns.md
    - docs/wiki/fr/deploy-proxy-dns.md
    - docs/wiki/en/deploy-quickstart.md
    - docs/wiki/fr/deploy-quickstart.md
    - docs/wiki/en/deploy-troubleshooting-limits.md
    - docs/wiki/fr/deploy-troubleshooting-limits.md

key-decisions:
  - "Nginx snippet XFF line uses the exact pinned literal `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` (single space) — alignment spacing broke the pin and was amended into the wiki commit"
  - "docs/DEPLOY.md never mentions the removed ${TRUST_PROXY:-true} literal except via its absence pin — the new text documents ${TRUST_PROXY:-false} only"
  - "FR stale-claim pin asserts both the paired check (no 'le fichier compose' + 'le définit') and the exact old parenthetical, mirroring the EN absence pin"

patterns-established:
  - "Docs pin suite shape: one test per guidance surface, includes-claims + absence-of-stale-claims + language-specific wording regexes (all four directives / quatre directives)"

requirements-completed: [NV2, NV5]  # copied verbatim from the plan frontmatter

coverage:
  - id: D1
    description: ".env.example documents the NV2 compose opt-in default (TRUST_PROXY stays false; comment states the bundled compose defaults false with explicit .env opt-in) and the TRUST_PROXY_HOPS=1 block (default 1, integer 1-10, boot refusal, right-hop selection, IP-literal validation, socket fallback, number-of-appending-proxies guidance)"
    requirement: NV2
    verification:
      - kind: unit
        ref: "tests/test/proxy-docs-pin.test.mjs#.env.example pins TRUST_PROXY=false and TRUST_PROXY_HOPS=1"
        status: pass
    human_judgment: false
  - id: D2
    description: "docs/DEPLOY.md documents the compose opt-in default and hop-aware identity: sample env TRUST_PROXY_HOPS=1 after TRUST_PROXY=true, rewritten note (compose default false + explicit opt-in; hop-aware paragraph with append-only proxies, right-hop selection, net.isIP, socket fallback, left-most entries client-supplied, 1-10 boot refusal), operational-limits bullet updated"
    requirement: NV5
    verification:
      - kind: unit
        ref: "tests/test/proxy-docs-pin.test.mjs#docs/DEPLOY.md documents the compose opt-in default and hop-aware identity"
        status: pass
    human_judgment: false
  - id: D3
    description: "Both deploy-proxy-dns twins: XFF append obligation + TRUST_PROXY_HOPS in the proxy bullet, Nginx table row names all three forwarded headers, Traefik/Caddy rows note default XFF append, Nginx snippet carries proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; with EN 'all four directives' / FR 'quatre directives', opt-in default sentence replaces the stale compose-passes-true claim, TRUST_PROXY_HOPS paragraph added"
    requirement: NV5
    verification:
      - kind: unit
        ref: "tests/test/proxy-docs-pin.test.mjs#wiki proxy pages pin the Nginx X-Forwarded-For directive and opt-in default (EN + FR)"
        status: pass
      - kind: unit
        ref: "command: node --test test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs (34/34 pass)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Both deploy-quickstart twins show TRUST_PROXY_HOPS=1 after TRUST_PROXY=true with the compose-default-false opt-in comment; both deploy-troubleshooting-limits twins drop the stale parenthetical and state the opt-in default + TRUST_PROXY_HOPS semantics"
    requirement: NV2
    verification:
      - kind: unit
        ref: "tests/test/proxy-docs-pin.test.mjs#wiki quickstart and troubleshooting pages pin TRUST_PROXY_HOPS and the opt-in default (EN + FR)"
        status: pass
    human_judgment: false
  - id: D5
    description: "T-192-04 mitigation closure: every documented claim and stale-claim absence is pinned by test/proxy-docs-pin.test.mjs; lint and format checks stay green so the pin file cannot drift"
    requirement: NV5
    verification:
      - kind: unit
        ref: "command: npm run lint && npm run format:check (both exit 0)"
        status: pass
    human_judgment: false

# Metrics
duration: 7 min
completed: 2026-12-18
status: complete
plan_head_before: 7d1fa12b230dccfc9e1b21057d898e132268062f
plan_head_after: c82db43846380bbbfcb45a7db58f7c96e59ec039
commits: 3
---

# Phase 192 Plan 03: Proxy Deployment Guidance Docs Summary

**Operator-facing NV2/NV5 guidance aligned with the shipped compose opt-in default and hop-aware identity — `.env.example` and `docs/DEPLOY.md` document `TRUST_PROXY_HOPS`, the six EN/FR wiki twins gain the Nginx `X-Forwarded-For` append directive and lose the stale compose-enables-trust claims, all pinned by a 4-test docs suite.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-18T09:57:05Z
- **Completed:** 2026-12-18T10:04Z
- **Tasks:** 3
- **Files modified:** 9 (1 created, 8 edited)

## Accomplishments

- **`.env.example`:** `TRUST_PROXY` comment now states the code default is false AND the bundled `docker-compose.yml` also defaults false (`${TRUST_PROXY:-false}`), making forwarded-header trust an explicit `.env` opt-in; new `TRUST_PROXY_HOPS=1` block documents the appending-proxy count (default 1), right-hop entry selection, IP-literal validation, socket-peer fallback, the integer 1-10 range with boot refusal, and the raise-only-when-that-many-append guidance (CDN + Traefik example). The OIDC block is untouched.
- **`docs/DEPLOY.md`:** sample env gains `TRUST_PROXY_HOPS=1` after `TRUST_PROXY=true` with the Traefik opt-in comment; the note below the block is rewritten — the compose now defaults `TRUST_PROXY` to false (explicit opt-in, matching the code default; `.env.example` ships false; the block sets true because the section documents the Traefik deployment) — followed by a hop-aware-identity paragraph (append-only proxies: Traefik/Caddy by default, Nginx via `$proxy_add_x_forwarded_for`; right-hop selection with `net.isIP`; socket fallback on short/invalid chains; left-most entries client-supplied; 1-10 boot refusal). The §12 operational-limits `TRUST_PROXY` bullet now covers `TRUST_PROXY_HOPS`, `net.isIP`, socket fallback, and the compose opt-in default. No `--repo`/`git clone` line touched.
- **Six EN/FR wiki twins:** `deploy-proxy-dns` (both languages) adds the `X-Forwarded-For` append obligation + `TRUST_PROXY_HOPS` to the proxy bullet, updates the table (Nginx row names all three forwarded headers; Traefik/Caddy rows note default append), extends the Nginx snippet with `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` under four-directive wording (EN "all four directives" / FR "quatre directives"), replaces the stale compose-passes-true sentence with the opt-in posture, and adds a `TRUST_PROXY_HOPS` paragraph. `deploy-quickstart` twins show `TRUST_PROXY_HOPS=1` after `TRUST_PROXY=true` with the opt-in comment. `deploy-troubleshooting-limits` twins drop the compose-sets-it parenthetical and state the opt-in default + hop semantics. EN and FR stay technically equivalent; no clone lines touched.
- **Pins:** new `test/proxy-docs-pin.test.mjs` (4 tests) fs-reads the real guidance and asserts the env pins, the DEPLOY hops line + `net.isIP` + absence of the historic `${TRUST_PROXY:-true}` literal, the Nginx XFF directive + four-directive wording in both languages, `TRUST_PROXY_HOPS` presence in quickstart/troubleshooting twins, and absence of every stale compose-sets-it claim.

## Task Commits

Each task was committed atomically:

1. **Task 1: env sample + deploy guide opt-in/hops documentation** - `a8b01afd` (docs)
2. **Task 2: six EN/FR wiki pages — XFF obligation, Nginx directive, hops** - `0d0924a9` (docs; amended to include the exact pinned XFF directive literal)
3. **Task 3: NV2/NV5 deployment-guidance pin suite** - `c82db438` (test)

**Plan metadata:** committed separately after this SUMMARY.

## Files Created/Modified

- `.env.example` — TRUST_PROXY comment (compose default false, explicit opt-in) + new TRUST_PROXY_HOPS=1 block
- `docs/DEPLOY.md` — sample env hops line; rewritten compose-default + hop-aware note; operational-limits bullet update
- `docs/wiki/en/deploy-proxy-dns.md`, `docs/wiki/fr/deploy-proxy-dns.md` — obligations bullet, proxy table, Nginx snippet + wording, opt-in sentence, hops paragraph
- `docs/wiki/en/deploy-quickstart.md`, `docs/wiki/fr/deploy-quickstart.md` — TRUST_PROXY comment + TRUST_PROXY_HOPS=1 line
- `docs/wiki/en/deploy-troubleshooting-limits.md`, `docs/wiki/fr/deploy-troubleshooting-limits.md` — TRUST_PROXY bullet rewrite
- `test/proxy-docs-pin.test.mjs` — NEW 4-test docs pin suite

## Verification Results (final runs)

| Command | Result |
|---|---|
| `node --test test/proxy-docs-pin.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs test/oidc-docs.test.mjs` | 59/59 pass, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 |

**Known pre-existing failure (out of scope, unchanged by this plan):** `node --test test/release-identity.test.mjs` still fails its three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (moved by archive commit b6cfeef4; tracked in STATE.md blockers since 191-01). Per the plan's verification block, the full `npm test` is not this plan's gate; targeted suites were run instead.

## Decisions Made

- The Nginx XFF line ships as the exact pinned literal (single space after the header name) — an aligned-spacing variant failed the pin's `includes` assertion, so the snippet spacing was amended into the Task 2 commit rather than loosening the pin.
- The DEPLOY.md rewrite mentions only `${TRUST_PROXY:-false}`; the historic `${TRUST_PROXY:-true}` literal survives nowhere in the file, and the pin enforces that absence.
- The FR stale-claim pin uses both the paired `le fichier compose`/`le définit` check and the exact old parenthetical, mirroring the EN absence pin for twin-language parity.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- First pin run failed one assertion: the newly added Nginx XFF line was column-aligned (`X-Forwarded-For   $proxy…`) while the plan pins the single-space directive literal. Fixed the snippet spacing in both languages (amended into the Task 2 commit `0d0924a9`); the pin stayed strict rather than accommodating the variant.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 192 surface complete: code (192-01), any 192-02 work, and operator docs (this plan) now agree on the compose opt-in default and `TRUST_PROXY_HOPS` semantics; NV2/NV5 docs evidence is pinned for the Phase 196 campaign close.
- The `test/release-identity.test.mjs` CHANGELOG-link failure remains tracked in STATE.md blockers — resolve before the Phase 196 integrated gate.

---
*Phase: 192-proxy-client-identity*
*Completed: 2026-12-18*

## Self-Check: PASSED

- Created files verified on disk: `test/proxy-docs-pin.test.mjs`; all 8 edited files present (`.env.example`, `docs/DEPLOY.md`, six wiki twins).
- Content pins verified by grep: `TRUST_PROXY=false` + `TRUST_PROXY_HOPS=1` standalone lines in `.env.example`; `TRUST_PROXY_HOPS=1` + `net.isIP` in `docs/DEPLOY.md` with `${TRUST_PROXY:-true}` absent; `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` in both `deploy-proxy-dns` twins; `TRUST_PROXY_HOPS=1` in both quickstart twins.
- All 3 commits verified in git log: `a8b01afd`, `0d0924a9`, `c82db438`.
- All task-level acceptance criteria re-run: 59/59 targeted tests (pin + wiki structure + i18n + validation + oidc), lint exit 0, format:check exit 0.
- Plan-level `<verification>` block executed and recorded above; known pre-existing `test/release-identity.test.mjs` failure documented (out of scope).
