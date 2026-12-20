# Phase 196: Campaign Close - Pattern Map

**Mapped:** 2026-12-19
**Files analyzed:** 14 (new + modified, incl. conditional)
**Analogs found:** 14 / 14

> No `196-CONTEXT.md` exists — file list extracted from `196-RESEARCH.md` (Summary, Recommended Project Structure, Wave 0 Gaps) and `196-VALIDATION.md`.
> All analog paths below were verified git-TRACKED (`git ls-files -- <path>` non-empty) on 2026-12-19; HEAD clean, latest tag `v3.30.2`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `.planning/v3.31-MILESTONE-AUDIT.md` (new) | doc / milestone close record (ledger) | transform (evidence → disposition table) | `.planning/milestones/v3.30-MILESTONE-AUDIT.md` | exact |
| `test/ci-action-pinning.test.mjs` (modify) | test (guard scanner + fixtures) | transform (workflow text → violations) | itself at HEAD (`test/ci-action-pinning.test.mjs`); fixes prescribed in `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW.md` | exact |
| `.github/workflows/d89-proof.yml` (modify) | config (CI workflow) | event-driven (workflow_dispatch steps) | `.github/workflows/ci.yml:231-239` (`D_SLOT` env indirection) | exact (same repo hardening precedent) |
| `test/release-identity.test.mjs` (modify) | test (release identity + link sweep) | transform (manifests → assertions) | itself at HEAD (`test/release-identity.test.mjs`) | exact |
| `CHANGELOG.md` (modify) | doc (release record) | transform (release facts → entry) | `CHANGELOG.md:8-18` (`[3.30.2]` entry) and `:20-28` (`[3.30.1]`) | exact |
| `package.json` + `package-lock.json` (modify) | config (manifest / lockfile) | transform (version bump) | `.planning/milestones/v3.30-phases/190-campaign-close/190-14-SUMMARY.md:48-55` + `test/release-identity.test.mjs:33-55` | exact |
| `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md` (modify) | doc / disposition ledger | CRUD (flip open → fixed) | `.planning/milestones/v3.30-phases/190-campaign-close/190-REVIEW-DISPOSITION.md` | exact |
| `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` (modify, conditional) | doc / closure record | transform (line-citation shift) | itself at HEAD (`:30-57`) | exact |
| `.planning/REQUIREMENTS.md` (modify) | doc (requirements traceability) | transform (pending → complete) | `REQUIREMENTS.md:33-38,54-68` (CI-01/CI-02 rows already `[x]`) | exact |
| `.planning/STATE.md` (modify) | doc (state bookkeeping) | transform (close baseline + decisions) | `STATE.md:57-76` (`## Close Baseline` / gap-closure sections), `:240-241` | exact |
| `.planning/PROJECT.md` (modify) | doc (project context) | transform (append shipped record) | `PROJECT.md:30` (Phase 195 shipped paragraph) | exact |
| `.planning/MILESTONES.md` (modify) | doc (milestone history) | transform (prepend shipped section) | `MILESTONES.md:3-22` (`## v3.30 ...` section) | exact |
| `.planning/ROADMAP.md` (modify) | doc (roadmap progress) | transform (TBD → complete + Release line) | `ROADMAP.md:122-162` (Phase 195 block + progress table) | exact |
| `.planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md` (conditional, if a 196 review runs) | doc / disposition ledger | CRUD | `.planning/milestones/v3.30-phases/190-campaign-close/190-REVIEW-DISPOSITION.md` | exact |

Operations without a file edit (scratch only): NV2 red re-observation via `git worktree add --detach /tmp/nv2-red e1931b75^` + copy of `test/compose-config.test.mjs` → output recorded in the audit ledger row. Do **not** commit the scratch tree.

## Pattern Assignments

### `.planning/v3.31-MILESTONE-AUDIT.md` (new — doc / close record)

**Analog:** `.planning/milestones/v3.30-MILESTONE-AUDIT.md` (read-only reference; do not edit the archived copy)
**Structural sibling (inline in phase dir):** `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md:1-30` (header provenance block + record-only statement)

**Frontmatter + title pattern** (analog lines 1-14):
```markdown
---
milestone: v3.31
audited: 2026-12-19
status: complete
ledger_rows: 8
---

# v3.31 Milestone Audit — Needs-Validation Verdicts Campaign Close

Audit record for the v3.31 campaign (phases 191–196), closing ...
```

