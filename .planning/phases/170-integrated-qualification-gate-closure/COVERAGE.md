# Phase 170 — Source Coverage Audit

**Phase:** 170 — Integrated Qualification Gate Closure
**Milestone:** v3.26 Fix the Candidates
**Planned:** 2026-12-10
**Plans:** 170-01 … 170-06

This file audits every source artifact for Phase 170 against the six plans. It exists to make
omissions visible rather than silent. Sources: `ROADMAP.md` (goal + success criteria),
`REQUIREMENTS.md` (QUAL-01), `170-RESEARCH.md` (measured state, constraints, open questions),
`170-PATTERNS.md` (analogs and grouping), `169-REVIEW.md` / `169-REVIEW-DISPOSITION.md`
(carried findings), and `AGENTS.md` (release rules). There is no `170-CONTEXT.md`: Phase 170 ran
without `/gsd-discuss-phase`, so the research open questions take its place and are resolved in
`170-DECISION-Q1.md` (170-04) rather than in a decisions list.

## External API integration

**No external API integration.** Phase 170 adds no HTTP client, no SDK, no vendor credential and
no outbound call of any kind. Every input it consumes already lives in the repository
(`scripts/qualify/gate.mjs`, the sealed evidence under `.planning/milestones/`, `package.json`,
the CHANGELOG, and `git`/`gh` from the local shell), and every output it produces is a file in
this repository. The two non-local surfaces it touches are not integrations: `git push` moves
local commits to the project's own remote, and `gh run view` reads the project's own CI — both are
release mechanics named in `AGENTS.md`, not a service the product talks to. Consequently there is
no auth surface to design, no rate-limit or retry policy to specify, no webhook or callback to
verify, and no third-party credential to place in `user_setup`. The Package Legitimacy Gate is
not applicable either: the phase performs zero installs (`prettier`, `eslint`, `vite` and `node`
are already present; `npm version` mutates the manifest without registry access).

## Coverage matrix

### GOAL — `ROADMAP.md` Phase 170 goal and its four success criteria

| Source item | Covered by | How |
|---|---|---|
| Goal: milestone closes on an honestly measured integrated candidate | 170-03 | One instrument run at a pinned candidate; the row, raw captures and receipt are persisted, never hand-written |
| SC1 — ordinary gate clean, or honestly re-frozen with the skip multiset explained and the allowance stated | 170-02, 170-03, 170-04 | Allowance copy-forward the instrument reconciles (`ok: true`, +2 / −1); the row carries `refrozen` + `skipMultisetDigest`; 170-04 records the re-freeze as a decision with the six-file +48 accounting |
| SC2 — lint, format and build exit 0 on the same candidate | 170-01, 170-03 | 170-01 repairs the two live format offenders *before* the pin (a red format check cannot be repaired after a row exists); the gate executes all four commands against the same candidate |
| SC3 — qualify-instrument regression suite passes with a new case per REVIEW-01..06 fix | 170-04 (restatement), verified by 170-03 | The 10 `REVIEW-0x` and 13 `FIX-168` cases landed in Phase 168; 170-04 restates the false `122 cases` figure honestly (84 in `test/qualify-gate-tools.test.mjs`, 145 across five suites) and records the derivation |
| SC4 — no sealed v3.24 evidence byte changed, verifiable by digest | 170-03 | Pre/post 1,273-file listings, aggregate `1bfb3fbc…`, `cmp` silent, plus `git status` on the milestone tree before and after the run |
| Milestone-close bookkeeping (`REQUIREMENTS.md` traceability, `ROADMAP.md` status, `STATE.md`, `PROJECT.md`) named by RESEARCH Q5 | 170-04, 170-05 | QUAL-01 flipped with observed figures; ROADMAP block + progress row; STATE at 100 %; PROJECT.md shipped record |
| Release (`AGENTS.md` AC-1..AC-5) named by RESEARCH Q3 | 170-02, 170-06 | Four-surface bump to `3.26.0` in 170-02; annotated tag + `docker-publish` confirmation in 170-06 |

### REQ — `REQUIREMENTS.md`

| Requirement | Covered by | How |
|---|---|---|
| QUAL-01 — integrated qualification gate closure (re-freeze at gate time, skip multiset explained, sealed evidence untouched) | 170-01 … 170-06 | Every plan's `requirements` field carries `QUAL-01`; 170-04 flips it to `[x]` with the observed figures |

No other requirement ID belongs to this phase (`REVIEW-01..06` → 168, `HARD-01` / `WINDOWS-01` → 169).

### RESEARCH — measured state, constraints and pitfalls

