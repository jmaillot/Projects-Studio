---
phase: 126-mcp-doc-surface-tools
verified: 2026-11-30T12:00:00Z
status: passed
score: 15/15 must-haves verified
covered_files:
  - .planning/phases/126-mcp-doc-surface-tools/126-01-PLAN.md
  - .planning/phases/126-mcp-doc-surface-tools/126-01-SUMMARY.md
  - .planning/phases/126-mcp-doc-surface-tools/126-02-PLAN.md
  - .planning/phases/126-mcp-doc-surface-tools/126-02-SUMMARY.md
  - mcp.js
  - test/mcp.test.mjs
covered_digest: "v2:sha256:349fb79f72f6bfa0be7722d04dfb2a28bd5b28e7516094bb5aae6323e3a971bf"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 126: MCP Doc-Surface Tools — Verification Report

**Phase Goal:** Agents stop rebuilding recurring structures by hand and stop being blind to the workspace's own configuration — templates list/instantiate, key-owner saved views reuse, label create/rename (admin-gated), self-scope notification read + honest send, effective prefs read. Anti-goal: workspace boundary never loosens — per-user scoping from the key's `user_id`, `run_view` returns the blob verbatim NOT interpreted.
**Verified:** 2026-11-30
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

All 10 new tools exist in the `TOOLS` registry in mcp.js (registry total = 55, counted by awk over the registry block mcp.js:594–2376), all wired through the standard `run: async (ctx, a)` contract, all exercised behaviorally by the real-server MCP suite (`test/mcp.test.mjs`, real SQLite, real SDK transport — no mocks). Every truth below was verified by re-running the gates myself, not by trusting SUMMARY claims.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | list_views returns ONLY the key owner's saved_views rows (VW-01) | ✓ VERIFIED | `node --test test/mcp.test.mjs` → 53/53. Cross-user fixture: real second member via signup/invite/accept; owner's list carries neither `Mate View` nor the sentinel row; mate sees exactly their own 2 rows; cross-user `run_view` returns an honest empty blob (test/mcp.test.mjs:1428). Reads scoped on `ctx.user.id` (mcp.js:1961–1975) |
| 2 | run_view returns the blob verbatim + describe; private projects redacted (VW-02/VW-03) | ✓ VERIFIED | Fixture: `filters.find(f=>f.f==='project').v` = `['p1']` for member key, `['p2','p1']` for admin/owner key (ROLE_RANK exemption), named row redacted too (Pitfall 4), corrupt JSON → defaults not 500; `describe.blobKeys` deep-equals `['filters','sort','group','hidden','colW','showDone']` (VIEW_BLOB_KEYS, imported not copied); `filterFields` = 8 real FIELDS, **no 'title'** (WR-01 fix in 1ee32d7a, mcp.js:2023). Redaction via `readableProjectIds` per call, never cached |
| 3 | create_label/update_label admin-gated: member-role and read-scope refused | ✓ VERIFIED | Gate matrix test loops member-role + read-scope keys against both tools → both isError (test/mcp.test.mjs:1585–1589); gate is `canWrite(ctx)` + ROLE_RANK ≥ admin before any mutation |
| 4 | Dual-shape catalog: constant fallback 20 → materialized 21 | ✓ VERIFIED | Unmigrated `list_labels` → 20 rows, name===id, no color; first `create_label` materializes `doc.data.labels` = constant copy + delta (db assert length 21); frozen-constant update refuses with "materialized catalog" error |
| 5 | update_label rename re-points task labels[] in the SAME writeDoc tx | ✓ VERIFIED | `repointed: 1` + `get_task` shows `['backend_re']`; catalog re-read confirms the old id is gone (test/mcp.test.mjs:1628–1636). WR-03 parity behaviorally confirmed by verifier-run scratch test: update-rename-to-dup-name refused (custom dup AND constant dup), rename-to-own-name succeeds — scratch test passed inside the real harness, then removed |
| 6 | get_prefs returns `{...DEFAULT_PREFS, ...doc.prefs}` read-only; no write-shaped prefs tool | ✓ VERIFIED | Tool returns merged prefs on write AND read keys (theme string, weekStart number defaults ride the merge); registry census = 55 tools, none write-shaped for prefs; only `get_prefs` (mcp.js:1324). Hand-mirror `MCP_DEFAULT_PREFS` (mcp.js:118) documented as deviation 1 in 126-01-SUMMARY |
| 7 | tools/list carries the 10 phase names; suite green | ✓ VERIFIED | Alphabetical assertion in test/mcp.test.mjs:165–200 carries all 10 names verbatim; mcp.test.mjs standalone = 53/53 at `--test-concurrency=2` |
| 8 | list_templates returns id, kind, name, compact shape summary (TPL-01) | ✓ VERIFIED | Fixture asserts both kinds: task summary `Do the weekly review · 2 subtasks`, project summary `2 embedded tasks, 1 subtasks`, absent icon stays absent (no fabricated field) |
| 9 | create_task_from_template: one tx, one entry verb 'created', due anchoring (TPL-02) | ✓ VERIFIED | landInstantiation inside writeDoc's edit; exactly ONE new activity row verb 'created'; subtask dueOffsetDays anchored to the optional `due` arg (D-126-10) |
| 10 | create_project_from_template: key derivation parity + milestones: [] (TPL-03) | ✓ VERIFIED | `KANB` from template name, `<key>-201/202` embedded task keys, projOrder unshift, `milestones` deep-equals `[]` (D-14 sanitizer silence), one `createdProject` entry, lead/members = owner member_id. **WR-02 regression re-run by verifier with a scratch test: `{ template, name: 'Override Board' }` with NO explicit key → key `OVER` (derived from the override name, not `KANB`)** — the fix at mcp.js:1578–1581 (`deriveKey(finalName)`) holds |
| 11 | mark_notification_read self-scope only, generic not-found (NTF-01) | ✓ VERIFIED | Cross-recipient fixture: foreign row refused with the SAME error string as absent (`Notification not found: …` — no existence leak), foreign row's `read` untouched; own row flips `read`, no invented `readAt` |
| 12 | send_notification: live membership, honest `by`, `['note']` only (NTF-02) | ✓ VERIFIED | Dead user → `Unknown member`; self-notify refused; `by` forced to key owner member_id and visible in the recipient's `list_notifications` inbox; same (to,type,task,by) unread row refreshes IN PLACE (`refreshed: true`, no duplicate) |
| 13 | Notif tools emit ZERO activity entries; verbs 86 pin unmoved (NTF-03 / D-126-4) | ✓ VERIFIED | Zero-activity fixture: `doc.data.activity.length` unchanged across every notif call; extracted `mark_notification_read:`→`list_notifications:` body contains 0 executable `logActivity(` calls; `node --test test/i18n-scan.test.mjs test/activity-verbs.test.mjs` re-run by verifier → 54/54 pass, verbs 86 / data-a / data-v / data-r unmoved; `git diff af28d9c3^..HEAD -- src/locales/` = EMPTY (×5 locales untouched) |
| 14 | Registry integrity: 10 new tools, tools/list carries them, total 55 | ✓ VERIFIED | awk census over mcp.js:594–2376 = 55 TOOLS entries; all 10 names verbatim in the list (mcp.js + test assertion line 177+) |
| 15 | Standing constraints: prettier, package.json, skip census, no .skip/.only | ✓ VERIFIED | `npx prettier --check .` exit 0; `git diff b4774cb1..HEAD -- package.json` = version-lines-only (3.12.0→3.13.0); `grep -c -- '--test-concurrency=2' package.json` = 1; skips in the repo are all pre-existing env-gated (MinIO/FTP/PG) — none added in `af28d9c3^..HEAD`; no `.skip`/`.only` added in the phase diff |

