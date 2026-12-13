# 178-GATE — gate receipt and re-freeze record

Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10727ms | `lint-stdout.txt` `95927c4514e8…` |
| `npm run format:check` | 0 | 12720ms | `formatCheck-stdout.txt` `9b833602c3d3…` |
| `npm run build` | 0 | 4912ms | `build-stdout.txt` `a74744f7a4a4…` |
| `npm test` | 0 | 575963ms | `test-stdout.txt` `6640ddcc7bb4…` |

Suite footer (native spec): tests 3654 / pass 3620 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation

- Sealed reference: 33 names (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`).
- Observed multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.
- Allowance: `.planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt`.

- ADDED (named in the allowance): pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
- ADDED (named in the allowance): pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
- REMOVED (named in the allowance): pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)

## Hygiene

| command | result |
| --- | --- |
| lint | exit 0 |
| formatCheck | exit 0 |
| build | exit 0 |
| test | exit 0 |

## D-06 flake attestation

**EMPTY** — claimed separately from the skip multiset: the gate's own observed run shows zero failure marks and zero cancellations, so no new flake signature is attested by this gate.

Re-frozen baseline (167-10 judges this row): tests 3654 / pass 3620 / skip 34.

## Verdict (QUAL-04 / SC1) — first run, preserved

> Historical record of run 1 (re-appended verbatim after the authorized re-run re-rendered this file; durable at commits `512c104c`/`81ab42fb`/`3c91fb01`). The first receipt's rendered block and its pre-append twin live in git history at `512c104c`; its 8 raw captures too (`gate-raw/` was re-captured by the authorized re-run at the same paths).

Verdict: mismatch

- Observed quadruple: **3654 tests / 3620 pass / 0 fail / 34 skipped** — matches the predeclared prediction (`178-PREDECLARATION.md`, committed as `40511cb5` before the invocation) on every axis.
- Skip multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — equals the derived (and entering) digest.
- Allowance: added 2 / removed 1 — reconciled, no unnamed delta.
- D-06 flake attestation: EMPTY (zero failure marks, zero cancellations).
- Sealed archive listing pair: cmp-silent (4,516 files byte-identical before/after the run).
- Candidate SHA: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (the version-bump commit; `git diff --name-only <candidate> HEAD -- . ':!.planning'` empty at measurement).
- Judged at: 2026-12-13T08:18:11Z.

**The mismatch: hygiene.** `npm run lint` exited **1** (`commandExitCodes.lint = 1`, `allGreen = false`); `format:check`, `build` and `test` all exited 0. Per D-08, any hygiene command failing is a mismatch → honest negative → STOP.

**Attributed cause (known):** exactly one eslint error —
`.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:206:7  no-useless-assignment  The value assigned to 'parsed' is not used in subsequent statements`. The line shape is the Phase 178-01 hardening's per-kind index-map loop (commit `b18ba51c`); the dead `null` initializer is overwritten unconditionally by the following try/catch. The plan's D-08 invariant ("`npx eslint .` must pass before the gate") was not exercised in 178-01's verify — the hardening verify ran the validator on fixtures, never the repo-wide lint.

**Disposition per the predeclared enum:** the instrument ran exactly ONCE (D-07); the row is durable and untouched; no re-run, no hot-fix, no repair during the gate. Execution halts here: 178-03 (tag/publish) and 178-04 (closure) are NOT executed. `STATE.md` is set to `status: blocked`, `stopped_at: Phase 178 gate mismatch — owner checkpoint` (D-22). Resume only via owner decision: authorize the one-line lint fix to `.planning` evidence bytes plus a fresh authorized gate run, a diagnostic, or a deferred close.

## Owner authorization (re-run)

- **Date:** 2026-12-13 (owner decision, in-session).
- **Mismatch cause (verbatim, from the durable first row's raw capture):**
  `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs`
  `  206:7  error  The value assigned to 'parsed' is not used in subsequent statements  no-useless-assignment`
  — the sole red; `format:check`, `build`, `test` all exited 0 and every suite axis matched the predeclaration.
- **Authorized fix (one line, nothing else in the file):** line 206 `let parsed = null;` → `let parsed;` — the declaration initializer was dead (both the try and the catch assign `parsed` before any read). Behavior verified unchanged post-fix: the hardened validator run against the real ledger returns `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0`; `hunt.jsonl` sha256 still `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`; `npx eslint .` exit 0; `npx prettier --check .` exit 0 (D-08 hygiene now proven BEFORE the re-run).
- **Owner's go:** exactly ONE fresh gate invocation at the SAME candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (re-read from the predeclaration's `candidate:` line, not memory), same four fixed commands, same flags, same output paths. The manifest gains a SECOND `kind:"gate"` row at this candidate: the FIRST row is the preserved mismatch record (never rewritten), the SECOND is the authorized re-run and is the row of judgment.

## Verdict (authorized re-run)

Verdict: match

- Row of judgment: the SECOND `kind:"gate"` row at candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` in `evidence/178-EVIDENCE-MANIFEST.jsonl` (exactly 2 rows at this candidate — run 1 mismatch preserved, run 2 the authorized re-run; D-07's "exactly once" honored per-run, the second run explicitly owner-authorized above).
- Observed quadruple: **3654 tests / 3620 pass / 0 fail / 34 skipped** — equals the predeclared prediction on every axis.
- `skipMultisetDigest`: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — equals the derived (and entering) digest the predeclaration cites.
- Allowance: added 2 / removed 1 — reconciled, no unnamed delta.
- D-06 flake attestation: EMPTY.
- `commandExitCodes`: lint 0 / formatCheck 0 / build 0 / test 0 — `allGreen: true`, `exitCode: 0`; hygiene table all `exit 0`; `rawDigests` 8 entries; `refrozen` (3654/3620/34) mirrors the receipt footer.
- Sealed archive listing pair: **cmp-silent again** (4,516 files byte-identical across BOTH runs — no byte under `.planning/milestones/` moved).
- Non-`.planning` diff candidate→HEAD: empty at measurement (the measured tree is the candidate's tree).
- Judged at: 2026-12-13T08:44:08Z.

**Re-freeze record (D-10):** the house standard is re-frozen to the measured v3.28 quadruple — **3654 tests / 3620 pass / 0 fail / 34 skipped, skip digest `7b68e6aa…`** — at candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`. The re-freeze is authorized for 178-03: this candidate is the tag target (`v3.28.0`, D-15/D-16) and the diff anchor for 178-04. No product byte may move after this point.

## SC4 — audit-open structurally empty

Counted evidence, quoted verbatim from `178-PREFLIGHT.md` § SC4 (the close quotes the preflight, not memory). Counts recorded at preflight time (`authoredAt 2026-12-13T07:58:00Z`); the only delta since is REQUIREMENTS' own flip below (QUAL-04 checked by this plan), which moves the file from 8/9 to the complete 9/9.

1. **167 disposition ledger — `TERMINAL`, eight tracked items.** `sed -n '2p' .planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md` → `**Status:** TERMINAL for all eight tracked items. …` — no row left open.

2. **175 review disposition frontmatter — `open: 0` / `total: 11`.** `grep -nE '^(open|total):' …/175-REVIEW-DISPOSITION.md` → `open: 0` / `total: 11`.

3. **177 review disposition — zero open rows.** `grep -cE '\*\*open\*\*|acknowledged-open|^\| (MAJ|MIN)-[0-9]+ .*\| open[^a-z]' .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md` → `0`. The file's `## Resolution (Phase 178)` block records the closure; every 177 finding is fixed (MAJ-01/02/03, MIN-01..04) or terminal record-only (MIN-05), ADV-01..07 acknowledged no-action.

4. **REQUIREMENTS — 9/9 complete, zero unchecked bullets.** Preflight counted 8 of 9 checked with QUAL-04 the single unchecked (`grep -c '^\- \[ \]'` → 1, `grep -c '^\- \[x\]'` → 8); QUAL-04 flipped Complete by 178-03 task 1, so the file now reads 9 checked bullets, 0 unchecked, and the traceability table's nine rows all `Complete` — the counted arithmetic, not the inherited `10/10` line.

What makes this structural rather than incidental: no row in any named ledger reads `open` (167 TERMINAL ×8, 175 `open: 0`, 177 zero open rows), no requirement is carried (`Future Requirements` is empty by policy — everything not closed here gets an explicit verdict, never a silent carry), and every 177 finding is fixed or terminal. There is nothing left open for `audit-open` to find.

## Release

### Owner authorization

- **Date:** 2026-12-13 (owner decision, at the 178-03 task-2 checkpoint, after the checkpoint payload was presented: predicted-vs-observed quadruple pair, gate-row digest/exit codes/D-06, the `Verdict: match` line, the measured candidate, the cmp-silent sealed-listing result, and the SC4 counts above).
- **Decision (verbatim):** **Approve (go)** — authorized to tag and push `v3.28.0` on the measured candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` and let docker-publish run.
- The one-way nature was stated at the checkpoint: once the tag is pushed, `docker-publish` builds and publishes an immutable image; undoing it requires a NEW release, never a retag or force-move. No tag existed at the moment the checkpoint was answered (`git tag --list 'v3.28*'` empty; latest existing tag `v3.27.0`).

### Pre-tag assertions (all green, 2026-12-13, before anything was pushed)

Candidate resolved from the evidence, not from HEAD: `CAND = cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (last `kind:"gate"` row of `evidence/178-EVIDENCE-MANIFEST.jsonl`), asserted equal to the `candidate:` line of `178-PREDECLARATION.md` (one value, two records). Then, in order:

1. `git cat-file -t "$CAND"` → `commit`
2. `git merge-base --is-ancestor "$CAND" HEAD` → exit 0
3. `git diff --stat "$CAND" HEAD -- . ':!.planning'` → empty
4. `git show "$CAND":package.json` → `"version": "3.28.0"`
5. `git tag --list 'v3.28*'` → empty (no reuse)
6. `git status --porcelain` → dirty paths only under `.planning/`

### Push order (branch before tag)

Local `main` was 96 commits ahead of `origin/main` (`0f77ae32`):

```
$ git push origin main
To github.com:jmaillot/Projects-Studio.git
   0f77ae32..154989d1  main -> main
```

```
$ git fetch origin main && git merge-base --is-ancestor "$CAND" origin/main
(exit 0 — the release commit is on the remote branch before any tag exists)
```

### Tag object

Created ON the candidate (not HEAD): `git tag -a v3.28.0 "$CAND" -m "<message>"`, then pushed:

```
$ git push origin v3.28.0
To github.com:jmaillot/Projects-Studio.git
 * [new tag]           v3.28.0 -> v3.28.0
```

```
$ git rev-parse v3.28.0
334d1c93fe0f75c8898926a2e4d59f9cb72b57c4
$ git rev-parse v3.28.0^{commit}
cc871c42891c2a41a2fe0be779f5fff847f4f1d7
$ git cat-file -t v3.28.0
tag
$ git describe --exact-match v3.28.0^{commit}
v3.28.0
$ git tag --list 'v3.28*'
v3.28.0
$ git ls-remote --tags origin v3.28.0
334d1c93fe0f75c8898926a2e4d59f9cb72b57c4	refs/tags/v3.28.0
```

Recorded at 2026-12-13T09:09:01Z. The remote tag object id equals the local tag object (`334d1c93…`). The tag→commit resolution equals `CAND` exactly (`cc871c42891c2a41a2fe0be779f5fff847f4f1d7`), and `git diff --stat "$CAND" v3.28.0^{commit} -- . ':!.planning'` is empty — the published bytes ARE the measured bytes (T-178-11/T-178-12 mitigations all held; exactly one `v3.28*` tag exists).

Exact tag message:

> v3.28 Zero Open — phases 176–178; candidate cc871c42 (tagged commit == measured candidate, non-.planning diff empty): 3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0; gate receipt in 178-GATE.md

### Publish verdict

**Superseded — verdict recorded verbatim in `## Publish record` below** (the pending line above was true when written at 2026-12-13T09:09:01Z; the verdict arrived with run conclusion `failure` and is recorded honestly per D-18/D-22).

## Publish record

Recorded at 2026-12-13T09:22:00Z. All figures copied verbatim from `gh` (D-18). The run was selected by `headBranch == "v3.28.0"` — never by recency (`gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt` returned exactly ONE entry with `headBranch: "v3.28.0"`; all other entries are `main` branch runs, which publish nothing).

Commands used:

```
$ gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
$ gh run watch 49090966843 --repo jmaillot/Projects-Studio --interval 30 --exit-status
$ gh run view 49090966843 --repo jmaillot/Projects-Studio --json status,conclusion,url,displayTitle,event,headBranch,createdAt,updatedAt,jobs
```

- Run id: **49090966843** (event `push`, headBranch `v3.28.0`, created 2026-12-13T09:08:52Z, updated 2026-12-13T09:20:47Z)
- URL: https://github.com/jmaillot/Projects-Studio/actions/runs/49090966843
- Run status/conclusion: **`completed` / `failure`**
- Job conclusions (verbatim, all seven):
  - `build` (id 151007155938): **`failure`** — step `Run npm run lint` failed (09:09:06Z → 09:09:14Z); `format:check`, `build`, `test` steps `skipped`. Job URL: https://github.com/jmaillot/Projects-Studio/actions/runs/49090966843/job/151007155938
  - `docker-build` (id 151007156170): `success`
  - `wiki-fence` (id 151007156282): `success`
  - `e2e` (id 151007156351): `success`
  - `flk06-diagnosis` (id 151007157230): `skipped` (dispatch-only)
  - `d89-diagnosis` (id 151007157629): `skipped` (dispatch-only)
  - **`docker-publish` (id 151007372690): `success`** (09:09:39Z → 09:11:13Z; steps: Log in to GHCR ✓, Extract metadata ✓, Build and push ✓). Job URL: https://github.com/jmaillot/Projects-Studio/actions/runs/49090966843/job/151007372690
- Image reference: `ghcr.io/jmaillot/projects-studio` (per `.github/workflows/ci.yml` `docker-publish` job, `images: ghcr.io/${{ github.repository }}`) — the image **was built and pushed** by this run.
- Annotations (verbatim from the run): `X Process completed with exit code 1. build: .github#15` and `X The value assigned to 'parsed' is not used in subsequent statements build: .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs#206`

### Honest negative — run conclusion `failure` (D-18/D-22 disposition)

The run's conclusion is **`failure`**, so SC3's "publish confirmed `success`" is NOT met, even though the `docker-publish` job itself concluded `success` and the image was pushed. Per plan 178-04 task 1 step 6: recorded verbatim, STATE set `blocked`, the tag left exactly where it is (never deleted, never re-pointed), and execution stops before task 2.

**Attributed cause (proven from the tree, not inferred):** the tag `v3.28.0` points at the measured candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, which PRE-DATES the owner-authorized lint fix `3c91fb01` (a `.planning`-only commit). CI checks out the tagged tree, where line 206 of `flk03-audit.mjs` still reads `let parsed = null;` (verified: `git show 'v3.28.0^{commit}':…flk03-audit.mjs` line 206, `3c91fb01` has the candidate as ancestor) → `npm run lint` exit 1 → `build` job `failure` → run conclusion `failure`.

**Evidentiary contradiction this exposes (recorded, not smoothed):** the authorized re-run's `allGreen: true` lint measurement ran on the LOCAL WORKING TREE (which carried the fix), not on the candidate tree. The candidate tree itself fails `npm run lint`, and the gate's `commandExitCodes.lint: 0` therefore describes the working tree, not the tagged bytes. The quadruple, digest, and skip reconciliation are unaffected (test bytes identical), but the hygiene axis of the receipt does not transfer to the tagged tree.

**Resolution options (owner decision only — D-18: no retag, no re-release, no force-move):** e.g. (a) accept: image published, tag stands, record the CI-lint asymmetry as a known caveat; (b) a NEW version tag (v3.28.1) whose tree includes the lint fix — requires owner-authorized re-freeze/release process; (c) ci.yml change to scope lint away from `.planning` evidence diagnostics, then a new tag. Execution is halted at the owner checkpoint.

### Owner disposition (2026-12-13)

- **Date:** 2026-12-13 (owner decision, in-session, at the D-18/D-22 checkpoint).
- **Decision (verbatim):** **Accept as-is** — the docker-publish job succeeded (image `ghcr.io/jmaillot/projects-studio` shipped), the tag `v3.28.0` stands on the measured candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, and the CI-lint asymmetry stays recorded as a disclosed caveat. No new release, no ci.yml change.
- **Verbatim rationale:** docker-publish job success = image shipped; the run conclusion `failure` is attributable solely to the build job's lint step on the tagged tree predating the `.planning`-only lint fix `3c91fb01`; the asymmetry is disclosed, not smoothed; the tag is untouched.
- **SC3 verdict as amended by this disposition:** **docker_publish success (image published) + build-job lint failure disclosed.** Plan 178-04 task 1's original acceptance wording ("run conclusion `success`") is amended HERE, in the record text — never in the closed plan file. The measured evidence (quadruple 3654/3620/0/34, skip digest `7b68e6aa…`, candidate `cc871c42`) is unaffected by the lint asymmetry (test bytes identical); only the hygiene axis's transferability to the tagged tree is the disclosed caveat.
- Execution resumes: ROADMAP/STATE close (task 2) and the byte-freedom attestation (task 3) proceed under this disposition.


## Post-close record corrections (2026-12-13)

- H1 corrected: the receipt inherited the instrument title (`167-GATE — ordinary-gate attempt receipt`); now reads `178-GATE — gate receipt and re-freeze record`. No other byte changed.
- SC4 citation line-number: § SC4 quotes `sed -n '2p'` from the historical transcript; the TERMINAL status line sits at line 3 (line 2 blank). Correction already recorded in `178-04-SUMMARY.md` § Known discrepancies; the transcript itself is not rewritten.
- Final-sweep audits run after the close: knip — findings all in the known false-positive classes (dynamic-dispatch render/template exports, `_`-prefixed helpers, `src/lib/vendor/`, sealed diagnostics in `scripts/qualify/`), no fix warranted; semgrep (auto config, 63 findings) — 1 real fix applied (`esc()` on the template offset input value, commit `97524174`, post-tag on main; suite re-run green at the frozen quadruple 3654/3620/0/34); all other findings triaged false-positive (Dockerfile runs a root→su-exec privilege-drop entrypoint; CI `--slot` input is fail-closed against the sealed manifest; non-literal RegExp confined to sealed diagnostics; e2e format-string is test-author data). Last semgrep audit: **2026-12-13**.
