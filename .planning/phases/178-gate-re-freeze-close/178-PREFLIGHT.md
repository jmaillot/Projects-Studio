# 178-PREFLIGHT — pre-freeze evidence pack (plan 178-01)

```
authoredAt: 2026-12-13T07:58:00Z
plan: 178-01 (pre-gate work, owner SC4 decision 2026-12-13)
scope: records-only — every figure below is copied from a command that ran in
       this session, never from memory. This file is a PREFLIGHT RECORD, not a
       ledger (D-14 forbids a new ledger file).
```

Purpose: prove SC4's `audit-open is structurally empty` precondition on the record, record the validator hardening that precedes the freeze, and prove that this plan moved no byte outside `.planning/`. The close (178-02/178-03) quotes this file.

---

## SC4 — audit-open

Every named ledger is checked in its current, counted state. Figures are current as of `authoredAt` above.

### 1. 167 disposition ledger — TERMINAL

Command:

```
sed -n '2p' .planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md
```

Verbatim output:

```
**Status:** TERMINAL for all eight tracked items. This ledger closes v3.24 over the sealed v3.23 evidence base (159-LEDGER.md) exactly as the v3.23 ledger carried it forward — **sealed sources are cited, never rewritten**. Owner decisions D-01/D-02/D-05 (2026-12-09) govern: every row reaches a **terminal honest disposition with exact-SHA proof** (D-01); all three sealed triggers are **consumed** at close (D-02); the suite baseline is re-frozen at the final candidate's **observed** numbers (D-05).
```

Verdict: **TERMINAL, eight tracked items, no row left open.**

### 2. 175 review disposition frontmatter — `open: 0`

Command:

```
grep -nE '^(open|total):' .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md
```

Verbatim output:

```
61:open: 0
62:total: 11
```

Verdict: **open: 0, total: 11.**

### 3. 177 review disposition — zero rows at a non-terminal disposition

Command:

```
grep -cE '\*\*open\*\*|acknowledged-open|^\| (MAJ|MIN)-[0-9]+ .*\| open[^a-z]' .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md
```

Verbatim output:

```
0
```

Verdict: **0 open rows** after plan 178-01 task 2 — MAJ-01/02/03 and MIN-01..04 are at terminal `fixed` dispositions, MIN-05 is `terminal (record-only)`, ADV-01..07 acknowledged no-action, counts line reads `0 open`.

### 4. REQUIREMENTS — 8 of 9 requirement bullets checked; QUAL-04 the single unchecked

Command:

```
grep -c '^\- \[ \]' .planning/REQUIREMENTS.md
grep -c '^\- \[ \] \*\*QUAL-04' .planning/REQUIREMENTS.md
grep -c '^\- \[x\]' .planning/REQUIREMENTS.md
```

Verbatim output:

```
1
1
8
```

Verdict: **8 of 9 requirement bullets checked; QUAL-04 (Phase 178) is the single unchecked requirement** — it flips at this phase's close.

**Recorded observation (for 178-03 to correct, not fixed here):** the traceability section's closing line reads `Coverage: 10/10 requirements mapped ✓`, but the file itself contradicts that arithmetic — nine requirement bullets are named (8 Complete + QUAL-04) and nine traceability rows exist. The correct count is 9/9, which 178-03 corrects when QUAL-04 flips. This plan records the observation and does not edit the line.

**Reconciliation note (D-14 text vs current file):** D-14 names these same ledgers but cites `REQUIREMENTS 5/5`. That was the pre-176 count (the five debt/reopen requirement rows carried into this milestone). The figures above are the current counted ones, labeled as such, so a later reader can reconcile the decision text against the file: 176 closed DEBT-01..03 and 177 closed REOPEN-01/02 + SEAL-01..03, leaving QUAL-04 as the single unchecked bullet.

---

## Validator hardening

`177-evidence/diagnostics/flk03-audit.mjs` was hardened in plan 178-01 task 1 (commits `b18ba51c`) BEFORE the version bump and gate, so the freeze measures the post-fix tree. The ledger was **not modified**: `sha256sum .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/hunt.jsonl` →

```
7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe  .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/hunt.jsonl
```

identical to the sha sealed in the Phase 177 `flk03-verdict` manifest row. The Phase 177 verdict (13/13 green) and `177-VERIFICATION.md` therefore stand unchanged — no evidence byte moved.

### Real-ledger run (acceptance probe)

Command: `node .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs` — exit 0. Verbatim verdict and summary lines:

```
AUDIT_HUNT_OK — every launched slot fully accounted (intent+outcome, raw hashes re-verified, budget caps, no repeats, no retry markers, no dropped columns)
  slots: loaded 2/2, isolates 11/11, reclassified 0
```

### Green literal-`hunt-diagnostic` probe

A synthetic tree: the real ledger + one correction row (reclassifying cell I01 → `hunt-diagnostic`, manifest `attempted: 12`) + one literal `hunt-diagnostic` row — exit 0:

```
AUDIT_HUNT_OK — every launched slot fully accounted (intent+outcome, raw hashes re-verified, budget caps, no repeats, no retry markers, no dropped columns)
  slots: loaded 2/2, isolates 11/11, reclassified 1
```

### Seven refused forgeries (each exits 1 with its named failure string)

