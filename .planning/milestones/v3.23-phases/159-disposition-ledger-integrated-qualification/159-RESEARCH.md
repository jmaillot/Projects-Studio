# Phase 159: Disposition Ledger & Integrated Qualification — Research

**Researched:** 2026-12-07 · **Domain:** evidence integration and regression qualification · **Confidence:** HIGH for local source facts; planning resolutions and execution-time decisions are identified below.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### Ledger format & scope
- **D-01: One file, phase dir.** A single `159-LEDGER.md` in the phase dir, one full row per tracked item, fields: item, cause class, confidence, evidence links, fix SHA, owner, reopening trigger, disposition type. Mirrors the 155-ROUTE/153-EVIDENCE patterns.
- **D-02: All 8 tracked items as full rows.** FLK-03 (keep-open), FLK-04 (keep-open), FLK-05 (qualified fix at 67670df1), FLK-06 (keep-open), FLK-07, UPL-01 (closed not-reproduced in 30 isolated attempts, D-15 path), D89-01 (environment-class NOT fixed), WAL-02 (permanent bounded non-fix).
- **D-03: Link sealed records.** Each row cites the sealed records already on disk (154 `evidence/*.md`, 155-ROUTE.md, 156/157 qualification ledgers, 158-ROUTE-D89/WAL + hash-linked JSONL) — no re-derivation, no re-quoting; ingest without reconstruction per the 158 P8/P9 handoff.
- **D-04: Skip identities own section.** The ledger has a dedicated section enumerating all 33 skips with test names + reasons, reconciled against the 153 baseline's 32 + the named intentional `GSD_WAL_TRACE` default-off harness skip per D-01.
- **D-05: Planning artifact only.** The ledger lives in `.planning/`, owner-reviewed; no CHANGELOG entry, no wiki page — stabilization-only milestone constraints mean zero product-surface change.
- **D-06: New-flake attestation section.** A dedicated ledger section "new flake signatures observed during v3.23" expected EMPTY; any red seen in 155–158 attempts or the 159 gate that does NOT match a carried signature gets its own row as a new exception (never silently absorbed). SC1's "zero new flakes introduced" attestation lives here.

### D-89 SC1 carry & open items
- **D-07: SC1 = explicit exception row.** D89-01 SC1 (repaired-seam discriminating bundle) is carried as explicitly UNMET: environment-class NOT fixed, confidence low, decision basis owner-deadline-applied (never owner assent — the owner free-text reply is retained as a non-decision). Never laundered into a green; no integrated green attributed to Phase 158's D-89 lane.
- **D-08: Verbatim carry.** The exception row quotes the reopening trigger and decision basis verbatim from 158: "the next discriminating bundle from either restore family reopens the record".
- **D-09: WAL watch stays active.** The standing WAL watch (151 D-04) is recorded in the WAL-02 row as ACTIVE post-milestone with the verbatim trigger — the watch is NOT retired by the milestone close.
- **D-10: FLK-05 = the only full fixed row.** Fix SHA 67670df1, 20/20 fresh no-retry record + matched fail-first/post-fix contrast at the exact candidate SHA — the ledger's SC3 worked example. No other shipped corrections exist (both 158 lanes closed with `candidateSha=null`); SC3 is vacuously satisfied elsewhere, recorded per row.
- **D-11: Keep-open routing.** Ledger rows carry the verbatim triggers; open items are also recorded in each prior phase's deferred-items.md convention only if not already there — no new routing files; next-milestone candidate selection stays the owner's call at milestone close.

