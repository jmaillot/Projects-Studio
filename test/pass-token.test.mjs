/* Unit suite for the passTokenOk helper (Phase 166, HARD-03 / D-04).
   The helper is the shared timing-safe compare behind the five internal
   pass routes: SHA-256 both sides, timingSafeEqual on fixed 32-byte
   digests. Deliberately asserts only observable boolean semantics —
   no length-dependent behavior may leak (same verdict for short vs long
   wrong tokens). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { passTokenOk } from '../pass-token.mjs';

test('passTokenOk: matching tokens compare equal', () => {
  assert.equal(passTokenOk('secret', 'secret'), true);
  assert.equal(passTokenOk('correct-horse-9', 'correct-horse-9'), true);
});

test('passTokenOk: wrong token compares unequal', () => {
  assert.equal(passTokenOk('wrong', 'secret'), false);
});

test('passTokenOk: undefined / empty header never throws', () => {
  assert.equal(passTokenOk(undefined, 'secret'), false);
  assert.equal(passTokenOk('', 'secret'), false);
});

test('passTokenOk: unset env never throws', () => {
  assert.equal(passTokenOk('secret', undefined), false);
});

test('passTokenOk: two empty inputs never authenticate (fail closed, MJ-01)', () => {
  assert.equal(passTokenOk(undefined, undefined), false);
  assert.equal(passTokenOk('', ''), false);
  assert.equal(passTokenOk(undefined, ''), false);
  assert.equal(passTokenOk('', undefined), false);
  // A populated token still authenticates against itself — the belt only
  // closes the empty-env hole, it does not weaken the populated case.
  assert.equal(passTokenOk('secret', 'secret'), true);
});

test('every server.js passTokenOk call site carries an env-existence precheck (MJ-01)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const sites = src
    .split('\n')
    .map((line, i) => [i + 1, line])
    .filter(([, line]) => line.includes('passTokenOk(') && !line.trim().startsWith('//'));
  assert.ok(sites.length >= 5, `expected the internal pass routes to call passTokenOk — found only ${sites.length} call site(s)`);
  for (const [ln, line] of sites) {
    assert.ok(
      /!\s*process\.env\.[A-Z_]+\s*\|\|/.test(line),
      `server.js:${ln} calls passTokenOk without the "unset env fails first" precheck — a dropped precheck + unset env would become an auth bypass`,
    );
  }
});

test('HARD-01: both WEBHOOK_TEST_TOKEN token gates compare through passTokenOk', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const lines = src
    .split('\n')
    .map((line, i) => [i + 1, line])
    .filter(([, line]) => {
      // IN-01: exclude every comment-line shape — line comments, block openers, closers, and middles.
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('*/')) return false;
      // IN-02: coarse predicate for the COUNT assertion — matches any textual call shape
      // (destructured header vars, wrapped calls), so a future third gate trips the === 2
      // pin even when it wouldn't match the strict single-line regex below.
      return line.includes('passTokenOk(') && line.includes('WEBHOOK_TEST_TOKEN');
    });
  /* Exactly two sites: the /api/internal/webhook-pass entry guard and the
     webhook /test second layer. Red-before/green-after: before the HARD-01
     swap only one such line exists. */
  assert.equal(
    lines.length,
    2,
    `expected exactly two WEBHOOK_TEST_TOKEN gates calling passTokenOk — the /api/internal/webhook-pass entry guard and the /test second layer; found ${lines.length}`,
  );
  // Strict single-line shape drives the per-site MJ-01 precheck loop (the strict regex
  // may see fewer sites than the coarse count; MJ-01's sibling pin at the top of this
  // file still covers every passTokenOk( site's precheck).
  const strictSites = lines.filter(([, line]) => /passTokenOk\(\s*req\.headers\[[^\]]+\]/.test(line));
  for (const [ln, line] of strictSites) {
    assert.ok(
      /!\s*process\.env\.WEBHOOK_TEST_TOKEN\s*\|\|/.test(line),
      `server.js:${ln} — the unset-env precheck must come FIRST on the helper call line (MJ-01) — a dropped precheck + unset env would become an auth bypass`,
    );
  }
});

