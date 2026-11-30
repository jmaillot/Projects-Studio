# Project Research Summary

**Project:** gr8r — milestone v3.16: OIDC Multi-Mode Token Auth (PKCE-only / client secret / client certificate)
**Domain:** Self-hosted zero-dependency Node.js OIDC relying party (Entra ID) — token-endpoint client authentication modes
**Researched:** 2026-11-30
**Confidence:** HIGH (official Microsoft Learn docs read live; RFCs pinned by section; node:crypto APIs verified empirically on the repo runtime, node v24.21.0; full gr8r source read by architecture/pitfalls researchers)

## Executive Summary

This milestone adds a deliberate three-mode selector for token-endpoint client authentication to gr8r's existing hand-rolled, zero-dependency Entra ID SSO implementation: **PKCE-only** (public client, no credential — the documented default), **client secret** (existing behavior, preserved byte-identically), and **client certificate** (private_key_jwt, RFC 7523). The owner-fixed design constraints were validated across all four research streams with essentially no pushback — with one correction the researchers converged on and the owner has adopted: the client assertion must use **PS256 + `x5t#S256`** (base64url SHA-256 of the DER cert), `aud` = the exact tenant token endpoint URL, fresh `jti` per exchange, `exp` ≤ 10 min. RS256 + SHA-1 `x5t` remains a documented fallback only.

The recommended approach is a **resolver-first refactor confined almost entirely to `oidc.js`**: mode is *derived* from env vars (never declared), ambiguity is refused fail-closed at boot under the D-02 no-oracle pattern, PKCE rides as a constant layer in all three modes (RFC 9700 mandate), and the assertion builder is ~15 lines of `node:crypto` — zero new npm dependencies, all crypto APIs empirically verified on the repo runtime. Industry comparison confirms the design is ahead of the self-hosted field: no peer (GitLab, Outline, Gitea, Authentik) offers private_key_jwt as an RP mode, and none has a mode concept at all — gr8r's boot-time named-mode refusal is strictly better than the opaque token-time failures peers produce.

The dominant risks are operational, not crypto: (1) multi-line PEM mangled by docker-compose/systemd env quoting — the #1 self-hoster failure mode, mitigated by boot-time parse/normalize/refuse and file-path-first docs; (2) silent credential leakage through debugging logs (the POST body is a hand-assembled local variable right where developers debug) — mitigated by scoped construction, redacted logging, and a log-sink contract test; and (3) backward-compat breakage of every existing secret-mode deployment — mitigated by writing a v3.15 byte-pin POST-body test **before** touching `exchangeCode`, and an explicit owner ruling on whether the new boot-refusals may reject configs that previously booted.

## Key Findings

### Recommended Stack

**Zero new dependencies.** The `jsonwebtoken`/`jose`/`openid-client` ban (D-01 invariant, pinned by `test/dependencies.test.mjs`) holds; the assertion is ~15 lines of `node:crypto`. All changes live in `oidc.js` (`readConfig`, `exchangeCode` body assembly, two new helpers) plus three documentation touchpoints outside it. No DDL, no SPA diff.

**Core technologies:**
- `node:crypto` `X509Certificate` (Node ≥ 15.6; repo runs v24.21.0): parse operator PEM, expose `.raw` (DER) for thumbprints — verified empirically.
- `node:crypto` `crypto.sign('sha256', data, { key, padding: RSA_PKCS1_PSS_PADDING, saltLength: 32 })`: PS256 assertion signing — verified round-trip on v24.
- `node:crypto` `createHash('sha256'|'sha1')`: `x5t#S256` (primary) and legacy `x5t` (fallback) thumbprints — both one-liners from `.raw`.
- global fetch (existing): token POST; only the body varies per mode. AbortSignal.timeout(10s) house rule unchanged.

