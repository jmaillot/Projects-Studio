---
phase: "177"
slug: "evidence-re-seal-housekeeping"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-12"
---

# Phase 177 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in), no config file |
| **Config file** | none — invoked directly (`package.json` scripts) |
| **Quick run command** | `node --test test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` (~20 s; the L2 recipe) |
| **Full suite command** | `npm test` → `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (~576 s at HEAD) |
| **Lint command** | `npx eslint .` (expect exit 0, no output) |
| **Estimated runtime** | quick ~20 s; full ~576 s; FLK-03 hunt ≈11 min (13 cells, run once) |

---

## Sampling Rate

- **After every task commit:** the task's own textual/command gate (each plan's `<verify>`), plus `git status --porcelain .planning/milestones/` (must stay empty — archive untouched)
- **After every plan wave:** FLK-03 audit validator during the hunt wave; `npx eslint .planning/phases/177-evidence-re-seal-housekeeping/` to keep new `.mjs` clean; `npx eslint .` once, last, at the tree holding every new `.mjs` (SEAL-03 measurement)
- **Before `/gsd-verify-work`:** zero-byte diff empty + archive clean + seeds assertion + all five records present and grep-able
- **Max feedback latency:** ~60 s (per-task gates); full suite NOT used as a phase gate — the hunt's L1 cell already is the full suite
- **Important:** measure `npx eslint .` LAST, at the SHA holding every new `.mjs` (eslint lints `.planning/**/*.mjs` by explicit declaration — new validators join the SEAL-03 measurement and Phase 178's gate lint leg)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 177-01-01 | 01 | 1 | REOPEN-01 | T-177-04/05/06 | evidence integrity: predecl precedes evidence | command + textual | `node .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs \| grep -q AUDIT_HUNT_OK` + SC5 ordering one-liner | ❌ W0 | ⬜ pending |
| 177-01-02 | 01 | 1 | REOPEN-01 | T-177-04/05/06 | ledger close: the 12 remaining predeclared cells appended, validator gate green | command + textual | `node .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs \| grep -q AUDIT_HUNT_OK` + all 13 cells / 26 ledger rows present | ❌ W0 | ⬜ pending |
| 177-01-03 | 01 | 1 | REOPEN-01 | — | verdict cites binary enum + trigger verbatim, no third branch | textual | `grep -F 'terminal bounded negative' 177-FLK03-DISPOSITION.md` + `grep -F 'No third verdict' 177-PREDECLARATION.md` + `grep -F 'EADDRINUSE' …` | ❌ W0 | ⬜ pending |
| 177-02-01 | 02 | 2 | REOPEN-02 | — | closure cites owner string, consumed trigger, joined digest, terminal outcome, no-attempt | textual | `grep -qF 'reopen NOT authorized; verdict stands terminal-unmet' 177-D89-01-CLOSURE.md && grep -qF 'faad086c…' … && grep -qiE 'manufactures? no attempt\|no attempt (was )?manufactured' …` | ❌ W0 | ⬜ pending |
| 177-02-02 | 02 | 2 | SEAL-01 | — | seeds/ empty or all rows dispositioned; each row names a landing | command + textual | `test ! -d .planning/seeds \|\| test -z "$(ls -A .planning/seeds)"` + `grep -c '^| \`' 177-SEED-RETIREMENT.md` | ❌ W0 | ⬜ pending |
| 177-03-01/02 | 03 | 2 | SEAL-02 | — | 4 wiki items re-measured; file:line + SHA + timestamp ordering | textual | `grep -c 'src/core/wiki-site.js:76\|wiki-search-empty\|wiki-breadcrumbs\|e2e/wiki.spec.mjs' 177-RESEAL-RECORD.md`; predecl < observed timestamps | ❌ W0 | ⬜ pending |
| 177-03-02 | 03 | 2 | SEAL-03 | — | measured `npx eslint .` exit 0 at cited SHA | command | `npx eslint . > /tmp/opencode/177-eslint.log 2>&1; echo $?` → `0`, log empty; SHA grepped into record | ❌ W0 | ⬜ pending |
| 177-04-01 | 04 | 3 | SC5 | — | zero product/test bytes, archive untouched | command | zero-byte + archive block (Research §Code Examples), empty outputs pasted | ✅ (command-only) | ⬜ pending |
| 177-04-02 | 04 | 3 | REOPEN-01, REOPEN-02, SEAL-01, SEAL-02, SEAL-03 | T-177-16 | bookkeeping close: 5 requirements Complete, ROADMAP 4/4 in place + phase-list tick, STATE coherent at Phase 178 | textual (node gate) | `node -e` BOOKKEEPING_OK gate from 177-04 Task 2 `<automated>` | ✅ (textual) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `177-PREDECLARATION.md` — must exist and be committed *before* any cell spawns (the ordering gate depends on it)
- [ ] `177-evidence/diagnostics/flk03-audit.mjs` — validator (copy of 174's, `LEDGER` path re-pointed, lint-clean)
- [ ] `177-evidence/hunt.jsonl` — created empty/append-only by the driver
- [ ] `177-evidence/177-EVIDENCE-MANIFEST.jsonl` — `candidate-pin` row first (SHA + seam hashes), before the hunt
- [ ] `177-RESEAL-RECORD.md` — predeclaration block committed before the wiki greps and the eslint run
- [ ] `177-SEED-RETIREMENT.md` — needed before `git rm` so no knowledge is lost if the plan aborts mid-way

*Existing infrastructure (`node:test`, eslint, prettier) covers everything else.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | — | All phase behaviors have automated verification. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60 s per task gate
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
