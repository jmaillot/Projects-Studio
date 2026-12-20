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
import { dropPgSchema, inviteToken, login, signup, startServer, withPg } from './helpers/server.mjs';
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

maybe('NV6: retrying a stale revision is refused idempotently without side effects', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-retry@test.local');

    const created = await owner.post('/api/workspaces', { name: 'Retry Ws', slug: 'retry-ws' });
    assert.equal(created.status, 201, `workspace create → ${created.status}`);

    const read = await owner.get('/api/workspaces/retry-ws');
    assert.equal(read.status, 200, `doc read → ${read.status}`);
    const revision = read.data.revision;
    const doc = structuredClone(read.data.doc);
    doc.data.tasks.push({ id: 'task-r', project: 'p1', title: 'Retry zephyr', desc: 'stale retry probe' });

    const body = { revision, doc };
    const first = await owner.put('/api/workspaces/retry-ws', body);
    assert.equal(first.status, 200, `first PUT → ${first.status}`);
    assert.equal(first.data.revision, revision + 1, `first PUT must return R+1 (got ${first.data.revision})`);

    /* Snapshot the committed state: stored doc string, revision, projection rows. */
    const snapshot = async () =>
      withPg(live.url, async pool => {
        const ws = await pool.query('select id, doc, revision from workspaces where slug = $1', ['retry-ws']);
        const proj = await pool.query('select task_id from task_search_projection where workspace_id = $1 order by task_id', [ws.rows[0].id]);
        return { doc: ws.rows[0].doc, revision: ws.rows[0].revision, projIds: proj.rows.map(r => r.task_id) };
      });
    const beforeReplay = await snapshot();
    assert.ok(beforeReplay.projIds.includes('task-r'), 'the committed PUT must have indexed its task');

    /* Replay the EXACT same payload — stale revision R. */
    const replay = await owner.put('/api/workspaces/retry-ws', body);
    assert.equal(replay.status, 409, `stale replay must be refused (got ${replay.status})`);
    assert.equal(replay.data.code, 'workspaceChanged', `replay body must carry code workspaceChanged (got ${replay.data.code})`);
    assert.equal(replay.data.revision, revision + 1, `replay body must carry the fresh revision R+1 (got ${replay.data.revision})`);

    /* Zero side effects: doc string, revision, and projection rows are
       byte-identical before and after the replay (no duplicate index rows). */
    const afterReplay = await snapshot();
    assert.equal(afterReplay.doc, beforeReplay.doc, 'the replay must not change the stored doc');
    assert.equal(afterReplay.revision, beforeReplay.revision, 'the replay must not change the stored revision');
    assert.deepEqual(afterReplay.projIds, beforeReplay.projIds, 'the replay must not duplicate or alter projection rows');
  } finally {
    await srv.stop();
  }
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
      assert.deepEqual(
        res.rows.map(r => r.id),
        ['tx-b'],
        'only the committed transaction row may survive',
      );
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

maybe('CR-01: COMMIT of an aborted transaction fails closed (never a phantom success)', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    await adapter.run('drop table if exists tx_aborted');
    await adapter.run('create table tx_aborted (id text primary key)');
    await adapter.run('insert into tx_aborted (id) values (?)', ['keep']);

    /* The fail-absent hazard in its raw form: a swallowed statement error
       leaves the tx ABORTED on pg (catching the JS error does not un-abort
       it). COMMIT of an aborted tx returns command tag ROLLBACK WITHOUT
       raising — the unfixed pgTx resolved it as success and the caller saw a
       phantom commit. Fixed: fail closed. */
    await assert.rejects(
      adapter.tx(async () => {
        try {
          await adapter.run('select * from missing_table_cr01');
        } catch {
          /* simulate the fail-absent pattern: the JS error is swallowed */
        }
      }),
      /ROLLBACK/,
    );

    /* The server already rolled back: no residue, and the CONNECTION is
       healthy — the next tx commits cleanly (no poisoned client). */
    const rows = await adapter.all('select id from tx_aborted order by id');
    assert.deepEqual(
      rows.map(r => r.id),
      ['keep'],
      'the aborted tx must leave zero writes',
    );
    await adapter.tx(async () => {
      await adapter.run('insert into tx_aborted (id) values (?)', ['after']);
    });
    const rowsAfter = await adapter.all('select id from tx_aborted order by id');
    assert.deepEqual(
      rowsAfter.map(r => r.id),
      ['after', 'keep'],
      'the connection must stay usable after a fail-closed aborted commit',
    );
  } finally {
    await adapter.close();
  }
});

/* Signup throttle (~5/hour/IP) — one account per cell with distinct emails;
   the fresh schema per boot resets the counter. */
const NV6_PASSWORD = 'tx-sem-password-9';

