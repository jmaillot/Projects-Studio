---
phase: 176-v3-27-debt-closure
reviewed: 2026-12-12T19:02:51Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - test/eslint-config.test.mjs
  - eslint.config.js
  - test/pass-token.test.mjs
  - e2e/time-timer-flows.spec.mjs
  - CHANGELOG.md
findings:
  critical: 1
  warning: 5
  info: 6
  total: 12
status: issues_found
---

# Phase 176: Code Review Report

**Reviewed:** 2026-12-12T19:02:51Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Scope discipline held: `git diff --stat d2678fc2b14b35187c4d4f76625c362d6147c21f^..HEAD` touches only `test/`,
`e2e/`, `eslint.config.js`, `CHANGELOG.md` and `.planning/**` — no product byte
(`server.js`, `src/`, `export/`, `mcp.js`, `package.json`) moved, so the phase's zero-product-byte
constraint is satisfied. The two unit outcomes are genuinely green, re-run here:
`node --test test/eslint-config.test.mjs` → 4/4 pass, `node --test test/pass-token.test.mjs` → 21/21 pass,
`npx eslint .` → exit 0. The CHANGELOG correction in `CHANGELOG.md:14` matches the 175 evidence
(`86c7b57d` red on lint+format, `da66fe9e` green at 3648/3614/0/34, allowance +2/−1, 1,273 sealed
files) — that item is truthful, which is worth stating because it is the item most likely to be
hand-waved.

The phase's own claim is not clean, however. **The ordinary `format:check` gate leg is red on this
tree** (`npx prettier --check .` → exit 1, only `e2e/time-timer-flows.spec.mjs`) — the exact
lint/format halt class Phase 175 recorded as D-14 and this phase exists to prevent. Beyond that, two
of the new pins cannot fail for the reason they claim to guard (Flow 3's visibilitychange case passes
with the handler deleted; the W-3 case passes if the route is deleted), one new negative pin is
one-sided and simultaneously over-broad, and the new `test/eslint-config.test.mjs` contradicts its own
D-06 build-output claim. Details and concrete fixes below.

## Critical Issues / Blockers

### CR-01: `e2e/time-timer-flows.spec.mjs` is not prettier-formatted — the `format:check` gate leg exits 1 on the shipped tree

**File:** `e2e/time-timer-flows.spec.mjs:113-120`, `e2e/time-timer-flows.spec.mjs:259-269`
**Severity:** BLOCKER

`npm run format:check` is `prettier --check .` (`package.json`), and `.prettierignore` does not cover
`e2e/`. Executed on the phase tree:

```
$ npx prettier --check .
Checking formatting...
[warn] e2e/time-timer-flows.spec.mjs
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
format:check exit=1
```

Every other file in the repo is clean; this new spec is the sole offender. Two hunks drive it:

- `docs.doc.data.projOrder = [...]` is broken over four lines although it fits `printWidth: 160`
  (`:116-120`).
- `page.evaluate(({ startedAt }) => {...}, { startedAt })` is not wrapped in the prettier-canonical
  argument shape (`:259-269`).

Why this is a blocker rather than style: the ordinary gate is `lint → format:check → build → test`
(`175-GATE.md`), and `175-PREDICTION.md:38-42` records that the *first* v3.27 gate invocation halted on
exactly `lint=exit 1, formatCheck=exit 1` (D-14), with the fix batch including "five Phase 172/173
files are `prettier --write`-ed". This phase re-introduces the same halt one file later, and
`176-SUITE-RECORD.md` records only the `npm test` quadruple — the format leg was never run, so the
record's "the suite still passes" does not stand in for a gate re-freeze. Phase 178's re-freeze cannot
go green on this tree.

**Fix:**
```bash
npx prettier --write e2e/time-timer-flows.spec.mjs
npx prettier --check .   # must exit 0
```
Then re-record the format leg in the phase evidence.

## Warnings

### WR-01: Flow 3 cannot observe the resume path — it stays green with the `visibilitychange` handler deleted

