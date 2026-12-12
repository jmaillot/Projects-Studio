# Phase 173: Token-Gate Per-Route Pins - Research

**Researched:** 2026-12-11
**Domain:** Node.js source-text + live-HTTP regression pinning (`node:test`) against `server.js` token gates
**Confidence:** HIGH

## Summary

Phase 173 is a **test-only** phase. It adds named, window-shaped regression cases to `server.js`'s
`passTokenOk` token gates so a route's gate can never silently weaken or drift. **No product bytes
may move** — the whole milestone ladder (v3.27) is designed so that Phase 172 moves all product bytes
and Phase 173 pins them (`[VERIFIED: .planning/STATE.md:72]` — "173 test-only pins against final
`server.js` bytes"). Any `server.js` edit in this phase is a scope violation and a re-pin cost.

The phase settles on a **4 + 1 + 1** shape, which is NOT what a naive reading of the requirement
suggests. There are **six** `passTokenOk` call sites in `server.js` today, not five: four single-route
internal pass routes (reminder, email, backup-scheduler, backup-rotation), the `/api/internal/webhook-pass`
entry guard, and a **second** `WEBHOOK_TEST_TOKEN` gate inside `POST …/webhooks/:id/test`. A seventh
internal route, `restore-probe`, has its own token gate that deliberately uses a **plain `!==` compare**
(the "1 deliberate outlier"). Success criterion 2 exists precisely to reconcile "every pinned route"
against "four unpinned routes" — i.e. the count must be stated as *4 pinned passTokenOk routes + 1
documented plain-compare outlier*, with the webhook pair stated separately as its own shared-env pin.
The live gate surface has **primary** statement sites, **secondary** callers.

Three techniques carry the phase: **(a)** window-based source assertions that slice `server.js` from
the route's `if (pathname === '…')` opener to its closing brace, so prettier reflow at `printWidth 160`
cannot move a gate out of the asserted window; **(b)** live-HTTP 404 byte-identity assertions against a
real spawned `server.js` (`startServer` helper) to prove there is no oracle and that the pass actually
runs; **(c)** a preserved bad-fixture falsification proof, mirroring the existing
`test/fixtures/pass-token-old-compare.mjs` pattern, so each pin shape is proven to go red against a
weakened gate.

**Primary recommendation:** Extend `test/pass-token.test.mjs` (already the home of the two
`passTokenOk` call-site pins and the fixture-based falsification predicate) with the per-route named
cases, and add ONE new `test/token-gate-pins.test.mjs` for the live-HTTP cases (startServer-per-case is
~5.5 s per spawn — keeping source-only pins in the cheap file preserves the fast feedback loop).

---

<user_constraints>
## User Constraints (from CONTEXT.md)

**No `173-CONTEXT.md` exists.** `/gsd-discuss-phase` was not run for Phase 173 (the phase directory
contains only this RESEARCH.md). The binding constraints therefore come from `ROADMAP.md`, `STATE.md`,
and `REQUIREMENTS.md`, quoted verbatim below.

### Locked Decisions

- **The phase is test-only.** `[VERIFIED: .planning/STATE.md:72]` —
  "v3.27 shape is a strict byte-stability ladder with **one** gate re-freeze: 171 closure wave moves
  no product bytes → 172 product wave moves all of them (timer + ADM-02 GET) → **173 test-only pins
  against final `server.js` bytes** → 174 evidence appended at the final candidate → 175 one seal + tag"
- **Pins are sequenced after the product wave.** `[VERIFIED: .planning/STATE.md:73]` —
  "Pins are sequenced AFTER the product wave (research §8 reverses the architecture note): the
  `passTokenOk` pins are source-text shaped, and Phase 172 edits `server.js`"
- **The dependency on Phase 172 is a hard prerequisite, not a preference.**
  `[VERIFIED: .planning/ROADMAP.md:99]` —
  "Depends on: Phase 172 (these pins assert `server.js` source text, so the product wave must be final
  first — line-shaped assertions against bytes about to change invite a false green or a wasted re-pin)"
- **PIN-01 is the single requirement.** `[VERIFIED: .planning/REQUIREMENTS.md:23]` (verbatim):
  "- [ ] **PIN-01**: Every `passTokenOk` route in server.js has a named per-route regression case
  (4 unpinned routes), plus an explicit case documenting that `restore-probe`'s plain compare stays
  plain; assertions are window-based (survive prettier wrapping) with a preserved bad fixture proving
  redness; cross-route isolation asserted (one route's gate change cannot silently affect another's case)"
- **Formatting stays at `printWidth 160`.** `[VERIFIED: .prettierrc.json:2]` —
  `"printWidth": 160`. `node_modules/.bin/prettier --check server.js` currently reports
  "All matched files use Prettier code style!" `[VERIFIED: prettier --check server.js, 2026-12-11]`

### the agent's Discretion

- Which file(s) host the new cases (`test/pass-token.test.mjs` vs. a new suite) — recommend split, see
  Standard Stack.
- Exact case names, the window-slicing helper's implementation, and the failure-message wording
  (must distinguish "precheck missing" from "call wrapped" per SC-4).
- Whether the live-HTTP cases run their 404 sweep in one spawned server (recommended: one server per
  env-shape group, not one per assertion) — the per-case cost is the deciding factor.
- The precise accounting framing of the 4+1 (+2 webhook) shape in the fifth case's comment.

### Deferred Ideas (OUT OF SCOPE)

- **Fixing / re-shaping `restore-probe`'s plain compare.** It stays plain by design; the phase
  *documents* it, it does not change it. `[VERIFIED: server.js:7646]` —
  `if (!process.env.RESTORE_TEST_TOKEN || req.headers['x-restore-token'] !== process.env.RESTORE_TEST_TOKEN) {`
- **Any `server.js` edit whatsoever.** Test-only.
- **QUAL-01 gate re-freeze** (Phase 175) and **QUAL-02/03 reopen evidence** (Phase 174) — Phase 173 only
  *records* its per-file case deltas so QUAL-01's predicted = observed check has inputs.
