# Phase 160: Evidence Intake & Baseline Freeze - Research

**Researched:** 2026-12-07
**Domain:** Evidence-protocol intake, artifact-only verification, predeclared fix-lane contracts, availability inventory (process/documentation phase — zero product-byte changes, zero test execution)
**Confidence:** HIGH (all claims verified against in-repo sealed records this session)

## Summary

Phase 160 is a **read-only intake and predeclaration phase**: it launches zero tests and touches zero product bytes. Its deliverables are (1) artifact-only verification of the baseline SHA, Phase 159 ledger records, sealed evidence digests and the frozen 33-name skip multiset, with a full ledger-link→path→sha256 mapping table; (2) one sealed `160-CONTRACTS.md` with a per-lane section for FLK-03, FLK-04, FLK-06, WAL-02 and D89-01; (3) identity-complete baseline witnesses stored under the 160 phase dir in a hash-linked `evidence/` subfolder; (4) an availability inventory (runner, real PostgreSQL, storage/quota) recorded as precondition rows in the contracts. No npm packages are installed and no new protocol document is written — the Phase 154 protocol (P1–P9, D-01–D-08) is adopted wholesale by reference, with only a thin intake addendum.

A key verified fact makes the witness capture (D-05) trivially consistent: the non-planning tracked tree at current HEAD (`0e87f45cd37e1a7b6481886b6bfb07fefc6ffe79`) is **byte-identical** to the frozen candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` — `git diff 7a6eb2a4 HEAD -- . ':!.planning'` is empty [VERIFIED: git diff, this session]. The three commits after the candidate are planning-only (context capture + state recording + worktree flag). Witnesses captured at HEAD therefore attest exactly the frozen candidate's product/test bytes; the manifest should record both SHAs and the empty-diff correspondence as the anchor→HEAD bridge.

One live working-tree condition must be planned for: the index currently holds **uncommitted planning-only renames** (Phase 154 directory archive move into `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol.1/`) [VERIFIED: git status, this session]. These must be resolved/committed before freeze sign-off (D-19) so the freeze receipts a clean tree, and must never be mistaken for product-byte drift. `/tmp` has ~4.1 GB free on a 7.5 GB tmpfs [VERIFIED: df, this session] — relevant to the D89-01 storage/quota inventory bar (D-14). No `psql`/`pg_isready` on PATH; Docker and `gh` are available [VERIFIED: command -v, this session].

**Primary recommendation:** Run the four steps strictly sequentially per D-17 — (1) verification intake: re-hash every sealed digest listed in the 159-LEDGER and validate each evidence link with `git diff --exit-code 7a6eb2a4 HEAD -- . ':!.planning'` as the tree bridge; (2) write and hash-seal `160-CONTRACTS.md`; (3) capture witnesses at HEAD; (4) probe runner/PG/storage and record precondition rows. Any digest mismatch is a blocking ledger row (D-02), never a repair.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Artifact-only verification (D-21 posture): re-hash sealed digests, validate seals and ledger links, verify skip multiset against the frozen 33-name reference bytes. No sealed audits re-run, no tests launched.
- **D-02:** Match-or-block: any sealed digest mismatch is a blocking finding recorded in the 160 ledger, never silently repaired.
- **D-03:** Verification results live in a dedicated 160 evidence manifest, one verification row per sealed item — mirror of the 159-LEDGER evidence-links column plus resolved archive path mappings; append-only, committed as phase evidence.
- **D-04:** Zero live runs — strictly read-only for suite execution; skip multiset verified against the frozen reference file bytes and the sealed suite record only.
- **D-05:** Witnesses capture at current HEAD (v3.24 milestone start), with candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` recorded as the frozen comparison coordinate (anchor + candidate pin pattern from Phase 156).
- **D-06:** Phase 154 protocol (P1–P9, D-01–D-08) adopted wholesale **by reference**; Phase 160 adds only a thin intake addendum — no new protocol doc.
- **D-07:** Witnesses stored under the 160 phase dir in an `evidence/` subfolder, per-item dirs, hash-linked like the 158 evidence pattern, committed to the repo.
- **D-08:** Witness bar: identity-complete or invalid — full identity fields (exact assertion, case/stage identity, run coordinates, stdout digest); no honest-gap captures accepted.
- **D-09:** One `160-CONTRACTS.md` with a sealed section per lane (FLK-03, FLK-04, FLK-06, WAL-02, D89-01) — shared protocol boilerplate once.
- **D-10:** Contracts fully inline — signatures, controls, stop bars, safe capture fields, path allowlists and 20/20 proof-slot budgets restated per lane.
- **D-11:** Contracts sealed at write time with recorded content hashes; any later edit is an append-only logged amendment, never an in-place rewrite.
- **D-12:** Each contract predeclares the lane's fail-first qualification criteria (signature string, identity fields, coordinates).
- **D-13:** Availability inventory only: runner access, real PostgreSQL reachability, storage/quota inventory — documented in the manifest. No diagnosis attempts run.
- **D-14:** Confirmed-usable bar: matching CI-class runner confirmed usable; real (non-matrix) PostgreSQL reachable with engine/version recorded; /tmp quota and disk inventory measured and compared against D89-01 needs.
- **D-15:** Availability is a predeclared precondition row per lane in `160-CONTRACTS.md` — Phase 161/165 plans read it and refuse to start if unconfirmed (escalate, don't proceed).
- **D-16:** If availability can't be confirmed: record the escalation (owner-gated) and close the phase with SC4 honestly marked for that lane. Phase 160 does not block on acquisition.
- **D-17:** Strict sequential execution: (1) verification intake & path mappings, (2) lane contracts, (3) baseline witnesses at HEAD, (4) availability inventory.
- **D-18:** Path-mapping resolution = full mapping table in the manifest: ledger evidence link → resolved file path + re-computed sha256 + verify result per row.
- **D-19:** Freeze sign-off: one joint owner sign-off receipt at the end covering the whole freeze — no owner receipt → freeze incomplete.

### the agent's Discretion
- Exact naming and internal section layout of the evidence manifest and contracts files (as long as append-only and hash-linked per D-03/D-07/D-09/D-11).
- How to structure the availability inventory measurement mechanics (commands, output format), as long as the confirmed-usable bar (D-14) is met and results are recorded in the manifest.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Baseline SHA / sealed-digest verification | Planning artifacts (.planning) | — | Pure artifact re-hash + ledger-link resolution; no code, no runtime |
| Skip-multiset verification | Planning artifacts (.planning) | — | Byte-compare against frozen reference bytes; D-04 forbids re-running the suite |
| Lane contracts (signatures, stop bars, budgets) | Planning artifacts (160-CONTRACTS.md) | — | Predeclaration document consumed by Phase 161–165 plans (D-15) |
| Baseline witnesses | Planning artifacts (evidence/ subfolder) | Shell (sha256sum, git) | Hash-linked per-item dirs mirroring the Phase 158 evidence pattern |
| Availability inventory | Environment probes (shell) | Planning artifacts | Runner/PG/storage measured at the machine, results recorded in manifest |

## Standard Stack

No new dependencies. The phase uses only already-present tooling:

### Core
| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| Node.js | v24.21.0 (installed) | Matches the toolchain recorded at the 159-02 gate [VERIFIED: node --version this session; 159-LEDGER preflight] | Same interpreter family as sealed evidence |
| git | 2.x (installed) | SHA pinning, `git diff --exit-code <candidate> HEAD -- . ':!.planning'` correspondence, witness identity | Established 159-02 preflight idiom [VERIFIED: .planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md:183] |
| sha256sum | coreutils (installed) | Re-hash sealed digests, witness stdout digests, contract content hashes (D-11) | Digest format already used throughout the ledger [VERIFIED: command -v sha256sum, this session] |
| jq | installed | JSONL verification-row / receipt tooling | Ledger evidence is jsonl-based [VERIFIED: command -v jq, this session] |
| Docker | installed | Probe vehicle for real-PostgreSQL reachability check (D-13/D-14) — probe only, no acquisition work | Available on PATH [VERIFIED: command -v docker, this session] |
| gh | installed | Confirm CI-class runner access inventory (D-14) | Available on PATH [VERIFIED: command -v gh, this session] |

### Package Legitimacy Audit

**Not applicable** — this phase installs zero external packages (read-only intake; npm registry untouched).

## Architecture Patterns

### System Architecture Diagram

```
Sealed upstream records (v3.23, read-only)
  154 PROTOCOL.md ──(adopted by reference, D-06)──► 160 intake addendum (thin)
  159-LEDGER.md ──evidence links + digests──► [Step 1] Verification intake
  158 evidence/ (jsonl, raw dirs)                  │  per-row: link → path → sha256 → verdict
  155/156/157 ROUTE.md ──verbatim triggers──►       │  mismatch = BLOCK (D-02)
                                                   ▼
                                    [Step 2] 160-CONTRACTS.md (5 lanes)
                                     sealed at write time, content-hash recorded (D-11)
                                     + availability precondition rows (D-15)
                                                   ▼
                                    [Step 3] Baseline witnesses @ HEAD
                                     evidence/ per-item hash-linked dirs (D-07)
                                     identity-complete or invalid (D-08)
                                     candidate 7a6eb2a4… = frozen comparison coordinate (D-05)
                                                   ▼
                                    [Step 4] Availability inventory
                                     runner / real PG / /tmp quota (D-13, D-14)
                                     unconfirmable → escalation row, SC4 honest (D-16)
                                                   ▼
                                    [Sign-off] Joint owner receipt (D-19)
                                     covers manifest + contracts + witnesses + inventory
```

Data flow is strictly one-directional: sealed records are read; verification rows, contracts, witnesses and inventory results are appended under the 160 phase dir. Nothing upstream is rewritten.

### Recommended Project Structure
```
.planning/phases/160-evidence-intake-baseline-freeze/
├── 160-CONTEXT.md            # exists
├── 160-CONTRACTS.md          # sealed per-lane contracts (D-09/D-10/D-11/D-12)
├── 160-EVIDENCE.md (or 160-MANIFEST.md)  # verification rows + path mappings (D-03/D-18)
├── evidence/                 # witnesses, hash-linked per-item dirs (D-07)
│   ├── wal-02/               # fresh-reader probe witness
│   ├── d89-01/               # restore-instance seam witness
│   ├── flk-03/  flk-04/  flk-06/
│   └── availability/         # inventory probe outputs (D-13)
└── 160-SIGNOFF.json / receipt # joint owner freeze receipt (D-19)
```

### Pattern 1: Anchor + candidate pin (Phase 156 pattern, D-05)
**What:** Record both HEAD and the frozen candidate as witness coordinates; establish correspondence with a non-planning diff.
**When to use:** Every witness row and the manifest header.
**Example (verified idiom, from 159-LEDGER line 183, adapted):**
```bash
# Correspondence: candidate's non-planning tree == HEAD's (verified empty this session)
git rev-parse HEAD                                    # witness coordinate
git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'
# exit 0 → candidate pin and HEAD pin describe identical product/test bytes
```
[VERIFIED: command executed this session — empty diff; and .planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md:183]

### Pattern 2: Verification-row mapping table (D-18)
**What:** One row per sealed ledger evidence link: `link → resolved path → recomputed sha256 → verify result (match/mismatch/blocking)`.
**When to use:** Step 1 intake; mirrors the 159-LEDGER evidence-links column format.
**Example row shape:**
```
| Source link (159-LEDGER) | Resolved path | Recomputed sha256 | Result |
| d89-attempts.jsonl (sha256 b9d08214…4cdf2) | .planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-attempts.jsonl | <sha256sum output> | MATCH |
```
The full-digest quote for d89-attempts.jsonl is `b9d08214ef7951b5022e192b052ca651f10796b17de9b6ae109e9b6d8f54cdf2` [VERIFIED: .planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md:87, quote verbatim]. WAL-attempts.jsonl is `3c3800d1e868b02be1629edb698e3144cd744e98e7fc6399417af97b706d4770` [VERIFIED: 159-LEDGER.md:96].

### Pattern 3: Contract sealing (D-11)
**What:** Write `160-CONTRACTS.md` once; record `sha256sum 160-CONTRACTS.md` in the manifest at seal time; later changes = append-only amendment rows with new hash, never in-place edits.
**When to use:** Step 2, immediately after intake completes and before witnesses.

### Anti-Patterns to Avoid
- **Re-running the suite or any audit driver to "double-check" a seal:** D-04 and D-01 forbid live runs; `driver.mjs audit-*` machinery exists but is deliberately NOT re-run [VERIFIED: 160-CONTEXT.md §Code Context, this session].
- **Repairing a digest mismatch:** any mismatch is a blocking ledger row (D-02). Silently re-hashing until it matches or "fixing" upstream bytes destroys the predeclaration guarantee.
- **Accepting a witness with an unknown field:** D-08 makes identity-incomplete witnesses invalid, not honest-gap-accepted (tightened from P7's "stay unknown" rule).
- **Blending WAL cohorts:** fresh Phase 158 40 qualifying normals vs historical 40+4 stay separate forever [VERIFIED: 159-LEDGER.md:95].
- **Editing the contracts after witnessing starts:** that would invalidate the "declared before changes" property; amendments are logged append-only (D-11).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Digest verification | Custom hash-chain script | Plain `sha256sum` per file + a markdown/jsonl row per item | One row per sealed item is the whole requirement (D-18); a custom chain adds untestable machinery |
| Skip-multiset comparison | Re-running `npm test` to regenerate skips | Byte-compare against the frozen 33-name reference (sha256 `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`) | D-04 forbids suite execution; 159-02 already verified `diff -u` clean against this hash [VERIFIED: 159-LEDGER.md:131, 201, quote verbatim] |
| Protocol restatement | New protocol doc | Cite `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` by reference | D-06 forbids a new protocol doc; P8 requires the exact repo-relative path in canonical_refs |
| Witness storage format | New evidence schema | Phase 158 `evidence/` pattern: per-item dirs, jsonl rows, sha256-recorded stdout | Directly reusable per 160-CONTEXT.md and D-07 |
| PostgreSQL provisioning | Installing/starting PG as part of 160 | Probe reachability of an existing instance; if none, escalate per D-16 | D-13 is inventory-only; acquisition work belongs to 161/165 plans |

## Runtime State Inventory

> Included (this phase is a freeze/intake phase over prior-phase state — the analog of a migration inventory).

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | Sealed v3.23 evidence under `.planning/milestones/v3.23-phases/{154,155,156,157,158,159}/` — verified present on disk this session (evidence dir listing of 158: `d89/`, `wal/`, `*-attempts.jsonl`, `*-qualification.jsonl`, checkpoint receipts) [VERIFIED: read, this session] | Read-only verify; never edit |
| Live service config | None in scope — no external service configs carry freeze state | None |
| OS-registered state | None — no scheduled tasks or registered processes involved | None — verified: phase is artifact-only |
| Secrets/env vars | Gate opt-in env vars (`POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`, `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE`, `GSD_WAL_TRACE*`) must remain ABSENT for witness capture parity with the 159-02 preflight [VERIFIED: 159-LEDGER.md:182, quote verbatim: "Service opt-ins off (`POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`, `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE` absent); all `GSD_WAL_TRACE*` explicitly unset at every launch."] | Record env state in witness identity rows |
| Build artifacts | Uncommitted planning-only renames in the index (Phase 154 dir → `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol.1/`) [VERIFIED: git status, this session] | Resolve/commit before freeze sign-off (D-19); never treat as product drift; note the `.1` suffix suggests a P9 archive-collision reconciliation already applied |

## Common Pitfalls

### Pitfall 1: Mistaking planning-only drift for product drift
**What goes wrong:** HEAD is 3 planning commits past the candidate, and the working tree has uncommitted `.planning/` renames — a naive "tree is dirty" check could block the freeze or spuriously flag mismatch.
**Why it happens:** The candidate pin predates the planning commits; archive moves dirty the index.
**How to avoid:** Always scope correspondence checks with `-- . ':!.planning'` (the established 159-02 idiom). Commit or explicitly record the planning-only index state before sign-off.
**Warning signs:** `git status` showing `R .planning/...` rows; diff-vs-candidate nonempty only under `.planning`.

### Pitfall 2: Witness identity gaps (the FLK-03 lesson)
**What goes wrong:** A witness lacks exact assertion text, case/stage identity, run coordinates, or stdout digest — later fail-first evidence cannot be judged against it, and the lane's contract bar becomes unfalsifiable.
**Why it happens:** Capture convenience; historical FLK-03 red carried no owner/stage/boot identity and no SHA/job/run coordinates [VERIFIED: 159-LEDGER.md:43].
**How to avoid:** Predeclare the identity field list in each contract (D-12) and reject any capture missing a field — invalid, not gap-accepted (D-08).
**Warning signs:** "not recorded" appearing in a witness row for a field the contract requires.

### Pitfall 3: Sealing contracts before intake finishes (ordering violation)
**What goes wrong:** Contracts predeclaring fail-first criteria get written while verification still might produce a blocking mismatch — sealed criteria could reference evidence that fails verification.
**Why it happens:** Parallelizing steps 1–2.
**How to avoid:** D-17 is strict: intake (1) → contracts (2) → witnesses (3) → inventory (4); each step completes before the next.
**Warning signs:** contracts file mtime predating the manifest's last verification row.

### Pitfall 4: Availability probes becoming diagnosis attempts
**What goes wrong:** "Checking PG reachability" drifts into running restore diagnostics — violating D-04/zero-diagnosis and consuming D89-01's sealed diagnosis budget.
**Why it happens:** The probes look like the diagnosis tooling.
**How to avoid:** Inventory commands produce environment facts only (version string, port reachability, `df` output); record them as precondition rows, nothing more. Unconfirmable → escalation row, SC4 honest for that lane (D-16).
**Warning signs:** any command that boots the server, runs a test, or touches restore state.

### Pitfall 5: Re-litigating sealed dispositions in the contracts
**What goes wrong:** Contract prose "improves" a verbatim reopening trigger or blends WAL cohorts, breaking append-only discipline.
**Why it happens:** Summarizing feels harmless.
**How to avoid:** Copy the verbatim triggers from the 159-LEDGER (quotes below in Code Examples); contracts reference sealed records, never restate them as new claims.
**Warning signs:** paraphrased trigger text in `160-CONTRACTS.md`.

## Code Examples

### Verbatim reopening triggers (source material for D-12 fail-first criteria)

FLK-03 (155-ROUTE.md, canonical standing wording, verbatim via 159-LEDGER.md:47):
> "Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol."

FLK-04 (156-ROUTE.md branch, verbatim via 159-LEDGER.md:55):
> "a verifiable original trace (raw red log with originating SHA/ref, exact assertion, case/stage identity — validated independently against the archive) or a fresh traced same-signature red at anchor-equivalent bytes (`:882` for FLK-04, `:1003 claims.length 0 !== 2` for FLK-05). On such evidence the branch reopens with its original budget rules; prior indeterminates are never rewritten."

FLK-06 (DEC-157-02-FLK-06, verbatim via 159-LEDGER.md:64):
> "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."

WAL-02 (Phase 151 trigger, canonical unquoted form via 159-LEDGER.md:94):
> "if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding \"probably fixed\"". **Full local recurrence of the same signature is actionable too.**

D89-01 (verbatim, sealed, via 159-LEDGER.md:86):
> "the next discriminating bundle from either restore family reopens the record"

[VERIFIED for all five: quoted verbatim from .planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md lines 47, 55, 64, 94, 86, read this session]

### Baseline identity facts the manifest must record
- Frozen candidate: `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` [VERIFIED: STATE.md:41 + git cat-file this session — commit exists, ancestor of HEAD]
- Current HEAD: `0e87f45cd37e1a7b6481886b6bfb07fefc6ffe79` [VERIFIED: git rev-parse, this session]
- Suite baseline frozen reference: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 [VERIFIED: STATE.md:41 quote verbatim]
- Skip reference hashes: 32-name `baseline-skips.txt` sha256 `641f1bacd5bb3a5ac5a848e81800d98c26eb038edb0c5a7598caef035193ce50`; 33-name candidate multiset sha256 `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` (LC_ALL=C sort) [VERIFIED: 159-LEDGER.md:131, quotes verbatim]. Single delta = the named default-off WAL harness skip: "WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)" — `test/wal-visibility-trace.test.mjs`, `GSD_WAL_TRACE` unset [VERIFIED: 159-LEDGER.md:145].
- 159-02 gate measured at `2a755699462024fe42159f036d65c4f19a1fbee0`, attempt A1 `npm test` exit 0, 3384/3351/0/33, raw log sha256 `1fccc70fd9b6b57e1fe94bfdeb13212c128512105ee86bbc39d2f181f6c95d2c` [VERIFIED: 159-LEDGER.md:177, 193, quotes verbatim]
- Protected digests from the Phase 158 handoff (prefixes as recorded): server.js `d2c19158…76144`, test/restore-instance.test.mjs `1694708e…610d`, test/restore-routes.test.mjs `443e9abf…f2f3d`, db-adapter.mjs `ab088cad…64ae4f`, test/wal-visibility-trace.test.mjs `626605b1…c4e320` — all matched at the 159-02 gate [VERIFIED: 159-LEDGER.md:183, quote verbatim; full hashes should be re-derived from the ledger's upstream records during intake since the ledger stores only prefixes]
- Known hygiene state at the 159-02 gate: `npm run lint` FAIL 625 errors (624 in Phase 155–158 diagnostic drivers + 1 `no-useless-assignment` server.js:4355 `claimsEligible`), `npm run format:check` FAIL on server.js, `npm run build` PASS — later repaired by 159-03 commits (`370b2e09`, `7a6eb2a4`) which are precisely why the candidate sits above the gate SHA [VERIFIED: 159-LEDGER.md:207-211 + git log, this session]

### Evidence links to verify in Step 1 (from 159-LEDGER, per lane)
- WAL-02: `wal-qualification.jsonl`, `wal-attempts.jsonl` (sha256 above), WAL-SEQ stdout `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60` / jsonl `e4cdbe97e690bfe447ddb4cdd01d04f9cbd6ca20ec9e94caedc8bf149cff942d`; WAL-PAIR stdout `4f44e47123941d8ec9b40cb2837b72914f0fd12fee0fe787e7bc9cd8c5462c50` / jsonl `e924dcb07f173b4babd10189aaed943d3e7369e0051802d12b9dddb2809f1260` [VERIFIED: 159-LEDGER.md:96, quotes verbatim]
- D89-01: `d89-attempts.jsonl` (sha256 above), receipt `d89-checkpoint-DEC-158-D89.json` sha256 `6471a6e86e66938e0a5405b5e3718d5fe77391e15eda968fed143bbfd1a1b851`, `evidence/d89/raw/` 31 hash-linked slot dirs [VERIFIED: 159-LEDGER.md:87, quotes verbatim]
- Cross-check: all named files were confirmed present under `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/` this session [VERIFIED: directory listing]

### Availability inventory probe sketch (agent's discretion, bar = D-14)
```bash
node --version                      # runner runtime parity with sealed evidence (v24.21.0 recorded)
docker info --format '{{.ServerVersion}}'   # docker usable as PG probe vehicle
df -h /tmp                          # quota inventory (observed: tmpfs 7.5G, ~4.1G free)
# Real PG reachability: probe an existing instance if one exists; engine/version recorded.
# If none reachable: escalation row (owner-gated), SC4 honestly unconfirmed for that lane (D-16).
```
[Environment facts VERIFIED this session; probe design is agent-discretion per CONTEXT.md]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Honest-gap witness captures (P7 "unknown stays unknown") | D-08: identity-incomplete witnesses are invalid | Phase 160 decision | Stricter bar; FLK-03's identity gap is the cautionary precedent |
| Repair-on-mismatch temptation | Match-or-block (D-02) | Phase 160 decision | Mismatches halt and escalate, never get fixed in place |
| Per-phase protocol docs | Adopt-by-reference (D-06) | Phase 160 decision | One protocol doc (154), thin intake addendum only |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A real (non-matrix) PostgreSQL instance can be reached or trivially brought up via the installed Docker during Phase 160 without it counting as "acquisition" | Environment Availability | If the owner considers container spin-up as acquisition work, the PG precondition row stays unconfirmed and Phase 161 (WAL-02) escalates per D-16 — plan should default to probe-only and escalate |
| A2 | The `158-04-SUMMARY.md` and `*-HISTORICAL.md` files referenced by the ledger resolve at their cited paths | Code Examples / intake | Low — directory listing confirmed the evidence dir; individual sibling files not all opened this session |
| A3 | Full (non-prefixed) values of the five protected handoff digests are recoverable from the upstream 158 records during intake | Code Examples | If only prefixes exist anywhere, the mapping table records prefix-level verification plus recomputed full hashes of the live files — acceptable per D-18 as long as honesty is preserved |

## Open Questions (RESOLVED)

1. **Where does the "frozen 33-name skip multiset reference file" physically live?** (RESOLVED — Plan 160-01, Task 3)
   - What we know: the 159-LEDGER quotes its sha256 (`d5dc5eee…`) and states it was "precommitted" as the 159-01 frozen reference; scratch copies live in private `/tmp` dirs.
   - What's unclear: whether a committed reference file exists in-tree or whether the manifest must reconstruct it from the committed ledger §Historical skip reference (159-02 proved reconstruction reproduces the hash — 159-LEDGER.md:201).
   - Resolution: 160-01 Task 3 implements locate-or-reconstruct with sha256 verification (`d5dc5eee…`), reconstruction from the committed ledger section as the documented fallback [VERIFIED: 159-LEDGER.md:201].

2. **Is a CI-class runner availability check in scope as an actual probe (gh workflow view) or only a documented confirmation?** (RESOLVED — Plan 160-04, Task 1 + D-14 escalation row)
   - What we know: D-14 requires "a matching CI-class runner confirmed usable"; `gh` is installed and authenticated state unknown.
   - Resolution: 160-04 Task 1 records `gh auth status` as part of the facts-only inventory; if unauthenticated, the D-14 escalation row is recorded (owner-gated, non-blocking per D-16).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Witness identity rows (runtime parity) | ✓ | v24.21.0 | — (matches sealed evidence toolchain) |
| git | SHA pinning, correspondence diffs | ✓ | 2.x | — |
| sha256sum | All digest verification | ✓ | coreutils | — |
| jq | JSONL rows/receipts | ✓ | installed | node -e JSON parsing |
| Docker | PG reachability probe vehicle | ✓ | installed | none needed for probe-only |
| gh | CI-runner availability check (D-14) | ✓ | installed | record escalation if unauthenticated |
| psql / pg_isready | Real-PostgreSQL reachability probe | ✗ | — | Probe via Docker container or TCP check; if no instance, D-16 escalation (owner-gated) |
| Real PostgreSQL instance | D89-01/WAL-02 precondition rows (D-14) | Unconfirmed | — | D-16: record escalation, SC4 honest for affected lanes |
| /tmp storage ≥ D89-01 diagnostic needs | D89-01 precondition (D-14) | ✓ (4.1G free tmpfs) [VERIFIED: df] | — | Measure and compare against D89-01 needs in the manifest |

**Missing dependencies with no fallback:** none blocking Phase 160 itself (D-16 explicitly allows closing with unconfirmed availability, escalation recorded).
**Missing dependencies with fallback:** psql (Docker/TCP probe); PG instance (escalation path).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None launched in Phase 160 (D-04: zero live runs). Verification IS the validation. |
| Config file | n/a — repo tests (node --test, 227 test files) exist but are never invoked here |
| Quick run command | `sha256sum <sealed file>` per verification row |
| Full suite command | NOT run — D-04 forbids; the frozen reference (3384/3351/0/33 @ `7a6eb2a4…`) is consumed, never regenerated |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SC1 | Baseline SHA/ledger/digests/skip multiset verified at original refs, mappings resolved | artifact verification | `sha256sum` per row + `git diff --exit-code 7a6eb2a4… HEAD -- . ':!.planning'` | n/a (commands, not test files) |
| SC2 | Contracts predeclared and hash-sealed before any code change | artifact check | `sha256sum 160-CONTRACTS.md` recorded in manifest | ❌ Wave 0 (create) |
| SC3 | Identity-complete witnesses at HEAD for all five lanes | artifact check | witness jsonl rows + stdout digests | ❌ Wave 0 (create) |
| SC4 | Availability inventory confirmed or escalated per lane | artifact check | inventory probe outputs in manifest | ❌ Wave 0 (create) |

### Sampling Rate
- **Per task commit:** re-run the affected verification rows (sha256sum of touched artifacts).
- **Per wave merge:** re-run full manifest verification table (cheap — pure hashing).
- **Phase gate:** all SC1–SC4 reconciled against manifest + contracts + receipts before `/gsd-verify-work`; owner sign-off receipt present (D-19).

### Wave 0 Gaps
- [ ] Locate-or-reconstruct the 33-name skip reference; verify sha256 `d5dc5eee…` (Open Question 1)
- [ ] Resolve uncommitted planning-only index renames before sign-off
- [ ] No test files needed — none will be created or run

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | n/a — no auth surfaces touched |
| V3 Session Management | no | n/a |
| V4 Access Control | no | n/a |
| V5 Input Validation | yes (evidence integrity) | Digest verification is the control; mismatch = block (D-02) |
| V6 Cryptography | yes (integrity only) | sha256 via coreutils — never hand-rolled |

### Known Threat Patterns for this phase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Evidence tampering (rewriting sealed records) | Tampering | Read-only posture, append-only 160 artifacts, match-or-block |
| Provenance laundering (borrowed green/red across SHAs) | Repudiation | Exact-SHA correspondence checks; "independent proofs do not transfer across SHAs" discipline [VERIFIED: 159-LEDGER.md:14] |
| Silent scope drift into live runs | (process) | D-04 hard bar; verify step reconciles zero-execution attestation |

## Sources

### Primary (HIGH confidence)
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTEXT.md` — all decisions D-01…D-19, read this session
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — P1–P9 protocol adopted by reference, read this session
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — verbatim triggers, digests, gate records, read this session (lines cited inline)
- `.planning/STATE.md`, `.planning/REQUIREMENTS.md` — read this session

### Secondary (MEDIUM confidence)
- Live probes: `git rev-parse/diff/status/log`, `node --version`, `command -v`, `df -h /tmp` — executed this session, outputs quoted inline

### Tertiary (LOW confidence)
- None — no web research needed for this in-repo process phase

## Metadata

**Confidence breakdown:**
- Standard stack (tooling): HIGH — all tools probed on the machine
- Architecture (artifact flow): HIGH — mirrors established 154/158/159 patterns read this session
- Pitfalls: HIGH — all drawn from recorded v3.23 history (identity gaps, hygiene drift, ordering)

**Research date:** 2026-12-07
**Valid until:** 2027-01-06 (stable — in-repo sealed records; the working-tree index state is the only time-sensitive item)
