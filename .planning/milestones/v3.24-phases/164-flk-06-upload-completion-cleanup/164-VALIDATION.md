---
phase: "164"
slug: "flk-06-upload-completion-cleanup"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-08"
revised: "2026-12-08"
---

# Phase 164 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Regenerated from the six actual plans during checker-revision iteration 1 (the previous map referenced a `probe-upload8.mjs` and a `--require-identity-fields` flag that no plan creates).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node --test (built-in test runner, .mjs) |
| **Config file** | none — package.json scripts only |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` |
| **Full suite command** | `npm test` |
| **Named-case selector** | `node --test --test-concurrency=2 --test-timeout=120000 --test-name-pattern="uploadTooLarge 413" test/upload.test.mjs` (must resolve to exactly tests 1 / pass 1) |
| **Diagnosis/proof drives** | `node .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs <subcommand>` — no third-party tooling |
| **Estimated runtime** | ~60 s (upload suite), ~5 min (full suite), diagnosis slots 5–10 s each |

---

## Sampling Rate

- **After every task commit:** Run that task's `<verify>` chain (each task carries its own automated gate)
- **After every plan wave:** Run `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs`
- **Before `/gsd-verify-work`:** `npm test` must be green on the sealed candidate
- **Max feedback latency:** 120 s per task gate; the CI diagnosis run (164-03) is the only long-latency step and is a checkpoint-gated dispatch

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 164-01-01 | 01 | 1 | FLAKE-03 | T-164-01, T-164-02 | Wave 0: controls (spawn-free, four failing negatives) recorded BEFORE the first real launch, then one traced upload attempt joined + classified | harness | `node "$D" pin --baseline && node "$D" controls && node "$D" audit controls --require-spawn-free --require-all-negatives-fail && node "$D" capture --single --shape minimal-drain && node "$D" audit controls --require-before-first-attempt` | ❌ W0 | ⬜ pending |
| 164-01-02 | 01 | 1 | FLAKE-03 | T-164-02 | preload inert without the env gate; full D-06 stage set with monotonic stamps; response-written stamped at `http.ServerResponse.prototype.end`; no slot consumed by selftests | unit | `node "$D" selftest preload && node "$D" audit trace --require-stages writer-open,overflow-detect,unlink-issued,unlink-complete,reject-emitted,response-written --require-ordered --require-monotonic --require-no-new-launch && node "$D" audit budget --expect-consumed 1 --budget-max 30` | ❌ W0 | ⬜ pending |
| 164-01-03 | 01 | 1 | FLAKE-03 | T-164-01, T-164-02 | four classes + right-censored discriminate; seven identity fields each refused when absent; dirty/anchor-mismatched bytes refuse capture; budget table authorized per row | unit | `node "$D" selftest classify && node "$D" selftest identity --require-refusal-per-field originatingSha,ref,stage,attemptId,effectiveLimitMb,rejectEmittedStamp,responseWrittenStamp && node "$D" audit baseline && node "$D" audit anchor && node "$D" audit budget --budget-max 30 --require-declaration --require-authorization --require-slot-consumed` | ❌ W0 | ⬜ pending |
| 164-02-01 | 02 | 2 | FLAKE-03 | T-164-03 | archived signature matched offline as provenance only, with effective limit, three undecidable stage bounds and rejecting-layer/response-emission coordinates | harness | `node "$D" match historical --archive .../157-HISTORICAL.md && jq -es '[.[]|select(.kind=="signature-match" and .qualifying==false and .effectiveLimitMb==1 and (.stageBounds|length)>=3 and .slotConsumed==false)]|length==1' "$L"` | ❌ W0 | ⬜ pending |
| 164-02-02 | 02 | 2 | FLAKE-03 | T-164-05 | un-injected reject-time class rate (7 slots), named-case honest negative (3), abort liveness (3) — all counted, both boundaries separate | harness | `node "$D" capture --shape minimal-drain --slots 7 && node "$D" capture --shape named-case --slots 3 && node "$D" capture --shape abort --slots 3 && node "$D" audit capture --require-boundaries reject,response --require-identity --require-rejecting-layer --require-slot-consumed --budget-max 30 --require-declaration` | ❌ W0 | ⬜ pending |
| 164-02-03 | 02 | 2 | FLAKE-03 | T-164-04, T-164-05 | model-labelled injected latency (5) and writer-open (3) shapes; a model row can never be restated as an observed CI measurement | harness | `node "$D" capture --shape injected-latency --slots 5 && node "$D" capture --shape writer-open --slots 3 && node "$D" audit capture --require-red-at response --require-class pending-cleanup --require-class writer-open --require-model-label --require-identity --budget-max 30 --require-declaration` | ❌ W0 | ⬜ pending |
| 164-03-01 | 03 | 3 | FLAKE-03 | T-164-06 | checkpoint decision authorises (or defers) the real CI diagnosis dispatch before any CI config edit | checkpoint | owner decision recorded (no automated gate; `autonomous: false`) | ✅ | ⬜ pending |
| 164-03-02 | 03 | 3 | FLAKE-03 | T-164-06, T-164-07 | one real CI chronology with shared stage vocabulary + `ordering-sufficient` verdict, or a recorded deferral with SC3 OPEN and a BLOCKED escalation; deviation disclosed | harness | `node "$D" audit ci --require-one-of observed-ci,recorded-deferral --require-chronology --require-same-stages-as-local && jq -es '([.[]|select(.kind=="ci" and .provenance=="observed-ci" and .mechanismVerdict=="ordering-sufficient")]|length>=1) or ([.[]|select(.kind=="ci-deferral" and .sc3Status=="OPEN")]|length>=1)' "$L" && node "$D" audit budget --budget-max 30 --require-declaration --expect-consumed 23` | ❌ W0 | ⬜ pending |
| 164-03-03 | 03 | 3 | FLAKE-03 | T-164-08 | diagnosis note sealed as manifest line 1, section-complete, campaign table authorized, mechanism verdict stated; zero product bytes touched | harness | `node "$D" seal-diagnosis && node "$D" audit diagnosis --require-gated --budget-check --require-sections signature,chronology,four-class,mechanism,non-borrowing,leak,budget --require-mechanism-verdict ordering-sufficient && test -z "$(git diff --name-only -- server.js test/upload.test.mjs)"` | ❌ W0 | ⬜ pending |
| 164-04-01 | 04 | 4 | FLAKE-03 | T-164-09, T-164-10 | ordered close→unlink→settle funnel on every early-termination path; drain, keyed 413 and success resolution preserved; no changed byte outside `uploadBinary` | unit + structural | `node "$D" audit seam --require-ordered --require-drain --require-keyed-413 --require-loud-unlink --require-abort-guard --only-function uploadBinary && node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` | ✅ | ⬜ pending |
| 164-04-02 | 04 | 4 | FLAKE-03 | T-164-10 | counted red→green contrast (2 + 2 slots) with zero survivors, keyed 413 unchanged, abort carried as an honest negative | harness | `node "$D" seal-candidate && node "$D" capture --shape injected-latency --slots 2 --role contrast --expect clean-ordered && node "$D" capture --shape writer-open --slots 2 --role contrast --expect clean-ordered && node "$D" contrast --require-zero-survivors --require-honest-negative abort && node "$D" audit budget --budget-max 30 --expect-consumed 27` | ✅ | ⬜ pending |
| 164-04-03 | 04 | 4 | FLAKE-03 | T-164-11 | failed-cleanup loud, path-safe, response-invariant (2 slots); cap closes at 29/30 | harness | `node "$D" capture --shape unlink-failure --slots 2 && node "$D" audit capture --require-class failed-cleanup --require-warn-log --forbid-path-in-log --require-keyed-413 --require-slot-consumed && node "$D" audit budget --budget-max 30 --expect-consumed 29` | ✅ | ⬜ pending |
| 164-05-01 | 05 | 5 | FLAKE-03 | T-164-12, T-164-13 | file caller overflow absence / exact-cap boundary / bounded-poll abort liveness; non-vacuous pure-addition gate; selector phrase still unique | unit | `d=$(git diff -U0 7a6eb2a4 -- test/upload.test.mjs) && … test -z "$r" && test $(grep -c "^test('164-05 file caller" …) -ge 3 && test $(grep -c "uploadTooLarge 413" …) -eq 1 && node --test … --test-name-pattern="164-05 file caller" test/upload.test.mjs` | ✅ | ⬜ pending |
| 164-05-02 | 05 | 5 | FLAKE-03 | T-164-12, T-164-13 | backup caller overflow absence + cap-plus-one absence; exact-cap half asserts only "not the too-large refusal" | unit | `d=$(git diff -U0 7a6eb2a4 -- test/upload.test.mjs) && … node --test … --test-name-pattern="164-05 backup caller" test/upload.test.mjs` | ✅ | ⬜ pending |
| 164-05-03 | 05 | 5 | FLAKE-03 | T-164-12, T-164-13 | logo caller overflow (cap decided before sniffing) + boundary storing a complete artifact; whole suite green | unit | `d=$(git diff -U0 7a6eb2a4 -- test/upload.test.mjs) && … node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` | ✅ | ⬜ pending |
| 164-06-01 | 06 | 6 | FLAKE-03 | T-164-14, T-164-15 | selector pinned to exactly one case (tests 1 / pass 1) BEFORE slot one; 20 first-attempt slots, no retries; load liveness; ledgers separated | harness | `node "$D" audit selector --name "uploadTooLarge 413" --require-single-match --require-tests 1 --require-pass 1 && node "$D" capture --proof --slots 20 --selector "uploadTooLarge 413" && node "$D" capture --proof-load --concurrency 4 && node "$D" audit proof --require-20-first-attempt --require-no-retries --require-tap-single-case --require-load-liveness --require-ledger-separation` | ❌ W0 | ⬜ pending |
| 164-06-02 | 06 | 6 | FLAKE-03 | T-164-16 | ordinary gate green with unchanged skip multiset; non-vacuous diff gate; proof record sealed as manifest line 1 | regression + seal | `npm test && node "$D" audit seam --require-ordered --require-drain --require-keyed-413 --only-function uploadBinary && node "$D" seal-proof && jq -es --arg h "$H" '.[0].sealedKind=="proof" and .[0].sha256==$h' "$M" && d=$(git diff -U0 7a6eb2a4 -- test/upload.test.mjs) && test -z "$r"` | ✅ | ⬜ pending |

`$D` = `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs`, `$L` = `…/evidence/capture-attempts.jsonl`, `$M` = `…/evidence/164-EVIDENCE-MANIFEST.jsonl`. Long chains are abridged above only where they repeat the growth shape; each plan's `<verify>` block is authoritative.

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Everything below must exist before the wave-1 tracer can run; plan 164-01 Task 1 creates all of it.

- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs` — observer preload (unlink tap, WriteStream events, `http.ServerResponse.prototype.end`)
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/capture-upload.mjs` — join/classify adapter, `requireIdentityComplete()` with the seven sealed fields, redaction guard
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs` — `pin`/`controls`/`capture`/`audit`/`match`/`seal-*` driver (163 pattern), append-only ledgers, budget accounting on `slotConsumed`
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/pins.json` — baseline pins + sealed candidate anchor (driver-written, never hand-edited)
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/evidence/capture-attempts.jsonl` — diagnosis ledger, append-only, controls row first
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl` — proof ledger, first written in plan 164-06 (separate counter)

There is no separate `probe-upload8.mjs` and no `--require-identity-fields` flag: identity completeness is `requireIdentityComplete()`'s seven-field check (`originatingSha`, `ref`, `stage`, `attemptId`, `effectiveLimitMb`, `rejectEmittedStamp`, `responseWrittenStamp`) and is exercised by `selftest identity --require-refusal-per-field`.

*Framework: none to install — node --test is already the project runner, and the driver uses node builtins only.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| D-09 real CI diagnosis dispatch | FLAKE-03 | Requires Actions capacity plus an authorised CI config deviation (checkpoint:decision in plan 164-03); the run cannot be produced by a local command | Authorise `add-dispatch-job`, `reuse-existing-job`, or `defer` at the 164-03 checkpoint; on the executed branch poll the run with `gh` and register the ci row; on `defer` record `ci-deferral` with `sc3Status:"OPEN"` and escalate BLOCKED |
| D-10 mechanism verdict | FLAKE-03 | The verdict is a judgement over the observed CI chronology, not a computed value; it is recorded on the row and re-checked mechanically by `audit diagnosis --require-mechanism-verdict` | Read the CI chronology against the four local classes; record `ordering-sufficient`, or `ordering-insufficient` and stop as BLOCKED |

---

## Validation Sign-Off

- [ ] All 17 tasks have `<automated>` verify or a declared checkpoint
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all ❌ W0 references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s per task gate
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending