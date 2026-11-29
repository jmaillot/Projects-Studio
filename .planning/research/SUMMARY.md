# Project Research Summary

**Project:** Projects Studio v3.14 — Backlog Debt Clearance
**Domain:** Housekeeping / debt-closure on a shipped zero-dependency multi-tenant PM app (no new capability)
**Researched:** 2026-11-29
**Confidence:** HIGH — every load-bearing claim was executed against a throwaway copy of `HEAD`, not inferred

---

## Executive Summary

This milestone ships **no user-visible behaviour**. Its three workstreams are release/archive
bookkeeping, a repo-wide Prettier reformat, and the closure of three parked flaky tests. The
research's central finding is that **the two workstreams described as "mechanical" are the
dangerous ones**, and the one described as "the real work" is not.

**What is actually broken today.** CI is red on `main`, before any of this: `.github/workflows/ci.yml`
runs `lint` → `format:check` → `build` → `test`, and `format:check` fails on **260 files**, so the
pipeline stops at step 22 and never reaches build or test. Separately, `git tag v3.13` points at a
commit whose `package.json` says **`3.12.0`** with no `3.13.0` CHANGELOG entry — two different
release tags both claim version 3.12.0, and nothing in the repo tests release identity.

**The reformat is not behaviour-neutral for this codebase's gates.** Measured on a clean copy of
`HEAD`: `prettier --write .` then `npm test` → **2829 tests, 2779 pass, 19 fail** (baseline: 0).
All 19 are *text assertions that lost their match*, not logic assertions that changed their answer.
Five mechanisms, each needing a different repair: the i18n scanner's positional rule (4), verbatim
`arrowParens` pins (4), markdown table padding (1), single-line call-shape regexes (1), and
line-oriented `split('\n')` source parsing (9).

**And `npm run build` dies.** The scanner false positive fires inside `prebuild → i18n:scan`, so
`npm run build` fails, which would also kill the e2e CI job.

**Key recommendations.** Exclude four paths from the reformat rather than format them
(`public/sw.js`, `src/lib/timezones.js`, `docs/`, `README.md`) — each for a measured, different
reason. Repair the 19 assertions by re-anchoring their *matching strategy*, never their expected
value. Fix `scripts/i18n-scan.mjs` rather than editing `src/` or polluting the allow-list. Add the
missing `release-identity` test so the version debt cannot recur. And close the parks on a
**classification** (is there a deterministic code path?) rather than on isolated green runs, which
are the *expected null result* for a contention flake.

---

## 1. Stack — nothing is installed, the question is flags and order

Full detail: `STACK.md`.

| Surface | Version | Role |
|---|---|---|
| Node.js | 24.21.0 (`.nvmrc` = 24) | `node --test`, the server, the scripts |
| Prettier | 3.10.1 (installed = registry latest) | the reformat; **do not bump** — a different version produces a different diff than CI's |
| ESLint | 10.15.0 (10.16.0 exists) | the regression detector; **do not bump** — new rules would confound the reformat |
| git | 2.53.0 | `git mv` preserves rename detection (`R100`) |

**Zero new npm dependencies** — the project's hard rule, and the research confirms nothing is
needed: `eslint-config-prettier` has nothing to turn off (64 rules, zero stylistic conflicts,
verified via `--print-config`), and every alternative to the existing tooling is a downgrade.

Config is **frozen**: `printWidth 160 · singleQuote · trailingComma all · arrowParens avoid`.
`printWidth: 160` is the root of the breakage — it collapses multi-line constructs into single
long lines, which is exactly the transform the source-scraping regexes cannot survive.

`node --test` flags: keep `--test-concurrency=2` (default would be 5 on this 6-core box). Do not
add `--test-force-exit` (masks hangs), `--test-shard` (perturbs the contention being measured),
`--test-timeout` (converts a flake into a different failure), or retries (hides the failure).

---

## 2. The reformat blast radius — measured, not estimated

