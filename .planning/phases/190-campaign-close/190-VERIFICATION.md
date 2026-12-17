---
phase: 190-campaign-close
verified: 2026-12-17T12:21:26Z
status: gaps_found
score: 33/36 must-haves verified
covered_files:
  - .planning/REQUIREMENTS.md
  - .planning/ROADMAP.md
  - .planning/phases/185-mcp-residual-gates/185-REVIEW-DISPOSITION.md
  - .planning/phases/185-mcp-residual-gates/185-VALIDATION.md
  - .planning/phases/186-doc-put-merge-integrity/186-REVIEW-DISPOSITION.md
  - .planning/phases/186-doc-put-merge-integrity/186-VALIDATION.md
  - .planning/phases/187-auth-surfaces/187-REVIEW-DISPOSITION.md
  - .planning/phases/187-auth-surfaces/187-VALIDATION.md
  - .planning/phases/188-push-email-hygiene/188-REVIEW-DISPOSITION.md
  - .planning/phases/189-upload-retention-timer-gate/189-REVIEW-DISPOSITION.md
  - .planning/phases/190-campaign-close/190-01-PLAN.md
  - .planning/phases/190-campaign-close/190-01-SUMMARY.md
  - .planning/phases/190-campaign-close/190-02-PLAN.md
  - .planning/phases/190-campaign-close/190-02-SUMMARY.md
  - .planning/phases/190-campaign-close/190-03-PLAN.md
  - .planning/phases/190-campaign-close/190-03-SUMMARY.md
  - .planning/phases/190-campaign-close/190-04-PLAN.md
  - .planning/phases/190-campaign-close/190-04-SUMMARY.md
  - .planning/phases/190-campaign-close/190-05-PLAN.md
  - .planning/phases/190-campaign-close/190-05-SUMMARY.md
  - .planning/phases/190-campaign-close/190-06-PLAN.md
  - .planning/phases/190-campaign-close/190-06-SUMMARY.md
  - .planning/phases/190-campaign-close/190-07-PLAN.md
  - .planning/phases/190-campaign-close/190-07-SUMMARY.md
  - .planning/phases/190-campaign-close/190-08-PLAN.md
  - .planning/phases/190-campaign-close/190-08-SUMMARY.md
  - .planning/phases/190-campaign-close/190-REVIEW-DISPOSITION.md
  - .planning/phases/190-campaign-close/190-REVIEW.md
  - .planning/phases/190-campaign-close/evidence/semgrep-auto.err
  - .planning/phases/190-campaign-close/evidence/semgrep-auto.exit
  - .planning/phases/190-campaign-close/evidence/semgrep-auto.json
  - .planning/phases/190-campaign-close/evidence/semgrep-triage.md
  - .planning/v3.30-MILESTONE-AUDIT.md
  - CHANGELOG.md
  - mcp.js
  - package-lock.json
  - package.json
  - server.js
  - src/actions/actions.js
  - src/core/backup-visibility.js
  - src/core/push.js
  - test/backup-checksum.test.mjs
  - test/backup-download.test.mjs
  - test/backup-rotation-preview.test.mjs
  - test/backup-routes.test.mjs
  - test/backup-scheduler.test.mjs
  - test/browser-push.test.mjs
  - test/mcp-ops.test.mjs
  - test/membership.test.mjs
  - test/push-email-hygiene.test.mjs
  - test/release-identity.test.mjs
  - test/restore-source-param.test.mjs
  - test/settings-client.test.mjs
  - test/webhook-ssrf.test.mjs
  - webhook-ssrf.js
covered_digest: "v2:sha256:8f242dfbe0ce2d1aa5b6455a55155a4c2433fb76583b2feee40ae30480b841ed"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 33/33 must-haves verified (190-01..190-07 only; 190-08 pending)
  gaps_closed: []
  gaps_remaining:
    - "F15 last-owner guard is still racy on PostgreSQL (no row lock, pre-tx role snapshots) — 190-REVIEW CR-02; updateDoc escapes tx scope on pg (WR-01)"
    - "F17 visibility predicate omitted on MCP get_backup_status (CR-01), restore readers (WR-02) and legacy keptPosition (IN-02)"
    - "190-REVIEW-DISPOSITION.md has 7 findings at open (2 critical, 3 warning, 2 info); webhook-ssrf still allows 3 denied IPv6 alternate shapes (WR-03)"
  regressions:
    - "Truth 7 (F15 fixed at all three guard sites) — previously ✓ VERIFIED at 33/33; falsified by 190-REVIEW CR-02 (no pg row lock, pre-tx role snapshots) and WR-01 (updateDoc escapes tx scope)"
    - "Truth 11 (F17 applied by every backup_runs reader/mutator) — previously ✓ VERIFIED at 33/33; falsified by 190-REVIEW CR-01 (MCP get_backup_status) and WR-02 (REST restore readers)"
