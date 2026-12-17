# Phase 190: Campaign Close - Research

**Researched:** 2026-12-16
**Domain:** v3.30 SEC-06+ campaign close, release, and bookkeeping reconciliation
**Confidence:** HIGH (repo/audit evidence read directly; release sequence governed by locked context and repo gates)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Create one **20-row disposition ledger** (MED-01..09, LOW-01..09) inside the close artifacts — each row carries phase, fix commit, named regression test, and status. Fix stale bookkeeping **in-place** (not annotate-only): `REQUIREMENTS.md` MED-05 checkbox + SEC-07 traceability row ("Not started" → Complete), `ROADMAP.md` 186 plan checkboxes, and 186/187 review ledgers where gap-closure plans already fixed the item.
- **D-02:** **Fix substantive open warnings in-phase** with pre-fix-failing regression tests (e.g. 188 WR-01 `enablePush` unsubscribe-on-failure, WR-02 device-cap race, WR-03 IPv6 deny-list if still valid; triage any other remaining open warning such as 186 WR-07). Verify items already fixed by gap closure get commit citations in the ledger. **Record every remaining info item as `skipped`/`deferred` with rationale** in its phase disposition ledger (185 IN-01..02, 186 IN-01, 188 IN-01..02, 189 IN-01..06). No code change for info-only items.
- **D-03:** Run `npx semgrep --config auto` over the whole repo (respecting `.semgrepignore`), save raw output as phase evidence, and triage every result: fix high/critical findings on touched security surfaces in-phase; record any pre-existing/out-of-scope result as accepted-risk with rationale.
- **D-04:** Release **`v3.30.0`** (minor bump): sync `package.json` + `package-lock.json` to 3.30.0, update the REL-01 pin in `test/release-identity.test.mjs`, add the missing phase-189 CHANGELOG entry and a consolidated `[3.30.0]` close entry (keep existing 3.29.x per-phase entries). Push the 31 local commits + release commit, create an **annotated tag `v3.30.0` by explicit SHA** (never relative refs), push the tag, and confirm the `docker-publish` job succeeds via `gh run list --repo jmaillot/Projects-Studio --limit 1`.
- **D-05:** Write the milestone audit record at **`.planning/v3.30-MILESTONE-AUDIT.md`** (requirements traceability, 20-row ledger, semgrep evidence, gate counts/exit codes, release/tag facts) plus the standard `190-VERIFICATION.md`. Keep phases 185–190 **in place** (no phase archive move); update `MILESTONES.md`, `PROJECT.md`, `STATE.md`.
- **D-06:** The Phase 190 integrated gate is one run at the candidate commit of: **`npm test`** (full suite, fail 0), **`npm run lint`**, **`npm run format:check`**, **`npm run build`** (prebuild runs `i18n:scan`). Record exact counts/exit codes in `190-VERIFICATION.md` + the milestone audit. No separate targeted subset rerun (campaign regression files are inside `test/*.test.mjs`).
- **D-07:** Closure is proven by **(a)** the 20-row ledger with fix commit + named regression test verified present and green in the full suite, **(b)** semgrep re-sweep + triage, **(c)** the full gate green. No re-running of audit-skill probes and no fresh audit run.
- **D-08:** Close both **in-phase**: flip `185/186/187-VALIDATION.md` from `draft` to `validated` (Nyquist fill/audit) AND fix the two `188-UI-REVIEW.md` items — pending/`aria-busy` state on the push "Test send" and enable buttons (`src/actions/actions.js`), and `refreshPushState()` after a test send — with tests. No carried process debt.
- **D-09:** Keep existing 3.29.x CHANGELOG entries, backfill the missing phase-189 entry at its release slot, and add a consolidated `## [3.30.0]` close entry covering campaign close + phase 190. Sync `package.json` + `package-lock.json` + REL-01 pin in the same release commit **before** tagging.

### the agent's Discretion

- Exact 20-row ledger table layout and placement inside `.planning/v3.30-MILESTONE-AUDIT.md` (or phase-dir companion).
- Exact audit-document headings/wording and evidence formatting for semgrep + gate.
- How to flip 185–187 VALIDATION.md to `validated` (evidence check / validate-phase mechanics) and how to record triage rationale for open info rows.
- Implementation details of the two 188 UI fixes (follow the existing `aria-busy` loading pattern; add the minimal tests).
- Commit granularity and CHANGELOG wording within the locked release sequence.

### Deferred Ideas (OUT OF SCOPE)

- None — discussion stayed within phase scope. Explicitly rejected alternatives (not deferred): fresh security-audit re-run, per-finding audit-skill probe replay, e2e in the close gate, archiving phase directories at close, and fixing every info-level review item.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-01 | MCP archived-workspace gate closes `mcp.js:authenticate.archived-workspace-gate-missing`. | Phase 185 ledger row: fix `4f78e024`, named cell `Red-MED-01 [T-185-01]` in `test/mcp-residual-gates.test.mjs`; verify current ledger/checkbox status. |
| MED-02 | MCP projections run redactDoc parity for hidden-private rows. | Phase 185 ledger row: fix `ed34479d`, cells `Red-MED-02a..02d [T-185-01]`; verify current ledger status. |
| MED-03 | MCP session registry stops retaining full doc copies and caps sessions/keys. | Phase 185 ledger row: fixes `fc42e7c6` + `f2477033`, cells `Red-MED-03a [T-185-05]`, `Red-MED-03b [T-185-06]`, static `MED-03 [T-185-01]`; verify current ledger status. |
| MED-04 | Doc-PUT notification attribution is server-derived. | Phase 186 ledger row: fix `f8f91ee1`, `test/doc-put-merge-integrity.test.mjs` `Red-MED-04*` cells. |
| LOW-01 | Doc-PUT cannot flip `allowInviteGuests` past the lead gate. | Phase 186 ledger row: fix `3ee2ca10`, `Red-LOW-01*` cells. |
| LOW-02 | Guest cannot widen scope through doc-PUT merge. | Phase 186 ledger row: fix `7fa253b3` + gap closure `48d741fc`, `Red-LOW-02..02g` cells (incl. `Red-LOW-02d`, `Red-LOW-02g [T-186-15]`). |
| LOW-03 | `data.files` merge rejects foreign file ids. | Phase 186 ledger row: fixes `70837cf8`, `a6bd2470`, `1a54d97e`, six `Red-LOW-03*` cells. |
| MED-05 | Login throttle keys on resolved account and scrypt DoS is bounded. | Phase 187 ledger row: fix `0f54a584` + gap closure `b89dd1e1`/`fdae9072`/`9301393a`/`dbdd44e4`; `test/login-throttle.test.mjs` `MED-05*` + 187-04 `MAJ-01..04` cells. `REQUIREMENTS.md` MED-05 checkbox is still `[ ]` ([VERIFIED: .planning/REQUIREMENTS.md:26]) and must be flipped. |
| MED-06 | Armed-boot operator stamp requires verified ADMIN_EMAIL. | Phase 187 ledger row: red `d7cb5dd2`, fix `30135c86`, `test/bootstrap-stamp.test.mjs` `MED-06a/b/c`. |
| LOW-04 | Recovery codes are salted, not bare unsalted sha256. | Phase 187 ledger row: red `6c7ed62a`, fixes `3803a050`/`d8e99b98`, `test/recovery-hash.test.mjs` + `test/tfa-login.test.mjs` legacy-burn e2e. |
| MED-07 | Push test route held-send fan-out is bounded/guarded. | Phase 188 ledger row: fixes `18ed67ce`/`7d08a210` + gap closure `d5eb2687`/`98636afa`; `test/push-email-hygiene.test.mjs` `MED-07 D-01`, `MED-07 D-03`, `MED-07 D-02/D-13` cells. |
| MED-08 | Notification sender identity is server-derived. | Phase 188 ledger row: fixes `18ed67ce`/`7d08a210`; `test/push-email-hygiene.test.mjs` `MED-08 D-05/D-06 pin` cells. |
| LOW-05 | Push status has no row-deletion existence oracle. | Phase 188 ledger row: fixes `18ed67ce`/`7d08a210` + gap closure `d5eb2687`/`98636afa`; `LOW-05 D-07` and gap-closure `CR-01` cells. |
| LOW-06 | Push fan-out is detached/bounded with error capture. | Phase 188 ledger row: fix `18ed67ce`/`7d08a210`; `LOW-06 D-04` cell. |
| LOW-07 | `pushEndpointOk` screens resolved endpoint IPs. | Phase 188 ledger row: fixes `18ed67ce`/`d5eb2687`; `LOW-07 D-08/D-09`, `WR-07`, `WR-02` cells in `test/push-email-hygiene.test.mjs` + `test/webhook-ssrf.test.mjs`. |
| LOW-08 | Stale queued-email claims cannot steal a retried row. | Phase 188 ledger row: red `68da47ac`, fixes `c7a424f5`/`b489ca64`, three `LOW-08 lease` cells + `test/db-adapter.test.mjs`. |
| MED-09 | Uploads have bounded retention; live references never expire. | Phase 189 ledger row: red `7ef6f4bd`, fixes `b0c9cd17`/`b1a7d5b7`, 8 cells in `test/upload-retention.test.mjs`. |
| LOW-09 | Timer start route enforces `projectPermFor` tier. | Phase 189 ledger row: reds `7dd1bb08`/`015c4525`, fixes `2432d7ca`/`278efa17`, 9 `low09` cells in `test/time-timer.test.mjs`. |
| Campaign close | Zero confirmed findings left open; audit, gate, release. | **CRITICAL GAP:** the audit pool has 20 remaining confirmed findings, but REQUIREMENTS defines only 18 IDs. `F15 server.js:wsLeaveMatch.owner-count-toctou` and `F17 backup-runs-visible-predicate-omitted-on-non-list-readers` are unassigned and still unfixed; see Open Questions. |

