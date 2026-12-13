# Phase 178: Gate Re-Freeze & Close - Pattern Map

**Mapped:** 2026-12-13
**Files analyzed:** 14 (6 created, 8 modified) + 1 instrument invocation (no code change)
**Analogs found:** 14 / 14 (every artifact has a direct, git-tracked in-tree analog — most are themselves or a v3.27-close twin)

> **Records-only phase with exactly one product-byte change.** Phase 178 re-freezes the house
> standard once: it writes a predeclaration, runs the existing gate instrument unmodified, rewrites
> the baseline in three places, bumps the five-surface release identity, tags, and records the
> publish verdict. Nothing here is a feature; every artifact is a *procedure replica* of Phase 175
> (`175-GATE.md`, `175-PREDICTION.md`, `175-RELEASE.md`, `175-03-PLAN.md`, the 175 evidence tree).
> The analogs below are chosen for **record shape** (receipt table, prediction table, verdict enum,
> verbatim transcript) and **byte discipline** (only the candidate commit moves product bytes), not
> for business logic.

> **Tracked-source gate (#3645):** every analog path below was verified this session with
> `git ls-files -- <path>` → non-empty (one negative control `178-x-notreal` → 0, confirming the
> check fires). All are git-TRACKED in-tree source under `.planning/milestones/**` or the repo root;
> no gitignored capability mirror (`.gsd/capabilities/…`, `.claude/…`) is emitted anywhere.

> **Byte-scope fact that constrains every task:** the ONLY product-byte change allowed in the whole
> phase is the five-surface version bump (`package.json`, `package-lock.json` ×2 fields,
> `test/release-identity.test.mjs` literal + reason clause, `CHANGELOG.md` heading), and it MUST ride
> **inside the candidate commit BEFORE the gate runs** (D-17). The repo-root `.gitignore` edit for
> `.planning/agent-history.json` (Open Question 4) is an optional sixth non-`.planning` byte —
> decide it once, in the candidate, or relax the cleanliness predicate to "dirty only under
> `.planning/`" (Pitfall 6). Everything after the run is `.planning`-only and tag-exempt.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `package.json` **(modify: `version`)** | config (release identity surface 1/5) | transform (manifest bump) | itself `:3`; bump mechanics per 175-01-PLAN `:79-92` | exact (self) |
| `package-lock.json` **(modify: root + `packages[""]`)** | config (release identity surface 2–3/5) | transform (lockfile dual-field) | itself (written by `npm version`); split-brain class `test/release-identity.test.mjs:39-48` | exact (self, tool-written) |
| `test/release-identity.test.mjs` **(modify: literal + reason clause)** | test (release identity surface 4–5/5) | file-I/O (static assertion) | itself `:33-55`; reason-string append shape `:37` | exact (self) |
| `CHANGELOG.md` **(modify: add `## [3.28.0]`)** | docs (release record) | transform (evidence-derived prose) | itself `:8-14` (`[3.27.0]` section — zero relative links) | exact (self) |
| `.planning/phases/178-…/178-PREDECLARATION.md` **(new)** | planning record (predeclaration) | transform (pre-measurement prediction) | `175-PREDICTION.md` (quadruple + per-file table) + `174-PREDECLARATION.md` §5 (verdict enum) + `177-PREDECLARATION.md` header | role-match (composition of three) |
| `.planning/phases/178-…/evidence/skip-allowance.txt` **(new)** | evidence (skip reconciliation input) | transform (copy-forward ±-lines) | `175-…/evidence/skip-allowance.txt` (whole, re-point `#` header) | exact (copy-forward) |
| `.planning/phases/178-…/evidence/178-EVIDENCE-MANIFEST.jsonl` **(new, tool-written)** | evidence (append-only manifest) | append-only JSONL | `175-…/evidence/175-EVIDENCE-MANIFEST.jsonl` (twin row) | exact |
| `.planning/phases/178-…/evidence/gate-raw/<CAND>/` **(new, tool-written)** | evidence (raw stdout/stderr) | file-I/O (per-command capture) | `175-…/evidence/gate-raw/` (same tree) | exact |
| `.planning/phases/178-…/178-GATE.md` **(new, tool-rendered)** | planning record (gate receipt) | transform (receipt table) | `175-GATE.md` (whole — receipt shape) | exact |
| `.planning/phases/178-…/evidence/sealed-evidence.sha256` + `.post.sha256` **(new, optional)** | evidence (archive listing pair) | file-I/O (sha256 listing + `cmp`) | `175-…/evidence/sealed-evidence{,.post}.sha256` | exact |
| `.planning/STATE.md` **(modify: § Entering Baseline + frontmatter + position)** | planning record (position/baseline) | transform (status flip + baseline rewrite) | itself `:1-76` (`:45-49` baseline block, `:9-16` progress) | exact (self) |
| `.planning/ROADMAP.md` **(modify: checkbox + progress row + Plans count)** | planning record (status) | transform (status flip) | itself `:13,64-75,77-83` (§178 + progress table) | exact (self) |
| `.planning/v3.28-CLOSURE-RECORD.md` **(new)** | planning record (milestone closure) | transform (closure record) | `.planning/milestones/v3.27-CLOSURE-RECORD.md` (whole shape) | role-match |
| `.planning/REQUIREMENTS.md` **(modify: QUAL-04 flip)** *(implied by SC2/SC4, not named in D-11)* | planning record (requirement traceability) | transform (checkbox flip) | itself `:26` (QUAL-04) + `:50` (traceability row) | exact (self) |
| `scripts/qualify/gate.mjs` **(INVOKED, never modified)** | tool (gate instrument) | request-response (4 child procs → footer parse) | itself — unchanged, run with explicit write targets | exact (self, read-only) |

**Explicitly NOT modified** (phase boundary "no work may move bytes", D-11 "no exhaustive sweep"):
`server.js`, `src/**`, `export/**`, `mcp.js`, the gate instrument body, `eslint.config.js`,
`test/fixtures/*`, and **no textual duplication of the quadruple** in `PROJECT.md` /
`RETROSPECTIVE.md` / `v3.27-INTEGRATION-CHECK.md`. The sealed v3.27 skip reference
(`…/160-…/evidence/skip-reference/skip-multiset-33.txt`) and the archived `175-evidence/` tree are
**never edited** (D-13; instrument refuses writes there, `gate.mjs:636-646`).

---

## Pattern Assignments

### 1. Candidate-commit release-identity bump (4–5 surfaces, one commit, BEFORE the gate)

**Analog:** `test/release-identity.test.mjs:33-55` (the assertion the bump must satisfy) + `175-01-PLAN.md:79-92` (the bump task shape) + `CHANGELOG.md:8-14` (`[3.27.0]` section shape).

**Why:** D-17 makes the bump the only product-byte change, and it must land inside the candidate
commit or the tagged tree ≠ measured tree AND `npm test` goes red on its own fourth command
(Pitfall 2). Use `npm version 3.28.0 --no-git-tag-version` — never hand-edit the lockfile.

**The assertion that must stay green** (`test/release-identity.test.mjs:33-55`, verbatim structure):
```javascript
test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(pkg.version, '3.27.0', 'package.json version must be 3.27.0 (REL-01, D-121-5): …');
  assert.equal(lock.version, pkg.version, 'package-lock.json root version must equal package.json version (REL-02, D-121-4): …');
  assert.equal(lock.packages[''].version, pkg.version, '…packages[""].version must equal package.json version (REL-02, D-121-5): …');
  assert.ok(firstHeading, 'CHANGELOG.md has no `## [x.y.z]` heading (REL-01, D-121-4): …');
  assert.equal(firstHeading[1], pkg.version, 'CHANGELOG.md first heading version must equal package.json version (REL-03, D-121-4): …');
});
```

**Bump mechanics (from `175-01-PLAN.md:79-92`, the proven recipe):**
```bash
npm version 3.28.0 --no-git-tag-version     # writes package.json + BOTH lockfile fields atomically
# then, same commit:
#  - test/release-identity.test.mjs:36  literal '3.27.0' → '3.28.0'
#  - test/release-identity.test.mjs:37  APPEND (never shorten) one clause to the reason string:
#      "; v3.28.0 closes the v3.28 Zero Open milestone (phases 176–178: …)"
#  - CHANGELOG.md: insert a new "## [3.28.0] — …" heading above "## [3.27.0]"
node --test test/release-identity.test.mjs   # fast identity gate BEFORE the full run
```

**Reason-string append shape** (`test/release-identity.test.mjs:37` — the tail of the current clause):
```
…; v3.27.0 closes the v3.27 Everything Carried milestone (phases 171–175: carried-work discharge & annotate, timer start/stop & admission policy read, token-gate per-route pins, sealed-candidate evidence reopen, integrated gate re-freeze)',
```
Append the v3.28 clause after it; the string is append-only (REL-01 history discipline).

**CHANGELOG `[3.28.0]` section shape** (`CHANGELOG.md:8`, first heading line):
```
## [3.28.0] — 2026-12-DD — v3.28 Zero Open: v3.27 debt closure, evidence re-seal, integrated gate re-freeze (phases 176–178)
```
⚠ **Pitfall 3:** the section must cite **zero relative markdown links** (the `[3.27.0]` section
does). `release-identity.test.mjs:77-94` resolves every relative link in every section from repo
root; a link to the not-yet-existing `v3.28-CLOSURE-RECORD.md` makes `npm test` red. Name the
closure record in prose, never as a `[...](...)` link (Open Question 2).

---

### 2. `178-PREDECLARATION.md` — predeclaration BEFORE the run (planning record, transform)

**Analog:** `175-PREDICTION.md` (quadruple + per-file delta table) + `174-PREDECLARATION.md:87-96` (§5 binary verdict enum) + `177-PREDECLARATION.md:3-9` (frontmatter header discipline).

**Why:** SC1 requires the prediction to predate the invocation and be provable from file/commit
timestamps, not from the run's output (177 D-11).

**Header block — copy `176-PREDICTION.md:3-8` shape, re-pointed to the v3.28 entering baseline:**
```
Status: PREDICTED — before the full-suite invocation (D-04 / SC1)
authoredAt: <ISO-8601 Z — must precede the manifest row's observedAt>
baseline: v3.27 close (candidate da66fe9e7a4c1985524d3421f2e633cc03c1f6d5) — 3648 / 3614 / 0 / 34, skip digest 7b68e6aa…
candidate: <CAND — git rev-parse HEAD, pinned ONCE before the run (D-03)>
```

**Per-file delta table — copy `176-PREDICTION.md:12-20` shape** (before/after counts are ACTUAL
`ℹ tests` from per-file `node --test` at the candidate tree, never arithmetic — Pitfall 1). Entering
deltas: Phase 176 added `+2` (`test/pass-token.test.mjs` 19→21) and `+4` (`test/eslint-config.test.mjs`
new); Phase 177 moved zero test bytes. Naive sum = `3648 + 6 / 3614 + 6 / 0 / 34`, but **re-derive
per file and stop on any disagreement** before writing the sum.

**Predicted line shape** (`176-PREDICTION.md:22-27`):
```
**Predicted full-suite quadruple** (arithmetic inputs verbatim: baseline v3.27 close = 3648 tests /
3614 pass / 0 fail / 34 skipped, skip digest `7b68e6aa…`; Δtests = Δpass = …), stated BEFORE the
full-suite run:

`3648 + … = <T> tests / <P> pass / 0 fail / 34 skipped`
```

**Verdict enum — copy `174-PREDECLARATION.md:87-96` discipline (D-07): exactly two branches:**
```
Two — and only two — honest verdicts exist:
1. `match` — every quadruple axis + exit 0 per command + digest + D-06 EMPTY agree with this
   predeclaration → re-freeze proceeds.
2. `mismatch` — any axis disagrees, any hygiene exit ≠ 0, an unnamed skip delta, or a non-EMPTY
   D-06 → honest negative, STOP, owner checkpoint (D-07/D-08/D-09).

No third verdict. Any other wording is invalid.
```

**Skip-multiset prediction (D-05):** predict the v3.28 digest from code, not by copying `7b68e6aa…`
unchanged. Phase 176 replaced one pg-matrix case (89-02) with two (163-05) → the multiset is 34 names
with a **changed** digest; the allowance names ADDED/REMOVED (see §4). State the allowance
ADDED(2)/REMOVED(1) delta explicitly; predicting `7b68e6aa…` unchanged would be knowingly wrong.

---

### 3. `scripts/qualify/gate.mjs` — INVOKED unchanged with explicit write targets (tool, read-only)

**Analog:** itself, `gate.mjs:186-228` (`parseArgs`/`preflightProblems`), `gate.mjs:105-113`
(`WRITE_ROOT`/`SKIP_REFERENCE_PATH`), `gate.mjs:636-646` (archive guard). **Do not modify.**

**The single invocation — copy `175-02-PLAN.md` gate-task shape and `178-RESEARCH.md` Pattern 2:**
```bash
CAND=$(git rev-parse HEAD)
node scripts/qualify/gate.mjs --run \
  --allowance .planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt \
  --candidate "$CAND" \
  --out       .planning/phases/178-gate-re-freeze-close/evidence/gate-raw/"$CAND" \
  --manifest  .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl \
  --receipt   .planning/phases/178-gate-re-freeze-close/178-GATE.md