maybe('CR-02: a failing optional helper inside the doc-PUT tx cannot silently roll back the doc', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-failabsent@test.local');

    const created = await owner.post('/api/workspaces', { name: 'Fail-absent Ws', slug: 'failabsent-ws' });
    assert.equal(created.status, 201, `workspace create → ${created.status}`);

    const read = await owner.get('/api/workspaces/failabsent-ws');
    assert.equal(read.status, 200, `doc read → ${read.status}`);
    const revision = read.data.revision;
    const doc = structuredClone(read.data.doc);
    doc.data.tasks.push({ id: 'task-fa', project: 'p1', title: 'Fail-absent zephyr', desc: 'helper failure probe' });

    /* Force enqueueWebhookDeliveries' first module-level query to fail INSIDE
       the doc-PUT tx: with webhook_hooks renamed away, its
       `select … from webhook_hooks` errors on the ambient tx client. On the
       unfixed tree that leaves the tx aborted (a bare catch cannot un-abort
       it) and COMMIT resolves as a silent ROLLBACK → 200 over an unpersisted
       doc. Fixed: scope.savepoint confines the failure and the doc commits. */
    await withPg(live.url, pool => pool.query('alter table webhook_hooks rename to webhook_hooks_cr02_gone'));
    let put;
    try {
      put = await owner.put('/api/workspaces/failabsent-ws', { revision, doc });
    } finally {
      await withPg(live.url, pool => pool.query('alter table webhook_hooks_cr02_gone rename to webhook_hooks'));
    }

    /* The fail-absent contract is preserved: the PUT still succeeds… */
    assert.equal(put.status, 200, `PUT with a failing optional helper → ${put.status}`);
    assert.equal(put.data.revision, revision + 1, `the PUT must return R+1 (got ${put.data.revision})`);

    /* …and the doc write is genuinely PERSISTED — never a phantom 200 over a
       silently rolled-back tx (CR-01/CR-02 joint verdict). */
    const afterHelper = await withPg(live.url, async pool => {
      const ws = await pool.query('select doc, revision from workspaces where slug = $1', ['failabsent-ws']);
      assert.equal(ws.rows.length, 1, 'one stored workspace row');
      return { doc: ws.rows[0].doc, revision: ws.rows[0].revision };
    });
    assert.equal(afterHelper.revision, revision + 1, `the stored revision must be R+1 (got ${afterHelper.revision})`);
    const storedTasks = JSON.parse(afterHelper.doc).data.tasks.map(t => t.id);
    assert.ok(storedTasks.includes('task-fa'), `the doc write must survive the failing optional helper (got [${storedTasks}])`);

    /* No poisoning: the savepoint healed the tx and released the client — the
       very next transaction commits cleanly through the same server. */
    const doc2 = structuredClone(JSON.parse(afterHelper.doc));
    doc2.data.tasks.push({ id: 'task-fa2', project: 'p1', title: 'Follow-up zephyr', desc: 'post-failure probe' });
    const second = await owner.put('/api/workspaces/failabsent-ws', { revision: revision + 1, doc: doc2 });
    assert.equal(second.status, 200, `follow-up PUT after the healed failure → ${second.status}`);
    assert.equal(second.data.revision, revision + 2, `follow-up PUT must return R+2 (got ${second.data.revision})`);
    const followTasks = await withPg(live.url, async pool => {
      const ws = await pool.query('select doc from workspaces where slug = $1', ['failabsent-ws']);
      return JSON.parse(ws.rows[0].doc).data.tasks.map(t => t.id);
    });
    assert.ok(followTasks.includes('task-fa2'), `the follow-up write must persist (got [${followTasks}])`);
  } finally {
    await srv.stop();
  }
});

/* Boot a server on the live pg target (clean schema, pg backend via DB_URL). */
async function bootPgServer(live, extraEnv = {}) {
  await dropPgSchema(live.url);
  return startServer({
    env: { DB_URL: live.url, MASTER_KEY: 'pg-tx-master-key', REMINDER_TEST_TOKEN: 'pg-tx-reminder-token', ...extraEnv },
  });
}

/* Register + login one account on the booted pg server; returns the
   cookie-bearing client. */
async function makeOwner(srv, email) {
  const reg = await signup(srv.base, { name: 'Tx Sem', email, password: NV6_PASSWORD });
  assert.equal(reg.status, 201, `signup ${email} → ${reg.status}`);
  const logged = await login(srv.base, email, NV6_PASSWORD);
  assert.equal(logged.status, 200, `login ${email} → ${logged.status}`);
  return logged.client;
}