### Qualification run shape
- **D-12: Local primary.** The ordinary `npm test` runs locally at current head, reconciled against the 153 baseline; CI green is tracked separately as provenance if it happens, never as the qualifying bar (153 local qualifying run precedent).
- **D-13: Transient red = record + rerun honestly.** A red on a known-flake signature is evidence, never masked: record it, no retry-as-pass. If it matches a documented keep-open signature (FLK-03/04/06, D-89 family), the ledger notes it as a live recurrence feeding the standing triggers. Qualification cannot claim exit-0 without a clean full run.
- **D-14: Bounded budget, predeclared.** Attempt budget stated in the ledger before the first run (2 cycles / ~5 full-gate attempts shape); stop at the earlier of a clean exit-0 run or budget exhaustion with every red recorded — P6 budget/stop-rule discipline.
- **D-15: Engine parity = SQLite local + cite pg.** Run the sqlite-engine suite locally; Postgres parity is cited from the 153-era evidence since zero product bytes were touched in 155–158 (verify via the 158 handoff hashes).
- **D-16: Gate commands mirror 153.** Exactly what the 153 close-out gate ran: npm test (ordinary), npm run lint, npm run format check, npm run build — same commands, no additions. Exact commands + exit codes recorded.
- **D-17: Light SHA check.** Before the gate: record HEAD SHA + git status clean check; after: re-verify clean. No full anchor attestation — the 158 handoff already sealed exact hashes.

### Owner review & archive
- **D-18: Single joint checkpoint.** One joint owner checkpoint at ledger close presents the full 8-row ledger + new-flake attestation + qualification verdict (gate output, skip reconciliation) together — one decision surface: owner confirms milestone close or flags items. 156 D-12 joint-checkpoint precedent; per-row checkpoints rejected as re-batching.
- **D-19: No auto-close deadline.** The joint checkpoint carries no deadline — this is a milestone close-out decision, not a per-record adjudication; wait for the owner's actual response.
- **D-20: P9 preflight as scoped.** The P9 non-overwriting archive preflight verifies archive paths don't overwrite existing evidence (154–158 evidence dirs are immutable), runs before any archive write, and records its result in the ledger. No full evidence re-archive (hash-linked records stay where they are).

### Plan shape & close mechanics
- **D-21: Two plans.** 159-01 builds the ledger from sealed records (pure ingest, no runs — verifiable before any gate time is spent); 159-02 runs the qualification gate, joint owner checkpoint, and archive preflight.
- **D-22: Close mechanics pinned.** After 159 completes: standard GSD close-out — `/gsd-audit-milestone` on v3.23, then release tagging per repo AGENTS.md (minor bump → `v3.24`, docker-publish confirmation via `gh run list`).

### the agent's Discretion
- Exact ledger table column order and section ordering within D-01's field set; the predeclared attempt-budget exact numbers within D-14's shape; evidence file naming within the phase dir; suite/command sequencing inside the gate; checkpoint presentation formatting.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|---|---|---|
| QLG-01 | disposition ledger with all cause classes, confidence, evidence links, fix SHAs, owners, and reopening triggers; owner-reviewed at close | Eight-row source map, explicit per-item applicability, P9 and actual owner receipt. |
| QLG-02 | integrated qualification on the unchanged ordinary gate (baseline 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0); zero new flakes introduced by the fixes; first-attempt CI reds preserved | Same-HEAD gate, skip multiset, append-only red record, engine proof attribution, single shipped correction. |

[VERIFIED: .planning/REQUIREMENTS.md:26-29] The two descriptions above are verbatim. Roadmap SC3 is an additional proof linkage check, not another diagnosis campaign.
</phase_requirements>

## Summary

Use two sequential plans. 159-01 builds and verifies the ledger from sealed records, including the historical skip inventory and an attempt protocol, without executing test suites. 159-02 qualifies the current clean HEAD, finishes the skip and red reconciliation, records a P9 no-write preflight, and waits for a single attributable owner decision. Plan for explicit *not qualified* outcomes, not a guaranteed green. [VERIFIED: 159-CONTEXT.md:15-45, D-01–D-22 above]

The disposition, fix proof and ordinary gate refer to different objects: a reviewed record can remain `keep-open`; the Phase 156 fix has its own candidate; the current integrated HEAD needs its own gate run. No further source composition is needed: research-time `git diff --name-status 67670df1 HEAD -- . ':!.planning'` returned no rows. Fix proof is not a run of the ordinary gate. The Phase 153 baseline is not a result for either the v3.23 anchor or integrated HEAD. [VERIFIED: 156-03-SUMMARY.md:92-97; 158-04-SUMMARY.md:66-92; Phase 154 PROTOCOL.md:5-7,59-64; local Git probe]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Responsibility |
|---|---|---|---|
| Disposition and provenance | Planning Markdown ledger | Sealed evidence directories | Link sources without replaying or rewriting them. |
| Gate result | Local test/build tools | New phase-local safe evidence | Measure the exact current HEAD, not the historical candidate. |
| Closure decision | Human owner | Ledger receipt | Approve or flag the complete bundle; no timeout or inferred assent. |
| Archive/release | Post-phase orchestrator | Installed GSD, Git and GitHub | Audit, preserve paths, then publish only on approved release scope. |

