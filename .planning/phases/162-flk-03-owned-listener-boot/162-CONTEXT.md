# Phase 162: FLK-03 Owned Listener & Boot - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 162 fixes the groups-config-api EADDRINUSE :35055 flake root-cause: the test child spawned by `test/helpers/server.mjs` `startServer` owns its listener lifecycle end to end, and the same-signature failure identity is honored. It delivers: (1) matched fail-first evidence per the sealed FLK-03 lane contract (fresh bounded hunt; the traced Phase 149 raw logs would be admissible as historical evidence but none exist — identity incomplete, no raw logs, no SHA recorded); (2) the listener-ownership correction in the boot helper seam (`server.js` boot/bind path + `test/helpers/server.mjs`), with the T-147-01 explicit-port occupied-refusal seam preserved; (3) proof credited only on the same-signature failure identity with 20/20 first-attempt no-retry proof slots; (4) reattestation of loaded witnesses that use the changed boot helper via the full ordinary-suite gate. Scope fence: `server.js` (boot/bind path), `test/helpers/server.mjs`, and the test files driving the groups-config-api/group-mappings-api boot — per the 160-CONTRACTS.md FLK-03 allowlist. New product features, other flakes (FLK-04/06), and CI-lane work are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Fail-first evidence path
- **D-01:** Bounded fresh hunt FIRST, owner decision at its outcome (161 pattern): a sealed hunt matrix runs before any correction; if it produces a qualifying red, that red is the fail-first evidence. If it ends green-negative, execution STOPS at a checkpoint and the owner decides Branch A (proceed diagnosis-driven, honest recording like 161) vs Branch B (close as bounded-negative) — never auto-proceed. The Phase 155 record (722 boots, 0 leakage) is prior sampling, not a bar waiver. — **Reversibility:** reversible — hunt evidence is additive; the Branch decision is a checkpoint, not a code change.
- **D-02:** Local-only campaign: all hunt and proof attempts run on this machine. The FLK-03 contract's CI-confirmed availability row is noted but NOT exercised in this phase; if CI becomes necessary later it requires an explicit owner authorization (deviation row if waived). Historical note: the 149 red itself was a local full-suite run.
- **D-03:** Hunt budget and stop bars follow the sealed 155-route discipline: predeclared matrix (loaded full-suite replay + loaded subset groups-config+group-mappings conc 2 + isolated named-case attempts), stop at budget exhaustion or named mechanism, never extended mid-plan. All green negatives recorded honestly with controls; the occupied-port decoy refusal shape (T-147-01) is barred as a substitute diagnosis per 160-CONTRACTS.md.

### Listener ownership design
- **D-04:** Child binds :0 — true ownership inversion: `startServer` spawns the child with no PORT for the default path; the child binds 127.0.0.1:0, the OS assigns the endpoint, and the child reports the bound port (+ pid) in its listen output; the harness parses the child's own line to learn the endpoint. The parent's freePort probe disappears from the default path — the assign→bind collision window closes by construction. The child holds the OS-assigned endpoint from bind to teardown. — **Reversibility:** costly — this is the phase's core correction; the sealed contract's path allowlist covers the seam.
- **D-05:** Explicit-port seam preserved unchanged (T-147-01): `startServer({ port })` still passes PORT explicitly; the child binds what it is given and refuses an occupied port with EADDRINUSE as designed (SC2 requires both overlapping boots and the occupied explicit-port refusal to behave correctly). The readiness gate keeps its owned shape: THIS child's listen line + /api/config answer on the same endpoint + live child.
- **D-06:** Proven readiness + owned teardown: the listen output must carry the actually-bound port (parsed, not assumed) and the harness's stop() path keeps its bounded SIGTERM→SIGKILL discipline. Boot-log flush timing (the async listen-log caveat at groups-config-api.test.mjs:183) must be re-verified against the new parse — the harness may need to wait for the port line specifically.
- **D-07:** The fix is credited ONLY against the same-signature failure identity (sealed D-12 qualification: signature string, pid + /proc starttime + socket inode + fd join + netns identity fields, coordinates). No claim of "fixed" beyond that identity; if the hunt was green-negative, the honest status mirrors 161's regime (fix credited against the diagnosis note only, cause class recorded as measured-or-undetermined).