maybe('NV6: concurrent same-revision doc PUTs elect one winner', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-race@test.local');

    const created = await owner.post('/api/workspaces', { name: 'Race Ws', slug: 'race-ws' });
    assert.equal(created.status, 201, `workspace create → ${created.status}`);

    const read = await owner.get('/api/workspaces/race-ws');
    assert.equal(read.status, 200, `doc read → ${read.status}`);
    const revision = read.data.revision;
    const doc = read.data.doc;

    /* Two independent deep copies, each appending a distinct racer task. */
    const docA = structuredClone(doc);
    docA.data.tasks.push({ id: 'task-a', project: 'p1', title: 'Race alpha', desc: 'racer one' });
    const docB = structuredClone(doc);
    docB.data.tasks.push({ id: 'task-b', project: 'p1', title: 'Race beta', desc: 'racer two' });

    /* Same revision R on both PUTs — the in-process JS compare cannot
       arbitrate this race on live PostgreSQL.

       Deterministic overlap: an external connection holds `for update` on the
       workspace row while BOTH PUTs are in flight, so each tx's plain SELECT
       (READ COMMITTED, no read locks) observes revision R and both pass the
       JS compare before either UPDATE can apply — both writers are parked at
       their UPDATE on the row lock. Releasing the lock then lets them race
       for real: unfixed, the unguarded UPDATE re-applies after the winner
       commits (lost update, R+2); fixed, the revision predicate re-evaluates
       to 0 rows for the loser (409). */
    let resA;
    let resB;
    await withPg(live.url, async lockPool => {
      const lockClient = await lockPool.connect();
      try {
        await lockClient.query('begin');
        await lockClient.query('select id from workspaces where slug = $1 for update', ['race-ws']);
        const both = Promise.all([
          owner.put('/api/workspaces/race-ws', { revision, doc: docA }),
          owner.put('/api/workspaces/race-ws', { revision, doc: docB }),
        ]);
        /* Both PUTs have crossed the JS compare and are blocked at their
           UPDATE on this row lock (server round trips are sub-millisecond on
           loopback; 500 ms is orders of magnitude above the warm path). */
        await new Promise(resolve => setTimeout(resolve, 500));
        await lockClient.query('commit');
        [resA, resB] = await both;
      } finally {
        lockClient.release();
      }
    });

    const statuses = [resA.status, resB.status].sort((x, y) => x - y);
    assert.deepEqual(statuses, [200, 409], `concurrent same-revision PUTs must sort to [200, 409] (got ${statuses})`);
    const loser = resA.status === 409 ? resA : resB;
    const winner = resA.status === 200 ? resA : resB;
    assert.equal(loser.data.code, 'workspaceChanged', `the 409 body must carry code workspaceChanged (got ${loser.data.code})`);
    assert.equal(loser.data.revision, revision + 1, `the 409 body must carry the fresh revision R+1 (got ${loser.data.revision})`);
    assert.equal(winner.data.revision, revision + 1, `the 200 body must carry revision R+1 (got ${winner.data.revision})`);

    const winnerTaskId = resA.status === 200 ? 'task-a' : 'task-b';
    const absentTaskId = resA.status === 200 ? 'task-b' : 'task-a';

    await withPg(live.url, async pool => {
      const wsRes = await pool.query('select id, doc, revision from workspaces where slug = $1', ['race-ws']);
      assert.equal(wsRes.rows.length, 1, 'one stored workspace row');
      const stored = wsRes.rows[0];
      assert.equal(stored.revision, revision + 1, `the stored revision must be R+1 (got ${stored.revision})`);
      const storedTasks = JSON.parse(stored.doc).data.tasks.map(t => t.id);
      assert.ok(storedTasks.includes(winnerTaskId), `the stored doc must contain the winner's task (got [${storedTasks}])`);
      assert.ok(
        !storedTasks.includes(absentTaskId),
        `the stored doc must NOT contain the loser's task (got [${storedTasks}]) — no lost update may overwrite the winner`,
      );

      const proj = await pool.query('select task_id from task_search_projection where workspace_id = $1', [stored.id]);
      const projIds = proj.rows.map(r => r.task_id);
      assert.ok(projIds.includes(winnerTaskId), `the search projection must contain the winner's task (got [${projIds}])`);
      assert.ok(!projIds.includes(absentTaskId), `the search projection must NOT contain the loser's task (got [${projIds}])`);
      const docTaskSet = new Set(storedTasks);
      for (const id of projIds) {
        assert.ok(docTaskSet.has(id), `projection row ${id} must match a task in the stored doc`);
      }
    });
  } finally {
    await srv.stop();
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
    await adapter.run('insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      wsId,
      'tx-rollback-consistency',
      'TX rollback consistency',
      null,
      JSON.stringify(doc),
      1,
      boot,
      boot,
      0,
    ]);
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
        await adapter.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [JSON.stringify(nextDoc), Date.now(), wsId]);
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
      await adapter.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [JSON.stringify(nextDoc), Date.now(), wsId]);
      await adapter.syncTaskFts(scope, wsId, storedDoc, nextDoc);
    });

    const afterCommit = await adapter.get('select doc, revision from workspaces where id = ?', [wsId]);
    assert.equal(afterCommit.revision, 2);
    assert.equal(afterCommit.doc, JSON.stringify(nextDoc));
    const projRows = await adapter.all('select task_id from task_search_projection where workspace_id = ?', [wsId]);
    assert.deepEqual(
      projRows.map(r => r.task_id),
      ['t-new'],
      'the diff-based projection contains exactly the new task',
    );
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