**File:** `e2e/time-timer-flows.spec.mjs:316-336`
**Severity:** WARNING

The case's stated claim (title and header, `:309-315`) is that the dispatch "re-derives the readout from
the server epoch". The assertion is `expect(expected).toContain(text)` over two server-derived
candidates. But `barTimer = setInterval(barTick, 1000)` (`src/components/timer-bar.js:149`) independently
rewrites that same text node from the same server epoch every second, so the readout already satisfies
the assertion with the resume handler absent. Deleting `barVisibleHandler` and its listener
(`src/components/timer-bar.js:150-153`) — the regression this case exists to catch — leaves Flow 3
green. It is a tautology against the tick path, not a witness of the visibilitychange path (which is
what makes it different from Flow 4).

**Fix:** make the handler's effect observable by desynchronising the node and dispatching **in the same
synchronous task** (the handler runs during `dispatchEvent`):

```js
const text = await page.evaluate(() => {
  const el = document.querySelector('.tb-elapsed');
  el.firstChild.nodeValue = 'SENTINEL';
  document.dispatchEvent(new Event('visibilitychange'));
  return el.textContent; // handler ran → rewritten by barTick from barStartedAt
});
expect(text).not.toBe('SENTINEL');       // red iff the handler is gone / early-returns
expect([startCandidate, endCandidate]).toContain(text);
```
If the same-task sentinel is judged too tight against the guard-first tick, the honest alternative is to
drop the "re-derives from the server epoch" claim from this case and its header and let Flow 4 own
readout-from-server-epoch.

### WR-02: `test/eslint-config.test.mjs` case 1 contradicts its own D-06 build-output claim

**File:** `test/eslint-config.test.mjs:13-16`, `test/eslint-config.test.mjs:40-46`
**Severity:** WARNING

The header asserts: "the build-output ignores entries are deliberately NOT asserted … a build-output
edit can never red this suite." That is false in the direction that matters. `BUILD_OUTPUT` is a
hardcoded two-element allowlist (`['dist/', 'playwright-report/']`) that is *subtracted* from `ignores`
before the `deepEqual`; therefore adding any third build-output directory (`coverage/`,
`test-results/`, `build/`) or renaming one (`dist/` → `build/`) puts a non-fixture entry into
`exemptions` and reds the case with the "unrecorded widening of the lint exemption" message. The claim
holds only for *removal* of an existing build-output entry. This is the same claim-versus-behaviour
defect class the suite was written to retire (WR-03/WR-04), reproduced inside the retirement artifact.

**Fix:** assert the property, not a hardcoded allowlist — a build-output entry is directory-shaped and
is never a source glob:

```js
// Neither fixture may be dropped, and no OTHER entry may name a source tree or a JS file.
const WIDENING = ignores.filter(
  p => !FIXTURES.includes(p) && /(^|\/)(test|src|scripts|e2e)\b|\.m?js$/.test(p),
);
assert.deepEqual(WIDENING, [], '…every non-fixture ignore entry must be build output, never a source tree or JS file…');
for (const p of FIXTURES) assert.ok(ignores.includes(p), `${p} stays in the ignores array…`);
```
and reword the header to what the pin actually guarantees (build-output *membership* is unasserted;
widening it beyond plain directories is not).

### WR-03: the oidc-clock negative pin is one-sided and over-broad — it misses a plain compare and reds a benign refactor

**File:** `test/pass-token.test.mjs:381-385`
**Severity:** WARNING

```js
assert.doesNotMatch(win, /=+\s*req\.headers\['x-oidc-clock-token'\]/, 'the oidc-clock token must NEVER be compared with ===/== …');
```
The regex matches only shapes where the header expression sits on the **right** of one or more `=`
characters. Consequences, both verified against the live window (`server.js:8376-8395`):

- **Missed regression (false green):** the natural way to regress this gate — and the way the sibling
  `restore-probe` gate is written at `server.js` — is
  `req.headers['x-oidc-clock-token'] !== clockToken`. Header on the left ⇒ the pin does **not** match ⇒
  the timing side channel the case exists to forbid is re-introduced with the pin still green.
