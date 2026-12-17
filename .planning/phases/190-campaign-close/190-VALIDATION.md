---
phase: "190"
slug: "campaign-close"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-16"
---

# Phase 190 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Scope is the 8-plan close: 190-01 ledger/bookkeeping, 190-02 F15, 190-03 F17, 190-04 188 WR-01/02/03 + D-08 UI, 190-05 validation flips + disposition reconciliation, 190-06 semgrep re-sweep evidence, 190-07 release identity + integrated gate + verification, 190-08 audit/bookkeeping + release tag/publish.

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

*Existing `node:test` infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Release tag + remote publish | Campaign close | Requires remote GitHub Actions run | Run `git tag -a v3.30.0 -m "..." <sha> && git push origin v3.30.0`; confirm `gh run list --repo jmaillot/Projects-Studio --limit 1` shows docker-publish success |
| Milestone audit content review | Campaign close | Human-reviewable evidence accounting | Read `.planning/v3.30-MILESTONE-AUDIT.md` against the 20-row ledger and gate/semgrep evidence |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
