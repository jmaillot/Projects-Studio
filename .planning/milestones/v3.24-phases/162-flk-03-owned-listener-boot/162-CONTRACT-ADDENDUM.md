# 162-CONTRACT-ADDENDUM.md — Phase 162 FLK-03 campaign seal

```
Status: sealed at write time (2026-12-07, execution of Plan 162-01 Task 1).
This file is sealed: its sha256 is recorded as the FIRST row of
evidence/162-EVIDENCE-MANIFEST.jsonl (append-only, never rewritten).
Adopted by reference: 160-CONTRACTS.md FLK-03 section (D-03/D-10),
PROTOCOL.md P1–P9, 155-ROUTE.md discipline. Nothing here relaxes a sealed bar.
No hunt cell, calibration run, proof slot or ordinary gate was launched to
produce this seal (zero-execution seal, D-04 style).
```

## 1. Provenance verified read-only (no writes to sealed records)

| Record | Verification | Result |
|---|---|---|
| PROTOCOL.md (P1–P9) | live sha256 `1b3aa2838bc5df96e60f68f0b4d97dbd8eebf4eb7051843b91efe2b13acbc0b1` vs frozen `PROTOCOL_SHA256` in 155 diagnostics/driver.mjs:77 | MATCH |
| 160-CONTRACTS.md | seal-time sha256 `8c4c3eea00a925f26f72522c64a2d76fbe8532b4f9246d9f85118aefefa06d54` (160-EVIDENCE.md §Contract-seal row, sealed 2026-12-07T14:19:23Z, HEAD pin `abd4fb70…`) | seal-time identity intact; live hash is `ce91255fddbe0a524b7d6c1a689911f4c62d0a6e0198ba2151f0b9540dbddf56` — the delta is exactly the append-only **Amendment 1** (D-15 precondition resolution), the amendment path 160's D-11 authorizes; lane text untouched |
| Sealed candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` | `git log -1` → `fix(159-03): complete hygiene repair — remaining diagnostics + server.js claimsEligible and prettier hunks` | VERIFIED |
| 160 seal HEAD `5dc6e7e2a947fb67e366d47814dac0fac999de5e` | `git log -1` → `docs(phase-160): apply checker advisories 2 (stdoutRef convention, fails_when claim match)` | VERIFIED |
| 159-LEDGER.md FLK-03 reopening row | live sha256 `269fc02674dd5bdf59e622664b547a3d8208b24d4ebe3cd6622faf8f07bea2dc` recorded (link-integrity only; no sealed digest contradicted) | VERIFIED |
| 155-ROUTE.md matrix/stop bars | live sha256 `79fda220944161df13f9057226d968652d6ac30083207360433c21cb56ceaf8c` recorded | VERIFIED |
| Phase 149 routed red | `.planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md` — `EADDRINUSE 127.0.0.1:35055` at groups-config-api.test.mjs:195 under full-suite conc-2; no raw logs, no SHA (identity incomplete) | VERIFIED as the historical coordinate |

Seam correspondence at seal time: `git diff --exit-code 7a6eb2a4 HEAD -- server.js test/helpers/server.mjs test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` → **exit 0** (all four seam paths byte-identical to the sealed candidate). Non-planning bytes are NOT all identical at execution HEAD (`c554a421…`): CHANGELOG.md, db-adapter.mjs, eslint.config.js, package.json, test/release-identity.test.mjs, test/wal-visibility-trace.test.mjs differ vs the candidate (Phase 161 adapter/test deltas + release metadata). Seam equality alone does not make suite behavior equivalent — byte equivalence is resolved by the Task 2 owner gate, never assumed here.

## 2. Source coordinates — four SEPARATE roles (never conflated)

1. **Sealed candidate (unfixed baseline pin):** `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046`
2. **160 seal-time HEAD:** `5dc6e7e2a947fb67e366d47814dac0fac999de5e`
3. **Actual unfixed executable SHA:** **TO BE BOUND at the Task 2 owner gate** — recorded only from the owner-approved clean checkout (`decision` / `subject=source-pin` row). Never guessed, never assumed to be execution HEAD, and never claimed as anchor-equivalent before approval.
4. **Corrected (fix) SHA:** exists only after the post-hunt route; bound at correction time with a `attestation` row.

## 3. Frozen hunt matrix — serial order, exact recipes, watchdogs

Serial order is frozen: **C1-L, then C1-I01–I10; only if C1 is unresolved, C2-L, then C2-I11–I15.** Two cycles maximum. Scheduled isolates: 2 loaded + 15 total (≤15/cycle, ≤30 isolates cap). No reserves opened, no retries, no extensions, no forced `35055`, no added contention. P1 comparability preserved: fixtures, selector, stage and assertion semantics unchanged; loaded slots run without a target selector; every isolate asserts the named case actually executed exactly once and passed (no wrapper/skip/zero-match green).

| Slot | Exact command (argv logged verbatim per run) | Outer watchdog |
|---|---|---|
| C1-L (loaded full replay) | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (expand only the tracked ordinary glob; exact expansion logged) | 900 s |
| C1-I01–I10 / C2-I11–I15 (isolates) | `node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \(D-82-6\)$' test/groups-config-api.test.mjs` | 120 s each |
| C2-L (loaded subset, only if unresolved) | `node --test --test-concurrency=2 --test-timeout=120000 test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` — **requires measured target-worker boot-window overlap** (155 cycle-2 method); no overlap ⇒ the cell is invalid, not a negative | 180 s |