## Project Constraints (from AGENTS.md)

One or more pushes of updates to `main` require one new release tag before the session ends; inspect latest `v*` tags, bump minor for new phases and patch for fixes/docs, never reuse or move a tag, annotate the pushed SHA, synchronize `package.json`, and confirm `docker-publish` via `gh run list --repo jmaillot/Projects-Studio --limit 1`. Report a failure without deleting/retagging unless explicitly asked. This phase's planning and gate do not push or tag. [VERIFIED: AGENTS.md:3-39; 159-CONTEXT.md:20,45]

## Standard Stack

| Existing tool | Observed version/source | Use |
|---|---|---|
| Node / builtin test runner / embedded SQLite | `v24.21.0`, SQLite `3.53.4`; repo Node engine `>=24` [VERIFIED: package.json:19-29; `node --version`, `node -p 'process.versions.sqlite'`] | Ordinary test run and direct SQLite adapter suite. |
| npm / locked checkout tooling | npm `11.19.0`; `npm run lint`, `npm run format:check`, `npm run build` [VERIFIED: package.json:8-25; archived 153-EVIDENCE.md:215-218,474-481; local CLI probe] | Reuse installed tools, not a tooling upgrade. |
| Git / installed GSD / gh | `2.53.0` / `@opengsd/gsd-core` `1.15.0` / `2.104.0` [VERIFIED: local version and runtime-identity probes] | Clean/SHA checks, dry-run/archive safeguards, post-phase CI provenance. |

No new package, service or runner is proposed. Sources are the exact checkout, installed GSD code, and recorded gate outputs; public current-version advice would not establish these repo-specific contracts.

## Architecture Patterns

```text
sealed routes / qualification records / prior attempts / Phase 153 inventory
  -> 159-01 validate links and build eight rows + predeclare budget
  -> 159-02 clean HEAD -> ordinary attempts -> skip reconciliation + hygiene + SQLite
                         | red -> preserve first -> match carried signature or list exception
                         | clean or bounded stop -> verdict (pass or not qualified)
  -> non-writing P9 collision check -> one owner decision -> post-phase audit/release handoff
```

### 159-01 — row construction and provenance

Source aliases in this table: **154** = `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/` (source paths listed in `154-01-SUMMARY.md:14-23`); **155–158** = their active sibling dirs from `159-CONTEXT.md:60-67`. Those paths—not a glob for `*-qualification.jsonl` across all phases—are the reliable source map. Copy only ledger fields, not evidence bodies. Where no cause/confidence/trigger is declared or applicable, fill the field with the explicit reason rather than invent a fourth outcome or recast a negative as causal proof.

