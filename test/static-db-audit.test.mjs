/* Phase 45 (D-05/D-06/D-10) — permanent static audit over server.js.
   The phase's completion gate, pinned as a test so a regression can never
   silently reintroduce a sync db call:
     (a) zero db.prepare / db.exec sites (the facade has no sync passthrough);
     (b) zero un-awaited facade calls (db.get/all/run/tx always awaited or
         returned — a raw Promise value in a conditional is the exact bug the
         Plan-03 await-hygiene wave gate existed to catch);
     (c) no NEW `collate nocase` outside the SCHEMA legacy DDL (D-10: the
         adapter's rewrite owns the dialect; callsites stay portable);
     (d) no `rowid` outside the gated legacy backfill (the invites.team →
         teams[] migration is its last reader, never ported to pg).
   Source-text scan only — no server boot, no I/O beyond reading server.js,
   so the whole suite stays far under the 120s feedback budget. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const src = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'server.js'), 'utf8');
const adapterSrc = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'db-adapter.mjs'), 'utf8');
const lineOf = index => src.slice(0, index).split('\n').length;

/* NV6 (Phase 191): slice the doc-PUT transaction — from the PUT route anchor
   to the post-tx refusal sentinel — so the pin tracks the route body only. */
const putStart = src.indexOf("if (wsMatch && method === 'PUT') {");
assert.ok(putStart !== -1, 'the workspace PUT route anchor must exist');
const sentinelIdx = src.indexOf("if (refusal.code === 'workspaceNotFound') return fail", putStart);
assert.ok(sentinelIdx !== -1, 'the post-tx workspaceNotFound sentinel must exist');
const docPutSlice = src.slice(putStart, sentinelIdx);

test('doc-PUT update carries the revision predicate before index writes (NV6)', () => {
  /* The authoritative conditional update, bound to the client revision. */
  assert.ok(
    docPutSlice.includes('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?'),
    'the doc-PUT workspace update must carry the `and revision = ?` predicate',
  );

  /* The 0-row conflict check must precede syncTaskFts and BOTH claim helpers,
     so a losing writer performs no index, webhook-claim, or email-claim
     side effects. WR-04: textual ordering alone is not control flow — the
     conflict branch must also EXIT (`return null`) before the first helper
     call; a branch that read the fresh revision and fell through would still
     satisfy `conflictIdx < helperIdx`. */
  const conflictIdx = docPutSlice.indexOf('if (upd.changes === 0)');
  assert.ok(conflictIdx !== -1, 'the doc-PUT tx must check upd.changes === 0');
  const conflictReturnIdx = docPutSlice.indexOf('return null', conflictIdx);
  assert.ok(conflictReturnIdx > conflictIdx, 'the conflict branch must return null');
  for (const helper of ['syncTaskFts(', 'enqueueWebhookDeliveries(', 'queueNotifEmails(']) {
    const helperIdx = docPutSlice.indexOf(helper);
    assert.ok(helperIdx !== -1, `${helper} must still run inside the doc-PUT tx`);
    assert.ok(conflictIdx < helperIdx, `the changes === 0 conflict check must precede ${helper}`);
    assert.ok(conflictReturnIdx < helperIdx, `the conflict branch must exit (return null) before ${helper}`);
  }

  /* The conflict path reads the FRESH revision for the 409 body. */
  assert.ok(
    docPutSlice.includes('select revision from workspaces where id = ?'),
    'the conflict branch must read the fresh revision with a module-level db.get',
  );
});

