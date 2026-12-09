---
phase: 165-d89-01-ci-restore-readiness
verified: 2026-12-09
scope: gap-closure plans 165-05 + 165-06 (pre-execution)
plans_checked: [165-05, 165-06]
verdict: issues_found
issues: { blocker: 3, warning: 4, info: 6 }
gate: revision
inputs:
  - .planning/phases/165-d89-01-ci-restore-readiness/165-VERIFICATION.md (gaps 1–4, 24/37)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-REGRADE.md (owner carried decisions 1–3)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-CONTEXT.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-RESEARCH.md (responsibility map, open questions)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-PATTERNS.md
---

# 165 gap-closure plan verification (165-05 + 165-06)

**Verdict: ISSUES FOUND — 3 blockers, 4 warnings, 6 advisories.** Return to planner before execution.

Both plans are structurally sound, honestly scoped to the three owner-authorized gaps, and their
core mechanisms correspond to code that actually exists (or that the plan genuinely creates). The
blockers are not "the plans are wrong-headed" — they are three places where a plan, executed exactly
as written, either fails its own verify or leaves a safety invariant unenforced on the one path that
matters (a burned re-capture slot).

## What was measured, not assumed

Every baseline claim below was run against this working tree (HEAD `56f5f464`, clean) rather than read
from prose.

| Probe | Command | Result |
|---|---|---|
| Fixed classifier is live at HEAD | `node --test diagnostics/driver.test.mjs` | `pass 10 / fail 0`; fixture 8 pins the live `{journal_mode:'wal'}` object |
| Re-grade premise (gap 2) | ad-hoc import of `classifyD89Capture` over `evidence/raw/D89H-01..06/stdout.tap` | all six `full` / `repairedSeamPass true` / `instance-seam` / `pre_restore`, ticks 1492–1493, deadline 60000 — reproduces 165-REGRADE's table exactly |
| Diagnosis audit + bundle ref | `audit diagnosis --require-gated --require-sections … --require-mechanism-verdict --budget-check --require-full-bundle` | `DIAGNOSIS_AUDIT_OK seal=fbf0c7bd… verdict=indistinguishable-with-this-bundle` (exit 0) |
| Note bytes vs seal | `sha256sum 165-DIAGNOSIS.md` | `fbf0c7bd…beb0e4` — exactly the sealed digest; manifest is 1 line, `sealedKind: diagnosis` |
| Driver vs manifest | `sha256sum diagnostics/driver.mjs` vs `manifest.driverSha256` | `04c28ff0…` = `04c28ff0…` (in sync) |
| Budget / capture / CI gates | `audit budget`, `audit capture --require-join --require-classified`, `audit ci …` | `6/6/18/20/6`; `outcomes=13 capacityRows=26`; `buildUninstrumented/proofInert/proofObserverFree=true` |
| Ledger accounting the plans assert | `jq` over `d89-attempts.jsonl` | `import-ci` 6, ci-dispatch `watch-outcome` 6, `budget-declaration` 1, `budget-exhausted` 1, `allowlist-deviation` 1 (path `…/ci.yml`), **zero** non-`ci-dispatch` `grade: full` rows; `qualification.jsonl` does **not** exist |
| `capture ci` refusal exit code | `env -u CI node … capture ci --slot D89R-01 …` | exit **2** (`driver.mjs:1403-1406`) — 165-06 Task 1's assertion is satisfiable |
| `qualify --stage red` with no qualifying row | `node … qualify --lane d89 --stage red --require-venue ci-dispatch` | exit 1 (`QUALIFY_FAIL`) — 165-06 Task 1's `test $? -ne 0` is satisfiable |
| Workflow job-block probe (165-06 Task 2) | the plan's exact inline `node -e` script | runs as CJS, `process.argv[1]` = the path, `build/e2e/docker-build` blocks equal to HEAD, `d89-diagnosis` dispatch gate found, no bare `.` path; only the `stdout.tap` assertion is red (as expected pre-edit) |
| Prettier gate | `npx prettier --check .github/workflows/ci.yml` | green |
| Lint caps (165-06 Task 1) | `npx eslint driver.mjs -f json` / `driver.test.mjs` | `errorCount` **7** and **1** — exactly the caps the plan encodes |
| Lint environment for the new tool (165-05 Task 1) | `npx eslint --print-config diagnostics/driver.mjs`, and a probe `.mjs` under `.planning/` | `globals: null`; a bare `console` reference **is** an error; `driver.mjs` only escapes because line 32 is `import console from 'node:console'` — **see B1** |
| Tool surface the plans rely on | source read of `reseal-manifest`, `seal-diagnosis`, `audit diagnosis`, `record`, `import-ci`, `cmdCaptureCI`, `cmdQualify`, `LEDGER_KINDS`, `validateManifestAgainstFrozen` | all present; `reseal-manifest` preserves unknown top-level keys (so `recaptureSlots` survives), `seal-diagnosis` prepends and flips `diagnosis→amendment`, `validateManifestAgainstFrozen` checks slot **ids** only |
| Dispatch preconditions (165-06 Task 3) | `gh auth status`, `git ls-remote --heads origin d89-recapture` | `gh` 2.104 authenticated as `jmaillot`; the `d89-recapture` branch does **not** exist yet (clean create) |
| Protected-path gates at HEAD | `audit contract`, `audit anchor` | already **red** on `server.js`, `package.json`, `package-lock.json` (pre-existing; neither plan touches them — see A6) |
| Research resolution | `165-RESEARCH.md` | `## Open Questions (RESOLVED)` — all five resolved (Dimension 11 PASS) |

