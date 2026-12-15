---
phase: 186-doc-put-merge-integrity
verified: 2026-12-15T16:31:05Z
status: gaps_found
score: 33/34 truths verified
covered_files:
  - .planning/phases/186-doc-put-merge-integrity/186-01-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-01-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-02-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-02-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-03-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-03-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-04-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-04-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-VALIDATION.md
  - docs/wiki/en/members-roles.md
  - docs/wiki/en/notifications-inbox.md
  - docs/wiki/fr/members-roles.md
  - docs/wiki/fr/notifications-inbox.md
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/digest.test.mjs
  - test/doc-put-merge-integrity.test.mjs
  - test/email-outbox.test.mjs
  - test/notif-i18n.test.mjs
  - test/push-server.test.mjs
covered_digest: "v2:sha256:d0a0f1f7f282c8a48b8346b059a2a49ae0b74c05d9637f323f8a598adef7d2d3"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "LOW-02: a doc PUT that widens any viewer's project scope to more than one project (adding the guest to a second project, or a new project row listing the guest) is refused via the 200 refused[] channel with { code: 'inviteGuestProjectSingle', project: <offending project id> }, the offending guest membership is surgically reverted, and the rest of the PUT still merges"
    status: failed
    reason: "Reproduced deterministically (scratch harness in /tmp/opencode/repro-cr02.mjs): with two guests G1/G2 sharing project pX, a PUT deleting pX and adding G2 to q returns 200 with only { code: 'inviteGuestProjectRequired', project: 'pX' }; G2 ends scoped to TWO projects (q and pX). server.js precomputes nextScopes02 before the viewer loop and restoreGuest02 re-inserts the full stored pX row including G2 in its members array; G2's post-restore scope is never re-validated (CR-02 confirmed)."
    artifacts:
      - path: "server.js"
        issue: "nextScopes02 is computed once at :2441 before the loop; restoreGuest02 (:2453-2467) re-inserts storedRow with its entire members list and mutates rows by reference; loop (:2468-2497) never re-checks a guest re-enrolled by another guest's restore."
    missing:
      - "Recompute each viewer's current scope from nextData.projects inside the loop (or iterate the viewer pass to a fixed point) and re-validate any guest re-added by a restore; clone storedRow and row.members before mutating/re-inserting."
      - "Add a regression cell with two guests sharing one project, deleting that project and adding one guest to another project in the same PUT, asserting neither guest finishes with two projects and the correct inviteGuestProjectSingle refusal is emitted."
  - truth: "LOW-02: refusing a doc-PUT that deletes a guest-only project restores the project without destroying its tasks/comments/files/activity (the refusal keeps the guest's project intact)"
    status: failed
    reason: "Reproduced deterministically (scratch harness in /tmp/opencode/repro-cr01.mjs): a PUT deleting guest-only project pX returns 200 with { code: 'inviteGuestProjectRequired', project: 'pX' } and pX's project row is re-inserted, but its tasks, comments, files and activity are all gone afterward. restoreGuest02 only re-inserts the project row; the later mergeList calls drop every un-reserved stored subtree row (CR-01 confirmed)."
    artifacts:
      - path: "server.js"
        issue: "restoreGuest02 (:2453-2467) does not restore the stored project subtree; tasks/comments/files/activity mergeList calls (:2758-2783) drop stored rows of the restored project because its id is not reserved."
    missing:
      - "Restore the stored project subtree (tasks with project === pid, their comments, files with project === pid, activity with project === pid) alongside the re-inserted project row before the time seam and mergeList calls; ensure the 143 time seam does not emit removal audit rows for restored rows."
      - "Extend Red-LOW-02d with a project carrying a task, a comment, a file and a time entry, asserting the full subtree survives both a member and an owner deletion PUT."
---

# Phase 186: Doc-PUT + Merge Integrity Verification Report

**Phase Goal:** Client doc-PUTs and `mergeClientDoc` cannot forge notification attribution (server-derived sender/origin, MED-04), cannot flip `allowInviteGuests` to bypass the lead gate (LOW-01), cannot widen a guest's scope through a doc-PUT merge (LOW-02), and `data.files` merges reject foreign file ids so uploads stay owned by their uploader's workspace (LOW-03).
**Verified:** 2026-12-15T16:31:05Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | MED-04: NEW notif row via doc PUT has `by` forced to authenticated actor's `member_id` | ✓ VERIFIED | `server.js:2803-2812` forces `by: memberId`; `Red-MED-04` asserts stored `by === 'm_bob'` (test run 19/19 pass) |
| 2 | MED-04: NEW notif row whose `to` is not a known member id is dropped | ✓ VERIFIED | `server.js:2809` returns `null` when `!memberIds.has(n.to)`; `Red-MED-04` asserts `n-ghost-1` absent from stored doc |
| 3 | MED-04: EXISTING stored notif row keeps every stored field and accepts ONLY the `read` boolean toggle | ✓ VERIFIED | `server.js:2808` returns `{ ...prev, read: typeof n.read === 'boolean' ? n.read : prev.read === true }`; `Red-MED-04b` asserts `by`/`snippet` pinned, `read` toggled |
| 4 | MED-04: rewrite runs inside `mergeClientDoc` BEFORE PUT handler computes `newNotifs`; `queueNotifEmails`/`sendPushFor` unmodified | ✓ VERIFIED | `docFromClient`→`mergeClientDoc` (`:5684-5685`), notif rewrite `:2798-2815`, PUT `newNotifs` diff `:13834`, fan-out `:13867`/`:13905`; phase diff modifies no logic in `queueNotifEmails`/`sendPushFor` (comment-only line) |
| 5 | MED-04: `type` not whitelisted; MCP `note` rows and server reminder rows (`by:null`) stay valid | ✓ VERIFIED | No `type` filter in `:2803-2813`; phase suites `test/mcp.test.mjs`/`test/due-reminders.test.mjs` green in full-suite context; no reminder path change |
| 6 | MED-04: `Red-MED-04`/`Red-MED-04b` fail pre-fix, pass post-fix; control cells pass; transcripts recorded in SUMMARY | ✓ VERIFIED | Cells present with value-level assertions; red commit `78393220` adds only the test file; `f8f91ee1` adds the server fix; transcripts recorded in `186-01-SUMMARY.md` |
| 7 | MED-04: four notification suites reworked with real second actor + `INTENTIONAL CONTRACT UPDATE` comments and green | ✓ VERIFIED | `INTENTIONAL CONTRACT UPDATE` comments in all four files; direct run `node --test test/push-server.test.mjs test/notif-i18n.test.mjs test/digest.test.mjs test/email-outbox.test.mjs` → 74 tests, 74 pass, 0 fail |
| 8 | 186-01: `186-VALIDATION.md` Test Infrastructure filled with real values; `status: draft` preserved | ✓ VERIFIED | Read file: framework `node --test`, config none, quick/full commands, runtime; frontmatter `status: draft`, `nyquist_compliant: false` preserved |
| 9 | LOW-01: plain-member project lead (`prev.lead === memberId`) cannot flip `allowInviteGuests`; stored absent/true/false preserved | ✓ VERIFIED | `server.js:2387-2392` pins `p.allowInviteGuests = prev.allowInviteGuests` for `!isWorkspaceManager`; `Red-LOW-01` and control cell pass |
| 10 | LOW-01: plain-member create with `allowInviteGuests: true` cannot mint toggle-ON; key deleted | ✓ VERIFIED | `server.js:2391` `else delete p.allowInviteGuests`; `Red-LOW-01b` asserts stored `undefined` |
| 11 | LOW-01: managers keep flipping toggle via doc PUT; PATCH route stays admin-gated | ✓ VERIFIED | `PATCH .../projects/:pid` → `requireWorkspace(..., 'admin')` at `server.js:14652`; `Red-LOW-01-control` passes both doors |
| 12 | LOW-02: guest-scope check evaluates FULL stored/post-merge project sets, never filtered by `hiddenProjects`; below-manager lead adding guest to visible project refused when guest's real project is hidden | ✓ VERIFIED | `scopeOf02(storedData.projects)` / `scopeOf02(nextData.projects)` at `:2440-2441`; no `hiddenProjects` in `scopeOf02`; `Red-LOW-02e` passes |
| 13 | LOW-02: doc PUT widening ANY viewer's scope to >1 refused with `inviteGuestProjectSingle`, membership surgically reverted, rest merges | ✗ FAILED | CR-02 reproduced: two-guest shared project deleted + one guest added to q leaves that guest in **two** projects (q + restored pX), with no `inviteGuestProjectSingle` refusal. See gap 1 |
| 14 | LOW-02: doc PUT leaving viewer with zero projects refused with `inviteGuestProjectRequired`; guest re-added to surviving row or deleted stored row re-inserted (verbatim + projOrder) | ✓ VERIFIED | `:2491-2495` + `restoreGuest02` `:2453-2467`; `Red-LOW-02b`/`Red-LOW-02d` pass. NOTE: restored row's subtree is lost — tracked as gap 2 (CR-01) |
| 15 | LOW-02: post-revert guest scope is NEVER empty; removed stored membership restored + `inviteGuestProjectRequired` pushed | ✓ VERIFIED | `:2484-2490` recomputes post-strip scope and calls `restoreGuest02`; `Red-LOW-02f` passes |
| 16 | LOW-02: transition-scoped — unchanged viewers skipped (legacy INV-04 stays green) | ✓ VERIFIED | `:2471` skips identical before/after sets; `Red-LOW-02-control` passes; `test/invite-hierarchy.test.mjs` etc. 37/37 pass |
| 17 | LOW-02: uses `validateGuestInviteShape('viewer', [...after])` verbatim, every actor tier, never clamps downward / auto-downgrades | ✓ VERIFIED | `server.js:2472` calls shared validator; pass block runs for all roles (outside `isBottomManager`/manager branch); no role rewrite |
| 18 | LOW-02: named `Red-LOW-01/01b/02/02b/02c/02d/02e/02f` cells fail pre-fix, pass post-fix; controls pre+post; transcripts recorded | ✓ VERIFIED | All cells present with stored-doc assertions; direct run of `test/doc-put-merge-integrity.test.mjs` → 19/19 pass; transcripts recorded in `186-02-SUMMARY.md` |
| 19 | LOW-02: `invite-hierarchy`, `visibility-team`, `perm` stay green | ✓ VERIFIED | Direct run `node --test test/invite-hierarchy.test.mjs test/visibility-team.test.mjs test/perm.test.mjs` → 37 tests, 37 pass, 0 fail |
| 20 | LOW-03: every new upload id minted by `handleUpload` is workspace-tagged `<16hex sha256(wsId)>_<uuid>` matching `UPLOAD_ID_RE` | ✓ VERIFIED | Helpers `server.js:1315-1322`; mint `:15773`; `Red-LOW-03` asserts regex + sha256 tag |
| 21 | LOW-03: doc PUT adding a foreign-workspace file record refused with `{ code:'fileNotOwned', file:<id> }` and held via `foreignFileIds`/`fileHidden`, all actor tiers, rest merges | ✓ VERIFIED | Scan `:2332-2340` outside `isBelowManager`; `fileHidden` includes `foreignFileIds` `:2762`; `Red-LOW-03` asserts refusal + absent stored record + binary survives |
| 22 | LOW-03: `serveFileBinary` answers same 404 `fileNotFound` when `!uploadOwnedBy(ctx.ws.id, id)` (no existence oracle) | ✓ VERIFIED | `server.js:16086` same `fail(404,'fileNotFound','File not found')`; `Red-LOW-03b` asserts 404 code + wsA 200 exact bytes |
| 23 | LOW-03: post-commit unlink loop never unlinks foreign-bound binary; own/legacy still unlink | ✓ VERIFIED | `server.js:13919` `!uploadOwnedBy(row.id, fileId)` continue; `Red-LOW-03c` and `Red-LOW-03-unlink-own` pass |
| 24 | LOW-03: legacy/unprefixed ids accepted everywhere (`uploadOwnedBy` true when id does not match regex) | ✓ VERIFIED | `server.js:1320` `if (!m) return true`; `Red-LOW-03-legacy` passes; upload/privacy suites green in full-suite context |
| 25 | LOW-03 RESIDUAL explicitly acknowledged verbatim in 186-03-SUMMARY.md, does not claim pre-fix uploads protected | ✓ VERIFIED | `186-03-SUMMARY.md:119-121` states bare-UUID pre-fix uploads remain cross-workspace readable/unlinkable until re-uploaded |
| 26 | LOW-03: `Red-LOW-03`, `Red-LOW-03b`, `Red-LOW-03c` fail pre-fix pass post-fix; controls pass; transcripts recorded | ✓ VERIFIED | Cells present; direct run 19/19 pass; transcripts recorded in `186-03-SUMMARY.md` |
| 27 | LOW-03: `err.fileNotOwned` in all five locale catalogues, EN/FR lockstep, parity tests green | ✓ VERIFIED | grep found `err.fileNotOwned` at line 1864 in en/fr/es/de/nl; `test/i18n-core-features.test.mjs` + `test/error-codes.test.mjs` 50/50 pass |
| 28 | LOW-03: zero DDL — no `uploads` table, no schema/backup/restore change | ✓ VERIFIED | Phase diff adds no SCHEMA/CREATE TABLE/DDL; `db-adapter`/`backup-export` green in full-suite context |
| 29 | 186-04: EN/FR `members-roles.md` documents guest one-project scope on every write path incl. document sync + `allowInviteGuests` admin/owner-only OFF by default | ✓ VERIFIED | Read both files: lockstep Guest/Invité row + paragraph after roles table |
| 30 | 186-04: EN/FR `notifications-inbox.md` documents server-derived sender attribution (email + push) and read-only update of existing notifications | ✓ VERIFIED | Read both files: lockstep paragraph in Email notifications / Notifications par e-mail |
| 31 | 186-04: front-matter/section structure preserved; wiki-structure/wiki-i18n green | ✓ VERIFIED | Diff confined to prose/table wording; no headings/front-matter changed; wiki trio 34/34 pass |
| 32 | 186-04: `docs/DEPLOY.md` untouched; no MCP tool count/page changes | ✓ VERIFIED | `git diff --name-only` under `docs/` shows only the four wiki files; `wiki-validation-134` DEPLOY 0–22 + MCP count tests pass |
| 33 | 186-04: wiki suites pass (`ℹ fail 0`) | ✓ VERIFIED | Direct run `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` → 34 tests, 34 pass, 0 fail |
| 34 | 186-04: phase gate full `npm test` fail 0 and `npm run format:check` exit 0 recorded in SUMMARY | ✓ VERIFIED | SUMMARY records both; direct run `npm run format:check` exit 0; orchestrator-supplied full-suite result exit 0 (3756 tests, fail 0, 34 skipped) |

**Score:** 33/34 truths verified (1 failed)

### Deferred Items

None — later phases 187–190 (auth surfaces, push/email hygiene, upload retention, campaign close) do not address the LOW-02 restore-path defects.

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `test/doc-put-merge-integrity.test.mjs` | New red-first suite with shared harness + MED-04/LOW-01/LOW-02/LOW-03 cells | ✓ VERIFIED | 19 tests, 19 pass, 0 fail; real server + SQLite; strong value-level assertions; no skips |
| `server.js` | MED-04 notif attribution block; LOW-01 clamp; LOW-02 guest-scope pass; LOW-03 helpers/mint/merge/serve/unlink | ✓ VERIFIED (wiring) / ⚠ defective in LOW-02 restore path | All blocks present, substantive, wired; CR-01/CR-02 defects in LOW-02 restore path (gaps 1–2) |
| `test/push-server.test.mjs` | Real second actor rework with `INTENTIONAL CONTRACT UPDATE` comments | ✓ VERIFIED | Comments + reworked sessions; suite green (74 tests across four suites) |
| `test/notif-i18n.test.mjs` | Real second actor rework | ✓ VERIFIED | Comment present; suite green |
| `test/digest.test.mjs` | Real second actor rework | ✓ VERIFIED | Comment present; suite green |
| `test/email-outbox.test.mjs` | Real second actor rework | ✓ VERIFIED | Comment present; suite green |
| `.planning/phases/186-doc-put-merge-integrity/186-VALIDATION.md` | Test Infrastructure filled; `status: draft` | ✓ VERIFIED | Filled; draft preserved (per-task map for plans 02–04 still shows pending cells — not part of the must-have) |
| `src/locales/{en,fr,es,de,nl}.json` | `err.fileNotOwned` entry | ✓ VERIFIED | All five present at line 1864; EN/FR lockstep |
| `docs/wiki/en/members-roles.md` | Guest scope + allowInviteGuests prose | ✓ VERIFIED | Present in lockstep with FR |
| `docs/wiki/fr/members-roles.md` | FR twin | ✓ VERIFIED | Present |
| `docs/wiki/en/notifications-inbox.md` | Server-derived attribution prose | ✓ VERIFIED | Present in lockstep with FR |
| `docs/wiki/fr/notifications-inbox.md` | FR twin | ✓ VERIFIED | Present |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| doc-PUT handler | `docFromClient` → `mergeClientDoc` | `:13790`/`:5684`/`:2189` | ✓ WIRED | Single write chokepoint; notif rewrite lives in `mergeClientDoc` |
| Notif rewrite | `newNotifs` diff → `queueNotifEmails`/`sendPushFor` | `:2798-2815` → `:13834` → `:13867`/`:13905` | ✓ WIRED | Rewrite precedes diff; fan-out consumers untouched |
| Actor identity | `memberId`/`role`/`isWorkspaceManager` | `:2207-2215` | ✓ WIRED | Used by MED-04 `by` coercion, LOW-01 clamp, LOW-02 scope pass |
| `memberships` table | `memberIds` / `viewerIds02` | `db.all` at `:2799` / `:2423` | ✓ WIRED | Authoritative member-id source |
| LOW-02 pass | `validateGuestInviteShape('viewer', ...)` → `refusals` → 200 `refused[]` | `:2472` → `:2443-2447` → `:13927-13931` | ✓ WIRED | Shared predicate; refusals reach response |
| `restoreGuest02` | `nextData.projects` / `storedData.projects` / `projOrder` | `:2453-2467` | ⚠ PARTIAL | Wired for project row + projOrder; drops project subtree (gap 2) and re-enrolls shared guests (gap 1) |
| `hiddenProjects` / `mergeList` | full scope sets in LOW-02 | `:2342`, `:2440-2441` | ✓ WIRED | Stored hidden project rows re-inserted by `mergeList`, so full sets available |
| Admin PATCH route | `requireWorkspace(..., 'admin')` | `:14652` | ✓ WIRED | PATCH toggle stays admin-gated |
| LOW-03 helpers | `handleUpload` mint | `:1315-1322` → `:15773` | ✓ WIRED | Tagged id minted |
| LOW-03 merge gate | `foreignFileIds` → `fileHidden` → `mergeList` | `:2332-2340` → `:2762-2763` | ✓ WIRED | Foreign record refused + held |
| LOW-03 serve | `!uploadOwnedBy(ctx.ws.id, id)` → same 404 | `:16086` | ✓ WIRED | No existence oracle |
| LOW-03 unlink | `!uploadOwnedBy(row.id, fileId)` guard | `:13919` | ✓ WIRED | Foreign binary preserved |
| Wiki pages | wiki test suites | `test/wiki-*.test.mjs` | ✓ WIRED | 34/34 pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `server.js` MED-04 notif merge | `nextData.notifs` | incoming doc + `storedNotifById` / `memberIds` (DB memberships) | Yes — stored SQLite doc + fan-out `newNotifs` | ✓ FLOWING |
| `server.js` LOW-01 clamp | `p.allowInviteGuests` | stored project row / incoming project row | Yes — stored project row asserted via `storedDoc` | ✓ FLOWING |
| `server.js` LOW-02 scope pass | `scopeOf02` maps | `storedData.projects` / `nextData.projects` | Yes — stored project `members` arrays; defect in restore path | ⚠ HOLLOW-PARTIAL (defect, not static/mock data) |
| `server.js` LOW-03 upload id / gate | `id`, `foreignFileIds` | `handleUpload` mint + `uploadOwnedBy` | Yes — real file bytes on disk, real stored doc | ✓ FLOWING |
| Wiki docs | static prose | n/a | N/A — docs | ✓ FLOWING (static) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Phase cells (MED-04, LOW-01, LOW-02, LOW-03) | `node --test test/doc-put-merge-integrity.test.mjs` | tests 19, pass 19, fail 0 | ✓ PASS |
| Reworked notification suites | `node --test test/push-server.test.mjs test/notif-i18n.test.mjs test/digest.test.mjs test/email-outbox.test.mjs` | tests 74, pass 74, fail 0 | ✓ PASS |
| Regression sweep (invite-hierarchy/visibility-team/perm) | `node --test test/invite-hierarchy.test.mjs test/visibility-team.test.mjs test/perm.test.mjs` | tests 37, pass 37, fail 0 | ✓ PASS |
| Wiki suites | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | tests 34, pass 34, fail 0 | ✓ PASS |
| Locale/code suites | `node --test test/i18n-core-features.test.mjs test/error-codes.test.mjs` | tests 50, pass 50, fail 0 | ✓ PASS |
| Format gate | `npm run format:check` | "All matched files use Prettier code style!" exit 0 | ✓ PASS |
| CR-02 reproduction | `node /tmp/opencode/repro-cr02.mjs` | delete shared pX + add G2 to q → refused only `inviteGuestProjectRequired pX`; **G2 projects after PUT: `["q","pX"]`** | ✗ FAIL (gap 1) |
| CR-01 reproduction | `node /tmp/opencode/repro-cr01.mjs` | delete guest-only pX → refused `inviteGuestProjectRequired pX`; pX row restored, **tasks/comments/files/activity all `[]`** | ✗ FAIL (gap 2) |
| Full suite | `npm test` (orchestrator-supplied context) | 3756 tests, 3756 pass incl. 3722, fail 0, 34 skipped, exit 0 | ✓ PASS (not re-run) |
| Production build | `vite build` (orchestrator-supplied context) | passes | ✓ PASS (not re-run) |

### Probe Execution

None — no `scripts/*/tests/probe-*.sh` probes declared or present; phase is not a migration/CLI-tooling phase.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `test/doc-put-merge-integrity.test.mjs` | MED-04, LOW-01, LOW-02, LOW-03 | 19 | 0 | No | Behavioral (stored doc, HTTP status/refused, filesystem bytes) | OK — covers all named cells; **missing two-guest CR-02 and subtree-loss CR-01 cases** |
| `test/push-server.test.mjs` | MED-04 | 23 | 0 | No | Behavioral | OK |
| `test/notif-i18n.test.mjs` | MED-04 | 4 | 0 | No | Value/Behavioral | OK |
| `test/digest.test.mjs` | MED-04 | 2 | 0 | No | Behavioral | OK |
| `test/email-outbox.test.mjs` | MED-04 | 15 | 0 | No | Behavioral | OK |

**Disabled tests on requirements:** 0 → none
**Circular patterns detected:** 0 → none
**Insufficient assertions:** 0 → none (gaps are missing scenarios, not weak assertions)

### Decision Coverage

Skipped — no `186-*-CONTEXT.md` decisions block present.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| MED-04 | 186-01, 186-04 | A client doc-PUT cannot forge notification attribution (sender/origin server-derived) | ✓ SATISFIED | `server.js:2798-2815`; `Red-MED-04`/`Red-MED-04b`/control pass; docs updated; fan-out untouched |
| LOW-01 | 186-02, 186-04 | A doc-PUT cannot flip `allowInviteGuests` to bypass the lead gate | ✓ SATISFIED | `server.js:2387-2392`; `Red-LOW-01`/`01b`/control pass; PATCH admin gate intact; docs updated |
| LOW-02 | 186-02, 186-04 | A guest cannot widen its scope through a doc-PUT merge | ✗ BLOCKED (partial) | Core single-guest transitions pass (`Red-LOW-02/02b/02c/02d/02e/02f`), but CR-02 reproduction leaves a guest in two projects after a doc-PUT merge, and CR-01 destroys the restored project's subtree. Docs updated |
| LOW-03 | 186-03 | `data.files` merge rejects foreign file ids (uploads stay owned by uploader's workspace) | ✓ SATISFIED | Tagged mint + merge gate + serve 404 + unlink guard; all cells pass; residual (A2 pre-fix bare ids) acknowledged verbatim in SUMMARY |
| SEC-07 (umbrella) | 186-01..04 | MED-04 + LOW-01..03 | ✗ PARTIAL — blocked by LOW-02 restore-path defects | All 4 IDs claimed by plans; no orphaned requirements |

**Requirement-ID accounting:** MED-04 (186-01, 186-04), LOW-01 (186-02, 186-04), LOW-02 (186-02, 186-04), LOW-03 (186-03) — every ID accounted for. REQUIREMENTS.md still shows all four unchecked and traceability "Not started" (orchestrator-owned bookkeeping, not a plan must-have; noted as info).

### Anti-Patterns Found

No `TBD`/`FIXME`/`XXX` debt markers in any phase-modified file. No stub implementations, no disabled/skipped tests on requirements, no circular tests, no hardcoded-empty data stubs.

Confirmed code-review findings mapped to must-have verdicts:

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `server.js` | 2440-2472 | Precomputed `nextScopes02` + full-stored-row restore re-enrolls shared guests; post-restore scope never re-validated | 🛑 BLOCKER | LOW-02 invariant violated — reproducible CR-02 (gap 1) |
| `server.js` | 2453-2467, 2758-2783 | `restoreGuest02` restores project row only; subtree rows dropped by later `mergeList` | 🛑 BLOCKER | Refused project deletion silently destroys tasks/comments/files/activity — reproducible CR-01 (gap 2) |
| `server.js` | 2808 | Blanket `{ ...prev, read }` pin discards client's in-place unread `snippet`/`at` refresh | ⚠️ WARNING | Post-61 UAT refresh regression; must-have explicitly specifies pin-everything-except-read, so not a must-have failure (REVIEW WR-01) |
| `server.js` | 2808 | `read` toggle accepted from any doc writer, not only recipient | ⚠️ WARNING | Cross-member read marking; must-have only requires read toggle is the sole mutable field (REVIEW WR-02) |
| `server.js` | 2810 | Operator synthetic membership (`member_id: null`) stores `by: null`; fan-out renders `'Un membre'` | ⚠️ WARNING | Inconsistent with MCP identity guard; edge actor tier (REVIEW WR-03) |
| `server.js` | 1317-1322 | Legacy unprefixed upload ids remain cross-workspace readable/unlinkable | ⚠️ WARNING | Explicitly acknowledged A2 residual in must-haves/SUMMARY (REVIEW WR-04) |
| `docs/wiki/en+fr/members-roles.md` | 41-43 | Wiki says "always … exactly one project" while implementation is transition-scoped and CR-01 loses subtree | ⚠️ WARNING | Doc overstatement relative to shipped code (REVIEW WR-05) |
| `server.js` | 2338, 2447, en.json:1864 | New refusal codes (`fileNotOwned`, guest-scope) have no client consumer; `err.fileNotOwned` unreferenced; refusal log drops `r.file` | ⚠️ WARNING | Client keeps rejected local change without toast; locale key dead (REVIEW WR-06) |

### Human Verification Required

N/A — Infrastructure/backend phase with no user-facing interactive flow; all behavior-dependent truths are exercised by passing named tests (19/19 phase cells), and the gaps are deterministic reproductions rather than human-judgment items. No `behavior_unverified_items`.

### Gaps Summary

The phase delivers MED-04, LOW-01 and LOW-03 correctly and completely: notification attribution is server-derived and existing rows pinned before fan-out; the `allowInviteGuests` toggle is admin/owner-only on both doc-PUT and PATCH; upload ids are workspace-tagged and enforced at merge, serve and unlink with legacy allowance documented. Docs and locales are in lockstep and the targeted suites all pass.

**LOW-02 is not fully achieved.** Two concrete defects in the new restore path (independently reproduced, matching code review CR-01/CR-02) remain:

1. **Guest scope bypass with two guests sharing a project (must-have truth FAILED).** A doc-PUT deleting shared project `pX` and adding guest G2 to project `q` leaves G2 scoped to **both** `q` and the restored `pX` (200 response carries only `inviteGuestProjectRequired pX`; no `inviteGuestProjectSingle` for G2). Root cause: `nextScopes02` is precomputed before the viewer loop and `restoreGuest02` re-inserts the entire stored `pX` row including all its members; restored guests are never re-validated. Both guests must end with exactly one project.

2. **Collateral data loss when refusing a guest-only project deletion.** A doc-PUT deleting guest-only project `pX` returns the `inviteGuestProjectRequired` refusal and restores the project row, but all of `pX`'s tasks, comments, files and activity are silently dropped afterward (root cause: `restoreGuest02` re-inserts only the container row; the later `mergeList` calls drop the unreserved subtree). The refusal therefore claims the project was kept while destroying its contents.

Both stem from the same `restoreGuest02` / scope-validation block and should be closed together, with regression cells for the two-guest shared-project case and a subtree-preserving deletion refusal.

---

_Verified: 2026-12-15T16:31:05Z_
_Verifier: the agent (gsd-verifier)_
