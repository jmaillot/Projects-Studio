# Phase 121: Release Identity, Archive Hygiene & Park Classification - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 9 (1 new source file, 8 docs/planning edits)
**Analogs found:** 8 / 9 (all analogs git-tracked, verified via `git ls-files`)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/release-identity.test.mjs` (NEW) | test | read-only fs (manifests + repo file) | `test/dependencies.test.mjs` | exact (same role+flow: JSON manifest guard) |
| `CHANGELOG.md` (edit) | docs record | append-above | `CHANGELOG.md:8-24` (existing entries) | exact |
| `package.json` + `package-lock.json` (bump) | config | mechanical (npm version) | none needed — D-121-5 locks the command | n/a |
| `milestones/v3.13-ROADMAP.md` (annotation) | docs record | annotate-not-rewrite | `.planning/ROADMAP.md:186` (v3.12 correction) | exact |
| `PROJECT.md` (3 dead entries) | docs record | remove + disposition line | `.planning/WINDOWS.md:206` (F1 closure row) | role-match |
| `test/backup-routes.test.mjs` (header edit) | test comment | annotate-not-rewrite | `test/backup-scheduler.test.mjs:198-201` | exact |
| `test/governance.test.mjs` (header edit) | test comment | annotate-not-rewrite | same | exact |
| `test/locale-registry-fixture.test.mjs` (header edit) | test comment | annotate-not-rewrite | same | exact |
| archive `git mv` / `git rm -r` / lock delete | file ops | — | none in codebase (RESEARCH.md §4 commands are the pattern) | no analog |

## Pattern Assignments

### `test/release-identity.test.mjs` (test, read-only fs)

**Primary analog:** `test/dependencies.test.mjs` — this suite's canonical "guard a manifest invariant" test: JSON import attribute + REPO_ROOT derivation + named-test with decision-IDs + message-bearing asserts.

**File header style** (`test/dependencies.test.mjs:1-34`): big `/* ===== ... ===== */` block explaining WHAT is pinned and WHY, with phase/decision IDs. The new test needs the same shape:

```js
/* =====================================================================
   test: release identity — package.json, package-lock.json (root +
   packages[""]) and the CHANGELOG first heading must all name the same
   version (Phase 121, REL-01..03, D-121-4/D-121-5)...
   ===================================================================== */
```

**Imports + ROOT idiom** (`test/dependencies.test.mjs:35-43`):

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import pkg from '../package.json' with { type: 'json' };

const REPO_ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
```

Note: the suite uses **three** ROOT idioms (verified by grep across `test/`):
1. `const ROOT = path.resolve(import.meta.dirname, '..')` — modern majority (`test/next-carry.test.mjs:23`, `test/helpers/server.mjs:11` uses `path.resolve(import.meta.dirname, '..', '..')`)
2. `const REPO_ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..')` — the defensive `fileURLToPath` idiom (`test/dependencies.test.mjs:43`, `test/i18n-scan.test.mjs:22`, `test/email-outbox.test.mjs:315`)
3. `const ROOT = path.join(import.meta.dirname, '..')` — join variant (`test/manifest-contract.test.mjs:28`, `test/icon-contract.test.mjs:28`)

**Recommendation for the new test:** use idiom 2 (`fileURLToPath`) — it is the one `test/dependencies.test.mjs` (the closest analog) uses, and `test/sw-contract.test.mjs:43` shows the suite once had a defensive-derivation audit (74-IN-02) about bare `import.meta.dirname`; the fileURLToPath form is the safest against that precedent.

**readFileSync + JSON.parse alternative** (`test/catalogue.test.mjs:419`):

```js
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
```

Use this for `package-lock.json` and read the CHANGELOG as text:

```js
const lock = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package-lock.json'), 'utf8'));
const changelog = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
const firstHeading = changelog.match(/^## \[([^\]]+)\]/m)?.[1];
```

**Assertion style** (`test/dependencies.test.mjs:56-65`): `assert.equal(x, '0.27.0', '<why it matters, with phase/decision IDs>')` — every assert carries a failure message naming the decision it enforces. The release-identity test's four asserts (RESEARCH.md §3) must follow: name REL-01/REL-02/D-121-5 in the messages, and the lockfield messages must say which field split.

**Disprovability (SC 2):** the test must fail on the pre-fix tree — the lock `packages[""].version` is `3.6.0` today while root is `3.12.0` (Pitfall 3) — so asserting all four surfaces equal is genuinely load-bearing. Record one mutation → red run → revert in VERIFICATION.

### CHANGELOG entry (edit `CHANGELOG.md`)

**Analog:** `CHANGELOG.md:8-20` — insert immediately above `## [3.12.0]`. Exact byte-style rules (RESEARCH.md §2):

```markdown
## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design

2 phases (119–120). Highlights:

- **Bold lead-in**: prose wrapped ~90 chars.
```

- spaced em-dashes (`—`) in the heading; en-dash (`–`) in the phase range
- `2 phases (119–120). Highlights:` line — matches `3.11.0`'s two-phase entry at `CHANGELOG.md:22-24`
- Content source: `.planning/MILESTONES.md:3-15` + `.planning/PROJECT.md` §Milestone v3.13

### v3.13-ROADMAP annotation (annotate-not-rewrite)

**Analog:** `.planning/ROADMAP.md:186` — the v3.12 constraints correction, verbatim shape:

