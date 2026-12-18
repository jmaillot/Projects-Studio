---
phase: "191"
slug: "postgresql-transaction-semantics"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-18"
---

# Phase 191 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| application code → PostgreSQL transaction client | module-level `db.get/run/all` calls inside `db.tx` must join the checked-out transaction client; concurrent tx bodies must never cross-route or interleave | SQL statements, bound parameters, transaction state |
| workspace member → doc-PUT route | concurrent same-revision writers race on the workspace row; the revision predicate is the authoritative guard, not the in-process JS compare | revision integer, workspace document JSON, client-supplied task/project ids |
| doc-PUT winner path → search/webhook/email claims | losing or stale writers must not apply `syncTaskFts`, webhook delivery, or email outbox claims; optional helper failures must not abort the doc write | task document diff, webhook/email claim rows, dedup keys |
| npm dependency surface | plan introduces no packages — fixes use Node built-ins (`AsyncLocalStorage`) and existing `pg` | dependency manifest / lockfile |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-191-01 | Tampering | `db-adapter.mjs` `pgTx` / `pgGet` / `pgAll` / `pgRun` | high | mitigate | `pgTx` wraps `fn(scope)` in `txClient.run(handle, ...)`; module-level `pgGet`/`pgAll`/`pgRun` route through one `ambientQuery` helper resolving the ambient store or pool; live rollback cell proves a mid-tx throw rolls back module-level writes (`db-adapter.mjs:661-810`, `test/pg-tx-semantics.test.mjs`) | closed |
| T-191-02 | Tampering / Information Disclosure | `db-adapter.mjs` ambient client under concurrent transactions | high | mitigate | ambient client is an `AsyncLocalStorage` guarded handle (never a module-global variable); `pgTx` keeps the checked-out client and releases it in `finally` with `released` flipped first; concurrent-tx barrier cell + external connection prove no interleaving or cross-client routing (`db-adapter.mjs:668-675, 768, 851-852`, live cells green) | closed |
| T-191-03 | Tampering | `server.js` doc-PUT workspace update | high | mitigate | conditional `update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?`; `upd.changes === 0` reads the fresh revision and returns `workspaceChanged`; live concurrent PUT cell + UAT 3-writer cell assert one 200 / N-1 409 and stored revision R+1 (`server.js:14431-14445`) | closed |
| T-191-04 | Tampering | doc-PUT tx side-effect ordering (`syncTaskFts`, webhook/email claims) | high | mitigate | conflict branch returns null immediately after the conditional update, before `syncTaskFts`, `enqueueWebhookDeliveries`, and `queueNotifEmails`; static pin freezes ordering and UAT stale-replay cell confirms doc/revision/projection/webhook/email claim rows unchanged (`server.js:14437-14483`, `test/static-db-audit.test.mjs`) | closed |
| T-191-05 | Tampering | doc write + `syncTaskFts` commit domains | high | mitigate | module-level doc writes ride the 191-01 ambient tx client so doc update and `syncTaskFts(scope, ...)` share the checked-out client; forced-throw live cell asserts doc/revision unchanged and zero projection rows, non-throwing twin commits both together (`test/pg-tx-semantics.test.mjs`) | closed |
| T-191-SC | Tampering | npm/pip/cargo package installs | high | mitigate | no package install or dependency change occurs in this phase — fixes use Node built-ins and existing `pg`; runtime dependencies stay pinned to `{ @office-kit/xlsx, pg, web-push }` (`test/db-adapter.test.mjs`) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

*Accepted risks do not resurface in future audit runs.*

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-18 | 6 | 6 | 0 | gsd-secure-phase (L1 grep verification, ASVS L1 short-circuit — register authored at plan time; mitigations confirmed by 191-VERIFICATION.md and live-PG UAT) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-18