maybe('NV1 adjacency edge: adjacent tx sees only committed state and a detached continuation cannot reuse a released client', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    await adapter.run('drop table if exists tx_adjacency');
    await adapter.run('create table tx_adjacency (id text primary key)');

    await adapter.tx(async () => {
      await adapter.run('insert into tx_adjacency (id) values (?)', ['committed']);
    });
    const adjacentAfterCommit = await adapter.tx(async () => adapter.all('select id from tx_adjacency order by id'));
    assert.deepEqual(
      adjacentAfterCommit.map(r => r.id),
      ['committed'],
      'an adjacent tx started right after commit sees exactly the committed state',
    );

    await assert.rejects(
      adapter.tx(async () => {
        await adapter.run('insert into tx_adjacency (id) values (?)', ['rolled-back']);
        throw new Error('adjacency-rollback');
      }),
      /adjacency-rollback/,
    );
    const adjacentAfterRollback = await adapter.tx(async () => adapter.all('select id from tx_adjacency order by id'));
    assert.deepEqual(
      adjacentAfterRollback.map(r => r.id),
      ['committed'],
      'an adjacent tx started right after rollback sees no uncommitted row',
    );

    /* Detached continuation: spawned inside the tx body's async context and
       released only AFTER the tx resolved. The inherited ambient store must
       refuse (released handle) instead of querying a released/re-leased
       client — and cannot reach a following tx's client either. */
    let releaseDetach;
    const detachGate = new Promise(resolve => {
      releaseDetach = resolve;
    });
    let detached;
    let detachedStarted = false;
    await adapter.tx(async () => {
      await adapter.run('insert into tx_adjacency (id) values (?)', ['inflight-detached']);
      detached = (async () => {
        await detachGate;
        try {
          await adapter.run('insert into tx_adjacency (id) values (?)', ['detached-write']);
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err };
        }
      })();
      detachedStarted = true;
      return 'adjacency';
    });
    assert.equal(detachedStarted, true, 'the detached continuation was spawned inside the finished tx');
    releaseDetach();
    const detachedResult = await detached;
    assert.equal(detachedResult.ok, false, 'a detached continuation must not query after the tx finished');
    assert.match(detachedResult.error.message, /ambient pg client used after transaction finished/);

    const rows = await adapter.all('select id from tx_adjacency order by id');
    assert.deepEqual(
      rows.map(r => r.id),
      ['committed', 'inflight-detached'],
      'the tx committed its own write; the detached write was refused and left no residue',
    );
  } finally {
    await adapter.close();
  }
});

maybe('NV1 empty edge: zero-write tx commits its return value and empty get/all inside a tx use the checked-out client', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    await adapter.run('drop table if exists tx_empty');
    await adapter.run('create table tx_empty (id text primary key)');

    const sentinel = await adapter.tx(async () => {
      const one = await adapter.get('select id from tx_empty where id = ?', ['missing']);
      assert.equal(one, undefined, 'empty get inside a tx returns undefined');
      const many = await adapter.all('select id from tx_empty');
      assert.deepEqual(many, [], 'empty all inside a tx returns []');
      return { sentinel: 'clean-return' };
    });
    assert.deepEqual(sentinel, { sentinel: 'clean-return' }, 'a zero-write tx commits and returns its callback value');

    const pool = adapter.pgPoolRef();
    assert.ok(pool, 'the pg pool exists after connectPg');
    assert.equal(pool.totalCount - pool.idleCount, 0, 'no client is left checked out after the empty tx');
    assert.equal(pool.waitingCount, 0, 'no client waiter is left queued');

    const follow = await adapter.tx(async () => {
      await adapter.run('insert into tx_empty (id) values (?)', ['after']);
      return 'follow-up';
    });
    assert.equal(follow, 'follow-up', 'the following tx commits and returns its value');
    const rows = await adapter.all('select id from tx_empty order by id');
    assert.deepEqual(
      rows.map(r => r.id),
      ['after'],
      'the following tx found a clean, checkable-out connection',
    );
  } finally {
    await adapter.close();
  }
});

maybe('NV1 ordering edge: module-level facade statements inside one tx run in call order on one client and stay invisible until commit', async () => {
  const live = await getLive();
  await connectPg(live);
  try {
    await adapter.run('drop table if exists tx_order');
    await adapter.run('create table tx_order (seq integer primary key, label text not null)');

    let signalStarted;
    const started = new Promise(resolve => {
      signalStarted = resolve;
    });
    let release;
    const gate = new Promise(resolve => {
      release = resolve;
    });

    const txPromise = adapter.tx(async () => {
      const pidA = (await adapter.get('select pg_backend_pid() as pid')).pid;
      await adapter.run('insert into tx_order (seq, label) values (?, ?)', [1, 'first']);
      await adapter.run('insert into tx_order (seq, label) values (?, ?)', [2, 'second']);
      await adapter.run('update tx_order set label = ? where seq = ?', ['updated', 1]);
      const inside = await adapter.all('select seq, label from tx_order order by seq');
      assert.deepEqual(
        inside,
        [
          { seq: 1, label: 'updated' },
          { seq: 2, label: 'second' },
        ],
        'in-tx facade reads observe earlier facade statements in call order',
      );
      const pidB = (await adapter.get('select pg_backend_pid() as pid')).pid;
      assert.equal(pidA, pidB, 'all facade statements in one tx ride the same checked-out client');
      signalStarted();
      await gate;
      return 'ordered';
    });

    await started;
    await withPg(live.url, async pool => {
      const res = await pool.query('select seq, label from tx_order order by seq');
      assert.deepEqual(res.rows, [], 'no in-tx statement is visible to another connection before commit');
    });
    release();
    assert.equal(await txPromise, 'ordered', 'the tx commits and returns its callback value');
    await withPg(live.url, async pool => {
      const res = await pool.query('select seq, label from tx_order order by seq');
      assert.deepEqual(
        res.rows.map(r => [r.seq, r.label]),
        [
          [1, 'updated'],
          [2, 'second'],
        ],
        'all statements become visible together only after commit',
      );
    });
  } finally {
    await adapter.close();
  }
});

