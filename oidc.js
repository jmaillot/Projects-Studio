/* =====================================================================
   OIDC client core (SSO-01) — Microsoft Entra authorization-code flow
   with PKCE, hand-rolled over node:crypto + global fetch.

   Zero runtime dependencies (D-01 + milestone invariant, pinned by
   test/dependencies.test.mjs). Server-side only: NOT under src/ so Vite
   never bundles server crypto (same rule as totp.js / mailer.js).

   Contracts honored here (30-CONTEXT locked decisions):
   - D-01: confidential client — client_secret rides the token POST body,
     PKCE S256 on the authorization-code flow.
   - D-02 (as reworked by D-130-1/D-130-2): OIDC_ENABLED=true plus a
     non-empty tenant AND clientId activates SSO. Credential presence only
     SELECTS the auth mode — never a declared flag, always derived:
       * OIDC_CLIENT_SECRET set        → mode 'secret'
       * OIDC_CLIENT_CERT (+ _KEY) set → mode 'cert'
       * no credential vars            → mode 'pkce' (derived default)
     Missing tenant or clientId still returns null — SSO disabled, never
     half-enabled. Ambiguous configs (secret+cert, cert-without-key,
     inline+_FILE for the same credential) THROW at boot with named-reason
     errors — createOidc runs at server.js module scope, so the throw IS
     the fail-closed boot exit before listen() (D-130-6, OIDC-05).
   - D-10: the server is the ground truth; clients read oidcEnabled from
     /api/config, never env.

   Env:
     OIDC_ENABLED        true to enable SSO (tenant + clientId still required)
     OIDC_TENANT_ID      Entra directory (tenant) id
     OIDC_CLIENT_ID      app registration application (client) id
     OIDC_CLIENT_SECRET[_FILE]   app registration client secret — inline
                         value or a file path (Docker/K8s secret mount);
                         exactly ONE source per credential, never both
     OIDC_CLIENT_CERT[_FILE]     certificate for cert-mode client assertion
                         (crypto lands in Phase 131; presence only selects
                         the mode here)
     OIDC_CLIENT_KEY[_FILE]      private key paired with the cert — cert
                         without key boot-refuses; KEY material in a
                         secret/pkce config is stale and invisible (D-130-5)
     OIDC_TRUST_TENANT_EMAIL  true = a PINNED-TENANT member (tid matches,
                         non-guest shape) substitutes for email_verified;
                         guests and cross-tenant identities still require
                         literal email_verified === true. Boot-frozen via
                         readConfig — never read per request.
     OIDC_SSO_ONLY       true = SSO becomes the only sign-in door
     OIDC_SCOPES         default "openid profile email"

   Credential mechanics (D-130-4/7/8): trim-then-judge — an env var or
   file counts as "set" only if non-empty after trim; *_FILE content is
   read synchronously (UTF-8, whitespace-trimmed incl. the Docker trailing
   newline) and boot-refuses if missing, unreadable, or empty. Unknown/
   stale OIDC_* vars are invisible (D-130-5).

   Boot log (D-130-9): at resolver completion, for an enabled config, one
   fixed-format line `oidc: mode=pkce|secret|cert` goes through the log
   sink injected via createOidc(env, { log }) — server.js passes its
   logInfo. The line is a template over the mode enum only, NEVER
   credential content. Disabled/incomplete configs emit nothing.

   Every outbound fetch carries AbortSignal.timeout(10_000) (house rule,
   mailer.js SMTP_TIMEOUT_MS precedent — Pitfall 7) and every expected
   failure returns a fail-closed { ok:false, reason } — never a throw the
   callback could accidentally turn into a 500 (Pitfall 2). Boot-time
   ambiguity throws are the sanctioned exception: they fire before
   listen(), so they refuse boot rather than corrupt a request.
   ===================================================================== */
import crypto from 'node:crypto';
import fs from 'node:fs';

const FETCH_TIMEOUT_MS = 10_000;

/* D-131-31: the cert boot-refusal prefix family — every cert pipeline
   failure throws with this fixed prefix (extends the 130 named-reason
   throw style: `oidc: ambiguous config — …`). */
