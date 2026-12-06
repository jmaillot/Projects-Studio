# Phase 153 Evidence Ledger — Plan 01 (Local Qualification + WAL Witness)

Single serial evidence file per D-12. Every gate's result recorded here before moving to the next. No ref published from this plan.

## 0. Frozen candidate coordinates

| Coordinate | Value |
|---|---|
| Phase-entry HEAD | `48553e45b064016701a66587beadebac41822aa4` |
| Milestone anchor (peeled `v3.21.5`) | `f326fde1faa547926ad5969b0964067ca6ff9b2f` |
| Freshly fetched `origin/main` (2026-12-06, pre-work) | `b96da02d8a269be0b53c1b2661741b6ac4f5bb1b` |
| Local vs origin/main | 19 ahead, 0 behind (fast-forwardable) |
| Latest version-sorted local tag at entry | `v3.21.9` |
| `v3.22` availability probe | Local: absent. Remote: `git ls-remote --exit-code origin refs/tags/v3.22` → exit 2 (**no match**, re-verified after the freeze — status 2, not an auth/transport failure) |
| **Frozen candidate SHA** | **`feefd23bc89e2b1f714a3b557de7074cfdb407f3`** |
| Candidate commit message | `feat(153-01): freeze v3.22.0 release candidate — synchronized four-surface identity` |
| Candidate four-file diff | `package.json` + `package-lock.json` (exactly two version fields, `npm version 3.22.0 --no-git-tag-version`, no resolution changes) · `test/release-identity.test.mjs` (pin + message 3.21.9 → 3.22.0) · `CHANGELOG.md` (consolidated 3.22.0 entry per D-03/D-09/D-10) |
| Intended tag annotation (NOT created; no tag write in this plan) | `v3.22 — Projects Studio 3.22.0: wiki UX + flake stabilization + evidence-backed close-out (Phases 148–153). Tagged at the exact measured candidate after close-out gate approval per D-05/D-06.` |

### Preflight (task 153-01-01 step 1)

| Guard | Observed |
|---|---|
| Tree clean at entry | yes (`git status --short` empty) |
| Work integrated | HEAD at phase-entry docs tip, all phase-148..152 work in history |
| Node matches `.nvmrc` | `v24.21.0` / npm `11.19.0` vs `.nvmrc` = `24`, engines `>=24` |
| Locked tooling | existing install reused; no new packages, no resolution changes (T-153-SC) |
| Disk bytes | `/tmp` tmpfs 7.5G total, 4.2G free |
| Disk inodes | 913153 free |
| Competing suites | none (`pgrep -af "node --test"` matched only the probing shell itself) |
| Loopback isolation | fixtures bind ephemeral 127.0.0.1 ports; no fixture port collisions observed at entry |
| Shared fixtures | untouched — no cleanup performed |
| Owned scratch dir | `/tmp/opencode/phase153-wal.1115Dz` (`mktemp -d /tmp/opencode/phase153-wal.XXXXXX`, out-of-tree, private). Scratch is not durable evidence; sanitized results are recorded here. |
| Quick identity verifier (post-freeze, at candidate) | `node --test test/release-identity.test.mjs` → 2/2 pass, exit 0 |

## 1. Undisturbed local standard suite (the single qualifying run, D-07)

- **Tested SHA:** `feefd23bc89e2b1f714a3b557de7074cfdb407f3` (frozen candidate; `git rev-parse HEAD` == candidate verified immediately before and after the run; zero product drift, clean tree)
- **Command:** plain `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), no selectors, no alternate reporter, no timeout/concurrency changes, no retries, no opt-in service/WAL variables, exit status not piped away. Run exactly **once** — no rerun to replace the result (D-07 single sampling).
- **Window (UTC):** 2026-12-06T09:07:12Z → 2026-12-06T09:16:02Z (duration 529.3 s, matching the historical close-out precedent)
- **Process exit:** `0`
- **Runtime:** Node `v24.21.0`, npm `11.19.0`
- **Raw output:** owned scratch `/tmp/opencode/phase153-wal.1115Dz/npm-test-full.log` (not durable; sanitized evidence below)

| Triple | Prior record (Phase 147 close-out, `f326fde1`) | Observed at candidate | Verdict |
|---|---|---|---|
| Tests | 3371 | **3384** | ≥3371 ✅ |
| Pass | 3339 | **3351** | ≥3339 ✅ |
| Fail | 0 | **0** | ✅ |
| Cancelled | 0 | **0** | ✅ |
| Todo | 0 | **0** | ✅ |
| Skipped | 32 | **33** | reconciled below (D-01) |

### Named-case outcomes (read from the run log, not inferred from the footer)

| Named case | Requirement | Observed |
|---|---|---|
| `89-05 DR route phrase matrix: missing / wrong / near-miss confirmPhrase → keyed confirmPhraseMismatch, ZERO state change (D-89-27/P8); exact RESTORE-INSTANCE triggers — on a fresh boot, refused attempts consume throttle tries (D-89-22)` | FLK-02 | ✔ pass under normal suite load — the D-89 site is **quiet in this run**; the historical red alone is not a new recurrence, and no new red occurred. Diagnosed-and-retained status unchanged. |
| `T2: the same code is refused on replay — the per-factor last_step guard (D-10)` | FLK-01 | ✔ pass (replay) |
| `T2b: a code from the NEXT step after a step-N login is genuinely fresh — the guard rejects consumed steps, not codes (D-04)` | FLK-01 | ✔ pass (contrast) |
| `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)` | T2 groups-config seam (watch #1) | ✔ pass — no `EADDRINUSE` anywhere in the log |
| `89-05 overwrite route outbox gate` + `89-05 DR route CR regression … releases the restore_lock` | restore lock/outbox seams (watches #2/#3) | ✔ pass — no `claims.length 0 !== 2`, no restore-lock wedge |
| `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive` | upload seam (watch #4) | ✔ pass — no red at the seam (recurrence watch stays open per D-13; a pass here is observation, not isolation proof) |
| Backup/restore/export storage-regression families | STO-02 | ✔ pass — zero `✖` failure marks in the entire run log |

**Watch-seam recurrence check:** zero recurrences in this run — no `EADDRINUSE`, no outbox-claim mismatch, no restore-lock wedge, no upload 413 red. D-89 did not recur. The run is green end-to-end; no hold condition triggered (D-07).

### Skip-identity reconciliation (D-01 / D-12)

- **Baseline extraction:** 32 `# SKIP` lines from the `build` job (`145678851661`) of CI run [`47521561058`](https://github.com/jmaillot/Projects-Studio/actions/runs/47521561058) (verified `headSha f326fde1…` = peeled `v3.21.5`, `headBranch v3.21.5`, conclusion success). Extraction count **32 == footer `skipped 32`** (footer 3371/3339/0/32/0/0). ✅
- **Candidate extraction:** 33 `# SKIP` lines from the local qualifying log. Extraction count **33 == footer `skipped 33`**. ✅
- **Normalization:** reporter `﹣ ` prefix and `(…ms)` timing stripped only; names and multiplicities preserved verbatim (`LC_ALL=C sort`; all identities have multiplicity 1 in both inventories).
- **Sorted multiset diff:** exactly **one** added line, zero removals, zero renames:
  `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)` — the named intentional default-off `GSD_WAL_TRACE` harness skip. No unexplained removal, rename, or new skip.