```
Never pass `--allow-archive-write`; never set `GSD_QUALIFY_EVIDENCE_ROOT` (mirror Pitfall 2 —
defaults resolve into the wrong phase dir and get archive-refused). Run preflight first:
`import { preflightProblems }` must return `[]` (`gate.mjs:211-228`; Pitfall 5).

**Manifest-row assertion `<verify>` — copy `175-03-PLAN.md:96` node snippet, change expected figures:**
```bash
CAND=$(node -e 'const fs=require("fs");const rows=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").filter(Boolean).map(JSON.parse).filter(x=>x.kind==="gate");process.stdout.write(rows[rows.length-1].candidateSha)' \
  .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl)
node -e '
  const fs=require("fs");
  const rows=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").filter(Boolean).map(JSON.parse).filter(x=>x.kind==="gate");
  const r=rows[rows.length-1];
  const ok = r.exitCode===0 && r.allGreen===true && r.d06Attestation==="EMPTY"
    && r.tests===<T> && r.pass===<P> && r.fail===0 && r.skip===34
    && r.skipMultisetDigest==="<predicted-digest>";
  if(!ok){console.error(r);process.exit(1);}
' .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl
```

**Manifest row shape to expect** (`175-EVIDENCE-MANIFEST.jsonl` line 2, the green row — twin):
```json
{"kind":"gate","engine":"sqlite","version":"node v24.21.0 / sqlite 3.53.4","machine":"local","cohort":"ordinary-gate","candidateSha":"da66fe9e…","tests":3648,"pass":3614,"fail":0,"skip":34,"exitCode":0,"allGreen":true,"commandExitCodes":{"lint":0,"formatCheck":0,"build":0,"test":0},"d06Attestation":"EMPTY","hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0","test":"exit 0"},"skipMultisetDigest":"7b68e6aa…","allowance":{"file":"…","added":2,"removed":1},"refrozen":{"tests":3648,"pass":3614,"skip":34},"rawDigests":{…}}
```
The manifest is **append-only** — a red row stays untouched (175 halt precedent); a re-run is
owner-authorized, never automatic.

---

### 4. `evidence/skip-allowance.txt` — named-delta copy-forward, header re-pointed (evidence, transform)

**Analog:** `175-…/evidence/skip-allowance.txt` (whole). Copy the three ± lines **byte-identically**;
re-point **only** the `#` provenance header to 178.