</phase_requirements>

## Summary

Phase 190 is a verification-and-release phase over phases 185–189, not a feature phase. The repository already contains the campaign fixes, regression suites, per-phase ledgers, and security registers; the close must make the account of that work true and shippable. The locked sequence is: reconcile the disposition ledger/bookkeeping, close substantive open review warnings with red-first tests, flip 185/186/187 validation declarations, run the semgrep re-sweep, run the single integrated gate at the release candidate, cut and push `v3.30.0`, and record the milestone audit/verification/state updates.

**Primary recommendation:** Resolve the **20-confirmed-findings vs 18-requirement-ID scope gap** before planning any ledger claims: `F15` (medium) and `F17` (low) are confirmed by the audit, have no `MED-xx`/`LOW-xx` requirement ID, and are still unfixed in the current tree. Fix both in-phase with red-first tests (and give them ledger rows), or explicitly amend the milestone closure statement; do not write “zero confirmed findings open” over an 18-row ledger. After that, follow the locked D-01..D-09 order, using local `semgrep` rather than `npx semgrep` (which fails in this environment). Expect 10 medium + 10 low remaining audit findings, not the 9 medium + 11 low currently stated in ROADMAP/PROJECT.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Disposition ledger + bookkeeping reconciliation | Planning artifacts / repo docs | Audit evidence (`run-1`) | No runtime behavior; source of truth is `.planning/` artifacts and audit `findings.json`. |
| F15 last-owner / role-demotion guards | API/backend (`server.js`) | Database transaction layer (`db.tx`) | Ownership count must be read using the transaction's own scope inside the same transaction as the membership mutation (SQLite and PostgreSQL parity). |
| F17 backup-run per-run visibility | API/backend (`server.js`) | MCP server (`mcp.js`) / DB reads | Every reader/mutator of `backup_runs` must share one fail-closed per-run scope predicate; MCP is a second projection surface. |
| 188 WR-01 unsubscribe-on-failure | Browser/client (`src/core/push.js`) | — | Narrow client cleanup to permanent device-limit refusal; do not destroy existing/shared subscriptions on transient failures. |
| 188 WR-02 device-cap transaction | API/backend (`server.js`) | Database transaction layer | Own-row lookup, cap count, and `created_at` must come from the in-transaction scope after the pg lock. |
| 188 WR-03 IPv6/SSRF deny-list | Shared server security module (`webhook-ssrf.js`) | API/backend callers (`pushEndpointOk`, webhook delivery) | One fail-closed IP screen shared by webhook and push paths; no regex textual prefixes. |
| 188 UI pending state + refresh | Browser/client (`src/actions/actions.js`) | Settings rendering (`src/pages/settings.js`) | Button pending/`aria-busy` and `refreshPushState()` are SPA interaction concerns; server already enforces budgets. |
| 185/186/187 Nyquist validation flips | Planning artifacts / repo docs | Existing test suites | `VALIDATION.md` frontmatter and evidence audit; no new runtime behavior. |
| Semgrep re-sweep + triage | Release/security tooling | `.planning/phases/190-campaign-close/` evidence | Whole-repo scanner output is evidence for the audit record; fixes only high/critical on touched surfaces. |
| Release identity / tag / publish | Release repository surface | GitHub Actions (`ci.yml` `docker-publish`) | `package.json`, lockfile, CHANGELOG, and REL-01 pin must agree before tagging; tag push triggers publish. |

## Standard Stack

### Core (no new packages)

| Tool / Library | Version | Purpose | Why Standard |
|---------------|---------|---------|--------------|
| Node.js | `>=24`; measured `v24.21.0` | Runtime and test runner | Project `engines.node` is `>=24` ([VERIFIED: package.json:28-30]); `node:test` is dependency-free. |
| `node:test` | Built-in | Regression and full-suite execution | `npm test` runs `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` ([VERIFIED: package.json:21]). |
| ESLint | `^10.15.0` | Lint gate | Existing `npm run lint` → `eslint .` ([VERIFIED: package.json:20]). |
| Prettier | `^3.10.1` | Format gate | Existing `npm run format:check` → `prettier --check .` ([VERIFIED: package.json:26]). |
| Vite | `^8.3.8` | Build gate | Existing `npm run build`; `prebuild` runs `node scripts/i18n-scan.mjs` ([VERIFIED: package.json:10-12]). |
| Semgrep CLI | Local `1.189.0` at `/home/jmaillot/.local/bin/semgrep` | Whole-repo security re-sweep | D-03 scanner; local binary verified; `npx semgrep --version` exits 1 with `npm error could not determine executable to run`. Use `semgrep --config auto` and record the command deviation. |
| Git | `2.53.0` | Release commits/tags | Required for explicit-SHA annotated tagging and remote verification. |
| GitHub CLI (`gh`) | `2.107.0`, authenticated as `jmaillot` | docker-publish confirmation | D-04/AGENTS require `gh run list --repo jmaillot/Projects-Studio --limit 1`. |

**Installation:**
```bash
# No npm install / no new package is planned for Phase 190.
# The release is a version-file bump plus existing dev/runtime dependencies already present.
```

**Version verification:** No package is added. `package.json` currently declares `"version": "3.29.14"` ([VERIFIED: package.json:3]); `package-lock.json` root and `packages[""]` also read `3.29.14` (shell inspection). Node/npm/git/gh/semgrep versions were probed in this session.

## Package Legitimacy Audit

**None — no external package is installed or added in Phase 190.** `package.json` and `package-lock.json` change only through the version bump required by D-04/D-09; no `npm install` or dependency edit is planned. Existing dependencies were already present in the repository.

## Architecture Patterns

### System Architecture Diagram

```text
CONTEXT D-01..D-09 + audit run-1 findings.json + 185–189 artifacts
        |
        v
[Reconcile scope: 18 requirement IDs + 2 unlabelled confirmed findings F15/F17]
        |
        +--> [F15/F17 red-first fixes] ----+
        +--> [188 WR-01/02/03 red-first] --+--> [D-08 UI pending + refresh tests]
        +--> [255/186/187 VALIDATION flips] +--> [Ledger/bookkeeping in-place edits]
        |
        v
[Semgrep re-sweep: semgrep --config auto] --> raw evidence + triage (fix high/critical on touched surfaces)
        |
        v
[Release identity commit: package 3.30.0 + lock 3.30.0 + CHANGELOG [3.30.0] + REL-01 pin]
        |
        v
[Integrated gate: ONE run at candidate commit: npm test / lint / format:check / build]
        |
        v
[Push main] --> [annotated tag v3.30.0 by explicit SHA] --> [push tag]
        |
        v
[gh run list / docker-publish success confirmation] --> [v3.30-MILESTONE-AUDIT + 190-VERIFICATION + STATE/PROJECT/MILESTONES/ROADMAP updates]
```

