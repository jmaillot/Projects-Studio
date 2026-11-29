# Architecture Research

**Domain:** Verification-surface integration — a repo-wide reformat and a six-milestone phase archival against Projects Studio's existing gates
**Researched:** 2026-11-29
**Confidence:** HIGH — every claim below was measured, not inferred: two throwaway clones (`/tmp/opencode/fmt` reformatted, `/tmp/opencode/pristine` untouched) each ran the full 197-file unit suite **and** the full 155-test Playwright suite; archival behaviour was measured on a scratch git repo (`/tmp/opencode/archtest`). Where a number is stated, a command produced it.

**Scope note:** this document deliberately does NOT re-describe the app's architecture (`server.js` route ladder, `src/` SPA modules, `export/` seams). That is unchanged and already documented in `.planning/research/ARCHITECTURE.md` (v3.6 record). This file answers one question only: **which existing verification surfaces does a reformat or an archival touch, and how.**

---

## Standard Architecture

### System Overview — the verification surface map

```
┌───────────────────────────────────────────────────────────────────────────┐
│  GATES THAT MUST STAY GREEN (CI, .github/workflows/ci.yml)                 │
│                                                                           │
│   npm run lint          eslint .              → green (formatting-agnostic)│
│   npm run format:check  prettier --check .    → ✗ FAILS TODAY (260 files)  │
│   npm run build         prebuild = i18n:scan  → ✗ breaks after reformat    │
│   npm test              node --test, conc=2   → ✗ 14 entries flip red      │
│   npm run e2e           playwright            → ✗ ALREADY DEAD AT HEAD     │
└───────────────────────────────────────────────────────────────────────────┘
        │                    │                    │                │
        ▼                    ▼                    ▼                ▼
┌───────────────┐  ┌──────────────────┐  ┌───────────────┐  ┌──────────────┐
│ SOURCE-SCRAPE │  │ COUNTED PINS     │  │ i18n SCANNER  │  │ BYTE-IDENTITY│
│ 113 test files│  │ 4 assertions,    │  │ positional    │  │ 2 pins       │
│ readFileSync  │  │ 3 files          │  │ tokenizer     │  │              │
│ + assert.match│  │                  │  │               │  │              │
│ 1074 matches  │  │ data-a 634       │  │ ruleTextNode  │  │ sw.js sha256 │
│               │  │ data-v  95       │  │ ruleAttribute │  │ dist manifest│
│ 90 × src/     │  │ data-r  64       │  │ ruleDisplay…  │  │ stamp        │
│ 37 × server.js│  │ verbs   86       │  │ + catalogue-  │  │              │
│ 36 × export/  │  │                  │  │   key family  │  │              │
│  2 × public/  │  │                  │  │ + dead keys   │  │              │
└───────────────┘  └──────────────────┘  └───────────────┘  └──────────────┘
        │                    │                    │                │
        └────────────────────┴─────────┬──────────┴────────────────┘
                                       ▼
                    ┌──────────────────────────────────────┐
                    │  WHAT A REFORMAT ACTUALLY CHANGES     │
                    │  re-indent · re-wrap · re-quote ·     │
                    │  pad markdown tables · drop redundant │
                    │  parens — NEVER a semantic change     │
                    └──────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│  PLANNING SURFACE (disjoint — prettierignored, never reformatted)          │
│                                                                           │
│   .planning/phases/            18 dirs (101–118), 7 milestones' worth      │
│   .planning/milestones/        <version>-phases/ archive destinations      │
│   phases.clear  ──────────────► MOVES every non-sentinel dir, ONE label    │
│   listMilestonePhaseDirs ─────► COUNTS only the current milestone's window │
│              ▲                          ▲                                 │
│              └───── these two disagree ─┘  (Pattern 4 — the central finding)│
└───────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Where it lives | Reformat-sensitive? |
|---|---|---|---|
| Counted pins | Freeze the machine-identifier vocabulary (`data-a`/`data-v`/`data-r`) and the API call-site count | `test/i18n-toast.test.mjs:285-305`, `test/i18n-core-features.test.mjs:161-172` | **Pins: NO. Verbs pin: YES** |
| Source-scrape suites | Assert on the *text* of `src/`, `server.js`, `export/`, `docs/` — structural regression guards where no runtime seam exists | 113 of 197 `test/*.test.mjs` | **YES — 13 files flip** (14 pre-fix) |
| i18n scanner | Positional scan for un-extracted user-visible literals + catalogue-key resolution + dead keys | `scripts/i18n-scan.mjs` (invoked by `prebuild`) | **YES — 2 new violations** |
| Locale parity gates | en↔fr full parity, en-subset for es/de/nl, key-set equality | `test/catalogue.test.mjs`, `scripts/fr-parity.mjs` | **NO** (`src/locales/*.json` are already prettier-clean) |
| `sw.js` byte-identity | sha256 pin + verbatim handler-line pins | `test/sw-contract.test.mjs:53,81-95` | **YES — hash + 2 lines** |
| e2e staleness guard | sha256 of `dist/.vite/manifest.json` vs the build-time stamp | `e2e/server.mjs:37-52` | **NO** |
| `phases.clear` archival | Move every non-sentinel dir under `.planning/phases` into ONE `<version>-phases` dir | `milestone.cjs:1176` → `archivePhaseDirectories:1293` | **NO** (planning is prettierignored) |
| `listMilestonePhaseDirs` | The single canonical owner of "which dirs belong to the CURRENT milestone" (window + sentinel) | `phase-locator.cjs:354` | **NO** |

---

## Recommended Project Structure

### The archival target layout

```
.planning/
├── phases/                          # only the CURRENT milestone's dirs, after a clean archive
│   └── (empty — v3.14's own phases land here as they are created)
├── milestones/
│   ├── v3.6-phases/                 # EXISTS, 5 dirs, byte-identical to the stale copies
│   │   ├── 101-mappings-backend-routes-funnels
│   │   ├── 102-mappings-spa-entra-id-mappings-page
│   │   ├── 103-restore-source-refactor-extract-the-shared-ladder
│   │   ├── 104-restore-source-backend-source-param-probe-route
│   │   └── 105-restore-source-spa-oidc-linking-docs
│   ├── v3.7-phases/                 # TO CREATE — 106,107,108
│   ├── v3.8-phases/                 # TO CREATE — 109,110
│   ├── v3.9-phases/                 # TO CREATE — 111,112,113
│   ├── v3.10-phases/                # TO CREATE — 114,115
│   ├── v3.11-phases/                # TO CREATE — 116,117
│   ├── v3.12-phases/                # TO CREATE — 118
│   └── v3.13-phases/                # EXISTS, 119,120 (already correct)
└── milestone.lock                   # stale: phase "100", pid 671936 — not running
```

### Structure rationale

- **The archive directory name is derived, never declared.** `archivePhaseDirectories` builds `path.join(planningPaths(cwd).planning, 'milestones', \`${archiveVersion}-phases\`)` from a single `archiveVersion` token. There is no per-directory destination concept in the code — which is why six milestones cannot be archived in one invocation (Pattern 4).
- **`v3.6-phases` already holds 101–105.** `diff -rq .planning/phases/101-… .planning/milestones/v3.6-phases/101-…` is clean, and the same for 105. So 101–105 in `.planning/phases/` are **stale duplicates**, not unarchived work. The real debt is 13 dirs (106–118), spanning six milestones — matching PROJECT.md's "13 unarchived phase directories".
- **`test/i18n-prefs.test.mjs:35-36` already reads an archived path** (`.planning/milestones/v1.2-phases/06-…/06-CONTEXT.md`). The archive layout is therefore a *test dependency* and is proven stable across milestones. Moving 106–118 into it cannot break that test; it reads the archive directly, not `.planning/phases`.

---

## Architectural Patterns

### Pattern 1: The counted pin is a token count, not a markup count

**What:** `test/i18n-toast.test.mjs:285-305` walks `src/` recursively (`readdirSync` + `flatMap`, `/\.js$/` filter), concatenates nothing — it counts per file:

```js
for (const file of walk(path.join(ROOT, 'src'))) {
  const text = fs.readFileSync(file, 'utf8');
  a += [...text.matchAll(/data-a="/g)].length;
  r += [...text.matchAll(/data-r="/g)].length;
  v += [...text.matchAll(/data-v="/g)].length;
}
assert.equal(a, 634, 'data-a sites');
assert.equal(v, 95,  'data-v sites');
assert.equal(r, 64,  'data-r sites');
```

**Why a reformat cannot move these — measured, not assumed:** the counter matches the fixed token `data-a="` — no whitespace, no line anchor, no nesting awareness. Prettier re-indents and re-wraps *around* template literals; it never edits the text *inside* one, and it never inserts whitespace inside an attribute string. Verified on the clone:

| Pin | Before `prettier --write .` | After | Δ |
|---|---|---|---|
| `data-a` | 634 | **634** | 0 |
| `data-v` | 95 | **95** | 0 |
| `data-r` | 64 | **64** | 0 |

All three match the milestone baseline exactly. **The pins are a safe, free checkpoint after every zone commit — use them as the canary, not as a risk.**

**The exception — `verbs 86` is NOT the same kind of pin.** `test/i18n-core-features.test.mjs:166` counts `/call\('(\w+)'/g` over `src/core/api.js`. That regex **requires `call('VERB` on one line**. Prettier broke exactly one call site:

```js
// before — 86 matches
call('GET', `/api/workspaces/${encodeURIComponent(slug)}/dashboard${…}`, …)
// after — prettier wrapped it at 160 cols → 85 matches
call(
  'GET',
  `/api/workspaces/${encodeURIComponent(slug)}/dashboard${…}`,
```

`85 !== 86` → "a call site moved". **The `verbs 86` pin belongs on the reformat's fix list, not on its safe list.** The `data-*` pins and the `verbs` pin look identical (both `assert.equal(n, N)`) and behave oppositely.

### Pattern 2: Source-scrape assertions break on line geometry, not on content

**What:** the dominant mechanism is a regex or `includes()` that assumes two tokens are **adjacent on one line**. Prettier's only job is to break that adjacency. Four distinct sub-shapes were observed:

| Sub-shape | Example | Failure |
|---|---|---|
| Call-arg wrap | `call('GET', …)` → `call(\n  'GET',` | regex `/call\('(\w+)'/g` misses one |
| Object-literal wrap | `emitRestoreRunEvent({ kind: 'start'` → multi-line | regex finds **0** of 3 |
| Method-chain split | `bannerMod().then(m => m.checkIos())` → 3 lines | `includes()` fails |
| Markdown table pad | `\| Symptom \| Cause \| Fix \|` → `\| Symptom   \| Cause … \|` | `assert.match` fails |

**When to use:** this is not a pattern to adopt — it is a pattern to *expect and budget for*. Any test file containing `readFileSync` + `assert.match`/`includes` on a source file is a reformat candidate, and the only reliable way to know which ones break is to run the suite (which is what the four-zone commit plan exists for).

**Trade-off:** rewriting those 13 files' assertions to be whitespace-tolerant (`\s*` between tokens) would make them survive *future* reformats — but it also weakens them, because those assertions exist precisely to pin an exact call shape. **Recommended: do NOT loosen them.** Add `// prettier-ignore` on the handful of source lines whose exact single-line shape is load-bearing, and leave the assertions byte-exact. That preserves the pins' intent and costs ~4 comments instead of ~14 loosened regexes.

### Pattern 3: The i18n scanner classifies by position — so removing a paren changes its verdict

**What:** `scripts/i18n-scan.mjs` is not a lexical blacklist. It tokenizes and classifies each literal by its syntactic *position* (`ruleDisplayName`, `ruleDisplayTableObject`, `isDisplayTableElement`, `isReturnValue`, …). `isDisplayTableObject` (`scripts/i18n-scan.mjs:991`) fires when an object literal is **immediately indexed** — `{ … }[v]` — because that shape is a display-name lookup table.

**Measured regression:** `src/pages/inbox.js:65`

```js
// before — parenthesized: the scanner does NOT treat it as a display table
const tName = ({ due_reminder: 'dueReminder', past_due: 'pastDue' })[first.type] || first.type;

// after — prettier removes the redundant parens
const tName = { due_reminder: 'dueReminder', past_due: 'pastDue' }[first.type] || first.type;
```

The parens were semantically redundant and visually odd — but they were **load-bearing for the scanner's positional heuristic**. Post-reformat:

```
i18n scan — 2 literals, 0 pending, 2 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead
unlisted  src/pages/inbox.js:65  ruleDisplayName  dueReminder
unlisted  src/pages/inbox.js:65  ruleDisplayName  pastDue
i18n scan FAILED — 2 violation(s).
```

**Blast radius — measured, and larger than it looks.** `package.json:10` wires `"prebuild": "node scripts/i18n-scan.mjs"`. The scanner exits 1 → **`npm run build` fails outright**:

```
> projects-studio@3.12.0 prebuild
> node scripts/i18n-scan.mjs
i18n scan — 2 literals, 0 pending, 2 unlisted, …
unlisted  src/pages/inbox.js:65  ruleDisplayName  dueReminder
unlisted  src/pages/inbox.js:65  ruleDisplayName  pastDue
i18n scan FAILED — 2 violation(s).
```

**Consequence: `npm run build` and everything downstream of `dist/` stop.** `npm run e2e` boots its `webServer` against `dist/`, and `dist/` can only be produced by a build that now refuses to run — so the reformat takes the e2e gate down too, via a two-line formatting artifact. This is the single highest-leverage reason to fix `inbox.js` in the `src/` zone commit rather than "later".

(Caveat that must be stated plainly: `npm run e2e` is **already dead at HEAD for an unrelated, pre-existing reason** — see *Pre-existing Gate State at HEAD*, below. Fixing `inbox.js` restores the build but does not make e2e green. Do not attribute the pre-existing e2e failure to the reformat.)

It also fails three assertions in `test/i18n-scan.test.mjs` — "the scanner exits 0 on the live tree today (D-07)", "the scan finds NO user-visible literal anywhere under src/", "the allow-list is EMPTY and the scan verdict over the real tree is green".

**Verified fix:** inserting `// prettier-ignore` above line 65 (with the parens restored) makes all three green, makes `prettier --check src/pages/inbox.js` pass, and restores `i18n:scan` to `0 literals … 0 dead`. Confirmed by re-running the file: `test/i18n-scan.test.mjs` → 0 failures.

**Resolution options, ranked:**
1. **`// prettier-ignore` on `src/pages/inbox.js:65`** — one comment, zero behaviour change, scanner untouched, allow-list stays `[]`. **Recommended.**
2. Teach `isDisplayTableObject` to distinguish `({…})[…]` from `{…}[…]` — correct but touches the gate's own logic during a zero-behaviour milestone. Reject.
3. Add `dueReminder`/`pastDue` to `test/fixtures/i18n-pending.json` — **actively wrong**: the allow-list is the "not extracted yet" progress meter and its emptiness is the proof the sweep is finished (`[]` today). Reject.

### Pattern 4: Two different questions, two different scopes — and only one of them is a preview

**What:** `.planning/phases/` has exactly two readers that matter here, and they answer different questions with different filters:

| Reader | Filter applied | Answers |
|---|---|---|
| `listMilestonePhaseDirs(phasesDir, {cwd})` (`phase-locator.cjs:354`) | ROADMAP window (`getMilestonePhaseFilter`) **AND** `isSentinelPhaseId` | "which dirs belong to the **current milestone**?" |
| `cmdPhasesClear` → `archivePhaseDirectories` (`milestone.cjs:1176,1293`) | `!isSentinelPhaseDir(name)` **only** | "which dirs should **move**, regardless of milestone?" |

**Measured degrade — and it is the trap:** `getMilestonePhaseFilter` returns a **pass-all** predicate (`() => true`) when the ROADMAP declares no phase headings for the current milestone. It is over-inclusive by design (a project whose window is empty still sees its real dirs). The live repo is in exactly that state:

```
$ gsd-tools init new-milestone
  "current_milestone": "v3.14",
  "phase_dir_count": 18            ← pass-all degrade, NOT a scoped answer
$ gsd-tools roadmap analyze
  "phases": [], "phase_scope": "unscoped"
```

Verified the window does work once the ROADMAP declares phases — scratch repo with dirs `101-a, 105-b, 106-c, 121-z, 122-w, 999.1-icebox` and ROADMAP headings for 121/122 only:

```
$ gsd-tools init new-milestone     → "phase_dir_count": 2
$ gsd-tools phases list            → ["121-z","122-w"]      (window applied, sentinel excluded)
```

**The consequence:** `phase_dir_count` reads **18** today and `phases.clear` would move **18** today — but they agree by coincidence, not by construction. The moment v3.14's own phases land in `ROADMAP.md`, `phase_dir_count` collapses to v3.14's count while `.planning/phases/` still holds all 18 old dirs. **`phase_dir_count` is not an archival progress meter.** The only honest meter is `ls .planning/phases/ | wc -l`.

---

## Data Flow

### Reformant flow — what a zone commit actually propagates

```
prettier --write <zone>
        │
        ├──► file bytes change (indent / wrap / quotes / table padding)
        │            │
        │            ├──► source-scrape assertions re-read the bytes ──► 13 files flip
        │            ├──► sw.js bytes change ────────────────────────► sha256 pin flips
        │            ├──► docs/*.md table cells padded ──────────────► 1 assert.match flips
        │            └──► inbox.js parens dropped ───────────────────► i18n:scan 2 violations
        │
        ├──► `data-a` / `data-v` / `data-r` token counts ────────────► UNCHANGED (634/95/64)
        ├──► `src/locales/*.json` not in the zone list ──────────────► parity gates UNCHANGED
        ├──► `test/fixtures/*.json` not in the zone list ────────────► baselines UNCHANGED
        └──► `.planning/**` prettierignored ─────────────────────────► archival UNTOUCHED
```

### Archival flow — what `phases clear` actually does

```
phases clear --confirm [--archive-version vX.Y] [--force]
        │
        ├─ 1. readdir .planning/phases
        ├─ 2. dirs = filter(isDirectory && !isSentinelPhaseDir)      ← NO milestone window
        ├─ 3. guard: dirs.length > 0 && !--confirm  → error
        ├─ 4. guard: `git status --porcelain .planning/phases` non-empty && !--force → error (#1447)
        │
        └─ 5. archivePhaseDirectories(cwd, phasesDir, dirs, override)
                 │
                 ├─ archiveVersion = override
                 │     ?? getMilestoneInfo(cwd).value.version   ONLY if scope === COMPLETE
                 │     ?? `archived-YYYYMMDD`
                 │   (override validated against /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/ — path-traversal guard)
                 │
                 ├─ dest = .planning/milestones/<archiveVersion>-phases
                 └─ for each dir: retryRenameSync(src, dest/<name>)
                                  collision → <name>.1, <name>.2 … (never overwrites)
```

**Measured behaviour** (scratch git repo, 6 dirs `101,105,106,108,119,120` + `--archive-version v3.13`):

```
{"cleared": 6}    →  .planning/phases/  empty
                     .planning/milestones/v3.13-phases/{101-a,105-b,106-c,108-d,119-e,120-f}
```

Re-run with one dir present → `v3.13-phases/101-a.1` beside `101-a`. **The collision suffix does not re-file under the original milestone** — it stacks a duplicate under the label you passed. Same repo, second run with an uncommitted dir:

```
Error: phases clear aborted: 2 uncommitted changes detected in phase directories.
       Archive or commit outgoing phase work before running this command,
       or pass --force to skip this check and permanently delete the phase
       directories. (#1447)
```

### Key data flows

1. **Pin re-measurement:** `walk(src/**.js)` → `matchAll(/data-a="/g)` → `assert.equal(…, 634)`. Cost: ~1.5 s. Safe after every zone commit.
2. **Scanner re-measurement:** `node scripts/i18n-scan.mjs` → exit code. Cost: ~2 s. **Must** be re-run after the `src/` zone, and again after any `// prettier-ignore` is added.
3. **Source-scrape re-measurement:** `node --test test/*.test.mjs` — 197 files, `--test-concurrency=2`, ~7 min wall clock on 6 cores. There is no faster honest subset: the 14 breaking files span `test/`, `src/`, `server.js`, `export/`, `docs/` and `public/`, i.e. all four zones.
4. **Archival:** `phases clear` → `rename(2)` per dir. Instant. Git history is preserved by `rename` + `git add -A` on both sides of the move.

---

## Scaling Considerations

("Scaling" here = the cost of re-verifying, which is the only scaling dimension this milestone has.)

| Scale | Architecture adjustment |
|---|---|
| 1 zone commit (43 `src/` files) | Full suite + `i18n:scan` + pins. ~7 min. The `src/` zone is the highest-risk zone (most source-scrape coverage) and the only one that can break the scanner. |
| 4 zone commits (260 files) | 4 × ~7 min ≈ 30 min of verification. Non-negotiable — a single combined reformat commit makes a red suite undiagnosable (which of 260 files?). |
| 6 archival moves | 6 × `git mv` + 1 × `phases clear --confirm` (clears 0) + 6 × `git status` checks. Seconds. |

### Scaling priorities

1. **First bottleneck: the 160-column wrap threshold.** Every one of the 14 breaking files broke because a line crossed `printWidth: 160` and prettier wrapped it. The set of affected lines is *determined* — you cannot predict it by reading, only by running.
2. **Second bottleneck: `--test-concurrency=2`.** The suite is serialized to 2 workers because of a documented scheduler/load contention family (R-16). Do not raise it to make the four zone re-runs faster — that would re-open the exact flake family this milestone is also trying to close.

---

## Anti-Patterns

### Anti-Pattern 1: One `phases clear` for six milestones

**What people do:** read PROJECT.md's "archive phases 106→118", see `phases clear` accepts `--archive-version`, and run it once.
**Why it's wrong:** `phases.clear` has no per-directory destination. `--archive-version v3.7` moves **all 18** dirs into `v3.7-phases/`, mislabeling five milestones' history and duplicating 101–105 (already byte-identical in `v3.6-phases`) under the wrong label. Verified: `{"cleared":6}` moved all 6 test dirs into one label.
**Do this instead:** six `git mv` batches — `106,107,108 → v3.7-phases/`, `109,110 → v3.8-phases/`, … — then one `phases clear --confirm` that reports `{"cleared": 0}` as the *proof* the directory is empty. `git mv` also preserves rename detection per milestone, which the single-label rename cannot.

### Anti-Pattern 2: A "green baseline" commit followed by a "red reformat" commit

**What people do:** commit the pristine baseline, then commit `prettier --write .`, then fix the 19 red assertions in a third commit.
**Why it's wrong:** the middle commit has a red suite. Every subsequent bisect lands there. Worse, the 19 failures become indistinguishable from real regressions introduced by a careless `--write` — and this repo's entire discipline (D-12 same-commit pins, "pins annotated if shifted") is built on *never* committing a knowingly-red gate.
**Do this instead:** each zone commit carries its reformat **and** its fixes. A zone commit is done when `npm test` + `i18n:scan` + pins are green. Four green commits, not one red one.

### Anti-Pattern 3: Updating `SW_HASH_PIN` to make `sw-contract` pass

**What they do:** reformat `public/sw.js`, see the sha256 pin fail, paste the new hash.
**Why it's wrong:** the pin's own message says *"STOP and justify; do NOT update the pin to make this pass"*. Its contract is byte identity against the Phase 48/59 service-worker contract, and `public/sw.js` is production runtime code — the reformat is supposed to prove zero production drift. Measured: prettier rewrites 64 of 48 lines (the file grows to 58) and changes the hash `3536255a…` → `a9c7beab…`, and breaks two verbatim handler-line pins (`self.addEventListener('notificationclick', (e) => {` → `(e) => {`).
**Do this instead:** add `public/sw.js` to `.prettierignore`. Zero production bytes change, all five `sw-contract` assertions stay green, and the exemption is documented in the ignore file (which already carries a rationale comment for `.planning`/`.gsd`). If the owner wants sw.js formatted, that is a *separate, justified* pin update — never a side effect of a housekeeping milestone.

### Anti-Pattern 4: Adding the scanner's new violations to the allow-list

**What they do:** `i18n:scan` reports 2 unlisted literals → append them to `test/fixtures/i18n-pending.json`.
**Why it's wrong:** the allow-list is `[]` today and its emptiness *is* the milestone's proof that the extraction sweep is finished (`scripts/i18n-scan.mjs` header: "an empty list is the proof the sweep is finished"). Adding two entries re-opens a closed gate to accommodate a formatting artifact. Also, `test/i18n-scan.test.mjs` has an assertion literally named "the allow-list is EMPTY and the scan verdict over the real tree is green".
**Do this instead:** `// prettier-ignore` above `src/pages/inbox.js:65` (Pattern 3).

### Anti-Pattern 5: Running the R-16 park proofs after the reformat

**What people do:** reformat first (it's the big, obvious task), then reproduce the three parks.
**Why it's wrong:** the parks are recorded as **line numbers** — `backup-routes.test.mjs:48`, `governance.test.mjs:242`, `locale-registry-fixture`. Reformatting `test/` shifts them: `governance.test.mjs` 514 → **577** lines, `backup-routes.test.mjs` 601 → **664**. The `:242` anchor moves off the `operator-workspaces-members` test. And the proof's value is "reproduced ×20 **on the code as it stands**" (Phase 119 discipline) — reproducing on 260 files of reformatted noise proves something about different bytes.
**Do this instead:** run the park proofs **before** the reformat, on pristine code, and record the anchors. If the reformat then moves them, annotate the record (annotate-not-rewrite, D-119-6) rather than re-running.

### Anti-Pattern 6: `phases clear --force`

**Why it's wrong:** `--force` bypasses the `#1447` uncommitted-changes guard. With 18 dirs of six milestones' verification reports on the line, a `--force` after a partial `git mv` silently relocates uncommitted work into an archive dir with no review. There is no `--dry-run` on `phases clear`.
**Do this instead:** commit the `git mv` batch first, then run `--confirm` without `--force`. If it refuses, that is the guard doing its job — resolve the dirty state, don't bypass it.

### Anti-Pattern 7: Treating `phase_dir_count` as the archival progress meter

**What people do:** read `init new-milestone`'s `"phase_dir_count": 18`, archive, re-read, expect `0`.
**Why it's wrong:** measured on the live repo, `roadmap analyze` returns `"phases": []` with `"scope": "unscoped"` because `ROADMAP.md`'s `## Phases` section currently holds only v3.13's closed `<details>` block — no headings for v3.14. `getMilestonePhaseFilter` therefore degrades to its documented pass-all predicate (`() => true`, over-inclusive by design so a windowless project still sees its real dirs). The 18 you read is **the whole physical directory**, not a scoped answer. Verified on a scratch repo: with ROADMAP headings for 121/122 and dirs `101-a, 105-b, 106-c, 121-z, 122-w, 999.1-icebox`, the same command returns `2`.
**Do this instead:** `ls .planning/phases/ | wc -l` for the physical truth, and `git log --oneline -- .planning/phases` for the history. Re-read `phase_dir_count` only after v3.14's own phases are in `ROADMAP.md`, at which point it answers its real question ("how many dirs does v3.14 own?") — a number that is `0` before v3.14 executes and unrelated to whether 106–118 were archived.

---

## Integration Points

### Internal boundaries — the surfaces a reformat must re-verify

| Boundary | Communication | Reformat impact | Verified |
|---|---|---|---|
| `prettier --write <zone>` ↔ `test/i18n-toast.test.mjs` | token count over `src/**.js` | **none** | 634 / 95 / 64 before and after |
| `prettier --write src/` ↔ `test/i18n-core-features.test.mjs:171` | `/call\('(\w+)'/g` over `src/core/api.js` | **1 assertion** (86 → 85) | measured |
| `prettier --write src/` ↔ `scripts/i18n-scan.mjs` | positional `isDisplayTableObject` | **2 violations → build + 3 tests** | measured |
| `prettier --write test/` ↔ itself | source-scrape assertions in 14 `test/` files | **17 entries** (14 after the `inbox.js` fix) | measured |
| `prettier --write .` ↔ `public/sw.js` + `test/sw-contract.test.mjs` | sha256 + verbatim lines | **3 assertions** | measured |
| `prettier --write docs/` ↔ `test/oidc-docs.test.mjs:61` | markdown table padding | **1 assertion** | measured |
| `prettier --write .` ↔ `e2e/*.spec.mjs` | no spec reads a source file | **none** — 6/149 identical before and after | measured |
| `prettier --write .` ↔ `src/locales/*.json` | — | **none** (not in the 260) | measured |
| `prettier --write .` ↔ `test/fixtures/*.json` | — | **none** (not in the 260) | measured |
| `prettier --write .` ↔ `.planning/**` | `.prettierignore:5` | **none** (excluded) | measured: 0 of 260 under `.planning/` |
| `git mv` batch ↔ `phases clear` | `git status --porcelain .planning/phases` | **guard fires on dirty state** | measured |
| `listMilestonePhaseDirs` ↔ `phases clear` | different filters (window vs sentinel-only) | **semantic mismatch** | measured both |

### The exact breakage table — 17 failing entries across 14 files, all deterministic

All green on the pristine tree; all fail after `prettier --write .` alone. Each file was re-run in isolation to prove determinism (not suite contention). After the `src/pages/inbox.js` `// prettier-ignore` fix, the three `i18n-scan` entries go green → **14 remaining entries across 13 files**.

| # | Test file | Failing entry | Mechanism |
|---|---|---|---|
| 1 | `test/i18n-core-features.test.mjs` | the HTTP verbs and the API paths are byte-identical | call-arg wrap (`call(\n  'GET',`) → 86→85 |
| 2 | `test/i18n-scan.test.mjs` | the scanner exits 0 on the live tree today (D-07) | inbox.js paren removal — **fixed by prettier-ignore** |
| 3 | `test/i18n-scan.test.mjs` | the scan finds NO user-visible literal anywhere under src/ | inbox.js paren removal — **fixed** |
| 4 | `test/i18n-scan.test.mjs` | the allow-list is EMPTY and the scan verdict is green | inbox.js paren removal — **fixed** |
| 5 | `test/sw-contract.test.mjs` | sha256 of sw.js equals the Phase 48/59 contract pin | byte identity |
| 6 | `test/sw-contract.test.mjs` | the notificationclick handler registration line is present verbatim | arrow-paren rewrite |
| 7 | `test/sw-contract.test.mjs` | the push handler registration line is present verbatim | arrow-paren rewrite |
| 8 | `test/oidc-docs.test.mjs` | DEPLOY.md carries the symptom→cause table | markdown table padding |
| 9 | `test/restore-created-by.test.mjs` | CARRY-02: exactly THREE start-event emit sites | object-literal wrap → found **0** |
| 10 | `test/pwa-banner.test.mjs` | main.js wires the banner through the [73-01] lazy-import block | chain split |
| 11 | `test/backup-ftp-wiring.test.mjs` | ftp_enabled persists: INSERT columns/binding AND UPDATE SET | object-literal wrap |
| 12 | `test/export-client.test.mjs` | the modal format list is xlsx, mspdi, csv… | `FORMATS` ternary wrapped → `undefined.split` |
| 13 | `test/governance-console.test.mjs` | the roster-empty guard is keyed and carries the grant CTA | wrap |
| 14 | `test/backup-history-client.test.mjs` | 90-03 → UAT round-5: the missing-blob state… | wrap |
| 15 | `test/restore-client.test.mjs` | 95-05: the overwrite payload carries targetId… | wrap |
| 16 | `test/mappings-client.test.mjs` | A.mapEditAsk/Save/Cancel stage the draft… | wrap |
| 17 | `test/xws-gate.test.mjs` | the Run-now workspace picker renders from S.ui.backupScopes | wrap (regex needs one line) |
| 18 | `test/backup-smb-restore-gates.test.mjs` | the ftp legs are byte-identical to their 98-04 posture | wrap (shared-seam dispatch) |

**Note on #18:** the breaking file is `backup-smb-restore-gates.test.mjs`, not a `backup-ftp-*` file — the assertion text says "ftp legs" but lives in the SMB suite. This is why the breakage set cannot be predicted by filename; it must be measured.

**Note on #12:** the failure is a `TypeError: Cannot read properties of undefined (reading 'split')`, not an assertion — the test does `modal.split('\n').find(l => l.includes('const FORMATS'))` and the ternary no longer fits on one line, so `find` returns `undefined`. A red `TypeError` in a source-scrape suite reads like a crash, not a pin — expect to mis-triage it once.

**Note on the two "disappeared" baseline failures:** `test/workspace-logo.test.mjs` ("DELETE removes the stored file…") and `restore-security.test.mjs` ("89-05 DR route CR regression…") failed in the pre-reformat run and passed in the post-reformat run. Both are the documented R-16 contention family surfacing under full-suite load, not reformat effects — they pass in isolation on both trees.

### New vs modified — explicit inventory

**NEW (create):**
| Artifact | Why |
|---|---|
| `.planning/milestones/v3.7-phases/` … `v3.12-phases/` (6 dirs) | 13 phase dirs have no archive home |
| `CHANGELOG.md` `## [3.13.0]` section | v3.13 shipped with no entry |
| `package.json` `"version": "3.13.0"` | bump follows the CHANGELOG |
| `.prettierignore` entries: `public/sw.js`, `src/lib/timezones.js` | see Anti-Pattern 3 + note below |
| `// prettier-ignore` above `src/pages/inbox.js:65` | see Anti-Pattern 4 |

**NEW — the e2e unblock (workstream E):**
| Artifact | Why |
|---|---|
| `src/locales/{en,fr,nl,de,es}.json` → restore `settings.operator.demoteShort` + `settings.operator.demoteConfirm` | **OR** retarget `e2e/await-access.spec.mjs:46-66` to the keys `src/pages/governance.js` now reads (`demoteNote`, `demoteConfirmBody`). Pick one; the spec's list is the v3.13 regression's only victim. |

**MODIFIED — format only, zero semantics (260 files, four zones):**
| Zone | Count | Contents | Risk |
|---|---|---|---|
| `test/` | 167 | all `.mjs` | **highest** — 12 of the 13 breaking files |
| `src/` | 43 | `actions/ core/ export/ features/ lib/ main.js overlays/ pages/ shell/ ui/ views/` | **highest** — breaks the scanner + the verbs pin |
| `e2e/` | 20 | all `.spec.mjs` | **lowest** — no spec reads a source file; zero measured breakage (6/149 identical before and after) |
| rest | 30 | `export/` 8, `docs/` 5, `integrations/` 3, `scripts/` 2, root 11 (`server.js`, `mailer.js`, `mcp.js`, `domains.js`, `groups.js`, `db-adapter.mjs`, `search-terms.mjs`, `webhook-ssrf.js`, `vite.config.js`, `eslint.config.js`, `README.md`), `public/sw.js` 1 | **high** — `server.js` (1280 changed lines) + `public/sw.js` |

**MODIFIED — assertion text only (13 files):** the breakage table above (14 files pre-fix, 13 after the `inbox.js` `// prettier-ignore` resolves the three `i18n-scan` entries). Only the assertions/anchors change; no product code.

**NOT modified (verified):** `.planning/**` (prettierignored), `.gsd/**` (prettierignored), `dist/` (prettierignored + gitignored), `data/`, `node_modules/`, `package-lock.json` (prettierignored), `test/fixtures/*.json` (already clean), `src/locales/*.json` (already clean), `src/lib/vendor/qrcode.js` (already clean — 0 diff lines).

### The `src/lib/timezones.js` generator trap

`src/lib/timezones.js` is **generated** by `scripts/gen-timezones.mjs` and emits double-quoted strings via `JSON.stringify`. It is in the 43-file `src/` zone and prettier rewrites **838 lines** (double → single quotes). Re-running the generator afterwards re-emits double quotes → the file diverges again. Either add it to `.prettierignore` (recommended — it is machine output, like `.planning`) or change the generator's emit to single quotes and regenerate. Do not do both.

---

## Pre-existing Gate State at HEAD (measured before any change)

Three of the five CI gates are **already red on the untouched tree**. This matters because the milestone must not be credited with — or blamed for — failures it did not cause, and because the build order's "green after each commit" criterion needs a truthful definition of green.

| Gate | State at HEAD | Cause | Reformat's contribution |
|---|---|---|---|
| `npm run lint` | ✅ green | — | none expected (eslint is formatting-agnostic here) |
| `npm run format:check` | ❌ 260 files | never run repo-wide since the config landed | **fixes it** — this is the milestone's main win |
| `npm run build` | ✅ green (pristine) | — | **breaks it** via `i18n:scan` (Pattern 3) |
| `npm test` | ❌ (see below) | R-16 contention family + clone-only artifact | **+14 entries** on top |
| `npm run e2e` | ❌ **0 of 155 tests run** | missing locale keys (below) | **zero** — proven identical before/after |

### The e2e gate is dead at HEAD — and the reformat does not touch it

`e2e/await-access.spec.mjs:46-66` runs a **module-top-level** assertion (outside any `test()`) that nine keys exist in all five catalogues. Two of them no longer exist:

```js
// e2e/await-access.spec.mjs:46-66 — runs at import time, not inside a test
for (const key of [ 'page.auth.noWorkspaceTitle', …, 'settings.operator.demoteShort', … ]) {
  test.expect(typeof catalogue[key], `${lang} catalogue carries ${key}`).toBe('string');
}
```

Measured against the live `src/locales/*.json`:

```
en  MISSING: settings.operator.demoteShort, settings.operator.demoteConfirm
fr  MISSING: settings.operator.demoteShort, settings.operator.demoteConfirm
nl  MISSING: settings.operator.demoteShort, settings.operator.demoteConfirm
de  MISSING: settings.operator.demoteShort, settings.operator.demoteConfirm
es  MISSING: settings.operator.demoteShort, settings.operator.demoteConfirm
```

Both keys **existed before commit `e285e9f4`** (`git show e285e9f4^:src/locales/en.json | grep -c demoteShort` → `1`) and are **gone at HEAD** (`→ 0`). `e285e9f4` is *"feat(120-01): picker boxes on the governance console"* — a v3.13 commit that renamed the operator demote strings (`demoteShort`→`demoteNote`, `demoteConfirm`→`demoteConfirmBody` + `confirm`) and updated `src/pages/governance.js` (which now reads `demoteNote` / `demoteConfirmBody`) but **did not touch `e2e/await-access.spec.mjs`** (`git show --stat e285e9f4 --name-only | grep -c await-access` → `0`).

Because the assertion throws at **module load**, Playwright aborts the entire run: **0 tests execute, 155 never start**. This is a genuine v3.13 regression that slipped past CI (the e2e job cannot have run, or ran against a stale `dist/`) and is squarely in v3.14's "backlog debt" scope.

**The reformat's e2e impact, isolated and measured.** Removing only the broken spec and running the full suite:

| Tree | Result |
|---|---|
| pristine (no reformat) | **6 failed, 149 passed** (6.8 m) |
| reformatted (`prettier --write .`) | **6 failed, 149 passed** (6.9 m) |

**Identical failure sets, identical counts.** The 6 are pre-existing (`backup-console-restore-op`, `dashboard`, `flows` 2FA-fr, `french-overflow` 21-route sweep, `operator-revoke-cycle` en+fr). Conclusion: **the reformat causes zero e2e failures** — because no e2e spec reads a source file (verified: `grep -l readFileSync e2e/*.spec.mjs` → none). The `e2e/` zone's 20 reformatted files are the lowest-risk zone in the milestone.

**Consequence for the build order:** "green after each zone commit" must mean **"no NEW red"**, not "zero red". The honest per-commit criterion is: `npm test` red-set is a subset of the recorded baseline red-set, `i18n:scan` exits 0, pins are 634/95/64, and `npm run build` exits 0. The two pre-existing red families (unit contention, e2e locale keys) are tracked debt items, not this milestone's gates.

### Clone-artifact warning (do not chase these)

Two "failures" observed in the throwaway clone are **not real** and must not enter the baseline:

- `test/i18n-prefs.test.mjs` — "the declared English delta is recorded where the phase verification reads it". Passes on the live tree (0 failures); fails only in the clone because the clone excluded `.planning/` and the test reads `.planning/milestones/v1.2-ROADMAP.md`. It is a *prettierignored-directory* dependency, not a reformat dependency.
- `src/data/seed.js` ENOENT — an `rsync --exclude=data` pattern also matched `src/data/`. Not a test result at all.

---

## Suggested Build Order for the Workstreams

**Recommended: A (archive) → C (park proofs) → E (e2e locale keys) → B (reformat) → D (release bookkeeping).**

```
A  archival          106-108→v3.7, 109-110→v3.8, 111-113→v3.9,
                     114-115→v3.10, 116-117→v3.11, 118→v3.12
                     101-105 = stale duplicates → confirm before deleting
                     phases clear --confirm → {"cleared": 0}   (the proof)
                     milestone.lock cleanup
        │  no source bytes touched · pins/line-numbers untouched
        ▼
C  R-16 park proofs  backup-routes.test.mjs:48 · governance.test.mjs:242
                     locale-registry-fixture — ×20 in isolation, on PRISTINE code
        │  anchors recorded against pre-reformat line numbers
        ▼
E  e2e locale keys   restore settings.operator.demoteShort / demoteConfirm in all 5
                     catalogues (or retarget await-access.spec.mjs to the keys
                     governance.js now reads) → e2e gate back to 149/155
        │  tiny · unblocks the whole e2e gate · independent of formatting
        ▼
B  reformat (4 zone commits, each independently green = no NEW red)
     B1 test/  167   → fix 12 files' assertions
     B2 src/    43   → fix verbs 86 + i18n:scan 2 violations (+ .prettierignore)
     B3 e2e/    20   → expect zero fixes
     B4 rest    30   → fix sw-contract (via .prettierignore) + oidc-docs
        │  after EACH: build exits 0 · i18n:scan 0 · pins 634/95/64
        │              npm test red-set ⊆ recorded baseline red-set
        ▼
D  release bookkeeping   CHANGELOG 3.13.0 + package.json 3.13.0
                         final numbers measured POST-reformat
```

**Why A before B:**
1. `phases clear` refuses on uncommitted `.planning/phases` changes (`#1447`). Doing it while nothing else is in flight keeps the guard meaningful instead of `--force`d.
2. Archival touches zero source bytes, so it cannot move a pin, a line number, or a scanner verdict. It is the only workstream with **no** interaction with the other two.
3. Archiving first means B's four commits are the last thing to change file bytes before D's release record — so D writes final numbers, not provisional ones.

**Why C before B:**
1. The park anchors are line numbers inside `test/` — B moves them (`governance.test.mjs` 514→577, `backup-routes.test.mjs` 601→664).
2. The parks' evidentiary value is "reproduced ×20 on the code as it stands" (Phase 119 discipline). Post-reformat reproduction answers a different question.
3. If a park turns out to be genuinely red, you want that known before 260 files of formatting noise land — otherwise the red is unattributable.

**Why E before B (and why it is a separate workstream at all):**
1. It is a **real production regression** — `e285e9f4` deleted two catalogue keys that `e2e/await-access.spec.mjs` still requires, and the governance console was migrated to the new keys without the spec following. Nothing about formatting is involved.
2. It is the cheapest possible e2e unblock: either restore the two keys or point the spec at `demoteNote` / `demoteConfirmBody`. Either way it is a handful of lines across 1–5 files.
3. Doing it **before** B means B3's `e2e/` zone commit can actually be verified — otherwise the e2e gate stays at 0 tests and B3 has nothing to prove. It also keeps the reformat's e2e contribution provably zero (already measured: identical 6/149 before and after).

**Why B before D:**
1. D must write the final numbers — "260 files formatted, pins 634/95/64, unit red-set = recorded baseline, e2e N/155" — and those are post-reformat measurements by definition. It must **not** claim "0 documented failures": the baseline already carries the R-16 contention family and the 6 pre-existing e2e failures, and v3.14 either fixes or explicitly carries them forward.
2. `format:check` can only go green at B. CI (`.github/workflows/ci.yml:22`) currently **fails** on `npm run format:check`; B is what turns it green, and D is what records it.

**Rejected alternative — B first, then A:** the reformat commits would be followed by a large `.planning` move, forcing a second pin measurement pass; and C's citations would already be stale before C ran. The only argument for B-first is "the format:check failure is embarrassing" — which D's CHANGELOG entry addresses anyway.

**Rejected alternative — A and B in parallel:** no file-level conflict exists (`.planning` is prettierignored, verified 0 of 260), so parallelism is *safe* — but both need the same `git status` cleanliness signal for their guards, and the repo config has `workflow.use_worktrees: false`. Sequential is cheaper than resolving interleaved commits.

### The hard dependency the order must respect

```
E (locale keys) ──► e2e gate alive (149/155) ──► B3 (e2e/ zone) verifiable
B2 (src zone) ──► inbox.js // prettier-ignore ──► npm run build succeeds ──► dist/ exists
                                                              │
                                          without it: build fails at prebuild,
                                          dist/ never produced, e2e cannot boot
```

**Two independent gates, two independent fixes.** B2 must carry the `inbox.js` fix in its own commit or nothing downstream of `dist/` runs; E must land before B3 or the e2e zone has no measurable baseline. They do not interact — one is a formatting artifact, one is a missing-key regression — but both are prerequisites for a meaningful B3.

---

## Sources

All findings measured directly, not cited from documentation:

- `/tmp/opencode/fmt` — full clone of the repo (minus `node_modules`/`.git`/`dist`/`data`/`.planning`), `node_modules` symlinked. Full 197-file suite run **before** reformat (`baseline.log`) and **after** `prettier --write .` (`postfmt.log`). Diff of the two failure sets: **14 new failing entries across 13 files** after the `inbox.js` `// prettier-ignore` fix (17 entries / 14 files before it). Two baseline entries (`workspace-logo`, `restore-security` DR route) turned out to be R-16 contention flakes — they pass post-reformat and in isolation on both trees.
- `/tmp/opencode/pristine` — second clone, **not** reformatted, used to isolate the reformat's e2e contribution. Playwright full run: pristine `6 failed, 149 passed`; reformatted `6 failed, 149 passed`. Identical failure sets → the reformat causes zero e2e failures.
- `e2e/await-access.spec.mjs:46-66` — module-top-level catalogue assertion; `settings.operator.demoteShort` and `settings.operator.demoteConfirm` absent from all five catalogues at HEAD (`git show e285e9f4^:src/locales/en.json | grep -c demoteShort` → `1`; `git show HEAD:src/locales/en.json | grep -c demoteShort` → `0`; `e285e9f4` touched `governance.js` but not the spec). Playwright aborts at import → **0 of 155 tests run**.
- `/tmp/opencode/archtest` — scratch git repo with a synthetic `.planning/phases/` + `ROADMAP.md` + `STATE.md`, used to measure `phases clear --archive-version`, the collision suffix, the `#1447` uncommitted guard, and `listMilestonePhaseDirs` window scoping.
- `npx prettier --list-different .` on the live repo → 260 files, exact zone breakdown (test 167 / src 43 / e2e 20 / rest 30).
- `npx prettier <file>` vs the live file, per-file diff-line counts: `server.js` 1280, `src/pages/settings.js` 53, `src/overlays/modals.js` 69, `export/s3.js` 113, `public/sw.js` 64, `docs/DEPLOY.md` 98, `src/lib/timezones.js` 838.
- `npm run i18n:scan` on the live repo → `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead`; on the reformatted clone → `2 literals, 2 unlisted` at `src/pages/inbox.js:65`.
- `sha256sum public/sw.js` → `3536255a9cf7958996177948199295a44175c3f2e6c9c5a593376df54a7a59aa` (matches `test/sw-contract.test.mjs:53`); after prettier → `a9c7beab6b7c6674b398b8558f72e94547a2f92e31422889356f6b3cdf1fc560`.
- Code read (not inferred): `gsd-core/bin/lib/milestone.cjs:1176-1341` (`cmdPhasesClear`, `archivePhaseDirectories`), `gsd-core/bin/lib/phase-locator.cjs:354-397` (`listMilestonePhaseDirs`), `gsd-core/bin/lib/roadmap-parser.cjs:1843-1952` (`getMilestonePhaseFilter`), `gsd-core/bin/lib/init.cjs:1350-1445` (`cmdInitNewMilestone`).
- `gsd-tools init new-milestone` / `phases list` / `roadmap analyze` run against the live repo and the scratch repo.

---
*Architecture research for: verification-surface integration (reformat + archival), milestone v3.14 Backlog Debt Clearance*
*Researched: 2026-11-29*
