# Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 5 modified (+ 1 new doc file, 1 notes file)
**Analogs found:** 5 / 5

## File Classification

| Modified/New File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `scripts/i18n-scan.mjs` (targeted rule) | utility (build-time scanner) | transform (token stream → findings) | self — sibling rules `isConcatenationOperand` / `isDefaultValue` in same file | exact (in-file rule pattern) |
| `test/i18n-scan.test.mjs` (regression case) | test (unit) | request-response (snippet in → findings out) | existing `scanSource` snippet tests in the same file (lines 133–199) | exact |
| `e2e/await-access.spec.mjs` (loop → test() wrap) | test (e2e spec) | event-driven (browser) | the spec's own existing `test('case N: …')` blocks (lines 175–234) | exact (in-file pattern) |
| `.prettierignore` (+4 entries + comments) | config | — | existing planning-artifacts block (lines 5–6 of the file) — the only comment+entry precedent | role-match |
| `scripts/gen-timezones.mjs` (marker splice) | script (generator) | file-I/O (read → write artifact) | self — whole-file rewrite pattern (lines 53–60); no in-repo marker-splice analog exists | no analog (use RESEARCH § CAR-03 direction) |
| `122-E2E-BASELINE.md` (new, phase dir) | doc (record) | — | Phase 121 notes transcripts (format precedent) | role-match |

All analog paths verified git-tracked via `git ls-files` this session.

## Pattern Assignments

### `scripts/i18n-scan.mjs` — targeted rule (SCN-01, D-122-1)

**Analog:** sibling predicate rules in the same file. The scanner is a chain of small, named, single-purpose predicates, each with a doc block, that return booleans and are consulted by `displayPosition`.

**Rule-chain pattern** (`scripts/i18n-scan.mjs:966-985` — the dispatch to copy; the new rule either returns false earlier from `isDisplayTableObject` or short-circuits `ruleDisplayName` here):

```js
/* The display position of a token, or null. */
function displayPosition(tokens, info, index, text) {
  const slot = info.ctx[index];
  const call = slot.call;
  const object = slot.object;
  if (call && call.callee === 'toast' && call.argIndex === 0) return 'ruleToast';
  if (call && call.callee === 'mutate' && call.argIndex === 1) return 'ruleToast';
  if (call && call.callee && DISPLAY_HELPERS[call.callee]?.includes(call.argIndex)) return 'ruleHelperArgument';
  if (object && DISPLAY_PROPERTIES.has(object.propName)) return 'ruleDisplayName';
  if (object && slot.frame?.constName && DISPLAY_TABLE_CONST.test(slot.frame.constName)) return 'ruleDisplayName';
  if (object && isDisplayTableObject(tokens, info, index)) return 'ruleDisplayName';
  ...
}
```

**The misfire target to guard** (`scripts/i18n-scan.mjs:987-1012`, verbatim — this is the function the new rule modifies or guards):

```js
/* A LOOKUP TABLE of display names: an object literal that is immediately
   indexed (`{ status: 'Status', … }[v.group]`). A machine map of the same
   shape (`{ owner: 'Owner' }`) is not indexed where it is written, so it
   stays out — the position is what tells them apart. */
function isDisplayTableObject(tokens, info, index) {
  const slot = info.ctx[index];
  if (!slot.object || slot.object.propIsKey) return false;
  const frame = slot.frame;
  if (!frame.elements || frame.close < 0) return false;
  const after = tokens[frame.close + 1];
  if (!after || after.type !== 'punc' || after.value !== '[') return false;
  let values = 0;
  for (const [gs, ge] of frame.elements) {
    const sep = propertySeparator(tokens, gs, ge);
    if (sep < 0) return false;
    for (let k = sep + 1; k < ge; k++) {
      const t = tokens[k];
      if (t.type === 'str') {
        const text = t.value.trim();
        if (!DISPLAY_WORD.test(text) && !PROSE.test(text)) return false;
        values++;
      }
    }
  }
  return values > 0;
}
```

