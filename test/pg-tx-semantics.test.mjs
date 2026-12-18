/* Opt-in live-PostgreSQL transaction-semantics suite (Phase 191, NV1) —
   red-first verdict cells against a REAL Postgres backend, invisible
   (skipped, exit 0) when neither PG_LIVE=1 nor POSTGRES_TEST_URL is set.
   Default `npm test` never touches Docker.

   Runbook (local dev):
     PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs
       (auto-boots a disposable postgres:17-alpine container)
     POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres \
       node --test test/pg-tx-semantics.test.mjs
       (uses a supplied server — no Docker spawn)

   Secret hygiene (T-45-11): this file never prints DB_URL,
   POSTGRES_TEST_URL values, or any DSN. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { dropPgSchema, withPg } from './helpers/server.mjs';
import * as adapter from '../db-adapter.mjs';
import { livePgGate, startLivePg } from './helpers/pg-live.mjs';

/* D-08 gate idiom — resolved at import, before any spawn. */
const gate = livePgGate();
const maybe = gate.enabled ? test : test.skip;

/* Lazy singleton — the container (when owned) boots only inside a live cell
   and a live run always tears it down in the top-level after. */
let livePromise = null;
async function getLive() {
  if (!livePromise) livePromise = startLivePg();
  return livePromise;
}

after(async () => {
  if (!livePromise) return;
  const live = await livePromise.catch(() => null);
  await live?.stop();
});

/* Adapter session helper: clean schema, connect on the live target, build
   schema + search index. Each cell closes the adapter in its finally. */
async function connectPg(live) {
  await dropPgSchema(live.url);
  await adapter.connectDb({ dbUrl: live.url });
  await adapter.runSchema(adapter.SQLITE_SCHEMA);
  await adapter.ensureSearchIndex();
}

maybe('NV1: mid-tx throw rolls back every module-level facade write on live pg', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    /* Drop first so consecutive runs against a persistently supplied
       POSTGRES_TEST_URL server start clean (mirrors the isolation cell). */
    await adapter.run('drop table if exists tx_rollback');
    await adapter.run('create table tx_rollback (id text primary key)');

    /* Control (mirrors test/db-adapter.test.mjs SQLite rollback pin): a
       successful tx commits its module-level-facade write. */
    const out = await adapter.tx(async () => {
      await adapter.run('insert into tx_rollback (id) values (?)', ['keep']);
      return 'value';
    });
    assert.equal(out, 'value');

    /* NV1 target: the write goes through the MODULE-LEVEL facade (not
       scope.run) so the unfixed adapter runs it on the pool, autocommit,
       outside the transaction — the row survives the throw. */
    await assert.rejects(
      adapter.tx(async () => {
        await adapter.run('insert into tx_rollback (id) values (?)', ['gone']);
        throw new Error('boom');
      }),
      /boom/,
    );

    /* External connection: no uncommitted residue from the rejected tx. */
    await withPg(live.url, async pool => {
      const res = await pool.query('select id from tx_rollback order by id');
      assert.deepEqual(
        res.rows.map(r => r.id),
        ['keep'],
        'the rejected tx must leave zero module-level facade writes on live pg',
      );
    });
    /* Same verdict through the adapter facade. */
    const rows = await adapter.all('select id from tx_rollback order by id');
    assert.deepEqual(
      rows.map(r => r.id),
      ['keep'],
      'rollback must undo the failed tx body (SQLite control parity)',
    );
  } finally {
    await adapter.close();
  }
});
