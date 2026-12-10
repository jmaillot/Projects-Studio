# Phase 166 — Plan Verification Report (goal-backward, pre-execution)

**Verified:** 2026-12-08
**Plans checked:** 3 (166-01, 166-02, 166-03)
**Verdict:** ISSUES FOUND — 0 blocker(s), 4 warning(s), 2 info. No structural rework required; warnings should be fixed before `/gsd-execute-phase 166`.

---

## Dimension Summary

| Dimension | Result |
|---|---|
| 1. Requirement coverage | PASS — all 6 requirement IDs claimed and traced to tasks |
| 2. Task completeness | PASS — every `auto`/`tdd` task has files/action/verify/done |
| 3. Dependency correctness | PASS — 3 plans, all `depends_on: []`, wave 1, no cycles, no forward refs |
| 3b. Undeclared/temporal coupling | PASS — no file overlap between plans (server.js / driver.mjs / docs+compose+seeds are disjoint); no shared mutable resource written by one plan and read by another |
| 4. Key links planned | PASS — helper↔5 guards, restructure↔existing tests, mailer↔test, compose↔compose-config test all wired in actions |
| 5. Scope sanity | PASS — tasks 3/2/3 (≤3 each), files 2/1/6 (≤8 each); estimates 65k/40k/60k tokens, confidence low (no completed-phase actuals yet — treat as uncalibrated, not precise) |
| 6. must_haves derivation | PASS — truths are user/behavior-observable (rejection behavior preserved, suite baseline held, census clean, seed shipped) |
| 7. Context compliance | PASS — D-01…D-10 each trace to at least one task action (D-01/D-02→02-T1/T2; D-03/04/05→01-T1/T2/T3; D-06/D-07→03-T2; D-08/D-09→03-T3; D-10 throughout). No deferred ideas included (none exist) |
| 7b. Scope reduction | PASS — no "v1"/"static"/"stub" language; verify-only items are verify-only **by user decision** (D-06/D-08/D-10), not silent reduction |
| 7c. Architectural tier | PASS — timing-safe compares and claimsEligible both land in API/Backend (server.js) per Responsibility Map; docs in DEPLOY.md; seeds in planning artifacts |
| 8. Nyquist (8a–8f) | PASS — every runnable `<automated>` has a `<fails_when>` sibling (8f); Wave 0 gaps from VALIDATION.md (passTokenOk unit test, MAIL_REPLY_TO behavior test, compose scope check) are all covered as tasks |
| 9. Cross-plan data contracts | PASS — no shared data pipelines between plans |
| 10. AGENTS.md compliance | PASS — no new packages (zero-dependency house rule), no retry masking, verify-before-invent honored (all values live-measured), DEPLOY.md update is itself a phase deliverable |
| 11. Research resolution | WARNING — `## Open Questions` lacks `(RESOLVED)` marker (see W-3) |
| 12. Pattern compliance | PASS — plan actions cite in-repo analogs explicitly (server.js:1285-1291 timingSafeHex, 8056-8067 sha256 compare, test/email-outbox style) |
| Verify command format sanity | WARNING ×2 (W-1, W-4) |
| Verify command path resolvability | PASS — every named test file live-verified to exist: `test/pass-token.test.mjs` (new, created by Task 1), `due-reminders`, `webhook-routes`, `webhook-delivery`, `email-outbox`, `backup-scheduler`, `restore-overwrite`, `compose-config` all present; `docs/DEPLOY.md` and `docker-compose.yml` exist; `e2e/` exists so the D-08 pathspec resolves |

## Requirement Coverage

| Requirement | Plan | Tasks | Status |
|---|---|---|---|
| HARD-01 (suppress-pattern + D-02 guard) | 02 | 1, 2 | COVERED |
| HARD-02 (claimsEligible, D-03) | 01 | 3 | COVERED |
| HARD-03 (5 timing-safe routes, D-04/D-05) | 01 | 1, 2 | COVERED |
| DEBT-01 (MAIL_REPLY_TO + compose, D-06/D-07) | 03 | 1, 2 | COVERED |
| DEBT-02 (oidcMode census, D-08) | 03 | 3 | COVERED (verify-only per decision) |
| DEBT-03 (seed reconciliation, D-09) | 03 | 3 | COVERED |

All 5 ROADMAP success criteria map to plan must_haves; SC1's "archived driver preserved" is honored via D-01's Git-history + SHA-receipt interpretation, and SC3's `oidc-clock`/`restore-probe` exclusions are explicitly restated in 01-T2's action.

## Live Measurements (#1480 / #2401)

