# Phase 195: CI Supply-Chain Pinning - Research

**Researched:** 2026-12-19
**Domain:** GitHub Actions workflow supply-chain pinning (`.github/workflows/*.yml`), repository invariant guard test (`node:test`), and additive closure record for the v3.30 semgrep accepted-risk triage
**Confidence:** HIGH for every in-repo fact and every resolved commit SHA (files opened verbatim with `Read` this session; SHAs cross-checked via `git ls-remote` and the GitHub REST API on 2026-12-19). Open design choices are isolated in the Assumptions Log and Open Questions.

> No `CONTEXT.md` exists for Phase 195. The upstream constraints are `.planning/REQUIREMENTS.md` (CI-01, CI-02), `.planning/ROADMAP.md` (Phase 195 success criteria), and `.planning/STATE.md` (milestone Key Constraints). `<user_constraints>` is therefore not present; `<phase_requirements>` is included below.

## Summary

Phase 195 pins all 26 GitHub Actions `uses:` references across the three workflow files to full 40-hex commit SHAs with a trailing human-readable version comment, adds a red-first repository guard test that rejects any future mutable `uses: owner/action@vN` reference, and records the 26 accepted-risk semgrep rows as closed via an **additive** annotation (the archived v3.30 triage is never rewritten).

Current state verified this session:

- Exactly **26** `uses:` lines exist in `.github/workflows/`: 19 in `ci.yml`, 3 in `d89-proof.yml`, 4 in `pages.yml` — an exact 1:1 match with semgrep triage rows 1–26 `[VERIFIED: .github/workflows/ci.yml:28-245 + .github/workflows/d89-proof.yml:45-66 + .github/workflows/pages.yml:25-46; .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md:40-65]`. No local (`./`), `docker://`, composite-action, or reusable-workflow `uses:` references exist.
- All 26 references resolve to **10 distinct `action@major` refs** over 8 actions. Every tag was resolved to a **lightweight commit ref** (`object.type: "commit"` via GitHub API; no `^{}` peeled lines in `git ls-remote`) — the direct tag SHA **is** the commit SHA.
- The repo has **zero YAML-parser dependencies** and a hard "zero new deps" constraint `[VERIFIED: .planning/STATE.md:85]` — quote: `Zero new deps; pins discipline as usual`. The guard must therefore be a `node:test` line/regex scanner over the workflow files (the established `test/*.test.mjs` convention), not a YAML library.
- `npm test` at HEAD has **one known pre-existing failure** in `test/release-identity.test.mjs` (three CHANGELOG links pointing at the pre-archive `.planning/v3.30-MILESTONE-AUDIT.md` path), documented as out-of-scope in `.planning/STATE.md:122` and `.planning/phases/191-postgresql-transaction-semantics/deferred-items.md:4`. This is a real conflict with success-criterion 4's literal "`npm test` … exit 0" — surfaced in Open Questions; do **not** silently fix out-of-scope links.
- `npm run lint` and `npm run format:check` both exit 0 at HEAD today, and a scratch pinned copy of `ci.yml` (pinned SHAs + `# vX.Y.Z` comments) passes `prettier --config .prettierrc.json --check` — the pin format is Prettier-stable.

**Primary recommendation:** Pin each workflow `uses:` line in place by replacing `@vN` with `@<40-hex commit SHA> # <resolved vX.Y.Z tag>` (same line, same indentation, so the semgrep triage line numbers stay valid), add `test/ci-action-pinning.test.mjs` written **before** the pin edit (demonstrated red → green), and create an additive closure companion `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` mapping semgrep rows 1–26 to pinned `file:line` evidence — **never edit** the archived triage.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CI-01 | Every `actions/*` and `docker/*` reference in `.github/workflows/*.yml` (`checkout`, `setup-node`, `upload-artifact`, `upload-pages-artifact`, `deploy-pages`, `docker/login-action`, `metadata-action`, `build-push-action`) pinned to a full 40-hex commit SHA with human-readable version in a trailing comment — no mutable major tag remains. `[VERIFIED: .planning/REQUIREMENTS.md:33]` | The exact 10 `action@major` → commit-SHA → semver-tag map, with per-line occurrence list and resolution commands/date, is in **Standard Stack → Pinned SHA Map** and **Code Examples**. All 26 `uses:` lines are enumerated with file:line citations. |
| CI-02 | A repository check/test guards the SHA-pinning invariant (no mutable `uses: owner/action@vN` in `.github/workflows/`) and the semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows as closed. `[VERIFIED: .planning/REQUIREMENTS.md:34]` | Guard design (line scanner, pinned-format regex, allowed-SHA map, local/docker exemptions, block-scalar skip, tag-trigger assertion) in **Architecture Patterns** and **Code Examples**; red-first strategy in **Common Pitfalls** / **Validation Architecture**; annotation-not-rewrite design in **Architecture Patterns → Pattern 3** with the 26-row evidence map. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Action reference pinning (CI-01) | Repository configuration — `.github/workflows/{ci,d89-proof,pages}.yml` | — | `uses:` references are static workflow inputs; the pin lives in the workflow YAML, not in runtime code. |
| Invariant enforcement (CI-02 part 1) | Test suite — `test/ci-action-pinning.test.mjs` (`node:test`) | CI `build` job (runs `npm test`) | The repo's established guard-test tier reads parked repo files from disk and fails the suite on drift (analogues: `test/proxy-docs-pin.test.mjs`, `test/eslint-config.test.mjs`). |
| Accepted-risk closure record (CI-02 part 2) | Planning evidence — `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` (new, additive) | Phase verification (`195-VERIFICATION.md` generated downstream) | Must be additive: the archived v3.30 triage is immutable history (`annotate-not-rewrite`). `[VERIFIED: .planning/STATE.md:181]` |
| Workflow YAML validity + formatting | Existing Prettier gate (`npm run format:check`, CI `build` job) | ESLint does not lint YAML | Prettier parses YAML; `prettier --check` is the available zero-new-dep validity gate (no `actionlint`/`yamllint` installed). |
| Tag-triggered publish gate unchanged | `.github/workflows/ci.yml` `on.push.tags: ['v*']` + `docker-publish` job `if:` | Guard-test assertion | SC4 requires the `v*` tag trigger unchanged `[VERIFIED: .planning/ROADMAP.md:131]`; a regression here silently breaks image publishing. |
| SHA provenance resolution | One-time authoring step (`git ls-remote` + GitHub REST API) | — | Not a runtime component; record command/date in the closure doc/summary. |
| Semgrep re-scan | Out of scope | — | No requirement asks for a new scan; AGENTS.md treats semgrep as a one-shot manual audit, not a CI gate. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js built-in `node:test` | Node `v24.21.0` (engines `>=24`) | Guard test framework | Repo standard: `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"` `[VERIFIED: package.json:21,28-30]`. Zero deps. |
| Node.js built-in `node:assert/strict` + `node:fs` | Node `v24.21.0` | Assertions, workflow file reads | Same import set as existing file-pin guard tests `[VERIFIED: test/proxy-docs-pin.test.mjs:21-25]` — quote: `import assert from 'node:assert/strict';` / `import { readFileSync } from 'node:fs';` / `import { test } from 'node:test';`. |
| Prettier | `^3.10.1` (devDependency) | YAML parse/format validity gate for workflows | Already gates CI; `prettier --check` passes on all three workflows at HEAD `[VERIFIED: package.json:38; .prettierrc.json:1-6]`. |
| ESLint | `^10.15.0` (devDependency) | Lint gate for new `.mjs` test | Existing `npm run lint` = `eslint .`; new test file is `**/*.js`/mjs-covered `[VERIFIED: package.json:20,35]`. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `git ls-remote` | git CLI (available) | Resolve tag → commit SHA | Authoring-time SHA resolution (used this session; cross-checked with GitHub API). |
| GitHub REST API `/repos/<owner>/<repo>/git/ref/tags/<tag>` | HTTPS | Cross-check tag object type + SHA | Confirms lightweight (`object.type: "commit"`) vs annotated tag before pinning. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Line/regex scanner over `.github/workflows/*.yml` | `yaml` npm package | Adds a new package, violates the milestone's zero-new-deps constraint `[VERIFIED: .planning/STATE.md:85]`; unnecessary for 26 simple `uses:` lines. |
| Line/regex scanner | `actionlint` binary | Not installed on PATH; an external binary is itself supply-chain surface and would need version pinning — out of scope. |
| Existing Prettier gate | `yamllint` / `python3 -c "import yaml"` | Not installed / not guaranteed; Prettier is already a declared devDependency and parses YAML. |

