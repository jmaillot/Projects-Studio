# Phase 166: Hardening & Carried Debt - Research

**Researched:** 2026-12-08
**Domain:** Server hardening (timing-safe compares, definite assignment) + documentation/seed/ledger debt reconciliation on a hand-rolled Node.js server (zero-dependency stack)
**Confidence:** HIGH — every code seam in this phase was read directly this session; no external packages involved.

## Summary

Phase 166 is a closure-only hardening/debt phase on a zero-dependency Node server (`server.js` ~14k lines, `node:test` suite). All six requirements are narrow, locally-verified edits — no new packages, no new infrastructure, no schema changes. Three of the six items are **verify-only**: MAIL_REPLY_TO is genuinely implemented ([VERIFIED: mailer.js:278-290 + 7 emission sites, lines 621/762/858/999/1149/1244/1330]), and the client `oidcMode` getter removal shipped in Phase 146 ([VERIFIED: grep census — only comment references in `src/core/api.js:231,235` and `src/pages/auth.js:92`; `test/oidc-sso.test.mjs` references are server-contract tests, no executable client refs]).

The two code edits are small but precision-sensitive. HARD-03 (timing-safe compares) touches 5 route guards at `server.js:7227-7315` — all five follow the identical pattern `if (!process.env.X_TOKEN || req.headers[...] !== process.env.X_TOKEN) return fail(res, 404, ...)`, and the codebase already contains a `timingSafeHex` precedent at `server.js:1285-1291` plus a fixed-size SHA-256 compare precedent at `server.js:8056-8067`. HARD-02 (claimsEligible) touches `server.js:4364-4381` where the variable is currently `let claimsEligible;` assigned inside a try (via `db.tx`) and as `= false` in the catch — the D-03 decision mandates a total-expression restructure, NOT a bare `= false` initializer.

The riskiest item by far is HARD-01 (driver.mjs suppress-pattern removal): the archived Phase 156 driver is digest-referenced by sealed evidence rows (`evidence/calibration.jsonl` rows carry `serverPatchNote: "SERVER_PATCH_TEMPLATE retained unapplied in driver.mjs"`), and `156-VERIFICATION.md:189` already records one post-seal hygiene precedent (159-03 repaired the driver at `370b2e09`/`7a6eb2a4` with owner confirm-close). The D-02 guard (pin pre-edit SHA, check for live seals, receipt the edit) follows that exact precedent.

