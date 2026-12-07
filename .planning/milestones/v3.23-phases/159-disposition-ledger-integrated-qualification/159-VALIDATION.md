---
phase: "159"
slug: "disposition-ledger-integrated-qualification"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 159 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Follows [159-RESEARCH.md § Validation Architecture](159-RESEARCH.md#validation-architecture); planned coverage is not an execution result.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Existing Node v24 `node:test`, read-only sealed-evidence audit verbs, Git and shell comparisons, installed GSD dry-run |
| **Config file** | `package.json`; no new runner, fixtures, audit driver or dependency |
| **Quick run command** | At repo root, `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-closure`; use each task's own `<automated>` block for its artifact |
| **Full suite command** | Plain local `npm test` at measured HEAD, plus separate `npm run lint`, `npm run format:check`, `npm run build` and `node --test test/db-adapter.test.mjs` |
| **Estimated runtime** | Fast checks target <30 s each; ordinary suite ~9 min per permitted launch (up to 3+2, with pause/recheck); owner review is unbounded |

## Sampling Rate

- **After every task:** Run its `<automated>` verification against the current evidence. None uses watch mode or starts the full suite.
- **After Wave 1 / before first launch:** Verify all eight dispositions and the sealed sources, then require a committed, independently reconciled skip reference and budget. A provenance blocker is not permission to launch.
- **After Wave 2 / before `/gsd-verify-work`:** Review existing gate receipts, raw hashes, skip diff, separate engine attribution, P9 receipt and owner decision. Do not relaunch the suite, a 158 campaign, or a canary for verification.
- **Continuity (8a–8c):** Wave 1 has 3/3 automated checks; Wave 2 has 3/3, including the artifact check attached to the human checkpoint. Fast checks are separate from the bounded measurement itself.

## Per-Task Verification Map

Paths and full command blocks are in the linked plans; all execution statuses are pending.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 159-01-01 | [01](159-01-PLAN.md) | 1 | QLG-01, QLG-02 / SC3 | T-159-01 | Exact-SHA contrast and fresh no-retry proof; no new launch | sealed audit | Phase 156 `driver.mjs audit-contrast --boundary FLK-05` and `audit-proof --boundary FLK-05 --batch proof-156-03-flk05` | Existing driver | ⬜ pending |
| 159-01-02 | [01](159-01-PLAN.md) | 1 | QLG-01 / SC1, QLG-02 / SC3 | T-159-01, T-159-02 | Preserve sealed routes and first reds; keep SC1 UNMET and WAL watch active | sealed audit + source review | Phase 158 `driver.mjs audit-closure`; require `CLOSURE_AUDIT_OK` | Existing driver | ⬜ pending |
| 159-01-03 | [01](159-01-PLAN.md) | 1 | QLG-02 / SC2 | T-159-02 | Committed 3+2 budget and 33 exact skip names with reasons, or explicit hold | artifact | `git diff --check` plus committed ledger budget/readiness, frozen hashes, 32-to-33 single-WAL delta and sorted `diff -u` against independent history | Existing utilities; ledger from 159-01; Phase 153 reference or recovery per plan | ⬜ pending |
| 159-02-01 | [02](159-02-PLAN.md) | 2 | QLG-02 / SC2, SC3 | T-159-03, T-159-04 | Exact HEAD, preserved attempts, no rebaseline, SQLite measured / PG cited | gate receipt | Verdict `grep -Ex`; qualified branch checks non-planning `git diff --exit-code`, measured SHA and log hash fields; reconcile actual gate evidence separately | Existing utilities; receipts from task | ⬜ pending |
| 159-02-02 | [02](159-02-PLAN.md) | 2 | P9, QLG-01 | T-159-05 | Dry-run only; verify collision paths and no phase moves | preflight | `gsd_run milestone complete v3.23 --dry-run --no-archive-phases` after runtime resolution; require dry run and empty phase move list | Installed GSD runtime | ⬜ pending |
| 159-02-03 | [02](159-02-PLAN.md) | 2 | QLG-01 / SC1 | T-159-06 | Only an attributable owner response controls closure | artifact + manual decision | `git diff --check HEAD^ HEAD --` on ledger receipt; cannot validate assent | Existing Git; receipt from task | ⬜ pending |

## Wave 0 Requirements

- **8d:** No `MISSING` command references and no Wave 0 scaffolding. Existing tools perform the checks; plan tasks produce their own ledger and receipt inputs.
- Before Wave 2, freeze the ledger fields, independent skip inventory and budget, and have private capture destinations ready. If the scratch reference is missing, use the documented read-only historical fallback; if identity cannot be recovered, hold.

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Eight complete rows, live evidence links, verbatim source fields, correct skip reasons and no lost/unclassified reds | QLG-01 / SC1, QLG-02 / SC2 and SC3 | Automation checks structure, identity or sealed artifacts; it does not establish the ledger's semantic correspondence | Compare fields, trigger text, skip conditions and red classifications to the sealed sources; check upstream paths and bytes are unchanged |
| Receipt attribution and P9 destination inspection | QLG-02 / SC2 and SC3, P9 | Verdict fields and dry-run output alone cannot establish what ran, or detect all occupied paths | Compare native exits/counters, actual SQLite cases, raw hashes, attempt order and PG citations; inspect all previewed destinations including symlinks and confirm no writes |
| One live joint owner decision | QLG-01 / SC1 | Only the owner can confirm or flag the reviewed revision | Match the ledger receipt to the actual response and reviewed commit; no response, a flag, non-qualification or P9 hold does not authorize close |

## Validation Sign-Off

- [x] 8a: All six tasks carry `<automated>` verification.
- [x] 8b: No watch mode or full gate in the fast feedback checks; verify actual latency at execution.
- [x] 8c: Both waves have continuous automated sampling.
- [x] 8d: No missing validation scaffolding references.
- [x] 8e: Phase validation artifact present.
- [ ] Record execution evidence and validate before setting `nyquist_compliant: true`.

**Approval:** pending
