/* Live-HTTP pin suite for the server.js token-gated internal pass routes
   (Phase 173, PIN-01). Each case spawns a REAL server via startServer and
   proves the gate's observable behaviour: unset token → 404 byte-identical
   to an unknown path (no existence oracle), missing/wrong/prefix-wrong
   header → the same 404, correct token → the pass actually runs.
   Source-tier window pins live in test/pass-token.test.mjs (spawn-free,
   fast); this file is the live tier and pays the ~5.5 s per-spawn cost. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer, withDb } from './helpers/server.mjs';

const UNKNOWN = '/api/internal/definitely-not-a-route';

/* Bare POST with arbitrary headers; returns {status, text} so the gated 404
   body can be BYTE-compared against the unknown-path 404 (a code-only match
   would pass even if the body leaked a distinguishing field). */
async function call(base, path, { headers = {}, body = '{}' } = {}) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
  return { status: res.status, text: await res.text() };
}

test('reminder-pass: unset REMINDER_TEST_TOKEN → 404 byte-identical to an unknown path (no oracle)', async () => {
  const srv = await startServer({ env: { REMINDER_TEST_TOKEN: undefined } });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    const gated = await call(srv.base, '/api/internal/reminder-pass');
    assert.equal(unknown.status, 404, 'the unknown path must 404');
    assert.equal(gated.status, 404, 'the gated route with its env unset must 404 like any unknown route');
    assert.equal(gated.text, unknown.text, 'the gated 404 body is byte-identical to the unknown-path 404 — no existence oracle (ASVS V4)');
  } finally {
    await srv.stop();
  }
});

/* SC-3 gap closure (173-04): the unset-env half pinned for EVERY gate, not just
   reminder-pass. ONE server with all five *_TEST_TOKEN keys explicitly undefined
   (startServer strips undefined keys, so the tokens are ABSENT, never the string
   "undefined") — email-pass, backup-scheduler-pass, backup-rotation-pass, the
   webhook-pass ENTRY guard and restore-probe must each 404 with a body
   BYTE-IDENTICAL to the unknown-path 404: a status-only check would pass even if
   the body leaked a distinguishing field. reminder-pass already has its own
   unset case above and is not re-pinned here. */
test('all-unset: email/scheduler/rotation/webhook entry + restore-probe → 404 byte-identical to an unknown path (no oracle)', async () => {
  const srv = await startServer({
    env: {
      REMINDER_TEST_TOKEN: undefined,
      EMAIL_TEST_TOKEN: undefined,
      BACKUP_TEST_TOKEN: undefined,
      WEBHOOK_TEST_TOKEN: undefined,
      RESTORE_TEST_TOKEN: undefined,
    },
  });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    assert.equal(unknown.status, 404, 'the unknown path must 404');
    for (const path of [
      '/api/internal/email-pass',
      '/api/internal/backup-scheduler-pass',
      '/api/internal/backup-rotation-pass',
      '/api/internal/webhook-pass',
    ]) {
      const r = await call(srv.base, path);
      assert.equal(r.status, 404, `POST ${path} with its env unset must 404 like any unknown route`);
      assert.equal(r.text, unknown.text, `the ${path} unset-env 404 body is byte-identical to the unknown-path 404 — no existence oracle (ASVS V4)`);
    }
    const restore = await call(srv.base, '/api/internal/restore-probe');
    assert.equal(restore.status, 404, 'POST /api/internal/restore-probe with its env unset must 404 like any unknown route');
    assert.equal(restore.text, unknown.text, 'the restore-probe unset-env 404 body is byte-identical to the unknown-path 404 — no existence oracle (ASVS V4)');
  } finally {
    await srv.stop();
  }
});

/* SC-3 gap closure, second missing item (173-04): with RESTORE_TEST_TOKEN SET,
   the missing/'wrong'/correct-prefix-wrong-suffix x-restore-token shapes — the
   timing-safety leak shapes the isolation matrix never sends (it only sends
   FOREIGN headers, never a malformed version of the route's OWN header) — must
   all 404 byte-identical to the unknown path. The body carries a REAL action
   ({action:'lockRow'}) so the ONLY possible 404 cause is the header: if the gate
   leaked, the lockRow action would answer 200, not 404. restore-probe's gate is
   the plain `!==` outlier (server.js:7646) — the sweep pins that it refuses
   these shapes exactly like the passTokenOk gates refuse theirs, with the same
   'Not found' body and NOT the post-gate 'Unknown probe action' body (that
   distinction is already asserted in the isolation-matrix case below). */