Stop bars (predeclared, never extended mid-plan): stop at **named mechanism**, **disproved discriminator**, **predeclared exhaustion** (2 completed cycles, no named mechanism → escalate to owner), or an **invalid / control-failed / nonmatching red** requiring immediate owner review. Historical `35055` is an observed coordinate, not an input.

**Quoted verbatim from 160-CONTRACTS.md FLK-03 (sealed):**

> **Fail-first qualification (D-12):** signature string = `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load; identity fields required = pid + /proc starttime + socket inode + fd join + netns; coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.

> **Controls / stop bars / safe capture fields (from 155-ROUTE.md):** occupied-port control shape barred as a substitute diagnosis (155-ROUTE.md:83); budget stop at completed cycles with no named mechanism → escalate to owner, never extend mid-plan (155-ROUTE.md:10). Safe capture: active identity trace captured at the red, raw logs preserved with provenance.

> **Reopening trigger:** "Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol."

Active-identity bar restated: a red qualifies ONLY with the complete identity join (pid + /proc starttime field 22 read while live + socket inode + fd join + netns) at anchor-equivalent bytes. Missing, ambiguous or partial identity is recorded as **unknown** — never a qualifying red, never silently completed.

## 4. Calibration — sealed separately (never a hunt, never proof)

Exactly two calibration controls on test-owned fixtures, run through the phase-local observer before any hunt slot is spent:

1. **Positive owned local bind/release:** one real `startServer` child boot; demonstrate positive socket ownership (pid + starttime + inode + fd join + netns) and release after stop.
2. **Expected local refusal:** one occupied explicit-port boot; the refused child's errno (`EADDRINUSE`) and exit status are preserved unchanged — the observer must not alter the refusal outcome. (This is the observer-effect calibration only; per 160 it is **barred as a substitute diagnosis**.)

Unknowns (sampling gaps, races, denied visibility) are captured explicitly as unknown, never as no-owner.

## 5. Post-route development cohorts (sealed now, none proof)

- One **ownership tracer before/after** the correction (development check, not qualification).
- One **parity suite before/after** as applicable.
- **Contrast** = the qualifying loaded cell repeated once at the fix SHA; OR — only on an authorized Branch A route with a valid baseline actually run — one C2-L green comparison. Branch-A comparisons are labeled as such, never "matched fail-first".
- **Plan 03 post-fix development checks** (one invocation each, declared watchdogs, never proof credit): post-fix development **overlap** check (two overlapping default boots — distinct OS-assigned ports, health on exactly those endpoints, positive ownership, release on stop; 120 s watchdog); post-fix **explicit success** check (`startServer({ port })` happy path with marker equality; 60 s watchdog); post-fix **repeated stop** check (second `stop()` on a stopped handle is a safe no-op; 30 s watchdog); **T-147-01 focused run** (`node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^startServer boot ownership: a foreign responder cannot satisfy readiness; owned boot succeeds \(T-147-01\)$' test/group-mappings-api.test.mjs`; 120 s watchdog); **exact-name development run** (the D-82-6 named isolate recipe above, run at fix bytes for development observation; 120 s watchdog). No validation-strategy sampling command may launch additional cells.

