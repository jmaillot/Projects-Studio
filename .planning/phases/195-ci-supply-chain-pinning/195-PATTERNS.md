# Phase 195: CI Supply-Chain Pinning - Pattern Map

**Mapped:** 2026-12-19
**Files analyzed:** 5 new/modified files
**Analogs found:** 5 / 5 (3 workflow files are in-place edits of themselves; 2 new files have strong codebase analogs)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `.github/workflows/ci.yml` | config (workflow YAML) | declarative/static (in-place edit) | itself (19 `uses:` lines at 28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245) + pinned literal format from `195-RESEARCH.md` Code Examples | self-edit (no other pinned workflow exists) |
| `.github/workflows/d89-proof.yml` | config (workflow YAML) | declarative/static (in-place edit) | itself (3 `uses:` lines at 45,48,66) + `ci.yml` same-shape lines | self-edit |
| `.github/workflows/pages.yml` | config (workflow YAML) | declarative/static (in-place edit) | itself (4 `uses:` lines at 25,26,34,46; keep v4/v3 majors) | self-edit |
| `test/ci-action-pinning.test.mjs` | test (guard suite, `node:test`) | file-I/O + transform (fs-read YAML lines, regex scan, collect violations) | `test/proxy-docs-pin.test.mjs` + `test/eslint-config.test.mjs` + `test/compose-config.test.mjs` | exact (role + data flow) |
| `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` | planning evidence (additive closure record) | record-only / documentation | `.planning/milestones/v3.28-phases/177-evidence-re-seal-housekeeping/177-D89-01-CLOSURE.md` (style) + `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` (row table shape) | role-match (record-only closure note) |

## Pattern Assignments

### `.github/workflows/ci.yml` (config, in-place pin edit)

**Analog:** itself (minimal in-place replacement; the pinned-line literal format comes from `195-RESEARCH.md` "Pinned SHA Map" / "Exact replacement lines").

**Imports / header pattern** (lines 1-21) — do **not** touch; Prettier singleQuote/printWidth 160, YAML parsed by `prettier --check`:
```yaml
name: CI

on:
  push:
    branches: [main]
    tags: ['v*']
  pull_request:
...
permissions:
  contents: read
```

**Core pattern — list-form `uses:` lines** (lines 28-29, 43-44, 52, 68-69, 77, 88, 143, 186, 189, 198, 221, 224, 245) — replace `@vN` in place with `@<40-hex> # vX.Y.Z` (one space before `#`, same indentation, same line count):
```yaml
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
...
      - uses: actions/upload-artifact@v7
```
becomes:
```yaml
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
...
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
```

**Core pattern — job-level `uses:` lines (indented key, not a bullet)** (lines 146, 154, 164 — 8 spaces indentation):
```yaml
      - name: Log in to GHCR
        uses: docker/login-action@v3
...
      - name: Extract metadata (tags, labels)
        id: meta
        uses: docker/metadata-action@v5
...
      - name: Build and push
        uses: docker/build-push-action@v6
```
becomes:
```yaml
        uses: docker/login-action@c94ce9fb468520275223c153574b00df6fe4bcc9 # v3.7.0
        uses: docker/metadata-action@c299e40c65443455700f0fdfc63efafe5b349051 # v5.10.0
        uses: docker/build-push-action@10e90e3645eae34f1e60eeb005ba3a3d33f178e8 # v6.19.2
```

**Invariants to preserve byte-identically** (SC4):
- line 6: `    tags: ['v*']`
- line 136: `    if: startsWith(github.ref, 'refs/tags/v')`
- permission blocks lines 20-21 (`contents: read`) and 139-141 (`contents: read` / `packages: write`)

**Error avoidance pattern:** Do not wrap or reflow any `uses:` line and do not add/remove lines — semgrep triage rows 1–19 cite exact lines `28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245`. Do not run repo-wide `prettier --write .`; check with `npx prettier --check .github/workflows/*.yml`.

---

### `.github/workflows/d89-proof.yml` (config, in-place pin edit)

**Analog:** itself + `ci.yml` identical step shapes.

**Core pattern** (lines 45, 48, 66):
```yaml
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
...
      - name: Upload proof report + capacity + driver stdout
        if: always()
        uses: actions/upload-artifact@v7
```
becomes:
```yaml
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
...
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
...
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
```

