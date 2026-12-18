---
phase: 193-client-oidc-surfaces
verified: 2026-12-18T17:30:36Z
status: gaps_found
score: 21/22 must-haves verified
covered_files:
  - .env.example
  - .planning/phases/193-client-oidc-surfaces/193-01-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-01-SUMMARY.md
  - .planning/phases/193-client-oidc-surfaces/193-02-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-02-SUMMARY.md
  - .planning/phases/193-client-oidc-surfaces/193-03-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-03-SUMMARY.md
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - server.js
  - src/ui/helpers.js
  - test/domain-admission-sso.test.mjs
  - test/groups-sso.test.mjs
  - test/nv3-member-color.test.mjs
  - test/nv8-oidc-redirect.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-sso.test.mjs
covered_digest: "v2:sha256:08f6e2d46face23f79274535dd8c6dc683f10a4d1db5d05dce1097be0e0bd0f6"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 13
gaps:
  - truth: "NV3 malformed-shape edge (193-01, verification: backstop): normalizeMemberColors and av() tolerate non-array members, null/primitive member entries, and non-object members without throwing; malformed entries pass through unchanged, while any object member with a present invalid c is still rewritten."
    status: failed
    reason: "The server half is verified (normalizeMemberColors guards non-array / null / primitive / non-object entries at server.js:1679-1684; the plan-mandated malformed-shapes test passes for GET/PUT). The client half is not met: av(id) calls mem(id) -> D().members.find(...) without guards and then dereferences m.name.split. Direct probes show av() throws on a non-array members value ('D(...).members.find is not a function'), on a null roster entry ('Cannot read properties of null (reading id)'), and on a member object without a string name ('Cannot read properties of undefined (reading split)'). A stored [null,'x',7] roster is served unchanged on GET (200) and breaks the members-page render (pageMembers calls av(m.id)). The malformed-shapes test exercises only the server read/write funnels. Code review recorded the same gaps as WR-02 and WR-03; the developer dispositioned both 'deferred' in 193-REVIEW-DISPOSITION.md as pre-existing and outside the NV3 colour scope."
    artifacts:
      - path: "src/ui/helpers.js"
        issue: "av() does not tolerate non-array members / null entries (via mem()) or non-object / nameless member records (m.name.split) — WR-03, pre-existing"
      - path: "server.js"
        issue: "docFromClient guard passes null/primitive entries through, but .filter(Boolean) drops null on write and a directly stored null roster entry still 500s the next admin PUT — WR-02, pre-existing"
      - path: "test/nv3-member-color.test.mjs"
        issue: "malformed-shapes cell covers only server GET/PUT; no behavioral cell exercises av()/client render with malformed roster shapes"
    missing:
      - "Guard the client member lookup/render path (mem()/av()) against non-array members, null/primitive entries and member records without a string name, or accept the deferred WR-02/WR-03 disposition via an explicit override"
      - "Add a behavioral test exercising av()/client render with malformed roster shapes (non-array members, [null,'x',7], nameless object)"