gaps:
  - truth: "F15 is fixed at all three guard sites (leave, DELETE, PATCH demotion) inside db.tx using scope.get, so concurrent owner-removing requests can never leave a workspace with zero owners"
    status: failed
    reason: "In-tx guards exist and SQLite serializes via the adapter tx mutex, but all three transactions take no PostgreSQL lock and branch on pre-tx role snapshots (ctx.membership.role / row.role). Under pg READ COMMITTED two concurrent owner departures/demotions can both pass the count and commit zero owners (190-REVIEW CR-02, confirmed in server.js:14491-14579). updateDoc inside the three txs uses module-level db, escaping the tx scope on pg (WR-01). The F15 cells run against SQLite only."
    artifacts:
      - path: "server.js"
        issue: "Lines 14491-14579: no backendKind==='pg' row lock (unlike WR-02 at 9200); guards read pre-tx roles; updateDoc (6278-6296) uses module db, not the tx scope."
      - path: "test/membership.test.mjs"
        issue: "F15 cells exercise SQLite only; no pg-parity coverage for the lock or in-tx role re-read."
    missing:
      - "Add a pg serialization lock (e.g. select id from workspaces where id = ? for update) and re-read actor/target membership roles inside each of the three db.tx bodies."
      - "Thread the tx scope into updateDoc (or move doc write/MCP.emit post-commit) so membership and doc mutations are atomic on pg."
      - "Add a regression proof or deterministic static contract cell pinning the pg lock + in-tx role read."
  - truth: "F17 is closed: the shared fail-closed per-run visibility predicate is applied by every backup_runs reader/mutator"
    status: failed
    reason: "The seven planned surfaces are wired, but the F17 class (backup-runs-visible-predicate-omitted-on-non-list-readers) is not closed: MCP get_backup_status omits the predicate (190-REVIEW CR-01) and REST restore list/preview/download readers still apply only the instance-tier filter (WR-02); legacy task-history keptPosition is computed over unfiltered succeeded runs (IN-02). The ledger's F17 `fixed` row and the audit's 'zero confirmed findings open' overstate coverage."
    artifacts:
      - path: "mcp.js"
        issue: "get_backup_status (3201-3224) returns scope/filename/sha256 to any BACKUP_MANAGE holder with no backupRunVisible check, unlike REST /current (server.js:12588)."
      - path: "server.js"
        issue: "GET /api/backup/restore/backups (12937-12958) uses the old isInstanceAdmin/kind filter; preview (13648-13676) and download (13828-13856) gate only the instance tier; keptPosition uses unfiltered succeededAsc (12797-12804)."
    missing:
      - "Apply backupRunVisible (instanceTier 'operator', same keyed idle payload) in MCP get_backup_status."
      - "Apply backupRunVisible to the restore list/preview/download/stat readers with the existing keyed restoreArchiveMissing refusal (or record an explicitly documented operator-wide restore boundary instead of claiming 'fixed')."
      - "Filter succeededAsc with the visibility predicate before gfsKeptPositions."
  - truth: "Campaign close condition — zero confirmed findings left open — and the milestone audit's complete/20-of-20-fixed closure claim"
    status: failed
    reason: "The phase's own code review (190-REVIEW.md, committed ddf4ca2d after the release) recorded 7 findings (2 critical, 3 warning, 2 info); 190-REVIEW-DISPOSITION.md records all 7 at `open` (open: 7 / total: 7). The audit and REQUIREMENTS traceability claim Campaign close Complete and zero confirmed findings open, violating the 190-08 prohibition ('do not claim zero confirmed findings open unless ... every phase disposition ledger has zero open rows'). CR-01/CR-02 confirm F15/F17 are not fully closed; WR-03 shows webhook-ssrf still accepts three denied IPv6 alternate shapes (reproduced with ssrfOk)."
    artifacts:
      - path: ".planning/phases/190-campaign-close/190-REVIEW-DISPOSITION.md"
        issue: "open: 7 / total: 7 — CR-01, CR-02, WR-01, WR-02, WR-03, IN-01, IN-02 all undispositioned."
      - path: ".planning/v3.30-MILESTONE-AUDIT.md"
        issue: "Frontmatter status: complete; body claims zero confirmed findings left open; Requirements Traceability Campaign close = Complete; F15/F17 rows `fixed` — contradicted by 190-REVIEW."
      - path: "webhook-ssrf.js"
        issue: "Lines 80-92: ::ffff:0:10.0.0.1, 2001::1 and 64:ff9b:1::a00:1 are allowed by deniedIp (reproduced)."
      - path: "src/actions/actions.js"
        issue: "Lines 2792-2799: pushTest reads el.dataset.id unguarded (IN-01, unreachable via current UI delegation)."
    missing:
      - "Fix or disposition (deferred with one-line rationale) all 7 190-REVIEW findings; fix CR-01, CR-02, WR-01, WR-02 and WR-03 before any 'zero confirmed findings open' claim."
      - "Extend the webhook-ssrf deny matrix with IPv4-translated (::ffff:0:0:0/96), Teredo 2001::/32 and local-use NAT64 64:ff9b:1::/48, plus regression cases."
      - "After the fixes, re-run the integrated gate and correct the audit/REQUIREMENTS/STATE/ROADMAP closure claims (or record residual scope explicitly)."
---

# Phase 190: Campaign Close Verification Report

**Phase Goal:** Integrated gate over the whole v3.30 campaign — disposition reconciliation across phases 185–189, zero confirmed findings left open, milestone audit, and release.
**Verified:** 2026-12-17T12:21:26Z
**Status:** gaps_found
**Verification mode:** Refresh in place — prior report (2026-12-17T11:06:12Z, status passed, 33/33) covered plans 190-01..190-07 only and predates plan 190-08 completion and 190-REVIEW.md / 190-REVIEW-DISPOSITION.md.

## Goal Achievement

### Observable Truths

All 36 must-have truths from plans 190-01..190-08 are evaluated against the current tree (HEAD `1ec22e8d`, clean working tree).

