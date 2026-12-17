---
phase: 186-doc-put-merge-integrity
verified: 2026-12-15T17:19:29Z
status: passed
score: 40/40 truths verified
covered_files:
  - .planning/phases/186-doc-put-merge-integrity/186-01-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-01-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-02-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-02-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-03-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-03-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-04-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-04-SUMMARY.md
  - .planning/phases/186-doc-put-merge-integrity/186-05-PLAN.md
  - .planning/phases/186-doc-put-merge-integrity/186-05-SUMMARY.md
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
covered_digest: "v2:sha256:c5b3dc9232a6899206eb1a0764c26dd115ec91cf6cf8a83534f0ae2bbe579944"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 33/34
  gaps_closed:
    - "LOW-02: a doc PUT that widens any viewer's project scope to more than one project (adding the guest to a second project, or a new project row listing the guest) is refused via the 200 refused[] channel with { code: 'inviteGuestProjectSingle', project: <offending project id> }, the offending guest membership is surgically reverted, and the rest of the PUT still merges (CR-02, two guests sharing a deleted project)"
    - "LOW-02: refusing a doc-PUT that deletes a guest-only project restores the project without destroying its tasks/comments/files/activity (the refusal keeps the guest's project intact) (CR-01, subtree loss on refused deletion)"
  gaps_remaining: []
  regressions: []
---

# Phase 186: Doc-PUT + Merge Integrity Verification Report

