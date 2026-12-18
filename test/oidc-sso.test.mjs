/* SSO-01/SSO-08 (Phase 30): the mock-Entra integration suite. A node:http IdP
   serves discovery, JWKS (test-generated RSA key) and a table-driven token
   endpoint; the REAL server.js boots generic idp mode pointed at it via
   OIDC_ISSUER_URL (exactly as production configures generic mode) and the
   full authorize → callback → session flow runs end-to-end with no mocks
   inside server.js itself. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { idp, startMockIdp } from './helpers/oidc-idp.mjs';
import { signup, startServer, withDb } from './helpers/server.mjs';

/* ------------------------------ helpers ------------------------------ */

/* Browser-navigation fetch: manual redirects, raw Set-Cookie access. */
async function nav(base, pathname, cookie) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  const res = await fetch(base + pathname, { redirect: 'manual', headers });
  return { status: res.status, location: res.headers.get('location'), cookies: res.headers.getSetCookie?.() || [] };
}

const flowCookieOf = cookies => cookies.find(c => c.startsWith('projects_oidc_flow='))?.split(';')[0] || null;
const sessionCookieOf = cookies => cookies.find(c => c.startsWith('projects_session=') && !c.includes('Max-Age=0')) || null;
const queryOf = location => new URL(location, 'http://x').searchParams;

/* ------------------------------ suite ------------------------------ */

let mockIdp;
let server;
let email = 'sso.user@example.com';

before(async () => {
  mockIdp = await startMockIdp();
  server = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
    },
  });
});

after(async () => {
  await server?.stop();
  await matrixServer?.stop();
  await new Promise(resolve => mockIdp.close(resolve));
});

test('the config exposes the server ground truth when fully configured', async () => {
  const res = await fetch(`${server.base}/api/config`);
  const body = await res.json();
  assert.equal(body.oidcEnabled, true);
  assert.equal(body.oidcSsoOnly, false);
});

test('the happy path: start → authorize URL → callback → session (SSO-01)', async () => {
  /* 1. start: 302 to the authorize URL carrying the full D-01 shape. */
  const start = await nav(server.base, '/api/auth/oidc/start');
  assert.equal(start.status, 302);
  const location = start.location;
  assert.ok(location.startsWith(`${idp.base}/oauth2/v2.0/authorize`), 'authorize URL points at the mock IdP');
  const q = queryOf(location);
  assert.equal(q.get('client_id'), 'cid');
  assert.equal(q.get('response_type'), 'code');
  /* NV8: the stored flow.redirectUri derives from APP_URL (mandatory under OIDC
     since the NV8 boot gate), never from the request host. */
  assert.equal(q.get('redirect_uri'), 'https://app.test/api/auth/oidc/callback');
  assert.equal(q.get('response_mode'), 'query');
  assert.equal(q.get('scope'), 'openid profile email');
  assert.equal(q.get('code_challenge_method'), 'S256');
  assert.equal(q.get('prompt'), 'select_account');
  assert.ok(q.get('code_challenge'));
  assert.ok(q.get('state'));
  assert.ok(q.get('nonce'));
  const flowCookie = flowCookieOf(start.cookies);
  assert.ok(flowCookie, 'start set the transient flow cookie');
  /* Raw state/nonce/verifier never ride a cookie — only the opaque key. */
  assert.ok(!flowCookie.includes(q.get('state')), 'flow cookie carries no raw state');

  /* 2. the mock IdP binds the authorize-time nonce (as Entra does at the
     authorize step) and mints a valid id_token for the configured identity. */
  idp.tokenConfig = { code: 'auth-code-1', claims: { nonce: q.get('nonce'), email_verified: true } };

  /* 3. callback: state matches, code exchanges, id_token verifies. */
  const callback = await nav(server.base, `/api/auth/oidc/callback?code=auth-code-1&state=${encodeURIComponent(q.get('state'))}`, flowCookie);
  if (callback.location !== '/') console.log('SERVER OUT:', server.output());
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'the callback redirects into the SPA root');
  const sessionCookie = sessionCookieOf(callback.cookies);
  assert.ok(sessionCookie, 'the callback minted a session cookie');

  /* 4. the database holds the ordinary session + identity + JIT bare account. */
  withDb(server.dbPath, db => {
    const user = db.prepare('select * from users where email = ?').get(email);
    assert.ok(user, 'the JIT bare account exists');
    const session = db.prepare('select * from sessions where user_id = ?').all(user.id);
    assert.equal(session.length, 1, 'exactly one sessions row — the ordinary login recipe');
    const identity = db.prepare('select * from oidc_identities where user_id = ?').all(user.id);
    assert.equal(identity.length, 1);
    assert.equal(identity[0].issuer, idp.issuer);
    assert.equal(identity[0].subject, 'sub-1');
    assert.ok(identity[0].last_login_at, 'last_login_at stamped on first login');
    const membership = db.prepare('select count(*) as n from memberships where user_id = ?').get(user.id).n;
    assert.equal(membership, 0, 'bare JIT account: no workspace membership (D-05)');
    const log = db.prepare('select * from security_log where user_id = ? and verb = ?').all(user.id, 'sso_login');
    assert.equal(log.length, 1, 'the sso_login security verb was recorded');
  });

  /* 5. replay: the same callback again finds the consumed flow entry gone —
     no second session (state delete-on-use, Pitfall 4). */
  const replay = await nav(server.base, `/api/auth/oidc/callback?code=auth-code-1&state=${encodeURIComponent(q.get('state'))}`, flowCookie);
  assert.equal(replay.status, 302);
  assert.equal(replay.location, '/login?sso=error', 'replay fails closed to the generic error marker');
  assert.equal(sessionCookieOf(replay.cookies), null, 'the replay mints no session');
  withDb(server.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get(email);
    assert.equal(db.prepare('select count(*) as n from sessions where user_id = ?').get(user.id).n, 1);
  });
});

/* SSO-03 helpers: a full start → callback flow against the shared mock IdP,
   plus direct users-row creation for the "existing account" side of the
   link policy. */
/* The matrix gives EACH row a fresh server instance: a fresh throttle map
   (the start route allows 10 attempts per IP per 15 min — 13 rows would trip
   it on a shared instance) and a fresh database, so sessions-count assertions
   are isolated. */
let matrixServer = null;
async function freshMatrixServer() {
  if (matrixServer) await matrixServer.stop();
  matrixServer = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer, APP_URL: 'https://app.test' },
  });
  return matrixServer;
}

async function runFlow({ srv, claims = {}, alg, kid, signKey, demandVerifier, code = 'auth-code-1', callbackPath = null, assertionKnobs = null } = {}) {
  const target = srv || server;
  const start = await nav(target.base, '/api/auth/oidc/start');
  assert.equal(start.status, 302);
  const q = queryOf(start.location);
  const flowCookie = flowCookieOf(start.cookies);
  idp.tokenConfig = {
    code,
    claims: { nonce: q.get('nonce'), ...claims },
    ...(alg && { alg }),
    ...(kid && { kid }),
    ...(signKey && { signKey }),
    ...(demandVerifier && { demandVerifier }),
    /* Phase 131 (D-131-28): expectation knobs for private_key_jwt cert
       mode — expectations ONLY, never signer material. */
    ...(assertionKnobs && assertionKnobs),
  };
  const path = callbackPath || `/api/auth/oidc/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(q.get('state'))}`;
  const callback = await nav(target.base, path, flowCookie);
  return { start, callback, flowCookie, q };
}

function createExistingUser(db, email) {
  db.prepare('insert into users (id, email, name, password_hash, created_at) values (?,?,?,?,?)').run(
    `u_${email.replace(/[^a-z0-9]/gi, '_')}`,
    email,
    'Existing User',
    'not-a-real-scrypt-hash',
    Date.now(),
  );
}

/* SSO-03 (Phase 30 plan 02, tightened by gap closure 30-06 / G-30-1): strict
   verified-email linking. "Verified email" is the literal `email_verified: true`
   claim from the IdP — pinned-tenant member vouching (flagged assumption A2)
   is SUPERSEDED and no longer substitutes for it. A token links to the
   existing users row only when it is pinned-tenant, non-guest AND carries
   `email_verified: true`; without a verified email it never links, never
   JIT-provisions, never reconciles an invitation — all fail closed. */

test('a pinned-tenant member token links to the existing account by email (SSO-03)', async () => {
  const linkEmail = 'link.me@example.com';
  withDb(server.dbPath, db => createExistingUser(db, linkEmail));

  const { callback } = await runFlow({ claims: { sub: 'sub-link', email: '  LINK.ME@example.com ', email_verified: true } });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'the member token signed into the linked account');
  assert.ok(sessionCookieOf(callback.cookies), 'a session was minted');

  withDb(server.dbPath, db => {
    const linked = db.prepare('select id from users where email = ?').get(linkEmail);
    const identity = db.prepare('select * from oidc_identities where subject = ?').get('sub-link');
    assert.ok(identity, 'an oidc_identities row exists for the identity');
    assert.equal(identity.user_id, linked.id, 'the identity links to the EXISTING account, not a new one');
    assert.equal(db.prepare('select count(*) as n from oidc_identities where subject = ?').get('sub-link').n, 1);
  });
});