### SC4 witness scope
- **D-08:** Full ordinary-suite gate = the reattestation: one full `npm test` run at the fix SHA (frozen-quadruple shape, skip-multiset digest) IS the loaded-witness reattestation — every one of the 105 suites that imports `startServer` runs through the changed helper by construction. No per-suite attestation rows. The gate counts as the SC4 evidence basis, recorded in the evidence manifest.

### Proof-slot shape
- **D-09:** Two 20/20 first-attempt no-retry batches, 40 separately launched RUNS=1 invocations total, counted by invocations never JSONL rows: (a) loaded subset — `test/groups-config-api.test.mjs` + `test/group-mappings-api.test.mjs` at concurrency 2 (the exact contention shape of the historical red's neighborhood, worker overlap verified per 155's cycle-2 method); (b) named-case isolation ×20 (the dead-mapping survival case at groups-config-api.test.mjs:195, the historical red's case). Zero retries: a red first attempt fails its batch — preserve and stop.

### Protocol & evidence
- **D-10:** Phase 154 protocol (P1–P9) and the 160-CONTRACTS.md FLK-03 section adopted by reference, exactly as in 161. Evidence manifest append-only, identity-complete rows, hash-linked artifacts, joint owner receipt (D-22 pattern) before closure.

</decisions>

<code_context>
## Codebase Reusions

- `test/helpers/server.mjs` — the boot helper being corrected: `freePort()` probe (lines 37-46), `startServer()` (lines 48+), owned readiness gate (T-147-01, listen-log line + /api/config + live child), bounded stop() (SIGTERM→SIGKILL). 105 suites import it.
- `server.js:15536` — the child's `server.listen(PORT, HOST)` call and its listen log line (`Projects Studio listening on http://${HOST}:${PORT}`) — the line the harness parses; under child-binds-:0 the log must carry the OS-assigned port.
- `test/groups-config-api.test.mjs:195` — the historical red's case (dead-mapping survival); named-case proof target.
- `test/group-mappings-api.test.mjs:417-452` — the T-147-01 occupied-port decoy refusal test; must keep passing unchanged.
- `server.js` bind error path (~:15481 area, child bind refusal → exit 1) — explicit-port seam behavior.
- Sealed contracts: `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` (FLK-03 section — signature, identity fields, budget, barred control shape).
- Historical: `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md` (predeclared matrix + attempt ledger + 722-boot negative), `.planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md` (the routed red — no raw logs, no SHA).
- 161 pattern artifacts: `.planning/phases/161-wal-02-commit-fresh-reader-contract/` (hunt/contrast/proof/attestation manifest structure, DIAGNOSIS honesty regime, D-22 receipt).

</code_context>

<canonical_refs>
## Canonical References

MUST be read by researcher/planner:

- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` — sealed FLK-03 lane contract (signature, identity fields, controls, stop bars, budget, barred control shape, reopening trigger verbatim)
- `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md` — prior chase: predeclared matrix, attempt ledger, worker-overlap proof, keep-open adjudication
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — P1–P9 protocol adopted by reference
- `.planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md` — the original routed red (identity incomplete; no raw logs exist)
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — FLK-03 keep-open row + verbatim reopening trigger
- `.planning/REQUIREMENTS.md` — FLAKE-01 requirement text
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-DIAGNOSIS.md` — honesty-regime precedent (green-negative recording, Branch A/B)
- `test/helpers/server.mjs` + `server.js` (boot/bind path) — the correction seam

</canonical_refs>

<specifics>
## Specifics

- Signature to qualify: `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load.
- The historical red's port (35055) was OS-assigned via the probe→close→bind path — the exact window D-04 closes.
- Readiness-gate invariant to preserve: "owned, not any-200-on-the-port" (T-147-01 comment block in server.mjs).
- Suite baseline reference: 3389/3356/0/33 at HEAD a1f3f511-era bytes (161's gate); freeze the current reference at plan time.

</specifics>

<deferred>
## Deferred Ideas

- CI-loaded hunt/proof surface for FLK-03 (contract availability row CONFIRMED, unused this phase) — future owner-authorized addition if local bounded-negatives leave the flake's CI behavior untested.
- Harness-level port-allocation pooling across suites (beyond this phase's ownership fix).

</deferred>
