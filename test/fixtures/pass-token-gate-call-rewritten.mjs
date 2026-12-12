/* eslint-disable no-undef -- preserved server.js excerpt, never executed */
/* FIXTURE ONLY — never imported by product code, never imported by any test
   that asserts behaviour. This is the /api/internal/reminder-pass window with
   the `passTokenOk(...)` CALL REWRITTEN: the env value is read into a local
   `expected` BEFORE the call, then `!passTokenOk(expected,
   req.headers['x-reminder-token'])` — the env-first/header-second argument
   order the CALL-WRAPPED-OR-REWRITTEN pin forbids. The unset-env precheck is
   KEPT, in its local form (`!expected ||`), so a red is attributable to the
   rewrite alone. Kept verbatim so test/pass-token.test.mjs can prove that pin
   is discriminating: the CALL predicate must REJECT this source while
   ACCEPTING the real server.js reminder-pass window. Do not fix it — it is
   the rewrite, preserved. */
export async function __reminderRoute(pathname, method, req, res) {
  if (pathname === '/api/internal/reminder-pass' && method === 'POST') {
    const expected = process.env.REMINDER_TEST_TOKEN;
    if (!expected || !passTokenOk(expected, req.headers['x-reminder-token'])) {
      return fail(res, 404, 'notFound', 'Not found');
    }
    const body = await readJson(req).catch(() => ({}));
    const { emitted, digests } = await runReminderPass({ now: body?.now ? new Date(body.now) : undefined });
    return json(res, 200, { emitted, digests });
  }
}
