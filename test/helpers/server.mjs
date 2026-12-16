/* Shared isolated-server harness for the node:test suites.
   Every suite spawns a real server.js on an ephemeral loopback port with its own
   temporary DATA_DIR, so no test needs a developer database, port 8080 or dist/. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');

export const ADMIN = Object.freeze({ email: 'owner@test.local', password: 'owner-password-1', name: 'Owner' });

/* Constants every suite shares; a test can override any of them per server. */
const BASE_ENV = Object.freeze({
  HOST: '127.0.0.1',
  SEED_DATA: 'false',
  ALLOW_SIGNUP: 'true',
  /* Phase 78 (WSG-01): the creation gate is unset=false (fail-closed) in
     production, so the shield pins 'true' here — every pre-existing suite
     (dozens of signup→create fixture flows) keeps today's open-creation
     behavior. Dedicated suites override this key per server. */
  WORKSPACE_CREATION: 'true',
  ADMIN_EMAIL: ADMIN.email,
  ADMIN_PASSWORD: ADMIN.password,
  ADMIN_NAME: ADMIN.name,
  WORKSPACE_NAME: 'Acme',
  WORKSPACE_SLUG: 'acme',
  /* Phase 188 (D-08, gap closure WR-02): fake-DNS seam for push endpoint
     screening — TEST-ONLY and explicit: the map is honored only when
     PUSH_TEST_DNS_MODE=1 (server.js boot-fails otherwise), and the map is
     fail-closed — an unmapped hostname throws (lookup-failed denial),
     there is NO public fallback. The default maps only the legacy fixture
     hostname public so generic suites stay offline-safe; suites that need
     more hostnames override PUSH_TEST_DNS_MAP via startServer({ env }). */
  PUSH_TEST_DNS_MODE: '1',
  PUSH_TEST_DNS_MAP: '{"push.example.com":["93.184.216.34"]}',
});

export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/*
 * Boot one server process. `dataDir` defaults to a fresh mkdtemp directory the
 * harness owns and deletes on stop; pass one explicitly when a test needs to
 * reboot against the same database (migration tests).
 */