## Requirement / gap coverage

Requirement `ENV-01` is declared in both plans' `requirements:` frontmatter. Tracing each failed truth
in 165-VERIFICATION to a task:

| Failed truth (165-VERIFICATION) | Attributed to | Status |
|---|---|---|
| Gap 1 — SC1 unmet, no qualifying `ci-dispatch` bundle | 165-06 Task 3 (one dispatch, credit only if earned, honest negative otherwise) | COVERED |
| Gap 2 — `legIsFull` rejects the live `journal_mode` object | already fixed at HEAD (`driver.mjs:584-596`, resealed); 165-05 Task 1 proves the effect by re-grading, 165-06 Task 1 keeps fixture 8 | COVERED (effect proven, see A4) |
| Gap 3 — raw bundle/TAP not retained by `capture ci` + artifact allowlist | 165-06 Task 1 (persist + re-derive + refuse) and Task 2 (upload the TAP, disclosed first) | COVERED |
| Gap 4 — `seal-candidate`, `qualify --stage proof`, PG contrast, retirement writer absent (truths 25/29/30/32, PBU 26/31) | **none** | **NOT COVERED, NOT DEFERRED — W1** |
| Carried decisions 1–3 (165-REGRADE) | 05 = amendment by plan (dec. 1); 06 = single authorized re-capture (dec. 2) and Gap-3 driver-side fix (dec. 3) | HONORED |

| Plan | Tasks | files_modified | Wave | depends_on | Task-shape |
|---|---|---|---|---|---|
| 165-05 | 2 | 4 | 1 | `[]` | `auto` ×2, all with files/action/verify/done + `<fails_when>` |
| 165-06 | 3 | 10 | 1 | `[]` | `auto tdd` ×1 (`<behavior>` A–E), `auto` ×2, all with `<fails_when>` |

`files_modified` intersection between the two plans: **empty** (verified against the frontmatter lists, not
against the `artifacts:` block).

## Blockers — these properties must hold before execution

### B1. [task_completeness] Each task's prescribed implementation can satisfy its own `<automated>` verify