maybe('NV6 idempotency edge: repeated stale replays stay 409 with zero duplicate webhook, email or index side effects', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live, {
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: '1',
    SMTP_REQUIRE_TLS: 'false',
    MAIL_FROM: 'noreply@test.local',
    APP_URL: 'http://127.0.0.1:1',
  });
  try {
    const ownerEmail = 'tx-retry-edge@test.local';
    const owner = await makeOwner(srv, ownerEmail);
    const created = await owner.post('/api/workspaces', { name: 'Retry Edge Ws', slug: 'retry-edge-ws' });
    assert.equal(created.status, 201, `workspace create → ${created.status}`);

    const recipientEmail = 'tx-retry-recipient@test.local';
    const joined = await signup(srv.base, { name: 'Tx Recipient', email: recipientEmail, password: NV6_PASSWORD });
    assert.equal(joined.status, 201, `recipient signup → ${joined.status}`);
    const invite = await owner.post('/api/workspaces/retry-edge-ws/invites', { emails: [recipientEmail], role: 'member' });
    assert.equal(invite.status, 201, `invite create → ${invite.status}`);
    const accept = await joined.client.post(`/api/invites/${inviteToken(invite.data.invites[0].url)}/accept`);
    assert.ok([200, 201].includes(accept.status), `invite accept → ${accept.status}`);

    const membersRes = await owner.get('/api/workspaces/retry-edge-ws/members');
    assert.equal(membersRes.status, 200);
    const recipientMid = membersRes.data.members.find(m => m.email === recipientEmail)?.memberId;
    assert.ok(recipientMid, 'recipient member id resolved');

    const read = await owner.get('/api/workspaces/retry-edge-ws');
    assert.equal(read.status, 200);
    const wsId = read.data.id;
    const revision = read.data.revision;
    const doc = structuredClone(read.data.doc);
    doc.data.projects.push({
      id: 'p_edge',
      key: 'EDG',
      name: 'Retry Edge Project',
      desc: '',
      status: 'active',
      private: false,
      members: [],
      teams: [],
      archived: false,
    });
    doc.data.projOrder.push('p_edge');
    doc.data.tasks.push({ id: 'task-edge', project: 'p_edge', title: 'Idempotent zephyr', desc: 'claim probe' });
    doc.data.notifs.push({
      id: 'n-edge-1',
      to: recipientMid,
      type: 'mention',
      by: 'ignored-by-pin',
      task: 'task-edge',
      project: 'p_edge',
      snippet: '@Tx Recipient ping',
      status: null,
      at: Date.now(),
      read: false,
    });

    /* One active webhook hook on the new project subscribed to task.created. */
    const hookId = 'hook-edge-1';
    await withPg(live.url, pool =>
      pool.query(
        `insert into webhook_hooks (id, workspace_id, project_id, url, secret, format, events, status, created_by, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [hookId, wsId, 'p_edge', 'https://127.0.0.1:1/hook', 'edge-secret', 'raw-json', JSON.stringify(['task.created']), 'active', 'test', Date.now()],
      ),
    );

    const snapshot = async () =>
      withPg(live.url, async pool => {
        const ws = await pool.query('select doc, revision from workspaces where id = $1', [wsId]);
        const proj = await pool.query('select task_id from task_search_projection where workspace_id = $1 order by task_id', [wsId]);
        const webhooks = await pool.query('select id, dedup_key from webhook_deliveries where workspace_id = $1 order by id', [wsId]);
        const emails = await pool.query('select id, dedup_key from email_outbox where workspace_id = $1 order by id', [wsId]);
        return {
          doc: ws.rows[0].doc,
          revision: ws.rows[0].revision,
          projIds: proj.rows.map(r => r.task_id),
          webhookKeys: webhooks.rows.map(r => r.dedup_key),
          emailKeys: emails.rows.map(r => r.dedup_key),
        };
      });

    const body = { revision, doc };
    const first = await owner.put('/api/workspaces/retry-edge-ws', body);
    assert.equal(first.status, 200, `first PUT → ${first.status}`);
    assert.equal(first.data.revision, revision + 1);

    const beforeReplay = await snapshot();
    assert.ok(beforeReplay.projIds.includes('task-edge'), 'the committed PUT indexed its task');
    assert.equal(beforeReplay.webhookKeys.length, 1, 'the committed PUT claimed exactly one webhook delivery');
    assert.ok(
      beforeReplay.webhookKeys[0].startsWith(`${hookId}:task.created:task-edge`),
      `the webhook claim is keyed on the task.created event (got ${beforeReplay.webhookKeys[0]})`,
    );
    assert.ok(beforeReplay.emailKeys.includes('notif:n-edge-1'), 'the committed PUT claimed the notification email');

    /* Repeated replays of the exact committed payload — every retry answers
       409 workspaceChanged with the fresh revision and changes nothing. */
    const assertNoSideEffects = async label => {
      const after = await snapshot();
      assert.equal(after.doc, beforeReplay.doc, `${label}: stored doc unchanged`);
      assert.equal(after.revision, beforeReplay.revision, `${label}: stored revision unchanged`);
      assert.deepEqual(after.projIds, beforeReplay.projIds, `${label}: no duplicate index rows`);
      assert.deepEqual(after.webhookKeys, beforeReplay.webhookKeys, `${label}: no duplicate webhook claim rows`);
      assert.deepEqual(after.emailKeys, beforeReplay.emailKeys, `${label}: no duplicate email claim rows`);
    };
    for (let retry = 1; retry <= 3; retry++) {
      const replay = await owner.put('/api/workspaces/retry-edge-ws', body);
      assert.equal(replay.status, 409, `replay ${retry} → 409 (got ${replay.status})`);
      assert.equal(replay.data.code, 'workspaceChanged');
      assert.equal(replay.data.revision, revision + 1, `replay ${retry} carries the fresh revision`);
      await assertNoSideEffects(`replay ${retry}`);
    }

    /* A different payload still carrying the losing revision R is refused the
       same way and applies no side effects either. */
    const staleDoc = structuredClone(doc);
    staleDoc.data.tasks.push({ id: 'task-edge-loser', project: 'p_edge', title: 'Losing zephyr', desc: 'stale writer' });
    const stale = await owner.put('/api/workspaces/retry-edge-ws', { revision, doc: staleDoc });
    assert.equal(stale.status, 409, `stale distinct payload → 409 (got ${stale.status})`);
    assert.equal(stale.data.code, 'workspaceChanged');
    assert.equal(stale.data.revision, revision + 1);
    await assertNoSideEffects('stale distinct payload');
  } finally {
    await srv.stop();
  }
});

maybe('NV6 concurrency edge: three concurrent same-revision doc PUTs elect one winner and two 409 conflicts', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-race3@test.local');
    const created = await owner.post('/api/workspaces', { name: 'Race3 Ws', slug: 'race3-ws' });
    assert.equal(created.status, 201, `workspace create → ${created.status}`);
    const read = await owner.get('/api/workspaces/race3-ws');
    assert.equal(read.status, 200);
    const revision = read.data.revision;
    const doc = read.data.doc;

    const racers = [
      { id: 'task-r1', title: 'Race3 alpha' },
      { id: 'task-r2', title: 'Race3 beta' },
      { id: 'task-r3', title: 'Race3 gamma' },
    ];
    const bodies = racers.map(racer => {
      const copy = structuredClone(doc);
      copy.data.tasks.push({ id: racer.id, project: 'p1', title: racer.title, desc: 'three-way racer' });
      return { revision, doc: copy };
    });

    let results;
    await withPg(live.url, async lockPool => {
      const lockClient = await lockPool.connect();
      try {
        await lockClient.query('begin');
        await lockClient.query('select id from workspaces where slug = $1 for update', ['race3-ws']);
        const all = Promise.all(bodies.map(body => owner.put('/api/workspaces/race3-ws', body)));
        await new Promise(resolve => setTimeout(resolve, 600));
        await lockClient.query('commit');
        results = await all;
      } finally {
        lockClient.release();
      }
    });

    const statuses = results.map(r => r.status).sort((x, y) => x - y);
    assert.deepEqual(statuses, [200, 409, 409], `three concurrent same-revision PUTs must sort to [200, 409, 409] (got ${statuses})`);
    const winners = results.filter(r => r.status === 200);
    const losers = results.filter(r => r.status === 409);
    assert.equal(winners.length, 1, 'exactly one 200 winner');
    assert.equal(winners[0].data.revision, revision + 1, 'winner returns revision R+1');
    for (const loser of losers) {
      assert.equal(loser.data.code, 'workspaceChanged', 'each loser carries code workspaceChanged');
      assert.equal(loser.data.revision, revision + 1, 'each loser carries the fresh revision R+1');
    }
    const winnerIndex = results.indexOf(winners[0]);
    const winnerTaskId = racers[winnerIndex].id;
    const loserTaskIds = racers.filter((_, i) => i !== winnerIndex).map(r => r.id);

    await withPg(live.url, async pool => {
      const wsRes = await pool.query('select id, doc, revision from workspaces where slug = $1', ['race3-ws']);
      assert.equal(wsRes.rows.length, 1);
      const stored = wsRes.rows[0];
      assert.equal(stored.revision, revision + 1, `the stored revision must be R+1 (got ${stored.revision})`);
      const storedTasks = JSON.parse(stored.doc).data.tasks.map(t => t.id);
      assert.ok(storedTasks.includes(winnerTaskId), `the stored doc must contain the winner's task ${winnerTaskId}`);
      for (const loserTaskId of loserTaskIds) {
        assert.ok(!storedTasks.includes(loserTaskId), `the stored doc must NOT contain the loser's task ${loserTaskId}`);
      }
      const proj = await pool.query('select task_id from task_search_projection where workspace_id = $1', [stored.id]);
      const projIds = proj.rows.map(r => r.task_id);
      assert.ok(projIds.includes(winnerTaskId), 'the projection contains the winner task');
      for (const loserTaskId of loserTaskIds) {
        assert.ok(!projIds.includes(loserTaskId), `the projection must NOT contain the loser task ${loserTaskId}`);
      }
      const docTaskSet = new Set(storedTasks);
      for (const id of projIds) assert.ok(docTaskSet.has(id), `projection row ${id} must match a task in the stored doc`);
    });
  } finally {
    await srv.stop();
  }
});

