/* Shared fake-OIDC-IdP harness for the node:test suites (extracted from
   test/oidc-sso.test.mjs — imports-only move, zero behavioral drift).
   A node:http IdP serves discovery, JWKS (a test-generated RSA key) and a
   token endpoint minting one id_token per call from `idp.tokenConfig`
   (claims overrides, alg/kid/signKey knobs). Suites point a REAL server.js
   at it via OIDC_ISSUER_URL, exactly as production configures generic mode
   (D-140-10). */
import crypto from 'node:crypto';
import http from 'node:http';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
/* A second RSA key the real IdP does not publish — signatures from it are
   the SSO-08 "valid shape, wrong key" vector. */
const { privateKey: foreignPrivateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = 'mock-key-1';
const PUBLIC_JWK = { ...publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' };

const b64u = buf => Buffer.from(buf).toString('base64url');

/* Phase 131 (D-131-28/29): private_key_jwt client-assertion verification —
   EXPECTATIONS-ONLY knobs on tokenConfig (assertionPublicKey, assertionAud,
   assertionIss). Fail-closed: shape → alg → strict-PSS signature → aud →
   iss → exp → jti replay. Accepting an assertion records its jti in
   idp.seenJtis for the test run; a replayed jti 400s. */
function verifyClientAssertion(assertion) {
  const cfg = idp.tokenConfig;
  const fail = () => false;
  if (!cfg.assertionPublicKey) return fail(); // knob unset → no assertion expected
  const parts = String(assertion || '').split('.');
  if (parts.length !== 3) return fail();
  const [h, p, s] = parts;
  let header;
  let claims;
  try {
    header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'));
    claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  } catch {
    return fail();
  }
  if (header.alg !== 'PS256') return fail();
  let sig;
  try {
    sig = Buffer.from(s, 'base64url');
  } catch {
    return fail();
  }
  const okSig = crypto.verify(
    'sha256',
    Buffer.from(`${h}.${p}`),
    {
      key: cfg.assertionPublicKey,
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
    },
    sig,
  );
  if (!okSig) return fail();
  if (claims.aud !== cfg.assertionAud) return fail();
  if (claims.iss !== cfg.assertionIss) return fail();
  if (typeof claims.exp !== 'number' || claims.exp <= Math.floor(Date.now() / 1000)) return fail();
  if (typeof claims.jti !== 'string' || !claims.jti) return fail();
  if (idp.seenJtis.has(claims.jti)) return fail(); // D-131-29: replay → 400
  idp.seenJtis.add(claims.jti);
  return true;
}

/* The per-test token behavior: the token endpoint mints exactly one id_token
   per call from this row (claims overrides, sign on/off). Later plans extend
   this row into the SSO-08 fail-closed matrix. */
export const idp = {
  base: null,
  issuer: null,
  tokenConfig: { code: 'auth-code-1', claims: {} },
  /* Phase 131 (D-131-29): every accepted client_assertion jti lands here for
     the whole test run — a replayed jti is rejected with 400. */
  seenJtis: new Set(),
  /* Raw wire capture (Phase 130 byte-pin): the exact pre-parse token POST
     body string, pushed BEFORE URLSearchParams consumes it — never a
     re-serialization. Test-memory only, reset per test via
     `idp.tokenBodies.length = 0`. */
  tokenBodies: [],
  /* Phase 132 (D-132-6/7): every authorize-step query the test client
     actually GETs lands here — {code_challenge, code_challenge_method,
     state, nonce, client_id, redirect_uri}. Test-memory only, reset per
     login via `idp.authorizeQueries.length = 0`. */
  authorizeQueries: [],
  /* Phase 132 (D-132-3): code-reuse replay Set, knob-gated via
     tokenConfig.rejectCodeReuse. When the knob is ACTIVE, each ACCEPTED
     token POST records `${code}|${code_verifier}` and a repeat key is a
     400 invalid_grant. Inactive by default — an always-on Set would 400
     honest rows that reuse literal test codes. Reset per login via
     `idp.seenCodes.clear()`. */
  seenCodes: new Set(),
  /* Mint one id_token per token-endpoint call. Row knobs:
     claims     — claim overrides spread over the defaults (tid: 't-1' is the
                  pinned tenant, present on every honest managed-user token)
     alg        — 'RS256' (default) | 'none' | 'HS256' (SSO-08 confusion vectors)
     kid        — header kid override (unknown kid → JWKS miss)
     signKey    — 'own' (default) | 'foreign' (a key the JWKS never published) */
  mintIdToken(nonce) {
    const { claims, alg = 'RS256', kid = KID, signKey = 'own' } = this.tokenConfig;
    const header = b64u(JSON.stringify({ alg, kid, typ: 'JWT' }));
    const payload = b64u(
      JSON.stringify({
        iss: this.issuer,
        aud: 'cid',
        sub: 'sub-1',
        email: 'sso.user@example.com',
        name: 'SSO User',
        tid: 't-1' /* inert in generic mode (the generic policy ignores tid);
                       deliberately kept so rows need no per-claim edits (A7) */,
        /* G-30-1: `email_verified` is NOT in the default payload — the strict
           policy gates on the claim, so its omission is the failure mode the
           fixtures must model explicitly. Every test where the policy should
           ALLOW the flow supplies `email_verified: true` in its claims. */
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 300,
        nonce,
        ...claims,
      }),
    );
    const unsigned = `${header}.${payload}`;
    if (alg === 'none') return `${unsigned}.`;
    if (alg === 'HS256') {
      const sig = crypto.createHmac('sha256', 'symmetric-secret-shared').update(unsigned).digest();
      return `${unsigned}.${b64u(sig)}`;
    }
    const key = signKey === 'foreign' ? foreignPrivateKey : privateKey;
    const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), key);
    return `${unsigned}.${b64u(sig)}`;
  },
};

