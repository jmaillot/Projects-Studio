# Phase 157: Upload 413 Chase & Isolation Verdict — Research

**Researched:** 2026-12-06 · **Domain:** Node HTTP upload lifecycle and evidence-backed flake qualification · **Confidence:** HIGH for recovered failure stage; MEDIUM for causal hypothesis pending trace.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01: Capture overlay first.** Build a passive capture overlay around the exact named case BEFORE spending the diagnosis budget — records fetch timing/transport errors, response status/body bytes, `files/` dir state, and health-probe outcome, giving failing-stage identity only when a red actually occurs (mirrors the 155 capture.patch pattern). No mechanism pre-commitment; evidence first.
- **D-02: Budget = same shape as Phase 155.** Predeclared before first invocation: 2 cycles (cycle 1 isolated attempts; cycle 2 loaded replay at the case's natural load shape plus further isolated attempts as warranted), caps ~15 isolated/cycle / 30 total, stop at the earlier of mechanism proved / discriminator disproved / budget exhausted with no named mechanism. Everything predeclared in a ROUTE record before any run; no post-hoc budget adjustments.
- **D-03: UPL-01 verdict bar = full-budget negative.** `not reproduced in N isolated attempts` requires the FULL predeclared budget spent (all reserved attempts completed, no early stop) with per-attempt conditions, selector confirmation and outcomes recorded. Any partial budget (early stop, unspent reservations with a negative result) leaves the record open → owner-review. `reproduced in isolation` requires a stage-identified red on unchanged bytes with the capture overlay active. Never `unknown` at close.
- **D-04: Route rules = same as 155/156.** fix route requires a named mechanism with preserved fail-first evidence on comparable bytes; exception requires the D-03 bar (discriminator ran on the historical red + zero-leakage isolated evidence + immediate @jmaillot checkpoint); owner-review checkpoint to @jmaillot immediately when neither route is available — never batched to Phase 159. The same-SHA main/tag divergence at `55e62896` is provenance only, never isolation evidence and never proof.
- **D-05: New 157-specific driver.** A new `diagnostics/driver.mjs` inside the 157 phase dir following the 155 architecture (append-only JSONL ledgers, intent-before-invocation, raw-outcome-before-interpretation, private /tmp scratch, sealed audit verbs) with upload-specific verbs. The frozen 155 driver is never edited; the two chases' audit trails stay separate.
- **D-06: Proof shape = mirror 156.** On fix route: red→green contrast at a correction-only candidate, 20/20 fresh isolated no-retry proof batch, scoped requalification (upload seam suites + adjacent guard suites), ordinary `npm test` deferred to Phase 159. On exception/keep-open: zero proof credit, executable bytes unchanged, not-fixed recorded honestly (Phase 155/156 FLK-04/FLK-03 precedent).
- **D-07: Anchor invariant carried.** All runs at anchor-equivalent bytes (`git diff --exit-code 91f0fc8f…` attestation before/after, overlay hash recorded separately); identity discipline: per-attempt tree HEAD SHA + overlay hash in the ledger.

### the agent's Discretion
- Capture overlay implementation details, driver verb design, exact loaded-replay shape (full suite vs upload-adjacent subset) within the predeclared budget, evidence file naming within the phase dir, and suite selection for scoped requalification.

### Deferred Ideas (OUT OF SCOPE)
- (none — no scope creep proposed)
</user_constraints>

## Summary

**The original red log is still retrievable and resolves the historical stage.** Main first-attempt `build` failed at `test/upload.test.mjs:53:12`, partial-file cleanup (`ERR_ASSERTION`, actual one filename vs `[]`). The upload fetch, status 413 and both JSON assertions had already passed; health was never reached. This is a new primary-source observation, not a rewrite of frozen intake or proof from main/tag divergence. [VERIFIED: GitHub Actions 47573795758 job 145842410868 attempt 1; test/upload.test.mjs:36–61]

The strongest hypothesis is that `uploadBinary` can reject on request `end` independently of the fire-and-forget `fs.unlink(dest, () => {})` and write-stream teardown. The recovered assertion proves ordering at the client's directory read, not whether unlink was pending, failed, or lost to stream-open ordering. Capture that distinction before authorizing any fix. **No new test invocation, reproduction, calibration, or proof was run in research.** [VERIFIED: server.js:14725–14758; primary CI evidence below]

**Primary recommendation:** Preserve the recovered log before execution, attest a separate anchor tree (current main contains the Phase 156 correction in the same file), predeclare two cycles, capture an exact-case red and its cleanup timeline, then route FLK-06 and UPL-01 separately.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Why |
|---|---|---|---|
| Upload cap, response, request drain | API/backend | Node HTTP streams | `uploadBinary` and `handleUpload` enforce the contract on the server. [VERIFIED: server.js:14725–14770] |
| Partial-file lifetime | Filesystem | API/backend | File stream teardown and unlink must coordinate with the response boundary. [VERIFIED: server.js:14731–14756] |
| Exact failure stage / isolation | Test harness | API/backend instrumentation | Existing test owns assertions and timing order; observation must not replace the trigger. [VERIFIED: test/upload.test.mjs:26–62] |
| Evidence / disposition | Phase 157 driver and records | Owner / Phase 159 | Attempt identity before launch; separate diagnosis, verdict and qualification handoff. [VERIFIED: PROTOCOL.md:34–68; 157-CONTEXT.md:27–33, 43] |

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| FLK-06 | uploadTooLarge 413 same-SHA CI divergence is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 151) | Recovered primary red identifies cleanup; stage and lifecycle discriminator, comparable contrast, separate candidate proof. [VERIFIED: .planning/REQUIREMENTS.md:14] |
| UPL-01 | `isolated-result-unknown` reaches a definite verdict — reproduced & isolated with the isolation mechanism identified and addressed, or honestly non-reproducing with evidence — recorded separately from FLK-06 root cause | Full predeclared exact-case denominator, separate isolation record and independent route. [VERIFIED: .planning/REQUIREMENTS.md:22–24] |
</phase_requirements>

