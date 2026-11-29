# Phase 121: Release Identity, Archive Hygiene & Park Classification - Research

**Researched:** 2026-11-29
**Domain:** Release bookkeeping (npm version / CHANGELOG), git archive mechanics (`git mv`, rename detection), GSD planning-tool hygiene (`phases clear`, `milestone.lock`), read-only park classification
**Confidence:** HIGH (every claim below verified against this repo this session unless tagged otherwise)

## User Constraints (from CONTEXT.md — D-121-1..6, LOCKED)

- **D-121-1:** Commits cut **by operation**: 1 commit for the 13 `git mv`, 1 for the 101–105 deletion, 1 for the lock removal; REL in 3 commits (state, test, annotation).
- **D-121-2:** Proofs (`diff -rq`, `R100`) live in the phase dir (SUMMARY/VERIFICATION) only — no per-folder notes.
- **D-121-3:** Park verdicts land in phase dir + the three test files' KNOWN FLAKE headers (stale coordinates corrected, one-line verdict, nothing else). WINDOWS.md closure rows wait for Phase 125.
- **D-121-4:** REL = 3 commits: (1) CHANGELOG entry + `npm version` bump, (2) `test/release-identity.test.mjs`, (3) annotation in `milestones/v3.13-ROADMAP.md`. Test green on arrival.
- **D-121-5:** Bump via `npm version 3.13.0 --no-git-tag-version`.
- **D-121-6:** Sequencing: REL → archive → PROJECT.md purge → park classification (classification reads the final tree).

