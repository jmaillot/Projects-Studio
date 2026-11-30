# Phase 123: Reformat Zones — src, e2e, server.js, rest - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 13 (pre-zone regex fix + 11 repair sites + zone commits/scratch conventions)
**Analogs found:** 13 / 13 — every repair class has an in-repo precedent

**Nature of this phase:** 85 files are pure reformat (prettier) — no analog needed, the operation is
`npx prettier --write --config .prettierrc.json <zone>`. The pattern work is entirely in the
**12 matching-strategy repairs** (the pre-zone verbs fix + 11 re-anchors in `test/`) and the
**process conventions** (commit style, notes/ transcripts). All analogs verified git-tracked.

## File Classification

| Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---------------|------|-----------|----------------|---------------|
| `test/i18n-core-features.test.mjs:166` (123-00 fix) | test/assertion | source-scan (count pin) | `test/i18n-prefs.test.mjs:65` (whitespace-tolerant multiline regex) | exact (same class) |
| `test/backup-history-client.test.mjs:401-408` | test/assertion | source-scan (regex in slice) | `test/i18n-prefs.test.mjs:65` | exact |
| `test/xws-gate.test.mjs:69-71` | test/assertion | source-scan (regex over whole src) | `test/i18n-shell.test.mjs:345` (`\s+` in `do NOT\s+route`) | exact |
| `test/mappings-client.test.mjs:209-215` | test/assertion | source-scan (block extractor) | `test/perm-drift.test.mjs:14-19` (boundary-tolerant body capture) | role-match |
| `test/restore-client.test.mjs:594-596` | test/assertion | source-scan (bounded slice) | `test/restore-created-by.test.mjs:55-58` (matchAll index + slice chunk) | exact |
| `test/pwa-banner.test.mjs:516-527` | test/assertion | source-scan (chain shape) | `test/i18n-prefs.test.mjs:65` | exact |
| `test/export-client.test.mjs:212-216` | test/assertion | source-scan (single-line split) | `test/export-client.test.mjs:200-203` (`SERVER_FORMATS` marker-bounded block, same file) | exact |
| `test/governance-console.test.mjs:176-178` | test/assertion | source-scan (template-literal shape) | `test/i18n-shell.test.mjs:345` (`\s+` tolerant gap) | exact |
| `test/backup-ftp-wiring.test.mjs:204-207` | test/assertion | source-scan (binding-array regex) | `test/perm-drift.test.mjs:15-19` (`\[([^\]]+)\]` + `split(',').trim()`) | exact |
| `test/restore-created-by.test.mjs:53-56` | test/assertion | source-scan (count via matchAll) | `test/i18n-shell.test.mjs:345` (matchAll counting idiom) | exact |
| `test/backup-smb-restore-gates.test.mjs:148-149` | test/assertion | source-scan (exactly-once count) | `test/perm-drift.test.mjs:15` (`\s*` separators preserving count semantics) | exact |
| Zone commits (4) | process/commit | — | 121/122 git log op-typed style | exact |
| `notes/` transcripts (D-123-3) | process/evidence | — | `122-*/notes/` two transcript formats | exact |

## Pattern Assignments

### 1. The pre-zone regex fix — `test/i18n-core-features.test.mjs:166` (123-00)

**Triggering site:** `src/core/api.js:718` — the dashboard call is 260 chars and prettier wraps it:

```js
// src/core/api.js:718 (current, pre-reformat — single line)
return call('GET', `/api/workspaces/${encodeURIComponent(slug)}/dashboard${activityWindow ? `?activityWindow=${encodeURIComponent(activityWindow)}` : ''}`, undefined, { signal });
// post-reformat: call(\n  'GET', …  — the old regex /call\('(\w+)'/g misses it → 85
```

**Current pin** (test/i18n-core-features.test.mjs:166-171 — keep value 86, change matching only):