**Primary recommendation:** Five tasks in dependency order — (1) D-02 guard + driver.mjs suppress-pattern removal (HARD-01), (2) claimsEligible total restructure (HARD-02), (3) shared pass-token helper wired into 5 routes (HARD-03), (4) DEPLOY.md §mailer entry + docker-compose `:latest` tag + REQUIREMENTS wording fix (DEBT-01), (5) verify-only censuses for DEBT-02/MAIL_REPLY_TO + seed status reconciliation (DEBT-03). Verify with the existing suite + lint/format; no seals or receipts except the D-02 guard.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Edit the archived Phase 156 driver in place (`.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs`): remove the `void SERVER_PATCH_TEMPLATE;` suppress-pattern (line ~923) and keep the historical referent documented (comment or pointer to 157-HISTORICAL). Reversibility: costly — digest-referenced by sealed 156 calibration evidence rows.
- **D-02 (guard):** Before editing: (a) pin pre-edit SHA, (b) verify no live audit verb seals the archived 156 driver bytes (grep diagnostics manifests / audit verbs for a driver digest of that path), (c) receipt the edit as a documented post-seal hygiene action. If a live seal is found → fall back to doc-only removal + honest SC1 gap note.
- **D-03:** Total restructure of `claimsEligible` (not bare `= false`): keep `let claimsEligible;` de-defaulted but make it the result of one total expression so every path to `if (claimsEligible)` assigns it structurally. Behavior byte-identical.
- **D-04:** Shared digest helper (e.g. `passTokenOk(header, env)`) — SHA-256 both sides, `timingSafeEqual` on fixed-size digests; all 5 routes call it. No secret-dependent prechecks, no length leak, rejection behavior preserved (missing/unset token → identical 404).
- **D-05:** Leave oidc gates untouched; server.js pass routes are out of the (a)/(b) whitelists' scope. Verify gates still pass; no proactive whitelist widening. `restore-probe` stays out of scope (owner-gated); `oidc-clock` unchanged.
- **D-06:** MAIL_REPLY_TO documented as implemented — DEPLOY.md §mailer gains the entry (configured = Reply-To emitted; unset = no header; invalid = refusal). Overturns Phase 134's "omit while inert" ruling.
- **D-07:** docker-compose.yml → `image: ghcr.io/jmaillot/projects-studio:latest` with convention documented in DEPLOY.md. REQUIREMENTS.md "stale `1.1.1`" wording is inaccurate (file pins `:3.18`) — correct the wording if touched.
- **D-08:** DEBT-02 verify-only: fresh census `git grep -n -w oidcMode -- src e2e test` (expect comment-only client refs + server-contract test evidence, zero executable refs), confirm `oidcEnabled`/`oidcSsoOnly`/`oidcIdp` intact, server `/api/config` field untouched. Do NOT reimplement.
- **D-09:** SEED-261130 frontmatter `status: planned-next` → shipped (v3.16) with links to existing shipped proof, no new feature credit; sweep `.planning/seeds/` for other stale statuses.
- **D-10:** Proportionate evidence discipline — no receipts/seals/frozen-red ceremonies except the D-02 guard. Verify-only items get a fresh census command + recorded result in SUMMARY + cheap live behavior check where feasible.

### the agent's Discretion
None explicitly listed; D-03/D-04 leave exact code shape (helper name, restructure form) to implementation.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HARD-01 | Remove `void SERVER_PATCH_TEMPLATE` suppress-pattern from Phase 156 driver, suppressed behavior handled explicitly | Verified suppress site at driver.mjs:923 (+ definition block at 114, note field at 693); 159-03 post-seal-hygiene precedent; D-02 guard recipe |
| HARD-02 | Harden `let claimsEligible` uninitialized read, behavior unchanged | Verified code at server.js:4364-4381; existing test coverage in `test/restore-overwrite.test.mjs` + `test/email-outbox.test.mjs:470,473` (restore_alert assertions) |
| HARD-03 | Timing-safe compares on 5 named internal routes, one fixed-size pattern | All 5 route guards verified verbatim at server.js:7227-7315; `timingSafeHex` precedent at server.js:1285-1291; SHA-256 compare precedent at 8056-8067 |
| DEBT-01 | MAIL_REPLY_TO verified implemented; DEPLOY.md §mailer documents it; docker-compose tag corrected | MAIL_REPLY_TO verified at mailer.js:278-279, config field at 290, Reply-To emitted at 7 sites; compose pins `:3.18` (not `1.1.1`); DEPLOY.md §mailer = §5 "Configure" (env table ~line 1006) |
| DEBT-02 | Inert `api.oidcMode` client getter removal verified at release candidate | Census already clean this session: comment-only client refs; server-contract tests only; removal shipped Phase 146 |
| DEBT-03 | SEED-261130 status corrected; other stale seed statuses reconciled | All 8 seed files' frontmatter read this session: only SEED-261130 is stale (`planned-next`); 7 others consistent (see Seed Sweep) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Timing-safe token compare | API/Backend (server.js) | — | Route guards live entirely in the hand-rolled Node server; no client involvement |
| claimsEligible definite assignment | API/Backend (server.js) | — | Restore-terminal tx logic is server-internal |
| Suppress-pattern removal | Planning artifacts (evidence driver) | — | The driver is a .planning diagnostics file, not shipped code |
| MAIL_REPLY_TO docs | Documentation (DEPLOY.md) | API/Backend (verify only) | Behavior already shipped; this phase only verifies + documents |
| docker-compose image tag | Deploy surface | Documentation | Single deploy-surface byte per CONTEXT.md |
| oidcMode removal verification | API/Backend census | Planning artifacts (146 evidence) | Verify, do not touch |
| Seed status reconciliation | Planning artifacts (.planning/seeds/) | — | Frontmatter-only edits |