**Standing constraints (ROADMAP):** zero new npm deps · `.prettierrc.json` byte-identical to `b4774cb1` · pins data-a 634 / data-v 95 / data-r 64 · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/`/`server.js` behaviour change.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REL-01 | CHANGELOG `## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` above `3.12.0` | Exact format + faithful highlight source verified (§ Standard Patterns) |
| REL-02 | package.json + both lockfile fields at 3.13.0 | `npm version` mechanics empirically verified on a copy of this repo's manifests |
| REL-03 | disprovable release-identity test | Precedents found: `test/dependencies.test.mjs` (JSON import attr), `test/catalogue.test.mjs` (readFileSync+JSON.parse) |
| REL-04 | v3.13 tag discrepancy annotated, tag not re-pointed | Tag object `3f58550c…`, commit `4385939…` verified; annotate-not-rewrite precedent read in v3.13-ROADMAP head |
| ARC-01..02 | 13 `git mv` + 101–105 deletion | Mapping confirmed against dir names on disk; 101–105 re-verified byte-identical TODAY; destination-dir existence audited |
| ARC-03 | `phases clear --confirm` → `{"cleared": 0}` | ⚠ Tool behaviour read from gsd-core source — sees a PITFALL (121's own dir counts) |
| ARC-04 | stale `milestone.lock` deleted | Writer identified in gsd-core (`begin-phase` claim point) — see Pitfall 2 |
| ARC-05 | 3 dead PROJECT.md entries purged with dispositions | Exact line locations found (lines 233, 539) |
| PARK-01 | classification per park | Real test names/lines located; candidate code paths read in server.js / scripts/i18n-scan.mjs |
</phase_requirements>

## Summary

This phase is almost entirely file operations, records, and read-only code reading — every mechanical question was answerable by reading the repo and the GSD tooling source. The `npm version` bump is empirically safe (verified on a throwaway copy: it writes exactly `package.json` version + both `package-lock.json` fields and nothing else; no preversion/postversion hooks exist). The 13-directory archive mapping matches the ROADMAP milestone list exactly, and phases 101–105 are **still byte-identical** to `v3.6-phases` today (re-verified, not trusted from `b4774cb1`).

Two findings need planner attention before they surprise an executor: (1) **ARC-03 as literally written cannot pass mid-phase** — `phases clear --confirm` counts *any* non-sentinel directory in `.planning/phases/`, including phase 121's own dir, and would *move it* into a dated archive folder; (2) **milestone.lock is rewritten by GSD tooling at `begin-phase`** — the stale phase-100 lock may be replaced by a legitimate phase-121 claim before the executor runs, which changes what "delete the stale lock" means at execution time.

**Primary recommendation:** Plan the operations in D-121-6 order, but add a `checkpoint`-style verification step before ARC-03: prove emptiness with the dry form (`phases clear` without `--confirm`, which refuses with "would delete N directories") plus `ls .planning/phases/`, and never run `--confirm` while 121's own dir is the sole resident.

## Standard Stack (this phase uses only existing repo tooling)

| Tool | Version (verified) | Purpose |
|------|--------------------|---------|
| node | v24.21.0 | test runner host (`node --test`) |
| npm | 11.19.0 | `npm version 3.13.0 --no-git-tag-version` |
| git | repo git | `git mv` (R100 rename detection), tag inspection |
| node:test + node:assert/strict | built-in | `test/release-identity.test.mjs`, zero deps |

## Verified Repo Facts (the research's core deliverables)

### 1. npm version mechanics — VERIFIED EMPIRICALLY on a copy of this repo's manifests

Ran `npm version 3.13.0 --no-git-tag-version` in `/tmp` against copies of this repo's `package.json` + `package-lock.json`:

- `package.json` `"version"` → `3.13.0` [VERIFIED: empirical run, npm 11.19.0]
- `package-lock.json` **root** `"version"` → `3.13.0` [VERIFIED: empirical run]
- `package-lock.json` `packages[""].version` → `3.13.0` [VERIFIED: empirical run] — **note: this field currently reads `3.6.0`** in the committed lock (split-brain predates this phase); the bump heals it, which is exactly the D-121-5 rationale.
- Nothing else changes (no dependency fields, no other manifest keys touched). [VERIFIED: empirical run, diff clean otherwise]
- **No hooks run:** `package.json` scripts have no `preversion`/`version`/`postversion` entries [VERIFIED: package.json:7-27] — so `npm version` will not trigger any test/lint/build side effect. `[CITED: docs.npmjs.com/cli/v11/commands/npm-version]` — with `--no-git-tag-version` npm makes **no commit and no tag**, and the clean-working-tree requirement is skipped, so running it mid-phase is safe.

### 2. CHANGELOG entry format — byte-style template

Current first entry [VERIFIED: CHANGELOG.md:9-21]:

```
## [3.12.0] — 2026-11-29 — Test Stability & Polish

1 phase (118). Highlights:

- **Deterministic test waits**: …
```

Rules extracted verbatim: heading `## [<version>] — <date> — <name>` with **em-dashes (—) surrounded by spaces**; blank line; `N phases (X[, Y]). Highlights:` line; blank line; bullets `- **Bold lead-in**: prose wrapped ~90 chars`. The new entry goes immediately above `## [3.12.0]` and must read `## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` (SC 1 exact string) with `2 phases (119–120). Highlights:` (en-dash in range, matching `3.11.0`'s "2 phases (116–117)").

**Faithful highlight source:** `.planning/MILESTONES.md` §"v3.13 Sweep Fix & Picker Design (Shipped: 2026-11-29)" [VERIFIED: MILESTONES.md:3-15] — gate line "2 phases (119–120), 2 plans · gate 2829 tests / 0 documented failures · zero new dependencies, zero new server routes, zero schema change"; highlight bullets: SF-01/02 honest sweep throw path, SF-03 D-06 race dead, PK-01/02 picker `.pk`/`.selbox` pattern, one Instance-Roles tab family, the false permission-hint fix (ownerImmune rewording), the inherited v3.5 human-verification debt paid. Known-gaps line names the R-16 parks family + 260 unformatted files. `PROJECT.md` §"Milestone v3.13" (line 29) is the co-source per REL-01.

### 3. `test/release-identity.test.mjs` design

Precedents for reading manifests with zero deps [VERIFIED: files cited]:

- `test/dependencies.test.mjs:41` — `import pkg from '../package.json' with { type: 'json' };` (import attributes — modern, this suite's own style)
- `test/catalogue.test.mjs:419` — `JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))`

Recommended minimal shape (one test, three surfaces):

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import pkg from '../package.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '..');
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const firstHeading = changelog.match(/^## \[([^\]]+)\]/m)?.[1];

test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(pkg.version, '3.13.0');
  assert.equal(lock.version, pkg.version, 'package-lock.json root version must match package.json');
  assert.equal(lock.packages[''].version, pkg.version, 'package-lock.json packages[""].version must match package.json');
  assert.equal(firstHeading, pkg.version, 'CHANGELOG first ## [ heading must match package.json');
});
```

**Mutation points making it disprovable** (SC 2 — each one alone turns it red): (a) `package.json` version, (b) lock root `version`, (c) lock `packages[""].version`, (d) CHANGELOG first `## [` heading. Because the lockfile split-brain already exists today (3.12.0 vs 3.6.0), asserting equality of all four surfaces is genuinely load-bearing, not decorative — the pre-fix tree fails this test on field (c). Record the red run per SC 2 by mutating exactly one field, running `node --test test/release-identity.test.mjs`, capturing output in the phase VERIFICATION, reverting.

Note: the CHANGELOG entry commit (D-121-4 commit 1) precedes the test commit (commit 2), so the test is green on arrival as locked.

### 4. Archive mechanics — the exact 13 paths

Dir names on disk [VERIFIED: `ls .planning/phases/` this session]; mapping matches ROADMAP's milestone phase lists (v3.7 = 106–108, v3.8 = 109–110, v3.9 = 111–113, v3.10 = 114–115, v3.11 = 116–117, v3.12 = 118) [VERIFIED: v3.13-ROADMAP.md:3-11]:

| Source dir (`.planning/phases/`) | Destination |
|---|---|
| 106-team-mapping-mapping-edit-backend | `.planning/milestones/v3.7-phases/` |
| 107-mappings-spa-sections-tables-edit-usage-log | v3.7-phases |
| 108-restore-probing-run-attribution-closeout | v3.7-phases |
| 109-governance-perm-t-unification-client-only | v3.8-phases |
| 110-docs-test-housekeeping | v3.8-phases |
| 111-backup-console-detailing-client-only | v3.9-phases |
| 112-settings-unification-client-only | v3.9-phases |
| 113-housekeeping-fold-in | v3.9-phases |
| 114-baseline-zero-r16-reframe | v3.10-phases |
| 115-lint-exit-zero | v3.10-phases |
| 116-table-detailing-sweep | v3.11-phases |
| 117-members-pending-invites-conversion | v3.11-phases |
| 118-test-stability-polish | v3.12-phases |

**Destination-dir existence audit [VERIFIED: `ls .planning/milestones/`]:**
- Exists already: `v3.7-phases`, `v3.8-phases`, `v3.9-phases`, `v3.13-phases` (holds 119, 120 — correctly excluded from any mv)
- **Does NOT exist: `v3.10-phases`, `v3.11-phases`, `v3.12-phases`** → the plan must `mkdir -p .planning/milestones/v3.10-phases v3.11-phases v3.12-phases` **before** the `git mv` batch (`git mv` requires the destination directory to exist for cross-directory moves).
- 121's own dir (`121-release-identity-archive-hygiene-park-classification`) is correctly excluded — it stays in `.planning/phases/` for this phase's lifetime.

**101–105 byte-identity re-verified TODAY** [VERIFIED: `diff -rq` ×5, all silent, this session]:

```
101-mappings-backend-routes-funnels            → silent
102-mappings-spa-entra-id-mappings-page        → silent
103-restore-source-refactor-extract-the-shared-ladder → silent
104-restore-source-backend-source-param-probe-route   → silent
105-restore-source-spa-oidc-linking-docs              → silent
```

The tree has moved since `b4774cb1` but the copy in `v3.6-phases` is still identical — the deletion commit is safe. Record the silent `diff -rq` output in the phase SUMMARY per D-121-2. Deletion: `git rm -r` on the five dirs (one commit per D-121-1).

**Rename-detection proof command (SC 3):** `git log --diff-filter=R --name-status -1` on the mv commit — expect 13 `R100` rows. `git mv` of whole directories registers each file as a rename; the `R100` shape is what the earlier v3.6 copy-archive failed to produce.

### 5. `phases clear` behaviour — ⚠ critical nuance (ARC-03)

Read from gsd-core source [VERIFIED: ~/.config/opencode/gsd-core/bin/lib/milestone.cjs:1196-1272]:

- `cmdPhasesClear` reads **every directory in `.planning/phases/`** and filters only sentinel dirs (`isSentinelPhaseDir`, phase-id.cjs:653). There is **no exclusion of the current phase's own directory**.
- Without `--confirm`: refuses with `phases clear would delete N phase directories. Pass --confirm to proceed.` — a **safe, non-destructive probe** that reports N.
- With `--confirm`: **moves** each non-sentinel dir into `milestones/<version>-phases/` (or `archived-YYYYMMDD-phases` if the live STATE milestone scope is not COMPLETE).
- Guards: refuses if uncommitted changes exist in phase dirs (unless `--force`).

**Consequence:** after the 13 mv + 101–105 deletion, `.planning/phases/` contains exactly one dir — 121's own — so `phases clear --confirm` would report `{"cleared": 1}` and *would relocate phase 121's own dir into a dated archive folder*. The SC-3/ARC-03 string `{"cleared": 0}` is achievable **only** when zero non-sentinel dirs exist, i.e. after 121's own dir has been archived at phase close. Planner options (flag as checkpoint if unsure):
1. (Recommended) Satisfy ARC-03's *intent* mid-phase with the dry probe: `gsd_run … phases clear` (no `--confirm`) reporting "would delete 1 phase directory" + `ls .planning/phases/` showing only 121's dir — recorded as the positive proof that no stale milestone directory remains; defer the literal `{"cleared": 0}` run to phase close/milestone tooling.
2. Run `phases clear --confirm` only after the orchestrator has archived 121's dir.

Never run `--confirm` mid-phase — it would move 121's own planning artifacts.

### 6. `milestone.lock` — who writes it, when deletion is safe

[VERIFIED: gsd-core bin/lib/milestone-lock.cjs + state.cjs:4720-4727 + phase.cjs:4132]

- Current lock content: `{"phase": "100", "session": "…ses_dfd292…", "pid": 671936, "updated_at": 1795635988339}` — a stale claim from phase 100 (dead pid). [VERIFIED: cat .planning/milestone.lock]
- **Write points:** `claimMilestonePhase` is called at **`begin-phase`** (state.cjs:4727 — "begin-phase is the claim point") and heartbeat-refreshed on advance-plan against the claimed phase; `releaseMilestonePhase` runs at phase completion (phase.cjs:4132). It is **not** written on arbitrary state changes.
- Liveness is age-based only: TTL = 4 h (MILESTONE_LOCK_TTL_MS). The phase-100 claim is long expired, so no tooling will warn or conflict on it; nothing rewrites it unless a new `begin-phase` runs.
- **Execution-time hazard:** `begin-phase` for phase 121 itself (orchestrator step before/at execution) will **overwrite the lock with a live phase-121 claim**. The executor must therefore, at the ARC-04 task: read the lock; if it still names phase 100 → `git rm .planning/milestone.lock` (commit per D-121-1). If `begin-phase` already replaced it with a phase-121 claim, the stale phase-100 record is already gone — record that and do NOT delete the live claim file. Deleting a live claim mid-phase is what must be avoided; deleting the expired phase-100 record is always safe (advisory file, warn-not-block, TTL 4 h).

### 7. Park classification targets — real coordinates and candidate code paths (read-only)

**Park A — `test/backup-routes.test.mjs`** [VERIFIED: file read]:
- Header block lines **25–48** (`KNOWN FLAKE (R-16 …)`); header cites `~:508` — **stale**.
- Real target: test at line **534**: `test('restore upload: a re-uploaded instance archive publishes as uploaded-<name>, previews like any run; invalid bytes and bad names refuse keyed; no restore role refuses', …)` (header comment block for it at 529–533). Correction: `~:508` → `:534`.
- Code path exercised: `POST /api/backup/restore/upload` route, **server.js:10927–10979**. Deterministic-path analysis: the route's catch (server.js:10971–10977) is **honest** — keyed `400 restoreUploadInvalid` for restore-coded errors, `413 uploadTooLarge`, and a final `logWarn('restore archive upload failed: …')` + keyed `500 restoreUploadFailed` (10972–10973). No Phase-119-style silent swallow found in this route. Candidate conclusion for the verdict: *deterministic path: non — absence documentée* (unless the classifier's deeper read of `uploadBinary`/`streamVerifyArchive` finds one); disposition: documented closure Phase 125. Note also `runBackupSchedulerPass` (server.js:4097) — the Phase 119 precedent — already fixed; not a candidate here.

**Park B — `test/governance.test.mjs`** [VERIFIED: file read]:
- Header block lines **1–11**; cites `~line 242` + the name "operator-workspaces-members … returns members and active reassign targets".
- **Nuance the classifier must state honestly:** line **242** falls inside the test starting at **197** (`'delete with full dispositions → 200; memberships moved/dropped; …'`, spans 197–~251); but the *test name quoted in the header* ("GET /api/auth/operator/workspaces/:id/members returns members and active reassign targets") is the test at **253**. The header is internally inconsistent: the recorded line belongs to test-197 while the quoted name belongs to test-253. Per D-121-3/CONTEXT the correction target is ":242 → inside the test starting :197" — the header fix should correct the coordinates and may note the name mismatch in the same one-line verdict.
- Code path exercised: governance delete endpoint `/api/auth/operator/workspaces/:id/delete`, **server.js:~12130–12144** — `db.tx` (12136) deleting memberships/invites/workspaces rows; audit rows in the same tx (rollback discipline pinned by the sibling test at governance.test.mjs:463). No swallowed catch found on this path; failure under load would surface as a non-200 response. Candidate conclusion: *absence documentée*; disposition: documented closure Phase 125.

**Park C — `test/locale-registry-fixture.test.mjs`** [VERIFIED: file read]:
- Header block lines **1–13**; real target: scan-gate test at line **161**: `test('the i18n scan gate reports zero findings across the fixture lifecycle', …)` — imports `scripts/i18n-scan.mjs` dynamically (162) and asserts `report === 0 || undefined || null` (164).
- Code path: `scripts/i18n-scan.mjs` — pure fs/regex scanning; `main()` at 1608, CLI exit at 1681. The failure mode recorded was full-suite-load only; the scan itself is deterministic — no caught-and-swallowed throw found in the scan path. Candidate conclusion: *absence documentée* (contention, not code); disposition: documented closure Phase 125.
- ⚠ Do not edit `scripts/i18n-scan.mjs` — its repair is Phase 122 (SCN-01..03).

**Header-edit style precedent:** `test/backup-scheduler.test.mjs:198` (v3.12/119) — annotation added to a header comment without rewriting the record; and WINDOWS.md:206 shows the F1 closure-row shape Phase 125 will lift. The three header edits are comment-only (no test logic change) — safe under the "no `src/`/`server.js` change" constraint, and `test/` edits are allowed (three named files, nothing else).

### 8. Annotation target — `milestones/v3.13-ROADMAP.md` + tag hashes

- **v3.13 tag:** `git cat-file -t v3.13` → `tag` (annotated) [VERIFIED]; tag object id `3f58550c3350c546f83b6946242439926e214ff7`; dereferenced commit `4385939486e8c212a62cd29d05ee2fb447143d4f` — subject `docs(v3.13): PROJECT.md evolution + retrospective for the shipped milestone`. SC 5's "git rev-parse v3.13 unchanged" refers to the **tag object id** (what `rev-parse` prints for an annotated tag): `3f58550c…`.
- **Placement:** near the top of `milestones/v3.13-ROADMAP.md`. The file already carries the exact precedent to imitate: the italic `*(Corrected 2026-11-29 at milestone close: this line was written as "data-a 635 / data-v 94" and "2836". … Annotated rather than silently rewritten …)*` paragraph directly under the Constraints line [VERIFIED: v3.13-ROADMAP.md:21-24]. The new annotation states: the milestone shipped as code tagged `v3.13` while `package.json` still read `3.12.0` (CHANGELOG entry created retroactively in Phase 121); cite commit `4385939…`; tag not re-pointed.
- The v3.13 roadmap header lists ✅ milestones down to v3.6 — untouched by this phase.

### 9. PROJECT.md purge — the three dead entries located

[VERIFIED: grep/read PROJECT.md this session]

| Dead entry | Location | Disposition (per ARC-05/line 1258) |
|---|---|---|
| "Older backlog: searchable token-chip pickers, 56-02 e2e spec failures, Phase 57 mobile layout follow-up" | **PROJECT.md:233** (inside the shipped v3.2 milestone `<details>` block) | 56-02 → closed v3.2 · chip-input → superseded by v3.13's `.pk` rows (Phase 120) · Phase 57 → grep-verified dangling |
| "Open backlog item: Phase 999.1 (Phase 65 UAT Test 11 — exports in MS Project)." | **PROJECT.md:539** (inside the v2.3 milestone section) | 999.1/Phase 57 reference resolves to nothing (grep-verified dangling) |
| 56-02 mentions in v2.2/v3.5 records | PROJECT.md:334, 1313 | historical narrative inside shipped-milestone records |

⚠ **Tension to flag:** the entries live inside *shipped-milestone historical records* (`<details>` blocks marked SHIPPED), and the repo's own discipline is **annotate-not-rewrite** (D-119-6). "Purge with a one-line disposition" (ARC-05, BK-05) is the owner-locked shape, but the plan should implement it as *remove the stale forward-looking backlog line and leave the disposition line in its place* — not as rewriting the surrounding historical prose. If the executor finds the lines are load-bearing context inside a shipped record, insert the disposition adjacent rather than deleting context. (Planner may treat this as a checkpoint-worthy interpretation.)

## Architecture Patterns

### Operation flow (per D-121-6)

```
REL:  [CHANGELOG 3.13.0 entry] + [npm version 3.13.0 --no-git-tag-version]  → commit 1
      [test/release-identity.test.mjs] (+ record one red mutation run)     → commit 2
      [annotation in milestones/v3.13-ROADMAP.md]                          → commit 3
ARC:  mkdir v3.10/11/12-phases → 13 × git mv                               → commit 4 (R100 proof)
      silent diff -rq ×5 (recorded) → git rm -r 101..105                   → commit 5
      milestone.lock: read → delete stale phase-100 record                 → commit 6
PURGE:PROJECT.md three entries + disposition lines                          → commit (in commit 4-6 group or its own)
PARK: read code → verdicts → phase dir report + 3 test-header edits         → commit(s)
VERIFY: node --test (2829 baseline) · git diff --exit-code src server.js · git rev-parse v3.13 unchanged
```

### Anti-Patterns to Avoid
- **Running `phases clear --confirm` mid-phase** — relocates 121's own planning dir into a dated archive folder (see §5).
- **Deleting a *live* phase-121 milestone.lock** — only the stale phase-100 record is the target (§6).
- **`cp` instead of `git mv`** — destroys R100 rename detection (the v3.6 mistake this phase exists to fix).
- **Re-pointing the v3.13 tag** — SC 5 requires `git rev-parse v3.13` unchanged (`3f58550c…`).
- **`3.14.0` anywhere in the release surfaces** — SC 1 asserts the string appears in none of package.json/lock/CHANGELOG.
- **Editing test logic while correcting park headers** — comment-only edits; Phase 124 reformats these files.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Version bump across 3 manifest fields | sed/manual edits of package.json + lock | `npm version 3.13.0 --no-git-tag-version` | heals the existing 3.6.0/3.12.0 lock split-brain atomically [VERIFIED §1] |
| Archive move + rename proof | cp + manual notes | `git mv` + `git log --diff-filter=R --name-status` | R100 for free |
| Byte-identity proof | ad-hoc checksums | `diff -rq` (silent = pass) | repo precedent (v3.6 audit) |
| Phase-dir hygiene | custom find/delete | `phases clear` dry form + `ls` | tooling already guards sentinels/uncommitted changes |

## Common Pitfalls

### Pitfall 1: `phases clear --confirm` relocates the current phase's dir
Covered in §5 — the single most likely way this phase breaks itself. **Warning sign:** output `{"cleared": 1}` or a new `milestones/archived-<date>-phases/` folder.

### Pitfall 2: milestone.lock resurrected by begin-phase
Covered in §6 — the executor may find a *fresh phase-121 claim* where the phase-100 stale record was. Distinguish before deleting.

### Pitfall 3: lockfile split-brain predates the bump
`package-lock.json` root = 3.12.0 but `packages[""]` = **3.6.0** today [VERIFIED: package-lock.json:3,10]. The release-identity test must assert all three fields equal (it fails on the pre-fix tree — that is evidence it is disprovable, not a bug).

### Pitfall 4: `npm version` without `--no-git-tag-version` in a dirty tree
Would fail on uncommitted changes or create a version commit + tag — violating D-121-4/D-121-1 commit discipline and SC 5's unchanged tag. Always run with the flag [CITED: docs.npmjs.com npm-version: "Setting this to false results in no commit being made at all"].

### Pitfall 5: mkdir before mv
`git mv dir dest/` fails if `dest/` doesn't exist — v3.10/11/12-phases must be created first (§4).

### Pitfall 6: CHANGELOG dash style
The repo uses spaced em-dashes (`—`) in headings and an en-dash in phase ranges (`119–120`) — a hyphen (`-`) fails SC 1's byte-style match with `## [3.12.0] — 2026-11-29 — …` [VERIFIED: CHANGELOG.md:9].

## Code Examples

### The 13-move batch
```bash
mkdir -p .planning/milestones/v3.10-phases .planning/milestones/v3.11-phases .planning/milestones/v3.12-phases
cd .planning
git mv phases/106-team-mapping-mapping-edit-backend              milestones/v3.7-phases/
git mv phases/107-mappings-spa-sections-tables-edit-usage-log    milestones/v3.7-phases/
git mv phases/108-restore-probing-run-attribution-closeout       milestones/v3.7-phases/
git mv phases/109-governance-perm-t-unification-client-only      milestones/v3.8-phases/
git mv phases/110-docs-test-housekeeping                         milestones/v3.8-phases/
git mv phases/111-backup-console-detailing-client-only           milestones/v3.9-phases/
git mv phases/112-settings-unification-client-only               milestones/v3.9-phases/
git mv phases/113-housekeeping-fold-in                           milestones/v3.9-phases/
git mv phases/114-baseline-zero-r16-reframe                      milestones/v3.10-phases/
git mv phases/115-lint-exit-zero                                 milestones/v3.10-phases/
git mv phases/116-table-detailing-sweep                          milestones/v3.11-phases/
git mv phases/117-members-pending-invites-conversion             milestones/v3.11-phases/
git mv phases/118-test-stability-polish                          milestones/v3.12-phases/
```
Proof: `git log --diff-filter=R --name-status -1` → 13 × `R100` (record in phase SUMMARY).

## State of the Art

| Old Approach | Current Approach | Impact |
|---|---|---|
| lockfile `packages[""]` stale at 3.6.0 (split-brain) | `npm version` heals both fields | REL-02 satisfied mechanically |
| v3.6 copy-archive (5 duplicate dirs) | `git mv` + R100 proof | this phase's ARC-01 |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The ARC-05 purge interpretation (remove forward-looking backlog line, leave disposition in place, don't rewrite shipped-record prose) matches owner intent | §9 | Minor wording drift in PROJECT.md; recoverable |
| A2 | The dry `phases clear` probe + `ls` satisfies ARC-03's intent mid-phase (literal `{"cleared": 0}` deferred to phase close) | §5 | SC 3 checker may insist on the literal command; needs planner/user ruling |
| A3 | Park candidate conclusions ("absence documentée") will hold after the classifier's deeper read | §7 | A found deterministic path flips disposition to INSERTED 121.1 — which the roadmap already provides for |

