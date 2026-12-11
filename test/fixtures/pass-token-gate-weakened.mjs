/* FIXTURE ONLY — never imported by product code, never imported by any test
   that asserts behaviour. This is the /api/internal/reminder-pass window with
   the `!process.env.REMINDER_TEST_TOKEN ||` precheck DROPPED, kept verbatim so
   test/pass-token.test.mjs can prove its PRECHECK-MISSING source pin is
   discriminating: the predicate must REJECT this source (no unset-env guard —
   a dropped precheck + unset env becomes an auth bypass) while ACCEPTING the
   real server.js window. Do not "fix" it by restoring the precheck — it is
   the bug, preserved. */
if (pathname === '/api/internal/reminder-pass' && method === 'POST') {
  if (!passTokenOk(req.headers['x-reminder-token'], process.env.REMINDER_TEST_TOKEN)) {
    return fail(res, 404, 'notFound', 'Not found');
  }
  const body = await readJson(req).catch(() => ({}));
  const { emitted, digests } = await runReminderPass({ now: body?.now ? new Date(body.now) : undefined });
  return json(res, 200, { emitted, digests });
}
