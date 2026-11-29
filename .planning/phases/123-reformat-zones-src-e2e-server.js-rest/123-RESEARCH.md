# Phase 123: Reformat Zones — src, e2e, server.js, rest - Research

**Researched:** 2026-11-29 (all findings measured on the live tree, HEAD `b59451ef`, clean tree)
**Domain:** Prettier zone reformat of src/e2e/server.js/rest with pin-stable, gate-green commits
**Confidence:** HIGH — every load-bearing claim below was measured this session, not assumed.

## Summary

All zone lists, pin counts, and failure sets below were measured by actually running
`npx prettier --write --config .prettierrc.json` on the real trees (formatted → measured →
`git checkout --` reverted; the tree is clean again). The headline finding **contradicts the
CONTEXT estimate**: reformatting the src zone breaks **8 test assertions** (not just the verbs
pin), server.js breaks **2**, and the rest zone breaks **1** — 11 total, vs CONTEXT's "only the
verbs regex needs the fix". Each is a whitespace/line-structure-sensitive source-text assertion
in `test/`, repairable by matching-strategy re-anchor only (never a value edit). FMT-01's
"carries its own repairs" wording is therefore load-bearing: 123 owns these 11 repairs;
124's "19 re-anchors" are the separate failures caused by reformatting test/ itself.

Everything else is good news, measured: the data-a/data-v/data-r pins (634/95/64) survive the
src reformat untouched; the proposed reflow-tolerant verbs regex counts 86 pre- AND
post-reformat and 85 under a genuine call-site mutation (D-123-1..3 satisfied); the scanner
exits 0 on the fully formatted src tree (criterion 3 proven); `prettier --check .` on the
all-zones-but-test tree flags exactly 168 files, all under `test/` (criterion 1 proven);
`npm run lint`, `npm run build`, and the e2e `--list` (159 tests in 27 files) are all
unaffected by reformat. Gate wall-clock: ~4s scan + ~7.5s lint + ~4m37s test ≈ **5 min/zone**,
matching D-123-5's ~20 min estimate.