- **False red:** any benign read of the header into a local,
  `const given = req.headers['x-oidc-clock-token'] || '';`, matches `= req.headers[…]` and reds the
  case with a "plain compare" message that describes something the code is not doing.

The window today passes only because the header read is nested inside `String(...)`.

**Fix:** anchor to comparison operators on both operand orders and stop matching a bare `=`:

```js
const HEADER = String.raw`req\.headers\['x-oidc-clock-token'\]`;
assert.doesNotMatch(win, new RegExp(`${HEADER}\\s*(?:===|!==|==|!=)`), 'oidc-clock: header must not be compared with a plain operator');
assert.doesNotMatch(win, new RegExp(`(?:===|!==|==|!=)\\s*${HEADER}`), 'oidc-clock: header must not be compared with a plain operator');
```

### WR-04: the W-3 case cannot distinguish "match-shaped gate" from "route renamed or deleted"

**File:** `test/pass-token.test.mjs:335-342`
**Severity:** WARNING

`routeWindow()` throws the identical message (`route ${routePath} not found in server.js — …`) both when
the route is present but written as `pathname.match(/^…$/)` and when the route does not exist at all.
The case asserts only that throw. So if `/api/admin/admission-policy` is renamed, deleted, or gated
behind another guard, this pin stays green while claiming to "document the live tree". It pins the
slicer's error string, not the documented limitation.

**Fix:** assert the match-shaped opener is actually present before asserting the throw:

```js
assert.ok(
  SERVER.includes("pathname.match(/^\\/api\\/admin\\/admission-policy$/)"),
  'the ADM-02 route must still be match-shaped — otherwise this case proves nothing about the routeWindow limitation',
);
assert.throws(() => routeWindow(SERVER, '/api/admin/admission-policy'), /route \/api\/admin\/admission-policy not found in server\.js/, '…');
```

### WR-05: Phase 176's own byte movers are undocumented in `CHANGELOG.md`, and the suite record's AGENTS.md tagging exemption is false

**File:** `CHANGELOG.md:8-14` (and `.planning/phases/176-v3-27-debt-closure/176-SUITE-RECORD.md:65-75`)
**Severity:** WARNING

`CHANGELOG.md` is touched in this phase, but only to correct the existing `[3.27.0]` Phase 175 bullet.
The phase's own four non-planning deliverables — new `test/eslint-config.test.mjs`, new
`e2e/time-timer-flows.spec.mjs`, +2 `test/pass-token.test.mjs` cases, the `eslint.config.js` rationale
rewrite — appear nowhere. The repo's own precedent for a post-release debt/review-fix batch is a patch
section (`[3.26.1] — Post-release review fixes: …`, `CHANGELOG.md:29-31`).

Compounding it, `176-SUITE-RECORD.md:74-75` states: "Applying the repo's AGENTS.md tag rule, Phase 176's
`.planning`-bearing commits are exempt". That misreads the rule. `AGENTS.md` §Release tagging says:
"`.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config)
is code-bearing for tagging purposes." Phase 176's commits change `test/`, `e2e/`, `eslint.config.js`
and `CHANGELOG.md` — by that definition code-bearing, i.e. **not** exempt. Deferring the actual tag to
Phase 178 (QUAL-04) may be a defensible owner decision; recording a false exemption rationale for it is
not, and it is the same "the record must be true" standard plans 176-01/176-02 applied to the eslint
comment and the 3.27.0 bullet.

**Fix:** add the phase-176 change set to `CHANGELOG.md` (either a new `## [Unreleased]` bullet block or a
`[3.27.1]` section created with the version bump at ship time, per `AGENTS.md` rules 4-5), and reword
`176-SUITE-RECORD.md:74-75` to say the phase's commits *are* code-bearing and that the tag is deferred
to Phase 178 by owner decision, rather than claiming exemption.

## Info

### IN-01: W-4's messages assert ordering and negative inventory that the case never checks

