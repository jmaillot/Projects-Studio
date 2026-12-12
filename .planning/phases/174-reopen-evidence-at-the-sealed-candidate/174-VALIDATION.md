---
phase: "174"
slug: "reopen-evidence-at-the-sealed-candidate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-12"
---

# Phase 174 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in) — project baseline `npm test` is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| **Config file** | none (harness is the CLI) |
| **Quick run command** | `git status --porcelain .planning/milestones/` (archive-untouched — must be empty) |
| **Full suite command** | `npm test` (only if the **fix route** lands a new regression case; otherwise not run in 174 — it belongs to Phase 175's gate) |
| **Estimated runtime** | ~5 seconds (quick); full suite per baseline if the fix route fires |

---

## Sampling Rate

- **After every task commit:** Run `git status --porcelain .planning/milestones/` (must stay empty) + the phase-local ledger audit (once `hunt.jsonl` exists)
- **After every plan wave:** Full manifest integrity check — intent count = outcome count = budget count; no retry markers; unique `(cohort, slot)`
- **Before `/gsd-verify-work`:** Both dispositions written (or, on the red-captured branch, `174-FLK03-OPEN-FINDINGS.md` with no verdict and SC-2/SC-3 recorded unmet); `git status .planning/milestones/` empty; `GSD_QUALIFY_EVIDENCE_ROOT` set on every recorded invocation; no product/test-byte diff
- **Max feedback latency:** ~10 seconds (quick checks)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 174-01-01 | 174-01 | 1 | QUAL-02 | T-174-01 | Fresh owner authorization recorded verbatim before any launch | artifact/assertion | `grep -F 'Authorize — 13-slot budget' 174-OWNER-AUTH.md` + manifest `kind=owner-auth` row | ❌ W0 | ⬜ pending |
| 174-01-02 | 174-01 | 1 | QUAL-02 | T-174-02 | Predeclaration timestamped before first launch; candidate pin recorded | artifact/assertion | `test -f 174-PREDECLARATION.md` + manifest `kind=candidate-pin` row | ❌ W0 | ⬜ pending |
| 174-01-03 | 174-01 | 1 | QUAL-02 | T-174-03 | Preflight: env inventory, raw root outside git, pre-run archive snapshot empty | git-status + assertion | `git status --porcelain .planning/milestones/` empty + `/tmp/opencode` writable | ❌ W0 | ⬜ pending |
| 174-02-01 | 174-02 | 2 | QUAL-02 | T-174-04/05 | Read-only validator exists, lint-clean, does not join `test/*.test.mjs` | node --check + run | `node --check diagnostics/flk03-audit.mjs && node diagnostics/flk03-audit.mjs` | ❌ W0 | ⬜ pending |
| 174-02-02 | 174-02 | 2 | QUAL-02 | T-174-05/06 | Every slot recorded; no retry markers; no dup `(cohort,slot)`; no dropped column; intent=outcome≤13; predeclaration predates first hunt-intent | assertion over `hunt.jsonl` | `node diagnostics/flk03-audit.mjs \| grep AUDIT_HUNT_OK` + ledger + SC-1 ordering assertion | ❌ W0 | ⬜ pending |
| 174-03-01 | 174-03 | 3 | QUAL-02 | T-174-08 | Red-capture gate recorded as an explicit boolean; a captured red writes no verdict | assertion | manifest `kind=red-capture-gate` row with boolean `qualifyingRed` | ❌ W0 | ⬜ pending |
| 174-03-02 | 174-03 | 3 | QUAL-02 | T-174-07/08 | Exactly one verdict, valid honest-outcome enum, gated in BOTH directions by the gate row | artifact + assertion | exactly one `Verdict:` line; negative ⇒ `qualifyingRed === false`; fix ⇒ real commit + tracked case | ❌ W0 | ⬜ pending |
| 174-03-02 | 174-03 | 3 | QUAL-02 | T-174-07 | Trigger §5 preserved verbatim (negative route) / real artifacts (fix route) | textual identity | `diff` quoted block against `162-DISPOSITION.md:79-85` (identical) | ❌ W0 | ⬜ pending |
| 174-03-03 | 174-03 | 3 | QUAL-03 | T-174-09 | D89-01 record cites 2026-12-10 decision + `faad086c…` join + no attempt | textual | `grep -F 'faad086c…' 174-D89-01-DISPOSITION.md && grep -F 'reopen NOT authorized; verdict stands terminal-unmet' …` | ❌ W0 | ⬜ pending |
| 174-04-01 | 174-04 | 4 | QUAL-02 | T-174-11/12/13 | Archive untouched (pre/post); bytes neutral vs candidate pin; no recorded `--allow-archive-write` | git-status + git-diff + grep | `git diff --quiet <candidate-pin> -- server.js src export mcp.js test/ package.json` + empty `git status --porcelain .planning/milestones/` + manifest/ledger flag grep | ✅ command exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `174-OWNER-AUTH.md` — owner authorization record (174-01 Task 1, blocking-human)
- [ ] `174-PREDECLARATION.md` — timestamped budget + admissibility (174-01 Task 2, before any launch)
- [ ] `174-PREFLIGHT.md` — env inventory + pre-run `git status` snapshot (174-01 Task 3; post snapshot appended by 174-04 Task 1)
- [ ] `evidence/hunt.jsonl` + `diagnostics/flk03-audit.mjs` (phase-local audit under `diagnostics/`, never `test/`) — Wave 2 (174-02); covers QUAL-02 slot recording
- [ ] `174-FLK03-DISPOSITION.md` — Wave 3 (174-03 Task 2); covers QUAL-02 verdict. On the red-captured branch this is replaced by `174-FLK03-OPEN-FINDINGS.md` (Task 1) with no verdict
- [ ] `174-D89-01-DISPOSITION.md` — Wave 3 (174-03 Task 3); covers QUAL-03

*Phase 174 is evidence-only (zero byte movement): the "tests" are assertion-shell checks that the evidence discipline held, not product unit tests.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| FLK-03 verdict outcome | QUAL-02 | Inherently a coin-flip — the plan must accept either honest outcome; the process is automated, the outcome is evidence | Confirm the disposition states exactly one verdict and which honest outcome it is — or, if a qualifying red was captured with no authorized fix, that no verdict was written and the open finding records SC-2/SC-3 unmet |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < ~10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

---

## Validation Audit 2026-12-12

Nyquist audit of the Per-Task Verification Map (sealed-milestone constraints honored: no test/impl/evidence file created, modified or deleted; read-only spot-checks only; no writing probes re-run).

### Classification (10 rows)

| Task ID | Requirement | Classification | Evidence command re-run 2026-12-12 (read-only) | Result |
|---------|-------------|----------------|------------------------------------------------|--------|
| 174-01-01 | QUAL-02 — verbatim owner authorization pre-launch | COVERED | `grep -F 'Authorize — 13-slot budget' 174-OWNER-AUTH.md` + `grep -cF 'owner-auth'` manifest | 2 hits + 1 row — green (VERIFICATION truth #4) |
| 174-01-02 | QUAL-02 — timestamped predeclaration, candidate pin | COVERED | `test -f 174-PREDECLARATION.md` + manifest `candidate-pin` row | green; `authoredAt 07:56:27Z` < first rerun intent `09:03:36.859Z` (SC-1) |
| 174-01-03 | QUAL-02 — preflight, archive pre-snapshot empty | COVERED | `git status --porcelain .planning/milestones/` + preflight existence + `/tmp/opencode` writable | ARCHIVE_EMPTY / PREFLIGHT_EXISTS / TMP_WRITABLE — green |
| 174-02-01 | QUAL-02 — read-only validator, lint-clean, outside `test/` | COVERED | `node --check diagnostics/flk03-audit.mjs && node diagnostics/flk03-audit.mjs` | SYNTAX_OK, exit 0, `AUDIT_HUNT_OK`, slots loaded 2/2 isolates 11/11 (truth #16) |
| 174-02-02 | QUAL-02 — every slot recorded, no retries, no dup, SC-1 ordering | COVERED | `AUDIT_HUNT_OK` (exit 0) + ledger assertion `LEDGER_OK intents=13 outcomes=13 sc1=…<…` (rerun ledger) + `hunt-complete` manifest row | green (re-verification Gap-1 checks 1.1–1.14) |
| 174-03-01 | QUAL-02 — explicit boolean red-capture gate | COVERED | node assertion over manifest rows | `RED_CAPTURE_GATE_OK qualifyingRed=false` — green |
| 174-03-02 | QUAL-02 — exactly one enum verdict, gate-gated both directions | COVERED | `grep -rn '^Verdict:'` phase dir + gate assertion | exactly 1 hit (`174-FLK03-DISPOSITION.md:21: Verdict: terminal bounded negative`); gate false — green |
| 174-03-02 | QUAL-02 — trigger preserved verbatim | COVERED | `diff <(sed -n '79,85p' 162-DISPOSITION.md) <(grep -A6 '^> Any' 174-FLK03-DISPOSITION.md)` | silent, exit 0 — TRIGGER_VERBATIM |
| 174-03-03 | QUAL-03 — D89-01 record: decision + `faad086c…` join + no attempt | COVERED | 3 greps over `174-D89-01-DISPOSITION.md` + manifest `d89-01-record` row | 1/1/1 — green (join digest independently recomputed at verification) |
| 174-04-01 | QUAL-02 — archive untouched, bytes neutral vs pin, no `--allow-archive-write` | COVERED (WARNING: time-scoped) | `git status --porcelain .planning/milestones/` + scoped `git diff --quiet <pin> -- server.js src export mcp.js test/ package.json` + flag grep | archive empty live; no `--allow-archive-write` anywhere in manifest; byte-neutrality proven at phase-close HEAD `cd65cdc1` (VERIFICATION truth #17 + regression table). At the current post-milestone HEAD `3ebbbd9c` (v3.27.0) the pin-scoped diff legitimately shows 7 files of *later tagged milestone work* — this is the expected shelf-life of a pin-relative byte-neutrality proof, not a phase-174 failure; working tree clean |

### Verdict

- **10/10 rows COVERED** — every task has an automated evidence/probe command that was executed and ran green (live re-run 2026-12-12 or green result cited in 174-VERIFICATION.md, 18/18).
- All evidence-backed; no MISSING, no PARTIAL. No test generation was performed (post-seal byte freeze).
- `nyquist_compliant: true` set in frontmatter. Sign-off checkboxes below marked accordingly.

### Sign-Off (completed 2026-12-12)

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < ~10s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated (nyquist audit, 2026-12-12)