/* G-30-1 strict policy negatives: a token shape WITHOUT a verified email
   NEVER links — no session, no identity row, no users row change. Each row
   gets a fresh server instance (fresh throttle map + fresh database), same
   isolation as the SSO-08 matrix. */
for (const [label, verifiedClaim] of [
  ['email_verified: false', false],
  ['email_verified absent', undefined],
]) {
  test(`a token WITHOUT a verified email never links: ${label} (FLOW-03/G-30-1)`, async () => {
    const srv = await freshMatrixServer();
    const unverifiedEmail = `unverified.${Math.random().toString(36).slice(2, 8)}@example.com`;
    withDb(srv.dbPath, db => createExistingUser(db, unverifiedEmail));
    const claims = { sub: `sub-unverified-${verifiedClaim === false ? 'false' : 'absent'}`, email: unverifiedEmail };
    if (verifiedClaim === false) claims.email_verified = false;
    const usersBefore = withDb(srv.dbPath, db => db.prepare('select count(*) as n from users').get().n);

    const { callback } = await runFlow({ srv, code: `unv-code-${verifiedClaim === false ? 'false' : 'absent'}`, claims });
    assert.equal(callback.status, 302);
    assert.equal(callback.location, '/login?sso=error', 'unverified email fails closed to the generic error marker');
    assert.equal(sessionCookieOf(callback.cookies), null, 'no session minted');
    withDb(srv.dbPath, db => {
      assert.equal(db.prepare('select count(*) as n from oidc_identities where subject = ?').get(claims.sub).n, 0, 'no identity row');
      assert.ok(db.prepare('select id from users where email = ?').get(unverifiedEmail), 'the existing account is untouched');
      assert.equal(db.prepare('select count(*) as n from users').get().n, usersBefore, 'no users row was created');
      const victim = db.prepare('select id from users where email = ?').get(unverifiedEmail);
      assert.equal(db.prepare('select count(*) as n from sessions where user_id = ?').get(victim.id).n, 0, 'no session row for the existing account');
    });
  });
}

/* Guest/foreign-tenant coverage MOVED (RESEARCH P4, D-140-4): under the
   generic policy `idp`/`acct`/`tid` are ignored and a verified email links,
   so the former three-guest-row e2e loop cannot survive. The Entra-shaped
   equivalence vectors for guestShape / isPinnedTenant / canLink now live in
   test/oidc-config.test.mjs (resolveEmailTrust block, added in plan 140-01
   Task 4 §4.8d). Coverage moved, never vanished. */

test('a token with a fresh email and NO verified email gets NO JIT account (G-30-1 fail closed)', async () => {
  const srv = await freshMatrixServer();
  const freshGuest = 'fresh.guest.unverified@example.com';
  const usersBefore = withDb(srv.dbPath, db => db.prepare('select count(*) as n from users').get().n);
  const { callback } = await runFlow({ srv, code: 'guest-unv-code', claims: { sub: 'sub-guest-fresh-unv', email: freshGuest, idp: 'live.com' } });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/login?sso=error', 'unverified guest email fails closed — not even a separate bare account');
  assert.equal(sessionCookieOf(callback.cookies), null, 'no session minted');
  withDb(srv.dbPath, db => {
    assert.equal(db.prepare('select id from users where email = ?').get(freshGuest), undefined, 'NO JIT account was created');
    assert.equal(db.prepare('select count(*) as n from users').get().n, usersBefore, 'no users row was written');
    assert.equal(db.prepare('select count(*) as n from oidc_identities where subject = ?').get('sub-guest-fresh-unv').n, 0, 'no identity row');
  });
});

test('a token with a fresh email and a verified email still provisions a SEPARATE account, never a link (SSO-03/G-30-1)', async () => {
  const freshGuest = 'fresh.guest@example.com';
  const { callback } = await runFlow({ claims: { sub: 'sub-guest-fresh', email: freshGuest, idp: 'live.com', email_verified: true } });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'a fresh guest identity still gets its own bare account');
  withDb(server.dbPath, db => {
    const created = db.prepare('select id from users where email = ?').get(freshGuest);
    assert.ok(created, 'the separate JIT account exists');
    assert.equal(db.prepare('select count(*) as n from memberships where user_id = ?').get(created.id).n, 0, 'separate bare account: no membership');
  });
});

test('a token with a missing/empty email claim never links nor provisions (SSO-03)', async () => {
  const { callback } = await runFlow({ claims: { sub: 'sub-noemail', email: '' } });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/login?sso=error', 'no email → fail closed');
  withDb(server.dbPath, db => {
    assert.equal(db.prepare('select count(*) as n from oidc_identities where subject = ?').get('sub-noemail').n, 0);
  });
});

test('repeated SSO logins with the same (issuer, subject) resolve to the same user row (SSO-03 idempotency)', async () => {
  const before = withDb(server.dbPath, db => {
    const identity = db.prepare('select * from oidc_identities where subject = ?').get('sub-1');
    return { identity, userId: identity?.user_id ?? null };
  });
  assert.ok(before.identity, 'precondition: the happy path created the sub-1 identity');

  const { callback } = await runFlow({ code: 'auth-code-2', claims: { email_verified: true } });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/');
  withDb(server.dbPath, db => {
    const identities = db.prepare('select * from oidc_identities where subject = ?').all('sub-1');
    assert.equal(identities.length, 1, 'still exactly ONE identity row for (issuer, sub-1)');
    assert.equal(identities[0].user_id, before.userId, 'same user row as the first login');
  });
});

/* SSO-04 / Pitfall 5: the JIT account's password_hash is a fresh RANDOM
   scrypt hash per account (never a shared constant) — a password sign-in
   against any JIT account must fail closed. */

