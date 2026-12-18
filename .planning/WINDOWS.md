---
schema_version: 1
open_count: 6
waived_count: 6
fixed_count: 14
total_count: 26
last_updated: 2026-12-18T15:40:15.188Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 07 | unmet-truth | src/actions/actions.js | 2180 | The preference-saved toast at the language switch renders in English for ~1.5s (t() resolves before the async catalogue load); phase 8 replaces the wiring | fixed | Superseded: the language-switch success toast is gone — src/actions/actions.js:3548-3563 now awaits setLocale before toasting and only toasts on a failed PATCH, so the phase 8 wiring landed. | 2026-10-23T12:23:41.426Z | 2026-12-10T15:41:04.101Z |
| 2 | 12 | unrun-verify | .planning/milestones/v1.2-phases/12-real-file-uploads-and-previews/12-UAT.md |  | Manual Firefox re-run of 12-UAT.md tests 1-2 deferred to the verifier (Chromium e2e cannot exercise Firefox's built-in PDF viewer; geometry + redirect round trip pinned in Chromium) | waived | Manual Firefox re-run of 12-UAT tests 1-2 still unrun: Chromium cannot exercise Firefox's built-in PDF viewer. The automated Chromium geometry plus redirect pin is the stand-in; deferred, not dropped. | 2026-10-25T09:39:48.779Z | 2026-12-10T15:41:04.101Z |
| 3 | 13 | deviation | .planning/phases/13-investigation-invariant-pinning/13-01-SUMMARY.md |  | Pre-existing v1.2 test failure (test/i18n-prefs.test.mjs:246 '## Phase 6' ROADMAP assertion) predates Phase 13; not caused by this docs-only plan, documented in SUMMARY Issues Encountered | fixed | No longer reproduces: the Phase 6 ROADMAP assertion at test/i18n-prefs.test.mjs:287-292 passes at HEAD (the ROADMAP regained the section) and the suite is green. | 2026-10-26T10:55:09.610Z | 2026-12-10T15:41:04.101Z |
| 4 | 13 | unmet-truth | .planning/milestones/v1.3-phases/13-investigation-invariant-pinning/13-DECISIONS.md |  | D-04 landing-phase contradiction + D-13 copy-scope ambiguity (VERIFICATION gaps, fix via gap closure) | fixed | Closed by the 13-02 gap closure (commits 85cc20a, 6a4b6cb, f282a71, a8a2001); the archived 13-VERIFICATION.md records the re-verification and marks both gaps CLOSED. | 2026-10-26T11:23:47.982Z | 2026-12-10T15:41:04.101Z |
| 5 | 31 | deviation | server.js |  | Interim replay-guard divergence: disable/regen step-ups still verify against users.two_fa_last_step until Plan 02 converts them to verifyTotpAgainstFactors (D-10) | fixed | Conversion landed: every step-up path calls verifyTotpAgainstFactors (server.js:8741, 8807, 8865, 8997, 9083); two_fa_last_step survives only in schema, migration and backfill code. | 2026-11-01T20:01:00.340Z | 2026-12-10T15:41:04.101Z |
| 6 | 31 | deviation | test/totp-rewrap.test.mjs |  | Pre-existing lint debt (13 errors) cleared by 31-03 to make the phase gate green; verified identical at pre-phase 47367c6d | fixed | Lint clean at HEAD: npx eslint test/totp-rewrap.test.mjs returns no output (cleared by 31-03). | 2026-11-01T21:04:05.746Z | 2026-12-10T15:41:04.101Z |
| 7 | 61 | deviation | src/pages/dashboard.js | 36 | pre-existing Phase 60 lint error: lastRequestedWindow unused (deferred, out of 61-01 scope) | fixed | Lint clean at HEAD: npx eslint src/pages/dashboard.js returns no output; lastRequestedWindow no longer exists in the file. | 2026-11-13T21:32:49.924Z | 2026-12-10T15:41:04.101Z |
| 8 | 61 | deviation | test/dashboard-client.test.mjs | 17 | pre-existing Phase 60 lint error: fileURLToPath unused (deferred, out of 61-01 scope) | fixed | Lint clean at HEAD: npx eslint test/dashboard-client.test.mjs returns no output; fileURLToPath is no longer imported. | 2026-11-13T21:32:50.162Z | 2026-12-10T15:41:04.101Z |
| 9 | 84 | unrun-verify | src/features/team-pick.js |  | 84-02 task 4 manual browser smoke of both picker surfaces deferred to the phase e2e/verify-work pass; automated coverage = 7 source pins + full unit suite + chunk gate | waived | Manual browser smoke of both team-pick surfaces still unrun; the row already carries 7 source pins plus the full unit suite and the chunk gate as automated coverage. | 2026-11-20T18:18:19.689Z | 2026-12-10T15:41:04.101Z |
| 10 | 87 | deviation | test/backup-rotation.test.mjs |  | D-16 recovery test asserts via delivery-kick log (test-process DB read-visibility quirk after export snapshot fence; see 87-03-SUMMARY deviations) | waived | Documented test seam, not a defect: test/backup-rotation.test.mjs:368-400 deliberately asserts through the enqueue to delivery-kick path (comment at :394-397) to sidestep the test-process read-visibility quirk. | 2026-11-21T23:43:30.530Z | 2026-12-10T15:41:04.101Z |
| 11 | 87 | unrun-verify | test/webhook-events.test.mjs |  | pre-existing due.reminder claim failure (out of 87-03 scope), recorded in deferred-items.md | fixed | No longer reproduces: node --test test/webhook-events.test.mjs passes 21/21 at HEAD, including the single due.reminder delivery per reminder claim case. | 2026-11-21T23:43:30.746Z | 2026-12-10T15:41:04.101Z |
| 12 | 89 | deviation | .planning/phases/89-restore/89-05-SUMMARY.md |  | npm test baseline carries 4 pre-existing failures + scheduler load-flake (see deferred-items 89-05 section); no 89-05-introduced failures | fixed | Superseded: the v3.24 re-frozen gate baseline is 3494 pass, 0 fail, 34 skipped (STATE.md D-05), so the 4 pre-existing failures are gone. | 2026-11-23T06:11:33.501Z | 2026-12-10T15:41:04.101Z |
| 13 | 90 | deviation | .planning/phases/90-polish-verification-sweep/deferred-items.md |  | 90-01: npm test carries 2 pre-existing failures (french-typography Phase-88 S3 keys; webhook-routes health test) — verified pre-existing at a7e59e51, out of scope, logged to deferred-items.md | fixed | Both cited pre-existing failures retired: french-typography was fixed in v3.10 and the webhook-routes health test was the D-06 time bomb; test/backup-routes.test.mjs:44-51 records the retired baseline and the health test is green at :128-159. | 2026-11-23T14:43:40.279Z | 2026-12-10T15:41:04.101Z |
| 14 | 146 | unmet-truth | test/backup-scheduler.test.mjs | 171 | Flaky full-suite failure (2/3 runs): sweep-during-active-run expects skipped_overlap row, got 0; passes in isolation — pre-existing, unrelated to Phase 146 changes | fixed | Race removed by the 147-02 determinism rewrite (a loopback S3-shaped sink pins the overlap window, no blob-size timing race); node --test test/backup-scheduler.test.mjs passes 13/13 isolated. | 2026-12-04T21:10:53.959Z | 2026-12-10T15:41:04.101Z |
| 15 | 151 | deviation | .planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md |  | Out-of-scope transient flake logged: test/restore-overwrite.test.mjs:1003 outbox claims 0!==2, passes 3/3 isolated | waived | Transient full-suite load-contention flake with no deterministic cause; node --test test/restore-overwrite.test.mjs passes 40/40 isolated at HEAD. | 2026-12-05T21:10:27.185Z | 2026-12-10T15:41:04.101Z |
| 16 | 163 | deviation | server.js | 4724 | 163-02 Task 3: plan behavior-cell sub-clause 'marked=0 for that row' (claim + running row) unsatisfiable without wedging single-instance crash recovery; implemented release-first dead-run liveness (D-05 binding constraint); joined running row IS marked (marked=1), claim freed by NEXT boot | fixed | Superseded by 163-05: the two-boot contract was replaced by heartbeat-attributed liveness (holder-checked claimed_at CAS, mark-first + heartbeat-gated release, 30s reaper). One-boot heal verified live on SQLite + real PG; re-verification 29/29 PASSED. | 2026-12-08T08:44:00.000Z | 2026-12-10T00:00:00.000Z |
| 17 | 163 | deviation | test/restore-routes.test.mjs | 177 | 163-02 Task 1: probe-shim caller contract updated body.userId → body.token (also test/pg-matrix.test.mjs:465-468) — forced by the token seam change (Pitfall 2); files outside files_modified, documented as Rule 3 | fixed | The deviation is the committed contract: test/restore-routes.test.mjs:177-181 posts action claim with a token body and the suite passes. | 2026-12-08T08:44:00.000Z | 2026-12-10T15:41:04.101Z |
| 18 | 163 | deviation | server.js | 6966 | 163-02 Task 2: claim-CAS-loss 409 identity covered structurally (restoreLockClaimIdentity shared builder per Amendment 4 bar ii) — loss branch is a race interleaving unreachable deterministically in-process; behavioral cell would need new test hooks (out of scope, bar iv) | fixed | Shared-identity builder landed: restoreLockClaimIdentity (server.js:7081) is returned by every 409 claim branch (:12158, :12169, :12288, :12297, :12465, :12474). | 2026-12-08T08:44:00.000Z | 2026-12-10T15:41:04.101Z |
| 19 | 167 | unmet-truth | .planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl |  | 167-09: 163 historical slot raw logs unrecoverable (0/20 recorded stdoutSha256 digests match surviving artifacts) — a real-tree audit honestly reports rawPresent:false for those 20 flk-04 slots, so 167-13 all-slots-rawPresent verify stops unless raws materialize under the flk-04 rawRoot; auditor stays strict, no manufactured green | waived | Honest strict-auditor outcome: the 163 historical slot raws are unrecoverable (0 of 20 stdoutSha256 digests match) and the sealed v3.24 evidence is append-only, so manufacturing green is forbidden. | 2026-12-09T11:11:03.962Z | 2026-12-10T15:41:04.101Z |
| 20 | 167 | deviation | scripts/qualify/audit-sc1.mjs |  | 167-09: evidence root defaults to the repo root; --evidence re-roots ALL registry source resolution (plan 167-*/evidence default honored as the batch rows registry home; documented in 167-09-SUMMARY Decisions #1) | waived | Documented-by-design flag semantics, not a defect: the --evidence repository-root override re-roots registry source resolution per the tool's own usage text (scripts/qualify/audit-sc1.mjs:856-861, header at :31), per 167-09-SUMMARY Decisions 1. | 2026-12-09T11:11:03.962Z | 2026-12-10T15:41:04.101Z |
| 21 | 187 | deviation | server.js |  | 187-01: stage-2 account budget 10 not 5 (D-68/D-03 pinned contract); completed-2FA-login clear updated to wipe both MED-05 key stages; rotated-XFF evasion test re-pinned | open |  | 2026-12-15T21:01:01.116Z |  |
| 22 | 190 | deviation | test/membership.test.mjs |  | F15 PATCH behavioral race replaced by invariant pin + static in-tx contract cell (bodied pipelined dispatch unobservable over HTTP, measured 200/403 x10 pre-fix) | open |  | 2026-12-17T07:20:47.191Z |  |
| 23 | 190 | deviation | test/push-email-hygiene.test.mjs |  | WR-02 behavioral race unobservable over HTTP — pinned by red-first static in-tx contract cell (F15 precedent) | open |  | 2026-12-17T09:02:29.815Z |  |
| 24 | 190 | deviation | e2e/flows.spec.mjs, e2e/time-timer-flows.spec.mjs |  | Tag run 50041332926 (v3.30.0) concluded failure via e2e job: 5 failed / 158 passed — 1x flows.spec.mjs:1098 (2FA pending2fa) + 4x time-timer-flows.spec.mjs 172-02-02 timer-bar specs; docker-publish success, unit gate green at the tree; deferred to next milestone | open |  | 2026-12-17T11:39:00.819Z |  |
| 25 | 193 | deviation | server.js |  | Rule 1 auto-fix: docFromClient member map passes null/primitive entries through unchanged (crafted roster crashed the PUT with a 500 via resolveTz(m.tz) on null) — commit 3c6bf070 | open |  | 2026-12-18T14:59:57.499Z |  |
| 26 | 193 | deviation | test/nv8-oidc-redirect.test.mjs | 20 | Boot-refusal test captures+stops the boot instead of plan-literal assert.rejects — a booted RED-state server's pipes measurably hang the finished test process (193-02-SUMMARY deviation 1) | open |  | 2026-12-18T15:40:15.188Z |  |

````json
[
  {
    "id": 1,
    "kind": "unmet-truth",
    "phase": "07",
    "file": "src/actions/actions.js",
    "line": 2180,
    "description": "The preference-saved toast at the language switch renders in English for ~1.5s (t() resolves before the async catalogue load); phase 8 replaces the wiring",
    "status": "fixed",
    "reason": "Superseded: the language-switch success toast is gone — src/actions/actions.js:3548-3563 now awaits setLocale before toasting and only toasts on a failed PATCH, so the phase 8 wiring landed.",
    "recorded_at": "2026-10-23T12:23:41.426Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.2"
  },
  {
    "id": 2,
    "kind": "unrun-verify",
    "phase": "12",
    "file": ".planning/milestones/v1.2-phases/12-real-file-uploads-and-previews/12-UAT.md",
    "line": null,
    "description": "Manual Firefox re-run of 12-UAT.md tests 1-2 deferred to the verifier (Chromium e2e cannot exercise Firefox's built-in PDF viewer; geometry + redirect round trip pinned in Chromium)",
    "status": "waived",
    "reason": "Manual Firefox re-run of 12-UAT tests 1-2 still unrun: Chromium cannot exercise Firefox's built-in PDF viewer. The automated Chromium geometry plus redirect pin is the stand-in; deferred, not dropped.",
    "recorded_at": "2026-10-25T09:39:48.779Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.2"
  },
  {
    "id": 3,
    "kind": "deviation",
    "phase": "13",
    "file": ".planning/phases/13-investigation-invariant-pinning/13-01-SUMMARY.md",
    "line": null,
    "description": "Pre-existing v1.2 test failure (test/i18n-prefs.test.mjs:246 '## Phase 6' ROADMAP assertion) predates Phase 13; not caused by this docs-only plan, documented in SUMMARY Issues Encountered",
    "status": "fixed",
    "reason": "No longer reproduces: the Phase 6 ROADMAP assertion at test/i18n-prefs.test.mjs:287-292 passes at HEAD (the ROADMAP regained the section) and the suite is green.",
    "recorded_at": "2026-10-26T10:55:09.610Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.3"
  },
  {
    "id": 4,
    "kind": "unmet-truth",
    "phase": "13",
    "file": ".planning/milestones/v1.3-phases/13-investigation-invariant-pinning/13-DECISIONS.md",
    "line": null,
    "description": "D-04 landing-phase contradiction + D-13 copy-scope ambiguity (VERIFICATION gaps, fix via gap closure)",
    "status": "fixed",
    "reason": "Closed by the 13-02 gap closure (commits 85cc20a, 6a4b6cb, f282a71, a8a2001); the archived 13-VERIFICATION.md records the re-verification and marks both gaps CLOSED.",
    "recorded_at": "2026-10-26T11:23:47.982Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.3"
  },
  {
    "id": 5,
    "kind": "deviation",
    "phase": "31",
    "file": "server.js",
    "line": null,
    "description": "Interim replay-guard divergence: disable/regen step-ups still verify against users.two_fa_last_step until Plan 02 converts them to verifyTotpAgainstFactors (D-10)",
    "status": "fixed",
    "reason": "Conversion landed: every step-up path calls verifyTotpAgainstFactors (server.js:8741, 8807, 8865, 8997, 9083); two_fa_last_step survives only in schema, migration and backfill code.",
    "recorded_at": "2026-11-01T20:01:00.340Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.6"
  },
  {
    "id": 6,
    "kind": "deviation",
    "phase": "31",
    "file": "test/totp-rewrap.test.mjs",
    "line": null,
    "description": "Pre-existing lint debt (13 errors) cleared by 31-03 to make the phase gate green; verified identical at pre-phase 47367c6d",
    "status": "fixed",
    "reason": "Lint clean at HEAD: npx eslint test/totp-rewrap.test.mjs returns no output (cleared by 31-03).",
    "recorded_at": "2026-11-01T21:04:05.746Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v1.6"
  },
  {
    "id": 7,
    "kind": "deviation",
    "phase": "61",
    "file": "src/pages/dashboard.js",
    "line": 36,
    "description": "pre-existing Phase 60 lint error: lastRequestedWindow unused (deferred, out of 61-01 scope)",
    "status": "fixed",
    "reason": "Lint clean at HEAD: npx eslint src/pages/dashboard.js returns no output; lastRequestedWindow no longer exists in the file.",
    "recorded_at": "2026-11-13T21:32:49.924Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v2.2"
  },
  {
    "id": 8,
    "kind": "deviation",
    "phase": "61",
    "file": "test/dashboard-client.test.mjs",
    "line": 17,
    "description": "pre-existing Phase 60 lint error: fileURLToPath unused (deferred, out of 61-01 scope)",
    "status": "fixed",
    "reason": "Lint clean at HEAD: npx eslint test/dashboard-client.test.mjs returns no output; fileURLToPath is no longer imported.",
    "recorded_at": "2026-11-13T21:32:50.162Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v2.2"
  },
  {
    "id": 9,
    "kind": "unrun-verify",
    "phase": "84",
    "file": "src/features/team-pick.js",
    "line": null,
    "description": "84-02 task 4 manual browser smoke of both picker surfaces deferred to the phase e2e/verify-work pass; automated coverage = 7 source pins + full unit suite + chunk gate",
    "status": "waived",
    "reason": "Manual browser smoke of both team-pick surfaces still unrun; the row already carries 7 source pins plus the full unit suite and the chunk gate as automated coverage.",
    "recorded_at": "2026-11-20T18:18:19.689Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.2"
  },
  {
    "id": 10,
    "kind": "deviation",
    "phase": "87",
    "file": "test/backup-rotation.test.mjs",
    "line": null,
    "description": "D-16 recovery test asserts via delivery-kick log (test-process DB read-visibility quirk after export snapshot fence; see 87-03-SUMMARY deviations)",
    "status": "waived",
    "reason": "Documented test seam, not a defect: test/backup-rotation.test.mjs:368-400 deliberately asserts through the enqueue to delivery-kick path (comment at :394-397) to sidestep the test-process read-visibility quirk.",
    "recorded_at": "2026-11-21T23:43:30.530Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.3"
  },
  {
    "id": 11,
    "kind": "unrun-verify",
    "phase": "87",
    "file": "test/webhook-events.test.mjs",
    "line": null,
    "description": "pre-existing due.reminder claim failure (out of 87-03 scope), recorded in deferred-items.md",
    "status": "fixed",
    "reason": "No longer reproduces: node --test test/webhook-events.test.mjs passes 21/21 at HEAD, including the single due.reminder delivery per reminder claim case.",
    "recorded_at": "2026-11-21T23:43:30.746Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.3"
  },
  {
    "id": 12,
    "kind": "deviation",
    "phase": "89",
    "file": ".planning/phases/89-restore/89-05-SUMMARY.md",
    "line": null,
    "description": "npm test baseline carries 4 pre-existing failures + scheduler load-flake (see deferred-items 89-05 section); no 89-05-introduced failures",
    "status": "fixed",
    "reason": "Superseded: the v3.24 re-frozen gate baseline is 3494 pass, 0 fail, 34 skipped (STATE.md D-05), so the 4 pre-existing failures are gone.",
    "recorded_at": "2026-11-23T06:11:33.501Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.3"
  },
  {
    "id": 13,
    "kind": "deviation",
    "phase": "90",
    "file": ".planning/phases/90-polish-verification-sweep/deferred-items.md",
    "line": null,
    "description": "90-01: npm test carries 2 pre-existing failures (french-typography Phase-88 S3 keys; webhook-routes health test) — verified pre-existing at a7e59e51, out of scope, logged to deferred-items.md",
    "status": "fixed",
    "reason": "Both cited pre-existing failures retired: french-typography was fixed in v3.10 and the webhook-routes health test was the D-06 time bomb; test/backup-routes.test.mjs:44-51 records the retired baseline and the health test is green at :128-159.",
    "recorded_at": "2026-11-23T14:43:40.279Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.3"
  },
  {
    "id": 14,
    "kind": "unmet-truth",
    "phase": "146",
    "file": "test/backup-scheduler.test.mjs",
    "line": 171,
    "description": "Flaky full-suite failure (2/3 runs): sweep-during-active-run expects skipped_overlap row, got 0; passes in isolation — pre-existing, unrelated to Phase 146 changes",
    "status": "fixed",
    "reason": "Race removed by the 147-02 determinism rewrite (a loopback S3-shaped sink pins the overlap window, no blob-size timing race); node --test test/backup-scheduler.test.mjs passes 13/13 isolated.",
    "recorded_at": "2026-12-04T21:10:53.959Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.21"
  },
  {
    "id": 15,
    "kind": "deviation",
    "phase": "151",
    "file": ".planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md",
    "line": null,
    "description": "Out-of-scope transient flake logged: test/restore-overwrite.test.mjs:1003 outbox claims 0!==2, passes 3/3 isolated",
    "status": "waived",
    "reason": "Transient full-suite load-contention flake with no deterministic cause; node --test test/restore-overwrite.test.mjs passes 40/40 isolated at HEAD.",
    "recorded_at": "2026-12-05T21:10:27.185Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.22"
  },
  {
    "id": 16,
    "kind": "deviation",
    "phase": "163",
    "file": "server.js",
    "line": 4724,
    "description": "163-02 Task 3: plan behavior-cell sub-clause 'marked=0 for that row' (claim + running row) unsatisfiable without wedging single-instance crash recovery; implemented release-first dead-run liveness (D-05 binding constraint); joined running row IS marked (marked=1), claim freed by NEXT boot",
    "status": "fixed",
    "reason": "Superseded by 163-05: the two-boot contract was replaced by heartbeat-attributed liveness (holder-checked claimed_at CAS, mark-first + heartbeat-gated release, 30s reaper). One-boot heal verified live on SQLite + real PG; re-verification 29/29 PASSED.",
    "recorded_at": "2026-12-08T08:44:00.000Z",
    "resolved_at": "2026-12-10T00:00:00.000Z",
    "milestone": "v3.23"
  },
  {
    "id": 17,
    "kind": "deviation",
    "phase": "163",
    "file": "test/restore-routes.test.mjs",
    "line": 177,
    "description": "163-02 Task 1: probe-shim caller contract updated body.userId → body.token (also test/pg-matrix.test.mjs:465-468) — forced by the token seam change (Pitfall 2); files outside files_modified, documented as Rule 3",
    "status": "fixed",
    "reason": "The deviation is the committed contract: test/restore-routes.test.mjs:177-181 posts action claim with a token body and the suite passes.",
    "recorded_at": "2026-12-08T08:44:00.000Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.23"
  },
  {
    "id": 18,
    "kind": "deviation",
    "phase": "163",
    "file": "server.js",
    "line": 6966,
    "description": "163-02 Task 2: claim-CAS-loss 409 identity covered structurally (restoreLockClaimIdentity shared builder per Amendment 4 bar ii) — loss branch is a race interleaving unreachable deterministically in-process; behavioral cell would need new test hooks (out of scope, bar iv)",
    "status": "fixed",
    "reason": "Shared-identity builder landed: restoreLockClaimIdentity (server.js:7081) is returned by every 409 claim branch (:12158, :12169, :12288, :12297, :12465, :12474).",
    "recorded_at": "2026-12-08T08:44:00.000Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.23"
  },
  {
    "id": 19,
    "kind": "unmet-truth",
    "phase": "167",
    "file": ".planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl",
    "line": null,
    "description": "167-09: 163 historical slot raw logs unrecoverable (0/20 recorded stdoutSha256 digests match surviving artifacts) — a real-tree audit honestly reports rawPresent:false for those 20 flk-04 slots, so 167-13 all-slots-rawPresent verify stops unless raws materialize under the flk-04 rawRoot; auditor stays strict, no manufactured green",
    "status": "waived",
    "reason": "Honest strict-auditor outcome: the 163 historical slot raws are unrecoverable (0 of 20 stdoutSha256 digests match) and the sealed v3.24 evidence is append-only, so manufacturing green is forbidden.",
    "recorded_at": "2026-12-09T11:11:03.962Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.23"
  },
  {
    "id": 20,
    "kind": "deviation",
    "phase": "167",
    "file": "scripts/qualify/audit-sc1.mjs",
    "line": null,
    "description": "167-09: evidence root defaults to the repo root; --evidence re-roots ALL registry source resolution (plan 167-*/evidence default honored as the batch rows registry home; documented in 167-09-SUMMARY Decisions #1)",
    "status": "waived",
    "reason": "Documented-by-design flag semantics, not a defect: the --evidence repository-root override re-roots registry source resolution per the tool's own usage text (scripts/qualify/audit-sc1.mjs:856-861, header at :31), per 167-09-SUMMARY Decisions 1.",
    "recorded_at": "2026-12-09T11:11:03.962Z",
    "resolved_at": "2026-12-10T15:41:04.101Z",
    "milestone": "v3.23"
  },
  {
    "id": 21,
    "kind": "deviation",
    "phase": "187",
    "file": "server.js",
    "line": null,
    "description": "187-01: stage-2 account budget 10 not 5 (D-68/D-03 pinned contract); completed-2FA-login clear updated to wipe both MED-05 key stages; rotated-XFF evasion test re-pinned",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-15T21:01:01.116Z",
    "resolved_at": null,
    "milestone": "v3.30"
  },
  {
    "id": 22,
    "kind": "deviation",
    "phase": "190",
    "file": "test/membership.test.mjs",
    "line": null,
    "description": "F15 PATCH behavioral race replaced by invariant pin + static in-tx contract cell (bodied pipelined dispatch unobservable over HTTP, measured 200/403 x10 pre-fix)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-17T07:20:47.191Z",
    "resolved_at": null,
    "milestone": "v3.30"
  },
  {
    "id": 23,
    "kind": "deviation",
    "phase": "190",
    "file": "test/push-email-hygiene.test.mjs",
    "line": null,
    "description": "WR-02 behavioral race unobservable over HTTP — pinned by red-first static in-tx contract cell (F15 precedent)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-17T09:02:29.815Z",
    "resolved_at": null,
    "milestone": "v3.30"
  },
  {
    "id": 24,
    "kind": "deviation",
    "phase": "190",
    "file": "e2e/flows.spec.mjs, e2e/time-timer-flows.spec.mjs",
    "line": null,
    "description": "Tag run 50041332926 (v3.30.0) concluded failure via e2e job: 5 failed / 158 passed — 1x flows.spec.mjs:1098 (2FA pending2fa) + 4x time-timer-flows.spec.mjs 172-02-02 timer-bar specs; docker-publish success, unit gate green at the tree; deferred to next milestone",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-17T11:39:00.819Z",
    "resolved_at": null,
    "milestone": "v3.30"
  },
  {
    "id": 25,
    "kind": "deviation",
    "phase": "193",
    "file": "server.js",
    "line": null,
    "description": "Rule 1 auto-fix: docFromClient member map passes null/primitive entries through unchanged (crafted roster crashed the PUT with a 500 via resolveTz(m.tz) on null) — commit 3c6bf070",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-18T14:59:57.499Z",
    "resolved_at": null,
    "milestone": "v3.31"
  },
  {
    "id": 26,
    "kind": "deviation",
    "phase": "193",
    "file": "test/nv8-oidc-redirect.test.mjs",
    "line": 20,
    "description": "Boot-refusal test captures+stops the boot instead of plan-literal assert.rejects — a booted RED-state server's pipes measurably hang the finished test process (193-02-SUMMARY deviation 1)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-18T15:40:15.188Z",
    "resolved_at": null,
    "milestone": "v3.31"
  }
]
````
| deviation | 118 | test/backup-scheduler.test.mjs | 197 | F1-sweep park: D-06 rows=0 transient is a sweep-side swallowed runExport throw (server.js:4147), pre-existing (5/20 A/B on original code); parked into EPIPE-class record — **CLOSED 2026-11-29 by 119-01 (SF-01/SF-02/SF-03):** the sweep catch now records the honest `failed` row (UPDATE-then-INSERT, guarded) and fires the 87-03 failure email; `:198` widened to `failed|skipped_overlap`; overlap test ×20 isolated green. Park record closed, not rewritten. |
| deviation | 125 | test/backup-routes.test.mjs | 602 | Restore re-upload park: test keyed on its NAME ("restore upload: a re-uploaded instance archive publishes as uploaded-<name>…" — the name key landed in 125-01's headers), cause: **CLOSED 2026-11-29 by 125 (PARK-02/03/04):** the route's keyed honest catch (server.js:11376-11386, logWarn :11384, keyed 400/413/500 :11381/:11383/:11385 — no silent swallow), no deterministic code path (121's reads re-verified on the settled tree, cites: server.js 11376-11386 / 9284-9336 / db-adapter 646-686 / i18n-scan 1638, 1705-1707); failure mode: full-suite load contention on varying singleton victims; evidence tier: attempted Tier-1 ×3 window — 2 stops on 2 distinct singleton victims (workspace-logo D-09/A4 run 18e47a38; backup-ftp-client T10 run bd542015), isolated + contention probes green ×3 each; verdict: closed as documented, cause identified, unfixed. Park record closed, not rewritten. |
| deviation | 125 | test/governance.test.mjs | 211 | Operator workspace delete park: test keyed on its NAME ("delete with full dispositions → 200; memberships moved/dropped…" — the name key landed in 125-01's headers), cause: **CLOSED 2026-11-29 by 125 (PARK-02/03/04):** purge + audit rows land in ONE db.tx (server.js:9284-9336, rollback pinned at the facade — db-adapter.mjs :646-686), no deterministic code path (121's reads re-verified on the settled tree, cites: server.js 11376-11386 / 9284-9336 / db-adapter 646-686 / i18n-scan 1638, 1705-1707); failure mode: full-suite load contention on varying singleton victims; evidence tier: attempted Tier-1 ×3 window — 2 stops on 2 distinct singleton victims (workspace-logo D-09/A4 run 18e47a38; backup-ftp-client T10 run bd542015), isolated + contention probes green ×3 each; verdict: closed as documented, cause identified, unfixed. Park record closed, not rewritten. |
| deviation | 125 | test/locale-registry-fixture.test.mjs | 162 | i18n scan gate park: test keyed on its NAME ("the i18n scan gate reports zero findings across the fixture lifecycle" — the name key landed in 125-01's headers), cause: **CLOSED 2026-11-29 by 125 (PARK-02/03/04):** deterministic i18n-scan main() return contract (scripts/i18n-scan.mjs :1638, exit :1705-1707 — violations → 1, else 0), no deterministic code path (121's reads re-verified on the settled tree, cites: server.js 11376-11386 / 9284-9336 / db-adapter 646-686 / i18n-scan 1638, 1705-1707); failure mode: full-suite load contention on varying singleton victims; evidence tier: attempted Tier-1 ×3 window — 2 stops on 2 distinct singleton victims (workspace-logo D-09/A4 run 18e47a38; backup-ftp-client T10 run bd542015), isolated + contention probes green ×3 each; verdict: closed as documented, cause identified, unfixed. Park record closed, not rewritten. |