**The three ± lines (verbatim from the 175 file — the part that must stay byte-identical):**
```
-1 pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)
+1 pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
+1 pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
```

**Header re-point shape** (`175` file `:1-15` — rewrite the `# Provenance:` lines to name 178 and the
archived 175 source; the ± lines below are untouched):
```
# skip-allowance.txt — 178 gate run, copied forward from the archived 175 allowance
# Provenance: copied forward with ONLY the `#` header re-pointed to 178; the three ± delta lines
#             are byte-identical to .planning/milestones/v3.27-phases/175-…/evidence/skip-allowance.txt
#             (the file as a whole is not byte-identical — v3.27 WR-01 lesson, do not overstate).
# …reference to the sealed 33-name skip-multiset-33.txt (historical v3.27, NOT edited, D-13)…
```
⚠ **Do not claim "the file as a whole is byte-identical"** — that was v3.27's WR-01 overstatement
(CHANGELOG `[3.27.0]` correction). Bound the claim to the three ± lines only.

**SC4/self-verify of the allowance:** the diff vs the 175 copy must be **only** the `#` header lines
(the instrument refuses any unnamed delta and requires ± sums to equal the observed diff exactly).

---

### 5. `178-GATE.md` — gate receipt, tool-rendered (planning record, transform)

**Analog:** `175-GATE.md` (whole, 39 lines). The instrument renders it via `--receipt`; do not
hand-write the attempt/hygiene/D-06 blocks.

