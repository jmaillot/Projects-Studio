/* Armed-boot operator stamp regression (phase 187 plan 02, MED-06): the boot
   stamp refuses an unverified ADMIN_EMAIL — verification precedes promotion
   (D-03/D-04). The persisted verified signal is an oidc_identities row for the
   matching user (Assumption A1: rows are only inserted on verified paths,
   server.js ~8058/8061/8088 — `canLink && verifiedEmail` link gate and the JIT
   `verifiedEmail` gate — so row presence means "verified at link time", the
   best persisted approximation of D-03's claim discipline). Password-only
   accounts are NEVER auto-stamped: the documented manual
   `is_instance_admin = 1` DB update (D-114) stays the fallback, and refusal
   never halts boot (D-04). Red-first: the password-only refusal assertion
   fails against the pre-fix unconditional stamp.

   Isolation (Pitfall 7): one fresh server process + dataDir per case so
   ADMIN_EMAIL handling and the `is_instance_admin` count-guard state are
   explicit per test; reboots reuse an explicit dataDir and reset
   `is_instance_admin = 0` first so the count-guard stays active. Every server
   here passes `seedOperator: false` — this suite tests the RAW gate, so the
   harness's verified-fixture operator seed (helpers/server.mjs, MED-06
   fixture parity) must stay out of the way. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { ADMIN, startServer, withDb } from './helpers/server.mjs';

const dirs = [];

const mkDir = label => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `projects-stamp-${label}-`));
  dirs.push(dir);
  return dir;
};

after(async () => {
  for (const dir of dirs) {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

const flagCount = dbPath => withDb(dbPath, db => db.prepare('select count(*) as n from users where is_instance_admin = 1').get()).n;
/* Plain shapes: node:sqlite returns null-prototype rows, which trip
   deepStrictEqual's prototype check — map to plain objects/numbers. */
const userFlags = dbPath =>
  withDb(dbPath, db => db.prepare('select email, is_instance_admin from users order by email').all()).map(r => ({
    email: String(r.email),
    flag: Number(r.is_instance_admin),
  }));

/* MED-06a (D-03/D-04): the boot-created ADMIN_EMAIL account is password-only
   (ensureAdmin), so the stamp must REFUSE it — no promotion, the warning names
   the unverified reason plus the D-114 manual path, and boot continues.
   RED pre-fix: the unconditional stamp promotes it (flag 1 ≠ 0). */
test('password-only ADMIN_EMAIL match is refused at boot; warning names the reason (MED-06a)', async () => {
  const server = await startServer({ dataDir: mkDir('password-only'), seedOperator: false });
  try {
    /* startServer resolved readiness → boot completed (D-04: refusal never
       halts startup). Prove the server still serves after bootstrap. */
    const cfg = await fetch(`${server.base}/api/config`, { headers: { connection: 'close' } });
    assert.equal(cfg.status, 200, 'boot continues after the refusal (D-04)');

    assert.equal(flagCount(server.dbPath), 0, 'password-only ADMIN_EMAIL is NEVER auto-stamped (D-03)');
    assert.deepEqual(userFlags(server.dbPath), [{ email: ADMIN.email, flag: 0 }]);
    const out = server.output();
    assert.match(out, /\[bootstrap\] no operator flagged/, 'refusal logged with the existing prefix style');
    assert.match(out, /unverified/, 'warning names the unverified reason');
    assert.match(out, /password-only/, 'warning identifies the account shape');
    assert.match(out, /is_instance_admin=1 manually/, 'warning cites the D-114 manual fallback path');
  } finally {
    await server.stop();
  }
});

/* MED-06b: an ADMIN_EMAIL match that DOES carry an oidc_identities row is
   stamped (A1: row presence ⟹ verified at link time). The DB is reseeded by
   hand between the two boots because the first boot's stamp decision sees the
   password-only account; resetting the flag keeps the count-guard active
   (Pitfall 7). */
test('ADMIN_EMAIL matching an OIDC-linked account is stamped (MED-06b)', async () => {
  const dir = mkDir('oidc-linked');
  const first = await startServer({ dataDir: dir, seedOperator: false });
  await first.stop();

  const dbPath = path.join(dir, 'projects.db');
  withDb(dbPath, db => {
    db.exec('update users set is_instance_admin = 0');
    const owner = db.prepare('select id from users where email = ?').get(ADMIN.email);
    assert.ok(owner, 'bootstrap owner row exists');
    /* Verified-at-link-time signal (A1): insert only what the verified OIDC
       link path would have inserted. */
    db.prepare('insert into oidc_identities (id, user_id, issuer, subject, created_at, last_login_at) values (?,?,?,?,?,?)').run(
      `stamp-test-${owner.id}`,
      owner.id,
      'https://stamp.test/issuer',
      'stamp-subject-1',
      '2026-12-15T00:00:00Z',
      '2026-12-15T00:00:00Z',
    );
  });

  const second = await startServer({ dataDir: dir, seedOperator: false });
  try {
    assert.equal(flagCount(second.dbPath), 1, 'the verified (OIDC-linked) match is stamped');
    assert.deepEqual(userFlags(second.dbPath), [{ email: ADMIN.email, flag: 1 }]);
  } finally {
    await second.stop();
  }
});

/* MED-06c (D-04): ADMIN_EMAIL naming a valid email with no users row (the DB
   already has users, so ensureAdmin skips creation) → refusal names the
   missing-row reason and the D-114 fallback; boot continues and serves. */
test('no users row matching ADMIN_EMAIL refuses and boot continues (MED-06c)', async () => {
  const dir = mkDir('no-match');
  const first = await startServer({ dataDir: dir, seedOperator: false });
  await first.stop();
  withDb(path.join(dir, 'projects.db'), db => db.exec('update users set is_instance_admin = 0'));

  const second = await startServer({ dataDir: dir, seedOperator: false, env: { ADMIN_EMAIL: 'ghost@test.local' } });
  try {
    const cfg = await fetch(`${second.base}/api/config`, { headers: { connection: 'close' } });
    assert.equal(cfg.status, 200, 'boot continues after the refusal (D-04)');
    assert.equal(flagCount(second.dbPath), 0, 'nothing stamped when no row matches');
    const out = second.output();
    assert.match(out, /\[bootstrap\] no operator flagged/, 'refusal logged with the existing prefix style');
    assert.match(out, /no users row matches ADMIN_EMAIL/, 'warning names the missing-row reason');
    assert.match(out, /is_instance_admin=1 manually/, 'warning cites the D-114 manual fallback path');
  } finally {
    await second.stop();
  }
});

/* The count-guard still short-circuits: with an operator already flagged, a
   later boot (even with a non-matching ADMIN_EMAIL) never runs the gate — the
   flag is untouched and no refusal is logged (D-114: reassignment stays a
   manual DB update). */
test('a previously stamped operator short-circuits the whole gate', async () => {
  const dir = mkDir('count-guard');
  const first = await startServer({ dataDir: dir, seedOperator: false });
  await first.stop();

  const dbPath = path.join(dir, 'projects.db');
  withDb(dbPath, db => db.exec(`update users set is_instance_admin = 1 where email = '${ADMIN.email}'`));

  const second = await startServer({ dataDir: dir, seedOperator: false, env: { ADMIN_EMAIL: 'ghost@test.local' } });
  try {
    assert.deepEqual(userFlags(second.dbPath), [{ email: ADMIN.email, flag: 1 }]);
    assert.equal(/\[bootstrap\] no operator flagged/.test(second.output()), false, 'the gate short-circuited — no refusal logged when an operator exists');
  } finally {
    await second.stop();
  }
});