test('a password sign-in against a JIT account fails closed (SSO-04)', async () => {
  const res = await fetch(`${server.base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'sso.user@example.com', password: 'any-guessable-password' }),
  });
  assert.equal(res.status, 401, 'no password works against the JIT account');
});

test('two JIT accounts carry DIFFERENT random password hashes (never a shared constant)', async () => {
  await runFlow({ claims: { sub: 'sub-jit-a', email: 'jit.a@example.com', email_verified: true } });
  await runFlow({ claims: { sub: 'sub-jit-b', email: 'jit.b@example.com', email_verified: true } });
  withDb(server.dbPath, db => {
    const a = db.prepare('select password_hash from users where email = ?').get('jit.a@example.com');
    const b = db.prepare('select password_hash from users where email = ?').get('jit.b@example.com');
    assert.ok(a?.password_hash && b?.password_hash, 'both JIT accounts have a password_hash (NOT NULL honored)');
    assert.notEqual(a.password_hash, b.password_hash, 'hashes are per-account random, not a shared constant');
    assert.notEqual(a.password_hash, 'x', 'not a placeholder');
  });
});

/* SSO-08: the fail-closed validation matrix (Pitfall 2). Every row drives a
   full start → callback flow and must NOT mint a session: generic error
   redirect, no session cookie, zero new sessions rows. No order-dependent
   acceptance — each malformed vector is rejected by the fixed verification
   chain (shape → alg → kid → signature → iss → aud → exp → nonce), and
   verification runs fully on every callback (Pitfall 5b). */
const sessionsTotal = (srv = server) => withDb(srv.dbPath, db => db.prepare('select count(*) as n from sessions').get().n);

const MATRIX_ROWS = [
  ['alg none (unsigned JWT)', { alg: 'none' }],
  ['HS256 symmetric signature', { alg: 'HS256' }],
  ['valid header but kid absent from JWKS', { kid: 'no-such-kid' }],
  ['payload signed by a key the JWKS never published', { signKey: 'foreign', claims: { sub: 'sub-mx-foreign' } }],
  ['wrong iss (foreign tenant issuer)', { claims: { iss: 'https://login.microsoftonline.com/other-tenant/v2.0', sub: 'sub-mx-iss' } }],
  ['wrong aud', { claims: { aud: 'other-audience', sub: 'sub-mx-aud' } }],
  ['exp in the past', { claims: { exp: Math.floor(Date.now() / 1000) - 100, sub: 'sub-mx-exp' } }],
  ['nonce mismatched', { claims: { nonce: 'wrong-nonce', sub: 'sub-mx-nonce' } }],
  ['sub claim missing/empty', { claims: { sub: '' } }],
  ['email claim missing on a linking attempt', { claims: { email: '', sub: 'sub-mx-email' } }],
];

let matrixIndex = 0;
for (const [label, row] of MATRIX_ROWS) {
  matrixIndex += 1;
  test(`SSO-08 matrix: ${label} → no session`, async () => {
    const srv = await freshMatrixServer();
    const before = sessionsTotal(srv);
    const { callback } = await runFlow({ srv, code: `mx-code-${matrixIndex}`, ...row });
    assert.equal(callback.status, 302);
    assert.equal(callback.location, '/login?sso=error', 'generic error redirect — no cause leakage in the target');
    assert.equal(sessionCookieOf(callback.cookies), null, 'no session cookie minted');
    assert.equal(sessionsTotal(srv), before, 'zero new sessions rows');
  });
}

test('SSO-08 matrix: state mismatched → no session', async () => {
  const srv = await freshMatrixServer();
  const before = sessionsTotal(srv);
  const { callback } = await runFlow({ srv, code: 'mx-code-state', callbackPath: '/api/auth/oidc/callback?code=mx-code-state&state=tampered-state' });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/login?sso=error');
  assert.equal(sessionCookieOf(callback.cookies), null);
  assert.equal(sessionsTotal(srv), before);
});

test('SSO-08 matrix: state replayed (same callback URL twice) → no second session', async () => {
  const srv = await freshMatrixServer();
  const before = sessionsTotal(srv);
  const {
    callback: first,
    q,
    flowCookie,
  } = await runFlow({ srv, code: 'mx-code-replay', claims: { sub: 'sub-mx-replay', email: 'replay.user@example.com', email_verified: true } });
  assert.equal(first.location, '/', 'the first callback legitimately signs in');
  const afterFirst = sessionsTotal(srv);
  assert.equal(afterFirst, before + 1, 'exactly one session from the first callback');

  const replayPath = `/api/auth/oidc/callback?code=mx-code-replay&state=${encodeURIComponent(q.get('state'))}`;
  const second = await nav(srv.base, replayPath, flowCookie);
  assert.equal(second.status, 302);
  assert.equal(second.location, '/login?sso=error', 'the replayed callback fails closed (delete-on-use flow state)');
  assert.equal(sessionCookieOf(second.cookies), null, 'the replay mints no session cookie');
  assert.equal(sessionsTotal(srv), afterFirst, 'no second sessions row for the replayed state');
});

test('SSO-08 matrix: wrong PKCE verifier at token exchange → no session', async () => {
  const srv = await freshMatrixServer();
  const before = sessionsTotal(srv);
  const { callback } = await runFlow({ srv, code: 'mx-code-pkce', demandVerifier: 'A'.repeat(64) });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/login?sso=error', 'the rejected exchange lands on the generic error redirect');
  assert.equal(sessionCookieOf(callback.cookies), null);
  assert.equal(sessionsTotal(srv), before);
});

test('the matrix carries every required fail-closed row (no skips/todos)', () => {
  assert.equal(MATRIX_ROWS.length + 3, 13, '10 claim/token rows + state mismatch + replay + wrong verifier = 13');
});

/* ---------------- Phase 131 (D-131-18): the cert-mode rows ----------------
   Cert-mode self-hosters authenticate the token POST with a per-exchange
   PS256 client assertion (private_key_jwt). These rows sit ADJACENT to the
   pkce/secret gating rows above and are Phase 131's addition to the matrix.
   The server boots with the COMMITTED fixtures (test/fixtures/oidc-client-*),
   the mock IdP verifies the assertion with the SAME fixture public key (one
   source of truth, D-131-28), and the JWKS/id_token path is the untouched
   mode-agnostic one (D-131-34). */

const FIXTURE_CERT = fs.readFileSync(new URL('./fixtures/oidc-client-test.crt', import.meta.url), 'utf8');
const FIXTURE_KEY = fs.readFileSync(new URL('./fixtures/oidc-client-test.key', import.meta.url), 'utf8');
/* Call-time factory (RESEARCH P8): the mock base is null at module-load, so
   assertionAud must be read after before() runs. Same four expectation fields
   as before; aud is the mock's discovery token endpoint. */
function assertionKnobs() {
  return {
    secret: null, // cert mode: the assertion IS the client auth — no client_secret on the wire
    assertionPublicKey: crypto.createPublicKey(FIXTURE_KEY),
    assertionAud: `${idp.base}/token`,
    assertionIss: 'cid',
  };
}

async function freshCertServer() {
  return startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_CERT: FIXTURE_CERT,
      OIDC_CLIENT_KEY: FIXTURE_KEY,
      OIDC_ISSUER_URL: idp.issuer,
    },
  });
}

test('Phase 131 cert row: cert-mode SSO login completes end-to-end (start → authorize → callback → cert token POST with verified assertion → session)', async () => {
  const srv = await freshCertServer();
  try {
    const before = sessionsTotal(srv);
    const { callback, q } = await runFlow({
      srv,
      code: 'cert-code-1',
      claims: { sub: 'sub-cert-1', email: 'cert.user@example.com', email_verified: true },
      assertionKnobs: assertionKnobs(),
    });
    assert.equal(callback.status, 302);
    if (callback.location !== '/') console.log('SERVER OUT:', srv.output());
    assert.equal(callback.location, '/', 'the cert-mode callback signs in like any other mode');
    assert.ok(sessionCookieOf(callback.cookies), 'a session was minted');
    assert.equal(sessionsTotal(srv), before + 1, 'exactly one new sessions row');

    /* The token POST the server actually sent carried the assertion — and
       the mock IdP accepted it only because signature/aud/iss/exp/jti all
       verified (any failure would have 400ed above). Assert the wire shape:
       assertion params appended last, NO client_secret, PS256 header. */
    const body = idp.tokenBodies[idp.tokenBodies.length - 1];
    const keys = [...new URLSearchParams(body).keys()];
    assert.deepEqual(keys.slice(-2), ['client_assertion_type', 'client_assertion'], 'the assertion params ride last on the wire (D-131-14)');
    assert.ok(!body.includes('client_secret'), 'cert mode never sends client_secret (Pitfall 1)');
    const assertion = new URLSearchParams(body).get('client_assertion');
    const header = JSON.parse(Buffer.from(assertion.split('.')[0], 'base64url').toString('utf8'));
    assert.equal(header.alg, 'PS256');
    assert.equal(header.typ, 'JWT');
    assert.ok(header['x5t#S256'], 'the x5t#S256 header rides the wire assertion');
    const jwtClaims = JSON.parse(Buffer.from(assertion.split('.')[1], 'base64url').toString('utf8'));
    assert.equal(jwtClaims.aud, `${idp.base}/token`, 'aud is the mock discovery token endpoint');
    assert.equal(jwtClaims.iss, 'cid');
    assert.equal(jwtClaims.exp - jwtClaims.iat, 600, 'exp = now + 600 (D-131-10)');

    withDb(srv.dbPath, db => {
      const identity = db.prepare('select * from oidc_identities where subject = ?').get('sub-cert-1');
      assert.ok(identity, 'the id_token verified through the UNCHANGED JWKS path and linked (D-131-34)');
    });
    void q;
  } finally {
    await srv.stop();
  }
});

test('Phase 131 cert row: a replayed assertion body is 400ed by the seen-jti Set; a second NORMAL cert login in the same run succeeds (fresh jti/exp per exchange, D-131-16/29)', async () => {
  const srv = await freshCertServer();
  try {
    /* First exchange: legitimate, assertion accepted, jti recorded. */
    const first = await runFlow({
      srv,
      code: 'cert-code-replay-1',
      claims: { sub: 'sub-cert-replay', email: 'cert.replay@example.com', email_verified: true },
      assertionKnobs: assertionKnobs(),
    });
    assert.equal(first.callback.location, '/', 'the first cert login signs in');
    const capturedBody = idp.tokenBodies[idp.tokenBodies.length - 1];
    const capturedAssertion = new URLSearchParams(capturedBody).get('client_assertion');

    /* Replaying the SAME captured assertion body as a second exchange → the
       mock IdP 400s on the seen jti (D-131-29). Re-posting the captured raw
       body is the faithful replay: a cached/static assertion in the dispatch
       path would look exactly like this on the wire. */
    const replay = await fetch(`${idp.base}/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: capturedBody,
    });
    assert.equal(replay.status, 400, 'the replayed assertion is rejected (seen jti)');

    /* A second NORMAL cert-mode login in the same run succeeds — the server
       built a FRESH assertion (new jti, new exp), proving per-exchange
       freshness and no assertion caching (D-131-16). */
    const second = await runFlow({
      srv,
      code: 'cert-code-replay-2',
      claims: { sub: 'sub-cert-replay', email: 'cert.replay@example.com', email_verified: true },
      assertionKnobs: assertionKnobs(),
    });
    assert.equal(second.callback.location, '/', 'a second normal cert login signs in (fresh jti accepted)');
    const secondBody = idp.tokenBodies[idp.tokenBodies.length - 1];
    const secondAssertion = new URLSearchParams(secondBody).get('client_assertion');
    assert.notEqual(secondAssertion, capturedAssertion, 'the second exchange carried a DIFFERENT assertion — built fresh, never cached');
  } finally {
    await srv.stop();
  }
});

test('Phase 131 cert row: an assertion the IdP rejects lands on the EXISTING generic error marker — no new error surface (D-131-17)', async () => {
  const srv = await freshCertServer();
  try {
    const before = sessionsTotal(srv);
    /* Wrong expectation knob → the IdP's verification fails closed → 400 →
       the server's exchange throws → the callback's existing catch
       redirects to the ONE generic sso error marker. */
    const { callback } = await runFlow({
      srv,
      code: 'cert-code-reject',
      claims: { sub: 'sub-cert-reject', email: 'cert.reject@example.com', email_verified: true },
      assertionKnobs: { ...assertionKnobs(), assertionAud: 'https://other.example/token' },
    });
    assert.equal(callback.status, 302);
    assert.equal(callback.location, '/login?sso=error', 'assertion rejection redirects to the EXISTING generic marker');
    assert.equal(sessionCookieOf(callback.cookies), null, 'no session minted');
    assert.equal(sessionsTotal(srv), before, 'zero new sessions rows');
  } finally {
    await srv.stop();
  }
});

/* ---------------- SSO-05 (Phase 30 plan 03): SSO × 2FA ---------------- */

import { totpAt } from '../totp.js';

