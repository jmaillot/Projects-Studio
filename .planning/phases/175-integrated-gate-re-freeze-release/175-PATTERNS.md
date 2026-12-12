# Phase 175: Integrated Gate Re-Freeze & Release - Pattern Map

**Mapped:** 2026-12-12
**Files analyzed:** 17 (9 created artifacts/classes + 8 modified files)
**Analogs found:** 17 / 17 (2 are "no direct analog, use the frozen recipe" — recorded in their own section)

> **Ceremony phase with one irreversible step.** No product byte moves. Every new file lives under
> `.planning/phases/175-integrated-gate-re-freeze-release/`; the only non-`.planning` writes are the
> four version surfaces (`.gitignore` included) and they must land **before** the gate. The complete
> blueprint is archived at `.planning/milestones/v3.26-phases/170-integrated-qualification-gate-closure/`
> — six plans, a receipt, a release record, the allowance file, the pre/post listings, and a deviation
> log that already resolved the two ordering conflicts this phase will hit again. The engineering
> surface is **sequencing and evidence discipline**, not new code.

> **Tracked-source gate (#3645):** every analog path below was verified with `git ls-files -- <path>`
> this session and is git-TRACKED source. The v3.26 seal analogs live under
> `.planning/milestones/v3.26-phases/170-…/` (tracked, read-only, in-tree — not a gitignored capability
> mirror); the 173/174 analogs live under `.planning/phases/` (tracked). No mirror paths are emitted.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `175-PREDICTION.md` | evidence doc (prediction, write-first) | write-first record | `174-PREDECLARATION.md:1-8` (shape) + `173-04-SUMMARY.md:113-129` (table content) | role-match |
| `evidence/skip-allowance.txt` | config/data (copy-forward) | transform (byte copy) | `170-…/evidence/skip-allowance.txt` (sha256 `2e72f23a…`) | exact |
| `evidence/sealed-evidence.sha256` | evidence (listing, pre-run) | file-I/O | `170-…/evidence/sealed-167-evidence.sha256` | exact |
| `evidence/sealed-evidence.post.sha256` | evidence (listing, post-run) | file-I/O | `170-…/evidence/sealed-167-evidence.post.sha256` | exact |
| `evidence/175-EVIDENCE-MANIFEST.jsonl` | append-only manifest (instrument-written) | event-driven (one `gate` row) | `170-…/evidence/170-EVIDENCE-MANIFEST.jsonl:1` | exact |
| `evidence/gate-raw/<candidateSha>/*.txt` (8 files) | evidence (raw captures, instrument-written) | file-I/O | `170-…/evidence/gate-raw/d7421c67…/` (8 files) | exact |
| `175-GATE.md` | receipt (instrument-rendered) | transform | `170-…/170-GATE.md` + `renderGateMd` (`gate.mjs:535-579`) | exact |
| `175-RELEASE.md` | release record | transform (verbatim transcript) | `170-…/170-RELEASE.md` | exact |
| `175-0N-PLAN.md` / `175-0N-SUMMARY.md` | planning artifact | transform | `170-0N-PLAN.md` / `170-0N-SUMMARY.md` (esp. `170-03-PLAN.md`, `170-06-PLAN.md`) | exact |
| `package.json` + `package-lock.json` | config (release identity) | transform | `test/release-identity.test.mjs:33-55` is the contract; mechanics §A3 below | exact |
| `CHANGELOG.md` | docs (release record) | transform | `CHANGELOG.md:8` + the `[3.26.0]` entry `:25-31` | exact |
| `test/release-identity.test.mjs` | test (identity pin) | transform | itself — `:33-55` literal + append-only reason string `:37` | exact |
| `.gitignore` | config | append a line | itself — `:15-17` (`.gsd/` block) | exact |
| `.planning/MILESTONES.md` | planning artifact (close entry) | transform | `:3-18` (the v3.26 close entry) | exact |
| `.planning/STATE.md` | planning artifact (baseline + position) | transform | itself — `:1-19`, `:30-37`, `:81`, `:46-54`, `:127-131` | exact |
| `.planning/ROADMAP.md` | planning artifact (phase close) | transform | itself — `:39`, `:151-163`, `:170-176` | exact |
| `.planning/phases/175-…/evidence/gate-raw/` (dir) | evidence container | file-I/O | created by the instrument (`mkdirSync recursive`) | exact |

**Deliberately NOT modified (decision, not omission):** `.planning/REQUIREMENTS.md` — D-18 forbids
touching the house-standard paragraph; the close entry instead carries a one-line reminder that the
next milestone's house standard must cite the v3.27 numbers. `.planning/PROJECT.md` is optional in
scope (RESEARCH Open Q4) — if not written, say so explicitly in the close entry so the record has no
silent hole.

---

## Pattern Assignments

### `175-PREDICTION.md` (evidence doc, write-first)

**Analog:** `174-PREDECLARATION.md:1-8` for the *shape of a pre-run artifact* (status block, timestamp,
frozen inputs) and `173-04-SUMMARY.md:113-129` for the *content shape* (per-file delta table +
predicted-vs-observed pair).

**Why:** D-12 / SC1 — the prediction must exist before the run, computed as baseline + counted new
cases, never a pre-scan of collected totals. 174 already demonstrated the "authored BEFORE the first
launch" fence; 173 demonstrated the arithmetic table.

**Pre-run status block — copy this shape** (`174-PREDECLARATION.md:3-8`):
````markdown
```
Status: PREDICTED — before the gate invocation (D-12 / SC1)
authoredAt: 2026-12-12T…Z
baseline: v3.26 close (d7421c67) — 3576 / 3542 / 0 / 34, skip digest 7b68e6aa…
anchor: <candidate SHA captured at pre-state, D-02>
```
````

**Delta table + predicted line — copy this shape** (`173-04-SUMMARY.md:113-129`, abridged):
```markdown
## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 18 | 19 | +1 | … |

**Predicted full-suite quadruple** (arithmetic inputs …, stated BEFORE the full-suite run):
`3576 + 9 + 23 + 24 + 7 + 9 = 3648 tests / 3614 pass / 0 fail / 34 skipped`

**Observed full-suite quadruple** (`node --test …`): [filled after the gate row exists]

- `predicted == observed`: [yes/no — every axis]
```

**The five delta rows this phase must contain** (RESEARCH §Pattern 1, measured this session):
`admission-policy` +9, `time-timer` +23, `time-timer-client` +24, `token-gate-pins` +7, `pass-token`
10→19 (+9) → **3648 / 3614 / 0 / 34**. Cross-check rows: `i18n-core-features`, `notif-hydration`,
`release-identity` = assertion-only edits, 0 case delta.

**Hard constraint:** the observed column stays empty until the gate row exists. If the observed
quadruple differs, D-13 halts the seal for per-file attribution — never rewrite the prediction.

---

### `evidence/skip-allowance.txt` (config/data, copy-forward)

**Analog:** `.planning/milestones/v3.26-phases/170-integrated-qualification-gate-closure/evidence/skip-allowance.txt`
— **sha256 `2e72f23a8e5f04fc2ca9c71c6f402cd4f288fcf595d39ddc7acc2895cafe9632`**, 18 lines, three `±` delta lines (re-verified this session).

**Why:** D-05 — counts are expected unchanged, so the allowance is a **byte-identical copy-forward**
with a provenance header naming 175. Any rewrite is an unforced refusal risk: the `+`/`-` sums must
equal the observed diff and the observed digest is already `7b68e6aa…`.

**Exact source lines to reproduce** (`skip-allowance.txt:16-18`):
```
-1 pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)
+1 pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
+1 pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
```
> Copy the three delta lines **byte-for-byte** from the 170 file (`skip-allowance.txt:16-18`; the lines
> above are transcribed from that tracked read — still verify `diff` against the source before commit).
> Rewrite only the `#` header's phase name/number (167→175 chain) and keep the three `±` lines untouched.

**Header shape to copy** (`skip-allowance.txt:1-15`):
```
# skip-allowance.txt — 175 gate run, copied forward from the archived 170 allowance
# Reference: .planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt
#            (sealed d5dc5eee… — byte-identical, never rewritten)
# Provenance: copied VERBATIM (byte-for-byte) from
#             .planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt
#             — the archived allowance still reconciles ok: true, added 2 / removed 1, unchanged
# Nature: a SUBSTITUTION, not an addition …
```

**Grammar the instrument enforces:** `reconcileWithAllowance` (`scripts/qualify/gate.mjs:323-356`) —
`^(+-)(\d+) (.*)$`, multiplicities, verbatim-name coverage, `Σ± == |delta|`; zero-delta padding lines
are refused. The file must exist before `--run` or the gate exits 2.

---

### `evidence/sealed-evidence.sha256` + `evidence/sealed-evidence.post.sha256` (evidence, file-I/O)

**Analog:** `170-…/evidence/sealed-167-evidence.sha256` and `.post.sha256` (both tracked, 1,273 lines each).

**Why:** D-07/D-08 freeze the method — a sorted `sha256sum` listing, whose aggregate is the sha256 of
the *listing file*, compared with `cmp`. A single tree hash cannot detect "one file added, one
removed".

**Command set — use verbatim** (RESEARCH §Pattern 3; the 170 recipe is at `170-03-PLAN.md:92`):
```bash
E=.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence
find "$E" -type f -print0 | xargs -0 sha256sum | LC_ALL=C sort -k2 \
  > "$P/evidence/sealed-evidence.sha256"          # before the gate
# … gate run …
find "$E" -type f -print0 | xargs -0 sha256sum | LC_ALL=C sort -k2 \
  > "$P/evidence/sealed-evidence.post.sha256"     # after the gate
cmp "$P/evidence/sealed-evidence.sha256" "$P/evidence/sealed-evidence.post.sha256"   # silent
```

**Acceptance values (re-measured this session, unchanged from v3.26):**
`wc -l` → **1273**; `sha256sum <listing>` → **`1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`**.
Both are also asserted together with the clean-tree conditions in `170-03-PLAN.md:99` — reuse that
one-liner's shape (`-eq 1273` + `= 1bfb3fbc…` + two empty `git status` probes + 40-hex HEAD).

**Secondary (optional, RESEARCH Open Q2 recommendation):** a second listing over all of
`.planning/milestones/` (4,403 files) may be added as a *new* baseline proven stable only across this
run — never in place of the 167 primary.

---

### `evidence/175-EVIDENCE-MANIFEST.jsonl` (append-only manifest, instrument-written)

**Analog:** `170-…/evidence/170-EVIDENCE-MANIFEST.jsonl:1` — one `kind:"gate"` row. The key set is
what `buildGateRow` still emits (`scripts/qualify/gate.mjs:506-531`).

**The row shape (abridged from the tracked analog; the 170 figures shown, 175's will differ):**
```json
{"kind":"gate","engine":"sqlite","version":"node v24.21.0 / sqlite 3.53.4","machine":"local","cohort":"ordinary-gate",
 "candidateSha":"d7421c6733882569bd1b23b94895f5e13d1dfead","tests":3576,"pass":3542,"fail":0,"skip":34,
 "exitCode":0,"allGreen":true,"commandExitCodes":{"lint":0,"formatCheck":0,"build":0,"test":0},
 "d06Attestation":"EMPTY",
 "hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0","test":"exit 0"},
 "skipMultisetDigest":"7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e",
 "allowance":{"file":"…/evidence/skip-allowance.txt","added":2,"removed":1},
 "refrozen":{"tests":3576,"pass":3542,"skip":34},
 "rawDigests":{"lint.stdout":"bf22859f…","lint.stderr":"e3b0c442…","formatCheck.stdout":"7bcad222…",
               "formatCheck.stderr":"e3b0c442…","build.stdout":"caf32144…","build.stderr":"ba8f1143…",
               "test.stdout":"2d4d40c4…","test.stderr":"e3b0c442…"}}
```
Key facts worth pinning: `rawDigests` has exactly **8** entries; empty stderr digests are
`e3b0c442…` (sha256 of the empty string); `refrozen` mirrors the row's own observed footer.

**Expected at 175:** `tests 3648 / pass 3614 / fail 0 / skip 34`, `exitCode 0`, `allGreen true`,
`d06Attestation "EMPTY"`, digest `7b68e6aa…`, `added 2 removed 1`, `refrozen {3648,3614,34}`.

**Judge probe — copy the 170 shape** (`170-03-PLAN.md:120-140`, `<automated>` block; RESEARCH §Code
Examples reprint it with 175's paths). It must print `GATE_ROW_OK 3648 3614 0 34 7b68e6aa`. Critical
detail from 170: **identify the row by its `candidateSha`, never by `git rev-parse HEAD`** — the
evidence commit moves HEAD past the candidate.

**Write mechanics:** the instrument's defaults point at the archived phase — `WRITE_ROOT` default is
the 168 dir, `MANIFEST_OUT` default is `167-EVIDENCE-MANIFEST.jsonl`, `--candidate` defaults to the
archived `167-SEAL.json` (`gate.mjs:87-120`). A default-shaped run is refused or writes into preserved
evidence. Pass `--out`, `--manifest`, `--receipt`, `--candidate` explicitly; never
`--allow-archive-write`; never `GSD_QUALIFY_EVIDENCE_ROOT` *and* explicit flags disagreeing.

---

### `evidence/gate-raw/<candidateSha>/*.txt` (evidence, instrument-written)

**Analog:** `170-…/evidence/gate-raw/d7421c6733882569bd1b23b94895f5e13d1dfead/` — 8 files:
`{lint,formatCheck,build,test}-{stdout,stderr}.txt`.

**Do not create these by hand.** `runGateCommands` (`gate.mjs:443-470`) does `mkdirSync(rawDir,
{recursive:true})` then writes each file; the row's 8 `rawDigests` must match their bytes. A hand
redirect has no digest and cannot be cited. 170 asserted exactly 4 `-stdout` + 4 `-stderr` files
(`170-03-PLAN.md:120-140`).

---

### `175-GATE.md` (receipt, instrument-rendered)

**Analog:** the template **is code** — `renderGateMd` (`scripts/qualify/gate.mjs:535-579`); the rendered
precedent is `170-…/170-GATE.md` (39 lines).

**Rendered shape (from `170-GATE.md`):**
```markdown
# 167-GATE — ordinary-gate attempt receipt

Candidate: `<40-hex>` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10442ms | `lint-stdout.txt` `bf22859fff75…` |
…

Suite footer (native spec): tests 3576 / pass 3542 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation
## Hygiene
## D-06 flake attestation
**EMPTY** — …
Re-frozen baseline (167-10 judges this row): tests 3576 / pass 3542 / skip 34.
```

**Known cosmetic staleness — record, do not fix:** the title is hardcoded `# 167-GATE …` and the
sealed-reference line prints the pre-archive `.planning/phases/160-…` path (`gate.mjs:547`, `:561`).
170 recorded both in its SUMMARY and left them (`170-PATTERNS.md:231`). Editing the instrument during
a seal phase would move a non-`.planning` byte after the gate — forbidden by D-14/SC3.

---

### `175-RELEASE.md` (release record, verbatim transcript)

**Analog:** `170-…/170-RELEASE.md` (99 lines). Five sections, each a verbatim transcript.

**Section skeleton to reproduce** (`170-RELEASE.md:1-99`):
````markdown
# 175 — Release Record: v3.27.0

Recorded 2026-12-12 by plan 175-0N. All outputs verbatim from the commands shown.

## Pre-tag checks

Latest-tag probe (AC-2 version derivation):

```
$ git tag --list 'v*' --sort=-v:refname | head -1
v3.26.3
```

`v3.27.0` did not exist before this plan (`git tag --list 'v3.27*'` → empty).

Tagged commit (CAND = HEAD at tagging time):

```
$ git rev-parse HEAD
<40-hex>
```

1. Non-planning working tree clean:            # git status --porcelain -- . ':!.planning'   → (empty)
2. Tagged tree equals the measured tree:       # git diff --stat <row candidateSha> <CAND> -- . ':!.planning' → (empty)
3. Gate-row candidate is an ancestor:          # git merge-base --is-ancestor <row candidateSha> <CAND> → exit 0
4. package.json at the tagged commit:          # git show <CAND>:package.json → "version": "3.27.0"

## Push outputs
## Tag object                    # git rev-parse v3.27.0 / ^{commit} / cat-file -t → tag
## Exact tag message
## Publish confirmation          # run id, URL, status/conclusion, docker-publish job conclusion — verbatim
````

**The four pre-tag checks, verbatim labels and commands** (`170-RELEASE.md:23-44`) — reuse them
unchanged, only the SHAs and version change:
```bash
git status --porcelain -- . ':!.planning'                      # (empty)
git diff --stat <row-candidateSha> <CAND> -- . ':!.planning'    # (empty)
git merge-base --is-ancestor <row-candidateSha> <CAND>          # exit 0
git show <CAND>:package.json | sed -n '3p'                      # "version": "3.27.0"
git tag --list v3.27.0                                          # must be empty (no reuse)
```

**The candidate-vs-tagged-SHA note is mandatory** (170 hit the deviation and documented it,
`170-RELEASE.md:75`): the tag message's short SHA is the **tagged** commit while the gate row's
`candidateSha` is the **measured** one; record both and state that the non-`.planning` diff between
them is empty. RESEARCH Open Q5 recommends naming both in the tag message:
`candidate <cand-8> (tagged tree <tagged-8>, non-.planning diff empty)`.

**Tag object + publish blocks** (`170-RELEASE.md:60-99`): `git rev-parse <tag>` (object id),
`git rev-parse <tag>^{commit}`, `git cat-file -t <tag>` → `tag`; then the three `gh` commands and the
`status`/`conclusion` fields copied **verbatim**, including a failure if that is what happened
(D-11/D-15). Commands:
```bash
gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json status,conclusion
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json jobs     # docker-publish job conclusion
```
170's published verdict form to mirror (`170-RELEASE.md:99`): "Verdict: **docker-publish run <id>
concluded `success`.** Tag untouched — `git rev-parse v3.26.0^{commit}` remains `<sha>`."

**Publish-failure branch (D-15):** record verbatim, stop — no `git tag -f`, no deletion, no
force-push. The record's last line then states the tag was left where it is.

---

### `175-0N-PLAN.md` / `175-0N-SUMMARY.md` (planning artifacts)

**Analog:** `170-03-PLAN.md` (pre-state + gate + judge tasks) and `170-06-PLAN.md` (release task), plus
their SUMMARYs. These are the planner's own outputs — cite them as the task-shape reference.

**Task-shape patterns worth copying verbatim into 175 plans:**

1. Pre-state task with the instrument's own predicate (`170-03-PLAN.md:96-107`): import
   `preflightProblems`, compute the sealed listing, assert both `git status` probes empty, pin
   `HEAD` once — *"Record the SHA — every later command uses it, never a re-derived value."*
2. Gate task with the "never wrap in `&&`" warning and the exit-code table (`170-03-PLAN.md:109-166`):
   `0` = green row, `1` = honest refusal/red (raw files stay — diagnose, do not re-run blind),
   `2` = usage. *"Do not edit any file while the gate runs."*
3. Release task ordered **checks → push `main` → tag → push tag → poll** (`170-06-PLAN.md:86-97`),
   with the worked example of the one unrecoverable mistake: *"a tag over an unmeasured tree is the
   one unrecoverable mistake this plan can make."*
4. `reversibility` attribute on the tagging task (`170-06-PLAN.md:96`): `costly` — copy that rating
   for the 175 tag task (D-03/D-10 call it one-way).
5. SUMMARY delta log shape: `170-02-SUMMARY.md:69` (`IDENTITY_OK 4`, `2/2 pass`, *"no `v3.26*` tag
   exists (tagging is 170-06)"*) — state which surfaces moved, which probe proved it, and what was
   deliberately left undone.

---

### `package.json` + `package-lock.json` (config, release identity)

**Analog / contract:** `test/release-identity.test.mjs:33-55` — the test *is* the pattern; a partial
bump goes red inside the gate's own `npm test`.

**Current state (measured this session):** `package.json` `version` = **`3.26.3`**; latest tag
`v3.26.3`; `CHANGELOG.md:8` first heading = `## [3.26.3]`; `test/release-identity.test.mjs:36`
literal = `'3.26.3'`. **Target: `3.27.0`** (RESEARCH Open Q1 recommendation — semver-valid tag
`v3.27.0`, so `docker/metadata-action`'s `type=semver` emits `3.27.0` + `3.27` + `latest`).

**Mechanics — the only sanctioned route** (`170-PATTERNS.md:106-110`):
```bash
npm version 3.27.0 --no-git-tag-version    # writes package.json:3 + package-lock.json:3 + :9 (both fields)
node --test test/release-identity.test.mjs # BEFORE the gate — 2/2
```
Never hand-edit `package-lock.json` (D-121-5 split-brain class); `--no-git-tag-version` guarantees no
commit and no tag.

**Ordering — the single most important correction to D-09 as worded:** the bump lands **before** the
gate, in its own code-bearing commit (v3.26 precedent `a57babe4 chore(170-02): four-surface
release-identity bump to 3.26.0`). A post-gate bump makes the gate's own `npm test` stale *and* puts a
non-`.planning` byte between the measured candidate and the tagged commit, failing
`git diff --stat <cand> <tag^{commit}> -- . ':!.planning'`. The seal commit stays `.planning`-only and
the tag points at its descendant. State this reading explicitly in the plan (RESEARCH Pitfall 1).

**Stale-literal sweep** (`170-02-PLAN.md:112` probe, `170-PATTERNS.md:133`):
```bash
grep -rn "3\.26\.3" --include='*.mjs' --include='*.md' --include='*.json' . \
  | grep -v node_modules | grep -v '\.planning/'
```
Only `CHANGELOG.md` history and the `test/release-identity.test.mjs` reason string may retain the old
literal.

---

### `CHANGELOG.md` (docs, release record)

**Analog:** `CHANGELOG.md:8` (current first heading) and the `[3.26.0]` milestone entry `:25-31` as the
body precedent.

**Insert above `:8`, matching the exact convention `## [x.y.z] — YYYY-MM-DD — <title>`:**
```markdown
## [3.27.0] — 2026-12-12 — v3.27 Everything Carried: timer start/stop, admission policy read, token-gate per-route pins, sealed-candidate evidence reopen, integrated gate re-freeze (phases 171–175)
```
Body bullets follow `:25-31`: one bullet per phase, name what shipped, and — where a prior bump was
incomplete — say so explicitly (the 3.26.0 entry does this for Phase 169).

**Two hard constraints:**
1. `CHANGELOG.md` sits at repo root and is **not** in `.prettierignore` (which excludes `.planning`,
   `docs`, `README.md`). It passes `npx prettier --check CHANGELOG.md` today — a hand-written entry
   must too (RESEARCH Pitfall 2). Run `npx prettier --check CHANGELOG.md` before the gate.
2. Every relative link in the new entry must resolve from the repo root — `test/release-identity.test.mjs:77-94`
   sweeps **all** sections. The safest form is what 3.26.x uses: **no relative links** in the entry.

---

### `test/release-identity.test.mjs` (test, identity pin)

**Analog:** itself — `:33-55` (four assertions) and `:77-94` (all-sections link sweep).

**Two edits, both hand-made:**

1. `:36` literal `'3.26.3'` → `'3.27.0'`.
2. `:37` **append-only** reason string — extend, never shorten. Current tail:
```
… v3.26.1 carries the post-release 170-REVIEW info fixes IN-01/IN-02 — HARD-01 pin comment-shape exclusion + coarse-count backstop; v3.26.2 carries the Phase 171 carried-work discharge (todo 134 record, PROC-01 tagging-rule scope, PROC-02 eslint attestation, PROC-03 wiki-debt adjudication, ADM-01 admission evidence walk) — zero product bytes
```
Append one clause in the same shape, e.g. `; v3.27.0 closes the v3.27 Everything Carried milestone
(phases 171–175: timer start/stop, admission policy read, token-gate per-route pins, sealed-candidate
evidence reopen, integrated gate re-freeze)`. The v3.26.3 entry in `CHANGELOG.md:10` exists precisely
because a previous milestone missed this clause — do not repeat it.

**Verify before the gate:**
```bash
node --test test/release-identity.test.mjs     # 2 tests / 2 pass (both assertions + link sweep)
```

---

### `.gitignore` (config)

**Analog:** itself — the `.gsd/` block at `:15-18` with its one-line rationale comment.

**Why:** RESEARCH Pitfall 3 — `.claude/` is untracked at repo root today (`git status --porcelain`
shows `?? .claude/`), which alone makes the pre-tag check `git status --porcelain -- . ':!.planning'`
non-empty. It is a *non-`.planning`* path, so the tree would not equal the measured candidate.

**Exact append shape (mirroring `:15-18`):**
```gitignore
# GSD runtime state (dispatch sentinel, milestone lock) is machine-local
.gsd/
.planning/milestone.lock
.planning/state.json
# agent worker artifacts (machine-local)
.claude/          ← the one line this phase adds
```

**Timing:** it is a non-`.planning` byte — it must land in the **pre-gate** commit, before the
candidate is captured. Verify: `git status --porcelain -- . ':!.planning'` → empty.

---

### `.planning/MILESTONES.md` (planning artifact, close entry)

**Analog:** `:3-18` — the v3.26 close entry. New v3.27 entry goes **immediately above** it, under the
`# Milestones` title.

**Exact structural template (from `:3-18`):**
```markdown
## v3.27 Everything Carried (Shipped: 2026-12-12)

**Phases completed:** 5 phases, N plans, M tasks

**Key accomplishments:**
- <per-phase bullets, one dense bullet each, every figure sourced from the gate row / a register / a disposition file>
- One honest gate row recorded at candidate `<sha>…` — 3648/3614/0/34, all four commands exit 0, D-06 EMPTY — and the sealed 167 evidence tree proven byte-identical across the run (1,273 files, pre/post `cmp` silent, nothing written under `.planning/milestones/`).
- Tagged `v3.27.0` (annotated, object <id>) on the measured candidate's descendant <sha> after the checks→push→tag ordering, pushed it, confirmed docker-publish run <id> concluded `success`, and recorded the verdict verbatim in 175-RELEASE.md and STATE.md.
```
The `v3.26` bullets at `:14-18` are the four bullets this phase must produce in its own words:
release-identity finality, the gate row + byte-identity, the re-freeze accounting, and the tag/publish
conclusion.

**Additional blocks the v3.26 entry does not carry but this phase's decisions require:**
- **Prediction beside observation** (D-12/SC1) — the delta table from `175-PREDICTION.md` plus a
  `predicted == observed` line (173-04's phrasing: *"`predicted == observed`: yes (every axis)"*).
- **Skip reconciliation** (D-04/SC2) — observed count 34, digest `7b68e6aa…`, allowance `ok: true`,
  +2/−1, zero problems, per-skip attribution pointing at `175-GATE.md`.
- **One-line reminder for the next milestone** (D-18) — its house standard must cite the v3.27 numbers
  (3648/3614/0/34, candidate SHA, skip digest), because `REQUIREMENTS.md` still cites 3576.
- **Publish conclusion, verbatim** — added in the follow-up commit after the tag push (D-11);
  the entry is committed twice: once at seal time (without the conclusion), once after the poll.

**Do not** renumber or reword any allowance line here. The entry *cites* the allowance; the allowance
file *is* the text (D-06/SC2).

---

### `.planning/STATE.md` (planning artifact, baseline + close)

**Analog:** itself. Six fields/blocks move together.

**1. Frontmatter `:1-19`** — the shape to update:
```yaml
---
gsd_state_version: "1.0"
milestone: v3.27
milestone_name: Everything Carried
current_phase: 175                      # was 174
current_phase_name: Integrated Gate Re-Freeze & Release
status: complete                        # was executing
stopped_at: Phase 175 sealed — v3.27.0 tagged and published
last_updated: "<iso>"
last_activity: 2026-12-12
last_activity_desc: Phase 175 executed — gate re-frozen, sealed tree proven, v3.27.0 released
state_head: <new HEAD>
progress:
  total_phases: 5
  completed_phases: 5                   # was 4
  total_plans: 19+N
  completed_plans: 19+N
  percent: 100                          # was 80
---
```

**2. `## Current Position` `:30-37`** — phase/plan/status/last activity + the `[████████░░] 80%` bar
shape → `100%`.

**3. `## Performance Metrics` by-phase table `:46-54`** — `| 175 | TBD | — | — |` → the real plan
count (the `| 171 | 1 | 1 | ~35 min |` row is the fully-populated shape).

**4. The carried baseline line — `:81`, the D-17 target, verbatim today:**
```
- Carried baseline: **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0** (v3.26 close, digest `7b68e6aa…`, allowance +2/−1 `ok: true`); QUAL-01 re-freezes once with predicted = observed
```
Rewritten to cite the v3.27 freeze — candidate SHA, observed quadruple, skip digest:
```
- Carried baseline: **3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0** (v3.27 close, candidate `<sha>`, digest `7b68e6aa…`, allowance +2/−1 `ok: true`); QUAL-01 re-froze once with predicted = observed — see 175-PREDICTION.md and the MILESTONES.md v3.27 close entry
```
This single line is the one the next milestone's planner reads (D-17) — it must be updated in the
**seal commit**.

**5. `## Accumulated Context → Decisions`** — append the v3.27 freeze bullet in the established
`- [Phase 174]: …` shape (e.g. `- [Phase 175]: gate re-frozen at <sha> — 3648/3614/0/34,
digest unchanged, byte-identity 1,273 files / 1bfb3fbc…, D-06 EMPTY`).

**6. `## Session Continuity` `:127-131`** — `Last session` / `Stopped at` / `Resume file`.

**Caution:** the seal commit is `.planning`-only. Do not let a STATE edit drag in a non-`.planning`
byte after the candidate is captured.

---

### `.planning/ROADMAP.md` (planning artifact, phase close)

**Analog:** itself — the three places already closed for 171–174.

**Three edits:**
1. `:39` checkbox: `- [ ] **Phase 175: …` → `- [x] **Phase 175: … (completed 2026-12-12)`
2. `:151-163` detail block: `**Plans**: TBD` → `**Plans**: N/N plans complete`, and replace the stub
   list with one terse line per plan (the 171/172 blocks at `:55-58` are the shape).
3. `:170-176` progress table row:
```
| 175. Integrated Gate Re-Freeze & Release | v3.27 | 0/TBD | Not started | - |
```
→
```
| 175. Integrated Gate Re-Freeze & Release | v3.27 | N/N | Complete | 2026-12-12 |
```

**Also in scope (RESEARCH Pitfall 10):** the file currently has an **uncommitted** 174-completion edit
(`git status --porcelain` → `M .planning/ROADMAP.md`). Commit it **before** the candidate is captured,
or the "measured candidate" claim is prose rather than fact. The 175 close edit itself lands in the
seal commit.

---

## Shared Patterns

### The instrument is the oracle — three seams, zero re-implementation

**Source:** `scripts/qualify/gate.mjs` exports — `preflightProblems` `:214`, `extractSkipNames` `:251`,
`multisetDigest` `:268`, `reconcileWithAllowance` `:323`, `d06AttestationFor` `:362`, `gateExitCode`
`:423`, `gateAllGreen` `:428`, `runGateCommands` `:443`, `buildGateRow` `:506`, `renderGateMd` `:535`.
**Apply to:** every gate / allowance / integrity claim in the phase.

```js
import { preflightProblems, extractSkipNames, multisetDigest, reconcileWithAllowance }
  from './scripts/qualify/gate.mjs';
// preflight: preflightProblems(process.env) must be [] before --run
// cheap multiset check: 34 names, 7b68e6aa…, reconcile ok:true, added 2, removed 1 (measured this session)
```
Never hand-roll `&&` chains, `grep|sed|sort` pipelines, or set-diffs. Importing the exports for a cheap
check is legitimate use of the same bytes, not a re-implementation — and it is **not** a substitute for
the one instrument run (D-01): it produces no row, no D-06 attestation, no raw digests.

### Explicit write targets, always

**Source:** `gate.mjs:87-120` (defaults point into the archive) and `:636-647` (resolve-then-refuse
before the first child spawns).
**Apply to:** the single gate invocation. Pass all of `--allowance --candidate --out --manifest
--receipt`; never `--allow-archive-write`.

```bash
P=.planning/phases/175-integrated-gate-re-freeze-release
CAND=$(git rev-parse HEAD)                      # D-02: capture BEFORE the run
node scripts/qualify/gate.mjs --run \
  --allowance "$P/evidence/skip-allowance.txt" \
  --candidate "$CAND" \
  --out       "$P/evidence/gate-raw/$CAND" \
  --manifest  "$P/evidence/175-EVIDENCE-MANIFEST.jsonl" \
  --receipt   "$P/175-GATE.md"
```

### Candidate identity + drift proof (git, not a new script)

**Source:** `git rev-parse HEAD` (40-hex; the instrument's own regex `/^[0-9a-f]{40}$/` at
`gate.mjs:629-633`) and the gap-closing probes from `170-06-PLAN.md:86-88`.
**Apply to:** the candidate pin, every post-gate commit, and the pre-tag checks.

```bash
git status --porcelain -- . ':!.planning'                 # MUST be empty before the run and before every commit
CAND=$(git rev-parse HEAD); test "${#CAND}" -eq 40 && echo "candidate=$CAND"
git diff --stat "$CAND" HEAD -- . ':!.planning'           # MUST be empty at pre-tag time
git merge-base --is-ancestor "$CAND" HEAD                 # exit 0
```
`seal-candidate.mjs` is **not** reusable (its `PINNED_INPUTS` names a path that no longer exists,
`scripts/qualify/seal-candidate.mjs:56-65`) — 170 recorded this; do not reach for it.

### Append-only evidence discipline

**Source:** the sealed 167 manifest's own row notes + `insideArchive` (`gate.mjs:113-116`) + the
refusal at `:642-647`.
**Apply to:** every `evidence/` file and every MILESTONES entry. A red row is never retracted by
editing — a re-run appends a new row keyed to a new candidate. The 1,273-file `cmp` is the backstop
for every write path in the phase. `git status --porcelain .planning/milestones/` must print nothing,
before and after.

### Halt, never repair (the stop-on-delta discipline)

**Source:** D-05/D-06/D-13/D-14/D-15/D-16 + the `fails_when` prose of `170-03-PLAN.md:120-140`, which
already encodes the rule for a gate row (*"Never re-run the gate to fix this — diagnose from the raw
files, and if a row is genuinely wrong, commit a new candidate"*).
**Apply to:** all five stop conditions this phase can hit —
observed quadruple ≠ prediction (D-13), observed skip multiset ≠ frozen reference (D-06), any gate leg
exit ≠ 0 (D-14), a new flake signature → claim D-06 NOT-EMPTY and stop (D-16), publish failure (D-15).
In every branch the record states what was observed, no partial seal is written, and no tag is created.
The one distinction to keep: `refrozen` is judged for **internal consistency** with the row's own
footer, so a *documented* deviation is honest; an *undocumented* one is a refusal.

### Release tagging rules own the sequence

**Source:** `AGENTS.md` §Release tagging rules 1–5; `.github/workflows/ci.yml` (`docker-publish`,
tag-triggered).
**Apply to:** the release task only.

```
checks → git push origin main → git tag -a v3.27.0 -m "<msg>" <CAND> → git push origin v3.27.0
       → gh run list / gh run view --json status,conclusion / --json jobs → record verbatim
```
- `main` is **135 commits ahead of `origin/main`** (measured; `origin/main` = `92dbbda3`) — the branch
  push is not optional, and it will trigger a second CI run beside the tag run (v3.26 saw 48624323440
  main / 48624323322 tag).
- No `git tag -f`, no deletion, no force-push, no lightweight tag. A failed publish is recorded and
  the work stops (D-15).
- Budget a poll window (~12 min for v3.26); polling `gh` is not a byte-identity re-run.

### Prose artifacts carry their measurements inline

**Source:** global `AGENTS.md` §Critères de fin (*"Toute commande de vérification exécutée doit être
citée avec son résultat"*) and the whole `170-RELEASE.md` file, which is transcripts rather than
claims.
**Apply to:** `175-PREDICTION.md`, `175-GATE.md` (rendered, so inherent), `175-RELEASE.md`, the
MILESTONES entry and the SUMMARYs. Every number gets `$ <command>` + its output, or a pointer to the
row/field it came from. No adjective stands in for a `gh` field.

---

## No Direct Analog (use the frozen recipe verbatim)

| File | Role | Data Flow | Reason / what to use instead |
|---|---|---|---|
| `evidence/sealed-evidence.sha256` (pre) | evidence listing | file-I/O | No integrity manifest of this shape exists as *source*; the 170 pair is the **precedent file** to reproduce, not to import. Use the RESEARCH §Pattern 3 recipe verbatim; acceptance = `1273` lines + `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`. |
| `evidence/sealed-evidence.post.sha256` (post) | evidence listing | file-I/O | Same recipe re-run; acceptance adds `cmp` **silence** against the pre file — an aggregate-only comparison would miss a file added as another was removed. |

Everything else has a tracked analog (the 170 seal directory covers 12 of the 17 rows outright).

---

## Verification Commands (per task / per wave)

```bash
# Wave 0 — the prediction exists before anything runs
test -s .planning/phases/175-integrated-gate-re-freeze-release/175-PREDICTION.md

# Pre-gate — release identity across all four surfaces + the stale-literal sweep
node --test test/release-identity.test.mjs          # 2 tests / 2 pass
npx prettier --check CHANGELOG.md                   # exit 0 (CHANGELOG is NOT prettier-ignored)
grep -rn "3\.26\.3" --include='*.mjs' --include='*.md' --include='*.json' . \
  | grep -v node_modules | grep -v '\.planning/'    # only CHANGELOG history + the pin message

# Pre-gate — hygiene (Pitfall 3 + Pitfall 10)
git status --porcelain -- . ':!.planning'           # empty (requires .claude/ in .gitignore)
git status --porcelain                              # empty — 174's ROADMAP edit committed

# Pre-state — preflight + sealed listing + candidate pin (170-03-PLAN.md:99 shape)
node --input-type=module -e 'import { preflightProblems } from "./scripts/qualify/gate.mjs";
  const p = preflightProblems(process.env); if (p.length) { console.error(p); process.exit(1); }'
wc -l < "$P/evidence/sealed-evidence.sha256"        # 1273
sha256sum "$P/evidence/sealed-evidence.sha256" | cut -d' ' -f1   # 1bfb3fbc…
sha256sum "$P/evidence/skip-allowance.txt" | cut -d' ' -f1       # 2e72f23a…

# The gate — once, ~10 min (576 s test leg measured), machine idle
node scripts/qualify/gate.mjs --run --allowance … --candidate … --out … --manifest … --receipt …

# Judge the row — must print GATE_ROW_OK 3648 3614 0 34 7b68e6aa
node -e '…row judge, keyed by candidateSha…' "$P/evidence/175-EVIDENCE-MANIFEST.jsonl" "$CAND"

# SC4 — sealed evidence untouched
cmp "$P/evidence/sealed-evidence.sha256" "$P/evidence/sealed-evidence.post.sha256"   # silent
git status --porcelain .planning/milestones/                                        # empty

# Pre-tag — four checks + no-reuse probe
git status --porcelain -- . ':!.planning'                      # (empty)
git diff --stat "$CAND" HEAD -- . ':!.planning'                # (empty)
git merge-base --is-ancestor "$CAND" HEAD                      # exit 0
git show HEAD:package.json | sed -n '3p'                       # "version": "3.27.0"
git tag --list v3.27.0                                         # empty

# Release
git push origin main
git tag -a v3.27.0 -m "…" "$CAND" && git push origin v3.27.0
gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,status,conclusion
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json status,conclusion
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json jobs
```

---

## Metadata

**Analog search scope:** `.planning/milestones/v3.26-phases/170-integrated-qualification-gate-closure/`
(all 22 tracked files + `evidence/`), `.planning/phases/173-token-gate-per-route-pins/`,
`.planning/phases/174-reopen-evidence-at-the-sealed-candidate/`, `.planning/{MILESTONES,STATE,ROADMAP,REQUIREMENTS}.md`,
`scripts/qualify/gate.mjs`, `test/release-identity.test.mjs`, `package.json`, `package-lock.json`,
`CHANGELOG.md`, `.gitignore`.
**Files read:** 19 (all git-tracked; every named analog verified with `git ls-files --`).
**Measurements re-taken at mapping time:** `package.json` version `3.26.3`; skip-allowance sha256
`2e72f23a…`; `.gitignore` `.gsd/` block at `:15-17`; `git status --porcelain` → `M .planning/ROADMAP.md`
+ `?? .claude/`; HEAD `d875c183`; tracked-status for all 17 analog paths.
**Pattern extraction date:** 2026-12-12.