test('passTokenOk: no length-dependent behavior (short vs long wrong token)', () => {
  const env = 'secret';
  const short = passTokenOk('a', env);
  const long = passTokenOk('a'.repeat(512), env);
  assert.equal(short, false);
  assert.equal(long, short); // same verdict regardless of wrong-token length
});

/* MN-02 (Phase 166 review → Phase 167 D-10): the regression must be
   DISCRIMINATING — it has to fail against the pre-166 `===` compare, not
   only pass against the current helper. `isTimingSafeCompareSource` reads a
   module source and accepts it only when BOTH sides are SHA-256 hashed,
   the comparison runs through crypto.timingSafeEqual, and neither string
   input is compared with a raw `===`/`==`/`!==`/`!=`. Run against the real
   pass-token.mjs it must accept; run against
   test/fixtures/pass-token-old-compare.mjs (the old implementation,
   preserved verbatim) it must reject — i.e. if pass-token.mjs ever
   regressed to a plain string compare, this suite goes red. */
function isTimingSafeCompareSource(src) {
  const hashesBothSides = /createHash\(\s*['"]sha256['"]\s*\)/.test(src) && /update\(String\(\s*(headerValue|envValue)/.test(src);
  const comparesDigests = /timingSafeEqual\s*\(/.test(src);
  const rawStringCompare = /(?:headerValue|envValue)\s*(?:===|!==|==|!=)\s*(?:headerValue|envValue)/.test(src);
  return hashesBothSides && comparesDigests && !rawStringCompare;
}

test('pass-token.mjs source is a timing-safe digest compare, not a raw string equality (MN-02)', () => {
  const src = fs.readFileSync(new URL('../pass-token.mjs', import.meta.url), 'utf8');
  assert.equal(
    isTimingSafeCompareSource(src),
    true,
    'pass-token.mjs must hash both sides and compare the digests with crypto.timingSafeEqual (HARD-03 / D-04)',
  );
});

test('the MN-02 predicate rejects the pre-166 === compare fixture — the regression discriminates (old-compare)', () => {
  const fixture = fs.readFileSync(new URL('./fixtures/pass-token-old-compare.mjs', import.meta.url), 'utf8');
  assert.equal(
    isTimingSafeCompareSource(fixture),
    false,
    'a plain === string compare must fail the structural predicate — with the old implementation in place this suite is red',
  );
});

/* ----------------------------------------------------------------------- *
 * Phase 173 (PIN-01) — per-route WINDOW pins. Each internal pass route
 * gets a named case that slices server.js from the route's
 * `pathname === '<path>'` opener to its MATCHING closing brace
 * (brace-depth walk, never a byte offset) and asserts the gate inside
 * that window. A prettier reflow at printWidth 160 can wrap the guard
 * across lines; a window with \s*-tolerant regexes survives it, while a
 * line-shaped assertion would false-negative and a fixed byte offset
 * could drift onto a neighbouring route (false green).
 * ----------------------------------------------------------------------- */

const SERVER = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');

/* Slice the enclosing `if (pathname === '<path>' …) { … }` block. Walks
   forward from the opener counting brace depth so a reflowed guard stays
   INSIDE the window; throws loudly if the route is gone (rename) or the
   braces are unbalanced. Braces inside the route's string literals are
   safe: every window's literals are brace-balanced before the block closes. */
function routeWindow(src, routePath) {
  const opener = src.indexOf(`pathname === '${routePath}'`);
  assert.ok(opener !== -1, `route ${routePath} not found in server.js — did the path rename? The per-route pin must follow it.`);
  const open = src.indexOf('{', opener);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open, i + 1);
  }
  throw new Error(`unbalanced braces after the ${routePath} opener — the brace walk never closed`);
}

test('reminder-pass: its own window carries the unset-env precheck THEN passTokenOk(header, env)', () => {
  const win = routeWindow(SERVER, '/api/internal/reminder-pass');
  assert.match(
    win,
    /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/,
    'reminder-pass: PRECHECK MISSING — the unset-env guard (!process.env.REMINDER_TEST_TOKEN ||) must come FIRST in the route window; a dropped precheck + unset env becomes an auth bypass',
  );
  assert.match(
    win,
    /!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/,
    "reminder-pass: CALL WRAPPED OR REWRITTEN — the guard must call passTokenOk(req.headers['x-reminder-token'], process.env.REMINDER_TEST_TOKEN) with the header FIRST and the env SECOND, inside this route's window",
  );
});

/* Phase 173 (PIN-01) — 173-02 T1: the three REMAINING single-route pass
   gates each get a named source case over their OWN brace-bounded window
   (SC-1: a red names the broken route, never a general shape check).
   Driving from this array keeps the cases consistent — adding a future
   route is a one-line edit. reminder-pass keeps its standalone case above
   (plan 01 tracer). backup-scheduler/rotation SHARE BACKUP_TEST_TOKEN but
   each pins its OWN header+env pair inside its OWN window, so one route's
   gate can never be asserted against another's (T-173-04). Regexes are
   built with new RegExp from the array fields — not four hardcoded
   near-identical copies. */
const PASS_ROUTES = [
  { label: 'email-pass', path: '/api/internal/email-pass', env: 'EMAIL_TEST_TOKEN', header: 'x-email-token' },
  { label: 'backup-scheduler-pass', path: '/api/internal/backup-scheduler-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
  { label: 'backup-rotation-pass', path: '/api/internal/backup-rotation-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
];

for (const r of PASS_ROUTES) {
  test(`${r.label}: its own window carries the unset-env precheck THEN passTokenOk(header, env)`, () => {
    const win = routeWindow(SERVER, r.path);
    assert.match(
      win,
      new RegExp(`!\\s*process\\.env\\.${r.env}\\s*\\|\\|`),
      `${r.label}: PRECHECK MISSING — the unset-env guard (!process.env.${r.env} ||) must come FIRST in the route window; a dropped precheck + unset env becomes an auth bypass`,
    );
    assert.match(
      win,
      new RegExp(`!passTokenOk\\(\\s*req\\.headers\\['${r.header}'\\]\\s*,\\s*process\\.env\\.${r.env}\\s*\\)`),
      `${r.label}: CALL WRAPPED OR REWRITTEN — the guard must call passTokenOk(req.headers['${r.header}'], process.env.${r.env}) with the header FIRST and the env SECOND, inside this route's window`,
    );
  });
}

/* Phase 173 (PIN-01) — 173-02 T2: the FIFTH case. restore-probe is a
   DELIBERATE plain-compare outlier (server.js gate is
   `req.headers['x-restore-token'] !== process.env.RESTORE_TEST_TOKEN`,
   NOT passTokenOk). This case makes the 4+1 coverage statement
   machine-checked in BOTH directions: the plain `!==` must be PRESENT
   and `passTokenOk(` must be ABSENT — if someone "uniformises" the
   outlier into a helper call, or drops the guard entirely, this goes
   red. Coverage arithmetic (SC-2), stated so "every pinned route" and
   "four unpinned routes" cannot read as a contradiction:
   4 passTokenOk single-route gates (reminder/email/backup-scheduler/
   backup-rotation) + webhook pair (2 WEBHOOK_TEST_TOKEN gates,
   shape-pinned in HARD-01 above) + 1 deliberate plain-compare outlier
   (restore-probe) = all 6 passTokenOk call sites + the 1 non-helper
   gate. */
test('restore-probe (fifth case, 4+1): the deliberate plain !== outlier stays plain — passTokenOk absent', () => {
  const win = routeWindow(SERVER, '/api/internal/restore-probe');
  assert.match(
    win,
    /!\s*process\.env\.RESTORE_TEST_TOKEN\s*\|\|\s*req\.headers\['x-restore-token'\]\s*!==\s*process\.env\.RESTORE_TEST_TOKEN/,
    "restore-probe: PLAIN COMPARE MISSING — the deliberate precheck+!== shape (!process.env.RESTORE_TEST_TOKEN || req.headers['x-restore-token'] !== process.env.RESTORE_TEST_TOKEN) must be present in the route window; a dropped guard is an auth bypass",
  );
  assert.doesNotMatch(
    win,
    /passTokenOk\(/,
    'restore-probe: OUTLIER UNIFORMISED — restore-probe must NOT call passTokenOk; it is the documented plain-compare outlier. If it now calls the helper, update this case AND the 4+1 arithmetic comment',
  );
});

test('the PRECHECK pin rejects the precheck-dropped fixture — the source pin discriminates (gate-weakened)', () => {
  const fixture = fs.readFileSync(new URL('./fixtures/pass-token-gate-weakened.mjs', import.meta.url), 'utf8');
  // The fixture is server-SHAPED: the same route window, sliced the same way.
  const win = routeWindow(fixture, '/api/internal/reminder-pass');
  // It still CALLS the helper — only the precheck is gone. This is exactly
  // the bypass shape SC-4's PRECHECK-MISSING message guards against.
  assert.match(
    win,
    /!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/,
    'the weakened fixture must keep the passTokenOk call — it weakens ONLY the precheck',
  );
  assert.doesNotMatch(
    win,
    /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/,
    'the weakened fixture DROPS the unset-env precheck — the PRECHECK pin must go red on it (falsification proof, SC-5)',
  );
});

test('the CALL WRAPPED OR REWRITTEN pin rejects the call-rewritten fixture — the source pin discriminates (gate-call-rewritten)', () => {
  const fixture = fs.readFileSync(new URL('./fixtures/pass-token-gate-call-rewritten.mjs', import.meta.url), 'utf8');
  // The fixture is server-SHAPED: the same route window, sliced the same way.
  const win = routeWindow(fixture, '/api/internal/reminder-pass');
  // (a) the rewrite shape is really in play: the env is read into a local FIRST.
  assert.match(
    win,
    /const\s+expected\s*=\s*process\.env\.REMINDER_TEST_TOKEN\s*;/,
    'the call-rewritten fixture must read the env value into a local `expected` before the call — that is the rewrite under test',
  );
  // (b) the unset-env precheck is PRESENT, in its LOCAL form (`!expected ||`,
  // not the pin's literal `!process.env.REMINDER_TEST_TOKEN ||`) — so the
  // falsification below is attributable to the CALL and not to a dropped
  // precheck. Assert only the form the fixture carries.
  assert.match(win, /!\s*expected\s*\|\|/, 'the call-rewritten fixture keeps the unset-env precheck, in its local form — the rewrite touches ONLY the call');
  // (c) the falsification proof: the exact CALL regex the per-route cases use
  // (header FIRST, env SECOND) must NOT match the env-first rewrite — if it
  // did, the pin would tolerate the very bypass shape it exists to catch.
  assert.doesNotMatch(
    win,
    /!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/,
    'CALL WRAPPED OR REWRITTEN — the call-rewritten fixture passes the env value FIRST via the local, then the header; the CALL pin must go red on it (falsification proof, SC-5)',
  );
});

test('the reflow-tolerance witness: the window regexes match the intact wrapped guard a single-line regex would miss (gate-wrapped)', () => {
  const wrapped = fs.readFileSync(new URL('./fixtures/pass-token-gate-wrapped.mjs', import.meta.url), 'utf8');
  // The fixture is server-SHAPED: the same route window, sliced the same way.
  const win = routeWindow(wrapped, '/api/internal/reminder-pass');
  // (a) it still CALLS the helper — the fixture is an intact, secure guard.
  assert.match(win, /passTokenOk\(/, 'the wrapped fixture must keep the passTokenOk call — it reflows the guard, it does not weaken it');
  // (b) the \s*-tolerant window PRECHECK+CALL regexes match across the
  // line breaks — this is the honest-positive witness (SC-4): a harmless
  // prettier reflow must NOT read as a security regression.
  assert.match(win, /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/, 'the wrapped fixture keeps the unset-env precheck — reflow must not lose it');
  assert.match(
    win,
    new RegExp(`!passTokenOk\\(\\s*req\\.headers\\['x-reminder-token'\\]\\s*,\\s*process\\.env\\.REMINDER_TEST_TOKEN\\s*\\)`),
    'the \\s*-tolerant window regex must match the reflowed-but-intact guard (SC-4: window shape, never a line shape)',
  );
  // (c) the discrimination proof: a STRICT single-line regex (same tokens,
  // literal spaces, no \s*) does NOT match — which is exactly why SC-4
  // mandates the window shape. The FALSIFICATION (negative) proof — the
  // pin going red on a genuinely weakened guard — lives on the
  // gate-weakened case above; this case only proves reflow-tolerance.
  assert.doesNotMatch(
    win,
    /!passTokenOk\(req\.headers\['x-reminder-token'\], process\.env\.REMINDER_TEST_TOKEN\)/,
    'the strict single-line regex must NOT match the wrapped fixture — if it does, the fixture is not actually reflowed and proves nothing',
  );
});

test('routeWindow is brace-bounded: the reminder window covers the full route and excludes the next route opener', () => {
  const win = routeWindow(SERVER, '/api/internal/reminder-pass');
  // (a) starts at the opener if-block's `{` — the walk begins there, not at a byte offset.
  assert.ok(win.startsWith('{') && win.endsWith('}'), 'the window must begin at the route opener’s `{` and end at its matching `}`');
  // (b) ends right after the route's OWN terminal pass return — the full body is inside the window.
  assert.match(
    win,
    /return\s+json\(\s*res,\s*200,\s*\{\s*emitted,\s*digests\s*\}\s*\);\s*\}$/,
    'the window must close immediately after the reminder-pass terminal return json(res, 200, { emitted, digests }) — the brace walk stops at the route’s own brace',
  );
  // (c) never drifts onto the NEXT route's opener — a byte-offset slice would (SC-4 false-green risk).
  assert.ok(
    !win.includes("pathname === '/api/internal/webhook-pass'"),
    'the window must NOT contain the next route (/api/internal/webhook-pass) — the brace walk must not drift forward',
  );
  // A nonexistent path fails loudly, never silently returns a wrong window.
  assert.throws(() => routeWindow(SERVER, '/api/internal/definitely-not-a-route'), 'a nonexistent route path must make routeWindow throw');
});

/* ----------------------------------------------------------------------- *
 * Phase 176 (DEBT-02) — W-3: routeWindow() only slices the
 * `pathname === '<path>'` shape. The ADM-02 route already uses
 * `pathname.match(/^…$/)` (server.js), so that limitation is pinned here
 * as CONTRACT: a match-shaped gate surfaces as the documented clear
 * throw — naming the route — never a silent wrong-window slice. The
 * slicer itself is untouched (DEBT-02: coverage widened, contract
 * unchanged).
 * ----------------------------------------------------------------------- */

test('routeWindow rejects a pathname.match-shaped gate with a clear throw (W-3)', () => {
  // The REAL ADM-02 path, not a synthetic string: the case documents the live tree.
  assert.throws(
    () => routeWindow(SERVER, '/api/admin/admission-policy'),
    /route \/api\/admin\/admission-policy not found in server\.js/,
    'a match-shaped gate must fail LOUDLY with the named route rather than silently slice the wrong bytes — this clear throw is the documented routeWindow limitation the v3.27 integration check records (W-3)',
  );
});

/* ----------------------------------------------------------------------- *
 * Phase 176 (DEBT-02) — W-4: the SEVENTH timing-safe gate
 * (server.js, /api/internal/oidc-clock) is an inline sha256 +
 * crypto.timingSafeEqual compare, OUTSIDE PIN-01's 4+1 passTokenOk
 * arithmetic — it calls neither passTokenOk nor a precheck helper, so
 * PASS_ROUTES must not gain it. Behaviourally covered by
 * test/oidc-sso.test.mjs (ungated-token 404 probe); this case gives the
 * gate its window-shaped per-route pin.
 * ----------------------------------------------------------------------- */

test('the oidc-clock route window covers the full inline sha256+timingSafeEqual gate (W-4)', () => {
  const win = routeWindow(SERVER, '/api/internal/oidc-clock');
  assert.match(
    win,
    /const\s+clockToken\s*=\s*process\.env\.OIDC_TEST_CLOCK_TOKEN\s*;/,
    'the oidc-clock window must still read the token from the OIDC_TEST_CLOCK_TOKEN env var INSIDE the route — an env read moved or removed breaks the fail-closed shape',
  );
  /* Exact-two sha256 sites (WR-03/IN-01 gap closure): a single presence
     match stays green when one hash is dropped, so the BOTH-sides claim
     is falsified by the count first, then anchored per operand. */
  const hashes = win.match(/createHash\(\s*'sha256'\s*\)/g) || [];
  assert.equal(
    hashes.length,
    2,
    'the oidc-clock gate must hash BOTH sides with exactly two createHash(sha256) sites — dropping either hash re-opens the timing side channel while a single-site match would stay green',
  );
  assert.match(
    win,
    /createHash\(\s*'sha256'\s*\)\s*\.update\(\s*String\(req\.headers\['x-oidc-clock-token'\]/,
    "one hash site consumes the REQUEST HEADER (String(req.headers['x-oidc-clock-token'] …)) — the header operand must be hashed like the env operand, never compared raw",
  );
  assert.match(
    win,
    /createHash\(\s*'sha256'\s*\)\s*\.update\(\s*String\(clockToken\)\s*\)/,
    'the other hash site consumes the ENV TOKEN (String(clockToken)) — both operands of the compare are digests, never raw strings',
  );
  assert.match(
    win,
    /crypto\.timingSafeEqual\(\s*a\s*,\s*b\s*\)/,
    'the oidc-clock digest compare must still run through crypto.timingSafeEqual — a swap to a plain comparison reintroduces response-time token-prefix leakage',
  );
  /* Guard-before-compare ordering (WR-03/IN-01 gap closure — was
     presence-only): the unset-env fail-closed guard must sit BEFORE the
     compare inside this route's window. */
  const guardAt = win.indexOf('if (clockToken)');
  const compareAt = win.indexOf('crypto.timingSafeEqual(');
  assert.ok(
    guardAt !== -1,
    'the unset-env fail-closed guard (if (clockToken)) is present in the oidc-clock window — with the env unset the route must behave as if it does not exist',
  );
  assert.ok(compareAt !== -1, 'the timingSafeEqual compare is present in the oidc-clock window');
  assert.ok(
    guardAt < compareAt,
    'the unset-env guard (if (clockToken)) must stay FIRST, strictly before the timingSafeEqual compare — a compare reached with the env unset would read undefined instead of failing closed',
  );
  assert.match(
    win,
    /fail\(\s*res,\s*404,\s*'notFound',\s*'Not found'\s*\)/,
    'an unset or wrong oidc-clock token must stay a bare 404 (notFound/Not found) — any distinguishable response becomes a token-existence oracle',
  );
  /* Both operand orders (WR-03 gap closure), anchored on comparison
     operators and built from one raw-string constant so the two
     patterns cannot drift. A bare = is deliberately NOT matched: a
     benign local read of the header (const given = req.headers[…] || '')
     is legitimate and must not red. */
  const HEADER = String.raw`req\.headers\['x-oidc-clock-token'\]`;
  assert.doesNotMatch(
    win,
    new RegExp(`${HEADER}\\s*(?:===|!==|==|!=)`),
    'oidc-clock: the header must not be compared with a plain operator (header LEFT) — req.headers[…] !== clockToken is the sibling restore-probe regression shape and must red this pin',
  );
  assert.doesNotMatch(
    win,
    new RegExp(`(?:===|!==|==|!=)\\s*${HEADER}`),
    'oidc-clock: the header must not be compared with a plain operator (header RIGHT) — clockToken === req.headers[…] reopens the timing side channel and must red this pin',
  );
});