- Adding new `passTokenOk` call sites or new internal routes.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PIN-01 | Every `passTokenOk` route in server.js has a named per-route regression case (4 unpinned routes), plus an explicit case documenting that `restore-probe`'s plain compare stays plain; assertions are window-based (survive prettier wrapping) with a preserved bad fixture proving redness; cross-route isolation asserted | The call-site census (§Call-Site Census) gives the exact windows/line numbers/env/header for every pin. §Pin Patterns gives the window-slicing + byte-identity + fixture-falsification techniques. §Cross-Route Isolation Matrix enumerates the required isolation assertions. §Gate-Row Accounting gives the per-file delta format. |

---

## Architectural Responsibility Map

Phase 173 has no runtime tiers of its own — it is a **test** phase pinning three *existing* server
tiers. The map below records where each **capability being pinned** lives, so the planner does not
misattribute a pin to the wrong tier.

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Token gate (env precheck + `passTokenOk`) | API / Backend (`server.js` `handleApi`) | — | Gates live inside route handlers in `server.js`; asserted as source text AND exercised live. |
| 404 no-oracle discipline | API / Backend | — | The `fail(res, 404, 'notFound', 'Not found')` body is produced server-side; byte-identity is an HTTP-boundary property. |
| Timing-safe compare | Server module (`pass-token.mjs`) | API / Backend (call sites) | `passTokenOk` is a leaf module; already unit-pinned in `test/pass-token.test.mjs`. |
| Webhook second-layer token gate | API / Backend (`server.js` webhook `/test` handler) | Server module (`pass-token.mjs`) | Not an entry guard — it is an in-handler `tokenOk` degrade that disables injectable `fetch`/`lookup`/`now`. |
| Falsification fixture | Test tier (`test/fixtures/*.mjs`) | — | Fixtures are never imported by product code; only by the discriminating predicate. |

---

## Call-Site Census (the ground truth the planner must encode)

`[VERIFIED: server.js:7550,7563,7595,7616,7628,9825]` — grep for `passTokenOk(` returns exactly six
non-import hits (the import at `server.js:64` is the seventh line and is not a call site).

### The 4 single-route internal pass routes (the "4 unpinned routes" of PIN-01)

Quote `[VERIFIED: server.js:7549-7551, 7594-7596, 7615-7617, 7627-7629]` — each window is
`if (pathname === '…' && method === 'POST') {\n  if (!process.env.X_TOKEN || !passTokenOk(req.headers['x-…-token'], process.env.X_TOKEN)) {\n    return fail(res, 404, 'notFound', 'Not found');`:

| Route name (case label) | Path | Env var | Header | Primary line | Route `if` opener | Enclosing brace closes |
|---|---|---|---|---|---|---|
| `reminder-pass` | `/api/internal/reminder-pass` | `REMINDER_TEST_TOKEN` | `x-reminder-token` | 7550 | 7549 | 7557 (`return json(res, 200, { emitted, digests });` then `}`) |
| `email-pass` | `/api/internal/email-pass` | `EMAIL_TEST_TOKEN` | `x-email-token` | 7595 | 7594 | 7609 (`return json(res, 200, { ...pass, calls });` then `}`) |
| `backup-scheduler-pass` | `/api/internal/backup-scheduler-pass` | `BACKUP_TEST_TOKEN` | `x-backup-token` | 7616 | 7615 | 7621 (`return json(res, 200, { fired });` then `}`) |
| `backup-rotation-pass` | `/api/internal/backup-rotation-pass` | `BACKUP_TEST_TOKEN` (SHARED with scheduler) | `x-backup-token` | 7628 | 7627 | 7638 (`return json(res, 200, report);` then `}`) |

Quote `[VERIFIED: server.js:7645-7647]` — the restore-probe outlier window:
`if (pathname === '/api/internal/restore-probe' && method === 'POST') {\n  if (!process.env.RESTORE_TEST_TOKEN || req.headers['x-restore-token'] !== process.env.RESTORE_TEST_TOKEN) {\n    return fail(res, 404, 'notFound', 'Not found');`

### The webhook pair (one env var, two gates) — NOT part of the "4", but asserted

Quote `[VERIFIED: server.js:7563]` — `/api/internal/webhook-pass` entry guard:
`if (!process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN)) {`

Quote `[VERIFIED: server.js:9825]` — the in-handler second layer of `POST
/api/workspaces/:w/projects/:p/webhooks/:id/test` (route matcher at `server.js:9776`):
`const testTokenRejected = !process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);`
followed by `const tokenOk = !testTokenRejected;` `[VERIFIED: server.js:9826]`. This gate does **not**
404 — a rejected token just drops the injectable seams (`fetchFn`/`lookup`/`atMs` undefined,
`server.js:9827-9829`) and the delivery still runs against real transport. That asymmetry is what
makes it a distinct pin from the webhook-pass entry guard.

### Why the count must be stated as 4 + 1 (+ webhook pair)

- The **existing** test file already pins the webhook pair: `test/pass-token.test.mjs` has
  `HARD-01: both WEBHOOK_TEST_TOKEN token gates compare through passTokenOk` asserting exactly 2 sites
  `[VERIFIED: test/pass-token.test.mjs:55-88]`. Phase 173 must not re-invent it — it should *reference*
  that pin and add the per-route layer on top.
- The **existing** generic loop `every server.js passTokenOk call site carries an env-existence
  precheck (MJ-01)` `[VERIFIED: test/pass-token.test.mjs:39-53]` is a *shape* check with no route
  identity — SC-1's whole point is that a failure must name the route. Phase 173 supersedes its
  coverage by adding route-named cases; the planner should keep the MJ-01 case (it is the fallback for
  any future third call site) and add the named layer beside it.
