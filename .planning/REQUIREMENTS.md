# Requirements: Projects Studio — v3.31 Needs-Validation Verdicts

**Defined:** 2026-12-17
**Core Value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.
**Evidence base:** `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` — 8 unresolved needs-validation leads NV1–NV8 against security audit `projects-studio-run-1` (source `bbcac375`). Each lead is **not a finding**: no severity, not confirmed. Milestone goal: give each lead a terminal verdict — fix red-first with a named regression test, or accept with observed evidence and rationale — plus close the 26 semgrep accepted-risk rows by pinning GitHub Actions to full commit SHAs.

## Milestone Requirements

Requirements for v3.31. Each maps to roadmap phases. Every lead reaches a terminal verdict (fixed with a red-first regression test, or accepted-risk with observed evidence); no lead remains `needs-validation` at close. Live-PostgreSQL verdicts use a local disposable container (Docker is available on this machine).

### PostgreSQL transaction semantics (NV1, NV6)

- [x] **NV1** (`db-adapter.mjs:pgTx.scope-bypass`): PostgreSQL mode makes first-party `db.tx` bodies atomic — module-level `db.get`/`db.run`/`db.all` calls inside a `db.tx` callback join the checked-out transaction client (or all affected bodies use the tx scope). Verdict backed by a live local PostgreSQL observation: a mid-tx throw rolls back every write, and concurrent tx bodies do not interleave. Fixed with a named regression test failing without the fix, or accepted-risk with observed rationale.
- [x] **NV6** (`server.js:db.tx.put-revision-guard-nonatomic`): On PostgreSQL, concurrent same-revision doc PUTs commit exactly one winner — no lost update and no stale-snapshot wholesale deletion of concurrent creations, and search index/doc stay consistent on rollback. Verdict backed by a live local PostgreSQL concurrent test; fixed with a revision predicate or row lock plus a named regression test failing without the fix, or accepted-risk with observed rationale.

### Proxy / client identity (NV2, NV5)

- [x] **NV2** (`docker-compose.yml:services.projects.trust-proxy-default-shared-network`): the bundled compose file no longer enables `TRUST_PROXY` by default on the shared external `traefik` network (default false or explicit opt-in), with deployment docs updated; pinned by test/doc check. Or accepted-risk with observed rationale.
- [x] **NV5** (`server.js:clientIp.trust-proxy-first-xff-throttle-key`): address-keyed throttles (login, sign-up, invite accept, unsubscribe, OIDC start, second factor) cannot be evaded by rotating a client-supplied `X-Forwarded-For` value under `TRUST_PROXY` — hop-aware trusted identity or a per-account bound — with deployment guidance for the supported proxies and a named regression test failing without the fix. Or accepted-risk with observed rationale.

### Client + OIDC surfaces (NV3, NV8)

- [x] **NV3** (`helpers.js:av.member-color-raw-style`): a stored workspace member color cannot break out of the avatar `style` attribute or inject markup — server-side validation/normalisation plus safe client attribute handling — pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale.
- [x] **NV8** (`server.js:oidcStart.redirectUri-request-derived`): OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start), pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale.

### Delivery + tooling integrity (NV4, NV7)

- [x] **NV4** (`scripts/qualify/gate.mjs:buildGateRow`): the qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (treeSha / files-map binding), pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale.
- [x] **NV7** (`server.js:deliverWebhook.claim-stale-attempt-overlap`): concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard), pinned by a delayed-stub regression test failing without the fix. Or accepted-risk with observed rationale.

### CI supply-chain pinning (CI)

- [x] **CI-01**: every `actions/*` and `docker/*` reference in `.github/workflows/*.yml` (`actions/checkout`, `setup-node`, `upload-artifact`, `upload-pages-artifact`, `deploy-pages`, `docker/login-action`, `metadata-action`, `build-push-action`) is pinned to a full 40-hex commit SHA with the human-readable version in a trailing comment — no mutable major tag remains.
- [x] **CI-02**: a repository check/test guards the SHA-pinning invariant (no mutable `uses: owner/action@vN` reference in `.github/workflows/`) and the semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows as closed.

### Campaign close (CLOSE)

- [ ] **CLOSE-01**: an 8-row verdict ledger records for each lead NV1–NV8 its terminal verdict (fixed / accepted-risk), evidence cited (named test or observed check), and no lead remains `needs-validation`; every fixed lead ships with a named regression test that fails without the fix, and the close runs the integrated gate and release sequence.

## Future Requirements

- **nv-postgres-harness**: make the live PostgreSQL compatibility/transaction matrix a first-class CI job once a hosted or self-hosted PostgreSQL service is available to CI (today validation runs locally via a disposable container).

## Out of Scope

| Feature | Reason |
|---------|--------|
| Owner deployment side changes (Traefik `forwardedHeaders`, network membership, host `.env`, IdP registration) | Outside the repository; documented as owner-observed checks, not implemented |
| Re-auditing the 27 confirmed findings closed in v3.29/v3.30 | Verified closed; this milestone covers the 8 needs-validation leads only |
| New product features | Milestone scope is lead verdicts + CI pinning |
| Architectural rewrites beyond the minimum fix each verdict requires | Verdict-scoped fixes only; accept-with-rationale is a valid verdict |
| Pin-by-digest for the Docker base images or other supply-chain hardening beyond workflow `uses:` pins | Not part of the 26 accepted-risk semgrep rows |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| NV1 | Phase 191 | Complete |
| NV2 | Phase 192 | Complete |
| NV3 | Phase 193 | Complete |
| NV4 | Phase 194 | Complete |
| NV5 | Phase 192 | Complete |
| NV6 | Phase 191 | Complete |
| NV7 | Phase 194 | Complete |
| NV8 | Phase 193 | Complete |
| CI-01 | Phase 195 | Complete |
| CI-02 | Phase 195 | Complete |
| CLOSE-01 | Phase 196 | Gaps Found |
