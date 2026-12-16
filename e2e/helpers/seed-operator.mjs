/* =====================================================================
   MED-06 fixture parity for the Playwright harness (phase 187 residue).

   Before 187, every boot stamped the ADMIN_EMAIL account as the first
   operator (D-113), and several e2e specs rely on that fixture
   (backup-console-restore-op grants instance-roles as OWNER; await-access
   promotes on its closed-gate server). The D-03 verification gate now
   refuses a password-only bootstrap account — the raw-gate contract is
   pinned in test/bootstrap-stamp.test.mjs — so the e2e harness seeds the
   fixture operator as a VERIFIED OIDC-linked account instead: the same
   end state the boot stamp used to produce, gate untouched. Mirrors
   test/helpers/server.mjs seedOperator exactly (count-guard, insert-or-
   ignore identity row, flag UPDATE); the identity row is the A1 verified
   signal, so the REAL gate would stamp this account on any later boot
   that finds no operator.

   ensureAdmin() runs during bootstrap(), BEFORE server.listen() — so the
   wait loop below normally stamps within the boot window, before any
   Playwright test can reach a promote/grant route.
   ===================================================================== */
import { DatabaseSync } from 'node:sqlite';

export function seedVerifiedOperator(dbPath, email) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('pragma busy_timeout = 5000');
    const user = db.prepare('select id from users where email = ? collate nocase').get(email);
    if (!user) return false;
    if (db.prepare('select count(*) as n from users where is_instance_admin = 1').get().n > 0) return false;
    /* A1: an oidc_identities row is the persisted verified signal —
       verified-at-link-time for the fixture operator. created_at/last_login_at
       are epoch-ms integers (server.js now()). */
    db.prepare('insert or ignore into oidc_identities (id, user_id, issuer, subject, created_at, last_login_at) values (?,?,?,?,?,?)').run(
      `e2e-fixture-${user.id}`,
      user.id,
      'https://fixture.local/oidc',
      `fixture-subject-${user.id}`,
      0,
      0,
    );
    db.prepare('update users set is_instance_admin = 1 where id = ?').run(user.id);
    return true;
  } finally {
    db.close();
  }
}

/* Poll the booting server's DB until ensureAdmin has created the account,
   then stamp it. Resolves true once seeded, false if the user never
   appeared within the budget (the caller's own readiness failure will
   surface the real problem). SQLITE_BUSY under boot concurrency is
   retried via busy_timeout above. */
export async function seedVerifiedOperatorWhenReady(dbPath, email, { budgetMs = 30_000 } = {}) {
  const deadline = Date.now() + budgetMs;
  while (Date.now() < deadline) {
    try {
      if (seedVerifiedOperator(dbPath, email)) return true;
    } catch {
      /* db file not created yet, or a transient lock — retry */
    }
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
}