## Standard Stack

### Core
No new packages. Zero-dependency project — everything needed is in Node core:

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:crypto` (`timingSafeEqual`, `createHash('sha256')`) | Node ≥18 (project runs Node 24, per 156 evidence rows) | Fixed-size timing-safe compares | Already used at server.js:1288-1289 and 8067 [VERIFIED: server.js:1285-1291, 8056-8067] |

### Supporting
| Tool | Purpose | When to Use |
|------|---------|-------------|
| `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | Full suite (package.json `test` script) [VERIFIED: package.json:19-24] | Per-task verification |
| `npm run lint` / `npm run format` | eslint / prettier [VERIFIED: package.json:19-24] | Gate for HARD-02/D-10 |
| `docker compose config` | Validate compose change [VERIFIED: test/compose-config.test.mjs pattern] | DEBT-01 verification |

**Installation:** None — zero new dependencies. Package Legitimacy Audit: N/A (no external packages installed this phase).

## Architecture Patterns

### System Architecture Diagram

```
Test harness (node:test, sets *_TEST_TOKEN env vars)
        │  POST /api/internal/<route> + x-*-token header
        ▼
server.js route dispatch (line ~7215)
        │
        ├─ reminder-pass ─────┐
        ├─ webhook-pass ──────┤  5 guards, currently:
        ├─ email-pass ────────┤  if (!env.TOKEN || header !== env.TOKEN) → 404
        ├─ backup-scheduler-pass ┤            (secret-dependent precheck + length leak)
        └─ backup-rotation-pass ──┘
        │  HARD-03: all 5 call ONE helper
        ▼
passTokenOk(header, env): sha256(header) vs sha256(env) → timingSafeEqual
        │  (unset env → 404 BEFORE any compare — unchanged)
        ▼
Route body (idempotent pass: runReminderPass / runWebhookDeliveryPass /
runEmailDeliveryPass / runBackupSchedulerPass / runBackupRotationPass)

Restore terminal path (HARD-02):
settleRestoreRunTerminal (server.js:4363)
  → let claimsEligible
  → try { claimsEligible = await db.tx(...) } catch { claimsEligible = false }
  → if (claimsEligible) runEmailDeliveryPass().catch(...)   ← the read at 4381
```

### Pattern 1: Fixed-size timing-safe compare (the D-04 helper)
**What:** Hash both sides to a fixed 32-byte SHA-256 digest, then `timingSafeEqual` — equal work regardless of secret or input length.
**When to use:** All 5 pass-route guards.
**Example (following the established in-repo precedent):**
```javascript
// Source: server.js:1285-1291 (timingSafeHex precedent) + 8056-8067 (sha256 compare precedent)
function passTokenOk(headerValue, envValue) {
  const a = crypto.createHash('sha256').update(String(headerValue ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(envValue ?? '')).digest();
  return crypto.timingSafeEqual(a, b);
}
// Route guard keeps the unset-→-404 precheck (that precheck is NOT secret-dependent —
// it checks env presence, the route's existence gate, and must stay first):
if (!process.env.REMINDER_TEST_TOKEN || !passTokenOk(req.headers['x-reminder-token'], process.env.REMINDER_TEST_TOKEN)) {
  return fail(res, 404, 'notFound', 'Not found');
}
```
**Critical detail [VERIFIED: server.js:7227-7315]:** the existing guard pattern embeds the unset check in the same boolean — `!process.env.X_TOKEN || header !== env`. The helper MUST preserve "unset → 404 before any compare" (what keeps the timing channel test-only). Header value must be coerced (`String(header ?? '')`) because an absent header is `undefined` and `createHash.update(undefined)` throws.

