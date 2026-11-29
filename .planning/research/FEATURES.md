# Feature Research — v3.14 Backlog Debt Clearance

**Domain:** Housekeeping / debt-closure milestone on a shipped product (no new capability)
**Researched:** 2026-11-29
**Confidence:** HIGH — every claim below was measured against the working tree, not inferred

---

## Framing: what "feature" means here

This milestone ships no user-visible behaviour. The deliverable of each workstream is a
**state of the repository that can be observed and disproved**. So the usual
table-stakes/differentiator axis shifts meaning:

- **Table stakes** = the observable end-state. If it is missing, the debt is not closed,
  whatever the commit message says.
- **Differentiator** = the *evidence trail* that makes the end-state trustworthy to a
  future reader (a bisectable commit, a pinned count that survived, a coordinate that
  still resolves). This is where a debt milestone earns or loses its reputation.
- **Anti-feature** = something that reaches the same green signal without paying the debt.
  In this milestone the anti-feature class is unusually dangerous because every target is
  *a command that prints green*, and green is cheap to fake.

Verified baseline for all three workstreams (measured 2026-11-29, clean tree, branch `main`):

| Fact | Measured value |
|------|----------------|
| `package.json` version | `3.12.0` |
| `package-lock.json` root version | `3.12.0` (line 3) |
| CHANGELOG top entry | `## [3.12.0] — 2026-11-29` (no `3.13.0`, no `Unreleased` section) |
| Version surfaced in app UI / API | **none** (`server.js`, `src/`, `index.html` carry no app-version string) |
| Unarchived phase dirs in `.planning/phases/` | **18** (`101`–`118`) |
| `milestones/v3.7-phases` … `v3.12-phases` | **do not exist** (6 folders to create) |
| `milestone.lock` | present, `{"phase":"100", "pid":671936, "updated_at":1795635988339}` — stale since phase 100 (2026-11-25) |
| `npx prettier --check .` | **exit 1**, `260 files` |
| Zone split | test **167** (160 suites + 7 helpers) · src **43** · e2e **20** · rest **30** |
| Pin assertions | `test/i18n-shell.test.mjs:332` and `test/i18n-toast.test.mjs:285` both assert `data-a 634 / data-v 95 / data-r 64` |
| Baseline suite | 2829 tests / 0 documented failures |

---

## Workstream 1 — Release & archive bookkeeping (BK-01…BK-05)

### Table Stakes

| Item | Observable definition of done | Complexity | Notes |
|------|-------------------------------|------------|-------|
| **BK-01 — retroactive `3.13.0` CHANGELOG entry** | `CHANGELOG.md` carries `## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` immediately above the `3.12.0` heading, in the house format (`N phase(s) (119–120). Highlights:` + bullets), covering SF-01/02/03 and PK-01/02/03 | LOW | Content source of record is `MILESTONES.md:1-13` + `PROJECT.md:29-59` (shipped bullets, D-119-1…6, D-120-1…8). No new research needed. Date must be the **ship date** (2026-11-29), not today. |
| **BK-02 — `package.json` bump to `3.13.0`** | `package.json:3` reads `3.13.0` **and** `package-lock.json:3` (root `version`) reads `3.13.0` — both, from one operation | LOW | `npm version 3.13.0 --no-git-tag-version` writes both. Hand-editing `package.json` alone leaves a split-brain lockfile — the classic half-bump. No UI surface to update (verified: zero version strings in `server.js`/`src/`). |
| **BK-03 — stale `milestone.lock` cleaned** | `.planning/milestone.lock` no longer exists; no process holds it | LOW | Contents point at phase `100` / pid `671936` from 2026-11-25. Delete, do not re-point. |
| **BK-04 — phases 106→118 archived** | `.planning/phases/` contains no `106`–`118` directories; `milestones/v3.7-phases`…`v3.12-phases` each exist and hold their phases (106–108 → v3.7, 109–110 → v3.8, 111–113 → v3.9, 114–115 → v3.10, 116–117 → v3.11, 118 → v3.12) | **MEDIUM** | Six destination folders must be **created** — they have never existed, unlike `v3.5-phases` / `v3.6-phases` / `v3.13-phases`. Must be `git mv`, not `cp` (see differentiator). |
| **BK-05 — dead `Active` entries purged** | `PROJECT.md` §Active no longer lists: 56-02 e2e specs (closed in v3.2), the 999.1 / Phase 57 reference (resolves to nothing), chip-input picker (covered by v3.13) | LOW | Three entries, three different dispositions — see differentiator. Note `PROJECT.md:1313` (Context → "Known deferred items") still names 56-02 independently; the requirement scopes to §Active only. |