**Predicate micro-pattern to imitate** (`scripts/i18n-scan.mjs:1014-1034` — token-adjacency checks, the house style for a narrow rule):

```js
function isConcatenationOperand(tokens, index) {
  const prev = tokens[index - 1];
  const next = tokens[index + 1];
  if (prev && prev.type === 'punc' && prev.value === '+') return true;
  if (next && next.type === 'punc' && next.value === '+') return true;
  return false;
}
```

**Rule shape guidance (from RESEARCH, agent discretion per D-122-1):** detect `const <name> = <immediately-indexed object literal>` where elsewhere `'dotted.prefix.' + <name>` occurs → treat that frame's values as lookup values, return false from `isDisplayTableObject` (or guard before the line-976 return). Do NOT touch `scanCatalogueKeys` (~1210-1237, already skips composed keys) or `collectReferencedKeys` (~1295+, prefix refs already alive). Do NOT exempt all immediately-indexed literals (Pitfall 3 — real display tables like `{ owner: 'Owner' }[v.group]` must stay reported).

---

### `test/i18n-scan.test.mjs` — regression case (SCN-02, D-122-15)

**Analog:** the suite's existing `scanSource` snippet tests. Suite convention (lines 1–22): node:test + `assert/strict`, imports `scanSource` (plus others) from `../scripts/i18n-scan.mjs`, `texts()` helper at line 35 sorts finding texts. Snippet tests build multi-line sources with `.join('\n')` and assert via `assert.deepEqual` / `texts(found)`.

**Import pattern** (`test/i18n-scan.test.mjs:11-22`):

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
...
import { scanSource, scanTree, compare, EXCLUDED_FILES, main, sweepDisplayLabels, scanServerNotifKeys, notifParity, findDeadKeys, DEAD_KEY_ALLOWLIST } from '../scripts/i18n-scan.mjs';
import en from '../src/locales/en.json' with { type: 'json' };
```

**Snippet-test pattern to copy** (`test/i18n-scan.test.mjs:131-150` — rule-family tests, the section where the new regression + negative-control tests belong):

```js
/* ---------- the rule families ---------- */