| Source item | Covered by | How |
|---|---|---|
| Format gate is RED today on `test/pass-token.test.mjs` + `test/webhook-routes.test.mjs` (Pitfall 1) | 170-01 | Tool-only repair, proven whitespace-only by whitespace-stripped sha256 equality with HEAD |
| Scoped `prettier --check <files>` is not the gate (Pitfall 6) | 170-01 | Acceptance is tree-wide `npm run format:check` |
| Gate must be invoked with explicit `--allowance/--candidate/--out/--manifest/--receipt` (defaults write into the 168 dir with a 167 filename) | 170-03 | All five passed explicitly; `--allow-archive-write` and `GSD_QUALIFY_EVIDENCE_ROOT` forbidden in the action |
| Gate preflight refuses configured `DB_URL`, `POSTGRES_TEST_URL`, `MINIO_*`, `VSFTPD_*`, `SAMBATEST_*`, `GSD_*_TRACE`, loader `NODE_OPTIONS` | 170-03 task 1 | Preflight asserted through the instrument's own `preflightProblems`, not a hand-written env grep |
| `--allowance` is a read; the archive guard is the only writer gate | 170-02, 170-03 | Copy-forward into the phase dir; post-run `cmp` + `git status .planning/milestones/` as the backstop |
| Skip multiset measured at 34 names, digest `7b68e6aa…`, unchanged vs the sealed 167 row | 170-02, 170-03, 170-04 | Reconciled with the instrument's own `extractSkipNames`/`multisetDigest`/`reconcileWithAllowance`; the archived 167 allowance fits unchanged (`ok: true`, +2 / −1) |
| Sealed 167 pre-state: 1,273 files, aggregate `1bfb3fbc…`; `seal-candidate.mjs` NOT reusable (stale `PINNED_INPUTS`) | 170-03 | Pre/post listings generated by `find`+`sha256sum`, never by the stale seal script |
| Re-freeze target 3576 / 3542 / 0 / 34 with the D-05 authorization | 170-03, 170-04 | The row is judged on its own figures; a deviation is recorded, never chased by editing or re-running |
| `test/qualify-gate-tools.test.mjs` = 84 cases; five-suite total 145; `122` was the v3.25.9 total | 170-04 | Restated in `REQUIREMENTS.md` and recorded in the decision with its derivation |
| Gate receipt title/paths cosmetically stale (`# 167-GATE …`) — note, do not fix | 170-03 task 3 | Recorded in the SUMMARY; no receipt edit |
| After the gate only `.planning/` may change | 170-03, 170-04, 170-05, 170-06 | `git status --porcelain -- . ':!.planning'` asserted in each plan's checks; 170-06 refuses to tag otherwise |
| Four-surface release identity incl. a hardcoded literal | 170-02 | `npm version 3.26.0 --no-git-tag-version` + CHANGELOG heading + pin literal; link sweep must stay green |
| Zero new dependencies; Package Legitimacy Gate not applicable | all plans | Each `<threat_model>` records `T-170-SC` as `accept` with the zero-install rationale |

### Carried findings — `169-REVIEW.md`

| Finding | Disposition | Where |
|---|---|---|
| WR-02 (structural pin counts comment lines) | fixed | 170-01 task 3 (comment + `*` exclusion, call-shape filter, message preserved) |
| IN-06 (off-by-one in `169-01-SUMMARY.md`) | fixed | 170-02 task 3 (annotated, not rewritten) |
| WR-01, IN-01, IN-02, IN-03, IN-04, IN-05 | skipped with a one-line reason each | 170-02 task 3 (pinned vocabulary `open` / `fixed` / `skipped` / `deferred` — `waived` is not in the set) |

### Open questions — dispositions

| Question | Disposition | Where |
|---|---|---|
| Q1 owner ratification of the re-freeze | No blocking checkpoint; `170-DECISION-Q1.md` recorded for verifier/UAT reading (D-05 already authorizes gate-time re-freeze) | 170-04 |
| Q2 SC3 "122 cases" restatement | Corrected in `REQUIREMENTS.md` + annotated in `ROADMAP.md`; derivation kept on record | 170-04, 170-05 |
| Q3 version `3.26.0` covering 168–170, noting 169's unversioned product change | Adopted | 170-02, 170-05 |
| Q4 eight Phase 169 findings | WR-02 + IN-06 fixed, six skipped with reasons | 170-01, 170-02 |
| Q5 traceability / ROADMAP / STATE / PROJECT flips | Adopted | 170-04, 170-05 |

### Assumptions carried (unresolved, stated rather than hidden)

| ID | Assumption | Risk if wrong | Surfaced in |
|---|---|---|---|
| A1 | The owner wants the milestone closed inside Phase 170 (bump, tag, PROJECT record) | A tag at an unintended version is permanent (AC-5) | 170-02 / 170-06 actions cite AC-2/AC-3 re-derivation before tagging, so a changed intent stops the plan instead of mis-tagging |
| A2 | Re-freezing at the observed figures needs no new owner amendment | A missing ratification would have to be added post-hoc | 170-04 records the decision for the verifier and UAT; the gate plan stays `autonomous: true` |
| A3 | Six findings may be `skipped` (not `waived`) with reasons | A stricter reading would require them fixed | 170-02 fixes the two that harden a pin and gives each skip a specific reason |
| A4 | No 170-authored test case is required for SC3 | If a 170-authored case *is* expected it must land before the gate | 170-01/170-02 add no new case; the `10 REVIEW-0x` + `13 FIX-168` cases already satisfy "one per fix" |

## Explicit exclusions (not gaps)

- **Archiving / moving the milestone** — `/gsd-complete-milestone`'s job, not a phase deliverable.
- **Fixing the gate receipt's hardcoded `167` title** — cosmetic, and editing a rendered receipt
  would break the append-only evidence discipline.
- **Re-sealing the archived 167 evidence with `seal-candidate.mjs`** — its `PINNED_INPUTS` are
  stale; the phase proves integrity with independent pre/post digests instead.
- **Fixing the other seven Phase 169 findings** — deliberate, with per-finding reasons in
  `169-REVIEW-DISPOSITION.md`.
- **The 19-open-row broken-windows ledger** — adjudicated in Phase 169; only recorded as carried.

## Verdict

Every GOAL item, the single REQ item, every RESEARCH constraint and pitfall, the eight carried
review findings and all five open questions map to at least one plan. No deferred idea appears in
any plan. No item is unplanned.