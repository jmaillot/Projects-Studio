# Phase 131: Assertion Builder & Mode Dispatch - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Cert-mode self-hosters authenticate with per-exchange signed JWT client assertions (private_key_jwt, PS256) built on node:crypto only. The assertion builder is proven standalone with committed golden vectors BEFORE any wiring into `exchangeCode`; cert-mode dispatch then appends the assertion to the token POST, with the pkce/secret wire bodies byte-frozen (Phase 130 goldens untouched). Boot-time cert pair validation (parse, pairing, type/size, expiry, key-file permissions) refuses fail-closed with named reasons. `\n`-escaped PEM tolerance for CERT/KEY credentials (owner ruling). Mock IdP gains assertion signature verification + jti replay detection to prove cert-mode login end-to-end. Docs wording and the SHA-1 x5t fallback documentation are Phase 133.

</domain>

<decisions>
## Implementation Decisions

### Boot-Time Cert Pair Validation
- **D-131-1:** Pairing rule — SPKI digest match: SHA-256 digest of the cert's SPKI vs the public key derived from the private key, constant-time compare, at boot.
- **D-131-2:** Key constraints — RSA ≥ 2048 bits only; EC/DSA/ed25519 and weak RSA refused with named reasons; encrypted (passphrase-protected) PEMs refused — no passphrase plumbing exists.
- **D-131-3:** Cert validity — refuse expired certs at boot (read notBefore/notAfter; refuse when outside the validity window).
- **D-131-4:** Refusal style — all cert failures (unparseable PEM, wrong type, size, mismatch, expiry) boot-throw inside createOidc/readConfig scope with named reasons, D-130-6/7 pattern: process exits before accepting traffic.
- **D-131-5:** x5t#S256 = base64url(SHA-256(DER of the leaf cert)), computed at boot from the loaded PEM. No legacy `x5t` header is sent (see D-131-25 for the fallback disposition).
- **D-131-6:** Refuse a world-readable private-key `_FILE` (mode & 0o077 ≠ 0). Inline `OIDC_CLIENT_KEY` env is exempt (no file to stat).

### Assertion Builder Contract (Standalone)
- **D-131-7:** Golden shape — full-JWT goldens: committed literal signed JWTs (header.b64.payload.b64.sig) with injected clock+jti. Any header/claims/signature drift is caught byte-exact. — **Reversibility:** costly — the goldens become the regression tripwire for Phases 131–132 the same way the 130 body goldens are; replacing them later means re-deriving external openssl corroboration and re-basing the wire pins.
- **D-131-8:** Pure builder function `buildClientAssertion({ key, cert, clientId, tenantId, now, jti })` → signed JWT string. No side effects, explicit deps — matches the pure-function house style (readConfig, pkcePair).
- **D-131-9:** Vectors generated with node:crypto at fixture-generation time, signatures externally verified once with openssl during development, literals committed. Zero-dep safe, deterministic, externally corroborated.
- **D-131-10:** Freshness — two consecutive builds with the same fixed clock differ in jti only; exp = now + 600 pinned exactly.
- **D-131-11:** Claims/headers — minimal standard set: iss = sub = clientId, aud = exact tenant token endpoint URL, iat = now, exp = now + 600, jti fresh; header alg = PS256, typ = JWT, x5t#S256. No `nbf`, no aud array.
- **D-131-12:** Sign failures throw from the builder; exchangeCode lets them propagate — the callback's existing catch redirects to the generic error marker (same contract as fetchJson failures today). No new error shape.
- **D-131-13:** Test layout — standalone suite in its own file (`test/oidc-assertion.test.mjs`), direct-call, no server; green-before-wiring enforced by plan structure (130-01 precedent: commit the golden tests green against unchanged code first).

