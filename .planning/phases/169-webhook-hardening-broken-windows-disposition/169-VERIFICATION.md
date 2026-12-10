---
phase: 169-webhook-hardening-broken-windows-disposition
verified: 2026-12-10T16:11:26Z
status: passed
score: 10/10 must-haves verified
covered_files:
  - .planning/REQUIREMENTS.md
  - .planning/ROADMAP.md
  - .planning/STATE.md
  - .planning/WINDOWS.md
  - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-01-PLAN.md
  - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-01-SUMMARY.md
  - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-02-PLAN.md
  - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-02-SUMMARY.md
  - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-CONTEXT.md
  - pass-token.mjs
  - server.js
  - test/pass-token.test.mjs
  - test/webhook-routes.test.mjs
covered_digest: "v2:sha256:cb26de8bf8b6bb8b1ba81034f5b2b236207f994bef06208c732f7cd8c8663097"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 169: Webhook Hardening & Broken-Windows Disposition Verification Report

**Phase Goal:** The webhook test route compares tokens through the fixed-size timing-safe helper with rejection behavior preserved, and the broken-windows ledger reaches a terminal, internally-consistent adjudication of all 19 open rows.
**Verified:** 2026-12-10T16:11:26Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | HARD-01: the `/test` route compares the `x-webhook-token` header through the shared `passTokenOk` helper, with the unset-env precheck first | ✓ VERIFIED | `server.js:9512` = `const testTokenRejected = !process.env.WEBHOOK_TEST_TOKEN \|\| !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);` + `:9513` `const tokenOk = !testTokenRejected;`. Import at `server.js:64` (`import { passTokenOk } from './pass-token.mjs'`). Helper hashes both sides to 32-byte SHA-256 digests then `crypto.timingSafeEqual` — `pass-token.mjs:24-38` |
| 2 | HARD-01: rejection behavior preserved in both directions and pinned by a discriminating regression test — wrong/absent token still 200 + `ok:false` + ssrf refusal with no overrides; valid token still gets the overrides | ✓ VERIFIED | New case `test/webhook-routes.test.mjs:294-338` asserts 200 / `ok:false` / `/ssrf/` and `\|next_attempt_at − (NOW+60_000)\| > 3_600_000` for wrong **and** absent header; the opposite direction is pinned by the pre-existing `POST /test rides the real pipeline` case (`:219-230`, valid token + injected fetch → `ok:true`). Both pass — `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs` → 23 tests / 23 pass / 0 fail |
| 3 | HARD-01: every `passTokenOk` call site in `server.js` carries the unset-env precheck first — 6 sites, all prechecked | ✓ VERIFIED | `grep -n 'passTokenOk(' server.js` → `:7237 :7250 :7282 :7303 :7315 :9512`, every line matching `/!\s*process\.env\.[A-Z_]+\s*\|\|/`. Enforced by the MJ-01 pin `test/pass-token.test.mjs:40-53` (green) and the new Case B `:55-72` (asserts exactly 2 `WEBHOOK_TEST_TOKEN` helper lines, both precheck-first) |
| 4 | HARD-01: the three override gates (`fetchFn` / `lookup` / `atMs`) are byte-identical to before the change — which requests get test-injection powers must not move | ✓ VERIFIED | `git diff 014ccd24..HEAD -- server.js` shows exactly one hunk: the single old inline-compare line replaced by the two-statement form; `:9514-9516` appear only as unchanged context lines |
| 5 | WINDOWS-01: `windows status` reports open 0 / waived 6 / fixed 14 / total 20, ids exactly 1-20, no open row surviving | ✓ VERIFIED | `node $HOME/.config/opencode/gsd-core/bin/gsd-tools.cjs windows status` → `counts 0/6/14/20`, `ids 1,…,20`, `statuses {"fixed":14,"waived":6}`. Pre-state in `014ccd24` was `19/0/1/20` with open ids `1-15, 17-20`, so all 19 rows moved to terminal and row 16 (already fixed) was untouched |
| 6 | WINDOWS-01: every entry carries a non-empty, row-specific reason — fixed rows included, per D-05 the supersession cited in the reason | ✓ VERIFIED | Programmatic scan of the parsed ledger: 0 reasonless entries, **20 distinct** reason strings, minimum reason length 94 chars; each reason names a file:line, commit or phase (e.g. row 5 cites `server.js:8741,8807,8865,8997,9083`; row 18 cites `restoreLockClaimIdentity` at `server.js:7081` + six 409 branches) |
| 7 | WINDOWS-01: the rendered table equals `renderTable(entries)` — no table/JSON drift | ✓ VERIFIED | `extractTableRegion(raw, n) === renderTable(entries)` → `true` (drift-free), `parseLedger` succeeds, frontmatter counters match entries (`open_count: 0 / waived_count: 6 / fixed_count: 14 / total_count: 20`) |
| 8 | WINDOWS-01: the four legacy park-closure lines survive byte-for-byte and row 16 is untouched | ✓ VERIFIED | 4 × `Park record closed, not rewritten`; tail-after-fence comparison against `014ccd24` is byte-identical; `JSON.stringify(entry16)` pre vs post → identical |
| 9 | WINDOWS-01: no planning artifact still names an 18-row set omitting row 15 — ROADMAP / REQUIREMENTS / STATE / 169-CONTEXT agree with the ledger JSON (open set 1-15 + 17-20, row 16 fixed) | ✓ VERIFIED | `grep -E "1–14\|1-14"` over the four artifacts → 0 files; `grep -cEi 'row 15 (is )?already' 169-CONTEXT.md` → 0. ROADMAP:48, REQUIREMENTS:22, STATE:68 all read `1–15, 17–20`; 169-CONTEXT:42-48 states row 15 open / row 16 fixed plus the dated correction line |
| 10 | Phase-level: the ordinary gate is green on the integrated candidate | ✓ VERIFIED | `npm test` → exit 0, `tests 3576 / pass 3542 / fail 0 / cancelled 0 / skipped 34`, 18 suites, 565 s — matches the SUMMARY's claim exactly, with the +2 delta from the two new HARD-01 cases over the 3574/3540 baseline |

