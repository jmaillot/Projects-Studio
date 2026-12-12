---
phase: 173-token-gate-per-route-pins
reviewed: 2026-12-11T23:03:42Z
depth: deep
files_reviewed: 9
files_reviewed_list:
  - test/pass-token.test.mjs
  - test/token-gate-pins.test.mjs
  - test/fixtures/pass-token-gate-weakened.mjs
  - test/fixtures/pass-token-gate-wrapped.mjs
  - .planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md
  - .planning/phases/173-token-gate-per-route-pins/173-VERIFICATION.md
  - .planning/REQUIREMENTS.md
  - .planning/STATE.md
  - .github/workflows/ci.yml
findings:
  critical: 2
  warning: 7
  info: 9
  total: 18
status: issues_found
---

<!--
findings counts include the incremental plan-173-04 review appended at the end of
this file (2026-12-12): +0 critical, +1 warning, +3 info. Original plans 01-03
counts were critical 2 / warning 6 / info 6 / total 14.
-->


# Phase 173: Code Review Report

**Reviewed:** 2026-12-11T23:03:42Z
**Depth:** deep
**Files Reviewed:** 9
**Status:** issues_found

## Summary

Phase 173 is test-only (`git diff d020ea02..HEAD -- server.js` = **0 lines** — verified). The
source-tier window pins in `test/pass-token.test.mjs` are, against today's bytes, **correct and
genuinely discriminating**: I re-derived every `routeWindow()` slice against `server.js` and each of
the five windows starts at the route opener's `{`, ends at that route's own `}`, and contains no
neighbouring `pathname === '…'` opener (reminder 7549-7556, webhook 7562-7587, email 7594-7608,
scheduler 7615-7622, rotation 7627-7637, restore-probe 7645-7675). The four window regexes match the
real guard text exactly, the `!==` outlier regex matches `server.js:7646`, and the two fixtures are
genuinely server-shaped. Both suites pass (23/23, 3 consecutive runs of the live tier with zero
failures; per-spawn cost ~0.41-0.49 s). `prettier --check` is clean on all four deliverables.

What does **not** hold is the strength the artifacts claim for themselves:

1. The live tier's **email-pass "non-vacuous pass-runs proof" proves nothing beyond the gate
   opening**. The spawned server has no `SMTP_HOST`, so `MAILER.enabled === false` and
   `runEmailDeliveryPassNow` returns its zero tally at `server.js:4073` before touching the DB.
   I proved this with a seeded 30-day-old `email_outbox` row: `purged:0,due:0` under the phase's
   env, `purged:1` with `SMTP_HOST` set. So `Array.isArray(calls)` (route-local) plus
   `typeof purged === 'number'` (constant `0`) are satisfied by any route body that still returns
   the tally shape — the exact "bare response SHAPE" the file's own comment says is not a pin.
2. `routeWindow()` counts braces **lexically** (no string/comment/template awareness). One `{` left
   unbalanced inside a string literal balloons the window to 425 905 chars (rest of file) instead of
   throwing, because the walk only throws when depth never returns to zero. Today's bytes are
   balanced, so this is latent — but the docstring claims a guarantee the code does not provide, and
   only `reminder-pass` has a window-boundary assertion to catch it.
3. The two fixture files are **hard `Parsing error` for ESLint**, and `npm run lint` is a CI gate
   (`.github/workflows/ci.yml:34`). `npx eslint .` exits 1 with 5 errors; 2 of them are introduced by
   this phase.
