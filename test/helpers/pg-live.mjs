/* Opt-in disposable live-PostgreSQL harness (Phase 191, NV1/NV6) — boots a
   throwaway `postgres:17-alpine` container on a free loopback port when
   `PG_LIVE=1`, or reuses a supplied `POSTGRES_TEST_URL` without Docker.
   Importing this module performs ZERO I/O and zero Docker work; the gate is
   resolved synchronously and the container boots lazily, only inside live
   cells. Default `npm test` never touches Docker.

   Runbook (local dev):
     PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs
       (auto-boots a disposable container and tears it down at the end)
     POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres \
       node --test test/pg-tx-semantics.test.mjs
       (uses the supplied server — no Docker spawn)

   Manual cleanup is only needed after an interrupted (SIGKILL) run:
     docker rm -f ps-pg-live-*

   Secret hygiene (T-45-02): this file never prints the connection string,
   password, or DSN in any message or log — errors name only the failure
   class or err.code. */
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { freePort } from './server.mjs';

const execFileAsync = promisify(execFile);

const READINESS_TIMEOUT_MS = 30_000;
const READINESS_INTERVAL_MS = 200;

/* D-08 gate idiom — resolve the gate BEFORE any Docker spawn. Returns
   { enabled, url, mode } where mode is 'supplied' (POSTGRES_TEST_URL set,
   no Docker), 'container' (PG_LIVE=1, boot a disposable container), or
   null (neither — every live cell must skip). */
export function livePgGate() {
  const url = process.env.POSTGRES_TEST_URL;
  if (url) return { enabled: true, url, mode: 'supplied' };
  if (process.env.PG_LIVE === '1') return { enabled: true, url: null, mode: 'container' };
  return { enabled: false, url: null, mode: null };
}

/* WR-05: ONE bounded readiness probe. withPg's pool carries NO connect
   timeout — a port that accepts TCP but never serves (wedged docker run,
   half-open proxy) would hang pool.query past the deadline forever. The
   probe pool caps the client connect (connectionTimeoutMillis) AND the query
   (query_timeout client-side, statement_timeout server-side) at probeMs —
   capped at the REMAINING readiness budget — and the pool is always closed. */
async function probePgOnce(url, probeMs) {
  const { Pool } = await import('pg');
  const pool = new Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: probeMs,
    query_timeout: probeMs,
    statement_timeout: probeMs,
  });
  try {
    await pool.query('select 1');
  } finally {
    await pool.end();
  }
}

/* Boot one disposable postgres:17-alpine container (container mode) or wrap
   the supplied server (supplied mode). Returns { url, owned, stop } —
   `owned` is true only when this call started the container, and `stop` is
   idempotent, never throws, and ignores an already-removed container. */
export async function startLivePg() {
  const gate = livePgGate();
  if (!gate.enabled) throw new Error('live pg harness: gate is not enabled (set PG_LIVE=1 or POSTGRES_TEST_URL)');

  if (gate.mode === 'supplied') {
    return { url: gate.url, owned: false, stop: async () => {} };
  }

  const port = await freePort();
  const name = `ps-pg-live-${process.pid}-${randomBytes(4).toString('hex')}`;
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    try {
      await execFileAsync('docker', ['rm', '-f', name]);
    } catch {
      // already removed — idempotent teardown, never throws
    }
  };

  // Best-effort pre-clean of a stale container under the same name.
  try {
    await execFileAsync('docker', ['rm', '-f', name]);
  } catch {
    // nothing to clean
  }

  let started;
  try {
    started = await execFileAsync('docker', [
      'run',
      '-d',
      '--rm',
      '--name',
      name,
      '-p',
      `127.0.0.1:${port}:5432`,
      '-e',
      'POSTGRES_PASSWORD=postgres',
      '-e',
      'POSTGRES_DB=postgres',
      'postgres:17-alpine',
    ]);
  } catch (err) {
    await stop();
    throw new Error(`live pg harness: docker run failed (code=${err.code ?? 'NOSPAWN'})`, { cause: err });
  }
  if (!started.stdout.trim()) {
    await stop();
    throw new Error('live pg harness: docker run produced no container id');
  }

  const url = `postgres://postgres:postgres@127.0.0.1:${port}/postgres`;

  // Readiness: poll `select 1` with a bounded deadline — never sleep-and-assume.
  // WR-05: each probe's connect + query are ALSO bounded (probePgOnce), so a
  // TCP-accepting but wedged server cannot hang the harness past the deadline.
  const deadline = Date.now() + READINESS_TIMEOUT_MS;
  for (;;) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      await stop();
      throw new Error('live pg harness: readiness timeout (code=NOREADY)');
    }
    try {
      await probePgOnce(url, Math.min(READINESS_INTERVAL_MS * 5, remaining));
      break;
    } catch (err) {
      if (Date.now() >= deadline) {
        await stop();
        throw new Error(`live pg harness: readiness timeout (code=${err.code ?? 'NOREADY'})`, { cause: err });
      }
      await new Promise(resolve => setTimeout(resolve, READINESS_INTERVAL_MS));
    }
  }

  return { url, owned: true, stop };
}

/* Scoped convenience wrapper: start → fn({ url, owned }) → always stop. */
export async function withLivePg(fn) {
  const live = await startLivePg();
  try {
    return await fn(live);
  } finally {
    await live.stop();
  }
}