**Score:** 10/10 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | `/test` second-layer gate through `passTokenOk`; overrides unchanged | ✓ VERIFIED | Exists, substantive (single 2-line→3-line hunk, no stub), wired (`passTokenOk` imported at `:64` and used at `:9512`) |
| `pass-token.mjs` | Fixed-size timing-safe compare | ✓ VERIFIED | SHA-256 → 32-byte digest → `timingSafeEqual`; `equal && Boolean(envValue)` fail-closed belt; no length-dependent path |
| `test/webhook-routes.test.mjs` | Route-level HARD-01 discriminator | ✓ VERIFIED | `:287-338`; 14 cases in file, all green; reads `webhook_deliveries.next_attempt_at` via `withDb` (real row, not an API projection) |
| `test/pass-token.test.mjs` | Structural HARD-01 pin over `server.js` | ✓ VERIFIED | `:55-72`; asserts exactly 2 `WEBHOOK_TEST_TOKEN` helper sites, precheck-first. Discriminates: at base `014ccd24` only **1** such line exists (`:7250`), so the case is red-before/green-after |
| `.planning/WINDOWS.md` | Terminal ledger, table derived | ✓ VERIFIED | `open_count: 0`, 20 entries, table + fenced JSON consistent, 4 park lines, `last_updated: 2026-12-10T15:41:04.101Z` |
| `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`, `.planning/STATE.md`, `169-CONTEXT.md` | Row-set prose corrected | ✓ VERIFIED | All four read `1–15, 17–20`; no `1–14` survivor |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `server.js:9512` | `pass-token.mjs` | `import { passTokenOk } from './pass-token.mjs'` at `server.js:64` | ✓ WIRED | Six call sites use the single import; no hand-rolled compare remains on the `/test` route |
| `test/webhook-routes.test.mjs:316-338` | `webhook_deliveries` table | `withDb(server.dbPath, …)` select by `hook_id` | ✓ WIRED | Asserts the persisted `next_attempt_at`, the only honest signal since the route answers 200 regardless of token |
| `.planning/WINDOWS.md` JSON fence | rendered table | `renderTable` / `extractTableRegion` | ✓ WIRED | Drift predicate true; the fenced JSON remains the sole source of truth |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `/test` route gate | `testTokenRejected` / `tokenOk` | `req.headers['x-webhook-token']` + `process.env.WEBHOOK_TEST_TOKEN` | Yes — request header and live env, not a literal | ✓ FLOWING |
| `test/webhook-routes.test.mjs` Case A | `wrongRow.next_attempt_at` | real SQLite row written by `deliverWebhook` | Yes — `now() + BACKOFF_MS[0]`, ~1 day from the injected `NOW` | ✓ FLOWING |
| `windows status` counters | `open_count` etc. | recomputed from `entries` by `parseLedger` | Yes — throws `windows_ledger_malformed` on disagreement | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| HARD-01 suites green | `node --test --test-reporter=tap test/webhook-routes.test.mjs test/pass-token.test.mjs` | `1..23`, `# pass 23`, `# fail 0`, incl. `ok 23 - HARD-01: the /test token gate still rejects…` and `ok - HARD-01: both WEBHOOK_TEST_TOKEN token gates…` | ✓ PASS |
| Full suite | `npm test` | exit 0 — 3576 tests, 3542 pass, 0 fail, 34 skipped | ✓ PASS |
| Ledger oracle | `gsd-tools windows status` | `counts 0/6/14/20`, ids `1…20`, 0 reasonless, 0 backtick-run reasons | ✓ PASS |
| Drift guard | `extractTableRegion === renderTable` | `true`; 4 park lines | ✓ PASS |
| Row 11 evidence claim | `node --test test/webhook-events.test.mjs` | 21 tests / 21 pass / 0 fail | ✓ PASS |
| Row 15 evidence claim | `node --test test/restore-overwrite.test.mjs` | 40 tests / 40 pass / 0 fail | ✓ PASS |
| Rows 6/7/8 evidence claims | `npx eslint test/totp-rewrap.test.mjs src/pages/dashboard.js test/dashboard-client.test.mjs` | no output, exit 0; `lastRequestedWindow` and `fileURLToPath` gone from the cited files | ✓ PASS |