**Installation:** None. This phase installs **zero** packages (`npm install` not required). All work uses built-ins and existing devDependencies.

## Package Legitimacy Audit

Not applicable — Phase 195 installs no external packages. The only dependencies exercised (`node:test`, `node:assert/strict`, `node:fs`) are Node built-ins, and `prettier`/`eslint` are already declared in `package.json` `[VERIFIED: package.json:31-40]`.

## Pinned SHA Map

Resolution method (executed 2026-12-19, recorded for reproducibility):

```bash
git ls-remote "https://github.com/<owner>/<repo>" "refs/tags/<tag>" "refs/tags/<tag>^{}"
curl -fsSL "https://api.github.com/repos/<owner>/<repo>/git/ref/tags/<tag>"
```

Every tag returned `object.type: "commit"` (lightweight tag, commit SHA directly — no peeled `^{}` ref). Commit dates from `/repos/<owner>/<repo>/commits/<sha>` confirm the SHA provenance.

| Action ref (current) | Pinned 40-hex commit SHA | Resolved tag / comment | Occurrences (file:line) | Commit date (UTC) |
|----------------------|--------------------------|------------------------|-------------------------|-------------------|
| `actions/checkout@v7` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | `v7.0.1` | `ci.yml:28,43,68,88,143,186,221`; `d89-proof.yml:45` (8) | 2026-07-17T18:45:11Z |
| `actions/checkout@v4` | `11d5960a326750d5838078e36cf38b85af677262` | `v4.4.0` | `pages.yml:25` (1) | 2026-07-16T19:43:47Z |
| `actions/setup-node@v7` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | `v7.2.0` | `ci.yml:29,44,69,189,224`; `d89-proof.yml:48` (6) | 2026-12-02T02:44:01Z |
| `actions/setup-node@v4` | `49933ea5288caeca8642d1e84afbd3f7d6820020` | `v4.4.0` | `pages.yml:26` (1) | 2025-04-02T19:20:51Z |
| `actions/upload-artifact@v7` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | `v7.0.2` | `ci.yml:52,77,198,245`; `d89-proof.yml:66` (5) | 2026-10-07T10:00:52Z |
| `actions/upload-pages-artifact@v3` | `56afc609e74202658d3ffba0e8f6dda462b719fa` | `v3.0.1` | `pages.yml:34` (1) | 2024-02-07T06:58:38Z |
| `actions/deploy-pages@v4` | `d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e` | `v4.0.5` | `pages.yml:46` (1) | 2024-03-15T18:57:41Z |
| `docker/login-action@v3` | `c94ce9fb468520275223c153574b00df6fe4bcc9` | `v3.7.0` | `ci.yml:146` (1) | 2026-01-27T16:53:30Z |
| `docker/metadata-action@v5` | `c299e40c65443455700f0fdfc63efafe5b349051` | `v5.10.0` | `ci.yml:154` (1) | 2025-11-27T12:36:24Z |
| `docker/build-push-action@v6` | `10e90e3645eae34f1e60eeb005ba3a3d33f178e8` | `v6.19.2` | `ci.yml:164` (1) | 2026-02-12T08:49:36Z |

All SHAs `[VERIFIED: git ls-remote <repo> refs/tags/<tag> + GitHub API /repos/<repo>/git/ref/tags/<tag> (checked 2026-12-19)]` — tag SHAs are mutable by their owners in the future, but the recorded commit SHAs are immutable.

**Line-number preservation:** each replacement is on the **same line** — `- uses: actions/checkout@v7` → `- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`. No lines are added or removed, so semgrep triage rows 1–26 (`ci.yml:28,29,43,44,52,68,69,77,88,143,146,154,164,186,189,198,221,224,245`; `d89-proof.yml:45,48,66`; `pages.yml:25,26,34,46`) still point at the exact same lines `[VERIFIED: semgrep-triage.md:40-65]`.