### Recommended Project Structure

```text
.planning/
├── phases/
│   └── 190-campaign-close/
│       ├── 190-CONTEXT.md              # locked decisions (read-only upstream)
│       ├── 190-RESEARCH.md             # this file
│       ├── 190-VERIFICATION.md         # new: standard phase verification
│       └── evidence/                   # new: raw semgrep output + gate evidence
├── v3.30-MILESTONE-AUDIT.md            # new: traceability, 20-row ledger, semgrep, gate, release facts
├── REQUIREMENTS.md                     # update MED-05 checkbox, SEC-07 traceability, campaign close
├── ROADMAP.md                          # update 186 plan checkboxes, Phase 190 status/metrics
├── PROJECT.md                          # update milestone close record/remaining candidates
├── STATE.md                            # update current position/close state
└── MILESTONES.md                       # add v3.30 shipped entry
CHANGELOG.md                            # backfill phase 189; add [3.30.0] first heading
package.json / package-lock.json        # 3.30.0
test/release-identity.test.mjs          # REL-01 pin 3.30.0
```

### Pattern 1: Disposition ledger as the single source of truth

`D-01` asks for one ledger with phase, fix commit, named regression test, and status. The seed mapping is in the `Phase Requirements` table above and in the 185–189 `SUMMARY.md` files. Each row must distinguish:
- **fixed**: commit exists and named test is present/green in the full suite;
- **skipped/deferred**: rationale recorded (info-only items), no code change;
- **open**: must not remain for a confirmed finding at close.

**Anti-pattern:** copying phase summaries as truth without checking the current tree/ledger. Several ledgers are stale in both directions (see Pitfalls).

### Pattern 2: Red-first fixes for substantive warnings / missing findings

For every code fix added in Phase 190 (F15, F17, 188 WR-01/02/03, UI pending state), add the named regression test first, observe the pre-fix failure, commit the red test, then apply the fix and make it green. The existing campaign suites and `test/helpers/server.mjs` provide the harness pattern; do not weaken existing pins.

### Pattern 3: Release identity and explicit-SHA tag

`test/release-identity.test.mjs` enforces four-surface equality: `package.json`, `package-lock.json` root version, `package-lock.json` `packages[""]` version, and the first `## [x.y.z]` CHANGELOG heading ([VERIFIED: test/release-identity.test.mjs:33-54]). It also resolves every relative CHANGELOG link from the repository root ([VERIFIED: test/release-identity.test.mjs:77-93]). Use the existing `npm version 3.30.0 --no-git-tag-version` mechanics (documented in the test header) to update both lock fields without creating a tag, update the REL-01 pin literal, then run the gate before pushing/tagging.

### Anti-Patterns to Avoid

- **Claiming zero open findings with only the 18 MED/LOW IDs:** F15 and F17 are confirmed and unfixed; the ledger must account for them or the closure statement must be amended.
- **Blindly flipping 186 WR-01..06 to `fixed`:** 186-05 explicitly fixed CR-01/CR-02; its summary states `WR-01..WR-06 remain dispositioned out of scope` ([CITED: .planning/phases/186-doc-put-merge-integrity/186-05-SUMMARY.md:170]). Triage them under D-02; only mark what was actually fixed.
- **Patching only the list endpoints for F17:** `/api/backup/runs/current`, legacy task/manual history, rotation-preview, REST verify-checksum, and MCP `verify_backup_checksum` are all in scope of the audit finding.
- **Using regex prefix matching for IPv6 deny-list:** replace with numeric/canonical IP parsing or approved range checks; cover expanded loopback/unspecified, IPv4-embedded forms, multicast, and IPv4 multicast/broadcast.
- **Unsubscribing the browser subscription on every `!r.ok`:** only the permanent device-limit refusal should trigger cleanup; preserve the WR-06 test behavior.
- **Running `npx semgrep` blindly:** it fails with exit 1 in this environment; use the installed `semgrep --config auto` and record the exact command/evidence.
- **Tagging `HEAD` after later docs commits without recording facts:** tag by explicit measured SHA; verify `^{commit}`, remote equality, and the tag-triggered `docker-publish` run.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Release version sync | Hand-edit `package.json`, lock root, `packages[""]`, and pin separately in four files without the gate | `npm version 3.30.0 --no-git-tag-version` + update REL-01 pin + `test/release-identity.test.mjs` | The test exists specifically to catch split-brain versions and CHANGELOG heading drift; lockfile has two version fields. |
| Last-owner atomic check | Another ad-hoc count outside `db.tx` | In-transaction `scope.get` using the same owner-count SQL shape as `ownerCount` | SQLite tx mutex and PostgreSQL `for update` lock serialize the transaction, not outside-tx reads. |
| Backup-run visibility | Separate bespoke membership checks on each backup route | Extract/reuse the existing fail-closed `visible` predicate shape from `server.js` all=1 branch and the MCP replica | Keeps per-run semantics, instance-tier parity, and fail-closed unparseable-scope behavior consistent. |
| IP deny-list | Another string-prefix regex or a new npm dependency | Existing `ssrfOk`/`deniedIp` module with numeric parsing/range checks; built-in `net.isIP`/`net.BlockList` is available | No new dependencies; deny-list must be spelling-independent and fail-closed. |
| Button pending state | New CSS/JS spinner framework | Existing `aria-busy` loading pattern required by `188-UI-REVIEW.md` (disable originating button + set `aria-busy`, restore in `finally`) | Matches the existing Settings loading idiom and avoids new UI surface. |
| Semgrep evidence/triage | Custom scanner or re-running audit-skill probes | `semgrep --config auto`, saved raw output, triage per result | D-03/D-07 explicitly lock the scanner and prohibit probe replay. |
| Validation declarations | Rebuilding 185–187 test infrastructure from scratch | Existing test suites + `185/186/187-VALIDATION.md` evidence audit; flip frontmatter to `validated`/`nyquist_compliant: true`/`wave_0_complete: true` after verifying evidence | 188/189 `VALIDATION.md` show the exact validated target shape; tests already exist. |
| Release tag/publish confirmation | Manual Docker build/push or guessing CI status | `git tag -a v3.30.0 -m "..." <sha>`, push tag, `gh run list --repo jmaillot/Projects-Studio --limit 1` (select tag run / check `docker-publish`) | `ci.yml` `docker-publish` is tag-triggered and conditional on `refs/tags/v` ([VERIFIED: .github/workflows/ci.yml:3-6,134-138]). |

**Key insight:** Phase 190 should add almost no product code. Most work is evidence reconciliation; the only runtime changes are the explicitly identified residual fixes, and they belong in the existing security surfaces and test harnesses.

## Common Pitfalls

### Pitfall 1: 20 confirmed findings vs 18 requirement IDs (CRITICAL scope gap)
**What goes wrong:** The ledger is specified as “20-row” but `REQUIREMENTS.md` defines only `MED-01..09` and `LOW-01..09` (18 rows; verified by counting the requirement bullets: 18). The audit `findings.json` has 20 confirmed non-high rows remaining after v3.29 closed 2 of the 22 medium/low pool, and two of them—`F15 server.js:wsLeaveMatch.owner-count-toctou` (medium) and `F17 backup-runs-visible-predicate-omitted-on-non-list-readers` (low)—have no requirement ID and no phase 185–189 fix. Both still reproduce in the current source: F15’s guards remain outside `db.tx` at the leave/DELETE/PATCH sites; F17’s sibling backup readers/mutators still lack per-run visibility.
**Why it happens:** The milestone labels/summary used 18 MED/LOW IDs and mis-stated the severity split; the audit pool was not fully mapped into requirement IDs.
**How to avoid:** Add explicit ledger rows for F15/F17 (e.g. `MED-10`/`LOW-10` or fingerprint-labelled rows), fix them red-first, and update the closure/traceability statement. If owner scope rejects those fixes, amend the “zero confirmed findings” condition honestly before writing the audit.
**Warning signs:** Ledger row count is 18; grep for `wsLeaveMatch.owner-count-toctou` or `backup-runs-visible-predicate-omitted` returns nothing in `.planning`; audit findings still have no disposition.