const challengeCookieOf = cookies => cookies.find(c => c.startsWith('projects_tfa_challenge='))?.split(';')[0] || null;
const liveCode = secret => totpAt(secret, Date.now() / 1000 + 30);

/* Enroll + enable 2FA for a password account through the real API (the same
   recipe test/tfa-login.test.mjs uses), so the SSO callback meets a genuinely
   TOTP-enrolled user. */
async function enrollTfa(srv, email, password) {
  const s = await signup(srv.base, { name: 'Two Fa', email, password });
  assert.equal(s.status, 201, `signup of ${email} succeeded`);
  const { secret } = (await s.client.post('/api/auth/tfa/enroll', { currentPassword: password })).data;
  const enabled = await s.client.post('/api/auth/tfa/enable', { code: totpAt(secret, Date.now() / 1000) });
  assert.equal(enabled.status, 200, `2FA enabled for ${email}`);
  return secret;
}

let tfaServer;
let inviteServer;
after(async () => {
  await tfaServer?.stop();
  await inviteServer?.stop();
});

test('SSO-05: a TOTP-enrolled account authenticating via SSO gets the challenge, NEVER a session', async () => {
  tfaServer = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      MASTER_KEY: 'projects-oidc-tfa-suite',
    },
  });
  const EMAIL = '2fa.sso@example.com';
  const secret = await enrollTfa(tfaServer, EMAIL, 'correct-horse-9');
  const id = withDb(tfaServer.dbPath, db => db.prepare('select id from users where email = ?').get(EMAIL).id);
  /* The signup API auto-mints a session — capture the baseline so the SSO
     callback's own session delta is what gets asserted. */
  const sessionsBeforeSso = withDb(tfaServer.dbPath, db => db.prepare('select count(*) as n from sessions where user_id = ?').get(id).n);

  const flow = await runFlow({ srv: tfaServer, code: 'tfa-code-1', claims: { sub: 'sub-2fa', email: EMAIL, email_verified: true } });
  const callback = flow.callback;
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/#tfa', 'the callback 302s to the pending-2FA SPA state (Pitfall 9 hash fragment)');
  const challengeCookie = challengeCookieOf(callback.cookies);
  assert.ok(challengeCookie, 'the challenge cookie was set');
  assert.equal(sessionCookieOf(callback.cookies), null, 'NO session cookie — SSO never bypasses 2FA');

  withDb(tfaServer.dbPath, db => {
    assert.equal(
      db.prepare('select count(*) as n from sessions where user_id = ?').get(id).n,
      sessionsBeforeSso,
      'zero NEW sessions rows before TOTP verification',
    );
    const rows = db.prepare('select * from login_challenges where user_id = ?').all(id);
    assert.equal(rows.length, 1, 'exactly one login_challenges row for the user');
    const ttl = rows[0].expires_at - Date.now();
    assert.ok(ttl > 4 * 60 * 1000 && ttl <= 5 * 60 * 1000, `the challenge carries the D-66 5-minute TTL (got ${Math.round(ttl / 1000)}s)`);
  });

  /* /api/auth/tfa/login needs ZERO changes — the challenge is user-scoped. */
  const verify = await fetch(`${tfaServer.base}/api/auth/tfa/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: challengeCookie },
    body: JSON.stringify({ code: liveCode(secret) }),
  });
  assert.equal(verify.status, 200, 'a valid TOTP code completes the SSO-initiated pending-2FA login');
  const verifyCookies = verify.headers.getSetCookie?.() || [];
  assert.ok(sessionCookieOf(verifyCookies), 'the session cookie was minted by the UNCHANGED route');
  assert.ok(
    verifyCookies.some(c => c.startsWith('projects_tfa_challenge=') && c.includes('Max-Age=0')),
    'the challenge cookie was cleared',
  );
  withDb(tfaServer.dbPath, db => {
    assert.equal(db.prepare('select count(*) as n from sessions where user_id = ?').get(id).n, sessionsBeforeSso + 1, 'exactly one NEW session after TOTP');
    assert.equal(db.prepare('select count(*) as n from login_challenges where user_id = ?').get(id).n, 0, 'the challenge row was consumed');
  });

  /* SSO sessions are ordinary sessions rows: the existing revocation path
     teardown applies identically (SSO-05). */
  const tokenHash = withDb(
    tfaServer.dbPath,
    db => db.prepare('select token_hash from sessions where user_id = ? order by created_at desc limit 1').get(id).token_hash,
  );
  const revoke = await fetch(`${tfaServer.base}/api/auth/sessions/${tokenHash.slice(0, 12)}`, {
    method: 'DELETE',
    headers: { cookie: sessionCookieOf(verifyCookies) },
  });
  assert.equal(revoke.status, 204, 'the existing revoke route accepted the SSO session');
  const afterRevoke = await fetch(`${tfaServer.base}/api/auth/sessions`, {
    headers: { cookie: sessionCookieOf(verifyCookies) },
  });
  assert.equal(afterRevoke.status, 401, 'a subsequent authenticated request 401s after revocation');

  /* Idempotency: replaying the consumed callback URL cannot mint a second
     challenge or a second session (T-30-10). */
  const replay = await nav(tfaServer.base, `/api/auth/oidc/callback?code=tfa-code-1&state=${encodeURIComponent(flow.q.get('state'))}`, flow.flowCookie);
  assert.equal(replay.status, 302);
  assert.equal(replay.location, '/login?sso=error', 'the replayed callback fails closed (delete-on-use flow state)');
  assert.equal(challengeCookieOf(replay.cookies), null, 'the replay mints no second challenge cookie');
  withDb(tfaServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get(EMAIL);
    assert.equal(db.prepare('select count(*) as n from login_challenges where user_id = ?').get(user.id).n, 0, 'no second challenge row');
    assert.equal(
      db.prepare('select count(*) as n from sessions where user_id = ?').get(user.id).n,
      sessionsBeforeSso,
      'no second session (the revoked SSO session was not resurrected)',
    );
  });
});

test('SSO-05: parallel logins for the same user produce per-attempt challenge rows (never shared/overwritten)', async () => {
  const EMAIL2 = '2fa.sso.two@example.com';
  await enrollTfa(tfaServer, EMAIL2, 'correct-horse-9');
  const first = await runFlow({ srv: tfaServer, code: 'tfa-code-2', claims: { sub: 'sub-2fa-two', email: EMAIL2, email_verified: true } });
  const second = await runFlow({ srv: tfaServer, code: 'tfa-code-3', claims: { sub: 'sub-2fa-two', email: EMAIL2, email_verified: true } });
  assert.equal(first.callback.location, '/#tfa');
  assert.equal(second.callback.location, '/#tfa');
  const c1 = challengeCookieOf(first.callback.cookies);
  const c2 = challengeCookieOf(second.callback.cookies);
  assert.ok(c1 && c2, 'both attempts set a challenge cookie');
  assert.notEqual(c1, c2, 'each login attempt carries its OWN challenge token');
  withDb(tfaServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get(EMAIL2);
    const rows = db.prepare('select challenge_token_hash from login_challenges where user_id = ?').all(user.id);
    assert.equal(rows.length, 2, 'two distinct challenge rows — per-attempt, never overwritten');
    assert.notEqual(rows[0].challenge_token_hash, rows[1].challenge_token_hash);
  });
});

/* Source assertion (plan acceptance): the callback's two_fa_enabled branch
   reuses the D-68 recipe verbatim — same login_challenges insert column list
   and the same setChallengeCookie call as the login route. */
test('SSO-05 source pin: the callback challenge branch carries the verbatim D-68 recipe', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const callbackStart = src.indexOf("pathname === '/api/auth/oidc/callback'");
  const loginStart = src.indexOf("pathname === '/api/auth/login'");
  const callbackBlock = src.slice(callbackStart, loginStart);
  const loginBlock = src.slice(loginStart);
  const INSERT = 'insert into login_challenges (challenge_token_hash, user_id, expires_at, attempts) values (?,?,?,0)';
  assert.ok(callbackBlock.includes(INSERT), 'the callback uses the SAME login_challenges insert column list as the login route');
  assert.ok(callbackBlock.includes('setChallengeCookie(req, res, challengeToken)'), 'the callback sets the SAME challenge cookie via setChallengeCookie');
  assert.ok(callbackBlock.includes('CHALLENGE_TTL_MS'), 'the callback uses the SAME CHALLENGE_TTL_MS');
  assert.ok(loginBlock.includes(INSERT) && loginBlock.includes('setChallengeCookie(req, res, challengeToken)'), 'the login-route recipe itself is untouched');
});

/* ---------------- SSO-07 (Phase 30 plan 03): invite reconciliation ---------------- */

const sha256hex = s => crypto.createHash('sha256').update(s).digest('hex');

function seedInvite(db, email, role, { expired = false, teams = null, scope = null } = {}) {
  const ws = db.prepare('select id from workspaces order by rowid limit 1').get();
  const owner = db.prepare('select id from users where email = ?').get('owner@test.local');
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('insert into invites (token_hash, email, role, teams, scope, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,?,?,?,?,?)').run(
    sha256hex(token),
    email,
    role,
    teams,
    scope,
    ws.id,
    owner.id,
    Date.now(),
    expired ? Date.now() - 1000 : Date.now() + 86400000,
  );
  return token;
}

test('SSO-07/D-06: a first-login SSO user with exactly one pending invite gets it auto-accepted', async () => {
  inviteServer = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer, APP_URL: 'https://app.test' },
  });
  withDb(inviteServer.dbPath, db => seedInvite(db, 'invite.one@example.com', 'viewer', { teams: '["t-1"]', scope: '{"projects":["p-1"]}' }));

  const { callback } = await runFlow({
    srv: inviteServer,
    code: 'inv-code-1',
    claims: { sub: 'sub-inv-one', email: 'INVITE.ONE@example.com', email_verified: true },
  });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'the auto-accepted user lands in the app');
  assert.ok(sessionCookieOf(callback.cookies), 'a session was minted');

  withDb(inviteServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get('invite.one@example.com');
    assert.ok(user, 'the JIT account exists');
    const memberships = db.prepare('select * from memberships where user_id = ?').all(user.id);
    assert.equal(memberships.length, 1, 'exactly one membership row');
    assert.equal(memberships[0].role, 'viewer', 'the membership carries the INVITE role via the acceptance recipe');
    assert.equal(memberships[0].scope, null, 'the membership scope is NULL — the invite-carried scope is retired (D-49-5), addMembership writes NULL');
    const teams = db.prepare('select * from team_members where user_id = ?').all(user.id);
    assert.equal(teams.length, 1, 'the invite-carried team landed as an authority row');
    const invites = db.prepare('select * from invites where lower(email) = ?').all('invite.one@example.com');
    assert.equal(invites.length, 1);
    assert.ok(invites[0].used_at, 'the invite was cleared (used_at stamped) — never stranded');
    assert.equal(invites[0].used_by, user.id);
    const log = db.prepare('select * from security_log where user_id = ? and verb = ?').all(user.id, 'sso_invite_accepted');
    assert.equal(log.length, 1, 'the auto-accept was security-logged');
  });
});

test('SSO-07: a first-login SSO user with MULTIPLE pending invites is surfaced, not mass-accepted', async () => {
  withDb(inviteServer.dbPath, db => {
    seedInvite(db, 'invite.multi@example.com', 'member');
    seedInvite(db, 'invite.multi@example.com', 'viewer');
  });
  const { callback } = await runFlow({
    srv: inviteServer,
    code: 'inv-code-2',
    claims: { sub: 'sub-inv-multi', email: 'invite.multi@example.com', email_verified: true },
  });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/#invitations', 'the callback redirects to the invitations landing');
  withDb(inviteServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get('invite.multi@example.com');
    assert.equal(db.prepare('select count(*) as n from memberships where user_id = ?').get(user.id).n, 0, 'no silent mass-accept: no membership row');
    assert.equal(
      db.prepare('select count(*) as n from invites where email = ? and used_at is null').get('invite.multi@example.com').n,
      2,
      'BOTH invites remain pending — never stranded',
    );
  });
});

test('SSO-07: expired invites are ignored — not accepted, not blocking', async () => {
  withDb(inviteServer.dbPath, db => seedInvite(db, 'invite.expired@example.com', 'admin', { expired: true }));
  const { callback } = await runFlow({
    srv: inviteServer,
    code: 'inv-code-3',
    claims: { sub: 'sub-inv-exp', email: 'invite.expired@example.com', email_verified: true },
  });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'the expired invite neither blocks nor elevates');
  withDb(inviteServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get('invite.expired@example.com');
    assert.equal(db.prepare('select count(*) as n from memberships where user_id = ?').get(user.id).n, 0, 'no membership from an expired invite');
    assert.equal(
      db.prepare('select used_at from invites where email = ?').get('invite.expired@example.com').used_at,
      null,
      'the expired invite stays untouched',
    );
  });
});

test('SSO-07: a repeat SSO login after acceptance creates no duplicate membership', async () => {
  const { callback } = await runFlow({
    srv: inviteServer,
    code: 'inv-code-4',
    claims: { sub: 'sub-inv-one', email: 'invite.one@example.com', email_verified: true },
  });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/', 'the repeat login signs in normally');
  withDb(inviteServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get('invite.one@example.com');
    assert.equal(db.prepare('select count(*) as n from memberships where user_id = ?').get(user.id).n, 1, 'still exactly ONE membership row');
    assert.equal(db.prepare('select count(*) as n from oidc_identities where subject = ?').get('sub-inv-one').n, 1, 'still exactly one identity row');
  });
});

/* HARD-03 (D-03/D-04/D-05): the SSO twin fails closed — an invite whose
   workspace row is gone is CONSUMED, never silently skipped, never joined
   across tenants. */
test('SSO-07/HARD-03: an invite whose workspace was deleted is consumed with no membership, no address-wide clearing, and the generic error landing', async () => {
  const token = crypto.randomBytes(32).toString('base64url');
  /* FKs off: the dead-workspace invite must dangle, not cascade away. */
  const seed = new DatabaseSync(inviteServer.dbPath, { enableForeignKeyConstraints: false });
  try {
    const owner = seed.prepare('select id from users where email = ?').get('owner@test.local');
    seed
      .prepare('insert into invites (token_hash, email, role, teams, scope, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,?,?,?,?,?)')
      .run(sha256hex(token), 'invite.gone@example.com', 'member', null, null, 'ws-deleted-hardening', owner.id, Date.now(), Date.now() + 86400000);
    /* A second pending invite for a DIFFERENT address proves the twin skipped
       the address-wide clearing write (which the happy path always fires). */
    seedInvite(seed, 'invite.untouched@example.com', 'member');
  } finally {
    seed.close();
  }
  const { callback } = await runFlow({
    srv: inviteServer,
    code: 'inv-code-gone',
    claims: { sub: 'sub-inv-gone', email: 'invite.gone@example.com', email_verified: true },
  });
  assert.equal(callback.status, 302);
  assert.equal(callback.location, '/login?sso=error', 'the dead-workspace reconcile lands on the ONE generic ssoError surface (D-04)');
  withDb(inviteServer.dbPath, db => {
    const user = db.prepare('select id from users where email = ?').get('invite.gone@example.com');
    assert.ok(user, 'the JIT account exists — the login itself proceeded');
    const invite = db.prepare('select * from invites where email = ?').get('invite.gone@example.com');
    assert.ok(invite.used_at, 'the ONE dead invite was consumed (used_at set) — no zombie link');
    assert.equal(invite.used_by, user.id);
    assert.equal(db.prepare('select count(*) as n from memberships where user_id = ?').get(user.id).n, 0, 'NO membership row — no cross-tenant join');
    const untouched = db.prepare('select * from invites where email = ?').get('invite.untouched@example.com');
    assert.equal(untouched.used_at, null, 'the address-wide clearing write was skipped — the other address stays pending');
    const log = db.prepare('select * from security_log where user_id = ? and verb = ?').all(user.id, 'sso_invite_accepted');
    assert.equal(log.length, 0, 'no sso_invite_accepted success verb — the grant never happened, the log must not lie');
  });
});

/* SSO-02 / D-02 (as reworked by D-130-1): the env-gating matrix. Each row
   boots its own server — partial config NEVER half-enables SSO, and every
   gate is the same generic 404 notFound (no-oracle: the response never
   reveals which var is missing). Rows 721/722/724/725 keep their pre-130
   outcomes (D-130-2). The former row "tenant + client id, EMPTY secret"
   flipped to pkce-mode ENABLED per D-130-1 and moved to the dedicated
   pkce test below (D-130-11 sequencing satisfied: byte-pin green since
   plan 130-01). */
const GATING_ROWS = [
  ['fully unconfigured', {}],
  ['flag on but every var missing', { OIDC_ENABLED: 'true' }],
  ['flag on, tenant only', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1' }],
  ['flag on, empty-string tenant', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: '' }],
  ['all vars present, flag OFF', { OIDC_ENABLED: 'false', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec' }],
];

for (const [label, env] of GATING_ROWS) {
  test(`gating: ${label} → honest 404s and oidcEnabled:false`, async () => {
    const gated = await startServer({ env });
    try {
      const start = await nav(gated.base, '/api/auth/oidc/start');
      assert.equal(start.status, 404);
      assert.equal(start.location, null);
      const startBody = await fetch(gated.base + '/api/auth/oidc/start').then(r => r.json());
      assert.equal(startBody.code, 'notFound', 'the start gate is the generic notFound');

      const callback = await nav(gated.base, '/api/auth/oidc/callback?code=x&state=y');
      assert.equal(callback.status, 404);
      const callbackBody = await fetch(gated.base + '/api/auth/oidc/callback?code=x&state=y').then(r => r.json());
      assert.equal(callbackBody.code, 'notFound', 'the callback gate is the same generic notFound');

      const config = await fetch(gated.base + '/api/config').then(r => r.json());
      assert.equal(config.oidcEnabled, false);
      assert.equal(config.oidcSsoOnly, false);
    } finally {
      await gated.stop();
    }
  });
}

/* D-130-1 / OIDC-01 e2e evidence: the former row 723 ("tenant + client id,
   EMPTY secret" — previously disabled) is now pkce mode ENABLED. No
   credential vars, no issuer override — the SSO gate completes and start
   redirects to the IdP with a PKCE S256 challenge. The mode line itself
   (`oidc: mode=pkce`) is emitted from oidc.js through the logInfo sink
   server.js wires in (D-130-9). */
test('gating: pkce mode (tenant + client id, NO credential vars) → SSO enabled, start redirects to the IdP (D-130-1)', async () => {
  const pkce = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', APP_URL: 'https://app.test' },
  });
  try {
    const start = await nav(pkce.base, '/api/auth/oidc/start');
    assert.equal(start.status, 302, 'the SSO gate is OPEN in pkce mode — secret-less config is the derived default');
    assert.match(start.location, /^https:\/\/login\.microsoftonline\.com\//, 'redirect targets the tenant IdP');
    assert.match(start.location, /code_challenge_method=S256/, 'PKCE S256 rides the authorize URL');

    const config = await fetch(pkce.base + '/api/config').then(r => r.json());
    assert.equal(config.oidcEnabled, true);
    assert.equal(config.oidcSsoOnly, false);
  } finally {
    await pkce.stop();
  }
});

/* Phase 142 (D-03/T-142): the /api/config payload also carries the boot-frozen
   IdP enum — null when disabled, 'entra' for the tenant selector, 'generic'
   for an issuer-bearing config. Enum string only, mirroring oidcMode (OQ1);
   never credential or issuer content. */
test('gating: /api/config carries the boot-derived oidcIdp enum (null disabled, entra tenant, generic issuer) (Phase 142/D-03)', async () => {
  const disabled = await startServer({ env: {} });
  const entra = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', APP_URL: 'https://app.test' },
  });
  const generic = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: 'https://idp.example.com', APP_URL: 'https://app.test' },
  });
  try {
    for (const [srv, expected] of [
      [disabled, null],
      [entra, 'entra'],
      [generic, 'generic'],
    ]) {
      const res = await fetch(srv.base + '/api/config');
      assert.equal(res.status, 200, 'anonymous GET /api/config answers 200');
      const body = await res.json();
      assert.ok('oidcIdp' in body, 'oidcIdp is present in the payload');
      assert.equal(body.oidcIdp, expected);
      assert.ok(body.oidcIdp === null || ['entra', 'generic'].includes(body.oidcIdp), 'oidcIdp is the enum or null');
    }
  } finally {
    await disabled.stop();
    await entra.stop();
    await generic.stop();
  }
});

/* Phase 133 (D-133-3/D-133-4): the public /api/config payload carries the
   boot-resolved oidcMode — explicit null when disabled (OQ1), the enum
   string ('pkce'|'secret'|'cert') when enabled, and NEVER credential
   content (T-133-01: no clientSecret-shaped field anywhere in the payload).
   Anonymous call: the mode is observable on the wire anyway, per D-133-4. */
test('gating: anonymous /api/config carries the boot-derived oidcMode enum (null disabled, pkce enabled) and no credential field (D-133-3/D-133-4)', async () => {
  const disabled = await startServer({ env: {} });
  const pkceSrv = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', APP_URL: 'https://app.test' },
  });
  try {
    for (const [srv, expected] of [
      [disabled, null],
      [pkceSrv, 'pkce'],
    ]) {
      const res = await fetch(srv.base + '/api/config');
      assert.equal(res.status, 200, 'anonymous GET /api/config answers 200');
      const body = await res.json();
      assert.ok('oidcMode' in body, 'oidcMode is present in the payload');
      assert.equal(body.oidcMode, expected);
      assert.ok(body.oidcMode === null || ['pkce', 'secret', 'cert'].includes(body.oidcMode), 'oidcMode is the enum or null');
      const payloadStr = JSON.stringify(body);
      for (const cred of ['clientSecret', 'clientCert', 'clientKey', 'x5tS256', 'sec', 't-1']) {
        assert.ok(!payloadStr.includes(cred), `no credential-shaped content (${cred}) in the public payload`);
      }
    }
  } finally {
    await disabled.stop();
    await pkceSrv.stop();
  }
});

/* ---------------- SSO-06 (Phase 30 plan 04): SSO-only mode — D-07/D-08 ----------------
   With OIDC_SSO_ONLY=true the password door is a bare 404 (no-oracle, never
   403-with-message), the REST of the auth family stays functional (Pitfall 6
   coherence matrix), and clearing the flag reverses everything with no data
   loss (password_hash intact — D-08). Each row below drives a real server. */

test('SSO-06 config row: oidcSsoOnly tracks the env when SSO is enabled', async () => {
  const sso = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      OIDC_SSO_ONLY: 'true',
    },
  });
  try {
    const config = await fetch(`${sso.base}/api/config`).then(r => r.json());
    assert.equal(config.oidcEnabled, true);
    assert.equal(config.oidcSsoOnly, true);
  } finally {
    await sso.stop();
  }
});

test('SSO-06/D-07: /api/auth/login under SSO-only answers a bare 404 notFound — never 403-with-message', async () => {
  const sso = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      OIDC_SSO_ONLY: 'true',
    },
  });
  try {
    const res = await fetch(`${sso.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    assert.equal(res.status, 404);
    assert.notEqual(res.status, 403, 'no 403 oracle under SSO-only');
    const body = await res.json();
    assert.equal(body.code, 'notFound', 'the exact generic notFound shape');
    // Even a cross-origin POST (Origin header present, mismatched) gets the same
    // 404 — the gate sits BEFORE the sameOrigin guard, so no 403 leaks either.
    const cors = await fetch(`${sso.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    assert.equal(cors.status, 404, 'cross-origin POST is equally a bare 404');
  } finally {
    await sso.stop();
  }
});

test('SSO-06/Pitfall-6 coherence: tfa/login, logout and me stay functional under SSO-only', async () => {
  const sso = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      OIDC_SSO_ONLY: 'true',
    },
  });
  try {
    // tfa/login: NO challenge cookie → 401 challengeExpired — the route RAN (not 404).
    const tfa = await fetch(`${sso.base}/api/auth/tfa/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: '123456' }),
    });
    assert.equal(tfa.status, 401);
    assert.equal((await tfa.json()).code, 'challengeExpired', 'the 2FA route is alive under SSO-only (SSO users need it)');

    // logout: 204 — functional.
    const logout = await fetch(`${sso.base}/api/auth/logout`, { method: 'POST' });
    assert.equal(logout.status, 204, 'logout stays functional under SSO-only');

    // me: 200 {user:null} — the probe endpoint is alive.
    const me = await fetch(`${sso.base}/api/auth/me`).then(r => r.json());
    assert.deepEqual(me, { user: null }, '/api/auth/me stays functional under SSO-only');
  } finally {
    await sso.stop();
  }
});

