# Phase 160: Evidence Intake & Baseline Freeze - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 5 (all new planning artifacts; zero product bytes touched per D-04 / phase boundary)
**Analogs found:** 5 / 5

This phase creates **planning artifacts only** — no source code, no tests, no runtime bytes. Every deliverable copies an established `.planning` artifact pattern from Phases 154/158/159. All analog paths verified git-tracked this session (`git ls-files` non-empty).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` | config (sealed predeclaration doc) | append-only doc, one section per lane | `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` (per-lane disposition sections) + `154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (boilerplate-by-reference) | exact |
| `.planning/phases/160-evidence-intake-baseline-freeze/160-EVIDENCE.md` (or `-MANIFEST.md`) | model (verification ledger) | append-only rows, CRUD-over-artifacts (read+hash+record) | `159-LEDGER.md` §"Integrated qualification (159-02)" — preflight/receipt table rows | exact |
| `.planning/phases/160-evidence-intake-baseline-freeze/evidence/<lane>/*.jsonl` | data (witness jsonl) | append-only event-stream rows with sha256 refs | `158-d-89-wal-dispositions/evidence/d89-attempts.jsonl` + `wal-qualification.jsonl` | exact |
| `.planning/phases/160-evidence-intake-baseline-freeze/evidence/availability/*` | data (inventory probe outputs) | batch probe → recorded facts | `159-LEDGER.md` §"Preflight conditions (D-17/D-16)" (lines 179–187) | role-match |
| `.planning/phases/160-evidence-intake-baseline-freeze/160-SIGNOFF.json` (or receipt section) | config (owner receipt) | single append-only receipt | `159-LEDGER.md` §"Owner decision receipt" (lines 283–294) | exact |

No product files are created or modified. The shell probes (`sha256sum`, `git diff --exit-code`, `node --version`, `df -h /tmp`, docker/gh reachability) follow the 159-02 command-idiom excerpts below and are never committed as scripts — outputs are recorded as manifest rows only.

## Pattern Assignments

### `160-CONTRACTS.md` (config / sealed predeclaration doc, append-only)

**Analog:** `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md`

**Section header / scope-fence idiom** (line 3, adapted):
```markdown
**Status:** contract sealing ONLY (D-09/D-11, Phase 160). Predeclared before any code change —
no test, fixture, diagnostic campaign or replay was launched to produce this document.
This file is sealed at write time (content hash recorded in 160-EVIDENCE.md); any later edit
is an append-only logged amendment, never an in-place rewrite.
```

**Per-lane section skeleton** — copy the 159-LEDGER lane-row discipline (line 41–47, FLK-03 example) as prose sections: disposition provenance, verbatim trigger (quoted, never paraphrased — Pitfall 5), identity-field requirements, fail-first criteria:

```markdown
## FLK-03 — groups-config-api port collapse (EADDRINUSE)

- **Contract:** sealed 2026-12-07, content sha256 `<sha256sum output>` (recorded in 160-EVIDENCE.md).
- **Fail-first qualification (D-12):** signature string = <copied verbatim from the sealed trigger>;
  identity fields required = pid + /proc starttime + socket inode + fd join + netns;
  coordinates = anchor `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (HEAD pin `0e87f45c…`, empty
  non-planning diff) + stage + run identity.
- **Predeclared precondition row (D-15):** availability <CONFIRMED | UNCONFIRMED — escalation: owner-gated>.
- **Proof-slot budget:** 20/20 (restated inline per D-10).
- **Reopening trigger (canonical standing wording, from [159-LEDGER.md](…) verbatim):**
  "<paste verbatim — never restate or improve>"
```

**Verbatim triggers — source lines (quote exactly, do not paraphrase):**
- FLK-03: `159-LEDGER.md:47`
- FLK-04: `159-LEDGER.md:55`
- FLK-06: `159-LEDGER.md:64`
- WAL-02: `159-LEDGER.md:94`
- D89-01: `159-LEDGER.md:86`

**Boilerplate-by-reference:** do NOT restate P1–P9. One line per lane (D-06):
```markdown
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08). P8 requires this exact repo-relative path.
```

---

### `160-EVIDENCE.md` / manifest (model, append-only verification ledger)

**Analog:** `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` §"Integrated qualification (159-02)"

**Header identity-facts pattern** (lines 177, 183 — copy the structure, substitute phase-160 values):
```markdown
Measured at full SHA `0e87f45cd37e1a7b6481886b6bfb07fefc6ffe79` — `git rev-parse HEAD` identical
before, between, and after all verification commands.
```

**Correspondence / anchor-pin row** (line 183 idiom, adapted per D-05 and RESEARCH Pattern 1):
```markdown
- Correspondence: `git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'`
  → exit 0 — candidate pin and HEAD pin describe identical product/test bytes.