test('pg facade consults the AsyncLocalStorage ambient client (NV1, 191-01 pin)', () => {
  /* Whole-file checks: the ambient client may be declared before or after the
     pg functions. */
  assert.ok(adapterSrc.includes("import { AsyncLocalStorage } from 'node:async_hooks'"), 'db-adapter.mjs must import AsyncLocalStorage');
  /* The ambient query helper consults the ALS store, falls back to the pool
     outside a tx, and refuses a handle released after the tx finished
     (WR-01). Asserted on its own slice so a re-shape of the helper cannot
     silently drop any of the three properties. */
  const aqStart = adapterSrc.indexOf('const ambientQuery = ');
  assert.ok(aqStart !== -1, 'the ambient query helper must exist');
  const aqEnd = adapterSrc.indexOf('async function pgGet(', aqStart);
  assert.ok(aqEnd !== -1, 'pgGet must follow the ambient query helper');
  const aqSlice = adapterSrc.slice(aqStart, aqEnd);
  assert.ok(aqSlice.includes('txClient.getStore()'), 'the ambient query helper must consult the AsyncLocalStorage store');
  assert.ok(aqSlice.includes('pool.query('), 'the ambient query helper must fall back to the pool outside a tx');
  assert.ok(aqSlice.includes('store.released'), 'the ambient query helper must refuse a handle released after the tx finished (WR-01)');

  /* Each pg facade function routes through ambientQuery — none queries a pool
     directly. WR-03: each function is pinned on its OWN slice (bounded by the
     next declaration) — a cumulative slice running to the end of the facade
     would still pass if an EARLIER function regressed to pool.query while a
     later one stayed ambient. */
  const facadeStart = adapterSrc.indexOf('async function pgGet(');
  const facadeEnd = adapterSrc.indexOf('function sqliteRun(');
  assert.ok(facadeStart !== -1 && facadeEnd !== -1, 'the pg facade slice anchors must exist');
  const facadeSlice = adapterSrc.slice(facadeStart, facadeEnd);
  for (const fn of ['async function pgGet(', 'async function pgAll(', 'async function pgRun(']) {
    assert.ok(facadeSlice.includes(fn), `${fn} must exist in the facade slice`);
  }
  for (const fn of ['pgGet', 'pgAll', 'pgRun']) {
    const fnStart = adapterSrc.indexOf(`async function ${fn}(`);
    assert.ok(fnStart !== -1, `async function ${fn}( must exist`);
    const nextDecl = adapterSrc.slice(fnStart + 1).search(/\n(async function |function )/);
    assert.ok(nextDecl !== -1, `a following declaration must bound pg ${fn}`);
    const body = adapterSrc.slice(fnStart, fnStart + 1 + nextDecl);
    assert.ok(body.includes('ambientQuery('), `pg ${fn} must query through the ambient client`);
    assert.ok(!body.includes('pool.query('), `pg ${fn} must never query a pool directly`);
  }
  /* Whole-facade negative assertion: no pg facade function may touch
     pool.query — the ambient seam (or pgTx's own checked-out client) is the
     only query path. */
  assert.ok(!facadeSlice.includes('pool.query('), 'no pg facade function may query a pool directly (ambient seam only)');

  /* pgTx enters the ambient store so module-level facade calls join the tx. */
  const pgTxStart = adapterSrc.indexOf('async function pgTx(');
  const pgTxEnd = adapterSrc.indexOf('function sqliteTxScope(');
  assert.ok(pgTxStart !== -1 && pgTxEnd !== -1, 'the pgTx slice anchors must exist');
  assert.ok(adapterSrc.slice(pgTxStart, pgTxEnd).includes('txClient.run('), 'pgTx must wrap the tx body in txClient.run');
});

test('zero db.prepare / db.exec sites remain in server.js (D-05)', () => {
  const matches = [...src.matchAll(/(^|[^.a-zA-Z_.])db\.(prepare|exec)\(/g)];
  assert.equal(matches.length, 0, `sync prepare/exec sites remain at lines ${matches.map(m => lineOf(m.index)).join(', ')}`);
});

test('every db.get/all/run/tx facade call is awaited or returned (D-05)', () => {
  /* Comments are stripped first — they routinely mention db.tx() — then each
     call's collapsed prefix must end in `await` or `return`. `//` is only
     treated as a comment when not preceded by `:` (http:// URLs stay intact). */
  const code = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
  const offenders = [];
  const re = /db\.(get|all|run|tx)\(/g;
  let m;
  while ((m = re.exec(code))) {
    const prefix = code.slice(0, m.index).replace(/\s+/g, ' ');
    if (!/(await|return) $/.test(prefix)) offenders.push(`${m[0]} at line ${lineOf(m.index)}`);
  }
  assert.equal(offenders.length, 0, `un-awaited facade calls:\n${offenders.join('\n')}`);
});

test('collate nocase stays frozen at the eight sanctioned query sites (D-10 — no NEW nocase)', () => {
  /* The SCHEMA template literal (legacy DDL, kept verbatim for SQLite) plus
     eight pinned query callsites are the only sanctioned homes of
     `collate nocase`; the adapter's toPgSql rewrite owns the dialect. The
     count is frozen: any NEW nocase site must fail this test so the pg
     rewrite surface never grows silently. (7 → 8 at Phase 79: the operator
     workspace listing joins membershipsOf's `w.name collate nocase` ordering
     shape — same collation family, one deliberate new site.) */
  const start = src.indexOf('const SCHEMA');
  assert.ok(start !== -1, 'SCHEMA constant must exist');
  const schemaEnd = src.indexOf('`;', start);
  assert.ok(schemaEnd !== -1, 'SCHEMA template terminator must exist');
  const tail = src.slice(schemaEnd + 2);
  const matches = [...tail.matchAll(/collate\s+nocase/gi)];
  assert.equal(
    matches.length,
    8,
    `collate nocase count drifted (expected 8 pinned query sites): lines ${matches.map(m => lineOf(schemaEnd + 2 + m.index)).join(', ')}`,
  );
});

test('no rowid outside the gated legacy invites backfill (D-10)', () => {
  /* The backfillInvites loop (`select rowid, team from invites …`) is the
     single sanctioned rowid consumer — a SQLite-only legacy migration that is
     never ported to pg. Any other rowid use would break the pg backend. */
  const anchor = src.indexOf("'select rowid, team from invites where team is not null and teams is null'");
  assert.ok(anchor !== -1, 'the sanctioned invites-backfill rowid select must exist');
  const anchorLine = lineOf(anchor);
  const offenders = [...src.matchAll(/\browid\b/g)].filter(m => {
    const line = lineOf(m.index);
    return line < anchorLine - 4 || line > anchorLine + 4;
  });
  assert.equal(offenders.length, 0, `rowid outside the gated invites backfill at lines ${offenders.map(m => lineOf(m.index)).join(', ')}`);
});
