# Phase 153: Close-Out Gate & Release Publication — Pattern Map

- **Mapped:** 2026-12-06
- **Files analyzed:** 14 (8 explicit/scope-derived, 5 workflow artifacts, 1 scratch comparator)
- **Analogs found:** 14/14 (13 exact role/flow, 1 role-match)

The product allowlist is **exactly** `package.json`, `package-lock.json`, `test/release-identity.test.mjs`, and `CHANGELOG.md` (`153-RESEARCH.md:65,119–123`). The pointer to `test/wiki-validation-137.test.mjs` in `153-CONTEXT.md:67` is stale: it is a read-only doc-contract gate, not the release pin. Do not add a tracked tag/publish script, CI edit, new test, dependency, DDL, or pin change.

## File Classification

`phase/` below abbreviates `.planning/phases/153-close-out-gate-release-publication/`; `147/` abbreviates `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/`; `145/` abbreviates `.planning/milestones/v3.21-phases/145-wiki-render-debt-switchertarget-dedupe/`.

| New/modified file | Role | Data flow | Closest tracked analog | Match quality |
|---|---|---|---|---|
| `package.json` — edit | Config: release identity | File I/O; canonical version → consumers | `package.json`, previous bump `55e62896` | exact |
| `package-lock.json` — edit | Config: machine-managed lock | Transform; manifest version → two lock fields | `package-lock.json`, `55e62896` | exact |
| `test/release-identity.test.mjs` — edit | Test: release contract | Batch/file I/O; manifests + Markdown → assertions | Same file, `55e62896` | exact |
| `CHANGELOG.md` — edit | Docs: shipped record | Transform; work and disposition → versioned entry | `CHANGELOG.md:8–16`, `55e62896` | exact |
| `phase/153-EVIDENCE.md` — create | Docs: execution/provenance ledger | Append/file I/O; serial observations → sign-off | `147/147-EVIDENCE.md` | exact |
| `.planning/ROADMAP.md` — edit | Docs: acceptance contract and handoff | Transform; measured baseline and watch routing → criteria/constraints | `.planning/milestones/v3.21-ROADMAP.md` + live ROADMAP | exact |
| `.planning/PROJECT.md` — edit | Docs: project baseline and carried debt | Transform; release proof + disposition → Current State | `.planning/PROJECT.md:5–28` | exact |
| `.planning/REQUIREMENTS.md` — optional evidence annotation | Docs: traceability | Transform; gate evidence → cross-reference, not a new status | `.planning/milestones/v3.21-REQUIREMENTS.md:21–23,67–70` | exact |
| `.planning/STATE.md` — workflow edit | Store: local lifecycle/checkpoint state | File I/O; execution outcome → progress and next action | Live STATE and `147/147-04-SUMMARY.md:25–31` | exact |
| `phase/153-VALIDATION.md` — planner alignment | Config/docs: sampling and acceptance | Transform; plan tasks → verification matrix | Existing `phase/153-VALIDATION.md` | exact |
| `phase/153-<NN>-PLAN.md` — planner output | Config/docs: serial execution and human authorization | Batch + event-driven; local gates → decision → Git/CI/GHCR | `147/147-04-PLAN.md` | exact |
| `phase/153-<NN>-SUMMARY.md` — executor output | Docs: execution summary | Transform; evidence and commits → handoff | `147/147-04-SUMMARY.md` | exact |
| `.planning/v3.22-MILESTONE-AUDIT.md` — post-publication workflow output | Docs: milestone audit | Batch/transform; requirements + phase verification + shipped evidence → verdict | `.planning/v3.21-MILESTONE-AUDIT.md`; `.planning/milestones/v3.18-MILESTONE-AUDIT.md` | exact |
| Out-of-tree wiki collector/comparator (no fixed repo path) | Utility: regression evidence | Request-response/file I/O; two loopback trees → manifests, hashes and diffs | `145/145-01-PLAN.md:126–274` embedded collector | role-match (bounded exceptions are new) |

The first eight rows derive from CONTEXT D-01–04, D-09–13 and RESEARCH §§1–4; requirements already read Complete, so a local evidence link is optional. STATE, VALIDATION, PLAN, SUMMARY, and audit are workflow artifacts, not part of the candidate's product diff. Scratch logs, captures, and WAL JSONL are byproducts, not additional tracked artifacts. The plan contains the release commands; no permanent release utility is implied.