- SC-2 requires the fifth case to state the 4+1 shape so "every pinned route" and "four unpinned
  routes" do not read as a contradiction. The honest statement is: **4 `passTokenOk` single-route
  gates + webhook pair (2 `WEBHOOK_TEST_TOKEN` gates, already shape-pinned) + 1 deliberate plain-compare
  outlier (restore-probe) = complete coverage of all 6 `passTokenOk` call sites + the 1 non-`passTokenOk` gate.**

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:test` | Node built-in (project runtime) | Test runner for all `test/*.mjs` | Every one of the 236 `test/*.test.mjs` suites uses it `[VERIFIED: ls test/*.test.mjs \| wc -l = 236]`; no external runner is installed. |
| `node:assert/strict` | Node built-in | Assertions (`assert.equal`, `assert.match`, `assert.ok`, `assert.doesNotMatch`) | Universal in the suite (`test/pass-token.test.mjs:2`). |
| `node:fs` | Node built-in | `readFileSync` of `server.js` / fixtures for source-text pins | The established pattern across ~30 suites (`test/pass-token.test.mjs:3`, `test/time-timer.test.mjs:340`, …). |
| `./helpers/server.mjs` (`startServer`, `client`, `login`, `signup`) | in-repo | Spawns a real `server.js` on an ephemeral loopback port with an isolated `DATA_DIR` | The ONLY sanctioned way to exercise live routes; reused by the backup/reminder suites. `[VERIFIED: test/helpers/server.mjs:48-126]` |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `fetch` (global) | Node built-in | Raw HTTP to `/api/internal/*` routes with arbitrary headers | Live 404 / pass-runs cases. The `client()` helper adds cookies/JSON; the internal-token routes want a bare `fetch` with an `x-…-token` header (see `test/due-reminders.test.mjs:30`, `test/backup-scheduler.test.mjs:55`). |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Extending `test/pass-token.test.mjs` + one new live suite | One giant `test/pass-token.test.mjs` holding both source and live cases | Merging forces the whole file to bear the ~5.5 s per-spawn cost even for a developer iterating on a source pin. Split keeps `node --test test/pass-token.test.mjs` at ~0.17 s `[VERIFIED: measured 122 ms]` for the source-only surface. |
| Window-slice by brace-matching | Fixed byte-offset `slice(indexOf(route), +N)` | A fixed `+N` (as `test/backup-history-client.test.mjs:52` does with `9400`) rots the day a route grows; SC-4 explicitly demands brace-bounded windows so prettier reflow cannot masquerade as a bypass. Brace-matching to the enclosing `if`/call is the SC-compliant technique. |
| Live-HTTP for every assertion | Source-text for every assertion | Live HTTP proves *behaviour* (no oracle, pass runs) — it cannot prove *absence* (a removed precheck is only visible in source). Source text proves *shape*, not behaviour. SC-3 demands both. |

**Installation:** none — zero new dependencies. `[VERIFIED: package.json — prettier is already present; no test runner to add]`

## Package Legitimacy Audit

**Not applicable.** Phase 173 installs **no** external packages: it uses only Node built-ins
(`node:test`, `node:assert/strict`, `node:fs`) and the in-repo `test/helpers/server.mjs`. No registry
lookup is required. `[VERIFIED: package.json dependencies unchanged by this phase; test-only]`

---

## Architecture Patterns

### System Architecture Diagram

```
                          ┌──────────────────────────────────────────────┐
   developer / CI  ──────►│  node --test test/*.test.mjs                 │
                          └───────────────┬──────────────────────────────┘
                                          │
              ┌───────────────────────────┴───────────────────────────┐
              ▼                                                       ▼
  ┌───────────────────────────┐                         ┌────────────────────────────┐
  │ SOURCE-TEXT PINS          │                         │ LIVE-HTTP PINS             │
  │ test/pass-token.test.mjs  │                         │ test/token-gate-pins.test  │
  │                           │                         │ .mjs                       │
  │ readFileSync(server.js)   │                         │ startServer({env…})        │
  │        │                  │                         │        │                   │
  │        ▼                  │                         │        ▼                   │
  │ sliceRouteWindow(path)    │  ← brace-match enclosing│ spawn server.js (isolated  │
  │   (route if → its brace)  │    if/call              │ DATA_DIR, ephemeral port)  │
  │        │                  │                         │        │                   │
  │        ▼                  │                         │        ▼                   │
  │ assert precheck-then-     │                         │ fetch POST route with      │
  │ passTokenOk(header,env)   │                         │ {env unset | missing/wrong │
  │ on the SAME window        │                         │  /prefix-wrong header |    │
  │        │                  │                         │  correct token}            │
  │        ▼                  │                         │        │                   │
  │ FALSIFICATION: run the    │                         │        ▼                   │
  │ same predicate over a     │                         │ byte-compare 404 body vs   │
  │ preserved BAD fixture ────┼──► MUST be false (red)  │ unknown-path 404 OR assert │
  │ (test/fixtures/…)         │                         │ 200 + pass effect observed │
  └───────────────────────────┘                         └────────────────────────────┘
              │                                                       │
              └───────────────────► per-file case deltas ◄────────────┘
                                    recorded for QUAL-01 gate row
```

### Recommended Project Structure

```
test/
├── pass-token.test.mjs            # EXTEND: per-route named SOURCE pins (4+1), fixture falsification
├── token-gate-pins.test.mjs       # NEW: live-HTTP 404 byte-identity + cross-route isolation
└── fixtures/
    ├── pass-token-old-compare.mjs # EXISTS: the bad passTokenOk helper (plain ===)
    ├── pass-token-gate-weakened.mjs    # NEW: a server-shaped window with the precheck DROPPED
    └── pass-token-gate-wrapped.mjs     # NEW: the same window with the call wrapped (prettier reflow)
```

The two new fixtures are the SC-5 falsification proof — one per *failure mode the failure message must
distinguish* (`precheck missing` vs `call wrapped`, SC-4).

### Pattern 1: Route-window slicing (brace-bounded, prettier-proof)

**What:** Slice `server.js` from the route's `if (pathname === '<path>' …` opener to the matching
closing brace of that `if` block (track `{`/`}` depth from the opener, ignoring braces inside string
literals and comments — or, simpler and adequate here, slice to the *next* top-level route opener at
the same indentation). The gate assertion then runs against this window, never against one physical
line.
**When to use:** every source-text pin in SC-1/SC-2/SC-4.
**Example (recommended shape — implement with brace-depth counting, not a byte offset):**

```js
// test/pass-token.test.mjs (source-text tier — no server spawn)
import fs from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const SERVER = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');

/* Window-slice to the enclosing `if (pathname === '<path>' …)` block. Walks
   forward from the opener counting brace depth so a prettier reflow that wraps
   the call across lines stays INSIDE the window (SC-4). Braces inside the
   route's string literals are safe here because the opener's own braces are
   balanced before any literal appears that contains an unbalanced one. */
