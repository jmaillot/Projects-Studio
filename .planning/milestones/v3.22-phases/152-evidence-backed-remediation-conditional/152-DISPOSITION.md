# Phase 152 Disposition — STO-02 Collapse + FLK-02 Retention (Evidence Record, Zero Product Diff)

**Status:** Complete — STO-02 no-adapter-change + FLK-02 diagnosed-and-retained, watch ledger, criteria table, zero-diff audit and Phase 153 handoff.
**Tested SHA:** `4ca6e8747ac33c49a9614915e404c818b26c0854` (= phase-start HEAD `BASE`; no execution commits precede the run)
**Recorded:** 2026-12-06 (UTC)
**Executor:** GSD phase-152 executor (per 152-01-PLAN, D-01–D-05)

---

## 1. Provenance — D-05 fresh-tree harness sanity run

| Field | Value |
|---|---|
| Tested SHA | `4ca6e874` (phase-start `BASE`, combined tree) |
| Run timestamp (UTC) | 2026-12-06T06:59:43Z–06:59:59Z (TAP duration ≈ 24.1 s) |
| Exact command (run exactly once) | `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs >"$SCRATCH/tap.log" 2>&1` |
| Exit status | `HARNESS_RC=0` (captured even though green TAP alone is not proof — the JSONL was validated independently) |
| Runtime | Node `v24.21.0`, bundled SQLite `3.53.4` |
| Filesystem | tmpfs (`os.tmpdir()`), block size 4096, ~4.38 GiB free, 913164 inodes free at run time |
| Raw output location | Private out-of-tree scratch dir (`/tmp/opencode/phase152-wal.XPoUv7/`, created with `mktemp -d /tmp/opencode/phase152-wal.XXXXXX`, verified outside the checkout). The scratch path is **not durable evidence**; only the sanitized summary below is retained. No repository artifact was appended and no second gated batch was run. |

### Independent JSONL validation (not TAP-dependent)

All five records parsed and asserted with `node:assert/strict` against the plan's row contract: sequential `run` 1–5, `writerApiConfirmedRow === true`, `writerApiConfirmedCount === 1`, `freshReaderSawCommittedRow === true`, `freshReader.count === 1`, `freshReader.journal_mode === 'wal'`, `rollbackControlClean === true`, `rollbackControl.freshReaderCount === 0`, `outcome === 'normal'`, `heldReader.heldReRead === 0`, `heldReader.afterTxEnd === 1`, `postHocCheckpoint` present. The same validator re-confirmed Phase 151's historical artifacts unchanged (24 + 20 rows). **Result: 5/5 validated, zero reproductions.**

### Five-row summary (writer / fresh / rollback, journal mode, outcome)

| Run | Writer API confirmed | Fresh reader count | Journal mode | Rollback control (fresh count) | Outcome |
|---|---|---|---|---|---|
| 1 | 1 | 1 | wal | 0 | normal |
| 2 | 1 | 1 | wal | 0 | normal |
| 3 | 1 | 1 | wal | 0 | normal |
| 4 | 1 | 1 | wal | 0 | normal |
| 5 | 1 | 1 | wal | 0 | normal |

**Held snapshot control (recorded separately, never part of the visibility verdict):** on all five runs the held read transaction saw `heldReRead = 0` while pinned and `afterTxEnd = 1` once its transaction ended (`heldMode: 'tx'`) — normal WAL fixed-per-read-snapshot semantics, identical to Phase 151's Comparison 2 control.

**Terminal `postHocCheckpoint` diagnostics:** `{busy: 0, log: 0, checkpointed: 0, journal_mode: 'wal'}` on all five runs. These are recorded as terminal evidence only; the committed row was visible to every fresh reader **before** any checkpoint, so no visibility is attributed to the checkpoint operation.

### Post-wave-A data point

Phase 151 refuted application-level WAL invisibility with 40 faithful-replay attempts (zero reproductions). This five-run fresh-tree control confirms immediate committed-row visibility **still holds on the current combined tree** (`4ca6e874`, which includes the post-151 formatting commit `98bde3d1` to the harness), strengthening the collapse against "the tree changed since 151" objections.

---

## 2. STO-02 disposition — selected branch: **no adapter change required**