### Pitfall 2: Severity counts are wrong (10 medium + 10 low, not 9 + 11)
**What goes wrong:** ROADMAP/PROJECT say “9 medium + 11 low”; the audit `findings.json` confirmed non-high remaining pool after v3.29’s two closures is 10 medium + 10 low. The 18 campaign IDs include relabelled audit rows (MED-08 is an audit low, LOW-04 an audit medium), which makes the split confusing.
**Why it happens:** Requirement labels `MED-`/`LOW-` were assigned by campaign sequence, not audit severity.
**How to avoid:** Record both the campaign ID and the audit severity in the ledger, and correct the milestone statement to the measured 10 medium + 10 low (or explain the relabel mapping). Do not “fix” by changing the audit evidence.
**Warning signs:** Any summary still says 9 medium + 11 low; no note explaining MED-08/LOW-04 relabelling.

### Pitfall 3: Stale release facts (“31 local commits”, HEAD, tags)
**What goes wrong:** CONTEXT/STATE say 31 unpushed commits, but current `git status --short --branch` reports `## main...origin/main [ahead 33]`, HEAD `4a5967b990e0c6e3033ec125957fab38cae3d071`; latest tag is `v3.29.14`; no `v3.30*` tag exists. Phase 190 adds more commits.
**Why it happens:** The count was captured before earlier commits landed.
**How to avoid:** Re-measure with `git rev-list --count origin/main..HEAD` at push time; never hardcode 31 in release text. Record the actual candidate SHA, commit list count, tag object id, and `^{commit}` equality in the audit.
**Warning signs:** Release notes say “31 commits” while `rev-list --count` differs; tag created on a relative ref like `HEAD~1`.

### Pitfall 4: Release identity gate pitfalls
**What goes wrong:** CHANGELOG first heading must equal `3.30.0`; `package.json`, lock root, lock `packages[""]`, and the REL-01 pin all must agree; every relative CHANGELOG link must resolve from repo root. Existing CHANGELOG first heading is `## [3.29.14]` and the REL-01 pin literal is `'3.29.14'`.
**Why it happens:** Four release surfaces plus a link sweep; the repo has prior precedent of manifest-only bumps (v3.29.9 → v3.29.10 heal).
**How to avoid:** Bump all four surfaces in the same release commit before tagging; update the pin literal; backfill phase-189 entry + consolidated `[3.30.0]`; run `node --test test/release-identity.test.mjs` before the full gate. Note existing CHANGELOG sequence jumps from `3.29.7` to `3.29.4` (no `.5`/`.6` headings) — do not fabricate history; keep existing entries per D-09.
**Warning signs:** Release-identity test fails on first heading/lock/pin; CHANGELOG entry links to `.planning/phases/...` from root incorrectly.

### Pitfall 5: Blind ledger reconciliation can create false “fixed” rows
**What goes wrong:** D-01/CONTEXT says 186-05 fixed `CR-01/CR-02/WR-01..06`, but 186-05 summary line 170 says `WR-01..WR-06 remain dispositioned out of scope`; only CR-01 and CR-02 were gap-closed. 187 MAJ-01..04 were fixed by 187-04 (commits `b89dd1e1`, `fdae9072`, `9301393a`, `dbdd44e4`), while MIN-01..05 remain info-tier minors. D-02’s example list omits 187 MIN-01..05.
**Why it happens:** Stale top-level notes summarize intent rather than actual commits.
**How to avoid:** Verify each row against the actual commit/cell; flip CR-01/CR-02 and 187 MAJ-01..04 with commit citations; triage 186 WR-01..07 under D-02 (fix substantive ones; record skipped/deferred rationale for non-substantive/test-only); record 187 MIN-01..05 as skipped/deferred with rationale. Do not mark 186 WR-01..06 fixed without a fix commit.
**Warning signs:** Fixed rows cite no commit/test; 186 WR-01..06 status changed solely because CONTEXT mentioned them.

### Pitfall 6: `npx semgrep` fails in this environment
**What goes wrong:** `npx semgrep --version` exits 1 with `npm error could not determine executable to run`; the installed local binary is `/home/jmaillot/.local/bin/semgrep` version `1.189.0`.
**Why it happens:** npm npx resolution/package-bin mismatch; not a scanner failure.
**How to avoid:** Run `semgrep --config auto` from repo root (respects `.semgrepignore`), capture raw stdout/stderr and exit code as phase evidence, and note the command deviation from the literal D-03 wording in the audit. Do not install a new package.
**Warning signs:** Gate/audit claims semgrep ran but evidence is empty or `npx` error is silently ignored.

### Pitfall 7: F17 fix misses sibling surfaces or widens instance tier
**What goes wrong:** Patching only `?taskId=manual` leaves `/api/backup/runs/current`, `/api/backup/runs?taskId=<task>`, `/api/backup/rotation-preview`, REST `POST /api/backup/verify-checksum`, and MCP `verify_backup_checksum` exposing/mutating foreign run rows. Alternatively, replacing REST’s instance-tier check with MCP’s “operator gate covers instance” can regress WR-04/T-92-01 parity.
**Why it happens:** The `visible` predicate is duplicated on the unified list and MCP list only; the legacy filter only drops instance rows.
**How to avoid:** Extract one shared per-run scope predicate (preserving REST instance-admin tier and fail-closed unparseable scope), apply it to every listed surface, include `scope` in row selects, and refuse keyed `restoreArchiveMissing` before any verify/checksum write for invisible runs. Add foreign restore_operator tests for manual/task history, current, rotation-preview, REST verify, and MCP verify.
**Warning signs:** Tests only cover `?all=1`; route query at `server.js:13954` still selects no `scope`; MCP verify at `mcp.js:3299` still selects only `id, sha256, filename`.

### Pitfall 8: F15 fix must use transaction-scoped read, not module-level `ownerCount`
**What goes wrong:** Moving the guard text inside `db.tx` but still calling module-level `ownerCount()` does not satisfy PostgreSQL transaction-body discipline and can read outside the tx scope.
**Why it happens:** `ownerCount` is a top-level helper using module-level `db.get` ([VERIFIED: server.js:6181-6183]).
**How to avoid:** Inside each transaction, perform the count with `scope.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?", ...)` (or a tx-scoped helper), and throw the existing keyed 409 (`lastOwnerLeaves`/`needOwner`) on zero; cover leave, member DELETE, and PATCH demotion. Add pipelined/concurrent regression coverage.
**Warning signs:** `ownerCount(ctx.ws.id, ...)` still appears inside `db.tx`; only one of the three guards moved.

### Pitfall 9: 188 WR-01/02/03 still valid; preserve existing regression pins
**What goes wrong:** Narrowing `enablePush` cleanup might break the existing WR-06 `pushDeviceLimit` unsubscribe test; moving device-cap logic might regress stale `createdAt` or the 8-device cap; replacing IPv6 regex might accidentally allow valid public addresses or fail to reject malformed strings.
**How to avoid:** Keep the existing `pushDeviceLimit` unsubscribe behavior and test; add transient 429/5xx/network/`pushEndpointOwned` no-unsubscribe tests. For WR-02, use in-tx `scope.get` own-row lookup and cap count, derive `own?.created_at ?? t`, and keep the pg `for update` lock. For WR-03, validate IP literal (`net.isIP`) fail-closed; reject expanded loopback/unspecified, `::/96`, `64:ff9b::/96` private IPv4, `ff00::/8`, `224/4`, `240/4`, `255.255.255.255`, while keeping public `::ffff:8.8.8.8` behavior as currently pinned where applicable. Note `net.BlockList` is available in Node and handles non-canonical IPv6 forms; if using it, still extract embedded IPv4 or block the embedded range per review intent.
**Warning signs:** Existing `browser-push`, `webhook-ssrf`, `push-email-hygiene` tests turn red; `deniedIp` still returns regex prefix check at `webhook-ssrf.js:59`.