## Architecture Patterns

### System Architecture Diagram

```
                      authoring-time (once, 2026-12-19)
  git ls-remote / GitHub API ──► resolved 10 action@major → 40-hex SHA + vX.Y.Z
                                              │
                                              ▼
  .github/workflows/ci.yml          ┌──────────────────────────────────────┐
  .github/workflows/d89-proof.yml ──►│  test/ci-action-pinning.test.mjs     │
  .github/workflows/pages.yml       │  (node:test line scanner)            │
    26 uses: lines                  │  1. enumerate *.yml under .github/    │
                                    │     workflows/                        │
  npm test / CI build job ──────────►│  2. parse each uses: value            │
                                    │  3. skip local ./ and docker://       │
                                    │  4. assert @<40 lowercase hex> + #vX.Y.Z│
                                    │  5. assert action@SHA ∈ EXPECTED map  │
                                    │  6. assert ci.yml v* trigger intact   │
                                    └───────────────┬──────────────────────┘
                                                    │ fail → non-zero npm test
                                                    │ pass → green guard
                                                    ▼
  archived v3.30 triage (READ-ONLY)     .planning/phases/195-.../195-SEMGREP-CLOSURE.md
  semgrep-triage.md rows 1–26  ────────► additive closure record: row → file:line →
                                         pinned action@SHA # version + guard test name
                                         (triage file never edited)
```

### Recommended Project Structure

```
.github/workflows/
├── ci.yml              # pin 19 uses: lines (in place, line count preserved)
├── d89-proof.yml       # pin 3 uses: lines
└── pages.yml           # pin 4 uses: lines (keep v4/v3 majors — no upgrade)
test/
└── ci-action-pinning.test.mjs   # NEW guard suite (auto-picked by test/*.test.mjs)
.planning/phases/195-ci-supply-chain-pinning/
├── 195-RESEARCH.md              # this file
└── 195-SEMGREP-CLOSURE.md       # NEW additive annotation — rows 1–26 closed
.planning/milestones/v3.30-phases/190-campaign-close/evidence/
└── semgrep-triage.md            # UNTOUCHED (archived history)
```

### Pattern 1: File-pinning guard test (`node:test`, fs-read, no YAML lib)

**What:** Read the real workflow files with `readFileSync`, scan every `uses:` line, collect violations, and assert the violation list is empty. Assert the exact expected `action@SHA` map so a wrong/attacker-chosen pin cannot pass.
**When to use:** Always for the CI-01/CI-02 invariant; this is the repo's established file-pin test shape.
**Example (skeleton — exact form is for the planner/executor):**

```js
// Source: repo convention — test/proxy-docs-pin.test.mjs:21-25 (imports + read helper)
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_DIR = join(ROOT, '.github', 'workflows');
const FILES = readdirSync(WORKFLOW_DIR)
  .filter(f => /\.ya?ml$/.test(f))
  .sort();

const PINNED_REF = /^[0-9a-f]{40}$/;
const VERSION_COMMENT = /^v\d+(?:\.\d+){0,2}$/;
```

### Pattern 2: SHA pin literal format + expected-SHA map

**What:** `uses: owner/action@<40-hex> # vX.Y.Z` with a single space before `#`; Prettier-stable under `.prettierrc.json` (verified with a scratch pinned copy of `ci.yml` this session). Allowed-SHA map covers the 10 resolved refs.
**When to use:** Every replacement and the expected-map assertion.
**Example:**

```yaml
# Source: resolved via git ls-remote + GitHub API on 2026-12-19 (see Pinned SHA Map)
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
- uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
- uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
```

```js
// Source: Pinned SHA Map in this RESEARCH.md
const EXPECTED_SHAS = new Map([
  ['actions/checkout', new Set(['3d3c42e5aac5ba805825da76410c181273ba90b1', '11d5960a326750d5838078e36cf38b85af677262'])],
  ['actions/setup-node', new Set(['8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce', '49933ea5288caeca8642d1e84afbd3f7d6820020'])],
  ['actions/upload-artifact', new Set(['cf430e030ddbb5b0abf93d22962f4752f3646cd9'])],
  ['actions/upload-pages-artifact', new Set(['56afc609e74202658d3ffba0e8f6dda462b719fa'])],
  ['actions/deploy-pages', new Set(['d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e'])],
  ['docker/login-action', new Set(['c94ce9fb468520275223c153574b00df6fe4bcc9'])],
  ['docker/metadata-action', new Set(['c299e40c65443455700f0fdfc63efafe5b349051'])],
  ['docker/build-push-action', new Set(['10e90e3645eae34f1e60eeb005ba3a3d33f178e8'])],
]);
```

### Pattern 3: Annotate-not-rewrite closure record

**What:** A new additive file `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` that (a) names the archived triage path + `scan_sha` (`91054854ac4d70637ad833cc83a4b37f29edd2d5`) and the 91-result verdict, (b) states the archived file was not modified, and (c) tabulates rows 1–26 with workflow:line, old mutable ref, pinned `action@SHA # vX.Y.Z`, and the guard test name. The archived triage file itself is **read-only**.
**When to use:** CI-02's "semgrep accepted-risk triage records the 26 … rows as closed" `[VERIFIED: .planning/REQUIREMENTS.md:34]`, under the annotate-not-rewrite decision `[VERIFIED: .planning/STATE.md:181]` — quote: `phase 195 records the 26 semgrep accepted-risk rows closed via additive annotation to the archived v3.30 triage (annotate-not-rewrite discipline)`.
**Precedent:** record-only closure note style in `.planning/milestones/v3.28-phases/177-evidence-re-seal-housekeeping/177-D89-01-CLOSURE.md`; additive addenda in `.planning/milestones/v3.30-MILESTONE-AUDIT.md` ("left intact as history", "not rewritten").
**Scope guard:** Do not write under `.planning/milestones/` — archived evidence is history, and the repo has a CR-03 archive write guard in qualification tooling; a phase-directory companion is outside that archive.

### Anti-Patterns to Avoid