| Item | Disposition / class / confidence to ingest | Sealed links and planning considerations |
|---|---|---|
| FLK-03 | `keep-open`, `unresolved`; high confidence **only** in sampled non-reproduction, historical red unclassified; no fix | [VERIFIED: 154 `FLK-03.md`:49-55; `155-ROUTE.md`:117-151] Owner `@jmaillot`; use signed trigger or canonical standing wording, not a bare EADDRINUSE string. Two dry-run decoy refusals are not product reds. |
| FLK-04 | `keep-open`, cause “still undeclared,” confidence not assessable for cause; no fix | [VERIFIED: `156-ROUTE.md`:95-110,127-164; 154 `FLK-04.md`:50-54] Owner `@jmaillot`. Trace has exact assertion identity but no originating SHA; use route trigger + dated reopen ruling. Reopened budget belongs to later session, not 159. |
| FLK-05 | `product-bug`, high, `done-poll-precedes-enqueue-completion`; sole fix at `67670df1e8ef7be04671be58cd891f18aacab057` | [VERIFIED: `156-ROUTE.md`:76-94,127-131,166; `156-03-SUMMARY.md`:12-17,48-75,92-97; `evidence/156-QUALIFICATION.md`:14-37] Cite `evidence/contrast.jsonl` and `evidence/proof.jsonl`, batch `proof-156-03-flk05`, natural red `diag-c1-FLK-05-iso-26-2649779`, clean matched green, unchanged assertion bytes and `20/20` at the **fix** SHA. Preserve the earlier refused green of `5e505622` (candidate-development failure, not a passed retry and not itself evidence of a new flake). Cite route trigger; there was no per-record owner decision needed on the supported fix route. |
| FLK-06 | `keep-open`, `not-yet-declared`, confidence “not assessable on current evidence,” zero proof credit | [VERIFIED: `157-ROUTE.md`:178-197; `157-QUALIFICATION.md`:17-36,52-64; 154 `FLK-06.md`:11-22] Link `evidence/qualification.jsonl` and verbatim DEC-157-02-FLK-06 trigger/owner. Preserve `47573795758` main red separately from `47573795731` tag green at identical SHA. The later historical supplement is linked, not retroactively inserted into the intake record. |
| FLK-07 | Protocol/evidence obligation, complete; class/confidence/fix/trigger N/A as causal fields, owner accountable at joint review | [VERIFIED: .planning/REQUIREMENTS.md:13-15; `154-01-SUMMARY.md`:14-44; Phase 154 PROTOCOL.md:10-64] Cross-link FLK-05 as evidence for duty fulfillment, not a second correction. |
| UPL-01 | `not reproduced in 30 isolated attempts`, D-15 bounded negative; no cause claim, confidence only in the bounded result, no fix/proof | [VERIFIED: 154 `UPL-01.md`:46-70; `157-ROUTE.md`:169-177,194-196] No separate owner adjudication/standing trigger declared for the supported verdict; note applicability and pending joint review, do not borrow FLK-06's trigger. |
| D89-01 | `environment-class`, low, `owner-deadline-applied`, `NOT fixed`, SC1 `UNMET`, `candidateSha=null` | [VERIFIED: `158-ROUTE-D89.md`:111-117; `158-04-SUMMARY.md`:68-77] Keep decision basis verbatim from terminal route and trigger “the next discriminating bundle from either restore family reopens the record”. Link `evidence/d89-qualification.jsonl` and handoff's hash-linked raw/receipt. Distinguish accountable owner, prior deadline actor, and new review receipt. No allotment of proof credit; no integrated green attributed to lane. |
| WAL-02 | `environment-class`, high (bounded conditions), “permanent bounded non-fix,” `candidateSha=null`, standing watch active | [VERIFIED: `158-ROUTE-WAL.md`:149-173; `158-04-SUMMARY.md`:79-92] Link `evidence/wal-qualification.jsonl` and sealed raw cohorts; quote `if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"`. Full local recurrence actionable. Never merge 40 new normals with historical 40+4. |

- Cite the pre-existing historical `deferred-items.md` convention for FLK-03 (149), FLK-04 (150) and FLK-06 (151) and the 158 route for D-89. Check for duplication before adding anything under D-11; do not rewrite their raw evidence or create new routing files. [VERIFIED: 154 `FLK-03.md`:43-55, `FLK-04.md`:26-31 and `FLK-06.md`:25-28; 159-CONTEXT.md:28]
- The eight rows are fixed scope; put any additional new-signature observations in a **separate** D-06 section (item ID/signature, stage, SHA/run/attempt, evidence, disposition). Scan recorded outcomes against sealed case **and** stage/assertion identity; separate carried first-attempt reds, known controls, refused/build/setup outcomes, and unexplained failures. Do not claim new-flake emptiness until this review is done. The known 156 refusal and 158 Boot A setup failure must remain visible with their classifications; an unknown unexplained red warrants its own exception, not a label upgrade to a proved flake. [VERIFIED: 159-CONTEXT.md:21,31-34; PROTOCOL.md:34-40; `156-03-SUMMARY.md`:77-84; `158-04-SUMMARY.md`:68-77]

### 159-02 — ordinary measurement, parity and reconciliation

