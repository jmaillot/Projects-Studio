---
phase: "153"
slug: "close-out-gate-release-publication"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 153 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test suite (`npm test`) |
| **Config file** | package.json (`npm test`) |
| **Quick run command** | `node --test test/release-identity.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~minutes (full standard suite, existing concurrency) |

---

## Sampling Rate

- **Candidate prep:** Fast release-identity check, then one undisturbed `npm test` at the frozen SHA; do not rerun per task/wave. Require ≥3371 tests, ≥3339 passes, 0 failures/cancellations/todos, exit 0, and ≤32 legacy skips plus only the named default-off WAL trace skip, after inventory reconciliation.
- **Serial follow-up:** Independent five-row WAL witness → wiki byte parity → one default 10× zero-retry browser gate → explicit hygiene and diff audit → blocking human approval → exact dual-CI/GHCR proof.
- **Before `/gsd-verify-work`:** Require ledger proof of all local and remote checks for the exact released SHA; consult the original evidence, not reruns.
- **Feedback latency:** Full suite and browser gates run at normal configured limits; remote checks wait for the two original CI runs. Pending or unavailable evidence cannot pass.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 153-01-01 | 01 | 1 | FLK-01, FLK-02, STO-02 | T-153-01, T-153-02 | Freeze release, preserve first red, compare actual named skip multiset | Integration | `node --test test/release-identity.test.mjs`; `npm test`; `gh run view 47521561058 --repo jmaillot/Projects-Studio --job "$baseline_build_job" --log` for baseline inventory | ✅ | ⬜ pending |
| 153-01-02 | 01 | 1 | STO-01, STO-02 | T-153-02 | New witness writes only to owned scratch; historical trace stays immutable | Two-process control | `W1=.planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl; W2=.planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs-concurrency2.jsonl; test -s "$W1" && test "$(wc -l < "$W1")" -eq 24 && test -s "$W2" && test "$(wc -l < "$W2")" -eq 20 && git diff --exit-code "$candidate" -- "$W1" "$W2"`; `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs >"$SCRATCH/tap.log" 2>&1`; inline Node five-row assertions in 153-01-PLAN.md | ✅ | ⬜ pending |
| 153-02-01 | 02 | 2 | WUX-01, WUX-02 | T-153-03, T-153-04 | Owned loopback, fixed literal byte changes only | HTTP/Playwright | `REPLAY=1 bash "$render_gate" before "$capture" && bash "$render_gate" compare "$capture"`; `npm run build && npm run e2e:wiki` | Phase 145 collector exists; scratch adaptation in task | ⬜ pending |
| 153-02-02 | 02 | 2 | STO-02, SC-3 | T-153-SC | Lock and pinned values unchanged, no DDL | Contracts/diff audit | `npm run lint && npm run format:check && npm run i18n:scan && node --test test/release-identity.test.mjs test/wiki-validation-137.test.mjs test/oidc-docs.test.mjs`; `git diff --name-status "$phase_entry" "$candidate" -- . ':!.planning'`; `git diff --name-status "$milestone_anchor" "$candidate" -- . ':!.planning'`; inline Node lock/map assertions and invariant diff in 153-02-PLAN.md | ✅ | ⬜ pending |
| 153-03-01 | 03 | 3 | SC-4 | T-153-05 | Human authorizes exact SHA/tag/range, fail closed | Read-only preflight + human authorization | `git ls-remote origin refs/heads/main refs/tags/v3.22 'refs/tags/v3.22^{}' && git merge-base --is-ancestor "$approved_remote_main" "$candidate"` | ✅ | ⬜ pending |
| 153-03-02 | 03 | 3 | SC-4, all six integrated | T-153-05, T-153-06, T-153-07 | Atomic approved write; distinct exact-SHA CI events and immutable provenance | Remote CI/registry | `git ls-remote origin refs/heads/main refs/tags/v3.22 'refs/tags/v3.22^{}'`; `gh run list --repo jmaillot/Projects-Studio --workflow ci.yml --commit "$candidate" --event push --json databaseId,attempt,headSha,headBranch,event,status,conclusion,url,createdAt`; first-attempt job/log checks in 153-03-PLAN.md; `docker buildx imagetools inspect "ghcr.io/jmaillot/projects-studio@$digest" --format '{{json .Image}}'` | ✅ | ⬜ pending |
| 153-03-03 | 03 | 3 | FLK-02, STO-02, SC-4 | T-153-06 | No later push; preserved dispositions and local audit handoff | Evidence/docs | `git diff --exit-code "$candidate" -- . ':!.planning'`; `grep -F 'isolated-result-unknown' .planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md`; `grep -F 'GSD_WAL_TRACE' .planning/ROADMAP.md` | Ledger created by 153-01-01 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.* (No new test files — this phase runs the existing suite and fences on the combined candidate tree.)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Release publication approval (tag + GHCR push) | SC-4 | Only the owner can approve the exact irreversible SHA/tag/range and effects | Present local green evidence, exact SHA and tag, approved ref range and expected jobs. Disclose likely `latest`-only and possible GHCR publication before CI finishes. Get `approve <full candidate SHA> v3.22` or hold. Actual CI URLs and digest are verified only after the authorized atomic push. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency within full-suite budget
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