**Structure to reproduce** (`175-GATE.md`, twin):
```markdown
# 178-GATE — ordinary-gate attempt receipt

Candidate: `<CAND>` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt
| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10657ms | `lint-stdout.txt` `…` |
| `npm run format:check` | 0 | 12440ms | `formatCheck-stdout.txt` `…` |
| `npm run build` | 0 | 4984ms | `build-stdout.txt` `…` |
| `npm test` | 0 | 575860ms | `test-stdout.txt` `…` |

Suite footer (native spec): tests <T> / pass <P> / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation
- Sealed reference: 33 names (…skip-multiset-33.txt).
- Observed multiset digest: `<v3.28 digest>`.
- Allowance: `.planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt`.
- ADDED (named in the allowance): … (×2)
- REMOVED (named in the allowance): … (×1)

## Hygiene
| command | result |  → lint/formatCheck/build/test exit 0

## D-06 flake attestation
**EMPTY** — claimed separately from the skip multiset: … zero failure marks and zero cancellations …

Re-frozen baseline (178-NN judges this row): tests <T> / pass <P> / skip 34.
```
The `Re-frozen baseline` line is the one that lands the new quadruple in a **second** place (STATE
and ROADMAP being the other two, D-11). Both-branch verdict: on mismatch the same file carries the
honest negative + stopping point (timestamped) instead of the re-frozen line (D-07/D-10).

---

### 6. `evidence/sealed-evidence.sha256` + `.post.sha256` (optional listing pair) (evidence, file-I/O)

**Analog:** `175-…/evidence/sealed-evidence.sha256` (+ `.post.sha256`, 1,273-file listing, aggregate
`1bfb3fbc…`; `cmp` silent between the two).

**Why:** D-06 names only `gate-raw/`, `skip-allowance.txt` and sha256 manifests; the listing pair is
optional (Open Question 3). Recommended: do it anyway — read-only, cheap, makes "no work moved bytes"
mechanical. 177's zero-byte attestation (`177-ZERO-BYTE-ATTESTATION.md:57-60`) already proves the
archive untouched; this would re-prove it at 178.

```bash
# pre-run and post-run listings, then prove equality:
find .planning/milestones -type f -print0 | sort -z | xargs -0 sha256sum > evidence/sealed-evidence.sha256
# … gate run …
find .planning/milestones -type f -print0 | sort -z | xargs -0 sha256sum > evidence/sealed-evidence.post.sha256
cmp evidence/sealed-evidence.sha256 evidence/sealed-evidence.post.sha256   # must be silent
```

---

### 7. `.planning/STATE.md` — rewrite § Entering Baseline to v3.28 (planning record, transform)

**Analog:** itself `:1-76`. Every editable surface moves together or the record contradicts itself.

**Current block to replace** (`STATE.md:45-49`):
```markdown
## Entering Baseline (v3.27 close)

- Suite: **3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `da66fe9e7a4c…` · skip digest `7b68e6aa…`
- QUAL-04's job at close: rewrite the house standard to the NEW measured quadruple.
```
→ becomes the v3.28 close baseline citing the observed figures, the measured `CAND`, and the new
digest (the observed one from the gate row, not the prediction).

**Frontmatter + position flips** (`STATE.md:1-16`, `:28-43`, `:72-79`): `status: complete` (or
`blocked` + explicit `stopped_at` on negative, D-22), `progress.completed_phases: 3`,
`current_phase: 178`, the phase table row `178 … Complete`, the session-continuity block (last
action = phase complete; next = `/gsd-verify-work` or milestone close). Copy the 175-03 seal-file
six-move shape (`175-03-PLAN.md:87`) — never touch the quadruple text anywhere but here, `178-GATE.md`
and `ROADMAP.md` (D-11).

---

### 8. `.planning/ROADMAP.md` — close Phase 178 (planning record, transform)

**Analog:** itself `:13` (checkbox), `:64-75` (§178 detail), `:77-83` (progress table).

**Four edits** (copy the 175 close shape `175-03-PLAN.md:89`):
1. Checkbox `:13` → `- [x] **Phase 178: Gate Re-Freeze & Close** - … (completed 2026-12-DD)`.
2. Detail block `:75` `**Plans**: TBD` → `2/2 plans complete` + one terse line per plan.
3. Progress table `:83` `| 178. Gate Re-Freeze & Close | 0/? | Not started | - |` →
   `| 178. Gate Re-Freeze & Close | 2/2 | Complete | 2026-12-DD |`.
4. (SC2 third place is the row above; STATE + 178-GATE.md are the other two — no other file.)

---

### 9. `.planning/v3.28-CLOSURE-RECORD.md` — milestone closure (planning record, transform)

**Analog:** `.planning/milestones/v3.27-CLOSURE-RECORD.md` (whole). Same shape: frontmatter
(`milestone`/`recorded`/`phase`/`product_bytes`/`verdicts`), a measurement log, per-requirement
disposition table (v3.28: 5/5 → 10/10 after QUAL-04 flips, per `REQUIREMENTS.md:38-52`), tag SHA,
and a publish record (copy `v3.27-CLOSURE-RECORD.md:114-126` "Publish record" + "Heal record" block
shape).