## Open Questions

*(All resolved 2026-11-29 during planning. Q1: resolved via the dry-probe interpretation (A2) adopted by Plan 121-02 Task 3 — VALIDATION.md encodes it, `{"cleared": 0}` deferred to post-milestone. Q2: resolved by the Plan 121-03 header verdict stating both the corrected line (:197 test) and the :253 name-mismatch — no re-opening. Q3: resolved by Plan 121-02 Task 3's §6 conditional — live phase-121 claim left alone, stale phase-100 record deleted only if present.)*

1. **ARC-03 literal wording vs tool reality** — SC 3/ARC-03 demand `phases clear --confirm` → `{"cleared": 0}`; the tool counts 121's own dir. Recommendation: dry-probe proof mid-phase (A2) — confirm with user at plan review if the SC checker is strict. **(RESOLVED — Plan 121-02 adoption)**
2. **Governance header inconsistency** — recorded line (:242) and quoted test name (test at :253) disagree; locked decision says correct ":242 → inside the test starting :197". The one-line verdict should state both facts; no re-opening needed. **(RESOLVED — Plan 121-03 header verdict states both facts)**
3. **Has begin-phase for 121 already run?** The lock still says phase 100 today; if the orchestrator's begin-phase runs before the executor, ARC-04's delete target won't exist — handled by the conditional in §6. **(RESOLVED — Plan 121-02 §6 conditional)**

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | test runner, npm version | ✓ | 24.21.0 | — |
| npm | `npm version` | ✓ | 11.19.0 | — |
| git | mv/tag/rev-parse | ✓ | repo git | — |
| gsd-tools (`gsd_run`) | commit/query seams | ✓ | gsd-core bin | — |

No missing dependencies.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test + node:assert/strict (built-in, zero deps) |
| Config file | none needed (matches suite convention) |
| Quick run command | `node --test test/release-identity.test.mjs` |
| Full suite command | `npm test` (2829 tests, `--test-concurrency=2` unchanged) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REL-01 | CHANGELOG first heading = `[3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` | unit (in release-identity test) | `node --test test/release-identity.test.mjs` | ❌ Wave 0 (created in phase) |
| REL-02 | package.json + both lock fields = 3.13.0 | unit (same file) | `node --test test/release-identity.test.mjs` | ❌ Wave 0 |
| REL-03 | surfaces agree / diverge→red | unit + recorded mutation run | mutate one field → `node --test test/release-identity.test.mjs` (expect red) → revert | ❌ Wave 0 |
| REL-04 | annotation present, tag unchanged | shell assert | `git rev-parse v3.13` == `3f58550c3350c546f83b6946242439926e214ff7` | manual (record output) |
| ARC-01 | 13 R100 renames into 6 destinations | shell assert | `git log --diff-filter=R --name-status -1` (13 R100 rows) | manual (record) |
| ARC-02 | 101–105 absent; diff -rq was silent | shell assert | `ls .planning/phases/` + recorded diff output | manual (record) |
| ARC-03 | no stale milestone dir in phases/ | shell probe (dry form) | `gsd_run … phases clear` (no --confirm) → "would delete 1" + `ls` | manual (see A2) |
| ARC-04 | stale lock gone | fs check | `cat .planning/milestone.lock` (phase-100 record absent) | manual |
| ARC-05 | 3 entries purged + dispositions | grep | `grep -n "56-02 e2e spec failures\|999.1" .planning/PROJECT.md` shows dispositions only | manual |
| PARK-01..02 | verdicts + corrected coordinates | read/grep | headers cite `:534` / inside-`:197` / `:161`; verdict lines present | manual |
| Constraint | no product code change | shell assert | `git diff --exit-code src server.js` (phase scope) | manual |

### Sampling Rate
- **Per task commit:** `node --test test/release-identity.test.mjs` (once it exists) or the relevant shell assert
- **Per wave merge:** `npm test` (full 2829 baseline must stay green — this phase must not move the count; comment-only test edits add no tests)
- **Phase gate:** full suite green + all recorded shell proofs before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `test/release-identity.test.mjs` — created in-phase (commit 2 per D-121-4); it IS the phase's automated gate
- No framework install needed

## Security Domain

**Applicability: none of the ASVS V2–V6 categories are exercised** — this phase writes records, moves planning files, and reads code; no routes, no auth surfaces, no crypto, no new input handling. The only security-adjacent item: the restore-upload route read during park classification is read-only (no edits allowed under the standing constraint). `security_enforcement` finding: no applicable threats; the park classification must not alter server.js even if it finds a defect (disposition routes the fix to INSERTED 121.1).

## Sources

### Primary (HIGH confidence)
- Repo reads this session: CONTEXT.md, ROADMAP.md:54-84, REQUIREMENTS.md (REL/ARC/CAR/SCN/FMT/E2E/PARK), MILESTONES.md:3-15, PROJECT.md, CHANGELOG.md:1-40, v3.13-ROADMAP.md:1-30, WINDOWS.md:200-215, package.json, package-lock.json, three park test files, server.js:10920-10979 & 12128-12144, scripts/i18n-scan.mjs exports
- Empirical: `npm version 3.13.0 --no-git-tag-version` on copies of this repo's manifests (npm 11.19.0); `diff -rq` ×5 (silent); `git cat-file -t v3.13` / rev-parse; `ls` of phases/ and milestones/
- gsd-core source: bin/lib/milestone.cjs:1196-1272 (`phases clear`), bin/lib/milestone-lock.cjs (TTL, claim/release), bin/lib/state.cjs:4720-4727 (begin-phase claim point), bin/lib/phase.cjs:4132 (release point), bin/lib/phase-id.cjs:653-658 (sentinel predicate)

### Secondary (MEDIUM confidence)
- [CITED: docs.npmjs.com/cli/v11/commands/npm-version] — --no-git-tag-version semantics, preversion/postversion hook order

## Metadata

**Confidence breakdown:**
- Release identity mechanics: HIGH — empirically verified on repo manifests
- Archive mapping/identity: HIGH — read from disk this session
- GSD tooling behaviour (phases clear, milestone.lock): HIGH — read from installed gsd-core source
- Park code-path candidates: MEDIUM-HIGH — routes read, but the classifier's final verdict is the phase's own work

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 (repo-state claims valid until the tree moves again — re-run `ls`/`diff -rq` checks at execution time)