```markdown
*(Corrected 2026-11-29 at milestone close: this line was written as "data-a 635 / data-v 94" and "2836". The measured pins at both phase commits are 634 / 95 / 64, and the suite count after Phase 120's two key retirements is 2829. Annotated rather than silently rewritten — the delta is explained in the Phase 120 verification report.)*
```

Copy this shape: italic `*(...)*` paragraph, dated, states the wrong value, the true value, and closes with "Annotated rather than silently rewritten". Place near the top of `milestones/v3.13-ROADMAP.md` (the file already carries the identical precedent at :21-24 — read it before editing). Content: milestone shipped tagged `v3.13` while `package.json` read `3.12.0`; CHANGELOG entry created retroactively in Phase 121; commit `4385939…`; tag not re-pointed.

### PROJECT.md purge dispositions

**Analog:** `.planning/WINDOWS.md:206` — the F1 park closure row, the repo's one-line disposition shape:

```markdown
| deviation | 118 | test/backup-scheduler.test.mjs | 197 | F1-sweep park: D-06 rows=0 transient is a sweep-side swallowed runExport throw (server.js:4147), pre-existing (5/20 A/B on original code); parked into EPIPE-class record — **CLOSED 2026-11-29 by 119-01 (SF-01/SF-02/SF-03):** ... Park record closed, not rewritten. |
```

Key style elements: dates the closure, cites the mechanism + evidence (`server.js:4147`, A/B counts), closes with "closed, not rewritten". The three PROJECT.md disposition lines should be one-liners in this spirit: what the stale entry referred to, why it is dead (grep-verified dangling / superseded by Phase 120 `.pk` rows / closed v3.2), dated 2026-11-29. Per RESEARCH.md §9: remove the forward-looking backlog line, leave the disposition in place, do not rewrite shipped-record prose.

### Park KNOWN FLAKE header edits (3 files)

**Analog for the annotation-in-place precedent:** `test/backup-scheduler.test.mjs:198-201` — a widened assertion annotated without rewriting the record:

```js
/* v3.13 Phase 119 (SF-01/SF-03): the throw path now records an honest
   `failed` row (server.js sweep catch, UPDATE-then-INSERT). Both outcomes
   satisfy D-06 never-silent, so accept either — pinning only
   skipped_overlap would just relocate the ~9% race one assertion down. */
```

**The three headers to edit** (read before editing — comment-only changes, no test logic):

- `test/backup-routes.test.mjs:25-48` — the family master record; cites `~:508` (stale). Correct to `:534` (the restore re-upload test, header block at 529-533) + one-line verdict.
- `test/governance.test.mjs:1-11` — cites `~line 242` + test name at :253. Correct: `:242` falls inside the test starting `:197`; the quoted name belongs to :253 — state both facts in the verdict.
- `test/locale-registry-fixture.test.mjs:1-13` — cites backup-routes `~:508` (now corrected); scan-gate test is at `:161`. Fix cross-reference + verdict.

**Verdict line shape (PARK-03):** `chemin déterministe: oui/non + file:line ou absence documentée + disposition (fix en 121.1 / fermeture documentée en 125)`. Candidate conclusions per RESEARCH.md §7 are all *absence documentée → fermeture documentée en 125*, written so WINDOWS.md:206-style closure rows can be lifted verbatim in Phase 125.

## Shared Patterns

### annotate-not-rewrite (D-119-6)
**Sources:** `.planning/ROADMAP.md:186`, `.planning/WINDOWS.md:206`, `test/backup-scheduler.test.mjs:198-201`
**Apply to:** v3.13-ROADMAP annotation, PROJECT.md dispositions, all three KNOWN FLAKE header edits. Historical records are annotated with dated italic/inline corrections; never silently rewritten.

### ROOT derivation idiom
**Source:** `test/dependencies.test.mjs:43` (`fileURLToPath` form, recommended)
**Apply to:** `test/release-identity.test.mjs`

### Test-file header documentation style
**Source:** `test/dependencies.test.mjs:1-34` (new file); `test/backup-routes.test.mjs:25-48` (KNOWN FLAKE record style)
**Apply to:** the new test file's opening `/* ===== */` block; the three park header verdict lines

### Commit discipline
**Source:** CONTEXT.md D-121-1/D-121-4 + `gsd_run query commit "docs(121): …" --files …`
**Apply to:** all commits — by operation (mv batch / deletion / lock), REL in 3 commits (state, test, annotation). Never run `phases clear --confirm` mid-phase (RESEARCH.md §5); never re-point v3.13 (`git rev-parse v3.13` must stay `3f58550c…`).

## No Analog Found

| File/Operation | Role | Data Flow | Reason |
|----------------|------|-----------|--------|
| 13 × `git mv` batch + `git rm -r` 101–105 | file ops | — | pure git/planning operations; use RESEARCH.md §4 command block verbatim (mkdir v3.10/11/12-phases first) |
| `npm version 3.13.0 --no-git-tag-version` | config bump | — | locked command (D-121-5); no repo precedent needed |
| `milestone.lock` conditional delete | bookkeeping | — | conditional logic lives in RESEARCH.md §6 (read lock; delete only if it still names phase 100) |

## Metadata

**Analog search scope:** `test/*.mjs`, `.planning/` (ROADMAP, WINDOWS, CHANGELOG)
**Files scanned:** ~12 (grep of ROOT idioms across 39 sites in `test/`)
**Tracked-source gate:** all named analogs verified `git ls-files` — tracked ✓ (no `.gsd/` mirrors involved)
**Pattern extraction date:** 2026-11-29