**Disposition ledger table shape** (analog lines 14-18; v3.31 adds RED commit column per RESEARCH Code Examples):
```markdown
## Disposition Ledger

| Row | Lead fingerprint | Phase | Verdict | RED commit | Fix commit(s) | Named regression test | Status |
|-----|------------------|-------|---------|------------|---------------|-----------------------|--------|
| NV1 | `db-adapter.mjs:pgTx.scope-bypass` | 191 | fixed | `19e6368a` | `d1ef1b8a` | `test/pg-tx-semantics.test.mjs` — `NV1: mid-tx throw …` | fixed |
```

**Section skeleton (established order)** (analog headings 14, 41, 54, 69, 86, 101; RESEARCH Code Examples lines 397-407):
```markdown
## Disposition Ledger
## Residual / Follow-up Ledger
## Requirements Traceability
## CI Pinning & Semgrep Closure
## Integrated Gate
## Release & Tag Facts
## Publish Record
```

**Integrated Gate facts table** (analog lines 69-84 — plain-cell rows; 190-14-SUMMARY:131-135 warns release-gate regexes expect plain values, not backticked):
```markdown
## Integrated Gate

| Fact | Value |
| ---- | ----- |
| Candidate SHA (release-identity commit) | <40-hex> |
| Working tree before the run | clean (`git status --porcelain` empty) |
| Runs | exactly one chained run — `npm test && npm run lint && npm run format:check && npm run build` |
| `npm test` (...) | exit 0 — ℹ tests N / pass N / **fail 0** / cancelled 0 / skipped N / todo 0 |
| `npm run lint` (eslint .) | exit 0 |
| `npm run format:check` (prettier --check .) | exit 0 |
| `npm run build` ... | exit 0 |
| Chained command exit code | 0 |
| Tracked files modified by the gate | none |
```

**Release & Tag Facts + Publish Record tables** (analog lines 135-163 `v3.30.1` shape — tag directly on candidate commit, the precedent RESEARCH Pattern 4 adopts):
```markdown
| Fact | Value |
|---|---|
| Release candidate (release-identity commit) | <sha> |
| Tag | annotated v3.31.0 created by explicit candidate SHA |
| Tag object id | <40-hex> |
| Tag type | tag |
| Tag commit | <sha> |
| Tag message | `v3.31.0 ...` |
| Remote tag | `<objid>\trefs/tags/v3.31.0` — object id equals the local tag object id |
| Release version | 3.31.0 — package.json, lockfile root + packages[""], CHANGELOG first heading, REL-01 pin |
```
```markdown
| Fact | Value |
|---|---|
| Tag-triggered run id | <digits> |
| Run event / headBranch / headSha | push · v3.31.0 · <sha> |
| Run conclusion | <verbatim — may be failure/cancelled via e2e> |
| docker-publish job conclusion | success — ... |
| Published image | ghcr.io/jmaillot/projects-studio:v3.31.0 ... |
| Push of main | `<a>..<b> main -> main` (N commits ...) |
| Tag push | `* [new tag]           v3.31.0 -> v3.31.0` |
| Other jobs observed | ... |
| Integrated gate at candidate | ... |
```

**Residual / Follow-up Ledger rows to include** (sources: `192/193/194-REVIEW-DISPOSITION.md`, `STATE.md:130-133`, `STATE.md:247,260`):
- 192 deferred: WR-02, WR-03, IN-03 (`192-REVIEW-DISPOSITION.md:48-53`)
- 193 deferred/skipped: WR-01 (original + gap-closure), IN-01, IN-02 (`193-REVIEW-DISPOSITION.md:40-48`)
- 194 deferred/skipped: WR-01 (`lane-runner.mjs` guard scope — "follow-up for Phase 196 ledger"), IN-01 skipped, IN-02 deferred (`194-REVIEW-DISPOSITION.md:51-53`)
- 191 out-of-scope: `mcp.js` `writeDoc` / `server.js` `updateDoc` cross-writer revision predicate (`STATE.md:247`)
- 193 out-of-scope: `pageMembers()` malformed roster (`STATE.md:260`)
- 194 out-of-scope: sibling asserted-string sites (`lane-runner`/`proof-gate`/`pg-contrast`) (`STATE.md:262`)

### `test/ci-action-pinning.test.mjs` (modify — test / guard scanner)

**Analog:** itself at HEAD (`test/ci-action-pinning.test.mjs:1-180`), with exact fixes specified in `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW.md:34-146`.