### exchangeCode Mode Dispatch
- **D-131-14:** Conditional params inside exchangeCode — pkce/secret bodies byte-frozen (GOLDEN and PKCE_GOLDEN untouched); cert mode appends `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer` and `client_assertion=<JWT>` to the pkce shape. — **Reversibility:** costly — the pinned wire bodies are committed tripwires; a structural refactor (per-mode builders) would force re-deriving all three goldens.
- **D-131-15:** Cert-mode body pinned as a wire-captured committed literal (fixed fixtures + injected clock/jti make the assertion deterministic). Transport (form-urlencoded content-type, AbortSignal timeout) unchanged.
- **D-131-16:** Assertion built fresh per exchange (no caching). One boot-time assertion is rejected (violates per-exchange jti/exp freshness).
- **D-131-17:** IdP assertion rejection → 400 → throw → EXISTING generic error marker redirect. No new error surface, no flow-cookie clearing (that's IN-02's deferred hygiene scope).
- **D-131-18:** Gating matrix — adjacent pkce/secret/cert happy-path rows in oidc-sso.test.mjs (cert row commented as Phase 131's addition); refusal rows live in the unit suites, not the matrix.
- **D-131-19:** Cert material on config — config exposes clientCert/clientKey (PEM strings) + x5t thumbprint, mirroring the clientSecret precedent; the disabled/inert object keeps nulls.

### `\n`-Escaped PEM Tolerance (Owner Ruling, OIDC-10)
- **D-131-20:** Scope — un-escape literal `\n` sequences inside loadCredential, CERT+KEY only (secret untouched); applies to inline AND `_FILE` values.
- **D-131-21:** Mixed rule — real newlines win: content with both real newlines and literal `\n` is treated as raw multi-line, no un-escape.
- **D-131-22:** Canonical order — read raw → un-escape (only when no real newlines present) → trim → parse → validate. Parity tests prove escaped and raw forms resolve identically (same SPKI digest, same boot mode).
- **D-131-23:** Docs — parity tests now in oidc-config; `.env.example`/DEPLOY.md wording deferred to Phase 133 (resolver var names already match what those files will document — same contract as 130).

### Cert Pipeline Seam
- **D-131-24:** The cert load→parse→validate→x5t pipeline lives inside readConfig; all failures boot-throw named reasons. pkce/secret loader behavior stays byte-identical to 130 (their tests frozen).
- **D-131-25:** RS256/SHA-1 `x5t` fallback (OIDC-03) is docs-only — DEPLOY.md in Phase 133 documents it as an edge-case fallback gr8r does not send. Zero code support in 131.
- **D-131-26:** Validation depth summary — SPKI digest pairing, RSA ≥ 2048 only, refuse expired certs, refuse world-readable key `_FILE`, x5t#S256 computed at boot.

### Test Infrastructure
- **D-131-27:** Key provisioning — committed PEM fixtures in `test/fixtures/` (2048-bit RSA test key + matching cert + a mismatched key for refusal tests); clearly non-production material. Committed keys make goldens reproducible across machines (generated keys would collapse the golden strategy).
- **D-131-28:** Mock IdP plumbing — the IdP verifies assertion signatures with the SAME fixture public key (one source of truth); new tokenConfig knobs for expectations only (aud/iss), matching the `secret: null` knob pattern.
- **D-131-29:** jti replay — the mock IdP keeps a seen-jti Set for the test run; a replayed jti → 400. Proves per-exchange freshness e2e (catches a static/cached assertion in the dispatch path).
- **D-131-30:** authorize + boot log — buildAuthUrl untouched (PKCE S256 in all modes); boot log stays exactly `oidc: mode=cert` via the D-130-9 line. No new log formats, no thumbprint in logs.

### Error & Tracking Conventions
- **D-131-31:** Error prefix family — all cert boot refusals use one fixed prefix: `oidc: cert config — <named reason>`, pinned by a docs-style test (like D-130-9's mode line). Consistent with 130's `oidc: ambiguous config — ...` family.
- **D-131-32:** REQUIREMENTS.md status table — OIDC-03/09/10 flip to Complete as post-execution workflow housekeeping (like ROADMAP checkboxes in 130's tail), not as in-plan tasks.
- **D-131-33:** Performance — no explicit budget and no perf test; "build per exchange, no caching" implicitly requires microseconds; e2e timeouts would catch a regression.
- **D-131-34:** JWKS — getJwks/id_token verification is completely mode-agnostic; cert mode changes ONLY the token-request auth. Discovery, JWKS cache, unknown-kid refetch logic untouched.

### Agent's Discretion
- Internal file organization of the builder module (new file vs oidc.js section) — planner's call, subject to the standalone-suite layout (D-131-13).
- Exact wording of named reasons beyond the pinned `oidc: cert config — ` prefix.
- Fixture file naming within test/fixtures/.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Requirements
- `.planning/ROADMAP.md` §Phase 131 — goal, success criteria 1–3
- `.planning/REQUIREMENTS.md` — OIDC-03, OIDC-09, OIDC-10 (this phase); OIDC-08/11 (deferred to 132/133 — do not implement here)
- `.planning/seeds/SEED-261130-oidc-token-auth-modes.md` — seed with the three-mode design decisions and owner rulings (incl. the `\n`-escape ruling)
- `.planning/research/SUMMARY.md` — milestone research; assertion-builder-first sequencing
- `.planning/research/STACK.md` — stack constraints (zero deps invariant, node:crypto only)

### Prior Locked Decisions
- `.planning/phases/130-config-resolver-backward-compat-pin/130-CONTEXT.md` — D-130-1…11 (mode derivation, fail-closed refusal style, byte-pin discipline, mode log contract)
- `.planning/phases/130-config-resolver-backward-compat-pin/130-REVIEW-DISPOSITION.md` — IN-01/IN-02/IN-03 are deferred hygiene; do not fold into 131

### Code Contracts
- `oidc.js` — readConfig cert path (mode='cert' loads CERT/KEY at boot today), exchangeCode param assembly (the pkce/secret shapes to freeze), pkcePair/verifyIdToken house patterns
- `test/oidc-byte-pin.test.mjs` — GOLDEN + PKCE_GOLDEN wire pins that must stay green throughout
- `test/helpers/oidc-idp.mjs` — mock IdP: tokenBodies raw capture, tokenConfig knob pattern (`secret: null`), the verification contract to extend
- `test/oidc-sso.test.mjs` — gating matrix (pkce row added in 130) where the cert row lands
- `test/dependencies.test.mjs` — pins the zero-dependency invariant (node:crypto only)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `oidc.js` `readConfig(env)` — already loads CERT/KEY when mode='cert' (lines 140-143); the validation pipeline (D-131-24) extends this seam in place.
- `loadCredential(env, base)` — the single credential-loading seam where `\n`-un-escaping lands (D-131-20).
- `flag()` / `text()` helpers + named-reason throw style — the error prefix family (D-131-31) extends these.
- `test/helpers/oidc-idp.mjs` — tokenConfig knob pattern and raw tokenBodies capture; assertion verification slots in beside the existing `secret: null` knob.
- Committed wire-pin discipline (GOLDEN / PKCE_GOLDEN) — the cert body literal (D-131-15) follows the identical pattern.

### Established Patterns
- Green-before-wiring plan sequencing (130-01 precedent): standalone golden tests commit green against unchanged exchangeCode before dispatch changes.
- Boot-throw fail-closed refusals with named reasons (D-130-6/7): cert validation is its strictest extension.
- Fixed-format log contract (D-130-9): the mode line is untouched; no new log formats in this phase.
- Pure-function + injected-deps testability (readConfig, pkcePair): the assertion builder follows it (D-131-8).

### Integration Points
- `exchangeCode` (oidc.js) — the dispatch point: conditional cert-mode params appended to the pkce shape; pkce/secret shapes frozen.
- `server.js` callback path — the existing catch → generic error marker is the rejection surface for assertion failures (D-131-17); no server.js changes beyond what dispatch requires.
- `createOidc(env, { log })` — boot-time cert validation throws here, before the server accepts traffic.

</code_context>

<specifics>
## Specific Ideas

- Owner wants the assertion proven standalone BEFORE wiring — plan structure must enforce the 130-01-style sequencing (goldens green on unchanged code first).
- The `\n`-escape tolerance is an explicit owner ruling (SEED): both raw multi-line and `\n`-escaped forms must work; parity is the contract, not just acceptance.
- Replayed jti must 400 — per-exchange freshness is the point of jti and must be observable e2e.

</specifics>

<deferred>
## Deferred Ideas

- RS256/SHA-1 `x5t` fallback — documented in DEPLOY.md (Phase 133) only; zero code support (D-131-25).
- Flow-cookie hygiene on the disabled-OIDC callback path (130 review IN-02) — belongs in a hygiene/133 task.
- `nbf` check in verifyIdToken (130 review IN-01) — latent, hygiene backlog.
- Assertion-rejection dedicated error marker — rejected as error-taxonomy scope (Phase 133 territory); existing generic marker stays.

</deferred>

---

*Phase: 131-Assertion Builder & Mode Dispatch*
*Context gathered: 2026-11-30*
