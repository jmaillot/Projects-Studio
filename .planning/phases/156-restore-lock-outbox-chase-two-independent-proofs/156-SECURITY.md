---
phase: "156"
slug: "restore-lock-outbox-chase-two-independent-proofs"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-06"
---

# Phase 156 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Private fixture processes and DB → tracked evidence | Treat output as untrusted; retain allowlisted linkage only | Diagnostic captures, fixture identifiers |
| Archive and runtime outputs → route authorization | Neither untrusted output nor sign-off without evidence can authorize a fix | Attempt ledger rows, route decisions |
| Overwrite route → destructive lifecycle → DB and outbox | Existing permissions, holder CAS and eligible recipients preserved | Restore run rows, email outbox claims |
| Candidate/test launcher → disposable PG | Matrix schema operations may only reach the owned scratch DB | PG connections, qualification evidence |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-156-01 | I | capture artifacts | high | mitigate | `assertRedacted` (capture-lock.mjs:58) enforces redaction patterns on every persisted evidence row (driver.mjs:547, 591, 688, 692); identifiers hashed via `hashId` | closed |
| T-156-02 | T/D | observer and process launcher | high | mitigate | Owned disposable fixtures, read-only indexed queries, non-mutating marker overlay, fixed argv, identity-checked teardown; observer disturbance fails closed | closed |
| T-156-SC | T | dependencies | low | accept | No package installations or pin changes during the phase | closed |
| T-156-03 | S/T/R | attempts ledger and 156-ROUTE.md | high | mitigate | Evidence and owner decisions bound to exact boundary/process/fixture/commit; `DECISIONS_AUDIT_OK` re-verified; sha256 digests in ledger (attempts.jsonl) | closed |
| T-156-04 | E/T/D | server.js overwrite, lock and outbox | high | mitigate | Diff `91f0fc8f..HEAD` confirmed lock path untouched (claimRestoreLock/releaseRestoreLock preserved); no force-release, no broadened recipient set, MAILER.enabled gate and DR skip preserved | closed |
| T-156-05 | I/T | disposable matrix and evidence | high | mitigate | Owned disposable Postgres (`postgres:17-alpine`, loopback :5433, removed after); DSN never persisted; actual PG execution recorded separately from skips | closed |
| T-156-06 | R/T | proof and candidate promotion | high | mitigate | Qualification gate run ONCE at exact candidate `67670df1`, exit 0, 116/116 pass; distinct correction-only hashes; oracle unchanged before promotion | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| T-156-SC | T-156-SC | No package intake or pin moves — dependency surface unchanged | Owner (plan-time disposition) | 2026-12-06 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-06 | 7 | 7 | 0 | gsd-security-auditor (L1 grep-depth, inline via verify:post hook) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-06