**Frontmatter shape** (`v3.27-CLOSURE-RECORD.md:1-11`):
```yaml
---
milestone: v3.28
recorded: 2026-12-DD
phase: 178
product_bytes: version-identity-bump-only     # the one product-byte change (D-17)
verdicts:
  qual_04: match
  docker_publish: success
---
```
**Publish record block shape** (`v3.27-CLOSURE-RECORD.md:114-119` — ids/URLs/conclusions verbatim
from `gh`, never paraphrased):
```markdown
## Publish record (appended after the push)

- Landing commit: `<CAND>` (pushed to `main`, 2026-12-DD); annotated tag `v3.28.0` on that commit, pushed.
- CI tag-run id: `<id>` (`headBranch: v3.28.0`, selected explicitly — never `--limit 1`).
- `docker-publish` job conclusion: **success** (run conclusion: success; jobs — build …, wiki-fence …
  skipped: d89-diagnosis, flk06-diagnosis).
```
D-23 requires: final quadruple, per-requirement disposition 5/5, tag SHA, docker-publish verdict.

---

### 10. `.planning/REQUIREMENTS.md` — flip QUAL-04 (planning record, transform)

**Analog:** itself `:26` (the requirement) + `:50` (traceability row).

- `:26` `- [ ] **QUAL-04**: …` → `- [x] **QUAL-04**: …`
- `:50` `| QUAL-04 | Phase 178 | Pending |` → `| QUAL-04 | Phase 178 | Complete |`
- Coverage line `:52` already reads `10/10`; after the flip the Completed count becomes 10/10 (9
  Complete + QUAL-04). This is SC2/SC4's audit-open evidence (D-14) — **no new ledger file**.

⚠ D-11 says the quadruple lands in **exactly three places** — STATE / 178-GATE / ROADMAP. If the
QUAL-04 checkbox line quotes the quadruple, that is a fourth restatement; keep the checkbox text
figures-free (the numbers live in the three places only).

---

### 11. Tag + push + docker-publish verdict (release mechanics — no new repo file; recorded in 178-GATE.md / closure record)

**Analog:** `175-03-PLAN.md:118-181` (pre-tag checks → push main → tag → push tag → `gh` verdict) and `175-RELEASE.md` (whole transcript shape). AGENTS.md § Release tagging rules 1–5.

**Pre-tag verification chain — copy `175-03-PLAN.md:122-123` + `178-RESEARCH.md` Code Examples,
adapting D-16 (tag goes on `CAND` itself, not a `.planning`-only descendant):**
```bash
CAND=$(node -e '…last kind:"gate".candidateSha…' evidence/178-EVIDENCE-MANIFEST.jsonl)
TAGGED=$(git rev-parse HEAD)                              # D-16: TAGGED == CAND if nothing committed after gate
git status --porcelain -- . ':!.planning'                 # must be empty (or dirty-only-under-.planning, Pitfall 6)
git diff --stat "$CAND" "$TAGGED" -- . ':!.planning'      # must be empty → tagged tree IS measured tree
git merge-base --is-ancestor "$CAND" "$TAGGED"            # exit 0
git show "$TAGGED":package.json                           # "version": "3.28.0"
git tag --list 'v3.28*'                                   # must be empty (no reuse)
```
⚠ **D-16 divergence from 175:** 175 tagged a `.planning`-only descendant (`f67c8f62`) of `CAND`; D-16
here says tag `CAND` itself → either commit nothing between gate and tag (`TAGGED == CAND`), or prove
the non-`.planning` diff empty. Pick one and state it (Research Code Examples §"Note the divergence").

**Push order = branch BEFORE tag** (`175-03-PLAN.md:125`; local `main` is ~72 commits ahead of
`origin/main`): `git push origin main` then `git tag -a v3.28.0 -m "…"` then `git push origin v3.28.0`.
**Tag message shape** (`175-RELEASE.md:87` — name both SHAs + observed quadruple + receipt pointer):
```
> v3.28 Zero Open — phases 176–178; candidate <cand-8> (tagged tree <tagged-8>, non-.planning diff empty):
  <T> tests / <P> pass / 0 fail / 34 skipped, exit 0; gate receipt in 178-GATE.md
```

