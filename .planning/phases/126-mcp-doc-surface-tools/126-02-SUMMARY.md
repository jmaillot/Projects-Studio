---
phase: 126
plan: 02
subsystem: mcp
tags: [mcp, templates, notifications, tools-registry, instantiation]
requires: [TOOLS registry (mcp.js), instantiateTemplate/landInstantiation (src/core/templates.js), resolveMembership (mcp.js), writeDoc funnel]
provides: [list_templates, create_task_from_template, create_project_from_template, mark_notification_read, send_notification]
affects: [phase-close (10-tool surface complete), /gsd-verify-work]
tech-stack:
  added: []
  patterns: [pure-builder instantiation (build outside tx, landInstantiation inside ONE writeDoc), create_project-exact key derivation reuse, member_id-space notif self-scope, in-place notif refresh, zero-activity fixture]
key-files:
  created: []
  modified: [mcp.js, test/mcp.test.mjs]
decisions:
  - D-126-8: send_notification type enum ['note'] only — machine types withheld from agents
  - D-126-9: create_project_from_template minimal schema {template, name?, key?}; milestones [] per D-14, no synthesized payload
  - D-126-10: create_task_from_template carries optional due only — NO position arg (landInstantiation hard-codes maxOrder+1; an accepted-but-unapplied arg would be dishonest)
  - D-126-4: zero logActivity in both notification tools — verbs 86 pin unmoved, zero act.verb.* locale keys
metrics:
  duration: ~18 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 147000 # chars/4 over the realized diff (588 insertions / 1 deletion across mcp.js + test/mcp.test.mjs)
  tasks: 3
  commits: 3
commits: 3
plan_head_before: af28d9c3
plan_head_after: 312608e9
---

# Phase 126 Plan 02: Template Trio + Notification Pair Summary

**One-liner:** The final five TOOLS registry entries — `list_templates` (registry read over already-normalized `doc.templates`), the two instantiators routing through the pure builders `instantiateTemplate`/`landInstantiation` (one tx, one activity row, create_project-exact key derivation, `<key>-201` seq, `projOrder` unshift), and the notification pair `mark_notification_read`/`send_notification` (member_id self-scope with a generic not-found error, honest forced `by`, `['note']`-only enum, in-place unread refresh, ZERO activity entries) — completing the 10-tool phase surface.

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | list_templates + tools/list assertion (tracer) | 1d50fd72 | mcp.js, test/mcp.test.mjs |
| 2 | create_task_from_template + create_project_from_template via landInstantiation | 20758af7 | mcp.js, test/mcp.test.mjs |
| 3 | mark_notification_read + send_notification (member_id self-scope, no activity entries) | 312608e9 | mcp.js, test/mcp.test.mjs |

## What Was Built

- **list_templates** (TPL-01): read tool, schema `{}`; maps `doc.templates[]` (already normalized by `normalizeTemplatesData` on every read funnel — never re-validated) to `{ id, kind, name, icon?, color?, summary }`; task summary `"<body.title> · N subtasks"`, project summary `"N embedded tasks, M subtasks"`. Returns `{ total, templates }`.
- **create_task_from_template** (TPL-02, D-126-10): `write: true`, schema `{ template req, project req, due? (DUE_RE) }` — no position arg. Template 404 by id/kind; target via `findVisibleProjectRef`; build OUTSIDE the tx with `instantiateTemplate(tmpl, uid, a.due || isoDay(now()), null)`; land via `landInstantiation(d.data, 'task', built, { now, me: ctx.membership.member_id, project: proj.id, actId: () => uid('a'), nextKey })` INSIDE ONE writeDoc — landInstantiation pushes the task, computes `order = maxOrder + 1`, and writes the `'created'` activity row itself (byte-parity with the UI path, one tx, one entry). `nextKey` replicates create_task's `${proj.key}-<i>` walk from 100; omitted when the project has no key (falls back to the row id, landInstantiation's own rule). The writeDoc tx already runs normalizeTemplatesData — D-14 by sanitizer silence, no second validator. Subtask `dueOffsetDays` resolve against the `due` arg (or today).
- **create_project_from_template** (TPL-03, D-126-9): `write: true`, minimal schema `{ template req, name? (max 120), key? (create_project's key re) }`. Key derivation is create_project's exact algorithm (letters from the explicit name or template name, candidates 4/3/5 chars, `PRJ`/`PRJn` fallback, uniqueness against the used set; explicit key collision refuses) injected as instantiateTemplate's keyFn. Project branch lands via `landInstantiation(d.data, 'project', built, { now, me, actId })`: `p.seq` seeds 200 → embedded task keys `<key>-201+`, `projOrder.unshift(p.id)`, `p.lead = me; p.members = [me]`, one `'createdProject'` activity row. `name` override mutates `built.project.name` before landing; new project carries `milestones: []` (D-14 — no synthesized milestone mapping).
- **mark_notification_read** (NTF-01, T-126-05): `write: true`, schema `{ id req }`. Ownership field `n.to` compared against `ctx.membership.member_id` (member_id space — never `ctx.user.id`); the SAME generic `Notification not found: <id>` error covers absent and foreign rows (no existence leak); a null member_id (legacy membership) refuses the mutation with the same error. Sets `n.read = true` only — no invented `readAt`.
- **send_notification** (NTF-02, D-126-8, T-126-06/07): `write: true`, schema `{ to req, type enum ['note'] def 'note', task?, project?, snippet req max 500 }`. `to` resolves via `resolveMembership` (live memberships row — dead users refuse `Unknown member` for free); `by` is FORCED to `ctx.membership.member_id` (never read from args); self-notify refused (`You cannot notify yourself`, the notifyMembers self-skip rule); row built to the minimal client contract `{ id: uid('n'), to, type: 'note', by, task, project, snippet, at, read: false }` — no `key`/`vars`/`ts` (honest agent text); the in-place refresh rule: an unread row with the same `(to, type, task, by)` refreshes `snippet` + `at` instead of pushing a duplicate (`refreshed: true` in the response). Description states the delivery honesty: "delivered in-app only; no email/push/webhook" (writeDoc runs no queueNotifEmails/enqueueWebhookDeliveries — the fan-out lives only in the doc-PUT route).
- **D-126-4 honored throughout:** zero `logActivity` calls in both notification tools; the zero-activity fixture proves `doc.data.activity` length is unchanged after every notif-tool call; the `verbs 86` pin is unmoved and zero `act.verb.*` locale keys shipped.
- **tools/list assertion** extended per commit: all 10 phase names now carried alphabetically (`create_project_from_template`, `create_task_from_template`, `list_templates`, `mark_notification_read`, `send_notification` added in this plan; the 5 plan-01 names landed in 126-01).

