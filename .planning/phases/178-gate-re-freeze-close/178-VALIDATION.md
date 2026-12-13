---
phase: "178"
slug: "gate-re-freeze-close"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-13"
---

# Phase 178 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (built-in, Node 24), `--test-concurrency=2 --test-timeout=120000` |
| **Config file** | none — the runner is the `test` script in `package.json:21` |
| **Quick run command** | `node --test test/release-identity.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~1 s quick / ~576 s full (full suite runs exactly ONCE, inside the gate) |

---

## Sampling Rate

- **After every task commit:** Run the task's own `<automated>` verify
- **After every plan wave:** Run `node --test test/release-identity.test.mjs` (fast identity gate)
- **Before `/gsd-verify-work`:** Full suite must be green (the gate run itself is the once-per-close full suite)
- **Max feedback latency:** ~5 s (quick command)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 178-01-01 | 01 | 1 | QUAL-04 (SC4) | T-178-01, T-178-02 | hardened validator refuses seven history-rewrite/fail-open forgeries and accepts the real 13-cell ledger | integration (validator) | seven forged trees must exit 1 with named messages; real ledger exits 0 `AUDIT_HUNT_OK`; `hunt.jsonl` sha `7e9f676d…` unchanged | ✅ validator + ledger exist; fixtures built by the task | ⬜ pending |
| 178-01-02 | 01 | 1 | QUAL-04 (SC4) | T-178-04 | every 177 review row reaches a terminal disposition; the false archival claim is scoped | smoke | zero open rows + `fixed` cells for MAJ-01/02/03, MIN-03/04 + `Deviation.*cecaa535` | ✅ record exists | ⬜ pending |
| 178-01-03 | 01 | 1 | QUAL-04 (SC4) | T-178-05 | SC4 counts recorded from executed commands, no non-`.planning` byte moved | smoke | `178-PREFLIGHT.md` section grep + `git diff --name-only 916d1d0a HEAD -- . ':!.planning'` empty | ❌ W0 — authored by this task | ⬜ pending |
| 178-02-01 | 02 | 2 | QUAL-04 (SC2) | T-178-06 | five identity surfaces agree at 3.28.0 in one commit, zero relative CHANGELOG links | unit | `node --test test/release-identity.test.mjs` + both lockfile version fields + commit file-set assertion | ✅ exists (literal edited in the same commit) | ⬜ pending |
| 178-02-02 | 02 | 2 | QUAL-04 (SC1) | T-178-07, T-178-08 | prediction derived per file at the candidate and committed before the run; allowance lines byte-identical to the archived 175 set | integration (derivation) | per-file `node --test <file>` counts feed the quadruple; digest recomputed from the sealed 33-name reference + allowance; candidate→HEAD non-`.planning` diff empty | ❌ W0 — `178-PREDECLARATION.md`, `evidence/skip-allowance.txt`, `COVERAGE.md` authored by this task | ⬜ pending |
| 178-02-03 | 02 | 2 | QUAL-04 (SC1) | T-178-09 | the gate runs exactly once and the single row matches the prediction on every axis | integration (instrument) | `node scripts/qualify/gate.mjs --run …` + manifest-row assertion (`exitCode 0`, `allGreen`, D-06 `EMPTY`, allowance +2/−1, 8 rawDigests, quadruple == predicted, digest cited) + sealed-listing `cmp` | ✅ instrument exists; row assertions in the task | ⬜ pending |
| 178-03-01 | 03 | 3 | QUAL-04 (SC2, SC4) | T-178-13 | house standard rewritten to the OBSERVED quadruple from one source; SC4 recorded with counted evidence | smoke | STATE carries the row's quadruple/candidate/digest; REQUIREMENTS 9/9 with 0 unchecked; rendered receipt unchanged | ✅ sources exist | ⬜ pending |
| 178-03-02 | 03 | 3 | QUAL-04 (SC3) | T-178-11, T-178-12 | owner authorizes publish after seeing the measured quadruple | checkpoint | `human-check` — no `<automated>` (blocking-human gate) | ✅ n/a | ⬜ pending |
| 178-03-03 | 03 | 3 | QUAL-04 (SC3) | T-178-11, T-178-12 | tag is annotated, unique, on the measured candidate, pushed after the branch, remote object id equal | smoke | pre-tag chain + `git ls-remote --tags origin v3.28.0` object comparison | ✅ precedent 175-03 | ⬜ pending |
| 178-04-01 | 04 | 4 | QUAL-04 (SC3) | T-178-15 | publish verdict captured from the TAG-triggered run (never by recency) and recorded verbatim | integration (`gh`) | `gh run list --json headBranch` filtered on `v3.28.0` + `gh run view <id> --json jobs` where `docker-publish` is `success` | ✅ `gh` available | ⬜ pending |
| 178-04-02 | 04 | 4 | QUAL-04 (SC4) | T-178-17 | ROADMAP and STATE closed consistently (4/4 plans, 3/3 phases, 14/14 plans) | smoke | ROADMAP checkbox/progress row + STATE frontmatter assertions | ✅ sources exist | ⬜ pending |
| 178-04-03 | 04 | 4 | QUAL-04 (SC3, SC4) | T-178-16, T-178-18 | nothing moved a byte after the freeze; tag integrity re-proved; audit-open empty by count | integration (attestation) | non-`.planning` diff and log empty since the candidate; tag resolves/unique/remote-identical; ledger greps | ✅ ledger + tag exist by then | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Manifest-row assertion for the gate task — authored in `178-02` task 3 (175-02's node snippet adapted: quadruple compared to the predeclaration, digest checked against the derived value, allowance/rawDigests/hygiene asserted).
- [x] `178-PREDECLARATION.md` — authored and committed by `178-02` task 2 BEFORE the run.
- [x] `evidence/skip-allowance.txt` — three ± lines copied byte-identically + a 178-pointed header (`178-02` task 2).
- [x] `178-GATE.md` receipt — **rendered by the instrument** via `--receipt` (`178-02` task 3), never hand-written; verdict appended only below it.
- [x] `v3.28-CLOSURE-RECORD.md` — `178-04` task 1 (D-23).
- [x] SC4 verification block — `178-01` task 3 (`178-PREFLIGHT.md`) plus `178-03` task 1 (appended `## SC4`). Open Question 1 resolved by the scoped reading: the named ledgers are 167 (`TERMINAL`, eight items), 175 (`open: 0` / `total: 11`), 177 (zero open rows after `178-01`), and REQUIREMENTS (9/9, zero unchecked, coverage line corrected from the inherited 10/10).
- No framework install needed.

*Existing infrastructure covers the framework itself.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| docker-publish run conclusion | QUAL-04 (SC3) | CI result lives outside the repo | `gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion` → select the run with `headBranch == v3.28.0` (tag-triggered, never by recency — ci.yml fires on both main and tags) → record verbatim |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < ~5 s (per-task)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
