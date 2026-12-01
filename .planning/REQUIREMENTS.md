# Requirements: Projects Studio — v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default

**Defined:** 2026-11-30
**Core Value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
**Sources:** SEED-261130-oidc-token-auth-modes.md (owner-confirmed design) + research (STACK/FEATURES/ARCHITECTURE/PITFALLS/SUMMARY, all HIGH confidence).

## v3.16 Requirements

Requirements for this milestone. Each maps to roadmap phases (traceability below).

### Mode Resolution & Config

- [x] **OIDC-01**: Self-hoster can run OIDC SSO with no credential at all (PKCE-only, public client) — mode derived when no credential env vars are set (documented default)
- [x] **OIDC-02**: Self-hoster can configure client secret mode — existing confidential behavior preserved, token POST body byte-identical (byte-pin test written before any dispatch refactor, per P12)
- [x] **OIDC-03**: Self-hoster can configure client certificate mode (private_key_jwt: PS256, `x5t#S256` = base64url(SHA-256(DER)), `aud` = exact tenant token endpoint URL, `jti` per exchange, `exp` ≤ 10 min, RS256/SHA-1 `x5t` documented as fallback)
- [x] **OIDC-04**: Credentials can be provided inline PEM or via `*_FILE` path variants: `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]`, `OIDC_CLIENT_SECRET[_FILE]`
- [x] **OIDC-05**: Ambiguous config fails closed — both secret and cert set, cert-without-key, or both inline and `_FILE` variants set → refused with clear log, never silently picked (D-02 no-oracle preserved)
- [x] **OIDC-06**: Legacy configs never boot-refuse — a previously-booting config keeps booting identically after upgrade (P12 owner ruling)
- [x] **OIDC-07**: Boot log affirms the resolved mode (`oidc: mode=pkce|secret|cert`), never credential contents (owner ruling: success-only logging)

### PKCE Layer

- [x] **OIDC-08**: PKCE (S256 verifier/challenge) is sent in ALL three modes — generated per login attempt (fresh verifier, never reused), stored with flow state, exchanged once (RFC 9700 / OAuth 2.1 mandate; never regress the secret-less path)

### Crypto & Dispatch

- [x] **OIDC-09**: Client assertion builder produces per-exchange signed JWTs via node:crypto only (zero new dependencies), proven standalone with golden vectors before wiring into `exchangeCode`
- [x] **OIDC-10**: Inline PEM loader tolerates raw multi-line AND `\n`-escaped forms (owner ruling); cert+key pair parsed and validated at boot — no lazy failure at first token exchange (P5)

### Verification

- [x] **OIDC-11**: All three modes pass mock-IdP e2e — consume-once flow invariant, fresh verifier per attempt, restart mid-login handled gracefully (in-memory flow state kept per owner ruling; multi-instance limitation documented, no DDL)

### Docs & UX

- [x] **OIDC-12**: Documentation covers the three modes + Entra admin setup per mode (public-client flows toggle for PKCE, cert upload for cert mode), PKCE-always explained, env-var matrix, AADSTS symptom table, credential rotation runbook
- [x] **OIDC-13**: Seed's post-implementation doc TODO discharged (checklist in SEED-261130-oidc-token-auth-modes.md — three-mode docs, env-var matrix, fail-closed rules, Entra setup per mode, settings/validation messaging)

## Future Requirements

- Settings read-only "resolved mode" display (research P2 follow-up)
- Boot cert-expiry warning (cert is parsed at boot anyway)
- Flow-state persistence to dual-engine table if multi-instance demand appears (needs D-record then)

## Out of Scope

- Group claims / app-roles redesign (the `groups`-claim overage → app-roles discussion) — separate future milestone; group mappings stay as-is
- Mode declared via explicit env var (e.g. `OIDC_AUTH_MODE`) — mode is always derived
- `client_secret_basic` HTTP Basic auth at token endpoint — `client_secret_post` stays
- New npm dependencies (JWT/signing libraries banned by project convention — node:crypto only)

## Owner Decisions (2026-11-30, recorded)

1. `OIDC_CLIENT_SECRET_FILE` variant: **yes** (symmetry)
2. Boot log of resolved mode: **yes** (success-only)
3. Flow state: **keep in-memory**, document limitation
4. Legacy configs: **never boot-refuse**
5. Inline PEM escaping: **accept both** raw and `\n`-escaped

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| OIDC-01 | Phase 130 | Complete |
| OIDC-02 | Phase 130 | Complete |
| OIDC-03 | Phase 131 | Complete |
| OIDC-04 | Phase 130 | Complete |
| OIDC-05 | Phase 130 | Complete |
| OIDC-06 | Phase 130 | Complete |
| OIDC-07 | Phase 130 | Complete |
| OIDC-08 | Phase 132 | Complete |
| OIDC-09 | Phase 131 | Complete |
| OIDC-10 | Phase 131 | Complete |
| OIDC-11 | Phase 132 | Complete |
| OIDC-12 | Phase 133 | Complete |
| OIDC-13 | Phase 133 | Complete |