- **Rewriting the archived v3.30 triage.** Violates `[VERIFIED: .planning/STATE.md:181]` and archive immutability; the triage is the historical scan record. Add a companion closure document instead.
- **Upgrading action majors while pinning.** `pages.yml` uses `checkout@v4` / `setup-node@v4` while `ci.yml` uses `@v7`; pin each to its **current** major's resolved commit (`v4.4.0`), do not upgrade to v7 — upgrades are behavior changes outside CI-01.
- **Using `@v7`-style comments alone as "pinning" or short SHAs.** Full 40-hex lowercase commit SHA is required, plus trailing version comment.
- **Annotated-tag object SHA.** For annotated tags `git ls-remote refs/tags/X` returns the tag object, not the commit; always use `refs/tags/X^{}` or `^{commit}`. Here all 10 tags are lightweight (verified), but the guard/resolution procedure should still be documented.
- **Line-shifting edits.** Reflowing a `uses:` step or adding a line breaks the exact line numbers cited by semgrep triage rows 1–26.
- **Matching `uses:` inside `run:` block scalars or comments.** Track YAML block-scalar indentation (`run: |` / `run: >`) so a literal `uses: ...` string in a shell heredoc can't be misparsed as an action reference (none exist today, but the scanner must be safe against future additions); ignore lines whose first non-space char is `#`.
- **Changing the `v*` trigger or `docker-publish` gate.** `tags: ['v*']` (`ci.yml:6`) and `if: startsWith(github.ref, 'refs/tags/v')` (`ci.yml:136`) must remain byte-identical; assert them in the guard.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Tag → commit SHA resolution | Manual copy/guess from memory or blog posts | `git ls-remote <repo> refs/tags/<tag> refs/tags/<tag>^{}` + GitHub API `/git/ref/tags/<tag>` (commands above) | Authoritative, detects annotated vs lightweight tags, records provenance. |
| YAML validity checking | A hand-rolled YAML parser in the test | Existing Prettier (`npx prettier --check .github/workflows/*.yml`), which parses YAML | Already installed and green; zero new deps. |
| Test runner | Jest/Vitest/Mocha | Built-in `node:test` as in every repo test | Zero deps; `npm test` glob picks up `test/*.test.mjs` automatically. |
| Semgrep re-run | Re-running a full scan to "confirm closure" | Pinned-SHA evidence table + guard test + closure companion | No requirement asks for a re-scan; AGENTS.md treats semgrep as a one-shot manual audit, not a CI gate. |
| Workflow rewrite | Regenerating the 3 workflow files from scratch | Minimal in-place `uses:` line replacement | Preserves triggers, permissions, comments, and line numbers. |

**Key insight:** This phase's complexity is in *precision and provenance* (exact SHAs, exact lines, exact immutable record), not in tooling; every helper needed already exists in the repo.

## Runtime State Inventory

Not applicable — Phase 195 is neither a rename, rebrand, refactor, nor migration phase. No stored data, live service config, OS-registered state, secrets/env vars, or build artifacts embed a renamed string. The only "state" is tracked text files (3 workflows, 1 new test, 1 new planning artifact), all verified tracked / not ignored this session.

## Common Pitfalls

### Pitfall 1: Pre-existing `release-identity` failure vs. success criterion "`npm test` exits 0"
**What goes wrong:** Running `npm test` at HEAD exits non-zero on one unrelated test (`test/release-identity.test.mjs` — three CHANGELOG links to the pre-archive `.planning/v3.30-MILESTONE-AUDIT.md` path), so a naïve "npm test exit 0" verification fails and can be misread as a Phase 195 regression.
**Why it happens:** Archive commit `b6cfeef4` moved the audit file; the links were never updated. Documented at `[VERIFIED: .planning/STATE.md:122]` — quote: `191-01 discovery (pre-existing, out of scope): test/release-identity.test.mjs CHANGELOG-link test fails because archive commit b6cfeef4 moved .planning/v3.30-MILESTONE-AUDIT.md to .planning/milestones/ without updating 3 CHANGELOG links; fix queued in phases/191-postgresql-transaction-semantics/deferred-items.md`, and `[VERIFIED: .planning/phases/191-postgresql-transaction-semantics/deferred-items.md:4]` — quote: `Pre-existing test failure (out of scope, not fixed): test/release-identity.test.mjs:77`.
**How to avoid:** Do not fix out-of-scope CHANGELOG links without user confirmation (AGENTS.md: no opportunistic fixes outside scope). Record the carve-out in the phase summary/verification exactly (the pre-existing failure is the sole failure; the new guard passes; `lint` and `format:check` exit 0). Escalate the criterion conflict in Open Questions.
**Warning signs:** A plan task claiming "`npm test` exits 0" with no carve-out note; or an unplanned edit to `CHANGELOG.md` appearing in a diff.

### Pitfall 2: Annotated-tag vs. commit SHA
**What goes wrong:** Pinning to the SHA that `git ls-remote refs/tags/vN` returns works for annotated tags only if you use the tag object SHA? No — it resolves wrong; `uses:` requires the **commit** SHA, and for annotated tags the unpeeled ref points at a tag object.
**Why it happens:** Git has two tag types. Here all 10 are lightweight (`object.type: "commit"`), so the direct SHA is correct — verified this session. A future re-pin must re-check.
**How to avoid:** Always run `git ls-remote <repo> refs/tags/<tag> refs/tags/<tag>^{}`; if a `^{}` line exists, use that commit SHA. Cross-check `object.type == "commit"` via GitHub API.
**Warning signs:** `uses: owner/action@<sha>` where `gh api repos/.../commits/<sha>` 404s or returns a tag object mismatch; workflow checkout failure "reference is not a commit".

### Pitfall 3: Line-number drift breaks semgrep closure evidence
**What goes wrong:** Pinning edits that wrap `uses:` lines, add trailing-comment lines, or reorder steps shift line numbers; the closure table then cites wrong lines, and lines 28/29/… no longer match semgrep triage rows 1–26.
**Why it happens:** The triage cites exact `file:line` (verified `[VERIFIED: semgrep-triage.md:40-65]`).
**How to avoid:** One-line in-place substitution only. After editing, re-verify that the workflow line at each cited number still contains the expected `action@SHA`. The closure table should be generated from the post-edit files.
**Warning signs:** `git diff --stat` showing more changed lines than expected, or any `uses:` line with a folded/continued YAML value.