**Publish verdict capture — copy `175-RELEASE.md:97-113` / `175-03-PLAN.md:159-163`:**
```bash
gh run list --repo jmaillot/Projects-Studio --limit 10 \
  --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
gh run view <id> --repo jmaillot/Projects-Studio --json status,conclusion,jobs
# select headBranch == 'v3.28.0'; record id, URL, status, conclusion, docker-publish job conclusion VERBATIM
```
Failure → owner checkpoint; never retag/retag-force (AGENTS.md forbids reuse; D-18). Records commits
pushed **after** the tag are `.planning`-only and tag-exempt (D-19, AGENTS.md rule 1).

---

## Shared Patterns

### Prediction-before-measurement ordering (auditable from commit order alone)
**Source:** `176-SUITE-RECORD.md:11-17` ("the prediction predates the run"), `177-PREDECLARATION.md:3-9`, `174-PREDECLARATION.md:3-9`.
**Apply to:** `178-PREDECLARATION.md` (step 2) and its `<verify>`:
```bash
test "$(git log --diff-filter=A -1 --format=%ct -- 178-PREDECLARATION.md)" \
     -lt "$(git log -1 --format=%ct)"   # publication time < gate-row commit; and authoredAt < row observedAt
```
The prediction file is committed BEFORE the invocation and never edited after (175 run-1 addendum
pattern: fill only the observed lines).

### Binary verdict, honest negative, stop — never repair
**Source:** `174-PREDECLARATION.md:87-96` (§5), `178-RESEARCH.md` Pattern 4, `175-PREDICTION.md:36-42` (the D-14 halt addendum).
**Apply to:** every gate/hygiene/publish mismatch. No hot-fix during the gate, no automatic re-run; a
red row stays in the append-only manifest untouched; STATE → `blocked` with explicit `stopped_at`
(D-22). A re-run is owner-authorized only (175 precedent).

### Verbatim-transcript records (copy CLI output, never paraphrase)
**Source:** `175-RELEASE.md:1-3,95-113` ("All outputs verbatim from the commands shown"; "All figures copied verbatim from `gh`").
**Apply to:** every gate/publish command in `178-GATE.md`, the closure record's publish block, and the
tag object (`git rev-parse v3.28.0`, `…^{commit}`, `git cat-file -t v3.28.0` → `tag`). Secrets never
enter a record (only `gh`-printed ids/URLs/conclusions; V4/V14 in RESEARCH Security Domain).

### Bounded copy-forward claim (never overstate byte-identity)
**Source:** `CHANGELOG.md:14` correction (v3.27 WR-01); `178-RESEARCH.md` Pattern 3.
**Apply to:** `evidence/skip-allowance.txt` header and any CHANGELOG/record prose about it — claim
"the three ± delta lines copied forward byte-identically, header re-pointed (file as a whole NOT
byte-identical)".

### Explicit write targets on every instrument call
**Source:** `178-RESEARCH.md` Pattern 2; `gate.mjs:105-113` (defaults land in the wrong phase dir).
**Apply to:** the single gate invocation — always pass `--allowance --candidate --out --manifest
--receipt`; never `--allow-archive-write`, never `GSD_QUALIFY_EVIDENCE_ROOT`.

### Byte-scope discipline (only the candidate moves product bytes)
**Source:** `176-SUITE-RECORD.md:46-63` (zero-product-byte attestation over `server.js src export mcp.js package.json`), D-17.
**Apply to:** 178-01's candidate commit. After the tag, every commit is `.planning`-only; assert with
`git diff --stat <CAND> <HEAD> -- . ':!.planning'` empty in the closing `<verify>`.

---

## Facts that constrain the plan (verified this session or carried from RESEARCH — resolve before tasks)

**1. The predicted quadruple must be re-derived per-file, not taken from `178-RESEARCH.md`'s A1.**
RESEARCH says `3654 / 3620 / 0 / 34` (3648+6 / 3614+6), but by its own admission that is arithmetic
over records, not a measured per-file sum (Assumptions A1, tertiary confidence). The 175 method
(`175-01-PLAN.md:145`) forbids a whole-suite pre-scan and requires per-file `node --test` counts at
the candidate tree. Write the predeclaration only after per-file counts agree; stop on any
disagreement.

**2. The four/five-surface bump is a FIVE-surface edit, not four.**
`test/release-identity.test.mjs:36` pins the literal `'3.27.0'` and `:37` pins an append-only reason
string; bumping `package.json` without editing both makes `npm test` red on the gate's own fourth
command (Pitfall 2). `npm version 3.28.0 --no-git-tag-version` writes `package.json` + both lockfile
fields atomically — never hand-edit the lockfile (split-brain class, `:39-48`).

