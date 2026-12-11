/* FIXTURE ONLY — never imported by product code, never imported by any test
   that asserts behaviour. This is the /api/internal/reminder-pass window
   with the guard INTACT but REFLOWED across multiple lines (the shape
   prettier can produce when the guard outgrows its width): the if-opener
   split after `||`, the !passTokenOk(...) call wrapped onto following
   lines, the closing `)) {` split. It is SECURE — precheck present, call
   present — and kept verbatim so test/pass-token.test.mjs can prove its
   reflow-tolerance witness: the \s*-tolerant window regexes must ACCEPT
   this source (a harmless reflow must not read as a security regression,
   SC-4) while a strict single-line regex would false-negative on it. Do
   not "fix" the wrapping and do not weaken the guard — the negative twin
   (precheck dropped) lives in pass-token-gate-weakened.mjs. */
/* This fixture's multi-line shape IS the artifact under test — a prettier
   pass would collapse the call back onto one line (it fits printWidth 160)
   and destroy the witness. Kept verbatim, protected from reformatting. */
/* prettier-ignore */
if (pathname === '/api/internal/reminder-pass' && method === 'POST') {
  if (
    !process.env.REMINDER_TEST_TOKEN ||
    !passTokenOk(
      req.headers['x-reminder-token'],
      process.env.REMINDER_TEST_TOKEN
    )
  ) {
    return fail(res, 404, 'notFound', 'Not found');
  }
  const body = await readJson(req).catch(() => ({}));
  const { emitted, digests } = await runReminderPass({ now: body?.now ? new Date(body.now) : undefined });
  return json(res, 200, { emitted, digests });
}