const CERT_PREFIX = 'oidc: cert config — ';

/* Phase 139 (D-139-2): the issuer boot-refusal prefix family — the
   validateIssuerUrl rule table throws with this fixed prefix, so the
   throw-string vocabulary lives in one place (Phase 140 reuses the
   helper for the discovery byte-compare). */
const ISSUER_PREFIX = 'oidc: issuer config — ';

function flag(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

const text = value => String(value ?? '').trim();

/* D-130 resolver (D-130-1…D-130-8, OQ-3 order): evaluation is pinned —
   OIDC_ENABLED gate → null; missing/empty tenant or clientId → null (the
   caller only ever sees a disabled client, never which var was missing —
   no-oracle); ONLY THEN credentials are judged, ambiguity throws, and the
   mode is derived. Fully synchronous: createOidc runs at server.js module
   scope, so fs.readFileSync only — a throw here IS the boot exit. */
function loadCredential(env, base, { unescapeNewlines = false } = {}) {
  const inlineRaw = String(env[`OIDC_CLIENT_${base}`] ?? '');            // raw, untrimmed (D-130-4 judge below)
  const fileVar = `OIDC_CLIENT_${base}_FILE`;
  const filePath = String(env[fileVar] ?? '').trim();
  if (inlineRaw.trim() && filePath) {
    throw new Error(`oidc: ambiguous config — OIDC_CLIENT_${base} and ${fileVar} both set; exactly one credential source allowed`);
  }
  let raw;
  if (!filePath) {
    raw = inlineRaw;
  } else {
    try {
      raw = fs.readFileSync(filePath, 'utf8');                           // D-130-7, sync
    } catch {
      throw new Error(`oidc: ${fileVar} unreadable (${filePath})`);
    }
  }
  /* D-131-21/22 (\n-escape, CERT/KEY ONLY — D-131-20 keeps the SECRET
     byte-path frozen): the un-escape decision keys on the raw content
     BEFORE trim. It fires only when the material carries no real newline
     of its own — outer whitespace (a Docker/K8s trailing newline on a
     *_FILE mount) is not PEM structure, so the trimmed interior is what
     decides; content with BOTH forms stays raw multi-line (D-131-21). */
  const probe = raw.trim();
  if (unescapeNewlines && probe && !probe.includes('\n')) {
    raw = probe.replaceAll('\\n', '\n');
  }
  const value = raw.trim();                                              // D-130-8
  if (!filePath) return value || null;
  if (!value) throw new Error(`oidc: ${fileVar} resolves to empty content`);
  return value;
}

/* =====================================================================
   Cert pair boot validation (Phase 131, D-131-1…6/24/26, OIDC-10) —
   fail-closed BEFORE any traffic is served: readConfig runs at server.js
   module scope, so a throw here IS the boot exit before listen(). All
   refusals use the fixed `oidc: cert config — ` prefix (D-131-31).

   Pipeline per D-131-24: parse cert (X509Certificate) → validity window
   → parse key (createPrivateKey; encrypted PEMs refused with their own
   reason) → RSA-only type gate → RSA ≥ 2048 size gate → SPKI-digest
   pairing via SHA-256 DER compared with crypto.timingSafeEqual (length
   pre-check first — the house timingSafeEq above takes Strings; this is
   the Buffer form) → x5t#S256 = base64url(SHA-256(cert DER)) cached on
   config (D-131-5/19). No thumbprint ever reaches the boot log
   (D-130-9 contract stays `oidc: mode=cert` only, D-131-30).
   ===================================================================== */
function validateCertPair(certPem, keyPem, { keyFilePath } = {}) {
  /* T-131-04: a key delivered via *_FILE must be owner-only (D-131-6).
     Inline OIDC_CLIENT_KEY env is exempt — there is no file to stat. */
  if (keyFilePath) {
    const st = fs.statSync(keyFilePath);            // readFileSync already proved it readable
    if ((st.mode & 0o077) !== 0) {
      throw new Error(`${CERT_PREFIX}key file ${keyFilePath} is group/world-accessible (mode 0${((st.mode & 0o777).toString(8))}) — tighten to owner-only 0600 (D-131-6)`);
    }
  }
  let cert;
  try {
    cert = new crypto.X509Certificate(certPem);
  } catch {
    throw new Error(`${CERT_PREFIX}certificate PEM is not a parseable X.509 certificate (D-131-4)`);
  }
  const now = Date.now();
  if (!(Date.parse(cert.validFrom) <= now && now <= Date.parse(cert.validTo))) {
    throw new Error(`${CERT_PREFIX}certificate is outside its validity window (notBefore=${cert.validFrom}, notAfter=${cert.validTo}) (D-131-3)`);
  }
  let key;
  try {
    key = crypto.createPrivateKey(keyPem);
  } catch (err) {
    /* Pitfall 3/4: encrypted PEMs get their OWN named reason — a raw
       ERR_MISSING_PASSPHRASE must not leak (D-131-2). The PEM scan is the
       fallback if the error code is not distinguishable. */
    const encrypted = err?.code === 'ERR_MISSING_PASSPHRASE'
      || /ENCRYPTED PRIVATE KEY|Proc-Type: 4,ENCRYPTED/.test(String(keyPem));
    if (encrypted) {
      throw new Error(`${CERT_PREFIX}private key is encrypted (passphrase-protected PEM); Projects Studio has no passphrase plumbing — provide a plaintext key (D-131-2)`, { cause: err });
    }
    throw new Error(`${CERT_PREFIX}private key PEM is not parseable (D-131-2)`, { cause: err });
  }
  if (key.asymmetricKeyType !== 'rsa') {
    throw new Error(`${CERT_PREFIX}private key type is '${key.asymmetricKeyType}' — only RSA is supported for PS256 client assertions (D-131-2)`);
  }
  const modulusLength = key.asymmetricKeyDetails?.modulusLength;
  if (modulusLength === undefined || BigInt(modulusLength) < 2048n) {
    throw new Error(`${CERT_PREFIX}RSA key is ${modulusLength ?? 'unknown'} bits — at least 2048 required (D-131-2)`);
  }
  /* Pairing: SPKI DER digests, timing-safe compare (T-131-06). */
  const certSpki = cert.publicKey.export({ type: 'spki', format: 'der' });
  const keySpki = crypto.createPublicKey(key).export({ type: 'spki', format: 'der' });
  if (certSpki.length !== keySpki.length || !crypto.timingSafeEqual(certSpki, keySpki)) {
    throw new Error(`${CERT_PREFIX}certificate and private key are not a matching pair (SPKI digest mismatch) (D-131-1)`);
  }
  return crypto.createHash('sha256').update(cert.raw).digest('base64url');   // x5t#S256, D-131-5
}

/* =====================================================================
   Issuer shape validation (Phase 139, CONFIG-02, D-139-2/6/9/10) —
   pure helper, no I/O, above its consumer (mirrors validateCertPair).

   Rule pipeline (ordered guard clauses; rule order is load-bearing —
   query/fragment BEFORE trailing-slash so a count on `…x/?a=b` cannot
   misfire, Pitfall 4):
     1. parse (schemeless/garbage → named reason, never raw `Invalid URL`)
     2. loopback detection on the parsed host (hostname retains [::1]
        brackets and strips port — no port enumeration needed)
     3. scheme: https required; loopback http carve-out relaxes scheme
        ONLY (never query/fragment/trailing-slash, D-139-6)
     4. query refused  5. fragment refused
     6. trailing slash counted on the RAW trimmed string (node:URL
        normalizes empty path to `/`, so counting on the parsed object
        is unusable — D-139-9): ≥2 refused, exactly one accepted on ANY
        form (origin or path-bearing)
     7. return raw VERBATIM — never u.href/u.toString(): URL lowercases
        host and re-encodes, which would break the Phase 140 discovery
        byte-compare (research Pattern 1).

   Every throw: ISSUER_PREFIX + var name + violated rule + decision id.
   VALUE-FREE — the offending issuer value is never quoted (D-139-10).
   Path-bearing https issuers are accepted implicitly (no pathname
   check). `localhost` is NOT in the carve-out (A4).
   ===================================================================== */
export function validateIssuerUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — not a parseable URL (missing https:// scheme?) (D-139-6)`);
  }
  const loopback = u.protocol === 'http:'
    && (u.hostname === '127.0.0.1' || u.hostname === '[::1]');
  if (u.protocol !== 'https:' && !loopback) {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — scheme must be https:// (loopback 127.0.0.1/[::1] http carve-out excepted) (D-139-6)`);
  }
  if (u.search !== '') {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — query strings are not allowed in an issuer (D-139-6)`);
  }
  if (u.hash !== '') {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — fragments are not allowed in an issuer (D-139-6)`);
  }
  if (/\/{2,}$/.test(raw)) {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — more than one trailing slash; exactly one is allowed on any issuer form (D-139-9)`);
  }
  return raw;
}

/* =====================================================================
   Email-trust policy (Phase 140, FLOW-03, COMPAT-02, D-140-4/5/7) —
   pure function, explicit deps only: no process.env, no config object,
   no clock. The Entra branch reproduces today's server.js:6980-6982 /
   :6993-6994 expressions character-for-character; the generic branch is
   claim-literal on `email_verified === true` (no tid pin, no guest
   substitution — those are Entra/MSA concepts).

   `issuer` is a REQUIRED input (Assumption A1 / research P1): the Entra
   guestShape expression compares the `idp` claim against the pinned
   config issuer, so the extraction cannot be byte-equivalent without it.
   The locked D-140-7 shape omitted `issuer`; this is the deliberate
   superset. Extracted so Entra tid/canLink/trust coverage survives the
   deletion of the only Entra-mode flow harness (D-140-7 rationale).
   ===================================================================== */
export function resolveEmailTrust({ idp, issuer, tenantId, trustTenantEmail, claims }) {
  if (idp === 'generic') {
    return {
      isPinnedTenant: false,
      guestShape: false,
      canLink: true,
      verifiedEmail: claims.email_verified === true,
    };
  }
  const isPinnedTenant = claims.tid === tenantId;
  const guestShape =
    (typeof claims.idp === 'string' && claims.idp !== '' && claims.idp !== issuer) ||
    String(claims.acct ?? '') === '1';
  const canLink = isPinnedTenant && !guestShape;
  const verifiedEmail =
    claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape);
  return { isPinnedTenant, guestShape, canLink, verifiedEmail };
}

function readConfig(env) {
  if (!flag(env.OIDC_ENABLED)) return null;
  const tenantId = text(env.OIDC_TENANT_ID);
  const clientId = text(env.OIDC_CLIENT_ID);
  /* Dual IdP selector (Phase 139, D-139-1/5; draft §3 order is load-bearing,
     Pitfall 7): OIDC_ENABLED gate → clientId → selector ambiguity → issuer
     shape. Generic mode has no tenantId, so the null gate widens to "no
     selector at all". */
  const issuerRaw = text(env.OIDC_ISSUER_URL);
  if (!clientId || (!tenantId && !issuerRaw)) return null;               // D-130-2: null before any credential check
  if (issuerRaw && tenantId) {
    throw new Error('oidc: ambiguous config — OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed');
  }
  const idp = issuerRaw ? 'generic' : 'entra';
  /* Generic issuer = validateIssuerUrl's trimmed raw verbatim (never a URL
     serialization — research Pattern 1). The Entra issuer is always derived
     from tenantId now; the test-only issuer override was deleted in Phase 140
     (D-140-9). Entra derivation stays BYTE-IDENTICAL (D-139-7). */
  const issuer = idp === 'generic'
    ? validateIssuerUrl(issuerRaw)
    : `https://login.microsoftonline.com/${tenantId}/v2.0`;
  /* WR-01 fix (130 review): mode selection judges PRESENCE (trimmed
     non-empty inline or _FILE var), never file content — a stale or
     unreadable CERT/KEY var stays invisible (D-130-5) in modes that do
     not use it. Ambiguity throws (D-130-6/7) key on presence; *_FILE
     content is loaded only for the credential the derived mode consumes
     (D-130-7/8 still fire — but only where it matters). */
  const credSources = base => ({
    inline: String(env[`OIDC_CLIENT_${base}`] ?? '').trim(),            // D-130-4
    filePath: String(env[`OIDC_CLIENT_${base}_FILE`] ?? '').trim(),
  });
  const secretSrc = credSources('SECRET');
  const certSrc = credSources('CERT');
  const keySrc = credSources('KEY');
  for (const [base, src] of [['SECRET', secretSrc], ['CERT', certSrc], ['KEY', keySrc]]) {
    if (src.inline && src.filePath) {
      throw new Error(`oidc: ambiguous config — OIDC_CLIENT_${base} and OIDC_CLIENT_${base}_FILE both set; exactly one credential source allowed`);
    }
  }
  const hasSecret = Boolean(secretSrc.inline || secretSrc.filePath);
  const hasCert = Boolean(certSrc.inline || certSrc.filePath);
  const hasKey = Boolean(keySrc.inline || keySrc.filePath);
  if (hasSecret && hasCert) {
    throw new Error('oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed');
  }
  if (hasCert && !hasKey) {
    throw new Error('oidc: ambiguous config — OIDC_CLIENT_CERT set without OIDC_CLIENT_KEY; the client-assertion pair is incomplete');
  }
  const mode = hasSecret ? 'secret' : hasCert ? 'cert' : 'pkce';
  const clientSecret = mode === 'secret' ? loadCredential(env, 'SECRET') : null;
  const clientCert = mode === 'cert' ? loadCredential(env, 'CERT', { unescapeNewlines: true }) : null;
  const clientKey = mode === 'cert' ? loadCredential(env, 'KEY', { unescapeNewlines: true }) : null;
  /* D-131-24: the load→parse→validate→x5t pipeline lives here — never
     lazily at first token exchange (OIDC-10). */
  const x5tS256 = mode === 'cert'
    ? validateCertPair(clientCert, clientKey, { keyFilePath: keySrc.filePath || null })
    : null;
  return {
    clientId,
    clientSecret: mode === 'secret' ? clientSecret : null,
    clientCert,                                            // D-131-19: cert material on config
    clientKey,                                             // D-131-19
    x5tS256,                                               // D-131-5/19
    issuer,
    /* Phase 139 (D-139-1): the IdP selector enum — 'entra' | 'generic'.
       NEVER named `mode`: that key is the credential enum below (Pitfall 3). */
    idp,
    /* Phase 138 (D-138-1): the entra token endpoint as the assertion aud —
       computed from tenantId like the issuer above. Generic stays UNDEFINED
       in the echo (T11); the generic `aud` is supplied from the discovery
       `token_endpoint` at exchange time (D-140-3). */
    assertionAud: idp === 'entra'
      ? `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
      : undefined,
    scopes: text(env.OIDC_SCOPES) || 'openid profile email',
    ssoOnly: flag(env.OIDC_SSO_ONLY),
    /* WR-02 fix (130 review): boot-frozen here once — the callback must
       never read process.env per request (server.js boot-frozen env
       invariant) nor re-implement flag()'s truthy list. Phase 139
       (Pitfall 6, T-139-03): force-FALSE in generic mode — the entra
       tid-linking policy must not fire against foreign-IdP tokens. In
       generic mode the variable is inert; the boot note added in
       createOidc (D-140-6) is the operator signal. */
    trustTenantEmail: idp === 'entra' ? flag(env.OIDC_TRUST_TENANT_EMAIL) : false,
    /* Plan-time pick #2 (Pitfall 8): explicit null echo in generic mode —
       text() yields '' never null, and explicit absence beats empty string. */
    tenantId: idp === 'entra' ? tenantId : null,
    mode,
  };
}

/* RFC 7636 S256 pair (Pattern 2): a 64-char base64url verifier, well inside
   the 43-128 unreserved-char spec range. */
export function pkcePair() {
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

/* =====================================================================
   private_key_jwt client-assertion builder (Phase 131, D-131-8/11) —
   pure function, explicit deps only: no Date.now, no randomUUID, no
   reads of any module state. Sign failures throw from here (D-131-12)
   and propagate through exchangeCode to the callback's generic catch.

   Header/claims per D-131-5/D-131-11: alg=PS256, typ=JWT, x5t#S256 =
   base64url(SHA-256(DER of the leaf cert)) derived INSIDE the builder
   from `cert` so the locked caller surface stays exactly as D-131-8
   states. aud is an injected dependency (D-138-5) — entra mode passes
   config.assertionAud (the exact tenant token endpoint, Pitfall 7 — not
   the issuer, which ends in /v2.0); generic mode sources it from cached
   discovery in Phase 140. exp = now + 600 pinned exactly
   (10-min assertion lifetime, D-131-10).

   PS256 = RSASSA-PSS over SHA-256 with saltLength = digest length.
   The OPTIONS-OBJECT overload of crypto.sign is mandatory (Pitfall 2):
   the string-key overload is PKCS1 v1.5 and would silently sign RS256
   under a PS256-labeled header. Golden vectors in
   test/oidc-assertion.test.mjs catch any such drift byte-exactly.
   ===================================================================== */
export function buildClientAssertion({ key, cert, clientId, aud, now, jti }) {
  const x5tS256 = crypto
    .createHash('sha256')
    .update(new crypto.X509Certificate(cert).raw)
    .digest('base64url');
  const header = { alg: 'PS256', typ: 'JWT', 'x5t#S256': x5tS256 };
  const claims = {
    iss: clientId,
    sub: clientId,
    aud,                                                   // D-138-5: injected dep, no default
    iat: now,
    exp: now + 600,
    jti,
  };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), {
    key: crypto.createPrivateKey(key),
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  }).toString('base64url');
  return `${h}.${p}.${sig}`;
}

const b64uJson = s => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

function timingSafeEq(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/* RS256 id_token verification over node:crypto — no JWT library (Pattern 1).
   Fail-closed reason chain: shape → alg → kid → signature → iss → aud →
   exp → nonce. The nonce compare is timing-safe (attacker-influenced input);
   the short issuer/audience compares are server-pinned constants. */
export function verifyIdToken(idToken, jwkByKey, { issuer, audience, nonce, now }) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) return { ok: false, reason: 'shape' };
  const [h, p, s] = parts;
  let header;
  let claims;
  try {
    header = b64uJson(h);
    claims = b64uJson(p);
  } catch {
    return { ok: false, reason: 'shape' };
  }
  if (header.alg !== 'RS256') return { ok: false, reason: 'alg' };
  const jwk = jwkByKey instanceof Map ? jwkByKey.get(header.kid) : null;
  if (!jwk) return { ok: false, reason: 'kid' };
  let key;
  try {
    key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  } catch {
    return { ok: false, reason: 'kid' };
  }
  let okSig;
  try {
    okSig = crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, Buffer.from(s, 'base64url'));
  } catch {
    return { ok: false, reason: 'signature' };
  }
  if (!okSig) return { ok: false, reason: 'signature' };
  if (claims.iss !== issuer) return { ok: false, reason: 'iss' };
  if (claims.aud !== audience) return { ok: false, reason: 'aud' };
  if (typeof claims.exp !== 'number' || claims.exp <= now) return { ok: false, reason: 'exp' };
  /* Nonce: attacker-influenced → timing-safe compare with a length pre-check. */
  if (!nonce || typeof claims.nonce !== 'string' || !timingSafeEq(claims.nonce, nonce)) {
    return { ok: false, reason: 'nonce' };
  }
  return { ok: true, claims };
}

async function fetchJson(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw await oidcHttpError(res);
  return res.json();
}

/* Milestone-end UAT fix (2026-12-01): the token POST failure previously threw
   only an HTTP status, so the operator-visible log carried NO AADSTS code —
   DEPLOY.md's diagnosis flow ("read the code in container logs, match the
   table row") was unexecutable. Enrichment is no-oracle-safe: we extract the
   NUMERIC error code only (error_codes[0], digits) and the HTTP status. The
   error_description is NEVER read — it can carry token fragments, request
   echoes and tenant hints (T-108-06 discipline). A non-JSON body degrades to
   the status-only form. Gate (a) note: this sink takes no credential
   identifier, and the fixed strings here contain none. */
async function oidcHttpError(res) {
  let code = '';
  try {
    const body = await res.json();
    const c = body?.error_codes?.[0];
    if (typeof c === 'number' || typeof c === 'string') code = ` AADSTS${String(c).replace(/\D/g, '')}`;
    if (body?.error) code += ` (${String(body.error).replace(/[^a-z_]/g, '')})`;
  } catch {
    /* non-JSON body — status-only error, still safe */
  }
  return new Error(`oidc fetch failed: ${res.status}${code}`);
}

export function createOidc(env = process.env, { log, nowFn, jtiFn } = {}) {
  const config = readConfig(env);

  if (!config) {
    /* Disabled / partial config: inert, honest object. Methods throw only if
       a caller bypasses the enabled gate — routes never do. */
    return {
      enabled: false,
      ssoOnly: false,
      config: null,
      buildAuthUrl() {
        throw new Error('OIDC is not configured');
      },
      async exchangeCode() {
        throw new Error('OIDC is not configured');
      },
      async getJwks() {
        throw new Error('OIDC is not configured');
      },
    };
  }

  /* D-130-9 + Phase 139 (CONFIG-04, D-139-3): exactly one fixed-format line
     at resolver completion, only for an enabled (non-null) config. Template
     over enums ONLY — `mode=` keeps its credential meaning (pkce|secret|cert),
     `idp=` is the new selector enum (entra|generic). Never credential or URL
     content; failure paths throw before reaching this emit; null-config (SSO
     off) paths return above and emit nothing. Sink absent → skipped. */
  if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);
  /* D-140-6: OIDC_TRUST_TENANT_EMAIL is Entra-only. A second, separate,
     literal, value-free line is the operator signal that the variable is
     inert in generic mode (an env-var NAME does not match the credential-
     leak gate; the enum line above must survive textually, RESEARCH P10). */
  if (typeof log === 'function' && config.idp === 'generic' && flag(env.OIDC_TRUST_TENANT_EMAIL)) {
    log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode');
  }

  /* Phase 131 determinism seam (planner decision on research OQ-A2):
     injectable clock + jti sources consumed ONLY by the cert branch of
     exchangeCode — defaults keep production behavior (real time, random
     UUID jti). The frozen pkce/secret paths never call the seam. */
  const now = typeof nowFn === 'function' ? nowFn : () => Date.now();
  const freshJti = typeof jtiFn === 'function' ? jtiFn : () => crypto.randomUUID();

  /* Discovery + JWKS cache (Pitfall 3): fetched once at first use, issuer
     validated against the pinned value, plus exactly ONE refetch on unknown
     kid before failing closed (signing-key rollover flow). */
  let disco = null;
  let jwkByKey = null;

  async function ensureDisco() {
    if (disco) return disco;
    /* Strip ONE terminating slash for the metadata request only — RFC 8414 §3.1
       and OIDC Discovery 1.0 §4.1 require the terminating `/` to be removed
       before appending `/.well-known/openid-configuration`. `config.issuer`
       itself and the exact `===` compare below stay verbatim (Discovery §4.3 /
       §7.2) — normalising the issuer would break the exact pin. D-141-14
       (owner ruling 5). */
    const discoBase = config.issuer.replace(/\/$/, '');
    const doc = await fetchJson(`${discoBase}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
    if (!doc.jwks_uri || !doc.token_endpoint) throw new Error('oidc discovery document incomplete');
    /* D-140-2: generic mode derives the authorize URL from discovery, so an
       omitted `authorization_endpoint` fails closed here (same value-free
       literal). Entra keeps the jwks_uri/token_endpoint check set only —
       COMPAT-01 (T-140-01). */
    if (config.idp === 'generic' && !doc.authorization_endpoint) throw new Error('oidc discovery document incomplete');
    disco = doc;
    return disco;
  }

  async function getJwks(force = false) {
    const { jwks_uri } = await ensureDisco();
    if (jwkByKey && !force) return jwkByKey;
    const set = await fetchJson(jwks_uri);
    const map = new Map();
    for (const jwk of Array.isArray(set?.keys) ? set.keys : []) {
      if (jwk.kid) map.set(jwk.kid, jwk);
    }
    jwkByKey = map;
    return jwkByKey;
  }

  return {
    enabled: true,
    ssoOnly: config.ssoOnly,
    /* Phase 139 (D-139-1/4) + Phase 140 (D-140-3): the public echo carries
       the selector enum and the assertion aud. Generic-mode assertionAud
       stays undefined in the echo and is filled from discovery at exchange
       time; `idp === 'generic'` drives the exchange branch. The echo exposes
       both for the no-oracle contract. */
    config: { tenantId: config.tenantId, clientId: config.clientId, issuer: config.issuer, idp: config.idp, assertionAud: config.assertionAud, mode: config.mode, clientSecret: config.clientSecret, clientCert: config.clientCert, clientKey: config.clientKey, x5tS256: config.x5tS256, trustTenantEmail: config.trustTenantEmail },

    /* The authorize URL carries the full D-01 shape: confidential-client id,
       PKCE S256, state, nonce. The redirect_uri is fixed server-side; the
       callback route never honors a redirect parameter coming back.
       `async` unconditionally (D-140-1): generic derives the base from the
       discovery `authorization_endpoint`; the Entra expression is textually
       unchanged (COMPAT-01 / D-140-L1). The `url.search =` assignment
       deliberately replaces any query on a discovered endpoint (accepted
       this phase, RESEARCH P3 / A2). */
    async buildAuthUrl(redirectUri, { state, nonce, challenge }) {
      const base = config.idp === 'generic'
        ? (await ensureDisco()).authorization_endpoint
        : `${config.issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize`;
      const url = new URL(base);
      url.search = new URLSearchParams({
        client_id: config.clientId,
        response_type: 'code',
        redirect_uri: redirectUri,
        response_mode: 'query',
        scope: config.scopes,
        state,
        nonce,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
      }).toString();
      return url.toString();
    },

    /* D-01 confidential client: client_secret in the POST body, PKCE verifier
       attached, hard 10s timeout (Pitfall 7). Returns the parsed token JSON;
       network/HTTP failures throw — the callback catches and redirects to the
       generic error marker. */
    async exchangeCode(code, verifier, redirectUri) {
      const { token_endpoint } = await ensureDisco();
      /* CR-01 fix (130 review): the public-client (pkce) form OMITS
         client_secret entirely (RFC 6749 §2.1) — a null value inside
         URLSearchParams stringifies as the literal "client_secret=null"
         on the wire, which Entra rejects. Secret-mode param ORDER is
         unchanged (client_id, client_secret, grant_type, …) so the
         byte-pin golden holds. */
      const params = new URLSearchParams();
      params.set('client_id', config.clientId);
      if (config.clientSecret != null) params.set('client_secret', config.clientSecret);
      params.set('grant_type', 'authorization_code');
      params.set('code', code);
      params.set('redirect_uri', redirectUri);
      params.set('code_verifier', verifier);
      /* Phase 131 (D-131-14/16): cert mode appends the private_key_jwt
         assertion params AFTER code_verifier — the pkce/secret param
         assembly above is untouched, so the GOLDEN and PKCE_GOLDEN wire
         bodies stay byte-frozen (Pitfall 9: conditional append, never a
         per-mode builder refactor). Fresh now + jti per exchange, no
         caching (D-131-16). client_secret is NEVER set in cert mode
         (Pitfall 1). Sign failures propagate — no new error shape
         (D-131-12/17). Transport unchanged below (form-urlencoded,
         AbortSignal timeout). */
      if (config.mode === 'cert') {
        /* D-140-3 (T-140-02): generic `aud` is the SAME discovery
           `token_endpoint` this exchange POSTs to — structurally impossible
           for audience and target to diverge (no second fetch, no
           `${issuer}/token` re-derivation). Entra keeps config.assertionAud,
           byte-frozen per D-138-1. */
        params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
        params.set(
          'client_assertion',
          buildClientAssertion({
            key: config.clientKey,
            cert: config.clientCert,
            clientId: config.clientId,
            aud: config.idp === 'generic' ? token_endpoint : config.assertionAud,
            now: Math.floor(now() / 1000),
            jti: freshJti(),
          }),
        );
      }
      return fetchJson(token_endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: params,
      });
    },

    getJwks,
  };
}