## Verification Results

- `node --test test/mcp.test.mjs --test-concurrency=2` — green after each task (50 → 52 → 53 pass, 0 fail, 0 skipped).
- Full suite `npm test`: **2840 tests / 2809 pass / 0 fail / 31 skipped** = wave baseline 2836/2805/31/0 + exactly this plan's 4 new tests. No contention flake fired.
- `npx prettier --check .` — green.
- Pin scanners live in-suite: `test/i18n-scan.test.mjs` + `test/activity-verbs.test.mjs` re-run standalone → 54/54 pass; `verbs 86`, `data-a 634`, `data-v 95`, `data-r 64` unchanged; zero `act.verb.*` ×5 locale additions; ×5 locales untouched.
- Grep canaries: `list_templates`, `instantiateTemplate`, `landInstantiation`, `logActivity` (still present for existing tools) all non-zero in mcp.js; NO executable `logActivity(` call inside the two notif tool bodies (extracted-body grep).
- No SQL schema change, no new dependencies (D-12).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Task 3's plan verify command replaced with an equivalent-intent check**
- **Found during:** Task 3 verification
- **Issue:** The plan's verify `! grep -cE "logActivity.*(notif|Notif)" mcp.js | grep -qv '^0$'` is unsatisfiable as written: the D-126-4 compliance comment itself ("D-126-4: NO logActivity — notifs are not activity.") matches the pattern. Any documentation of the rule trips the grep — the same class as wave-1's DEFAULT_PREFS hand-mirror (precedent recorded in 126-01-SUMMARY).
- **Fix:** Replaced with the strongest equivalent checks: (a) extracted the exact `mark_notification_read:` → `list_notifications:` body range and asserted zero `logActivity(` executable calls inside it; (b) the zero-activity fixture already proves behavior end-to-end in-suite (activity length unchanged across every notif call).
- **Files modified:** none (verification-path substitution only)
- **Commit:** n/a (verify command, not code)

### Observations (not deviations)

- The plan's Task 2 prose says landInstantiation "sets key `<proj.key>-<seq>`" for the task branch; its actual contract for `kind: 'task'` is `opts.nextKey()` else `tk.id`. To get create_task-parity keys (`${proj.key}-<i>` from 100) the tool passes `nextKey` explicitly — this is what makes the must-have's byte-parity true, within the plan's stated intent.
- The plan's private-project fixture ("the key owner isn't a member of") is unreachable with the owner key: ROLE_RANK admin/owner exempts. The refusal is proven with the member-role mate key (`viewMateKey` from the 126-01 fixture) — the plan's intent (findVisibleProjectRef gate) fully covered.
- The plan's fixture text "row visible in the second member's REST doc fetch" is proven via the second member's `list_notifications` MCP call instead of a raw REST doc fetch — the visibility-plus-attribution intent (recipient sees `by` = owner member_id) is fully covered.
- Task 2 test juggling: the first run failed on two test-side bugs (missing required `template` arg in two calls; owner key used for the private-refusal cell) — fixed in-test, no product code touched.

## Known Stubs

None — every tool is fully wired (no placeholder returns, no unwired data paths).

## Threat Model Mitigations Applied

| Threat | Mitigation | Proof |
| ------ | ---------- | ----- |
| T-126-05 cross-recipient notif tampering | `n.to === ctx.membership.member_id` + identical generic not-found error | cross-recipient fixture: foreign and absent rows indistinguishable, foreign row untouched |
| T-126-06 send_notification `by` spoofing | `by` forced to `ctx.membership.member_id`, never from args | fixture: recipient sees `by` = owner member_id; no arg can set it |
| T-126-07 dead-member elevation | `resolveMembership` requires a live memberships row | `ghost@test.local` refused `Unknown member` |
| T-126-08 template instantiation repudiation | one tx, one logActivity-equivalent row via landInstantiation, existing verbs only | one-new-activity-row fixtures asserting verb `'created'` / `'createdProject'`, `by` in member_id space |
| T-126-SC package legitimacy | n/a — zero new dependencies (D-12) | — |

## Self-Check: PASSED

- Files exist: mcp.js (5 new TOOLS entries + isoDay helper + builders import), test/mcp.test.mjs (extended tools/list assertion + 4 new tests + memberIdOf helper). Verified via suite run.
- Commits exist: 1d50fd72, 20758af7, 312608e9 — verified via `git log --oneline af28d9c3..HEAD`.
- `git rev-list --count af28d9c3..HEAD` = 3 = `commits:`.