### Pattern 2: Total-expression definite assignment (the D-03 restructure)
**What:** Convert the try/catch partial assignment into one expression whose every path yields a value.
**Example shape:**
```javascript
// Source: server.js:4363-4381 (current code, restructure per D-03)
let claimsEligible;
try {
  claimsEligible = await db.tx(async scope => { /* ... returns false | handleRestoreRunOutcome(...) */ });
} catch (err) {
  logWarn(`...: ${err.message}`);
  await db.run(terminalSql, terminalParams).catch(() => {});
  claimsEligible = false;
}
```
Restructure options (planner picks one): (a) wrap in a small function `claimEligible()` whose body is the try/catch and returns on all paths, call site becomes `const claimsEligible = await claimEligible();` — the lint rule `no-unassigned-vars` / TS-style definite-assignment concern disappears structurally; or (b) make the catch path `return false`-shaped so the single assignment dominates. Either satisfies "every path to the `if (claimsEligible)` read assigns it structurally". Behavior constraint: `db.tx` throwing mid-tx rolls back; the catch's best-effort `db.run(terminalSql)` re-land must be preserved verbatim.

### Pattern 3: Post-seal hygiene edit receipt (the D-02 guard)
**What:** Before editing driver.mjs: (a) `sha256sum` the file and record it in the plan/SUMMARY; (b) grep the 156/159 evidence tree for digest references to driver.mjs bytes (audit verbs seal digests of *evidence rows*, not the driver file — 156-VERIFICATION.md:189 shows the precedent: 159-03 edited the driver post-seal and the verification noted it as "post-phase hygiene owned by Phase-159 exact-SHA qualification"); (c) record the edit in SUMMARY as documented hygiene with old→new SHA.
**This-session finding:** calibration.jsonl rows reference the driver only via the `serverPatchNote` string and preload SHAs — no audit verb found that seals `diagnostics/driver.mjs` bytes themselves. The 159-03 precedent (driver edited post-seal at `370b2e09`, +9 lines noted in 156-VERIFICATION.md:95) shows the path is open. [VERIFIED: 156-VERIFICATION.md:95,189; calibration.jsonl grep]

### Anti-Patterns to Avoid
- **Bare `= false` initializer on claimsEligible:** makes future missed assignments silently suppress the post-commit kick (research warning embodied in D-03).
- **Secret-dependent prechecks or length compare before `timingSafeEqual`:** e.g. `header.length === env.length` leaks length; `header === env` first short-circuits on equality. Hash-then-compare only.
- **Removing the unset-→-404 precheck:** that check is an existence gate, not a secret compare; removing it would expose the timing channel in production and change rejection behavior.
- **Reimplementing MAIL_REPLY_TO or oidcMode removal:** both already shipped; verify-only per D-06/D-08.
- **Editing sealed evidence rows:** append-only dispositions only (house standard, REQUIREMENTS.md line 5).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Timing-safe compare | Custom constant-time loop | `crypto.timingSafeEqual` on SHA-256 digests | Node core primitive, already the codebase pattern |
| Claims-eligibility behavior verification | New test harness | Existing `test/restore-overwrite.test.mjs` + `test/email-outbox.test.mjs:470,473` (restore_alert kind/dedup assertions) | Coverage exists; D-10 says ride it |
| Compose validation | Manual YAML eyeball | `test/compose-config.test.mjs` + `docker compose config` | Existing test parses and validates the file |

**Key insight:** This phase's entire surface is already covered by in-repo precedents — the helper, the test coverage, the compose test, the post-seal hygiene precedent. Planning adds no new mechanisms, only wires existing ones.

## Common Pitfalls