Full detail: `V3.14-ORCHESTRATOR-VERIFICATION.md` (the orchestrator re-ran everything) and `PITFALLS.md`.

**Census:** `prettier --check .` → 260 files. `test/` 167 · `src/` 43 · `e2e/` 20 · rest 30. Sum = 260 ✓.

**Suite after reformat:** 2829 tests / 2779 pass / **19 fail**. Baseline 0.

| # | Mechanism | Count | Repair class |
|---|---|---|---|
| (a) | i18n scanner positional rule — parens stripped from a lookup-table expression | 4 | **Fix the scanner** |
| (b) | `arrowParens: avoid` breaks verbatim call-site pins | 4 | Re-anchor / exclude `sw.js` |
| (c) | Markdown table padding destroys an exact header string | 1 | Exclude `docs/` |
| (d) | Argument reflow breaks a single-line call-shape regex | 1 | Re-anchor |
| (e) | `split('\n').find(…)` assumes one physical line (46 sites / 23 files exist) | 9 | Re-anchor |

**The `src/` zone alone also breaks the build:** `i18n:scan` reports 2 unlisted literals at
`src/pages/inbox.js:65` (`ruleDisplayName`, `dueReminder` / `pastDue`). Cause: Prettier removes the
redundant parens from `({ due_reminder: … })[first.type]`, the object literal then begins a
statement, and the scanner's `isDisplayTableObject()` rule reads two camelCase machine ids as
display names. Because the scan is `prebuild`, **`npm run build` fails**.

**The verbs pin silently decrements.** `/call\('(\w+)'/g` is a *count*; `printWidth: 160` moves one
`call('GET', …)` onto a new line and the pin goes `86 → 85` with no warning. Reconcile the delta to
a named `file:line` before touching the pin.

**Pins that do NOT move:** `data-a 634 / data-v 95 / data-r 64` are token counts over `src/**/*.js`
— a pure reformat cannot change them. If they move, a real edit slipped into the commit.

---

## 3. The carve-outs — four decisions, four different reasons

| Path | Reason to exclude | Evidence |
|---|---|---|
| `public/sw.js` | sha256 byte-identity pin (`3536255a…` → `a9c7beab…`) + 2 verbatim handler-line pins; the test's own message says *"STOP and justify; do NOT update the pin to make this pass"*; standing v2.7 ruling: zero edits | 3 assertions |
| `src/lib/timezones.js` | **generated** by `scripts/gen-timezones.mjs` with `JSON.stringify` (double quotes) against `singleQuote: true` — formatting the artifact guarantees permanent generator drift | 838 changed lines |
| `docs/` | fenced operator snippets are copy-paste contracts: §19's `docker-compose.yml` fragment is dedented from 4 spaces to column 0, so the documented snippet becomes **invalid YAML**. A test also asserts an exact table header | content regression, untested |
| `README.md` | same class as `docs/`, 41 lines of churn, no gate benefit | — |

Each addition carries a justification comment in `.prettierignore`, which already documents its
`.planning` / `.gsd` entries in the same style.

---

## 4. Archive — 18 directories, 5 of them already archived, and one command that cannot work

Full detail: `ARCHITECTURE.md` §Anti-Pattern 1 and `FEATURES.md` §Workstream 1.

- `.planning/phases/` holds **18** dirs (101–118), not 13. Six destination folders
  (`v3.7-phases` … `v3.12-phases`) **have never existed**.
- **101–105 are byte-identical duplicates** of `milestones/v3.6-phases/` (`diff -rq` silent on all
  five). v3.6 archived by *copy* where v3.5 archived by *move*. Following the v3.6 precedent
  reproduces the bug.
- **`phases clear` cannot do this archive.** Measured in a scratch repo: it moves *every*
  non-sentinel dir into *one* `<archive-version>-phases/` folder. With six milestones stacked, one
  invocation mislabels five milestones' history and stacks duplicates under the wrong label. The
  correct tool is **six `git mv` batches**, then one `phases clear --confirm` that reports
  `{"cleared": 0}` as the *proof* the directory is empty.