export async function startServer({ dataDir = null, env = {}, port = null, seedOperator = true } = {}) {
  const owned = !dataDir;
  const dir = dataDir || fs.mkdtempSync(path.join(os.tmpdir(), 'projects-test-'));
  fs.mkdirSync(dir, { recursive: true });
  /* Test-only seam (T-147-01): an explicit `port` replaces the freePort probe so
     a regression can point the harness at an already-occupied port and prove the
     readiness gate refuses a foreign responder. Callers that omit it are
     unaffected. */
  const boundPort = port || (await freePort());
  const base = `http://127.0.0.1:${boundPort}`;
  const dbPath = path.join(dir, 'projects.db');
  let output = '';
  const finalEnv = { ...process.env, ...BASE_ENV, PORT: String(boundPort), DATA_DIR: dir, ...env, DB_PATH: path.join(dir, 'projects.db') };
  // Phase 45 (D-08): a test overriding DB_URL selects the pg backend — DB_PATH
  // must be ABSENT so the adapter's SQLite default never shadows it. The
  // undefined-stripping pass below removes the key cleanly.
  if ('DB_URL' in env) finalEnv.DB_PATH = undefined;
  // A test passes `undefined` for a variable it wants ABSENT (e.g. ADMIN_EMAIL to
  // exercise the cold-start fallback); strip those keys instead of spawning with
  // the string "undefined" or leaving BASE_ENV's value in place.
  for (const key of Object.keys(finalEnv)) if (finalEnv[key] === undefined) delete finalEnv[key];
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: finalEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', chunk => (output += chunk));
  child.stderr.on('data', chunk => (output += chunk));

  /* T-147-01 (Phase 147): readiness is OWNED, not "any 200 on the port". The
     freePort probe releases the port before the child binds, so a concurrent
     harness (or any foreign responder) can answer the probe port in between —
     the red trace captured a harness adopting a foreign child's /api/config
     at elapsed=4ms with no listen output of its own (CI run 47284043410: the
     signup then hit the foreign child's DB → 409 !== 201). The gate therefore
     requires THIS child's own successful listen output in addition to the
     config answer, bounds each fetch, and fails explicitly on exit/error. */
  let spawnError = null;
  child.once('error', err => {
    spawnError = err;
  });
  const deadline = Date.now() + 12_000;
  let ready = false;
  while (!ready && Date.now() < deadline && child.exitCode === null) {
    try {
      const res = await fetch(`${base}/api/config`, {
        headers: { connection: 'close' },
        signal: AbortSignal.timeout(1000), // one poll must never eat the whole budget
      });
      // The listen log interpolates the configured PORT, so match the line
      // itself — not a port value. Combined with the config answer on the
      // probed port and a live child, this proves the responder is our child:
      // only a child that bound OUR configured port prints it, and a bound
      // child owns the port the fetches target.
      ready = res.ok && /Projects Studio listening/.test(output);
    } catch {
      ready = false;
    }
    if (!ready) await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) {
    child.kill('SIGKILL');
    if (owned) fs.rmSync(dir, { recursive: true, force: true });
    const why =
      child.exitCode !== null
        ? `child exited with code ${child.exitCode} (bind failure or boot error)`
        : spawnError
          ? `spawn error: ${spawnError.message}`
          : `readiness timeout after ${12_000 - (deadline - Date.now())}ms — no owned listen output`;
    throw new Error(`server did not start on ${base} — ${why}\n${output}`);
  }

  /* MED-06 fixture parity (phase 187 plan 02): before 187, every boot stamped
     the ADMIN_EMAIL account as the first operator, and dozens of suites rely
     on that fixture. The D-03 verification gate now refuses a password-only
     bootstrap account (the raw gate contract is pinned red-first in
     test/bootstrap-stamp.test.mjs), so the harness seeds the fixture operator
     as a VERIFIED OIDC-linked account instead — the same end state the boot
     stamp used to produce, without weakening the gate. Mirrors the count-guard
     exactly: no-op when an operator is already flagged; a reboot that finds
     none re-seeds, just as the pre-fix boot stamp would have re-stamped. Skip
     when the caller opts out (suites testing the raw gate) or when the test
     selected the pg backend (withDb is SQLite-only). */
  if (seedOperator && !('DB_URL' in env)) {
    const seedEmail = (finalEnv.ADMIN_EMAIL || 'admin@example.com').trim();
    withDb(dbPath, db => {
      const user = db.prepare('select id from users where email = ? collate nocase').get(seedEmail);
      if (!user) return;
      if (db.prepare('select count(*) as n from users where is_instance_admin = 1').get().n > 0) return;
      /* A1: an oidc_identities row is the persisted verified signal — the
         fixture operator is verified-at-link-time, so the REAL gate would
         stamp it on any later boot that finds no operator. */
      db.prepare('insert or ignore into oidc_identities (id, user_id, issuer, subject, created_at, last_login_at) values (?,?,?,?,?,?)').run(
        `test-fixture-${user.id}`,
        user.id,
        'https://fixture.local/oidc',
        `fixture-subject-${user.id}`,
        '1970-01-01T00:00:00Z',
        '1970-01-01T00:00:00Z',
      );
      db.prepare('update users set is_instance_admin = 1 where id = ?').run(user.id);
    });
  }

  return {
    base,
    port: boundPort,
    dataDir: dir,
    dbPath,
    output: () => output,
    async stop() {
      if (child.exitCode === null) {
        const exited = new Promise(resolve => child.once('exit', resolve));
        child.kill('SIGTERM');
        // Bounded shutdown: SIGTERM, then a SIGKILL backstop so a wedged child
        // cannot hang the suite's finally block.
        await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5_000))]);
        if (child.exitCode === null) child.kill('SIGKILL');
        await exited;
      }
      if (owned) fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

/* Cookie-bearing HTTP client. Both auth cookies (session + 2FA challenge) are
   captured like a browser would — a jar, so a pending login followed by
   POST /api/auth/tfa/login completes the session transparently. */