1. **Freeze the measurement, not the milestone anchor.** Commit the ledger skeleton and budget before first launch. Suggest cycle 1 = max 3 serial full-suite attempts, cycle 2 = max 2, with an explicit pause/recheck between them. Count every full launch, record UTC start/end, phase SHA, default env facts (not values of secrets), exact command, raw-output ref/hash, exit and report counters. Keep private logs outside the checkout until clean post-checks are complete. Phase 153's full suite took `529.3 s`; budget about 45 minutes for five such runs, plus hygiene and checkpoint. Use no parallel gates/diagnostics. [VERIFIED: 159-CONTEXT.md:30-36; archived `153-EVIDENCE.md`:36-52]
2. **Exact commands.** Run plain `npm test` unchanged (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), plus `npm run lint`, `npm run format:check` and `npm run build`; the D-16 phrase “npm run format check” is not the script name. `npm run format` writes files; do not use it. Build already invokes `node scripts/i18n-scan.mjs` as `prebuild`. Do not import Phase 153's separate WAL witness, browser or doc-contract subgates. [VERIFIED: package.json:8-25; archived `153-EVIDENCE.md`:36-39,78-85,215-219,474-481; 159-CONTEXT.md:34-35]
3. **Attempt rules.** Compare clean output footer to `3384 / 3351 / 0 / 33`, with zero cancelled/todo and exit 0; also compare skip identities. A documented matching red may lead to another separately numbered run within budget only after recording the original. A recurrence can feed a watch without meeting the full reopening trigger; do not launch a chase. Stop further attempts at clean exit 0 or exhaustion; exit 0 with unreconciled counts/identities is still *not qualified*, not an excuse to try again until evidence disappears. For unmatched red or hygiene failure, preserve and flag, do not spend runs to hide it or treat sign-off as satisfying SC2/SC3. Neither CI green nor previous green substitutes for a same-HEAD qualifying run. [VERIFIED: 159-CONTEXT.md:19,21,31-36,96-99; archived `153-EVIDENCE.md`:38-52,68-76; Phase 154 PROTOCOL.md:34-40,59-64]
4. **Skip identities are a multiset, not a count.** Phase 153 §1's source files are still available locally: `/tmp/opencode/phase153-wal.1115Dz/{baseline-skips.txt,candidate-skips.txt,npm-test-full.log,baseline-build-job.log}` (not durable). Read `candidate-skips.txt` as current expected **historical** 33, confirmed via `diff -u` against 32 with only the named WAL case added. Observed SHA-256 of sorted candidate list: `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`; baseline `641f1bacd5bb3a5ac5a848e81800d98c26eb038edb0c5a7598caef035193ce50`. Capture the exact historical names and provenance into the ledger during 159-01 while available, then compare current output without rebasing the reference. If scratch is gone, obtain the read-only build job `145678851661` log from CI run `47521561058` as identified in §1, then add the one documented WAL name; if it cannot be retrieved, record missing evidence, never infer the 32 from fresh output. Use `LC_ALL=C` sorted identities, preserve multiplicities, strip only spec reporter prefix and terminal timing/skip decoration, retain full test name and reason. Every skip line must match an explicit source condition. [VERIFIED: archived `153-EVIDENCE.md`:38-43,68-76; `/tmp/opencode/phase153-wal.1115Dz/candidate-skips.txt`:1-33; local `diff -u`, `sha256sum`, and raw `grep -c '# SKIP'` (33)]
5. **Skip reasons source map.** The historical 33 are 17 PG-only (11 pg-matrix, 2 FTS, 4 copy), 7 MinIO-only, 1 full-cycle PG+MinIO, 2 FTP, 4 SMB (independent regular samba and SMB3 cells), 1 golden-capture, and 1 WAL. Record each name and its exact enabling condition, not simply “intentional”. Gate variable examples: `POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`, `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE=1`, `GSD_WAL_TRACE === '1'`. Keep service opt-ins off and scrub all `GSD_WAL_TRACE*` and unexpected test/runtime overrides from the gate environment without dumping credentials. [VERIFIED: Phase 153 candidate list above; `test/pg-matrix.test.mjs`:35-37; `test/copy-sqlite-to-pg.test.mjs`:25-30; `test/db-adapter.test.mjs`:620-635; `test/backup-s3-e2e.test.mjs`:28-30; `test/backup-restore-fullcycle-e2e.test.mjs`:54-57; `test/backup-ftp-e2e.test.mjs`:36-38; `test/backup-smb-e2e.test.mjs`:74-78; `test/backup-routes.test.mjs`:396-402; `test/wal-visibility-trace.test.mjs`:83-84]
6. **SQLite local; Postgres cited, not rerun.** Run `node --test test/db-adapter.test.mjs` separately as the local SQLite contract suite; require the actual SQLite cases to execute and recognize any already-declared PG opt-in skip, never include its footer in the ordinary counts. Phase 153 §4d attests no adapter/pg/schema change; Phase 151 WAL finding §8 is contract-only, explicitly not a live PG observation. Cite both for historical parity scope **and** Phase 156's actual `116/116` gate, `green-live-matrix`, 11 live pg-matrix cases at `67670df1e8ef7be04671be58cd891f18aacab057`, which covers the only runtime delta. Never say “zero product bytes across 155–158”: 156 changed `server.js`, and 158's handoff says it was not anchor-equivalent. Light `git diff` comparison to that candidate plus checking the specific Phase 158 protected path hashes is sufficient; the local `sha256sum` probe matched all five protected hashes, including the full `server.js` digest in 156 qualification. No replay of 158, no new live Postgres service, no assertion changes. [VERIFIED: `test/db-adapter.test.mjs`:47-105,620-635; archived `153-EVIDENCE.md`:500-510; archived `151-WAL-TRACE-FINDING.md`:104-106; `156-QUALIFICATION.md`:18-37; `158-04-SUMMARY.md`:74,84; research-time Git and SHA probes]