### Pitfall 10: D-08 UI pending state details
**What goes wrong:** `A.pushEnableConfirm` currently has signature `async () =>` and does not receive `el`; adding pending state requires accepting `el` (click wiring passes `fn(el, e)`). `A.pushTest` currently has no `refreshPushState()` after toast; adding only pending state leaves stale device rows. Restoring `disabled`/`aria-busy` after `refreshPushState()` re-renders a detached element is harmless but should be sequenced cleanly.
**How to avoid:** Update both handlers in `src/actions/actions.js`: disable originating button + set `aria-busy="true"` before await, restore in `finally`; in `A.pushTest`, append `await refreshPushState()` after the toast; add tests proving the attributes and refresh call. Follow the exact concrete fix quoted in `188-UI-REVIEW.md:29-30`. No new locale keys needed.
**Warning signs:** Only one handler changed; `refreshPushState` absent after `.test`; tests only static-regex existence without checking restore/refresh.

### Pitfall 11: Validation flip must reflect real evidence, not flip-only
**What goes wrong:** 185/186/187 currently have `status: draft`, `nyquist_compliant: false`, `wave_0_complete: false`; 188/189 show the validated shape (`status: validated`, `nyquist_compliant: true`, `wave_0_complete: true`). Flipping headers without auditing that Wave-0 files/tests exist creates a false declaration.
**How to avoid:** Check each of 185/186/187 `VALIDATION.md` against its actual test files/cells and verification records; fill any missing evidence, then set validated frontmatter. Record the validation statuses in the milestone audit.
**Warning signs:** Frontmatter `validated: true` but a referenced test file/cell does not exist; `wave_0_complete` false while claimed validated.

### Pitfall 12: Release ordering and evidence consistency
**What goes wrong:** Changing code after the single gate invalidates D-06; creating the tag before the release identity commit or using `HEAD~1` can tag the wrong tree; `gh run list --limit 1` can show a later main run rather than the tag run; `.planning`-only updates after the gate are fine only if non-`.planning` diff is empty.
**How to avoid:** Finish all code/tests, make the release identity commit, run the gate once at that candidate, record exact counts/exit codes and candidate SHA, commit audit/verification/state docs (`.planning`-only), push `main`, create annotated `v3.30.0` on the explicit measured candidate SHA (or a `.planning`-only descendant with empty non-`.planning` diff and record the proof), push tag, then verify the run whose `headBranch` is `v3.30.0` and confirm the `docker-publish` job succeeded. Use `git cat-file -t v3.30.0`, `git rev-parse v3.30.0^{commit}`, and `git ls-remote --tags origin v3.30.0`.
**Warning signs:** Tag points to docs commit with changed source; `gh run list` latest is a main build; gate counts recorded without exit codes.

### Pitfall 13: Zero-dependency/locale discipline
**What goes wrong:** Adding a helper package for IP parsing or adding new locale keys unnecessarily expands the phase.
**How to avoid:** No new packages; reuse existing error codes (`lastOwnerLeaves`, `needOwner`, `restoreArchiveMissing`, `pushDeviceLimit`) and existing locale keys; UI fix uses `aria-busy` only. If a new error code were unavoidable, all 5 locale catalogues would need parity, but none is expected.

## Code Examples

Verified/established patterns from tool-confirmed sources:

### Release identity bump (existing repo mechanism)