| # | Plan | Truth | Status | Evidence |
|---|------|-------|--------|----------|
| 1 | 190-01 | `.planning/v3.30-MILESTONE-AUDIT.md` exists with a 20-row disposition ledger (MED-01..09, LOW-01..09, F15, F17), each row carrying phase, fix commit(s), named regression test, audit severity and status | ✓ VERIFIED | awk-counted 20 rows in fixed order in `## Disposition Ledger`; created `780ef8fe`; each row has all five fields |
| 2 | 190-01 | Corrected-severity mapping note states 10 audit-medium + 10 audit-low (MED-08 low, LOW-04 medium, F15 medium, F17 low) with IDs not renumbered | ✓ VERIFIED | Mapping note in audit + `**Ledger mapping note**` in REQUIREMENTS.md; `10 audit-medium` / `10 audit-low` / `not renumbered` present |
| 3 | 190-01 | 18 campaign rows `fixed` with verified phase 185–189 commits/cells; F15/F17 honestly `open` against 190-02/190-03 before their fix plans land | ✓ VERIFIED | `git show 780ef8fe:.planning/v3.30-MILESTONE-AUDIT.md` rows F15/F17 show `open — fix scheduled in 190-02/03` with `pending 190-0x`; 18 MED/LOW rows `fixed` |
| 4 | 190-01 | REQUIREMENTS MED-05 checked, SEC-07 traceability `Complete`, ledger mapping note present; Campaign close row untouched at 190-01 | ✓ VERIFIED | Commit `61f628d9`; `git show b441741f:.planning/REQUIREMENTS.md` still shows `| Campaign close | 190 | Not started |`; row flipped later by 190-07 |
| 5 | 190-01 | ROADMAP blurb reads 10 medium + 10 low, five Phase 186 checkboxes `[x]`; Phase 190 untouched | ✓ VERIFIED | ROADMAP line 5 blurb; `git show 23de8f18:.planning/ROADMAP.md` shows Phase 190 unchecked and 190-01 unchecked |
| 6 | 190-01 | Every ledger fix commit resolves in git and every named regression test identifier exists in the cited test file | ✓ VERIFIED | All ledger commit SHAs resolve (`git cat-file -t` = commit; only non-commit backticked tokens are tag object/CI run ids); spot cells exist: `Red-MED-01 [T-185-01]`, `Red-LOW-01`, `med09` (8), `low09` (10), F15 ×4, F17 cells in 6 test files |
| 7 | 190-02 | F15 fixed at all three guard sites inside `db.tx` using `scope.get`, so concurrent owner-removing requests can never leave a workspace with zero owners | ✗ FAILED | Guards are in-tx (`server.js:14491-14504`, `14527-14544`, `14560-14577`) and SQLite serializes, but all three txs have **no pg row lock** (`backendKind === 'pg' … for update` absent, unlike WR-02 at 9200) and branch on pre-tx `ctx.membership.role`/`row.role`. Under pg READ COMMITTED two concurrent owner removals can both pass and orphan the workspace (190-REVIEW CR-02). `updateDoc` also escapes the tx scope on pg (WR-01). F15 cells exercise SQLite only |
| 8 | 190-02 | Named F15 cells fail pre-fix and pass post-fix (concurrent leave, crossing DELETE, crossing PATCH demotion: one 200 + one 409, ≥1 owner) | ✓ VERIFIED | Cells at `test/membership.test.mjs:467,488,520,545`; red commits `6ac357e4`/`0214c03a` precede fixes `8d9d3144`/`ff0b2466`; `node --test test/membership.test.mjs` → 32 pass / 0 fail (SQLite-only coverage — pg invariant unexercised) |
| 9 | 190-02 | 409 keys/messages unchanged (`lastOwnerLeaves`/`needOwner`), refusals mapped outside tx via keyed thrown error | ✓ VERIFIED | `server.js:14503-14505`, `14543-14545`, `14576-14578` catch keyed errors and call `fail(res, 409, code, …)`; keys/messages unchanged |
| 10 | 190-02 | All prior `test/membership.test.mjs` cells intact and green under the full suite | ✓ VERIFIED | 32/32 pass at HEAD; full-suite rerun at HEAD: 3825 tests / 3791 pass / 0 fail / 34 skipped, exit 0 |
| 11 | 190-03 | F17 closed: shared fail-closed per-run visibility predicate applied by every backup_runs reader/mutator (7 named surfaces) | ✗ FAILED | Seven planned surfaces wired (`server.js:12588` /current, `12696`/`12760`/`12856` history/rotation, `13979` verify; `mcp.js:3244` list, `3289` verify), but F17 class not closed: MCP `get_backup_status` (`mcp.js:3201-3224`) omits the predicate (CR-01) and REST restore readers (`server.js:12914-12960`, `13648-13676`, `13828-13856`) still apply only instance-tier filtering (WR-02); `keptPosition` uses unfiltered `succeededAsc` (`12797-12804`, IN-02) |
| 12 | 190-03 | Foreign workspace/project runs dropped from history/rotation-preview, idle on `/current`, refused keyed on both verify surfaces before any checksum write; unparseable scope fails closed | ✓ VERIFIED | `backup-visibility.js` `parseRunScope`/`backupRunVisible` fail closed; named cells in `backup-checksum`/`mcp-ops`/`backup-scheduler`/`backup-download`/`backup-rotation-preview`/`backup-routes`; full suite green at HEAD |
| 13 | 190-03 | Instance-tier posture preserved per surface (admin on list/history; operator on /current, rotation-preview, verify, MCP) | ✓ VERIFIED | `instanceTier: 'admin'` on REST history/list; `'operator'` on /current, rotation-preview, verify, MCP list/verify; pure module has no server/mcp imports |
| 14 | 190-03 | Named F17 cells fail pre-fix / pass post-fix per surface, fixtures isolated (valid scopes + memberships) | ✓ VERIFIED | Cells exist (`backup-checksum:162`, `mcp-ops:617`, `backup-scheduler:586`, `backup-download:181`, `backup-rotation-preview:132`, `backup-routes:189`); red `ea542430`/`c9363cc2`/`fbb00433` precede fixes `d3ce327b`/`57e24c0e`/`8b9b3555`; suite green |
| 15 | 190-04 | 188 WR-01 closed: `enablePush` unsubscribes only on definitive 409 `pushDeviceLimit`, never on transient 0/429/5xx or 409 `pushEndpointOwned` | ✓ VERIFIED | `src/core/push.js:249-255` gates `unsubscribe()` on `r.status === 409 && r.data?.code === 'pushDeviceLimit'`; `test/browser-push.test.mjs:612` cell |
| 16 | 190-04 | 188 WR-02 closed: push device cap + `created_at` decided inside `db.tx` after pg user-row lock (`for update`) | ✓ VERIFIED | `server.js:9196-9222` tx with `backendKind === 'pg'` `for update`; in-tx own-row + cap read; `test/push-email-hygiene.test.mjs:541,562,576` |
| 17 | 190-04 | 188 WR-03 closed: `deniedIp` `net.isIP` fail-closed numeric deny-list covering the enumerated ranges/embedded IPv4 forms | ✓ VERIFIED (enumerated matrix) | `webhook-ssrf.js:66-100` numeric parser (`::/96`, `::ffff:0:0/96`, `64:ff9b::/96`, fc00::/7, fe80::/10, fec0::/10, 2002::/16, ff00::/8, IPv4 0/8,10/8,127/8,100.64/10,169.254/16,172.16/12,192.168/16,≥224); `test/webhook-ssrf.test.mjs` 14/14 pass. **Caveat:** WR-03 residual — `::ffff:0:10.0.0.1`, `2001::1`, `64:ff9b:1::a00:1` still ALLOWED (reproduced; open 190-REVIEW WR-03, see gaps) |
| 18 | 190-04 | D-08 items closed: `pushEnableConfirm`/`pushTest` disabled + `aria-busy="true"` before await, restored in `finally`, `pushTest` awaits `refreshPushState()` after toast | ✓ VERIFIED | `src/actions/actions.js:2791-2814`; `test/settings-client.test.mjs:145` static pins pass (IN-01 null-guard inconsistency noted, unreachable via UI) |
| 19 | 190-04 | Named cells citing 188 WR-01/WR-02/WR-03/D-08 fail pre-fix, pass post-fix; no locale keys or packages added | ✓ VERIFIED | Red→fix commits `6f5ec912→50878361`, `9111bd56→606053ac`, `ccb87d3c→b8d1657a`; cells present; `webhook-ssrf` 14/14, `browser-push` 32/32 per summary, full suite green; no locale files changed in phase-190 impl diff |
| 20 | 190-05 | 185/186/187-VALIDATION flipped to `validated` / `nyquist_compliant: true` / `wave_0_complete: true` after live green evidence; approval line + Validation Audit 2026-12-16 table present | ✓ VERIFIED | Frontmatter checked on all three files; `**Approval:** validated 2026-12-16 (…)`; `## Validation Audit 2026-12-16` table present in each; commit `660a9c00` |
| 21 | 190-05 | All five 185–189 disposition ledgers have zero `open` rows; remaining rows deferred/skipped with rationale | ✓ VERIFIED | Frontmatter `open: 0` for 185/186/187/188/189; 187 = 5 fixed/3 deferred/1 skipped; 188 = 9 fixed/1 deferred/1 skipped; 189 = 3 fixed/6 deferred |
| 22 | 190-05 | Audit keeps 20 rows in fixed order, all status cells `fixed`, F15/F17 carry actual fix commits + verified cell names; opening note no longer claims them open | ✓ VERIFIED (structural) | awk 20/20 `fixed`; F15 `8d9d3144`/`ff0b2466`; F17 `d3ce327b`/`57e24c0e`/`8b9b3555`; commits resolve; cells exist. **Note:** substantive accuracy of F15/F17 `fixed` is contradicted by truths 7/11 |
| 23 | 190-05 | Campaign close row and Phase 190 ROADMAP checkboxes remained unflipped through 190-05; no source/test/package/locale modified | ✓ VERIFIED | `git show b441741f` REQUIREMENTS row `Not started`, ROADMAP Phase 190 `[ ]`; 190-05 diff only planning docs |
| 24 | 190-06 | Whole-repo semgrep re-sweep ran once `--config auto` on post-190-04 tree, `.semgrepignore`, local 1.189.0; npx deviation recorded with captured failure line | ✓ VERIFIED | `evidence/semgrep-auto.exit` = `exit=0`; triage header `semgrep 1.189.0` + scan SHA `91054854…`; `190-06-SUMMARY.md:26,48-52` records `npx semgrep --version → exit 1 / npm error could not determine executable to run` |
| 25 | 190-06 | Raw evidence saved verbatim (JSON with results/errors/paths.scanned incl. server.js + mcp.js; stderr; exit; triage) | ✓ VERIFIED | Parsed JSON: 91 results, 9 errors, 541 scanned, includes `server.js` + `mcp.js`; `.err` 2289 B; `.exit` `exit=0`; triage 32,603 B; commits `11671381`/`f9bd1114` |
| 26 | 190-06 | Every result triaged (rule/file/line/severity + disposition + rationale), cross-checked against raw JSON | ✓ VERIFIED | Triage has 91 data rows: 65 false-positive / 26 accepted-risk / 0 fixed; header `results: 91`, `errors: 9`, `files_scanned: 541` |
| 27 | 190-06 | Zero unfixed critical/high on any 185–190 touched surface; no `## Escalated findings` section | ✓ VERIFIED (semgrep scope) | No escalated section; touched-surface results only `export/ftp.js` ×4 WARNING triaged false-positive; 5 taint-rule timeouts disclosed as coverage caveat. (Code review later found defects semgrep did not catch — not a violation of this semgrep-scoped truth) |
| 28 | 190-06 | No package/source/test/locale/CHANGELOG/ROADMAP/REQUIREMENTS modified; only evidence added | ✓ VERIFIED | `git diff --name-only 91054854..f9bd1114` = exactly the 4 evidence files |
| 29 | 190-07 | Release identity synced to 3.30.0 in one commit (package.json, lock root + `packages[""]`, REL-01 pin, CHANGELOG first heading); release-identity suite passes | ✓ VERIFIED | package.json/lock root/lock `packages[""]` all `3.30.0`; first heading `## [3.30.0]`; release commit `219748a4`; `node --test test/release-identity.test.mjs` → 2 pass / 0 fail (re-run now) |
| 30 | 190-07 | CHANGELOG gains `## [3.30.0]` close entry + `## [3.29.15]` backfill above untouched 3.29.x; no 3.29.5/3.29.6; links resolve | ✓ VERIFIED | Headings checked; `3.29.5`/`3.29.6` count 0; link-sweep test (2nd test in release-identity) passes |
| 31 | 190-07 | D-06 integrated gate ran once at measured candidate with observed counts/exit codes recorded in 190-VERIFICATION.md; 190-08 copies identical facts to audit | ✓ VERIFIED | See `## Integrated Gate` below (candidate `219748a4`, npm test 3825/3791/0-fail/34-skip, lint/format:check/build exit 0, rc=0); audit `## Integrated Gate` matches identically |
| 32 | 190-07 | 190-VERIFICATION.md exists with required sections, Decision Coverage D-01..D-09, Integrated Gate record and status passed | ✓ VERIFIED (artifact; status re-derived) | Artifact exists with all required sections + Decision Coverage (9/9 honored) + Integrated Gate record. The `status: passed` value written by 190-07 is superseded by this refresh to `gaps_found` |
| 33 | 190-07 | Campaign close traceability row Complete after gate passes; audit completion, bookkeeping, seal, tag owned by 190-08 | ✓ VERIFIED (procedure) | Row reads `| Campaign close | 190 | Complete |`; 190-08 performed the bookkeeping/seal/tag. **Note:** the underlying requirement is BLOCKED — see Requirements Coverage |
| 34 | 190-08 | Audit's five sections filled from real evidence, frontmatter `status: complete`, 20 ledger rows all fixed, npx deviation + 1.189.0 CLI recorded, gate facts match 190-VERIFICATION identically | ✗ FAILED | Structural parts verified (5 sections filled, no `_Pending:_`, `status: complete`, 20 rows, deviation recorded, gate table identical). FAILED on the closure claim: audit opening asserts "closing … with zero confirmed findings left open", Traceability says Campaign close Complete, ledger says F15/F17 `fixed` — contradicted by 190-REVIEW CR-01/CR-02 and by `190-REVIEW-DISPOSITION.md` (`open: 7 / total: 7`, 2 critical). 190-08 prohibition ("do not claim zero confirmed findings open unless every phase disposition ledger has zero open rows") is violated |
| 35 | 190-08 | ROADMAP Phase 190 checked, blurb shipped with release v3.30.0 and 24 plans, 8 plans checked; PROJECT shipped record + 10 medium + 10 low; STATE complete 6/6 phases, 24/24 plans, close baseline + Phase 190 decisions; MILESTONES v3.30 entry only | ✓ VERIFIED | All asserted by grep/awk: ROADMAP `- [x] **Phase 190: Campaign Close**`, `8/8 plans complete`, 8 checked 190 plan lines, blurb ✅; PROJECT `10 medium + 10 low`, zero `9 medium + 11 low`, Phase 190 shipped record; STATE `status: complete`, `completed_phases: 6`, `completed_plans: 24`, `## Close Baseline (v3.30 close)`, Phase 190 decisions; MILESTONES `## v3.30 … (Shipped: 2026-12-16)` at top, no v3.28/v3.29 sections. Minor: STATE `state_head` is `cd9c696c…` rather than candidate `219748a4…` (close baseline names the correct candidate) |
| 36 | 190-08 | Annotated tag `v3.30.0` created by explicit SHA on pushed seal commit, pushed to origin, verified; `gh run` docker-publish success recorded verbatim with run id/conclusion | ✓ VERIFIED | `git cat-file -t v3.30.0` = tag; object `973d5d3f…`; `v3.30.0^{commit}` = `b4ff130d…` (seal); remote object identical; `git diff --name-only 219748a4..b4ff130d` = 8 `.planning` paths only; `gh run view 50041332926 --json …` → headBranch `v3.30.0`, headSha `b4ff130d…`, conclusion `failure` (e2e job failed), `docker-publish` job `success`; audit records run id, job success and run failure verbatim |