### Pitfall 4: Guard scanner false positives/negatives
**What goes wrong:** A too-loose regex accepts `@main`, `@v7`, or 12-hex SHAs; a too-strict regex rejects valid local actions (`uses: ./path`), quoted refs, or `docker://` refs; a naive line grep matches `uses:` inside comments or `run: |` heredocs.
**Why it happens:** YAML `uses:` values can be quoted and can appear in comments/script bodies; the requirement names only `actions/*` / `docker/*` action refs.
**How to avoid:** Line scanner that (1) skips full-line comments; (2) tracks block-scalar indentation for `run: |` / `run: >`; (3) strips surrounding quotes; (4) skips `./` and `docker://` forms (documented as out-of-scope); (5) requires `@[0-9a-f]{40}` **and** a trailing `# vN(.N(.N))?` comment for every remaining `owner/repo@ref`; (6) asserts the SHA ∈ allowed-SHA map. Add explicit tests with a fixture string for a mutable `uses: actions/checkout@v7` to prove it is rejected.
**Warning signs:** Guard passes while `grep -R 'uses: .*@v[0-9]' .github/workflows` still matches; guard test doesn't fail against the pre-fix tree.

### Pitfall 5: Prettier reformat of touched workflow lines
**What goes wrong:** A manual edit changes quote style or spacing elsewhere (e.g., `tags: ['v*']` single quotes), causing `format:check` drift or unintended diffs.
**Why it happens:** Prettier config enforces `singleQuote: true`, `printWidth: 160` `[VERIFIED: .prettierrc.json:1-6]`. Scratch tests this session: pinned line `...@<40hex> # v7.0.1` with one space before `#` passes `prettier --config .prettierrc.json --check`.
**How to avoid:** Change only the `uses:` line values; run `npx prettier --check .github/workflows/*.yml` (or `npm run format:check`) immediately. Never run a repo-wide `prettier --write .` without inspecting the diff.
**Warning signs:** `format:check` fails on `ci.yml` lines unrelated to `uses:`.

### Pitfall 6: Premature release tagging / version bump
**What goes wrong:** AGENTS.md says code-bearing pushes to `main` require a release tag before the session ends `[VERIFIED: AGENTS.md:3-13]`; an executor may bump `package.json` version or create a `v3.30.x` tag during Phase 195.
**Why it happens:** Phase 195 edits files outside `.planning/` (workflows, test) → code-bearing; but ROADMAP places the "release sequence completed" in Phase 196 Campaign Close `[VERIFIED: .planning/ROADMAP.md:137]`, and the roadmap/state sequence reserves the release for the campaign close.
**How to avoid:** Plan Phase 195 without `package.json` version changes or tags; flag the release-tag timing explicitly to the orchestrator/user (Open Question 2) so the decision is deliberate rather than accidental.
**Warning signs:** A tag create/push command in a Phase 195 plan/summary; `package.json` version changed.

## Code Examples

### Guard test core (verified repo conventions)

```js
// Source: test/proxy-docs-pin.test.mjs:21-25 (imports + read helper pattern);
//         test/eslint-config.test.mjs (property-walk guard style)
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_DIR = join(ROOT, '.github', 'workflows');

function scanUses() {
  const hits = [];
  for (const file of readdirSync(WORKFLOW_DIR).filter(f => /\.ya?ml$/.test(f)).sort()) {
    const lines = readFileSync(join(WORKFLOW_DIR, file), 'utf8').split('\n');
    let blockIndent = -1; // indentation of a `run: |` / `run: >` block scalar header, if inside one
    lines.forEach((text, i) => {
      const lineNo = i + 1;
      const indent = text.match(/^\s*/)[0].length;
      if (/^\s*#/.test(text)) return;
      if (blockIndent >= 0) {
        if (text.trim() !== '' && indent <= blockIndent) blockIndent = -1;
        else return; // inside block scalar — not a YAML mapping
      }
      if (/\b(run|script):\s*[|>][-+]?\s*$/.test(text)) { blockIndent = indent; return; }
      const m = text.match(/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/);
      if (m) hits.push({ file, lineNo, raw: m[1] });
    });
  }
  return hits;
}

test('every workflow uses reference is pinned to a 40-hex commit SHA with a version comment', () => {
  const violations = [];
  for (const { file, lineNo, raw } of scanUses()) {
    const value = raw.replace(/^['"]|['"]$/g, '');
    const hash = value.indexOf('#');
    const ref = (hash >= 0 ? value.slice(0, hash) : value).trim();
    const comment = hash >= 0 ? value.slice(hash + 1).trim() : '';
    if (ref.startsWith('./') || ref.startsWith('docker://')) continue; // not action refs (none today)
    const at = ref.lastIndexOf('@');
    const action = at > 0 ? ref.slice(0, at) : ref;
    const sha = at > 0 ? ref.slice(at + 1) : '';
    if (!/^[0-9a-f]{40}$/.test(sha)) violations.push(`${file}:${lineNo}: ${action} must use a 40-hex commit SHA (found @${sha || '(none)'})`);
    else if (!/^v\d+(?:\.\d+){0,2}$/.test(comment)) violations.push(`${file}:${lineNo}: ${action}@${sha} missing trailing version comment (# vX.Y.Z)`);
  }
  assert.deepEqual(violations, [], `mutable or uncommented workflow uses references:\n${violations.join('\n')}`);
});
```

### Exact replacement lines (all 10 shapes)

```yaml
# ci.yml / d89-proof.yml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
- uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
- uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
# ci.yml (docker-publish job — indentation differs: 8 spaces, not a list bullet)
        uses: docker/login-action@c94ce9fb468520275223c153574b00df6fe4bcc9 # v3.7.0
        uses: docker/metadata-action@c299e40c65443455700f0fdfc63efafe5b349051 # v5.10.0
        uses: docker/build-push-action@10e90e3645eae34f1e60eeb005ba3a3d33f178e8 # v6.19.2
# pages.yml (keep v4/v3 majors)
- uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
- uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
- uses: actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3.0.1
        uses: actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4.0.5