**Criterion 1: N/A — adapter correction not selected.** STO-01's Phase 151 trace reproduced nothing: `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md:78-85` (Comparison 1: 40/40 faithful-replay attempts show immediate committed-row visibility) and `:108-115` (verdict `refuted` — "reproduction failed at app level"; STO-02 collapses to "no adapter change required"). The corrective branch of ROADMAP criterion 1 never activates because its premise (a reproduced visibility defect attributable to the adapter) is false.

**Criterion 2: MET — "no adapter change required" recorded with Phase 151 evidence + this phase's fresh-tree witness + zero product diff.**

- Evidence: `151-WAL-TRACE-FINDING.md:78-85,108-115`; both historical JSONLs (accounting below); the five-run D-05 witness in §1; zero non-planning diff against `BASE` (§7).
- Current witness: five fresh cross-process readers on the tested tree each saw the writer-API-confirmed committed row immediately (`freshReader.count === 1` before any checkpoint), with a clean rollback negative control on every run (§1).

### Historical evidence accounting (Phase 151 artifacts, read-only)

| Artifact | Rows | Content |
|---|---|---|
| `wal-trace-runs.jsonl` | 24 physical rows | Lines **5–24** are the 20-run faithful-replay primary block (zero reproductions); lines **1–4** are earlier harness-control runs (1 + 3 verification runs) |
| `wal-trace-runs-concurrency2.jsonl` | 20 physical rows | Lines **1–20**, the H-D concurrency-2 faithful replays (zero reproductions) |

That is **44 physical rows total, all `outcome: 'normal'`**, of which **40 are faithful-replay attempts** (20 sequential + 20 concurrency-2) with zero reproductions and 4 are earlier controls. Phase 151's finding cites internally inconsistent totals (`44+20`, `×64`) in some sections; per the plan, this disposition uses the artifact-index accounting above and **does not propagate the conflicting totals nor rewrite Phase 151**.

### H-A status and the Phase 147 watch

- **H-A (commit-boundary race)** — 147's diagnostic compared pending writer state against a correct fresh read — is the reading **best supported** by the evidence (`151-WAL-TRACE-FINDING.md:88-102`); it is **not a proven retrospective reconstruction** (the original 147 trace line is gone).
- **Phase 147's original observation is preserved as a distinct environmental watch** — a committed `skipped_overlap` row invisible to a cross-process read until the writer's next checkpoint, `147-BACKUP-EVIDENCE.md:91-109` — retained verbatim in `151-wal-visibility-reproduction-or-refutation/deferred-items.md:7-13`. It is **not** a D-89 cause, **not** evidence of an adapter defect confirmed by Phase 151, and **not** one of the four Task-2 transient watches. No evidence links the D-89 and WAL investigations.

### Counterfactual — what criterion 1 would have required had reproduction succeeded

The smallest proven adapter-level fix that (a) preserves the existing handle topology, the adapter API surface and the `sqliteOnly` gate; (b) is proven by an independent fresh-reader test from a **separate process** with no test-triggered checkpoint and no writer-shutdown ordering; (c) verifies PostgreSQL behavior **without porting SQLite checkpoint mechanics**; (d) carries blast-radius regression proof for scheduled/manual overlap, export/CLI snapshot integrity, and restore locks/revocation; and (e) measures WAL growth and checkpoint latency if checkpoint policy changed. None of this ships: the defect did not reproduce at the application level, and any such change would add checkpoint pressure to fix a defect that does not exist (`151-WAL-TRACE-FINDING.md:108-115`).

---

## 3. FLK-02 disposition — **diagnosed-and-retained** (fix half vacuous by evidence)

**Verdict: diagnosed-and-retained.** The diagnostic half is complete; the fix half has no proven mechanism to fix, so there is nothing to correct — and the red stays live, owned and escalated. It is never masked and never declared fixed from green reruns.

### The named red (exact provenance)

| Field | Value |
|---|---|
| CI run | `47521563470` (docs-only commit — timing/environment-class, not code-class) |
| Selector | `89-05 DR route phrase matrix` |
| Current case declaration | `test/restore-instance.test.mjs:617` (historical stack line `:456` drifted) |
| Boot B `pre_restore` poll | `test/restore-instance.test.mjs:640-660` — predicate `snapshot_tag === 'pre_restore'`, `timeoutMs: 60000` ceiling **untouched** |
| Instrumentation commits | `14561c3a` (connection-based pollDb, restore-instance) and `4a58ff6b` (dbPath-based pollDb, restore-routes) — both instrumented pollDb copies cited |
| Diagnostic shape provenance | 150-01 Task-3 induced smoke (`/tmp/opencode/150-bundle-smoke.mjs`, throwaway, never committed): bundle keys `predicate, errors[], writer{row,checkpoint,journal_mode,t}, reader{...}, dbPath, deadlineMs, ticks`; shape/provenance retained only — no raw data copied into this record |