### P9 preflight and joint checkpoint

- `milestone complete v3.23 --dry-run` at research time returned `dry_run: true`, `would_archive.phases` listing `154-evidence-intake-proof-protocol` through Phase 159, `phases_archive_skipped: false`. Both active 154 and nonempty destination 154 exist. The installed CLI simply constructs same-name destinations and renames in a loop; dry run lists planned moves, **not destination collision checks**. The loop can have partial success. Preview as installed, then check each would-be destination (existing files/dirs/symlinks, plus outgoing roadmap/requirements/audit targets). Record the exact 154 collision and choose `--no-archive-phases` at the post-phase completion handoff. Run a second dry-run with the opt-out and require an empty move list. Do not execute a rename, do a merge/copy of evidence sets, move active dirs, or invoke a later cleanup without the same safeguard. [VERIFIED: PROTOCOL.md:66-68; installed `gsd-tools.cjs`:3033-3051; `lib/milestone.cjs`:824-870,1101-1130; installed `workflows/complete-milestone.md`:402-434; local `ls -ld` and dry-run]
- The opt-out dry-run was also exercised: `dry_run: true`, `would_archive.phases: []`, still lists roadmap/requirements archive targets. Inspect the list rather than relying on `phases_archive_skipped` (it is `false` with the explicit opt-out because it refers to scope-based refusal). [VERIFIED: installed `lib/milestone.cjs`:820-862; local opt-out dry-run]
- One blocking live owner decision (no deadline): present all eight rows, historical/active red findings, current SHA with full command/status table, 33 identities and result, SC3 FLK-05 proof, D-89 SC1 exception, WAL watch, and P9 safe route. Record owner identity, time, decision/reference, reviewed SHA/ledger revision and any flagged items. If unanswered, dismissed, or flagged, hold close; no auto-assent or waiver. A real sign-off on the milestone ledger does not retrospectively change the D-89 deadline actor or satisfy the repaired-seam precondition. [VERIFIED: 159-CONTEXT.md:24-29,38-45,95-99; `156-CONTEXT.md`:46-49; `158-VERIFICATION.md`:32-46]

## Don't Hand-Roll

| Problem | Do not build | Use instead |
|---|---|---|
| Source proof | New driver, probe, replay harness, or proof batch | The sealed routes and linked ledgers. |
| Ordinary gate | New runner, filters, timeout changes, retries | Existing package scripts and private redirect to capture native exit. |
| Exceptions | A new adjudication schema or automatic closure | One owner checkpoint with an attributable receipt. |
| Archive | A custom evidence migration or recursive move/copy | Read-only dry-run plus supported phase-archive opt-out. |