- Plan: **165-05**, Task 1
- Evidence: the action states "the repo's eslint config grants only browser globals to `.planning/**/*.mjs`,
  so use `console`, ES imports (`node:fs`, `node:path`, `node:crypto`, `node:url`) and `import.meta` only".
  That premise is false in two ways. `eslint.config.js` matches `files: ['**/*.js']`, which does not cover
  `.mjs` at all, so `.planning/**/*.mjs` gets **no** globals (`npx eslint --print-config
  …/driver.mjs → globals: null`); a probe module under `.planning/` using a bare `console` yields
  `no-undef: 'console' is not defined`. `driver.mjs` itself only escapes because line 32 is
  `import console from 'node:console'` — an import the action's enumerated list omits. A module written
  exactly as instructed therefore fails `npx eslint "$P/diagnostics/regrade.mjs"`, which the same verify
  requires to pass, and which `fails_when` lists as "the new module adds an eslint error".
- Required property: every task's stated implementation can pass that task's `<automated>` chain as written.
- Example fix (non-binding — any route to the property counts): `import console from 'node:console'`
  (the driver's own precedent, no config change), or restate the lint environment accurately and drop the
  claim that `console` is free.

### B2. [dependency_correctness / safety invariant] The single authorized slot is consumed by its first dispatch; a burned slot cannot be re-dispatched

- Plan: **165-06**, Task 1 (4) + Task 3 (2)
- Evidence: Task 1 defines `recaptureGuardProblems` to report `already-consumed` **only** when a
  `recapture-import` row exists. But the branch that most needs the guard — Task 3 (2), "TAP absent or
  `report.tapSha256` null → append ONE `recapture-retention-failure` row … and STOP — do not import" —
  writes **no** `recapture-import` row. After that burned slot the guard returns `[]`, so a second
  dispatch passes the runner-side guard (`cmdCaptureCI` is specified to require
  `recaptureGuardProblems(...) === []` before launching). Nothing else marks consumption either: the
  runner's own `watch-intent`/`watch-outcome-raw` rows are discarded with the ephemeral runner checkout,
  and the authorization row is written pre-dispatch with `maxDispatches: 1` but records no dispatch. The
  plan's own prohibition ("a burned slot is reported, not retried") and threat **T-165-31** (high:
  "a second dispatch after a bad result") are therefore not enforced on the exact path the threat names.
- Required property: the guard's "consumed" predicate covers every way a dispatch for the slot can be
  evidenced, so no code path permits a second dispatch of `D89R-01`.
- Example fix (non-binding): treat a `recapture-retention-failure` row for the slot (or an authorization
  row carrying a resolved `runId`) as consumed, or have the pre-dispatch step record a durable
  `recapture-dispatch` row the guard then keys on.

### B3. [verify_command_format_sanity] No verify comparison is fed by a suppressed command error

- Plan: **165-06**, Task 3 `<automated>`
- Evidence: two comparisons swallow the `jq` failure into a passing default. Non-full branch:
  `test "$(jq -s '[.[]|select(.kind=="qualify-verdict" and .stage=="red")]|length' "$Q" 2>/dev/null || echo 0)" -eq 0`;
  retention-failure branch: `! jq -s '.[]|select(.kind=="qualify-verdict")' "$Q" 2>/dev/null | grep -q 'red'`.
  `qualification.jsonl` does not exist today (verified), so some existence handling is required — but
  `2>/dev/null || echo 0` also turns a *corrupt or unreadable* ledger into `0`, i.e. into a PASS. The
  assertion being protected is the phase's central honesty gate: "no red `qualify-verdict` row exists for
  a non-full grade". No other verify in the chain reads `qualification.jsonl`, so a corrupt file bypasses it
  silently.
- Required property: an unreadable ledger fails the chain, and only true absence is tolerated.
- Example fix (non-binding): `test ! -e "$Q" || jq -e '([.[]|select(.kind=="qualify-verdict" and .stage=="red")]|length)==0' "$Q"`
  — absence passes, corruption fails.