/* Minimal MCP JSON-RPC transport for the cross-writer live cell. */
async function pgMcpPost(base, key, session, body) {
  const res = await fetch(`${base}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${key}`,
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.status !== 200) throw new Error(`mcp post → ${res.status}: ${await res.text().catch(() => '')}`);
  const type = res.headers.get('content-type') || '';
  let data;
  if (type.includes('text/event-stream')) {
    const raw = await res.text();
    data = raw
      .split('\n')
      .filter(l => l.startsWith('data:'))
      .map(l => JSON.parse(l.slice(5).trim()))
      .find(m => m.id === body.id);
  } else {
    data = await res.json();
  }
  return { session: res.headers.get('mcp-session-id'), data };
}

maybe('NV6 cross-writer: MCP writeDoc racing a doc PUT conflicts instead of losing an update', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-xwriter-mcp@test.local');
    const created = await owner.post('/api/workspaces', { name: 'XWriter MCP Ws', slug: 'xwriter-mcp-ws' });
    assert.equal(created.status, 201);
    const first = await owner.get('/api/workspaces/xwriter-mcp-ws');
    assert.equal(first.status, 200);
    const seedDoc = structuredClone(first.data.doc);
    seedDoc.data.projects.push({
      id: 'p1',
      key: 'XP',
      name: 'Cross Writer',
      desc: '',
      status: 'active',
      private: false,
      members: [],
      teams: [],
      archived: false,
    });
    seedDoc.data.projOrder.push('p1');
    const seedPut = await owner.put('/api/workspaces/xwriter-mcp-ws', { revision: first.data.revision, doc: seedDoc });
    assert.equal(seedPut.status, 200, `project seed PUT → ${seedPut.status}`);

    const wsId = first.data.id;
    const keyRes = await owner.post('/api/keys', { label: 'pg-race', scope: 'write', workspaceId: wsId, days: 30 });
    assert.equal(keyRes.status, 201, `api key create → ${keyRes.status}`);
    const key = keyRes.data.key;
    const init = await pgMcpPost(srv.base, key, null, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'pg-tx-test', version: '0.0.0' } },
    });
    const mcpSession = init.session;
    assert.ok(mcpSession, 'mcp session id');
    await fetch(`${srv.base}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: `Bearer ${key}`,
        'mcp-session-id': mcpSession,
      },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    });

    const liveDoc = await owner.get('/api/workspaces/xwriter-mcp-ws');
    const revision = liveDoc.data.revision;
    const restDoc = structuredClone(liveDoc.data.doc);
    restDoc.data.tasks.push({ id: 'task-rest', project: 'p1', title: 'Rest racer', desc: 'rest writer' });

    const mcpTool = pgMcpPost(srv.base, key, mcpSession, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'create_task', arguments: { project: 'p1', title: 'MCP racer' } },
    }).then(({ data }) => {
      const out = data?.result;
      return { isError: !!out?.isError, text: out?.content?.[0]?.text || '' };
    });

    let restRes;
    let mcpRes;
    await withPg(live.url, async lockPool => {
      const lockClient = await lockPool.connect();
      try {
        await lockClient.query('begin');
        await lockClient.query('select id from workspaces where slug = $1 for update', ['xwriter-mcp-ws']);
        const restP = owner.put('/api/workspaces/xwriter-mcp-ws', { revision, doc: restDoc });
        await new Promise(resolve => setTimeout(resolve, 600));
        await lockClient.query('commit');
        [restRes, mcpRes] = await Promise.all([restP, mcpTool]);
      } finally {
        lockClient.release();
      }
    });

    const restOk = restRes.status === 200;
    const mcpOk = !mcpRes.isError;
    assert.equal(Number(restOk) + Number(mcpOk), 1, `exactly one cross-writer must win (rest ${restRes.status}, mcp error=${mcpRes.isError})`);
    if (!restOk) {
      assert.equal(restRes.status, 409);
      assert.equal(restRes.data.code, 'workspaceChanged');
      assert.equal(restRes.data.revision, revision + 1);
    }
    if (!mcpOk) {
      assert.match(mcpRes.text, /workspaceChanged/, `the losing MCP writer must report workspaceChanged (got ${mcpRes.text.slice(0, 120)})`);
    }
    if (restOk) assert.equal(restRes.data.revision, revision + 1);
    if (mcpOk) assert.equal(mcpRes.isError, false);

    await withPg(live.url, async pool => {
      const wsRes = await pool.query('select id, doc, revision from workspaces where slug = $1', ['xwriter-mcp-ws']);
      const stored = wsRes.rows[0];
      assert.equal(stored.revision, revision + 1, `the stored revision must be R+1 (got ${stored.revision})`);
      const storedTasks = JSON.parse(stored.doc).data.tasks;
      const hasRest = storedTasks.some(t => t.id === 'task-rest');
      const mcpTask = storedTasks.find(t => t.title === 'MCP racer');
      assert.equal(hasRest, restOk, `the REST winner's task must be persisted only when REST won (hasRest=${hasRest}, restOk=${restOk})`);
      assert.equal(!!mcpTask, mcpOk, `the MCP winner's task must be persisted only when MCP won (hasMcp=${!!mcpTask}, mcpOk=${mcpOk})`);
      const proj = await pool.query('select task_id from task_search_projection where workspace_id = $1', [stored.id]);
      const projIds = proj.rows.map(r => r.task_id);
      if (restOk) assert.ok(projIds.includes('task-rest'), 'the winning REST task is indexed');
      if (mcpOk && mcpTask) assert.ok(projIds.includes(mcpTask.id), 'the winning MCP task is indexed');
      if (!restOk) assert.ok(!projIds.includes('task-rest'), 'the losing REST task is not indexed');
      const docTaskIds = new Set(storedTasks.map(t => t.id));
      for (const id of projIds) assert.ok(docTaskIds.has(id), `projection row ${id} must match a stored task`);
    });
  } finally {
    await srv.stop();
  }
});