### Probe Execution

Step 7c: SKIPPED — this phase declares no probe scripts and is not a migration/tooling phase; acceptance ran through the ledger CLI oracle above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| HARD-01 | 169-01 | `/test` inline token compare replaced by the fixed-size timing-safe `passTokenOk`, rejection preserved, pinned by a regression test | ✓ SATISFIED | Truths 1-4; ROADMAP SC 1; suites green |
| WINDOWS-01 | 169-02 | Every open row terminal (`fixed`/`waived`) with a recorded reason, table regenerated from JSON, `open_count` consistent, no row dropped | ✓ SATISFIED | Truths 5-9; ROADMAP SC 2-3; oracle `0/6/14/20` |

No orphaned requirements: REQUIREMENTS.md assigns exactly HARD-01 and WINDOWS-01 to Phase 169, and both appear in a plan's `requirements:` field. (The Traceability table still reads `Pending` for HARD-01/WINDOWS-01 — same as Phase 168's REVIEW-01..06, i.e. the project flips statuses at milestone close, not at verify. Not a phase gap; flag for the closeout step.)

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` in `server.js` change region, `test/webhook-routes.test.mjs`, `test/pass-token.test.mjs`, `pass-token.mjs` | ℹ️ Info | none — zero matches |
| — | — | Empty/stub returns, hardcoded empty props, `console.log`-only handlers in the changed region | ℹ️ Info | none — the changed lines are a live gate and two live assertions |

### Advisory (non-blocking — carried from 169-REVIEW.md, verdict `ship-with-warnings`, 0 critical)

1. **WR-01 — token *validity* remains observable through the `/test` response body.** `passTokenOk` closes the compare-time side channel, but `json(res, 200, { ok: after?.status === 'delivered', … })` still reveals whether the injection powers attached. Not introduced by this phase, and low impact (the token only unlocks test-injection powers a project manager can reproduce with their own hook). Action for ship time: do **not** change code here — correct the phase record's "no residual" wording and add a route comment stating the residual. The ROADMAP/REQUIREMENTS goal wording ("compares tokens through the fixed-size timing-safe helper with rejection behavior preserved") is met.
2. **WR-02 — Case B counts comment lines.** `test/pass-token.test.mjs:57-59` filters only `includes('passTokenOk(') && includes('WEBHOOK_TEST_TOKEN')`, unlike the MJ-01 pin above it which excludes `//` lines. A future `//` comment naming the helper reddens the pin with a misleading message. Fails safe; suggested fix (exclude `//` / `*` lines, match the call shape) is in REVIEW.md and can ride Phase 170 (QUAL-01) or a follow-up.
3. **Stale `file` paths on rows 3, 12, 13 and 15** still point at pre-archive `.planning/phases/…` paths that no longer exist. The ratified checkpoint corrected only rows 2, 4 and 19 (all three exist on disk), so these four are pre-existing data hygiene outside the ratified scope. They do not affect any reason, counter, status or the drift predicate.

### Human Verification Required

None. Every must-have is either deterministically inspectable (code shape, ledger oracle, prose gates) or covered by a passing automated case. The phase's one human gate — D-02 owner ratification of the 19-row disposition batch — was answered ("approved as proposed", 169-02-SUMMARY:29) before any ledger mutation, and I independently corroborated 11 of the 20 recorded evidence claims by re-running them (rows 1, 3, 5, 6, 7, 8, 11, 15, 17, 18, 20), plus the full suite green which underpins the "no longer reproduces"/"baseline moved" class (rows 3, 11, 12, 13, 14).

### Gaps Summary

None. HARD-01 landed exactly as scoped: one hunk in `server.js`, six precheck-first helper call sites, the three override gates byte-identical, and two named `HARD-01:` cases that discriminate in both directions (wrong-token branch reddens if the gate ever becomes always-true; the pre-existing real-pipeline case reddens if it becomes always-false). WINDOWS-01 reached a terminal, internally consistent state: `0/6/14/20` with ids 1-20, 20 distinct row-specific reasons, a drift-free table derived from the fenced JSON, an untouched row 16, byte-identical park-closure prose, and the four planning artifacts corrected off the row-15 off-by-one. The full suite is green at 3542/0/34, exit 0.

---

_Verified: 2026-12-10T16:11:26Z_
_Verifier: gsd-verifier_