## Project Constraints (from AGENTS.md)

- One or more commits pushed to `main` requires one new annotated release tag on the pushed SHA before the session ends; choose next free version from `git tag --list 'v*' --sort=-v:refname | head -1`, patch for fixes/docs/CI or minor for features, never reuse or move an existing tag. Match `package.json` version to the tag; push it; confirm `docker-publish` with `gh run list --repo jmaillot/Projects-Studio --limit 1`. Report publication failures without deleting/retagging unless asked. Research needs no push; keep study/qualification commits local until the release lane. [VERIFIED: AGENTS.md:3–39]
- No DDL, dependency additions, pin moves, retries, assertion weakening, or dormant-seed scope creep. No project `CLAUDE.md` or project skills discovered in the checked locations; no researcher-specific skill configured. [VERIFIED: .planning/REQUIREMENTS.md:3–5, 36–40; .planning/STATE.md:22–24; filesystem and `query agent-skills` checks]
- List the exact canonical `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`, sibling `FLK-06.md` and `UPL-01.md` in plan `canonical_refs`; cite protocol in every fix task. Retain stable evidence paths and hand archive collision handling to Phase 159. [VERIFIED: PROTOCOL.md:59–68; 157-CONTEXT.md:13–22]

## Historical Evidence Recovered (read-only, zero attempt credit)