**Score:** 33/36 truths verified (0 present-behavior-unverified; 3 failed: truths 7, 11, 34)

### Deferred Items

None — Phase 190 is the final phase of the v3.30 milestone; no later phase covers these gaps. The 5 e2e failures in CI run `50041332926` are documented as deferred to the next milestone in the audit's Publish Record; e2e is not part of the D-06 gate and is not one of the failed truths.

### Advisory (New Scope, Unevidenced)

None — every blocking finding below carries deterministic code citations or reproduced command output (`ssrfOk` run for WR-03; `gh run view` for publish facts; `node --test` runs for the suites).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/core/backup-visibility.js` | shared fail-closed per-run visibility predicate | ✓ VERIFIED | Pure deps-injected module (`parseRunScope`, `backupRunVisible`), no server/mcp imports; wired on 7 planned surfaces |
| `server.js` | F15 in-tx guards + F17 wiring (REST surfaces) | ⚠️ PARTIAL | F15 guards in-tx but no pg lock / stale pre-tx roles (CR-02) and `updateDoc` escapes tx scope (WR-01); F17 wired on list/history/current/rotation/verify, but restore list/preview/download readers remain instance-tier-only (WR-02) and keptPosition is unfiltered (IN-02) |
| `mcp.js` | F17 wiring on MCP surfaces | ⚠️ PARTIAL | `list_backup_runs` (3244) and `verify_backup_checksum` (3289) wired; `get_backup_status` (3201-3224) omits the predicate (CR-01) |
| `src/core/push.js` | 188 WR-01 narrow unsubscribe | ✓ VERIFIED | Unsubscribes only on 409 `pushDeviceLimit` (249-255) |
| `webhook-ssrf.js` | 188 WR-03 numeric fail-closed deny-list | ⚠️ PARTIAL | Enumerated matrix implemented and tested; 3 alternate denied IPv6 shapes still allowed (WR-03) |
| `src/actions/actions.js` | D-08 push pending state | ✓ VERIFIED | Disabled + aria-busy, finally restore, refresh after toast (2791-2814); IN-01 minor null-guard note |
| `test/membership.test.mjs` | F15 regression cells | ✓ VERIFIED | 4 F15 cells present; 32/32 pass (SQLite-only) |
| `test/backup-*.test.mjs`, `test/mcp-ops.test.mjs` | F17 regression cells | ✓ VERIFIED | Cells present in 6 files; suite green at HEAD |
| `test/browser-push.test.mjs`, `test/push-email-hygiene.test.mjs`, `test/webhook-ssrf.test.mjs`, `test/settings-client.test.mjs` | 188 WR-01/02/03 + D-08 cells | ✓ VERIFIED | Cells present; webhook-ssrf 14/14 pass; full suite green |
| `package.json`, `package-lock.json`, `test/release-identity.test.mjs`, `CHANGELOG.md` | release identity 3.30.0 | ✓ VERIFIED | All four surfaces agree; suite 2/2 pass; 3.29.15 backfill + 3.30.0 close entry present |
| `.planning/v3.30-MILESTONE-AUDIT.md` | completed audit (5 sections, 20/20 ledger, release/publish facts) | ✓ VERIFIED (structural; closure claim false) | Sections filled, no `_Pending:_`, 20 rows all `fixed`, release/tag/publish facts match git/gh; closure claim contradicted by 190-REVIEW (truth 34 FAILED) |
| `.planning/ROADMAP.md`, `PROJECT.md`, `STATE.md`, `MILESTONES.md` | close bookkeeping | ✓ VERIFIED | All close-state checks pass; minor STATE `state_head` deviation (ℹ️) |
| `185/186/187-VALIDATION.md` | flipped to validated | ✓ VERIFIED | status/nyquist/wave_0/approval/audit-table present in all three |
| `185..189-REVIEW-DISPOSITION.md` | zero open rows | ✓ VERIFIED | `open: 0` in all five |
| `evidence/semgrep-auto.json|err|exit`, `evidence/semgrep-triage.md` | raw semgrep evidence + triage | ✓ VERIFIED | 91 results (16 ERROR / 74 WARNING / 1 INFO), 9 errors, 541 files, exit 0; triage 91 rows 0/26/65, zero escalated |
| `.planning/phases/190-campaign-close/190-REVIEW.md`, `190-REVIEW-DISPOSITION.md` | phase code review + disposition | ⚠️ OPEN | Review has 7 findings; disposition has all 7 `open` |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| release-identity commit `219748a4` | seal commit `b4ff130d` | `.planning`-only diff | WIRED | `git diff --name-only` = 8 `.planning/*` paths; tagged non-`.planning` tree equals gated candidate |
| seal commit `b4ff130d` | annotated tag `v3.30.0` | explicit-SHA `git tag -a` + push | WIRED | local/remote tag object `973d5d3f…`; `^{commit}` = `b4ff130d`; `gh run 50041332926` docker-publish `success` |
| 190-06 evidence files | audit `## Semgrep Re-sweep Evidence` | copied facts | WIRED | JSON/exit/triage counts match audit table exactly |
| 190-07 gate record | audit `## Integrated Gate` | copied facts | WIRED | candidate/counts/exit codes identical; matches this report's Integrated Gate section |
| `src/core/backup-visibility.js` | 7 planned REST/MCP surfaces | imports + calls | WIRED | verified call sites in server.js and mcp.js |
| `backupRunVisible` | MCP `get_backup_status` | — | ✗ NOT_WIRED | `mcp.js:3201-3224` returns run state with no predicate call (CR-01) |
| `backupRunVisible` | REST restore list/preview/download/stat | — | ✗ NOT_WIRED | old instance-tier-only filters at `server.js:12937-12958`, `13648-13676`, `13828-13856` (WR-02) |
| F15 `db.tx` callbacks | pg serialization lock + in-tx role read | — | ✗ NOT_WIRED | no `for update` in the three txs; guards read pre-tx roles (CR-02); `updateDoc` uses module `db` (WR-01) |
| `package.json`/lock/pin/CHANGELOG | release-identity suite | test | WIRED | 2/2 pass |
| `190-05` ledger | audit `## Requirements Traceability` | copied facts | WIRED (content contradicted) | Traceability states Campaign close Complete / 20-20 fixed; contradicted by 190-REVIEW open criticals |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Audit disposition ledger | rows | phase 185–190 commits/tests | yes — 20 rows, commits resolve, cells exist | ✓ FLOWING (F15/F17 status values inaccurate) |
| Audit Integrated Gate / Semgrep sections | counts, exit codes, candidate SHA | 190-VERIFICATION.md, 190-06 evidence | yes — matches observed evidence | ✓ FLOWING |
| Release & Tag / Publish Record | tag object, seal SHA, run id, job conclusion | local git + `gh run view 50041332926` | yes — verified live | ✓ FLOWING |
| F15 owner-count guard | `scope.get` count | memberships table inside tx | yes on SQLite; pg concurrent path unguarded | ⚠️ STATIC/PARTIAL on pg |
| F17 visibility predicate | `backupRunVisible(...)` | memberships + workspace docs | yes on 7 planned surfaces; disconnected on `get_backup_status` + restore readers | ⚠️ PARTIAL |
| Push pending state | disabled/aria-busy/refresh | DOM button + toast + refreshPushState | yes — static slice pins pass | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Release tag identity | `git cat-file -t v3.30.0`; `git rev-parse v3.30.0`; `git rev-parse 'v3.30.0^{commit}'`; `git ls-remote --tags origin v3.30.0` | `tag` / `973d5d3f…` / `b4ff130d…` / remote object identical | ✓ PASS |
| Publish job | `gh run view 50041332926 --json conclusion,event,headBranch,headSha,jobs` | conclusion `failure` (e2e failed 5 specs); headBranch `v3.30.0`; headSha `b4ff130d…`; `docker-publish` job `success`; build/docker-build/wiki-fence `success` | ✓ PASS (matches audit) |
| Release-identity suite | `node --test test/release-identity.test.mjs` | 2 pass / 0 fail | ✓ PASS |
| F15 membership suite | `node --test test/membership.test.mjs` | 32 pass / 0 fail (SQLite) | ✓ PASS |
| 188 WR-03 webhook suite | `node --test test/webhook-ssrf.test.mjs` | 14 pass / 0 fail | ✓ PASS |
| WR-03 residual deny-list | `node --input-type=module -e "ssrfOk(...)"` with injected lookup for `::ffff:0:10.0.0.1`, `2001::1`, `64:ff9b:1::a00:1` | all three `ALLOWED` (while `::ffff:10.0.0.1`, `::1`, `64:ff9b::a00:1` denied) | ✗ FAIL (open finding) |
| Semgrep evidence parse | `node -e` over `semgrep-auto.json` | 91 results (16 ERROR/74 WARNING/1 INFO), 9 errors, 541 scanned, server.js+mcp.js present; exit file `exit=0` | ✓ PASS |
| Semgrep triage counts | awk over triage rows | 91 rows: 65 false-positive / 26 accepted-risk / 0 fixed; no `## Escalated findings` | ✓ PASS |
| 185–189 disposition ledgers | `grep '^open:'` on all five | `open: 0` ×5 | ✓ PASS |
| Ledger commit resolution | `git cat-file -t` on all backticked SHAs | all ledger commits resolve to `commit` | ✓ PASS |
| Bookkeeping / release surfaces | node + grep/awk assertions on package/lock/CHANGELOG/ROADMAP/PROJECT/STATE/MILESTONES/REQUIREMENTS | all asserted facts present; `9 medium + 11 low` = 0; 3.29.5/6 headings = 0 | ✓ PASS |
| Full unit suite at HEAD (observed earlier this session) | `npm test` at HEAD `1ec22e8d` | 3825 tests / 3791 pass / 0 fail / 34 skipped, exit 0 | ✓ PASS |
| Fingerprint refresh | `gsd_run verification fingerprint .planning/phases/190-campaign-close <covered files>` | `v2:sha256:8f242dfbe0ce2d1aa5b6455a55155a4c2433fb76583b2feee40ae30480b841ed` | ✓ PASS |

### Probe Execution

N/A — no probe scripts are declared in any 190 PLAN/SUMMARY and `find scripts -path '*/tests/probe-*.sh' -type f` returned none.