## 6. D-09 proof batches — frozen shape

Two 20/20 first-attempt no-retry batches = **40 separate `RUNS=1` invocations** (one real `node --test` process per slot; counted by invocations, never JSONL rows):

- (a) 20 × C2-L recipe (`RUNS=1`, loaded subset conc-2), each with read-only measured worker-overlap evidence;
- (b) 20 × exact-name isolate recipe (`RUNS=1`), each with selection validation (case executed once, passed, no skip/no-match).

Stop on invalid or red first attempt; red fails the batch; no replacement, no transfer across SHAs.

## 7. D-08 ordinary-gate comparison — frozen reference (not a fresh measurement)

- Frozen comparison: **3389 tests / 3356 pass / 0 fail / 33 skipped, exit 0**, skip-multiset digest `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` — from the **Phase 161 gate row**, measured at its exact candidate `eec55ca218a38c632517ba6cd5588aa9f00eb26f` (161-05-SUMMARY.md Task 2). The five test delta (+5/+5) is Plan 161-04's authorized always-on unit tests; the 33-name skip multiset digest is the drift-sensitive identity.
- Historical comparison retained separately: **3384/3351/0/33** (Phase 153 at `feefd23b`, via PROTOCOL.md §P8-imported 153-EVIDENCE §1). Never blended, never re-measured by implication.
- **Zero FLK-03 ordinary count delta predeclared:** all Phase 162 regression/harness tests are phase-local (this phase directory) and OUTSIDE the default test glob — the ordinary gate count shape at the fix SHA is expected to equal the 161 reference exactly.
- **Exactly one plain gate reserved** (`npm test`, single undisturbed run, opt-ins/diagnostics off, original exit unmasked) — it is the SC4 reattestation; no per-suite rows.

## 8. D-02 scope — local-only

This campaign is **LOCAL-ONLY** (this machine: Linux 7.0.0-44-generic, Node v24.21.0, iproute2 ss 6.19.0). The FLK-03 contract availability row (`CONFIRMED`, CI runner class, 160 Amendment 1) is recorded **CONFIRMED but UNUSED** via a scope/deviation row; no CI launch occurs in this phase. Any later CI use requires explicit owner authorization.

## 9. Evidence schema (manifest: evidence/162-EVIDENCE-MANIFEST.jsonl, append-only)

- Immutable unique `runId` per attempt; **intent row BEFORE launch; result row AFTER drain, BEFORE interpretation**; rows keyed by `runId` + stage; `attempt: 1` semantics (first-attempt retention, P4).
- Every row carries: SHA/ref coordinates (all applicable of the four roles), machine/tool/conditions (node/ss versions, sanitized env — no secret values), exact selectors/stage, raw artifact refs + sha256, original exit/signal, first outcome, and qualification status.
- Calibration, dev-cohort and qualification rows are kept **separate** (kind + cohort fields); calibration never populates hunt/proof/gate ledgers.
- Original raw logs are retained securely (restricted storage outside the run checkout; access/retention recorded in 162-PREFLIGHT.md); published manifest rows carry hashes/refs/safe excerpts only. Audit verifies hashes, append-only prefix integrity and schema — never trusts summary labels.

## 10. Seal

- Sealed artifact: this file, at write time, content sha256 recorded as manifest row 1 (`kind=seal`).
- Adopted by reference (verbatim citations, no restatement): `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9) · 160-CONTRACTS.md FLK-03 section · 155-ROUTE.md matrix/stop bars · 159-LEDGER.md FLK-03 row.
- No hunt spent at seal time. Wave 2 may not launch any cell until the Task 2 `source-pin` decision row exists with `approved: true`.
