# FLK-03 — groups-config-api port collision (`EADDRINUSE 127.0.0.1:35055`)

Status: open

Requirement: FLK-03 · Chase phase: 155 (Port Ownership Chase) · Rules: [PROTOCOL.md](PROTOCOL.md)

## Provenance

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at the v3.23 milestone start (parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f`; also the peeled `v3.22.1`). This is the unchanged-baseline coordinate every chase and the Phase 159 qualification verify against.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run). Skip identity: 32 carried skips plus the named intentional default-off `GSD_WAL_TRACE` harness skip (`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These totals were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** They are a pre-chase comparison target, never a measurement of the anchor bytes or a Phase 154 result.
- **Historical red provenance (a third, separate role from both SHAs above):**
  - SHA/ref/event: not recorded in cited archive — the red is attributed by phase context only; no commit SHA or CI event is documented for it.
  - Run/attempt/job: CI not applicable — documented local full-suite run, Phase 149 / Plan 01, 2026-12-05. No CI run or job ID exists for it.
  - Case/assertion/stage: `test/groups-config-api.test.mjs:195` — `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)`; failed once during the full-suite run. Exact failing assertion/stage inside the case: not recorded in cited archive.
  - Symptom: `EADDRINUSE 127.0.0.1:35055` — a loopback bind collision under suite load.
  - Observed conditions: one full-suite run of `test/*.test.mjs` at concurrency 2 (the ordinary `npm test` shape). Boot ambiguity is preserved: the case boots then reboots the SAME database, and the archive does not record whether the bind collision hit the first boot, the reboot, or a sibling file's server — do not guess first vs second boot.

## Baseline Signature

- **Exact identity:** `test/groups-config-api.test.mjs:195` — `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)`.
- **Expected behavior (static test source at the anchor):** the test owns its dataDir lifecycle and boots the SAME database twice — a mapped workspace is deleted via the operator route, the mapping row survives (non-cascading FK, exactly one survivor), and the reboot warns naming the guid→workspace pair without refusing boot.
- **Assertion/stage:** the archived red stopped somewhere inside this case under suite load; the exact failing stage is not recorded in cited archive. Static source documents expected behavior only — it is not used to infer where the archived red stopped.
- **Symptom:** `EADDRINUSE 127.0.0.1:35055` under full-suite concurrency 2.
- **Conditions:** full suite at concurrency 2 red once; the isolated file passes 8/8, exit 0. The 8/8 is a file-level test count — NOT 8 fresh single-case repetitions and NOT green proof under [PROTOCOL.md](PROTOCOL.md).

## Archived-red Links

- Primary routing record: [Phase 149 deferred-items, out-of-scope discovery #1](../../../v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md) — the canonical archive entry for this red (Phase 149 / Plan 01 local context, 2026-12-05).
- Corroborating full-suite observation: [149-T2-EVIDENCE.md §3](../../../v3.22-phases/149-t2-deterministic-replay-stabilization/149-T2-EVIDENCE.md) — same signature (`EADDRINUSE 127.0.0.1:35055`), same isolated file result (8/8, exit 0), plus the isolated-file/gate caveat context. That §3 run is a second historical observation of the same contention class; it is not this record's first red.
- Transient-watch ledger inputs carried into the chase: [152-RESEARCH.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md) and [152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (ledger row 1). Archives stay canonical — no raw output, secrets or row dumps copied here.
- Imported gate source: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — see Provenance for the separate attribution.

## Cause Class

- **Pending classification — no cause class declared at intake.** Confidence: not yet assessable.
- The Phase 155 chase declares exactly one of `test-bug` / `product-bug` / `environment-class` / `unresolved` before closing, under [PROTOCOL.md](PROTOCOL.md). Nothing in the cited archives supports a causal classification at intake; `unresolved` here would be a placeholder, not a terminal class.

## Evidence Log

- **Phase 154 attempts: none.** This phase ran no tests, reproductions, CI lookups or measurements (D-08 — no fresh baseline run). The entries below are intake-only observations carried from the archives.
- 2026-12-05 (Phase 149 / Plan 01): full-suite `test/*.test.mjs` at concurrency 2 — the named case red once with `EADDRINUSE 127.0.0.1:35055`; isolated file pass 8/8, exit 0. First-attempt observation, immutable; later observations never relabel it.
- 2026-12-06 (Phase 153 qualifying run at feefd23b): the same named case passed under normal suite load — no `EADDRINUSE` anywhere in the run log ([153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md)). A pass observation only: not isolation proof, not a fix.
- 2026-12-06 (Phase 155 chase, plan 155-02): bounded diagnosis at anchor-equivalent bytes (`91f0fc8f…`, diff clean outside `.planning`) — 2 loaded replays (full suite 3384/3351/0/33 exit 0, byte-identical to the Phase 153 reference; overlapping subset with worker overlap proved) + 15 traced isolated attempts under the predeclared P6/D-14 caps. **0 leakage instances in 722 boots**; no named mechanism; the only two EADDRINUSE events were the designed T-147-01 decoy refusal (occupied-port control shape, never a red). Ledger: [attempts.jsonl](../../../phases/155-port-ownership-chase-groups-config-api-eaddrinuse/evidence/attempts.jsonl), route + owner decision: [155-ROUTE.md](../../../phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md).

## Disposition

- **Open.** No diagnosis, fix, qualification or adjudication has occurred in Phase 154. Phase 155 owns the chase under [PROTOCOL.md](PROTOCOL.md): fail-first matched proof, 20/20 fresh isolated no-retry green after any correction, first-attempt outcomes preserved append-only, zero assertion weakening, exactly one cause class declared before closure, and the budget/stop/exception rules exactly as written there.

## Phase 155 Chase Outcome (2026-12-06, plan 155-03)

- **Not fixed.** FLK-03's route is `owner-review` (ROUTE_BLOCKED): the discriminator ran on anchor-equivalent bytes and disproved nothing but captured no red — 0 leakage in 722 boots, no named mechanism, and the historical red's identity (`not recorded in cited archive`, per [155-HISTORICAL.md](../../../phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-HISTORICAL.md), classification **indeterminate**) never satisfied the D-03 exception bar. `route: fix` and `route: exception` were both unavailable; no contrast was reserved, no proof slots were consumed, no helper/runtime edit was made, and no batch records were manufactured (P8 — helper and test bytes unchanged against the anchor; `git diff --exit-code 91f0fc8f… -- test/helpers/server.mjs` clean at close, and the only executable delta on the tree since the anchor is Phase 156's separately-attributed FLK-05 `server.js` correction at `67670df1`).
- Owner decision (task 155-02-02 blocking checkpoint): **keep-open (option 3), @jmaillot, 2026-12-06** — recorded in [155-ROUTE.md](../../../phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md). The 155-03 proof/qualification steps are **not applicable** under the signed keep-open route; `audit-diagnosis --require-route` intentionally exits nonzero ROUTE_BLOCKED (the gate working as designed, output recorded verbatim in [155-02-SUMMARY.md](../../../phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-02-SUMMARY.md)). Zero proof credit taken.
- **Cause class: unresolved** (P7 — declared at close; indeterminate stays indeterminate, no mechanism was proved or disproved). Confidence: high that no leakage reproduced under the two sampled load shapes at anchor bytes; the historical red itself remains unclassified.
- **Reopening trigger (standing):** any traced same-signature red — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load, captured with pid + /proc starttime + socket inode + fd join + netns identity at then-current anchor-equivalent bytes — **or** independently verifiable Phase 149 raw logs (`provide-historical-trace`). Either reopens the chase without waiving [PROTOCOL.md](PROTOCOL.md).
- **Disposition: remains open, owned by owner adjudication.** A future session-cycle owns any fix attempt under [PROTOCOL.md](PROTOCOL.md); Phase 159 consumes this record as an unresolved, owner-adjudicated chase with zero manufactured evidence.