test('restore-probe armed: missing/wrong/prefix-wrong x-restore-token → 404 byte-identical to an unknown path (no oracle)', async () => {
  const RESTORE = 'restore-sweep-token';
  const srv = await startServer({ env: { RESTORE_TEST_TOKEN: RESTORE } });
  try {
    /* Byte identity is per-server: re-fetch the unknown-path 404 on THIS spawn. */
    const unknown = await call(srv.base, UNKNOWN);
    assert.equal(unknown.status, 404, 'the unknown path must 404');
    for (const bad of [undefined, 'wrong', `${RESTORE}x`]) {
      const r = await call(srv.base, '/api/internal/restore-probe', {
        headers: bad === undefined ? {} : { 'x-restore-token': bad },
        body: JSON.stringify({ action: 'lockRow' }),
      });
      assert.equal(
        r.status,
        404,
        `a ${bad === undefined ? 'missing' : 'wrong/prefix-wrong'} x-restore-token with RESTORE_TEST_TOKEN armed must 404 before any action dispatch`,
      );
      assert.equal(
        r.text,
        unknown.text,
        `the restore-probe bad-header 404 body is byte-identical to the unknown-path 404 — NOT the post-gate 'Unknown probe action' body (x-restore-token: ${JSON.stringify(bad ?? null)})`,
      );
    }
  } finally {
    await srv.stop();
  }
});

test('reminder-pass: correct token runs the pass (200 with emitted/digests); missing/wrong/prefix-wrong header still 404s', async () => {
  const TOKEN = 'reminder-pin-token';
  const srv = await startServer({ env: { REMINDER_TEST_TOKEN: TOKEN } });
  try {
    const ok = await call(srv.base, '/api/internal/reminder-pass', { headers: { 'x-reminder-token': TOKEN } });
    assert.equal(ok.status, 200, 'the correct token must run runReminderPass');
    const parsed = JSON.parse(ok.text);
    assert.ok('emitted' in parsed && 'digests' in parsed, 'the pass effect is observable (emitted/digests in the body)');
    for (const bad of [undefined, 'wrong', `${TOKEN}x`]) {
      const r = await call(srv.base, '/api/internal/reminder-pass', {
        headers: bad === undefined ? {} : { 'x-reminder-token': bad },
      });
      assert.equal(r.status, 404, `a ${bad === undefined ? 'missing' : 'wrong/prefix-wrong'} x-reminder-token still 404s (${JSON.stringify(bad ?? null)})`);
    }
  } finally {
    await srv.stop();
  }
});

/* Env-shape grouping (Pattern 5): ONE server with the three independent set-token
   routes' env vars, covering (b) the bad-header sweep for all four passTokenOk
   routes reachable here and (c) the non-vacuous pass-runs proofs for email-pass,
   backup-scheduler-pass and the webhook-pass ENTRY guard. rotation's pass-runs
   proof needs a seeded task/run set, so it gets its own server below. */