## Common Pitfalls

- **Clean status is not currently empty.** Research-time `git status --porcelain=v1 --untracked-files=all` printed `?? .planning/.gsd-allow-shrink`; 154 also documented it as a pre-existing sentinel to leave untracked and untouched. Do not silently hide, commit or delete it. In gate preflight capture full status, require no tracked or additional untracked drift, and obtain an explicit approved handling/exception if D-17 requires literal empty porcelain. Keep any generated raw gate logs out of tree until after the light post-check. [VERIFIED: `154-01-SUMMARY.md`:63-66,84; 159-CONTEXT.md:36; local Git probe]
- **Reporter is not TAP by default in the recorded environment.** `﹣ ... # SKIP` and `ℹ` tallies appear in the Phase 153 log; Phase 158 documented why the TAP-only classifier missed outcomes. Use the original reporter and treat missing/conflicting tallies as evidence failure; do not switch reporters to make parsing easier. [VERIFIED: `158-ROUTE-D89.md`:108-109; archived `153-EVIDENCE.md`:68-74]
- **Versioned release is not this clean HEAD.** D-22's `v3.24` is the post-phase release tag, while `v3.23` is the audit ID. The current release-identity test hard-pins `3.22.1`, checks both lock versions and the first CHANGELOG heading, and checks historical changelog link targets. A package-only bump will fail the unchanged ordinary gate. Separate the post-phase release scope and require owner-authorized synchronized version metadata plus real qualification of the release tree if it changes; never quietly write a changelog in Phase 159, weaken the identity assertion, or tag an older qualified commit in place of the pushed one. [VERIFIED: 159-CONTEXT.md:20,45; AGENTS.md:12-39; `test/release-identity.test.mjs`:29-55,77-93; archived `153-EVIDENCE.md`:15-18,36-39]
- **Milestone audit can report gaps even with a valid integrated green.** Original milestone wording promises every fix; FLK-03/04/06 remain not fixed. D89-01 requirement closure does not meet its Phase 158 SC1 capture. Do not mark outstanding requirements green to satisfy GSD completion or let the audit result change the ledger facts. Preserve an owner decision on the honest audited scope before release. [VERIFIED: .planning/REQUIREMENTS.md:3-15,44-55; `158-VERIFICATION.md`:32-46; 159-CONTEXT.md:23-29,38-45]

## Code Examples

One attempt, inside an executor-owned empty private scratch directory (`$attempt_dir`); write only the new per-attempt files. Repeat under separate identifiers only on the allowed branch; never let `tee` replace the npm exit code. [VERIFIED command and capture precedent: `package.json`:20; archived `153-EVIDENCE.md`:36-43]

```bash
git rev-parse HEAD
git status --porcelain=v1 --untracked-files=all
if npm test >"$attempt_dir/stdout-stderr" 2>&1; then rc=0; else rc=$?; fi
printf 'exit=%s\n' "$rc"
git rev-parse HEAD
git status --porcelain=v1 --untracked-files=all
```

P9 preflight examples (no `--confirm` and no writes): [VERIFIED: installed `gsd-tools.cjs`:3033-3051; installed `milestone.cjs`:824-870]

```bash
node "$GSD_TOOLS" milestone complete v3.23 --dry-run
node "$GSD_TOOLS" milestone complete v3.23 --dry-run --no-archive-phases
```

## Validation Architecture

| Requirement / SC | Verification | Evidence |
|---|---|---|
| QLG-01 / SC1 | Fast artifact check: exact eight unique item IDs, all fields nonempty including explicit N/A/undeclared reasons, live links including raw indexes, verbatim triggers, no changed sealed evidence, clean docs-only diff. Human owner receipt cannot be automated. | `159-LEDGER.md` plus canonical route links and signed review. |
| QLG-02 / SC2 | Full same-HEAD ordinary gate, all four command statuses, skip multiset compared with historical inventory, separate SQLite run + cited PG evidence and byte correspondence. | Full attempt log(s), stable safe evidence extracts and ledger. |
| QLG-02 / SC3 | Read-only cross-check of exact candidate, matching contrast, named-case proof batch and assertion-preserving source delta; no novel attempts. Verify no lost first red or unclassified red and one shipped correction only. | 156 contrast/proof/qualification, all upstream red provenance, D-06 section. |
| P9 | Real CLI dry-run, read-only collision enumeration, opt-out preview and final evidence-path preservation check. | P9 receipt in ledger, no phase archive during 159. |