```js
const verbs = [...src.matchAll(/call\('(\w+)'/g)].map(m => m[1]);
// …
assert.equal(verbs.length, 86, 'a call site moved'); // −1 (owner 2026-11-29): auditLog GET /api/audit-log retired …
```

**The fix** (D-123-1, RESEARCH-designed and measured 86/86/85-mutation):

```js
const verbs = [...src.matchAll(/call\(\s*'(\w+)'/g)].map(m => m[1]);
```

**Analog — existing whitespace-tolerant multiline regex:** `test/i18n-prefs.test.mjs:65-68`
(already survives multi-line `sel()` calls in production source — the same technique):

```js
/* The option values of a sel() call, read from the source. */
function optionValues(source, key) {
  const m = new RegExp(`'${key}',\\s*\\[([\\s\\S]*?)\\n\\s*\\],`).exec(source);
  assert.ok(m, `the ${key} row is still a sel() call`);
  return [...m[1].matchAll(/\['([^']*)'/g)].map(x => m => x[1] && x[1]).map(x => x[1]);
}
```

Pattern to copy: `\s*` at every inter-token seam that reformatting may break; keep the
identifying tokens (`'${key}'`, `[`) verbatim. The verbs fix applies exactly this at the
`call(` / `'verb'` seam. The pin's audit-trail comment (line 171) must NOT be edited — the
value stays 86 (FMT-08: pin value never edited).

---

### 2. The 11 repair sites, by RESEARCH-assigned repair class

#### Repair class A — whitespace-tolerant regex (sites 2, 3, 6, 8, 9, 10, 11)

**House precedent for `\s*` at seam positions:** `test/perm-drift.test.mjs:14-19` — a
boundary-tolerant literal extractor that survives any wrapping of the `name = [ … ]` shape:

```js
const extract = (src, name) => {
  const m = src.match(new RegExp(`${name}\\s*=\\s*\\[([^\\]]+)\\]`));
  assert.ok(m, `${name} literal not found — the extraction moved`);
  return m[1]
    .split(',')
    .map(s => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
```

And the `\s+` gap idiom inside prose: `test/i18n-shell.test.mjs:345` /
`test/xws-gate.test.mjs:65` (already in the file being repaired — same technique):

```js
assert.match(handler, /do NOT\s+route through workspacesForUser/, 'the D-06 guard comment must stand');
```

And `test/workspace-logo.test.mjs:279`:

```js
const re = new RegExp(`\\b${ns}\\.(\\w+)\\s*=`, 'g');
```

Per-site application:
- **Site 2** `test/backup-history-client.test.mjs:408` — current one-line match:
  `/const warn = run\.status === 'succeeded' && Number\(run\.missing_blob_count\) > 0;/`
  → insert `\s*` around `=` and `&&` seams (the `const warn = run.status === 'succeeded' && Number(...) > 0;` line wraps after `&&`).
- **Site 3** `test/xws-gate.test.mjs:71` — current
  `/runNowScopes = Array\.isArray\(S\.ui\.backupScopes\) && S\.ui\.backupScopes\.length/`
  (measured wrap: `const runNowScopes =\n    Array.isArray...`) → `runNowScopes\s*=\s*Array\.isArray\(\s*S\.ui\.backupScopes\)\s*&&`.
- **Site 6** `test/pwa-banner.test.mjs:527` — current literal `includes('bannerMod().then(m => m.checkIos()).catch(bannerChunkFailed)')` → whitespace-tolerant regex `bannerMod\(\)\s*\.then\(\s*m\s*=>\s*m\.checkIos\(\)\s*\)\s*\.catch\(\s*bannerChunkFailed\s*\)`.
- **Site 8** `test/governance-console.test.mjs:177-178` — the template-literal shape `/justify-content:center;margin-top:10px">\$\{grantBtn\}</` near the `empty(...)` call → tolerant gaps at `>` / whitespace seams around `empty\('users',\s*t\(…\)`; measure per RESEARCH (template-literal reflow).
- **Site 9** `test/backup-ftp-wiring.test.mjs:204-207` — current
  `/\[task\.id[^\]]*task\.s3_enabled, task\.ftp_enabled, task\.smb_enabled, task\.last_notified_state/`
  and `/updated\.s3_enabled, updated\.ftp_enabled, updated\.smb_enabled, updated\.updated_at/`
  → prettier wraps the binding array one-element-per-line with trailing commas. Copy the
  **perm-drift class**: capture `\[([^\]]+)\]` (or keep `[^\]]*` head) then assert
  `body.split(/,/)…` contains the members, i.e. split on `\s*,\s*` instead of matching the
  exact comma spacing. The count semantics ("ftp_enabled present in BOTH write paths") must survive.
