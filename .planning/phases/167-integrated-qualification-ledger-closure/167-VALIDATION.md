---
phase: "167"
slug: "integrated-qualification-ledger-closure"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-09"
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
| **Estimated runtime** | ~537 seconds (live baseline: 3426 tests / 3392 pass / 0 fail / 34 skipped, exit 0) |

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
| 167-01-01 | 01 | 1 | QUAL-01 | — | N/A | lint/config | `npx eslint . && npx prettier --check .` | ✅ | ⬜ pending |
| 167-02-01 | 02 | 2 | QUAL-01 | — | N/A | lane requalification (FLK-04) | per lane selector + cohort attestation | ❌ W0 | ⬜ pending |
| 167-02-02 | 02 | 2 | QUAL-01 | — | N/A | lane requalification (WAL-02) | per lane literal recipe | ❌ W0 | ⬜ pending |
| 167-02-03 | 02 | 2 | QUAL-01 | — | N/A | lane requalification (FLK-06) | 167-owned runner, `uploadTooLarge 413` + `--import` preload | ❌ W0 | ⬜ pending |
| 167-03-01 | 03 | 3 | QUAL-01 | — | N/A | ordinary gate | `npm test` + lint + format + build + D-06 attestation check | ✅ | ⬜ pending |
| 167-04-01 | 04 | 4 | QUAL-02 | — | N/A | ledger closure | ledger append-only check + exact-SHA proof greps | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] 167-owned FLK-06 slot runner (requalification driver for lane 3)
- [ ] WAL-02 lane driver (currently literal recipes only)
- [ ] Ledger verification script (append-only / kind / exact-SHA checks)

*Existing node:test infrastructure covers suite-level requirements; Wave 0 fills the three drivers above.*

---

## Manual-Only Verifications

- WAL-02 retirement receipt transcription (owner decision already recorded in `161-EVIDENCE-MANIFEST.jsonl` — transcribe, do not re-ask)
- D89-01 sealed-trigger retirement (owner decision recorded in ledger, per research open question 4)
- D-06 skip-multiset amendment sign-off (−1 `pg matrix` cell / +2 shape-specific cells substitution)
