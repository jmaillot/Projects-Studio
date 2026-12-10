# 162-DIAGNOSIS.md — Phase 162 FLK-03 bounded fail-first hunt outcome (Plan 162-02)

```
Status: WRITTEN 2026-12-07, immediately after the sealed budget stop (2 completed
cycles, 17/17 cells, zero stop-bar hits, zero qualifying reds). This note is the
D-01/D-07 owner-gate input: an INTACT GREEN-NEGATIVE. Owner decision (Task 3,
blocking-human) is pending — the route receipt in
evidence/162-EVIDENCE-MANIFEST.jsonl does not exist yet; Waves 3–5 remain locked.
Every number below is measured from the retained raw artifacts and re-verified by
`driver.mjs audit hunt` (AUDIT_HUNT_OK, exit 0). Unknown is recorded as unknown,
never zero.
```

## 1. Attempted / partial / unrun — exact counts

| Counter | Value |
|---|---|
| Sealed cells attempted (intent+outcome, first-attempt, no retry) | **17 / 17** — C1-L, C1-I01…I10, C2-L, C2-I11…I15 |
| Loaded slots | **2 / 2** (C1-L, C2-L) — cap spent, no reserve opened |
| Isolates | **15 / 15** (C1-I01–10, C2-I11–15) — cap spent, no reserve opened |
| Unrun sealed cells | **0** — no cell was skipped, replaced, or re-run |
| Partial (launched but incompletely drained/audited) | **0** |
| Stop-bar hits | **0** (no named mechanism, no disproved discriminator, no invalid cell, no unexpected red, no budget breach, no repeat) |
| Invalid cells | **0** — C2-L was VALID (measured worker-overlap precondition met, §4) |
| Watchdog fires | **0** (C1-L 530 s / 900 s cap; C2-L 19.8 s / 180 s; isolates ~6.0 s / 120 s) |
| Cycles completed | **2** — the predeclared exhaustion stop: 2 completed cycles, no named mechanism → escalate to owner (155-ROUTE.md:10 discipline; never extend mid-plan) |

## 2. Per-cell outcomes (all first-attempt, exit 0, source pin `878c85cdcb0b7e81ea4e4638b55ba46afbae9f88` bound before every launch, T-162-01)

| Cell | runId (tail = pid) | Exit / elapsed | Classification | Key measurements |
|---|---|---|---|---|
| C1-L | `C1-L-2026-12-07T21-50-43-323Z-3172866` | 0 / 530 071 ms | `designed-control-only` | **3389 tests / 3356 pass / 0 fail / 33 skipped** — byte-equal to the frozen 161 gate reference (`eec55ca2…`); 674 child boots; 1 bind-error = designed T-147-01 occupied control; 0 candidates; EADDRINUSE never surfaced to test output |
| C1-I01…I10 | `C1-I01…-…-3182437` … `-3183417` | 0 / ~5.96 s each | `isolate-green-exact` ×10 | exact named D-82-6 case executed **exactly once and passed in every run** (TAP `ok` ×1, no `not ok`, no `# SKIP`, tests 1 / pass 1); 2 boots per attempt |
| C2-L | `C2-L-2026-12-07T22-01-38-794Z-3183573` | 0 / 19 828 ms | `designed-control-only` (cell VALID) | 38/38 pass; 37 child boots; 1 designed control, 0 candidates; **worker overlap proven** (§4) |
| C2-I11…I15 | `…-3184027` … `-3184430` | 0 / ~5.96 s each | `isolate-green-exact` ×5 | same exact-execution shape as C1 isolates |

## 3. Campaign-wide identity coverage (17 runs, 260 worker processes, 741 child boots)