```bash
# Source: test/release-identity.test.mjs:10-11 (header documents the established
# `npm version 3.13.0 --no-git-tag-version` mechanism that writes both lock fields)
npm version 3.30.0 --no-git-tag-version
# Then update the hard pin in test/release-identity.test.mjs:36 from '3.29.14' to '3.30.0'
# and make CHANGELOG.md's first heading `## [3.30.0] ...`
node --test test/release-identity.test.mjs
```

Current gate shape ([VERIFIED: test/release-identity.test.mjs:33-54]):
```js
assert.equal(pkg.version, '3.29.14', '...REL-01...');
assert.equal(lock.version, pkg.version, '...');
assert.equal(lock.packages[''].version, pkg.version, '...');
assert.ok(firstHeading, '...');
assert.equal(firstHeading[1], pkg.version, '...');
```

### Explicit-SHA annotated release tag and publish confirmation

```bash
# Tag by explicit SHA, never HEAD~1/relative refs (AGENTS.md release rules; D-04).
git push origin main
git tag -a v3.30.0 -m "v3.30.0 — SEC-06+ campaign close (phases 185–190)" <measured-candidate-sha>
git push origin v3.30.0
git cat-file -t v3.30.0
git rev-parse v3.30.0^{commit}
git ls-remote --tags origin v3.30.0
gh run list --repo jmaillot/Projects-Studio --limit 1
# Confirm the run whose headBranch is v3.30.0 and docker-publish conclusion == success.
```
`ci.yml` triggers `push` for tags `['v*']` and `docker-publish` only when `github.ref` starts with `refs/tags/v` ([VERIFIED: .github/workflows/ci.yml:3-6,134-138]).

### F15 in-transaction owner guard (pattern)

Current outside-tx guards ([VERIFIED: server.js:14451-14454]):
```js
if (ctx.membership.role === 'owner' && (await ownerCount(ctx.ws.id, ctx.user.id)) === 0) {
  return fail(res, 409, 'lastOwnerLeaves', 'Promote someone else to owner before you leave');
}
await db.tx(async () => {
```
Existing helper uses module-level `db` ([VERIFIED: server.js:6181-6183]):
```js
async function ownerCount(workspaceId, excludeUserId = null) {
  return (await db.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?", [workspaceId, excludeUserId])).n;
}
```
Fix shape: re-check inside `db.tx(async scope => { ... })` using `scope.get(...)` and throw the existing keyed 409 before mutation; apply to leave (`14454`), member DELETE (`14480`), and PATCH demotion (`14502`), per the audit's intended behavior ([VERIFIED: ~/security-audit-skill/Projects-Studio/run-1/REPORT.md:840-850]).

### F17 shared per-run visibility (pattern)

Existing unified-list predicate ([VERIFIED: server.js:12656-12686]) checks:
- instance scope → `isInstanceAdmin(user)`;
- workspace scope → `superAccess || membershipOf(scope.id, user.id)`;
- project scope → super-access or membership in a workspace whose doc contains project id;
- unparseable/unknown → `false`.
It is applied at `server.js:12694`: `if (!(await visible(r))) continue; // dropped, never error'd`.
Legacy history currently only filters instance rows ([VERIFIED: server.js:12749-12761]):
```js
const legacyVisibleRows = rows => {
  if (isInstanceAdmin(user)) return rows;
  return rows.filter(r => {
    let s = null;
    try { s = JSON.parse(r.scope); } catch { /* ... */ }
    return s?.kind !== 'instance';
  });
};
```
Fix shape: extract/reuse a shared predicate for all backup-run readers/mutators, including the `scope` projection on `/api/backup/runs/current` (`server.js:12558-12587`), legacy manual/task branches (`12776-12809`), rotation-preview (`12826-12878`), REST verify-checksum (`13938-14047`), and MCP `verify_backup_checksum` (`mcp.js:3291-3318`). For verify routes, refuse keyed `restoreArchiveMissing` before modifying checksum state (audit smallest fix, [VERIFIED: ~/security-audit-skill/Projects-Studio/run-1/REPORT.md:955-962]).

### 188 WR-01 narrow unsubscribe (exact review fix)

Current code ([VERIFIED: src/core/push.js:240-254]) unsubscribes for every `!r.ok`. The review's concrete fix ([VERIFIED: .planning/phases/188-push-email-hygiene/188-REVIEW.md:44-64]) is:
```js
if (!r.ok) {
  const code = r.data?.code === 'pushDeviceLimit' ? 'deviceLimit' : 'subscribe';
  if (r.status === 409 && r.data?.code === 'pushDeviceLimit') {
    try {
      await sub.unsubscribe();
    } catch {
      /* best-effort — the refusal result is returned either way */
    }
  }
  return { ok: false, code };
}
```
Optional strengthening: snapshot `hadSub = await reg.pushManager.getSubscription()` before `subscribe()` and avoid unsubscribing a pre-existing subscription on device-limit refusal.

### 188 WR-02 in-tx device lookup/cap (exact review fix)

The review's fix moves the row lookup and count inside the tx using `scope.get` and derives `createdAt` from `own` ([VERIFIED: .planning/phases/188-push-email-hygiene/188-REVIEW.md:74-96]):
```js
await db.tx(async scope => {
  if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
  const own = await scope.get(
    'select created_at from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?',
    [endpoint, ws.id, user.id],
  );
  if (!own) {
    const n = await scope.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
    if ((n?.n || 0) >= PUSH_MAX_DEVICES) {
      throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' });
    }
  }
  await scope.run(
    'insert or replace into push_subscriptions (workspace_id, user_id, endpoint, p256dh, auth, label, created_at, last_seen_at) values (?,?,?,?,?,?,?,?)',
    [ws.id, user.id, endpoint, keys.p256dh, keys.auth, label, own?.created_at ?? t, t],
  );
});
```
Current pre-tx snapshot is at `server.js:9158`; `createdAt` at `9191`; `if (!existing)` at `9194` ([VERIFIED: server.js:9158-9205]).

### 188 WR-03 numeric IP deny-list

Current regex ([VERIFIED: webhook-ssrf.js:47-60]):
```js
return /^(::1|f[cd]|fe[89ab]|fe[c-f][0-9a-f]|2002)/i.test(ip) || ip === '::';
```
The review's required cases ([VERIFIED: .planning/phases/188-push-email-hygiene/188-REVIEW.md:103-114]) are expanded loopback `0:0:0:0:0:0:0:1`, expanded unspecified `0:0:0:0:0:0:0:0`, `::7f00:1`, `64:ff9b::7f00:1`, `ff02::1`, IPv4 multicast/broadcast `224.0.0.1`/`255.255.255.255`. Parse/range-check numerically (or use Node’s built-in `net.BlockList` with explicit embedded-IPv4 handling) and reject non-IP strings fail-closed.

### 188 UI pending/aria-busy + refreshPushState

Current handlers ([VERIFIED: src/actions/actions.js:2747-2782]):
```js
A.pushEnableConfirm = async () => { ... await refreshPushState(); return r; };
A.pushTest = async el => { ...; if (r.ok) toast(...); else toast(...); };
```
Review's concrete fix ([VERIFIED: .planning/phases/188-push-email-hygiene/188-UI-REVIEW.md:29-30]):
- In `A.pushTest` and `A.pushEnableConfirm`: `el.disabled = true; el.setAttribute('aria-busy','true')` and restore in `finally`, matching existing `aria-busy` loading pattern in `settings.js` (change `pushEnableConfirm` signature to accept `el`).
- In `A.pushTest`: append `await refreshPushState();` after the toast.
Add tests in `test/browser-push.test.mjs` / `test/settings-client.test.mjs` following the existing fetch/subscribe harness and source-regex assertions.

### Semgrep evidence capture

```bash
# D-03 requires whole-repo `--config auto`, respecting .semgrepignore.
# In this environment `npx semgrep` fails; use the installed CLI and log the deviation.
set -o pipefail
mkdir -p .planning/phases/190-campaign-close/evidence
semgrep --config auto --json > .planning/phases/190-campaign-close/evidence/semgrep-auto.json 2> .planning/phases/190-campaign-close/evidence/semgrep-auto.err
printf 'exit=%s\n' "$?" > .planning/phases/190-campaign-close/evidence/semgrep-auto.exit
```
`.semgrepignore` excludes `.planning/`, `node_modules/`, `dist/`, `coverage/`, `src/lib/vendor/`, `docs/`, `public/vendor/` ([VERIFIED: .semgrepignore:1-7]); raw evidence under `.planning/` is not re-scanned.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Phase-level ledger rows left `open` after gap closure | Reconcile all ledgers in one close ledger with commit/test/status | Phase 190 (D-01) | Prevents stale bookkeeping from masking fixed or unfixed findings. |
| Outside-transaction owner/cap reads | Transaction-scoped `scope.get` inside `db.tx` | Audit F15 + 188 WR-02 (phase 190 fix) | Closes TOCTOU races on SQLite and preserves PostgreSQL tx discipline. |
| Textual-prefix IPv6 deny-list | Numeric/canonical IP range checks with embedded-IPv4 handling | Audit WR-03 (phase 190 fix) | Stops alternate IPv6 spellings from bypassing SSRF screening. |
| Version surfaces hand-edited independently | `npm version --no-git-tag-version` + REL-01 pin + CHANGELOG heading/link gate | Phase 121 onward | Prevents manifest/lock/CHANGELOG/tag split-brain. |
| Release notes only in phase artifacts | CHANGELOG `[3.30.0]` consolidated entry + milestone audit + verification | Phase 190 (D-04/D-05/D-09) | The shipped account and evidence resolve from the repo root. |

**Deprecated/outdated:**
- Using `npx semgrep` in this environment: it exits 1; use local `semgrep` CLI `1.189.0`.
- Treating `186 WR-01..06` as already fixed by 186-05: 186-05 fixed CR-01/CR-02 only; WR-01..06 still need D-02 triage.
- Treating “9 medium + 11 low” as the measured remaining split: audit evidence is 10 medium + 10 low.
- Treating “31 unpushed commits” as current: current count is 33 before phase 190 commits.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Local `semgrep --config auto` can fetch/execute its rules and complete the whole-repo scan in this environment; only `semgrep --version` was probed, not a full scan. | Environment Availability / D-03 | Rule fetch/network failure or timeout; planner should capture error and report, not claim clean sweep. |
| A2 | Owner/planner will accept fixing F15 and F17 in-phase as required to make “zero confirmed findings left open” honest. | Summary / Open Questions | If rejected, closure statement must be amended; 20-row ledger/zero-open claim would be false otherwise. |
| A3 | Baseline `3809 tests / 3775 pass / 0 fail / 34 skipped`, exit 0 from phase 189 remains the pre-190 reference; not re-run during this research. | Validation Architecture | Actual final counts will increase with new tests/F15/F17; record observed gate rather than predicting exact count. |
| A4 | `docker-publish` success is the release confirmation and will be identifiable from the tag-triggered run; workflow trigger/job name confirmed from `ci.yml`, but no run has been executed yet. | Release / Environment Availability | Need to select the `v3.30.0` headBranch run rather than blindly trusting recency; otherwise could report wrong run. |
| A5 | Existing CHANGELOG entries need only phase-189 backfill + `[3.30.0]` addition; no hidden missing entry for `.5`/`.6` should be fabricated. | Pitfalls / D-09 | If release history expects `.5`/`.6`, owner must confirm; do not invent entries. |

## Open Questions (RESOLVED)

1. **How should the two unassigned confirmed findings F15 and F17 be handled?**
   - What we know: Audit `findings.json` has 20 confirmed medium/low rows remaining; REQUIREMENTS has only 18 IDs; F15 (`server.js:wsLeaveMatch.owner-count-toctou`, medium) and F17 (`backup-runs-visible-predicate-omitted-on-non-list-readers`, low) have no requirement ID and no phase 185–189 fix; both still reproduce in current code.
   - What's unclear: Whether the milestone owner will approve closing them in Phase 190 (likely intended by “zero confirmed findings left open”) or formally amend scope.
   - Recommendation: Fix both red-first in Phase 190 and add two ledger rows (e.g. `MED-10`/`LOW-10` or fingerprint-labelled rows), updating the count/split to 10 medium + 10 low. F15: tx-scoped owner-count re-check in leave/DELETE/PATCH; F17: shared per-run visibility predicate across all legacy/current/preview/verify REST and MCP surfaces. If owner declines, amend closure condition/ROADMAP/PROJECT honestly before releasing.
   - RESOLVED: fix both red-first in phase 190 as required by the "zero confirmed findings left open" close condition — F15 in plan 190-02 (in-transaction last-owner guard in leave/DELETE/PATCH), F17 in plan 190-03 (shared fail-closed visibility predicate across REST and MCP readers) — and record them as two fingerprint-labelled ledger rows (`F15`, `F17`) in the 20-row ledger, keeping requirement IDs stable and correcting the split to 10 audit-medium + 10 audit-low (D-01, D-05, D-07).

2. **How should 186 WR-01..06 and WR-07 / 187 MIN-01..05 be triaged?**
   - What we know: 186-05 fixed CR-01/CR-02 (`48d741fc`; red `a2c6656e`); 186-05 summary says WR-01..06 remain out of scope; 187-04 fixed MAJ-01..04 (`b89dd1e1`, `fdae9072`, `9301393a`, `dbdd44e4`); 187 MIN-01..05 are minor/info tier; 186 WR-07 and IN-01 remain open.
   - What's unclear: Which 186 warnings D-02 considers substantive enough for in-phase fixes vs skipped/deferred rationale.
   - Recommendation: Inspect each warning; fix substantive behavioral/security ones with pre-fix-failing tests, record the rest as `skipped`/`deferred` with rationale; do not mark any fixed without a commit + named test. Include 187 MIN-01..05 as info dispositions despite not being listed in D-02's examples.
   - RESOLVED: per D-02, fix substantive open warnings in-phase with pre-fix-failing tests (188 WR-01/02/03 in plan 190-04) and record every remaining 186 WR-01..07/IN-01 and 187 MIN-01..03/MIN-05 row as `deferred` or `skipped` with a one-line rationale in plan 190-05, citing `48d741fc` for 186 CR-01/CR-02, the 187-04 commits for MAJ-01..04 with MIN-04 resolved by `fdae9072`, and the 190-04 fix commits for 188 WR-01..03; no row stays `open` (D-01, D-02).

3. **Is local `semgrep --config auto` an acceptable substitute for the literal `npx semgrep --config auto` in D-03?**
   - What we know: `npx semgrep --version` fails with exit 1 (`could not determine executable to run`); `/home/jmaillot/.local/bin/semgrep` is `1.189.0` and runnable.
   - What's unclear: Whether D-03's wording is considered a command contract or intent (run Semgrep auto scan).
   - Recommendation: Use local `semgrep --config auto`, save raw JSON/text/exit evidence, and note the deviation in the milestone audit; no package installation.
   - RESOLVED: D-03's intent is a whole-repo `--config auto` sweep respecting `.semgrepignore`; since `npx semgrep` exits 1 in this environment (captured failure line), plan 190-06 runs the already-installed local `semgrep` 1.189.0 binary, saves raw JSON/stderr/exit evidence, records the deviation in the milestone audit, and installs no package (D-03, D-07).

4. **Which commit should `v3.30.0` tag, and in what order do audit docs land?**
   - What we know: D-04/D-09 require release identity commit before tagging; D-06 requires one gate at the candidate; D-05 requires audit/verification/state updates; AGENTS says tag by explicit SHA, push tag, confirm `docker-publish`.
   - What's unclear: Whether the audit/verification `.planning` docs are committed before or after the tag, and whether the tag targets the measured candidate or a `.planning`-only descendant.
   - Recommendation: Make all code/test/release-identity edits first; commit release identity; run the single gate at that candidate and record exact facts; commit `.planning`-only audit/verification/state updates; push `main`; create annotated tag on the explicit measured candidate SHA (or `.planning`-only descendant with empty non-`.planning` diff, recording proof); push tag; verify tag run/docker-publish. Never tag a relative ref.
   - RESOLVED: plans 190-07/190-08 follow the locked sequence — release-identity commit (measured candidate) → single D-06 gate at the candidate → `.planning`-only seal commits (tree diff vs candidate is `.planning`-only, recorded as proof) → push `main` → annotated tag `v3.30.0` by explicit seal SHA → push tag → confirm the `v3.30.0` run's `docker-publish` job success and record it verbatim; never a relative ref (D-04, D-05, D-06, D-09).

5. **Should the milestone audit record both audit severity and campaign ID?**
   - What we know: MED-08 is audit low and LOW-04 is audit medium; remaining audit pool is 10 medium + 10 low; roadmap says 9 + 11.
   - What's unclear: Whether campaign artifact owners want labels kept unchanged with a mapping note, or renumbered.
   - Recommendation: Keep existing requirement IDs stable to avoid breaking history; add an audit-severity column/mapping and corrected totals (10 medium + 10 low) in the milestone audit, ROADMAP, and PROJECT.
   - RESOLVED: keep requirement IDs stable and not renumbered; the 20-row ledger adds an audit-severity column and a corrected-severity mapping note (MED-08 audit low, LOW-04 audit medium, F15 medium, F17 low; 10 audit-medium + 10 audit-low), with the same corrected totals propagated to REQUIREMENTS, ROADMAP and PROJECT (D-01, D-05).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Runtime/test/build | ✓ | `v24.21.0` | — |
| npm | `npm test`/lint/format/build | ✓ | `11.19.0` | — |
| Git | Release commits/tags | ✓ | `2.53.0` | — |
| GitHub CLI (`gh`) | `docker-publish` confirmation | ✓ | `2.107.0`, authenticated as `jmaillot` | — |
| Docker | Local environment probe | ✓ | daemon available | Publish is remote via GitHub Actions; local daemon not required |
| Semgrep CLI (local) | D-03 whole-repo re-sweep | ✓ | `1.189.0` at `/home/jmaillot/.local/bin/semgrep` | Use local binary |
| `npx semgrep` | Literal D-03 command | ✗ | exit 1: `npm error could not determine executable to run` | Local `semgrep --config auto` (same scanner); document deviation |
| `.planning/config.json` `workflow.nyquist_validation` | Validation Architecture section | Absent (key not set; treated enabled) | — | — |
| `.planning/config.json` `security_enforcement` | Security Domain section | Absent (treated enabled) | — | — |

**Missing dependencies with no fallback:**
- None.

**Missing dependencies with fallback:**
- `npx semgrep` resolution — use installed `semgrep` CLI; do not install a new package.

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` (the `workflow` object contains only `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout` at lines 16-21); per instructions, treat Nyquist validation as enabled.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node built-in `node:test` (Node `v24.21.0`; project engine `>=24`) |
| Config file | None — `package.json` script `test` defines the run |
| Quick run command | `node --test test/<target>.test.mjs` (targeted regression files) |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-01..MED-03 | MCP residual gates/caps | integration + static pins | `node --test test/mcp-residual-gates.test.mjs` | ✅ Existing (phase 185) |
| MED-04 | Server-derived notif attribution | integration | `node --test test/doc-put-merge-integrity.test.mjs` | ✅ Existing (phase 186) |
| LOW-01..LOW-03 | merge integrity/upload ownership | integration | `node --test test/doc-put-merge-integrity.test.mjs` | ✅ Existing (phase 186) |
| MED-05/MED-06/LOW-04 | auth throttle/bootstrap/recovery | integration + unit | `node --test test/login-throttle.test.mjs test/bootstrap-stamp.test.mjs test/recovery-hash.test.mjs test/tfa-login.test.mjs` | ✅ Existing (phase 187) |
| MED-07..LOW-08 | push/email hygiene | integration + unit + client | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/webhook-ssrf.test.mjs test/browser-push.test.mjs test/db-adapter.test.mjs` | ✅ Existing (phase 188) |
| MED-09/LOW-09 | upload retention/timer gate | integration | `node --test test/upload-retention.test.mjs test/time-timer.test.mjs` | ✅ Existing (phase 189) |
| **F15 (unassigned)** | Last-owner guard atomicity | integration/concurrency (pipelined/parallel) | `node --test test/membership.test.mjs` (new named cell) | ❌ Wave 0 if fixing F15 |
| **F17 (unassigned)** | Per-run backup visibility on all readers/mutations | integration REST + MCP | `node --test test/backup-scopes.test.mjs test/backup-checksum.test.mjs test/mcp-ops.test.mjs` (new named cells) | ❌ Wave 0 if fixing F17 |
| D-02 188 WR-01/02/03 | Narrow unsubscribe, in-tx device cap, IPv6 numeric deny-list | unit + integration | `node --test test/browser-push.test.mjs test/push-email-hygiene.test.mjs test/webhook-ssrf.test.mjs` | ✅ Existing suites, new named cells in Wave 0 |
| D-08 UI pending/refresh | Disable + `aria-busy` + restore; refresh device state after test | client behavior/static source | `node --test test/browser-push.test.mjs test/settings-client.test.mjs` | ✅ Existing suites, new named cells in Wave 0 |
| D-08 validation flips | 185/186/187 VALIDATION evidence | docs/audit | Inspect `185/186/187-VALIDATION.md` + existing tests | ✅ Existing; no test framework install |
| REL-01/D-04/D-09 | Version/CHANGELOG/link identity | gate test | `node --test test/release-identity.test.mjs` | ✅ Existing |
| Campaign close | Full suite + lint + format + build | gate | `npm test && npm run lint && npm run format:check && npm run build` | ✅ Existing scripts (D-06 one run) |

### Sampling Rate
- **Per task commit:** quick targeted command(s) for the touched file(s) — e.g. `node --test test/browser-push.test.mjs`, `node --test test/webhook-ssrf.test.mjs`, `node --test test/membership.test.mjs`, `node --test test/release-identity.test.mjs`.
- **Per wave merge:** full suite `npm test` if working across waves; **Phase 190 integrated gate**: exactly one run of all four commands at the measured candidate per D-06, record exact counts/exit codes.
- **Phase gate:** `npm test` fail 0 + `npm run lint` + `npm run format:check` + `npm run build` all exit 0; full suite green before `/gsd-verify-work` and tag.

### Wave 0 Gaps
- [ ] F15 regression cell(s) — new named test for pipelined/concurrent leave, member DELETE, and PATCH demotion (if scope approved).
- [ ] F17 regression cell(s) — new named tests for foreign restore_operator/manual/task/current/rotation-preview/REST verify/MCP verify (if scope approved).
- [ ] 188 WR-01/02/03 cells — add transient-no-unsubscribe, concurrent re-POST/cap, and expanded IPv6/range cases to existing suites.
- [ ] D-08 UI cells — pending/`aria-busy`/restore + `refreshPushState()` after test send in `test/browser-push.test.mjs`/`test/settings-client.test.mjs`.
- [ ] Evidence files — semgrep raw output + exit status and gate logs/records under `.planning/phases/190-campaign-close/evidence/`.
- [ ] No framework install needed; existing `node:test` infrastructure covers all phase requirements.

## Security Domain

> `security_enforcement` is absent from `.planning/config.json` (read full file lines 1-38; no key); treat as enabled.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | Existing session login throttle (MED-05), bootstrap operator verification (MED-06), no new auth mechanism; verify tests remain green. |
| V3 Session Management | Yes | MCP session registry caps (MED-03) and existing session cookie behavior; no new session store. |
| V4 Access Control | Yes | F15 owner-guard tx atomicity; F17 per-run backup visibility; MCP/REST parity tests; no privilege widening. |
| V5 Input Validation | Yes | SSRF resolved-IP screening (WR-03/LOW-07), numeric IP validation fail-closed, request validation unchanged and covered by regression tests. |
| V6 Cryptography | Yes | No hand-rolled crypto; existing salted recovery-code hashing (LOW-04) and checksum hashing remain; no new cryptographic primitives. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| TOCTOU/race on last-owner leave/member DELETE/PATCH | Tampering | Re-read count inside `db.tx` with transaction scope; SQLite mutex / pg row lock; concurrency regression tests. |
| Cross-workspace backup-run metadata disclosure/checksum mutation | Information Disclosure / Tampering | Shared fail-closed per-run scope predicate on every REST/MCP backup-run reader and verify route; keyed refusal before mutation. |
| SSRF via alternate IPv6 spellings / multicast / broadcast / malformed IP strings | Spoofing / Information Disclosure | Parse/validate IP numerically, reject non-IPs fail-closed, range-check all non-public/multicast ranges; unit cases for listed forms. |
| Subscription cleanup destroying working/shared browser subscription on transient error | Denial of Service | Unsubscribe only on definitive `pushDeviceLimit` refusal; preserve subscription on transient/network/ownership refusals. |
| Device-cap race / false cap refusal | Tampering / DoS | In-tx own-row lookup and count after pg lock; derive `created_at` in-tx. |
| Stale email claim stealing retried row | Tampering | Existing lease CAS (`claimed_until`) verified by LOW-08 regression cells; no code change unless re-sweep finds a high/critical on touched surface. |
| Release/version split-brain | Tampering | REL-01 four-surface equality + CHANGELOG link sweep + explicit-SHA tag verification. |

## Sources

### Primary (HIGH confidence)
- `/home/jmaillot/Projects/Projects-Studio/.planning/phases/190-campaign-close/190-CONTEXT.md:1-162` — locked D-01..D-09, discretion, deferred.
- `/home/jmaillot/Projects/Projects-Studio/.planning/REQUIREMENTS.md:1-76` — 18 requirement rows, traceability, MED-05 stale checkbox, SEC-07 stale status, campaign close condition.
- `/home/jmaillot/Projects/Projects-Studio/.planning/ROADMAP.md:1-99` — Phase 190 SC1–SC4, phase goals, 186 plan checkboxes, “9 medium + 11 low” claim.
- `/home/jmaillot/Projects/Projects-Studio/.planning/PROJECT.md:1-30` — milestone goal/scope, remaining 20 claim, “9 medium + 11 low”, shipped records.
- `/home/jmaillot/Projects/Projects-Studio/.planning/STATE.md:1-120` — current phase/status, 189 baseline and release posture.
- `/home/jmaillot/Projects/Projects-Studio/.planning/config.json:1-38` — no `nyquist_validation`/`security_enforcement` keys; model config.
- `/home/jmaillot/Projects/Projects-Studio/package.json:1-45` — version 3.29.14, scripts, engines, dependencies.
- `/home/jmaillot/Projects/Projects-Studio/test/release-identity.test.mjs:1-94` — REL-01 pin, four-surface equality, CHANGELOG link sweep.
- `/home/jmaillot/Projects/Projects-Studio/CHANGELOG.md:1-45` — first heading 3.29.14, existing 3.29.x entries, missing phase-189/[3.30.0].
- `/home/jmaillot/Projects/Projects-Studio/server.js:6175-6204, 9148-9247, 12552-12859, 13936-14050, 14440-14539` — ownerCount, push device cap/route, backup run readers/verify, leave/member routes.
- `/home/jmaillot/Projects/Projects-Studio/mcp.js:3220-3318` — MCP list/verify backup runs.
- `/home/jmaillot/Projects/Projects-Studio/webhook-ssrf.js:25-69` — deniedIp regex/SSRF helper.
- `/home/jmaillot/Projects/Projects-Studio/src/core/push.js:219-273` — enablePush subscribe/cleanup.
- `/home/jmaillot/Projects/Projects-Studio/src/actions/actions.js:2724-2798` — push enable/test/refresh handlers.
- `/home/jmaillot/Projects/Projects-Studio/.semgrepignore:1-7` — scanner exclusions.
- `/home/jmaillot/Projects/Projects-Studio/.github/workflows/ci.yml:1-18, 130-179` — tag push trigger, docker-publish job.
- `.planning/phases/185-mcp-residual-gates/185-{VALIDATION,REVIEW-DISPOSITION}.md`, `186-doc-put-merge-integrity/186-{VALIDATION,REVIEW-DISPOSITION,05-SUMMARY}.md`, `187-auth-surfaces/187-{VALIDATION,REVIEW-DISPOSITION}.md`, `188-push-email-hygiene/188-{VALIDATION,REVIEW,REVIEW-DISPOSITION,UI-REVIEW}.md`, `189-upload-retention-timer-gate/189-{VALIDATION,REVIEW-DISPOSITION}.md` — current statuses and gaps.
- `~/security-audit-skill/Projects-Studio/run-1/REPORT.md:796-851, 902-963` and `findings.json` — F15/F17 evidence, confirmed pool counts (5 high/11 medium/11 low total; 20 non-high remaining = 10 medium + 10 low).

### Secondary (MEDIUM confidence)
- `.planning/v3.28-CLOSURE-RECORD.md` — closure-record precedent (measured candidate, tag facts, remote equality, publish verdict).
- Phase 185–189 `SUMMARY.md` files — commit/test cell mapping (cited without pretending they are independent proof of current tree behavior).
- `.planning/MILESTONES.md` — milestone index to update at close.

### Tertiary (LOW confidence)
- No external web search or Context7 lookup was used: Phase 190 adds no library or dependency. The only inferred operational item is whether local `semgrep --config auto` completes in this environment (only version probe observed); see Assumptions Log A1.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies; existing package/scripts/tool versions read directly; local semgrep verified.
- Architecture: HIGH — code paths and audit findings read directly; batch of fixes has clear surface ownership.
- Pitfalls: HIGH — scope gap, stale ledgers/counts, release identity contract, and review residual details are directly evidenced; F15/F17 scope decision remains an open owner/planner question.
- Semgrep operational completion: MEDIUM/LOW — command works locally for version, but full auto scan not yet run; see A1.

**Research date:** 2026-12-16
**Valid until:** 2026-12-23 (7 days — active release/campaign close state moves quickly; re-verify git status/tags/counts before executing the release)
