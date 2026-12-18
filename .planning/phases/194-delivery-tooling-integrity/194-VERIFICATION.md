---
phase: 194-delivery-tooling-integrity
verified: 2026-12-18T22:32:53Z
status: gaps_found
score: 15/18 must-haves verified
covered_files:
  - .planning/phases/194-delivery-tooling-integrity/194-01-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-01-SUMMARY.md
  - .planning/phases/194-delivery-tooling-integrity/194-02-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-02-SUMMARY.md
  - .planning/phases/194-delivery-tooling-integrity/194-03-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-03-SUMMARY.md
  - .planning/phases/194-delivery-tooling-integrity/194-04-PLAN.md
  - .planning/phases/194-delivery-tooling-integrity/194-04-SUMMARY.md
  - scripts/qualify/gate.mjs
  - server.js
  - test/nv4-gate-tree-binding.test.mjs
  - test/nv7-webhook-overlap.test.mjs
covered_digest: "v2:sha256:f8cd77a27bca57beba376638af940f3db7a5a4227e5735abe6dd6c464bacf087"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 6
prohibitions:
  - plan: 194-01
    statement: "MUST NOT record a green row under the sealed/SHA identity for a tree it did not verify, or weaken/remove the existing preflight, archive-write, or write-root guards to accommodate the binding check."
    status: unresolved
    flagged: true
    judge_verdict: "non-compliant (WR-02 review round 2: a drifted executed tree can still record a green row when git config status.showUntrackedFiles=no hides untracked files, or when assume-unchanged/skip-worktree index flags hide modified tracked non-pinned files; probe returned ok:true in all three cases; preflight/CR-03 guard code itself was not weakened, though the CR-03 guard scope is narrower than documented — WR-03 review)"
    evidence: "scripts/qualify/gate.mjs:687-699 uses `git status --porcelain` (honors status.showUntrackedFiles) and `git diff --exit-code` (blind to assume-unchanged/skip-worktree); probe on temp repo: UNTRACKED_SHOW_NO ok:true, ASSUME_UNCHANGED_DRIFT ok:true, SKIP_WORKTREE_DRIFT ok:true. unverified-prohibition — human review recommended."
  - plan: 194-01
    statement: "MUST NOT rewrite, delete, or relocate the archived `167-SEAL.json` record or add new dependencies; the seal is read-only evidence and package installs are byte-pinned."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "git diff 50d38b5d..HEAD touches no 167-SEAL*.json, package.json or package-lock.json; archived seal still has all 8 PINNED_INPUTS keys and missingInputs: []; gate.mjs reads the seal with fs.readFileSync only; --seal is a VALUE_FLAGS read target. unverified-prohibition — human review recommended."
  - plan: 194-01
    statement: "MUST NOT extend the fix into sibling asserted-string sites (`lane-runner.mjs`, `proof-gate.mjs`, `pg-contrast.mjs`) or fix unrelated pre-existing failures in this plan."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "Phase diff limited to scripts/qualify/gate.mjs, server.js, test/nv4-gate-tree-binding.test.mjs, test/nv7-webhook-overlap.test.mjs and planning docs; lane-runner/proof-gate/pg-contrast/CHANGELOG.md/test/release-identity.test.mjs zero diff. unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT introduce a production-reachable delay or retry knob outside the token-gated test-only fetch stub, and MUST NOT weaken the existing `/api/internal/webhook-pass` guard (`WEBHOOK_TEST_TOKEN` + `passTokenOk`)."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "delayMs lives only in webhookTestFetch (finite/non-negative, clamped to 10 000 ms); source pin passes; /api/internal/webhook-pass guard unchanged (WEBHOOK_TEST_TOKEN + passTokenOk present). unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT make serialization block a request or post-commit response path — the post-commit kick and 30 s tick remain fire-and-forget with their existing `.catch` handlers."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "two `runWebhookDeliveryPass().catch` fire-and-forget call sites remain; source pin passes; the test-send route already awaited its delivery (IN-01 latency note is pre-existing to the route's awaited behavior). unverified-prohibition — human review recommended."
  - plan: 194-02
    statement: "MUST NOT loosen or bypass the guarded attempt claim (`update webhook_deliveries set attempt = attempt + 1 ... where id = ? and attempt = ?`) or add a schema/lease column in this plan — serialization only, no DDL change."
    status: unresolved
    flagged: true
    judge_verdict: "compliant (non-authoritative)"
    evidence: "deliverWebhook guarded attempt claim unchanged; webhook_deliveries DDL unchanged and no claimed_until column (source pin passes); no db-adapter.mjs diff. unverified-prohibition — human review recommended."
