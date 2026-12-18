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
import { searchTerms } from '../search-terms.mjs';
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

maybe('NV1: concurrent tx bodies do not interleave (ambient write invisible until commit)', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    /* Drop first so consecutive runs against a persistently supplied
       POSTGRES_TEST_URL server start clean. */
    await adapter.run('drop table if exists tx_isolation');
    await adapter.run('create table tx_isolation (id text primary key)');

    /* Deterministic deferred barrier — no timers, no sleeps: `started`
       resolves once BOTH module-level writes have been issued inside their
       open transactions; the test then holds both txs open until it resolves
       `release`, so the two bodies provably overlap. */
    let issuedCount = 0;
    let resolveStarted;
    const started = new Promise(resolve => {
      resolveStarted = resolve;
    });
    let resolveRelease;
    const release = new Promise(resolve => {
      resolveRelease = resolve;
    });

    const writeAndHold = id =>
      adapter.tx(async () => {
        await adapter.run('insert into tx_isolation (id) values (?)', [id]);
        issuedCount++;
        if (issuedCount === 2) resolveStarted();
        await release; // hold this transaction open
        if (id === 'tx-a') throw new Error('rollback-a');
        return 'committed-b';
      });

    const settlements = Promise.allSettled([writeAndHold('tx-a'), writeAndHold('tx-b')]);
    await started; // both writes issued, both transactions still open

    /* External connection: an open transaction's ambient write is invisible
       until commit — and neither tx can see or route onto the other's client. */
    await withPg(live.url, async pool => {
      const res = await pool.query('select id from tx_isolation');
      const visible = res.rows.map(r => r.id).filter(id => id === 'tx-a' || id === 'tx-b');
      assert.deepEqual(visible, [], 'no uncommitted row may be visible to another connection while the tx is open');
    });

    resolveRelease();
    const settled = await settlements;

    /* Exactly one tx rolled back, one committed. */
    const rejected = settled.filter(s => s.status === 'rejected');
    const fulfilled = settled.filter(s => s.status === 'fulfilled');
    assert.equal(rejected.length, 1, 'tx A must reject');
    assert.match(rejected[0].reason.message, /rollback-a/);
    assert.equal(fulfilled.length, 1, 'tx B must fulfill');
    assert.equal(fulfilled[0].value, 'committed-b');

    /* Final state from an external connection and the facade: only the
       committed row survives — no residue from the rolled-back write. */
    await withPg(live.url, async pool => {
      const res = await pool.query('select id from tx_isolation order by id');
      assert.deepEqual(res.rows.map(r => r.id), ['tx-b'], 'only the committed transaction row may survive');
    });
    const rows = await adapter.all('select id from tx_isolation order by id');
    assert.deepEqual(
      rows.map(r => r.id),
      ['tx-b'],
      'the concurrent transactions kept separate clients and the rolled-back write left no residue',
    );
  } finally {
    await adapter.close();
  }
});

maybe('NV1/NV6: rollback keeps workspaces doc and task_search_projection consistent', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    /* Unique workspace id, cleared from all touched tables so consecutive
       runs against a persistently supplied server start clean. */
    const wsId = 'ws-tx-rollback-consistency';
    await adapter.run('delete from task_search_projection where workspace_id = ?', [wsId]);
    await adapter.run('delete from fts_meta where workspace_id = ?', [wsId]);
    await adapter.run('delete from workspaces where id = ?', [wsId]);

    const doc = { data: { tasks: [{ id: 't-orig', project: 'p1', title: 'Original alpha', desc: 'stored body' }] } };
    const boot = Date.now();
    await adapter.run(
      'insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [wsId, 'tx-rollback-consistency', 'TX rollback consistency', null, JSON.stringify(doc), 1, boot, boot, 0],
    );
    const storedRow = await adapter.get('select doc, revision from workspaces where id = ?', [wsId]);
    const storedDocString = storedRow.doc;
    const storedRevision = storedRow.revision;
    assert.equal(storedRevision, 1);

    const storedDoc = JSON.parse(storedDocString);
    const nextDoc = {
      data: {
        tasks: [
          { id: 't-orig', project: 'p1', title: 'Original alpha', desc: 'stored body' },
          { id: 't-new', project: 'p1', title: 'Rollback zephyr', desc: 'new body' },
        ],
      },
    };

    /* Forced rollback: the doc write rides the MODULE-LEVEL facade (joins the
       ambient tx client post-fix) and the index write rides the tx scope —
       both must commit or roll back TOGETHER. */
    await assert.rejects(
      adapter.tx(async scope => {
        await adapter.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [
          JSON.stringify(nextDoc),
          Date.now(),
          wsId,
        ]);
        await adapter.syncTaskFts(scope, wsId, storedDoc, nextDoc);
        throw new Error('forced rollback');
      }),
      /forced rollback/,
    );

    const afterRb = await adapter.get('select doc, revision from workspaces where id = ?', [wsId]);
    assert.equal(afterRb.doc, storedDocString, 'a rejected tx must leave the stored doc unchanged');
    assert.equal(afterRb.revision, storedRevision, 'a rejected tx must leave the stored revision unchanged');
    const projCount = await adapter.get('select count(*) as n from task_search_projection where workspace_id = ?', [wsId]);
    assert.equal(projCount.n, 0, 'a rejected tx must leave zero projection rows (the seed indexes nothing)');

    /* Non-throwing twin commits doc and projection together. syncTaskFts is
       diff-based and skips the unchanged t-orig (never indexed by the seed). */
    await adapter.tx(async scope => {
      await adapter.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [
        JSON.stringify(nextDoc),
        Date.now(),
        wsId,
      ]);
      await adapter.syncTaskFts(scope, wsId, storedDoc, nextDoc);
    });

    const afterCommit = await adapter.get('select doc, revision from workspaces where id = ?', [wsId]);
    assert.equal(afterCommit.revision, 2);
    assert.equal(afterCommit.doc, JSON.stringify(nextDoc));
    const projRows = await adapter.all('select task_id from task_search_projection where workspace_id = ?', [wsId]);
    assert.deepEqual(projRows.map(r => r.task_id), ['t-new'], 'the diff-based projection contains exactly the new task');
    const hits = await adapter.searchTasks(wsId, searchTerms('zephyr'));
    assert.deepEqual(
      hits.map(h => h.task_id),
      ['t-new'],
      'the committed twin must be findable through the search seam',
    );
  } finally {
    await adapter.close();
  }
});
