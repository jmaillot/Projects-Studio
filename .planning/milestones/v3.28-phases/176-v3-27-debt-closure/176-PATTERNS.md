# Phase 176: v3.27 Debt Closure - Pattern Map

**Mapped:** 2026-12-12
**Files analyzed:** 8 (2 created, 6 modified) + 2 optional phase-close records
**Analogs found:** 8 / 8 (all have a direct in-tree analog; no "no analog" rows)

> **Byte-moving phase, four different toolchains.** Nothing here is a new feature: two test files are
> created, one config comment and two suite files move bytes, and the rest is planning-record prose.
> The whole phase is *pin discipline + record accuracy*, so the analogs below are chosen for their
> **assertion shape** (falsifying, named, message-carrying) and their **record shape** (proof line,
> frontmatter flip, verbatim limitation note) — not for their business logic.

> **Tracked-source gate (#3645):** every analog path below was verified this session with
> `git ls-files -- <path>` and is git-TRACKED in-tree source. No gitignored capability mirror
> (`.gsd/capabilities/…`, `.claude/…`) is emitted anywhere in this document.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `test/eslint-config.test.mjs` **(new)** | test — standalone pin suite | file-I/O (static fs scan + config import) | `test/oidc-gates.test.mjs` (suite shape) + `test/compose-config.test.mjs:29-41` (single-claim pin) + `test/dependencies.test.mjs` (config contract) | role-match (+exact for the claim shape) |
| `e2e/time-timer-flows.spec.mjs` **(new)** | test — e2e spec | request-response + DOM observation | `e2e/deep-link.spec.mjs` (fixture + deep-link/F5) + `e2e/flows.spec.mjs:61-91` (must/newContext/signIn) + `e2e/await-access.spec.mjs:24-29` (document.hidden precedent) | role-match (composition of three exact-pattern sources) |
| `test/pass-token.test.mjs` **(modify, +2 named cases)** | test — source pin suite | file-I/O (brace-window slice over `server.js`) | itself — `routeWindow()` `:150-160`, unknown-route throw `:322`, brace-bound case `:306-323`, per-route array `:186-206` | exact (self-extension, the file is its own analog) |
| `eslint.config.js` **(modify, comment only)** | config (exemption rationale) | transform (prose edit, zero behavior) | itself `:6-16`; sibling comment discipline `:46-57`, `:78-90` | exact (self) |
| `CHANGELOG.md` **(modify, `[3.27.0]` two sentences)** | docs (release record) | transform (evidence-derived prose) | itself `:8-14`; corrected-fact wording already exists in `.planning/PROJECT.md:19`, `.planning/MILESTONES.md:23-24`, `.planning/RETROSPECTIVE.md:988` | exact (self + evidence twins) |
| `.planning/milestones/v3.27-phases/175-…/175-REVIEW-DISPOSITION.md` **(modify: frontmatter + rows)** | planning record (disposition ledger) | transform (status flip + proof line) | itself `:1-53` (frontmatter contract) + `:55-73` (vocabulary line) | exact (self) |
| `.planning/milestones/v3.27-phases/172-…/172-VERIFICATION.md` **(modify: status/human items)** | planning record (verification report) | transform (status flip + proof lines) | itself — `human_verification:` block `:77-83`, status line `:90`, prose `:199-204`, truth rows `:113-114` | exact (self) |
| `.planning/phases/176-…/176-VERIFICATION.md` **(created at verify)** | planning record (phase verification) | transform | `.planning/milestones/v3.27-phases/175-…/175-VERIFICATION.md` | role-match |
| *(optional close)* `.planning/STATE.md`, `.planning/ROADMAP.md` | planning record (position/status) | transform | itself — `STATE.md:39` (§176 row), `ROADMAP.md:11,17-26` (§176) | exact (self) |

**Explicitly NOT modified** (byte scope, per D-03/D-06/D-09): `server.js`, `src/**`, `export/**`,
`mcp.js`, `package.json`/`package-lock.json`, the `routeWindow` slicer body, `test/fixtures/*`.
`dist/` and `playwright-report/` are **not** pinned by the new suite (D-06).

---

## Pattern Assignments

### 1. `test/eslint-config.test.mjs` — new standalone pin suite (test, file-I/O)

**Analog:** `test/oidc-gates.test.mjs` for *suite shape* (header block that states every claim,
`node:assert/strict` + `node:test`, fs reads, one named `test()` per claim, falsifying sub-assertions),
and `test/compose-config.test.mjs:29-41` for *one-claim-one-case* granularity.

**Why:** D-05 asks for the dedicated pin-suite pattern; D-07 asks that **every claim the corrected
comment makes becomes a tested fact**. `oidc-gates.test.mjs` is the repo's canonical "the comment is
the contract, the suite executes it" file — its header block (`:1-41`) enumerates gates (a)/(b)/(c)
and each gate is a named case below with a message that says what broke.

**Imports / harness pattern** (`test/oidc-gates.test.mjs:42-51`, copy this shape):
```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const server = read('server.js');
const oidc = read('oidc.js');
```
For this suite the two reads are `read('eslint.config.js')` (for the comment text) and
`read('test/fixtures/pass-token-gate-wrapped.mjs')` / `…-weakened.mjs` (fixture bodies). The
`ignores` array itself is best read **structurally**, not by regex:

```javascript
/* The array is the contract — assert it structurally (no formatting pin). */
const cfg = (await import('../eslint.config.js')).default;      // top-level await is legal in .mjs
const ignores = cfg[0].ignores;
assert.ok(Array.isArray(ignores), 'the first config object carries the ignores array');
```
(`eslint.config.js` default-exports the flat array — `:4`; `@eslint/js` and `globals` are devDeps,
so the import is safe and dependency-test-clean, cf. `test/dependencies.test.mjs`.)

**Single-claim pin shape** (`test/compose-config.test.mjs:29-41` — copy this density):
```javascript
test('compose forwards MASTER_KEY_PREVIOUS via optional :- form, directly after MASTER_KEY', () => {
  const lines = readFileSync(COMPOSE, 'utf8').split('\n');
  const masterIdx = lines.findIndex(l => l.trim().startsWith('MASTER_KEY:'));
  assert.ok(masterIdx !== -1, 'MASTER_KEY line exists in docker-compose.yml');
  …
  assert.equal(prevIdx, masterIdx + 1, 'MASTER_KEY_PREVIOUS is the line immediately after MASTER_KEY (D-07)');
});
```

**The four assertions this suite must carry** (D-07 full claim coverage — each is its own named
`test()` with a message naming *what is false*):

1. **Both fixture paths in `ignores`, and no other non-build-output exemption** (176-01 case 1 — the
   membership sketch below is the floor, not the whole pin): assert both paths are included, then
   prove exclusivity by filtering the build-output entries out and deep-equalling the remainder to the
   two fixtures, so a third fixture, `test/**`, or `src/**` reds the case. The build-output entries
   themselves are never asserted (adding or removing one keeps the case green) — that is the D-06
   byte-scope discipline, not an omission. `176-01-PLAN.md` case 1 is authoritative where this sketch
   and the plan differ.
   ```javascript
   for (const p of ['test/fixtures/pass-token-gate-wrapped.mjs', 'test/fixtures/pass-token-gate-weakened.mjs'])
     assert.ok(ignores.includes(p), `${p} must stay in eslint's ignores — it is a preserved BUG fragment, not lintable code`);
   ```
   `dist/` / `playwright-report/` deliberately not pinned (D-06).

2. **Each fixture genuinely unparseable (top-level `return`).** Verified this session: *both*
   fixtures throw `SyntaxError: Illegal return statement` when compiled as a classic script, which is
   the executable form of "cannot be parsed as a module":
   ```javascript
   import vm from 'node:vm';
   for (const rel of FIXTURES) {
     assert.throws(
       () => new vm.Script(read(rel), { filename: rel }),
       /Illegal return statement/,
       `${rel} must be genuinely unparseable (top-level return) — that is the exemption's premise (the bug is the point under test)`,
     );
   }
   ```
   ⚠ `new Function(src)` does **not** throw here (function-body `return` is legal) — do not use it.

3. **Per-file in-file `prettier-ignore` status, asserted per file and matching the corrected comment.**
   Verified this session: `test/fixtures/pass-token-gate-wrapped.mjs:16` carries `/* prettier-ignore */`
   immediately above the reflowed `if`; `test/fixtures/pass-token-gate-weakened.mjs` carries **no**
   directive (16 lines, first line is the FIXTURE-ONLY comment). So:
   ```javascript
   assert.match(read('test/fixtures/pass-token-gate-wrapped.mjs'),
     /\/\* prettier-ignore \*\/\nif \(pathname === '\/api\/internal\/reminder-pass'/,
     'the reflowed fixture carries the in-file prettier-ignore directive that keeps its multi-line shape');
   assert.doesNotMatch(read('test/fixtures/pass-token-gate-weakened.mjs'),
     /prettier-ignore/,
     'the weakened fixture carries NO prettier-ignore directive — the comment must not claim one (WR-04 ground truth)');
   ```
   Supporting fact (verified, not a claim to encode loosely): `npx prettier --check` on both files is
   currently clean — the wrapped fixture **depends** on the directive; the weakened one is clean *by
   shape* (single-line guard fits printWidth 160). The corrected comment must say exactly that, not
   "both are prettier-ignored".

4. **The corrected comment's own sentences.** Read `eslint.config.js`, isolate the leading block
   comment, and assert the claims that can drift — e.g. that it names both fixture paths, that it
   states the fragments are non-modules/unparseable, and that it no longer claims a prettier-ignore
   for the weakened fixture. Shape analog: `test/oidc-gates.test.mjs:127-131` ("pin that the legit
   line survives so the scan cannot be 'fixed' by deleting the emission entirely").

**Error-handling/messaging convention** (whole suite): every `assert.*` carries a message that names
the *consequence*, not the comparison — `oidc-gates.test.mjs:123-125,167-170,245-247` and
`pass-token.test.mjs:167-172` are the house style ("…a dropped precheck + unset env becomes an auth
bypass").

---

### 2. `e2e/time-timer-flows.spec.mjs` — new e2e spec (test, request-response + DOM)

**Analogs (compose, don't invent):**
- header/limitation-note shape: `e2e/await-access.spec.mjs:1-30` — a block comment that states the
  cases *and* the platform limitation verbatim before any code;
- fixtures + deep-link/F5 flow: `e2e/deep-link.spec.mjs:13-125` (catalogue import, `fmt`, fixture
  `beforeAll` via `withAcmeDoc`, UI `signIn`);
- conventions + `must`/`newContext`/`signIn` helpers: `e2e/flows.spec.mjs:1-23,61-91`;
- catalogue keys: `src/locales/en.json:2490-2500` (`a11y.timerStart`, `a11y.timerStop`,
  `toast.timerStarted`, `toast.timerStopped`).

**Header — copy this limitation-note shape verbatim in spirit** (`e2e/await-access.spec.mjs:24-29`):
```javascript
   A2 note (78-VALIDATION): the document.hidden pause is pinned at unit
   level (test/creation-gate-client.test.mjs — the guard-first tick);
   Playwright cannot flip document.hidden, so dispatching
   visibilitychange here can only prove the resume path, not the pause.
```
D-15 requires the same sentence about `test/time-timer-client.test.mjs` (the guard-first tick pin is
at `:390-396` of that file, `barTick` guard at `src/components/timer-bar.js:107`).

**Imports + catalogue (exact, from `e2e/deep-link.spec.mjs:13-21`):**
```javascript
import { test, expect } from '@playwright/test';
import { BASE_URL, OWNER, apiClient, clientIp, newRunId, withAcmeDoc } from './helpers/setup.mjs';
import en from '../src/locales/en.json' with { type: 'json' };
const fmt = (key, vars) => { … };   // deep-link.spec.mjs:23-28 shape
```

**Fixture — two projects + one task via `withAcmeDoc`** (`e2e/deep-link.spec.mjs:44-103` is the exact
recipe; reuse its project object `:47-67` and task object `:73-98` field-for-field, renaming the ids
`p_tt_…` / `t_tt_…`). Requirements:
- **two** projects (proj A with the task, proj B for the teardown leg) and their ids appended to
  `doc.doc.data.projOrder`;
- idempotent across runs on a persistent e2e server — filter stale fixtures by key before appending
  (`deep-link.spec.mjs:70-74`);
- the throwaway account: reuse `OWNER` + `clientIp(run, tag)` (D-18 says "same signup path other
  specs use"; `await-access.spec.mjs:156-166` shows the API-signup variant if a *member* is wanted —
  for this spec the OWNER-with-real-membership is simpler and timers require a real membership,
  `server.js:14204-14205`).

**Sign-in helper — copy `e2e/deep-link.spec.mjs:108-114`** (`page.goto('/')` → labelled fields →
`toHaveURL(/\/w\/acme$/)`).

**Selectors (catalogue-backed; all verified in source):**

| Surface | Selector | Source |
|---|---|---|
| row start control | `button[data-a='timerStart'][data-id='<id>']` | `src/components/timer-button.js:36` |
| row stop control | `button[data-a='timerStop'][data-id='<id>']` | `src/components/timer-button.js:30` |
| accessible names | `getByRole('button', { name: fmt('a11y.timerStart', { name: title }) })` / `fmt('a11y.timerStop')` | `en.json:2490-2491` |
| the bar | `page.locator('.timerbar')`, `page.getByRole('timer')` | `timer-bar.js:133,137` |
| elapsed readout | `page.locator('.timerbar .tb-elapsed')` | `timer-bar.js:144,147` |
| project tab | `page.locator(\`button.tab[data-tab='table']\`)` | `src/pages/project.js:83-91` |
| routes | `/w/acme/project/<key>`, `/w/acme/task/<key>` | `src/shell/render.js:152-157` |

**Flow 1 — deep-link F5 remount (`e2e/deep-link.spec.mjs:120-145` shape):** start the timer from the
project board, `page.goto('/w/acme/task/<key>')`, assert `.timerbar` visible **and** the running task's
row control is the STOP button, then `page.reload()` and re-assert both. This is the executable form of
IN-06 ordering (`main.js:437-448`, cited in `172-VERIFICATION.md:96`).

**Flow 2 — tab-switch keeps / other-project tears down / back re-mounts:** click
`button.tab[data-tab='table']` (same route+id ⇒ `sameProject` true ⇒ `go()` must NOT call
`stopTimerBar`, `src/shell/render.js:97-100`) → bar still visible; `page.goto` proj B → bar count 0;
`page.goto` back to proj A → bar visible again. Unit twin already exists for the gate itself:
`test/time-timer-client.test.mjs:567` ("a same-project tab switch never reaches stopTimerBar; another
project tears the bar down").

**Flow 3 — resume path only:** `page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))`
then assert the readout is still `fmtMinutes`-consistent. Dispatch can only reach the `!document.hidden`
branch — say so in the comment, citing the await-access precedent (D-15).

**Flow 4 — tick discipline — ⚠ see "Facts that constrain the plan" §1 before writing this case.**
`barTick` writes `fmtMinutes(Math.max(1, Math.round((Date.now() - barStartedAt) / 60000)))`
(`timer-bar.js:105-111`; `fmtMinutes` at `src/core/i18n.js:553-560`) — i.e. the displayed string is
**minute-granular and constant at `1m` for the first ~90 s**. A "strictly increasing at 3 samples a few
seconds apart" assertion (D-17) cannot pass on the real tree. The honest, non-90-s alternative that
still proves the two real claims ("one text-node update/second" + "no other DOM churn") is a
MutationObserver window in the page:
```javascript
const records = await page.evaluate(async () => {
  const bar = document.querySelector('.timerbar');
  const seen = [];
  const mo = new MutationObserver(rs => seen.push(...rs));
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  await new Promise(r => setTimeout(r, 3500));       // > 3 ticks, well under any 90 s wait
  mo.disconnect();
  return seen.map(r => ({
    type: r.type,
    inElapsed: !!(r.target.parentElement?.classList.contains('tb-elapsed') || r.target.classList?.contains('tb-elapsed')),
    insideBar: bar.contains(r.target.nodeType === 1 ? r.target : r.target.parentElement),
  }));
});
expect(records.length).toBeGreaterThan(0);           // the tick really fires
expect(records.every(r => r.inElapsed && r.insideBar)).toBe(true); // ONLY .tb-elapsed churns
```
The readout itself is asserted as `expect(elapsedText).toBe(fmtMinutesFromStartedAt)` (stable across
samples) — that is the *no-accumulator, server-derived* truth. If a monotonic increase must be shown,
the only faithful way is crossing a minute boundary (≥60 s) — record that as an explicit, documented
trade-off instead of asserting something the rounding makes false.

---

### 3. `test/pass-token.test.mjs` — append exactly two named cases (test, file-I/O)

**Analog: the file itself.** Reuse `routeWindow()` (`:150-160`) unchanged (D-09 forbids touching the
slicer), the unknown-route throw assertion (`:322`), and the named-case-with-consequence-message style
(`:162-174`). Both new cases go **after** `:323`.

**W-3 — "routeWindow rejects a pathname.match-shaped gate with a clear throw".** Use the *real*
match-shaped route so the case documents the live tree, not a synthetic string. Verified this session:
`server.js:14291` is `const admissionPolicyMatch = pathname.match(/^\/api\/admin\/admission-policy$/)`
and `routeWindow(SERVER, '/api/admin/admission-policy')` throws
`AssertionError: route /api/admin/admission-policy not found in server.js — did the path rename? The
per-route pin must follow it.`
```javascript
/* W-3 (DEBT-02): PIN-01's slicer only slices `pathname === '<path>'` shapes. The ADM-02 route
   (server.js:14291) already uses `pathname.match(/^…$/)`. This case pins the LIMITATION AS
   CONTRACT: a match-shaped gate surfaces as the documented clear throw, never a silent wrong
   window. The slicer itself is untouched (DEBT-02: coverage widened, contract unchanged). */
test('routeWindow rejects a pathname.match-shaped gate with a clear throw (W-3)', () => {
  assert.throws(
    () => routeWindow(SERVER, '/api/admin/admission-policy'),
    /route \/api\/admin\/admission-policy not found in server\.js/,
    'a match-shaped gate must fail loudly with the named route — the documented limitation, not a silent slice',
  );
});
```

**W-4 — "the oidc-clock route window covers the full inline sha256+timingSafeEqual gate".** Verified
this session: `routeWindow(SERVER, '/api/internal/oidc-clock')` returns a 1,267-char brace-bounded
window containing all five facts below (regexes `\s*`-tolerant, window shape, per `:162-174`):
```javascript
/* W-4 (DEBT-02): the SEVENTH timing-safe gate (server.js:8376-8392) — inline sha256 +
   timingSafeEqual, outside PIN-01's 4+1 passTokenOk arithmetic. Behaviourally covered by
   test/oidc-sso.test.mjs:1138-1146; this case gives it the window-shaped per-route pin. */
test('the oidc-clock route window covers the full inline sha256+timingSafeEqual gate (W-4)', () => {
  const win = routeWindow(SERVER, '/api/internal/oidc-clock');
  assert.match(win, /const\s+clockToken\s*=\s*process\.env\.OIDC_TEST_CLOCK_TOKEN\s*;/, 'the env read must stay inside the route window');
  assert.match(win, /createHash\(\s*['"]sha256['"]\s*\)/, 'both sides must still be SHA-256 hashed');
  assert.match(win, /crypto\.timingSafeEqual\(\s*a\s*,\s*b\s*\)/, 'the digest compare must still run through timingSafeEqual');
  assert.match(win, /if\s*\(\s*clockToken\s*\)/, 'the unset-env fail-closed guard must come first (no plain-string inequality)');
  assert.match(win, /fail\(\s*res,\s*404,\s*'notFound',\s*'Not found'\s*\)/, 'an unset/wrong token must stay a bare 404 — the no-oracle shape');
  assert.doesNotMatch(win, /=+\s*req\.headers\['x-oidc-clock-token'\]/, 'the token must never be compared with ===/==');
});
```
Note: do **not** extend `PASS_ROUTES` (`:186-190`) — that array drives the `passTokenOk` precheck/call
pins and means "routes that call the helper"; oidc-clock calls neither and would produce false reds.

---

### 4. `eslint.config.js` — comment rewrite only (config, transform)

**Analog: itself `:6-16`.** Zero behavioral change; the `ignores` array stays byte-identical (both
fixture paths are already there — verified). What must change is that **every sentence becomes true**
(D-08). Current false claims:
1. "exactly as prettier never formats them (in-file prettier-ignore)" — false for
   `pass-token-gate-weakened.mjs` (no directive; WR-04). True statement: the *wrapped* fixture is
   protected by its in-file `/* prettier-ignore */` (`:16`); the *weakened* fixture is already
   prettier-clean by shape (single-line guard inside printWidth 160) and needs no directive.
2. The comment should also name the new pin suite so the rationale and its proof are adjacent (the
   `:46-57` / `:78-90` blocks model "comment cites the thing that executes it").

**Comment style to copy** (`:46-57`): short claim → why → pointer to the enforcing test. Do not
introduce new `ignores` entries, rules-off, or file declarations.

---

### 5. `CHANGELOG.md` — correct two sentences inside `[3.27.0]` (docs, transform)

**Analog: itself, `CHANGELOG.md:8-14`.** D-01 forbids a corrigendum section/revision note; the edit is
in place on line `:14` (and only the clauses WR-01/WR-02 name, D-03).

**The false text (line 14, verbatim):**
```
- Phase 175 — integrated gate re-freeze & release: the ordinary qualification gate re-sealed once at the measured candidate (skip allowance copied forward byte-identically from the archived 170 file, sealed-evidence listing pair frozen at 1,273 files), then tagged and published.
```
Two defects: (a) "copied forward **byte-identically**" — `cmp` disproves it (WR-01); (b) "**re-sealed
once**" — omits the red first invocation (WR-02).

**Do not write the replacement from memory (D-02). The corrected facts already exist, evidence-derived,
in three 175-close records — lift the wording from them and cross-check against `175-GATE.md`:**
- `.planning/PROJECT.md:19` — "run 1 red on lint/format (D-14 halt, owner-authorized fix batch), run 2
  green — 3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0 == prediction, digest `7b68e6aa…`".
- `.planning/MILESTONES.md:23-24` — same pair, plus "candidate `da66fe9e7a4c…`", "`cmp` silent",
  "1,273 files".
- `.planning/RETROSPECTIVE.md:988` — "run 1 red on lint/format (D-14 halt, owner-authorized fix batch
  `da66fe9e`), run 2 green" (⚠ this line's parenthetical conflates the halt candidate and the fix
  batch — cross-check against `175-GATE.md` and `175-02-SUMMARY.md` before copying; do not inherit its
  ambiguity).
- `.planning/milestones/v3.27-phases/175-…/175-GATE.md:1-16` — the receipt: candidate
  `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, all four legs exit 0, footer "tests 3648 / pass 3614 /
  fail 0 / skipped 34", skip digest `7b68e6aa…`, allowance ADDED 2 / REMOVED 1.

**Shape of the corrected sentence** (house style, one sentence, parenthetical evidence):
> the ordinary qualification gate re-sealed at the measured candidate — the skip allowance copied
> forward from the archived 170 file **reconciles with added 2 / removed 1** (not byte-identical), the
> sealed-evidence listing pair frozen at 1,273 files; **run 1 halted red on lint/format (D-14), and the
> authorized second run at `da66fe9e` re-sealed green** (3648/3614/0/34) — then tagged and published.

Keep the line's other clauses (tag/publish) byte-intact; keep the em-dash/backtick conventions of
`:8-14`. The "No product bytes changed" line `:19` belongs to `[3.26.3]` — untouched.

---

### 6. `175-REVIEW-DISPOSITION.md` — flip rows + frontmatter (planning record, transform)

**Analog: itself `:1-53` (frontmatter contract) and `:55-73` (vocabulary + preservation rules).**

Current state: 11 findings, all `disposition: open`, `open: 11 / total: 11` (`:5-52`).

Per-row edit shape (frontmatter, copy the existing block style):
```yaml
  - id: WR-01
    severity: warning
    disposition: fixed        # see vocabulary note below
    title: "…"
    proof: "CHANGELOG.md:14 — corrected sentence now states added 2 / removed 1 (not byte-identical), derived from 175-GATE.md"
```
and the table row `:59-62` gains the same proof in the `Source` cell (a `|` in prose is escaped, per
`:73`). Frontmatter must end at `open: 0` (SC1).

**⚠ Two contract facts the planner must resolve before writing (see "Facts that constrain the plan"
§2/§3):** the ledger's own vocabulary is `open | fixed | skipped | deferred` (`:71`) — there is **no
`resolved`** value, and `open: 0` requires all 11 rows (including IN-01..07) to carry a recorded
non-`open` disposition.

---

### 7. `172-VERIFICATION.md` — close the two human items (planning record, transform)

**Analog: itself.** Four surfaces move together, or the record contradicts itself:

1. `behavior_unverified_items:` `:68-76` — the two `why_human` entries must be annotated/retired
   (otherwise the block still asserts "no test executes the interval + DOM" after the spec exists).
2. `human_verification:` `:77-83` — the two YAML items D-19 names; replace with the executed/covered
   status + proof line citing `e2e/time-timer-flows.spec.mjs`, the run outcome, and the
   document.hidden limitation note verbatim.
3. Status prose `:90` — `**Status:** human_needed (…)` → the closed status.
4. Truth rows `:113-114` — `⚠️ PRESENT_BEHAVIOR_UNVERIFIED` → verified with the spec as the evidence.
5. `§ Human Verification Required` `:199-204` — the two numbered items + the `human_needed` sentence.

Proof-line shape to copy: `:96` ("…Executable hydrate pins mount the running bar and reconcile the
abandoned registry in bare Node (client test :584-612)") — claim, then the executable artifact, then
the anchor. Record the outcome as D-20 requires: the spec name + observed run result + the platform
limitation text; **no** archived traces/reports under `.planning`.

---

## Shared Patterns

### Falsifying assertions with consequence messages
**Source:** `test/pass-token.test.mjs:236-304` (the three fixture-falsification cases) and
`test/oidc-gates.test.mjs:194-201` (WR-01/WR-02 tripwires).
**Apply to:** both new/changed test files.
```javascript
/* pass-token.test.mjs:247-251 — a pin is only worth its red */
assert.doesNotMatch(win, /!\s*process\.env\.REMINDER_TEST_TOKEN\s*\|\|/,
  'the weakened fixture DROPS the unset-env precheck — the PRECHECK pin must go red on it (falsification proof, SC-5)');
```
Every negative pin should say which fixture/limitation it would catch, and every positive pin should
carry the bypass it guards (`…a dropped precheck + unset env becomes an auth bypass`).

### Catalogue-backed e2e strings (never raw English)
**Source:** `e2e/flows.spec.mjs:34-58` (`fmt`/`loginDict`) + `e2e/deep-link.spec.mjs:23-28`.
**Apply to:** every asserted label in `e2e/time-timer-flows.spec.mjs` (`a11y.timerStart`,
`a11y.timerStop`, `toast.timerStarted`, `page.auth.signIn`, `common.email`, `common.password`).
Where a selector can be attribute-based, prefer it (`button[data-a='timerStart'][data-id=…]`) and keep
one `aria-label`/catalogue assertion beside it.

### Run-unique client IP per account/context
**Source:** `e2e/helpers/setup.mjs:67-73` (`clientIp`) + `e2e/flows.spec.mjs:71-84` (`newContext`).
**Apply to:** every `apiClient`/`browser.newContext` in the new spec — `extraHTTPHeaders: { 'x-forwarded-for': clientIp(run, tag) }`
so per-IP throttles never cross.

### Record-flip discipline (proof line or it didn't happen)
**Source:** `172-VERIFICATION.md:96` and `175-REVIEW-DISPOSITION.md:73` ("A row the current review no
longer reports is kept and its Source cell flagged…").
**Apply to:** both planning records — each flip carries (a) the corrected tree artifact, (b) the
executable proof, (c) the limitation text where a limitation is documented rather than hacked.

### Limitation-as-comment (never a workaround)
**Source:** `e2e/await-access.spec.mjs:24-29`; `test/pass-token.test.mjs:132-141` (the slicer's
documented limitation); `src/components/timer-bar.js:37-46` (per-file ground truth comments).
**Apply to:** W-3 (slicer limitation pinned as contract) and DEBT-03 (document.hidden pause recorded,
resume tested).

---

## Facts that constrain the plan (verified this session — resolve before writing tasks)

**1. D-17's "strictly increasing" tick assertion cannot pass on the current product code.**
`barTick` renders `fmtMinutes(Math.max(1, Math.round(delta/60000)))` (`timer-bar.js:105-111`);
`fmtMinutes` emits `"1m"` for any `1 ≤ m < 1.5` (`src/core/i18n.js:553-560`). Three samples a few
seconds apart are all `"1m"` — strictly-increasing is false, and no API accepts a client `startedAt`
(`server.js:14252-14260` — body is `action|taskId|decision` only), so the readout cannot be
back-dated. The claims that *can* be proven without a 90 s wait are exactly the two the record states:
one text-node update per second and no other DOM churn (MutationObserver window, §2 Flow 4), plus
readout == server-derived `fmtMinutes`. **Planner decision needed:** restate D-17 as
"stable readout + mutation-scope" (recommended, keeps the honesty of `172-VERIFICATION.md:203`'s
"no accumulated drift" via the derivation) or accept a documented ≥60 s wait.

**2. The ledger has no `resolved` disposition, and `open: 0` cannot be reached by WR rows alone.**
`175-REVIEW-DISPOSITION.md:71` defines `open | fixed | skipped | deferred`; D-04 says "flip
`disposition: open` → resolved"; SC1/ROADMAP:22 require `open: 0` across the file, whose other 7 rows
are IN-01..07 (out of D-03's byte scope). A consistent plan must (a) use the ledger's own word
(`fixed` for WR-01..04), and (b) give IN-01..07 explicit record-only dispositions (`deferred` with a
one-line reason in `Source`, per `:72-73`) so the frontmatter can honestly read `open: 0`. Flag this
to the user rather than silently widening byte scope — no code moves for the IN rows.

**3. The suite-count arithmetic in D-12 is incomplete.** D-12's "suite 3648 → 3650" counts only the
two `pass-token` cases; D-05 adds a whole new `test/eslint-config.test.mjs` (≥4 cases by D-07).
`npm test` globs `test/*.test.mjs` (`package.json:21`), so the real entering→leaving delta is
`3648 + 2 + N(eslint-config)`. The Phase 178 prediction must state `N` explicitly (derivable from the
final case list); do not carry "3650" forward as the exit count.

**4. `test/eslint-config.test.mjs` must not fail the dependency contract.**
`test/dependencies.test.mjs` pins the runtime dependency set; this suite imports only `node:assert`,
`node:test`, `node:fs`, `node:path`, `node:url`, `node:vm` (+ the dynamic import of the repo's own
config). No new dependency — safe.

**5. `routeWindow` stays untouched.** D-09/DEBT-02 forbid extending the slicer. Both new cases are
`test(...)` additions; the W-3 case proves the *existing* throw (verified: `AssertionError: route
/api/admin/admission-policy not found…`), the W-4 case proves the *existing* window (verified: 1,267
chars, all five facts present).

**6. `172-VERIFICATION.md` frontmatter says `status: passed` while the prose says `human_needed`.**
Both must be reconciled in the same edit (see §7 list) or Phase 178's evidence walk will read a
contradictory record.

---

## No Analog Found

None. Every file in scope maps to an existing, git-tracked in-tree analog (two of them to themselves).

---

## Metadata

**Analog search scope:** `test/`, `e2e/` (+ `e2e/helpers/`), repository root config
(`eslint.config.js`, `package.json`, `.prettierignore`), `src/components`, `src/shell`,
`src/pages`, `src/core`, `.planning/milestones/v3.27-phases/{172,175}/`, `.planning/{PROJECT,MILESTONES,RETROSPECTIVE,STATE,ROADMAP}.md`, `.planning/v3.27-INTEGRATION-CHECK.md`
**Files scanned:** 27 read in full or by targeted range (incl. `server.js:8370-8400,14165-14295`,
`test/pass-token.test.mjs`, `test/oidc-gates.test.mjs`, `e2e/await-access.spec.mjs`,
`e2e/deep-link.spec.mjs`, `e2e/flows.spec.mjs:1-335`, `175-GATE.md`, `175-REVIEW-DISPOSITION.md`,
`172-VERIFICATION.md`)
**Runtime verifications performed (read-only):** `routeWindow` throw on the ADM-02 match-shaped path;
`routeWindow` window content for `/api/internal/oidc-clock`; `new vm.Script` on both fixtures
(`Illegal return statement`); `prettier --check` on both fixtures (clean); `eslint` on both fixtures
(ignored); `git ls-files` on every analog path (all tracked)
**Pattern extraction date:** 2026-12-12