**Fixed assertion spec (owner-confirmed, supersedes seed assumption):** header `{ alg: 'PS256', typ: 'JWT', 'x5t#S256': base64url(SHA-256(DER)) }`; claims `iss` = `sub` = clientId, `aud` = exact tenant token endpoint URL (`https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token` — taken from discovery's `token_endpoint`, never a second constant), `jti` = `crypto.randomUUID()` fresh per exchange, `nbf` = now − 60s, `exp` ≤ now + 600s. Built per-POST, never cached. `client_secret_post` stays (no switch to Basic).

### Expected Features

**Must have (table stakes):**
- Boot-time mode resolution with the fail-closed decision table + D-11-style named-mode boot log — everything hangs off it
- PKCE-only default mode (`pkcePair()` untouched; token body simply omits credentials)
- Secret mode preserved byte-identically under the resolver (v3.15 byte-pin test written first)
- Certificate mode: inline PEM + `*_FILE` variants, x5t#S256 thumbprint, PS256 assertion, zero deps
- DEPLOY.md: three-mode Entra setup checklists, PKCE-always explanation, AADSTS symptom table, secret rotation runbook, cert rotation runbook
- Localized refusal keys for ambiguity/validation failures (same-commit rule)

**Should have (differentiators):**
- Settings surface read-only "resolved auth mode" display (env custody unchanged — credentials never in DB/UI)
- Boot cert-expiry warning (cheap: cert parsed at boot anyway)
- Local cert/key pairing check at boot (mismatched pair → boot-refuse; Entra's symptom is indistinguishable otherwise)

**Defer (v2+):**
- Dual-key overlap cert rotation; mTLS / RFC 8705 modes; multi-IdP; UI-editable credentials (anti-feature — contradicts env-custody precedent)

### Architecture Approach

One-module refactor: `readConfig` gains a pure `resolveCredential()` (mode derived from env: secret present → secret; cert+key in the *same form* → cert; neither → pkce; anything ambiguous → null, indistinguishable from "off" under D-02). `exchangeCode` gains a token-body switch on `config.authMode`; `code_verifier` rides unconditionally in every mode. New module-local helpers: cert/key loader (inline-or-file, boot-frozen, normalized, pair-checked) and `buildClientAssertion()` (PS256, x5t#S256). `buildAuthUrl()`, `pkcePair()`, `verifyIdToken()`, all server.js routes, and the SPA are untouched. Layering contract: state/nonce checks sit *outside* the mode branch; generic `sso=error` redirect preserved (DP-4); mode named only in server logs.

**Major components:**
1. `resolveCredential(env)` — pure, fully unit-testable; the single fan-out point every other feature reads
2. `loadCertCredential(env)` — file-or-inline PEM loading, `\n`/CRLF normalization, parse + cert-vs-key sniff + pairing check, all at boot, fail-closed
3. `buildClientAssertion(config, tokenEndpoint)` — hand-rolled PS256 JWT, fresh per POST
4. `exchangeCode()` body switch — the only branched site; base params shared, credential fields appended per mode

### Critical Pitfalls

1. **Half-set config silently downgrades mode (P1)** — resolver must refuse on: cert without key, secret+cert ambiguity, mixed inline/file cert forms, empty-string vars ("empty ≠ unset"), unreadable paths, cert-that-is-a-key. Boot-refuse, never fall back; refusals stay silent (no oracle), success logs the resolved mode.
2. **`aud` wrong (P2)** — must be the *exact POSTed token endpoint* including `/token` suffix; `aud` = issuer or a hardcoded template fails with opaque `invalid_client`. Mock IdP asserts aud byte-for-byte.
3. **x5t/alg minefield (P4)** — three independent wrong ways (wrong hash, hashing PEM text instead of DER, base64 vs base64url); header alg must match actual padding. Golden-vector contract tests with a fixed cert.
4. **Multi-line PEM mangled by env (P5)** — the #1 self-hoster failure; boot-time `normalizePem()` (`\n` escape → newline, `\r` strip) + immediate parse validation. File paths documented as primary, inline as the caveat alternative.
5. **Backward-compat break of all existing secret deployments (P12)** — v3.15 secret POST body byte-pinned before any dispatch refactor; empty-string cert var handling (boot-refuse vs warn on previously-booting configs) needs an explicit owner ruling.

Also load-bearing: fresh `jti` per exchange / no assertion caching (P3), S256 asserted per-mode in e2e (P7), consume-once flow key on ALL callback exits (P8), no credential material in any log sink (P13), clock-skew window `nbf = now−60s` (P15).

## Implications for Roadmap

Based on research, suggested phase structure (matches the pitfall-to-phase mapping and the architecture build order):

### Phase 1: Config Resolver & Backward-Compat Pin
**Rationale:** The mode contract everything else consumes is defined here; the resolver is a pure function shipping secret-mode as a passthrough, so existing tests stay green and the lowest-risk surface lands first. The v3.15 byte-pin test must exist *before* any dispatch code changes.
**Delivers:** `resolveCredential()` fail-closed matrix, boot-frozen credential material, cert/key parsing + pairing check, named-mode boot log, refusal-key test matrix.
**Addresses:** P1 features (mode resolution, PKCE-only default enablement groundwork, secret preservation).
**Avoids:** Pitfalls 1, 5, 12, 16 (half-set fallback, PEM mangling, legacy break, wrong-cert sniff).
**Owner decisions to resolve here:** boot-refuse vs warn on legacy configs (P12); `OIDC_CLIENT_SECRET_FILE` symmetry.

### Phase 2: Assertion Builder & Mode Dispatch (Cert + PKCE modes)
**Rationale:** The builder is proven standalone (golden vectors, `crypto.verify` round-trip) before touching the POST path — then wired into `exchangeCode`'s body switch, where the mock IdP verifies the assertion like an id_token.
**Delivers:** `buildClientAssertion()` (PS256 + x5t#S256, fresh jti, nbf −60s/exp ≤ 600s), cert loader wiring, PKCE-only + cert mode token bodies, redacted logging discipline.
**Uses:** node:crypto only (STACK.md verified patterns); architecture components 2–4.
**Avoids:** Pitfalls 2, 3, 4, 7, 13, 15.
**Owner decisions to resolve here:** inline-PEM escaping convention for docs; boot log affirmation wording.

### Phase 3: Flow State, E2E & Multi-Instance Ruling
**Rationale:** Mode branches multiply callback early-return paths; the flow-consumption invariant (delete before mode dispatch, on all exits) must be pinned against the mock IdP with byte-level assertions once all three modes exist.
**Delivers:** E2E mode-matrix tests (S256 literal ×3 modes, aud byte-assert, consumed-once verifier, retry paths, eviction → clean `sso=error`), consume-once + TTL sweep pins.
**Addresses:** P6 flow-state persistence decision — **requires a D-record**: in-memory Map (document single-process requirement) vs dual-engine table (multi-instance PKCE deployments; known-shaped change but real scope).
**Avoids:** Pitfalls 6, 8, 9.

### Phase 4: Docs, Settings Surface & Security Review
**Rationale:** Written last, after contract text is stable; docs are mergeable independently and own all the Entra-blade operational traps the RP code cannot check.
**Delivers:** `.env.example` + DEPLOY.md three-mode checklists, "no redirect URI change required" callouts, AADSTS code table, rotation runbooks, compose newline snippet; settings read-only mode display; security review grep gates (no `===` on credential material, no body in log calls).
**Addresses:** P2 features (settings display, cert-expiry warning); localization same-commit keys.
**Avoids:** Pitfalls 10, 11, 12-upgrade-notes, 13, 14.

### Phase Ordering Rationale

- **Resolver first** because it is the single fan-out point; every other feature reads its output (FEATURES.md dependency graph). The backward-compat byte-pin is a pre-condition, not a cleanup.
- **Builder before wiring** mirrors the architecture build order: prove crypto standalone, then connect — the builder never touches redirect/callback code, so it cannot regress the PKCE layer.
- **E2E after all modes exist** because per-mode divergence (S256, nonce, consume-once) is the refactor hazard — one test per mode, not one shared test.
- **Docs last but same-milestone** — Entra setup steps and AADSTS tables are load-bearing deliverables (secret expiry is the #1 silent-SSO-death cause; operators cannot diagnose without them), not afterthoughts.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3:** if the owner rules multi-instance flow persistence in scope, the dual-engine table needs schema/dual-engine DDL research (known-shaped but zero-DDL-sensitive). If out of scope, planning is light.
- **Phase 2:** no further research needed — assertion spec fully pinned; only live-tenant UAT can validate PS256/x5t#S256 acceptance (RS256+SHA-1 fallback documented as a two-line change).

Phases with standard patterns (skip research-phase):
- **Phase 1:** pure-function resolver + established gr8r fail-closed patterns (parseDomainList tri-state, strict tokens, D-02/D-11 precedents).
- **Phase 4:** docs + read-only display + review gates — no novel patterns.

## Open Owner Decisions (for requirements/discuss-phase)

1. **`OIDC_CLIENT_SECRET_FILE` variant** — symmetry with cert/key `_FILE` variants; owner call.
2. **Boot log affirmation** — one `logInfo` line naming the resolved mode ("oidc: mode=cert") vs silence; architecture research recommends the affirmation (Entra admins need it), D-02 tolerates success-case logging.
3. **Flow-state persistence (P6)** — in-memory Map + documented single-process requirement vs dual-engine table for multi-instance PKCE deployments; needs a D-record in Phase 3.
4. **Boot-refuse vs warn on legacy configs (P12)** — e.g. secret + stray empty `OIDC_CERT_PATH=""` from a compose template that previously booted; conflicts with the strict fail-closed pattern; needs an explicit owner ruling + DEPLOY.md upgrade notes.
5. **Inline-PEM env escaping convention** — loader normalizes both raw-quoted and `\n`-escaped; owner picks the one documented convention for DEPLOY.md/compose snippets.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Microsoft Learn certificate-credentials doc (2026-06 update) read live; all node:crypto APIs empirically verified on repo runtime v24.21.0; RFCs pinned by section |
| Features | HIGH for industry norms + Entra setup; MEDIUM for per-product behavior details where only secondary sources were available |
| Architecture | HIGH | Full source read (`oidc.js`, `server.js`, tests, `.env.example`, DEPLOY.md); exact line-level integration points; empirical Node verification |
| Pitfalls | HIGH for protocol/Entra specifics and gr8r integration facts; MEDIUM for Docker/env operational pitfalls (community consensus, not MS docs) |

**Overall confidence:** HIGH

### Gaps to Address

- **Live-tenant UAT of PS256 + x5t#S256**: all crypto verification is local/empirical; acceptance against a real Entra tenant is untested. Mitigation: mock-IdP golden vectors now; RS256+SHA-1 fallback documented as a two-line change if UAT rejects.
- **Entra "Allow public client flows" semantics**: doc-read (MEDIUM) — whether the toggle is required for server-side web-platform auth-code+PKCE is ambiguous across MS docs; DEPLOY.md must own the AADSTS9002327-family symptom row regardless (P10).
- **Flow-state persistence (P6)**: blocked on the owner D-record; both options researched, neither implemented.
- **`OIDC_ISSUER_OVERRIDE` mock-IdP path**: assertion aud must derive from the same config as the POST URL so the test path exercises real derivation — pin this in the e2e design (P2 second variant).

## Sources

### Primary (HIGH confidence)
- Microsoft Learn — *Microsoft identity platform certificate credentials* (updated 2026-06): assertion claims/header, PS256, x5t#S256, exp ≤ 10 min, aud = token endpoint
- Microsoft Learn — *v2-oauth2-auth-code-flow* (PKCE methods, spa-redirect restrictions), *reference-error-codes* (AADSTS700025/7000215/7000218/50148), *application secrets policy* (24-month expiry)
- RFC 7636 §4.1–4.5, RFC 7523 §2.2/§3, RFC 6749 §2.3.1, RFC 7519 §4.1.7, RFC 9700 (Jan 2025, PKCE for all clients), OAuth 2.1 draft-15
- Local empirical verification (node v24.21.0): X509Certificate raw/fingerprint, SHA-1 vs SHA-256 thumbprints, PS256 + RS256 sign/verify round-trips
- GitLab OIDC docs + auth dev guidelines; Outline docs (read live) — mode/PKCE landscape
- MSAL Python/Node source — thumbprint branching, `thumbprintSha256` pattern
- gr8r source: `oidc.js` (full), `server.js:42,357-365,6836-7030`, `.env.example:160-182`, `docs/DEPLOY.md:301-357`, `test/oidc-sso.test.mjs`, `test/oidc-docs.test.mjs`

### Secondary (MEDIUM confidence)
- Authentik provider docs + homepage#7161 (public/confidential client-type failure mode)
- Keycloak "Signed JWT" authenticator (skycloak.io secondary source)
- Spring Security OAuth2 client reference (PKCE-auto-with-`none` pairing)
- OpenIDC/mod_auth_openidc discussion #762 (real-world aud-missing-`/token` failure)
- Community consensus on docker-compose/systemd PEM env mangling

---
*Research completed: 2026-11-30*
*Ready for roadmap: yes*