## Pattern Assignments

### `package.json` and `package-lock.json` — synchronized release configuration

**Analog:** `git show 55e62896 -- package.json package-lock.json` is the last one-commit coordinated bump. The actual field shapes are `package.json:1–4` and `package-lock.json:1–13`:

```jsonc
// package.json
"name": "projects-studio",
"version": "3.21.9",
"private": true,
// package-lock.json
"version": "3.21.9",
"lockfileVersion": 3,
"requires": true,
"packages": {
  "": {
    "name": "projects-studio",
    "version": "3.21.9",
```

Copy the field-only bump, not a dependency resolution change. The local `npm version … --no-git-tag-version` precedent is documented in `test/release-identity.test.mjs:9–15`; supply `3.22.0`. For lock comparison, exempt **only** root `version` and `packages[""].version`; compare the rest and audit the manifest dependency maps. Retain the script bodies, especially `package.json:19–25`:

```jsonc
"lint": "eslint .",
"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs",
```

### `test/release-identity.test.mjs` — fail with a decision-cited message

**Analog:** same file, `:20–39`, `:44–54`, `:77–93`; last bump `55e62896` changed only the expected literal and its message.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '../package.json' with { type: 'json' };

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const lock = JSON.parse(readFileSync(path.join(REPO_ROOT, 'package-lock.json'), 'utf8'));
const changelog = readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
const firstHeading = changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m);
```

Preserve the equality chain (`pkg.version`, `lock.version`, `lock.packages[''].version`, `firstHeading[1]`) and the all-sections relative-link sweep. Update the `'3.21.9'` assertion and the literal in its failure message to `3.22.0`, without changing discovery or test logic. WIKI-15 separately checks empty `[Unreleased]`, the historical `3.17.0` section, and docs links/commands (`test/wiki-validation-137.test.mjs:186–241`).

### `CHANGELOG.md` — one consolidated milestone entry

**Analog:** current heading/spacing and Phase 147 scope bullets (`CHANGELOG.md:8–16`):

```markdown
## [3.21.9] — 2026-12-05 — v3.22 wave A: wiki UX + flake stabilization (Phases 148–151)

## [Unreleased]

## [3.21.5] — 2026-12-05 — CI flake stabilization close-out (Phase 147, patch)
```

Replace the leading wave-A section with one `3.22.0` entry for wave A + evidence collapse + close-out; preserve empty `[Unreleased]` and older entries. Use the scope-bullet pattern without copying Phase 147's outcomes. D-89 wording: **diagnosed with captured evidence on the unchanged storage baseline; all four hypotheses unresolved; red retained + escalated — never declared fixed**. Distinguish original CI red/diagnostic instrumentation from a natural terminal bundle (none captured in Phase 150). Record STO-02 as no adapter change required. No transient-watch copy and no links to not-yet-existent or soon-moved artifacts (`152-DISPOSITION.md:75–114`; release test `:77–93`).

### `phase/153-EVIDENCE.md` — append actual results; never rewrite a red

**Analog:** `147/147-EVIDENCE.md:12–43,45–78`. Copy this layout, not the historical values or disposition:

```markdown
## Undisturbed local suite (D-06)
- **Full code SHA:** …
- **Date:** …
- **Command:** …
- **Pre-run guards:** …
- **Process exit:** …

| Triple | Prior record | Observed close-out | Verdict |
|---|---|---|---|

