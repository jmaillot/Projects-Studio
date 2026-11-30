# Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair - Research

**Researched:** 2026-11-29
**Domain:** Prettier ignore semantics · token-based i18n scanner heuristics · Playwright import-time failure semantics
**Confidence:** HIGH (all claims below were reproduced empirically on this tree this session)

## Summary

Every claim in this phase was verified by running the actual tools on the actual tree. The i18n misfire is real and was reproduced: `npx prettier src/pages/inbox.js` strips the parens from `({ due_reminder: 'dueReminder', past_due: 'pastDue' })[first.type]` (→ `{…}[first.type]`), which makes the object literal "immediately indexed", and `isDisplayTableObject()` (scripts/i18n-scan.mjs:991-1013) then classifies the two camelCase values as display names. `scanSource` on the reformatted text emits exactly two `ruleDisplayName` findings (`dueReminder`, `pastDue`) versus zero on the current text. On the current tree the closing paren breaks the adjacency `frame.close + 1 === '['` that `isDisplayTableObject` requires — that paren is the entire defense.

One **discovered deviation from the CONTEXT's assumptions**: CAR-03 ("generator and artifact **still** agree") is currently **red**. `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` exits 1 with a 39-line diff, because commit 8953d1dc (87-4) hand-appended `tzPreselect` (+ the `resolveTz` import and the 87-04 header prose) to the generated artifact without teaching the generator to preserve it. The generator (scripts/gen-timezones.mjs:53-60) blindly rewrites the whole file. Making criterion 3 pass requires a scripts/-side fix (marker-based splicing), which is allowed (only `src/`/`server.js` behaviour is frozen) but must be planned as a task, not assumed to be a no-op verification.

A second critical measurement: Prettier **would** rewrite all four carve-out paths today (measured deltas below), and Prettier 3.10.1 **does** skip explicitly-passed files that match `.prettierignore` (verified by a sandbox experiment). So criterion 1's byte-identity can only hold **after** the ignore entries exist — D-122-12's literal ordering ("--write first, expect empty git status, then write entries") would modify the four files if executed verbatim. The correct sequence is: measure on scratch copies → write the entries → then `--check`/`--write` on the explicit paths is a verified no-op.