| Measure | Value |
|---|---|
| Child boots (pre-bind events) | **741** — every one with pid + `/proc` starttime (field 22, read while live) + netns captured at the pre-bind edge: **0 unknown start fields, 0 unknown netns fields** |
| Successful listens | **739** (the 2 missing = exactly the 2 designed refusals) |
| Listener-close / child-self-exit events | 1671 / 1012 (worker close events + child exits; release observed via overlay chronology per run) |
| `EADDRINUSE` bind-errors captured | **2 total — both designed occupied-port controls (T-147-01 decoy shape), both absorbed by the owned-readiness gate, neither surfaced to test output; BARRED as substitute diagnosis (160-CONTRACTS FLK-03 / 155-ROUTE.md:83)** |
| Candidate (non-designed) bind-errors | **0** |
| FLK-03 signature reds (EADDRINUSE refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load) | **0** |
| Leakage instances (stale predecessor / pending teardown / live sibling / external owner) | **0 observed** — no candidate red ever arose to classify |
| Per-boot socket inode + fd join | **unknown (recorded as unknown, not zero)** — the in-stream observational preload captures child-side bind chronology but not kernel socket inodes post-mortem; a live kernel join exists only from the Wave-1 calibration controls (`AUDIT_CALIBRATION_OK`, both full identity joins) and, had a red occurred, could only have been reconstructed partially (explicit unknowns predeclared in the audit classifier). **No red occurred, so no identity record is claimed.** |

**Raw digests:** every raw artifact (stdout/stderr + per-process trace JSONL) is hashed in the outcome rows of the append-only ledger `evidence/hunt.jsonl` (sha256, re-verified live by the audit at close: `AUDIT_HUNT_OK`, exit 0). Ledger sha256 at hunt close: `557f5367e707df341c831c42c6311ec3…` (first 32 hex; full value hashed into the `hunt-complete` attestation row of `evidence/162-EVIDENCE-MANIFEST.jsonl`). Raw dirs retained per 162-PREFLIGHT §5 under `/tmp/opencode/phase162-raw-<runId>/` (owner-machine scratch; durable evidence = ledger rows + hashes).

## 4. C2-L concurrency validity (cell was a real contention probe, not a null)

The two DISTINCT target workers were joined by pid/parent and source (`preload-boot` `argv1Basename` → child events by `ppid`):
- `groups-config-api.test.mjs` worker pid **3183607**
- `group-mappings-api.test.mjs` worker pid **3183606**

Measured boot windows on the SAME monotonic clock (`monoNs`): intersecting interval `lo=917269266101211 → hi=917272569825010` (≈3.30 ms-scale intersection window over the workers' boot spans) — **windows INTERSECT**, so the concurrency probe was valid; its green is a true negative, not a missing-precondition artifact.

## 5. Cause classification (P7 fields, stated honestly)

| Field | Value |
|---|---|
| Cause class | **unresolved** — no qualifying red was captured, so no mechanism can be elevated |
| Confidence | n/a (nothing to attach confidence to) |
| Candidate mechanism | **none** — the hypothesized assign→release→bind (port-reuse race, D-04 target) was never observed firing: 741 boots under both load shapes produced zero non-designed refusals. It remains a *hypothesis*, supported by neither capture nor elimination |
| Fail-first qualification (D-12) | **not met** — SC1 is **unmet**: the sealed unchanged-byte hunt neither preserved a qualifying natural loaded red nor earned fail-first credit; the absence is explicit (this note), not silent |
| Historic gaps kept separate | Phase 149's routed red (`EADDRINUSE 127.0.0.1:35055` at `groups-config-api.test.mjs:195`, conc-2) has **no raw log and no SHA** — identity incomplete, never backfilled from replay. Phase 155's **722 boots / 17 attempts** are a separate, archived campaign (155-ROUTE.md) — never blended into these 741 boots. The two datasets are consistent in shape (zero unattributed leakage) but are independent records |
| D-02 scope | LOCAL-ONLY per seal; no CI launch |

## 6. Owner decision required (Task 3, blocking-human — D-01/D-07/D-10)

The hunt outcome is an **intact green-negative with intact controls**: every sealed cell ran once, every control held, and the mechanism is left unresolved at the predeclared exhaustion stop. Per the plan:

- **Executor recommendation: Branch B** — record the bounded negative (no candidate, no later runs 03–05 for FLK-03 under this authorization), obtain the joint owner receipt (D-10) for the no-fix disposition here, stop the phase, keep the reopening trigger alive.
- **Branch A remains available ONLY as an explicit owner override** (diagnosis-driven hardening only): it would state `undetermined` where no cause is measured, P7 class `unresolved`, SC1 unmet, FLAKE-01 not fixed, citing only the supported source window — with the contrast limited to labeled Branch-A comparisons, never "matched fail-first".
- A `proceed-measured` route is **NOT on offer**: it requires a joined qualifying red, which does not exist.

**Canonical reopening trigger (quoted verbatim from the sealed addendum, 160-CONTRACTS FLK-03):**

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol.

Nothing in this campaign consumed or weakened that trigger.