**Preserve:** `permissions: contents: read` (lines 12-13), `on: workflow_dispatch: {}` (lines 9-10). Line numbers 45, 48, 66 are semgrep triage rows 20–22.

---

### `.github/workflows/pages.yml` (config, in-place pin edit)

**Analog:** itself; unlike `ci.yml`, this workflow stays on the **v4/v3 majors** (no upgrade — RESEARCH Assumption A2).

**Core pattern** (lines 25, 26, 34, 46):
```yaml
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
...
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
...
      - id: deployment
        uses: actions/deploy-pages@v4
```
becomes:
```yaml
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
...
      - uses: actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3.0.1
...
        uses: actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4.0.5
```

**Preserve:** `permissions:` block (lines 11-14: `contents: read`, `pages: write`, `id-token: write`) and the `concurrency:` block (lines 17-19). Line numbers 25, 26, 34, 46 are semgrep triage rows 23–26.

---

### `test/ci-action-pinning.test.mjs` (test, guard suite, file-I/O + transform)

**Primary analog:** `test/proxy-docs-pin.test.mjs` (fs-reads real repo files and pins line/regex shapes)
**Supporting analogs:** `test/eslint-config.test.mjs` (property-walk guard style + repo-root resolution), `test/compose-config.test.mjs` (guard that discriminates in both directions via a unit-proven helper), `test/release-identity.test.mjs` (same-repo config-file read + header block style).

**Header + imports pattern** (`test/proxy-docs-pin.test.mjs:1-25`):
```js
/* =====================================================================
   <Title — Phase 195, CI-01/CI-02> — fs-reads the REAL workflow files
   and pins every non-local `uses:` reference to a 40-hex commit SHA
   with a trailing `# vX.Y.Z` version comment, plus an allowed-SHA map
   and the unchanged v* trigger / docker-publish gate.
   ===================================================================== */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
```
Alternative repo-root + fs-style imports (`test/eslint-config.test.mjs:20-29`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
```
(For the new guard needing `readdirSync` over `.github/workflows`, use `readdirSync`/`readFileSync`/`join` from `node:builtin` plus the `fileURLToPath(new URL('..', import.meta.url))` root form.)

**Anchored line-assertion pattern** (`test/proxy-docs-pin.test.mjs:29-30, 43`):
```js
assert.match(env, /^TRUST_PROXY=false$/m, 'TRUST_PROXY must stay false in .env.example');
assert.ok(!deploy.includes('${TRUST_PROXY:-true}'), 'the historic default-true compose interpolation literal must be gone');
```
Use the same `^...$/m` anchored style for SC4 trigger assertions:
```js
assert.match(ci, /^\s{4}tags: \['v\*'\]$/m);
assert.match(ci, /^\s{4}if: startsWith\(github\.ref, 'refs\/tags\/v'\)$/m);
```

**Guard-discriminates-both-ways pattern** (`test/compose-config.test.mjs:110-141`) — NEW test should include a fixture-level red/green unit test of the pin-check helper (a mutable `uses: actions/checkout@v7` string must be rejected, a valid `@<40hex> # v7.0.1` accepted):
```js
/* ...the discrimination itself is unit-proven in both directions below: a guard
   that cannot fail is not a guard. */
function assertImageLine(line) {
  const trimmed = line.trim();
  assert.match(trimmed, /^image: ghcr\.io\/jmaillot\/projects-studio(:[A-Za-z0-9._-]+|@sha256:[0-9a-f]{64})$/, '...');
  assert.ok(!/^image: ...:3\.18$/.test(trimmed), '...');
}

test('the tag-or-digest guard discriminates: it throws on the stale :3.18 pin and on a tagless image, accepts :latest and an @sha256 digest (MN-01)', () => {
  assert.doesNotThrow(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio:latest'));
  assert.doesNotThrow(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio@sha256:0123...'));
  assert.throws(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio:3.18'), /explicit :tag or @sha256: digest|stale :3\.18 pin/);
  assert.throws(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio'), /explicit :tag or @sha256: digest/);
});
```
Apply the same shape to the pin scanner: export/define a pure helper (e.g. `scanUses(text, file)` or `findPinViolations(lines)`) that takes workflow text, assert it rejects `- uses: actions/checkout@v7` and accepts a pinned + commented line, then call it over the real files.