Target layout: `106,107,108 → v3.7-phases` · `109,110 → v3.8` · `111,112,113 → v3.9` ·
`114,115 → v3.10` · `116,117 → v3.11` · `118 → v3.12`.

---

## 5. Release identity — the debt nobody listed

`git tag v3.13` → `package.json` `3.12.0`, `package-lock.json` `3.12.0`, CHANGELOG top entry
`[3.12.0]`. There is **no `3.13.0` anywhere**. No test, no CI step, and no runtime surface checks
this (`/api/health` returns `{ ok, uptime }`; the Dockerfile stamps no version).

**The bump target is `3.13.0`, not `3.14.0`** — the debt is a missing release record, not a forward
version. `npm version 3.13.0 --no-git-tag-version` writes both JSON files correctly; hand-editing
`package.json` alone leaves a split-brain lockfile. Zero consumers to update: no version string
exists in `server.js`, `src/` or `index.html`.

**Retroactive tag repair:** prefer a forward-fix commit + annotation (Option A) over `git tag -f`.
Re-pointing is defensible only for a single-maintainer self-hosted repo and only if recorded.

**The durable fix is a gate**, not vigilance: `test/release-identity.test.mjs` asserting
`package.json.version === package-lock.json.version ===` the CHANGELOG's first heading.

---

## 6. The parks — isolated green is the null result, not evidence

Full detail: `PITFALLS.md` §Pitfall 8.

The milestone's original protocol ("×20 isolated; green closes the park") is **scientifically
invalid for this family**, and the files say so themselves:

> *"It never reproduces isolated — 110 verification: 16/16 x2 isolated green."* — `backup-routes.test.mjs` header

That file is *still* a documented flake. The corpus already contains **32 isolated-green runs** of
flakes that still fail in the suite. Reproduced live during research: full suite → 1 failure; same
file isolated ×3 → **45/45 green**, same hour, same tree.

**Structural reason:** `--test-concurrency=2` runs two files in flight. An isolated run is
`--test-concurrency=1` by construction — it *deletes* the second party to the race instead of
observing it. You cannot measure a two-process race from a one-process run.

**The approach chosen:** classify before measuring. For each park ask *"is there a code path that
makes the failure deterministic?"* — Phase 119's template, where the real proof was a **swallowed
throw** found by reading `server.js`, and the 20 runs merely corroborated. If such a path exists,
the fix is a code change. If not, the flake is contention by elimination and closes honestly as
**"documented, cause identified, unfixed"** — the posture this project has already shipped three
milestones on.

**All three recorded coordinates are stale:**
- `backup-routes.test.mjs:48` is a line inside the `KNOWN FLAKE` header comment; the real target is
  the test at **534**, and the header still cites `~:508`.
- `governance.test.mjs:242` is the `member_released` assertion inside the test at **197**; the
  record calls it "the operator-workspaces-members test", a name that **does not exist** in the file.
- `locale-registry-fixture` has no line at all; the scan-gate test is at **161**.

Parks should be **keyed on test name**, with line numbers demoted to a hint.

---

## 7. Unresolved conflict between researchers — parks before or after the reformat?

Two researchers disagree; the orchestrator records both rather than silently picking one.

- **FEATURES.md and PITFALLS.md: parks LAST.** The `test/` zone rewrites all three park files
  (`governance.test.mjs` 514 → 577 lines). Evidence taken before is invalidated by the next commit.
- **ARCHITECTURE.md: parks FIRST.** Evidence should describe *pristine* code, and the reformat will
  move the anchors regardless, so record them early and annotate the drift (D-119-6).

**Resolution adopted:** split the work, which dissolves the conflict.
1. **Classification happens early** (with bookkeeping), because it is read-only, cheap, and decides
   whether a *code fix* is needed — and a code fix must never be entangled with a reformat commit.
