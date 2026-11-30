# Pitfalls Research — Adding Multi-Mode Token-Endpoint Auth to gr8r's OIDC

**Domain:** OIDC client authentication modes (PKCE-only / client secret / private_key_jwt cert) added to an existing hand-rolled, zero-dependency Entra ID SSO implementation
**Researched:** 2026-11-30
**Confidence:** HIGH for Entra protocol specifics (verified against learn.microsoft.com, Nov 2026: certificate-credentials, v2-oauth2-auth-code-flow, reference-error-codes, MSAL Node); HIGH for gr8r integration facts (read from `oidc.js` / `server.js`); MEDIUM for operational Docker/env pitfalls (community consensus, not MS docs)

**gr8r ground truth these pitfalls assume (read from the code):**
- `oidc.js` is 229 lines, zero-dep; D-01 currently pins **confidential client with `client_secret` in the token POST body**; PKCE S256 is already sent in ALL cases (`oidc.js:67-72, 187-222`)
- Flow state lives in an **in-memory `OIDC_FLOWS` Map** keyed by a flow-cookie (raw state/nonce/verifier server-side, 10-min TTL sweep, `server.js:357-365, 6866-6897`); cookie carries only the key
- Config is boot-frozen env custody (`OIDC_*` vars read once at boot; D-02 no-oracle; strict tokens boot-refuse pattern from WORKSPACE_CREATION / SUPER_ACCESS / SIGNUP_DOMAINS)
- `verifyIdToken` compares nonce timing-safe (`oidc.js:120`), issuer/aud checked against discovered discovery doc

---

## Critical Pitfalls

### Pitfall 1: Config resolver silently falls back when a var is half-set