**Baseline note (deviation to annotate, not silently rewrite):** `npm test` on the clean tree
today reports **2832 tests / 2801 pass / 31 skipped / 0 fail**, not 2829. The criterion-2 figure
"2829" is stale by 3 (122's post-baseline additions). The invariant to enforce is 0 documented
failures and count stability vs the pre-phase tree; the planner should record the 2832 actual
and annotate the delta in the phase summary (122 precedent: record-don't-rewrite).

**Primary recommendation:** four zone commits in ROADMAP order, each preceded by its measured
repair set landed as matching-strategy re-anchors in the SAME zone commit (src: 8, server.js: 2,
rest: 1), plus the pre-zone verbs-regex fix commit 123-00; verify D-123-3 with the exact regex
below; annotate the 2829→2832 count delta.

<user_constraints>
## User Constraints (from CONTEXT.md — binding)

### Locked Decisions
- **D-123-1:** Reflow-tolerant regex, pin value never edited (86). Multiline-aware matching.
- **D-123-2:** Pre-zone fix commit in 123 (123-00) BEFORE the src zone; surgical matching-strategy change only; no reformat of that test file.
- **D-123-3:** Fix proven reflow-tolerant via scratch-formatted `src/core/api.js` fed through the new regex counting 86; evidence in phase-dir `notes/`.
- **D-123-4:** Zone order: `src/` → `e2e/` → `server.js` → rest.
- **D-123-5:** Literal full gates after EVERY zone commit: scan → lint → npm test → git-status empty. After the e2e zone commit additionally `npm run e2e`.
- **D-123-6:** e2e contract = 122-E2E-BASELINE.md actuals verbatim (159/154/5, same signatures).
- **D-123-7:** One e2e run, after the e2e zone commit only.
- Standing constraints: zero new npm deps · `.prettierrc.json` byte-identical to `b4774cb1` · pins 634/95/64 unmoved · `--test-concurrency=2` unchanged · no src/server.js behaviour change (`git diff -w` empty per zone).

### the agent's Discretion
- Exact shape of the reflow-tolerant regex (counts 86 pre+post, still fails on genuine drift).
- Commit message wording (op-typed convention).
- Scratch-verify ordering within each zone.

### Deferred Ideas (OUT OF SCOPE)
None.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FMT-01 | src zone reformats + carries its own repairs; gates green | 8 measured src-caused failures with file:line and repair class (below) |
| FMT-02 | e2e zone reformats; gates green (Playwright once) | e2e reformat is inert: --list 159/27 unchanged, test names are string literals; 5 baseline failure specs: 3 of 5 spec files are in the e2e zone but signatures are runtime error text |
| FMT-03 | server.js alone in its own commit | 14152 lines; 2 measured server-caused failures; `git show --stat` proves solo path |
| FMT-04 | rest remainder reformats | 22 files measured (list below); 1 measured rest-caused failure (backup-smb-restore-gates:148, reads export/restore.js) |
| FMT-08 | pins unmoved; verbs 86 reconciled to file:line before any pin edit | pins 634/95/64 verified stable on formatted tree; verbs regex fix designed+measured (86/86/85-mutation) |
</phase_requirements>

## Measured Zone Lists (exact — this is the deliverable)

Measured today with `npx prettier --check <path>` (printWidth 160 config, project root).
**CONTEXT's 43/21/23 estimate is wrong by −1 each; actuals: src 42, e2e 20, rest 22, server.js 1 = 85 zone files.** Repo-wide `--check .` flags 254 files today.

### Zone 1 — src/ (42 files)
```
src/actions/actions.js          src/actions/events.js          src/actions/keyboard.js
src/actions/templates.js        src/core/api.js                src/core/i18n.js
src/core/icons.js               src/core/push.js               src/core/savedViews.js
src/core/subtree.js             src/core/template-md.js        src/core/templates.js
src/core/viewSync.js            src/core/webhook-events.js     src/export/gantt.js
src/export/model.js             src/features/install-banner.js src/features/subtask-popovers.js
src/features/team-pick.js       src/features/template-ui.js    src/lib/redaction.js
src/main.js                     src/overlays/context-menu.js   src/overlays/modals.js
src/overlays/popovers.js        src/overlays/webhooks-settings.js src/pages/auth.js
src/pages/backup.js             src/pages/dashboard.js         src/pages/governance.js
src/pages/inbox.js              src/pages/mappings.js          src/pages/members.js
src/pages/projects.js           src/pages/search.js            src/pages/settings.js
src/shell/layout.js             src/shell/view-engine.js       src/ui/helpers.js
src/views/project-overview.js   src/views/table.js             src/views/timeline.js
```

### Zone 2 — e2e/ (20 files)
```
e2e/admin-revoke-cycle.spec.mjs    e2e/await-access.spec.mjs      e2e/back-forward.spec.mjs
e2e/backup-console-restore-op.spec.mjs e2e/dashboard.spec.mjs     e2e/deep-link.spec.mjs
e2e/default-visibility.spec.mjs    e2e/locale-refusal.spec.mjs    e2e/manifest.spec.mjs
e2e/mobile-card-hidden.spec.mjs    e2e/mobile-tasks-table.spec.mjs e2e/operator-revoke-cycle.spec.mjs
e2e/project-settings.spec.mjs     e2e/saved-views.spec.mjs       e2e/subtask-align.spec.mjs
e2e/subtask-tree.spec.mjs          e2e/teams.spec.mjs             e2e/templates.spec.mjs
e2e/tfa-disable-cycle.spec.mjs     e2e/webhooks.spec.mjs
```
Note: 5 baseline-failure specs → 3 of the 5 failing specs ARE reformatted by this zone
(`backup-console-restore-op`, `dashboard`, `operator-revoke-cycle`). `french-overflow.spec.mjs`
is NOT flagged (no reformat). Signatures are runtime error text (`expect(locator).toBeVisible()
failed`, `catalogue key missing in en: settings.operator.title`) — prettier never alters string
literals or `test(` titles, so spec+test-name+signature identity survives; only spec line
numbers shift (the contract keys on spec+test name+signature, not lines — safe). The full e2e
run (~6.6 min) after the e2e zone commit is the D-123-6 measurement.

### Zone 3 — server.js (1 file)
`server.js` — 14152 lines. No route-count or string-shape pin asserts server.js formatting
beyond the two failures below; all other server.js source-text assertions survived the
formatted-tree full-suite run.

### Zone 4 — rest (22 files)
```
export/backup.js  export/cron.js  export/ftp.js  export/mspdi.js  export/restore.js
export/s3.js  export/smb.js  export/xlsx.js
scripts/copy-sqlite-to-pg.mjs  scripts/gen-timezones.mjs  scripts/i18n-scan.mjs
mailer.js  mcp.js  groups.js  domains.js  db-adapter.mjs  vite.config.js
eslint.config.js  webhook-ssrf.js  search-terms.mjs
integrations/deepseek-harness/package.json  integrations/opencode/opencode.jsonc
```
Note: `scripts/i18n-scan.mjs` itself reformats — run the scanner proof AFTER the rest zone
reformats it (criterion 3's scanner run must be against the final formatted tree; the src-zone
scan already exits 0, and scan re-run after rest confirms nothing regressed).

### Criterion 1 proof (measured)
After formatting all four zones in a scratch pass, repo-wide `npx prettier --check .` flagged
**168 files, every one under `test/`** — the warn list contains zero non-test paths. Criterion 1
is achievable exactly as written.

## The Measured Repair Map — 11 failures, attributed per zone

Method: formatted all four zones → full `npm test` → 11 failures; then formatted src alone →
9 (one of which is a contention flake, see below); server.js alone → 2; the remainder is
rest-attributed. All 11 are source-text assertions in `test/` that a reflow breaks. Repairs are
matching-strategy re-anchors only (FMT-06 discipline: bounded slice / whitespace-tolerant regex
/ reflow-tolerant count); no expected value changes, no skips.

### src zone repair set (8 deterministic + 1 flake, NOT reformat-caused)
| # | test file:line | what it reads | what breaks | repair class |
|---|----------------|---------------|-------------|--------------|
| 1 | `test/i18n-core-features.test.mjs:171` (test at :161) | `src/core/api.js` verbs count `/call\('(\w+)'/g` | dashboard call at api.js:718 wraps → 85 | **THE pre-zone fix (123-00)** — regex below |
| 2 | `test/backup-history-client.test.mjs:401` (assert at :408) | `src/pages/backup.js` slice `historyTr..historySblock` | one-line `const warn = run.status === 'succeeded' && Number(...) > 0;` wraps | whitespace-tolerant regex (or bounded slice + `\s+`) |
| 3 | `test/xws-gate.test.mjs:69` (assert at :71) | `src/pages/backup.js` | `const runNowScopes = Array.isArray(...) && ...` wraps after `&&` (measured: `const runNowScopes =\n    Array.isArray...`) | whitespace-tolerant regex |
| 4 | `test/mappings-client.test.mjs:209` (assert at :215) | `src/actions/actions.js` | `match(/A\.mapEditAsk = el => \{[\s\S]*?\n\};/)` family — block-end anchor `\n};` no longer at line start after reflow | re-anchor to a reflow-stable block extractor (e.g. brace-balance or `[\s\S]*?\n  \};` shape — measure per handler) |
| 5 | `test/restore-client.test.mjs:594` (assert at :596) | `src/actions/actions.js` slice bounded by `const scopeId = S.ui.restorePreviewData?.data?.scope?.id;` | the boundary line wraps → slice window wrong | re-anchor the boundary to a reflow-stable anchor |
| 6 | `test/pwa-banner.test.mjs:516` (assert at :527) | `src/main.js` | `bannerMod().then(m => m.checkIos()).catch(bannerChunkFailed)` chain wraps | whitespace/reflow-tolerant includes or regex |
| 7 | `test/export-client.test.mjs:212` (assert at :216) | `src/overlays/modals.js` `split('\n').find(l => l.includes('const FORMATS'))` | the FORMATS line wraps → single-line split breaks the `? :` parsing | bounded-slice re-anchor, drop the single-line assumption |
| 8 | `test/governance-console.test.mjs:176` (assert at :178) | `src/pages/governance.js` | template-literal reflow around the roster-empty `empty(...)`/grantBtn shape | whitespace-tolerant regex |
| — | `test/restore-overwrite.test.mjs:717` (assert at :729) | server route integration | FAILED once in the src-only formatted run — but it's "the lock released" (a lock-release race, `claimed_by` still set) — a **contention flake of the known park family** (restore/backup routes at concurrency 2), not a reformat failure; src reformat cannot reach server behaviour | none — do not "repair"; re-run isolates it; document if it recurs |

### server.js zone repair set (2)
| # | test file:line | what breaks | repair class |
|---|----------------|-------------|--------------|
| 9 | `test/backup-ftp-wiring.test.mjs:204` | binding-array regexes `/\[task\.id[^\]]*task\.s3_enabled, task\.ftp_enabled, .../` and `/updated\.s3_enabled, updated\.ftp_enabled, .../` — prettier wraps the array one-element-per-line with trailing commas | whitespace-tolerant (e.g. split on `\s*,\s*` or bounded slice) |
| 10 | `test/restore-created-by.test.mjs:53` | `/emitRestoreRunEvent\(\{ kind: 'start'/g` — prettier wraps to `emitRestoreRunEvent({\n      kind: 'start',` (measured at server.js:11510/11635/11809 post-format) → sites.length 0 | reflow-tolerant: `/emitRestoreRunEvent\(\s*\{[^)]*?kind:\s*'start'/g` or `\(\s*\{\s*kind: 'start'` |

### rest zone repair set (1)
| # | test file:line | what breaks | repair class |
|---|----------------|-------------|--------------|
| 11 | `test/backup-smb-restore-gates.test.mjs:148` | exact one-line regex for `const back = await (leg.dest === 's3' ? downloadToStaged : ...) (leg.config, key, ...)` in `export/restore.js` (count must stay 1) | whitespace-tolerant regex preserving the exactly-once count semantics |

### What provably SURVIVES reformat (measured green on the fully formatted tree)
- Pins: `data-a 634` / `data-v 95` / `data-r 64` in `test/i18n-shell.test.mjs:349`,
  `test/i18n-toast.test.mjs:301` (and the creation-gate data-a pin) — all green. CONTEXT's
  governance.js 30→30 scratch claim re-confirmed at suite level.
- The other 5 files using `call\('` regexes (`client-surfaces`, `creation-gate-client`,
  `governance-client`, `mappings-client:186`, `restore-client:195/446/502`) — their method-shape
  regexes already carry `\s*` separators and short bodies stay single-line post-format — all green.
- Scanner: `node scripts/i18n-scan.mjs` → `0 literals, 0 pending, 0 unlisted, ...` exit 0 on the
  formatted src tree (criterion 3's first half proven end-to-end).
- `npm run lint` (eslint) — green on the formatted tree; eslint does not enforce prettier shape.
- `npm run build` — `✓ built in 316ms` on the formatted tree.
- e2e `--list` — 159 tests in 27 files, unchanged on formatted specs.
- `npm test` on the clean (unformatted) tree: **2832 tests / 2801 pass / 31 skipped / 0 fail**.

## Verbs Pin Fix (D-123-1/2/3) — designed and measured

**The fix** (surgical, one line, in `test/i18n-core-features.test.mjs:171`):

```js
// before:
const verbs = [...src.matchAll(/call\('(\w+)'/g)].map(m => m[1]);
// after (reflow-tolerant; \s* absorbs the wrapped call(\n 'GET', form):
const verbs = [...src.matchAll(/call\(\s*'(\w+)'/g)].map(m => m[1]);
```

Measured evidence (all this session):
1. Unformatted `src/core/api.js`: old regex 86, **new regex 86** — pin value unchanged.
2. Scratch-formatted copy (`npx prettier --write --config .prettierrc.json /tmp/.../api.js`):
   old regex 85, **new regex 86** — the wrapped dashboard call at api.js:718 now counts.
3. Mutation (formatted tree, dashboard call site renamed `callRemoved`): **85** — the pin still
   fails when a call site genuinely moves/disappears.
4. All captured verbs remain within `['GET','POST','PUT','PATCH','DELETE']`.
5. The three sibling `src.includes("call('GET', '/api/config')")` literal assertions in the
   same test survive formatting (those call sites stay single-line) — no repair needed there.
6. ⚠️ Scratch-proof caveat (CONTEXT already flags it): always pass `--config .prettierrc.json`
   explicitly on scratch copies — defaults format with double quotes and invalidate measurements.

Note: the fix is NOT sufficient for the src zone gate by itself — 7 more src-caused repairs
(rows 2–8) must land with the src zone commit (FMT-01 "carries its own repairs"). The 123-00
pre-zone commit carries only row 1 (D-123-2 scope).

## Common Pitfalls

### Pitfall 1: Trusting the CONTEXT estimate ("only the verbs pin breaks")
**What goes wrong:** the src zone commit lands with only the 123-00 regex fix → `npm test` runs
red with 8 failures → criterion 2 violated, zone not green.
**Avoid:** land rows 2–8 (measured file:line above) as matching-strategy re-anchors inside the
src zone commit; scratch-verify each against the formatted tree BEFORE committing.

### Pitfall 2: Scratch formatting without `--config .prettierrc.json`
**What goes wrong:** /tmp scratch copies format with prettier defaults (double quotes) —
measurements invalid (CONTEXT D-123-3 lesson, re-confirmed).
**Avoid:** always `--config .prettierrc.json`, run from project root.

### Pitfall 3: Treating the restore-overwrite:729 failure as a reformat regression
**What goes wrong:** a red "the lock released" during a gate sends the executor "repairing" a
flaky integration test — a constraint violation (no assertion edits outside ratified repairs).
**Avoid:** recognize the park family; re-run isolated; document per record-don't-skip.

### Pitfall 4: The "2829" figure is stale
**What goes wrong:** an executor "fixes" the suite to make the count 2829 — inventing failures.
**Avoid:** enforce 0 documented failures + count stability vs pre-phase tree (2832); annotate
the delta in the phase summary.

### Pitfall 5: Scanner proof timing vs the rest zone reformatting the scanner itself
**What goes wrong:** `scripts/i18n-scan.mjs` is IN the rest zone — a scanner proof taken only at
the src zone doesn't cover the scanner running from its own reformatted source.
**Avoid:** re-run the scanner after the rest zone commit too (cheap: ~4s).

### Pitfall 6: `git diff -w --stat` check happens per-commit, not at the end
Criterion 5 requires emptiness for EACH of the four commits; repairs live in test/ (untouched
by `git diff -w src|server.js|rest` per-commit), so this stays satisfiable — verify per zone
commit, not batched.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Verifying reflow tolerance | custom diffing | run the real gates on a formatted scratch tree + revert (`git checkout --`) | the suite IS the oracle; grep-inventories miss assertion shapes |
| Pin reconciliation | editing pin values | the one-line regex above | FMT-08 forbids pin edits |

## Architecture Patterns

- Zone commit anatomy: `style(123-0N): reformat <zone> (FMT-0N)` with the zone's repair set
  either in the same commit (only if repairs live in test/, which they do — no src file is
  edited, so `git diff -w --stat` on the commit stays empty for non-test paths) or, if the
  plan prefers purity, as a preceding `fix(123-0N-a)` per zone. Both satisfy criterion 2;
  CONTEXT's op-typed convention allows either (123-00 precedent = separate fix commit).
- Scratch-verify loop per zone: format → run affected test files + pins → run full gates →
  commit → gates again (criterion 2 is the same gates; one full run after commit suffices).

## Gate Timing (measured)

| Gate | Wall clock (measured) |
|------|----------------------|
| `node scripts/i18n-scan.mjs` | ~4 s |
| `npm run lint` | ~7.5 s |
| `npm test` (full, `--test-concurrency=2`) | ~4 m 37 s |
| **Per-zone gate cycle** | **≈ 5 min** → 4 zones ≈ 20 min (matches D-123-5) |
| `npm run e2e` (once, after e2e zone) | ~6.6 min (122 baseline) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 89-05 restore-overwrite:729 failure is a contention flake, not reformat-caused | Repair map | An unnecessary "repair" would violate the no-value-edit constraint; mitigation: it passed on the clean tree and the src-only run's single failure is a lock-race signature |
| A2 | e2e runtime behaviour of the 5 baseline failures is unchanged by spec reformat (signatures are runtime text) | Zone 2 | D-123-6 violation; measured only at the D-123-7 run — that run IS the verification, so risk is detection, not damage |

## Open Questions

1. **Repair-commit granularity (same-commit vs preceding fix commits):** both are
   criterion-2-compliant; recommend repairs precede their zone commit as `fix(123-0N-x)`
   mirroring 123-00, so every reformat commit is a pure whitespace diff (cleaner FMT-09 audit
   in 124). The planner should pick one and state it.
2. **The 2832-vs-2829 count:** annotate or ask the owner; the 122 precedent says annotate.

## RESEARCH COMPLETE

- Zone lists measured: src 42 / e2e 20 / server.js 1 / rest 22 (85 files; CONTEXT's 43/21/23 was −1 high each).
- Repair map measured: src 8 deterministic (+1 flake), server.js 2, rest 1 — all matching-strategy re-anchors in test/, with file:line.
- Verbs fix designed+measured: `/call\(\s*'(\w+)'/g` → 86 unformatted, 86 formatted, 85 on mutation.
- Pins 634/95/64 survive; scanner/lint/build/e2e-list all green on formatted trees; criterion 1 achievable (168 flags, all test/).
- Gate cycle ≈5 min/zone; clean-tree suite is 2832/0 (2829 figure stale by 3 — annotate).
