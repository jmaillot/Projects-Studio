---
phase: "167"
slug: "integrated-qualification-ledger-closure"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-09"
revised: "2026-12-09"
---

# Phase 167 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in runner) |
| **Config file** | none — plain `node --test` invocations per task |
| **Quick run command** | `node --test <touched test files> && npm run lint && npx prettier --check <touched files>` |
| **Full suite command** | `npm test` (uninstrumented ordinary gate, normal concurrency) |
| **Estimated runtime** | ~537 seconds (live baseline: 3426 tests / 3392 pass / 0 fail / 34 skipped, exit 0 — re-measured at the seal by 167-10) |

---

## Sampling Rate

- **After every task commit:** Run quick command over touched files
- **After every plan wave:** Run the ordinary gate — `npm test`, lint, format:check, build
- **Before `/gsd-verify-work`:** Full suite must be green; D-06 attestation must be EMPTY
- **Max feedback latency:** ~540 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 167-01-01 | 01 | 1 |01| 1 | QUAL-01 | T-167-02 | Lint route cannot disable a rule or add a blanket ignore | owner decision record + route grep | `test -s decisions/Q1.md` + route grep gate | ❌ W1 | ⬜ pending |
| 167-01-02 | 01 | 1 |01| 1 | QUAL-01 | T-167-01 | Sealed 162/163/164 modules keep their bytes; only config changes | lint | `npx eslint . && npx prettier --check .` | ✅ | ⬜ pending |
| 167-01-03 | 01 | 1 |01| 1 | QUAL-01 | T-167-03 | Both sealed instruments re-attest green, preload dead store only | instrument | `evidence/hygiene-lint-batch.json` digest + audit re-run | ❌ W1 | ⬜ pending |
| 167-02-01 | 02 | 1 |02| 1 | QUAL-01 | T-167-04 | Formatting lands pre-seal so pinned proof inputs stay stable | format | `npm run format:check` | ✅ | ⬜ pending |
| 167-02-02 | 02 | 1 |02| 1 | QUAL-01 | T-167-05 | Compose guard rejects a stale tag and a tagless image | unit (negative cases) | `node --test test/compose-config.test.mjs` | ✅ | ⬜ pending |
| 167-02-03 | 02 | 1 |02| 1 | QUAL-01 | T-167-05 | Pass-token regression fails against the old compare | unit (negative case) | `node --test test/pass-token.test.mjs` | ✅ | ⬜ pending |
| 167-03-01 | 03 | 1 |03| 1 | QUAL-01 | T-167-06 | Shared helper keeps canonical SMTP semantics plus an error handler | unit | `node --test test/helpers/fake-smtp.mjs` shape check | ❌ W1 | ⬜ pending |
| 167-03-02 | 03 | 1 |03| 1 | QUAL-01 | T-167-06 | Nine suites unchanged and green via one helper | unit | `node --test` × 9 suites + copy-count gate | ✅ | ⬜ pending |
| 167-04-01 | 04 | 2 |04| 1 | QUAL-01 | T-167-07 | DEPLOY prose matches code; pinned snippets untouched | doc-sensitive tests | `node --test test/oidc-docs.test.mjs test/compose-config.test.mjs` | ✅ | ⬜ pending |
| 167-04-02 | 04 | 2 |04| 1 | QUAL-01 | T-167-07 | Carry-list receipt digests read from disk, not typed | receipt | `node -e` receipt schema + live digest match | ❌ W2 | ⬜ pending |
| 167-05-01 | 05 | 2 |05| 1 | QUAL-01 | — | Fixed verb map; unknown verb exits 2; import-safe | unit | `node --test test/qualify-tooling.test.mjs` + exit-2 check | ❌ W2 | ⬜ pending |
| 167-05-02 | 05 | 2 |05| 1 | QUAL-01 | T-167-08 | Seal writes once, pins inputs, re-asserts drift | unit | `node --test test/qualify-tooling.test.mjs` + structure check | ❌ W2 | ⬜ pending |
| 167-06-01 | 06 | 2 |06| 1 | QUAL-01, QUAL-02 | T-167-09 | 20/20 gate refuses 19/20, retries, two-case TAP, foreign kinds | unit (4 negative fixtures) | `node --test test/qualify-gate-tools.test.mjs` | ❌ W2 | ⬜ pending |
| 167-06-02 | 06 | 2 |06| 1 | QUAL-02 | T-167-10 | Retirement requires a verbatim trigger and a local allowlist | unit | `node --test test/qualify-gate-tools.test.mjs` + usage grep | ❌ W2 | ⬜ pending |
| 167-06-03 | 06 | 2 |06| 1 | QUAL-02 | T-167-10 | Ledger verifier proves append-only, path safety, redaction | unit (temp files) | `node --test test/qualify-gate-tools.test.mjs` + no-write assert | ❌ W2 | ⬜ pending |
| 167-07-01 | 07 | 2 |07| 1 | QUAL-01 | — | FLK-06 requalification vehicle chosen before any slot runs | owner decision record | `test -s decisions/Q2.md` | ❌ W2 | ⬜ pending |
| 167-07-02 | 07 | 2 |07| 1 | QUAL-01 | T-167-11 | Slot executor spawns argv arrays only, one lane per adapter | unit | `node --test test/qualify-runner.test.mjs` | ❌ W2 | ⬜ pending |
| 167-07-03 | 07 | 2 |07| 1 | QUAL-01 | T-167-12, T-167-13 | Gate verdict from fixed scripts; PG URL env-only | unit + gate | `node --test test/qualify-runner.test.mjs` + `gate --help` | ❌ W2 | ⬜ pending |
| 167-08-01 | 08 | 1 |08| 1 | QUAL-01 | T-167-20 | Contrast tool refuses an undeclared table; DSN never in argv/rows/logs | unit (offline) | `node --test test/qualify-contrast.test.mjs` | ❌ W1 | ⬜ pending |
| 167-08-02 | 08 | 1 |08| 1 | QUAL-01 | T-167-20 | Redaction audit fails on a poisoned artifact | unit (offline) | `node --test test/qualify-contrast.test.mjs` + lint | ❌ W1 | ⬜ pending |
| 167-09-01 | 09 | 1 |09| 1 | QUAL-01, QUAL-02 | T-167-23, T-167-24 | Read-only auditor; D89-01 structurally audit-only | unit | `node --test test/qualify-audit.test.mjs` + no-spawn assert | ❌ W1 | ⬜ pending |
| 167-09-02 | 09 | 1 |09| 1 | QUAL-02 | T-167-23 | Five dishonest slot shapes refused; one clean batch passes | unit | `node --test test/qualify-audit.test.mjs` + lint | ❌ W1 | ⬜ pending |
| 167-10-01 | 10 | 3 |10| 2 | QUAL-01 | — | D-06 amended to a named substitution before the gate runs | owner decision record | `test -s decisions/Q4.md` | ❌ W3 | ⬜ pending |
| 167-10-02 | 10 | 3 |10| 2 | QUAL-01 | T-167-14 | One-shot seal; every verb resolves before sealing; tree clean | integration | verb-resolution import check + `git status --porcelain` empty | ❌ W3 | ⬜ pending |
| 167-10-03 | 10 | 3 |10| 2 | QUAL-01 | T-167-15, T-167-16 | Ordinary gate at the sealed SHA; skip multiset named; D-06 EMPTY | full gate | `npm test` + lint + format + build at the seal | ❌ W3 | ⬜ pending |
| 167-11-01 | 11 | 4 |11| 3 | QUAL-01 | T-167-17 | FLK-04 20/20 first-attempt at the sealed candidate | lane requalification | per-slot selector + cohort attestation | ❌ W4 | ⬜ pending |
| 167-11-02 | 11 | 4 |11| 3 | QUAL-01 | T-167-18, T-167-19 | FLK-06 20/20 through the 167 runner with preload instrumentation | lane requalification | `uploadTooLarge 413` + `--import` preload, 20 slots | ❌ W4 | ⬜ pending |
| 167-12-01 | 12 | 4 |12| 3 | QUAL-01 | — | Contrast table declared before the first launch | owner decision record | `test -s decisions/Q3.md` with `Runs:` line | ❌ W4 | ⬜ pending |
| 167-12-02 | 12 | 4 |12| 3 | QUAL-01 | T-167-21 | WAL-02 80/80 first-attempt in four cohorts | lane requalification | per-cohort 20-slot counts + identity operands | ❌ W4 | ⬜ pending |
| 167-12-03 | 12 | 4 |12| 3 | QUAL-01 | T-167-20 (via 08), T-167-22 | Contrast runs declared table or records not-exercisable; no leak | batch + audit | `pg-contrast.mjs` run + `--audit-redaction` exit 0 | ❌ W4 | ⬜ pending |
| 167-13-01 | 13 | 5 |13| 4 | QUAL-01, QUAL-02 | T-167-25 | Four lane verdicts with per-slot evidence; D89 audit-only | audit | `audit-sc1.mjs --all` + 4-lane row assertions | ❌ W5 | ⬜ pending |
| 167-13-02 | 13 | 5 |13| 4 | QUAL-02 | T-167-25 | Proof verdict 120 slots / 3 lanes at the sealed SHA | aggregate | `npm run qualify -- proof` + verdict row assertions | ❌ W5 | ⬜ pending |
| 167-14-01 | 14 | 6 |14| 5 | QUAL-02 | T-167-26, T-167-27 | Eight-row ledger terminal-honest with exact-SHA citations | ledger | `167-DISPOSITION-LEDGER.md` row/digest check | ❌ W6 | ⬜ pending |
| 167-14-02 | 14 | 6 |14| 5 | QUAL-02 | T-167-28 | Retirements written verbatim; ledger append-only | ledger verifier | `node scripts/qualify/verify-ledger.mjs` | ❌ W6 | ⬜ pending |
| 167-15-01 | 15 | 7 |15| 6 | QUAL-01, QUAL-02 | T-167-29, T-167-30 | REQUIREMENTS/ROADMAP/MILESTONES amended, no overclaim | doc assertions | scoped `Edit` diff review + `git diff --stat` | ❌ W7 | ⬜ pending |
| 167-15-02 | 15 | 7 |15| 6 | QUAL-01, QUAL-02 | T-167-31 | Close: drift clean, ledger verified, state recorded | close gate | `seal-candidate --verify-drift` + `verify-ledger` | ❌ W7 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 / Wave 1 Prerequisites