function routeWindow(src, path) {
  const opener = src.indexOf(`pathname === '${path}'`);
  assert.ok(opener !== -1, `route /${path} not found in server.js — did the path rename?`);
  const open = src.indexOf('{', opener);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open, i + 1);
  }
  throw new Error(`unbalanced braces after /${path} opener`);
}
```

**Exact target shape inside each window** `[VERIFIED: server.js:7550]` (verified verbatim, spelled with
regex metacharacters so the assertion is whitespace-insensitive):

```
\u0021\s*process\.env\.<ENV>\s*\|\|\s*\u0021passTokenOk\(\s*req\.headers\[['"]<header>['"]\]\s*,\s*process\.env\.<ENV>\s*\)
```

e.g. reminder: `/!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|\s*!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/`
(in `.match`, `!` needs no escaping; write `!` literally, not `\u0021` — shown escaped only to stop
the literal here from being parsed.)

### Pattern 2: Distinct failure messages ("precheck missing" vs "call wrapped")

**What:** Two separate assertions per window, each with its own message, so a red names the exact
failure mode. SC-4 requires this distinction explicitly.
**When to use:** every route case, and the falsification cases.
**Example:**

```js
const win = routeWindow(SERVER, '/api/internal/reminder-pass');
assert.match(
  win,
  /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/,
  'reminder-pass: PRECHECK MISSING — the unset-env guard (!process.env.REMINDER_TEST_TOKEN ||) must come FIRST in the route window; a dropped precheck + unset env becomes an auth bypass',
);
assert.match(
  win,
  /!passTokenOk\(\s*req\.headers\['x-reminder-token'\]\s*,\s*process\.env\.REMINDER_TEST_TOKEN\s*\)/,
  "reminder-pass: CALL WRAPPED OR REWRITTEN — the guard must call passTokenOk(req.headers['x-reminder-token'], process.env.REMINDER_TEST_TOKEN) with the header FIRST and the env SECOND, inside this route window",
);
```

### Pattern 3: Live 404 byte-identity (no oracle)

**What:** With `REMINDER_TEST_TOKEN` unset, POST `/api/internal/reminder-pass` must return a body
**byte-identical** to an unknown path's 404 — proving the route is indistinguishable from a non-route.
**When to use:** SC-3, first and second bullets.
**Example:**

```js
// test/token-gate-pins.test.mjs (live tier)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers/server.mjs';

const UNKNOWN = '/api/internal/definitely-not-a-route';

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
    assert.equal(unknown.status, 404, 'unknown path is a 404');
    assert.equal(gated.status, 404, 'gated route with env unset is a 404');
    assert.equal(gated.text, unknown.text, 'the gated 404 body is byte-identical to the unknown-path 404 — no existence oracle');
  } finally {
    await srv.stop();
  }
});
```

`fail(res, 404, 'notFound', 'Not found')` `[VERIFIED: server.js:7092-7093,7551]` serialises to exactly
`{"error":"Not found","code":"notFound"}` via `json()` `[VERIFIED: server.js:7077-7083]` — stable,
key-ordered, no `Content-Length`-driven variance, so a `text` compare is sound.

> **restore-probe caveat (MEDIUM — must be handled, not discovered at execution):** once the token
> gate *passes*, restore-probe returns a **different** 404: `fail(res, 404, 'notFound', 'Unknown probe
> action')` `[VERIFIED: server.js:7674]` for an unknown `body.action`. The "correct token → pass runs"
> assertion for restore-probe must therefore send a **valid action** (e.g. `{ action: 'lockRow' }`,
> `[VERIFIED: server.js:7667]` `if (body?.action === 'lockRow') return json(res, 200, …)`) or assert the
> `'Unknown probe action'` body — never the plain `'Not found'` body. This is the single most likely
> false-green trap in the phase.

### Pattern 4: Fixture falsification (redness proof)

**What:** Run the *same* predicate the pin uses over a preserved bad fixture and assert it returns
false / fails to match — mirroring the existing
`the MN-02 predicate rejects the pre-166 === compare fixture — the regression discriminates (old-compare)`
case `[VERIFIED: test/pass-token.test.mjs:127-135]`.
**When to use:** SC-5, last clause.
**Example:**

```js
const weakened = fs.readFileSync(new URL('./fixtures/pass-token-gate-weakened.mjs', import.meta.url), 'utf8');
assert.doesNotMatch(weakened, /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/, 'the weakened fixture DROPS the precheck — the predicate must go red on it (falsification)');
const wrapped = fs.readFileSync(new URL('./fixtures/pass-token-gate-wrapped.mjs', import.meta.url), 'utf8');
assert.match(wrapped, /passTokenOk\(/, 'the wrapped fixture still CALLS the helper but reflows it past the strict window — proves the window technique (not a line regex) is what discriminates');
```

The two fixtures together prove BOTH halves of SC-4's distinction actually discriminate.

### Pattern 5: One server per env-shape group (runtime cost)

**What:** Group the live assertions by env shape — `{token unset}`, `{all four tokens set}`,
`{only backup token set}` — and reuse one `startServer` per group rather than one per assertion.
**When to use:** the live suite.
**Why:** `startServer` measured **~5.5 s** for one spawned case `[VERIFIED: node --test --test-name-pattern="fail-closed like the reminder-pass" test/backup-scheduler.test.mjs → duration_ms 5575]`. Ten per-case spawns would add ~55 s to the suite — a real cost against the ~60–120 s full-suite budget. The source-only tier costs ~0.17 s `[VERIFIED: measured]` and must stay spawn-free.

### Anti-Patterns to Avoid

- **Line-number assertions** (`server.js:7550 contains X`): a prettier reflow or a 1-line insertion
  above shifts every line; SC-4 exists to forbid this. Always slice a window.
- **A generic `>= 5` call-count assertion** (`test/pass-token.test.mjs:48` uses `sites.length >= 5`):
  it passes even if one route's gate is deleted and another added. The per-route named case replaces
  this with route identity.
- **Asserting the gate on the *route opener* line instead of inside the window**: the opener is
  `if (pathname === '…' && method === 'POST') {` — it carries no token logic. The gate lives one line
  in.
- **Merging the live suite into `test/pass-token.test.mjs`**: drags ~5.5 s/spawn into the fast file.
- **Restoring `restore-probe` to `passTokenOk`** to make it "uniform": SC-2 requires it stay plain and
  be documented as a deliberate outlier.

---

## Cross-Route Isolation Matrix (SC-5, second clause)

Each cell = "route opened by the *column's* header/token". `✓ pass` = the route's pass runs (200);
`✗ 404` = the route refuses (unset env **or** wrong token). Derived from the census above.

| Sent header ↓ \ Route → | reminder | email | backup-scheduler | backup-rotation | webhook-pass | restore-probe |
|---|---|---|---|---|---|---|
| `x-reminder-token: <REMINDER>` | ✓ | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 |
| `x-email-token: <EMAIL>` | ✗ 404 | ✓ | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 |
| `x-backup-token: <BACKUP>` | ✗ 404 | ✗ 404 | ✓ | ✓ (SHARED env) | ✗ 404 | ✗ 404 |
| `x-webhook-token: <WEBHOOK>` | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 | ✓ | ✗ 404 |
| `x-restore-token: <RESTORE>` | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 | ✗ 404 | ✓ |

**The two assertions SC-5 calls out explicitly:**

1. **The backup pair shares ONE env var** — with only `BACKUP_TEST_TOKEN` set and `x-backup-token`
   correct, **both** `backup-scheduler-pass` and `backup-rotation-pass` must pass
   `[VERIFIED: server.js:7616,7628 both read BACKUP_TEST_TOKEN and x-backup-token]`. Unsetting it
   closes **both**. This is a *deliberate coupling*, not a leak — pin it as such.
2. **Rotation stays independently reachable** — i.e. rotation does not depend on the scheduler route
   having run, and vice versa. Practically: a `BACKUP_TEST_TOKEN` set + correct header reaches
   rotation's `runBackupRotationPass` (`server.js:7631`) without touching the scheduler. Assert the
   rotation route runs its pass (a `report` JSON with the rotation shape) independently.

**Cross-header negations to assert (the "nor vice versa" clause):** an `<x-reminder-token>` header on
the email route → 404; an `<x-email-token>` on the backup route → 404, etc. — a cheap loop over the
matrix's off-diagonal cells in ONE spawned server (backup-pattern Pattern 5).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Spawning a server for a live case | A bespoke `http.createServer` or manual `child_process.spawn` | `startServer()` from `test/helpers/server.mjs` | It owns readiness (owned listen output, bounded poll), isolated `DATA_DIR`, SIGTERM→SIGKILL teardown, and DB path plumbing `[VERIFIED: test/helpers/server.mjs:48-126]`. A hand-rolled spawn re-introduces the T-147-01 foreign-responder race the helper already fixed. |
| Slicing a routed block out of source | A regex with `[\s\S]*?` to the next `}` | Brace-depth walk (Pattern 1) | A lazy `[\s\S]*?}` stops at the FIRST brace — often inside the very `fail(...)` call — silently truncating the window. |
| Confirming a token gate is timing-safe | Re-deriving the SHA-256/timingSafeEqual predicate in the new file | Reuse the existing `isTimingSafeCompareSource` shape ALREADY in `test/pass-token.test.mjs:101-107` | One predicate, one fixture — don't fork the timing-safety proof. Phase 173 pins *route wiring*, not the helper's internals (HARD-03 already covers that). |
| Proving a 404 is generic | String-matching the error code only | Byte-identity against an unknown path (Pattern 3) | Matching `code: 'notFound'` alone passes even if the body leaked a distinguishing field; byte-identity is the no-oracle proof. |

**Key insight:** every primitive this phase needs already exists in the repo — the spawn helper, the
fixture-falsification pattern, the timing-safe predicate. Phase 173 is *composition*, not invention.
The value is the per-route naming and the window shape.

---

## Runtime State Inventory

**Not applicable — this is a test-only phase (greenfield test files), not a rename/refactor/migration.**
No stored data, live-service config, OS-registered state, secrets, or build artifacts carry a string
this phase renames. `[VERIFIED: STATE.md:72 — "173 test-only pins"]`

---

## Common Pitfalls

### Pitfall 1: `restore-probe` returns a DIFFERENT 404 AFTER the gate passes
**What goes wrong:** the "correct token → pass runs" case for restore-probe asserts a 200 or the
`'Not found'` body, but the route forwards to `fail(res, 404, 'notFound', 'Unknown probe action')` for
a missing `body.action` `[VERIFIED: server.js:7674]`.
**Why it happens:** the probe's body is a *dispatcher* on `body.action`, not a fixed pass.
**How to avoid:** send a valid action (`{ action: 'lockRow' }` → 200 `{ lock: … }`
`[VERIFIED: server.js:7667]`) or assert the `'Unknown probe action'` body explicitly. Document it in
the fifth case's comment.
**Warning signs:** the case goes red with `expected 200 got 404` and a body of `Unknown probe action`.

### Pitfall 2: Prettier reflow splits the guard across lines → a line-regex false-negatives (or, worse, a shifted window false-positives)
**What goes wrong:** at `printWidth 160` `[VERIFIED: .prettierrc.json:2]`, a long env name or a longer
header can wrap the `if (!process.env.X || !passTokenOk(...)) {` onto two lines; a single-line regex
then fails to match and the pin goes red for a formatting change, OR a byte-offset window drifts onto
a neighbouring route and asserts the wrong gate (false green).
**Why it happens:** line-shaped assertions are the repo's historical default (`test/pass-token.test.mjs:44`
filters per-line).
**How to avoid:** Pattern 1's brace-bounded window + whitespace-tolerant (`\s*`) regex; SC-4 mandates
this. Verify with `node_modules/.bin/prettier --check server.js` after any (forbidden) edit — it
currently passes `[VERIFIED]`.
**Warning signs:** a pin fails only after `npm run format`, or passes with a gate line momentarily
absent.

