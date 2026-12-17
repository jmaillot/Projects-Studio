# Requirements: Projects Studio — v3.30 SEC-06+ Medium/Low Campaign

**Defined:** 2026-12-15
**Core Value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.
**Evidence base:** security audit `projects-studio-run-1` (source `bbcac375`) — `~/security-audit-skill/Projects-Studio/run-1/` (`REPORT.md`, `FINDINGS-DETAIL.md`). v3.29 closed the 5 highs + residuals; this milestone closes the remaining confirmed medium/low pool.

## Milestone Requirements

Requirements for v3.30. Each maps to roadmap phases. Every fix ships with a regression test that fails without the fix. Campaign close condition: zero confirmed findings left open.

### MCP residual gates (SEC-06)

- [x] **MED-01** (`mcp.js:authenticate.archived-workspace-gate-missing`): MCP bearer keys lose full read/write on an archived workspace — the REST funnel freezes it for the same member; MCP enforces the same archived-workspace gate.
- [x] **MED-02** (`mcp.js:list_activity.raw-doc-projections-skip-redactdoc`): `list_activity`, `list_notifications`, `list_labels` stop disclosing hidden-private-project rows — projections run the same redaction the browser read path applies (redactDoc parity).
- [x] **MED-03** (`mcp.js:sessions.initialize-keeps-workspace-document`): the session registry stops retaining full workspace-document copies per initialize and gains a session/API-key cap — bounded memory posture, owner-confirmed fix (not accept).

### doc-PUT + merge integrity (SEC-07)

- [x] **MED-04** (`server.js:docFromClient.notif-attribution-forgery`): a client doc-PUT cannot forge notification attribution (sender/origin fields are server-derived, not client-trusted).
- [x] **LOW-01** (`server.js/mergeClientDoc/allowInviteGuests-docput-lead-bypass`): a doc-PUT cannot flip `allowInviteGuests` to bypass the lead gate.
- [x] **LOW-02** (`server.js/mergeClientDoc/guest-scope-docput-bypass`): a guest cannot widen its scope through a doc-PUT merge.
- [x] **LOW-03** (`server.js/mergeClientDoc/data.files-foreign-file-id`): `data.files` merge rejects foreign file ids (uploads stay owned by their uploader's workspace).

### Auth surfaces (SEC-08)

- [x] **MED-05** (`server.js:handleApi.login-throttle-key-email+scryptSync`): login throttle keys on the resolved account (not attacker-chosen email string) and the scrypt work does not amplify the unauthenticated DoS surface.
- [x] **MED-06** (`projects-studio/server.js:stampInstanceAdmin/unverified-email-operator`): the armed-boot operator stamp does not promote an unverified ADMIN_EMAIL address — verification precedes promotion.
- [x] **LOW-04** (`totp.js:recoveryCodes.32bit-unsalted-sha256`): recovery codes are stored salted (per-code salt or modern KDF), not bare 32-bit-entropy unsalted sha256.

### Push + email hygiene (SEC-09)

- [x] **MED-07** (`server.js:sendPushFor.push-test-route-unbounded-held-send`): the push test route cannot trigger an unbounded held-send fan-out (cap or hold-release discipline).
- [x] **MED-08** (`server.js:sendPushFor.forged-notif-sender-spoof`): notification sender identity is server-derived — a member cannot spoof another actor as the notif sender.
- [x] **LOW-05** (`server.js/sendPushFor/status-oracle-via-row-deletion`): push status is not observable via row-deletion races (no existence oracle).
- [x] **LOW-06** (`server.js:sendPushFor.unbounded-await-in-response`): push fan-out is not awaited unboundedly inside the request response (bounded/fire-and-forget with error capture).
- [x] **LOW-07** (`server.js/pushEndpointOk/no-resolved-ip-screening`): `pushEndpointOk` screens the resolved endpoint IP (no loopback/private-network exfil via attacker-supplied endpoints).
- [x] **LOW-08** (`server.js:deliverEmail.stale-queued-email-claim`): stale queued-email claims cannot steal a row being retried by another worker (bounded claim semantics).

### Cleanup surfaces (SEC-10)

- [x] **MED-09** (`server.js:handleUpload.files-unbounded-retention`): uploaded files gain bounded retention (orphan/temp files expire; live references never expire).
- [x] **LOW-09** (`server.js:timerStart.timer-route-misses-project-perm-gate`): the timer start route enforces the same `projectPermFor` tier the REST funnel enforces.

## Future Requirements

- **Needs-validation leads**: the 8 deployment-sensitive leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) stay parked — owner-side deployment observations or a PostgreSQL-capable environment required.

## Out of Scope

| Feature | Reason |
|---------|--------|
| The 8 `needs-validation` leads | Blocked on owner-side deployment observations; not fixable from source alone |
| PostgreSQL transaction-semantics regression harness (pg-matrix) | Belongs to the needs-validation leads |
| Architectural rework beyond the session-registry fix (MED-03) | Owner confirmed fix-scoped, not redesign |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SEC-06 (MED-01..03) | 185 | Complete |
| MED-01 | 185 | Complete |
| MED-02 | 185 | Complete |
| MED-03 | 185 | Complete |
| SEC-07 (MED-04, LOW-01..03) | 186 | Complete |
| SEC-08 (MED-05..06, LOW-04) | 187 | Complete |
| SEC-09 (MED-07..08, LOW-05..08) | 188 | Complete |
| MED-07 | 188 | Complete |
| MED-08 | 188 | Complete |
| LOW-05 | 188 | Complete |
| LOW-06 | 188 | Complete |
| LOW-07 | 188 | Complete |
| LOW-08 | 188 | Complete |
| SEC-10 (MED-09, LOW-09) | 189 | Complete |
| MED-09 | 189 | Complete |
| LOW-09 | 189 | Complete |
| Campaign close | 190 | Complete |

**Gap-closure note (phase 190, v3.30.1):** 190-VERIFICATION returned gaps_found 33/36 and 190-REVIEW opened 7 findings (CR-01, CR-02, WR-01..03, IN-01..02); all seven are fixed by plans 190-09..190-12 (see 190-REVIEW-DISPOSITION.md), bookkeeping reconciled by 190-13, and the fix surface ships as release v3.30.1 (plan 190-14).

**Gap-closure note (phase 190, v3.30.2):** 190-REVIEW round 2 opened 8 findings (CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06); all eight are fixed red-first by plans 190-15, 190-16 and 190-18 (see 190-REVIEW-DISPOSITION.md, 0 open / 15 fixed), bookkeeping reconciled by 190-17, and the fix surface ships as release v3.30.2.

**Ledger mapping note (phase 190, 20 rows = 10 audit-medium + 10 audit-low):** Requirement IDs are stable and not renumbered — the campaign labels were assigned by campaign sequence, not audit severity. MED-08 corresponds to the audit finding at **low** severity, and LOW-04 corresponds to the audit finding at **medium** severity; the two phase-190 ledger rows F15 (audit medium) and F17 (audit low) live in `.planning/v3.30-MILESTONE-AUDIT.md` alongside the 18 MED/LOW rows. Audit severity is recorded in the ledger and this note only — never by renaming an ID.
