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
| **Quick run command** | `node --test <touched test files> && npx eslint <touched files> && npx prettier --check <touched files>` (scoped: a repo-wide run inside a parallel wave would read files sibling plans are still writing) |
| **Full suite command** | `npm test` (uninstrumented ordinary gate, normal concurrency) |
| **Estimated runtime** | ~537 seconds (live baseline: 3426 tests / 3392 pass / 0 fail / 34 skipped, exit 0 — re-measured at the seal by 167-10) |

---

## Sampling Rate

- **After every task commit:** Run the quick command over touched files
- **After every plan wave:** Re-run scoped lint/format on the files that wave touched. Do NOT run the ordinary gate per wave — D-07/167-10 run it exactly once, uninstrumented, at the sealed SHA; a mid-phase re-run measures different bytes and manufactures a weaker number
- **Before `/gsd-verify-work`:** Full suite must be green; D-06 attestation must be EMPTY
- **Max feedback latency:** ~540 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 167-01-01 | 01 | 1 | QUAL-01 | T-167-02 | Lint route cannot disable a rule or add a blanket ignore | owner decision + route grep | test -s .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q1.md && grep -q 'Decision:' .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q1.md | ❌ W1 | ⬜ pending |
| 167-01-02 | 01 | 1 | QUAL-01 | T-167-01 | Sealed 162/163/164 modules keep their bytes; only config and dead stores change | lint (scoped) | npx eslint eslint.config.js + the 7 touched modules + route grep | ❌ W1 | ⬜ pending |
| 167-01-03 | 01 | 1 | QUAL-01 | T-167-03 | Both sealed instruments re-attest green; preload change is a dead store only | instrument re-run | node -e receipt-digest check on .planning/phases/167-integrated-qualification-ledger-closure/evidence/hygiene-lint-batch.json | ❌ W1 | ⬜ pending |
| 167-02-01 | 02 | 1 | QUAL-01 | T-167-04 | Formatting lands pre-seal so pinned proof inputs stay stable | format (scoped) | npx prettier --check CHANGELOG.md export/restore.js test/dependencies.test.mjs test/restore-overwrite.test.mjs test/upload.test.mjs | ✅ | ⬜ pending |
| 167-02-02 | 02 | 1 | QUAL-01 | T-167-05 | Compose guard rejects a stale tag and a tagless image | unit (negative cases) | node --test test/compose-config.test.mjs | ✅ | ⬜ pending |
| 167-02-03 | 02 | 1 | QUAL-01 | T-167-05 | Pass-token regression fails against the old compare | unit (negative case) | node --test test/pass-token.test.mjs | ✅ | ⬜ pending |
| 167-03-01 | 03 | 1 | QUAL-01 | T-167-06 | Shared helper keeps canonical SMTP semantics plus a socket error handler | unit | node --check test/helpers/fake-smtp.mjs + export/shape assert | ❌ W1 | ⬜ pending |
| 167-03-02 | 03 | 1 | QUAL-01 | T-167-06 | Nine suites unchanged and green through one helper | unit | node --test (9 suites) + copy-count gate | ✅ | ⬜ pending |
| 167-04-01 | 04 | 2 | QUAL-01 | T-167-07 | DEPLOY prose matches code; OIDC-pinned snippets untouched | doc-sensitive tests | node --test test/oidc-docs.test.mjs test/compose-config.test.mjs | ✅ | ⬜ pending |
| 167-04-02 | 04 | 2 | QUAL-01 | T-167-07 | Carry-list receipt digests are read from disk, not typed | receipt schema | node -e receipt schema + live helper digest match | ❌ W2 | ⬜ pending |
| 167-05-01 | 05 | 2 | QUAL-01 | none | Fixed seven-verb map; unknown verb exits 2; import-safe; dispatch forwards argv verb-included to each target's main | unit | node --test test/qualify-tooling.test.mjs + exit-2 probe + dispatch stub-routing cases | ❌ W2 | ⬜ pending |
| 167-05-02 | 05 | 2 | QUAL-01 | T-167-08 | Seal writes once, pins every executed input, re-asserts drift | unit | node --test test/qualify-tooling.test.mjs + structure assert | ❌ W2 | ⬜ pending |
| 167-06-01 | 06 | 2 | QUAL-01, QUAL-02 | T-167-09 | 20/20 gate refuses 19/20, retries, two-case TAP and foreign kinds; CLI surface pinned; main() uses leading `proof` for aggregate mode | unit (4 negative fixtures) | node --test test/qualify-gate-tools.test.mjs + help greps (require-raw-logs, require-load-liveness, --audit) + main-export import check | ❌ W2 | ⬜ pending |
| 167-06-02 | 06 | 2 | QUAL-02 | T-167-10 | Retirement requires a verbatim trigger, records source, and writes only through the 167 allowlist | unit | node --test test/qualify-gate-tools.test.mjs + usage/source greps | ❌ W2 | ⬜ pending |
| 167-06-03 | 06 | 2 | QUAL-02 | T-167-10 | Ledger verifier proves append-only, path safety and redaction, leaves its input byte-identical, writes only the --out verdict, and drops its leading verify-ledger token | unit (temp files) | node --test test/qualify-gate-tools.test.mjs + input-sha256-unchanged assert + --out verdict keys + main([verb,...]) case | ❌ W2 | ⬜ pending |
| 167-07-01 | 07 | 2 | QUAL-01 | none | FLK-06 requalification vehicle chosen before any slot runs | owner decision | test -s .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q2.md && grep -qi 'Decision:' .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q2.md | ❌ W2 | ⬜ pending |
| 167-07-02 | 07 | 2 | QUAL-01 | T-167-11 | Slot executor spawns argv arrays only; pinned CLI with the per-lane default rows/raw-dir table the consumers read | unit + help | node --test test/qualify-runner.test.mjs + --help greps + proof-wal02/flk04/flk06 default-table greps + main-export check | ❌ W2 | ⬜ pending |
| 167-07-03 | 07 | 2 | QUAL-01 | T-167-12, T-167-13 | Gate verdict from fixed scripts; PG URL env-only; runs only on explicit --run | unit + gate | node --test test/qualify-runner.test.mjs + gate.mjs --help greps (--run, --candidate) | ❌ W2 | ⬜ pending |
| 167-08-01 | 08 | 1 | QUAL-01 | T-167-20 | Contrast tool refuses an undeclared table; DSN never in argv, rows or logs | unit (offline) | node --check + parseDeclaration/scanForSecrets assertions | ❌ W1 | ⬜ pending |
| 167-08-02 | 08 | 1 | QUAL-01 | T-167-20 | Redaction audit fails on a poisoned artifact; --out mandatory only for runs | unit (offline) | node --test test/qualify-contrast.test.mjs | ❌ W1 | ⬜ pending |
| 167-09-01 | 09 | 1 | QUAL-01, QUAL-02 | T-167-23, T-167-24 | Read-only auditor with no child_process import; D89-01 structurally audit-only; pinned --all/--candidate/--out CLI; main() drops its verb | unit | node --check + LANES/auditLane/main assertions + --help greps + sc1-audit.jsonl/audit-only source marks | ❌ W1 | ⬜ pending |
| 167-09-02 | 09 | 1 | QUAL-02 | T-167-23 | Five dishonest slot shapes refused; one clean batch passes; CLI emits both report files | unit + CLI e2e | node --test test/qualify-audit.test.mjs (incl. temp --evidence/--out run) | ❌ W1 | ⬜ pending |
| 167-10-01 | 10 | 3 | QUAL-01 | none | D-06 amended to a named substitution before the gate runs | owner decision | test -s .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q4.md && grep -qiE '^Decision:' .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q4.md | ❌ W3 | ⬜ pending |
| 167-10-02 | 10 | 3 | QUAL-01 | T-167-14 | One-shot seal; every verb resolves before sealing; tree clean | integration | verb-resolution import check + git status --porcelain empty | ❌ W3 | ⬜ pending |
| 167-10-03 | 10 | 3 | QUAL-01 | T-167-15, T-167-16 | Ordinary gate at the sealed SHA; skip multiset named; D-06 attestation EMPTY | full gate | npm run lint / format:check / build / test at the seal + gate row | ❌ W3 | ⬜ pending |
| 167-11-01 | 11 | 4 | QUAL-01 | T-167-17 | FLK-04 20/20 first-attempt at the sealed candidate | lane requalification | seal-candidate --verify-drift + proof-gate --lane flk-04 with the six pinned bars | ❌ W4 | ⬜ pending |
| 167-11-02 | 11 | 4 | QUAL-01 | T-167-18, T-167-19 | FLK-06 20/20 through the 167 runner with preload instrumentation | lane requalification | preload selftest + proof-gate --lane flk-06 + pins.json diff empty | ❌ W4 | ⬜ pending |
| 167-12-01 | 12 | 4 | QUAL-01 | none | Contrast table declared before the first launch | owner decision | test -s .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q3.md with a Runs: line | ❌ W4 | ⬜ pending |
| 167-12-02 | 12 | 4 | QUAL-01 | T-167-21 | WAL-02 80/80 first-attempt in four cohorts; traces stay inside the evidence tree | lane requalification | seal-candidate --verify-drift + proof-gate --lane wal-02 + 4x20 cohort assert | ❌ W4 | ⬜ pending |
| 167-12-03 | 12 | 4 | QUAL-01 | T-167-20 (via 08), T-167-22 | Contrast runs the declared table or records a reasoned not-exercisable; the sealed tool owns the single append (no hand-edit) | batch + audit | contrast.jsonl declaration-before-observation assert + pg-contrast --audit-redaction | ❌ W4 | ⬜ pending |
| 167-13-01 | 13 | 5 | QUAL-01, QUAL-02 | T-167-25 | Four lane verdicts with per-slot evidence; D89-01 audit-only | audit | audit-sc1 --all + 4-lane row assertions | ❌ W5 | ⬜ pending |
| 167-13-02 | 13 | 5 | QUAL-02 | T-167-25 | Proof verdict 120 slots across 3 lanes at the sealed SHA | aggregate | npm run qualify -- proof + proof-verdict row assertions | ❌ W5 | ⬜ pending |
| 167-14-01 | 14 | 6 | QUAL-02 | T-167-26, T-167-27 | Eight-row ledger terminal-honest, with the PG contrast outcome recorded | ledger | 167-DISPOSITION-LEDGER.md row/contrast/link assertions | ❌ W6 | ⬜ pending |
| 167-14-02 | 14 | 6 | QUAL-02 | T-167-28 | Retirements written verbatim with source; ledger append-only against the pre-append prefix | ledger verifier | retirement source assert + verify-ledger + prefix record assert | ❌ W6 | ⬜ pending |
| 167-15-01 | 15 | 7 | QUAL-01, QUAL-02 | T-167-29, T-167-30 | REQUIREMENTS/ROADMAP/MILESTONES amended to 15 plans and no overclaim | doc assertions | node -e requirement/roadmap/milestones assertions | ❌ W7 | ⬜ pending |
| 167-15-02 | 15 | 7 | QUAL-01, QUAL-02 | T-167-31 | Close: drift clean, prefix stable, ledger verified, state recorded | close gate | seal-candidate --verify-drift + verify-ledger + prefix sha256 re-assert | ❌ W7 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 / Wave 1 Prerequisites

Every instrument must exist and be committed BEFORE the seal (plan 167-10, Wave 3). They are all Wave-1 deliverables, not Wave-0 scaffolds:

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