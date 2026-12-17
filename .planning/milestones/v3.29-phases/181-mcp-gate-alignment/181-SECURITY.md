---
phase: "181"
slug: "mcp-gate-alignment"
status: verified
threats_open: 0
asvs_level: 1
created: 2026-12-14
---

# Phase 181 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| MCP caller → project authority | MCP agents act as users with the same authority limits as REST; project-level writes must not exceed what the caller can see/manage | Caller identity + project ref → write authorization |
| hidden private project ↔ nonexistent | A hidden project must be indistinguishable from a nonexistent one across every MCP read/write path (no existence oracle) | Refusal shapes |
| MCP task/comment writes → content tiers | The `projectPermFor` tier contract (REST) must gate every MCP content write, on the STORED parent, not caller-supplied refs | Tier ladder → mutation permission |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-181-01 | EoP | mcp.js update_project raw lookup | high | mitigate | findVisibleProjectRef pre-transaction + requireProjectManager for lead/teams; raw-lookup grep = 0 | closed |
| T-181-02 | EoP | archive/restore_project raw lookups | high | mitigate | archive gated; restore has locate→canRead→archived-check→manager path (findVisibleProjectRef not widened) | closed |
| T-181-03 | EoP/Tampering | implicit member-add on caller-chosen lead | high | mitigate | Manager gate wraps lead/teams block BEFORE resolveAssignee | closed |
| T-181-04 | Info Disclosure | distinct refusals for hidden vs nonexistent | medium | mitigate | Identical `Project not found: <ref>` text pinned by Red-A cells | closed |
| T-181-05 | Tampering | over-refusal regressions | medium | mitigate | Positive cells for owner/admin/manager/non-manager-name-only | closed |
| T-181-06 | DoS | refusal loops vs 60/min limiter in tests | low | accept | Test-only; limiter behavior correct | closed (accepted) |
| T-181-07 | EoP | create/update/move_task missing tier check | medium | mitigate | requireProjectPerm 'Can edit' after visibility, before mutation | closed |
| T-181-08 | EoP | add/delete_comment missing tier check | medium | mitigate | requireProjectPerm 'Can comment' on stored parent; delete_comment reordered visibility→tier→ownership (WR-01 fix) | closed |
| T-181-09 | EoP | adjacent writes (subtasks/deps/batch) bypass channel | medium | mitigate | Same helper across all content writes incl. A2 sweep's 6 extras; CR-01 closed the template instantiation channel too | closed |
| T-181-10 | Tampering | stored-parent bypass via caller args | medium | mitigate | Tier check reads STORED parent (Red-C5); move reparent checks both sides | closed |
| T-181-11 | EoP | wrong team set for manager teams check | medium | mitigate | teamsOfMember ∩ p.team per REST | closed |
| T-181-12 | Repudiation | refusals invisible in audit | low | mitigate | Every refusal lands mcp.<tool>.error audit row, asserted in cells | closed |
| T-181-13 | Tampering | ladder drift mcp.js vs server.js | medium | mitigate | Injected projectPermFor dep — no second implementation; single PROJECT_PERMS literal (count=1) | closed |
| T-181-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new dependencies both plans; no installs | closed |

*Status: all closed · threats_open: 0*

> Phase 184 update (184-01, 26c7f33f): disposition items IN-01 (batch tier loop
> re-evaluation) and IN-02 (snapshot-vs-in-tx TOCTOU) are closed — see
> 181-REVIEW-DISPOSITION.md. AR-1 (T-181-06, test rate-limit budgeting) remains
> accepted — not touched by phase 184.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-1 | T-181-06 | Rate-limit interactions in tests are inherited funnel behavior; budgeted call counts suffice | plan author | 2026-12-14 |

---

## Audit Trail

### Security Audit 2026-12-14

| Metric | Count |
|--------|-------|
| Threats found | 15 |
| Closed | 15 |
| Open | 0 |

**Verification evidence (L1 grep-depth, ASVS 1):**
- Raw-lookup bypass pattern count in mcp.js = 0 (verifier, live tree)
- `requireProjectPerm` = 16 call sites, injected dep used (re-implementation grep = 0), single PROJECT_PERMS literal (count = 1)
- Deep code review found CR-01 (template bypass) + WR-01/02/03 — ALL FIXED in fix cycle (5d2cdf77, f8d2b8e7, ec844bc9, 66a73a3d), each with test cells; full suite 3706/3672/0 after fixes
- Independent verification: 6/6 must-haves, SC4 layer-wise replay claim sound (content-verified revisions 9ff475b5/00d966bc/10e85ae8)
- SEC-03 + SEC-04 both SATISFIED

**Known residuals (informational, tracked in dispositions):** IN-01 redundant batch queries, IN-02 snapshot-side TOCTOU window, IN-03 textual-only refusal parity, IN-04 test order fragility — none are boundary violations. See 181-REVIEW-DISPOSITION.md.