**Imports + constants pattern** (lines 20-42):
```js
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_DIR = join(ROOT, '.github', 'workflows');
const WORKFLOW_FILES = ['ci.yml', 'd89-proof.yml', 'pages.yml'];
const EXPECTED_SHAS = new Map([...]);
```

**Current scanner (pre-WR-01 fix)** (lines 48-67) — replaces with `keyIndent` + block-termination-before-comment ordering (195-REVIEW:49-68; RESEARCH Code Examples 356-373):
```js
function scanUsesLines(text, file = '<fixture>') {
  const hits = [];
  let blockIndent = -1;
  text.split('\n').forEach((line, i) => {
    const lineNo = i + 1;
    const indent = line.match(/^\s*/)[0].length;
    if (/^\s*#/.test(line)) return; // full-line comment
    if (blockIndent >= 0) {
      if (line.trim() !== '' && indent <= blockIndent) blockIndent = -1;
      else return;
    }
    if (/\b(run|script):\s*[|>][-+]?\s*$/.test(line)) {
      blockIndent = indent;
      return;
    }
    const m = line.match(/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/);
    if (m) hits.push({ file, lineNo, raw: m[1] });
  });
  return hits;
}
```

**Current classifier (pre-WR-02 fix)** (lines 73-93) — quote-strip currently precedes `#` split; WR-02 swaps to `lastIndexOf('#')` then strip ref quotes only (195-REVIEW:83-90; RESEARCH 375-381).

**Count pins that must stay green** (lines 132-135):
```js
assert.equal(total, 26, 'exactly 26 pinned uses references across the three workflows');
assert.equal(counts.get('ci.yml'), 19, 'ci.yml contributes 19 pinned references');
assert.equal(counts.get('d89-proof.yml'), 3, 'd89-proof.yml contributes 3 pinned references');
assert.equal(counts.get('pages.yml'), 4, 'pages.yml contributes 4 pinned references');
```
WR-04 adds `env:` lines only (no new `uses:`), so counts stay 19/3/4 and total 26. WR-03 gates `hits.length > 0` on `WORKFLOW_FILES.includes(name)` (195-REVIEW:99-110). IN-01 extracts shared `parseUsesRef(raw)` used by `pinViolations()` and test 2; IN-02 either keys allow-list by file+action or documents in the header that the version comment is not cross-checked (195-REVIEW:138-145).

**Fixture-cell pattern to add red-first before scanner edits** (lines 138-167): each fixture calls `pinViolations('<fixture text>', '<fixture>')` and asserts `.join(' ')` against a regex message; keep the existing discrimination cell at markers `:164-166`. Add: inline `- run: |` + sibling-key `uses:` (WR-01a), dedented comment then `uses:` (WR-01b), quoted ref + trailing comment accepted (WR-02), uses-less workflow does not fail (WR-03).

**Lint constraint observed** (195-01-SUMMARY:160-166): use `{2}`/`{4}`/`{6}` quantifiers instead of multi-space literal regexes (`no-regex-spaces`).

### `.github/workflows/d89-proof.yml` (modify — CI workflow, WR-04)

**Analog:** `.github/workflows/ci.yml:231-239` (`D_SLOT` env indirection — same repo precedent) and the `d89-proof.yml:55-60` block being edited.

**ci.yml env-indirection pattern** (ci.yml lines 231-239):
```yaml
      - name: Traced D89 watch capture (D-03/D-04)
        # D-slot via env (not direct ${{ }} interpolation) — shell-injection hardening (semgrep run-shell-injection)
        env:
          D_SLOT: ${{ inputs.slot }}
        run: |
          set -o pipefail
          RUN_DIR=.planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/${GITHUB_RUN_ID}
          mkdir -p "$RUN_DIR"
          node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs capture ci --slot "$D_SLOT" --shape full-suite --out "$RUN_DIR/report.json" 2>&1 | tee "$RUN_DIR/driver-stdout.log"
```

**Current d89-proof.yml block to replace** (lines 55-60):
```yaml
      - name: Observer-free proof slot (shipped bytes, D-08)
        run: |
          set -o pipefail
          RUN_DIR=.planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/${GITHUB_RUN_ID}-proof-${{ matrix.slot }}
          mkdir -p "$RUN_DIR"
          node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs capture --proof --slot ${{ matrix.slot }} --shape full-suite --out "$RUN_DIR/report.json" 2>&1 | tee "$RUN_DIR/driver-stdout.log"
```