### Requirements Coverage

All requirement IDs declared across the 190 plans: `Campaign close condition (zero confirmed findings open)`, `SEC-06`, `SEC-07`, `SEC-08`, `SEC-09`, `SEC-10` (traceability table in `.planning/REQUIREMENTS.md` also maps 185–190).

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| SEC-06 | 190-07, 190-08 (phase 185) | MCP residual gates (MED-01..03) | ✓ SATISFIED | Ledger rows fixed with commits/cells; 185 disposition ledger `open: 0`; `185-VALIDATION` validated |
| SEC-07 | 190-07, 190-08 (phase 186) | doc-PUT + merge integrity (MED-04, LOW-01..03) | ✓ SATISFIED | Ledger rows fixed; 186 ledger `open: 0`; `186-VALIDATION` validated |
| SEC-08 | 190-07, 190-08 (phase 187) | Auth surfaces (MED-05, MED-06, LOW-04) | ✓ SATISFIED | Ledger rows fixed; 187 ledger `open: 0`; `187-VALIDATION` validated |
| SEC-09 | 190-07, 190-08 (phase 188) | Push + email hygiene (MED-07, MED-08, LOW-05..08) | ✓ SATISFIED | Ledger rows fixed; 188 ledger `open: 0`; suites green. (190-04 WR-03 is a 188-review warning, tracked as a gap below) |
| SEC-10 | 190-07, 190-08 (phase 189) | Upload retention + timer gate (MED-09, LOW-09) | ✓ SATISFIED | Ledger rows fixed; 189 ledger `open: 0`; suites green |
| Campaign close condition (zero confirmed findings open) | 190-07, 190-08 (plus 190-01..06) | zero confirmed findings left open; 20-row ledger all fixed; audit complete; release | ✗ BLOCKED | Audit/REQUIREMENTS traceability say Complete, but 190-REVIEW-DISPOSITION.md has 7 open findings (2 critical); CR-01/CR-02 show F17 and F15 are not fully closed; WR-03 reproduced residual; 190-REVIEW open rows contradict "zero confirmed findings open" |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `test/membership.test.mjs` | F15 | 32 | 0 | no | Behavioral (real HTTP pipelined pair) + static in-tx contract | PASS — SQLite-only; pg invariant not exercised |
| `test/backup-checksum.test.mjs` | F17 | 13 (+ opt-in MinIO skipped without URL) | opt-in only | no | Behavioral + value (row/checksum unchanged) | PASS |
| `test/backup-scheduler.test.mjs` | F17 | cells present | 0 | no | Behavioral | PASS |
| `test/backup-download.test.mjs` | F17 | cells present (+ opt-in MinIO) | opt-in only | no | Behavioral | PASS |
| `test/backup-rotation-preview.test.mjs` | F17 | cells present | 0 | no | Value/behavioral | PASS |
| `test/backup-routes.test.mjs` | F17 | cells present | 0 | no | Behavioral (`/current` idle) | PASS |
| `test/mcp-ops.test.mjs` | F17 | cells present | 0 | no | Behavioral + keyed refusal | PASS |
| `test/browser-push.test.mjs` | 188 WR-01 | cells present | 0 | no | Behavioral (4 refusal routes) | PASS |
| `test/push-email-hygiene.test.mjs` | 188 WR-02 | cells present | 0 | no | Behavioral + static in-tx contract | PASS |
| `test/webhook-ssrf.test.mjs` | 188 WR-03 | 14 | 0 | no | Value matrix | WARNING — matrix omits IPv4-translated/Teredo/local-use NAT64 shapes (WR-03 reproduced allowed) |
| `test/settings-client.test.mjs` | D-08 | pins present | 0 | no | Static order/restore pins | PASS |
| `test/release-identity.test.mjs` | release identity | 2 | 0 | no | Value + link sweep | PASS |

**Disabled tests on requirements:** 0 (only `maybeMinio` opt-in cells when `MINIO_URL` is unset)
**Circular patterns detected:** 0 (the two `writeFileSync` calls seed fixture inputs, not expected outputs from the system under test)
**Insufficient assertions:** 1 → WARNING (`webhook-ssrf` deny matrix gaps listed above)

### Decision Coverage

`gsd_run check decision-coverage-verify .planning/phases/190-campaign-close 190-CONTEXT.md` → `{ total: 9, honored: 9, not_honored: [], message: "All trackable CONTEXT.md decisions are honored by shipped artifacts." }`

### Anti-Patterns Found

Debt-marker scan (`TBD|FIXME|XXX`) over the phase-modified source/test files returned zero matches.

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `mcp.js` | 3201-3224 | `get_backup_status` omits `backupRunVisible` — F17 cross-tenant run-state disclosure (190-REVIEW CR-01) | 🛑 Blocker | Non-member operator reads foreign scope id, filename, sha256 over MCP |
| `server.js` | 14491-14579 | F15 in-tx guards have no pg row lock and branch on pre-tx roles (190-REVIEW CR-02) | 🛑 Blocker | TOCTOU persists on PostgreSQL — workspace can be orphaned |
| `.planning/phases/190-campaign-close/190-REVIEW-DISPOSITION.md` | frontmatter | `open: 7 / total: 7` (2 critical, 3 warning, 2 info) | 🛑 Blocker | Contradicts "zero confirmed findings left open"; audit closure claim overstated |
| `server.js` | 6278-6296, 14501/14541/14577 | `updateDoc` uses module `db` inside F15 tx (190-REVIEW WR-01) | ⚠️ Warning | Membership/doc writes not atomic on pg; `MCP.emit` fires pre-commit |
| `server.js` | 12937-12958, 13648-13676, 13828-13856 | Restore list/preview/download still use instance-tier-only filter (190-REVIEW WR-02) | ⚠️ Warning | Foreign workspace/project backup metadata/archive readable by operator without membership |
| `webhook-ssrf.js` | 80-92 | IPv6 deny-list misses IPv4-translated, Teredo, local-use NAT64 (190-REVIEW WR-03) | ⚠️ Warning | Three denied-space alternate spellings allowed (reproduced) |
| `.planning/v3.30-MILESTONE-AUDIT.md` | opening + Traceability + F15/F17 rows | Claims zero confirmed findings open / 20-of-20 fixed / Campaign close Complete | 🛑 Blocker | False closure record; violates 190-08 prohibition |
| `src/actions/actions.js` | 2792-2799 | `pushTest` reads `el.dataset.id` unguarded while null-checking `btn` (190-REVIEW IN-01) | ℹ️ Info | Unreachable through current UI delegation; inconsistent guard |
| `server.js` | 12797-12804 | Legacy `keptPosition` computed over unfiltered succeeded runs (190-REVIEW IN-02) | ℹ️ Info | Small side channel / inconsistent projection after F17 |
| `.planning/STATE.md` | 14 | `state_head` is `cd9c696c…` rather than measured candidate `219748a4…` | ℹ️ Info | Bookkeeping deviation; `## Close Baseline` names the correct candidate |
| Phase 190 review artifacts | ddf4ca2d / 1ec22e8d | 190-REVIEW.md + disposition committed after the tag and not pushed (local `origin/main` = `f2a867f5`) | ℹ️ Info | Review artifacts local-only; `.planning`-only so tag rule exempt |

### Human Verification Required

N/A — campaign-close/infrastructure phase with no user-facing elements; release/tag/publish were verified programmatically (git + `gh run view`). No behavior-unverified truths. Owner input is needed only to route the gaps (fix the open critical findings in a follow-up plan, or record an explicit override/descoped boundary); that is an escalation, not a manual UX check.

### Gaps Summary

The release mechanics and bookkeeping are verified: `v3.30.0` is an annotated tag on the pushed `.planning`-only seal commit `b4ff130d` (tag object `973d5d3f…`, remote identical), its tag CI run `50041332926` published the Docker image (`docker-publish` success; overall conclusion `failure` from 5 documented e2e failures), the 20-row ledger cites resolving commits and existing test cells, 185–189 disposition ledgers are at zero open rows, the semgrep evidence/triage is real (91 results / 9 errors / 541 files, 91/91 triaged, zero escalated), and the gate at candidate `219748a4` was green (3825 / 3791 pass / 0 fail / 34 skip, lint/format/build exit 0).

However, the phase's own post-release code review found defects that falsify the core closure claim "zero confirmed findings left open" and two must-have truths:

1. **F15 is not fixed on PostgreSQL (truth 7, CR-02).** The three membership transactions run the count inside `db.tx`, but take no PostgreSQL row lock and branch on pre-tx role snapshots; two concurrent owner removals can still leave zero owners under READ COMMITTED. `updateDoc` inside those txs also escapes the tx scope on pg (WR-01). The tests exercise SQLite only.
2. **F17 is not fully closed (truth 11, CR-01/WR-02/IN-02).** The seven named surfaces are wired, but MCP `get_backup_status` returns foreign run state without `backupRunVisible`, and REST restore list/preview/download still use the old instance-tier-only filter; `keptPosition` is computed over unfiltered rows. The ledger's F17 `fixed` row overstates coverage.
3. **The phase's own review disposition is unprocessed (truth 34).** `190-REVIEW-DISPOSITION.md` records 7 findings at `open` (2 critical, 3 warning, 2 info), and three denied IPv6 shapes are still accepted by `webhook-ssrf.js` (reproduced). The audit and REQUIREMENTS traceability claim 20/20 fixed and Campaign close Complete, violating the 190-08 prohibition against claiming zero confirmed findings open while disposition ledgers have open rows.
4. **Requirement `Campaign close condition (zero confirmed findings open)` is BLOCKED.** Closing the gaps requires: adding the pg lock + in-tx role re-read (and threading the tx scope into `updateDoc`), wiring `backupRunVisible` into `get_backup_status` and the restore readers (or explicitly recording an accepted boundary instead of `fixed`), fixing the WR-03 IPv6 deny-list gaps, and dispositioning all 7 190-REVIEW findings; then re-running the integrated gate and correcting the audit/REQUIREMENTS/ROADMAP/STATE closure claims.