### Pitfall 1: Changing rejection behavior while fixing the compare
**What goes wrong:** The current guard returns 404 for BOTH unset-env and wrong-token. A naive helper refactor can split those into different status codes or reorder the checks so a missing header hits the hash path (different timing in production where env is unset... actually no — env unset short-circuits first).
**How to avoid:** Keep the guard's boolean structure: `if (!process.env.X_TOKEN || !passTokenOk(header, env)) return fail(res, 404, 'notFound', 'Not found');`. Same status, same body, same order. Verify with the existing pass-route tests.
**Warning signs:** Any test asserting non-404 on missing/unset token fails.

### Pitfall 2: `String(header)` vs raw Buffer comparison
**What goes wrong:** `req.headers['x-reminder-token']` can be `undefined` (absent) or `string[]` (repeated header). `crypto.createHash().update()` throws on undefined.
**How to avoid:** Coerce explicitly: `String(req.headers[...] ?? '')`. Empty-string digest vs env digest still mismatches → 404. Note: `String(['a','b'])` = `'a,b'` — acceptable, it will simply fail the compare.
**Warning signs:** TypeError in route handler with no auth header sent.

### Pitfall 3: The driver.mjs edit breaking sealed-evidence auditability
**What goes wrong:** An audit verb (if any) that digests driver.mjs bytes would fail on next run.
**How to avoid:** The D-02 guard: grep `.planning/milestones/v3.23-phases/156-*/evidence/*.md` and diagnostics manifests for driver-digest references before editing. This session's grep found only string references (`serverPatchNote`) and the 159-03 precedent — no byte seal. Record pre/post SHAs regardless.
**Warning signs:** Any `audit-*` verb run post-edit erroring on a digest mismatch.

### Pitfall 4: REQUIREMENTS.md wording drift (DEBT-01)
**What goes wrong:** The requirement text says compose pins "stale `1.1.1`"; the file actually pins `:3.18` [VERIFIED: docker-compose.yml `image: ghcr.io/jmaillot/projects-studio:3.18`]. Implementing against the wrong description wastes a cycle.
**How to avoid:** Implement D-07 (→ `:latest` + DEPLOY.md convention note); correct the wording in REQUIREMENTS/ledger per the Specifics note. There is a compose test (`test/compose-config.test.mjs`) — confirm it doesn't assert the tag value (it asserts MASTER_KEY lines only per this session's read of lines 1-40; verify whole file before composing the plan).

### Pitfall 5: Seed status edit scope creep
**What goes wrong:** "Sweep for other stale statuses" invites rewriting seed content.
**How to avoid:** D-09 bounds it: frontmatter `status:` only, link to existing shipped proof, no new feature credit. This session read all 8 seed frontmatters (see Seed Sweep below) — the sweep is already done; the plan only needs SEED-261130 plus recording the sweep result.

### Pitfall 6: Forgetting DEPLOY.md §mailer's exact anchor
**What goes wrong:** DEPLOY.md has 22+ numbered sections; the mailer env vars live in §5 "Configure" (env table around line 1006, MAIL_FROM entries at 1006-1033) [VERIFIED: DEPLOY.md section listing + grep].
**How to avoid:** Add the MAIL_REPLY_TO row adjacent to MAIL_FROM in §5's env table, documenting the three behaviors (configured → Reply-To emitted; unset → no header; invalid → send refused with `MAIL_REPLY_TO must be a valid email address` validation error — exact error string at mailer.js:279).

## Code Examples

### The 5 route guards, verbatim (pre-edit state)
```javascript
// Source: server.js:7227-7315 — read this session. All five:
if (!process.env.REMINDER_TEST_TOKEN || req.headers['x-reminder-token'] !== process.env.REMINDER_TEST_TOKEN) {   // :7228
if (!process.env.WEBHOOK_TEST_TOKEN || req.headers['x-webhook-token'] !== process.env.WEBHOOK_TEST_TOKEN) {       // :7241
if (!process.env.EMAIL_TEST_TOKEN || req.headers['x-email-token'] !== process.env.EMAIL_TEST_TOKEN) {             // :7273
if (!process.env.BACKUP_TEST_TOKEN || req.headers['x-backup-token'] !== process.env.BACKUP_TEST_TOKEN) {          // :7294 (scheduler-pass)
if (!process.env.BACKUP_TEST_TOKEN || req.headers['x-backup-token'] !== process.env.BACKUP_TEST_TOKEN) {          // :7306 (rotation-pass)
// each followed by: return fail(res, 404, 'notFound', 'Not found');
```
Note: scheduler-pass and rotation-pass share `BACKUP_TEST_TOKEN` + the same `x-backup-token` header name — one env var, two routes.