| Run | Workflow/jobs | SHA / ref | Attempt | Conclusion | URL |
|---|---|---|---|---|---|
```

Record exact command, SHA, UTC times, raw exit, result, and sanitized evidence/owned scratch location **before proceeding**: plain `npm test` → separately opted-in five-row WAL witness → wiki byte comparator + real Playwright gate → hygiene/docs → dependency/DDL/pin audit → blocking-human decision. Keep complete local footer, named case outcomes (D-89, T2, storage), actual skip identity multiset and diff, preflight capacity/environment, and both exact CI run links with attempts, jobs and smoke logs. Keep the phase-entry, peeled `v3.21.5` milestone baseline and refreshed remote-main SHA distinct. Post-approval add remote refs and GHCR tags/digest/revision; no claim of shipped post-proof evidence.

For the WAL subgate, copy the provenance and independent JSONL check pattern from `152-DISPOSITION.md:10–38`: five sequential rows, writer and fresh count `1` before checkpoint, rollback fresh count `0`, held snapshot `0` then `1` after transaction end, normal outcomes; use a fresh out-of-tree `GSD_WAL_TRACE_OUT` so historical JSONL is never overwritten. `test/wal-visibility-trace.test.mjs:83–93` supplies the guard:

```js
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;
```

Leave it default-off for the qualifying suite. Historical `npm test` skip inventories come from archived `147/147-EVIDENCE.md:65–70`'s `v3.21.5` run `47521561058` and the main-run cross-check in `153-RESEARCH.md:125–129`; compare normalized **identities with multiplicity**, not just totals or families. Do not transplant any historical run footer into the new verdict. Use `152-DISPOSITION.md:118–127,149–155` for a watch table (`Seam | Observed once | Isolation status | Evidence`): preserve first recurrence, hold, route it; report quiet watches as environment-class without claiming a fix. Upload is `isolated-result-unknown` and stays named for next milestone, with no new isolation. D-89 is independently live/escalated to `@jmaillot`; the Phase 147 WAL observation remains distinct. Preserve the 40 faithful replays (44 rows incl. 4 controls) and five Phase 152 witnesses as history.

### `.planning/ROADMAP.md` — amend criteria only from observation

**Analog:** `.planning/milestones/v3.21-ROADMAP.md:11,13–18` records the previous-to-observed transition: `**Constraints held:** zero new runtime dependencies, zero DDL, zero pin moves. Suite baseline improved 3368 → 3371 tests / 3339 pass / 0 fail / 32 skipped (undisturbed npm test at concurrency 2, exit 0).` Adapt the dated evidence annotation to the live Constraints (`.planning/ROADMAP.md:82`) and Phase 153 criterion 1 (`:178–187`). First observe the actual `npm test` inventory; then make the precise `≤32 skips + named intentional skips (WAL trace harness, GSD_WAL_TRACE default-off)` amendment without creating generic slack. On close sync measured baseline and route retained items and recurrence rules into next-milestone candidates (`:193`); no marking complete on red or missing proof.

### `.planning/PROJECT.md` — sync live baseline and carried items

**Analog:** `.planning/PROJECT.md:5–11,17–28` uses `## Current State` → `**Shipped:** … (… tag … → …, GHCR published)` → measured suite baseline; older text separately says `Carried: …`. Update the live current state/constraints from green evidence, include the actual tag/SHA/GHCR outcome and D-89 diagnosed-and-retained, distinguish the storage no-change verdict from a fix, and carry watches as planning-only. Preserve the dated shipped history. Do not use an approval or historical quiet run as a substitute for shipped proof.

### `.planning/REQUIREMENTS.md` — annotate without reopening

**Analog:** `.planning/milestones/v3.21-REQUIREMENTS.md:21–23` follows the original Constraints with the separate dated line `2026-12-05: baseline synced to the Phase 147 close-out run (3371/0/32 observed, exit 0 — evidence in [147-EVIDENCE.md](phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md)).` If needed, apply that evidence-link form rather than rewriting requirement history. Keep the current table (`.planning/REQUIREMENTS.md:40–51`) intact in meaning: `FLK-02 … Complete — **diagnosed-and-retained**`, `STO-02 … Complete — **no adapter change required**`; no new IDs, requirements, or completion reinterpretation.

### `.planning/STATE.md` and `phase/153-VALIDATION.md` — workflow state, not release inputs

**STATE analog:** `.planning/STATE.md:2–18,29–39` separates machine state (`current_phase`, `status`, `stopped_at`, `progress`) from human `## Current Position` and `## Performance Metrics`. `147/147-04-SUMMARY.md:25–31` lists STATE alongside local evidence and ROADMAP. Record waiting/held state when blocked and close only on all proof; keep state updates local. Audit pin values from assertions, not the stale STATE `data-v 95` prose.

**VALIDATION analog:** existing `phase/153-VALIDATION.md:1–9,30–45,49–72` uses `status: draft`, `nyquist_compliant: false`, a per-task `Automated Command | File Exists | Status` matrix and a manual-only checkpoint row. Align the draft to the plan: one qualifying full suite and one fixed 10× browser gate on frozen SHA, fast release-identity check at prep, no new test files, and inventory-first skip reconciliation. The current `After every plan wave` language must not introduce reruns or move gates out of order. Pre-approval presents local evidence and expected remote effects; actual run URLs and digest can only be verified post-push. Don't mark validation green prospectively.