| Observation | Verified primary source | Data |
|---|---|---|
| Red | [Main run 47573795758 / build 145842410868](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795758/job/145842410868) | `attempt:1`, `event:push`, `headBranch:main`, `headSha:55e6289637e8cf9129666294767f69ce5e0696c5`; `npm test` exit 1. |
| Green | [Tag run 47573795731 / build 145842410680](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795731/job/145842410680) | `attempt:1`, `event:push`, `headBranch:v3.21.9`, same SHA; exact named case green, build green. Separate observation, zero isolation/proof credit. |
| Runtime/load | Both original build logs | `Image: ubuntu-26.04`, image version `20261129.15.1`, `node: v24.22.3`; red npm `11.19.1`; red command `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. Same image/runtime labels do not identify the causal schedule. |

Main failure excerpt, downloaded via `gh run view 47573795758 --repo jmaillot/Projects-Studio --job 145842410868 --log-failed`, lines 3580–3598; SHA-256 `dc1df0eccdfdd59cc32ec41bafa13874fab99c6b5df911086461bd2386f06079`. Full `--log` SHA-256 `37220741d339a1630b613fb2a07d269a61d05d0244964c3f38793652283bab63`; tag build full `--log` SHA-256 `1dc9672069f3879cd2b3e8dcdaa8a2aa8a0c484f6c619dbc9d646828d150127a` (retrieved 2026-12-06, CLI renderings, not a hash of upstream zip). Raw copies are private scratch, not durable; first execution task should preserve original hashes, a reviewed case excerpt and metadata durably before building/running experiments. Append a supplemental provenance note without changing the records' original “not recorded in cited archive” statements; historical bytes are not the anchor. [VERIFIED: `gh run view`, `sha256sum`; PROTOCOL.md:34–40; FLK-06.md:7–22]

```text
DATA_V9kQ52wX_START
test at test/upload.test.mjs:36:1
✖ uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive (504.698151ms)
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
at TestContext.<anonymous> (file:///home/runner/work/Projects-Studio/Projects-Studio/test/upload.test.mjs:53:12)
actual: [ '841c0f94-b580-4af1-86d3-3f5b440527be' ],
expected: [],
operator: 'deepStrictEqual',
DATA_V9kQ52wX_END
```

## Standard Stack

| Use | Existing stack | Evidence |
|---|---|---|
| Runner | Node 24, built-in `node:test`, explicit TAP; current shell Node `v24.21.0`, npm `11.19.0`, bundled Undici `7.29.1` | [VERIFIED: `.nvmrc:1` `24`; `package.json:19–29` `"node": ">=24"`; Node/npm probes] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html; https://nodejs.org/docs/latest-v24.x/api/globals.html] |
| Fixture | Real Node child, ephemeral loopback port, owned temp dir, local `projects.db`; raw Fetch in named test | [VERIFIED: test/helpers/server.mjs:16–19, 32–72, 119–136 (`'127.0.0.1'`, `'projects-test-'`, `'projects.db'`); test/upload.test.mjs:26–49] |
| Driver | Node stdlib and Git; copy discipline, not port checker code. No package installation, so no legitimacy audit needed. | [VERIFIED: 155 driver:655–683; 157-CONTEXT.md:31; .planning/REQUIREMENTS.md:5] |

## Architecture Patterns

```text
isolated or natural-load Node runner → exact real upload test → owned loopback child
    → same-origin/member guard → cap + stream to disk → drain input / teardown output / unlink
    → response headers → error body → immediate directory assertion → same-child health
    → private raw capture → append-only interpreted row → UPL-01 verdict + FLK-06 route
```

### 1. Freeze identities before running

- **Current main cannot attest anchor equivalence.** At research HEAD `9ea2871686756478d18d354899484afccd2b2bec`, `git diff --stat 91f0fc8f -- . ':!.planning'` shows `server.js` only (69 insertions/28 deletions in restore/outbox hunks). Phase 156 correction `67670df1` is independently qualified and must not be reverted or implicitly credited here. Use a private detached checkout or exported tracked tree with verified anchor identity, not an allowlist that ignores all of `server.js`, and not a reset of the live tree. Keep driver/ledgers outside the executed executable tree; exclude planning artifacts only. If using detached worktree for fixture execution, this is not a request to change project GSD `use_worktrees: false` orchestration. [VERIFIED: Git diff/HEAD probes; .planning/STATE.md:60–64; .planning/config.json:16–19; PROTOCOL.md:5–7]
- Record full HEAD, non-planning diff/staged status and runtime inputs before apply and after remove (or attest immutable clean source and exact materialized overlay separately); verify only allowlisted hunks are changed during capture. Check untracked executable/config inputs separately because tracked diff cannot attest those. Hash overlay content independently, not just its pathname. Never apply a messy reverse patch over shared files; abort on mismatch. Compare historical test/helper/workflow/pin bytes with anchor (`git diff --stat 55e62896 91f0fc8f -- test/upload.test.mjs test/helpers/server.mjs .nvmrc package.json .github/workflows/ci.yml` yielded only a package-version diff). Historical and current inspected `uploadBinary` have the same relevant overflow/`end` logic; validate the full anchor seam before drawing causal comparisons. [VERIFIED: Git probes; 157-CONTEXT.md:33; server.js:14725–14758]

### 2. Passive overlay, first failed stage wins

- Preserve ordered baseline assertions verbatim: `MAX_UPLOAD_MB: '1'`, `Buffer.alloc(2 * 1024 * 1024, 7)`, `uploadFetch(... { name: 'big.bin' })`, `assert.equal(res.status, 413)`, `const data = await res.json()`, `assert.equal(data.code, 'uploadTooLarge')`, `assert.equal(data.error, 'Upload too large')`, `assert.deepEqual(fs.readdirSync(filesDir), [])`, `fetch(... /api/health)` and `assert.ok(alive.ok)`. Keep boot/login and final stop. Store timestamp/stage before and after each boundary, with original exception and nested transport cause, status, body evidence, one unchanged-time directory snapshot (the assertion's actual operand), health status/error if reached, and cleanup/stop outcome separately. Boot/login/driver failure is setup/infrastructure, not a target red. If cleanup assertion fails, health is `not reached`, not reported as failed or green. Do not add a health request on the failing path and treat it as the original witness. [VERIFIED: test/upload.test.mjs:26–62]
- Avoid observer-induced passes: don't await a clone, await logging, re-read the directory, sleep or poll before the original read. Prefer capture at an existing response serialization boundary for exact body bytes (with separate client JSON result/error); distinguish bytes queued by server from bytes actually consumed. If client bytes require a response clone, don't await it on the main path, label perturbation and calibrate, and never equate absent capture to empty body. Buffer small events in memory where possible; attest the same one boot, original owned-readiness and base URL for the health probe. Existing helper returns `base`, `port`, `dataDir`, `output`, `stop`, not PID; use a phase-scoped server identity marker or passive observation, no committed helper edit. [VERIFIED: test/upload.test.mjs:36–62; test/helpers/server.mjs:76–137] [CITED: https://nodejs.org/docs/latest-v24.x/api/globals.html; https://nodejs.org/docs/latest-v24.x/api/http.html]
- Capture general stages from day one, add low-overhead lifecycle witness for historical cleanup: overflow at `size > cap`, writer open/destroy/close/error, existing unlink invocation and callback outcome, request `end`, response send, and original directory read. Join writer/attempt/PID with private correlation or anonymized filename tokens. Observe existing callbacks without waiting on them; don't add read-flow listeners that change request consumption or changes that alter error semantics. A matching leftover directory entry with response before unlink completion/error can support a mechanism; a generic induced failure, cleanup error on a different path, or ordering with no red is not red proof. Distinguish `unlink pending at read`, `unlink failed`, and `unlink callback before read but file present` (needs writer/filename join). Treat a timestamp tie, missing callback or process exit as incomplete coverage, not zero leakage. [VERIFIED: server.js:14725–14770; test/upload.test.mjs:45–60; PROTOCOL.md:10–17, 38–46] [CITED: https://nodejs.org/docs/latest-v24.x/api/stream.html]

### 3. Predeclare → capture → diagnose → route → qualify

1. **Wave 1:** `157-HISTORICAL.md` and `157-ROUTE.md` before the first invocation; freeze exact commands, runtime/shape, 15+15 isolated reservations, loaded slot, stop criteria, and measured coverage/discriminator criteria. Build 157-only `diagnostics/driver.mjs` and hashed capture patch. Validate parser/driver first on synthetic TAP/events (no real test launch, no credit). If a real end-to-end tracer is used before diagnosis, explicitly reserve it and put it under the same intent/outcome discipline before launch; do not ignore a natural red or conflate calibration with proof. A first exact case with overlay can also be the first reserved diagnosis slot once all gates are ready. [VERIFIED: 157-CONTEXT.md:27–33; PROTOCOL.md:34–46]
2. **Wave 2:** Cycle 1 exact-name isolated ×15 unless a locked earlier stop. If warranted, cycle 2 one predeclared genuine loaded replay then exact-name isolated ×15. Prefer full test glob, concurrency 2 / unchanged timeout as historical, no name filter under load; this is a *diagnostic replay*, not the Phase 159 gate. If execution chooses a subset instead, freeze companion file(s) and require observed overlap during the relevant interval, not just `--test-concurrency=2`; file-level concurrency is not within-file concurrency. Separate named-case evidence from unrelated suite status. Record exact versions, companion/load, fixture/DB and environmental differences (CI vs local). Do not mutate request shape, add sleeps, alter timeouts or introduce synthetic pool/CPU load as equivalent evidence. As a capacity reference, the recovered historical command took `507112.946441ms`; allow process/orchestrator time for a real loaded replay. [VERIFIED: red job log lines 3576–3601; package.json:19–25; 157-CONTEXT.md:27–33] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html]
3. **Wave 2 route:** append paired results to the two Phase 154 records, never amend the initial rows. FLK-06 fix requires a named mechanism and preserved comparable failure; the recovered red establishes the assertion, not server ordering. Exception requires the locked discriminator-on-historical-red and full-budget negative bars plus immediate owner checkpoint. State explicitly what the original historical event can and cannot validate (no server timing in the excerpt): offline stage classification is not retroactive lifecycle capture. If neither route qualifies, stop and ask `@jmaillot` immediately for disposition/reopening trigger. Declare exactly one of `test-bug`, `product-bug`, `environment-class`, `unresolved` with confidence/basis. Successful isolation may inform FLK-06 without closing it; loaded red or historical fail does not close UPL-01. Stage-identified isolated red allows `reproduced in isolation`; identify and address the isolation mechanism for requirement closure, or preserve the measured observation and keep the requirement open pending identification/disposition. Full budget of actual selector-confirmed isolated greens → `not reproduced in N isolated attempts`; any unrun/refused/incomplete reservation or early negative stop → no negative verdict, immediate owner-review. No terminal `unknown` verdict; blocked/keep-open is not a completed isolation verdict. [VERIFIED: 157-CONTEXT.md:28–46; PROTOCOL.md:42–57; UPL-01.md:15–21, 31–44; .planning/REQUIREMENTS.md:24]
4. **Wave 3 (fix only):** Freeze exact red recipe on anchor; construct a separate **correction-only** candidate on anchor rather than qualifying the combined Phase 156 tree under an anchor label. Compare with same selector/assertions/fixture/load/stage and equivalent observation, record intentional differences. If cleanup ordering is proven, patch that server boundary: retain streaming cap, stop writes at overflow, preserve request drain, require confirmed partial-file disposal before reporting a successful refusal; define cleanup-error semantics and guard against stream-open/close ordering rather than merely awaiting a callback that discards errors. Do not change behavior based on the hypothesis alone. After the matching contrast, run 20 fresh **clean, uninstrumented** candidate processes with exact selector and no retries. One red fails the batch. Then run scoped requalification on same candidate; record reviewed assertion-preservation diff, fix SHA/tree identity and Phase 159 exact-SHA integration handoff. If a full-suite diagnostic was needed, matched loaded contrast remains distinct from both isolated proof and Phase 159's ordinary gate. Exception/keep-open leaves product/helper bytes unchanged and zero proof credit. [VERIFIED: PROTOCOL.md:10–32, 59–68; 157-CONTEXT.md:30–33, 42; server.js:14725–14770; .planning/STATE.md:58–67]

### Ledger contract

Use append-only `intent → raw outcome → interpretation` (refusals also retained), unique IDs and no overwrite/resume replacement. Log kind/count eligibility, cycle/slot, time, exact argv, allowlisted environment and fixture fingerprints, tree SHA, overlay hash, decision/discriminator, selector and TAP summary, exit/signal, raw hashes and durable sanitized excerpts. Private raw dir with owner-only permissions; record in evidence what remains durable after `/tmp` disappears. Keep calibration/refusal, diagnosis, contrast, proof and gate counters distinct. Seal read-only audit verbs that validate identities, ordering, slot coverage/no duplicates and terminal route invariants, without launching tests. [VERIFIED: Phase 155 driver:655–683 (`'phase155-raw-attempt-'`, `-intent`, `-outcome-raw`, `-outcome`); PROTOCOL.md:34–46; 157-CONTEXT.md:31]

## Don't Hand-Roll

| Problem | Use instead of changing the seam |
|---|---|
| Select one case | Existing `node:test` name filter and TAP; validate the exact result and trace, not exit alone. [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html] |
| Start/authorize/stop fixture | Existing `startServer`, `login`, raw `uploadFetch`; JSON helper adds `connection: 'close'`, which raw upload does not, so substituting it changes transport. [VERIFIED: test/helpers/server.mjs:119–155, 182–185; test/upload.test.mjs:26–37] |
| Header/body/cleanup telemetry | Observe existing boundaries; don't replace Fetch with a custom HTTP transport, switch to multipart, inject unrelated errors, move 413 ahead of drain, or weaken the immediate filesystem assertion. [VERIFIED: test/upload.test.mjs:26–62; server.js:14725–14758; PROTOCOL.md:10–32] |

## Code Examples

Example exact-case invocation **for the sealed driver after route predeclaration**, not an instruction to run during planning. In a loaded replay remove the name pattern and retain historical per-file workload, concurrency and timeout. Match only this unskipped titled test; infer neither execution nor pass from test-file wrapper lines or exit alone. [VERIFIED: test/upload.test.mjs:36 exact title; package.json:20 exact runner options] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html]

```sh
node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap \
  --test-name-pattern='^uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive$' \
  test/upload.test.mjs
```

```sh
# Clean diagnosis baseline, before overlay application and after removal.
git diff --exit-code 91f0fc8f17d33a61ff33d4a0232fbc09da882537 -- . ':!.planning'
```

Anchor SHA source: [VERIFIED: PROTOCOL.md:5–7 (`91f0fc8f17d33a61ff33d4a0232fbc09da882537`); 155-ROUTE.md:27–34]. Candidate contrast instead requires exact candidate SHA plus correction-only delta, not a clean diff to the unfixed anchor.

## Common Pitfalls

- **Stage is not cause.** The original error excludes a transport rejection or wrong status/body for that invocation; it does not prove which I/O operation lost the race or why the tag happened to pass. Conversely, an unrelated health or boot failure is not the recovered signature. [VERIFIED: primary red, 3580–3598; test/upload.test.mjs:36–62; server.js:14738–14756]
- **A later snapshot isn't the original assertion.** Teardown removes the whole temp directory, so post-stop absence proves nothing about unlink before response; never insert telemetry awaits before the directory assertion. [VERIFIED: test/upload.test.mjs:45–61; test/helpers/server.mjs:125–136]
- **Shared primitive, separate caps and guards.** `uploadBinary(req, dest, cap = MAX_UPLOAD)` serves attachments, logos, and `uploadBinary(req, tmpPath, MAX_BACKUP_UPLOAD)` serves restore import. Preserve `sameOrigin`, role gates and backup cap, and requalify those callers if shared code changes. [VERIFIED: server.js:362–367, 11815–11854, 14729–14770, 14825–14838]
- **Do not recycle numbers.** Phase 153 gate at `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, `3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0`, is an imported comparison only; do not re-claim it from a traced or scoped run. [VERIFIED: PROTOCOL.md:5–7, 64]

## Open Questions and Assumptions Log

| Question or hypothesis | Status | Resolution |
|---|---|---|
| Does refusal precede successful disposal, and is that due to in-flight unlink, failed unlink, or writer teardown? | [ASSUMED] Lifecycle hypothesis, not a concluded root cause. | Stage-identified red plus joined overflow/drain/writer/unlink/response/read chronology; explicitly record evidence rejecting alternatives. |
| Can main-red case reproduce in unchanged-byte isolation, or only with natural suite load? | Untested here. | Independent UPL-01 audit of all reserved attempts or a captured isolated red. |
| Does stricter historical runtime fidelity matter? | Local 24.21.0 vs historical 24.22.3 is observed; causality unproven. | Prefer already available matching runtime if provisioned without pin changes; otherwise freeze local conditions and report fidelity as limited. No extra cycle or CI rerun without owner. |

## Environment Availability

| Dependency | Available | Execution note |
|---|---|---|
| Linux/Git | Linux, Git `2.53.0`, `nproc` = `6` | Private scratch and anchor-tree preflight; record host/load conditions rather than asserting GitHub runner equivalence. |
| Node/npm | `v24.21.0`, `11.19.0`; current `node_modules` exists | Verify target-tree artifact/dependency consistency before predeclaration; no pin moves. |
| GitHub CLI | `2.104.0`; both `gh run view` queries and original build downloads worked | Read-only records; no CI re-run. |
| Docker | Client and daemon `29.9.3` | Not required for named SQLite fixture; no production or developer DB usage. |

[VERIFIED: local tool/version probes, successful GitHub CLI retrieval; test/helpers/server.mjs:48–72]

## Validation Architecture

| Check | Automated / manual | Acceptance |
|---|---|---|
| Capture/ledger acceptance (Wave 1) | Synthetic TAP/event controls, read-only audit and exact-case tracer under predeclared accounting | Refuse no-match, skips, missing raw rows, wrong SHA/hash, duplicate/resumed slots; trace authentic assertion order, unchanged baseline contract and removal of overlay after test. |
| FLK-06 (Wave 2–3) | Historical raw audit, sealed diagnosis/contrast and proof; human route checkpoint if blocked/exception | Joined named mechanism and equivalent red→green; 20/20 clean isolated no-retry invocations after fix, or not-fixed with zero credit. |
| UPL-01 (Wave 2) | Sealed diagnosis audit then independent record | Stage-identified unchanged-byte isolated red with mechanism identified/addressed for terminal closure, or all reserved isolated attempts complete with exact case, zero matching reds and conditions logged; partial-negative stays open. |
| Scoped qualification (fix only) | `node --test --test-concurrency=2 --test-timeout=120000` + upload, logo, backup-route, error-code test files | `test/upload.test.mjs` whole file includes upload role guards; add `test/workspace-logo.test.mjs`, `test/backup-routes.test.mjs`, `test/error-codes.test.mjs`. Capture totals/exits and expected skip identities if any. |
| Phase 159 | Plain ordinary `npm test` | Not Phase 157 credit; independent run on integrated candidate. |

Wave 0 gap: build the 157 driver, audited passive capture, historical evidence retention, and parser/refusal controls. No new permanent harness/framework required. Do not run real tests opportunistically on each planning commit; this would bypass P6 predeclaration. [VERIFIED: .planning/config.json:16–20; 157-CONTEXT.md:27–33; PROTOCOL.md:19–46, 59–68; test/upload.test.mjs:419–464; test/backup-routes.test.mjs:606–676; server.js:14825–14838]

## Security Domain

| Applicable ASVS concern | Boundary control to preserve |
|---|---|
| Authentication, session, access control | Existing fixture login and scoped cookie; keep `sameOrigin` and member/admin/operator gating before upload work. Never log the session-cookie header or process environment. [VERIFIED: test/upload.test.mjs:26–45, 419–464; server.js:11815–11842, 14761–14769, 14825–14834] |
| Input validation and resource handling | Keep real streaming cap and drain; don't turn diagnosis into arbitrary target testing. Local artifact-only evidence; bound capture and retain only safe metadata/body excerpts. [VERIFIED: server.js:362–367, 14725–14758; test/helpers/server.mjs:16–18, 48–72] |
| Cryptography | No change; use existing evidence hashing as identity/retention, not an auth feature. [VERIFIED: 157-CONTEXT.md:27–33; .planning/REQUIREMENTS.md:36–40] |

Threats to plan against: log/ledger spoofing (case/attempt/process joins and exact parser), disclosure (owner-only scratch, sanitized durable evidence, never execute raw logs), accidental persistent partial files (verify actual cleanup before decline), and regression of adjacent role/cap boundaries (scoped suites). These are defensive controls, not a change to authentication design.

## Sources and Metadata

- Primary: recovered GitHub Actions originals above; exact case and server/helper source; canonical Phase 154 `PROTOCOL.md`, `FLK-06.md`, `UPL-01.md`; Phase 151 provenance and Phase 155/156 precedents. HIGH for original observed stage and current source structure; no experimental root-cause or isolation result yet.
- Runtime documentation: Context7 `/websites/nodejs_latest-v24_x_api`, [Node v24 test runner](https://nodejs.org/docs/latest-v24.x/api/test.html), [globals](https://nodejs.org/docs/latest-v24.x/api/globals.html), [HTTP](https://nodejs.org/docs/latest-v24.x/api/http.html) and [streams](https://nodejs.org/docs/latest-v24.x/api/stream.html). Seam confidence MEDIUM; current v24 docs used, no exact-patch API parity assumed.
- Valid until 2027-01-05 for source/stack guidance; re-attest checkout and runtime when execution starts and durably retain original CI excerpts before log expiry.
