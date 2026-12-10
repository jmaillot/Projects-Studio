---
phase: 169-webhook-hardening-broken-windows-disposition
reviewed: 2026-12-10T16:03:13Z
depth: standard
files_reviewed: 3
files_reviewed_list:
  - server.js
  - test/webhook-routes.test.mjs
  - test/pass-token.test.mjs
findings:
  critical: 0
  warning: 2
  info: 6
  total: 8
verdict: ship-with-warnings
status: issues_found
---

# Phase 169: Code Review Report

**Reviewed:** 2026-12-10T16:03:13Z
**Depth:** standard
**Files Reviewed:** 3 (`server.js`, `test/webhook-routes.test.mjs`, `test/pass-token.test.mjs`)
**Scope:** the two product commits of plan 169-01 — `a6764d75` (`server.js` /test gate
swap) and `cf2d7a49` (the two `HARD-01:` pins). Plan 169-02 touched `.planning/` only and
is out of review scope.
**Status:** issues_found

## Summary

The swap itself is correct. `server.js:9512-9513` now rejects through
`!process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'],
process.env.WEBHOOK_TEST_TOKEN)` — env precheck first, exactly the shape of the five
precedent gates at `:7237/:7250/:7282/:7303/:7315` — and `const tokenOk =
!testTokenRejected` keeps the three override gates (`:9514-9516`) byte-identical. I traced
the old and new expressions across every reachable input class: env unset, env set +
header absent, env set + wrong header, env set + matching header, duplicated header (Node
joins to a comma string → hashed, never matches). Truthiness is identical in all of them,
so no authorization outcome moved, and there is no bypass: the env var is read twice from
the same `process.env` inside one synchronous statement, and `passTokenOk` (`String()`
coercion + `equal && Boolean(envValue)`) cannot authenticate an empty pair even if the
call-site precheck were dropped. Timing-safety of the compare is also correct: SHA-256 on
both sides to a fixed 32-byte digest, then `crypto.timingSafeEqual`; the short-circuit is
a deployment constant, never request-dependent. `grep -c 'passTokenOk(' server.js` = 6 at
HEAD vs 5 at the plan's base (`014ccd24`); the 5→6 delta is exactly this one site.

Both pins are load-bearing, but in different directions, and I verified the distinction from
git rather than trusting the SUMMARY. Case B is the red-before pin: at
`014ccd24` only **1** server.js line carries both `passTokenOk(` and
`WEBHOOK_TEST_TOKEN`, so `=== 2` fails before the swap. Case A is *not* red-before and is
not meant to be — the old inline `===` (`014ccd24:server.js:9511`) also refused the
overrides for a wrong or absent token, so its assertion set is green on both sides of the
change; it pins the behaviour against a future always-true regression, exactly as
`169-01-PLAN.md:115` states. `node --test test/webhook-routes.test.mjs
test/pass-token.test.mjs` → **23 tests / 23 pass / 0 fail / 0 skipped, 5.9 s**; the full
suite is green at the recorded baseline (`npm test` → 3576 / 3542 pass / 0 fail / 34
skipped). The
`BACKOFF_MS[0]` arithmetic in Case A is sound: `webhookFailDelivery` calls
`nextAttemptMs({ attempt: d.attempt })` (`server.js:3791`) with `d.attempt === 0` on the
first attempt, so `atMs + 60_000` is right, and the in-file note about the 30 s pass
re-claiming at `now() + 300_000` (index 1) is accurate.

What the phase does not deliver is the *security property it claims*. The timing-safe
compare removes a microsecond-scale side channel on a route whose response body already
returns a deterministic, one-request answer to "is this token correct?" (WR-01, verified
empirically). That does not make the code wrong — `HARD-01` as written in
`REQUIREMENTS.md:18` is satisfied — but the plan's "no residual" line
(`169-01-PLAN.md:145`) should not be carried into the milestone record as-is. The second
warning is a maintenance trap in the new structural case. Six info items follow; none is
a correctness defect.

## Warnings