### `phase/153-<NN>-PLAN.md` — publication tasks live here, not in scripts

**Analog:** `147/147-04-PLAN.md:57–73,77–118`, shell tagging convention in `AGENTS.md:27–39`. Copy the task/guard/verifier structure:

```xml
<task type="checkpoint:decision" gate="blocking-human">
...
<option id="approve">Authorize publishing the named SHA and new patch tag together.</option>
...
<option id="hold">Publish nothing and retain local evidence with remote CI pending.</option>
```

Adapt this to minor `v3.22`, **approve → executor publishes** or hold (do not copy the old owner-publishes option). Present exact frozen SHA, all unpushed commits, local→candidate and remote→candidate non-planning diffs, expected jobs and GHCR effects. Before an approved push, recheck the exact authorized range/fast-forward, clean candidate and unused local/remote tag; if taken or remote moved outside the approved scope, hold. Use one annotated tag and one `--atomic` push of the literal measured SHA to main plus its tag ref (`153-RESEARCH.md:143–148,178–184`); no fallback separate push, force, reuse or moving refs. Check remote main and peeled tag against the SHA; inspect both refs before any action on an ambiguous push.

**Exact-run lookup excerpt** (`147/147-04-PLAN.md:108–115`):

```bash
gh run list --repo jmaillot/Projects-Studio --workflow ci.yml --commit "$final_sha" --json databaseId,attempt,headSha,headBranch,event,status,conclusion,url
gh run view "$ci_run_id" --repo jmaillot/Projects-Studio --json headSha,status,conclusion,jobs,url
gh run view "$ci_run_id" --repo jmaillot/Projects-Studio --job "$docker_job_id" --log
```

Require two independent completed green `push` runs (`main`, `v3.22`), same `headSha`, with `build` incl. lint/format/test, `e2e`, `wiki-fence`, and `docker-build` on both. Record the successful `Wait for /api/health, then assert the served French catalogue chunk` step and log `contains the French catalogue marker` on both (`.github/workflows/ci.yml:82–117`). Verify `docker-publish` success on tag and skipped on main. This is a job in `ci.yml`, not its own workflow. The exact trigger/dependency/metadata contract (`.github/workflows/ci.yml:123–130,146–150`):

```yaml
if: startsWith(github.ref, 'refs/tags/v')
needs: docker-build
# …
tags: |
  type=semver,pattern={{version}}
  type=semver,pattern={{major}}.{{minor}}
  # v* tag pushes publish latest; main pushes only build/test (job gate)
  type=raw,value=latest,enable=${{ startsWith(github.ref, 'refs/tags/v') }}
```

The publish job can update GHCR before other jobs finish. Disclose this and the possibility of `latest` as the only alias at approval; do not assume `:3.22` or `:3.22.0`. Match the actual tag-run digest with registry inspection by digest and OCI revision with candidate SHA; record immutable digest plus observed aliases. A post-push red means hold closure, preserve original evidence and disclose the state already published. Do not rerun into green, substitute runs, or clean up/repoint refs.

### `phase/153-<NN>-SUMMARY.md` and `.planning/v3.22-MILESTONE-AUDIT.md` — cite shipped evidence

**Summary analog:** `147/147-04-SUMMARY.md:25–40,58–66,78–87` uses `key-files`, `key-decisions`, `patterns-established`, `requirements-completed`, accomplishments and task commits, then explicitly reports deviations. Point to `153-EVIDENCE.md` rather than creating a second gate ledger. Do **not** copy the prior exception (`main` docs SHA ≠ measured/tag SHA or red main accepted); Phase 153 requires literal SHA equality and both runs green.

**Audit analog:** `.planning/v3.21-MILESTONE-AUDIT.md:1–17` records `milestone`, `audited`, `status`, `scores` (`requirements`, `phases`, `integration`, `flows`) and `gaps`. `.planning/milestones/v3.18-MILESTONE-AUDIT.md:31–39` shows the implementation of traceability as `REQ | Phase | VERIFICATION | SUMMARY frontmatter | Traceability | Final`. Use those shapes, not historical scores. Invoke milestone audit only after verified publication (D-14); close-out evidence and audit are local unless a later release explicitly authorizes shipping them.