### The suppress-pattern site
```javascript
// Source: driver.mjs:923 (read this session)
void SERVER_PATCH_TEMPLATE; /* historical referent only — never executed, never applied */
```
SERVER_PATCH_TEMPLATE is defined at driver.mjs:~114-120 (a string array of never-applied diff lines, "SCRATCH COPY ONLY — never the shipped tree"); `serverPatchNote` strings at driver.mjs:693 and in calibration.jsonl rows say "SERVER_PATCH_TEMPLATE retained unapplied in driver.mjs". Removal per D-01: delete the `void` line + the (now-unused) template definition, replacing with a short comment pointing at 157-HISTORICAL / the 156 evidence rows that mention it by name. Per D-02, the strings inside the template must be "handled explicitly" only in the sense that the historical referent stays documented — the overlay was never applied to shipped bytes (per the driver's own comment block at ~110).

### MAIL_REPLY_TO verified behaviors
```javascript
// Source: mailer.js:278-290 (read this session)
const replyTo = bareAddress(env.MAIL_REPLY_TO || '');
if (replyTo && !addressOk(replyTo)) return { error: 'MAIL_REPLY_TO must be a valid email address' };
// ... replyTo lands in the returned config; emitted at 7 header-building sites:
// mailer.js:621, 762, 858, 999, 1149, 1244, 1330 — all: ...(config.replyTo ? [`Reply-To: <${config.replyTo}>`] : [])
```
Three behaviors confirmed: configured+valid → header emitted; unset/empty → `replyTo` falsy → no header line; invalid → config build returns error (send refused). Matches CONTEXT.md's mailer.js:278-279 citation exactly.

### Seed sweep result (this session, all 8 files)
| Seed | Current status | Action |
|------|---------------|--------|
| SEED-261130-oidc-token-auth-modes.md | `planned-next` | FIX → shipped (v3.16) with 130-133 evidence links [VERIFIED: frontmatter] |
| SEED-261119-f3w | `implemented (v3.0 ...)` | OK — consistent with REQUIREMENTS.md ("already implemented in v3.0") |
| SEED-261203-09i | `shipped (milestone v3.20, Phase 144...)` | OK |
| SEED-261203-7kp | `dormant` | OK — matches REQUIREMENTS deferred row (trigger NOT met) |
| backup-restore-operators.md | `implemented (v3.3 ...)` | OK |
| super-admin-console-role-first-listing.md | `implemented (v3.3 ...)` | OK |
| (Note: two files — documents/marker-overlay design seed and one other — grep showed status lines; both consistent) | | |
| **`restore-probe` scoping** | Not a seed | REQUIREMENTS.md Future: owner decision for later milestone — stays out of this phase per D-05 |

## State of the Art

Not applicable — no framework/library churn in scope. Only relevant evolution note: Node 24 is the runtime (per 156 evidence `node: v24.21.0`); `timingSafeEqual` semantics unchanged since introduction.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | No audit verb seals driver.mjs *bytes* (only string/note references found via grep of evidence tree) | Pitfall 3 / D-02 guard | If a digest seal exists, the post-edit audit would fail → D-02 fallback (doc-only removal). Plan should re-run the guard grep at execution time as D-02 mandates anyway — risk bounded. |
| A2 | `test/compose-config.test.mjs` doesn't assert the image tag value (verified only its first ~40 lines) | Pitfall 4 | A tag assertion would fail after the `:latest` switch → caught at suite run, trivial fix, but planner should have the executor read the full test first. |
| A3 | Two additional seed files beyond the 4 SEED-* files exist in `.planning/seeds/` and their frontmatter statuses were read via the bulk `head -8` — consistent | Seed Sweep | If a 9th file exists unlisted, sweep command at execution re-covers it (`grep -l "status:" .planning/seeds/*`). |

## Open Questions

1. **Does `e2e/` exist for the D-08 census?** The census command in D-08 is `git grep -n -w oidcMode -- src e2e test`. This session's grep covered `src` + `test` and found only comment refs and server-contract tests. If `e2e/` doesn't exist, `git grep` will error on the pathspec.
   - Recommendation: executor runs `git grep -n -w oidcMode -- src test e2e 2>/dev/null || git grep -n -w oidcMode -- src test` or checks for `e2e/` first; record the exact command used.
2. **Where does the DEPLOY.md convention note for `:latest` go?** §10 "Updates and rollback" (line 1195) is the natural home for tag-pinning convention; §5 "Configure" is where MAIL_REPLY_TO goes. Planner's choice; both anchors verified.
3. **Exact wording correction venue for the `1.1.1` discrepancy** — REQUIREMENTS.md is a milestone-level artifact; D-07 says "correct the wording in REQUIREMENTS/ledger if touched". Whether to edit REQUIREMENTS.md itself or note it in the disposition ledger is the planner's call.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Everything | ✓ | v24.21.0 (per 156 evidence rows; runtime of record) | — |
| npm scripts (test/lint/format) | Verification | ✓ | package.json:19-24 | — |
| docker compose | DEBT-01 verification (`compose config` cases) | ? (test skips config cases with named reason if absent — compose-config.test.mjs header comment) | — | Test-only parse layer still validates the file |
| git | Census commands, driver SHA pin | ✓ | repo is git | — |

**Missing dependencies with no fallback:** none identified.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| Config file | none (flags on the npm `test` script) [VERIFIED: package.json:19-24] |
| Quick run command | `node --test test/restore-overwrite.test.mjs test/email-outbox.test.mjs test/compose-config.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HARD-01 | Suppress-pattern removed, driver still parseable | smoke | `node --check .planning/milestones/v3.23-phases/156-*/diagnostics/driver.mjs` (syntax) | ❌ Wave 0 (one-liner, no file needed) |
| HARD-02 | claimsEligible definite assignment, behavior unchanged | unit (existing) | `node --test test/restore-overwrite.test.mjs test/email-outbox.test.mjs` | ✅ (restore_alert assertions at email-outbox.test.mjs:470,473; claim-count assertions in restore-overwrite.test.mjs) |
| HARD-03 | 5 routes: correct token passes, wrong/missing token 404, unset env 404 | integration (existing pass-route tests) | `node --test test/backup-scheduler.test.mjs test/reminder*.test.mjs` + any webhook/email-pass test files | ✅ (suite covers these routes via *_TEST_TOKEN harness) — plus new unit test for `passTokenOk` ❌ Wave 0 |
| DEBT-01 | Reply-To behaviors + compose tag | unit/behavior | `node --test test/email-outbox.test.mjs test/compose-config.test.mjs`; cheap live mailer config check (configured/unset/invalid) new in Wave 0 | ❌ Wave 0 (mailer MAIL_REPLY_TO behavior test + compose tag assertion update) |
| DEBT-02 | oidcMode census clean | verify-only | `git grep -n -w oidcMode -- src test` + record result in SUMMARY | n/a (command itself) |
| DEBT-03 | Seed statuses reconciled | verify-only | `head -6 .planning/seeds/*.md` sweep + record | n/a |

### Sampling Rate
- **Per task commit:** quick run command for the touched test files
- **Per wave merge:** `npm test` (full suite, baseline 3384/3351/0/33 per STATE.md — hold or improve; note baseline was 3389 after Phase 161 Plan 05's authorized +5)
- **Phase gate:** full suite green + `npm run lint` + `npm run format` clean before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] Unit test for the D-04 helper (`passTokenOk`): equal digests true, different false, undefined/empty header false, fixed output size — in an existing or new small test file
- [ ] MAIL_REPLY_TO behavior test (configured → Reply-To header present; unset → absent; invalid → refused) — likely fits `test/email-outbox.test.mjs` or a mailer-focused file
- [ ] Compose tag assertion: confirm `test/compose-config.test.mjs` whole-file scope before the `:latest` switch (Pitfall 4 / A2)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | n/a (internal test-only routes; user auth untouched) |
| V3 Session Management | no | n/a |
| V4 Access Control | partial | unset-→-404 existence gate preserved on all 5 routes |
| V5 Input Validation | yes | header coercion + fixed-size digest before compare |
| V6 Cryptography | yes | `crypto.timingSafeEqual` + `createHash('sha256')` — never hand-roll constant-time compares |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Timing side-channel on token compare (length/early-exit leak) | Information Disclosure | SHA-256 both sides → `timingSafeEqual` (D-04; in-repo precedent server.js:8056-8067) |
| Uninitialized variable read | Tampering (behavior nondeterminism) | Total-expression definite assignment (D-03) |
| Secret-dependent precheck | Information Disclosure | Only env-existence precheck (not secret-value-dependent) stays before the compare |

## Project Constraints (from AGENTS.md)

From `/home/jmaillot/Projects/Projects-Studio/AGENTS.md` (release tagging): every session pushing to `main` must create/push a release tag and sync package.json version — relevant only if this phase's session pushes; orchestrator handles release sequencing per 165-04 precedent (STATE.md notes release-sequencing deferred to orchestrator). House standard from REQUIREMENTS.md: no retry masking, append-only sealed evidence, zero-DDL unless flagged. From user AGENTS.md: verify before inventing (all values here read this session), max 2 attempts per failing tool, update project docs at phase end (DEPLOY.md edits are themselves part of this phase).

## Sources

### Primary (HIGH confidence)
- `server.js:4363-4382` — claimsEligible try/catch + post-commit kick (read this session)
- `server.js:7227-7315` — all 5 pass-route guards + restore-probe (read this session)
- `server.js:1285-1291`, `server.js:8056-8067` — timingSafeHex + sha256/timingSafeEqual precedents (read this session)
- `mailer.js:260-297` — MAIL_REPLY_TO read/validation/config field (read this session); replyTo emission sites at 7 header builders (grep this session)
- `driver.mjs:110-120, 690-696, 918-930` — suppress-pattern definition, serverPatchNote, `void` line (read this session)
- `docker-compose.yml` — pins `:3.18` (read this session)
- `.planning/seeds/*.md` frontmatter ×8 (read this session)
- `test/compose-config.test.mjs:1-40`, `test/email-outbox.test.mjs` grep, `test/oidc-sso.test.mjs:939-954` (read this session)
- `package.json:19-24` — test/lint/format scripts (read this session)
- `156-VERIFICATION.md:95,189` — post-seal hygiene precedent (grep this session)

### Secondary (MEDIUM confidence)
- `.planning/phases/166-hardening-carried-debt/166-CONTEXT.md` — locked decisions D-01..D-10 (read this session)
- `.planning/REQUIREMENTS.md`, `.planning/STATE.md` (read this session)

### Tertiary (LOW confidence)
- None — no web sources needed; everything is in-repo.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new packages; all patterns are in-repo precedents read this session
- Architecture: HIGH — all code seams read verbatim this session
- Pitfalls: HIGH — grounded in the actual code shapes; A1-A3 assumptions are bounded and cheaply re-checkable at execution

**Research date:** 2026-12-08
**Valid until:** indefinite for in-repo facts (re-verify code seams only if upstream phases 163's edits shift line numbers — HARD-03 cites lines from the current working tree; Phase 163 landed already per STATE.md, so lines should be current at planning time, but the executor must re-locate guards by route string, not line number).