```

### Tag-trigger invariant assertion (SC4)

```js
// Source: .github/workflows/ci.yml:6 and :136 (quote below)
test('ci.yml keeps the v* tag trigger and docker-publish tag gate', () => {
  const ci = readFileSync(join(WORKFLOW_DIR, 'ci.yml'), 'utf8');
  assert.match(ci, /^\s{4}tags: \['v\*'\]$/m);
  assert.match(ci, /^\s{4}if: startsWith\(github\.ref, 'refs\/tags\/v'\)$/m);
});
```

Verbatim sources: `.github/workflows/ci.yml:6` — `    tags: ['v*']`; `.github/workflows/ci.yml:136` — `    if: startsWith(github.ref, 'refs/tags/v')`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Major-tag action refs (`@v7`, `@v4`, `@v3`) | Full 40-hex commit SHA + trailing version comment (`@<sha> # vX.Y.Z`) | GitHub's long-standing secure-use guidance (fetched this session from docs.github.com "Security hardening for GitHub Actions") | Immune to a repointed tag in the action repo; comment preserves human readability and update intent. |
| Semgrep mutable-tag rows accepted-risk (26 rows) | Closed by pinning + guard test | This phase (195) | Removes the accepted-risk rationale as a standing exception. |
| Versioned YAML-aware CI scanners (`actionlint`) | Line/regex guard in the project test suite | This phase's constraint (zero new deps) | Keeps the invariant enforceable locally and in `npm test` with no new supply-chain dependency. |

**Deprecated/outdated:**
- Mutable `@vN` major-tag references in `.github/workflows/` — prohibited going forward by the guard test.
- The 26 accepted-risk rows' rationale ("SHA-pinning is hardening backlog") — closed by this phase's closure companion.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Trailing comment style `# vX.Y.Z` (the exact semver tag matching the pinned SHA, e.g. `v7.0.1`) satisfies "human-readable version in a trailing comment"; a major-only `# v7` would also satisfy the requirement but is less precise. | Standard Stack / Code Examples | Low — comment text is cosmetic; guard regex tolerates `vN`, `vN.N`, `vN.N.N`. |
| A2 | Pinning preserves each workflow's **current** major version (no upgrades, e.g., `pages.yml` stays on `@v4`/`@v3`). | Common Pitfalls / Anti-Patterns | Low — upgrading would be an out-of-scope behavior change; if the user wants upgrades it is a separate decision. |
| A3 | "Annotated, not rewritten" is satisfied by an additive closure companion in the Phase 195 directory (not touching `.planning/milestones/`). | Architecture Patterns → Pattern 3 | Medium — if the user expects the annotation inside/adjacent to the archived triage file, placement changes; archive immutability argues for the phase-dir companion. |
| A4 | No semgrep re-scan is required; closure evidence is the pinned tree + guard test + closure table. | Don't Hand-Roll / Summary | Low — requirement CI-02 asks only that the triage record the rows as closed; re-scan not requested. |
| A5 | The pre-existing `test/release-identity.test.mjs` failure is not fixed in Phase 195; SC4's "`npm test` exits 0" is verified with the documented pre-existing carve-out. | Common Pitfalls / Open Questions | Medium — literal reading of SC4 needs either the carve-out accepted by the user or a 3-link CHANGELOG fix (out of stated scope). |
| A6 | No release tag / `package.json` version bump in Phase 195 (Phase 196 owns the release sequence), despite AGENTS.md's code-bearing-push tagging rule. | Common Pitfalls / Open Questions | Medium — AGENTS.md vs roadmap phase-ownership conflict; needs explicit confirmation before pushing code. |

**If this table is empty:** Not empty — six design/sequencing assumptions above need planner (and where noted, user) attention.

## Open Questions (RESOLVED)

