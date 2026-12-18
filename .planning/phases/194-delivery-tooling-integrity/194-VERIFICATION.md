---
phase: 194-delivery-tooling-integrity
verified: 2026-12-18T21:18:25Z
status: gaps_found
score: 9/12 must-haves verified
covered_files:
  - .planning/phases/194-delivery-tooling-integrity/194-01-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-01-SUMMARY.md
  - .planning/phases/194-delivery-tooling-integrity/194-02-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-02-SUMMARY.md
  - scripts/qualify/gate.mjs
  - server.js
  - test/nv4-gate-tree-binding.test.mjs
  - test/nv7-webhook-overlap.test.mjs
covered_digest: "v2:sha256:3b186d9415a88fe6c452964577be72684ec3d98167c108c17bb6d76740a40cdf"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 6
prohibitions:
  - plan: 194-01
    statement: "MUST NOT record a green row under the sealed/SHA identity for a tree it did not verify, or weaken/remove the existing preflight, archive-write, or write-root guards to accommodate the binding check."
    status: unresolved
    flagged: true
    judge_verdict: "non-compliant (CR-01: seal binding fails open when sealPath is absent, so a green row can be recorded under an explicit --candidate with no seal identity checked; preflight/CR-03 guard preservation itself is intact)"
    evidence: "scripts/qualify/gate.mjs:644 skips the entire seal half when sealPath does not exist; helper probe on repo HEAD with a mistyped seal path returned {\"ok\":true,\"problems\":[]}; preflight and CR-03 archive guard blocks unchanged and green. unverified-prohibition — human review recommended."
  - plan: 194-01
    statement: "MUST NOT rewrite, delete, or relocate the archived `167-SEAL.json` record or add new dependencies; the seal is read-only evidence and package installs are byte-pinned."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "git diff b5f8da5..HEAD touches no 167-SEAL*.json and no package.json/package-lock.json; gate.mjs reads the seal with fs.readFileSync only; --seal is a VALUE_FLAGS read target. unverified-prohibition — human review recommended."
  - plan: 194-01
    statement: "MUST NOT extend the fix into sibling asserted-string sites (`lane-runner.mjs`, `proof-gate.mjs`, `pg-contrast.mjs`) or fix unrelated pre-existing failures in this plan."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Phase diff limited to scripts/qualify/gate.mjs, server.js, test/nv4-gate-tree-binding.test.mjs, test/nv7-webhook-overlap.test.mjs and planning docs; sibling sites and CHANGELOG/release-identity zero diff. unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT introduce a production-reachable delay or retry knob outside the token-gated test-only fetch stub, and MUST NOT weaken the existing `/api/internal/webhook-pass` guard (`WEBHOOK_TEST_TOKEN` + `passTokenOk`)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "delayMs lives only in webhookTestFetch (server.js:4557-4576), finite/non-negative and clamped to 10 000 ms; route guard at :8195 unchanged; source pin passes. unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT make serialization block a request or post-commit response path — the post-commit kick and 30 s tick remain fire-and-forget with their existing `.catch` handlers."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "server.js:14663 and :17625 remain `runWebhookDeliveryPass().catch(...)` fire-and-forget; only the awaited test-only internal route (:8217) awaits the pass. unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT loosen or bypass the guarded attempt claim (`update webhook_deliveries set attempt = attempt + 1 ... where id = ? and attempt = ?`) or add a schema/lease column in this plan — serialization only, no DDL change."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "deliverWebhook guarded claim (server.js:4250-4255) unchanged; webhook_deliveries DDL unchanged and no claimed_until column added; no db-adapter.mjs diff. unverified-prohibition — human review recommended."