```
Always scope with `-- . ':!.planning'` (Pitfall 1: planning-only index renames must not read as product drift).

**Verification-row mapping table (D-18)** — one row per sealed ledger link, in this exact shape (RESEARCH Pattern 2):
```markdown
| Source link (159-LEDGER) | Resolved path | Recomputed sha256 | Result |
|---|---|---|---|
| d89-attempts.jsonl (sha256 b9d08214…4cdf2) | .planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-attempts.jsonl | <sha256sum output> | MATCH |
```
Mismatch → row records `BLOCKING` and the intake step halts (D-02) — never re-hash-until-match.

**Skip-multiset reconciliation section** — copy the 159-02 idiom (line 198–201):
```markdown
### Skip multiset reconciliation (no rebaselining)
- Observed/frozen 33-name `LC_ALL=C`-sorted multiset vs reference: byte-compare (`diff -u`) clean
  (exit 0) against reference sha256 `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`.
- If no committed reference file exists: reconstruct from the committed 159-LEDGER §Historical skip
  reference (lines 139–173) and verify sha256 == `d5dc5eee…` (documented fallback, proven at
  159-LEDGER.md:201). Zero suite execution (D-04).
```

**Preflight/env-state rows** (lines 181–182 idiom — record, don't invent):
```markdown
- Toolchain reused as installed: Node v24.21.0, git 2.53.0 — no installs, no pin moves.
- Service opt-ins off (`POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`,
  `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE` absent); all `GSD_WAL_TRACE*` explicitly unset.
