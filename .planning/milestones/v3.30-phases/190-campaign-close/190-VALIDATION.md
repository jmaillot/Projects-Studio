---
phase: "190"
slug: "campaign-close"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-16"
---

# Phase 190 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Scope is the 8-plan close: 190-01 ledger/bookkeeping, 190-02 F15, 190-03 F17, 190-04 188 WR-01/02/03 + D-08 UI, 190-05 validation flips + disposition reconciliation, 190-06 semgrep re-sweep evidence, 190-07 release identity + integrated gate + verification, 190-08 audit/bookkeeping + release tag/publish.
> Gap-closure wave: 190-09 CR-02+WR-01, 190-10 WR-03+IN-01, 190-11 CR-01+IN-02, 190-12 WR-02, 190-13 closure records, 190-14 v3.30.1 release. Review round 2 (v3.30.2): 190-15 member-route authority repairs, 190-16 IN-03 tx-scope + IN-05 restore-runs visibility, 190-18 CR-05 restore own-run visibility + IN-06 SSO group-sync tx scope, 190-17 v3.30.2 release.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node built-in `node:test` (Node v24; project engine >=24) |
| **Config file** | none — `package.json` script `test` defines the run |
| **Quick run command** | `node --test test/<target>.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Estimated runtime** | ~120-300 seconds (full suite 3809 tests baseline) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/<target>.test.mjs`
- **After every plan wave:** Run `npm test` (full gate is run once at the measured candidate in 190-07)
- **Before `/gsd-verify-work`:** Full suite must be green (`npm test`, fail 0)
- **Max feedback latency:** 120 seconds (targeted quick runs)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 190-01-01 | 01 | 1 | Campaign close | T-190-01 | 20-row disposition ledger authored in `.planning/v3.30-MILESTONE-AUDIT.md` (10 audit-medium + 10 audit-low, stable IDs) | docs/audit | grep/awk assertions on ledger rows, severity note and placeholder sections | ❌ W0 | ⬜ pending |
| 190-01-02 | 01 | 1 | Campaign close | T-190-02 | Stale REQUIREMENTS bookkeeping fixed in place (MED-05, SEC-07) with mapping note; Campaign close row left unflipped | docs/audit | grep/awk assertions on `.planning/REQUIREMENTS.md` | ✅ Existing | ⬜ pending |
| 190-01-03 | 01 | 1 | Campaign close | T-190-02 | ROADMAP milestone blurb corrected to `10 medium + 10 low`; five Phase 186 plan checkboxes ticked; Phase 190 unchecked | docs/audit | grep/awk assertions on `.planning/ROADMAP.md` | ✅ Existing | ⬜ pending |
| 190-02-01 | 02 | 1 | Campaign close | T-190-03 / T-190-04 | F15 red-first concurrent last-owner leave with in-transaction owner guard | integration/concurrency | `node --test test/membership.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-02-02 | 02 | 1 | Campaign close | T-190-03 / T-190-04 | F15 red-first concurrent owner DELETE and PATCH demotion guards | integration/concurrency | `node --test test/membership.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-03-01 | 03 | 2 | Campaign close | T-190-05 | Shared fail-closed visibility predicate + REST unified/legacy history (F17 tracer) | integration/unit | `node --test test/backup-scheduler.test.mjs test/backup-download.test.mjs` | ❌ W0 (new module) | ⬜ pending |
| 190-03-02 | 03 | 2 | Campaign close | T-190-05 / T-190-06 | F17 on REST `/current`, rotation-preview and verify-checksum (red-first, no checksum write) | integration REST | `node --test test/backup-checksum.test.mjs test/backup-download.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-03-03 | 03 | 2 | Campaign close | T-190-05 / T-190-07 | F17 on MCP `verify_backup_checksum` and shared predicate in `list_backup_runs` (red-first) | integration MCP | `node --test test/mcp-ops.test.mjs test/backup-checksum.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-04-01 | 04 | 3 | Campaign close | T-190-08 | 188 WR-01 narrow unsubscribe in `enablePush` (red-first tracer) | unit/integration | `node --test test/browser-push.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-04-02 | 04 | 3 | Campaign close | T-190-09 / T-190-10 | 188 WR-02 in-transaction device cap + WR-03 numeric IPv6 deny-list (red-first) | unit/integration | `node --test test/push-email-hygiene.test.mjs test/webhook-ssrf.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-04-03 | 04 | 3 | Campaign close | T-190-11 | D-08 push pending state, `aria-busy` restore and `refreshPushState()` after test send | static-slice | `node --test test/settings-client.test.mjs` | ✅ Existing suite, new cells | ⬜ pending |
| 190-05-01 | 05 | 4 | Campaign close | T-190-12 / T-190-13 | 185/186/187 VALIDATION flipped to validated on live evidence; 185 + 186 disposition ledgers reconciled to zero open | docs/audit | evidence test run + frontmatter/table grep assertions | ✅ Existing | ⬜ pending |
| 190-05-02 | 05 | 4 | Campaign close | T-190-13 | 187/188/189 disposition ledgers reconciled (zero open); F15/F17 audit rows finalized with real fix SHAs (20/20 fixed) | docs/audit | grep/awk + `git cat-file -t` SHA existence assertions | ✅ Existing | ⬜ pending |
| 190-06-01 | 06 | 4 | Campaign close | T-190-14 | Whole-repo semgrep `--config auto` re-sweep raw evidence saved (JSON/err/exit) with local-CLI deviation recorded | tooling/evidence | JSON parse + scanned-path assertions on `evidence/semgrep-auto.*` | ❌ W0 evidence files | ⬜ pending |
| 190-06-02 | 06 | 4 | Campaign close | T-190-14 | Every semgrep result triaged with disposition + rationale; no escalated finding on campaign surfaces | docs/triage | row-count equality + disposition vocabulary assertions on `evidence/semgrep-triage.md` | ❌ W0 evidence file | ⬜ pending |
| 190-07-01 | 07 | 5 | Campaign close; SEC-06..SEC-10 | T-190-15 | Release identity synced to 3.30.0 (package/lock/REL-01 pin/CHANGELOG heading) + phase-189 backfill + consolidated `[3.30.0]` entry | gate | `node --test test/release-identity.test.mjs` | ✅ Existing | ⬜ pending |
| 190-07-02 | 07 | 5 | Campaign close; SEC-06..SEC-10 | T-190-16 | Single integrated gate at measured candidate (`npm test`, lint, format:check, build); `190-VERIFICATION.md` written; Campaign close row Complete; `.planning`-only commit recorded | gate | `npm test && npm run lint && npm run format:check && npm run build` + report assertions | ✅ Existing | ⬜ pending |
| 190-08-01 | 08 | 6 | Campaign close; SEC-06..SEC-10 | T-190-18 | Milestone audit sections filled from evidence; PROJECT/STATE/MILESTONES/ROADMAP updated (10 medium + 10 low, 6/6 phases, 24/24 plans, Phase 190 + 8 plan lines checked); `.planning`-only seal commit | docs/audit | grep/awk assertions on audit + bookkeeping files | ✅ Existing | ⬜ pending |
| 190-08-02 | 08 | 6 | Campaign close; SEC-06..SEC-10 | T-190-17 | `main` pushed; annotated `v3.30.0` tag by explicit seal SHA; remote tag matches; `docker-publish` job success recorded in audit | release | `git cat-file -t v3.30.0`, `git rev-parse v3.30.0^{commit}`, `git ls-remote --tags origin v3.30.0`, `gh run list --repo jmaillot/Projects-Studio` | ✅ Existing | ⬜ pending |
| 190-09-01 | 09 | 1 | Campaign close | T-190-19 | CR-02: F15 leave-route tx takes the pg workspace row lock and re-reads the actor membership role in-tx; WR-01: `updateDoc` accepts a tx scope with post-commit `MCP.emit` (red-first static contract cell) | integration/static | `node --test test/membership.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-09-02 | 09 | 1 | Campaign close | T-190-19 | CR-02: F15 DELETE + PATCH tx take the pg row lock, re-read target/actor roles in-tx, gate owner-count guards on fresh roles; combined leave→member slice pins 3 locks / ≥5 re-reads / 3 scoped updateDoc / 3 post-tx emits | integration/static | `node --test test/membership.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-10-01 | 10 | 1 | Campaign close | T-190-22 | WR-03: `deniedIp` denies IPv4-translated `::ffff:0:10.0.0.1`, Teredo `2001::1` and local-use NAT64 `64:ff9b:1::a00:1` (red-first deny-matrix extension) | unit | `node --test test/webhook-ssrf.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-10-02 | 10 | 1 | Campaign close | T-190-23 | IN-01: `A.pushTest` extracts and guards its own `el.dataset.id` before the pending-state try (red-first static-slice assertions on the D-08 cell) | static-slice | `node --test test/settings-client.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-11-01 | 11 | 2 | Campaign close | T-190-20 | CR-01: MCP `get_backup_status` applies the shared per-run visibility predicate — keyed idle on an invisible foreign run (red-first child-server leak cell) | integration MCP | `node --test test/mcp-ops.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-11-02 | 11 | 2 | Campaign close | T-190-21 | IN-02: legacy task-history `succeededAsc` filtered through `visibleRows` — a hidden foreign succeeded run never shifts a visible run's `keptPosition` (red-first) | integration | `node --test test/backup-scheduler.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-12-01 | 12 | 3 | Campaign close | T-190-24 | WR-02: restore preview refuses a foreign-workspace run with the keyed 404 (no oracle), serves a real member and the admin, fails closed on unparseable scope; source-param/resolution suites grant membership across preview-selection matrices | integration | `node --test test/restore-preview.test.mjs test/restore-source-param.test.mjs test/restore-source-resolution.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-12-02 | 12 | 3 | Campaign close | T-190-24 | WR-02: backup download refuses a foreign-workspace run with the keyed 404 and streams for a real member/admin; restore stat refuses invisibly with the same keyed 404 (admin reaches `restoreSourceNotMirrored`) | integration | `node --test test/backup-download.test.mjs test/restore-stat.test.mjs test/restore-source-param.test.mjs test/restore-source-resolution.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-12-03 | 12 | 3 | Campaign close | T-190-24 | WR-02: restore backups list drops foreign-workspace and unparseable-scope rows for a non-member restore operator (admin sees all, no `scope` key in payload) | integration | `node --test test/backup-routes.test.mjs test/restore-source-param.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-13-01 | 13 | 4 | Campaign close | T-190-25 | Disposition ledger `190-REVIEW-DISPOSITION.md` flipped to 0 open / 7 fixed with real fix SHAs + regression cell names | docs/audit | disposition ledger gate `disposition ledger closed: open 0, fixed 7` | ✅ Existing | ✅ green |
| 190-13-02 | 13 | 4 | Campaign close | T-190-25 | Milestone audit `## Gap-Closure Addendum (v3.30.1)` appended and REQUIREMENTS Campaign close row reconciled | docs/audit | audit addendum and requirements reconciled | ✅ Existing | ✅ green |
| 190-13-03 | 13 | 4 | Campaign close | T-190-25 | STATE/ROADMAP/PROJECT/MILESTONES set to the truthful in-progress gap-closure position | docs/audit | closure records reconciled | ✅ Existing | ✅ green |
| 190-14-01 | 14 | 5 | Campaign close | T-190-26 | Release identity synced to 3.30.1 red-first (package/lock root/lock packages[""]/REL-01 pin/CHANGELOG first heading) | gate | `node --test test/release-identity.test.mjs` | ✅ Existing | ✅ green |
| 190-14-02 | 14 | 5 | Campaign close | T-190-26 / T-190-27 | Integrated gate at the clean candidate; `main` pushed; annotated `v3.30.1` tag by explicit candidate SHA; remote tag matches; `docker-publish` job conclusion observed via `gh run view` and recorded in the audit | release | `v3.30.1 release verified` release gate + tag/remote/gh checks | ✅ Existing | ✅ green |
| 190-15-01 | 15 | 1 | Campaign close | T-190-28 / T-190-29 | CR-03/CR-04: member DELETE/PATCH re-enforce the admin rank in-tx on the fresh actor (keyed adminOnly 403) and keep the synthetic super-access actor across leave/DELETE/PATCH; red-first super-access behavioral cells | integration/static | `node --test test/super-access.test.mjs test/membership.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-15-02 | 15 | 1 | Campaign close | T-190-30 | WR-04: own-property role enum checks (Object.hasOwn on ROLE_RANK/ROLE_LABEL) + keyed 400 unknownRole + guard gate | integration/static | `node --test test/super-access.test.mjs test/membership.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-16-01 | 16 | 2 | Campaign close | T-190-31 / T-190-33 | IN-03: five pre-existing tx bodies thread the tx scope + scoped updateDoc + post-tx emit; red-first static contract suite | static/integration | `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs` | ✅ Existing suite + new file | ✅ green |
| 190-16-02 | 16 | 2 | Campaign close | T-190-32 | IN-05: restore /current and /runs apply the per-run visibility predicate; red-first behavioral cell | integration | `node --test test/restore-routes.test.mjs test/restore-created-by.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-18-01 | 18 | 3 | Campaign close | T-190-36 | CR-05: restore /current and /runs own-run visibility allowance (created_by === user.id) + /current created_by select; red-first behavioral cell `CR-05` | integration | `node --test test/restore-routes.test.mjs test/restore-created-by.test.mjs` | ✅ Existing suite, new cells | ✅ green |
| 190-18-02 | 18 | 3 | Campaign close | T-190-37 | IN-06: three SSO group-sync tx bodies (stale removal, livePair upsert, operator promotion) thread the tx scope + red-first static contract cell `IN-06` | static/integration | `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/membership.test.mjs test/groups-sso.test.mjs` | ✅ Existing suite + new cell | ✅ green |
| 190-17-01 | 17 | 4 | Campaign close | T-190-34 | Release identity synced to 3.30.2 red-first (package/lock root/lock packages[""]/REL-01 pin/CHANGELOG first heading) | gate | `node --test test/release-identity.test.mjs` | ✅ Existing | ✅ green |
| 190-17-02 | 17 | 4 | Campaign close | T-190-34 / T-190-35 | Integrated gate at the candidate; `main` pushed; explicit-SHA annotated `v3.30.2` tag; docker-publish observed; disposition 0 open / 15 fixed; audit v3.30.2 addendum + Release & Tag Facts + Publish Record; STATE/ROADMAP/PROJECT/MILESTONES/REQUIREMENTS/190-VALIDATION closure records | release/docs | `v3.30.2 release verified` release gate + tag/remote/gh checks | ✅ Existing | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] F15 red-first regression cells in `test/membership.test.mjs` — concurrent last-owner leave, owner DELETE and PATCH demotion (`190-02`)
- [ ] F17 new shared module `src/core/backup-visibility.js` plus red-first cells in `test/backup-scheduler.test.mjs`, `test/backup-download.test.mjs`, `test/backup-checksum.test.mjs`, `test/mcp-ops.test.mjs` (`190-03`)
- [ ] 188 WR-01/02/03 red-first cells in `test/browser-push.test.mjs`, `test/push-email-hygiene.test.mjs`, `test/webhook-ssrf.test.mjs` (`190-04`)
- [ ] D-08 static-slice cells in `test/settings-client.test.mjs` (`190-04`)
- [ ] Ledger scaffold `.planning/v3.30-MILESTONE-AUDIT.md` with 20 rows and placeholder sections (`190-01`)
- [ ] Evidence files `.planning/phases/190-campaign-close/evidence/semgrep-auto.{json,err,exit}` + `semgrep-triage.md` (`190-06`)
- [ ] Verification report `.planning/phases/190-campaign-close/190-VERIFICATION.md` + `## Integrated Gate` record (`190-07`)
- [ ] Release seal + tag `v3.30.0` + docker-publish confirmation recorded in `.planning/v3.30-MILESTONE-AUDIT.md` (`190-08`)