**Target (195-REVIEW:120-129; RESEARCH 384-393):** add `env: PROOF_SLOT: ${{ matrix.slot }}` before `run:`, use `${PROOF_SLOT}` in `RUN_DIR`, `"$PROOF_SLOT"` in `--slot`. Note Pitfall 7: this inserts ~2 lines and shifts the `upload-artifact` `uses:` at line 66 → update the line citations in `195-SEMGREP-CLOSURE.md:51-53` (rows 20-22) and re-run `node --test test/ci-action-pinning.test.mjs` + `npx prettier --check .github/workflows/d89-proof.yml`. Do **not** touch the other `${{ matrix.slot }}` uses (`with.name`, `path` at lines 68-72 are non-shell and out of WR-04 scope).

### `test/release-identity.test.mjs` (modify — test)

**Analog:** itself at HEAD (`test/release-identity.test.mjs:1-94`).

**REL-01 pin + append-style message** (lines 33-38 — bump literal `'3.30.2'` → `'3.31.0'` and append a v3.31.0 clause to the message, keeping all prior history text):
```js
test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(
    pkg.version,
    '3.30.2',
    'package.json version must be 3.29.12 (REL-01, D-121-5): ... v3.30.2 carries the phase-190 review round 2 fixes (...)',
  );
```

**REL-02/03 assertions stay untouched** (lines 39-54): lock root, `packages[""].version`, `firstHeading[1] === pkg.version`.

**Link sweep that currently fails on 3 CHANGELOG links** (lines 77-94):
```js
test('release identity: every relative link in every CHANGELOG section resolves from the repo root', () => {
  const targets = [...changelog.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)]
    .map(m => m[1].trim())
    .filter(t => !/^(?:https?:|mailto:|#)/.test(t))
    .map(t => t.split('#')[0])
    .filter(Boolean);
  assert.ok(targets.length > 0, '...');
  const missing = targets.filter(t => !existsSync(path.resolve(REPO_ROOT, t)));
  assert.deepEqual(missing, [], `... broken: ${missing.join(', ')}`);
});
```
GREEN requires: fix `CHANGELOG.md:18,28,39` targets to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`; point the new `## [3.31.0]` entry's links at existing root-relative paths (`.planning/v3.31-MILESTONE-AUDIT.md` must exist at that path).

### `CHANGELOG.md` (modify — release record)

**Analog:** existing entries `CHANGELOG.md:8-18` (`[3.30.2]`) and `:20-28` (`[3.30.1]`).

**Entry shape** (lines 8-18):
```markdown
## [3.30.2] — 2026-12-17 — phase 190 review round 2 (v3.30 campaign close): ... — re-release of the v3.30.1 close surface

- CR-03 + CR-04 (plan 190-15): ...
...
- Corrections: ...

Full detail: [Milestone audit](.planning/v3.30-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/REQUIREMENTS.md).
```
Insert `## [3.31.0] — 2026-12-19 — ...` as the FIRST heading (REL-03 asserts first `## [x.y.z]` equals `pkg.version`). Fix the 3 broken links on lines 18, 28, 39: `.planning/v3.30-MILESTONE-AUDIT.md` → `.planning/milestones/v3.30-MILESTONE-AUDIT.md`. Never edit `.planning/milestones/`.

### `package.json` + `package-lock.json` (modify — manifest)

**Analog:** `190-14-SUMMARY.md:48-55` (release-identity Task 1) + `test/release-identity.test.mjs:33-48`.

**Mechanic (do not hand-edit JSON):**
```bash
npm version 3.31.0 --no-git-tag-version
```
Writes `package.json:3`, `package-lock.json` `version` root and `packages[""].version` atomically (D-121-5). RED is observed AFTER the bump (`'3.31.0' !== '3.30.2'` on the REL-01 pin) before the test pin + CHANGELOG entry land; GREEN is `node --test test/release-identity.test.mjs` 2/2.

### `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md` (modify — disposition ledger)

**Analog:** `.planning/milestones/v3.30-phases/190-campaign-close/190-REVIEW-DISPOSITION.md:1-90` (closed 0-open frontmatter + table).

**Open frontmatter at HEAD** (lines 1-33): six rows `disposition: open`, `open: 6`, `total: 6`.