### WR-01: The `/test` route answers "is this token valid?" in the 200 response body — the timing-safe compare does not close the observable channel (claim in `169-01-PLAN.md:145` overstates the mitigation)

**File:** `server.js:9514-9524` (overrides at `:9514-9516`, response at `:9524`)
**Also:** `169-01-PLAN.md:140,145` (T-169-01 "mitigate … no residual")

**Issue.** `tokenOk` decides whether the injected `fetch`/`lookup`/`now` attach, and the
route then reports the *outcome* of that delivery: `json(res, 200, { ok: after?.status ===
'delivered', statusCode, error })`. With the injection honoured the delivery is answered
by `webhookTestFetch` (`server.js:4068-4087`, no socket); with it refused the same request
goes through `ssrfOk` + `pinnedFetch` for real. So the same request body returns two
different answers depending on token validity. Measured on this HEAD (throwaway harness,
hook `https://10.0.0.1/w`, body `{"event":"task.created","fetch":{"statusCode":200},"lookup":{}}`):

```
WRONG  token -> {"status":200,"body":{"ok":false,"statusCode":null,"error":"ssrf refused (denied-ip: 10.0.0.1)"}}
ABSENT token -> {"status":200,"body":{"ok":false,"statusCode":null,"error":"ssrf refused (denied-ip: 10.0.0.1)"}}
RIGHT  token -> {"status":200,"body":{"ok":true,"statusCode":200,"error":null}}
```

One request, no timing measurement, and this route carries no throttle (the throttle map
serves the auth and operator surfaces, never `handleApi`'s workspace routes). This is
**not introduced by the phase** — the response has always reflected the delivery — and its
practical impact is small, because the token only gates test-injection powers that a
project manager can already reproduce with a hook they own (point it at their own endpoint
and read what arrives; `now` only rewrites the one row their own call created). But the
plan's
"T-169-01 … mitigated in-plan; no residual" is not an accurate record: the compare
channel is gone, the validity oracle is not, and it is the stronger of the two. Note also
that the compare could never have been the dominant signal here — `tokenOk` is computed
after `readJson` + `enqueueWebhookDelivery` + a `db.get` (`:9476-9507`), so two SHA-256
digests are microseconds against several DB round trips plus a delivery.

**Fix.** Keep the code (it is the correct, consistent shape) and stop over-claiming:
replace "no residual" in the phase record with the residual above, and add a line to the
`/test` route comment stating that token *validity* is observable through the delivery
outcome, so `passTokenOk` here satisfies HARD-03 shape-parity rather than confidentiality.
If confidentiality is actually required, the fix is product-level, not local: give the
untokened path a response that does not depend on the attempt's outcome (e.g. always
`{ ok:false, statusCode:null, error:null }` unless `tokenOk`, at the cost of the UI's
immediate result), or drop the synchronous `deliverWebhook` for tokenless calls. Do not
"fix" it by widening the `tokenOk` gating — that breaks the production test button.

### WR-02: The new structural case counts comment lines — a one-line `//` comment naming the helper and the env var turns the suite red, and it is the *less* robust of the two neighbouring pins

**File:** `test/pass-token.test.mjs:57-59` (filter), `:55-74` (case)
**Contrast:** `test/pass-token.test.mjs:45` (the MJ-01 pin filters `line.trim().startsWith('//')`)

**Issue.** Case B selects `line.includes('passTokenOk(') && line.includes('WEBHOOK_TEST_TOKEN')`
over the raw `server.js` split and asserts `length === 2`. The MJ-01 pin immediately above
excludes `//` lines; this one does not. The plan's own comment discipline
(`169-01-PLAN.md:80-81`) forbids the helper name in `/* … */` comments and implies `//` is
the safe place to explain the gate — so the next maintainer who documents the swap with
`// the /test gate calls passTokenOk(header, process.env.WEBHOOK_TEST_TOKEN)` gets
`expected exactly two … found 3` and has no obvious way to see that their *comment* is the
failure. The same case also reddens on a legitimate refactor that caches the env read once
(`const TEST_TOKEN = process.env.WEBHOOK_TEST_TOKEN`) with no security change. Brittleness
in a source-scan pin is acceptable when it fails safe and the message names the cause;
here the message names the wrong cause.

