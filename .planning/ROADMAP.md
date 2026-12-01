# Roadmap: Projects Studio

## Milestones

🚧 **v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (current — phases 130–133, **all phases complete — ready to close**)
- ✅ **v3.15 MCP v2 — the Complete Agent Surface** (shipped 2026-11-30, phases 126–129)

## Phases

- [x] **Phase 130: Config Resolver & Backward-Compat Pin** — Derived mode contract (pkce/secret/cert), fail-closed ambiguity matrix, `*_FILE` variants, byte-pin secret preservation, named-mode boot log
- [x] **Phase 131: Assertion Builder & Mode Dispatch** — PS256 private_key_jwt builder proven by golden vectors, then wired into the token-body switch for cert mode
- [x] **Phase 132: Flow State Integrity & Mock-IdP E2E** — PKCE-always across all three modes, consume-once invariant, full mode-matrix e2e
- [x] **Phase 133: Docs, Settings Surface & Security Review** — Three Entra setup checklists, AADSTS symptom table, rotation runbook, seed TODO discharge, log-sink review gates

## Phase Details

### Phase 130: Config Resolver & Backward-Compat Pin

**Goal**: Self-hosters get a derived, fail-closed auth mode at boot — secret-less PKCE by default, secret mode preserved byte-identically, certificate material validated before first use
**Depends on**: Nothing (first phase of milestone)
**Requirements**: OIDC-01, OIDC-02, OIDC-04, OIDC-05, OIDC-06, OIDC-07
**Success Criteria** (what must be TRUE):
  1. A self-hoster with no credential env vars set boots, is redirected through SSO, and logs in successfully via PKCE (public client) with no secret or certificate configured
  2. A self-hoster with an existing secret config boots and logs in exactly as before — the token POST body is byte-identical (proven by a byte-pin test written before any dispatch code changes)
  3. A config with credentials provided via `*_FILE` paths (`OIDC_CLIENT_CERT_FILE`, `OIDC_CLIENT_KEY_FILE`, `OIDC_CLIENT_SECRET_FILE`) resolves the same as inline values
  4. Ambiguous configs (secret+cert both set, cert without key, both inline and `_FILE` for the same credential) are refused at boot with a clear named reason, and a previously-booting legacy config still boots identically after upgrade
  5. The boot log names the resolved mode (`oidc: mode=pkce|secret|cert`) and never contains any credential content

**Plans**: 2 plans

Plans:
- [x] 130-01-PLAN.md — Byte-pin golden proof: mock-IdP raw-body capture + committed token-POST golden literal, green before any refactor (OIDC-02, OIDC-06)
- [x] 130-02-PLAN.md — Derived-mode resolver in oidc.js: pkce/secret/cert derivation, fail-closed ambiguity refusal, `*_FILE` variants, `oidc: mode=` boot log, gating matrix update (OIDC-01, OIDC-04, OIDC-05, OIDC-06, OIDC-07)

### Phase 131: Assertion Builder & Mode Dispatch

**Goal**: Certificate-mode self-hosters authenticate with per-exchange signed JWT client assertions built on node:crypto, proven standalone before touching the token path
**Depends on**: Phase 130
**Requirements**: OIDC-03, OIDC-09, OIDC-10
**Success Criteria** (what must be TRUE):
  1. A self-hoster configured with cert+key PEM completes SSO login end-to-end — Entra (or the mock IdP) accepts the client assertion and issues tokens
  2. The assertion builder passes golden-vector contract tests standalone (PS256 signature verified, `x5t#S256` = base64url(SHA-256(DER)), `aud` = exact tenant token endpoint, fresh `jti` per exchange, `exp` ≤ 10 min) before any wiring into `exchangeCode`
  3. Cert+key PEM pairs are parsed and pair-validated at boot — a mismatched or unparseable pair is refused at boot, never fails lazily at first token exchange
  4. Inline PEM works in both raw multi-line and `\n`-escaped forms (owner ruling), and the whole path uses node:crypto only with zero new npm dependencies

**Plans:** 3/3 plans executed

Plans:
- [x] 131-01-PLAN.md — Fixtures + pure PS256 buildClientAssertion + standalone golden suite green on unchanged exchangeCode
- [x] 131-02-PLAN.md — Boot-time cert validation pipeline in readConfig + `\n`-escape PEM tolerance with parity tests
- [x] 131-03-PLAN.md — Cert-mode dispatch in exchangeCode + CERT_GOLDEN wire pin + mock-IdP assertion verify/jti replay + e2e rows