**Score:** 15/15 truths verified (0 present-behavior-unverified)

**Verdict (must_haves):** all verified — see the table at the end.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `mcp.js` | 10 new TOOLS entries + labelsCatalog + MCP_DEFAULT_PREFS | ✓ VERIFIED | 55-entry registry, all 10 names verbatim; labelsCatalog dual-shape reader; hand-mirrored prefs constant |
| `test/mcp.test.mjs` | Extended tools/list assertion + 8 new fixtures | ✓ VERIFIED | 53 tests in file (8 new vs baseline 45); 4 × 126-01 + 4 × 126-02, each named with its requirement IDs |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| list_views/run_view | saved_views SQL | scoped on `ctx.user.id`, never member_id | ✓ WIRED | cross-user fixture proves the isolation behaviorally |
| run_view | src/core/savedViews.js | `sanitizeViewBlob`/`VIEW_BLOB_KEYS` imported (not copied) | ✓ WIRED | describe.blobKeys deep-equals the imported constant |
| create/update_label | labelsCatalog(doc) | table wins over MCP_LABELS constant | ✓ WIRED | dual-shape fixture: 20 constant → 21 materialized |
| template tools | src/core/templates.js | instantiateTemplate/landInstantiation INSIDE writeDoc's edit | ✓ WIRED | one-tx/one-entry fixture; normalizeTemplatesData never bypassed |
| notif tools | resolveMembership | `to`/`by` in member_id space | ✓ WIRED | dead-user + self refusals; honest `by` visible to recipient |
| get_prefs | MCP_DEFAULT_PREFS hand-mirror | `{ ...MCP_DEFAULT_PREFS, ...doc?.prefs }` | ✓ WIRED | mcp.js:1331 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| All 10 tools | doc / saved_views rows | real SQLite (loadDoc / db.all on the live workspace) | Yes | ✓ FLOWING |

No static returns, no mock data paths.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| MCP suite | `node --test test/mcp.test.mjs --test-concurrency=2` | 53 pass / 0 fail / 0 skip | ✓ PASS |
| Pin scanners | `node --test test/i18n-scan.test.mjs test/activity-verbs.test.mjs` | 54 pass / 0 fail | ✓ PASS |
| WR-02 regression (name-override key derivation) | verifier scratch test in real harness | key = `OVER` from 'Override Board' | ✓ PASS |
| WR-03 regression (update rename-to-dup refusal) | verifier scratch test in real harness | custom dup + constant dup refused; own-name no-op succeeds | ✓ PASS |
| Full suite | `npm test` | 2840 tests / 2809 pass / 31 skipped / 0 fail, exit 0 | ✓ PASS |