export function client(base, name = 'client') {
  const jar = new Map();

  async function request(method, pathname, body) {
    const headers = {};
    if (jar.size) headers.cookie = [...jar.values()].join('; ');
    if (body !== undefined) headers['content-type'] = 'application/json';
    headers.connection = 'close'; // no keep-alive pool: a killed child server can't RST an idle test-side socket
    const res = await fetch(base + pathname, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie?.() || []) {
      const pair = line.split(';')[0];
      const eq = pair.indexOf('=');
      const cookieName = pair.slice(0, eq);
      if (cookieName === 'projects_session' || cookieName === 'projects_tfa_challenge' || cookieName === 'projects_oidc_flow') jar.set(cookieName, pair);
    }
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* empty body */
    }
    return { status: res.status, data, name };
  }

  return {
    name,
    cookie: () => [...jar.values()].join('; '),
    get: pathname => request('GET', pathname),
    post: (pathname, body) => request('POST', pathname, body),
    put: (pathname, body) => request('PUT', pathname, body),
    patch: (pathname, body) => request('PATCH', pathname, body),
    del: pathname => request('DELETE', pathname),
  };
}

export async function login(base, email, password) {
  const account = client(base, email);
  const res = await account.post('/api/auth/login', { email, password });
  return { client: account, status: res.status, data: res.data };
}

/* Login for a 2FA-enabled account (TFA-05): the password step answers
   pending2fa; the caller supplies a live/recovery code to complete the
   sign-in on /api/auth/tfa/login. The jar carries challenge → session. */
export async function loginTfa(base, email, password, code) {
  const account = client(base, email);
  const res = await account.post('/api/auth/login', { email, password });
  if (res.status === 200 && res.data?.pending2fa) {
    const verify = await account.post('/api/auth/tfa/login', { code });
    return { client: account, status: verify.status, data: verify.data, pending: res };
  }
  return { client: account, status: res.status, data: res.data };
}

export async function signup(base, { name, email, password = 'password-1234' }) {
  const account = client(base, email);
  const res = await account.post('/api/auth/signup', { name, email, password });
  return { client: account, status: res.status, data: res.data };
}

/* Open the suite's database read/write, and always close it. The 5s busy
   timeout mirrors db-adapter.mjs:925 — a raw handle without it intermittently
   throws "database is locked" when the server holds a write tx (T-45 harness,
   observed at --test-concurrency=2 across the backup family, 2026-11-22). */
export function withDb(dbPath, fn) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('pragma busy_timeout = 5000');
    return fn(db);
  } finally {
    db.close();
  }
}

/* Phase 45 (D-08): pg sibling of withDb — same open → fn → always-close
   discipline around a pg Pool (max: 2, matrix tests only). pg loads via
   dynamic import so the SQLite-default suite never touches the module.
   Pair with dropPgSchema to guarantee a clean database per test. */
export async function withPg(url, fn) {
  const { Pool, types } = await import('pg');
  // Pitfall 1 (mirror of the db-adapter.mjs boot override — separate process,
  // separate pg module instance): int8 (bigint) decodes as a JS string by
  // default. Epoch-ms values sit far below Number.MAX_SAFE_INTEGER, so
  // coercing to numbers keeps matrix assertions on the same shapes the
  // server's API boundary produces.
  types.setTypeParser(20, v => (v === null || v === undefined ? v : Number(v)));
  const pool = new Pool({ connectionString: url, max: 2 });
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

/* The 14 server.js SCHEMA tables in REVERSE dependency order — children
   first, users/workspaces last — so the cascade-free drop sequence never
   trips an FK. Matrix tests start every scenario from a clean database. */
const PG_TABLES = Object.freeze([
  'instance_roles', // Phase 85: children first — references users on delete cascade
  'user_notif_prefs',
  'reminders_sent',
  'audit_log',
  'security_log',
  'recovery_codes',
  'invites',
  'team_members',
  'memberships',
  'workspaces',
  'login_challenges',
  'sessions',
  'oidc_identities',
  'totp_factors',
  'users',
]);

export async function dropPgSchema(url) {
  await withPg(url, async pool => {
    for (const table of PG_TABLES) await pool.query(`drop table if exists ${table} cascade`);
  });
}

/* `/join/<token>` links come back in the invite payload; tests only need the token. */
export function inviteToken(url) {
  const value = String(url || '');
  const marker = '/join/';
  const at = value.lastIndexOf(marker);
  return at === -1 ? null : value.slice(at + marker.length);
}