### Phase 150 attempts (no timeout capture — honest non-reproduction)

Per `D89-EVIDENCE.md:3-59`: **one natural watch** (32/32 pass, 21.9s, SHA `fd73aee2`), **ten isolated** selector runs (exit 0 ×10), **three concurrency-2** two-file rounds (32/32 each). Zero timeout captures; budget stopped on cap, not capture. These green rounds are recorded as non-reproduction evidence only — they do not resolve the red.

### Hypothesis table — all four UNRESOLVED (per Phase 150's `deferred-items.md:12-17`)

| Hypothesis | Disposition |
|---|---|
| Producer failed/delayed | **UNRESOLVED** — no capture; writer seam is best-effort by design (`server.js:4292-4333`), a swallowed writer exception is architecturally possible; only a capture can rule it in/out |
| Observer error | **UNRESOLVED** — no capture; the D-01 error ring (instrumented both copies) will expose persistent reader-side failures on any future occurrence |
| Wrong run/DB identity | **UNRESOLVED** — no capture; identity statically sound at the D-89 site (`runId` from the trigger's own API response vs `srv.dbPath`); bundle carries `dbPath` + both legs' `journal_mode` to confirm on capture |
| WAL invisibility | **UNRESOLVED** — no capture; the full divergence signature can only be ruled IN from a bundle; the 147 fork precedent keeps this hypothesis live; a checkpoint is never applied as a remedy |

### Poll-contract check (re-affirmed post-wave-A, 2026-12-06 on `4ca6e874`)

| Metric | restore-instance | restore-routes |
|---|---|---|
| `timeoutMs: 60000` | 3 | 0 (expected no-match — restore-routes' polling goes through the separate `pollRestoreCurrent` helper, not a second `pollDb` tick) |
| `setTimeout(tick, 40)` | 1 | 2 |

Identical to the pre-instrumentation baselines in `150-01-SUMMARY.md:37-44` — the 60s ceiling at the D-89 site is untouched by wave A.

### Retained item (live, not fixed)

**D-89 pollDb timeout — evidence-instrumented, awaiting next occurrence.** The item stays live in Phase 150's deferred ledger. **Escalation: the next terminal diagnostic bundle (CI or local red in either restore family, which now self-reports its writer/reader fork evidence) goes to `@jmaillot` for Phase 153 or later remedy selection.** No reruns, no retry masking, no assertion changes, no timeout extension were performed or permitted in Phase 152.

---

## 4. Transient watch ledger (D-03 — four wave-A transients, not a fix queue)

Routing rule (identical for every row): **if it recurs** → preserve the exact failure/provenance and chase root cause under the root-cause-not-mask protocol (no retry masking, no assertion weakening, no timeout extension); **if silent through close-out** → close the *watch* as environment-class without claiming anything was fixed. Neither fallback closes D-89 (§3) or erases the distinct Phase 147 WAL watch (§2).

| # | Seam | Observed once | Isolation status | Evidence |
|---|---|---|---|---|
| 1 | `test/groups-config-api.test.mjs:195` | `EADDRINUSE 127.0.0.1:35055` ("dead-mapping survival" case, Phase 149 concurrency-2 full-suite run) | One suite red; **isolated 8/8, exit 0** | `149-t2-deterministic-replay-stabilization/deferred-items.md:5-9` |
| 2 | `test/restore-overwrite.test.mjs:882` | `restore_lock.claimed_by` still set right after a done overwrite (Phase 150's first full suite) | One suite red; **isolated 24/24** + green full-suite rerun | `150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md:43-51` |
| 3 | `test/restore-overwrite.test.mjs:1003` | Outbox claims `claims.length 0 !== 2` — **one suite red AND one isolated red** (not truncated to "failed once") | Then **isolated 3/3** + green full-suite rerun; not evidence of a fix | `151-wal-visibility-reproduction-or-refutation/deferred-items.md:3-5`, `151-02-SUMMARY.md:73-77` |
| 4 | `test/upload.test.mjs:36` (413/code assertions `:45-49`) | `uploadTooLarge 413: oversize upload rejected mid-stream` — one main-branch CI red at `55e62896` while the identical-byte `v3.21.9` tag CI passed (same-SHA divergent outcome; not isolation) | **Isolation result: not documented** — the cited evidence records only the tag CI pass, which is not an isolated run. **Explicit evidence gap handed to Phase 153** (§8); no new upload run started in 152 | `151-wal-visibility-reproduction-or-refutation/deferred-items.md:15-17` |

---

## 5. Criteria table (D-04 — the collapse is auditable, not silent)

| ROADMAP criterion | Branch recorded in Phase 152 | Evidence (file:line) | Unselected-branch requirement (counterfactual) |
|---|---|---|---|
| 1 | **N/A — adapter correction not selected** | `151-WAL-TRACE-FINDING.md:78-85,108-115`; both JSONLs (§2); §1 fresh-tree witness | Smallest proven adapter fix preserving handle topology / adapter API / `sqliteOnly`; separate-process fresh reader before any checkpoint or writer shutdown; PostgreSQL verified without SQLite mechanics; scheduled/manual overlap + export/CLI snapshot + restore locks/revocation regression proof; WAL growth/checkpoint latency if checkpoint policy changed |
| 2 | **MET — `no adapter change required`** (selected branch) | §2 + §1 + §7 zero-diff audit against `BASE` | — |
| 3 (correction part) | **N/A — no fixable mechanism proven; 20/20 proof N/A** | Phase 150 `D89-EVIDENCE.md:3-14,37-68` + `deferred-items.md:12-17` (all four hypotheses UNRESOLVED, §3) | Smallest demonstrated fix at the proven seam, named case 20/20 green at retries=0 |
| 3 (retention part) | **APPLIES — diagnosed-and-retained, escalated, never masked** | §3; live retained item; escalation owner `@jmaillot`; poll contract 3/0 + 1/2 intact | — |
| 4 | **N/A — no correction shipped** | Both findings (§2, §3) + the measured empty product diff (§7) | Actual red on the unfixed tree and green after, for every shipped correction. Phase 150's induced diagnostic smoke is diagnostics evidence only — it is **not** a natural red and **not** fail-first proof |

---

## 6. Zero-product-diff audit (criterion 2 / criterion 4 input)

Audited against **`BASE = 4ca6e874`** (phase-start HEAD), re-checked after all local commits: `git diff --check "$BASE" --` clean; the committed (`BASE..HEAD`) and working-tree path sets are restricted to the planning-only allowlist — `152-DISPOSITION.md`, `152-01-SUMMARY.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`. No source, test, schema, CI, dependency, pin, release-identity, tag or remote change exists. Result recorded at audit time; the raw command output lives in the execution session, the verdict here.

---

## 7. Phase 153 handoff (from this single disposition — no re-derivation needed)

1. **Intentional WAL harness skip:** `test/wal-visibility-trace.test.mjs` is default-off by design (env gate `GSD_WAL_TRACE=1`, `test/wal-visibility-trace.test.mjs:83-93`; skipped by default, exit 0, zero suite cost).
2. **Wave A baseline counts:** 3401 tests / 3368 pass / 0 fail / **33 skipped** (`151-02-SUMMARY.md:68-71`) — the 33rd skip is the intentional default-off WAL trace. ROADMAP's Phase 153 gate is **≤32 skips with no silent skip-identity changes** (`.planning/ROADMAP.md:175-184`).
3. **Reconciliation obligation for Phase 153:** compare the *actual* standard `npm test` enumeration and skip identities (do **not** assume `node --test` and `npm test` enumerate identically) and **explicitly reconcile the extra intentional skip** before sign-off. Phase 152 makes no change to the cap or the harness and does **not** assert that the gate already passes.
4. **Integrated verification and release publication belong to Phase 153** — this phase ran no integrated suite and publishes nothing (local commits only, no push, no tag).
5. **Open escalations routed through this disposition:** the four-transient watch ledger (§4, including the upload-isolation documentation gap), the live D-89 retained item with its `@jmaillot` escalation (§3), and the distinct Phase 147 WAL environmental watch (§2).