### Pitfall 3: The `/api/internal/webhook-pass` and `/test` gates are confused
**What goes wrong:** the webhook `/test` second layer does NOT 404 on a bad token — it degrades to
real transport `[VERIFIED: server.js:9825-9829]`. A live pin asserting 404 for a bad `x-webhook-token`
on `/test` is simply wrong.
**Why it happens:** the two gates share `WEBHOOK_TEST_TOKEN` but differ in consequence.
**How to avoid:** pin the entry guard's 404 live; pin the `/test` second layer *structurally* (it must
still call `passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN)` with the
precheck — the existing HARD-01 case already does this at `test/pass-token.test.mjs:55-88`; Phase 173
references, does not duplicate).

### Pitfall 4: The MATRIX off-diagonals require ALL env vars set
**What goes wrong:** cross-route isolation cases run with only one token set, so everything 404s
anyway and the test proves nothing about header rejection.
**Why it happens:** forgetting that a route refuses when *its own* env is unset regardless of the
header sent.
**How to avoid:** run the off-diagonal matrix in ONE server with **all four** env vars set
(`REMINDER_TEST_TOKEN`, `EMAIL_TEST_TOKEN`, `BACKUP_TEST_TOKEN`, `WEBHOOK_TEST_TOKEN`,
`RESTORE_TEST_TOKEN`) so the ONLY 404 cause is the wrong header — that is the isolation property.