test('email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry: bad headers → byte-identical 404; correct token runs each pass', async () => {
  const EMAIL = 'email-pin-token';
  const BACKUP = 'backup-pin-token';
  const WEBHOOK = 'webhook-pin-token';
  const srv = await startServer({
    env: { EMAIL_TEST_TOKEN: EMAIL, BACKUP_TEST_TOKEN: BACKUP, WEBHOOK_TEST_TOKEN: WEBHOOK },
  });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    assert.equal(unknown.status, 404, 'the unknown path must 404');

    /* (b) env SET but the header missing/wrong/correct-prefix-wrong-suffix — the
       timing-safety leak shapes — must all 404 with the SAME byte-identical body
       as the unknown path (no oracle, even when the gate is armed). scheduler and
       rotation share BACKUP_TEST_TOKEN, but each gate is asserted on ITS OWN route. */
    const sweeps = [
      ['/api/internal/email-pass', 'x-email-token', EMAIL],
      ['/api/internal/backup-scheduler-pass', 'x-backup-token', BACKUP],
      ['/api/internal/backup-rotation-pass', 'x-backup-token', BACKUP],
      ['/api/internal/webhook-pass', 'x-webhook-token', WEBHOOK],
    ];
    for (const [path, header, token] of sweeps) {
      for (const bad of [undefined, 'wrong', `${token}x`]) {
        const r = await call(srv.base, path, { headers: bad === undefined ? {} : { [header]: bad } });
        assert.equal(r.status, 404, `POST ${path} with a ${bad === undefined ? 'missing' : 'wrong/prefix-wrong'} ${header} must 404`);
        assert.equal(r.text, unknown.text, `the ${path} bad-header 404 body is byte-identical to the unknown-path 404 — no oracle (${header})`);
      }
    }

    /* (c) correct token → 200 AND the pass actually ran. The bare response SHAPE
       alone is not a pin (the empty report shapes are produced purely by the gate
       opening), so each route gets a concrete, non-vacuous observable. */
    const email = await call(srv.base, '/api/internal/email-pass', { headers: { 'x-email-token': EMAIL } });
    assert.equal(email.status, 200, 'the correct x-email-token must run runEmailDeliveryPass');
    const emailBody = JSON.parse(email.text);
    assert.ok(Array.isArray(emailBody.calls), 'email-pass ran: the pass object carries the `calls` send-seam array ({ ...pass, calls })');
    assert.equal(typeof emailBody.purged, 'number', 'email-pass ran: `purged` is the pass object’s own counter, not gate-only shape');

    /* An EMPTY scheduler firing zero IS the correct, non-vacuous pass outcome: the
       route returns `{ fired }` from runBackupSchedulerPass, and with no task
       scheduled the honest proof the sweep executed is `fired === 0` — not a vague
       `typeof fired === 'number'`. */
    const sched = await call(srv.base, '/api/internal/backup-scheduler-pass', { headers: { 'x-backup-token': BACKUP } });
    assert.equal(sched.status, 200, 'the correct x-backup-token must run runBackupSchedulerPass');
    assert.equal(JSON.parse(sched.text).fired, 0, 'an empty scheduler firing zero is the correct, non-vacuous pass outcome ({ fired })');

    /* The webhook-pass ENTRY guard behaves as its own gate: a pass object with
       `claimed`/`calls` present. (The webhook `/test` SECOND layer does NOT 404 on
       a bad x-webhook-token — it just drops the injectable seams; that structural
       gate is already covered by HARD-01 and is deliberately not re-pinned here.) */
    const wh = await call(srv.base, '/api/internal/webhook-pass', { headers: { 'x-webhook-token': WEBHOOK } });
    assert.equal(wh.status, 200, 'the correct x-webhook-token opens the webhook-pass entry guard');
    const whBody = JSON.parse(wh.text);
    assert.ok(
      'claimed' in whBody && Array.isArray(whBody.calls),
      'the webhook-pass entry guard answered with a pass object (claimed/calls present), NOT a 404',
    );
  } finally {
    await srv.stop();
  }
});

/* rotation's pass-runs proof must be NON-VACUOUS: a fresh-DATA_DIR server returns
   the gate-only shape {scanned:0,deleted:0,floorHeld:0,tasks:[]}, which proves
   nothing about runBackupRotationPass. Seed one backup_task plus nine succeeded
   backup_runs all in the SAME 'daily' bucket (explicit gfs_bucket — the stored
   column is the truth rotation reads, BKNAME-02): keep.daily=7 means the two
   OLDEST runs expire, so the report must carry scanned=1, deleted>=1 and a
   non-empty tasks[] naming this task — a genuinely-scanned rotation. */