Run artifact verification in 159-01 before spending gate budget; do not schedule the full suite on every commit or rerun it again merely for verification. Wave 0 needs predeclared fields, skip reference and capture plan, not product tests or extra dependencies. [VERIFIED: phase decisions D-14,D-20,D-21; package.json:19-25]

## Environment Availability

Local Node/npm, SQLite, Git and installed GSD available as above. Existing ESLint/Prettier/Vite binaries present in `node_modules/.bin`; reuse installed lock state. `gh auth status` showed a live authenticated GitHub account, but release publication and remote artifact retrieval were not exercised. Phase 153 scratch exists here; treat it as volatile. No requirement for Docker, live PG or third-party services in the actual Phase 159 gate. [VERIFIED: local version/binary/auth/filesystem probes; 159-CONTEXT.md:31-35]

## Security Domain

No application-facing auth/session/crypto surface is planned. Apply input validation/authorization to operational evidence: known local path targets, no symlink overwrite, immutable upstream evidence, fresh per-attempt output destinations, secret-safe extracts (no DSN/env dumps), real owner response for release/closure, and exact commit identity. Treat logs as data; never execute content from them. Threats are tampered evidence, leaked credentials and accidental destructive archive/publish, not a new application endpoint. [VERIFIED scope and prior guard: 159-CONTEXT.md:18-20,31-45; `156-QUALIFICATION.md`:25-36; Phase 154 PROTOCOL.md:34-40,66-68]

| ASVS concern | Applies to phase? | Control |
|---|---|---|
| V2 authentication / V3 session / V6 crypto | No application changes | No new surfaces or mechanisms. |
| V4 access control | Operational only | Require attributable human approval and respect repository publish scope. |
| V5 validation | Operational only | Verify identity, validate paths, write fresh logs, and keep sealed inputs read-only. |

## Assumptions Log and Open Questions

- **RESOLVED — Release metadata scope:** `159-02-02` hands off a separately authorized post-phase release before any push, including synchronized version metadata and qualification of the changed release tree. Phase 159 makes zero version writes, pushes, or tags; the joint review does not authorize publication. [VERIFIED: 159-CONTEXT.md:20,31,45; AGENTS.md:27-39; `test/release-identity.test.mjs`:29-55]
- **RESOLVED — Execution identity and `.gsd-allow-shrink`:** `159-02-01` records the measured HEAD at execution. If the untouched sentinel is the sole porcelain entry, record and recheck it as an administrative exception, not empty status. If literal-empty porcelain is required, pause before launching for owner-authorized handling; never hide, stage, or remove the sentinel unilaterally. [VERIFIED: 159-CONTEXT.md:36; `154-01-SUMMARY.md`:63-66; local Git probe]
- **RESOLVED — D-15 wording and SQLite scope:** `159-02-01` separately measures SQLite via `node --test test/db-adapter.test.mjs`, outside the unchanged ordinary gate totals. Attribute Phase 153 to historical adapter/SQL scope, Phase 151 to contract-only parity, and the live PG matrix to Phase 156 at the exact FLK-05 fix SHA, citing checked byte correspondence without asserting a new PG run or zero product edits across 155–158. [VERIFIED: archived `153-EVIDENCE.md`:500-510; archived `151-WAL-TRACE-FINDING.md`:104-106; `156-QUALIFICATION.md`:25-37; 159-CONTEXT.md:34-35]

## Sources and Metadata

Primary: Phase 159 context, requirements and roadmap; archived 154 protocol and intake files; sealed 155–158 route/qualification/closure records; archived 153 evidence and surviving same-run scratch; exact package/test source; installed GSD runtime and local read-only probes. No qualification suite, archive, milestone mutation, push or tag was executed during research. Recheck the volatile baseline files, phase git status and archive preview before execution.
