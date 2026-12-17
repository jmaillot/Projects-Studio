---
phase: "186"
slug: "doc-put-merge-integrity"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-15"
---

# Phase 186 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (Node built-in test runner, plain `.mjs`, Node v24.21.0) |
| **Config file** | none — conventions in `test/helpers/server.mjs` and existing `test/*.test.mjs` |
| **Quick run command** | `cd /home/jmaillot/Projects/Projects-Studio && node --test test/doc-put-merge-integrity.test.mjs` |
| **Full suite command** | `cd /home/jmaillot/Projects/Projects-Studio && npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Estimated runtime** | ~60–90 seconds for the phase quick file; full suite ~4–8 minutes under `--test-concurrency=2` (server-boot suites) |

---

## Sampling Rate

- **After every task commit:** Run `cd /home/jmaillot/Projects/Projects-Studio && node --test test/doc-put-merge-integrity.test.mjs`
- **After every plan wave:** Run `cd /home/jmaillot/Projects/Projects-Studio && npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~90 seconds (quick file)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 186-01 T1 | 01 | 1 | MED-04 | T-186-01 / T-186-02 / T-186-03 / T-186-04 | doc-PUT cannot forge notification sender attribution: new rows coerced to actor `member_id`, invalid `to` dropped, stored rows pin attribution/content (only `read` toggles), rewrite precedes the `newNotifs` fan-out diff | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs` (cells `Red-MED-04` / `Red-MED-04b` / `Red-MED-04-control`) | ✅ (new file, T1) | ✅ green |
| 186-01 T2 | 01 | 1 | MED-04 | T-186-01 | forged-`by` fixtures reworked to real second actor sessions (INTENTIONAL CONTRACT UPDATE); MCP `note` rows + reminder rows stay green | integration | `node --test test/push-server.test.mjs test/notif-i18n.test.mjs test/digest.test.mjs test/email-outbox.test.mjs test/doc-put-merge-integrity.test.mjs test/mcp.test.mjs test/due-reminders.test.mjs` | ✅ | ✅ green |
| 186-02 T1 | 02 | 2 | LOW-01 | T-186-05 | plain-member project lead doc-PUT cannot flip `allowInviteGuests` (admin-rank clamp in the merge project loop) | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs test/invite-hierarchy.test.mjs test/visibility-team.test.mjs` | ✅ / ❌ W0 | ✅ green |
| 186-02 T2 | 02 | 2 | LOW-02 | T-186-06 | guest scope is transition-scoped: doc-PUT cannot widen a guest beyond one project or empty their last project; scoped refusals `inviteGuestProjectSingle` / `inviteGuestProjectRequired` | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs test/invite-hierarchy.test.mjs test/perm.test.mjs` | ✅ / ❌ W0 | ✅ green |
| 186-03 T1 | 03 | 3 | LOW-03 | T-186-09 / T-186-10 | upload ids are workspace-tagged at mint; merge gate drops/holds foreign-workspace file rows (`fileNotOwned` refusal) | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs` (cells `Red-LOW-03a/b/c` family) | ✅ / ❌ W0 | ✅ green |
| 186-03 T2 | 03 | 3 | LOW-03 | T-186-11 / T-186-12 | `serveFileBinary` 404s cross-workspace reads; PUT unlink guard cannot delete another workspace's binary | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs test/upload.test.mjs test/privacy.test.mjs test/file-route-ordering.test.mjs` | ✅ / ❌ W0 | ✅ green |
| 186-03 T3 | 03 | 3 | LOW-03 | T-186-09 | `err.fileNotOwned` present in all five locale catalogues (en/fr/es/de/nl) + full LOW-03 regression + format gate | integration | `node --test test/doc-put-merge-integrity.test.mjs test/i18n-core-features.test.mjs test/error-codes.test.mjs test/upload.test.mjs test/privacy.test.mjs test/file-route-ordering.test.mjs test/db-adapter.test.mjs test/backup-export.test.mjs` + `npm run format:check` | ✅ | ✅ green |
| 186-04 T1 | 04 | 4 | LOW-01 / LOW-02 (docs) | T-186-05 / T-186-06 | EN/FR wiki `members-roles.md` lockstep: guest one-project scope on every write path + admin-only `allowInviteGuests` | docs + wiki tests | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 186-04 T2 | 04 | 4 | MED-04 (docs) | T-186-01 | EN/FR wiki `notifications-inbox.md` lockstep: server-derived notification sender attribution | docs + wiki tests | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 186-04 T3 | 04 | 4 | all (gate) | T-186-01..T-186-12 | phase gate: full suite + `npm run format:check` + wiki trio green | full suite | `npm test` + `npm run format:check` + `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 186-05 T1 | 05 | 5 | LOW-02 (CR-01/CR-02 gap closure) | T-186-15 | fixed-point guest-scope re-validation plus cloned full-subtree restore | integration | `node --test test/doc-put-merge-integrity.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/doc-put-merge-integrity.test.mjs` — new real-server suite (created in plan 186-01 Task 1) with `Red-MED-04` / `Red-MED-04b` cells and the module-level shared harness for plans 186-02/03
- [x] Fixture reworks in `test/push-server.test.mjs`, `test/notif-i18n.test.mjs`, `test/digest.test.mjs`, `test/email-outbox.test.mjs` (INTENTIONAL CONTRACT UPDATE — real second actor sessions)
- [x] No framework install needed — Node built-in `node:test` covers all phase requirements

---

## Manual-Only Verifications

All phase behaviors have automated verification.
---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 186s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (phase 190 campaign-close reconciliation)

---

## Validation Audit 2026-12-16

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audit context: state A — VALIDATION.md was seeded at plan time with eight map rows `⬜ pending` (the two 186-01 rows were already green). After execution of plans 186-01..186-04 and the 186-05 gap closure (CR-01/CR-02), the targeted suite `node --test test/doc-put-merge-integrity.test.mjs` ran green (20 tests / 20 pass / 0 fail, exit 0) during the phase-190 campaign-close reconciliation, including the `Red-LOW-02g [T-186-15]` and extended `Red-LOW-02d` gap-closure cells. The 186-05 re-verification score from `186-VERIFICATION.md` (40/40 truths) and the wiki trio green result (34/34, exit 0) are recorded. All per-task statuses flipped to `✅ green`, the `186-05 T1` gap-closure row appended, Sign-Off boxes ticked, frontmatter flipped to validated.