test('the scanner reports an HTML text node, a display attribute, a toast, an empty() title, a display name and a prose literal', () => {
  const source = [
    'const html = `<button aria-label="Dismiss">Skip to content</button>`;',
    "toast('Saved');",
    ...
  ].join('\n');
  const found = scanSource(source, 'src/x.js', { catalogue: {} });
  const reported = texts(found);
  assert.ok(reported.includes('Skip to content'));
  ...
});
```

**Two-sided (positive/negative) pattern** (`test/i18n-scan.test.mjs:159-171` — the REAL_INSTANCES/MACHINE_INSTANCES split is the model for the required negative control "a genuine display table is still reported"):

```js
test('the scanner reports each one of the REAL_INSTANCES excerpts and nothing else', () => {
  for (const instance of REAL_INSTANCES) {
    const found = scanSource(instance.snippet, instance.file, { catalogue: {} });
    assert.deepEqual(texts(found), [...instance.expected].sort(), `${instance.file}:${instance.line}`);
  }
});
```

**New tests (per RESEARCH code examples):** regression case asserting `scanSource` returns `[]` for the paren-stripped shape `{ due_reminder: 'dueReminder', past_due: 'pastDue' }[first.type]` + `'notif.burst.' + tName` joined with `\n`; negative control asserting length 1 for `{ owner: 'Owner', admin: 'Admin' }[g]` with no concatenation. Place both under the `/* ---------- the rule families ---------- */` section.

---

### `e2e/await-access.spec.mjs` — loop → test() wrap (E2E-01..03, D-122-4/5)

**Analog:** the spec's own three `test(...)` blocks (the file already has exactly the wrapping shape needed — the repair makes the loop look like them).

**The code to repair** (`e2e/await-access.spec.mjs:45-60`, verbatim):

```js
/* WSG-11: the await-page + operator-console keys exist in all 5 catalogues. */
for (const key of [
  'page.auth.noWorkspaceTitle',
  'page.auth.noWorkspaceBody',
  'page.auth.awaitPollHint',
  'settings.operator.promote',
  'settings.operator.demoteShort',
  'settings.operator.demoteConfirmBody',
  'settings.operator.demoteConfirm',
  'settings.operator.toastPromoted',
  'settings.operator.toastDemoted',
]) {
  for (const [lang, catalogue] of [['en', en], ['fr', fr], ['nl', nl], ['de', de], ['es', es]]) {
    test.expect(typeof catalogue[key], `${lang} catalogue carries ${key}`).toBe('string');
  }
}
```

**Target test() pattern** (`e2e/await-access.spec.mjs:175-206`, excerpt — house test naming, try/finally, message-assert style; the wrapped WSG-11 block should follow this shape, keeping the WSG-11 comment inside the test body):

```js
test('case 1: rights-less signup lands on the await view and the poll auto-enters on membership', async ({ browser }) => {
  ...
  expect(invRes.status, 'await invite').toBe(201);
  expect(token, 'invite token').toBeTruthy();
  ...
});
```

**Repair spec:** `test('WSG-11: the await-page + operator-console keys exist in all 5 catalogues', () => { /* loop, unchanged body */ })`. Key list update per D-122-7: drop `demoteShort`, `demoteConfirm`; add `demoteNote`, `confirm` (keep `demoteConfirmBody`). Catalogue imports (lines 37-41, `with { type: 'json' }` ×5 locales) and `test.expect` usage stay untouched. Keep `e2e/playwright.config.mjs` env block (`SUPER_ACCESS=false`, ALLOW_SIGNUP_DOMAINS) unmodified.

---

### `.prettierignore` — four carve-out entries (CAR-01, D-122-10/11)

**Analog:** the file's existing comment+entry pair — the only in-repo style precedent (whole file, 7 lines, verbatim):

```
dist
node_modules
package-lock.json
# GSD-managed planning artifacts: written by tooling, not hand-formatted source.
.planning
.gsd
```

**Pattern to copy:** one `#` comment line immediately above its entry; never separate entry from reason. New block appends four pairs — one comment + one path each, with measured values inline (sw.js: sha256 pin + 64-line delta · timezones.js: generator artifact, 838-line delta · docs: §19 compose snippet contract, 269 lines across 5 files · README.md: 32-line delta, same class as docs/). Concrete entry text drafted in RESEARCH § Code Examples. Do NOT touch `.prettierrc.json` (byte-frozen, Pitfall 7). Sequence per Pitfall 1: scratch-measure deltas → write entries → verify `--check`/`--write` on the four paths are no-ops (`git status --short` empty).

---

### `scripts/gen-timezones.mjs` — marker-based tail preservation (CAR-03 fix)

**No analog:** no in-repo generator preserves a hand-edited region; the only write pattern is the blind whole-file rewrite (`scripts/gen-timezones.mjs:53-61`, verbatim):

```js
const body =
  HEADER +
  'export const TIMEZONES = [\n' +
  zones.map(z => `  { id: ${JSON.stringify(z.id)}, name: ${JSON.stringify(z.name)} },`).join('\n') +
  '\n];\n';

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, body);
console.log(`wrote ${path.relative(process.cwd(), OUT)} (${zones.length} zones)`);
```

**Pattern to follow (per RESEARCH § CAR-03):** rewrite only the generator-owned region; read the existing artifact, splice back the hand tail after `];` (87-04 header prose, `import { resolveTz } …` line, `tzPreselect` block) anchored on a stable marker comment added to `src/lib/timezones.js`. Preserve the file's established conventions: deterministic byte-identical output claim (lines 8-9 of the header), defensive pre-emit integrity checks (lines 38-51 — add a check that the hand tail was found/valid), zero new imports. Byte change to `src/lib/timezones.js` is sanctioned (carved out of prettier, not hash-pinned, scanner-EXCLUDED); verify with `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js`.