test('SSO-06: signup remains governed by the existing ALLOW_SIGNUP flag (no new behavior)', async () => {
  const sso = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      OIDC_SSO_ONLY: 'true',
    },
  });
  try {
    const s = await signup(sso.base, { name: 'Still Open', email: 'signup.ssoonly@example.com', password: 'password-1234' });
    assert.equal(s.status, 201, 'signup works under SSO-only while ALLOW_SIGNUP=true (default BASE_ENV)');
  } finally {
    await sso.stop();
  }
});

test('SSO-06/D-08: SSO-only is REVERSIBLE — clearing the flag reopens password sign-in, password_hash intact', async () => {
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-sso-rev-'));
  const boot = extra =>
    startServer({
      dataDir: dir,
      env: { OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer, APP_URL: 'https://app.test', ...extra },
    });
  const first = await boot({ OIDC_SSO_ONLY: 'true' });
  try {
    // A real password account exists under SSO-only (signup route unaffected).
    const acc = await signup(first.base, { name: 'Revive Me', email: 'revive.me@example.com', password: 'correct-horse-9' });
    assert.equal(acc.status, 201);
    // ...but its password sign-in is a 404.
    const locked = await fetch(`${first.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'revive.me@example.com', password: 'correct-horse-9' }),
    });
    assert.equal(locked.status, 404, 'the password door is closed under SSO-only');
    // The credential material was never touched.
    const hash = withDb(first.dbPath, db => db.prepare('select password_hash from users where email = ?').get('revive.me@example.com').password_hash);
    assert.ok(hash && hash !== '', 'password_hash retained while SSO-only is on');
  } finally {
    await first.stop();
  }
  // Reboot the SAME database WITHOUT the flag: the door reopens, no data wipe.
  const second = await boot({});
  try {
    const res = await fetch(`${second.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'revive.me@example.com', password: 'correct-horse-9' }),
    });
    assert.equal(res.status, 200, 'removing OIDC_SSO_ONLY restores password sign-in for the same account');
    assert.ok(
      res.headers.getSetCookie?.().some(c => c.startsWith('projects_session=')),
      'a session was minted',
    );
  } finally {
    await second.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* Phase 132 (D-132-9 + D-132-10): the TTL-expiry arm of the consume-once
   invariant. A flow entry older than OIDC_FLOW_TTL_MS is rejected at the
   callback even though it is still present in OIDC_FLOWS — proving the
   expiry arm, not just the deletion arm. The age comes from the
   test-token-gated clock route (option A: OIDC_TEST_CLOCK_TOKEN env +
   x-oidc-clock-token header, mirroring the four internal test-token
   routes); the test NEVER touches the OIDC_FLOWS Map directly. */
test('a flow entry older than the TTL is rejected at the callback even though still present (D-132-9)', async () => {
  const srv = await startServer({
    env: {
      OIDC_ENABLED: 'true',
      APP_URL: 'https://app.test',
      OIDC_CLIENT_ID: 'cid',
      OIDC_CLIENT_SECRET: 'sec',
      OIDC_ISSUER_URL: idp.issuer,
      OIDC_TEST_CLOCK_TOKEN: 'clock-token-132',
    },
  });
  try {
    const clock = skew =>
      fetch(`${srv.base}/api/internal/oidc-clock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-oidc-clock-token': 'clock-token-132' },
        body: JSON.stringify({ skewMs: skew }),
      });

    /* Guard check: without the matching token header the route is a bare
       404 — the exact no-oracle shape of an unknown route. */
    const ungated = await fetch(`${srv.base}/api/internal/oidc-clock`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ skewMs: 0 }),
    });
    assert.equal(ungated.status, 404, 'the clock route 404s without the token header');

    /* 1. start: flow entry created with createdAt under the (unskewed) clock. */
    const start = await nav(srv.base, '/api/auth/oidc/start');
    assert.equal(start.status, 302);
    const flowCookie = flowCookieOf(start.cookies);
    assert.ok(flowCookie, 'start set the transient flow cookie');

    /* 2. age the clock past the TTL — the entry stays in the Map, but its
       createdAt is now older than OIDC_FLOW_TTL_MS as seen by the TTL arm. */
    const aged = await clock(10 * 60 * 1000 + 60000);
    assert.equal(aged.status, 200);

    /* 3. callback with the old cookie + code/state → the expiry arm lands on
       the ONE generic failure surface before any token exchange. */
    const callback = await nav(srv.base, `/api/auth/oidc/callback?code=ttl-code-1&state=${encodeURIComponent('any-state')}`, flowCookie);
    assert.equal(callback.status, 302);
    assert.equal(callback.location, '/login?sso=error', 'aged-but-present entry rejected with the generic sso=error redirect');
    const consumed = sessionCookieOf(callback.cookies);
    assert.ok(!consumed, 'no session minted for an expired flow');

    /* 4. row cleanup: reset the skew so later rows on this server are
       unaffected (per D-132-10 hygiene). */
    /* 4. row cleanup: reset the skew once so later rows on this server are
       unaffected (per D-132-10 hygiene), then verify the reset echo. */
    const reset = await clock(0);
    assert.equal(reset.status, 200);
    assert.deepEqual(await reset.json(), { skewMs: 0 });
  } finally {
    await srv.stop();
  }
});

/* ---------------- Phase 132 (OIDC-08): fresh-S256-verifier matrix rows ----------------
   Per D-132-6/7: in EACH mode (pkce/secret/cert) every login sends a FRESH
   64-char base64url code_verifier on the token POST and an S256
   code_challenge on the authorize query, byte-proven against the mock IdP.
   The proof needs the authorize leg actually driven (research Pitfall 2 —
   the test client never GETs the authorize URL before these rows) plus the
   per-login tokenBodies snapshot discipline (Pitfall 6). */

const VERIFIER_RE = /^[A-Za-z0-9_-]{64}$/;
const sha256b64u = s => crypto.createHash('sha256').update(s).digest('base64url');

/* Per-login IdP capture discipline (Pitfall 6): reset the authorizeQueries
   capture and the code-reuse Set, and return the tokenBodies length
   snapshot to read against — assertions see ONLY this login's bodies. */
function resetIdpCaptures() {
  idp.authorizeQueries.length = 0;
  idp.seenCodes.clear();
  return idp.tokenBodies.length;
}

/* Shared base boot env — every fresh-verifier row overrides only its mode
   credential vars (none in pkce, secret, cert fixtures). OIDC_ISSUER_URL
   is resolved at row-call time: startMockIdp runs in before(), so a
   module-load-time constant would freeze idp.issuer as null. */
const FSV_ENV = {
  OIDC_ENABLED: 'true',
  APP_URL: 'https://app.test',
  OIDC_CLIENT_ID: 'cid',
};

/* ONE full login driven end-to-end against the mock IdP: start → drive-by
   GET of the authorize Location (Pitfall 2) → callback. Returns the captured
   authorize query, the raw token POST form, and the callback for the
   caller's assertions. tokenConfigExtra carries the mode's IdP expectation
   knobs. */
async function freshVerifierLogin(srv, code, tokenConfigExtra = {}) {
  const before = resetIdpCaptures();
  const start = await nav(srv.base, '/api/auth/oidc/start');
  if (start.status !== 302) console.log('SERVER OUT (start failed):', srv.output());
  assert.equal(start.status, 302);
  const az = await fetch(start.location, { redirect: 'manual' });
  assert.equal(az.status, 200, 'the authorize endpoint served the drive-by GET');
  assert.equal(idp.authorizeQueries.length, 1, 'the authorize query was captured');
  const azQ = idp.authorizeQueries[0];
  idp.tokenConfig = { code, claims: { nonce: azQ.nonce, email_verified: true }, ...tokenConfigExtra };
  const cb = await nav(
    srv.base,
    `/api/auth/oidc/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(azQ.state)}`,
    flowCookieOf(start.cookies),
  );
  assert.equal(idp.tokenBodies.length, before + 1, 'snapshot discipline: exactly one token POST since the snapshot');
  const form = new URLSearchParams(idp.tokenBodies[idp.tokenBodies.length - 1]);
  return { azQ, cb, form };
}

/* The shared freshness proof (T-132-04, D-132-7) used by ALL three mode
   rows: login 1 gets the FULL byte-assertion set; login 2 in the SAME mode
   must produce a DIFFERENT verifier whose challenge recomputes on the IdP.
   Returns login-1 evidence for the mode's extra assertions. */
async function assertFreshVerifierPerLogin(srv, { code1, code2, tokenConfigExtra = {} } = {}) {
  /* --- login 1: full D-132-7 byte assertions --- */
  const { azQ: azQ1, cb, form: form1 } = await freshVerifierLogin(srv, code1, tokenConfigExtra);
  assert.equal(cb.status, 302);
  if (cb.location !== '/') console.log('SERVER OUT:', srv.output());
  assert.equal(cb.location, '/', 'the login signed in');
  assert.ok(sessionCookieOf(cb.cookies), 'a session was minted');
  const verifier1 = form1.get('code_verifier');
  assert.match(verifier1, VERIFIER_RE, 'a fresh 64-char base64url code_verifier rode the token POST');
  /* PINNED RULING A2: the S256 literal lives on the AUTHORIZE query —
     never on the token POST body. */
  assert.equal(azQ1.code_challenge_method, 'S256', 'code_challenge_method=S256 pinned on the authorize query');
  assert.ok(!form1.has('code_challenge_method'), 'the token POST carries no code_challenge_method');
  /* T-132-05: IdP-side recompute — sha256(captured verifier) must equal
     the captured authorize code_challenge. */
  assert.equal(sha256b64u(verifier1), azQ1.code_challenge, 'sha256(code_verifier) recomputes the captured code_challenge');
  /* PINNED RULING A3 (pkce/secret): redirect_uri is the byte-asserted
     shared param — aud byte-assert is cert-row only (no assertion JWT
     exists in these POSTs). */
  assert.equal(form1.get('redirect_uri'), azQ1.redirect_uri, 'redirect_uri byte-equal between authorize query and token POST');
  assert.equal(form1.get('client_id'), azQ1.client_id, 'client_id byte-equal across both legs');

  /* --- login 2 in the SAME mode: freshness proof --- */
  const { azQ: azQ2, cb: cb2, form: form2 } = await freshVerifierLogin(srv, code2, tokenConfigExtra);
  assert.equal(cb2.location, '/', 'the second login also signed in');
  const verifier2 = form2.get('code_verifier');
  assert.match(verifier2, VERIFIER_RE);
  assert.notEqual(verifier2, verifier1, 'two logins in the same mode NEVER reuse a verifier');
  assert.equal(sha256b64u(verifier2), azQ2.code_challenge, 'the second challenge recomputes from the second verifier');
  return { verifier1, verifier2, form1, azQ1 };
}

/* Per-mode row driver: parameterized over the mode's boot env + the mock
   IdP tokenConfig knobs (e.g. `secret: null` in pkce mode, assertionKnobs()
   in cert mode). Each row boots a FRESH server (fresh throttle map — the
   start route allows 10 attempts/IP/15min) and runs the shared freshness
   proof, then hands the login-1 evidence to the mode's extraAssertions. */
async function runFreshVerifierRow({ label, bootEnv = {}, tokenConfigExtra = {}, extraAssertions }) {
  const srv = await startServer({ env: { ...FSV_ENV, OIDC_ISSUER_URL: idp.issuer, ...bootEnv } });
  try {
    const evidence = await assertFreshVerifierPerLogin(srv, {
      code1: `fsv-${label}-1`,
      code2: `fsv-${label}-2`,
      tokenConfigExtra,
    });
    await extraAssertions?.(srv, evidence);
  } finally {
    await srv.stop();
  }
}

test('Phase 132 pkce-mode row: a login sends a FRESH 64-char S256 verifier, byte-proven against the IdP authorize capture (D-132-6/7)', async () => {
  await runFreshVerifierRow({ label: 'pkce', bootEnv: {}, tokenConfigExtra: { secret: null } });
});

test('Phase 132 secret-mode row: a login sends a FRESH 64-char S256 verifier, byte-proven against the IdP authorize capture (D-132-6/7)', async () => {
  await runFreshVerifierRow({ label: 'secret', bootEnv: { OIDC_CLIENT_SECRET: 'sec' } });
});

test('Phase 132 cert-mode row: a login sends a FRESH 64-char S256 verifier, byte-proven against the IdP authorize capture (D-132-6/7)', async () => {
  await runFreshVerifierRow({
    label: 'cert',
    bootEnv: { OIDC_CLIENT_CERT: FIXTURE_CERT, OIDC_CLIENT_KEY: FIXTURE_KEY },
    tokenConfigExtra: assertionKnobs(),
    extraAssertions: (_srv, { form1 }) => {
      /* PINNED RULING A3 (cert mode): the byte-equal assertion target is
         `aud`, decoded from segment 2 of the client_assertion the token
         POST actually carried (oidc.js:287 pin). */
      const assertion = form1.get('client_assertion');
      const aud = JSON.parse(Buffer.from(assertion.split('.')[1], 'base64url').toString('utf8')).aud;
      assert.equal(aud, `${idp.base}/token`, 'cert row: client_assertion aud byte-equals the discovery token endpoint');
      assert.ok(!form1.has('client_secret'), 'cert mode never sends client_secret');
    },
  });
});

/* ---------------- Phase 132 (OIDC-11): consume-once rows ---------------- */

/* App-level consume-once (T-132-07 / D-132-2 / D-132-8): a full login, then a
   REPLAY of the exact callback request (same code/state + same flow cookie).
   The replay must land on the ONE generic sso=error surface with NO new token
   POST reaching the IdP — proving the delete-on-use Map (D-132-1) against the
   stateless oidc.js — and the flow cookie must be cleared on this error exit
   (every callback exit clears it, D-132-8). */
test('Phase 132 replay row: a replayed callback lands on generic sso=error with NO new token POST and the flow cookie cleared (D-132-2/8)', async () => {
  const srv = await startServer({ env: { ...FSV_ENV, OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer } });
  try {
    const bodiesBefore = resetIdpCaptures();
    const start = await nav(srv.base, '/api/auth/oidc/start');
    if (start.status !== 302) console.log('SERVER OUT (start failed):', srv.output());
    assert.equal(start.status, 302);
    const state = queryOf(start.location).get('state');
    const flowCookie = flowCookieOf(start.cookies);
    assert.ok(flowCookie, 'start set the transient flow cookie');

    idp.tokenConfig = { code: 'replay-132-code', claims: { nonce: queryOf(start.location).get('nonce'), email_verified: true } };
    const callbackPath = `/api/auth/oidc/callback?code=${encodeURIComponent('replay-132-code')}&state=${encodeURIComponent(state)}`;
    const first = await nav(srv.base, callbackPath, flowCookie);
    assert.equal(first.status, 302);
    if (first.location !== '/') console.log('SERVER OUT:', srv.output());
    assert.equal(first.location, '/', 'the first callback legitimately signs in');
    const afterFirst = idp.tokenBodies.length;
    assert.equal(afterFirst, bodiesBefore + 1, 'exactly one token POST from the first login');

    /* REPLAY: identical URL + the same flow cookie from the jar. */
    const replay = await nav(srv.base, callbackPath, flowCookie);
    assert.equal(replay.status, 302);
    assert.equal(replay.location, '/login?sso=error', 'the replayed callback fails closed to the generic no-oracle surface');
    assert.equal(sessionCookieOf(replay.cookies), null, 'the replay mints no session');
    assert.equal(idp.tokenBodies.length, afterFirst, 'NO new token POST reached the IdP on replay (delete-on-use Map, D-132-1)');
    assert.ok(
      replay.cookies.some(c => c.startsWith('projects_oidc_flow=') && c.includes('Max-Age=0')),
      'the flow cookie is cleared on the error exit (D-132-8 — every callback exit clears it)',
    );
    assert.equal(sessionsTotal(srv), 1, 'exactly one session total — the first login only');
  } finally {
    await srv.stop();
    idp.tokenConfig = { code: 'auth-code-1', claims: {} };
    idp.seenCodes.clear();
  }
});

/* IdP-side consume-once (T-132-07 / D-132-3): with tokenConfig.rejectCodeReuse
   ACTIVE (Plan 02's knob), a SECOND token POST carrying the same captured
   code+verifier bytes is 400 invalid_grant — the IdP-level enforcement layer
   beneath the app's delete-on-use Map. The first POST is the honest
   server-driven exchange (200 via a successful login); the replay re-posts
   the EXACT captured wire body. seenCodes reset per the Plan 02 discipline. */
test('Phase 132 IdP row: with rejectCodeReuse active, a second token POST with the same code+verifier pair is 400 invalid_grant (D-132-3)', async () => {
  const srv = await startServer({ env: { ...FSV_ENV, OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer } });
  try {
    idp.seenCodes.clear();
    const { cb } = await freshVerifierLogin(srv, 'reuse-132-code', { rejectCodeReuse: true });
    assert.equal(cb.status, 302);
    if (cb.location !== '/') console.log('SERVER OUT:', srv.output());
    assert.equal(cb.location, '/', 'the first exchange was accepted (200) — the 400 below is SPECIFICALLY the reuse check');

    /* Re-post the EXACT captured token body bytes (never a re-serialization). */
    const capturedRaw = idp.tokenBodies[idp.tokenBodies.length - 1];
    const replay = await fetch(`${idp.base}/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: capturedRaw,
    });
    assert.equal(replay.status, 400, 'the IdP rejects the second use of the same code+verifier pair');
    assert.deepEqual(await replay.json(), { error: 'invalid_grant' }, 'the rejection is the invalid_grant shape');
  } finally {
    await srv.stop();
    idp.tokenConfig = { code: 'auth-code-1', claims: {} };
    idp.seenCodes.clear();
  }
});