1. **SC4 "`npm test` exits 0" vs. pre-existing `release-identity` failure.**
   - What we know: `npm test` at HEAD fails exactly one test (`test/release-identity.test.mjs` CHANGELOG-link, 3 links), documented out-of-scope at `STATE.md:122` and `phase 191 deferred-items.md:4`.
   - What's unclear: whether Phase 195 should (a) record the carve-out and leave the suite red on that one cell, or (b) widen scope to fix the 3 CHANGELOG links so `npm test` truly exits 0.
   - Recommendation: (a) record the carve-out (Phase 194's precedent: `1 pre-existing unrelated test/release-identity.test.mjs failure` in `STATE.md:132`), escalate to the user/orchestrator; do not silently edit `CHANGELOG.md`. If the user prefers (b), handle it as a separate explicitly-approved task.
   - **RESOLVED (2026-12-19):** (a) — record the carve-out; do not edit `CHANGELOG.md` or fix the pre-existing `test/release-identity.test.mjs` failure (out-of-scope, no opportunistic fixes); verify with focused suites + lint + format:check and note the carve-out in verification expectations.

2. **Release tag timing vs. AGENTS.md.**
   - What we know: AGENTS.md lines 3–13 require a release tag for code-bearing pushes to `main`; Phase 195 is code-bearing (workflows + test); ROADMAP puts "release sequence completed" in Phase 196.
   - What's unclear: per-phase sessions vs. milestone-level tagging cadence.
   - Recommendation: defer tagging and version bump to Phase 196 (the campaign close owns the release sequence and the 8-row ledger); record this explicitly so it is not an oversight.
   - **RESOLVED (2026-12-19):** defer — no `package.json` version bump and no git tag in Phase 195; the tag/version obligation is carried forward to Phase 196 and recorded explicitly in the plan (context Q2, prohibition, Task 2 action, verification, output) and phase summary.

3. **Closure annotation artifact placement.**
   - What we know: the archived triage lives at `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` (tracked, not ignored); STATE.md:181 mandates annotate-not-rewrite.
   - What's unclear: whether "annotated" implies a companion inside the archive evidence directory or merely an additive record elsewhere.
   - Recommendation: `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` (keeps the archive untouched; mirrors `177-D89-01-CLOSURE.md` record style).
   - **RESOLVED (2026-12-19):** additive phase-dir companion `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md`; nothing under `.planning/milestones/` is written; archived triage verified byte-identical against explicit baseline `02eefc28c733bcdd7aa48264eca7049666f77c2e`.

4. **Whether the guard test should hard-pin the exact expected SHA map.**
   - What we know: guard requirement is "no mutable `uses: owner/action@vN`"; provenance is strongest if the exact SHAs are also asserted.
   - What's unclear: whether the planner wants the allowed-SHA map in the guard or only shape validation (future legitimate re-pins would require updating the map either way, since the closure doc cites SHAs).
   - Recommendation: include the map — it makes a malicious/wrong pin fail, and the update workflow is trivial (re-pin + map + closure table together).
   - **RESOLVED (2026-12-19):** include the exact 10-entry `EXPECTED_SHAS` allow-list map (8 actions, 10 SHAs from the Pinned SHA Map) in the guard test.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Guard test (`node:test`), `npm test` | ✓ | v24.21.0 (engines `>=24`) | — |
| npm | Running test/lint/format scripts | ✓ | 11.19.0 | — |
| git | Tag resolution (`ls-remote`), commits, diff review | ✓ | available | — |
| Prettier | `npm run format:check` / YAML parse check | ✓ | 3.10.1 (devDependency) | — |
| ESLint | `npm run lint` | ✓ | 10.15.0 (devDependency) | — |
| Network (GitHub API / git ls-remote) | One-time SHA provenance verification | ✓ (used this session; all 10 SHAs resolved) | — | SHAs already recorded in this RESEARCH.md — no network needed for execution |
| `actionlint` | Optional external workflow validator | ✗ | — | Prettier YAML parse + guard test; no install needed |
| `yamllint` / `yaml` npm package | Optional YAML parsing | ✗ | — | Line scanner + Prettier; do not add (zero new deps) |
| Docker | Not required by Phase 195 | — | — | — |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** `actionlint`, `yamllint`, `yaml` — all non-blocking; existing Prettier + the new guard cover the required checks.

## Validation Architecture

> Included because `.planning/config.json` has no `workflow.nyquist_validation` key (read in full this session, lines 1–38); absent ⇒ enabled per the researcher contract.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Node.js built-in test runner `node:test` (Node v24.21.0) |
| Config file | None needed — repo convention is self-contained `test/*.test.mjs` (no jest/vitest config). |
| Quick run command | `node --test test/ci-action-pinning.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) `[VERIFIED: package.json:21]` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CI-01 | Every non-local `uses:` in `.github/workflows/*.yml` is `action@<40-hex> # vX.Y.Z`; no `@vN` remains; SHAs match expected map | unit | `node --test test/ci-action-pinning.test.mjs` | ❌ Wave 0 (new) |
| CI-01 (SC4) | Workflows remain valid YAML and Prettier-clean | lint/format | `npx prettier --check .github/workflows/*.yml` + `npm run format:check` | ✓ existing gate |
| CI-02 (guard) | Guard rejects a mutable `uses: owner/action@vN` reference (red-first against pre-fix tree; green after pin) | unit | `node --test test/ci-action-pinning.test.mjs` (run before pin edit for red proof) | ❌ Wave 0 (new) |
| CI-02 (closure) | `195-SEMGREP-CLOSURE.md` records rows 1–26 closed with pinned-SHA evidence; archived triage byte-identical | manual/verifier + git diff check | `git diff --exit-code -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` | ❌ Wave 0 (new doc) |
| SC4 | `v*` tag trigger and `docker-publish` gate unchanged | unit (guard test assertion) | `node --test test/ci-action-pinning.test.mjs` | ❌ Wave 0 (in new test) |
| SC4 | `npm run lint` exits 0 | lint | `npm run lint` | ✓ existing |
| SC4 | `npm test` — suite green with pre-existing `release-identity` carve-out | full suite | `npm test` (expect only pre-existing `test/release-identity.test.mjs` failure; see Open Question 1) | ✓ existing |

### Sampling Rate

- **Per task commit:** `node --test test/ci-action-pinning.test.mjs` and `npx prettier --check .github/workflows/*.yml`
- **Per wave merge:** `npm run lint` + `npm run format:check` + `npm test` (recording the pre-existing failure carve-out if unchanged)
- **Phase gate:** full suite green except the documented pre-existing `release-identity` failure before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `test/ci-action-pinning.test.mjs` — covers CI-01 (pinning shape + expected SHA map), CI-02 (mutable-ref rejection), and SC4 (trigger preservation).
- [ ] `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` — closure record for semgrep rows 1–26 (documentation artifact, not a test).
- [ ] No framework install needed — `node:test` is built in; no new packages.

## Security Domain

> Included because `.planning/config.json` has no `security_enforcement` key (absent ⇒ enabled).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No authentication surface is touched by workflow pinning. |
| V3 Session Management | no | No session surface touched. |
| V4 Access Control | yes (verify unchanged) | Workflow `permissions:` blocks stay least-privilege and byte-identical: `ci.yml:20-21` `contents: read`, `ci.yml:139-141` `contents: read` / `packages: write`; `pages.yml:11-14` `contents: read` / `pages: write` / `id-token: write`; `d89-proof.yml:12-13` `contents: read`. `[VERIFIED: .github/workflows/ci.yml:20-21,139-141; pages.yml:11-14; d89-proof.yml:12-13]` |
| V5 Input Validation | yes | Guard test treats workflow text as untrusted data: strict regex for 40-hex SHA + version comment, allow-listed expected SHAs, narrow exemptions (`./`, `docker://`), block-scalar skip. |
| V6 Cryptography | no | No application cryptography added; 40-hex values are Git commit identifiers, not secrets or crypto primitives to hand-roll. |
| V14 Configuration | yes | Supply-chain pinning itself: immutable action references in CI config; verify `v*` trigger and `docker-publish` gate unchanged `[VERIFIED: .github/workflows/ci.yml:6,136]`. |

### Known Threat Patterns for GitHub Actions workflows

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Mutable action tag (`@v7`, `@v4`, `@v3`) repointed in the upstream action repo to malicious code | Tampering (supply-chain) | Pin full 40-hex commit SHA; guard test rejects any future mutable ref; trailing comment for readability/update tracking. |
| Truncated/short SHA or branch ref (`@main`) mistaken for a pin | Tampering | Guard requires exactly `[0-9a-f]{40}`; expected-SHA allowlist. |
| Guard-test blind spot: mutable `uses:` hidden in a YAML block scalar, comment, quoted value, or malformed line | Tampering / Repudiation | Block-scalar tracking, quote stripping, line-anchor; red-first demonstration against the pre-fix tree (26 violations) and a fixture test for `@vN`. |
| Wrong/attacker-chosen "pinned" SHA replacing a legitimate one | Tampering | Expected-SHA map in the guard (the 10 SHAs recorded in this RESEARCH.md); diff review of the pin commit. |
| Unpinned `docker://` image in `uses:` or Docker base-image digest | Tampering | Explicitly **out of scope** per `.planning/REQUIREMENTS.md:52` — quote: `Pin-by-digest for the Docker base images or other supply-chain hardening beyond workflow uses: pins | Not part of the 26 accepted-risk semgrep rows`. |
| Accidental break of `v*` tag trigger / `docker-publish` gate | Tampering / Denial of Service (publishing) | Guard asserts `tags: ['v*']` and `if: startsWith(github.ref, 'refs/tags/v')` remain verbatim; minimal in-place edit. |
| Workflow YAML invalidated by an edit | Denial of Service (CI) | Prettier YAML parse (`npm run format:check`) + `git diff` review; one-line substitutions only. |
| Rewriting/erasing historical triage evidence | Repudiation | Closure companion only; verify `git diff --exit-code` on the archived triage path. |

## Project Constraints (from AGENTS.md)

Actionable directives from `AGENTS.md` that the planner must honor:

1. **Release tagging (code-bearing pushes)** — rule `[VERIFIED: AGENTS.md:5-9]`, quote: `Rule: code-bearing pushes to main require a release tag; .planning-only pushes are exempt — any change outside .planning/ (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes. This is what triggers the Docker publish job (docker-publish in .github/workflows/ci.yml) — without a v* tag push, no image is published to ghcr.io/jmaillot/projects-studio.` Rule 1 `[VERIFIED: AGENTS.md:13]`: `One or more code-bearing commits pushed to main → one new tag before the session ends.` Rule 3 `[VERIFIED: AGENTS.md:28]` requires tagging the pushed commit by explicit SHA; Rule 4 `[VERIFIED: AGENTS.md:35-37]` keeps `package.json` version in sync. **Phase tension:** ROADMAP places the release sequence in Phase 196; Phase 195 edits code-bearing files (workflows + test). Planner must make the deferral explicit (Open Question 2) rather than accidentally tagging or bumping the version in Phase 195.
2. **Definition of done** — a task is done only if build/tests/lint pass, or the failure is documented with its cause; before saying "done", re-read the diff against the exact request; cite every verification command with its result; update project documentation at phase end (global AGENTS.md, applies to the repo).
3. **No opportunistic fixes outside scope** — record observations at the end instead of touching unrelated code (relevant to the pre-existing `release-identity` failure and the `CHANGELOG.md` links).
4. **Verify, never guess** — before inventing an API, signature, path, or config value, verify it (context7/grep/read). Applies to SHAs: use the recorded `git ls-remote`/API-verified SHAs, never training memory.
5. **Do not re-apply already-applied changes** — re-read files/diffs before editing.
6. **Zero new deps; pins discipline** — `[VERIFIED: .planning/STATE.md:85]` quote: `Zero new deps; pins discipline as usual`. No `yaml`/`actionlint` install.
7. **Evidence base read-only** — `.planning/STATE.md:84` quote: `Evidence base read-only: ~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md is reference only, never modified.` (Not needed by Phase 195 beyond context; do not modify.)
8. **Annotate moved/archived history, never rewrite** — `[VERIFIED: .planning/STATE.md:181]` quote: `phase 195 records the 26 semgrep accepted-risk rows closed via additive annotation to the archived v3.30 triage (annotate-not-rewrite discipline)`.

## Sources

### Primary (HIGH confidence)
- `.github/workflows/ci.yml:1-255`, `.github/workflows/d89-proof.yml:1-74`, `.github/workflows/pages.yml:1-46` — read verbatim this session (all 26 `uses:` lines, triggers, permissions, line numbers).
- `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md:1-134` — scan header (`scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, `results: 91`), rows 1–26 (lines 40–65), triage verdict line 134; tracked file.
- `.planning/REQUIREMENTS.md:31-34,52`; `.planning/ROADMAP.md:122-133,137`; `.planning/STATE.md:83-85,122,132,181`; `.planning/config.json:1-38`; `.planning/phases/191-postgresql-transaction-semantics/deferred-items.md:4`; `AGENTS.md:1-40`; `package.json:1-45`; `.prettierrc.json:1-6`; `.prettierignore:1-14`; `test/proxy-docs-pin.test.mjs:1-40`.
- `git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag> refs/tags/<tag>^{}` and GitHub REST API `/repos/<owner>/<repo>/git/ref/tags/<tag>` + `/commits/<sha>` — all 10 tag refs resolved and cross-checked 2026-12-19 (results in Pinned SHA Map).
- GitHub Docs — "Security hardening for GitHub Actions" (docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions), fetched this session — pin third-party actions to full-length commit SHA.

### Secondary (MEDIUM confidence)
- None required beyond the above; repo test analogues (`test/eslint-config.test.mjs`, `test/compose-config.test.mjs`, `test/nv4-gate-tree-binding.test.mjs`) read during research for guard-test conventions.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack / tooling: HIGH — zero new deps; `node:test`, Prettier, ESLint verified in `package.json`; `npm run lint` and `npm run format:check` both exit 0 at HEAD this session.
- Pinned SHA map: HIGH — each SHA cross-checked via two independent authoritative lookups (`git ls-remote` + GitHub API), lightweight-tag type confirmed, checked 2026-12-19.
- Architecture / guard design: HIGH for repo conventions (analogue tests read verbatim); MEDIUM for placement/format choices (closed triage companion, version-comment granularity) — recorded in Assumptions Log.
- Pitfalls: HIGH for pitfalls 1, 3, 4, 5, 6 (all grounded in files/commands this session); MEDIUM for the SC4/release-tag sequencing questions, which are policy conflicts rather than facts (Open Questions 1–2).
- Security domain: HIGH for applicable categories and unchanged permission blocks; threat table standard GitHub Actions supply-chain mitigations.

**Research date:** 2026-12-19
**Valid until:** 30 days (SHAs are immutable commit identifiers; action tags may move upstream later, but the recorded pins stay valid; re-verify only if re-pinning to newer releases).