**File:** `test/pass-token.test.mjs:371-375`
**Severity:** INFO

The failure message reads "the unset-env fail-closed guard (if (clockToken)) must stay **FIRST** in the
oidc-clock window", but the assertion is `assert.match(win, /if\s*\(\s*clockToken\s*\)/)` — presence
only, no positional check. Likewise the case header asserts "`PASS_ROUTES` must not gain it" but nothing
asserts `PASS_ROUTES` membership. Either narrow the prose to "must stay present" or add the ordering
check (`win.indexOf('if (clockToken)') < win.indexOf('timingSafeEqual')`).

**Fix:** align message to assertion, or assert order explicitly.

### IN-02: "cannot be parsed as a module" is verified with a script parse

**File:** `test/eslint-config.test.mjs:49-57`
**Severity:** INFO

`new vm.Script(...)` parses in *script* mode. It happens to reject top-level `return` with the same
message, so the current fixtures are covered, but the claim in `eslint.config.js:8-9` is about module
parsing. A fixture that is script-illegal for an unrelated reason would need the exact
`Illegal return statement` text to pass — the pin is narrower than its comment.

**Fix (optional):** additionally assert module-mode rejection, e.g.
`await assert.rejects(import(pathToFileURL(path.join(REPO, rel)).href), SyntaxError)` — the fixtures are
never executed, so the throw is the whole behaviour. Or reword the claim to "cannot be parsed".

### IN-03: the e2e fixture cleanup is asymmetric — orphan tasks accumulate on a reused server

**File:** `e2e/time-timer-flows.spec.mjs:111-122`
**Severity:** INFO

Projects are cleaned by a run-independent predicate (`!String(p.id).startsWith('p_tt_')`), but tasks are
cleaned only by this run's exact key (`t.key !== TASK_KEY`). Under `E2E_REUSE_SERVER=true` each run
therefore leaves one task whose `project` points at a project the same mutation just deleted — dangling
references the client may render or warn on, and unbounded growth of `tasks`.

**Fix:** filter with the same predicate: `...(doc.doc.data.tasks || []).filter(t => t.key !== TASK_KEY && !String(t.project || '').startsWith('p_tt_'))`.

### IN-04: Flow 4 dereferences the bar without a guard inside `page.evaluate`

**File:** `e2e/time-timer-flows.spec.mjs:370-372`
**Severity:** INFO

`const bar = document.querySelector('.timerbar'); bar.dataset.ttProbe = '1';` throws
`TypeError: Cannot set properties of null` if the bar is absent, surfacing as an opaque evaluate
rejection instead of the real failure ("the bar did not mount"). The suite's own `must()` convention
exists to keep failures legible.

**Fix:** `if (!bar || !elapsed) throw new Error('timer bar not mounted for the tick window');` before use.

### IN-05: Flow 2 freezes a user-visible inconsistency as "honest"

**File:** `e2e/time-timer-flows.spec.mjs:296-301`
**Severity:** INFO

The case pins that after an intra-workspace return the bar stays absent **and the row reads START while
the server still has the timer running** (the timer is only reset at the next flow's start). That is
accurate to today's product and owner-approved (D-15), and 172-VERIFICATION now records it as verified
behaviour — but the pin means any future fix (re-hydrating the timer on intra-workspace navigation) must
edit this spec. Recorded so the coupling is not discovered later as a surprise red.

**Fix:** none required (record-only). Consider a comment in the case naming the product follow-up.

### IN-06: `## [Unreleased]` sits below the newest release heading

**File:** `CHANGELOG.md:93`
**Severity:** INFO

Keep-a-Changelog order is newest-first, but `## [Unreleased]` appears after `[3.27.0]` … `[3.21.5]`.
Pre-existing and untouched by this phase — noted only because WR-05's fix will want to insert a new
section, and the natural place is above `[3.27.0]`, not at the existing `[Unreleased]` marker.

**Fix:** none required for this phase; if WR-05 is applied, put the new content above `[3.27.0]`.

---

_Reviewed: 2026-12-12T19:02:51Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