### Pitfall 5: Spawn cost blows the suite budget
**What goes wrong:** ~5.5 s per `startServer` `[VERIFIED: measured]`; per-assertion spawning pushes
the new file past a minute.
**Why it happens:** each spawn boots a real server + isolated SQLite.
**How to avoid:** Pattern 5 — group by env shape, one server per group; keep source-only pins in the
spawn-free `test/pass-token.test.mjs`.

### Pitfall 6: `.split('\n')` line-filtering picks up the commented-out or destructured shapes
**What goes wrong:** the existing MJ-01 case filters by `!line.trim().startsWith('//')`
`[VERIFIED: test/pass-token.test.mjs:43]` — a block-comment middle (`* passTokenOk(…`) or a
destructured header var slips through or is silently skipped.
**Why it happens:** per-line comment detection is fragile (`test/pass-token.test.mjs:66` already has an
`IN-01` exclusion for `*`/`/*`/`*/`).
**How to avoid:** the window-slice approach starts from the route opener (a real code line), so comment
lines above never enter the window; no per-line comment filtering is needed.

---

## Code Examples

### Extending the source tier (`test/pass-token.test.mjs`)
```js
// Source: test/pass-token.test.mjs:39-53 (existing MJ-01 pattern) + Pattern 1 above
const PASS_ROUTES = [
  { label: 'reminder-pass', path: '/api/internal/reminder-pass', env: 'REMINDER_TEST_TOKEN', header: 'x-reminder-token' },
  { label: 'email-pass', path: '/api/internal/email-pass', env: 'EMAIL_TEST_TOKEN', header: 'x-email-token' },
  { label: 'backup-scheduler-pass', path: '/api/internal/backup-scheduler-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
  { label: 'backup-rotation-pass', path: '/api/internal/backup-rotation-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
];
for (const r of PASS_ROUTES) {
  test(`${r.label}: its own window carries the precheck THEN passTokenOk(header, env)`, () => {
    const win = routeWindow(SERVER, r.path);
    assert.match(win, new RegExp(`!\\s*process\\.env\\.${r.env}\\s*\\|\\|`),
      `${r.label}: PRECHECK MISSING — the unset-env guard must come first in this route's window`);
    assert.match(win, new RegExp(`!passTokenOk\\(\\s*req\\.headers\\['${r.header}'\\]\\s*,\\s*process\\.env\\.${r.env}\\s*\\)`),
      `${r.label}: CALL WRAPPED OR REWRITTEN — passTokenOk(req.headers['${r.header}'], process.env.${r.env}) must appear verbatim in this route window`);
  });
}
```

### The fifth case — restore-probe stays plain (SC-2)
```js
test('restore-probe: the 4+1 shape — its plain !== compare is a DELIBERATE outlier, not a missed pin', () => {
  const win = routeWindow(SERVER, '/api/internal/restore-probe');
  assert.match(win, /!\s*process\.env\.RESTORE_TEST_TOKEN\s*\|\|\s*req\.headers\['x-restore-token'\]\s*!==\s*process\.env\.RESTORE_TEST_TOKEN/,
    'restore-probe intentionally keeps its plain !== compare — document it, do not "fix" it to passTokenOk');
  assert.doesNotMatch(win, /passTokenOk\(/,
    'restore-probe must NOT call passTokenOk — if this fails, someone "uniformised" the deliberate outlier');
  // Coverage statement so "every pinned route" vs "four unpinned routes" cannot read as a contradiction:
  // 4 passTokenOk single-route gates (reminder/email/backup-scheduler/backup-rotation)
  // + webhook pair (2 WEBHOOK_TEST_TOKEN gates, shape-pinned in HARD-01)
  // + 1 deliberate plain-compare outlier (restore-probe) = all 6 passTokenOk sites + the 1 non-helper gate.
});
```

### Live pass-runs case (SC-3, third bullet)
```js
test('reminder-pass: correct token runs the pass (200, emitted present)', async () => {
  const TOKEN = 'reminder-pin-token';
  const srv = await startServer({ env: { REMINDER_TEST_TOKEN: TOKEN } });
  try {
    const ok = await call(srv.base, '/api/internal/reminder-pass', { headers: { 'x-reminder-token': TOKEN } });
    assert.equal(ok.status, 200, 'correct token runs runReminderPass');
    assert.ok('emitted' in JSON.parse(ok.text) && 'digests' in JSON.parse(ok.text), 'the pass effect is observable (emitted/digests)');
    for (const bad of ['', 'wrong', `${TOKEN}x`, 'x'.repeat(512)]) {
      const r = await call(srv.base, '/api/internal/reminder-pass', { headers: { 'x-reminder-token': bad } });
      assert.equal(r.status, 404, `missing/wrong/prefix-wrong token still 404 (${JSON.stringify(bad.slice(0, 8))}…)`);
    }
  } finally {
    await srv.stop();
  }
});
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Generic `passTokenOk( site count >= 5` shape pin | Per-route named window pins | This phase (173) | A red names the route; a dropped gate on one route no longer hides behind another route's line. |
| Pre-166 plain `===` compare in `pass-token.mjs` | SHA-256 + `timingSafeEqual` (HARD-03) | Phase 166 `[VERIFIED: test/fixtures/pass-token-old-compare.mjs docblock]` | Already pinned by MN-02; Phase 173 does not re-pin the helper's internals. |
| `restore-probe` using `passTokenOk` | Plain `!==` (deliberate) | Phase 89 / unchanged `[VERIFIED: server.js:7646]` | The outlier SC-2 documents. |

**Deprecated/outdated:** none added by this phase. The `sites.length >= 5` MJ-01 count
(`test/pass-token.test.mjs:48`) stays as the future-site fallback but is NOT the route-level proof.

---

## Gate-Row Accounting (QUAL-01 predicted = observed inputs)

`[VERIFIED: .planning/milestones/v3.26-phases/170-*/170-DECISION-Q1.md:34-44]` — the gate row records
`{tests, pass, fail, skip}` and **every delta must be attributable per file**. Phase 173 must emit, in
its SUMMARY, a per-file case delta table so QUAL-01 (Phase 175) can match predicted = observed.

**Operative carried baseline for Phase 173:** `[VERIFIED: .planning/phases/172-*/172-10-SUMMARY.md:108]`
— **3632 tests / 3598 pass / 0 fail / 34 skipped, exit 0** (172-08 was 3629/3595/34, +3 from 172-10).
Phase 173 adds only test cases; it must record:

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 10 `[VERIFIED: node --test test/pass-token.test.mjs → tests 10]` | 10 + N | +N | 4 route source pins + 1 restore-probe case + fixture-falsification cases |
| `test/token-gate-pins.test.mjs` (new) | 0 | M | +M | live 404 byte-identity + pass-runs + isolation matrix |

**Predicted skip multiset unchanged** (34) — no new `{ skip }` cases are expected. The planner should
carry "predicted = 3632+N+M tests / 3598+N+M pass / 0 fail / 34 skipped" into QUAL-01 and verify
observed equals it at the Phase 175 seal.

---

## Assumptions Log

> Claims tagged `[ASSUMED]` — confirm before locking.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The new live cases fit in ~2–3 spawned servers (one per env-shape group), keeping the new file ≤ ~20 s. | Pattern 5 | A per-assertion spawn layout could push the file past the ~60–120 s budget; mitigation is trivial (regroup), low risk. |
| A2 | No existing suite already spawns an all-tokens-set server that the isolation matrix could reuse. (Grep showed reminder/backup/email/webhook suites each set their OWN token only — none sets all five.) | Matrices / Pitfall 4 | If one exists, a new server is redundant but harmless. |
| A3 | `routeWindow` brace-counting is safe without a JS tokenizer because no route window contains an unbalanced brace inside a string literal before the `if` block closes. (Manual inspection of the four pass routes + restore-probe: the `fail(res, 404, 'notFound', 'Not found')` and `readJson`/`run*Pass` calls are brace-balanced; the restore-probe dispatcher's nested `if`s are balanced.) | Pattern 1 | If a future route embeds an unbalanced brace in a string, the parenthetical caveat in Pattern 1 says to stop at the next top-level opener instead. Low risk; verifiable at execution by asserting the sliced window still contains the expected `return json(res, 200, …)` terminal line. |

**If this table is the only one with entries:** A1–A3 are build-mechanics assumptions, not product
decisions — they do not gate planning; they are confirmable at execution and have stated fallbacks.

---

## Open Questions (RESOLVED)

1. **Should the fourth live route (`backup-rotation-pass`) assert a real rotation report, or just a 200?**
   - What we know: rotation needs a task; `runBackupRotationPass` takes `{ now, taskId }`
     `[VERIFIED: server.js:7630-7633]` and returns `report`.
   - What's unclear: whether a bare 200 (no task) suffices to prove "the pass runs" for SC-3, or
     whether the isolation case needs a seeded backup task.
   - RESOLVED (173-03 Task 1): a bare 200 does NOT suffice — on a fresh DATA_DIR the gate opening returns the vacuous
     `{scanned:0,deleted:0,floorHeld:0,tasks:[]}`. The plan seeds a `backup_tasks` row via `withDb`, sends `{ taskId }`,
     and asserts the non-empty report shape (`scanned >= 1`, `tasks.length >= 1`). Rotation semantics themselves remain
     covered by `test/backup-rotation.test.mjs`; the pin only asserts the pass ran on the real route.

2. **Does the phase want the webhook pair re-stated in the fifth case, or merely referenced?**
   - What we know: HARD-01 already pins both webhook sites `[VERIFIED: test/pass-token.test.mjs:55-88]`.
   - RESOLVED (173-02 Task 2): purely referenced. The fifth case's 4+1 comment states the webhook pair is shape-pinned
     in HARD-01; the assertion is NOT duplicated (duplication rots).

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js (with `node:test`, global `fetch`) | all cases | ✓ | project runtime | — |
| `prettier` (`node_modules/.bin/prettier`) | verifying width-160 invariant | ✓ | `^3.10.1` `[VERIFIED: package.json]` | `npm run format:check` |
| A free loopback port + writable temp dir | `startServer` live cases | ✓ | — | `startServer` owns both (`freePort` + `mkdtemp`) `[VERIFIED: test/helpers/server.mjs]` |
| Network / external services | none | n/a | — | Test-only, loopback only. |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

---

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled**.
> `[VERIFIED: .planning/config.json — no workflow.nyquist_validation key]`

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (Node built-in), `.mjs` files under `test/` |
| Config file | none — driven by `package.json` test script |
| Quick run command | `node --test test/pass-token.test.mjs test/token-gate-pins.test.mjs` |
| Full suite command | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (the repo's established full-gate invocation) `[VERIFIED: 172-10-SUMMARY.md:108]` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PIN-01 / SC-1 | Each `passTokenOk` call site has a named case (reminder, email, backup-scheduler, backup-rotation + webhook pair referenced) | source unit | `node --test test/pass-token.test.mjs -t "pass: its own window"` | ✅ (extend) / ⬜ Wave 0 (new cases) |
| PIN-01 / SC-2 | Fifth case documents restore-probe's plain `!==` as deliberate | source unit | `node --test test/pass-token.test.mjs -t "restore-probe"` | ⬜ Wave 0 |
| PIN-01 / SC-3 | Unset→404 byte-identical; bad header→same 404; correct→pass runs | live HTTP | `node --test test/token-gate-pins.test.mjs` | ⬜ Wave 0 |
| PIN-01 / SC-4 | Window-based assertions; failure message distinguishes precheck-missing vs call-wrapped | source unit | `node --test test/pass-token.test.mjs` | ⬜ Wave 0 |
| PIN-01 / SC-5 | Cross-route isolation (incl. backup pair sharing env, rotation independent) + fixture falsification + per-file case deltas | live HTTP + source | `node --test test/token-gate-pins.test.mjs` + recorded in SUMMARY | ⬜ Wave 0 |

### Sampling Rate
- **Per task commit:** `node --test test/pass-token.test.mjs test/token-gate-pins.test.mjs` (target < 30 s)
- **Per wave merge:** full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`
- **Phase gate:** full suite green, exit 0, 0 fail, skip multiset = 34 before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `test/pass-token.test.mjs` — `routeWindow` helper + the 4 named route cases + restore-probe fifth case + fixture-falsification cases.
- [ ] `test/fixtures/pass-token-gate-weakened.mjs` — a server-shaped window with the precheck DROPPED (falsifies the "precheck missing" message).
- [ ] `test/fixtures/pass-token-gate-wrapped.mjs` — the same window reflowed/re-wrapped (proves the window technique discriminates, not a line regex).
- [ ] `test/token-gate-pins.test.mjs` — live 404 byte-identity + pass-runs + isolation matrix (new file).
- [ ] No framework install needed — `node:test` is built in.

---

## Security Domain

> `security_enforcement` is enabled (absent) → included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | yes | Timing-safe token compare (`passTokenOk` = SHA-256 + `crypto.timingSafeEqual`) `[VERIFIED: test/fixtures/pass-token-old-compare.mjs docblock; pass-token.test.mjs MN-02]` |
| V3 Session Management | no | Internal test-only routes carry stateless tokens, no session. |
| V4 Access Control | yes | Env-existence precheck FIRST (`!process.env.X ||`) — drops a route to 404 when the token is unset. This phase's whole purpose is to pin that. |
| V5 Input Validation | yes | Header value compared via `passTokenOk` (fail-closed on undefined/empty). |
| V6 Cryptography | yes | Never hand-roll — the helper already does it; Phase 173 must NOT add crypto. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Existence oracle (route distinguishes from unknown path) | Information Disclosure | 404 body byte-identical to unknown path — **the SC-3 assertion** `[VERIFIED: server.js:7551]` |
| Timing-side-channel on token compare | Information Disclosure | `passTokenOk` fixed-length digest compare (HARD-03) — already pinned |
| Auth bypass via dropped precheck (unset env becomes "no gate") | Elevation of Privilege | `!process.env.X \|\|` FIRST in the window — **the SC-1/SC-4 assertion** `[VERIFIED: test/pass-token.test.mjs:48]` |
| Cross-route token reuse | Spoofing | Each route reads its own env + header; backup pair deliberately shares one env var (documented) — **the SC-5 isolation assertion** |
| Silent gate drift after a prettier reflow | Tampering (of the guarantee) | Window-based (brace-bounded) assertion, not line-based — **SC-4** |

**Phase-specific note:** Phase 173 is a *test* phase; it introduces no new attack surface. Its value is
that it makes the *absence* of the above threats a red/green fact rather than a review claim.

---

## Sources

### Primary (HIGH confidence)
- `server.js` — verbatim reads of: import `:64`; reminder window `:7549-7557`; webhook-pass window `:7562-…`;
  email window `:7594-…`; backup-scheduler window `:7615-7621`; backup-rotation window `:7627-7638`;
  restore-probe window `:7645-7674`; webhook `/test` second layer `:9776-9829`; `fail/json` constructors
  `:7077-7093`.
- `test/pass-token.test.mjs` — full read (MJ-01 loop `:39-53`, HARD-01 `:55-88`, MN-02 predicate
  `:101-135`).
- `test/fixtures/pass-token-old-compare.mjs` — full read (bad-helper fixture pattern).
- `test/helpers/server.mjs` — full read (`startServer` `:48-126`, `client`/`login`/`signup`).
- `test/backup-scheduler.test.mjs` — `startServer({})` 404 case `:159-174`; the route helper `:53-62`.
- `.planning/STATE.md:72-73`; `.planning/ROADMAP.md:99-107`; `.planning/REQUIREMENTS.md:23` (PIN-01);
  `.planning/phases/172-*/172-10-SUMMARY.md:108` (baseline 3632/3598/34);
  `.planning/milestones/v3.26-phases/170-*/170-DECISION-Q1.md:34-44` (gate-row accounting).
- `.prettierrc.json:2` (`printWidth: 160`, `prettier --check server.js` clean); `.planning/config.json`
  (no `nyquist_validation` key → enabled).
- Measured: `node --test test/pass-token.test.mjs` → 10 tests, 122 ms; one `startServer` case → 5575 ms.

### Secondary (MEDIUM confidence)
- `test/backup-history-client.test.mjs:52,390` — the existing *byte-offset* window technique (`+9400`);
  cited as the anti-pattern to replace with brace-bounded slicing.
- `test/due-reminders.test.mjs:30` — the bare-`fetch` internal-route call style.

### Tertiary (LOW confidence)
- None material. All counts and line windows were read this session.

---

## Metadata

**Confidence breakdown:**
- Call-site census (lines, paths, env, headers): **HIGH** — every line read verbatim this session.
- Window technique: **HIGH** — brace-bounded slicing is standard; the exact helper implementation is
  the planner's discretion (assumptions A3 states the caveat + fallback).
- Live 404 byte-identity: **HIGH** — `fail()`/`json()` read; body is deterministic and key-ordered.
- restore-probe post-gate behaviour: **HIGH on the fact** (a different 404 at `:7674`), but it is the
  highest-risk execution trap — flagged as Pitfall 1 and Open Question 1.
- Runtime cost: **MEDIUM-HIGH** — one spawn measured at 5.5 s; grouping strategy is an assumption (A1).

**Research date:** 2026-12-11
**Valid until:** ~30 days (stable, test-only; `server.js` is frozen through Phases 174–175, so these
line numbers should not move before the phase executes — but re-confirm `server.js` is unchanged at
plan/execute time).