/* ---------------- Phase 132 (OIDC-11): true process-restart row ---------------- */

/* True process-restart mid-login (T-132-08 / D-132-5): NO simulated map-clear.
   server #1 boots on a shared dataDir, /start captures the flow cookie +
   state, the PROCESS DIES (srv.stop()), and server #2 reboots on the same
   dataDir at a fresh port. The old flow cookie hits server #2's callback with
   the old code/state — the state-hash compare fires BEFORE exchangeCode
   (Pitfall 5), so the dead port/redirect never matters — and lands on the ONE
   generic sso=error with no crash, no session, no orphan token POST. The mock
   IdP lives in the test process and survives untouched. */
test('Phase 132 restart row: a TRUE process restart mid-login lands the stale flow on a clean sso=error with no orphan token POST (D-132-5)', async () => {
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-oidc-restart-'));
  const boot = () => startServer({ dataDir: dir, env: { ...FSV_ENV, OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer } });
  /* CR-fix (132 review M-02): track every server this row boots so the
     finally stops them ALL — a mid-row assertion failure must not leak a
     live server holding the dataDir that rmSync then deletes. */
  const servers = [];
  try {
    const bodiesBefore = resetIdpCaptures();
    const srv1 = await boot();
    servers.push(srv1);
    const start = await nav(srv1.base, '/api/auth/oidc/start');
    if (start.status !== 302) console.log('SERVER OUT (start failed):', srv1.output());
    assert.equal(start.status, 302);
    const state = queryOf(start.location).get('state');
    const flowCookie = flowCookieOf(start.cookies);
    assert.ok(flowCookie, 'process #1 set the transient flow cookie');
    /* TRUE process death — the in-memory OIDC_FLOWS dies with the process. */
    await srv1.stop();

    /* Reboot on the SAME dataDir — fresh ephemeral port, empty flow map. */
    const srv2 = await boot();
    servers.push(srv2);
    const callbackPath = `/api/auth/oidc/callback?code=restart-132-code&state=${encodeURIComponent(state)}`;
    const cb = await nav(srv2.base, callbackPath, flowCookie);
    assert.equal(cb.status, 302);
    assert.equal(cb.location, '/login?sso=error', 'the stale flow from process #1 fails CLEAN on process #2 — no crash, no oracle');
    assert.equal(sessionCookieOf(cb.cookies), null, 'no session minted from the dead flow');
    assert.ok(
      cb.cookies.some(c => c.startsWith('projects_oidc_flow=') && c.includes('Max-Age=0')),
      'the stale flow cookie is cleared on the error exit (D-132-8)',
    );
    assert.equal(idp.tokenBodies.length, bodiesBefore, 'no orphan token POST from the dead flow');
    assert.equal(sessionsTotal(srv2), 0, 'no session rows on the rebooted database from the dead flow');

    /* Server #2 is healthy for a follow-up request — a subsequent start
       against the rebooted process begins a NEW flow normally. */
    const config = await fetch(`${srv2.base}/api/config`).then(r => r.json());
    assert.equal(config.oidcEnabled, true, 'server #2 is healthy and OIDC-enabled after the restart');
    const nextStart = await nav(srv2.base, '/api/auth/oidc/start');
    assert.equal(nextStart.status, 302, 'a fresh login can begin on the rebooted process');
    assert.ok(nextStart.location.startsWith(`${idp.base}/oauth2/v2.0/authorize`), 'the fresh flow points at the surviving mock IdP');
  } finally {
    for (const s of servers) await s.stop?.();
    fs.rmSync(dir, { recursive: true, force: true });
    idp.tokenConfig = { code: 'auth-code-1', claims: {} };
    idp.seenCodes.clear();
  }
});