**Phase Goal:** Client doc-PUTs and `mergeClientDoc` cannot forge notification attribution (server-derived sender/origin, MED-04), cannot flip `allowInviteGuests` to bypass the lead gate (LOW-01), cannot widen a guest's scope through a doc-PUT merge (LOW-02), and `data.files` merges reject foreign file ids so uploads stay owned by their uploader's workspace (LOW-03).
**Verified:** 2026-12-15T17:19:29Z
**Status:** passed
**Re-verification:** Yes — after gap closure (plan 186-05, commits `a2c6656e` + `48d741fc`)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | MED-04: NEW notif row via doc PUT has `by` forced to authenticated actor's `member_id` | ✓ VERIFIED | `server.js:2875` `return { ...n, by: memberId }`; `Red-MED-04` passes (targeted run 20/20) |
| 2 | MED-04: NEW notif row whose `to` is not a known member id is dropped | ✓ VERIFIED | `server.js:2874` `if (!memberIds.has(n.to)) return null`; `Red-MED-04` asserts ghost recipient absent |
| 3 | MED-04: EXISTING stored notif row keeps every stored field and accepts ONLY the `read` boolean toggle | ✓ VERIFIED | `server.js:2873` `{ ...prev, read: typeof n.read === 'boolean' ? n.read : prev.read === true }`; `Red-MED-04b` asserts pin + toggle |
| 4 | MED-04: rewrite runs inside `mergeClientDoc` BEFORE PUT `newNotifs` diff; fan-out consumers unmodified | ✓ VERIFIED | `server.js:2868-2880` precedes `mergeList`/PUT diff; `git diff 254ee919..HEAD` shows 186-05 untouched outside LOW-02 block |
| 5 | MED-04: `type` not whitelisted; MCP `note` rows and reminder rows (`by:null`) stay valid | ✓ VERIFIED | No `type` filter in `server.js:2868-2878`; suites unchanged; previous full-suite context green |
| 6 | MED-04: `Red-MED-04`/`Red-MED-04b` fail pre-fix pass post-fix; control passes; transcripts recorded | ✓ VERIFIED | Cells present with value assertions; transcripts in `186-01-SUMMARY.md`; cells pass in targeted run |
| 7 | MED-04: four notification suites reworked with real second actor + `INTENTIONAL CONTRACT UPDATE`, green | ✓ VERIFIED | Comments present; prior direct run 74/74; unchanged since prior verification |
| 8 | 186-01: `186-VALIDATION.md` Test Infrastructure filled; `status: draft` preserved | ✓ VERIFIED | Frontmatter `status: draft` at line 6 (re-read this run) |
| 9 | LOW-01: plain-member project lead cannot flip `allowInviteGuests`; stored absent/true/false preserved | ✓ VERIFIED | `server.js:2389-2392` `if (prev) p.allowInviteGuests = prev.allowInviteGuests`; `Red-LOW-01` passes |
| 10 | LOW-01: plain-member create with `allowInviteGuests: true` cannot mint toggle-ON; key deleted | ✓ VERIFIED | `server.js:2391` `else delete p.allowInviteGuests`; `Red-LOW-01b` passes |
| 11 | LOW-01: managers keep flipping toggle via doc PUT; PATCH route admin-gated | ✓ VERIFIED | Unchanged since prior verification; `Red-LOW-01-control` passes in targeted run |
| 12 | LOW-02: guest-scope check evaluates FULL stored/post-merge project sets, never filtered by `hiddenProjects`; below-manager lead refused when guest's real project hidden | ✓ VERIFIED | `scopeOf02(storedData.projects)` / `scopeOf02(nextData.projects)` at `server.js:2448/2521`; no `hiddenProjects` in `scopeOf02`; `Red-LOW-02e` passes |
| 13 | LOW-02: doc PUT widening ANY viewer's scope to >1 refused with `inviteGuestProjectSingle`, membership surgically reverted, rest merges (incl. two guests sharing a deleted project — CR-02) | ✓ VERIFIED | **Gap closed by 186-05.** No precomputed `nextScopes02` (`grep` → none); fixed-point loop `server.js:2517-2562` recomputes `after = scopeOf02(nextData.projects)` per visit; strip branch clones row+members and index-replaces (`:2528-2536`). `Red-LOW-02g` green; independent repro `/tmp/opencode/repro-cr02.mjs`: refused `[{inviteGuestProjectRequired pX},{inviteGuestProjectSingle q}]`, stored `q:[owner] pX:[owner,m_g1,m_g2]`, G2 projects `["pX"]` |
| 14 | LOW-02: doc PUT leaving viewer with zero projects refused with `inviteGuestProjectRequired`; guest re-added to surviving row or deleted stored row re-inserted (verbatim + projOrder) with its full subtree (CR-01) | ✓ VERIFIED | **Gap closed by 186-05.** `restoreGuest02` (`server.js:2476-2507`) clones existing row/members or `structuredClone`s deleted row and appends stored tasks/comments/files/activity via `appendMissingSubtree02` (`:2466-2475`, id-deduped) before seam; `Red-LOW-02b`/`02d` green; independent repro `/tmp/opencode/repro-cr01.mjs`: pX + tX/cX/f_legacy_x/aX all restored |
| 15 | LOW-02: post-revert guest scope is NEVER empty; removed stored membership restored + `inviteGuestProjectRequired` pushed | ✓ VERIFIED | Fixed-point guard preserved at `server.js:2541-2550`; `Red-LOW-02f` passes |
| 16 | LOW-02: transition-scoped — unchanged viewers skipped (legacy INV-04 stays green) | ✓ VERIFIED | `server.js:2522` identical-set skip preserved; `Red-LOW-02-control` passes; `test/invite-hierarchy.test.mjs` green (regression sweep 71/71) |
| 17 | LOW-02: uses `validateGuestInviteShape('viewer', [...after])` verbatim, every actor tier, never clamps downward / auto-downgrades | ✓ VERIFIED | `server.js:2523` shared validator call preserved; pass outside manager branch; no role rewrite |
| 18 | LOW-02: named `Red-LOW-01/01b/02/02b/02c/02d/02e/02f` cells fail pre-fix, pass post-fix; controls pre+post; transcripts recorded | ✓ VERIFIED | All cells present; targeted run 20/20; transcripts in `186-02-SUMMARY.md` |
| 19 | LOW-02: `invite-hierarchy`, `visibility-team`, `perm` stay green | ✓ VERIFIED | Direct run this round (with wiki trio): 71 tests, 71 pass, 0 fail, 0 skipped |
| 20 | LOW-03: every new upload id minted by `handleUpload` is `<16hex sha256(wsId)>_<uuid>` matching `UPLOAD_ID_RE` | ✓ VERIFIED | `server.js:1315-1322` helpers unchanged; `Red-LOW-03` passes |
| 21 | LOW-03: doc PUT adding foreign-workspace file record refused `{code:'fileNotOwned', file:<id>}` and held via `foreignFileIds`/`fileHidden`, all actor tiers, rest merges | ✓ VERIFIED | `server.js:2332-2340` unfiltered scan + refusal; `fileHidden` includes `foreignFileIds` at `:2827`; `Red-LOW-03` passes |
| 22 | LOW-03: `serveFileBinary` answers same 404 `fileNotFound` when `!uploadOwnedBy(ctx.ws.id, id)` | ✓ VERIFIED | `server.js:16151` same `fail(res, 404, 'fileNotFound', 'File not found')`; `Red-LOW-03b` passes |
| 23 | LOW-03: post-commit unlink loop never unlinks foreign-bound binary; own/legacy still unlink | ✓ VERIFIED | `server.js:13984` `|| !uploadOwnedBy(row.id, fileId)` guard; `Red-LOW-03c`/`Red-LOW-03-unlink-own` pass |
| 24 | LOW-03: legacy/unprefixed ids accepted everywhere (`uploadOwnedBy` true when id does not match regex) | ✓ VERIFIED | `server.js:1321` `if (!m) return true`; `Red-LOW-03-legacy` passes |
| 25 | LOW-03 RESIDUAL explicitly acknowledged verbatim in 186-03-SUMMARY.md | ✓ VERIFIED | `186-03-SUMMARY.md` residual statement unchanged since prior verification |
| 26 | LOW-03: `Red-LOW-03`, `03b`, `03c` fail pre-fix pass post-fix; controls pass; transcripts recorded | ✓ VERIFIED | Cells present; targeted run 20/20; transcripts in `186-03-SUMMARY.md` |
| 27 | LOW-03: `err.fileNotOwned` in all five locale catalogues, EN/FR lockstep, parity tests green | ✓ VERIFIED | `grep -l 'err.fileNotOwned' src/locales/*.json` → de/en/es/fr/nl |
| 28 | LOW-03: zero DDL — no `uploads` table, no schema/backup/restore change | ✓ VERIFIED | 186-05 diff touches only `server.js` LOW-02 block + test; previous full-suite context green |
| 29 | 186-04: EN/FR `members-roles.md` documents guest one-project scope incl. document sync + `allowInviteGuests` admin/owner-only OFF by default | ✓ VERIFIED | `allowInviteGuests` present in both EN/FR files (grep count 1 each); files unchanged since prior verification |
| 30 | 186-04: EN/FR `notifications-inbox.md` documents server-derived sender attribution and read-only update of existing notifications | ✓ VERIFIED | EN `:50-54` / FR `:53-58` attribution prose confirmed by grep |
| 31 | 186-04: front-matter/section structure preserved; wiki-structure/wiki-i18n green | ✓ VERIFIED | Unchanged since prior verification; wiki trio green in this round's regression sweep |
| 32 | 186-04: `docs/DEPLOY.md` untouched; no MCP tool count/page changes | ✓ VERIFIED | Files touched since prior verification: only planning docs, `server.js`, test file |
| 33 | 186-04: wiki suites pass (`ℹ fail 0`) | ✓ VERIFIED | `node --test test/wiki-*.test.mjs` included in 71/71 pass sweep this round |
| 34 | 186-04: phase gate full `npm test` fail 0 and `npm run format:check` exit 0 recorded | ✓ VERIFIED | `/tmp/opencode/p186-05-full-suite.log`: tests 3757, pass 3723, fail 0, skipped 34; `npm run format:check` exit 0 this round |
| 35 | 186-05: two guests sharing `pX`, PUT deleting `pX` + adding G2 to `q` returns `inviteGuestProjectRequired pX` AND `inviteGuestProjectSingle q`; both guests end scoped to exactly one project regardless of viewer order | ✓ VERIFIED | `Red-LOW-02g` asserts refusal set, pX keeps both members, q excludes G2, each guest in 1 project (20/20 pass); `repro-cr02.mjs` yields same result; code fixed-point loop is order-independent (reviewed: both orders converge to pX only) |
| 36 | 186-05: viewer pass re-validates from live `nextData.projects` (fixed point); no precomputed `nextScopes02`; restored rows/members cloned (`structuredClone`/new arrays), `storedData`/`storedDoc` never mutated | ✓ VERIFIED | `grep nextScopes02 server.js` → none; `server.js:2517` bounded loop, `:2521` live `scopeOf02(nextData.projects)`; `:2471/:2487` `structuredClone`; `:2480/:2531` fresh row+members index-replace |
| 37 | 186-05: refusing deletion of guest-only project restores full subtree (tasks `project===pid`, their comments, files `project===pid`, activity `project===pid`) for plain-member and owner PUTs; stored doc keeps project, task+time entry, comment, file, activity | ✓ VERIFIED | `server.js:2485-2505` restores all four collections; extended `Red-LOW-02d` asserts both PUTs; `repro-cr01.mjs` shows projects/tasks/comments/files/activity all `["pX"/"tX"/"cX"/"f_legacy_x"/"aX"]` post-delete |
| 38 | 186-05: subtree restored before 143 time seam → member refusal emits no `timeEntryProjectArchived`, owner refusal emits no `removedTimeOn` audit activity | ✓ VERIFIED | LOW-02 block `:2408-2563` precedes seam `:2604+` and deletion scan `:2792-2805`; extended `Red-LOW-02d` asserts no `timeEntryProjectArchived` (member) and no `removedTimeOn` (owner) and passes; pre-fix red log shows owner/subtree failure path. (Note: member assertion is vacuous for a Can-view actor per REVIEW WR-07 — ordering mechanism pinned via owner PUT and aR activity drop) |
| 39 | 186-05: `Red-LOW-02g` + extended `Red-LOW-02d` fail pre-fix, pass post-fix; controls (`02-control`, `02e`, `02f`) remain green; transcripts recorded | ✓ VERIFIED | `/tmp/opencode/p186-05-t1-red.log`: `not ok 13 Red-LOW-02d` (aR activity dropped) and `not ok 17 Red-LOW-02g` (missing `inviteGuestProjectSingle q`), all other LOW-02 cells ok; `/tmp/opencode/p186-05-t2-tap.log`: `ok 10..17` incl. both; red commit `a2c6656e` touches only test file; transcripts in `186-05-SUMMARY.md` |
| 40 | 186-05: no regression — targeted suites `fail 0`; full `npm test` `fail 0`; `npm run format:check` exit 0 | ✓ VERIFIED | This round: `node --test test/doc-put-merge-integrity.test.mjs` → 20/20, fail 0; combined invite-hierarchy/perm/visibility/wiki sweep → 71/71, fail 0; `format:check` exit 0; full-suite log tests 3757 / pass 3723 / fail 0 / skipped 34 |