### Differentiators

| Item | Value proposition | Complexity | Notes |
|------|-------------------|------------|-------|
| **Archive by `git mv` + a byte-identity proof** | The archive is only trustworthy if a reader can tell the files were *moved*, not *copied and edited*. `git status` clean after the move, file count identical per folder, and history follows the path | LOW | **Load-bearing finding:** `.planning/phases/101-…105-…` are byte-identical duplicates of `.planning/milestones/v3.6-phases/101-…105-…` (`diff -rq` silent on all five). The v3.6 archive was done with **copy**; v3.5 was done with **move** (`git log --diff-filter=D` shows `96`–`100` deleted). Following the v3.6 precedent silently reproduces the bug. |
| **A recorded decision on the 101–105 duplicates** | 18 dirs are unarchived, not 13. Either BK-04 absorbs them (delete the duplicates, since `v3.6-phases` already holds them) or explicitly excludes them with a reason | LOW | Without this line, the next housekeeping milestone re-discovers the same 5 directories. This is the single cheapest credibility win in the workstream. |
| **CHANGELOG entry dated to the ship day and marked retroactive** | A `3.13.0` entry dated 2026-11-29 sitting under a milestone that shipped on 2026-11-29 is honest; one dated the day the debt was paid rewrites history | LOW | Matches the project's standing `annotate-not-rewrite` discipline (`PROJECT.md:59`, D-119-6). |
| **Each purged backlog entry leaves a one-line disposition** | "56-02 → closed v3.2", "999.1/Phase 57 → resolves to nothing (grep-verified)", "chip-input → superseded by v3.13 `.pk` rows". The *why* survives the deletion | LOW | `PROJECT.md:233` (the v3.2 planning record) is the only surviving trace of the chip-input item — deleting the §Active line without a disposition loses the last thread. |
| **Version verified from two readers** | `node -p "require('./package.json').version"` **and** `node -p "require('./package-lock.json').version"` both print `3.13.0` | LOW | Turns "I bumped it" into a checkable claim. |

### Anti-Features