## Warnings — these properties should hold

### W1. [requirement_coverage] Every failed truth is attributable to a task in this set or explicitly deferred with a named destination

- Plan: phase-level (165-05 A.7 / 165-06 prohibitions)
- Evidence: gap 4's failed truths (165-VERIFICATION truths 25, 29, 30, 32 and PBU 26, 31 — `seal-candidate`,
  `qualify --stage proof` 20/20, PG contrast batch, retirement writer) appear in **no** task of either plan,
  and no plan states where they land. The nearest acknowledgement is 165-05's A.7 "leaves SC2/SC3/SC4
  untouched", which is a non-claim, not a deferral — and 165-VERIFICATION is explicit that no later phase
  absorbs them ("Phase 166's goal does not cover D89-01, and Phase 167 *assumes* every scoped item is
  `fixed`"). Without one recorded deferral, re-verification will re-score these as failed truths with no
  owner. This is a documentation fix only: the authorized scope explicitly excludes proof-plan work.
- Example fix (non-binding): one sentence per plan (or one ADR row) naming the destination phase for the
  proof/contrast/retirement tooling.

### W2. [task_completeness] Each task's `<files>` names every path its action writes

- Plan: **165-06**, Task 1
- Evidence: Task 1's action writes `evidence/recapture/D89R-01-authorization.json` and registers it with
  `record --kind recapture-authorization --file …` ("append the single authorization row BEFORE any dispatch
  exists"), but Task 1's `<files>` lists only `driver.mjs`, `driver.test.mjs`, `manifest.json`,
  `d89-attempts.jsonl`. The plan-level `files_modified` does carry `evidence/recapture/`, so commit scoping
  by task block would leave the JSON untracked while the row that cites it is committed.
- Example fix (non-binding): add `evidence/recapture/` to Task 1's `<files>`.

### W3. [key_links_planned] The uploaded artifact member path and the path import/verify read are the same, stated once

- Plan: **165-06**, Task 1 (1) / Task 2 / Task 3 (2) + `must_haves.artifacts`
- Evidence: the same bytes are named at three paths. Task 1 copies `stdout.tap` "next to `report.json`"
  (`evidence/ci/<run-id>/stdout.tap`) and stamps `tapPath`; Task 2 uploads
  `evidence/raw/${{ inputs.slot }}/stdout.tap` (a different subtree) and its `read_first` claims "the
  artifact path must match it [the run-dir copy]", which it does not; Task 3 (2) and
  `must_haves.artifacts` then require `evidence/ci/<RUN-ID>/stdout.tap` at the run-dir root. Whether the
  uploaded member lands flat or nested depends on `upload-artifact`'s least-common-ancestor resolution over
  a five-path list that spans two subtrees — the six existing run dirs are flat, but they carry no
  `evidence/raw/…` member, so they do not settle it. If the member lands nested, Task 3 (2) records
  `tap-not-retained` and burns the single authorized slot on a path-shape artefact rather than a real
  retention failure.
- Example fix (non-binding): add the run-dir copy to the same upload list (both members are harmless) so
  the downloaded path is pinned regardless of LCA behaviour, and make the retention-failure record
  distinguish "TAP absent" from "TAP found at an unexpected path".

### W4. [context_compliance] The amended note states SC1's status consistently in every section, under either execution order

- Plan: **165-05**, Task 2 (A.4 and A.7)
- Evidence: A.4 is unconditional — "the six full bundles are `venue: local` … **SC1 remains OPEN** on
  venue-and-retention grounds" — while A.7 carries the either/or status sentence keyed on whether
  `evidence/qualification.jsonl` already holds a red `qualify-verdict` row. 165-06 runs in the same wave
  and may credit SC1 first (Task 3 (4)). In that order the sealed note would assert SC1 OPEN in A.4 and
  credited in A.7, inside one `sealedKind: amendment` digest — the exact "softened verdict read as a
  finding" shape threat T-165-28 is meant to prevent, inverted.
- Example fix (non-binding): phrase A.4's status clause by reference to A.7 ("status per A.7"), or declare
  the ordering dependency so only one branch is ever written.

## Advisories (info)

### A1. [dependency_correctness — 3b] Ordering between the two wave-1 plans is undeclared but order-tolerant

- Plans: 165-05 ↔ 165-06, both `wave: 1`, `depends_on: []`
- Evidence: 165-05 imports `classifyD89Capture`/`legIsFull` from `diagnostics/driver.mjs`, which 165-06
  Task 1 rewrites; 165-06's verifies run `audit diagnosis` over `165-DIAGNOSIS.md`, which 165-05 Task 2
  rewrites; 165-05's A.7 branches on 165-06's `qualification.jsonl`. No `files_modified` overlap exists
  (the file axis is clean), and both sides tolerate both orders, so this is a declaration/observability
  note rather than a correctness failure: a `coupling_justified` entry naming the pair would make the
  coupling visible instead of implicit.

### A2. [verification_derivation] Re-grade `venue` is asserted, not derived

- Plan: 165-05, Task 1
- Evidence: the tool stamps `venue: 'local'` as a constant "by construction" for each artefact. The six
  slots are local in `HUNT_SLOTS` and every committed `hunt-outcome` row says `venue: local`, so the value
  is true — but a mis-copied TAP would still be stamped local. Deriving it from the corresponding
  `hunt-outcome` row (or refusing a slot with no local hunt row) would keep the artefact purely derivative.

### A3. [scope_sanity] 165-06 is broad but within budget

- Evidence: 3 tasks (target 2–3), 10 `files_modified` entries (warning threshold), `estimate.tokens: 95000`
  with `confidence: med`. `workflow.smart_zone_tokens` is not set in `.planning/config.json`, so no
  calibrated budget exists to compare against; the token figure is uncalibrated and should not be read as
  precise. Task granularity is sound (TDD → disclosed workflow edit → bounded dispatch).

### A4. [traceability] The Gap-2 classifier fix predates both plans

- Evidence: `legIsFull`'s symmetric `journal_mode` rule and fixture 8 are already committed
  (`driver.mjs:584-596`), manifest `driverSha256` matches on-disk bytes, suite 10/10. No task in 05/06 owns
  that edit; 165-05 Task 1 proves its *effect* (six live `full` re-grades, reproduced today) and 165-06
  Task 1 preserves the pin. Recorded so the phase verifier does not look for a "gap-2 task" that does not
  exist.

### A5. [process] Two small process nits in the re-grade tool

- Plan: 165-05, Task 1
- Evidence: (a) the tool "append[s] one line per slot" to `summary.jsonl` without truncation, so a re-run
  after a partial failure yields 12 rows and fails its own `length==6` gate; (b) it re-implements the
  marker-admission rule instead of `parseD89Bundle`, which is **not exported** (only `legIsFull`,
  `classifyD89Capture`, `classifyFixtures` are) and which also enforces `namedFailed` — so the tool can
  grade the first marker line even where the named case did not fail. The threat model's line "the driver
  surface is imported, never re-implemented" overstates. Both are self-detected by the verify and neither
  affects the six committed bundles (exactly one marker line each, all named-failing).

### A6. [environment] Identity gates are already red at HEAD; `reseal-manifest` will fold the drift in

- Evidence: `audit contract` → `identity-seal-mismatch:server.js`, `:package.json`; `audit anchor` →
  `anchor-diff-nonempty:server.js|package.json|package-lock.json` (pre-existing; 165-VERIFICATION records
  the package.json/lock half as Info, `server.js` now also drifts). Neither plan runs those two gates, and
  the recapture's runner preflight does not consult them (`ciCapturePreflightProblems` → poll-contract counts
  + budget declaration, both green), so no dispatch is refused. But 165-06 Task 1's `reseal-manifest`
  recomputes `protectedSourceIdentities` from `git diff <anchor>`, i.e. it re-seals the current drift as
  baseline: after it runs, `audit anchor` will report only `anchor-diff-nonempty`, and a later verifier must
  not read that as "the phase touched server.js".

## Dimension roll-up

| # | Dimension | Result |
|---|---|---|
| 1 | Requirement coverage | `ENV-01` claimed by both plans; gaps 1–3 mapped to tasks; gap 4 unmapped → **W1** |
| 2 | Task completeness | 5/5 tasks carry files+action+verify+done and a `<fails_when>`; two content defects → **B1**, **W2** |
| 3 | Dependency correctness | cycle-free, valid refs, wave 1 with `depends_on: []`, `files_modified` intersection empty → PASS (+ **A1** for the 3b axis) |
| 4 | Key links | regrade↔classifier export ✓, amendment↔`seal-diagnosis` prepend ✓, retention↔`import-ci --recapture` ✓, authorization↔guard ✓ — with the artifact-path ambiguity → **W3** |
| 5 | Scope sanity | 2 and 3 tasks; no proof-plan creep; 06 at 10 files → **A3** |
| 6 | must_haves derivation | all truths behaviour-observable or mechanically grepped; no narration → PASS |
| 7 | Context / decisions | 165-REGRADE decisions 1–3 honored; **W4** on A.4/A.7 ordering |
| 7c | Architectural tier | capture/retention in the diagnostics driver, load/allowlist in the CI workflow, re-grade in diagnostics — matches the Responsibility Map → PASS |
| 8 | Nyquist (automated + `<fails_when>`) | 5/5 present, no TBD/N/A; **B3** on suppressed-error comparisons |
| 9 | Cross-plan data contracts | no shared entity transformed incompatibly; 05 only reads the classifier, 06 only rewrites it (**A1**) |
| 10 | AGENTS.md | zero new packages (both threat models), push to branch ref `d89-recapture` with `main` untouched (no release-tag trigger), append-only sealed discipline enforced by a byte-prefix gate → PASS |
| 11 | Research resolution | `## Open Questions (RESOLVED)`, five of five → PASS |
| 12 | Pattern compliance | both plans anchor on existing driver/165-02 idioms and the 163/164 append-only precedent; `regrade.mjs` has no PATTERNS entry by design (new tool, driver surface cited) → PASS |
| — | Path resolvability | every named file exists or is created earlier in the same plan; `/tmp/opencode` pre-created; `gh`/`jq`/`prettier` present → PASS (minus **W3**) |
| — | Failing direction | every `<automated>` failure is an exit code or an exact string; none relies on an unobservable state → PASS |

## Structured issues

```yaml
issues:
  - plan: "165-05"
    dimension: task_completeness
    severity: blocker
    task: 1
    required_property: "each task's prescribed implementation can pass that task's <automated> chain as written"
    description: "Task 1 prescribes a regrade.mjs that uses console with imports limited to node:fs/path/crypto/url. .planning/**/*.mjs receives no globals from eslint.config.js (files: ['**/*.js'] does not cover .mjs; --print-config -> globals: null), so a bare console reference is no-undef; driver.mjs only escapes because line 32 imports console from node:console. The same verify requires npx eslint on the new file to pass, and fails_when lists a new eslint error as failure."
    fix_hint: "import console from 'node:console' (driver precedent), or restate the lint environment and drop the claim that console is free"

  - plan: "165-06"
    dimension: dependency_correctness
    severity: blocker
    task: 1
    required_property: "the single authorized slot is consumed by its first dispatch; a burned slot cannot be re-dispatched"
    description: "recaptureGuardProblems reports already-consumed only when a recapture-import row exists, but the retention-failure branch (Task 3 step 2) writes recapture-retention-failure and no import row and stops. Nothing else marks consumption (runner-side watch-intent/watch-outcome-raw rows are discarded with the runner; the authorization row records no dispatch), so after a burned slot the pre-launch guard returns [] and a second dispatch is permitted — contradicting the plan's prohibition and threat T-165-31."
    fix_hint: "treat any dispatch evidence for the slot (retention-failure row, authorization carrying runId) as consumed, or record a durable recapture-dispatch row the guard keys on"

  - plan: "165-06"
    dimension: verify_command_format_sanity
    severity: blocker
    task: 3
    required_property: "an unreadable or corrupt ledger fails the chain; only true absence is tolerated"
    description: "Two comparisons swallow jq errors into a passing default: `jq -s '...' \"$Q\" 2>/dev/null || echo 0` compared with -eq 0, and `! jq -s '...' \"$Q\" 2>/dev/null | grep -q red`. qualification.jsonl does not exist at execution start, so absence handling is needed, but the same suppression converts a corrupt file into a PASS of the 'no red qualify-verdict for a non-full grade' assertion — the only gate in the chain that reads qualification.jsonl."
    fix_hint: "test ! -e \"$Q\" || jq -e '([.[]|select(.kind==\"qualify-verdict\" and .stage==\"red\")]|length)==0' \"$Q\""

  - plan: null
    dimension: requirement_coverage
    severity: warning
    required_property: "every failed truth in 165-VERIFICATION is attributable to a task in this set or explicitly deferred with a named destination"
    description: "Gap 4 truths (25, 29, 30, 32; PBU 26, 31 — seal-candidate, qualify --stage proof 20/20, PG contrast batch, retirement writer) appear in no task of 165-05/165-06 and in no deferral statement. 165-05 A.7 says only that SC2/SC3/SC4 are untouched, and 165-VERIFICATION states no later phase absorbs them (167 assumes every scoped item is fixed), so re-verification would re-score them with no owner."
    fix_hint: "one deferral sentence naming the destination phase for the proof/contrast/retirement tooling"

  - plan: "165-06"
    dimension: task_completeness
    severity: warning
    task: 1
    required_property: "each task's <files> names every path its action writes"
    description: "Task 1's action writes evidence/recapture/D89R-01-authorization.json and registers it via record --file, but Task 1's <files> omits evidence/recapture/ (only the plan-level files_modified carries it), so task-scoped commit selection would leave the JSON untracked beside a committed row that cites it."
    fix_hint: "add evidence/recapture/ to Task 1's <files>"

  - plan: "165-06"
    dimension: key_links_planned
    severity: warning
    required_property: "the uploaded artifact member path and the path import/verify read are the same, stated once"
    description: "The TAP is named at three paths: Task 1 copies it beside report.json (evidence/ci/<run>/stdout.tap) and stamps tapPath; Task 2 uploads evidence/raw/<slot>/stdout.tap and its read_first claims this must match the run-dir copy, which it does not; Task 3 and must_haves require evidence/ci/<RUN-ID>/stdout.tap. Only the raw path is in the upload list, and the artifact member path depends on upload-artifact's least-common-ancestor resolution across two subtrees (the six existing flat run dirs contain no evidence/raw member, so they do not settle it). A nested member would be recorded as tap-not-retained, burning the single slot on a path artefact."
    fix_hint: "add the run-dir copy to the upload list as well, and distinguish 'TAP absent' from 'TAP at an unexpected path' in the retention-failure record"

  - plan: "165-05"
    dimension: context_compliance
    severity: warning
    task: 2
    required_property: "the amended note states SC1's status consistently in every section under either execution order"
    description: "A.4 asserts unconditionally that SC1 remains OPEN on venue-and-retention grounds, while A.7 carries the either/or status keyed on evidence/qualification.jsonl. 165-06 runs in the same wave and may credit SC1 first, in which order the sealed note asserts SC1 OPEN in A.4 and credited in A.7 under one amendment digest."
    fix_hint: "phrase A.4's status clause by reference to A.7, or declare the ordering dependency so only one branch is written"

  - plan: null
    dimension: dependency_correctness
    severity: info
    required_property: "ordering between same-wave plans is declared, not implied"
    description: "165-05 and 165-06 are both wave 1 with depends_on: []; 165-05 imports the classifier that 165-06 Task 1 rewrites, 165-06's verifies run audit diagnosis over the note 165-05 Task 2 rewrites, and 165-05 A.7 branches on 165-06's qualification.jsonl. No files_modified overlap exists and both orders are tolerated, so this is declaration-only."
    fix_hint: "add a coupling_justified entry naming the pair, or move one plan to wave 2"

  - plan: "165-05"
    dimension: verification_derivation
    severity: info
    required_property: "every graded field in a re-grade artefact is derived from repository bytes or the ledger"
    description: "venue: 'local' is stamped as a constant rather than derived from the matching hunt-outcome row or refused when absent, so a mis-copied TAP would still carry venue local."
    fix_hint: "derive venue from the slot's hunt-outcome row and refuse a slot with no local hunt row"

  - plan: "165-06"
    dimension: scope_sanity
    severity: info
    required_property: "each plan stays within the per-plan context budget"
    description: "3 tasks (in target) but 10 files_modified entries and estimate.tokens 95000 at confidence med; .planning/config.json has no workflow.smart_zone_tokens, so no calibrated budget exists and the figure is uncalibrated."
    fix_hint: "none required; treat the estimate as indicative and watch the dispatch task for context pressure"

  - plan: "165-05"
    dimension: verification_derivation
    severity: info
    required_property: "phase-level failed truths trace to bytes produced or verified by the plan set"
    description: "The Gap-2 legIsFull fix and fixture 8 are already committed (driver.mjs:584-596, manifest driverSha256 in sync, suite 10/10); no task in 165-05/165-06 owns that edit. 165-05 Task 1 proves its effect and 165-06 Task 1 preserves the pin."
    fix_hint: "none; recorded so the phase verifier does not look for a non-existent gap-2 task"

  - plan: "165-05"
    dimension: task_completeness
    severity: info
    required_property: "a deterministic tool's output is idempotent across re-runs"
    description: "regrade.mjs appends to summary.jsonl without truncation (a re-run yields 12 rows and fails length==6), and it re-implements the marker-admission rule rather than the unexported parseD89Bundle, which also enforces namedFailed."
    fix_hint: "truncate summary.jsonl at start, and either export parseD89Bundle or note in-file that the marker rule is duplicated because the driver must not be edited"

  - plan: null
    dimension: architectural_tier_compliance
    severity: info
    required_property: "each capability sits in its Responsibility Map tier"
    description: "audit contract and audit anchor are red at HEAD on server.js/package.json/package-lock.json (pre-existing). Neither plan runs those gates and the recapture preflight ignores them, but 165-06 Task 1's reseal-manifest recomputes protectedSourceIdentities from git diff <anchor>, folding the current drift into the new baseline so audit anchor afterwards reports only anchor-diff-nonempty."
    fix_hint: "none in scope; the phase verifier must not read the post-reseal identity seal as proof that the phase touched server.js"
```

## Recommendation

**3 blockers and 4 warnings require revision before execution; 6 advisories need no action.** The
blockers are cheap to fix (one import line, one guard predicate, one existence test) and none of them
changes the plans' shape: the arc — mechanical re-grade → append-only amendment → structural retention →
one bounded re-capture with credit only when the bytes earn it — is correct, matches the owner's three
authorized gaps, and each mechanism was traced to code that exists or that the plan genuinely creates.
Fix B1–B3 and W1–W4, then re-run this gate; the plan set is then executable.

---

_Verified: 2026-12-09 · plan-checker (goal-backward, pre-execution) · HEAD `56f5f464`, working tree clean_