**What goes wrong:**
`OIDC_CERT_PATH` is set but `OIDC_CERT_KEY_PATH` is forgotten (or vice versa), or `OIDC_CLIENT_SECRET` is an empty string left by a templating tool. A naive resolver treats "some cert vars present" as cert mode, or worse, falls back to secret mode / PKCE-only mode because the credential lookup failed. The instance boots, SSO appears to work in PKCE-only dev testing, then fails at the tenant boundary — or runs in a weaker mode than the operator chose (silent privilege/security downgrade: an operator who explicitly configured a cert has stated "this instance must not run secret-less").
**Why it happens:** adding modes means the config surface goes from one credential var to ~6; `||` / truthiness chains (`config.clientSecret || undefined`) naturally "helpfully" degrade instead of refusing.
**How to avoid:**
- Follow the established gr8r pattern (v3.0 `parseDomainList` tri-state, `WORKSPACE_CREATION` strict tokens): a single `resolveOidcAuthMode()` that runs at boot and returns exactly one of `pkce | secret | cert`, or **boot-refuses** with a keyed, specific message (`OIDC_CERT_PATH set without OIDC_CERT_KEY_PATH`, `both OIDC_CLIENT_SECRET and OIDC_CERT_* set — ambiguous`).
- Explicit matrix at boot (gr8r already logs a combined 5-door boot matrix, D-11 — extend that log, don't add a second one).
- Empty string ≠ unset: a present-but-empty var must refuse, not inherit.
- Resolution happens ONCE at boot and the frozen result is what `exchangeCode` consumes — never re-read env per request.
**Warning signs:** any code path where the chosen mode can differ from the operator's intent without a log line; tests that only cover fully-set configs.
**Phase to address:** **config resolver phase** (first). Test names: `resolves pkce when no credential vars`, `boot-refuses cert-without-key`, `boot-refuses secret+cert ambiguous`, `empty-string var is not unset`, `boot log names the resolved mode`.

---

### Pitfall 2: `aud` claim of the client assertion — token endpoint, and the `/token` suffix matters for Entra

**What goes wrong:**
RFC 7523 allows `aud` = token endpoint **or** issuer; developers who read the generic OIDC spec set `aud` to the issuer (`https://login.microsoftonline.com/{tid}/v2.0`). Entra rejects the assertion with an opaque `invalid_client` (AADSTS7000215/7000218 family) and debugging is guesswork. A second variant: setting `aud` to the token endpoint but computing it from a hardcoded `login.microsoftonline.com/common/...` template instead of the same URL the request is actually POSTed to — wrong with tenant-specific endpoints or the `OIDC_ISSUER_OVERRIDE` mock-IdP test path.
**Why it happens:** spec-permissive wording vs provider-specific enforcement; MSAL hides this, so hand-rolled implementations hit it first.
**How to avoid (verified, Microsoft identity platform certificate-credentials doc):**
- `aud` MUST be `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` — i.e., **the exact token endpoint being POSTed to**, including the `/token` suffix (the mod_auth_openidc GH discussion #762 records a real failure caused by exactly the missing `/token`).
- Build the aud from the same config that builds the POST URL, never a second constant.
- Required claims (same source): `iss` = clientId, `sub` = clientId (same GUID), `jti` fresh per assertion, `nbf`/`iat`/`exp` with lifetime **5–10 minutes max**. Entra places no restrictions on `exp` currently, so a too-long-lived assertion will *work* — add an app-level ≤600 s cap yourself.
**Warning signs:** `invalid_client` on token exchange while discovery/authorize succeeded; works in Postman with a copied MSAL example but not from the app (or vice versa).
**Phase to address:** **crypto builder phase** (assertion builder) + **e2e test phase** (mock IdP must assert `aud === token endpoint` byte-for-byte, not "any URL containing login.microsoftonline.com"). Test names: `assertion aud equals POSTed token endpoint`, `assertion rejected when aud is issuer`.

---

### Pitfall 3: Missing or reused `jti` — replay window on the client assertion

**What goes wrong:**
The assertion JWT is omitted `jti` (Entra doesn't hard-fail it today, so it silently works) or `jti` is generated once at boot / cached with the assertion ("build assertion once, reuse until exp" is a tempting optimization because signing is expensive). Either gives a captured assertion a replay window within its lifetime.
**Why it happens:** the cert-credentials doc lists `jti` as required by RFC 7519 but Entra's leniency means the bug never surfaces in happy-path testing; assertion caching is a natural perf shortcut.
**How to avoid:**
- Build the assertion **per token exchange**: fresh `crypto.randomUUID()` jti, `iat`/`nbf` = now, `exp` = now + 300–600 s. RSA-PSS signing of a ~500-byte JWT is microseconds — no caching needed, so no caching.
- If a perf argument ever appears, cache nothing: regenerate per call (this also sidesteps clock-skew drift on long-lived processes).
**Warning signs:** two token exchanges ~seconds apart producing byte-identical assertions; a grep finding the assertion string stored in a variable that outlives one request.
**Phase to address:** **crypto builder phase**. Test names: `two exchanges yield different jti`, `assertion exp ≤ 600s past iat`, `assertion rebuilt per exchange (no memoization)`.

---

### Pitfall 4: `x5t` computed wrong — SHA-1 vs SHA-256, PEM vs DER, wrong encoding

**What goes wrong:**
The thumbprint header is a minefield with three independent ways to be wrong:
1. **Wrong hash:** classic `x5t` = base64url of **SHA-1** of the DER cert; `x5t#S256` = base64url of **SHA-256** of the DER cert. Computing SHA-256 and putting it in `x5t` (or vice versa) → Entra can't find the key → `invalid_client`. (MSAL Python's source literally branches on `sha1_thumbprint` vs `sha256_thumbprint` because both exist in the wild.)
2. **Wrong input bytes:** hashing the PEM *text* (including `-----BEGIN CERTIFICATE-----` armor and newlines) instead of the **DER encoding** of the certificate.
3. **Wrong padding/alphabet:** standard base64 (with `+ / =`) instead of base64url — or leaving `=` padding on, which Entra rejects. This is the classic hand-rolled-crypto bug; gr8r already has the base64url discipline in `oidc.js` but the cert path is new code.
Additional trap: alg. Entra documents **PS256 (RSA-PSS)** as recommended; RS256 is accepted (many non-MSAL stacks use RS256 successfully — the mod_auth_openidc example works with RS256 + SHA-1 x5t). Either can work, but the header must match the actual signature padding: signing with default PKCS#1 v1.5 padding while claiming PS256 fails.
**Why it happens:** hand-rolled zero-dep constraint means no `jose` library to get this right for you; OpenSSL's `x509 -fingerprint -sha256` prints **colon-separated hex**, which is yet another wrong format people copy.
**How to avoid:**
- One function computes the thumbprint from the DER bytes: `crypto.createHash('sha256').update(der).digest('base64url')` where `der` is the raw cert (in Node, `crypto.X509Certificate(certPem).toString()` gives PEM; extract raw DER via the x509 object or hash the exact DER slice — pin this with a golden vector, like the v3.5 FTP/SMB parser contracts).
- Prefer `x5t#S256` (SHA-256) with `alg: PS256`, per the current MSAL Node pattern (`thumbprintSha256`); document in DEPLOY.md that the Entra portal's displayed thumbprint is SHA-1 hex and is NOT the value to paste anywhere.
- Sign with `crypto.sign('sha256', data, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: ... })`.
- **Golden-vector contract test** with a fixed test cert: known PEM → known x5t#S256 string, byte-pinned.
**Warning signs:** `invalid_client` only in cert mode while the same cert authenticates fine with az cli / MSAL; works with one cert, fails with another (PEM-chain quirk).
**Phase to address:** **crypto builder phase** (golden vectors, padding pin) + **docs phase** (portal-thumbprint-is-SHA-1 warning). Test names: `x5t#S256 golden vector`, `PS256 header matches PSS signature`, `PEM armor excluded from hash input`.

---

### Pitfall 5: Multi-line PEM mangled by env quoting (docker-compose / systemd / k8s)

**What goes wrong:**
A private key pasted into `docker-compose.yml` (`OIDC_CERT_KEY: -----BEGIN PRIVATE KEY-----\nMIIE...`) arrives with literal `\n` sequences (compose does NOT interpret escapes in plain values), or with trailing `\r` from Windows-edited files, or with the leading/trailing quotes swallowed, or with blank-line normalization. `node:crypto.createPrivateKey` then throws — **at first token exchange, not at boot**, so the instance runs for days before the first SSO login exposes it. Corrupted-key errors are also confusingly generic (`bad decrypt`, `error:0909006C`).
**Why it happens:** PEM is multi-line, env is line-oriented; each deployment surface (compose, systemd `Environment=`, k8s ConfigMap, `docker run -e`) mangles it differently. This is the single most common self-hoster failure mode for cert credentials.
**How to avoid:**
- **Normalize on load at boot**: accept the env value, then a `normalizePem()` that (a) converts literal `\n`/`\\n` sequences to real newlines, (b) strips `\r`, (c) validates by calling `crypto.createPrivateKey()` / `crypto.X509Certificate()` immediately — a key that can't parse must **boot-refuse**, not lazily fail.
- Boot-time validation closes the "file paths unreadable at boot vs first-use" variant too: `OIDC_CERT_PATH`/`OIDC_CERT_KEY_PATH` are `readFileSync`'d at boot (boot-frozen env custody — the frozen object holds the parsed key material, not the path), so a missing/unreadable file kills the boot with a keyed message instead of surfacing mid-request.
- Docs phase: recommend **file paths over inline env** for cert+key as the documented default (`OIDC_CERT_PATH` primary, inline `OIDC_CERT_KEY_PEM` documented as the "watch the newline escaping" alternative), with a copy-paste-ready docker-compose snippet in DEPLOY.md.
- Bonus trap worth a check: cert and key mismatched (cert from keypair A, key from keypair B — a rotated pair half-updated). At boot, verify `crypto.X509Certificate(cert).checkPrivateKey(key)`-equivalence (or compare public-key DERs) and boot-refuse on mismatch. Entra's symptom for the *uploaded* mismatch case is the same `invalid_client`, indistinguishable from x5t errors — catch the local half at boot.
**Warning signs:** a cert-mode instance that boots green but has never completed one SSO login; key material parsed lazily inside `exchangeCode`.
**Phase to address:** **config resolver phase** (boot-time parse + normalize + cert/key pairing check) + **docs phase** (docker-compose newline snippet). Test names: `literal-\n env value parses`, `boot-refuses unreadable cert path`, `boot-refuses mismatched cert+key pair`, `CRLF normalized`.

---

### Pitfall 6: PKCE verifier lost across restart / multi-instance — the in-memory OIDC_FLOWS Map

**What goes wrong:**
gr8r stores state/nonce/verifier in a per-process in-memory Map (`OIDC_FLOWS`, `server.js:365`). PKCE-only mode makes the verifier **load-bearing for every login** (previously, with a secret, the verifier failing was survivable only in the sense that secret mode still authenticated the client — actually in gr8r the verifier was already required; the difference is PKCE-only mode makes the Map the *only* credential, so its failure modes become auth outages, not degraded security). A restart, PM2 cluster mode, k8s multi-replica, or a rolling deploy between `/authorize` redirect and `/callback` (~seconds) wipes the Map → every in-flight login fails with `invalid_grant` / missing flow. **This is pre-existing, but PKCE-only-as-default is what turns it from a rare blip into a documented-by-default failure.**
**Why it happens:** the Map was a deliberate hardening (raw values never ride a cookie); nobody ran two replicas of a self-hosted single-binary app — until now, when the milestone documents PKCE-only as the *default* posture for everyone.
**How to avoid:**
- Decide explicitly (owner decision, not silent): (a) document single-process as a deployment requirement for PKCE mode, or (b) persist flow entries (dual-engine table mirroring the sessions/push_subscriptions pattern, TTL-swept like the webhook claim rows). Note the zero-DDL history: gr8r adds tables with dual-engine DDL routinely, so (b) is a known-shaped change — but it's a real scope increase.
- Minimum prevention regardless of choice: keep the verifier **consumed-once** (`OIDC_FLOWS.delete(flowKey)` already happens — pin it with a test; reuse of a flow key after a failed callback attempt must fail, this is also a replay guard) and keep the 10-min TTL sweep.
- Do NOT "fix" this by moving the raw verifier into the cookie — that reverses the D-01 hardening rationale stated at `server.js:357`.
**Warning signs:** e2e green because tests are single-process; any deployment doc that mentions replicas/cluster without mentioning the flow Map.
**Phase to address:** **config resolver/feature phase** (explicit owner decision D-recorded) + **e2e test phase** (test: callback after simulated flow-map eviction → clean `sso=error` redirect, not a 500). Test names: `verifier consumed exactly once`, `flow TTL sweep`, `evicted flow redirects to sso=error`.

---

### Pitfall 7: plain PKCE method accepted (or sent) — S256 is the only defensible method

**What goes wrong:**
Two directions. (a) Sending `code_challenge_method=plain`: Entra's v2 endpoint *accepts* both `plain` and `S256` (verified: auth-code-flow doc), and code that hashes the verifier but forgets to set the method param, or sets it conditionally, silently degrades to plain — the challenge then exposes the verifier material to anyone reading the authorize URL. (b) Omitting the method entirely: RFC 7636 defaults omitted method to `plain`, so omission IS plain.
**Why it happens:** "the token exchange worked" — plain passes every functional test; only security review catches it.
**How to avoid:**
- gr8r already sends S256 unconditionally (`oidc.js:200-201`); the milestone requirement "PKCE always sent as a constant layer" must be **pinned as S256 in all three modes** with a test asserting the literal param in every mode — the risk is a refactor of `exchangeCode` by mode accidentally making the authorize-URL challenge conditional.
- Mock-IdP e2e asserts `code_challenge_method === 'S256'` for all three modes.
- Verifier length already correct (48 bytes → 64-char base64url, RFC 7636 range 43–128) — keep it pinned.
**Warning signs:** a branch where `code_challenge_method` appears in a conditional; authorize-URL snapshot tests missing the method param.
**Phase to address:** **crypto builder phase** (or the mode-refactor plan). Test names: `S256 method in pkce mode`, `S256 in secret mode`, `S256 in cert mode` (one test per mode — the refactor hazard is per-mode divergence).

---

### Pitfall 8: Verifier reuse across attempts / challenge-verifier mismatch after retry

**What goes wrong:**
User starts login, hits a network error or an Entra hiccup, clicks "Sign in with Microsoft" again — and the new authorize request reuses the stale flow entry's challenge, or the callback consumes a verifier that doesn't match the code just received (Entra: `invalid_grant`, AADSTS50148 "code_verifier doesn't match code_challenge"). Common concrete bugs when refactoring for modes: generating a new pair per *retry* but leaving the old flow entry alive (two live flows, wrong one consumed), or clearing the Map entry on authorize-URL-build instead of on callback.
**Why it happens:** the existing code deletes the flow on first callback read (`server.js:6896`) — correct — but adding mode branches multiplies the early-return paths (boot-refuse, mode-dispatch errors) that can skip the delete.
**How to avoid:**
- One invariant, one place: **every** exit from the callback handler (success, any error) passes through the flow-consumption point; the delete happens before mode dispatch, not after.
- New authorize always creates a fresh pair + fresh flow key; stale entries die by TTL sweep only (they're harmless — keyed by a fresh cookie).
- Tests for the retry path specifically: build URL → build URL again → callback with second code → success; and callback with first (already-consumed) flow key → fail-closed.
**Warning signs:** two `OIDC_FLOWS.set` call sites; the flow-consume code reachable only on the happy path.
**Phase to address:** **e2e test phase** + the mode-dispatch refactor plan. Test names: `second authorize invalidates nothing but gets a fresh pair`, `consumed flow key cannot replay`, `callback error paths still consume the flow`.

---

### Pitfall 9: State/nonce interplay with mode dispatch — credential errors leaking into the CSRF channel

**What goes wrong:**
Adding three modes to `exchangeCode` means three failure vocabularies (secret rejected, cert rejected, PKCE mismatch). The existing design redirects all callback errors to a generic `sso=error` (v3.0 SSO-hardening, DP-4: no domain-revealing params). Mode-dispatch bugs put provider error text into the redirect or the log at warn level visible to users, or conversely — swallow ALL errors as `sso=error`, making Entra misconfiguration (which only the operator can fix) indistinguishable from attacker activity. Also: `nonce` verification must stay on the ID-token path (`oidc.js:120`) regardless of mode — a refactor might reasonably move nonce handling into a per-mode branch where one mode forgets it.
**Why it happens:** the mode branch feels like the natural place to handle "credential errors", but the state/nonce checks are mode-independent layers that must sit *outside* the dispatch.
**How to avoid:**
- Layer explicitly: (1) flow-cookie + state + nonce (mode-independent, existing code) → (2) token exchange by mode (the only branched part) → (3) ID-token verify (mode-independent). State/nonce checks run before the mode branch; nothing about the credential mode is observable in the redirect.
- Operator-diagnosable failures go to **server logs** (keyed, honest — D-06 never-silent), never to the redirect. Map the Entra `invalid_client` family to one doc'd log message with the mode named.
**Warning signs:** `sso=error&mode=cert` style params appearing; nonce check inside a mode branch.
**Phase to address:** **config resolver/feature phase** (layering contract stated in plan) + **e2e test phase**. Test names: `bad secret redirects generic sso=error`, `log names mode but redirect does not`, `nonce verified in all three modes`.

---

### Pitfall 10: Entra app-registration toggle forgotten — "Allow public client flows" for PKCE-only mode

**What goes wrong:**
PKCE-only mode means the token POST carries **no client credential**. With a *web* app registration this generally works for auth-code + PKCE (Entra treats a credential-less redeem as a public-client flow), **but**: (a) if the operator's registration had "Allow public client flows" toggled OFF and a secret previously present, removing the secret while the toggle is off produces confusing failures; (b) AADSTS700025 `InvalidClientPublicClientWithCredential` — "Client is public so neither 'client_assertion' nor 'client_secret' should be presented" — bites the opposite direction: sending a secret/cert from a registration marked public fails; (c) redirect URI type matters: a `spa`-typed redirect URI rejects non-SPA flows and client credentials outright (Entra blocks client credentials in the presence of an Origin header); gr8r's server-side exchange must use a **`web`-typed redirect URI** even in PKCE-only mode, and the docs must say so.
**Why it happens:** the admin-center toggles are invisible to the developer; the error surfaces as generic `invalid_grant`/`unauthorized_client` at the token endpoint.
**How to avoid (docs phase):**
- DEPLOY.md per-mode Entra setup: PKCE-only → redirect URI type `web`, no credential needed in the registration, note the "Allow public client flows" toggle is for device-code/ROPC and is NOT required for server-side auth-code+PKCE, but the registration must not be left in a half-configured state (secret deleted + toggle flipped) — give one canonical checklist per mode.
- Error-table section: AADSTS700025 (public client presented a credential), AADSTS50148 (PKCE mismatch), AADSTS7000215/7000218 family (client assertion invalid — aud/x5t/jti), mapped to causes. gr8r's DEPLOY.md already has an email-claim symptom row — extend that table, don't start a new one.
- Also document **assignment-required** interplay: if the Enterprise Application has "Assignment required" set and a user isn't assigned, the failure appears at /authorize (unauthorized_client/access_denied) — unrelated to the new auth mode but temporally correlated with the upgrade, and support-expensive.
**Warning signs:** works with a fresh test registration, fails with the operator's existing one; failure appeared "right after removing the secret".
**Phase to address:** **docs phase** (per-mode Entra checklists + AADSTS table) + settings UX validation messaging where feasible.

---

### Pitfall 11: Redirect URI / port drift during the migration

**What goes wrong:**
Nothing in the three modes requires changing the redirect URI — but upgrades are when operators touch the registration (per Pitfall 10), and Entra redirect matching is **exact** (no wildcards; a trailing-slash or port mismatch fails). An operator following new docs adds a second, wrong URI or a wildcard `https://host/*` (Entra rejects wildcards for web platform; and even permitted SPA wildcards don't cover server-side flows).
**Why it happens:** doc drift — the migration doc implies the registration needs edits, operators over-edit.
**How to avoid:** docs phase states explicitly: "PKCE-only mode requires NO redirect URI change — do not add wildcards; the existing URI must match byte-for-byte including scheme/port/path."
**Warning signs:** new failure at `/authorize` (not token endpoint) right after a doc-guided registration edit.
**Phase to address:** **docs phase** (one bold "no redirect URI change required" callout in each mode checklist).

---

### Pitfall 12: Breaking existing secret-mode instances during the switch (backward compat)

**What goes wrong:**
The resolver (Pitfall 1) makes PKCE-only the default when no credential vars are set. Ways existing secret instances break: (a) the resolver re-orders precedence so that `OIDC_CLIENT_SECRET=""` (previously truthy-checked differently) now flips the instance to PKCE-only — behavior change for a running instance after upgrade; (b) `exchangeCode`'s mode dispatch accidentally drops a param the secret path relied on (`client_secret` body position/order doesn't matter, but accidentally omitting it does); (c) the boot log/validation now **refuses** configs that previously booted (e.g., secret + stray empty `OIDC_CERT_PATH=""` set by a compose template) — an upgrade that won't start is worse than a degraded mode.
**Why it happens:** the whole milestone rewrites the one function every existing deployment calls.
**How to avoid:**
- Golden compatibility contract: a test asserting **secret-mode token POST body is byte-identical to current** (`grant_type, client_id, code, redirect_uri, code_verifier, client_secret` all present, same values) — pin it before touching `exchangeCode`.
- Resolver precedence decided ONCE and documented: explicit cert vars > explicit secret > PKCE-only, with **presence** defined as non-empty-after-normalization; empty-string cert vars must be treated as unset-for-precedence but logged at boot (refusing previously-booting configs needs an explicit owner decision — this conflicts with the strict fail-closed pattern; resolve via D-record, document in DEPLOY.md upgrade notes).
- Upgrade-notes section in docs: "instances with OIDC_CLIENT_SECRET set are unchanged; instances with no credential vars now run PKCE-only — check your registration supports it."
**Warning signs:** any diff to the secret branch of the POST-body construction; a resolver unit matrix missing the "exact v3.15 secret config" row.
**Phase to address:** **config resolver phase** (byte-pin test written FIRST, red-green) + **docs phase** (upgrade notes). Test names: `secret-mode POST body unchanged from v3.15`, `legacy config (secret only) resolves to secret`, `boot log for legacy config names no mode change`.

---

### Pitfall 13: Logging the credential — secret or client assertion in logs, error bodies, or traces

**What goes wrong:**
Debugging a failing token exchange, a developer logs the POST body (`client_secret: ...` right there) or the `client_assertion` string (which IS a bearer credential until exp, self-contained, replayable). Equally common: forwarding Entra's token-endpoint error response body at error level — the AADSTS description occasionally echoes parameters. In cert mode the *private key* could reach logs via a sloppy `console.log(config)` of the boot-frozen config object.
**Why it happens:** the zero-dep POST is hand-assembled, so the body is a local variable right where the developer is debugging.
**How to avoid:**
- Rule in the crypto-builder phase: the POST body and the assertion are constructed and consumed inside one function scope; the redacted log helper logs keys + mode + response `error` code only, never `error_description` verbatim (summarize by AADSTS number — those are stable, the text isn't).
- The boot-frozen config object is built with the secret/key material as non-enumerable or by keeping the redacted-summary pattern gr8r already uses elsewhere; no `console.dir(config)` anywhere.
- Contract test: capture all log output during a token exchange with a known secret and assert the secret/assertion bytes appear nowhere.
**Warning signs:** any `console.log`/`logWarn` whose argument includes the request body or the config object in the exchange path.
**Phase to address:** **crypto builder phase** (redaction helper + scope rule) + **security review phase** (grep gate: no log call in exchange path receives the body). Test names: `secret never appears in any log sink`, `assertion never logged`, `error logs carry AADSTS code only`.

---

### Pitfall 14: Timing-unsafe compares on the new credential paths

**What goes wrong:**
gr8r already uses `timingSafeEq` for the nonce (`oidc.js:86-120`). Adding modes invites new compares — thumbprint vs configured thumbprint (if an optional explicit thumbprint var is added), cert fingerprint checks, flow-key lookups — done with `===`. Flow-key lookup in a Map is fine (attacker can't exploit hash-map timing meaningfully for a 256-bit random key), but any compare of attacker-influenced credential material must stay timing-safe, and the pattern must not regress.
**Why it happens:** new code written without re-reading the existing discipline.
**How to avoid:** one shared `timingSafeEq` helper stays the only comparison utility; security-review grep gate: no `===` between attacker-influenced and expected secret material in `oidc.js`/`server.js` auth paths (flow-key Map lookups exempt, documented why).
**Phase to address:** **security review phase**. Test: existing nonce timing-safety test stays green through the refactor.

---

### Pitfall 15: Clock skew on `exp`/`nbf` of the client assertion

**What goes wrong:**
Host clock a minute or two off → assertion `nbf` in the future or `exp` already past by Entra's clock → `invalid_client` (AADSTS7000218 "client assertion expired / issued in future"). Self-hosters on VMs without NTP hit this constantly; the symptom is identical to wrong-aud and wrong-x5t (Pitfalls 2/4), so misdiagnosis is likely.
**Why it happens:** assertions live 5–10 min, so even modest skew fails the whole window; unlike ID tokens, there's no leeway knob the app controls — Entra applies its own validation.
**How to avoid:**
- Build assertions from `Date.now()` at exchange time (never cached — Pitfall 3 doubles as the fix here).
- Give the assertion a slightly generous window: `nbf = now − 60s`, `exp = now + 300s` (within the MS-documented 5–10 min guidance) — this is the client-side remedy that stays spec-honest.
- Docs: AADSTS-table row (Pitfall 10) maps 7000218 family → "check host clock / NTP first".
**Warning signs:** cert mode failing on one host, working on another with identical config; time-zone/VM snapshots involved.
**Phase to address:** **crypto builder phase** (nbf back-dating, no caching) + **docs phase** (symptom row). Test names: `nbf backdated 60s`, `exp ≤ 600s`, `assertion built from injected now (fixed-clock test)`.

---

### Pitfall 16: Signing with the wrong key / uploading the wrong cert (registration-side mismatch)

**What goes wrong:**
Local pairing is checked (Pitfall 5), but the **Entra-side** copy is operator-supplied: they upload the *key* file instead of the *certificate* to Certificates & secrets, or upload a renewed cert while the instance still serves the old one (or vice versa — rotation means two windows of mismatch). All fail with the same `invalid_client`. There is nothing the code can do except make diagnosis fast.
**Why it happens:** both files look like `-----BEGIN...-----` PEM blocks; the portal's "Upload certificate" accepts .cer/.pem/.crt and the error message doesn't say "that was a key".
**How to avoid:**
- Config resolver boot check (from Pitfall 5): parse the cert PEM, refuse if it's actually a private key (`X509Certificate` throws on key material — turn that throw into a keyed message: "OIDC_CERT_PATH contains a private key, not a certificate — upload the certificate to Entra").
- Docs: explicit "upload the CERT (not the key) to Certificates & secrets" + rotation runbook (upload new cert first, flip instance config, remove old — and the matching reverse order).
**Warning signs:** `invalid_client` with x5t verified correct by golden vector → it's the registration side.
**Phase to address:** **config resolver phase** (cert-vs-key sniff + keyed boot message) + **docs phase** (rotation runbook).

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Caching the client assertion until exp | saves microseconds of signing | replay window + clock-skew failures (P3/P15) | never |
| Falling back to PKCE-only when cert vars look broken | boots always | silent downgrade of operator-stated security posture (P1) | never — refuse instead |
| Inline PEM as the primary documented cert config | no file mount needed | newline-mangling support burden (P5) | never — file paths primary, inline documented-with-caveats |
| Persisting flow state to DB preemptively "for scale" | multi-replica ready | scope creep: dual-engine DDL + sweep for a need most instances don't have (P6) | only if owner rules multi-instance is in scope |
| Copying AADSTS error_description text into redirects | "helpful" errors | leaks tenant/provider detail, violates DP-4 (P9) | never — AADSTS code to server logs only |
| Per-mode authorize-URL builders | feels cleaner | challenge/method divergence per mode (P7) | never — one builder, mode affects token exchange only |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Entra token endpoint | aud = issuer, or token endpoint without `/token` (P2) | aud = the exact POSTed URL: `https://login.microsoftonline.com/{tid}/oauth2/v2.0/token` |
| Entra certificate credential | SHA-256 hash stored as `x5t`, or hex fingerprint from the portal (P4) | `x5t#S256` = base64url(SHA-256(DER)); portal thumbprint is SHA-1 hex, not for pasting |
| Entra signature | RS256 header + default PKCS#1 padding mismatch (P4) | header alg matches actual padding; PS256 + RSA_PSS preferred |
| docker-compose / systemd | multi-line PEM pasted into env (P5) | file paths, boot-time parse+validate, `\n` normalization, `\r` strip |
| Existing secret-mode deployments | resolver reorders precedence / refuses legacy configs (P12) | byte-pin the v3.15 secret POST body; documented precedence; upgrade notes |
| Mock IdP (OIDC_ISSUER_OVERRIDE test path) | e2e accepts any aud/challenge-method | assert aud === POSTed endpoint and method === 'S256' per mode (P2/P7) |
| In-memory OIDC_FLOWS | assumed durable; breaks under restart/replicas (P6) | consume-once pinned; owner decision on persistence; docs state single-process requirement if unpersisted |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Per-request env/PEM re-parse | slow first SSO login, fs errors mid-life | boot-frozen parsed config object (P1/P5) | immediately at first login after file rot |
| Signing cost avoidance (assertion cache) | none — it's microseconds | none needed; regenerate per exchange (P3) | n/a — trap is believing caching is needed |
| Map sweep removed during refactor | unbounded OIDC_FLOWS growth | keep the 10-min TTL sweep (P6) | long-running instances under repeated failed logins |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Logging POST body / assertion (P13) | credential disclosure in log aggregation | scoped construction + redacted log helper + log-sink contract test |
| Plain PKCE method (P7) | verifier exposed in authorize URL | S256 asserted per mode in e2e |
| Non-consuming flow key (P8) | replay of a partially-failed callback | consume-once on ALL callback exits, pinned |
| Error detail in redirect (P9) | tenant/config probing via sso=error params | generic redirect; AADSTS code only in server logs |
| Silent mode fallback (P1) | security posture downgrade invisible to operator | fail-closed resolver, boot-refuse, named-mode boot log |
| Timing-unsafe compares creeping in (P14) | credential byte-oracle | shared timingSafeEq + review grep gate |

## UX Pitfalls (operator-facing)

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Generic `invalid_client` with no mode context (P10/P15/P16) | operator debugs blind for hours | boot log names mode; error log maps AADSTS code → cause table in DEPLOY.md |
| Settings UX shows a mode the instance isn't actually running in (P1) | false confidence | settings validation messaging reads the *resolved* frozen mode, not raw env |
| Docs assume fresh registration (P10/P11) | existing operators break live SSO mid-upgrade | per-mode checklist + "no redirect URI change required" callout + upgrade notes |

## "Looks Done But Isn't" Checklist

- [ ] **Config resolver:** refuses cert-without-key, secret+cert ambiguity, empty-string vars, unreadable paths, cert-that-is-a-key — verify with the boot-refusal test matrix (P1/P5/P16)
- [ ] **Cert mode:** golden-vector x5t#S256 pinned; PS256/PSS padding actually matches header; cert/key pairing verified at boot (P4/P5)
- [ ] **Assertion:** fresh jti per exchange, aud = POSTed endpoint, nbf −60s / exp ≤ 600s (P2/P3/P15)
- [ ] **PKCE:** S256 literal asserted in all THREE modes; verifier consumed exactly once; retry path tested (P7/P8)
- [ ] **Backward compat:** secret-mode POST body byte-identical to v3.15; legacy config resolves unchanged; upgrade notes written (P12)
- [ ] **Logs:** secret, key, and assertion provably absent from every log sink under a failed exchange (P13)
- [ ] **Flow state:** consume-once + TTL sweep survive the mode-dispatch refactor; eviction → clean sso=error (P6/P8)
- [ ] **Docs:** per-mode Entra checklist, AADSTS code table, newline-escaping compose snippet, rotation runbook (P5/P10/P11/P16)
- [ ] **Settings UX:** shown mode comes from the resolved frozen config (P1)

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Wrong aud/x5t/jti (P2/P3/P4) | LOW | fix builder constant/golden vector, redeploy — no state to clean |
| PEM mangled (P5) | LOW | fix env/file, restart (boot validation now catches it) |
| Registration-side mismatch (P16) | LOW | upload correct cert, retry — no app change |
| Secret silently logged (P13) | MEDIUM | rotate the secret/cert immediately, then fix logging |
| Flow-state lost on restart (P6) | LOW (transient) | in-flight logins re-attempt; if recurring, decide persistence (P6) |
| Legacy instances broken by resolver (P12) | MEDIUM | hotfix precedence order + ship upgrade note; instances recover at next boot |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1 Half-set config fallback | Config resolver | boot-refusal matrix tests + named-mode boot log test |
| 2 aud wrong | Crypto builder | e2e: aud === POSTed endpoint, byte-asserted; issuer-aud rejected by mock IdP |
| 3 jti missing/reused | Crypto builder | different-jti-per-exchange test; no-memoization test |
| 4 x5t/alg wrong | Crypto builder | golden-vector thumbprint; PSS-padding-matches-header test |
| 5 PEM mangling / unreadable paths | Config resolver (+ docs) | literal-`\n` / CRLF / unreadable-path / cert-vs-key boot tests |
| 6 Flow Map volatility | Feature/decision phase (+ e2e) | owner D-record on persistence; eviction → sso=error test |
| 7 plain PKCE | Crypto builder (mode refactor) | S256-asserted test ×3 modes |
| 8 verifier reuse on retry | E2e test | retry/consumed-key test pair |
| 9 state/nonce mode leakage | Feature phase (+ e2e) | generic-redirect test; nonce-in-all-modes test |
| 10 public-client toggles / AADSTS | Docs (+ settings UX) | DEPLOY.md checklist + AADSTS table exists |
| 11 redirect URI drift | Docs | "no change required" callout |
| 12 backward-compat break | Config resolver (+ docs) | v3.15 byte-pin POST-body test; legacy-config resolve test; upgrade notes |
| 13 credential logging | Crypto builder (+ security review) | log-sink contract test; review grep gate |
| 14 timing-unsafe compares | Security review | nonce timing test green; grep gate |
| 15 clock skew | Crypto builder (+ docs) | nbf/exp window tests with fixed clock; docs row |
| 16 wrong key/cert upload | Config resolver (+ docs) | cert-vs-key sniff boot test; rotation runbook |

**Suggested phase shape implied by this mapping:** (1) config resolver (boot-frozen, fail-closed, cert/key parsing — P1/5/16, backward-compat pins P12), (2) crypto builder / mode dispatch (P2/3/4/7/15, redaction P13), (3) flow/e2e (P6/8/9 against mock IdP with byte-level assertions), (4) docs + settings UX + security review (P10/11/12/13/14/16). The resolver phase comes first because the mode contract everything else consumes is defined there; the secret-mode byte-pin test is written before any dispatch refactor exists.

## Sources

- Microsoft identity platform certificate credentials — learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials (aud/exp/jti/nbf/sub claims, PS256, x5t#S256, 5–10 min lifetime guidance) — retrieved 2026-11-30, HIGH
- Microsoft identity platform OAuth 2.0 authorization code flow — learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow (PKCE plain/S256 both supported; spa-type redirect restrictions; invalid_grant semantics; AADSTS50147/50148) — HIGH
- Microsoft identity platform reference-error-codes — AADSTS700025 InvalidClientPublicClientWithCredential; AADSTS5000215/7000218 assertion family — HIGH
- MSAL Python `application.py` (AzureAD/microsoft-authentication-library-for-python) — sha1 vs sha256 thumbprint branching, PS256/S256 selection logic — HIGH (source code)
- MSAL Node confidential-client init — `thumbprintSha256` + PEM key pattern — HIGH
- OpenIDC/mod_auth_openidc discussion #762 — real-world aud-missing-`/token` failure — MEDIUM
- gr8r source: `oidc.js` (229 lines, D-01 secret-in-body, S256 pair, timing-safe nonce), `server.js:357-365, 6866-6897` (OIDC_FLOWS Map, consume-once, TTL) — HIGH
- RFC 7636 / RFC 9700 (PKCE method semantics, S256-only guidance) — HIGH

---
*Pitfalls research for: gr8r v3.16 — OIDC multi-mode token-endpoint auth*
*Researched: 2026-11-30*