**Score:** 40/40 truths verified

### Deferred Items

None — later phases 187–190 (auth surfaces, push/email hygiene, upload retention, campaign close) do not address the LOW-02 restore-path concerns (now closed).

### Advisory (New Scope, Unevidenced)

None — no new blockers or unevidenced new-scope findings. Pre-existing review warnings (WR-01..WR-07, IN-01) remain dispositioned `open` in `186-REVIEW-DISPOSITION.md` as advisory hardening outside the must-have contract (see Anti-Patterns Found).

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `test/doc-put-merge-integrity.test.mjs` | Red-first suite with shared harness + MED-04/LOW-01/LOW-02/LOW-03 cells, `Red-LOW-02g` and extended `Red-LOW-02d` | ✓ VERIFIED | 20 tests, 20 pass, 0 fail; real server + SQLite; value-level assertions; no skips; now includes CR-02 two-guest and CR-01 subtree fixtures |
| `server.js` | MED-04 notif attribution; LOW-01 clamp; LOW-02 fixed-point guest-scope pass + full-subtree cloned restore; LOW-03 helpers/mint/merge/serve/unlink | ✓ VERIFIED | All blocks present, substantive, wired; LOW-02 defects from prior run closed (`:2408-2563`) |
| `test/push-server.test.mjs` | Real second actor rework with `INTENTIONAL CONTRACT UPDATE` | ✓ VERIFIED | Unchanged; suite green in prior full-suite run |
| `test/notif-i18n.test.mjs` | Real second actor rework | ✓ VERIFIED | Unchanged |
| `test/digest.test.mjs` | Real second actor rework | ✓ VERIFIED | Unchanged |
| `test/email-outbox.test.mjs` | Real second actor rework | ✓ VERIFIED | Unchanged |
| `.planning/phases/186-doc-put-merge-integrity/186-VALIDATION.md` | Test Infrastructure filled; `status: draft` | ✓ VERIFIED | Filled; `status: draft` preserved (line 6) |
| `src/locales/{en,fr,es,de,nl}.json` | `err.fileNotOwned` entry | ✓ VERIFIED | Present in all five; EN/FR lockstep |
| `docs/wiki/en/members-roles.md` | Guest scope + allowInviteGuests prose | ✓ VERIFIED | Present, lockstep with FR |
| `docs/wiki/fr/members-roles.md` | FR twin | ✓ VERIFIED | Present |
| `docs/wiki/en/notifications-inbox.md` | Server-derived attribution prose | ✓ VERIFIED | Confirmed at `:50-54` |
| `docs/wiki/fr/notifications-inbox.md` | FR twin | ✓ VERIFIED | Confirmed at `:53-58` |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| doc-PUT handler | `docFromClient` → `mergeClientDoc` | single write chokepoint | ✓ WIRED | All rewrites live in `mergeClientDoc` |
| Notif rewrite | `newNotifs` diff → `queueNotifEmails`/`sendPushFor` | `:2868-2880` → PUT diff → fan-out | ✓ WIRED | Rewrite precedes diff; fan-out consumers untouched |
| Actor identity | `memberId`/`role`/`isWorkspaceManager` | `mergeClientDoc` locals | ✓ WIRED | Used by MED-04 `by` coercion, LOW-01 clamp, LOW-02 scope pass |
| `memberships` table | `memberIds` / `viewerIds02` | `db.all` in `mergeClientDoc` | ✓ WIRED | Authoritative member-id source |
| LOW-02 pass | `validateGuestInviteShape('viewer', ...)` → `refusals` → 200 `refused[]` | `:2523` → `:2450-2455` → response | ✓ WIRED | Shared predicate; refusals reach response; deduped per `code:project` |
| `restoreGuest02` / `appendMissingSubtree02` | `nextData.projects` + tasks/comments/files/activity + `projOrder` | `server.js:2476-2507` | ✓ WIRED | Fixed-point loop re-reads live `nextData.projects`; cloned full subtree restored before time seam and dependant `mergeList` calls |
| `hiddenProjects` / `mergeList` | full scope sets in LOW-02 | `scopeOf02(storedData.projects)` / `scopeOf02(nextData.projects)` | ✓ WIRED | Hidden stored rows re-inserted by `mergeList`, so full sets available |
| Admin PATCH route | `requireWorkspace(..., 'admin')` | unchanged | ✓ WIRED | PATCH toggle stays admin-gated |
| LOW-03 helpers | `handleUpload` mint | `:1315-1322` → mint site | ✓ WIRED | Tagged id minted |
| LOW-03 merge gate | `foreignFileIds` → `fileHidden` → `mergeList` | `:2332-2340` → `:2827` | ✓ WIRED | Foreign record refused + held |
| LOW-03 serve | `!uploadOwnedBy(ctx.ws.id, id)` → same 404 | `:16151` | ✓ WIRED | No existence oracle |
| LOW-03 unlink | `!uploadOwnedBy(row.id, fileId)` guard | `:13984` | ✓ WIRED | Foreign binary preserved |
| Wiki pages | wiki test suites | `test/wiki-*.test.mjs` | ✓ WIRED | Green in regression sweep |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `server.js` MED-04 notif merge | `nextData.notifs` | incoming doc + `storedNotifById` / `memberIds` (DB) | Yes — stored SQLite doc + fan-out | ✓ FLOWING |
| `server.js` LOW-01 clamp | `p.allowInviteGuests` | stored project row / incoming row | Yes — asserted stored doc | ✓ FLOWING |
| `server.js` LOW-02 scope pass + restore | `scopeOf02` maps, `nextData.{projects,tasks,comments,files,activity}` | `storedData` / live `nextData.projects` (SQLite stored doc) | Yes — stored project + full subtree verified by stored-doc assertions and independent repros | ✓ FLOWING |
| `server.js` LOW-03 upload id / gate | `id`, `foreignFileIds` | `handleUpload` mint + `uploadOwnedBy` | Yes — real file bytes on disk, real stored doc | ✓ FLOWING |
| Wiki docs | static prose | n/a | N/A — docs | ✓ FLOWING (static) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Phase cells (MED-04, LOW-01, LOW-02, LOW-03 incl. `Red-LOW-02g`/extended `02d`) | `node --test test/doc-put-merge-integrity.test.mjs` | tests 20, pass 20, fail 0, skipped 0, exit 0 | ✓ PASS |
| Regression sweep (invite-hierarchy/perm/visibility-team/wiki trio) | `node --test test/invite-hierarchy.test.mjs test/perm.test.mjs test/visibility-team.test.mjs test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | tests 71, pass 71, fail 0, exit 0 | ✓ PASS |
| CR-02 reproduction (two guests, delete shared pX + add G2 to q) | `node /tmp/opencode/repro-cr02.mjs` | refused `[{inviteGuestProjectRequired,pX},{inviteGuestProjectSingle,q}]`; after: `q:[owner] pX:[owner,m_g1,m_g2]`; G2 projects `["pX"]` | ✓ PASS (gap closed) |
| CR-01 reproduction (delete guest-only pX with subtree) | `node /tmp/opencode/repro-cr01.mjs` | refused `[{inviteGuestProjectRequired,pX}]`; after: `projects:[pX] tasks:[tX] comments:[cX] files:[f_legacy_x] activity:[aX]` | ✓ PASS (gap closed) |
| Red transcript (pre-fix) | `/tmp/opencode/p186-05-t1-red.log` | `not ok 13 Red-LOW-02d` (aR activity row), `not ok 17 Red-LOW-02g` (missing `inviteGuestProjectSingle q`); other LOW-02 cells ok | ✓ PASS (red-first evidence) |
| Green TAP transcript | `/tmp/opencode/p186-05-t2-tap.log` | `ok 10..17` incl. `Red-LOW-02d` and `Red-LOW-02g` | ✓ PASS |
| Format gate | `npm run format:check` | "All matched files use Prettier code style!" exit 0 | ✓ PASS |
| Full suite | `/tmp/opencode/p186-05-full-suite.log` (from 186-05 gate; not re-run this round) | tests 3757, pass 3723, fail 0, skipped 34, exit 0 | ✓ PASS (recorded) |
| Debt-marker scan | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER" server.js test/doc-put-merge-integrity.test.mjs` | no matches | ✓ PASS |