Note: the WR-02/WR-03 scratch tests were appended to test/mcp.test.mjs, run, and the file restored via `git checkout` — the working tree is clean; both checks are documented here but intentionally not committed (WR-02/WR-03 were fixed in 1ee32d7a; the permanent suite covers their neighbors — consider promoting these two regressions into test/mcp.test.mjs in a later phase).

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| (none declared) | — | Phase declares no probe scripts; suite + scanners serve as the runnable gates | n/a |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| TPL-01 | 126-02 | list_templates | ✓ SATISFIED | truth 8 |
| TPL-02 | 126-02 | create_task_from_template | ✓ SATISFIED | truth 9 |
| TPL-03 | 126-02 | create_project_from_template, key parity | ✓ SATISFIED | truth 10 (incl. WR-02 regression) |
| VW-01 | 126-01 | list_views per-user scoping | ✓ SATISFIED | truth 1 |
| VW-02 | 126-01 | run_view blob verbatim + describe | ✓ SATISFIED | truth 2 |
| VW-03 | 126-01 | readableProjectIds re-check on view results | ✓ SATISFIED | truth 2 (member/admin matrix) |
| LBL-01 | 126-01 | create_label + materialization | ✓ SATISFIED | truths 4 |
| LBL-02 | 126-01 | update_label same-tx re-point | ✓ SATISFIED | truth 5 (incl. WR-03 regression) |
| LBL-03 | 126-01 | admin gate + pin discipline | ✓ SATISFIED | truth 3 + scanners green, no pin move |
| NTF-01 | 126-02 | self-scope mark read | ✓ SATISFIED | truth 11 |
| NTF-02 | 126-02 | honest send to live membership | ✓ SATISFIED | truth 12 |
| NTF-03 | 126-02 | zero activity / verbs 86 unmoved | ✓ SATISFIED | truth 13 |
| PREF-01 | 126-01 | get_prefs read-only | ✓ SATISFIED | truth 6 |

Zero orphaned requirements — ROADMAP maps exactly these 13 to Phase 126, all claimed by the two plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX/TODO debt markers, no stub returns, no console.log-only paths in the phase diff | — | clean |

### Deviations Documented (both confirmed in SUMMARYs)

1. **126-01 deviation 1** — MCP_DEFAULT_PREFS hand-mirror (store.js DEFAULT_PREFS is browser-gated): documented in 126-01-SUMMARY.md Deviations, with the pointer comment at mcp.js:117. ✓
2. **126-02 deviation 1** — Task 3's unsatisfiable grep replaced with the extracted-body no-logActivity check + the zero-activity behavioral fixture: documented in 126-02-SUMMARY.md Deviations. ✓ Both are verification-path substitutions, not product-code changes.

### Human Verification Required

None. Every truth is behaviorally exercised by a test in the real-server suite; the anti-goal (workspace boundary) is proven by the cross-user fixture (views), the self-scope fixture (notifications), and the redaction matrix (run_view). No visual, real-time, or external-service surface ships in this phase.

### Gaps Summary

None. All 15 must-haves verified with behavioral evidence; all 13 requirements satisfied; registry integrity, pin discipline, formatting, and package.json constraints all re-confirmed by direct execution. The suite numbers match the execution state exactly (2840/2809/31/0, exit 0 = baseline 2832 + exactly 8 new tests).

---

## must_haves verdict table

| # | Must-have | Verdict |
|---|-----------|---------|
| 1 | list_views cross-user isolation (VW-01) | verified |
| 2 | run_view blob verbatim + accurate describe + private redaction (VW-02/03) | verified |
| 3 | Label tools admin-gated (LBL-03 gate half) | verified |
| 4 | Dual-shape label catalog 20→21 (LBL-01) | verified |
| 5 | update_label same-tx re-point + name-uniqueness parity (LBL-02, WR-03) | verified |
| 6 | get_prefs merged read-only, no write-shaped prefs tool (PREF-01) | verified |
| 7 | tools/list carries the 10 names; mcp suite green | verified |
| 8 | list_templates shape summaries (TPL-01) | verified |
| 9 | create_task_from_template one tx/one entry/due anchoring (TPL-02) | verified |
| 10 | create_project_from_template key parity + milestones [] (TPL-03, WR-02) | verified |
| 11 | mark_notification_read self-scope (NTF-01) | verified |
| 12 | send_notification live membership + honest by (NTF-02) | verified |
| 13 | Zero activity entries + verbs 86 pin + zero locale keys (NTF-03) | verified |
| 14 | Registry integrity: 55 total, 10 new verbatim | verified |
| 15 | Standing constraints (prettier, package.json, skips, locales) | verified |

**Overall: 15/15 verified → status `passed`. Phase goal achieved. Ready to proceed to Phase 127.**

---

_Verified: 2026-11-30T12:00:00Z_
_Verifier: the agent (gsd-verifier)_