- `git grep -n -w oidcMode -- src test e2e` pathspec: **`e2e/` exists** (spec files present) — RESEARCH Open Question 1 is resolved in reality; the plan's fallback command is harmless either way.
- `.planning/seeds/` contains **6 files** (not 8): SEED-261119, SEED-261130, SEED-261203-09i, SEED-261203-7kp, backup-restore-operators, super-admin-console-role-first-listing. RESEARCH's "8 seed files / other 7 consistent / plus 2 more" prose is stale. The plan's sweep command (`grep -H "^status:" .planning/seeds/*.md`) is glob-based and self-correcting, so this does not break execution — but see W-2.
- `npx prettier --write <file> --check` (prettier 3.10.x, the repo's pinned major): **does not error, and actually rewrites the file** ("Code style issues fixed") while reporting check results — see W-1.
- All test files named in `<automated>` commands exist in `test/` (the `test/reminder*.test.mjs` glob from VALIDATION.md does NOT exist, but no plan uses it — plan 01 correctly uses `test/due-reminders.test.mjs`).

---

## Warnings — these properties should hold

**W-1. [verify_command_format] Every `<automated>` verify separates pass from fail without mutating the tree it claims to check**
- Plan: 166-01, Task 3
- Evidence: `<automated>` runs `npm run format -- --check`, which expands to `prettier --write . --check`. Live-measured on prettier 3.10: this does **not** fail on unformatted code the way a pure check would, and it **rewrites files repo-wide** as a side effect (`.`). A "verify" that mutates every file in the repo can (a) silently reformat unrelated files into the task's commit, and (b) still exit 0 while reporting issues, weakening pass/fail separation.
- Example fix (non-binding): replace with `npx prettier --check server.js` (or `prettier --list-different .`) so the verify is read-only and fails on unformatted files.

**W-2. [research_resolution / numeric claim] RESEARCH.md numeric claims are measured against current reality before execution**
- Plan: 166-03, Task 3
- Evidence: Live measurement shows 6 files in `.planning/seeds/`; the plan's action prose repeats RESEARCH's stale counts ("other 7 seeds consistent … plus 2 more" — actually 5 others). The glob sweep self-corrects, but an executor reading the prose may hunt for files that don't exist or mis-report the sweep result in the SUMMARY.
- Example fix (non-binding): correct the prose in 03-T3's action to "the other 5 seeds (live-verified 6 files total)" and mark RESEARCH's `## Open Questions` section `(RESOLVED)` — Q1 is answered by measurement (`e2e/` exists), Q2/Q3 are answered by the plan (§10 for the tag-convention note; REQUIREMENTS.md as the wording-correction venue).

**W-3. [research_resolution] RESEARCH.md carries no unresolved open question, but the section is not annotated**
- Plan: 166 (phase-level, 166-RESEARCH.md)
- Evidence: `## Open Questions` lacks the `(RESOLVED)` suffix. All three questions are in substance answered (Q1: `e2e/` exists — live-verified; Q2: plan 03 T2 places the tag note in §10; Q3: plan 03 T2 edits `.planning/REQUIREMENTS.md` per D-07's "correct the wording in REQUIREMENTS/ledger"), but the annotation is the artifact the convention consumes.
- Example fix (non-binding): annotate the section heading `(RESOLVED)` with one-line answers citing the plan tasks.

**W-4. [verify_command_format] The 166-02 Task 1 verify enforces the full D-02 guard scope it claims to verify**
- Plan: 166-02, Task 1
- Evidence: D-02(b) requires grepping "diagnostics manifests / audit verbs" across the **156 and 159** evidence trees for a driver-byte digest seal; the `<automated>` block greps only `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/`. The 159 tree and any diagnostics manifests are covered in the action prose but not by the runnable check — the only ceremony in this phase (per D-10) should be fully machine-verified. The `<fails_when>` also cannot fire on a seal found outside the 156 evidence dir.
- Example fix (non-binding): widen the automated grep to include the 159 evidence tree and any diagnostics manifest files, so a seal found anywhere in scope trips `fails_when` instead of relying on the executor reading prose.

---

## Advisories (info)

**I-1. [verify_command_format] 166-03 Task 2 verify discards `docker compose config` exit status**
- Plan: 166-03, Task 2
- Evidence: `docker compose config -q 2>/dev/null; node --test ...` — the `;` means a compose-config failure cannot fail the verify directly. The compose-config test that follows does validate the file, but skips its config cases when docker is absent (per test file header), leaving only the test-only parse layer. Acceptable layered fallback per RESEARCH's Environment table; noting so the recorded SUMMARY result states which layer ran.
- Example fix (non-binding): `&&` the compose config check into the chain, or record in SUMMARY whether the docker-backed or parse-only layer validated.

**I-2. [scope_sanity / baseline] Suite baseline figures differ across artifacts (informational, no plan defect)**
- Plans: 166-01 (`done`: "3389/3351/0/33")
- Evidence: ROADMAP QUAL-01 states 3384/3351/0/33; RESEARCH/VALIDATION/plan use 3389 (Phase 161 Plan 05 authorized +5). RESEARCH explicitly documents this provenance, so the plan's figure is the more current one; QUAL-01's re-baselining is Phase 167's concern. No action required this phase; the discrepancy is recorded here so the Phase 167 planner sees it.

---

## Plan Summary

| Plan | Requirements | Tasks | Files | Wave | Status |
|---|---|---|---|---|---|
| 166-01 | HARD-03, HARD-02 | 3 | 2 | 1 | Valid (fix W-1) |
| 166-02 | HARD-01 | 2 | 1 | 1 | Valid (fix W-4) |
| 166-03 | DEBT-01, DEBT-02, DEBT-03 | 3 | 6 | 1 | Valid (fix W-2) |

## Recommendation

4 warning(s) require revision (all are cheap verify-command/prose fixes; no restructuring, no re-planning). 0 blocker(s). Returning to planner with feedback; after warnings are applied, `/gsd-execute-phase 166` may proceed.