**Fix.** Mirror the MJ-01 filter and match the call shape, not the raw substring:

```js
const lines = src
  .split('\n')
  .map((line, i) => [i + 1, line])
  .filter(([, line]) => !line.trim().startsWith('//') && !line.trim().startsWith('*'))
  .filter(([, line]) => /passTokenOk\(\s*req\.headers\[[^\]]+\]/.test(line) && line.includes('WEBHOOK_TEST_TOKEN'));
```

and include `server.js:${ln}` in every assertion message (the MJ-01 pin already does).

## Info

### IN-01: `pass-token.mjs`'s own contract comment now under-counts its consumers ("the five internal pass routes")

**File:** `pass-token.mjs:1-3`
**Issue.** The header says the helper is "behind the five internal pass routes
(reminder-pass, webhook-pass, email-pass, backup-scheduler-pass, backup-rotation-pass)".
After `a6764d75` there is a sixth consumer — the public-context `/test` route (an
authenticated workspace route, *not* a `/api/internal/*` pass route), which is the one
distinction a future reader most needs (`:9-11` of the same comment explains the empty-env
belt precisely for call sites like this). Doc drift on a security helper's contract.
**Fix.** One line: "…behind the five internal pass routes and the webhook /test second-layer
guard". `pass-token.mjs` was not modified by the phase, so this is a follow-up nit, not a
regression.

### IN-02: Case A's discriminator can pass vacuously, and its tolerance is hard-coded against a `NOW` that happens to be a day old

**File:** `test/webhook-routes.test.mjs:316-325`, `:332-338`
**Issue.** `Math.abs(row.next_attempt_at - (NOW + 60_000)) > 3_600_000` is satisfied by any
value far from `NOW + 60_000`, including `null` (`next_attempt_at` is nullable; `Math.abs(null
- x)` → `|x|` ≈ 8.6e7), so a regression that stops scheduling retries entirely still reads
green. It is also coupled to `NOW = Date.now() - 86400000` (`:13`): move `NOW` closer to the
present (e.g. the window-relative value some other suites use) and the discriminator dies
silently. And `wrongRow`/`absentRow` are dereferenced without a presence assertion, so a
missing row surfaces as `TypeError: Cannot read properties of undefined`.
**Fix.** Assert the row exists and the direction, then derive the tolerance:

```js
assert.ok(wrongRow, 'the refused delivery row must exist');
assert.ok(wrongRow.next_attempt_at > Date.now(), 'retry must be scheduled in the future');
assert.ok(Math.abs(wrongRow.next_attempt_at - (NOW + 60_000)) > 3_600_000, '…override not honoured');
```

### IN-03: The wrong-token and absent-header branches are a copy-paste pair

**File:** `test/webhook-routes.test.mjs:311-338`
**Issue.** Twelve near-identical lines, differing only in hook id, token, row and message.
Duplication in a security pin is where a one-sided future edit hides (fix the wrong-token
branch, forget the absent one).
**Fix.**

```js
for (const [label, token] of [['wrong', 'not-the-token'], ['absent', null]]) {
  const hook = insertHook({ id: `wh-test-${label}-token`, url: 'https://10.0.0.1/w' });
  const r = await send(hook, token);
  assert.equal(r.status, 200, `${label}: status contract unchanged`);
  assert.equal(r.data.ok, false, `${label}: refused`);
  assert.ok(/ssrf/.test(r.data.error || ''), `${label}: ${JSON.stringify(r.data)}`);
  const row = withDb(server.dbPath, db => db.prepare('select next_attempt_at from webhook_deliveries where hook_id = ?').get(hook.id));
  assert.ok(row && Math.abs(row.next_attempt_at - (NOW + 60_000)) > 3_600_000, `${label}: override must not attach`);
}
```

### IN-04: No test exercises `/test` with `WEBHOOK_TEST_TOKEN` **unset** — the T-169-02 empty-vs-empty path is pinned structurally only