- **Verdict: PASS** — base count 32 (unchanged multiset) + that one named skip = 33. Criterion 1 amendment per D-01 recorded in task 153-01-02 below.
- CI run `47576888671` is retained as a retrospective cross-check reference only; it is **not** candidate proof.

## 2. Independent WAL witness subgate (STO-01, task 153-01-02)

Immediately following the standard suite, as a separate bounded subgate (D-12), at the same candidate.

- **Provenance guard:** historical trace intact — `wal-trace-runs.jsonl` = 24 rows, `wal-trace-runs-concurrency2.jsonl` = 20 rows (44 rows incl. four controls; 40 faithful-replay attempts preserved), and `git diff --exit-code feefd23b -- W1 W2` clean (guard exit 0). The Phase 151 trace and the Phase 152 five witnesses remain untouched history. Product bytes at execution HEAD verified equal to candidate (`git diff --exit-code candidate -- . ':!.planning'` clean — the only local commits since the freeze are `.planning` evidence/roadmap docs).
- **Exact command (run once, no rerun):** `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs >"$SCRATCH/tap.log" 2>&1` — `$SCRATCH` = fresh owned out-of-tree `/tmp/opencode/phase153-wal-witness.kMLhTg` (never pointing at the historical JSONL).
- **Process exit:** `0` (2026-12-06T09:18:02Z UTC)
- **Independent JSONL validation (strict, not driver-exit-dependent):** 5 rows parsed; sequential `run` 1–5; `writerApiConfirmedRow === true`, `writerApiConfirmedCount === 1`; `freshReaderSawCommittedRow === true`, `freshReader.count === 1`, `freshReader.journal_mode === 'wal'`; `rollbackControlClean === true`, `rollbackControl.freshReaderCount === 0`; `heldReader.heldReRead === 0`, `heldReader.afterTxEnd === 1`; `outcome === 'normal'`; `postHocCheckpoint` present. **Result: 5/5 controls validated** (inline `node:assert/strict` validator, exit 0).

| Run | Writer API confirmed | Fresh reader count | Journal mode | Rollback control (fresh count) | Held snapshot 0→1 after tx end | Outcome | Post-hoc checkpoint |
|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 2 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 3 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 4 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 5 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |

- **Timing/order proof (all five runs):** `writerConfirmedAt ≤ freshProbedAt ≤ heldProbedAt ≤ totalMs` asserted and observed (e.g. run 1: 3270 ≤ 3317 ≤ 3342 ≤ 3823). The committed row was visible to the fresh reader **before** any checkpoint; the only harness checkpoint is post-hoc, after both observations, while the writer remains alive — no checkpoint was introduced as a remedy and none is attributed visibility.
- **Verdict: PASS** — zero reproductions of application-level WAL invisibility on the release candidate; STO-01's evidence-backed refutation holds on the combined versioned tree; STO-02 remains **no adapter change required** (no adapter/pg/schema change made or revisited; the conditional correction branch stays N/A).
- **D-13 carry:** upload-failure isolation status remains **`isolated-result-unknown`** — recorded as a named watch routed to the next milestone; no new upload isolation was attempted in this plan. The suite's passing `uploadTooLarge 413` case is an observation under normal load, not isolation proof.

**Plan 01 verdict: both subgates green at the frozen candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. No red, no hold, no ref published. Handoff to 153-02 (wiki fences) proceeds on this ledger.**