export function startMockIdp() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname === '/.well-known/openid-configuration') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(
          JSON.stringify({
            issuer: idp.issuer,
            jwks_uri: `${idp.base}/jwks`,
            token_endpoint: `${idp.base}/token`,
            authorization_endpoint: `${idp.base}/oauth2/v2.0/authorize`,
          }),
        );
        return;
      }
      if (url.pathname === '/oauth2/v2.0/authorize') {
        /* Phase 132 authorize capture (research Pitfall 2): the test client
           GETs the start route's Location so the IdP sees the authorize
           query the server built — the only place the S256 literal and the
           code_challenge live before the token leg. Harmless 200. */
        idp.authorizeQueries.push({
          code_challenge: url.searchParams.get('code_challenge'),
          code_challenge_method: url.searchParams.get('code_challenge_method'),
          state: url.searchParams.get('state'),
          nonce: url.searchParams.get('nonce'),
          client_id: url.searchParams.get('client_id'),
          redirect_uri: url.searchParams.get('redirect_uri'),
        });
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end('<html><body>mock authorize endpoint</body></html>');
        return;
      }
      if (url.pathname === '/jwks') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ keys: [PUBLIC_JWK] }));
        return;
      }
      if (url.pathname === '/token' && req.method === 'POST') {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          /* Raw wire capture BEFORE parsing (D-130-10): the exact bytes the
             client sent, never form.toString(). */
          const raw = Buffer.concat(chunks).toString('utf8');
          idp.tokenBodies.push(raw);
          const form = new URLSearchParams(raw);
          /* demandVerifier (SSO-08 wrong-verifier row): the mock insists on an
             exact verifier it was handed — the server's real PKCE verifier can
             never match, so the exchange 400s and the callback fails closed. */
          const verifierOk = idp.tokenConfig.demandVerifier
            ? form.get('code_verifier') === idp.tokenConfig.demandVerifier
            : (form.get('code_verifier') || '').length >= 43;
          /* Credential check: tokenConfig.secret === null accepts an ABSENT
             client_secret (pkce public-client form, CR-01 pin); otherwise
             the pinned HS256 secret 'sec' is required (secret mode golden). */
          const secretOk = idp.tokenConfig.secret === null ? !form.has('client_secret') : form.get('client_secret') === 'sec';
          /* Phase 131 (D-131-28/29): when the request carries a
             client_assertion (private_key_jwt), the assertion IS the client
             authentication — the secret check is skipped and the assertion
             is verified fail-closed: exactly three JWT parts → alg PS256 →
             strict-PSS signature (RSA_PKCS1_PSS_PADDING, saltLength digest)
             against tokenConfig.assertionPublicKey (the SAME fixture public
             key the server booted with — one source of truth, D-131-28) →
             aud/iss/exp expectations → fresh jti (replay → 400). Any failure
             → 400 invalid_grant, which surfaces to the server as a throw →
             the existing generic error marker (D-131-17). Expectation knobs
             are EXPECTATIONS ONLY, matching the `secret: null` knob pattern.
             No assertion/thumbprint content is ever logged (D-131-30). */
          let assertionOk = true;
          if (form.has('client_assertion')) {
            assertionOk = verifyClientAssertion(form.get('client_assertion'));
          } else {
            /* No assertion → pkce/secret modes: the seen-jti Set is untouched. */
          }
          const ok = form.get('grant_type') === 'authorization_code' && form.get('code') === idp.tokenConfig.code && verifierOk && secretOk && assertionOk;
          /* Phase 132 (D-132-3): the code-reuse knob gates the seenCodes
             Set — ONLY accepted token POSTs record their code|verifier key,
             and a repeat key is the same 400 invalid_grant shape as the
             branch below. Knob OFF (default): the Set is untouched, so
             honest rows reusing literal test codes still pass. */
          if (ok && idp.tokenConfig.rejectCodeReuse) {
            const reuseKey = `${form.get('code')}|${form.get('code_verifier')}`;
            if (idp.seenCodes.has(reuseKey)) {
              res.writeHead(400, { 'content-type': 'application/json' });
              res.end(JSON.stringify({ error: 'invalid_grant' }));
              return;
            }
            idp.seenCodes.add(reuseKey);
          }
          if (!ok) {
            res.writeHead(400, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ error: 'invalid_grant' }));
            return;
          }
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ id_token: idp.mintIdToken(form.get('nonce')), token_type: 'Bearer' }));
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      idp.base = `http://127.0.0.1:${port}`;
      idp.issuer = idp.base;
      resolve(server);
    });
  });
}