**Red-first naming pattern** (`test/nv4-gate-tree-binding.test.mjs:36`) — for the red-first proof test, follow the repo convention of a named `red-first` cell:
```js
test('NV4 red-first: a clean sealed tree binds and a drifted working tree refuses', async () => { ... });
```

**Core guard skeleton** — see `195-RESEARCH.md` "Guard test core (verified repo conventions)" (lines 275-323) for `scanUses()` with block-scalar tracking, quote stripping, `./` + `docker://` exemption, `[0-9a-f]{40}` + `# vX.Y.Z` checks, and the `EXPECTED_SHAS` map (RESEARCH lines 186-198). This scanner pattern is repo-convention (line scan + anchored regexes) with partial analog only; `assert.deepEqual(violations, [], ...)` is the same collect-then-assert shape as `test/release-identity.test.mjs:88-93`:
```js
const missing = targets.filter(t => !existsSync(path.resolve(REPO_ROOT, t)));
assert.deepEqual(missing, [], `... broken: ${missing.join(', ')}`);
```

**Lint/format constraints to honor:**
- `test/**/*.mjs` gets Node + browser globals and `no-unused-vars: ['error', { argsIgnorePattern: '^_' }]` (`eslint.config.js:45,54-61`).
- Prettier `.prettierrc.json`: `printWidth: 160`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"`. `test/` is NOT prettier-ignored, so `npm run format:check` covers the new test — format with the project's Prettier conventions.
- Test runner picks it up automatically: `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"` (`package.json:21`). Targeted run: `node --test test/ci-action-pinning.test.mjs`.

---

### `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` (planning evidence, record-only closure)

**Primary analog:** `.planning/milestones/v3.28-phases/177-evidence-re-seal-housekeeping/177-D89-01-CLOSURE.md` (record-only closure note; explicit non-edit statement; provenance locators)
**Row-table source shape:** `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` rows 1–26 (lines 38-65) + header lines 1-9 (`scan_sha`, `results: 91`) + verdict line 134.
**Secondary style analog:** `.planning/phases/194-delivery-tooling-integrity/194-REVIEW-DISPOSITION.md` (front-matter + markdown table of dispositions with sources).

**Header / record-only declaration pattern** (`177-D89-01-CLOSURE.md:1-7`):
```markdown
# 195-SEMGREP-CLOSURE.md — 26 semgrep accepted-risk rows closed (record, not a run)

```
Status: RECORD-ONLY. This note records the Phase 195 pinning closure; it
runs nothing, dispatches nothing, and manufactures no scan.
authoredAt: 2026-12-19T...
```
```

**Provenance / locator pattern** (`177-D89-01-CLOSURE.md:17-22`):
```markdown
- **Locator provenance:** every locator cited below was **re-measured** ...
- **Archived source (read-only):** `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md`
  (`scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, `results: 91`, verdict line 134: 26 accepted-risk rows 1–26).
```

**Explicit non-edit statement pattern** (`177-D89-01-CLOSURE.md:81-84`):
```markdown
- **Explicit non-edit:** nothing under `.planning/milestones/` is modified by
  this record; the archived v3.30 triage file is byte-identical. This record
  and its closure table are the entire write surface of this closure.
```

**Closure table shape** — mirror the triage's 26 row entries with the pinned evidence columns:
```markdown
| # | File | Line | Old mutable ref | Pinned `action@SHA # version` | Guard test |
|---|------|------|-----------------|--------------------------------|------------|
| 1 | .github/workflows/ci.yml | 28 | actions/checkout@v7 | actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1 | test/ci-action-pinning.test.mjs |
...
| 26 | .github/workflows/pages.yml | 46 | actions/deploy-pages@v4 | actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4.0.5 | test/ci-action-pinning.test.mjs |
```
Row → file:line mapping is fixed:
- rows 1–19: `ci.yml` lines `28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245`
- rows 20–22: `d89-proof.yml` lines `45,48,66`
- rows 23–26: `pages.yml` lines `25,26,34,46`

**Scope guard:** `.planning` is in `.prettierignore` (line 5), so Prettier does not gate the markdown. Do not write under `.planning/milestones/` (archive write guard, CR-03). Verify untouched archived triage with `git diff --exit-code -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md`.

---

## Shared Patterns

### Zero-dep `node:test` + `node:assert/strict`
**Source:** `test/proxy-docs-pin.test.mjs:21-23`, `test/release-identity.test.mjs:20-25`, `test/eslint-config.test.mjs:20-25`
**Apply to:** `test/ci-action-pinning.test.mjs`
```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
```
No test framework config file exists; runner flags live in `package.json:21`.

### Repo-root path resolution from ESM test
**Source:** `test/eslint-config.test.mjs:27`, `test/release-identity.test.mjs:27`, `test/proxy-docs-pin.test.mjs:25`
**Apply to:** `test/ci-action-pinning.test.mjs` (for reading `.github/workflows/`)
```js
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
```
or `const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');`