**Closed shape to match** (190 analog lines 66-92):
```yaml
open: 0
fixed: 6
total: 6
recorded: <iso>
```
Each row flips `disposition: open` → `fixed` and the table Source cell gets plan + short SHA + test file cell, e.g. (190 analog line 76):
```markdown
| CR-03 | critical | fixed | 190-15 (8b809b31) — test/membership.test.mjs cell "F15: ..." |
```
Keep the trailing boilerplate lines 46-48 verbatim. Row titles and `recorded` timestamp stay; update `open`/`fixed` counts. If any row is deliberately deferred, set `deferred` + reason in Source cell (SC4 allows documented rationale, but RESEARCH recommendation A2 is fix all six).

### `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` (modify, conditional)

**Analog:** itself at HEAD (`:30-57`).

**Rows whose line citations shift** if WR-04 adds `env:` lines to d89-proof.yml (rows 20-22, lines 51-53):
```markdown
| 20 | .github/workflows/d89-proof.yml | 45 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 21 | .github/workflows/d89-proof.yml | 48 | `actions/setup-node@v7` | ... | ... |
| 22 | .github/workflows/d89-proof.yml | 66 | `actions/upload-artifact@v7` | ... | ... |
```
Update only the `Line` column cell for the shifted `uses:` line(s) after re-measuring with `grep -n 'uses:' .github/workflows/d89-proof.yml`; keep the Non-edit statement (lines 16-24) true (this file is under `.planning/phases/`, editable; `.planning/milestones/` is not).

### `.planning/REQUIREMENTS.md` (modify — bookkeeping)

**Analog:** itself, lines 33-38 and 54-68.

**Flip CLOSE-01** (line 38):
```markdown
- [ ] **CLOSE-01**: an 8-row verdict ledger records ...
```
→ `- [x]`. **Traceability row** (line 68):
```markdown
| CLOSE-01 | Phase 196 | Pending |
```
→ `Complete` (matching NV/CI rows lines 58-67 "Complete").

### `.planning/STATE.md` (modify — bookkeeping)

**Analog:** itself, `STATE.md:57-76` (`## Close Baseline (v3.30 close)` + gap-closure sections) and `:240-241` (release decision bullets).

**Add a `## Close Baseline (v3.31 close)` section** shaped like lines 57-62:
```markdown
## Close Baseline (v3.31 close)

- Candidate: `<sha>` (release-identity commit; `state_head` is the measured candidate) — gate window ..., one chained run, rc=0
- Gate: `npm test` N tests / N pass / **fail 0** / N skipped, exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` ... exit 0
- Ledger: 8/8 leads `fixed` (NV1–NV8) — `.planning/v3.31-MILESTONE-AUDIT.md`; 195-REVIEW-DISPOSITION at 0 open
```
Update frontmatter (`status: complete`, `stopped_at`, `state_head: <candidate>`, `progress.completed_phases: 6`, `percent: 100`), Milestone Phases table row 50 (`Pending` → `Complete 2026-12-19`), Blockers section (clear the 4 blocker bullets at `:130-133` or annotate them closed), and add decision bullet(s) at the end of `## Decisions` shaped like lines 240-241.

### `.planning/PROJECT.md` (modify — bookkeeping)

**Analog:** itself, line 30 (Phase 195 shipped paragraph).

Append a `**Shipped (this milestone, verified):** Phase 196 Campaign Close ...` paragraph after line 30, and update the top `*Last updated:*` line (line 3) to name v3.31 closed / Phase 196 complete. Match the style: `npm test` counts, gate exit codes, ledger pointer, tag `v3.31.0`, `docker-publish` confirmed.

### `.planning/MILESTONES.md` (modify — bookkeeping)

**Analog:** itself, lines 3-22 (`## v3.30 SEC-06+ Medium/Low Campaign ...` section).

Prepend a `## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19)` section above `## v3.30` with `**Phases completed:** 6 phases (191–196), ... plans`, `**Key accomplishments:**` bullets per phase 191–196, and the release line (`v3.31.0`, tag, publish run). Follow the v3.30 section's bullet shape (lines 10-20).

### `.planning/ROADMAP.md` (modify — bookkeeping)

**Analog:** itself, lines 122-162.

- Phase 196 block (`:148`): `**Plans**: TBD` → `**Plans**: N/N plans complete (...)`, checklist ticks.
- Progress table (`:162`): `| 196. Campaign Close | 0/TBD | Not started | - |` → `| 196. Campaign Close | N/N | Complete | 2026-12-19 |` (mirror line 161).
- Add `**Release**: v3.31.0 ...` line / milestone blurb matching p195 precedent (`190-14-SUMMARY:106`).