gaps:
  - truth: "NV4 binding: `treeIdentityProblems` binds the executed working tree to the sealed candidate identity (candidateSha / treeSha / pinned files) and returns `{ ok: false }` with concrete problems for working-tree, staged, committed, or untracked drift, a fabricated SHA, a seal mismatch, or an unreadable seal."
    status: failed
    reason: "Fail-open seal binding (CR-01): the entire seal half is nested in `if (fs.existsSync(sealPath))` at scripts/qualify/gate.mjs:644, so an absent/mistyped `--seal` path — or removal of the archived seal, which lives under the `.planning`-exempt tree — silently skips candidateSha/treeSha/files binding and returns `{ ok: true, problems: [] }`. Probe on the real repo HEAD with a mistyped seal path returned `{\"ok\":true,\"problems\":[]}`; a clean temp repo with an absent seal and an arbitrary explicit 40-hex `--candidate` also returned ok:true, so the gate would run and record a green row with no seal identity checked. Also WR-03: `seal.files` is iterated over the seal's own keys only, so `files: {}` and a seal omitting a pinned input both returned ok:true (the `.planning` pinned input `upload-preload.mjs` is not covered by the git guards). Also WR-02: a seal file containing `null` throws `TypeError` instead of returning `{ ok: false }`; WR-01: a failing `git status` throws out of the helper (no catch in `main()`). The listed happy/refusal cases pass the 7 NV4 tests, but the fail-closed binding premise of the truth is not met."
    artifacts:
      - path: "scripts/qualify/gate.mjs"
        issue: "Fail-open seal branch at :644; unvalidated parsed seal shape at :647-657; seal-key-only files loop at :660-664; unwrapped `git status` at :671; no `.catch` on the direct `main()` invocation."
      - path: "test/nv4-gate-tree-binding.test.mjs"
        issue: "The 'NV4 fabricated SHA and unreadable seal refuse' cell (:170-176) asserts `ok === true` for a nonexistent seal path, encoding the fail-open fallback."
    missing:
      - "Make the seal binding fail closed when `sealPath` is absent (or require a readable seal whenever an explicit `--candidate` is accepted) and update the missing-seal test cell to assert `{ ok: false }` with a concrete problem."
      - "Validate the parsed seal record is a non-null, non-array JSON object before reading fields; return `{ ok: false, problems: [...] }` on malformed shapes (WR-02)."
      - "Drive the `seal.files` check from `PINNED_INPUTS`, flagging omitted and mismatched pinned inputs (WR-03)."
      - "Wrap the final `git status` call and convert failures into refusal problems; add a `.catch` on the direct invocation so unexpected errors exit 1 with a structured message (WR-01)."
      - "Re-run `node --test test/nv4-gate-tree-binding.test.mjs test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs`; existing exit-code pins stay green."
  - truth: "NV7 goal-level: no production-reachable trigger can re-claim or double-send an in-flight webhook delivery — the serialized chain covers every direct `deliverWebhook` caller."
    status: failed
    reason: "WR-04: the hook test-send route `POST /api/workspaces/:ws/projects/:project/webhooks/:id/test` awaits `deliverWebhook(delivery, atMs, fetchFn, lookup)` directly at server.js:10624, outside `webhookDeliveryChain`. While that delivery is in flight (status still `pending`, attempt 1), a concurrent pass (internal route :8217, post-commit kick :14663, 30 s tick :17625) selects the same row, re-claims it (attempt 1→2) and sends a duplicate POST; the route's guarded outcome write then updates 0 rows. The write is guarded so it is not clobbered, but the first caller's result is silently lost and the same double-send defect NV7 targets remains for this production trigger. The delayed-stub pass-A/pass-B tests do not exercise this trigger; WR-05 (empty-input cell runs a real-clock/real-DNS pass `trigger({})` and purges seeded rows mid-suite) and WR-06 (overlap/FIFO cells rely on fixed 200 ms sleeps, an ordering race under load) also remain open in the new suite."
    artifacts:
      - path: "server.js"
        issue: "server.js:10624 calls `deliverWebhook` directly instead of queueing on `webhookDeliveryChain`."
      - path: "test/nv7-webhook-overlap.test.mjs"
        issue: "No overlap cell/source pin covers the test-send route trigger; fixed 200 ms sleeps establish 'pass A in flight' (WR-06); `trigger({})` real-clock/real-DNS empty-pass cell (WR-05)."
    missing:
      - "Serialize the test-send delivery through the same chain helper (e.g. extract `serializeWebhookWork(fn)` used by both `runWebhookDeliveryPass` and the test route) so no direct `deliverWebhook` call site bypasses the chain."
      - "Add a delayed-stub overlap cell (or source pin) proving the test-send route and a concurrent pass cannot both send the same delivery."
      - "Fix WR-05: move the empty-input `trigger({})` / `trigger({ now: NOW })` assertions before any seeded rows exist (or inject now/fetch/lookup) to keep zero network/real timers and avoid the mid-suite purge; fix WR-06: replace fixed 200 ms sleeps with a bounded poll on the claimed attempt state."
      - "Info cleanups: remove the duplicated doc comment at server.js:4319-4324 (IN-01); use `git reset --hard` in the NV4 drift-boundaries test setup (IN-02)."
---

# Phase 194: Delivery & Tooling Integrity Verification Report