re_verification:
  previous_status: gaps_found
  previous_score: "9/12"
  gaps_closed:
    - "NV4 CR-01 fail-open absent/mistyped --seal seal binding — sealed record is now mandatory (absent refuses with `seal record is absent`)"
    - "NV4 WR-01 old git-status error path + direct-invocation .catch — wrapped in try/catch and `.catch` sets exitCode 1"
    - "NV4 WR-02 old malformed seal shape validation — null/array/primitive refuse with `seal record is not a JSON object`"
    - "NV4 WR-03 old pinned-input closure — files loop driven from PINNED_INPUTS via Object.hasOwn"
    - "NV4 IN-02 old drift-boundaries test setup — now uses git reset --hard -q"
    - "NV7 WR-04 old test-send route direct deliverWebhook outside chain — now wrapped in serializeWebhookWork"
    - "NV7 WR-05/WR-06 old suite hygiene — uninjected absent-body cells run first; bounded waitFor poll replaces fixed sleeps"
    - "NV7 IN-01 old duplicated doc comment — removed, occurrence count pinned to 1"
  gaps_remaining:
    - "NV4 binding drift detection still depends on git config/index flags (status.showUntrackedFiles=no; assume-unchanged/skip-worktree) — reproduced ok:true for drifted trees"
    - "NV7 test-send route enqueue/read happens outside serializeWebhookWork — a queued pass ahead of the route's unit steals the just-enqueued test row and ignores the route's injected fetch/clock (reproduced)"
  regressions:
    - "Test-send route enqueue-before-chain window (review WR-01 round 2) — reproducible: route injected fetch statusCode 418; a pass queued ahead delivered the route's row with its own statusCode 299 and the route reported statusCode 299"
gaps:
  - truth: "NV4 binding: `treeIdentityProblems` binds the executed tree to the sealed candidate identity (candidateSha / treeSha / pinned files) and returns `{ ok: false }` with concrete problems for working-tree, staged, committed, or untracked drift, a fabricated SHA, a seal mismatch, or an unreadable seal"
    status: failed
    reason: "The previous-round fail-open seal defects are fixed (seal mandatory, malformed shapes refuse, PINNED_INPUTS-driven files map, wrapped git status, direct-invocation .catch). However the working-tree/untracked drift guard is still config/index-flag dependent: `git status --porcelain -- . ':!.planning'` honors `status.showUntrackedFiles=no` so an untracked file outside .planning returns ok:true; `git update-index --assume-unchanged` / `--skip-worktree` hides a modified tracked non-pinned file from both `git diff --exit-code` and `git status`, also returning ok:true. Reproduced by probe: UNTRACKED_NORMAL ok:false, UNTRACKED_SHOW_NO ok:true, ASSUME_UNCHANGED_DRIFT ok:true, SKIP_WORKTREE_DRIFT ok:true. A drifted executed tree can therefore still record a green row — contradicting NV4/SC1. Also the open WR-03 review warning: CR-03 insideArchive checks only .planning/milestones/v3.24-phases while message/usage claim .planning/milestones/; probed `main --out .planning/milestones/v3.25-phases/foo` reached identity refusal (exit 1) instead of the documented archive refusal (exit 2)."
    artifacts:
      - path: "scripts/qualify/gate.mjs"
        issue: "`git status --porcelain` (no --untracked-files=normal) honors status.showUntrackedFiles; no detection of assume-unchanged/skip-worktree index flags; `git diff --exit-code` blind to flagged files (around :687-699). CR-03 insideArchive scoped to ARCHIVE_ROOT v3.24-phases (:139-142)."
      - path: "test/nv4-gate-tree-binding.test.mjs"
        issue: "No regression cells for status.showUntrackedFiles=no untracked drift or assume-unchanged/skip-worktree hidden tracked drift (and none for a sibling-milestone archive write target)."
    missing:
      - "Pin untracked reporting on the git command line (`status --porcelain --untracked-files=normal -- ...`) so no git config can disable it; refuse worktree drift hidden by index flags (e.g. `git ls-files -v -- . ':!.planning'` rejecting assume-unchanged/skip-worktree entries)."
      - "Add red-first tests: temp repo with `git config status.showUntrackedFiles no` + untracked non-.planning file refuses; `git update-index --assume-unchanged` and `--skip-worktree` + modified tracked non-pinned file refuse."
      - "WR-03 review warning: widen the CR-03 archive-write guard to `.planning/milestones/` as documented (or align the message/usage) and pin with a test that a write target under a sibling milestone dir is refused exit 2."
      - "IN-02 review info: document the binding trust boundary (gitignored node_modules/dist/.env excluded, assumed provisioned from the lockfile) in the gate header/usage."
  - truth: "NV7 trigger-wide serialization: the hook test-send route's enqueue, row read and delivery form one serialized unit on the webhook chain, so a pass queued ahead of the route's unit cannot claim/deliver the just-enqueued test row with the wrong fetch/clock and the route's guarded outcome write is preserved"
    status: failed
    reason: "The previous-round WR-04 bypass is fixed (`deliverWebhook` in the test-send route is now wrapped in `serializeWebhookWork`), and the delayed-stub route overlap cell passes. But the enqueue (`db.tx(enqueueWebhookDelivery)`) and delivery-row read still happen BEFORE the route acquires the chain slot (review WR-01 round 2). Reproduced: pass A holds the chain with a delayed fetch; pass B queues behind A; the test-send route enqueues its row and queues its unit behind B; when A finishes, B selects and delivers the route's freshly-enqueued row with B's fetch, the route's guarded claim on its stale attempt-0 snapshot updates 0 rows, and the route returns statusCode 299 (pass B's injected status) instead of its own injected 418. The route's injected test controls are silently ignored (in production the background pass would use the production fetch/clock), and the route's guarded outcome write is not preserved."
    artifacts:
      - path: "server.js"
        issue: "Test-send route enqueue/read (:10606-10614) is outside `serializeWebhookWork` (:10625-10626); `atMs` is captured before waiting on the chain (:10624, IN-01)."
      - path: "test/nv7-webhook-overlap.test.mjs"
        issue: "No cell where a pass is queued ahead of the test-send route's serialized unit (the existing route cell polls until the route's delivery is already in flight, so it misses the enqueue window)."
    missing:
      - "Move enqueue + row read + deliverWebhook into one `serializeWebhookWork` unit (handle enqueue failure with the existing 500 response) so a pass queued ahead cannot see the route's row before the route's own deliverWebhook; compute atMs inside the unit (IN-01) so outcome timestamps stay honest."
      - "Add a red-first regression cell: delayed pass A in flight, pass B queued ahead of the test-send route, assert pass B makes 0 calls on the route row, the route returns its own injected statusCode, and the route row's attempt/outcome write is preserved."
      - "Re-run `node --test test/nv7-webhook-overlap.test.mjs test/webhook-delivery.test.mjs test/webhook-routes.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` plus lint/format/build."