test('backup-rotation-pass: correct token runs the pass on a seeded task (scanned >= 1, tasks non-empty) — not the vacuous empty report', async () => {
  const BACKUP = 'rotation-pin-token';
  const srv = await startServer({ env: { BACKUP_TEST_TOKEN: BACKUP } });
  try {
    const t0 = Date.now();
    withDb(srv.dbPath, db => {
      db.prepare(
        'insert into backup_tasks (id, name, scope, cron, tz, enabled, retention_daily, retention_weekly, retention_monthly, retention_yearly, next_run_at, created_at, updated_at) values (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      ).run('rot-pin-task', 'Rotation Pin', '{"kind":"instance"}', '30 2 * * *', 'Europe/Paris', 1, 7, 4, 12, 5, null, t0, t0);
      const ins = db.prepare(
        'insert into backup_runs (id, task_id, trigger, status, started_at, finished_at, filename, gfs_bucket, created_at) values (?,?,?,?,?,?,?,?,?)',
      );
      for (let i = 0; i < 9; i++) {
        const at = t0 - i * 1000; // distinct created_at values, oldest = rot-run-8
        ins.run(`rot-run-${i}`, 'rot-pin-task', 'scheduled', 'succeeded', at, at, `backup-task-rot-pin-task-${i}.tar.gz`, 'daily', at);
      }
    });
    const r = await call(srv.base, '/api/internal/backup-rotation-pass', {
      headers: { 'x-backup-token': BACKUP },
      body: JSON.stringify({ taskId: 'rot-pin-task' }),
    });
    assert.equal(r.status, 200, 'the correct x-backup-token must run runBackupRotationPass ({ scanned, deleted, floorHeld, tasks })');
    const body = JSON.parse(r.text);
    assert.ok(body.scanned >= 1, 'rotation scanned the seeded task (scanned >= 1)');
    assert.ok(
      Array.isArray(body.tasks) && body.tasks.length >= 1,
      'rotation produced a non-empty tasks[] — the pass did real work, not the gate-only empty report',
    );
    assert.equal(body.tasks[0].taskId, 'rot-pin-task', 'the scanned entry names the seeded task');
    assert.ok(body.deleted >= 1, 'the two oldest daily-bucket runs expired past keep.daily=7 — rotation actually deleted');
    assert.equal(body.floorHeld, 0, 'the floor-guard never engaged (delete set is a strict minority of the runs)');
  } finally {
    await srv.stop();
  }
});

/* SC-5 cross-route isolation matrix (RESEARCH §Cross-Route Isolation Matrix):
   ONE server with ALL FIVE tokens set — with every env var armed, the ONLY
   possible 404 cause is a wrong header (without all tokens set everything 404s
   and the case would prove nothing). The off-diagonal loop sends each route's
   header at every other route; the backup pair's shared BACKUP_TEST_TOKEN is
   the one deliberate on-diagonal coupling; rotation is proven independently
   reachable; restore-probe's post-gate behaviour is pinned via its real action.
   The seeded task keeps next_run_at in the FUTURE so the scheduler legitimately
   fires nothing — any non-empty rotation report therefore cannot be attributed
   to a scheduler run. */
test('cross-route isolation matrix: foreign headers 404 byte-identically everywhere; the backup pair shares its token deliberately; rotation passes independently of the scheduler', async () => {
  const TOKENS = {
    reminder: 'reminder-iso-token',
    email: 'email-iso-token',
    backup: 'backup-iso-token',
    webhook: 'webhook-iso-token',
    restore: 'restore-iso-token',
  };
  const srv = await startServer({
    env: {
      REMINDER_TEST_TOKEN: TOKENS.reminder,
      EMAIL_TEST_TOKEN: TOKENS.email,
      BACKUP_TEST_TOKEN: TOKENS.backup,
      WEBHOOK_TEST_TOKEN: TOKENS.webhook,
      RESTORE_TEST_TOKEN: TOKENS.restore,
    },
  });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    assert.equal(unknown.status, 404, 'the unknown path must 404');

    /* Seed one task + nine same-'daily'-bucket succeeded runs (as in the rotation
       pass-runs case) so the matrix's rotation cell can be a REAL pass, not the
       vacuous empty report. next_run_at is future → the scheduler's honest sweep
       outcome here is fired === 0. */
    const t0 = Date.now();
    withDb(srv.dbPath, db => {
      db.prepare(
        'insert into backup_tasks (id, name, scope, cron, tz, enabled, retention_daily, retention_weekly, retention_monthly, retention_yearly, next_run_at, created_at, updated_at) values (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      ).run('iso-task', 'Isolation Task', '{"kind":"instance"}', '30 2 * * *', 'Europe/Paris', 1, 7, 4, 12, 5, t0 + 86_400_000, t0, t0);
      const ins = db.prepare(
        'insert into backup_runs (id, task_id, trigger, status, started_at, finished_at, filename, gfs_bucket, created_at) values (?,?,?,?,?,?,?,?,?)',
      );
      for (let i = 0; i < 9; i++) {
        const at = t0 - i * 1000;
        ins.run(`iso-run-${i}`, 'iso-task', 'scheduled', 'succeeded', at, at, `backup-task-iso-task-${i}.tar.gz`, 'daily', at);
      }
    });

    /* [routeName, path, own header, owning token key]. The backup pair appears
       twice on purpose: scheduler and rotation SHARE BACKUP_TEST_TOKEN. */
    const ROUTES = [
      ['reminder-pass', '/api/internal/reminder-pass', 'x-reminder-token', 'reminder'],
      ['email-pass', '/api/internal/email-pass', 'x-email-token', 'email'],
      ['backup-scheduler-pass', '/api/internal/backup-scheduler-pass', 'x-backup-token', 'backup'],
      ['backup-rotation-pass', '/api/internal/backup-rotation-pass', 'x-backup-token', 'backup'],
      ['webhook-pass', '/api/internal/webhook-pass', 'x-webhook-token', 'webhook'],
      ['restore-probe', '/api/internal/restore-probe', 'x-restore-token', 'restore'],
    ];
    const HEADERS = [
      ['x-reminder-token', 'reminder'],
      ['x-email-token', 'email'],
      ['x-backup-token', 'backup'],
      ['x-webhook-token', 'webhook'],
      ['x-restore-token', 'restore'],
    ];

    /* (1) Off-diagonal negations: every FOREIGN header on every route 404s,
       byte-identical to the unknown path — one route's token cannot open
       another's gate, and the failure leaks no distinguishing body. */
    for (const [name, path, header] of ROUTES) {
      for (const [h, tokenKey] of HEADERS) {
        if (h === header) continue; // diagonal cell — asserted as a pass below
        const r = await call(srv.base, path, { headers: { [h]: TOKENS[tokenKey] } });
        assert.equal(r.status, 404, `${h} (correct ${tokenKey} token) on ${name} must 404 — one route's header cannot open another's gate`);
        assert.equal(r.text, unknown.text, `${h} on ${name} 404 body is byte-identical to the unknown-path 404 (no cross-route oracle)`);
      }
    }

    /* (3) rotation independence FIRST — rotation reaches its pass before any
       scheduler call has happened at all, so its non-empty report cannot be
       credited to a scheduler run. */
    const rot = await call(srv.base, '/api/internal/backup-rotation-pass', { headers: { 'x-backup-token': TOKENS.backup } });
    assert.equal(rot.status, 200, 'rotation reaches its pass on its own (no scheduler run preceded it)');
    const rotBody = JSON.parse(rot.text);
    assert.ok(
      rotBody.scanned >= 1 && Array.isArray(rotBody.tasks) && rotBody.tasks.length >= 1,
      'rotation produced a real report (scanned >= 1, tasks non-empty) independently',
    );

    /* (2) Backup-pair coupling — DELIBERATE, documented: the one shared env var.
       With only the x-backup-token header correct, BOTH backup routes open. */
    const sched = await call(srv.base, '/api/internal/backup-scheduler-pass', { headers: { 'x-backup-token': TOKENS.backup } });
    assert.equal(sched.status, 200, 'the backup pair shares BACKUP_TEST_TOKEN by design: scheduler opens on x-backup-token');
    assert.equal(
      JSON.parse(sched.text).fired,
      0,
      'the scheduler fired nothing (next_run_at future) — rotation’s report above was its own work, not a scheduler’s',
    );

    /* Diagonal sanity (all tokens set → these prove the server itself is sound):
       each remaining route's own header opens it. */
    const rem = await call(srv.base, '/api/internal/reminder-pass', { headers: { 'x-reminder-token': TOKENS.reminder } });
    assert.equal(rem.status, 200, 'reminder opens on its own header');
    const email = await call(srv.base, '/api/internal/email-pass', { headers: { 'x-email-token': TOKENS.email } });
    assert.equal(email.status, 200, 'email opens on its own header');
    const wh = await call(srv.base, '/api/internal/webhook-pass', { headers: { 'x-webhook-token': TOKENS.webhook } });
    assert.equal(wh.status, 200, 'webhook-pass entry guard opens on its own header');

    /* (4) restore-probe pass-runs trap: the correct token with a REAL action
       ({action:'lockRow'}) → 200 { lock }. NEVER the plain 'Not found' body and
       not a bare {} (which yields the DIFFERENT 'Unknown probe action' 404 —
       asserted separately to prove the post-gate 404 differs from the no-oracle
       404, T-173-09). */
    const lock = await call(srv.base, '/api/internal/restore-probe', {
      headers: { 'x-restore-token': TOKENS.restore },
      body: JSON.stringify({ action: 'lockRow' }),
    });
    assert.equal(lock.status, 200, 'restore-probe with the correct token and {action:"lockRow"} passes the gate AND runs a real action');
    assert.ok('lock' in JSON.parse(lock.text), 'the lockRow action answered with its { lock } shape — not a bare pass stub');
    const unknownAction = await call(srv.base, '/api/internal/restore-probe', {
      headers: { 'x-restore-token': TOKENS.restore },
      body: JSON.stringify({}),
    });
    assert.equal(unknownAction.status, 404, 'a bare body past the gate still 404s — as Unknown probe action');
    assert.notEqual(
      unknownAction.text,
      unknown.text,
      'the post-gate 404 (Unknown probe action) is a DIFFERENT body from the no-oracle 404 — false-green proof',
    );
  } finally {
    await srv.stop();
  }
});
