---
phase: 184-campaign-residue-hardening
updated: 2026-12-15
source: REVIEW.md (0 critical / 1 medium / 2 low / 3 info)
---

# 184 Review Disposition

| ID | Severity | Disposition | Rationale |
|----|----------|-------------|-----------|
| MD-01 | medium | **fixed** | Read-path TOCTOU closed structurally: `handleLogoGet` opens with `O_RDONLY | O_NOFOLLOW`, fstats the fd, streams from the fd (never re-paths) — a race-swapped final-component symlink is refused by the kernel at open time. Auto-close (default) releases the fd on end/error. Closes AR-184-1 in 184-SECURITY.md. |
| LW-01 | low | **fixed** | All 7 task-item re-check sites re-resolve the item's LIVE project inside the tx (`tasksOf(d).find(x => x.id === t.id)?.project ?? t.project`) — a concurrent move no longer gates the old project while the write lands in the new one. |
| LW-02 | low | **fixed** | IN-02 structural pin tightened to exact equality (`=== 11`: helper definition + 10 gate sites) with an explicit comment that any new pre-tx-gated write tool must add its re-check AND extend the pin. |
| IN-01 | info | skipped | `refusedLogoReadShape`'s `'other'` branch is defensive dead code for an unclassifiable string shape — fail-closed by design (refuses the read); removing it couples the descriptor to the classifier's exhaustiveness. Same accepted trade-off class as 180 LOW-04. |
| IN-02 | info | skipped | Marker-brittle source-slice pins are the repo's established DR-slice idiom (180 precedent); behavioral race fixtures don't exist in the real-server harness. Trade-off documented in 184-01-SUMMARY.md. |
| IN-03 | info | skipped | Non-issue (reviewer confirmed DEPLOY.md wording matches implementation) — nothing to change. |

Post-fix verification: `node --test test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs test/logo-containment.test.mjs test/workspace-logo.test.mjs` — **167 pass, 0 fail**.