- **Site 10** `test/restore-created-by.test.mjs:53-56` — current
  `/emitRestoreRunEvent\(\{ kind: 'start'/g` (measured wrap: `emitRestoreRunEvent({\n      kind: 'start',`)
  → RESEARCH's measured form `/emitRestoreRunEvent\(\s*\{[^)]*?kind:\s*'start'/g`; the
  `sites.length === 3` count and the `slice(i, i+400)` chunk check (see class B) stay untouched.
- **Site 11** `test/backup-smb-restore-gates.test.mjs:148-149` — current exact one-line regex
  for the `const back = await (…)(leg.config, key, sha256, restoreStagingDir());` dispatch,
  count must stay exactly 1 → whitespace-tolerant version of the same regex
  (`\s*` at `=` / `(` / `?` / `:` seams), preserving the `.length === 1` semantics verbatim.

#### Repair class B — bounded slice re-anchor (sites 5, 7; supports 10, 11)

**House precedent — marker-bounded slice with regex inside:** `test/export-client.test.mjs:200-203`
(same file as site 7; this is the file's OWN preferred idiom):

```js
const SERVER_FORMATS = () => {
  const server = read('server.js');
  const block = server.slice(server.indexOf('EXPORT-ROUTE-BEGIN'), server.indexOf('EXPORT-ROUTE-END'));
  return [...block.matchAll(/(\w+):\s*\{\s*ext:/g)].map(m => m[1]).sort();
};
```

**Chunk-slice precedent:** `test/restore-created-by.test.mjs:56-58` (offset-window after
matchAll index — this is what site 10's repair must NOT touch):

```js
const withCreatedBy = sites.map(i => s.slice(i, i + 400)).filter(chunk => /createdBy: user\.id/.test(chunk));
```

**Marker-slice precedent already in the failing tests themselves:**
`test/xws-gate.test.mjs:74-75`:

```js
const card = p.slice(p.indexOf('const runNowCard'), p.indexOf('/* D-07 stage progress'));
```

Per-site application:
- **Site 5** `test/restore-client.test.mjs:596` — the slice boundary
  `actionsSrc.indexOf('const scopeId = S.ui.restorePreviewData?.data?.scope?.id;')` wraps →
  re-anchor to a reflow-stable boundary (a shorter token of the same line that prettier never
  splits, e.g. `restorePreviewData?.data?.scope?.id` alone, or `\s*const\s+scopeId\s*=` regex +
  `.search()`). Same-file precedent at line 195/446/502 (method-shape regexes that already carry
  `\s*`) per RESEARCH's "survives reformat" list.
- **Site 7** `test/export-client.test.mjs:215-219` — current single-line split:

```js
const formatsLine = modal.split('\n').find(l => l.includes('const FORMATS'));
const serverList = formatsLine.split('?')[1].split(':')[0];
```

  the `const FORMATS = … ? … : …` line wraps → the `?`/`:` split parsing breaks. Copy the
  same-file `SERVER_FORMATS` idiom: bounded-slice the `const FORMATS` … `;` window, then parse
  the ternary against the joined slice (`\s+`-joined or `[\s\S]*?` capture), dropping the
  single-line assumption.

#### Repair class C — block-end anchor re-anchor (site 4)

**Site 4** `test/mappings-client.test.mjs:211-213` — current block extractor with
`\n};` line-start anchor that reflow breaks:

```js
const ask = a.match(/A\.mapEditAsk = el => \{[\s\S]*?\n\};/);
const save = a.match(/A\.mapEditSave = async \(\) => \{[\s\S]*?\n\};/);
const cancel = a.match(/A\.mapEditCancel = \(\) => \{[\s\S]*?\n\};/);
```

After reformat the closing `};` keeps its two-space indent (`\n  };`), so the anchor moves.
**Analog (boundary-tolerant capture + trim):** `test/perm-drift.test.mjs:15-19` — capture the
body with a non-greedy class and strip surrounding whitespace before the inner matches
(`m[1]` body used directly because inner `assert.match(save[0], …)` regexes are line-agnostic).
**Recommended shape (RESEARCH row 4):** `A\.mapEditAsk = el => \{[\s\S]*?\n\s*\};` — insert
`\s*` before `};` (measure per handler; the three handlers share one shape). The eight inner
`assert.match(ask[0]/save[0]/cancel[0], …)` lines at :213-225 are line-agnostic regexes and
need no change — only the extractor's block-end anchor moves.

---

### 3. Zone commits — op-typed convention (121/122 precedent)

**Analog:** `git log --oneline` HEAD~12 (122-03 sequence, measured this session):

```
954e98c6 test(122-03): repair await-access spec — wrap WSG-11 key loop in one test() with real keys (E2E-01)
d16a53d0 test(122-03): criterion-7 proof — one missing catalogue key fails exactly one test (E2E-03)
9ee9b116 test(122-03): record e2e baseline — 159 executed / 154 passed / 5 failures with signatures (E2E-02)
8cbed34e docs(122-03): update state — phase 122 plan 03 complete (baseline recorded, wall clock 399s)
```

Convention extracted: `<type>(<phase>-<plan>): <imperative summary> — <measured detail> (<requirement-id>)`.

Phase-123 mapping (CONTEXT discretion + RESEARCH Architecture Patterns):

```
fix(123-00): reflow-tolerant verbs pin regex — call( seam absorbs the wrapped dashboard call at src/core/api.js:718 (FMT-08, D-123-1)
style(123-01): reformat src/ zone (FMT-01)        ← repair set rows 2-8 either inside or as fix(123-01-x) preceding
style(123-02): reformat e2e/ zone (FMT-02)
style(123-03): reformat server.js (FMT-03)        ← `git show --stat` proves solo path (14152 lines)
style(123-04): reformat rest remainder (FMT-04)
```

Gates after EVERY commit (D-123-5): `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test` →
`git status --short` empty; `npm run e2e` additionally after 123-02 only (D-123-6/7).

---

### 4. Scratch-proof conventions — 122's notes/ transcript format

Two transcript formats live in `.planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/notes/`:

**Format 1 — raw gate output (`red-run-prettier-inbox-lookup.txt`):** verbatim gate output lines
only, no commentary — used for red-run evidence (the "before" half of a red-green proof):

```
i18n scan — 1 literals, 0 pending, 1 unlisted, 0 stale, 53 unresolved, 0 placeholder-mismatch, 1 dead
unlisted  ../../../../tmp/i18n-scan-3USLM4/src/x.js:1  ruleProse  A brand new literal nobody extracted
unresolved  /home/jmaillot/Projects/gr8r/server.js:2586  notif.push.mentioned
```

**Format 2 — structured scratch proof (`scratch-scan-reformatted-inbox.txt`):** `===` header,
date, numbered command sequence, `---` section dividers, restore confirmation — THE format for
D-123-3's verbs-regex proof:

```
=== scratch proof: i18n-scan vs the genuinely prettier-formatted src/pages/inbox.js (ROADMAP criterion 4, D-122-3) ===
date: 2026-11-29T15:33:30Z

Command sequence (mechanics per 122-RESEARCH Pitfall 5, swap-in-place variant):
  1. npx prettier src/pages/inbox.js > /tmp/opencode/inbox.formatted.js   # tree untouched
  2. diff src/pages/inbox.js /tmp/opencode/inbox.formatted.js             # exactly 2 hunks (…)
  3. cp /tmp/opencode/inbox.formatted.js src/pages/inbox.js               # swap the reformatted file in place
  4. node scripts/i18n-scan.mjs                                           # the real scanner against the reformatted tree
  5. git checkout -- src/pages/inbox.js                                   # restore byte-identical
  6. git status --short -- src/pages/inbox.js                             # empty = restored

--- swap in place + scan ---
scanner exit=0
--- restored-tree confirmation ---
git status --short -- src/pages/inbox.js → EMPTY (byte-identical restore confirmed)
```

**Phase-123 D-123-3 proof** copies Format 2: header names the verbs regex, command sequence is
(1) `npx prettier --write --config .prettierrc.json /tmp/opencode/api.formatted.js` on a COPY of
`src/core/api.js` (⚠ never without `--config` — defaults invalidate measurements), (2) run old
regex on both (86/85), (3) run new regex on both (86/86), (4) mutation check `callRemoved` → 85.
Evidence file in phase-dir `notes/` only (D-121-2 via D-122-3).

**Pin audit-trail comment format** (if any pin delta is ever annotated — it must NOT be for 123):
`test/i18n-shell.test.mjs:349-350` / `test/i18n-toast.test.mjs:301`:

```js
assert.equal(a, 634, 'data-a sites'); //// −1 (owner 2026-11-29, Super Admins parity): … //// +1 (108-01): …
```

## Shared Patterns

### Matching-strategy-only discipline (FMT-06/FMT-08)
**Source:** all 11 repair sites + the pins at `test/i18n-shell.test.mjs:349` / `test/i18n-toast.test.mjs:301`
**Apply to:** every repair. The expected VALUE (count, key list, verb set) never changes; only the
regex/slice strategy re-anchors. A repair that edits an expected value is a defect. The known
flake (`test/restore-overwrite.test.mjs:729`, "the lock released" lock-race) is NOT repaired —
re-run isolates it, document per record-don't-skip.

### Scratch-verify loop (D-122-3 → D-123-3)
**Source:** `122-notes/scratch-scan-reformatted-inbox.txt` command sequence
**Apply to:** every repair before its zone commit: format the zone on a scratch/swap basis → run
the affected test files + pins → revert → then the real zone commit carries repair + reformat.
Always `--config .prettierrc.json`, run from project root.

### Gate cadence
**Source:** 122 gate style, D-123-5 literal ×4 (scan ~4s → lint ~7.5s → test ~4m37s → git-status)
**Apply to:** all four zone commits; e2e once after 123-02 (159/154/5 per 122-E2E-BASELINE.md).

### Tracked-source note
All analogs verified via `git ls-files` (8/8 named files tracked; `.planning/phases/122-*/notes/*`
transcripts are planning artifacts, cited as evidence formats only, never as code analogs).

## No Analog Found

| Concern | Reason | Fallback |
|---------|--------|----------|
| Brace-balance extractor (RESEARCH row 4 alternative) | No brace-counting extractor exists in `test/` | Use the `\n\s*\};` anchor variant (class C) instead — measured |
| Existing `\s*,\s*` split precedent | perm-drift uses plain `.split(',')` + `.trim()` — equivalent effect | Copy perm-drift's split+trim, swap in `\s*,\s*` where trailing commas appear |

## Metadata

**Analog search scope:** `test/` (repair-class precedents), `src/core/api.js` (trigger site),
`.planning/phases/121-*/` and `122-*/` (commit + notes conventions), git log
**Files scanned:** ~20 (13 analogs read in full/targeted sections)
**Pattern extraction date:** 2026-11-29