### Phase 132: Flow State Integrity & Mock-IdP E2E

**Goal**: PKCE is a constant layer in every mode and the login flow state machine survives all three modes without regression — proven end-to-end against a mock IdP
**Depends on**: Phase 131
**Requirements**: OIDC-08, OIDC-11
**Success Criteria** (what must be TRUE):
  1. A fresh S256 code_verifier/challenge is generated and sent in every login attempt in ALL three modes — never reused, verified in the token exchange by the mock IdP per mode
  2. Flow state is consume-once on every callback exit: a replayed callback, a second exchange, or an aborted login never re-uses a verifier or flow key (mock-IdP byte-level assertions)
  3. A server restart mid-login lands the user on a clean `sso=error` redirect (in-memory flow state kept per owner ruling; single-process limitation documented, no DDL)
  4. All three modes pass the mock-IdP e2e mode matrix — one test per mode, including the S256-literal and aud byte assertions

**Plans:** 3/3 plans executed

Plans:
- [x] 132-01-PLAN.md — Clock seam in server.js + TTL-expiry e2e row + boot log line + DEPLOY.md single-process note
- [x] 132-02-PLAN.md — Mock-IdP authorize capture + code-reuse knob + per-mode fresh-S256-verifier matrix rows (pkce/secret/cert) with full byte assertions
- [x] 132-03-PLAN.md — Replayed-callback row (no second token POST) + IdP code-reuse 400 + true process-restart mid-login row

### Phase 133: Docs, Settings Surface & Security Review

**Goal**: Self-hosters and operators can pick, configure, diagnose and rotate each of the three modes without reading source — and the credential-leak and oracle invariants are review-gated
**Depends on**: Phase 132
**Requirements**: OIDC-12, OIDC-13
**Success Criteria** (what must be TRUE):
  1. DEPLOY.md carries a setup checklist per mode (public-client flows toggle for PKCE, cert upload for cert mode, secret for secret mode), an env-var matrix, and the PKCE-always rationale
  2. An operator facing a failed token exchange can diagnose from the AADSTS symptom table (7000215/7000218/700025/50148/9002327-family rows) without reading code
  3. Credential rotation is a runbook: secret rotation and cert rotation each have a documented step-by-step procedure
  4. The SEED-261130-oidc-token-auth-modes post-implementation doc TODO is discharged item by item (three-mode docs, env-var matrix, fail-closed rules, Entra setup per mode, settings/validation messaging)
  5. Static review gates hold the invariants: no credential material in any log sink, no `===` comparison on credential contents, D-02 no-oracle refusal discipline intact

**Plans:** 3/3 plans executed

Plans:
- [x] 133-01-PLAN.md — Public `oidcMode` in /api/config + mode-aware sign-in copy (tracer: server → api.js → auth.js + dynamic payload row) (OIDC-13)
- [x] 133-02-PLAN.md — Permanent grep-gate suite test/oidc-gates.test.mjs: no credential in log sinks, no `===` on credential contents, no-oracle funnel pin (D-133-5)
- [x] 133-03-PLAN.md — DEPLOY.md three-mode rework (checklists, env-var matrix, verified AADSTS table, rotation runbooks) + docs pins + SEED-261130 discharge (OIDC-12, OIDC-13)

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 130. Config Resolver & Backward-Compat Pin | 2/2 | Complete | 2026-12-01 |
| 131. Assertion Builder & Mode Dispatch | 3/3 | Complete | 2026-12-01 |
| 132. Flow State Integrity & Mock-IdP E2E | 3/3 | Complete | 2026-12-01 |
| 133. Docs, Settings Surface & Security Review | 3/3 | Complete | 2026-12-01 |

## Coverage

13/13 v1 requirements mapped — no orphans, no duplicates:

| Requirement | Phase |
|-------------|-------|
| OIDC-01, OIDC-02, OIDC-04, OIDC-05, OIDC-06, OIDC-07 | 130 |
| OIDC-03, OIDC-09, OIDC-10 | 131 |
| OIDC-08, OIDC-11 | 132 |
| OIDC-12, OIDC-13 | 133 |