| Anti-feature | Why it looks like progress | Why it is not | Do instead |
|--------------|---------------------------|---------------|------------|
| **Bumping to `3.14.0`** | "The repo is at 3.12, the milestone is v3.14, so bump to 3.14" | The debt is a **missing 3.13.0 release record**, not a forward version. `3.14.0` erases the release that actually shipped and falsifies the CHANGELOG sequence | Set `3.13.0`; v3.14 gets its own bump when v3.14 ships, per the standing pattern |
| **Writing the 3.13.0 entry from the roadmap goal text** | The roadmap is right there and already summarises the milestone | The roadmap states intent; the CHANGELOG must state what shipped. Reusing goal prose imports claims that were amended during execution (e.g. PK-03's "zero server diff" became two additive read-only fields) | Write from `MILESTONES.md` + `PROJECT.md` §Milestone v3.13 — the shipped record |
| **Backfilling 3.13.0 *and* tidying 3.11/3.12 while in the file** | "I'm already in CHANGELOG.md" | Silent rewrite of shipped records; the milestone's own charter is zero behaviour change | Touch only the insert point above `3.12.0` |
| **Creating a git tag / GitHub release for 3.13.0** | Feels like completing the release | Out of scope — the requirement is a file-level record. Tagging publishes a release object nobody asked for | `--no-git-tag-version` |
| **Deleting the phase dirs instead of archiving** | `.planning/phases/` becomes clean; `ls` looks right | Destroys the verification reports, CONTEXT and RESEARCH that every later milestone cites (`110-VERIFICATION.md`, `119-VERIFICATION.md` are load-bearing references) | `git mv` into the milestone folder |
| **Archiving by `cp` then deleting later "when safe"** | Produces the correct-looking tree in one commit | Exactly the v3.6 failure mode: duplicates survive, and the next audit counts 18 unarchived dirs again | `git mv` in one commit |
| **Leaving 101–105 alone because "the milestone said 13"** | Literal scope compliance | The 5 duplicates are already archived *and* still present; leaving them means `git mv` of 106–118 while 5 phantom dirs remain, so `.planning/phases/` never reaches zero | Absorb or explicitly exclude, with a written decision |
| **Re-pointing `milestone.lock` to phase 121** | "The lock should track the current phase" | The lock is a session-mutex artifact, not state. Re-pointing it recreates a stale lock for the next milestone to clean | Delete |
| **Purging backlog entries by deleting the lines** | `PROJECT.md` §Active shrinks; looks decisive | Every correction in this project's history is annotate-not-rewrite (`D-119-6`, `[v3.10: …]` brackets). Silent deletion makes "was this ever considered?" unanswerable | Delete from §Active, leave the disposition one-liner (differentiator) |
| **Purging 999.1 without grepping it** | The entry "resolves to nothing", so it must be safe | `PROJECT.md:539` carries a live Phase 999.1 reference inside the v2.4 record. Deleting the §Active line without confirming where else it appears risks a dangling cross-reference | Grep, then disposition |

---

## Workstream 2 — Prettier repo-wide (FMT-01…FMT-04)

### Table Stakes

| Item | Observable definition of done | Complexity | Notes |
|------|-------------------------------|------------|-------|
| **`npx prettier --check .` exits 0** | Exit code `0`, output `All matched files use Prettier code style!` | LOW | The single non-negotiable gate |
| **`.prettierrc.json` and `.prettierignore` byte-identical to `b11bf4d9`** | `git diff b11bf4d9 -- .prettierrc.json .prettierignore` is empty | LOW | Config: `printWidth 160, singleQuote, trailingComma all, arrowParens avoid`. Ignore: `dist, node_modules, package-lock.json, .planning, .gsd`. This is the anti-cheat proof — see anti-features |
| **FMT-01 — test zone commit** | One commit whose `--stat` touches only `test/**`; file count **167** (160 suites + 7 helpers) | MEDIUM | Largest zone. Includes all three R-16 park files |
| **FMT-02 — src zone commit** | One commit, only `src/**`; **43** files | MEDIUM | Client surface — pins live here |
| **FMT-03 — e2e zone commit** | One commit, only `e2e/**`; **20** files | LOW | Playwright specs + config |
| **FMT-04 — rest zone commit** | One commit, the remaining **30**: 11 root files (`server.js`, `mcp.js`, `db-adapter.mjs`, `domains.js`, `groups.js`, `mailer.js`, `webhook-ssrf.js`, `search-terms.mjs`, `vite.config.js`, `eslint.config.js`, `README.md`), 8 `export/*.js`, 5 `docs/*.md`, 3 `integrations/**`, 2 `scripts/*.mjs`, 1 `public/sw.js` | **MEDIUM** | Fewest files, biggest blast radius: `server.js` is ~14k lines and `public/sw.js` is contract-pinned (v2.7 Phase 74) |
| **Gates re-run between every zone** | After each of the four commits: suite `2829` pass / `0` fail, `npm run i18n:scan` clean, pins `data-a 634 / data-v 95 / data-r 64` unmoved | MEDIUM | The pins are asserted in **two** files (`i18n-shell.test.mjs:332`, `i18n-toast.test.mjs:285`) — a single green run covers both |
| **Zero semantic diff** | `git diff -w` per zone shows whitespace/line-break changes only; no identifier, string or assertion text altered | MEDIUM | Manual but cheap on 4 commits; the alternative (trust) is what the milestone exists to stop doing |

### Differentiators

| Item | Value proposition | Complexity | Notes |
|------|-------------------|------------|-------|
| **Zone order chosen by blast radius, `rest` last** | test → src → e2e → rest means the only semantically-live files (`server.js`, `mcp.js`, `db-adapter.mjs`) reformat after three proven-inert rounds. If a gate ever goes red, the suspect set is minimal | LOW | Matches the milestone's stated order; worth stating as a *reason*, not a habit |
| **Per-zone `git show --stat` file counts recorded** | 167 / 43 / 20 / 30 in the evidence, matching the census exactly. A zone that silently swallowed a file from another zone is visible | LOW | The four numbers sum to 260 — a self-checking contract |
| **Final `prettier --check .` re-run on a fresh clone-equivalent (`git stash`-clean) tree** | Proves the zero is a property of the commit, not of a dirty working directory | LOW | Cheap; kills the "it passed because I ran it after --write on a subset" failure |
| **Explicit statement that `package-lock.json` stays out** | It is prettier-ignored, so a lockfile reformat would be an out-of-scope diff | LOW | One line prevents a reviewer wondering why the lockfile did not move |
| **Park-coordinate re-derivation after FMT-01** | The `test/**` commit moves every line number the R-16 headers cite. Re-deriving and annotating them (or keying the parks on test names) keeps the park record resolvable | LOW | See the dependency section — this is the one cross-workstream obligation prettier creates |

### Anti-Features

| Anti-feature | Why it looks like progress | Why it is not | Do instead |
|--------------|---------------------------|---------------|------------|
| **Adding entries to `.prettierignore` until `--check .` passes** | Exit 0, 260 → 0 files, one-line diff | This is the purest anti-feature in the milestone: the debt is "260 files are not formatted", and ignoring them makes the number disappear without formatting anything. It also silently un-formats future files in those paths | Format all 260; config files stay byte-identical |
| **Relaxing `.prettierrc.json`** (`printWidth: 160` → `200`, dropping `trailingComma`) | Same exit 0, and arguably "more readable" | Changes the project's declared style to fit the files, rather than the files to fit the style. Every prior milestone's formatting is then off-spec | Keep the config; fix the files |
| **One `prettier --write .` commit** | Fastest path to green; a single tidy commit | Destroys bisectability across 260 files, collapses the four zone gates into one, and makes "did this touch behaviour?" unanswerable at the hunk level | Four zone commits |
| **`prettier --write` on `.planning/` or `package-lock.json`** | "Format everything" | Both are deliberately ignored (`.planning` is tooling-written; the lockfile is npm-owned). Reformatting them creates diffs that conflict with every future GSD tool write | Leave ignored paths alone |
| **Fixing a test that appears to break after reformatting** | The suite went red, so the test must be wrong | Prettier is semantically inert. A red gate after a reformat means either a pin string was reflowed or the run was contaminated — **the reformat is the suspect, never the assertion** | Stop, diff `-w`, re-run; never edit an assertion in a formatting commit |
| **Widening the pins instead of proving they held** | `634 → 633` "because the reformat reflowed one `data-a`" | There is no such mechanism — `data-a="…"` is an atomic string literal. A pin shift after a reformat means a real edit slipped into the commit | Revert the commit; redo the zone |
| **Reformatting `server.js` and `mcp.js` in the same commit as any real edit** | Bundling "while I'm here" fixes | Guarantees an unreviewable diff on the two largest files, and violates the charter ("may only be reformatted, never rewritten") | Format-only commit; any edit is a separate, later commit |
| **Re-running only the suite and skipping `i18n:scan` / pins** | Suite green feels sufficient | `i18n:scan` and the tree-wide `data-a/data-v/data-r` counts are the only mechanical guards over the SPA's markup-as-data contract. Prettier touches markup strings in `src/**` — that is exactly the zone where these gates matter | All three gates, every zone |
| **Serializing the test runner to stabilise the suite during formatting** | "The suite is flaky, so run it serially to get a clean gate" | This is R-20, parked three times with a measured justification (4m36 vs +60%). Adopting it as a side effect of prettier smuggles a rejected decision in through a housekeeping door | Keep `--test-concurrency=2`; treat a flake as a flake |

---

## Workstream 3 — R-16 parks (PARK-01…PARK-03)

### Table Stakes

| Item | Observable definition of done | Complexity | Notes |
|------|-------------------------------|------------|-------|
| **Each park reproduced ×20 in isolation** | 20 consecutive runs of the single test, alone, on a clean tree — `node --test --test-name-pattern="<name>" test/<file>.test.mjs` looped ×20 (the Phase-119 discipline, `119-VERIFICATION.md:59`) | MEDIUM | Not the whole file ×20, not the suite ×20. Isolation is the point: the family is defined as *full-suite load only* |
| **PARK-01 — `backup-routes` scheduler/restore-upload family** | ×20 isolated, recorded with the command and the result | MEDIUM | **Coordinate is stale.** `backup-routes.test.mjs:48` is a line inside the `KNOWN FLAKE` **header comment**, not an assertion. The real target is the test at **line 534**, `restore upload: a re-uploaded instance archive publishes as uploaded-<name>…` — and the header itself still cites `~:508`, which no longer resolves |
| **PARK-02 — `governance.test.mjs:242`** | ×20 isolated, recorded | MEDIUM | **Coordinate is stale and mis-named.** Line 242 is the `member_released` audit assertion inside the test at **line 197**, `delete with full dispositions → 200; …`. The R-16 record calls it "the operator-workspaces-members test" — **no test by that name exists** in the file; the nearest is the `GET …/members` test at line 253 |
| **PARK-03 — `locale-registry-fixture`** | ×20 isolated, recorded | MEDIUM | No line was ever recorded. The file has 5 tests; the flake record names "the i18n scan gate", i.e. the test at **line 161**, `the i18n scan gate reports zero findings across the fixture lifecycle`. Each run spawns a real `vite build` — expect this park to dominate the workstream's wall-clock |
| **Green → park closed with evidence; red → the real cause documented** | A written disposition per park: either "closed, ×20 green, command + date" or "reproduced, root cause = X, next step = Y" | MEDIUM | The requirement is deliberately two-sided. A red result that produces a *named cause* satisfies PARK-01..03; a green result that produces only a green log does not |
| **No test, assertion or runner-config change to achieve green** | `git diff` on the three test files shows only comments/annotations, zero assertion edits, zero `skip`, zero concurrency change | LOW | Diff-gated, same discipline as R-25 |

### Differentiators

| Item | Value proposition | Complexity | Notes |
|------|-------------------|------------|-------|
| **Parks keyed on test NAME, line numbers demoted to a hint** | Names survive reformatting; line numbers do not. Every coordinate in this family is currently wrong by 26–250 lines | LOW | This is the fix that makes the ×20 evidence reusable instead of disposable |
| **The ×20 runs executed *after* FMT-01 (test zone)** | The recorded line numbers then point at the final formatting. Running the parks first means the prettier commit silently invalidates the evidence it just produced | LOW | See dependency section — this is the ordering decision of the milestone |
| **`--test-name-pattern` output captured verbatim** | Proves isolation (1 test matched, 19 filtered) rather than asserting it | LOW | A run that silently matched 0 tests would otherwise look like a pass |
| **A per-park "why it cannot reproduce" sentence when green** | "Green ×20 in isolation is consistent with the load-contention hypothesis: the family only fails when sharing a process with the backup scheduler" | LOW | This is the difference between *closing* a park and *losing* it. Without the sentence, the next sighting re-opens the same investigation |
| **Cross-references updated in all three headers** | `backup-routes.test.mjs`, `locale-registry-fixture.test.mjs`, `governance.test.mjs` all cite the family; a closed park should say so in all three | LOW | Annotate-not-rewrite: the original `KNOWN FLAKE` block stays, a `[v3.14: CLOSED — …]` bracket is added (the `WINDOWS.md` F1 precedent) |
| **WINDOWS.md row per park** | The project's own park ledger gets the closure row, not just a phase summary | LOW | `WINDOWS.md` already carries the F1 row closed by 119-01; matching the shape keeps the ledger uniform |

### Anti-Features

| Anti-feature | Why it looks like progress | Why it is not | Do instead |
|--------------|---------------------------|---------------|------------|
| **"Green ×20, park closed" with no explanation** | The evidence table is full and every row says PASS | A flake that does not reproduce in isolation is *expected* to be green — that is the definition of the family. Closing on green alone records nothing and the park returns at the next full-suite sighting | Green + the contention sentence (differentiator) |
| **Running the whole file ×20 and calling it "isolation"** | 20 runs, 20 green, looks rigorous | Running the file reproduces the load conditions the flake needs — or, worse, passes and proves the opposite of what is claimed | `--test-name-pattern`, one test per run |
| **Running ×20 against the full suite** | Same shape, "even stronger" | Guarantees the contention family fires, and turns a known-flake into a "reproduced failure" that gets mis-scoped as a bug | Isolation only |
| **Marking the park closed by adding `skip` / `todo`** | Suite green, park gone | Silences a real assertion. The assertion is not wrong — the *load* is | Keep the test; close the record |
| **Adding retries (`--test-retries=2`) to reach green** | Standard flaky-test practice, and the suite goes green | Converts an honest intermittent failure into a hidden one, and contradicts the project's stated position that full-suite sightings are not regressions but must stay visible | No retries; document |
| **Serializing the runner (`--test-concurrency=1`)** | Directly targets the stated root cause (contention) | R-20 parked this three times with a measured cost (4m36 vs +60% serial) and a "flake too unreliable to justify" ruling. Adopting it here overrides a recorded decision without the owner | Leave serialization parked; it is not in PARK-01..03 |
| **Fixing the "real cause" pre-emptively** (e.g. rewriting the restore-upload poll, adding sleeps, bumping a timeout) | Shows initiative on a known flake | The requirement is *reproduce ×20 then close or document*. A speculative fix on a test that never reproduces in isolation cannot be verified and re-opens the same park with a new unknown | Reproduce first; a red result names the cause, then a decision is taken |
| **Widening an assertion so the flaky case passes** | Same green, one line | The `:198` widening in Phase 119 was legitimate because the missing code path was fixed underneath it. Widening without the fix underneath hides the gap | Assertions byte-identical; only annotations change |
| **Chasing the two *other* known transients** (`restore-overwrite` restore-lock family, `oidc-sso` port collision) | They are in `STATE.md`'s "Known transients" list right beside the parks | PARK-01..03 names exactly three parks. `STATE.md:74` lists five transients; two are outside the requirement | Scope to the three; note the others as observation-only |
| **Closing the parks by editing the flake-record comments to say "resolved"** | The record reads closed | Comment-only closure with no run behind it is the paperwork the v3.13 audit explicitly rejected ("closed with real-container evidence rather than paperwork", `PROJECT.md:7`) | Run first, then annotate |

---

## Feature Dependencies

```
[FMT-01 test zone commit]
    └──shifts line numbers in──> [PARK-01 / PARK-02 / PARK-03 coordinates]
                                      └──requires──> recorded by test NAME, not line

[BK-01 CHANGELOG 3.13.0]
    └──requires──> [MILESTONES.md v3.13 record]  (already exists)

[BK-02 version bump]
    └──requires──> [BK-01]  (a version with no changelog entry is a half-release)

[BK-04 archive 106–118]
    └──conflicts with──> [101–105 duplicates left in place]
    └──requires──> 6 destination folders created (v3.7…v3.12-phases do not exist)

[FMT-02 src zone]
    └──threatens──> [data-a 634 / data-v 95 / data-r 64 pins]
                       └──requires──> gates re-run before FMT-03 starts

[FMT-04 rest zone]
    └──threatens──> [public/sw.js contract pins]  (v2.7 Phase 74 sha256 pin)

[PARK-*] ──independent of──> [BK-01…BK-05]   (no shared files)
```

### Dependency notes

- **FMT-01 → PARK coordinates (the one hard ordering constraint).** All three park
  files are in the 167-file test zone, and prettier rewrites them: reformatting
  `test/governance.test.mjs` alone changes **115 lines**. Running the ×20 reproductions
  *before* FMT-01 produces evidence whose line numbers are wrong in the very next commit.
  **Recommendation: parks last.** The counter-argument (investigate on an unformatted tree)
  does not hold, because formatting is semantically inert and the ×20 baseline is taken on
  formatted code either way.
- **BK-01 → BK-02.** A `package.json` at `3.13.0` with no `3.13.0` heading in the CHANGELOG
  is the same debt in a new shape. They are one thought and should land together.
- **BK-04 conflicts with the 101–105 duplicates.** "Archive 106→118" is satisfiable while
  leaving 5 phantom directories that are already archived. The requirement as written does
  not forbid this, which is precisely why it needs an explicit decision.
- **FMT-02 threatens the pins.** `src/**` is where `data-a` / `data-v` / `data-r` markup
  strings live; the two pin assertions are the only mechanical guard. This is why the
  gates-between-zones requirement exists rather than a single final run.
- **FMT-04 threatens `public/sw.js`.** It is a single file in the rest zone carrying a
  v2.7 contract (sha256 pin, single `register` call site, `/sw.js` literal). Reformatting is
  allowed; any change to those literals is a STOP.
- **PARK-* is independent of BK-*.** No shared files, no shared gates. These can be
  sequenced freely — useful if the roadmap wants parallel-safe phases.
- **No workstream depends on a product-surface change.** Verified: zero version strings in
  `server.js` / `src/` / `index.html`, so BK-02 has no client or API consumer to update.

---

## MVP Definition (for a debt milestone: the must-ship set)

### Must ship — the milestone is not closeable without these

- [ ] **BK-01** — `## [3.13.0] — 2026-11-29` in CHANGELOG.md, above `3.12.0`
- [ ] **BK-02** — `package.json` **and** `package-lock.json` both `3.13.0`
- [ ] **BK-03** — `.planning/milestone.lock` gone
- [ ] **BK-04** — `.planning/phases/` holds no `106`–`118`; six `v3.7…v3.12-phases` folders exist and are populated
- [ ] **BK-05** — three dead `Active` entries gone, each with a disposition
- [ ] **FMT-01…04** — four zone commits, `prettier --check .` exit 0, config files byte-identical, suite/`i18n:scan`/pins green between each
- [ ] **PARK-01…03** — three ×20 isolated runs, each with a written disposition (closed-on-green-with-reason, or red-with-named-cause)

### Ship if cheap (adds trust at near-zero cost)

- [ ] The 101–105 duplicate decision, written down
- [ ] Park coordinates re-derived and annotated after FMT-01
- [ ] `WINDOWS.md` closure rows for the three parks
- [ ] `git show --stat` file-count evidence per prettier zone (167 / 43 / 20 / 30)

### Out of scope — do not let these in

- The two other known transients (`restore-overwrite` restore-lock, `oidc-sso` port collision)
- Runner serialization (R-20, parked three times with a measured cost)
- Any `src/` / `server.js` / route behaviour change — "reformatted, never rewritten"
- The chip-input picker work (superseded by v3.13's `.pk` rows)
- A git tag / release object for 3.13.0
- `pass.fired` semantics and `next_run_at` advancement (`MILESTONES.md:15` — carried, not in v3.14)
- MS Project / xlsx visual checks (needs a Project-equipped machine)
- 56-02's 9 e2e spec failures *as work* — only the stale backlog *entry* is in scope

---

## Feature Prioritization Matrix

| Requirement | Debt-closure value | Implementation cost | Priority |
|-------------|--------------------|---------------------|----------|
| BK-01 CHANGELOG 3.13.0 | HIGH (the release record is the actual debt) | LOW | **P1** |
| BK-02 version bump (both files) | HIGH | LOW | **P1** |
| FMT-01…04 prettier | HIGH (260 files, the largest single item) | MEDIUM | **P1** |
| PARK-01…03 ×20 + disposition | HIGH (the only parks left in the family) | MEDIUM | **P1** |
| BK-04 archive 106–118 | MEDIUM (bookkeeping; no gate depends on it) | MEDIUM | **P1** |
| BK-03 `milestone.lock` | LOW (one file) | LOW | **P2** |
| BK-05 purge dead `Active` | LOW (three lines) | LOW | **P2** |
| 101–105 duplicate decision | MEDIUM (prevents a repeat milestone) | LOW | **P2** |
| Park coordinates by name | MEDIUM (makes the evidence durable) | LOW | **P2** |
| `WINDOWS.md` park rows | LOW | LOW | **P3** |

**Priority key:** P1 = milestone cannot close without it · P2 = cheap trust, do it in the
same phase · P3 = fold into whichever phase is already touching that file.

---

## Industry-Practice Comparison (how peer projects handle the same three debts)

| Practice | Common approach | Common failure | Our approach |
|----------|-----------------|----------------|--------------|
| **Retroactive changelog** | `git-cliff` / `conventional-changelog` regenerate from commits | Regeneration silently rewrites prior entries and cannot express "why" | Hand-written entry from the shipped record (`MILESTONES.md`), inserted above `3.12.0`, dated to the ship day |
| **Version bump** | `npm version` (writes package.json + lock) | Hand-edited `package.json` leaves a split-brain lockfile | `npm version 3.13.0 --no-git-tag-version`, verified by reading both files |
| **Archive completed work** | `mv` + a manifest, or leave it forever | Copy-not-move leaves duplicates (the v3.6 precedent here) | `git mv` + byte-identity proof + destination folders created |
| **Prettier adoption** | `prettier --write .` once, then a pre-commit hook | The one-commit reformat is unreviewable; the hook is added later and the config drifts | Four zone commits by blast radius, gates between each, config frozen |
| **Flaky-test quarantine** | Retries, `skip`, or serial execution | All three hide the failure; retries are the industry default and the worst offender | ×20 isolated reproduction, then either evidence-backed closure or a named cause — no retries, no skips, no serialization |

---

## Roadmap Implications

Suggested phase shape (three phases, one per workstream):

1. **Phase 121 — Release & archive bookkeeping** (BK-01…BK-05) — LOW/MEDIUM.
   No gates depend on it, but it is the milestone's stated reason for existing, and it is
   the only workstream that can be fully verified by reading files. Fold in the 101–105
   duplicate decision here.
2. **Phase 122 — Prettier repo-wide** (FMT-01…FMT-04) — MEDIUM.
   Four zone commits with gates between each. This phase must be **sequential and
   single-threaded** — no parallel plan can share the tree with a `prettier --write`.
3. **Phase 123 — R-16 parks** (PARK-01…PARK-03) — MEDIUM.
   Runs last so the recorded coordinates and annotations survive FMT-01.

**Why this order:** 121 → 122 → 123 is the only order where every artifact stays true at
close. The reverse (parks first) leaves the park evidence invalidated by the prettier
commit; parks in the middle would still be followed by FMT-04's `rest` zone, which does not
touch test files but does churn the tree the evidence was taken on.

**Research flags for phases:**
- **Phase 121:** no deeper research needed — content exists in `MILESTONES.md` / `PROJECT.md`.
- **Phase 122:** no deeper research needed — the zone census is measured and the config is
  frozen. The only unknown is `public/sw.js`'s reformat diff, which is a one-file check.
- **Phase 123:** **likely needs a research step** if any park goes red — a red result is an
  investigation, not a task. Budget for it; do not pre-commit to a fix.

---

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Workstream 1 (bookkeeping) | **HIGH** | Every target read directly: version strings in both files, CHANGELOG head, 18 dirs enumerated, 6 missing folders confirmed, lock contents read, 101–105 byte-identical via `diff -rq` |
| Workstream 2 (prettier) | **HIGH** | `npx prettier --check .` run (260 files, exit 1); zone split counted from the actual failing list and matches the milestone's 167/43/20/30 exactly; config + ignore read; pin assertions located in both files |
| Workstream 3 (parks) | **HIGH** on coordinates, **MEDIUM** on outcomes | All three coordinate defects verified by reading the files (`:48` is a comment, `:242` is inside the test at `:197`, no `operator-workspaces-members` test exists). Whether any park reproduces is unknowable without running ×20 — that is the phase's job |
| Anti-features | **HIGH** | Each one is grounded in a recorded project decision (R-20 serialization, annotate-not-rewrite, "reformatted never rewritten", the v3.13 "evidence not paperwork" audit ruling) or in a measured fact (prettier ignores `.planning` and `package-lock.json`) |

---

## Gaps to Address

- **PARK-03's exact target is unconfirmed.** The flake record says "the i18n scan gate";
  the file has five tests and the scan-gate test is at `:161`, but no verification report
  names the line. Phase 123 should confirm by name before running ×20.
- **Whether any park actually reproduces.** Unknown by construction. If PARK-01 or PARK-02
  goes red, the phase needs an investigation budget, not a fix commitment.
- **`public/sw.js` reformat diff.** It is contract-pinned (v2.7 sha256 + call-site pins).
  The pins are on literals, so formatting should be inert — but this is the one file in the
  260 where "inert" should be proven, not assumed.
- **`PROJECT.md:1313`** carries a second 56-02 reference in the Context section. BK-05 scopes
  to §Active; whether that Context line should also be annotated is a discuss-phase question.

---

## Sources

- Repository ground truth, measured 2026-11-29 on `main` (clean tree):
  `package.json`, `package-lock.json`, `CHANGELOG.md`, `.prettierrc.json`, `.prettierignore`,
  `.planning/phases/`, `.planning/milestones/`, `.planning/milestone.lock`,
  `npx prettier --check .`, `test/i18n-shell.test.mjs`, `test/i18n-toast.test.mjs`,
  `test/backup-routes.test.mjs`, `test/governance.test.mjs`, `test/locale-registry-fixture.test.mjs`
- `.planning/PROJECT.md` — §Current Milestone v3.14 (goal, target features, explicitly-out),
  §Active (BK-01..05, FMT-01..04, PARK-01..03), D-119-6 annotate-not-rewrite
- `.planning/MILESTONES.md:1-15` — the v3.13 shipped record and its three carried gaps
- `.planning/STATE.md:56,74` — standing gates, pins, known transients
- `.planning/ROADMAP.md` — milestone history and phase numbering
- `.planning/milestones/v3.13-phases/119-sweep-fix-server-side/119-VERIFICATION.md:59` —
  the ×20 isolation command and its evidence shape
- `.planning/WINDOWS.md` — the park ledger and the F1 closure-row precedent
- `git log` — `b11bf4d9` (prettier config), `0e3d5ebe` (v3.6 archive, copy-not-move),
  `--diff-filter=D` on `.planning/phases/96*` (v3.5 archive, move)
- Keep a Changelog 1.1.0 · Semantic Versioning 2.0.0 (both cited in `CHANGELOG.md:5-6`)

---

*Feature research for: v3.14 Backlog Debt Clearance*
*Researched: 2026-11-29*