---

# Phase 194: Delivery & Tooling Integrity Verification Report

**Phase Goal:** The qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (`treeSha` / files-map binding), and concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard).
**Verified:** 2026-12-18T22:32:53Z
**Status:** gaps_found
**Re-verification:** Yes — after gap-closure plans 194-03 and 194-04

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | NV4 binding: `treeIdentityProblems` binds the executed tree to the sealed candidate identity and refuses working-tree, staged, committed, or untracked drift, a fabricated SHA, a seal mismatch, or an unreadable seal | ✗ FAILED | Seal half fixed (absent seal refuses, malformed shape refuses, PINNED_INPUTS loop, wrapped git status); BUT probe shows drift guard still bypassable: `status.showUntrackedFiles=no` hides untracked non-.planning file → `{"ok":true}`; `assume-unchanged` / `skip-worktree` + modified tracked `package.json` → `{"ok":true}`. See gap #1 / WR-02 review. |
| 2 | NV4 wiring: `main()` invokes the identity binding after the CR-03 archive guard and before `runGateCommands`; refusal prints `gate: IDENTITY REFUSED — ...` to stderr and returns 1, so no child starts and no row is appended | ✓ VERIFIED | `scripts/qualify/gate.mjs:748-760` (guard 740-746, identity call 754, refusal 756-759) before `runGateCommands` at :773; structural pins pass; live `main(['gate','--run',...,'--candidate','f'.repeat(40)])` printed `gate: IDENTITY REFUSED — ...`, `MAIN_EXIT_CODE=1`, no child/row. |
| 3 | NV4 candidate/seal semantics: `--candidate` differing from a parsable seal's `candidateSha` is refused; planning-only (`.planning/`) edits never count as drift; existing exit-2 usage/validation and CR-03 refusal tests remain green | ✓ VERIFIED | NV4 suite 12/12; `test/qualify-gate-tools.test.mjs` + `test/qualify-tooling.test.mjs` (104 + rest) green; candidate mismatch, planning-only exemption, fabricated-SHA/archive exit-2 pins pass. |
| 4 | NV4 seal seam: `--seal <file>` selects the read-only seal record (default archived `evidence/167-SEAL.json`) for candidate resolution and binding; fresh one-shot seal binds a new candidate without mutating archived evidence | ✓ VERIFIED | `--seal` in VALUE_FLAGS; `sealPath` resolution; `candidateFromSeal(sealPath)`; header/usage document `seal-candidate.mjs --out`; archived 167-SEAL.json zero diff, all 8 PINNED_INPUTS keys, missingInputs []. |
| 5 | NV4 fail-closed seal binding (194-03): absent seal refuses even with explicit 40-hex candidate; null/array/primitive seal refuses without throwing | ✓ VERIFIED | `gate.mjs:646-659, 665-667`; probe on real HEAD with mistyped seal → `{"ok":false,"problems":["seal record is absent ..."]}`; tests `NV4 fabricated SHA and unreadable seal refuse` and `NV4 malformed seal shapes refuse instead of throwing` pass. |
| 6 | NV4 pinned-input closure (194-03): files check driven from `PINNED_INPUTS`; missing files map / omitted pinned input (incl. `.planning` preload key) / digest mismatch refuse; `{missing:true}` matches structurally | ✓ VERIFIED | `gate.mjs:674-686` (`for (const rel of PINNED_INPUTS)` + `Object.hasOwn`); tests `NV4 seal files map is driven from PINNED_INPUTS` and `NV4 seal binding...` pass. |
| 7 | NV4 error-path contract (194-03): `git status` failure becomes `git status failed` refusal; direct invocation has `.catch` printing `gate:` and setting exitCode 1 | ✓ VERIFIED | `gate.mjs:690-699` try/catch; `:870-877` `.catch`; tests `NV4 git status failure becomes a refusal problem` and `NV4 direct invocation catches unexpected rejection` pass. |
| 8 | NV4 drift-boundary test setup (194-03 IN-02): committed-drift cell resets with `git reset --hard -q`; targeted gate suites + lint + format pass | ✓ VERIFIED | `test/nv4-gate-tree-binding.test.mjs:89` uses `git reset --hard -q`; NV4 suite 12/12; gate suites total 150/150; lint/format exit 0. |
| 9 | NV7 serialization: `runWebhookDeliveryPass` chains every pass through `webhookDeliveryChain`; with delayed stub holding pass A in flight, pass B cannot re-claim/double-send, outcome written once with `attempt = 1` | ✓ VERIFIED | `server.js:4336-4348` (`serializeWebhookWork`, wrapper, `runWebhookDeliveryPassNow`); `NV7 delayed fetch...` passes (1 call, attempt 1, B 0 calls); existing webhook-delivery concurrent cell green. |
| 10 | NV7 outcome integrity: 200-delayed yields delivered/attempt 1/delivered_at=NOW/last_status_code=200/last_error=''; 500-delayed yields failed/attempt 1/next_attempt_at=NOW+60_000/last_status_code=500 with pass B 0 calls and 0 failed | ✓ VERIFIED | `deliverWebhook` guarded claim/writes unchanged; `NV7 500-delayed outcome...` passes; delayed-200 assertions in overlap cell pass. |
| 11 | NV7 boundaries: empty pass zero tally without poisoning chain; distinct due rows each deliver once; equal `created_at` rows both deliver; FIFO ordering; existing concurrent cell and all three call sites unchanged | ✓ VERIFIED | `server.js:8217` route, `:14663`/`:17625` fire-and-forget call sites; tests `NV7 adjacency`, `NV7 empty input`, `NV7 ordering`, `NV7 source pins` pass. |
| 12 | NV7 trigger-wide serialization (194-04): test-send route delivers through `serializeWebhookWork`; with delayed test stub holding the route's delivery in flight, a concurrent pass cannot re-claim/double-send; route guards/claim/timeout/no-lease unchanged | ✓ VERIFIED | `server.js:10625-10626` wraps `deliverWebhook`; `NV7 test-send route: a concurrent pass...` passes (route 200 ok/statusCode 200, B 0 calls, row delivered attempt 1); source pins pass (shared helper, no unwrapped direct call, no claimed_until, guards intact). |
| 13 | NV7 suite hygiene + IN-01 (194-04): uninjected absent-body cells run before any seeded row; bounded `waitFor` poll replaces fixed sleeps; duplicated doc comment removed (count 1) | ✓ VERIFIED | `test/nv7-webhook-overlap.test.mjs` first test is absent-body early; `waitFor` polls claim state; `One delivery pass...` count pinned to 1; NV7 suite 8/8. |
| 14 | NV7 test-send route atomicity (goal-derived from WR-01 review round 2): enqueue + row read + delivery is one serialized unit; a pass queued ahead cannot steal the just-enqueued test row, ignore the route's injected fetch/clock, or drop the route's guarded outcome write | ✗ FAILED | Reproduced probe: A holds chain (delay 1000), B queued, route enqueues row + queues unit behind B → B delivers route row with B's fetch (`B_calls 1`), route returned `{"ok":true,"statusCode":299}` instead of its injected 418, route row `last_status_code:299`, route's own guarded write skipped. See gap #2 / WR-01 review. |
| 15 | ROADMAP SC1: NV4 terminal verdict — a gate invocation on a working tree differing from the sealed candidate's `treeSha` / files map refuses to record a green row for the sealed candidate SHA | ✗ FAILED | Core sealed binding works, but WR-02 review probe shows a drifted working tree (untracked file with `status.showUntrackedFiles=no`, or modified tracked non-pinned file with assume-unchanged/skip-worktree) still binds `ok:true` — a green row can be recorded for a drifted tree. See gap #1. |
| 16 | ROADMAP SC2: NV7 terminal verdict — delayed fetch stub holding pass A in flight: a second pass cannot re-claim/double-send, and the first claimant's delivered/failed write is not silently dropped | ✓ VERIFIED | Red-first pass A/B delayed-stub tests exist (RED commits `a00ad930`, `cf2cebc8` before fixes `c8a18c3b`, `296bb4c0`); pass A/pass B and 200/500 outcome cells pass (8/8). Route enqueue-window defect tracked separately in truth #14 / gap #2. |
| 17 | ROADMAP SC3: every fixed lead ships with a named regression test failing without the fix, demonstrated red-then-green and recorded in the phase summary | ✓ VERIFIED | Git history: NV4 `07327825` red → `9d38c8ec` fix; gap-closure NV4 `d7e3003d` red → `b9b4bb4e` fix; NV7 `a00ad930` red → `c8a18c3b` fix; gap-closure NV7 `cf2cebc8` red → `296bb4c0` fix; RED output recorded in 194-01/02/03/04 summaries; suites green today. |
| 18 | ROADMAP SC4: `npm test`, `npm run lint`, `npm run format:check`, `npm run build` exit 0; no lead remains `needs-validation` | ✓ VERIFIED (phase scope) | Independently verified today: `npm run lint` 0, `npm run format:check` 0, `npm run build` 0 (`✓ built in 331ms`); targeted suites 12/12 NV4 + 8/8 NV7 + 150/150 existing. Full suite on HEAD: 3910 tests / 3868 pass / 41 skip / 1 pre-existing unrelated failure (`test/release-identity.test.mjs` CHANGELOG links to archived `.planning/v3.30-MILESTONE-AUDIT.md`), documented carve-out since Phase 191, untouched. REQUIREMENTS.md marks NV4/NV7 `[x]` Complete. |