prohibitions:
  - plan: 193-01
    statement: "MUST NOT add a new fail() error code, i18n key, or 400 rejection for an invalid member colour — normalise to #6B7280 instead."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff adds no fail( call; NV3 source pin asserts no fail( in the helper; i18n pins green (72/72 targeted run)."
  - plan: 193-01
    statement: "MUST NOT inject a c key into members that omit it on either funnel."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "'c' in m guard at server.js:1682; NV3 absent-c preservation test passes."
  - plan: 193-01
    statement: "MUST NOT fix only one funnel (read or write); both normalizeDoc and docFromClient must normalise."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "normalizeDoc call server.js:1734, docFromClient call :6142, updateDoc belt-and-braces :6367; source pin asserts both; write/read-heal tests pass."
  - plan: 193-01
    statement: "MUST NOT add new data-a/data-v markup or English literals to src/ui/helpers.js, or change avStack()."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "helpers.js diff adds only HEX_COLOR regex, hex literals, comment and esc(ini); avStack() unchanged; i18n-shell 634 data-a / 96 data-v counts green."
  - plan: 193-01
    statement: "MUST NOT touch adjacent raw team-colour sinks in src/pages/members.js, non-admin membership write semantics, or add dependencies."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "zero diff on src/pages/members.js and package.json; non-admin branch server.js:6063 unchanged."
  - plan: 193-02
    statement: "MUST NOT modify the WR-04 MAILER boot gate block or insert the OIDC gate before it or inside its 800-character keyword window."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff is +44/-0; OIDC block inserted at :17535 after the MAILER block (:17530-17538); NV8 gate placement pin and notif-email-link WR-04 pin pass."
  - plan: 193-02
    statement: "MUST NOT add APP_URL to BASE_ENV in test/helpers/server.mjs or otherwise let the gate pass silently under test env."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "git diff c0ba8290..HEAD -- test/helpers/server.mjs empty; boot-gate test passes with APP_URL unset."
  - plan: 193-02
    statement: "MUST NOT add a new OIDC_* variable, or change OIDC crypto, flow-cookie, or createOidc behaviour."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff only NV3 normaliser/guard/calls + NV8 gate; docs additions name only existing OIDC_ENABLED; OIDC suites pass unchanged."
  - plan: 193-02
    statement: "MUST NOT refuse only at the /api/auth/oidc/start route instead of failing closed at boot, and MUST NOT edit docker-compose.yml (already forwards APP_URL)."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "gate in main() at server.js:17542 before server.listen :17597; start route keeps only its existing !OIDC.enabled guard; docker-compose.yml zero diff."
  - plan: 193-03
    statement: "MUST NOT reword or rewrap the pinned .env.example OIDC comment block (lines 178-193), the docs/DEPLOY.md §5 pinned phrases, or the four recipe bodies."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: ".env.example diff adds lines 16-20 and after line 195 only; DEPLOY.md diff adds only the two app-URL paragraphs; recipe bodies untouched; oidc-docs pins pass."
  - plan: 193-03
    statement: "MUST NOT add a new OIDC_* env variable name anywhere in .env.example, docs/DEPLOY.md, or the wiki pages."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "added-lines grep over .env.example, docs/DEPLOY.md, docs/wiki yields only existing OIDC_ENABLED."
  - plan: 193-03
    statement: "MUST NOT edit only one language of the wiki twin; every EN edit must be mirrored in the FR page with the same technical content and U+2019 apostrophes."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "EN :80-83, 91-92 and FR :83-87, 96-98 both carry the rule; doc pins assert EN+FR parity and no ASCII apostrophe in the FR bullet; wiki suites green."
  - plan: 193-03
    statement: "MUST NOT change docker-compose.yml or production code in this plan, and MUST NOT add wording that discloses the OIDC mode in the UI."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "193-03 commits touch only .env.example, docs/DEPLOY.md, wiki twins, test/oidc-docs.test.mjs and 193-03-SUMMARY.md; compose zero diff; wiki fence/validation tests green."
---

# Phase 193: Client & OIDC Surfaces Verification Report

**Phase Goal:** A stored workspace member color cannot break out of the avatar `style` attribute or inject markup (server-side validation/normalisation plus safe client attribute handling), and OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start).
**Verified:** 2026-12-18T17:30:36Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | NV3 server write (193-01): admin doc PUT with malicious member `c` (`red"><img src=x onerror=window.__xss=1>`) stores safe 6-hex `#6B7280`; next GET serves the same safe colour; payload substring never in stored/served doc | ✓ VERIFIED | `server.js:6142` `normalizeMemberColors(next.data.members)` in `docFromClient` + `:6367` belt-and-braces in `updateDoc`; `test/nv3-member-color.test.mjs` `NV3 server write…` passes; wire probe shows persisted/served members sanitised |
| 2 | NV3 server read-heal (193-01): DB-seeded pre-poisoned stored doc healed on GET by read funnel, served `#6B7280`, no payload | ✓ VERIFIED | `server.js:1734` call in `normalizeDoc`; `NV3 server read-heal…` test passes (SQLite-seeded row healed on GET) |
| 3 | NV3 normalisation boundary (193-01): valid hex passes unchanged; present invalid values (5-hex, non-hex chars, number/object/null) → `#6B7280`; member without `c` gets no `c` on read or write | ✓ VERIFIED | `server.js:1677-1684` (`isHexColor` `/^#[0-9a-f]{6}$/i`, `'c' in m` guard); `NV3 boundaries…` and `NV3 absent-c preservation…` tests pass |
| 4 | NV3 client (193-01): `av(id)` validates `m.c` against `/^#[0-9a-f]{6}$/i`, falls back to `#6B7280` for malicious/invalid/absent colour, wraps initials in `esc()`; no attribute breakout, no injected markup, escaped initials for HTML-bearing names | ✓ VERIFIED | `src/ui/helpers.js:12-24` (`HEX_COLOR`, `const c = …`, `style="--c:${c}"`, `${esc(ini)}`); `NV3 client…` and `NV3 client av()…` tests pass |
| 5 | NV3 both-funnel protection (193-01): malicious `c` cleaned on write and healed from stored doc on GET; invalid colour never an API error (no new `fail()` error code or i18n key) | ✓ VERIFIED | Both funnel calls above + `updateDoc`; `NV3 server write`, `NV3 server read-heal`, `NV3 non-admin write` tests pass; `NV3 source pin` asserts no `fail(` in helper |
| 6 | NV3 client i18n surface unchanged (193-01): no new user-facing English string and no new `data-a`/`data-v` attribute sites; i18n helper/shell pins stay green | ✓ VERIFIED | `src/ui/helpers.js` diff adds only regex/hex literals + comment + `esc(ini)`; `test/i18n-ui-helpers.test.mjs` + `test/i18n-shell.test.mjs` pass in 72/72 targeted run (634 `data-a` / 96 `data-v` counts green) |
| 7 | NV3 malformed-shape edge (193-01, `verification: backstop`): `normalizeMemberColors` and `av()` tolerate non-array `members`, `null`/primitive member entries, and non-object members without throwing; malformed entries pass through unchanged; object member with present invalid `c` still rewritten | ✗ FAILED | Server half ✓ (`server.js:1679-1684`; `NV3 malformed shapes…` test passes: PUT `[null,'x',7]` 200, GET non-array 200, GET `[null,'x',7]` 200). Client half ✗: direct probes show `av()`/`mem()` throws for non-array `members` (`D(...).members.find is not a function`), for a `null` roster entry (`Cannot read properties of null (reading 'id')`) and for a nameless member object (`m.name.split`); a directly seeded stored `[null,'x',7]` roster is served 200 unchanged on GET and breaks the members-page render. Plan-mandated malformed-shapes test covers server only. Matches deferred review findings WR-02/WR-03 — see Gap |
| 8 | NV8 boot refusal (193-02): `OIDC_ENABLED=true` with complete OIDC config (`OIDC_TENANT_ID: 't-1'`, `OIDC_CLIENT_ID: 'cid'`) and empty/unset `APP_URL` → exits 1 before opening listener; stderr names both variables; named boot-gate test fails on unfixed tree | ✓ VERIFIED | `server.js:17542-17550` gate before `server.listen` (`:17597`); `test/nv8-oidc-redirect.test.mjs` `NV8 boot gate…` passes; independent RED run at base `c0ba8290` shows this test failing (server booted) |
| 9 | NV8 positive control (193-02): with `APP_URL: 'https://app.test'`, OIDC enabled, `TRUST_PROXY: 'true'`, forged `x-forwarded-host: evil.example` → 302 whose `redirect_uri` equals `https://app.test/api/auth/oidc/callback`; Location has no `evil.example` | ✓ VERIFIED | `NV8 positive control…` test passes; concurrency probe (6 parallel requests) all 302 with pinned redirect_uri, `evil:false`; `server.js:8319` `redirectUri = ${appBase(req)}/api/auth/oidc/callback` with `appBase` from `APP_URL` (`:7690`) |
| 10 | NV8 boot-gate ordering (193-02): refusal fires before port bind; existing WR-04 MAILER refusal untouched; OIDC refusal does not fire when OIDC is disabled or incomplete | ✓ VERIFIED | `server.js:17530` MAILER gate, `:17542` OIDC gate, `:17597` listen; `server.js` diff is +44/-0; `NV8 gate placement…` source pin + `NV8 gate does not fire…` test pass; `test/notif-email-link.test.mjs` WR-04 pin green |
| 11 | NV8 existing flows (193-02): every OIDC-enabled boot in `oidc-sso` (incl. `FSV_ENV`), `domain-admission-sso` (`oidcEnv`), `groups-sso` (`oidcEnv`, `oidcEntraEnv`) carries `APP_URL: 'https://app.test'`; `oidc-sso` expects `https://app.test/api/auth/oidc/callback`; OIDC-disabled rows and `BASE_ENV` unchanged | ✓ VERIFIED | 19 `APP_URL: 'https://app.test'` sites (oidc-sso 16, domain-admission 1, groups 2); `test/oidc-sso.test.mjs:73` assertion; `git diff c0ba8290..HEAD -- test/helpers/server.mjs` empty; targeted NV8 suite 131/131 pass |
| 12 | NV8 concurrency edge (193-02, `verification: backstop`): boot gate synchronous before `server.listen` → concurrent boot attempts exit 1 without binding; `OIDC.enabled` and `APP_URL` boot-frozen constants → concurrent `/api/auth/oidc/start` all build APP_URL-pinned redirect_uri, none request-derived | ✓ VERIFIED | Directly observed: concurrency probe spawns two concurrent `server.js` (OIDC enabled, empty `APP_URL`) → both exit 1 naming both vars; 6 concurrent start requests with forged `x-forwarded-host` all 302 `https://app.test/api/auth/oidc/callback`; `APP_URL` const `server.js:252`, `OIDC = createOidc(process.env…)` `:455` (module-init), gate `:17542` before `:17597` |
| 13 | `.env.example` APP_URL / OIDC notes (193-03): mandatory when `SMTP_HOST` set or `OIDC_ENABLED=true` (OIDC redirect_uri built from APP_URL; server refuses to start); redirect note states `${APP_URL}/api/auth/oidc/callback` and mandatory rule | ✓ VERIFIED | `.env.example:16-20`, `:195-200` read; `test/oidc-docs.test.mjs` `.env.example pins APP_URL as mandatory under OIDC_ENABLED` passes |
| 14 | `.env.example` pinned OIDC comment block byte-identical; no new `OIDC_*` variable name in `.env.example` or `docs/DEPLOY.md` | ✓ VERIFIED | `git diff c0ba8290..HEAD -- .env.example` adds only lines 16-20 and lines after 195; pinned block (base lines 178-193) untouched; added-lines grep yields only existing `OIDC_ENABLED`; oidc-docs pin passes |
| 15 | `docs/DEPLOY.md` APP_URL OIDC paragraph (redirect URI, Host/X-Forwarded-Host risk, exit 1 naming both vars) + §5 recipe lead (mandatory under OIDC + exact callback when set); four recipe bodies untouched | ✓ VERIFIED | `docs/DEPLOY.md:343-348`, `:674-679` read; diff hunks show only those additions (17+/4-); `docs/DEPLOY.md pins the APP_URL mandatory rule…` test passes |
| 16 | Wiki EN + FR both document the APP_URL mandatory rule in Boot-time validation and Azure Portal registration (same technical content, fence phrases verbatim, all `OIDC_*` names, AADSTS table, U+2019 in FR, no mode-disclosure wording) | ✓ VERIFIED | `docs/wiki/en/deploy-sso-oidc.md:80-83, 91-92`; `docs/wiki/fr/deploy-sso-oidc.md:83-87, 96-98`; `wiki deploy-sso-oidc pages pin the APP_URL mandatory rule (EN + FR)` passes; wiki structure/i18n/validation-134/phase-gate green in 95/95 docs run |
| 17 | `test/oidc-docs.test.mjs` pins new APP_URL-mandatory claims across `.env.example`, `docs/DEPLOY.md`, both wiki twins; full doc-pin gate + lint + format pass | ✓ VERIFIED | 3 new pins `test/oidc-docs.test.mjs:399-451` pass; docs run 95/95; `npm run lint` exit 0; `npm run format:check` exit 0 |
| 18 | NV8 documentation consistency edge (193-03, `verification: backstop`): APP_URL mandatory rule, `${APP_URL}/api/auth/oidc/callback` form and boot-refusal wording agree across `.env.example`, `docs/DEPLOY.md` and both wiki twins; `docker-compose.yml` still forwards `APP_URL: ${APP_URL:-}` | ✓ VERIFIED | Direct reads of all four surfaces show the same rule; doc-pin tests pin the claims across all four; `docker-compose.yml:50` `APP_URL: ${APP_URL:-}` and `git diff c0ba8290..HEAD -- docker-compose.yml` empty |
| 19 | ROADMAP SC1: NV3 terminal verdict — member color payload rejected/normalised server-side and client avatar renderer validates/escapes attributes; no breakout or injected markup | ✓ VERIFIED | Rows 1-6 verified by code + tests + independent RED run at base; `REQUIREMENTS.md` NV3 `[x]` |
| 20 | ROADMAP SC2: NV8 terminal verdict — with `APP_URL` unset, forged `Host`/`x-forwarded-host` on `GET /api/auth/oidc/start` cannot emit forged redirect_uri (pinned base or refuse start) | ✓ VERIFIED | Rows 8-11 verified: fail-closed boot refusal + APP_URL-pinned positive control + independent RED at base; `REQUIREMENTS.md` NV8 `[x]` |
| 21 | ROADMAP SC3: every fixed lead ships a named regression test failing without the fix, red-then-green recorded in the phase summary | ✓ VERIFIED | RED commit `6982081c` precedes fix `0a5ccdc2` (NV3); RED `1a7b04b6` precedes fix `13c6042c` (NV8); summaries record RED output; independent base-tree run fails 10 named tests incl. both leads |
| 22 | ROADMAP SC4: `npm test`, `npm run lint`, `npm run format:check`, `npm run build` exit 0; no lead remains `needs-validation` | ✓ VERIFIED (phase scope) | `npm run lint` 0; `npm run format:check` 0; `npm run build` 0 (`✓ built in 332ms`); targeted suites 72/72, 131/131, 95/95 pass; full `npm test` exits 1 solely on pre-existing phase-unrelated `test/release-identity.test.mjs` (3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md`, reproduced at base `c0ba8290`, untouched by phase); NV3/NV8 Complete in `REQUIREMENTS.md`; no lead `needs-validation` |

**Score:** 21/22 truths verified (1 failed; 0 behavior-unverified)

### Deferred Items

None — the failed NV3 malformed-shape truth is not addressed by a later milestone phase (194 = NV4/NV7 delivery/tooling; 195 = CI supply-chain pinning; 196 = campaign close ledger). The code review disposition deferred WR-02/WR-03 as follow-ups (see Gap and Override suggestion), not as scheduled roadmap work.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | `MEMBER_COLOR_FALLBACK`, `isHexColor`, `normalizeMemberColors` called at read/write funnels (+ belt-and-braces `updateDoc`); `docFromClient` malformed-entry guard; NV8 boot gate after WR-04 block and before `server.listen` | ✓ VERIFIED | Lines 1677-1684 (normaliser), 1734 (read), 6066-6070 (guard), 6142 (write), 6367 (`updateDoc`), 17542-17550 (gate); wired, exercised by passing tests; no stubs/debt markers |
| `src/ui/helpers.js` | `HEX_COLOR` regex, `av()` colour validation + `#6B7280` fallback + `esc(ini)`, `avStack()` unchanged | ✓ VERIFIED | Lines 12-24; diff adds 8/removes 1; exercised by client tests; data flows from store to `style` attribute |
| `test/nv3-member-color.test.mjs` | 9 named NV3 tests (server write, read-heal, client, boundaries, absent-c, non-admin, malformed shapes, client av, source pin) | ✓ VERIFIED | All 9 present and pass (72/72 targeted run); no `.skip`/`.todo` |
| `test/nv8-oidc-redirect.test.mjs` | 4 named NV8 tests (boot gate, positive control, gate placement/variable naming, disabled/incomplete no-fire) | ✓ VERIFIED | All 4 present and pass (131/131 targeted run); no `.skip`/`.todo` |
| `test/oidc-docs.test.mjs` | 3 new APP_URL-mandatory doc pins across the four doc surfaces | ✓ VERIFIED | Lines 399-451; all pass in 95/95 docs run |
| `test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs` | `APP_URL: 'https://app.test'` on every OIDC-enabled boot; redirect_uri assertion | ✓ VERIFIED | 16 + 1 + 2 `APP_URL` sites; `oidc-sso.test.mjs:73` asserts `https://app.test/api/auth/oidc/callback`; suites pass |
| `.env.example` | APP_URL mandatory-under-OIDC wording; OIDC redirect note with `${APP_URL}/api/auth/oidc/callback`; pinned OIDC block untouched | ✓ VERIFIED | Lines 16-20 and 195-200; pinned block untouched in diff |
| `docs/DEPLOY.md` | APP_URL mandatory-under-OIDC paragraph; §5 recipe lead updated; recipe bodies untouched | ✓ VERIFIED | Lines 343-348, 674-679; diff only those two paragraphs |
| `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` | APP_URL mandatory rule in boot validation + Azure Portal step; EN/FR parity; U+2019 in FR | ✓ VERIFIED | EN 80-83, 91-92; FR 83-87, 96-98; wiki parity/i18n suites pass |
| `docker-compose.yml` (unchanged context) | forwards `APP_URL: ${APP_URL:-}` | ✓ VERIFIED | Line 50 present; zero diff since base |
| `test/helpers/server.mjs` (unchanged context) | `BASE_ENV` must not set `APP_URL` | ✓ VERIFIED | Zero diff since base |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| admin doc PUT `/api/workspaces/:slug` | `workspaces.doc` JSON stored | `docFromClient` → `normalizeMemberColors(next.data.members)` → `normalizeProjects(next)` | ✓ WIRED | `server.js:6066-6070, 6142`; `NV3 server write` / `NV3 non-admin write` pass; wire probe stored/served sanitised |
| stored `workspaces.doc` | served GET doc | `docForClient` → `normalizeDoc` → `normalizeMemberColors(out.data.members)` → `normalizeAssigneesData` | ✓ WIRED | `server.js:1734`; `NV3 server read-heal` passes |
| served member `c` | avatar `style` attribute | `store.S.data.members` → `av(id)` hex test → `#6B7280` fallback + `esc(ini)` | ✓ WIRED | `src/ui/helpers.js:12-24`; `NV3 client` + `NV3 client av()` pass |
| `src/ui/helpers.js` literals / markup | i18n scanner + shell count pins | `scanSource` in `test/i18n-ui-helpers.test.mjs`, count pins in `test/i18n-shell.test.mjs` | ✓ WIRED | Both suites green in 72/72 targeted run |
| env `OIDC_ENABLED` + selector/client id | `process.exit(1)` before `server.listen` | `createOidc(process.env…)` `:455` → `OIDC.enabled` → `main()` gate `:17542` | ✓ WIRED | `NV8 boot gate`, `NV8 gate placement`, `NV8 gate does not fire`, concurrency probe |
| env `APP_URL` | authorize/token `redirect_uri` | `APP_URL` const `:252` → `appBase(req)` `:7690` → `/api/auth/oidc/start` `redirectUri` `:8319` → `flow.redirectUri` | ✓ WIRED | `NV8 positive control` pass + 6-request probe; `oidc-sso.test.mjs:73` assertion |
| `APP_URL: 'https://app.test'` test pins | shared OIDC test helpers | `FSV_ENV`, `oidcEnv`, `oidcEntraEnv` + per-test env literals | ✓ WIRED | 19 sites across three SSO suites; 131/131 targeted run pass |
| `test/notif-email-link.test.mjs` WR-04 pin | gate ordering after MAILER block | keyword window/ordering assertions | ✓ WIRED | Pin passes in NV8 and docs targeted runs; server.js diff adds no WR-04 change |
| `.env.example` APP_URL | operator `.env` → container env → `APP_URL` const → NV8 gate | `docker-compose.yml:50` `APP_URL: ${APP_URL:-}` | ✓ WIRED | Read `.env.example:16-21`, compose `:50`, `server.js:252, 17542`; compose unchanged; doc pins pass |
| `docs/DEPLOY.md` APP_URL + §5 lead | EN/FR wiki twins | mirrored guidance + `test/wiki-validation-134.test.mjs` parity checks | ✓ WIRED | Wiki pages read; wiki suites + doc pins pass |
| `test/oidc-docs.test.mjs` / `test/notif-email-link.test.mjs` | real doc/env files | read + pin claims and untouched WR-04/activation text | ✓ WIRED | 95/95 docs run and 131/131 NV8 run |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `src/ui/helpers.js` `av()` | `m.c`, `m.name` | `store.S.data.members` ← GET `/api/workspaces/:slug` ← `normalizeDoc`/`docForClient` ← SQLite/Postgres `workspaces.doc` JSON | Yes — validated `c`/`ini` interpolated into rendered HTML; no static fallback | ✓ FLOWING |
| `server.js` boot gate | `OIDC.enabled`, `APP_URL` | `process.env` via `createOidc(process.env)` (`:455`) and `APP_URL` const (`:252`) | Yes — drives `process.exit(1)` vs `server.listen` | ✓ FLOWING |
| `server.js` `/api/auth/oidc/start` | `redirectUri` | `appBase(req)` = `APP_URL || publicBase(req)`; under the gate `APP_URL` is guaranteed non-empty | Yes — 302 Location query `redirect_uri` | ✓ FLOWING |
| docs surfaces (`.env.example`, `DEPLOY.md`, wiki) | static text | static files read by operator and by `test/oidc-docs.test.mjs` | N/A (no dynamic render) | N/A |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| NV3 targeted suite | `node --test test/nv3-member-color.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/client-surfaces.test.mjs test/self-visibility.test.mjs` | 72 tests / 72 pass / 0 fail, exit 0 | ✓ PASS |
| NV8 targeted suite | `node --test test/nv8-oidc-redirect.test.mjs test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/notif-email-link.test.mjs test/server-boot.test.mjs` | 131 tests / 131 pass / 0 fail, exit 0 | ✓ PASS |
| Docs targeted suite | `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/notif-email-link.test.mjs` | 95 tests / 95 pass / 0 fail, exit 0 | ✓ PASS |
| Red-first proof at base `c0ba8290` | `cd /tmp/opencode/p193-base && node --test test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs` (base tree + copied new test files) | 13 tests / 3 pass / 10 fail — named failures incl. both leads (NV3 write/heal/client/boundaries/non-admin/malformed/av/source-pin, NV8 boot-gate/placement); controls pass at base as expected | ✓ PASS (red-first confirmed) |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) | ✓ PASS |
| Build | `npm run build` | exit 0 (`✓ built in 332ms`) | ✓ PASS |
| Full test suite | `npm test` | exit 1 — 3887 tests, 3845 pass, 1 fail (`test/release-identity.test.mjs`: 3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md`), 41 skipped; failure reproduced identically at base `c0ba8290`, untouched by phase | ✓ PASS (phase scope; pre-existing failure tracked since phase 191) |
| NV3 malformed-shapes server tolerance probe | `/tmp/opencode/p193-malformed-wire-probe.mjs` | PUT `[null,'x',7]` 200; GET non-array 200; GET `[null,'x',7]` 200; primitives pass through; stored null 500s next PUT | ✓ PASS for server normaliser; **✗ FAIL** for the `av()` half (below) |
| NV3 client `av()` malformed roster probe | `/tmp/opencode/p193-av-malformed-probe2.mjs` + `/tmp/opencode/p193-malformed-served-probe.mjs` | `av()` throws on non-array `members` (`members.find is not a function`), null entry (`reading 'id'`), nameless object (`reading 'split'`); stored `[null,'x',7]` served unchanged on GET (200) → members-page render throws | ✗ FAIL (supports failed truth #7) |
| NV8 concurrency probe | `/tmp/opencode/p193-nv8-concurrency-probe.mjs` | 2 concurrent boot spawns (OIDC enabled, empty `APP_URL`) both exit 1 naming both vars; 6 concurrent `/api/auth/oidc/start` all 302 `redirect_uri=https://app.test/api/auth/oidc/callback`, `evil:false` | ✓ PASS |
| Debt-marker scan | `grep -nE "TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER"` over all 12 phase-changed files + stub-pattern scan on server/helpers diff additions | 0 matches | ✓ PASS |
| Git state | `git status --porcelain` + `git log --oneline -1` | clean tree at `bf4d3d17` | ✓ PASS |

**Test Quality Audit:** no `.skip`/`.todo`/commented-out tests in the phase test files; the named tests assert concrete values (exact `#6B7280`/`#ABCDEF` colours, exact `https://app.test/api/auth/oidc/callback` redirect URI, exit 1 + both variable names, decoded GET body shapes, rendered HTML substrings) rather than truthiness; source pins read real source slices. The one coverage hole is the malformed-shapes cell, which exercises server GET/PUT only and leaves the `av()` half of the backstop truth untested (see Gap).

### Probe Execution

No probe scripts declared or present (`find scripts -path '*/tests/probe-*.sh'` empty; no probe references in PLAN/SUMMARY) — Step 7c SKIPPED. Targeted `node --test` suites and ad-hoc probes above serve as deterministic evidence.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| NV3 | 193-01 | A stored workspace member color cannot break out of the avatar `style` attribute or inject markup — server-side validation/normalisation plus safe client attribute handling — pinned by a named regression test failing without the fix | ✓ SATISFIED | `server.js:1677-1684, 1734, 6142, 6367`; `src/ui/helpers.js:12-24`; `test/nv3-member-color.test.mjs` 9 tests pass; independent RED at base; `REQUIREMENTS.md` NV3 `[x]` |
| NV8 | 193-02, 193-03 | OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start) — pinned by a named regression test failing without the fix | ✓ SATISFIED | `server.js:17542-17550` boot gate + `:252, 7690, 8319` pinned base; `test/nv8-oidc-redirect.test.mjs` 4 tests pass; docs surfaces + `test/oidc-docs.test.mjs` pins pass; independent RED at base; `REQUIREMENTS.md` NV8 `[x]` |

No orphaned requirements: `REQUIREMENTS.md` maps only NV3 and NV8 to Phase 193, and both are claimed by the plans' `requirements` frontmatter (193-01 → NV3; 193-02, 193-03 → NV8).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None found (0 `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers across all 12 changed files; no stub returns, no hardcoded empty data, no console-only handlers in the diff additions) | — | — |

**Review disposition (context, not an automatic pass):** `193-REVIEW.md` recorded 3 warnings, all dispositioned `deferred` in `193-REVIEW-DISPOSITION.md` (open: 0, total: 3):
- **WR-01** — docs/pins say "whenever `OIDC_ENABLED=true`" while the gate keys on resolved `OIDC.enabled`; deferred (doc wording nuance; docs truth #13-18 as specified is met).
- **WR-02** — malformed-roster guard still 500s on a stored `null` member and persists primitive entries; deferred (pre-existing, outside NV3 colour scope).
- **WR-03** — `av()` throws on missing or non-string member `name`; deferred (pre-existing, nameless-member hardening follow-up).
WR-02 and WR-03 directly contradict the `av()`/malformed shape clause of truth #7 and are the basis of the gap below; their `deferred` disposition is the developer's stated intent, so an override suggestion is included.

### Prohibitions (Unresolved — Flagged)

All 13 plan prohibitions are `status: unresolved`, descriptor-less (no `verification` tier, no wired enforcement evidence). Per the fail-closed disposition (ADR-550 D5d), none may be silently green: each is flagged **`unverified-prohibition — human review recommended`**. The LLM-judge inspection verdicts below are non-authoritative and recorded for human review:

| # | Plan | Prohibition | Inspection verdict | Evidence | Flag |
| - | ---- | ----------- | ------------------ | -------- | ---- |
| 1 | 193-01 | MUST NOT add a new `fail()` error code, i18n key, or 400 rejection for an invalid member colour — normalise to `#6B7280` instead | compliant | server.js diff adds no `fail(`; source pin asserts no `fail(` in helper; i18n pins green | unverified-prohibition — human review recommended |
| 2 | 193-01 | MUST NOT inject a `c` key into members that omit it on either funnel | compliant | `'c' in m` guard `server.js:1682`; `NV3 absent-c preservation` passes | unverified-prohibition — human review recommended |
| 3 | 193-01 | MUST NOT fix only one funnel; both `normalizeDoc` and `docFromClient` must normalise | compliant | Calls at `:1734`, `:6142`, `:6367`; source pin asserts both funnels | unverified-prohibition — human review recommended |
| 4 | 193-01 | MUST NOT add new `data-a`/`data-v` markup or English literals to `src/ui/helpers.js`, or change `avStack()` | compliant | helpers diff only regex/hex/`esc(ini)`/comment; `avStack` unchanged; 634/96 counts green | unverified-prohibition — human review recommended |
| 5 | 193-01 | MUST NOT touch adjacent raw team-colour sinks in `src/pages/members.js`, non-admin membership write semantics, or add dependencies | compliant | zero diff on `src/pages/members.js` and `package.json`; non-admin branch unchanged | unverified-prohibition — human review recommended |
| 6 | 193-02 | MUST NOT modify the WR-04 MAILER boot gate block or insert the OIDC gate before it or inside its 800-character keyword window | compliant | server.js +44/-0; OIDC block after MAILER block; placement pin + notif-email-link pin pass | unverified-prohibition — human review recommended |
| 7 | 193-02 | MUST NOT add `APP_URL` to `BASE_ENV` in `test/helpers/server.mjs` or let the gate pass silently under test env | compliant | `test/helpers/server.mjs` zero diff; boot-gate test passes with APP_URL unset | unverified-prohibition — human review recommended |
| 8 | 193-02 | MUST NOT add a new `OIDC_*` variable, or change OIDC crypto, flow-cookie, or `createOidc` behaviour | compliant | server.js diff only NV3 + NV8 gate; docs name only existing `OIDC_ENABLED`; OIDC suites pass | unverified-prohibition — human review recommended |
| 9 | 193-02 | MUST NOT refuse only at the `/api/auth/oidc/start` route instead of failing closed at boot, and MUST NOT edit `docker-compose.yml` | compliant | gate in `main()` `:17542` before `:17597`; start route unchanged; compose zero diff | unverified-prohibition — human review recommended |
| 10 | 193-03 | MUST NOT reword or rewrap the pinned `.env.example` OIDC comment block, the `docs/DEPLOY.md` §5 pinned phrases, or the four recipe bodies | compliant | `.env.example` pinned block untouched; DEPLOY diff only the two paragraphs; oidc-docs pins pass | unverified-prohibition — human review recommended |
| 11 | 193-03 | MUST NOT add a new `OIDC_*` env variable name anywhere in `.env.example`, `docs/DEPLOY.md`, or the wiki pages | compliant | added-lines grep yields only existing `OIDC_ENABLED` | unverified-prohibition — human review recommended |
| 12 | 193-03 | MUST NOT edit only one language of the wiki twin; every EN edit mirrored in FR with U+2019 apostrophes | compliant | EN/FR both updated; pins assert parity + no ASCII apostrophe in FR bullet; wiki suites green | unverified-prohibition — human review recommended |
| 13 | 193-03 | MUST NOT change `docker-compose.yml` or production code in this plan, and MUST NOT add wording that discloses the OIDC mode in the UI | compliant | 193-03 commits touch docs + `test/oidc-docs.test.mjs` only; compose zero diff; wiki fence/validation tests green | unverified-prohibition — human review recommended |

### Human Verification Required

Status is `gaps_found` (Rule 1 precedence: one must-have truth FAILED). Independently, the 13 flagged prohibitions above (`unverified-prohibition — human review recommended`) require human resolution before this phase's verdict can be treated as fully green — the LLM-judge verdicts are non-authoritative and must not be read as passed.

### Override Suggestion

Truth #7 fails on a deviation the developer has already reviewed and dispositioned (`193-REVIEW-DISPOSITION.md`: WR-02, WR-03 `deferred` — pre-existing, outside the NV3 colour-normalisation/escaping scope). If that deviation is accepted, add to this file's frontmatter and re-run verification:

```yaml
overrides:
  - must_have: "NV3 malformed-shape edge (backstop): normalizeMemberColors and av() tolerate non-array members, null/primitive member entries, and non-object members without throwing"
    reason: "Server normaliser tolerates all malformed shapes and is pinned by test; client av()/mem() malformed-roster hardening is pre-existing (WR-02/WR-03) and explicitly deferred in 193-REVIEW-DISPOSITION.md, outside the NV3 colour normalisation/escaping scope"
    accepted_by: "{your name}"
    accepted_at: "{current ISO timestamp}"
```

### Gaps Summary

**Gap 1 (blocker — failed backstop truth):** `NV3 malformed-shape edge (193-01)` requires **both** `normalizeMemberColors` and `av()` to tolerate non-array `members`, null/primitive entries and non-object members without throwing. The server normaliser does (code read + passing `NV3 malformed shapes…` test + probe). The client does not: `av(id)` resolves through `mem(id)` → `D().members.find(...)` unguarded and dereferences `m.name.split`; direct probes show throws for non-array `members`, null roster entries and nameless member objects, and a stored `[null,'x',7]` roster is served 200 unchanged on GET and breaks the members-page render. The plan-mandated malformed-shapes test only exercises server GET/PUT, so no test catches the client half. Code review recorded the same two gaps as WR-02 and WR-03 and the developer dispositioned both `deferred`; the gap stands until the client path is guarded (plus a behavioral test) or an explicit override accepts the deferred disposition.

The phase's two roadmap deliverables themselves are met: NV3's malicious member-colour breakout is closed at both server funnels and in `av()` (safe fallback + escaped initials), and NV8 fails closed at boot when `APP_URL` is empty with an APP_URL-pinned positive control — both with named tests proven red-first (independently reproduced at base `c0ba8290`: 10 named failures). Documentation surfaces agree across `.env.example`, `docs/DEPLOY.md` and both wiki twins. Targeted suites (72/72, 131/131, 95/95), lint, format and build pass; the only full-suite failure is the pre-existing, phase-unrelated `test/release-identity.test.mjs` CHANGELOG-link check tracked since phase 191. Thirteen unresolved plan prohibitions are flagged for human review and must not be treated as silently passed.

---

_Verified: 2026-12-18T17:30:36Z_
_Verifier: the agent (gsd-verifier)_