2. **If a deterministic path is found** → its own phase, *before* the reformat, as a real source change.
3. **If not** → the parks close as "documented, cause identified, unfixed", with any Tier-1
   full-suite evidence (`×3` consecutive green at `--test-concurrency=2`, the config that fails)
   taken **after** the reformat, so it describes the shipped tree.

Tier-2 (isolated green, any multiple) never closes a park. Tier-3 (isolated green at
`--test-concurrency=1`, or `--test-isolation=none`) is actively misleading.

---

## 8. Implications for the roadmap

**Order is load-bearing: bookkeeping → reformat → park evidence.**

1. **Bookkeeping first.** No code churn. Fixes release identity and the archive split *before* the
   260-file diff, so the reformat is attributable to v3.14. Also performs the park classification.
2. **Reformat second, in zones, `test/` last.** Each zone commit carries its reformat *and* its
   repairs — a zone is done when `i18n:scan` + `lint` + `npm test` + pins are green. Four green
   commits, never one red one.
3. **Park evidence last**, on the settled tree.

**Zone order (by blast radius, breaking zones first):** `src/` (43) → `e2e/` (20) → `server.js`
alone (1) → rest remainder (24) → `test/` (167, last, because the repairs from every earlier zone
live there — formatting tests first means formatting them twice).

**Gate triple per zone, in this order:** `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test`
→ `git status --short` (empty, proving the suite restored its probes). `prettier --check` is **not**
a valid gate during the milestone — it is the thing being changed.

**Verification cost:** ~7 min per full suite run × 4 zones ≈ 30 min. Non-negotiable: a single
combined 260-file commit makes a red suite undiagnosable.

**Anti-patterns to refuse explicitly:** one `prettier --write .` commit · one `phases clear` for six
milestones · updating `SW_HASH_PIN` to pass · adding the scanner's violations to the allow-list ·
a "green baseline" commit followed by a "red reformat" commit · `phases clear --force` ·
`--test-concurrency=1` or `--test-isolation=none` "to stabilise CI" (R-20's +60% tax).

---

## 9. Confidence

| Area | Level | Basis |
|---|---|---|
| Reformat blast radius | **HIGH** | Full suite run before/after on a clean copy of `HEAD`; 19 failures enumerated by name |
| Carve-outs | **HIGH** | Each exclusion measured (sha256 flip, 838 generator lines, YAML dedent) |
| Archive mechanics | **HIGH** | `phases clear` behaviour reproduced in a scratch repo; 101–105 byte-identity via `diff -rq` |
| Release identity | **HIGH** | Both JSON version fields and the CHANGELOG head read directly; tag inspected |
| Park outcomes | **MEDIUM** | Coordinates verified stale; whether any park reproduces is unknowable without the classification |
| Park ordering | **CONFLICT** | Two researchers disagree; resolution recorded in §7 |

---

## Sources

- `.planning/research/STACK.md` · `FEATURES.md` · `ARCHITECTURE.md` · `PITFALLS.md` — the four
  dimension studies for v3.14
- `.planning/research/V3.14-ORCHESTRATOR-VERIFICATION.md` — the orchestrator's independent
  full-suite reproduction (authoritative where numbers differ)
- `.planning/research/archive-v3.6/` — the previous milestone's generic-named research files,
  preserved after this milestone's researchers took over the fixed template filenames
  (recoverable from `f6c39e86`)
- Repository ground truth measured 2026-11-29 at `b4774cb1`: `package.json`, `package-lock.json`,
  `CHANGELOG.md`, `.prettierrc.json`, `.prettierignore`, `.github/workflows/ci.yml`,
  `scripts/i18n-scan.mjs`, `test/sw-contract.test.mjs`, `test/backup-routes.test.mjs`,
  `test/governance.test.mjs`, `test/locale-registry-fixture.test.mjs`, `.planning/phases/`,
  `.planning/milestones/`

---

*Research synthesized: 2026-11-29 for v3.14 Backlog Debt Clearance*
