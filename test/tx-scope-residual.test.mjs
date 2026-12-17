/* =====================================================================
   IN-03 static contract (190-REVIEW gap closure, plan 190-16) — red-first.

   The review found the WR-01-class transaction-scope defect still present
   in five PRE-EXISTING db.tx bodies: module-level `db.run` writes and
   default-scope `updateDoc` calls escape the checked-out transaction on
   PostgreSQL (they ride the pool outside the tx), and `MCP.emit` fired
   inside/before commit can leak uncommitted state. Like the F15 cells in
   test/membership.test.mjs, no HTTP interleaving on the SQLite backend can
   separate these trees, so the differential is pinned at the source: each
   block is sliced by unique literal anchors (never fixed line numbers —
   they shift with every plan) and must thread `scope` into every SQL write
   (`scope.run`) and every doc edit (`updateDoc(..., { scope, emit: false })`),
   then fire its `workspace-changed` emit only after the tx resolves on the
   success path.

   Residual (documented, intentionally NOT pinned here): `emitWebhookEvent`
   and `queueNotifEmails` remain module-db fail-absent helpers inside the
   reminder tx — their internals are out of scope for this plan.
   ===================================================================== */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../server.js', import.meta.url), 'utf8');

test('IN-03: pre-existing db.tx bodies thread the tx scope and emit after commit', () => {
  /* ---------- reminder claim tx (T-27-03) ---------- */
  const remStart = source.indexOf('/* T-27-03: claim + append commit together or not at all. */');
  assert.ok(remStart !== -1, 'the reminder claim anchor exists');
  const remEndMarker = 'emitted.push(notif);';
  const remEnd = source.indexOf(remEndMarker, remStart);
  assert.ok(remEnd !== -1, 'the reminder block end marker exists');
  const rem = source.slice(remStart, remEnd + remEndMarker.length);

  assert.ok(rem.includes('await db.tx(async scope => {'), 'the reminder tx opens with a scoped callback');
  assert.ok(
    rem.includes("const r = await scope.run('insert or ignore into reminders_sent"),
    'the dedup claim rides the tx scope (const r binding kept — r.changes is read next)',
  );
  assert.equal([...rem.matchAll(/scope\.run\(/g)].length, 1, 'the reminder tx has exactly one scope.run (the dedup insert) — IN-03');
  assert.equal([...rem.matchAll(/await db\.run\(/g)].length, 0, 'the reminder tx has zero module-level db.run writes — IN-03');
  assert.equal([...rem.matchAll(/db\.tx\(async \(\) => \{/g)].length, 0, 'the reminder tx never opens scope-less — IN-03');
  assert.match(
    rem,
    /updateDoc\(\s*ws\.id,\s*d => \{[\s\S]*?\},\s*\{ scope, emit: false \},?\s*\)/,
    'the notif append rides the tx scope with the emit deferred — IN-03',
  );
  const claimedIdx = rem.indexOf('if (!claimed) continue;');
  assert.ok(claimedIdx !== -1, 'the claim guard survives');
  const remEmits = [...rem.matchAll(/MCP\.emit\(ws\.id, 'workspace-changed'\);/g)];
  assert.equal(remEmits.length, 1, 'the reminder emits workspace-changed exactly once — IN-03');
  assert.ok(remEmits[0].index > claimedIdx, 'the reminder emit fires after the claim guard (post-tx, success path only) — IN-03');

  /* ---------- group-sync removal tx ---------- */
  const gsStart = source.indexOf('/* Mirror the member-DELETE route tx shape');
  assert.ok(gsStart !== -1, 'the group-sync removal anchor exists');
  const gsEnd = source.indexOf('\n            continue;', gsStart);
  assert.ok(gsEnd !== -1, 'the group-sync block continue exists');
  const gs = source.slice(gsStart, gsEnd);

  assert.ok(gs.includes('await db.tx(async scope => {'), 'the group-sync tx opens with a scoped callback');
  assert.equal([...gs.matchAll(/await db\.run\(/g)].length, 0, 'the group-sync tx has zero module-level db.run writes — IN-03');
  assert.equal([...gs.matchAll(/db\.tx\(async \(\) => \{/g)].length, 0, 'the group-sync tx never opens scope-less — IN-03');
  assert.equal(
    [...gs.matchAll(/scope\.run\(/g)].length,
    3,
    'all three group-sync writes (memberships delete, team_members delete, audit insert) ride the tx scope — IN-03',
  );
  assert.match(
    gs,
    /updateDoc\(\s*wsId,\s*doc => stripMember\(doc, existing\.member_id, row\.id\),\s*\{ scope, emit: false \},?\s*\)/,
    'the doc stripMember rides the tx scope with the emit deferred — IN-03',
  );
  const gsTxClose = gs.indexOf('});', gs.indexOf('await db.tx(async scope => {'));
  assert.ok(gsTxClose !== -1, 'the group-sync tx closes');
  const gsEmits = [...gs.matchAll(/MCP\.emit\(wsId, 'workspace-changed'\);/g)];
  assert.equal(gsEmits.length, 1, 'the group-sync removal emits workspace-changed exactly once — IN-03');
  assert.ok(gsEmits[0].index > gsTxClose, 'the group-sync emit fires after the tx resolves — IN-03');
  const gsContinueIdx = source.indexOf('continue;', gsStart + gsTxClose);
  assert.ok(gsContinueIdx !== -1 && gsStart + gsEmits[0].index < gsContinueIdx, 'the group-sync emit fires before the loop continue — IN-03');

  /* ---------- three project route txs ---------- */
  const slices = [
    {
      name: 'project PATCH (wsProjectMatch)',
      start: source.indexOf('const wsProjectMatch = pathname.match('),
      endMarker: 'const projectTargetOf',
    },
    {
      name: 'project members POST (wsProjectMembersMatch)',
      start: source.indexOf('const wsProjectMembersMatch = pathname.match('),
      endMarker: 'const wsProjectMemberMatch = pathname.match(',
    },
    {
      name: 'project member DELETE (wsProjectMemberMatch)',
      start: source.indexOf('const wsProjectMemberMatch = pathname.match('),
      endMarker: 'const adminRevokeMatch = pathname.match(',
    },
  ];
  for (const { name, start, endMarker } of slices) {
    assert.ok(start !== -1, `${name}: start anchor exists`);
    const end = source.indexOf(endMarker, start);
    assert.ok(end !== -1 && end > start, `${name}: end anchor exists`);
    const block = source.slice(start, end);

    assert.ok(block.includes('await db.tx(async scope => {'), `${name}: tx opens with a scoped callback`);
    assert.equal([...block.matchAll(/await db\.run\(/g)].length, 0, `${name}: zero module-level db.run writes — IN-03`);
    assert.equal([...block.matchAll(/db\.tx\(async \(\) => \{/g)].length, 0, `${name}: tx never opens scope-less — IN-03`);
    assert.equal([...block.matchAll(/scope\.run\(/g)].length, 0, `${name}: no direct scope.run (the doc edit is the only write) — IN-03`);
    assert.equal([...block.matchAll(/updateDoc\(/g)].length, 1, `${name}: exactly one updateDoc call — IN-03`);
    assert.match(
      block,
      /updateDoc\(\s*ctx\.ws\.id,\s*(async )?doc => \{[\s\S]*?\},\s*\{ scope, emit: false \},?\s*\)/,
      `${name}: the doc edit rides the tx scope with the emit deferred — IN-03`,
    );
    const catchIdx = block.indexOf('catch (err)');
    assert.ok(catchIdx !== -1, `${name}: the projectNotFound catch survives`);
    const logInfoIdx = block.indexOf('logInfo(');
    assert.ok(logInfoIdx !== -1, `${name}: the success-path logInfo survives`);
    const emits = [...block.matchAll(/MCP\.emit\(ctx\.ws\.id, 'workspace-changed'\);/g)];
    assert.equal(emits.length, 1, `${name}: exactly one workspace-changed emit — IN-03`);
    assert.ok(emits[0].index > catchIdx, `${name}: the emit sits after the catch (the 404 projectNotFound path never emits) — IN-03`);
    assert.ok(emits[0].index < logInfoIdx, `${name}: the emit sits before the success logInfo — IN-03`);
  }
});