**3. The CHANGELOG `[3.28.0]` section must cite ZERO relative links.**
`release-identity.test.mjs:77-94` resolves every relative link in every section from repo root; the
closure record does not exist at the candidate commit, so any `[...](v3.28-CLOSURE-RECORD.md)` link is
red (Pitfall 3, Open Question 2). Follow the `[3.27.0]` section's zero-relative-link precedent.

**4. D-16 tags CAND, unlike 175's descendant form — pick one and prove it.**
The pre-tag chain must show `git diff --stat "$CAND" "$TAGGED" -- . ':!.planning'` empty whether
`TAGGED == CAND` (D-16 literal) or `TAGGED` is a `.planning`-only descendant (175 form); D-16's
wording favours tagging `CAND`. State the chosen form (Assumptions A4).

**5. SC4 `audit-open` scope is unresolved (blocking owner question, Open Question 1).**
`177-REVIEW-DISPOSITION.md:14-20` carries 3 major + 2 minor rows read `open` + MIN-01/02
`acknowledged-open` — 6 rows. D-14's literal grep of that file would FAIL SC4; fixing MAJ-01/02 moves
`177-evidence/diagnostics/flk03-audit.mjs` (a non-`.planning` byte the phase boundary forbids). The
recommended resolution (RESEARCH): adopt the scoped reading (167 ledger TERMINAL, 175 `open: 0`, 10/10)
**and** record a `178-GATE.md §SC4` disposition of the six 177 rows (MAJ-03 → fix the `.planning`
claim; MAJ-01/02/MIN-03/04 → waived-with-reason, terminal). Owner must confirm before the plan is
written — do not silently widen byte scope.

**6. `.planning/agent-history.json` is untracked and not `.gitignore`d (Pitfall 6).**
`git status --porcelain` is non-empty → the gate's "tree clean" precondition fails for a reason
unrelated to the phase. Either add it to `.gitignore` in the candidate commit (a non-`.planning` byte —
decide once, in the candidate) or assert the predicate as "every dirty path is under `.planning/`".
State the chosen predicate explicitly in the gate task; never silently relax it.

**7. `npm test` runs near the instrument's 900 s bound (~576 s at v3.27).**
Don't run anything heavy concurrently; a `test` timeout is recorded `timedOut` and is a STOP, not a
retry (Pitfall 4, `gate.mjs:132-139`). Local `main` is ~72 commits ahead of `origin/main` — push the
branch before the tag.

---

## No Analog Found

None. Every artifact in Phase 178 maps to an existing, git-tracked in-tree analog — the v3.27-close
twin for every record, and itself for every modified file. The gate instrument is used unchanged.

---

## Metadata

**Analog search scope:** `.planning/milestones/v3.27-phases/{174,175}/`, `.planning/phases/{176,177}/`,
`.planning/milestones/v3.27-CLOSURE-RECORD.md`, `.planning/milestones/v3.24-phases/{160,167}/`,
`.planning/{STATE,ROADMAP,REQUIREMENTS}.md`, repo root (`package.json`, `package-lock.json`,
`CHANGELOG.md`), `scripts/qualify/gate.mjs`, `test/release-identity.test.mjs`, `.github/workflows/ci.yml`,
`AGENTS.md`.

**Files read in full:** `178-CONTEXT.md`, `178-RESEARCH.md`, `175-GATE.md`, `175-PREDICTION.md`,
`175-RELEASE.md`, `175-03-PLAN.md`, `175-…/evidence/skip-allowance.txt`,
`175-…/evidence/175-EVIDENCE-MANIFEST.jsonl`, `176-PREDICTION.md`, `176-SUITE-RECORD.md`,
`177-PREDECLARATION.md`, `177-REVIEW-DISPOSITION.md`, `174-PREDECLARATION.md`,
`v3.27-CLOSURE-RECORD.md`, `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md`, `package.json`,
`test/release-identity.test.mjs`, `CHANGELOG.md:1-70`, `167-DISPOSITION-LEDGER.md:1-12`.

**Tracked-source verification (this session, read-only):** `git ls-files -- <path>` → 1 for every
analog path cited above; negative control `178-x-notreal` → 0 (check fires). No gitignored mirror
emitted.

**Pattern extraction date:** 2026-12-13