**Score:** 15/18 truths verified (3 failed: #1, #14, #15)

### Deferred Items

None. Checked later milestone phases (Step 9b): Phase 195 (CI Supply-Chain Pinning) and Phase 196 (Campaign Close). Neither fixes the NV4 git-config/index-flag drift bypass or the NV7 test-send enqueue race; Phase 196 only dispositions review findings at close, which would leave this phase's goal unmet. No deferred items.

### Advisory (New Scope, Unevidenced)

None — the two blocking findings (WR-02 config/index-flag drift bypass and WR-01 enqueue-outside-chain race) both have deterministic reproduced probe output; remaining open review items (WR-03, IN-01, IN-02) are code-evidenced warnings/info and are recorded in Anti-Patterns and the gap missing lists.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `scripts/qualify/gate.mjs` | Exported `treeIdentityProblems`, `--seal <file>` value flag, invocation in `main()`, fail-closed seal binding, `.catch` on direct invocation | ✓ VERIFIED (substance/wiring; semantics gaps recorded) | Helper exported :631; `gitOut` :621-623; `--seal` in VALUE_FLAGS; mandatory seal read :646-659; shape validation :665-667; PINNED_INPUTS loop :674-686; git status try/catch :690-699; `.catch` :870-877; `main()` call :754-760 before `runGateCommands` :773. Drift guard config/index-flag bypass = gap #1 (not a missing artifact). |
| `test/nv4-gate-tree-binding.test.mjs` | Red-first + expansion regression suite incl. fail-closed cells | ✓ VERIFIED | 12 named tests, 12 pass / 0 fail; no `.skip`/`.todo`; temp repos cleaned in `finally`; dynamic import of helper; structural pins (placement, refusal wiring, seal seam, fail-closed branches, `.catch`) present. Missing config/index-flag cells = gap #1. |
| `server.js` | `webhookDeliveryChain`, `serializeWebhookWork`, `runWebhookDeliveryPass` wrapper + Now body; bounded test-only `delayMs`; test-send route serialized | ✓ VERIFIED (substance/wiring; route enqueue gap recorded) | Chain/helper/wrapper :4336-4348; `runWebhookDeliveryPassNow` :4356; `delayMs` only in `webhookTestFetch` (clamped 10 000 ms); route wraps `deliverWebhook` :10626; three pass call sites unchanged; no claimed_until. Enqueue outside chain = gap #2. |
| `test/nv7-webhook-overlap.test.mjs` | Red-first delayed-stub overlap suite incl. test-send route + expansion cells + source pins | ✓ VERIFIED | 8 named tests, 8 pass / 0 fail (9.8 s); no `.skip`/`.todo`; early absent-body cell; bounded `waitFor`; delayed route overlap cell; source pins. Missing queued-ahead-pass cell = gap #2. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `gate.mjs:treeIdentityProblems` | `seal-candidate.mjs` `PINNED_INPUTS`/`pinFiles` | Static import + `pinFiles(root, PINNED_INPUTS).files` | WIRED | Import :103; usage :674; single pin set (8 inputs), no duplicated list. |
| `gate.mjs:main()` | `treeIdentityProblems` | Call after CR-03 archive guard, before `runGateCommands` | WIRED | guard :740-746, identity :754-759, `runGateCommands` :773; structural pin passes; live probe exit 1 `IDENTITY REFUSED`, no child. |
| `--seal <file>` (VALUE_FLAGS) | `sealPath` → `candidateFromSeal(sealPath)` and `treeIdentityProblems({ candidateSha, sealPath })` | `values.seal` resolution :725; candidate fallback :726-730 | WIRED | `--seal` in VALUE_FLAGS; default archived SEAL_PATH exists with all 8 pinned keys; usage/header document fresh-seal handoff; absent-seal now fails closed (verified). |
| `test/nv4-gate-tree-binding.test.mjs` | exported `treeIdentityProblems`, call order, refusal wiring, `--seal` seam, fail-closed branches | Dynamic import + source-slice pins | WIRED | 12/12 tests pass; pins placement, `IDENTITY REFUSED` + `return 1`, VALUE_FLAGS `--seal`, absent-seal branch, PINNED_INPUTS loop, `.catch`. |
| `POST /api/internal/webhook-pass` | `runWebhookDeliveryPass` → `serializeWebhookWork` → `runWebhookDeliveryPassNow` → `deliverWebhook` claim | awaited route call → shared chain helper | WIRED | Route calls `runWebhookDeliveryPass`; wrapper delegates through `serializeWebhookWork`; delayed test passes. |
| post-commit kick, 30 s tick | same serialized wrapper | `runWebhookDeliveryPass().catch(...)` fire-and-forget | WIRED | Two `.catch` sites pinned; unchanged. |
| Hook test-send route (`POST …/webhooks/:id/test`) | `webhookDeliveryChain` | `await serializeWebhookWork(() => deliverWebhook(...))` | WIRED (partial) | Direct `deliverWebhook` is inside chain now, BUT enqueue/read happen before the chain slot (gap #2): a pass queued ahead claims and delivers the route's row with its own fetch/clock; route's guarded write skipped (probe: statusCode 299 instead of injected 418). |
| `webhookTestFetch` `delayMs` | bounded in-flight hold after `calls.push`, before throw/Response | `setTimeout(Math.min(spec.delayMs, 10_000))` | WIRED | Test-only; production `pinnedFetch` `AbortSignal.timeout(10_000)` untouched; source pin passes; route token guard intact. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `gate.mjs:treeIdentityProblems` | `seal` (`candidateSha`, `treeSha`, `files`) | `fs.readFileSync(sealPath)` + `JSON.parse` → compared to `git rev-parse` commit/tree and `pinFiles(root, PINNED_INPUTS).files` | Yes — mandatory now (absent refuses); shape validated | ✓ FLOWING |
| `gate.mjs:treeIdentityProblems` | working-tree/untracked drift | `git diff --exit-code <candidate> -- . ':!.planning'` + `git status --porcelain -- . ':!.planning'` | Partial — blind to assume-unchanged/skip-worktree and status.showUntrackedFiles=no | ✗ DISCONNECTED (config/index-dependent) |
| `gate.mjs:main()` | `candidateSha` | `--candidate` value or `candidateFromSeal(sealPath)` | Yes — 40-hex validated, passed to helper | ✓ FLOWING |
| `server.js:runWebhookDeliveryPassNow` | `due` rows | real SQL query over `webhook_deliveries` | Yes — SQLite/Postgres rows; `deliverWebhook` claims/sends | ✓ FLOWING |
| `server.js:deliverWebhook` | claim/attempt/outcome fields | guarded `update ... set attempt = attempt + 1 where id = ? and attempt = ?` then guarded outcome update | Yes — tests observe attempt 1, delivered/failed, next_attempt_at | ✓ FLOWING |
| `server.js:webhookTestFetch` | `delayMs` | Token-gated request body `body.fetch.delayMs` | Yes — test-only delayed stub, clamped 10 000 ms | ✓ FLOWING (test-only) |
| `server.js` test-send route | `delivery` | `db.get(select ... where dedup_key = ?)` read before `serializeWebhookWork` | Yes row, but read/enqueue precede chain acquisition → queued pass can take it first | ⚠️ HOLLOW (race window) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| NV4 regression suite | `node --test test/nv4-gate-tree-binding.test.mjs` | 12 tests / 12 pass / 0 fail, exit 0 | ✓ PASS |
| NV7 regression suite | `node --test test/nv7-webhook-overlap.test.mjs` | 8 tests / 8 pass / 0 fail, exit 0 (9.8 s) | ✓ PASS |
| Existing gate + webhook + token suites | `node --test test/qualify-gate-tools.test.mjs test/qualify-tooling.test.mjs test/webhook-delivery.test.mjs test/webhook-routes.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | 150 tests / 150 pass / 0 fail, exit 0 | ✓ PASS |
| `main()` identity refusal | Node script calling `main(['gate','--run','--allowance','/tmp/opencode/194-allowance.txt','--candidate','f'.repeat(40)])` | Printed `gate: IDENTITY REFUSED — candidate ... does not resolve to a commit`; `MAIN_EXIT_CODE=1`; no child/row | ✓ PASS |
| Absent seal fail-closed (real HEAD, mistyped seal) | `treeIdentityProblems({ root: cwd, sealPath: '/tmp/opencode/does-not-exist-seal.json', candidateSha: HEAD })` | `{"ok":false,"problems":["seal record is absent at ..."]}` | ✓ PASS |
| WR-02 review probe: git config hides untracked drift | Temp repo clean+sealed; add untracked `rogue.test.mjs`; `git config status.showUntrackedFiles no`; call `treeIdentityProblems` | `UNTRACKED_NORMAL {"ok":false,...}`; after config → `UNTRACKED_SHOW_NO {"ok":true,"problems":[]}` | ✗ FAIL (gap #1) |
| WR-02 review probe: index flags hide tracked drift | Temp repo clean+sealed; `git update-index --assume-unchanged package.json` (then `--skip-worktree`); modify `package.json`; call helper | `ASSUME_UNCHANGED_DRIFT {"ok":true,"problems":[]}`; `SKIP_WORKTREE_DRIFT {"ok":true,"problems":[]}` | ✗ FAIL (gap #1) |
| WR-03 review probe: CR-03 archive guard scope | `main(['gate','--run','--allowance',...,'--candidate',HEAD,'--out','.planning/milestones/v3.25-phases/foo',...])` | Reached `gate: IDENTITY REFUSED` (exit 1) instead of documented archive refusal exit 2 | ✗ FAIL (gap #1 missing, open review warning) |
| WR-01 review probe: queued pass ahead of test-send route | Start server; hold chain with delayed pass A; queue pass B; call POST …/webhooks/:id/test with injected fetch statusCode 418; inspect B calls, route response, route row | `A_calls 1 B_calls 1 route {"ok":true,"statusCode":299,"error":null}`; `route_row {"status":"delivered","attempt":1,"last_status_code":299}` — route's injected 418 ignored, route's own write skipped | ✗ FAIL (gap #2) |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) | ✓ PASS |
| Build | `npm run build` | exit 0 (`✓ built in 331ms`; pre-existing unrelated INEFFECTIVE_DYNAMIC_IMPORT notice) | ✓ PASS |
| Debt-marker scan | `grep -nE "TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER"` over gate.mjs, server.js, both test files | 0 matches | ✓ PASS |
| Disabled-test scan | `grep -nE "test\.skip|it\.skip|describe\.skip|xtest|\.todo"` over both new test files | 0 matches | ✓ PASS |
| Known pre-existing failure (out of scope) | `test/release-identity.test.mjs` | Fails on 3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md`; untouched by Phase 194 | Not a phase regression |

### Probe Execution

No probe scripts declared in PLAN/SUMMARY and none present under `scripts/*/tests/probe-*.sh` — Step 7c SKIPPED. Deterministic evidence comes from the targeted `node --test` suites and the ad-hoc probe commands above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| NV4 | 194-01, 194-03 | Qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (treeSha / files-map binding), pinned by a named regression test failing without the fix | ✗ BLOCKED (partial) | Fail-closed seal binding, PINNED_INPUTS closure, error paths, `--seal` seam and 12 NV4 tests verified; open WR-02 review finding reproduced: git config `status.showUntrackedFiles=no` and assume-unchanged/skip-worktree hide drift and return `{ok:true}`. Open WR-03 archive-guard scope warning. See gap #1 / failed truth #1/#15. |
| NV7 | 194-02, 194-04 | Concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard), pinned by a delayed-stub regression test failing without the fix | ✗ BLOCKED (partial) | Pass serialization, delayed-stub 200/500 outcomes, adjacency/empty/ordering, route wrapped in `serializeWebhookWork`, suite hygiene verified (8/8 NV7, 150/150 existing); open WR-01 review finding reproduced: route enqueue/read outside the chain lets a queued pass steal the test row and ignore injected fetch/clock (route returned 299 instead of injected 418). See gap #2 / failed truth #14. |

No orphaned requirements: `REQUIREMENTS.md` maps only NV4 and NV7 to Phase 194; both are claimed by plan frontmatter (194-01/194-03 → NV4; 194-02/194-04 → NV7). REQUIREMENTS.md marks NV4/NV7 `[x]` Complete (stale relative to the reproduced gaps; close/Phase 196 hygiene).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `scripts/qualify/gate.mjs` | ~687-699 | `git status --porcelain` without `--untracked-files=normal`; no assume-unchanged/skip-worktree detection | 🛑 Blocker | WR-02 review: `status.showUntrackedFiles=no` hides untracked drift (`ok:true`); index flags hide modified tracked non-pinned files (`ok:true`) — a drifted tree can record a green row. Reproduced. |
| `server.js` | 10606-10626 | Test-send route enqueue/row read outside `serializeWebhookWork` | 🛑 Blocker | WR-01 review round 2: a pass queued ahead of the route's serialized unit claims/delivers the freshly-enqueued test row with its own fetch/clock; route's injectables and guarded outcome write are not preserved. Reproduced (route returned 299 vs injected 418). |
| `scripts/qualify/gate.mjs` | 139-142, 200, 768-770 | CR-03 `insideArchive` scoped to `.planning/milestones/v3.24-phases` while message/usage claim `.planning/milestones/` | ⚠️ Warning | WR-03 review: a write target under a sibling milestone dir is not refused (probe reached exit 1 identity refusal instead of exit 2 archive refusal). Pre-existing, untouched by 194 but open on a phase-modified file. |
| `server.js` | 10624-10626 | `atMs` captured before awaiting the chain slot | ℹ️ Info | IN-01 review: test-send outcome timestamps can use a stale clock while queued; fix by computing `atMs` inside the serialized unit. |
| `scripts/qualify/gate.mjs` | header/usage | Gitignored `node_modules/`/`dist/`/`.env*` outside binding not documented | ℹ️ Info | IN-02 review: trust boundary should be stated explicitly (assumed provisioned from lockfile). |
| — | — | Debt markers (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) | — | None found across changed files; no stub returns or hardcoded-empty renders added. |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `test/nv4-gate-tree-binding.test.mjs` | NV4 | 12 | 0 | No (fixtures use the seal producer `pinFiles`, not the helper under test; negative cases mutate expected values) | Behavioral / Value | OK — misses config/index-flag drift cells (gap #1) |
| `test/nv7-webhook-overlap.test.mjs` | NV7 | 8 | 0 | No (real server/SQLite, injected fetch/DNS via token-gated route; asserts row state and call counts) | Behavioral | OK — misses queued-ahead-pass route cell (gap #2) |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0

### Prohibitions (Unresolved — Flagged)

All 6 plan prohibitions (3 in 194-01, 3 in 194-02; carried forward unchanged in 194-03/194-04) are `status: unresolved`, descriptor-less (no `verification` tier, no wired enforcement evidence). None may be silently green: each is flagged **`unverified-prohibition — human review recommended`** (non-authoritative LLM-judge verdicts recorded in frontmatter and below).

| # | Plan | Prohibition | Inspection verdict | Evidence | Flag |
| - | ---- | ----------- | ------------------- | -------- | ---- |
| 1 | 194-01 | MUST NOT record a green row under the sealed/SHA identity for a tree it did not verify, or weaken/remove preflight/archive-write/write-root guards | non-compliant (WR-02 drift bypass) | Probe: status.showUntrackedFiles=no / assume-unchanged / skip-worktree → ok:true; guards themselves intact; CR-03 scope warning (WR-03) | unverified-prohibition — human review recommended |
| 2 | 194-01 | MUST NOT rewrite/delete/relocate archived `167-SEAL.json` or add dependencies | compliant (non-authoritative) | Zero diff on seal/package files; archived seal has all 8 PINNED_INPUTS keys | unverified-prohibition — human review recommended |
| 3 | 194-01 | MUST NOT extend fix into sibling asserted-string sites or fix unrelated pre-existing failures | compliant (non-authoritative) | Diff limited to phase files; siblings/CHANGELOG/release-identity zero diff | unverified-prohibition — human review recommended |
| 4 | 194-02 | MUST NOT add production delay/retry knob outside token-gated test stub or weaken `/api/internal/webhook-pass` guard | compliant (non-authoritative) | `delayMs` only in `webhookTestFetch` (clamped 10 000 ms); route guard unchanged | unverified-prohibition — human review recommended |
| 5 | 194-02 | MUST NOT block request/post-commit response path; kick/tick stay fire-and-forget with `.catch` | compliant (non-authoritative) | Two `runWebhookDeliveryPass().catch` fire-and-forget sites pinned | unverified-prohibition — human review recommended |
| 6 | 194-02 | MUST NOT loosen/bypass guarded attempt claim or add schema/lease column | compliant (non-authoritative) | Claim predicate unchanged; no DDL/`claimed_until`; no db-adapter diff | unverified-prohibition — human review recommended |

### Human Verification Required

N/A — infrastructure/tooling phase with no user-facing elements; all acceptance criteria are verifiable programmatically. Status is `gaps_found`, driven by the two reproduced gaps and the 6 flagged prohibitions above (prohibition #1 non-compliant).

### Gaps Summary

The gap-closure plans 194-03 and 194-04 closed every item from the previous verification's `gaps:` list: the absent/malformed-seal fail-open, shape validation, PINNED_INPUTS-driven files loop, wrapped `git status` + direct-invocation `.catch`, IN-02 drift reset, the test-send route's direct `deliverWebhook` bypass, early absent-body cells, bounded `waitFor`, and the duplicated doc comment. Targeted suites (NV4 12/12, NV7 8/8, existing 150/150), lint, format, and build all pass.

Two blocking gaps remain, both matching open findings of the post-gap-closure code review (`194-REVIEW.md`, disposition recorded `2026-12-18T22:16:43Z`, all findings `open`) and both reproduced by probe:

1. **NV4 drift detection is still git-config / index-flag dependent (WR-02 review warning; plus WR-03 / IN-02).** `treeIdentityProblems` runs `git status --porcelain -- . ':!.planning'` without pinning `--untracked-files=normal`, so a repo/global `status.showUntrackedFiles=no` silently disables untracked-drift detection (`ok:true` with an untracked non-`.planning` file). `git update-index --assume-unchanged` / `--skip-worktree` on a tracked non-pinned file (e.g. `package.json`) hides the modified worktree content from both `git diff --exit-code` and `git status`, also returning `ok:true`. A drifted executed tree can therefore still record a green row, contradicting NV4/SC1. Also open: the CR-03 archive guard is scoped to `.planning/milestones/v3.24-phases` while its message/usage claim `.planning/milestones/` (WR-03; probed `--out .planning/milestones/v3.25-phases/foo` reached identity refusal exit 1 instead of archive refusal exit 2), and the gitignored trust boundary is undocumented (IN-02).

2. **NV7 test-send route enqueue/read is outside the serialized unit (WR-01 review round 2; plus IN-01).** `serializeWebhookWork` wraps only `deliverWebhook`; the `db.tx(enqueueWebhookDelivery)` and delivery-row read happen before the chain slot is acquired. A pass already queued ahead of the route's unit selects and delivers the just-enqueued test row with the pass's fetch/clock: in the probe, pass B made 1 call for the route's row and the route returned `statusCode:299` instead of its injected `418`, with the route's own guarded claim updating 0 rows (outcome write not preserved). In production a queued 30 s tick/post-commit kick would deliver the token-gated test row with the production transport/clock. Fix: move enqueue + row read + `deliverWebhook` (and `atMs`, IN-01) inside one `serializeWebhookWork` unit, and add a red-first cell where a pass is queued ahead of the route.

**Status rationale:** `gaps_found` because must-have truths #1 (NV4 binding), #14 (NV7 route atomicity) and roadmap SC1 fail on reproduced probes, and the 6 unresolved plan prohibitions remain flagged for human review (prohibition #1 judged non-compliant). Not `passed`; not `human_needed` because the gap condition has precedence and there are no user-facing human-only items.

---

_Verified: 2026-12-18T22:32:53Z_
_Verifier: the agent (gsd-verifier)_