*Existing `node:test` infrastructure covers all phase requirements. The gap-closure wave introduces no new Wave 0 dependencies: 190-09..190-12 use the existing suites with red-first in-plan cells, 190-13 is docs/audit gates, and 190-14 uses the existing `release-identity` suite plus the release gate.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Release tag + remote publish | Campaign close | Requires remote GitHub Actions run | Run `git tag -a v3.30.0 -m "..." <sha> && git push origin v3.30.0`; confirm `gh run list --repo jmaillot/Projects-Studio --limit 1` shows docker-publish success |
| Release tag v3.30.1 + remote publish (gap closure) | Campaign close | Requires remote GitHub Actions run | Run `git tag -a v3.30.1 -m "..." <candidate-sha> && git push origin v3.30.1`; confirm via `gh run view <run-id> --json jobs,conclusion` that `docker-publish` succeeded |
| Release tag v3.30.2 + remote publish (review round 2) | Campaign close | Requires remote GitHub Actions run | Run `git tag -a v3.30.2 -m "..." <candidate-sha> && git push origin v3.30.2`; confirm via `gh run view <run-id> --json jobs,conclusion` that `docker-publish` succeeded |
| Milestone audit content review | Campaign close | Human-reviewable evidence accounting | Read `.planning/v3.30-MILESTONE-AUDIT.md` against the 20-row ledger and gate/semgrep evidence |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-17 in plan 190-17 — round-2 map 190-15..190-18 added; every task carries an automated verify gate, no watch-mode flags, targeted runs < 120s; integrated gate observed at the v3.30.2 release candidate.