**File:** `test/webhook-routes.test.mjs:41` (harness always sets the token), `:294-351`
**Issue.** The plan's threat row for T-169-02 says the unset-env hole is mitigated "plus the
helper's belt; Task 2 Case A sends no header and asserts the overrides stay off" — but Case
A runs with `WEBHOOK_TEST_TOKEN: TOKEN` set, so the *absent header* case and the *unset env*
case are not the same path. The unset-env branch of the route is exercised neither here nor
anywhere else (grep: the only suites that set the var never boot without it). Risk is low
because `passTokenOk` fails closed on an empty env side and both the unit test
(`test/pass-token.test.mjs:30-38`) and the regex pin cover it, but the coverage claim is
inaccurate.
**Fix.** Either reword the threat row to "pinned structurally + at the helper unit level",
or add a small second server (`startServer({ env: {} })`) that posts `/test` with no header
and asserts `fetch`/`lookup`/`now` are not honoured.

### IN-05: `server.js:9512-9513` carries no hint that the two-statement negation shape is load-bearing

**File:** `server.js:9512-9513`
**Issue.** `const testTokenRejected = …; const tokenOk = !testTokenRejected;` reads like a
redundant double negation. Its shape exists so two source-scan pins match (the MJ-01
`/!\s*process\.env\.[A-Z_]+\s*\|\|/` line and HARD-01's two-site count); simplify it to
`const tokenOk = Boolean(process.env.WEBHOOK_TEST_TOKEN) && passTokenOk(...)` and both
pin suites go red. Nothing in the file says so, so the maintainer pays a debugging cycle
for a change that looks like cleanup.
**Fix.** Add `// Shape is load-bearing: the MJ-01 / HARD-01 source pins match the unset-env
precheck and the helper on one line.` above `:9512` — safe only *after* WR-02's comment
filter lands, otherwise the comment itself feeds the count.

### IN-06: `169-01-SUMMARY.md` test-count table is off by one per file

**File:** `.planning/phases/169-webhook-hardening-broken-windows-disposition/169-01-SUMMARY.md:56-59`
**Issue.** The table records `test/webhook-routes.test.mjs` 13 → 14 and
`test/pass-token.test.mjs` 10 → 11. Measured: `grep -c '^test('` gives 12 → 13 and 9 → 10
(`git show 014ccd24:…` vs HEAD), which matches the run (13 + 10 = 23 tests). The net `+2`
is right and the suite totals I re-measured match the SUMMARY exactly (3576 tests / 3542
pass / 34 skipped, i.e. 3574 + 2), so Phase 170's baseline re-freeze is not endangered —
but the per-file column is what the plan asked to be recorded (`169-01-PLAN.md:165`) and it
is wrong on both rows.
**Fix.** Correct the two cells to `12 → 13` and `9 → 10`.

---

## Verification performed

- `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs` → 23 tests, 23 pass, 0 fail, 0 skipped (5.9 s).
- `npm test` (full suite) → 3576 tests / 3542 pass / **0 fail** / 34 skipped, 18 suites, 565 s — matches the SUMMARY's claimed baseline exactly.
- `git show 014ccd24:server.js | grep -c 'passTokenOk('` → 5; HEAD → 6. Red-before confirmed for Case B only (1 `WEBHOOK_TEST_TOKEN` helper line at the base vs 2 at HEAD); Case A shown to be behaviourally neutral across the swap, as the plan intends.
- Token-validity oracle reproduced against a real `server.js` boot (three identical requests, three tokens) — output quoted in WR-01.
- Traced `deliverWebhook` → `ssrfOk` → `webhookFailDelivery` → `nextAttemptMs` to confirm Case A's `now()+60_000` arithmetic and the "zero network on a private IP literal" claim.
- Cross-checked the whole phase diff (`014ccd24..HEAD`): only `server.js` (+2/−1) and the two test files are product code; overrides `:9514-9516` are byte-identical to the base.

_Reviewed: 2026-12-10T16:03:13Z_
_Reviewer: gsd-code-reviewer_
_Depth: standard_