Every instrument must exist and be committed BEFORE the seal (plan 167-10, Wave 2). They are all Wave-1 deliverables, not Wave-0 scaffolds:

- [ ] `scripts/qualify.mjs` verb map + `seal-candidate.mjs` (167-05)
- [ ] `proof-gate.mjs` + `retire.mjs` + `verify-ledger.mjs` (167-06)
- [ ] `lane-runner.mjs` + `gate.mjs` (167-07)
- [ ] `pg-contrast.mjs` + its offline test (167-08)
- [ ] `audit-sc1.mjs` + its offline test (167-09)
- [ ] shared `test/helpers/fake-smtp.mjs` (167-03)
- [ ] lint route + format batch + DEPLOY corrections (167-01, 167-02, 167-04)

*A non-planning edit after the seal fails `git diff --exit-code <sealSha> HEAD -- . ':!.planning'`, so the whole instrument set ships first.*

---

## Manual-Only Verifications

- WAL-02 retirement receipt transcription (owner decision already recorded in `161-EVIDENCE-MANIFEST.jsonl` — transcribe, do not re-ask)
- D89-01 sealed-trigger retirement (owner decision recorded in ledger, per research open question 4)
- D-06 skip-multiset amendment sign-off (−1 `pg matrix` cell / +2 shape-specific cells substitution)
- Q1/Q2/Q3/Q4 owner declarations (lint route, FLK-06 vehicle, PG contrast table, D-06 amendment) — each is a blocking checkpoint in plans 01, 07, 12, 10 respectively