### Probe Execution

None — no `scripts/*/tests/probe-*.sh` probes declared or present; phase is not a migration/CLI-tooling phase.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `test/doc-put-merge-integrity.test.mjs` | MED-04, LOW-01, LOW-02, LOW-03 | 20 | 0 | No | Behavioral (stored doc, HTTP status/refused, filesystem bytes) | OK — covers all named cells incl. `Red-LOW-02g` and extended `Red-LOW-02d`; WR-07 (member PUT Can-view vacuous) and IN-01 (single viewer order) remain advisory hardening |
| `test/push-server.test.mjs` | MED-04 | 23 | 0 | No | Behavioral | OK |
| `test/notif-i18n.test.mjs` | MED-04 | 4 | 0 | No | Value/Behavioral | OK |
| `test/digest.test.mjs` | MED-04 | 2 | 0 | No | Behavioral | OK |
| `test/email-outbox.test.mjs` | MED-04 | 15 | 0 | No | Behavioral | OK |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions on must-have contract:** 0 (WR-07 concerns sub-assertion strength for one actor tier; both must-have truths are pinned red-first via the aR drop and the owner PUT)

### Decision Coverage

Skipped — no `186-*-CONTEXT.md` decisions block present.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| MED-04 | 186-01, 186-04 | A client doc-PUT cannot forge notification attribution (sender/origin server-derived) | ✓ SATISFIED | `server.js:2863-2878`; `Red-MED-04`/`Red-MED-04b`/control pass; docs updated; fan-out untouched |
| LOW-01 | 186-02, 186-04 | A doc-PUT cannot flip `allowInviteGuests` to bypass the lead gate | ✓ SATISFIED | `server.js:2387-2392`; `Red-LOW-01`/`01b`/control pass; PATCH admin gate intact; docs updated |
| LOW-02 | 186-02, 186-04, 186-05 | A guest cannot widen its scope through a doc-PUT merge | ✓ SATISFIED | Fixed-point scope re-validation (`server.js:2408-2563`) closes CR-02; cloned full-subtree restore closes CR-01; `Red-LOW-02*` incl. `02g` + extended `02d` pass; independent repros pass |
| LOW-03 | 186-03 | `data.files` merge rejects foreign file ids (uploads stay owned by uploader's workspace) | ✓ SATISFIED | Tagged mint + merge gate + serve 404 + unlink guard; all cells pass; residual acknowledged in `186-03-SUMMARY.md` |
| SEC-07 (umbrella) | 186-01..05 | MED-04 + LOW-01..03 | ✓ SATISFIED | All four IDs claimed and verified; no orphaned requirements |

**Requirement-ID accounting:** MED-04 (186-01, 186-04), LOW-01 (186-02, 186-04), LOW-02 (186-02, 186-04, 186-05), LOW-03 (186-03) — every ID accounted for. REQUIREMENTS.md still shows checkboxes unticked and traceability "Not started" (orchestrator-owned bookkeeping, not a plan must-have; noted as info).

### Anti-Patterns Found

No `TBD`/`FIXME`/`XXX` debt markers in any phase-modified file. No stub implementations, no disabled/skipped tests on requirements, no circular tests, no hardcoded-empty data stubs. The two prior BLOCKER runtime defects (CR-01, CR-02) are fixed and verified.

Pre-existing code-review findings remain dispositioned `open` in `186-REVIEW-DISPOSITION.md` and are NOT must-have failures (advisory backlog):

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `server.js` | 2873 | Blanket `{ ...prev, read }` pin discards client's in-place unread `snippet`/`at` refresh | ⚠️ WARNING | Post-61 UAT refresh regression; must-have explicitly specifies pin-everything-except-read (REVIEW WR-01) |
| `server.js` | 2873 | `read` toggle accepted from any doc writer, not only recipient | ⚠️ WARNING | Cross-member read marking; must-have only requires read toggle is sole mutable field (REVIEW WR-02) |
| `server.js` | 2875 | Operator synthetic membership (`member_id: null`) stores `by: null`; fan-out renders `'Un membre'` | ⚠️ WARNING | Edge actor tier inconsistency with MCP identity guard (REVIEW WR-03) |
| `server.js` | 1321 | Legacy unprefixed upload ids remain cross-workspace readable/unlinkable | ⚠️ WARNING | Explicitly acknowledged A2 residual in must-haves/SUMMARY (REVIEW WR-04) |
| `docs/wiki/en+fr/members-roles.md` | 41-43 | Wiki says "always … exactly one project" while implementation is transition-scoped | ⚠️ WARNING | Doc overstatement relative to shipped code (REVIEW WR-05); CR-01 side-effect language now accurate |
| `server.js` | 2338 | New refusal codes (`fileNotOwned`, guest-scope) have no client consumer; `err.fileNotOwned` unreferenced | ⚠️ WARNING | Client keeps rejected local change without toast (REVIEW WR-06) |
| `test/doc-put-merge-integrity.test.mjs` | 560-604 | Extended `Red-LOW-02d` plain-member PUT is vacuous for task/comment/file survival (bob has Can view) | ⚠️ WARNING | Test-strength hardening only; truth pinned red-first via aR drop + owner PUT (REVIEW WR-07, dispositioned open) |
| `test/doc-put-merge-integrity.test.mjs` | 749-800 | `Red-LOW-02g` pins only one viewer iteration order | ℹ️ INFO | Order-independence verified analytically + by fixed-point code; reverse-order fixture optional (REVIEW IN-01, dispositioned open) |

### Human Verification Required

N/A — infrastructure/backend phase with no user-facing interactive flow; all behavior-dependent truths are exercised by passing named tests plus independent deterministic repros. No `behavior_unverified_items`.

### Gaps Summary

**None — all phase must-haves are verified.** Both gaps from the prior verification (`2026-12-15T16:31Z`, score 33/34) are closed by plan 186-05:

1. **CR-02 (two-guest shared-project scope bypass) — closed.** The precomputed `nextScopes02` map is gone; the LOW-02 viewer pass now iterates to a bounded fixed point (`server.js:2517-2562`), recomputing each viewer's scope from the live `nextData.projects` on every visit. A guest re-enrolled by another guest's restored project row is re-validated and its newly added project stripped with `inviteGuestProjectSingle`; restored rows and `members` are cloned (no `storedData` mutation). Independent repro now returns both refusals and leaves each guest in exactly one project.
2. **CR-01 (refused deletion destroyed the project subtree) — closed.** `restoreGuest02` (`server.js:2476-2507`) now `structuredClone`s the deleted stored project row and its full stored subtree (tasks with `project===pid`, their comments, files with `project===pid`, activity with `project===pid`, id-deduped via `appendMissingSubtree02`) and appends them before the Phase 143 time seam and dependant `mergeList` calls. Independent repro now shows the project, task, comment, file and activity all survive the refused deletion, with no spurious `timeEntryProjectArchived`/`removedTimeOn` rows.

The regressions were guarded red-first: `Red-LOW-02g` and the extended `Red-LOW-02d` fail on the pre-fix tree (transcript `/tmp/opencode/p186-05-t1-red.log`) and pass post-fix (`/tmp/opencode/p186-05-t2-tap.log`, targeted suite 20/20). The time seam, MED-04 notif section, LOW-01 clamp, LOW-03 upload path, locales and wiki docs were untouched by the gap-closure commits (`git show 48d741fc --stat` = `server.js` + `test/doc-put-merge-integrity.test.mjs`). Full phase gate remains green (3757 tests, 3723 pass, 0 fail, 34 skipped) and `npm run format:check` exits 0.

Advisory review items WR-01..WR-07 and IN-01 remain dispositioned `open` in `186-REVIEW-DISPOSITION.md` as backlog hardening outside the must-have contract; none is a goal blocker.

---

_Verified: 2026-12-15T17:19:29Z_
_Verifier: the agent (gsd-verifier)_