**Primary recommendation:** Three commits per D-122-13, in order: (1) carve-outs with scratch-measured reasons + a generator tail-preservation fix for CAR-03, (2) the targeted scanner rule + revert-verified regression test, (3) the await-access spec repair + one full baseline e2e run recorded in `122-E2E-BASELINE.md`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-122-1:** Targeted rule, not structural rewrite. Add a narrow rule to `scripts/i18n-scan.mjs` recognizing concatenation-into-key forms (`'prefix.' + var`) as catalogue lookups, not display tables. Smallest diff inside the ~1300-line heuristic engine, directly provable by the regression case. — reversible
- **D-122-2:** Revert-verified regression evidence: the new regression case must fail against the pre-fix scanner; red run recorded in `notes/` (Phase 121-01 mutation-evidence style, D-121-5).
- **D-122-3:** Scratch proof stored in phase dir under `notes/` (D-121-2 phase-dir-only convention).
- **D-122-4:** Narrow repair: `e2e/await-access.spec.mjs` only. Sole spec carrying the module-top-level assertion loop (lines 46–57). No structural guard helper, no other-spec audit.
- **D-122-5:** One `test()`, loop inside, keeping the WSG-11 comment block. Smallest diff.
- **D-122-6:** One recorded baseline run. `npm run e2e` runs once; failure list recorded verbatim; Phase 123 compares against exactly that list.
- **D-122-7:** Key list updated to real keys: `settings.operator.demoteNote`, `settings.operator.demoteConfirmBody`, `settings.operator.confirm` (spec's `demoteShort`/`demoteConfirm` do not exist — renamed in e285e9f4).
- **D-122-8:** Baseline file `122-E2E-BASELINE.md` in the phase dir.
- **D-122-9:** Each baseline failure listed by spec name AND first failure signature line.
- **D-122-10:** Per-entry `.prettierignore` comments — each entry gets its own comment line immediately above it.
- **D-122-11:** Measured values inline in each comment.
- **D-122-12:** Measure-first (see Pitfall 1 — the literal ordering needs reconciliation with measured reality).
- **D-122-13:** Three operation-typed commits: (1) CAR-01..04, (2) SCN-01..03, (3) E2E-01..03. Each independently green.
- **D-122-14:** E2E run budget: explicit 15–20 min timeout; on exceed record partial and retry once; wall clock reported in SUMMARY.
- **D-122-15:** Regression test extends existing `test/i18n-scan.test.mjs`.

### the agent's Discretion
- Exact wording of `.prettierignore` comments and baseline file format.
- The concrete shape of the targeted scanner rule (concatenation recognition) within D-122-1's narrow scope.
- Internal task ordering within each of the three commits.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CAR-01 | Four `.prettierignore` entries with justification comments | Measured deltas per path (§ Measurements); Prettier 3.10.1 skip-explicit-ignored-paths experiment proves criterion 1 reachable |
| CAR-02 | sw-contract green, `SW_HASH_PIN` byte-identical to b4774cb1 | Pin value verified identical to b4774cb1 today; prettier would change sw.js (64-line delta incl. `(e) =>` → `e =>`, which would also break the verbatim handler-line pins) |
| CAR-03 | Generator/artifact agreement | **Currently failing** — generator strips the hand-appended 87-04 tail (§ CAR-03 divergence) |
| CAR-04 | DEPLOY.md §19 nesting intact | §19 at docs/DEPLOY.md:1691, `services:` at :1449; oidc-docs test untouched by this phase (docs/ is carved out, so prettier can't touch it) |
| SCN-01 | Scanner no longer misclassifies the paren-stripped lookup | Misfire reproduced exactly; rule shape and insertion point identified |
| SCN-02 | Suite green + one regression case | `scanSource` export is the unit-level entry; suite structure mapped |
| SCN-03 | `i18n-pending.json` stays empty | It is `[]` today; the rule must suppress the findings, not allow-list them |
| E2E-01 | Spec asserts real catalogue keys | All 9 post-fix keys verified `ok` in all 5 catalogues (en/fr/nl/de/es) |
| E2E-02 | 155 tests execute, 6 known failures recorded | Import-abort reproduced: `--list` reports **"Total: 0 tests in 0 files"** with the expect error at await-access.spec.mjs:58 |
| E2E-03 | Missing key fails one test, not the run | Wrapping the loop in one `test()` gives exactly the criterion-7 behaviour |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Prettier carve-outs | Build tooling (`.prettierignore`) | — | Config-only; no runtime tier |
| i18n scanner rule | Build-time script (`scripts/`) | — | Scanner runs at build/gate time, not runtime; `src/` untouched |
| E2E gate repair | E2E test tier (`e2e/`) | — | Test-infrastructure repair only |

## Measurements (all taken 2026-11-29 on this tree)

### Prettier would-change deltas (`npx prettier <path> | diff - <path>` line counts)
| Path | Changed lines | Note |
|------|---------------|------|
| `public/sw.js` | 64 | Includes `(e) =>` → `e =>` (arrowParens: avoid) — would break sw-contract's verbatim `(e) => {` pins too |
| `src/lib/timezones.js` | 838 | Whole-list reflow (one-zone-per-line → packed) |
| `README.md` | 32 | |
| `docs/DEPLOY.md` | 98 | Would reflow the §19 compose fragment |
| `docs/MCP-TEMPLATE-PROMPT.md` | 68 | |
| `docs/notification-audit.md` | 78 | |
| `docs/POSTGRES.md` | 10 | |
| `docs/project-templates.md` | 15 | |

These numbers are the "actual measured value" content for the D-122-10/11 per-entry comments. `npx prettier --check public/sw.js src/lib/timezones.js docs README.md` currently warns on 8 files (all four carve-out targets).

### Prettier ignore semantics (sandbox experiment, prettier 3.10.1, the installed version)
With `.prettierignore` containing a file name, `npx prettier --check <ignored-file> <kept-file>` reports only the kept file; exit 0 when only ignored files are passed. **Prettier 3.10.1 filters explicitly-passed CLI arguments against `.prettierignore`.** [VERIFIED: local experiment in /tmp/opencode/igntest with the installed prettier 3.10.1] This is what makes ROADMAP criterion 1's `--check <four paths>` exit 0 achievable once the entries exist.

### Current `.prettierignore` (whole file, verbatim) [VERIFIED: .prettierignore, 7 lines]
```
dist
node_modules
package-lock.json
# GSD-managed planning artifacts: written by tooling, not hand-formatted source.
.planning
.gsd
```
Comment precedent exists (one comment above the planning block); D-122-10 requires per-entry comments, i.e. four more comment+entry pairs appended.

### Config facts
- `.prettierrc.json` (verbatim) [VERIFIED: read this session]: `{ "printWidth": 160, "singleQuote": true, "trailingComma": "all", "arrowParens": "avoid" }` — must remain byte-identical.
- Installed prettier: **3.10.1** (`package.json`: `"prettier": "^3.10.1"`). [VERIFIED: node_modules/prettier/package.json]
- `@playwright/test`: `^1.65.1`. [VERIFIED: package.json:30]
- npm scripts: `i18n:scan` → `node scripts/i18n-scan.mjs`; `e2e` → `playwright test --config e2e/playwright.config.mjs`; `test` → `node --test --test-concurrency=2 test/*.test.mjs`. [VERIFIED: package.json:9-22]

## Standard Stack

No new dependencies (standing constraint). Everything used is already installed:

| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| prettier | 3.10.1 | the reformat engine | already pinned; config frozen |
| @playwright/test | 1.65.1 | the e2e gate | already pinned |
| node:test + assert/strict | built-in | scanner regression test | suite convention (test/i18n-scan.test.mjs:11-12) |
| node:crypto | built-in | sw hash pin | already used by test/sw-contract.test.mjs |

**Installation:** none — zero new npm dependencies.

## Package Legitimacy Audit

No packages are installed in this phase. Audit skipped (nothing to verify).

## Architecture Patterns

### System Architecture Diagram

```
Phase 123 (future): npx prettier --write <zones>
        │
        │  .prettierignore filters public/sw.js, src/lib/timezones.js,
        │  docs/, README.md  ──►  pins/generator/snippet-contract protected
        ▼
src/ tree reformatted (printWidth 160, singleQuote, arrowParens avoid)
        │
        │  paren-stripped lookup shape: { a: 'X', b: 'Y' }[var]
        ▼
scripts/i18n-scan.mjs (scanStringLiterals → displayPosition → isDisplayTableObject)
        │                          ▲
        │  NEW narrow rule:        │  D-122-1: 'prefix.' + var concatenation-
        │  values feeding a dotted-key concatenation are LOOKUP values,
        │  not display names  ─────┘
        ▼
compare(findings, allowList) → exit 0 (pending list stays [])
        │
        ▼
npm run e2e (playwright.config.mjs) → all specs import → 155 tests run
        │  (await-access.spec.mjs no longer throws at module top level)
        ▼
122-E2E-BASELINE.md (6 known failures, verbatim signatures) → Phase 123 compares
```

### The misfire mechanism, precisely (SCN-01)

Current source, `src/pages/inbox.js:65` (97 chars) [VERIFIED: read this session]:
```js
const tName = ({ due_reminder: 'dueReminder', past_due: 'pastDue' })[first.type] || first.type;
const keyName = 'notif.burst.' + tName;
```
Prettier's only change to this region (verified diff of the whole file — exactly two hunks): removes the wrapping parens:
```js
const tName = { due_reminder: 'dueReminder', past_due: 'pastDue' }[first.type] || first.type;
```
(Second hunk: `const typeIc = { mention: 'at-sign', … }[n.type]` is exploded to multi-line — harmless, its values `at-sign`, `clock`, … are lowercase and fail `DISPLAY_WORD`/`PROSE`.)

Scanner chain that fires post-reformat [VERIFIED: scripts/i18n-scan.mjs:968-989, verbatim excerpt]:
```js
if (object && DISPLAY_PROPERTIES.has(object.propName)) return 'ruleDisplayName';
if (object && slot.frame?.constName && DISPLAY_TABLE_CONST.test(slot.frame.constName)) return 'ruleDisplayName';
if (object && isDisplayTableObject(tokens, info, index)) return 'ruleDisplayName';
```
`isDisplayTableObject` (scripts/i18n-scan.mjs:991-1013) requires the object-literal frame's close to be **immediately followed by `[`**:
```js
const after = tokens[frame.close + 1];
if (!after || after.type !== 'punc' || after.value !== '[') return false;
```
- **Today:** `frame.close + 1` is `)`, then `[` → returns false → no finding.
- **Post-reformat:** `frame.close + 1` is `[` → adjacency holds; every string value must match `DISPLAY_WORD = /^[A-Z][A-Za-z0-9]{2,}$/` (scripts/i18n-scan.mjs:198) — `'dueReminder'` and `'pastDue'` do → returns true → both emitted as `ruleDisplayName` at line 65.

`compare()` (scripts/i18n-scan.mjs:1579) puts every `rule*` finding not in the allow-list into `unlisted` → CLI exit 1 → SCN-01 fails and Phase 123's per-zone gate (`i18n:scan` must exit 0) would be permanently blocked.

**Empirical reproduction** [VERIFIED: node -e scanSource run this session]:
- `scanSource(current inbox.js)` → `[]`
- `scanSource(prettier-formatted inbox.js)` → `[{"file":"src/pages/inbox.js","line":65,"col":4651,"kind":"ruleDisplayName","text":"dueReminder"},{"file":"src/pages/inbox.js","line":65,"col":4676,"kind":"ruleDisplayName","text":"pastDue"}]`

### Recommended shape of the targeted rule (D-122-1, within the agent's discretion)

The minimal dataflow-lite rule that proves the regression case: in/near `isDisplayTableObject`, detect that the indexed literal's result feeds a **dotted-key concatenation**. Concrete algorithm (single token-stream pass, no new machinery):

1. While scanning, record assignments of the form `const <name> = <object-literal-immediately-indexed>` (the frame info `isDisplayTableObject` already computes gives you the frame; the `const` name is available via `slot.frame.constName`).
2. If, elsewhere in the same token stream, the pattern `<str literal matching /^[a-z][a-z0-9.]*\.$/ (a dotted key prefix)> + <that name>` occurs, mark the literal's values as **lookup values** → `isDisplayTableObject` returns false for that frame.
3. This is exactly the `'notif.burst.' + tName` shape: `'notif.burst.'` is a dotted prefix ending in `.`, and `tName` is the const assigned from the indexed literal.

A tighter alternative if the executor prefers zero dataflow: key the rule off the *prefix literal itself* — when a `'x.y.'`-shaped string is concatenated with an identifier, treat identifier-assignments of immediately-indexed object literals as lookups. Both are narrow, reversible, and provable by one regression case; the planner should pick one and name it in the plan.

**Insertion point:** `isDisplayTableObject` (scripts/i18n-scan.mjs:991) returning false, or a guard in `displayPosition` (scripts/i18n-scan.mjs:968-989) before the `ruleDisplayName` returns. Do NOT touch `scanCatalogueKeys` (scripts/i18n-scan.mjs:1210-1237) — it already skips composed keys (`after.value === '+' || after.value === '.'`, line ~1234) and dynamic keys.

**Dead-key side is already safe — do not touch it:** `collectReferencedKeys` (scripts/i18n-scan.mjs:1295+) treats any string literal ending in `.` (`'notif.burst.'`) as a prefix reference, so `notif.burst.dueReminder`/`notif.burst.pastDue` (en.json:1948,1952) stay alive under any reflow. No dead-key work in this phase.

### E2E gate repair (E2E-01..03)

**The abort mechanism, reproduced** [VERIFIED: `npx playwright test --config e2e/playwright.config.mjs --list` this session]:
```
Error: en catalogue carries settings.operator.demoteShort
Expected: "string"  Received: "undefined"
   at await-access.spec.mjs:58
Listing tests:
Total: 0 tests in 0 files
```
`e2e/await-access.spec.mjs:46-60` runs, at module top level:
```js
for (const key of [ 'page.auth.noWorkspaceTitle', 'page.auth.noWorkspaceBody', 'page.auth.awaitPollHint',
  'settings.operator.promote', 'settings.operator.demoteShort', 'settings.operator.demoteConfirmBody',
  'settings.operator.demoteConfirm', 'settings.operator.toastPromoted', 'settings.operator.toastDemoted' ]) {
  for (const [lang, catalogue] of [['en', en], ['fr', fr], ['nl', nl], ['de', de], ['es', es]]) {
    test.expect(typeof catalogue[key], `${lang} catalogue carries ${key}`).toBe('string');
  }
}
```
[VERIFIED: e2e/await-access.spec.mjs:46-60, read verbatim this session.] One stale key (`demoteShort`) throws during module load; Playwright treats a spec-file load error as a run-wide failure → **the entire suite reports 0 tests**. This is why STATE.md records "0 of 155 tests run at HEAD".

**Repair (D-122-4/5):** wrap the loop in a single `test('WSG-11: the await-page + operator-console keys exist in all 5 catalogues', () => { … })`, keep the WSG-11 comment block, and update the key list: drop `demoteShort`, `demoteConfirm`; add `demoteNote`, `confirm` (keep `demoteConfirmBody`).

**Key truth, verified across all five catalogues** [VERIFIED: node script over src/locales/{en,fr,nl,de,es}.json this session — every key reports `ok` in all five]:
`page.auth.noWorkspaceTitle`, `page.auth.noWorkspaceBody`, `page.auth.awaitPollHint`, `settings.operator.promote`, `settings.operator.demoteNote`, `settings.operator.demoteConfirmBody`, `settings.operator.confirm`, `settings.operator.toastPromoted`, `settings.operator.toastDemoted`. (`demoteNote`/`demoteConfirmBody` sit at en.json:1494/1498 per D-122-7.)

**E2E-03 proof:** with the loop inside one `test()`, deleting any single catalogue key fails exactly that one test; the other 154 still execute. Restore the key afterwards (criterion 7).

**Playwright config facts** [VERIFIED: e2e/playwright.config.mjs, read this session]: `fullyParallel: false`; `workers: CI ? 1 : undefined` (locally, file-parallel but serial within a file); `retries: CI ? 1 : 0` (so locally: 0 retries); `webServer.command: 'node e2e/server.mjs'` with `timeout: 120_000` boot budget, `env: { ALLOW_SIGNUP_DOMAINS: 'e2e.local', SUPER_ACCESS: 'false' }`; `reporter: list + html`; 28 spec files, `demo-locale.spec.mjs` excluded from the main config. Static grep counts 122 `test(` call sites; the 155 total includes loop-generated tests — the true count is only observable after the import abort is fixed (criterion 6 expects 155 / 149 pass / 6 fail).

### CAR-03 divergence (discovered — needs a task, not just a verification)

[VERIFIED: executed `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` → **exit 1**, 39-line diff; artifact restored afterwards]

The committed `src/lib/timezones.js` = generator output **plus a hand-appended section**: the 87-04 header prose lines, `import { resolveTz } from '../../tz.js';` after the header, and `tzPreselect` after the `];` — added by commit 8953d1dc ("move tzPreselect to lib/timezones.js") without updating the generator. The generator (scripts/gen-timezones.mjs:53-60, read verbatim this session) writes `HEADER + 'export const TIMEZONES = [\n' + … + '\n];\n'` unconditionally — it has no preservation mechanism, so every regeneration destroys the tail.

**Fix direction (scripts/-side, allowed by the standing constraint):** introduce a stable hand-section marker in `src/lib/timezones.js` (e.g. a comment line after the generated `];`), and change the generator to rewrite only the generator-owned region and splice the preserved hand tail back. The byte change to timezones.js is acceptable: the file is carved out of prettier (CAR-01), not hash-pinned (only `public/sw.js` is), excluded from the scanner (`EXCLUDED_FILES` includes `'src/lib/timezones.js'`, scripts/i18n-scan.mjs:43), and its exports/behaviour are unchanged. **Do not** move `tzPreselect` to another file — that changes src imports (behaviour-adjacent, violates the spirit of the constraint).

### Existing patterns to reuse

- **Red-run note format** [VERIFIED: `.planning/phases/121-…/notes/red-run-1-package-json.txt`, read this session]: raw `node --test` transcript — header line `✖ <test name> (Xms)`, the runner summary block (`ℹ tests 1 … ℹ fail 1`), then the `✖ failing tests:` section with the `AssertionError` message and stack. Mirror this for the scanner revert-red run (D-122-2): a scratch script running `scanSource` on the reformatted inbox snippet against the pre-fix scanner, showing the 2 findings, saved as e.g. `notes/red-run-prettier-inbox-lookup.txt`.
- **Operation-typed commits** (D-121-1 shape → D-122-13): `chore(122-01): …` / `fix(122-02): …` / `test(122-03): …`-style, each independently green (precedent: b11bf4d9 `chore(04-01): keep GSD-managed planning artifacts out of prettier` — also the precedent for prettierignore commits).
- **Pin discipline:** test/sw-contract.test.mjs:76-84 asserts the hash with the message "STOP and justify; do NOT update the pin to make this pass" — CAR-02 is a *verification* task, not an edit task.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Measuring would-be reformat damage | custom line-diff heuristics | `npx prettier <path> \| diff - <path>` | exact, zero code |
| Proving carve-outs unreachable | reasoning about ignore semantics | the criterion-1 commands themselves (`--check` / `--write` + `git status --short`) after entries exist | prettier 3.10.1's explicit-path filtering is the mechanism |
| Regression-case red evidence | narrative "it used to fail" | revert the rule, run the scratch script, save the transcript | D-121-5 convention |
| Catalogue key truth | reading the spec's stale list | a 6-line node check over the 5 catalogues | catches per-language gaps |

## Common Pitfalls

### Pitfall 1: D-122-12's literal ordering modifies pinned files
**What goes wrong:** running `npx prettier --write public/sw.js src/lib/timezones.js docs README.md` **before** the ignore entries exist rewrites all four (measured: 64/838/32/98+ lines changed) — sw.js's sha256 would drift and sw-contract goes red with an "un-updatable" pin.
**Why it happens:** criterion 1's byte-identity is a consequence of the ignore entries, not a precondition that already holds.
**How to avoid:** sequence = (a) measure deltas on **scratch copies** (for the comment text), (b) write the four comment+entry pairs, (c) then run the criterion-1 `--check` and `--write` commands — they must now be no-ops because prettier 3.10.1 filters explicitly-passed ignored paths.
**Warning signs:** `git status --short` non-empty after any prettier invocation; sw-contract failing on the sha256 test.

### Pitfall 2: Assuming CAR-03 is a pass-through verification
**What goes wrong:** the plan treats "gen && diff exit 0" as a verify-only step; it fails (exit 1) and the task stalls.
**Why it happens:** CONTEXT says "generator and artifact **still** agree" — they don't since 8953d1dc.
**How to avoid:** plan an explicit task: add a hand-section marker + generator splicing, regenerate, confirm `git diff --exit-code` green, and confirm `node --test test/i18n-scan.test.mjs` etc. still green. Flag the deviation in the phase summary.

### Pitfall 3: Writing the scanner rule too broadly
**What goes wrong:** e.g. exempting *all* immediately-indexed object literals kills `isDisplayTableObject`'s real purpose (it exists to catch `{ status: 'Status', … }[v.group]` display tables — scripts/i18n-scan.mjs:987-998 doc block).
**Why it happens:** the cheap "fix" is a blanket exemption.
**How to avoid:** condition the exemption on the dotted-prefix-concatenation evidence (`'x.y.' + <constName>`); add a negative test asserting a genuine immediately-indexed display table (`{ owner: 'Owner' }[v.group]` shape) is **still** reported.
**Warning signs:** `test/i18n-scan.test.mjs`'s REAL_INSTANCES excerpts start failing.

### Pitfall 4: The regression test not being revert-red
**What goes wrong:** the new test passes both before and after the fix (vacuous), so D-122-2's evidence is unproducible.
**How to avoid:** the test must exercise the **post-reformat shape** (`{ a: 'DueReminder' }[v]` + `'prefix.' + v` in one snippet) and assert `scanSource` returns zero findings; run it against pre-fix scanner first, save the transcript to `notes/`.
**Warning signs:** red-run transcript missing from `notes/` at review time.

### Pitfall 5: Scratch-tree scan mechanics
**What goes wrong:** criterion 4 wants `node scripts/i18n-scan.mjs` run "with src/pages/inbox.js reformatted in a scratch copy of the tree" — but `scanTree` resolves paths against `REPO_ROOT` (where scripts/i18n-scan.mjs lives, scripts/i18n-scan.mjs:1441-1449).
**How to avoid:** copy the whole repo (minus `node_modules`, `dist`, `.git`) to a scratch dir and run the copied `scripts/i18n-scan.mjs` there — or temporarily swap the file in place and restore it (`git checkout -- src/pages/inbox.js` after), recording the proof in `notes/` per D-122-3.
**Warning signs:** scanner silently scanning the *unformatted* tree and "passing".

### Pitfall 6: e2e run budget and flakiness
**What goes wrong:** the 155-test run exceeds the executor's default timeout; partial results get mistaken for a defect.
**How to avoid:** D-122-14 already prescribes 15–20 min explicit timeout + one retry. Note `retries: 0` locally, so the 6 known failures must appear on the first successful pass; run with `E2E_REUSE_SERVER` unset (config honours it, e2e/playwright.config.mjs webServer block).
**Warning signs:** wall clock reported in SUMMARY missing (D-122-14 requires it).

### Pitfall 7: Editing `.prettierrc.json` to make the diffs smaller
**What goes wrong:** any config tweak violates the byte-identical-to-b4774cb1 constraint.
**How to avoid:** never touch it; the carve-outs are the only sanctioned lever.

## Code Examples

### Regression-case snippet ( SCN-02, per D-122-15 extends test/i18n-scan.test.mjs)
```js
// Suite convention (test/i18n-scan.test.mjs:11-19): node:test + assert/strict, imports scanSource.
test('a lookup whose values feed a dotted-key concatenation is not a display table (paren-stripped reflow shape)', () => {
  const source = [
    "const tName = { due_reminder: 'dueReminder', past_due: 'pastDue' }[first.type] || first.type;",
    "const keyName = 'notif.burst.' + tName;",
  ].join('\n');
  const found = scanSource(source, 'src/x.js', { catalogue: {} });
  assert.deepEqual(found, []); // pre-fix: 2 ruleDisplayName findings → red run saved to notes/
});
```
Add the negative control in the same commit:
```js
test('a genuine immediately-indexed display table is still reported', () => {
  const found = scanSource("const g = v.group; const label = { owner: 'Owner', admin: 'Admin' }[g];", 'src/x.js', { catalogue: {} });
  assert.equal(found.length, 1);
});
```

### Carve-out entries (CAR-01, shape per D-122-10/11 — wording at executor discretion)
```
# public/sw.js: sha256-pinned byte-identity (test/sw-contract.test.mjs SW_HASH_PIN 3536255a…) — prettier would rewrite 64 lines incl. the verbatim (e) => handler pins
public/sw.js
# src/lib/timezones.js: generated artifact (scripts/gen-timezones.mjs) — prettier would reflow all 838 list lines
src/lib/timezones.js
# docs/: operator-facing markdown incl. the §19 docker-compose snippet contract (test/oidc-docs.test.mjs) — prettier would rewrite 269 lines across 5 files
docs
# README.md: copy-paste command snippets — same class as docs/ (32 lines would move)
README.md
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prettier checked explicitly-passed ignored files | Prettier 3.x filters CLI args against `.prettierignore` | verified on installed 3.10.1 | criterion 1 achievable via entries alone |
| tzPreselect in settings.js (lazy chunk) | moved into lib/timezones.js (87-4, 8953d1dc) — generator not updated | past milestone | CAR-03 needs generator tail-preservation |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 155-test total and the exact 6-failure list are as recorded in STATE.md/CONTEXT; unverifiable until the import abort is fixed | E2E repair | Baseline run surfaces a different set; D-122-6 says record verbatim, so risk is low |
| A2 | Marker-splicing is an acceptable resolution of the CAR-03 divergence (byte change to a carved-out, non-pinned file) | CAR-03 | If the user prefers another route (e.g. leave red and document), the plan needs a checkpoint |
| A3 | Full-suite e2e wall clock fits in 15–20 min | D-122-14 budget | If longer, one retry then deviation handling (already prescribed) |
| A4 | The scanner rule shape proposed here satisfies D-122-1's "concatenation-into-key forms as catalogue lookups" wording | Scanner rule | Alternate shape is at the agent's discretion (D-122 discretion), so low risk |

## Open Questions (RESOLVED)

1. **CAR-03 resolution route** — marker-splicing in `scripts/gen-timezones.mjs` + a one-time byte change to `src/lib/timezones.js` is the only route found that makes `gen && git diff --exit-code` exit 0 without behaviour change. Confirm with the user (planner checkpoint) since CONTEXT assumed agreement already held.
2. **D-122-12 ordering** — literal reading modifies pinned files (Pitfall 1). Recommended reconciliation (scratch-measure → entries → verify no-op) keeps the *intent* (measured, provable carve-outs) intact; planner should encode the safe sequence.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | everything | ✓ | (engines pin >=24 per sw-contract comment) | — |
| prettier | CAR-01 | ✓ | 3.10.1 | — |
| @playwright/test | E2E-01..03 | ✓ | 1.65.1 | — |
| chromium browser binary | e2e run | ✓ (suite previously ran; v3.13 audit) | — | `npx playwright install chromium` if missing |

**Missing dependencies with no fallback:** none observed.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), `--test-concurrency=2` (frozen) |
| Config file | none (glob `test/*.test.mjs`) |
| Quick run command | `node --test test/i18n-scan.test.mjs` |
| Full suite command | `npm test` (baseline 2829 / 0 documented failures) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CAR-02 | sw.js byte identity + pin untouched | unit | `node --test test/sw-contract.test.mjs` | ✅ |
| CAR-03 | generator/artifact agreement | unit-adjacent (shell) | `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` | ✅ (bash) |
| CAR-04 | §19 nesting + table header verbatim | unit | `node --test test/oidc-docs.test.mjs` | ✅ |
| SCN-01/02 | scanner rule + regression | unit | `node --test test/i18n-scan.test.mjs` | ✅ (extend, D-122-15) |
| SCN-03 | pending list empty | unit | covered by i18n-scan suite's CLI tests + `cat test/fixtures/i18n-pending.json` | ✅ |
| E2E-01..03 | 155 executed / 149 pass / 6 known | e2e | `npm run e2e` (15–20 min budget) | ✅ (after repair) |

### Wave 0 Gaps
- None — existing infrastructure covers all requirements; the only new test is the SCN-02 regression case inside the existing suite.

## Security Domain

Phase changes no runtime behaviour: `.prettierignore` is build config; the scanner is a build-time gate (tightening it reduces false negatives, no new input surface); the e2e repair is test-infrastructure only. No new ASVS surface. Relevant inherited posture: the e2e server env keeps `SUPER_ACCESS=false` and the signup-domain gate — do not alter `e2e/playwright.config.mjs` env while repairing the spec.

## Sources

### Primary (HIGH confidence)
- Direct tool runs on this tree (2026-11-29): prettier --check/--write measurements; sandbox ignore-semantics experiment; `scanSource` misfire reproduction; `playwright --list` abort reproduction; gen-timezones regeneration diff; catalogue key verification across 5 locales
- Code read verbatim: scripts/i18n-scan.mjs (860-1040, 1400-1460, 1560-1660 regions), scripts/gen-timezones.mjs (1-61), e2e/await-access.spec.mjs (1-80), e2e/playwright.config.mjs, test/sw-contract.test.mjs (1-110), .prettierignore, .prettierrc.json, package.json

### Secondary (MEDIUM confidence)
- .planning/phases/121-…/notes/red-run-1-package-json.txt (red-run format precedent)

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — everything already installed and version-verified
- Misfire mechanism: HIGH — reproduced end-to-end with exact findings
- CAR-03 divergence: HIGH — reproduced (exit 1) with root-cause commit identified
- E2E gate: HIGH — abort reproduced verbatim; failure list itself is A1 (unverifiable pre-repair)

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 (stable — all evidence is local-tree based)