## Integrated Gate

Preserved verbatim from the D-06 run at the measured candidate (the audit's `## Integrated Gate` copies this table identically). Note: the unit gate was green at the candidate; the later 190-REVIEW findings are behavioral/static gaps the green suite did not cover.

| Fact | Value |
| ---- | ----- |
| Candidate SHA (release-identity commit, task 1) | `219748a443fc0aff4d4d2524ed1fceadedf6e02d` |
| Working tree before the run | clean (`git status --porcelain` empty) |
| Run start / end (UTC) | 2026-12-17T10:51:24Z → 2026-12-17T11:02:23Z (~11 min) |
| Runs | exactly one chained run — `npm test && npm run lint && npm run format:check && npm run build` |
| `npm test` (node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs) | exit 0 — ℹ tests 3825 / pass 3791 / **fail 0** / cancelled 0 / skipped 34 / todo 0 |
| `npm run lint` (eslint .) | exit 0 |
| `npm run format:check` (prettier --check .) | exit 0 — "All matched files use Prettier code style!" |
| `npm run build` (prebuild `node scripts/i18n-scan.mjs` + `vite build`) | exit 0 — i18n-scan ran clean, `✓ built in 332ms` |
| Chained command exit code | 0 |
| Tracked files modified by the gate | none (`git status --porcelain -- . ':(exclude).planning'` empty after the run) |

### Semgrep verdict (copied from 190-06 evidence, never predicted)

| Fact | Value |
| ---- | ----- |
| Command | `semgrep --config auto --json` (local semgrep 1.189.0 binary; `npx semgrep` exits 1 in this environment — deviation recorded verbatim in the triage header) |
| Scan SHA | `91054854ac4d70637ad833cc83a4b37f29edd2d5` (post-190-04/190-05 tree) |
| Exit code | 0 (`evidence/semgrep-auto.exit`) |
| Results | 91 (16 ERROR / 74 WARNING / 1 INFO), 9 warn-level errors, 541 files scanned incl. server.js + mcp.js |
| Dispositions | 0 fixed / 26 accepted-risk / 65 false-positive — 91/91 rows cross-checked against the raw JSON in order |
| Escalated findings | none — zero results on any 185–190 touched surface (the only touched-surface rows, `export/ftp.js` ×4, are triaged false-positive with the named guard); 5 taint-rule timeouts on server.js/actions.js disclosed as a per-rule coverage caveat, not an escalation |
| Evidence files | `.planning/phases/190-campaign-close/evidence/semgrep-auto.json`, `semgrep-auto.err`, `semgrep-auto.exit`, `semgrep-triage.md` (commits `11671381`, `f9bd1114`) |

---

_Verified: 2026-12-17T12:21:26Z_
_Verifier: the agent (gsd-verifier)_
