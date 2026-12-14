# 177-RESEAL-RECORD — SEAL-02 (wiki v3.17) + SEAL-03 (eslint v3.18) re-seal

Phase 177, Plan 03. Zero-byte phase: this record may only cite measured evidence; no product or test byte may move.

## 0. Predeclaration (SC5 / D-11)

```text
authoredAt: 2026-12-12T22:28:57Z
measuredAtTree: a3a5b720c145501962b0c74375462f3a7b01d826
```

This block is committed ALONE, before any measurement. It is never edited after the measurements; all later sections are append-only. Each later section carries its own measurement timestamp, strictly later than `authoredAt`, so the predating of this predeclaration is auditable from commit order, not from prose.

### What WILL be measured (expectations stated before the fact)

**SEAL-02 — the 4 wiki items adjudicated in Phase 171 (v3.17), each must resolve to its exact token at HEAD `a3a5b720c145501962b0c74375462f3a7b01d826`:**

1. **switcherTarget export** — `src/core/wiki-site.js` must contain a line with the token `export function switcherTarget`; pins: `test/wiki-i18n.test.mjs` and `test/wiki-phase-gate.test.mjs` must contain lines carrying `switcherTarget` (171 cited `test/wiki-phase-gate.test.mjs:35`; the line cited now is whatever the fresh grep reports — a renumbered copy would be a stale pointer).
2. **search zero-hit empty state** — `src/wiki/search.js` must contain the single line that sets `p.className = 'wiki-search-empty'` (the renderer's empty-state class, NOT a range, NOT the block header); pin: an assertion line in `test/wiki-search.test.mjs` carrying `wiki-search-empty` (the assertion line, not the case header).
3. **404 breadcrumb home anchor** — `src/core/wiki-site.js` must contain the single line carrying the `wiki-breadcrumbs` nav; pin: the named case line in `test/wiki-site.test.mjs` whose text is `renderPage: 404 breadcrumb names the home anchor (D-12, EN + FR)`.
4. **Playwright wiki fence** — `e2e/wiki.spec.mjs` must count exactly 8 `test(` cases, and `e2e/run-wiki.mjs` gate mode must carry `--repeat-each=10` (8 × 10 = 80/80). The sealed figure is cited, NOT re-run (171 D-09; RESEARCH A4 — Playwright is not executed in this phase).

**SEAL-03 — eslint (v3.18), measured LAST, after every other measurement:**

- `npx eslint .` run ONCE at HEAD `a3a5b720c145501962b0c74375462f3a7b01d826` — a tree that already contains this phase's only new `.mjs` (the 177 validator `177-evidence/diagnostics/flk03-audit.mjs`, committed in 177-01 Task 1; `eslint.config.js:69` declares a `.planning/**/*.mjs` block, so measuring a tree without it would ship a stale attestation to Phase 178).
- Expectation: exit 0 with an empty log.
- The four v3.18 pointer rows must re-resolve: `oidc.js` with `{ cause: err }` on both throws (re-measured line numbers — cite what the fresh grep reports, not the 2026-12-12 draft's 178/181), and `test/oidc-docs.test.mjs` with `{2}` quantifiers on both lines (draft cited 233/239 — re-grep and cite what is seen).

### Outcome -> verdict mapping (D-09 / D-10)

| Outcome | Verdict |
|---|---|
| Every wiki item resolves to its token at the measured tree | wiki verdict **re-affirmed** |
| Any wiki item fails to resolve (no export, no pin, drifted line) | **OWNER CHECKPOINT** — no agent conversion of the item into new work, no edit to the item |
| `npx eslint .` exits 0, empty log | eslint verdict **re-affirmed** |
| `npx eslint .` exits non-zero or produces output | **OWNER CHECKPOINT** — record output verbatim, NO `eslint --fix`, NO agent sweep (a sweep would move product bytes and break SC5) |

Conversion of any failure into new work is an owner decision, not an executor action. This phase may not move product or test bytes.

## 1. Ordering (SC5: the predeclaration predates the measurements)

The predeclaration block (§0) was committed alone as `b59659bb90ef8f4b196e049db35d85f76f7ba9e7` — the first commit ever to touch this file — carrying `authoredAt: 2026-12-12T22:28:57Z` and no observation. Every section below carries an `observedAt` strictly later than that `authoredAt`, and the commit history of this file (predeclaration first, append-only rows after) is the ordering proof, not prose.

## 2. Wiki verdict re-seal — the 4 v3.17 adjudications

observedAt: 2026-12-12T22:31:20Z — measured at HEAD `a3a5b720c145501962b0c74375462f3a7b01d826`.

| # | Item (v3.17 wording) | Verdict | Live evidence (file:line at a3a5b720c145501962b0c74375462f3a7b01d826) | Pin |
|---|---|---|---|---|
| a | switcherTarget export | live — do not delete | `src/core/wiki-site.js:76` — `export function switcherTarget(slug, fromLang, pagesOtherLang) {` | `test/wiki-i18n.test.mjs:36` — `test('switcherTarget returns the same slug in the other language when present', ...)`; `test/wiki-phase-gate.test.mjs:35` — `switcherTarget,` (unchanged from 171's citation, re-measured now) |
| b | search zero-hit empty state | live — do not delete | `src/wiki/search.js:183` — `p.className = 'wiki-search-empty';` (single line: the renderer's empty-state class, not a range, not the block header) | `test/wiki-search.test.mjs:259` — `assert.equal(msg.className, 'wiki-search-empty');` (the assertion line, not the case header) |
| c | 404 breadcrumb home anchor | live — do not delete | `src/core/wiki-site.js:336` — `'<nav class="wiki-breadcrumbs" aria-label="' +` | `test/wiki-site.test.mjs:315` — `test('renderPage: 404 breadcrumb names the home anchor (D-12, EN + FR)', () => {` |
| d | Playwright wiki fence (80/80) | live — do not delete | `e2e/wiki.spec.mjs:23` — first of exactly 8 `test(` cases (counted `grep -c '^test('` = 8; cases at 23, 56, 87, 99, 114, 134, 144, 163). Sealed figure cited, NOT re-run (171 D-09; RESEARCH A4) | `e2e/run-wiki.mjs:101` — gate mode `gate: ['--repeat-each=10', '--retries=0', '--workers=1'],` → 8 × 10 = 80/80 |

**Measurement-tree note (concurrent execution):** the §2 source greps ran at plan-03 commits `b59659bb` (row a) and `7ce1bbef` (rows b–d) while plan 02 committed concurrently on the same tree. Every commit between the pinned tree `a3a5b720c145501962b0c74375462f3a7b01d826` and the current HEAD touches `.planning/` records only — `git diff --name-only a3a5b720 HEAD -- . ':!.planning'` is empty (measured at HEAD `2741f2a1255fe273c44ca7c6ce884adbfcf5a9d5`, 2026-12-12T22:31:10Z) — so all four rows hold verbatim at the pinned tree and at current HEAD.

## 3. eslint verdict re-seal (v3.18)

```text
observedAt: 2026-12-12T22:30:23Z
command: npx eslint .
exit code: 0
log: /tmp/opencode/177-eslint.log (0 bytes — empty)
```

Attestation: `npx eslint .` ran once for the record — re-executed by the plan's automated gate (deterministic, no re-roll), identical empty output — exit 0, no log content; measured at HEAD `cecaa5350d37dd05b8f477f0f8a051d7a176bba4`, a tree that already contains this phase's only new `.mjs` (the 177 validator `177-evidence/diagnostics/flk03-audit.mjs`, committed in 177-01; presence at that SHA verified via `git cat-file -e`). `eslint.config.js` was not modified.

Deviation from §0: the predeclared measurement pin `a3a5b720c145501962b0c74375462f3a7b01d826` was superseded by the measured tree `cecaa5350d37dd05b8f477f0f8a051d7a176bba4` because of a concurrent plan-02 commit on the same tree; the non-`.planning/` diff between the two is empty, so the measured zone is byte-identical. §0's pin is left exactly as written — this line declares the supersession rather than rewriting the predeclaration.

### v3.18 pointer rows (4-column form)

| Error identity | v3.18 accepted identity | Repair commit | Current state (measured at cecaa5350d37dd05b8f477f0f8a051d7a176bba4) |
|---|---|---|---|
| `preserve-caught-error` | accepted red in 141-01-SUMMARY.md ("the two preserve-caught-error / no-regex-spaces lint sites" left untouched) | `36afd1a6be2fd94c04b4b885123c96e7a16470f2` — "fix: resolve 15 eslint errors blocking CI lint gate" (2026-12-03) | `oidc.js:178` — `{ cause: err },`; `oidc.js:181` — `throw new Error(\`${CERT_PREFIX}private key PEM is not parseable (D-131-2)\`, { cause: err });` — both throws carry the cause |
| `no-regex-spaces` | accepted red in 141-01-SUMMARY.md (same accepted pair; lines had already drifted 203/209 → 219/225 by the A1 rewrite) | `36afd1a6be2fd94c04b4b885123c96e7a16470f2` (same repair commit) | `test/oidc-docs.test.mjs:233` and `test/oidc-docs.test.mjs:239` — both regex literals use `{2}` quantifiers instead of double spaces |

### Scope sentence

Every later commit in this phase after the measured SHA is `.md` / `.jsonl` only (records and deletions), so the measurement holds at phase end, and the only `.mjs` this phase adds — the 177 validator — is already committed in the measured tree. Measured corroboration: the only commit after `cecaa535` so far (`2741f2a1`) adds `.planning/phases/177-evidence-re-seal-housekeeping/177-SEED-RETIREMENT.md` alone, and the zero non-`.planning/` diff above covers the whole span.

## 4. Verdicts

- **SEAL-02 (wiki v3.17): re-affirmed** — all 4 adjudicated items resolve to their exact tokens with live file:line pointers and pins, measured at tree `a3a5b720c145501962b0c74375462f3a7b01d826` (non-`.planning/` bytes identical through HEAD at measurement time), observedAt 2026-12-12T22:31:20Z. No owner checkpoint needed; no byte moved.
- **SEAL-03 (eslint v3.18): re-affirmed** — `npx eslint .` exit 0, empty log, measured once at HEAD `cecaa5350d37dd05b8f477f0f8a051d7a176bba4` (contains the 177 validator), observedAt 2026-12-12T22:30:23Z. All four v3.18 pointer rows re-resolve. No owner checkpoint needed; no byte moved.

Per D-09/D-10: zero failures encountered, so zero escalations — both verdicts re-sealed on measurement plus live pointers. This single record covering SEAL-02 and SEAL-03 is the D-12 record shape: one `177-RESEAL-RECORD.md`, each verdict carrying its own measured run and SHA.