4. `173-03-SUMMARY.md` certifies coverage the code does not contain ("unset→byte-identical 404 …
   for email-pass / backup-scheduler-pass / backup-rotation-pass / webhook-pass entry guard"), which
   is the same gap the phase's own `173-VERIFICATION.md` records as `gaps_found`. The seal artifact
   and the verification report disagree.

No product code was modified, so none of this can break production behaviour; every blocker below is
a **seal-integrity** defect — the milestone's currency is test strength, and three of these make a
green run mean less than the artifacts say it means.

## Critical Issues

### CR-01: email-pass "non-vacuous" proof is degenerate — the pass body never runs

**File:** `test/token-gate-pins.test.mjs:95-99`
**Issue:** The shared set-token server is spawned with only `EMAIL_TEST_TOKEN` / `BACKUP_TEST_TOKEN` /
`WEBHOOK_TEST_TOKEN` (`:67-69`) — no `SMTP_HOST`. `MAILER` is therefore disabled
(`server.js:1385-1401`), and `runEmailDeliveryPassNow` early-returns its zero tally at
`server.js:4073` **before** the purge and the drain. Measured (read-only probe, repo untouched):

```
A) no-SMTP env, seeded 30-day-old pending outbox row
   -> 200 {"purged":0,"due":0,"delivered":0,"failed":0,"dead":0,"skipped":0,"calls":[]}
B) SMTP_HOST=127.0.0.1 (dead port), same seed
   -> 200 {"purged":1,"due":0,"delivered":0,"failed":0,"dead":0,"skipped":0,"calls":[]}
```

So the two assertions are shape-only: `calls` is a **route-local** `const calls = []`
(`server.js:7599`, returned as `{ ...pass, calls }` at `:7607`) and `purged` is the constant `0` from
the early return. A route body rewritten to `return json(res, 200, { purged: 0, calls: [] })` — i.e.
one that no longer calls `runEmailDeliveryPass` at all — stays **green**, which is precisely the
regression the case exists to catch. The inline comment at `:92-94` ("The bare response SHAPE alone
is not a pin") and `173-03-SUMMARY.md:11,91` ("non-vacuous pass-runs proofs") both assert the
opposite of what the code demonstrates.
**Fix:** use the seam that already exists in this codebase (`test/email-outbox.test.mjs:33-41`
enables the mailer with a dead SMTP port and injects `send` through the route body), then assert a
real effect:
```js
// email server (separate startServer, so scheduler/rotation stay MAILER-free)
const srv = await startServer({
  env: {
    EMAIL_TEST_TOKEN: EMAIL,
    SMTP_HOST: '127.0.0.1', SMTP_PORT: '1', SMTP_REQUIRE_TLS: 'false',
    MAIL_FROM: 'noreply@test.local', APP_URL: 'http://app.test',
  },
});
// seed one row OLDER than the 7-day purge window
withDb(srv.dbPath, db => db.prepare(
  'insert into email_outbox (id, workspace_id, dedup_key, kind, recipient, ctx, status, attempt, next_attempt_at, created_at) values (?,?,?,?,?,?,?,?,?,?)',
).run('pin-old', 'ws-pin', 'pin-dedup', 'notif', 'to@test.local', '{}', 'pending', 0, null,
      Date.now() - 30 * 86_400_000));
const email = await call(srv.base, '/api/internal/email-pass', { headers: { 'x-email-token': EMAIL } });
assert.equal(JSON.parse(email.text).purged, 1, 'the pass BODY ran: it purged the seeded expired row');
```
If the mailer seam is deliberately out of scope, then at minimum the comment at `:92-99` and
`173-03-SUMMARY.md:11,91` must stop calling this a non-vacuous pass-runs proof.

### CR-02: both new fixtures are hard ESLint parse errors — `npm run lint` (a CI gate) fails

**File:** `test/fixtures/pass-token-gate-weakened.mjs:11`, `test/fixtures/pass-token-gate-wrapped.mjs:25`
**Issue:** Both fixtures put a `return` at module top level (inside a bare `if` block). As `.mjs`
modules that is a syntax error:
```
$ npx eslint test/fixtures/pass-token-gate-weakened.mjs test/fixtures/pass-token-gate-wrapped.mjs
  11:5  error  Parsing error: 'return' outside of function
  25:5  error  Parsing error: 'return' outside of function
$ npx eslint . ; echo $?
5 problems (5 errors)   -> exit 1
```
Two of those five errors are introduced by this phase (the other three are pre-existing, in
`test/time-timer-client.test.mjs:185,458` and `test/time-timer.test.mjs:31` — untouched files).
`.github/workflows/ci.yml:34` runs `npm run lint`, so the phase's own deliverables cannot pass the
build job. The sibling fixture `test/fixtures/pass-token-old-compare.mjs` lints cleanly because it is
a self-contained `export function` — the two new fixtures broke that pattern.
**Fix:** make the excerpt syntactically self-contained (the `routeWindow()` pins only need the
`pathname === '<path>'` opener inside the file, so a wrapper is invisible to them), and silence the
free identifiers — verified with `node --check` that an `async` wrapper fixes the TLA/`return`
problem:
```js
/* eslint-disable no-undef, no-unused-vars -- preserved server.js excerpt, never executed */
export async function __reminderRoute(pathname, method, req, res) {
  if (pathname === '/api/internal/reminder-pass' && method === 'POST') {
    ...verbatim excerpt...
  }
}
```
(`eslint-disable` is needed because `passTokenOk`/`fail`/`json`/`readJson`/`runReminderPass` are
free identifiers; a scoped `overrides` entry for `test/fixtures/**` in `eslint.config.js` is the
alternative if you prefer no file-level directives.)

## Warnings

### WR-01: webhook-pass "pass runs" proof is 100 % route-local — the pass body is unpinned

**File:** `test/token-gate-pins.test.mjs:113-119`
**Issue:** `claimed` is a route-local counter (`server.js:7570-7584`) and `calls` is the route-local
`const calls = []` (`:7567`), both spread into the response at `:7586`. Neither comes from
`runWebhookDeliveryPass`, so the assertion is satisfied by the gate opening alone — a body that
deleted the `runWebhookDeliveryPass({...})` call would keep this case green. Unlike the email pass,
`runWebhookDeliveryPass` has **no** enable-gate, so a real observable is available for free: the
spread `...pass` carries `purged`/`due` from the pass's own tally.
**Fix:** add one pass-owned assertion, e.g. `assert.equal(whBody.due, 0, 'the webhook pass body ran (its own due counter)')`
— or seed a `webhook_deliveries` row and assert `purged`/`due` like the rotation case does.

### WR-02: `routeWindow()` counts braces lexically — a brace inside any string silently rewrites every later window

**File:** `test/pass-token.test.mjs:150-160` (docstring claim at `:145-149`)
**Issue:** The walk does not skip string literals, template literals, regex literals or comments.
The docstring asserts "Braces inside the route's string literals are safe" — that is an assumption
about today's bytes, not a property of the code. Demonstrated on an in-memory copy (repo untouched):
inserting one plausible log line into the reminder body
```js
logWarn('reminder window token {');
```
grows `routeWindow(SERVER, '/api/internal/reminder-pass')` from **405 to 425 905 characters**,
swallowing email, scheduler, rotation, restore-probe and the rest of `server.js` — and it does **not**
throw, contradicting "throws loudly … the braces are unbalanced" (`:147-148`): the extra `{` is
balanced by some later closing brace at the end of the file, so the loop returns normally. The
per-route token constants (`REMINDER_TEST_TOKEN` vs `EMAIL_TEST_TOKEN`) are the only thing preventing
a cross-route false green, and the boundary assertion that would catch an overrun exists **only for
reminder-pass** (`:281-298`).
**Fix:** make the slicer literal-aware, or add the same boundary invariant for every route:
```js
for (const p of [...PASS_ROUTES.map(r => r.path), '/api/internal/reminder-pass', '/api/internal/restore-probe']) {
  const w = routeWindow(SERVER, p);
  assert.ok(w.startsWith('{') && w.endsWith('}'), `${p}: window must be brace-bounded`);
  assert.ok(w.length < 4000, `${p}: window suspiciously large (${w.length}) — brace walk overran`);
  assert.ok(!w.includes("pathname === '/api/internal/"), `${p}: window swallowed a neighbouring route`);
}
```

### WR-03: falsification witnesses duplicate the pin's regexes instead of exercising them

**File:** `test/pass-token.test.mjs:242-251` and `:263-277`
**Issue:** The reminder pin uses the literal
`/!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/` at `:166` and
`/!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/` at `:171`;
the weakened-falsification case re-types the former at `:249` and `:244`, and the reflow witness
re-types both at `:263` and `:266`. If the pin is ever tightened/loosened, the "falsification proof"
keeps testing the **old** literal and stays green while the pin it claims to validate has changed
shape — the proof silently stops being a proof. This is the duplication the file already avoids for
the other three routes (regexes built from `PASS_ROUTES` at `:197,:202`).
**Fix:** build the pin patterns once and reuse them in both the pin and the witnesses:
```js
const precheckRe = env => new RegExp(`!\\s*process\\.env\\.${env}\\s*\\|\\|`);
const callRe = (header, env) =>
  new RegExp(`!passTokenOk\\(\\s*req\\.headers\\['${header}'\\]\\s*,\\s*process\\.env\\.${env}\\s*\\)`);
```

### WR-04: SC-3 gap — unset-env byte-identity exists for 1 of 5 gates; restore-probe has no wrong-header sweep

**File:** `test/token-gate-pins.test.mjs:26-37` (only unset case), `:1-7` (file docstring claims it for every case)
**Issue:** Only `reminder-pass` is spawned with its env explicitly unset and body-compared against the
unknown path. `email-pass`, `backup-scheduler-pass`, `backup-rotation-pass` and the webhook-pass entry
guard are never spawned with their token unset, and `restore-probe` is only ever sent **foreign**
headers — never `x-restore-token: <token>x` or a missing `x-restore-token` with
`RESTORE_TEST_TOKEN` set. The file header ("unset token → 404 byte-identical … Each case") reads as
universal; it is not. This is the same gap `173-VERIFICATION.md:20-29` records as `gaps_found`.
**Fix:** one all-unset server plus one sweep, mirroring the shapes already present:
```js
test('all tokens unset: every gate 404s byte-identically to the unknown path', async () => {
  const srv = await startServer({ env: {
    REMINDER_TEST_TOKEN: undefined, EMAIL_TEST_TOKEN: undefined, BACKUP_TEST_TOKEN: undefined,
    WEBHOOK_TEST_TOKEN: undefined, RESTORE_TEST_TOKEN: undefined } });
  try {
    const unknown = await call(srv.base, UNKNOWN);
    for (const path of ['/api/internal/reminder-pass', '/api/internal/email-pass',
      '/api/internal/backup-scheduler-pass', '/api/internal/backup-rotation-pass',
      '/api/internal/webhook-pass', '/api/internal/restore-probe']) {
      const r = await call(srv.base, path);
      assert.equal(r.status, 404, path);
      assert.equal(r.text, unknown.text, `${path}: unset env must be byte-identical to an unknown path`);
    }
  } finally { await srv.stop(); }
});
```
and add `'x-restore-token'` with `undefined` / `'wrong'` / `` `${TOKENS.restore}x` `` to the matrix.

### WR-05: the SUMMARY certifies live coverage the code does not contain

**File:** `.planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md:11,44,91,159`
**Issue:** `:11` — "per-route unset→byte-identical 404 …"; `:44` — "unset env → byte-identical 404 …
for email-pass, backup-scheduler-pass, backup-rotation-pass and the webhook-pass entry guard (SC-3)";
`:91` — "**Every** gate's live behaviour pinned on the real spawned server — unset → byte-identical 404";
`:159` — "Unset→byte-identity … pinned for every internal gate". None of the four non-reminder gates
is ever spawned unset (WR-04). This file is the QUAL-01 seal input for Phase 175, so a false
coverage statement here is not cosmetic.
**Fix:** either land the missing case (WR-04) or rewrite these four lines to state exactly what is
pinned ("unset→byte-identical asserted for reminder-pass; bad-header byte-identity for the other
four; restore-probe covered by foreign-header cells only").

### WR-06: off-diagonal cell count is stated as 25 in two places; the loop executes 24

**File:** `.planning/phases/173-token-gate-per-route-pins/173-03-SUMMARY.md:60,105` vs `test/token-gate-pins.test.mjs:219-245`
**Issue:** `6 routes × 5 headers − 6 diagonal cells = 24` cells (`:238-245` skips `h === header`). The
SUMMARY states 25 twice, in the task description and in the headline achievement paragraph.
**Fix:** change both occurrences to 24 (or state the formula `6×5−6`).

## Info

### IN-01: `scanned >= 1` is vacuous when a `taskId` is supplied

**File:** `test/token-gate-pins.test.mjs:155` (message at `:155`), `server.js:5338-5341`
**Issue:** `runBackupRotationPass` sets `scanned = taskIds.length` where `taskIds = [onlyTaskId]` — so
`scanned` is `1` by construction whenever `body.taskId` is present, even if the task does not exist.
The message "rotation scanned the seeded task (scanned >= 1)" therefore overstates; the non-vacuity
comes from `tasks[0].taskId === 'rot-pin-task'` and `deleted >= 1`, which are real.
**Fix:** drop the `scanned` assertion or reword it to reflect that it is the requested-ID count.

### IN-02: header docstring claims "~5.5 s per-spawn"; measured 0.41-0.49 s

**File:** `test/token-gate-pins.test.mjs:6-7`
**Issue:** `pays the ~5.5 s per-spawn cost` — the five live cases measured `411/452/468/440/493 ms`
over three consecutive runs. A future reader budgeting the suite off this number will be wrong by an
order of magnitude.
**Fix:** replace with the measured figure or drop the number.

### IN-03: reminder-pass's armed-gate bad-header sweep asserts status only, not byte-identity

**File:** `test/token-gate-pins.test.mjs:47-52`
**Issue:** The other four routes get `assert.equal(r.text, unknown.text)` (`:88`); reminder's
missing/wrong/prefix-wrong loop asserts only `r.status === 404`. Byte-identity for reminder is
asserted solely in the env-**unset** case (`:33`). A body difference introduced only on the armed
path would go unnoticed for reminder alone.
**Fix:** add `assert.equal(r.text, unknown.text, …)` to the loop (fetch `unknown` first, as `:71` does).

### IN-04: the webhook-pass entry guard has no window-shaped source pin

**File:** `test/pass-token.test.mjs:55-87`
**Issue:** HARD-01 (carried from Phase 166) is line-shaped: `assert.equal(lines.length, 2)` plus a
single-line precheck regex. A prettier reflow of `server.js:7563` makes it red (loud, not silent) —
but it is the one gate the phase's "window-shaped, reflow-tolerant" contract does not cover, while
the 4+1 arithmetic comment (`:217-221`) claims the set is complete.
**Fix:** add `/api/internal/webhook-pass` to the window-pinned set (its window is 1052 chars and
contains a single guard), and keep HARD-01 as the count guard.

### IN-05: `call()` has no abort signal; a wedged server is only bounded by `--test-timeout`

**File:** `test/token-gate-pins.test.mjs:17-24`
**Issue:** The shared harness deliberately bounds every readiness fetch with
`AbortSignal.timeout(1000)`; this helper has none, so a hung route blocks for the full 120 s
`--test-timeout` before failing with an unhelpful timeout. Not observed in 3 runs.
**Fix:** `signal: AbortSignal.timeout(10_000)` in the `fetch` options.

### IN-06: seal bookkeeping contradicts itself

**Files:** `.planning/REQUIREMENTS.md:23,63`, `.planning/STATE.md:7-17`, `173-VERIFICATION.md:2-5`
**Issue:** `REQUIREMENTS.md` marks PIN-01 `[x]` / `Complete` while the phase's own verification is
`status: gaps_found` (5/7 must-haves). `STATE.md` says `status: verifying` with
`completed_plans: 14 / total_plans: 14`, and `state_head: cf1cecea…` while `HEAD` is `fee51c85`.
`173-03-SUMMARY.md:116` predicts "3645 tests / **3621** pass" and `:120` then asserts
"Predicted = observed on every axis" against an observed 3611 pass.
**Fix:** mark PIN-01 back to `Pending` (or record the two accepted gaps explicitly next to the
checkbox), refresh `state_head`/`status`, and correct the 3621 → 3611 typo before Phase 175 consumes
the row.

---

_Reviewed: 2026-12-11T23:03:42Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_

---

## Incremental Review — plan 173-04 (gap closure)

**Reviewed:** 2026-12-12
**Depth:** standard
**Scope:** plan 173-04 delta only — commits `dbafb008` (test/token-gate-pins.test.mjs),
`6f1ee924` (test/pass-token.test.mjs + new test/fixtures/pass-token-gate-call-rewritten.mjs),
`88221534` (docs-only SUMMARY). Plans 01–03 are covered by the 2026-12-11 section above and
are not re-reviewed here.
**Files Reviewed:** 4
**Status:** issues_found

### Delta summary

The two VERIFICATION gaps (SC-3 unset-env half + restore-probe sweep; SC-5 CALL falsification)
are genuinely closed and the artifacts are sound against today's bytes. Independently re-verified:

- Both suites pass: `node --test test/pass-token.test.mjs test/token-gate-pins.test.mjs` →
  `tests 26 / pass 26 / fail 0 / skipped 0`, exit 0 (19 + 7 = the plan's predicted per-file counts).
- New fixture lints clean: `npx eslint test/fixtures/pass-token-gate-call-rewritten.mjs` → exit 0;
  `npx prettier --check` → exit 0. `npx eslint .` → 5 errors / 0 warnings, **none** from the new
  fixture (the 2 fixture `Parsing error`s are the pre-existing CR-02 issues; `npm run lint` stays red
  and the SUMMARY correctly does not claim it green — verified `npx eslint .` exits 1).
- `startServer` undefined-stripping confirmed (`test/helpers/server.mjs:64-67`): `env: { X: undefined }`
  spawns the token ABSENT, so both new live cases assert what they say.
- The restore-probe sweep is non-vacuous: correct token + `{action:'lockRow'}` on a fresh DATA_DIR →
  `200 {"lock":{"id":1,...}}`, while missing/`wrong`/`<TOKEN>x` → `404 {"error":"Not found","code":"notFound"}`.
  A leaked gate would return 200, and the post-gate `Unknown probe action` 404 is a distinct body —
  so the sweep's 404s provably come from the gate branch.
- CALL pin discrimination confirmed: the header-first regex `.test(win)` is **false** on the new
  fixture (413-char brace window) and true on the intact wrapped fixture — the `doesNotMatch` is real.
- Fixture is never imported (read as text only); `grep -rn pass-token-gate-call-rewritten src/ server.js`
  → nothing. `server.js` diff from `d020ea02` → 0 lines; no file outside `test/` and `.planning/` changed.

No product bytes moved. The findings below are **test-strength / bookkeeping** issues, not production
risks — consistent with the phase being test-only.

### Findings table

| ID | Severity | File:Line | Summary |
|----|----------|-----------|---------|
| WR-07 | Warning | test/pass-token.test.mjs:269-276 | CALL falsification case never asserts the `passTokenOk` call is *present* — passes vacuously on a call-removed fixture that keeps `const expected` + `!expected \|\|` |
| IN-07 | Info | test/token-gate-pins.test.mjs:47-76 | All-unset live case cannot catch a dropped *precheck* (passTokenOk fails closed on unset env → still byte-identical 404); precheck-drop is caught only at source tier |
| IN-08 | Info | 173-04-SUMMARY.md:221 | Self-check claims `grep count 0`, but that line itself quotes the typos so the plan's grep prints 1 (self-match), not 0 |
| IN-09 | Info | 173-04-SUMMARY.md:88 vs 99 | Frontmatter `duration: PENDING` contradicts the Performance section's "Duration: 14 min" |

---

### WR-07: CALL falsification case does not pin the call's presence — it passes on a call-removed fixture

**File:** `test/pass-token.test.mjs:254-277`
**Issue:** The new case's three assertions are (a) `const expected = process.env.REMINDER_TEST_TOKEN;`
present, (b) `/!\s*expected\s*\|\|/` present, (c) the header-first CALL regex **absent**. None of them
requires that a `passTokenOk(...)` call is present *at all*. A fixture reduced to
`if (!expected || false) { … }` — the helper call **entirely removed** rather than rewritten — still
satisfies (a), (b) and (c) and the case stays green. Demonstrated on an in-memory copy (repo untouched):

```
(a)match=true (b)match=true (c)doesNotMatch=true => all pass on call-removed fixture: true
```

So the case proves "the header-first form is absent," not "the call is present but rewritten." The
PRECHECK falsification sibling avoids exactly this hole — it pins call-presence with
`assert.match(win, /!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/)`
(`:242-246`) precisely so the falsification is attributable to the *precheck*, not a missing call. The
CALL case lacks the symmetric "call is present (in the wrong order)" witness, so if a future edit
deletes the call from the fixture the proof silently degrades to testing nothing. Today's committed
fixture *does* carry `passTokenOk(expected, …)` (verified), so this is a robustness gap, not a current
false green.
**Fix:** add a presence assertion on the rewritten call before the `doesNotMatch`, e.g.
```js
assert.match(
  win,
  /passTokenOk\(\s*expected\s*,\s*req\.headers\['x-reminder-token'\]\s*\)/,
  'the call-rewritten fixture must STILL call passTokenOk — only the argument order is rewritten, so a red below is attributable to the CALL and not to a removed call',
);
```

### IN-07: the all-unset live case cannot fail on a dropped precheck (passTokenOk fails closed)

**File:** `test/token-gate-pins.test.mjs:47-76`
**Issue:** `passTokenOk` fails closed on an unset env (`return equal && Boolean(envValue)`,
`pass-token.mjs`), so a gate that drops only the `!process.env.<X> ||` precheck but keeps
`!passTokenOk(hdr, process.env.<X>)` still returns byte-identical 404 when the env is unset *and* when
the env is armed with a missing/wrong header. Measured on the helper directly:

```
precheck DROPPED, env unset, no header : 404 -> all-unset case stays green
precheck DROPPED, env ARMED, no header : 404 -> armed bad-header sweep stays green
```

The all-unset case (and the armed sweep) therefore catch a gate that is **removed** (a bare body would
answer 200) but not a gate whose precheck is **dropped**. That precheck-drop is the exact bypass SC-4's
PRECHECK-MISSING message exists for, and it is pinned — correctly — at the source tier
(`pass-token.test.mjs:166` etc.), so defense-in-depth holds. This is Info only: no hole, but the
live tier's discriminating scope is narrower than "every gate pinned live" may read. Worth a one-line
comment on the case stating that precheck-drift is the source tier's job, not this live case's.
**Fix:** add a comment (no code change needed) noting the live case proves *gate presence + no body
oracle*, while precheck shape is asserted by `test/pass-token.test.mjs`.

### IN-08: SUMMARY self-check line contradicts the plan's own grep acceptance criterion

**File:** `.planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md:221`
**Issue:** Line 221 reads `Bookkeeping typos from 173-03 ("3621", "25 off-diagonal") not reintroduced (grep count 0)`.
The plan's acceptance criterion is `grep -cE "3621|25 off-diagonal" 173-04-SUMMARY.md` → 0. That grep
actually prints **1** because line 221 itself contains the literals `3621` and `25 off-diagonal` (as the
quoted strings it says it did not reintroduce). The bookkeeping conclusion is correct; only the "grep
count 0" claim is self-referentially wrong.
**Fix:** reword to `… not reintroduced outside this line (the accepting grep is expected to self-match this statement)`.

### IN-09: frontmatter `duration: PENDING` contradicts the Performance section

**File:** `.planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md:88` (vs `:99`)
**Issue:** Frontmatter has `duration: PENDING` while the Performance section states `Duration: 14 min`
(`Started 2026-12-11T23:59:03Z` → `Completed 2026-12-12T00:13:03Z`). A machine reader consuming the
frontmatter (QUAL-01 / Phase 175) sees "PENDING" for a completed plan.
**Fix:** set `duration: 14 min` (or `840`) in the frontmatter to match the body.

---

_Incremental review (plan 173-04): 2026-12-12_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
_Delta findings: 0 critical / 1 warning / 3 info_