**Phase Goal:** The qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (`treeSha` / files-map binding), and concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard).
**Verified:** 2026-12-18T21:18:25Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | NV4 binding: `treeIdentityProblems` binds the executed tree to the sealed candidate identity and returns `{ ok: false }` with concrete problems for working-tree, staged, committed, or untracked drift, a fabricated SHA, a seal mismatch, or an unreadable seal | ✗ FAILED | Listed cases pass the 7 NV4 tests (`node --test test/nv4-gate-tree-binding.test.mjs` → 7/7), but CR-01 fail-open at `scripts/qualify/gate.mjs:644`: absent/mistyped `--seal` skips the entire seal half and returns `{ ok: true, problems: [] }` (probed on real repo HEAD with a mistyped seal path and on a clean temp repo with an explicit arbitrary `--candidate`). WR-03: `files: {}` and a seal omitting `server.js` both returned ok:true (seal-key-only loop at :660-664); WR-02: `null` seal JSON throws TypeError; WR-01: `git status` failure throws out of the helper. See gaps YAML. |
| 2 | NV4 wiring: `main()` invokes the identity binding after the CR-03 archive guard and before `runGateCommands`; refusal prints `gate: IDENTITY REFUSED — ...` to stderr and returns 1, so no child starts and no row is appended | ✓ VERIFIED | `scripts/qualify/gate.mjs:740-760` (archive guard 740-746, identity call 754, refusal 756-759) before `runGateCommands` at :773; structural pins pass; live spot-check `main(['gate','--run','--allowance',...,'--candidate','f'.repeat(40)])` printed `gate: IDENTITY REFUSED — ...` and returned `MAIN_EXIT_CODE=1` with no child/row (WR-01 error path noted in gap #1). |
| 3 | NV4 candidate/seal semantics: `--candidate` differing from a parsable seal's `candidateSha` is refused; planning-only (`.planning/`) edits never count as drift; existing exit-2 usage/validation and CR-03 refusal tests remain green | ✓ VERIFIED | Tests `NV4 seal binding...`, `NV4 planning-only exemption...`, `NV4 drift boundaries...` pass; existing `test/qualify-gate-tools.test.mjs` + `test/qualify-tooling.test.mjs` + webhook/token/pass-token suites 137/137 pass; exit-code pins unchanged. |
| 4 | NV4 seal seam: `--seal <file>` selects the read-only seal record (default archived `evidence/167-SEAL.json`) for both candidate resolution and `treeIdentityProblems`; a fresh one-shot seal written outside `.planning/milestones/` by `seal-candidate.mjs --out <dir>` binds a new candidate without touching the archived seal | ✓ VERIFIED | `--seal` in `VALUE_FLAGS` (:227); `sealPath` resolved at :725; `candidateFromSeal(sealPath)` :726-730; `treeIdentityProblems({ root, sealPath, candidateSha })` :754; header/usage document the fresh-seal handoff (:9-24, :69-80); archived `167-SEAL.json` untouched in diff (has all 8 `PINNED_INPUTS` keys); seal field shapes consumed by gate match `seal-candidate.mjs` output; `test/qualify-tooling.test.mjs` seal-candidate + drift tests pass. Note: an absent seal path silently degrades (CR-01 in gap #1). |
| 5 | NV7 serialization: `runWebhookDeliveryPass` chains every pass through a module-level `webhookDeliveryChain`; with a delayed fetch stub holding pass A in flight, pass B cannot re-claim or double-send the same delivery, and pass A's outcome writes once with `attempt = 1` | ✓ VERIFIED | `server.js:4334-4342` wrapper + rejection-suppressing tail; `runWebhookDeliveryPassNow` body :4350; `test/nv7-webhook-overlap.test.mjs` `NV7 delayed fetch...` passes (1 call, attempt 1, pass B 0 calls); existing concurrent-pass cell in `test/webhook-delivery.test.mjs` green. |
| 6 | NV7 outcome integrity: 200-delayed yields delivered/attempt 1/delivered_at=NOW/last_status_code=200/last_error=''; 500-delayed yields failed/attempt 1/next_attempt_at=NOW+60_000/last_status_code=500 with pass B 0 calls and 0 failed | ✓ VERIFIED | `server.js:4239-4324` `deliverWebhook` guarded attempt claim/write-back unchanged; `NV7 500-delayed outcome...` test passes; delayed 200 assertions in the overlap cell pass. |
| 7 | NV7 boundaries: empty pass resolves with zero-count tally and does not poison the chain; distinct due rows each deliver once; equal `created_at` rows both deliver; FIFO pass ordering; existing concurrent-pass cell and all three call sites unchanged | ✓ VERIFIED | `server.js:8217` (route), `:14663` (post-commit kick), `:17625` (30s tick) unchanged; tests `NV7 adjacency...`, `NV7 empty input...`, `NV7 ordering...`, `NV7 source pins...` pass (6/6 NV7 suite). Test-quality warnings WR-05/WR-06 noted in gap #2 / Anti-Patterns. |
| 8 | NV7 goal-level: no production-reachable trigger can re-claim or double-send an in-flight webhook delivery — the serialized chain covers every direct `deliverWebhook` caller | ✗ FAILED | WR-04: `server.js:10624` in `POST …/webhooks/:id/test` awaits `deliverWebhook(...)` directly outside `webhookDeliveryChain`; a concurrent pass can select the still-pending row, re-claim attempt 1→2, double-send, and the route's guarded outcome write updates 0 rows. |
| 9 | ROADMAP SC1: NV4 reaches a terminal verdict — a gate invocation on a working tree that differs from the sealed candidate's `treeSha` / files map refuses to record a green row for the sealed candidate SHA (binding enforced on the executed tree, not the asserted string) | ✗ FAILED | Core drift with a valid seal refuses (tests pass), but the seal/files-map binding is fail-open on absent seal (CR-01) and partial on omitted `files` keys (WR-03) — a green row can be recorded without seal binding on a clean tree with an explicit `--candidate` and a mistyped/absent `--seal`. See gap #1. |
| 10 | ROADMAP SC2: NV7 reaches a terminal verdict — fixed via serialisation with a named delayed-stub red-first regression test: pass A held in flight, a second pass cannot re-claim/double-send, and the first claimant's delivered/failed write is not silently dropped | ✓ VERIFIED | Delayed-stub red-first test exists (commit `a00ad930` before serializer `c8a18c3b`), RED output recorded in `194-02-SUMMARY.md` (`1 !== 0`), GREEN now 6/6; 200/500 outcome writes applied once with attempt 1. Caveat: the literal pass-A-as-pass criterion holds; the broader in-flight-delivery guarantee is failed by truth #8 (WR-04). |
| 11 | ROADMAP SC3: every fixed lead ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary | ✓ VERIFIED | Git history: `07327825` (NV4 red tests) precedes `9d38c8ec` (fix) and `a00ad930` (NV7 red test + delay knob) precedes `c8a18c3b` (fix); both summaries record verbatim RED output; both suites green today (7/7, 6/6). |
| 12 | ROADMAP SC4: `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` exit 0; no lead remains `needs-validation` | ✓ VERIFIED (phase scope) | Independently verified today: `npm run lint` exit 0, `npm run format:check` exit 0, `npm run build` exit 0 (`✓ built in 347ms`); targeted suites 7/7 + 6/6 + 137/137 pass; `194-VALIDATION.md` records full `npm test` 3903 tests / 3861 pass / 41 skip / 1 pre-existing unrelated failure (`test/release-identity.test.mjs` CHANGELOG links to archived `.planning/v3.30-MILESTONE-AUDIT.md`) — documented carve-out since Phase 191, untouched here; `REQUIREMENTS.md` marks NV4/NV7 `[x]` Complete. (ROADMAP Backlog text still lists the 8 needs-validation leads, stale relative to REQUIREMENTS traceability — Phase 196 cleanup.) |

**Score:** 9/12 truths verified (3 failed: #1, #8, #9)

### Deferred Items

None. Checked later milestone phases (Step 9b): Phase 195 (`CI Supply-Chain Pinning`) and Phase 196 (`Campaign Close`). Phase 196 SC4 requires code-review findings on the milestone diff to be dispositioned at close, but neither phase fixes the NV4 fail-open seal binding or the NV7 test-send serialization bypass; deferring would leave this phase's goal unmet. No deferred items.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `scripts/qualify/gate.mjs` | Exported `treeIdentityProblems`, `--seal <file>` value flag, invocation in `main()` | ✓ VERIFIED (substance/wiring) | Helper exported at :631; `gitOut` argv-array helper :621-623; `--seal` in VALUE_FLAGS :227; `main()` call :754-760; usage/header updated. Semantics gaps CR-01/WR-01/WR-02/WR-03 recorded under failed truth #1. |
| `test/nv4-gate-tree-binding.test.mjs` | Red-first and expansion regression suite | ✓ VERIFIED | 7 named tests, 7 pass / 0 fail; no `.skip`/`.todo`; temp git repos cleaned in `finally`; dynamically imports the exported helper; structural placement/refusal/`--seal` pins present. Test cell at :170-176 encodes the fail-open missing-seal fallback (must change with CR-01 fix). |
| `server.js` | `webhookDeliveryChain`, `runWebhookDeliveryPass` wrapper, `runWebhookDeliveryPassNow` body; bounded test-only `delayMs` | ✓ VERIFIED (substance/wiring) | Chain/wrapper :4334-4342; now-body :4350; `delayMs` in `webhookTestFetch` :4557-4576 after `calls.push` and before throw/Response, finite/non-negative clamp 10_000 ms; call sites :8217/:14663/:17625 serialize; direct route :10624 bypasses chain (WR-04, failed truth #8); duplicated doc comment IN-01. |
| `test/nv7-webhook-overlap.test.mjs` | Red-first delayed-stub overlap suite plus expansion cells | ✓ VERIFIED | 6 named tests, 6 pass / 0 fail (8.7 s); no `.skip`/`.todo`; delayed overlap 200/500, adjacency, empty, ordering, source pins. WR-05 real-clock/real-DNS empty cell and WR-06 fixed-sleep race noted in gap #2. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `gate.mjs:treeIdentityProblems` | `seal-candidate.mjs` `PINNED_INPUTS`/`pinFiles` | Static import + `pinFiles(root, PINNED_INPUTS).files` | WIRED | Import in gate.mjs; usage at :660; single pin set (8 inputs) — no duplicated list. |
| `gate.mjs:main()` | `treeIdentityProblems` | Call after CR-03 archive guard, before `runGateCommands` | WIRED | `:740-746` guard, `:754-759` identity + refusal, `:773` `runGateCommands`; structural pin passes; live `main()` refusal returned 1 with `IDENTITY REFUSED`, no child started. |
| `--seal <file>` (VALUE_FLAGS) | `sealPath` → `candidateFromSeal(sealPath)` and `treeIdentityProblems({ candidateSha, sealPath })` | `values.seal` resolution :725; candidate fallback :726-730 | WIRED | `--seal` in VALUE_FLAGS :227; default archived `SEAL_PATH` exists (all 8 pinned keys); header/usage document fresh-seal handoff. Absent seal path fail-open is CR-01 (see gap #1), not a missing link. |
| `test/nv4-gate-tree-binding.test.mjs` | exported `treeIdentityProblems`, call order, refusal wiring, `--seal` seam | Dynamic import + source-slice pins | WIRED | Test passes; pins `treeIdentityProblems(` placement after archive guard and before single `runGateCommands(`, `IDENTITY REFUSED` + `return 1` slice, `VALUE_FLAGS.includes('--seal')`, usage handoff text. |
| `POST /api/internal/webhook-pass` (:8217) | `runWebhookDeliveryPass` → `deliverWebhook` guarded claim | `await runWebhookDeliveryPass({ now, fetch, lookup })` → `runWebhookDeliveryPassNow` → `deliverWebhook` | WIRED | `:8217` → `:4335-4342` → `:4373` → `:4250` guarded `attempt = attempt + 1` update; delayed test passes. |
| post-commit kick (:14663), 30 s tick (:17625) | same serialized wrapper | `runWebhookDeliveryPass().catch(...)` fire-and-forget | WIRED | Both call sites unchanged; source pin test passes; no DDL/schema change. |
| `webhookTestFetch` `delayMs` | bounded in-flight hold after `calls.push`, before throw/Response | `setTimeout(Math.min(spec.delayMs, 10_000))` | WIRED | `:4562-4575`; production `pinnedFetch` `AbortSignal.timeout(10_000)` untouched (`:4296`); source pin test passes; route remains `WEBHOOK_TEST_TOKEN` + `passTokenOk` gated (:8195). |
| Hook test-send route (`POST …/webhooks/:id/test`, :10624) | `webhookDeliveryChain` | Direct `await deliverWebhook(delivery, atMs, fetchFn, lookup)` | ✗ NOT_WIRED | WR-04: bypasses the chain; a concurrent pass can re-claim the in-flight delivery (attempt 1→2), double-send, and drop the route's outcome write. See gap #2. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `gate.mjs:treeIdentityProblems` | `seal` (`candidateSha`, `treeSha`, `files`) | `fs.readFileSync(sealPath)` + `JSON.parse` → compared to `git rev-parse` commit/tree and `pinFiles(root, PINNED_INPUTS).files` | Yes (when seal file present); seal half skipped entirely when absent (CR-01) | ⚠️ PARTIAL (fail-open absent seal) |
| `gate.mjs:main()` | `candidateSha` | `--candidate` `values.candidate` or `candidateFromSeal(sealPath)` | Yes — 40-hex validated against seal or flag; passed to `treeIdentityProblems` | ✓ FLOWING |
| `server.js:runWebhookDeliveryPassNow` | `due` rows | `db.all("select * from webhook_deliveries where status in ('pending','failed') ...")` | Yes — real SQLite/Postgres rows; `deliverWebhook` claims and sends | ✓ FLOWING |
| `server.js:deliverWebhook` | claim/attempt/outcome fields | `update webhook_deliveries set attempt = attempt + 1 where id = ? and attempt = ?` then guarded outcome update | Yes — tests observe attempt 1, delivered/failed, next_attempt_at | ✓ FLOWING |
| `server.js:webhookTestFetch` | `delayMs` | Token-gated request body `body.fetch.delayMs` → `spec` | Yes — test-only delayed stub; clamped 10 000 ms; production `pinnedFetch` untouched | ✓ FLOWING (test-only) |
| `server.js` test-send route (:10624) | `delivery` | `db.get('select * from webhook_deliveries where dedup_key = ?')` → direct `deliverWebhook` | Yes — real row, but outside chain (WR-04) | ⚠️ PARTIAL (bypasses serialization) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| NV4 regression suite | `node --test test/nv4-gate-tree-binding.test.mjs` | 7 tests / 7 pass / 0 fail, exit 0 | ✓ PASS |
| NV7 regression suite | `node --test test/nv7-webhook-overlap.test.mjs` | 6 tests / 6 pass / 0 fail, exit 0 (8.7 s) | ✓ PASS |
| Existing gate + webhook + token suites | `node --test test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs test/webhook-delivery.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | 137 tests / 137 pass / 0 fail, exit 0 | ✓ PASS |
| `main()` identity refusal (CLI contract) | Node script calling `main(['gate','--run','--allowance','/tmp/opencode/194-allowance.txt','--candidate','f'.repeat(40)])` | Printed `gate: IDENTITY REFUSED — candidate ... does not resolve to a commit ...`; `MAIN_EXIT_CODE=1`; no child started, no row appended | ✓ PASS |
| CR-01 fail-open probe (real repo HEAD + mistyped seal) | `treeIdentityProblems({ root: cwd, sealPath: '/tmp/opencode/does-not-exist-seal.json', candidateSha: HEAD })` | `{"ok":true,"problems":[]}` | ✗ FAIL (gap #1) |
| CR-01/WR-03/WR-02 helper probes (temp repo) | Absent seal clean tree → ok:true; absent seal + arbitrary explicit candidate → ok:true; seal `files:{}` → ok:true; seal omitting pinned `server.js` → ok:true; seal JSON `null` → threw `TypeError: Cannot read properties of null (reading 'candidateSha')` | Fail-open and malformed-shape failures confirmed | ✗ FAIL (gap #1) |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) | ✓ PASS |
| Build | `npm run build` | exit 0 (`✓ built in 347ms`; pre-existing unrelated INEFFECTIVE_DYNAMIC_IMPORT notice) | ✓ PASS |
| Debt-marker scan | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER\|coming soon\|not yet implemented"` over `scripts/qualify/gate.mjs`, `server.js`, both new tests | 0 matches | ✓ PASS |
| Test-quality audit | grep `.skip`/`.todo` in both new test files; named cells inspected | 0 skip/todo; concrete assertions; WR-05/WR-06 warnings remain (gap #2) | ⚠️ WARN |
| Known pre-existing failure (out of scope) | `test/release-identity.test.mjs` | Fails on 3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` (moved by archive commit `b6fceef4`); unchanged, untouched by Phase 194 | Not a phase regression |

### Probe Execution

No probe scripts declared in either PLAN/SUMMARY and none present under `scripts/*/tests/probe-*.sh` — Step 7c SKIPPED. The targeted `node --test` suites and the `main()` refusal spot-check above provide deterministic evidence.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| NV4 | 194-01 | Qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (treeSha / files-map binding), pinned by a named regression test failing without the fix | ✗ BLOCKED | Implementation + 7 red-first/expansion tests pass for the tested cases; CR-01 fail-open absent seal, WR-03 omitted-pinned-input acceptance, WR-02 null seal throw, WR-01 unwrapped git status keep the binding from being fail closed. See gap #1 and failed truth #1/#9. |
| NV7 | 194-02 | Concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard), pinned by a delayed-stub regression test failing without the fix | ✗ BLOCKED (partial) | Pass serialization through `webhookDeliveryChain` verified with delayed-stub red-first test (6/6; RED recorded at `a00ad930`, fix `c8a18c3b`). WR-04 leaves the production hook test-send route delivering outside the chain, so a concurrent pass can still re-claim and double-send that in-flight delivery. See gap #2 / failed truth #8. |

No orphaned requirements: `REQUIREMENTS.md` maps only NV4 and NV7 to Phase 194; both are claimed by the plan frontmatter (`194-01` → NV4; `194-02` → NV7).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `scripts/qualify/gate.mjs` | 644 | `if (fs.existsSync(sealPath))` wraps the entire seal binding (fail-open) | 🛑 Blocker | CR-01: absent/mistyped `--seal` or deleted archived seal skips candidateSha/treeSha/files binding and returns ok:true; contradicts header "fail-closed" contract and NV4 goal. |
| `scripts/qualify/gate.mjs` | 647-657 | Parsed seal shape unvalidated (`null`/primitive) | ⚠️ Warning | WR-02: `null` seal JSON throws `TypeError` instead of `{ ok: false, problems }`; primitives yield bogus mismatch messages. |
| `scripts/qualify/gate.mjs` | 660-664 | `seal.files` loop iterates only seal-owned keys | ⚠️ Warning | WR-03: `files: {}` or an omitted pinned input (notably `.planning/.../upload-preload.mjs`, exempt from git guards) is never verified. |
| `scripts/qualify/gate.mjs` | 671 | Unwrapped `git status` call; `main()` has no `.catch` on direct invocation | ⚠️ Warning | WR-01: git failure throws an unhandled rejection stack instead of the documented `IDENTITY REFUSED` / exit 1. |
| `server.js` | 10624 | Hook test-send route calls `deliverWebhook` directly outside `webhookDeliveryChain` | ⚠️ Warning | WR-04: concurrent pass can re-claim/double-send an in-flight test delivery and lose the route's guarded outcome write — NV7's defect remains for this trigger. |
| `test/nv7-webhook-overlap.test.mjs` | 169, 171 | `trigger({})` / `trigger({ now: NOW })` empty-pass cell runs real wall-clock + real DNS and purges seeded rows mid-suite | ⚠️ Warning | WR-05: wall-clock/network dependence; mid-suite purge of earlier seeded rows. |
| `test/nv7-webhook-overlap.test.mjs` | 94-99, 120-123, 185-189 | Fixed 200 ms sleep to assume pass A is in flight | ⚠️ Warning | WR-06: ordering race under CI load can invert pass A/B and produce misleading failures. |
| `server.js` | 4319-4324 | Duplicated/misplaced doc comment above the wrapper | ℹ️ Info | IN-01: stale copy; the accurate comment is on `runWebhookDeliveryPassNow`. |
| `test/nv4-gate-tree-binding.test.mjs` | 89 | `git checkout -- server.js` does not clear staged drift | ℹ️ Info | IN-02: committed-drift cell includes leftover staged drift (test still passes; `git reset --hard` cleans up). |
| — | — | Debt markers (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) | — | None found across changed files; no stub returns or hardcoded-empty renders added. |

Code review disposition (`194-REVIEW-DISPOSITION.md`, recorded 2026-12-18T21:10:13Z): all 9 findings open (1 critical, 6 warning, 2 info) — none remediated before this verification.

### Prohibitions (Unresolved — Flagged)

All 6 plan prohibitions (3 in `194-01`, 3 in `194-02`) are `status: unresolved`, descriptor-less (no `verification` tier, no wired enforcement evidence). None may be silently green: each is flagged **`unverified-prohibition — human review recommended`** (non-authoritative LLM-judge verdicts recorded in frontmatter and below).

| # | Plan | Prohibition | Inspection verdict | Evidence | Flag |
| - | ---- | ----------- | ------------------- | -------- | ---- |
| 1 | 194-01 | MUST NOT record a green row under the sealed/SHA identity for a tree it did not verify, or weaken/remove preflight/archive-write/write-root guards | non-compliant (CR-01 fail-open) | Seal binding skipped when `sealPath` absent (:644); preflight/CR-03 guard code intact | unverified-prohibition — human review recommended |
| 2 | 194-01 | MUST NOT rewrite/delete/relocate archived `167-SEAL.json` or add dependencies | compliant (non-authoritative) | Zero diff on seal files and `package.json`/`package-lock.json` | unverified-prohibition — human review recommended |
| 3 | 194-01 | MUST NOT extend fix into sibling asserted-string sites or fix unrelated pre-existing failures | compliant (non-authoritative) | Diff limited to phase files; siblings/CHANGELOG/release-identity zero diff | unverified-prohibition — human review recommended |
| 4 | 194-02 | MUST NOT add production delay/retry knob outside token-gated test stub or weaken `/api/internal/webhook-pass` guard | compliant (non-authoritative) | `delayMs` only in `webhookTestFetch` (:4557-4576), clamped 10 000 ms; route guard :8195 unchanged | unverified-prohibition — human review recommended |
| 5 | 194-02 | MUST NOT block request/post-commit response path; kick/tick stay fire-and-forget with `.catch` | compliant (non-authoritative) | :14663 and :17625 remain un-awaited `runWebhookDeliveryPass().catch(...)` | unverified-prohibition — human review recommended |
| 6 | 194-02 | MUST NOT loosen/bypass guarded attempt claim or add schema/lease column | compliant (non-authoritative) | Claim predicate :4250-4255 unchanged; no DDL/`claimed_until` change; no `db-adapter.mjs` diff | unverified-prohibition — human review recommended |

### Human Verification Required

Status is `gaps_found`, so the failing truths drive the verdict. Additionally, the 6 unresolved prohibitions above are flagged `unverified-prohibition — human review recommended` and require explicit human resolution (prohibition #1 is judged non-compliant because of CR-01). No separate `human_verification` frontmatter entries are emitted for this `gaps_found` report per the output contract.

### Gaps Summary

Two gaps block phase goal achievement (both are open code-review findings, not fixed before verification):

1. **NV4 seal binding is fail-open (CR-01 critical, plus WR-01/WR-02/WR-03).** `treeIdentityProblems` wraps the entire seal check in `if (fs.existsSync(sealPath))`, so an absent/mistyped `--seal` path — or deletion of the archived seal, which lives in the `.planning`-exempt tree — silently skips `candidateSha`/`treeSha`/`files` binding and returns `ok: true`. Probed on the real repo HEAD with a mistyped seal path (`ok: true`) and on a temp repo with an explicit arbitrary `--candidate` (`ok: true`). The `files` check also iterates only the seal's own keys (accepting `files: {}` or an omitted pinned input), a `null` seal throws instead of refusing, and a failing `git status` throws out of the helper. The current NV4 test asserts the fail-open fallback (`ok === true` for a nonexistent seal), so the fix must update that cell. This contradicts the phase goal's core guarantee ("refuses to record a green row when the executed tree drifts from the sealed candidate identity") and T-194-01.

2. **NV7 serialization misses the hook test-send route (WR-04 warning, plus test-quality WR-05/WR-06).** The route `POST …/webhooks/:id/test` at `server.js:10624` awaits `deliverWebhook` directly outside `webhookDeliveryChain`. A concurrent pass can select the still-pending row, re-claim it (attempt 1→2), and double-send while the route's guarded outcome write updates 0 rows — the same defect NV7 targets, for a production-reachable trigger. Also fix the test-suite issues: the empty-input cell runs a real-clock/real-DNS pass and purges seeded rows (WR-05), and the overlap/FIFO cells rely on fixed 200 ms sleeps (WR-06).

Non-blocking info cleanups: duplicated doc comment (`server.js:4319-4324`, IN-01) and `git checkout -- server.js` in the NV4 drift-boundaries test setup (IN-02).

What does work (verified): NV4 identity refusal wiring in `main()` (exit 1, `IDENTITY REFUSED`, before any child), drift/planning-only/fabricated-SHA/seal-mismatch cases with a present seal, the read-only `--seal` seam with fresh-seal handoff and archived seal untouched; NV7 pass-to-pass promise-chain serialization with delayed-stub red-first overlap/outcome tests, bounded test-only `delayMs`, guarded claim preserved, three pass call sites unchanged; targeted suites 7/7 + 6/6 + 137/137, lint/format/build exit 0, debt markers zero, red-then-green commits recorded.

**Status rationale:** `gaps_found` because two must-have truths fail (#1 NV4 binding and #8 NV7 trigger-wide serialization; roadmap SC1 also fails), backed by reproducible probes and the open code-review disposition (1 critical, 6 warnings open). The 6 unresolved plan prohibitions are flagged for human review and are not absorbed as passed.

---

_Verified: 2026-12-18T21:18:25Z_
_Verifier: the agent (gsd-verifier)_