### Scratch wiki comparator — copy deterministic collection, tighten allowed differences

**Analog:** `145/145-01-PLAN.md:193–225,227–270`. Derive each tree's sorted route manifest from tracked English and French slugs; explicitly add each slash alias and missing-slug probe. Require 66 unique routes, identical manifests, 64 HTTP 200 and 2 HTTP 404. Reuse owned loopback server setup and cleanup. Core collector excerpt (`:234–243`):

```js
const res = await fetch(server.base + route, {
  method: 'GET', credentials: 'omit', redirect: 'manual',
  headers: { 'accept-language': 'en', 'accept-encoding': 'identity' },
  signal: AbortSignal.timeout(5000),
});
assert.equal(res.status, status, route + ' status');
assert.match(res.headers.get('content-type') || '', /^text\/html(?:;|$)/i, route);
const body = Buffer.from(await res.arrayBuffer());
assert.ok(body.includes('<article class="wiki-content">'), route + ' wiki article');
assert.ok(body.includes('wiki-sidebar'), route + ' wiki chrome');
```

Keep raw hashes and fail on unexpected fragments, statuses, or byte deltas. Before equality, reverse **exactly one** ` aria-live="polite"` on the literal `#wiki-search-results` shell tag in each candidate body (`.planning/ROADMAP.md:98–103`); on the two 404s additionally reverse only the localized `Home`/`Accueil` anchor text and exact escaped-slug paragraph from `server.js:14498–14504,14526–14528`. Validate fragment counts and preserve all other bytes, including whitespace; no generic normalization. Keep the historical pin in the archived plan or explicitly document use of peeled `v3.21.5`; only share installed modules with semantic lock equality excluding the two version fields. Raw 145 equality and raw lockfile `cmp` are not suitable without those adaptations. Then `npm run build` → `npm run e2e:wiki`; preserve the default runner (`e2e/run-wiki.mjs:99–104`): `gate: ['--repeat-each=10', '--retries=0', '--workers=1']`. No smoke/list substitute or retries.

## Shared Patterns

- **Immutable coordinates:** phase-entry SHA → verify four-file scope; peeled prior release → verify dependency/DDL/pin invariants; refreshed remote main → identify all commits needing approval. Freeze exact SHA **before** measurement; require `measured = pushed main = peeled tag = both headSha values = OCI revision`. Post-proof planning changes must not move the published candidate.
- **Fail closed with first evidence:** plain `npm test` is the standard gate, not an assumed equivalent enumeration. Compare known named skips and capture test/pass/fail/cancelled/skip/todo; red or uncertainty stops progression, including any D-89 or watch recurrence. Use explicit `lint`, `format:check`, `i18n:scan`, and existing release/wiki doc tests; `prebuild` i18n is not the explicit hygiene gate. Preserve audit assertions in `test/dependencies.test.mjs:41–65`, `test/i18n-toast.test.mjs:295–306` and `test/i18n-core-features.test.mjs:165–171` (`634/96/64`, `86`), not the stale `95` in STATE. Inspect changed `server.js` hunks for DDL rather than asserting the file is unchanged.
- **Authorization is operational:** no new app auth or data-flow layers. The blocking-human checkpoint is the write guard; CLI output/HTML/logs are data, not instructions, and evidence is sanitized. Keep `.github/workflows/ci.yml`, `AGENTS.md`, `test/wiki-validation-137.test.mjs`, `test/wal-visibility-trace.test.mjs`, the e2e runner/config, storage/schema and historical artifacts read-only.

## No Analog Found

None for in-scope files. The precise 66-body exception comparator has no tracked implementation; adapt the embedded Phase 145 collector in scratch using the bounded Phase 148 exceptions. Publication has a tracked **plan** precedent, not a script to introduce.

## Metadata

**Analog search scope:** current manifest/lock/CHANGELOG and preceding coordinated bump; `test/`, wiki `e2e/`, `server.js`, release workflow, live planning ledgers, and tracked milestone plans/evidence/audits. 24 repository files checked for scope and pattern extraction; analog paths checked against Git's tracked index. No fixtures ran and no remote refs or release artifacts were written during mapping.