### `.planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md` (conditional)

If a 196 code review is run, use the same 190/195 disposition shape (`open: N / total: N` frontmatter + `| Finding | Severity | Disposition | Source |` table). Not required unless review opens findings.

## Shared Patterns

### Red-first discipline
**Source:** `.planning/milestones/v3.30-phases/190-campaign-close/190-14-SUMMARY.md:48-55` + `195-01-SUMMARY.md:130-138`
**Apply to:** guard-suite fixes (WR-01/02/03/IN-01/IN-02), release-identity bump
```
1) add/edit test (fixture cells / REL pin) → run `node --test <file>` → observe RED
2) apply fix → re-run same file → observe GREEN
3) commit test and fix as separate commits (test(scope) then fix(scope))
```

### Explicit-SHA annotated tag + publish confirmation
**Source:** `190-14-SUMMARY.md:82-99`; AGENTS.md rules 3-5
**Apply to:** final release plan only, after the integrated gate is green at the candidate
```bash
CAND=$(git rev-parse HEAD)
git push origin main
git tag -a v3.31.0 -m "<one-line summary>" "$CAND"
git push origin v3.31.0
git cat-file -t v3.31.0                # → tag
git rev-parse 'v3.31.0^{commit}'       # → equals $CAND
git ls-remote --tags origin v3.31.0    # → object id matches local
gh run list --repo jmaillot/Projects-Studio --limit 1
gh run view <id> --json conclusion,jobs --jq '{conclusion: .conclusion, jobs: [.jobs[] | {name, conclusion}]}'
```
Record BOTH `docker-publish` job conclusion and overall run conclusion verbatim (overall may be `failure`/`cancelled` via `e2e`). Never retag/delete on failure.

### Integrated gate at the candidate
**Source:** `190-14-SUMMARY.md:57-80` + `.planning/milestones/v3.30-MILESTONE-AUDIT.md:69-84`
**Apply to:** once, after all code-bearing commits; re-run at new HEAD if any format/code commit lands
```bash
npm test && npm run lint && npm run format:check && npm run build
git status --porcelain -- . ':!.planning'   # must be empty after the run
```
Record tests/pass/fail/skipped verbatim. Pre-format touched files with `npx prettier --write <files>` before committing (Pitfall 9).

### Disposition ledger frontmatter/table
**Source:** `.planning/milestones/v3.30-phases/190-campaign-close/190-REVIEW-DISPOSITION.md:1-90`
**Apply to:** `195-REVIEW-DISPOSITION.md` (and conditional `196-REVIEW-DISPOSITION.md`)
```yaml
open: 0
fixed: 6
total: 6
```
Source cell: `<plan> (<short-sha>) — <test file> cell "<cell name>"`.

### Archived evidence is read-only
**Source:** `AGENTS.md` (annotate-not-rewrite discipline) + `195-SEMGREP-CLOSURE.md:16-24`
**Apply to:** every task — never write under `.planning/milestones/`; new records go to `.planning/v3.31-MILESTONE-AUDIT.md` and `.planning/phases/196-campaign-close/`; only root `CHANGELOG.md` links are corrected. `~/security-audit-skill/.../NEEDS-VALIDATION.md` is read-only.

### Red-first evidence re-observation for NV2
**Source:** `196-RESEARCH.md` Pitfall 1 / Code Examples lines 322-333
**Apply to:** Task 1 audit-ledger plan, before filling the NV2 row
```bash
git worktree add --detach /tmp/nv2-red e1931b75^
cp test/compose-config.test.mjs /tmp/nv2-red/test/compose-config.test.mjs
( cd /tmp/nv2-red && node --test test/compose-config.test.mjs ); echo "exit=$?"
git worktree remove --force /tmp/nv2-red
```
Record verbatim RED output in the NV2 ledger row; do not claim a `test(192-01)` commit that does not exist.

## No Analog Found

None — every file has an existing in-repo analog (v3.30 close precedent + Phase 195 artifacts + current files).

## Metadata

**Analog search scope:** `.planning/` (milestones, phases 190–196), `.github/workflows/`, `test/`, root (`CHANGELOG.md`, `package.json`), `AGENTS.md`
**Files scanned:** ~2,400 lines across 16 analog files (all verified tracked via `git ls-files`)
**Pattern extraction date:** 2026-12-19