```

**Contract-seal row (D-11):**
```markdown
| Sealed artifact | sha256 at seal time |
|---|---|
| 160-CONTRACTS.md | <sha256sum output, recorded immediately after write> |
```

---

### `evidence/<lane>/` witness dirs + jsonl rows (data, append-only event stream)

**Analog:** `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-attempts.jsonl`

**jsonl row shape** — copy the 158 field discipline: one JSON object per line, `kind`-discriminated, sha256-recorded raw refs, UTC timestamps (line 1–2 of d89-attempts.jsonl, adapted — Phase 160 witnesses are capture-only, so a witness row is a `watch-intent`-like header plus identity fields):

```json
{"kind":"baseline-witness","lane":"wal-02","capturedAtUtc":"2026-12-07T…Z","head":"0e87f45cd37e1a7b6481886b6bfb07fefc6ffe79","candidateSha":"7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046","candidateHeadCorrespondence":"empty-non-planning-diff-exit-0","signature":"<exact signature string from the lane contract>","assertion":"<exact assertion text — identity-complete per D-08, no unknowns accepted>","caseIdentity":"<case/stage identity>","runCoordinates":"<sha/job/run coordinates>","envState":{"GSD_WAL_TRACE":null,"POSTGRES_TEST_URL":null,"GOLDEN_CAPTURE":null},"stdoutRef":"evidence/wal-02/stdout.txt","stdoutSha256":"<sha256sum>","notes":[]}
```

**Raw refs pattern** (158 `watch-outcome-raw` row — stdout path + sha256 pairing):
```json
"rawRefs":{"stdout":".planning/phases/160-evidence-intake-baseline-freeze/evidence/wal-02/stdout.txt","stdoutSha256":"<sha256>"}
```

**Closure/qualification record style** for lane-level witness summaries — copy from `wal-qualification.jsonl` closure-record row: `kind`, `lane`, `stage`, `decisionBasis`, `decisionId`, `decidedAtUtc`, `rawRefs{…Sha256}` — always citing sealed upstream paths, never restating triggers.

**Directory layout** (mirrors 158: `d89/raw/C1-I01/` per-slot dirs):
```
evidence/
├── wal-02/  d89-01/  flk-03/  flk-04/  flk-06/   # witness.jsonl + stdout + digest per lane
└── availability/                                  # probe outputs (node/docker/df/gh/PG probe)
```
Empty stderr digest precedent: `e3b0c442…b855` (sha256 of empty) is acceptable to record — do not omit the field (D-08: missing field = invalid witness, honest-gap never accepted).

---

### `evidence/availability/*` (data, batch probe → recorded facts)

**Analog:** `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` §"Preflight conditions (D-17/D-16)" (lines 179–187)

Record raw probe outputs as plain files + one jsonl/summary row each. Facts-only commands (Pitfall 4 — no server boots, no test runs):
```bash
node --version                          # runtime parity (v24.21.0 expected)
docker info --format '{{.ServerVersion}}'   # PG probe vehicle usability
df -h /tmp                              # quota inventory (observed: tmpfs 7.5G, ~4.1G free)
gh auth status                          # CI-class runner inventory (unauthenticated → escalation row)
```
Real-PG reachability: probe an existing instance only; if none, record an escalation row (owner-gated, D-16) and mark the lane's precondition UNCONFIRMED in `160-CONTRACTS.md`. Engine/version string recorded per D-14.

---

### `160-SIGNOFF.json` / receipt (config, single append-only owner receipt)

**Analog:** `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` §"Owner decision receipt" (lines 283–294)

Copy the receipt field discipline verbatim in structure:
```markdown
## Owner freeze sign-off receipt (joint review of the whole freeze, D-19)

- **Owner:** @jmaillot — attributable interactive response (interactive question checkpoint).
- **Receipt recorded UTC:** <`date -u` output>.
- **Decision:** `confirm-freeze` — manifest + all five contracts + witnesses + inventory accepted.
- **Reviewed revision:** <commit sha — `docs(160): …`>
- **Evidence recheck at receipt time:** `git diff --exit-code 7a6eb2a4… HEAD -- . ':!.planning'` → exit 0.
- **Retained exceptions (carried, never laundered):** <per-lane availability rows that stayed UNCONFIRMED per D-16>.
- **Consequence (binding):** freeze counts only on this receipt; no owner receipt → freeze incomplete.

---
*Owner decision receipt: joint freeze review (`confirm-freeze`). …*
```
Key discipline from the analog: the receipt records the reviewed commit SHA, re-runs the correspondence check at receipt time, and appends only — no reviewed content is revised.

---

## Shared Patterns

### Anchor + candidate pin (D-05)
**Source:** `159-LEDGER.md:183` and `156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md` (anchor `91f0fc8f…` idiom)
**Apply to:** manifest header, every witness row, sign-off receipt.
```bash
git rev-parse HEAD   # HEAD pin
git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'
```

### Append-only + hash-seal discipline (D-03/D-07/D-11)
**Source:** `159-LEDGER.md:298` ("historical prefix … remains byte-for-byte intact (append verified against `fe2d153c`)")
**Apply to:** manifest, contracts, witness jsonl. Any later change = new appended amendment row + new sha256; never in-place rewrite.

### Match-or-block (D-02)
**Source:** RESEARCH Anti-Patterns; enforced in the mapping-table `Result` column
**Apply to:** every verification row — `MATCH` or `BLOCKING` (halt + escalate), never repair.

### Identity-complete or invalid (D-08)
**Source:** `159-LEDGER.md:43` (FLK-03 identity gap preserved as cautionary precedent: "no owner/stage/boot identity and no SHA/ref/job/run coordinates … not guessed")
**Apply to:** all witness rows — a missing required field makes the witness invalid, not gap-accepted.

### Verbatim-trigger quoting (D-12 / Pitfall 5)
**Source:** `159-LEDGER.md` lines 47, 55, 64, 86, 94
**Apply to:** `160-CONTRACTS.md` per-lane sections — copy the quote character-for-character with its source link.

## No Analog Found

| File | Role | Data Flow | Reason | Fallback |
|------|------|-----------|--------|----------|
| `evidence/availability/*` (PG reachability probe output) | data | batch probe | No prior availability-inventory artifact exists in v3.23 phases (PG instances were provisioned, not inventoried) | Use the 159-02 preflight-conditions row format (lines 179–182) as the recording template; probe design is agent-discretion per CONTEXT.md |

## Metadata

**Analog search scope:** `.planning/milestones/v3.23-phases/{154,155,156,157,158,159}/`
**Files scanned:** ~12 (LEDGER, PROTOCOL, 156/157/158 ROUTEs, 158 evidence jsonl + receipt + dir trees, 159-02/03 plans and summaries)
**Tracked-source gate:** all named analog paths verified via `git ls-files` (158 evidence files confirmed tracked; note the 158 jsonl rows carry historical `.planning/phases/158-…` paths from before the milestone archive move — current paths are under `.planning/milestones/v3.23-phases/158-…`, use the current paths in all 160 artifacts)
**Pattern extraction date:** 2026-12-07