### Anchored line assertions on real repo files
**Source:** `test/proxy-docs-pin.test.mjs:29-30` (`assert.match(..., /^...$/m)`), `test/compose-config.test.mjs:27-35` (line search + `assert.ok(!line.includes(...))`)
**Apply to:** `test/ci-action-pinning.test.mjs` (SC4 trigger/gate assertions; negative checks that `@vN` is gone)

### Guard discriminates in both directions (a guard that cannot fail is not a guard)
**Source:** `test/compose-config.test.mjs:110-141` (`assertImageLine` + positive/negative `assert.doesNotThrow`/`assert.throws` test)
**Apply to:** `test/ci-action-pinning.test.mjs` — pure helper extracted so a fixture test proves `@v7` red and `@<40hex> # vX.Y.Z` green.

### Collect-all-violations-then-assert
**Source:** `test/release-identity.test.mjs:77-93` (`missing = targets.filter(...)`; `assert.deepEqual(missing, [], ...)` with joined names)
**Apply to:** `test/ci-action-pinning.test.mjs` `violations` array pattern (RESEARCH lines 308-323).

### Red-first test discipline
**Source:** `test/nv4-gate-tree-binding.test.mjs:36` (`test('NV4 red-first: ...')`), `test/compose-config.test.mjs:110-141`
**Apply to:** New guard suite is committed/written before the workflow pin edit and demonstrated red against the pre-fix tree (26 violations) then green after pinning.

### Prettier-stable pinned workflow line format
**Source:** `195-RESEARCH.md` "Exact replacement lines (all 10 shapes)" + `.prettierrc.json:1-6`
**Apply to:** All 26 workflow `uses:` edits — `action@<40-hex lowercase> # vX.Y.Z`, one space before `#`, same indentation/line. Verify `npx prettier --check .github/workflows/*.yml` and `npm run format:check`.

### Annotate-not-rewrite for archived evidence
**Source:** `.planning/STATE.md:181` (quoted in RESEARCH) + `177-D89-01-CLOSURE.md:81-84`
**Apply to:** `195-SEMGREP-CLOSURE.md` — new companion file only; archived triage never edited; verify `git diff --exit-code -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md`.

### Known pre-existing test failure carve-out (planner note)
**Source:** `test/release-identity.test.mjs:77-93` currently fails at HEAD (3 CHANGELOG links to pre-archive `.planning/v3.30-MILESTONE-AUDIT.md`); documented at `.planning/STATE.md:122` and `.planning/phases/191-postgresql-transaction-semantics/deferred-items.md:4`.
**Apply to:** Plan verification wording — expect only this pre-existing failure on `npm test`; do not touch `CHANGELOG.md` (out of scope, AGENTS.md no-opportunistic-fixes).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| All 3 workflow pin edits (`.github/workflows/{ci,d89-proof,pages}.yml`) | config | declarative/static | No already-SHA-pinned workflow exists in the repo; the pinned literal format comes from `195-RESEARCH.md` Code Examples (verified with `prettier --check`), not from a codebase analog. In-place self-edit only — preserve line numbers. |
| `scanUses()` line scanner with YAML block-scalar tracking | test helper | transform | No existing test parses YAML-scalar structure; closest partial analog is the line-oriented read in `test/compose-config.test.mjs:27-36`. Skeleton in `195-RESEARCH.md` "Guard test core" lines 275-323 is the reference. |

## Metadata

**Analog search scope:** `test/`, `.github/workflows/`, `.planning/phases/`, `.planning/milestones/v3.28-phases/`, `.planning/milestones/v3.30-phases/`, root config (`package.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`)
**Files scanned:** 5 workflows/config + 8 test/planning analog files (all verified git-tracked via `git ls-files -- <path>`)
**Pattern extraction date:** 2026-12-19