---

## Shared Patterns

### Red-run evidence (D-122-2)
**Source:** `.planning/phases/121-release-identity-archive-hygiene-park-classification/notes/red-run-1-package-json.txt`
**Apply to:** scanner revert-red proof → save as `notes/red-run-…` in the phase dir.
Format: raw `node --test` transcript — `✖ <test name> (Xms)`, the `ℹ tests 1 / pass 0 / fail 1` summary block, then `✖ failing tests:` with the AssertionError message and stack. For the scanner case: scratch script running `scanSource` on the reformatted inbox snippet against the pre-fix scanner, showing the 2 `ruleDisplayName` findings, saved as e.g. `notes/red-run-prettier-inbox-lookup.txt`.

### Phase-dir-only proofs (D-122-3, D-121-2)
**Source:** 121 notes/ directory (`diff-rq-proof.txt`, `r100-proof.txt`, red-run files)
**Apply to:** criterion-4 scratch scan proof and all evidence — stored under the phase dir `notes/`, never in the repo tree.

### Operation-typed commits (D-122-13)
**Source:** D-121-1 shape; precedent commit b11bf4d9 `chore(04-01): keep GSD-managed planning artifacts out of prettier` (also the prettierignore-commit precedent)
**Apply to:** three commits — (1) `chore(122-01)` carve-outs, (2) `fix(122-02)` scanner, (3) `test(122-03)` e2e + baseline. Each independently green.

### Pin discipline (CAR-02)
**Source:** `test/sw-contract.test.mjs:76-84` — "STOP and justify; do NOT update the pin to make this pass"
**Apply to:** CAR-02 is a verification task only; if SW_HASH_PIN drifts, stop, never update the pin.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `scripts/gen-timezones.mjs` marker-splice | script | file-I/O | Only whole-file rewrite exists in repo; no generator preserves a hand region — use RESEARCH § CAR-03 fix direction |
| `122-E2E-BASELINE.md` | doc | — | New file; format at agent discretion (D-122-8/9: spec name + first failure signature line per failure, wall clock per D-122-14) |

## Metadata

**Analog search scope:** `scripts/`, `test/`, `e2e/`, `.prettierignore`, `.planning/phases/121-*/notes/`
**Files scanned:** 8 (5 target files + suite/spec sections + 121 notes precedent)
**Pattern extraction date:** 2026-11-29

---

## PATTERN MAPPING COMPLETE

**Phase:** 122 - Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair
**Files classified:** 6
**Analogs found:** 5 / 6

### Coverage
- Files with exact analog: 3 (scanner rule — in-file sibling predicates; regression test — in-file snippet tests; e2e spec — in-file test() blocks)
- Files with role-match analog: 2 (.prettierignore comment style; baseline file → 121 notes format)
- Files with no analog: 1 (gen-timezones marker splice — use RESEARCH fix direction)

### Key Patterns Identified
- Scanner rules are small named predicates with doc blocks, consulted by `displayPosition`; new rule guards `isDisplayTableObject` (lines 991-1013) without touching `scanCatalogueKeys`/`collectReferencedKeys`
- Scanner tests use `scanSource(<multiline snippet>, 'src/x.js', { catalogue: {} })` with `texts()` helper and `assert.deepEqual`; negative controls modeled on the REAL/MACHINE_INSTANCES split
- E2E specs wrap assertions in `test('…', async () => …)` — the repair turns the module-top-level loop into one such test, keeping the WSG-11 comment and the 5-locale import block
- `.prettierignore` precedent: one comment line directly above each entry, measured values inline
- Evidence conventions: 121 red-run transcripts in phase-dir `notes/`, operation-typed commits, never update pins

### File Created
`.planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-PATTERNS.md`

### Ready for Planning
Pattern mapping complete. Planner can now reference analog patterns in PLAN.md files.