maybe('NV6 cross-writer: updateDoc route racing a doc PUT conflicts instead of losing an update', async () => {
  const live = await getLive();
  const srv = await bootPgServer(live);
  try {
    const owner = await makeOwner(srv, 'tx-xwriter-update@test.local');
    const created = await owner.post('/api/workspaces', { name: 'XWriter Update Ws', slug: 'xwriter-update-ws' });
    assert.equal(created.status, 201);
    const first = await owner.get('/api/workspaces/xwriter-update-ws');
    assert.equal(first.status, 200);
    const seedDoc = structuredClone(first.data.doc);
    seedDoc.data.projects.push({
      id: 'p1',
      key: 'XU',
      name: 'Cross Writer Update',
      desc: '',
      status: 'active',
      private: false,
      members: [],
      teams: [],
      archived: false,
      allowInviteGuests: false,
    });
    seedDoc.data.projOrder.push('p1');
    const seedPut = await owner.put('/api/workspaces/xwriter-update-ws', { revision: first.data.revision, doc: seedDoc });
    assert.equal(seedPut.status, 200, `project seed PUT → ${seedPut.status}`);

    const liveDoc = await owner.get('/api/workspaces/xwriter-update-ws');
    const revision = liveDoc.data.revision;
    const restDoc = structuredClone(liveDoc.data.doc);
    restDoc.data.tasks.push({ id: 'task-rest', project: 'p1', title: 'Rest racer', desc: 'rest writer' });

    let patchRes;
    let restRes;
    await withPg(live.url, async lockPool => {
      const lockClient = await lockPool.connect();
      try {
        await lockClient.query('begin');
        await lockClient.query('select id from workspaces where slug = $1 for update', ['xwriter-update-ws']);
        const patchP = owner.patch('/api/workspaces/xwriter-update-ws/projects/p1', { allowInviteGuests: true });
        const restP = owner.put('/api/workspaces/xwriter-update-ws', { revision, doc: restDoc });
        await new Promise(resolve => setTimeout(resolve, 600));
        await lockClient.query('commit');
        [patchRes, restRes] = await Promise.all([patchP, restP]);
      } finally {
        lockClient.release();
      }
    });

    const patchOk = patchRes.status === 200;
    const restOk = restRes.status === 200;
    assert.equal(Number(patchOk) + Number(restOk), 1, `exactly one updateDoc/update-doc writer must win (patch ${patchRes.status}, rest ${restRes.status})`);
    const loser = patchOk ? restRes : patchRes;
    assert.equal(loser.status, 409, `the losing updateDoc/update-doc writer must answer 409 (got ${loser.status})`);
    assert.equal(loser.data.code, 'workspaceChanged');
    assert.equal(loser.data.revision, revision + 1, 'the 409 carries the fresh revision R+1');
    const winner = patchOk ? patchRes : restRes;
    if (restOk) assert.equal(winner.data.revision, revision + 1);

    await withPg(live.url, async pool => {
      const wsRes = await pool.query('select doc, revision from workspaces where slug = $1', ['xwriter-update-ws']);
      const stored = wsRes.rows[0];
      assert.equal(stored.revision, revision + 1, `the stored revision must be R+1 (got ${stored.revision})`);
      const storedDoc = JSON.parse(stored.doc);
      const storedProject = storedDoc.data.projects.find(p => p.id === 'p1');
      assert.equal(storedProject.allowInviteGuests, patchOk, 'the updateDoc toggle is persisted only when updateDoc won');
      assert.equal(
        storedDoc.data.tasks.some(t => t.id === 'task-rest'),
        restOk,
        'the REST winner task is persisted only when REST won',
      );
    });
  } finally {
    await srv.stop();
  }
});