| # | Forged tree | First FAIL line (verbatim) |
|---|-------------|----------------------------|
| 1 | truncated ledger (0 bytes) | `FAIL hunt ledger exists but holds zero parseable rows (corrupt/truncated) — NOT an honest absence` |
| 2 | all-corrupt ledger (every line unparseable) | `FAIL hunt ledger exists but holds zero parseable rows (corrupt/truncated) — NOT an honest absence` |
| 3 | duplicate outcome row (modified I05 outcome re-appended) | `FAIL duplicate outcome runId — an outcome row was rewritten/appended twice` |
| 4 | swapped order (outcome line before its intent line) | `FAIL outcome precedes its intent for runId=I01-2026-12-12T22-14-42.105Z-2024542` |
| 5 | manifest disagreement (`attempted: 12` vs 13 intents) | `FAIL manifest attempted 12 disagrees with 13 intents` |
| 6 | ledger removed while the manifest claims `attempted: 13` | `FAIL hunt ledger exists but holds zero parseable rows (corrupt/truncated) — NOT an honest absence` — and `AUDIT_HUNT_NOT_RUN` is NOT printed |
| 7 | four correction rows (over the cap) | `FAIL corrections exceed the cap of 3` |

Guarantees added (MAJ-01, MAJ-02, MIN-03, MIN-04): outcome runId uniqueness + 1:1 intents/outcomes assertion; positional outcome-after-intent ordering; manifest read BEFORE the early gate with a zero-parseable-ledger fail-closed path and an `attempted` cross-check; `hunt-diagnostic` admitted to the row-kind vocabulary, corrections capped at 3, reclassified intents still budget-counted, and a machine-greppable `reclassified` count in the summary line.

### Raw-ref durability

The 26 raw artifacts referenced by `hunt.jsonl`'s `rawRefs` (13 directories under `/tmp/opencode/phase177-raw-*`, ~480 KB) are durably copied to `.planning/phases/178-gate-re-freeze-close/evidence/rawrefs-177/` with an `LC_ALL=C`-sorted `MANIFEST.sha256` beside them (26 file entries; aggregate manifest sha256 `be83668b738bc91e458e60440ab9e01693ce37ce93fd113011fd5c04353e7902`). The validator was NOT re-pointed at the copies: `/tmp` is restore-only. No `rawRefs` path in the ledger was rewritten (the ledger sha above proves the bytes never moved).

---

## Changed-path inventory

Anchor: this plan started from commit `916d1d0a67eda4d733baea4af58c348764705221` (`docs(phase-178): add pattern map`, 2026-12-13 07:50:59 +0100).

Command:

```
git diff --name-only 916d1d0a67eda4d733baea4af58c348764705221 HEAD
```

Verbatim output (at preflight time):

```
.planning/ROADMAP.md
.planning/STATE.md
.planning/agent-history.json
.planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md
.planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md
.planning/phases/177-evidence-re-seal-housekeeping/177-SEED-RETIREMENT.md
.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs
.planning/phases/178-gate-re-freeze-close/178-01-PLAN.md
.planning/phases/178-gate-re-freeze-close/178-02-PLAN.md
.planning/phases/178-gate-re-freeze-close/178-03-PLAN.md
.planning/phases/178-gate-re-freeze-close/178-04-PLAN.md
.planning/phases/178-gate-re-freeze-close/178-CONTEXT.md
.planning/phases/178-gate-re-freeze-close/178-RESEARCH.md
.planning/phases/178-gate-re-freeze-close/178-VALIDATION.md
.planning/phases/178-gate-re-freeze-close/evidence/rawrefs-177/MANIFEST.sha256
```

Every changed path is under `.planning/`. Any non-`.planning/` path in this listing would have been a STOP; none appears. The plan's own edits (validator + three 177 records + this file + the rawrefs copy) are `.planning`-only.

---

## Byte classification (recorded correction)

Accurate classification, stated for the record:

- `flk03-audit.mjs` lives under `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/` — **outside the zone Phase 177's zero-byte attestation measured** (`server.js src export mcp.js package.json test e2e eslint.config.js`). That attestation therefore still holds, unmodified: no byte in its measured zone moved in this plan.
- The validator is nonetheless a **tracked executable evidence artifact** — which is exactly why the fix lands BEFORE the version bump and the gate measurement (owner SC4 decision, 2026-12-13): the freeze must measure the post-fix tree.
- This wording supersedes the earlier "non-`.planning` byte" phrasing used in pre-plan discussion; that phrasing was wrong (the file IS under `.planning/`) and is not restated anywhere in this record or the 177 records touched by this plan.

---

## Freeze readiness

`178-PREFLIGHT.md` is the input 178-02 quotes. The ordered sequence 178-02 follows:

1. **Bump the five identity surfaces** in ONE candidate commit, before any invocation: `npm version 3.28.0 --no-git-tag-version` (package.json + both lockfile fields), the `test/release-identity.test.mjs` literal `'3.27.0'` → `'3.28.0'` plus one appended reason clause, and the `CHANGELOG.md` `## [3.28.0]` heading (zero relative links in the new section).
2. **Derive the prediction per file** (`node --test` per test file at the candidate tree — never a whole-suite pre-scan) and write `178-PREDECLARATION.md` (timestamped, before any invocation): predicted quadruple, predicted skip-multiset digest (derived from code), candidate SHA pinned once, binary verdict enum.
3. **Commit the predeclaration** alone (ordering proof from commit order).
4. **Pin the candidate**: `CAND=$(git rev-parse HEAD)`; assert the dirty-paths predicate (dirty only under `.planning/`; `git status --porcelain .planning/milestones/` empty).
5. **Run the instrument once** with explicit write targets (`--allowance --candidate --out --manifest --receipt`; never `--allow-archive-write`, never `GSD_QUALIFY_EVIDENCE_ROOT`), judge the binary verdict, and stop at the owner checkpoint (D-21) with the measured quadruple before the tag.

No product byte moves in this plan. After the freeze the only product-byte change of the phase is the version bump itself (D-17).

---

*Phase: 178-gate-re-freeze-close · Plan: 178-01 · Written 2026-12-13*
