---
phase: 193-client-oidc-surfaces
verified: 2026-12-18T19:05:46Z
status: human_needed
score: 27/27 must-haves verified
covered_files:
  - .env.example
  - .planning/phases/193-client-oidc-surfaces/193-01-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-01-SUMMARY.md
  - .planning/phases/193-client-oidc-surfaces/193-02-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-02-SUMMARY.md
  - .planning/phases/193-client-oidc-surfaces/193-03-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-03-SUMMARY.md
  - .planning/phases/193-client-oidc-surfaces/193-04-PLAN.md
  - .planning/phases/193-client-oidc-surfaces/193-04-SUMMARY.md
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - server.js
  - src/core/store.js
  - src/ui/helpers.js
  - test/domain-admission-sso.test.mjs
  - test/groups-sso.test.mjs
  - test/nv3-member-color.test.mjs
  - test/nv8-oidc-redirect.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-sso.test.mjs
covered_digest: "v2:sha256:cbdf486f8514344a3dc7d9d236b0e052052e4e3f80dd0bf7a4d3c038f6cab63b"
behavior_unverified: 0
overrides_applied: 0
flagged_prohibitions: 17
re_verification:
  previous_status: gaps_found
  previous_score: 21/22
  gaps_closed:
    - "NV3 malformed-shape edge (backstop): normalizeMemberColors and av() tolerate non-array members, null/primitive member entries, and non-object members without throwing; malformed entries pass through unchanged, while any object member with a present invalid c is still rewritten."
  gaps_remaining: []
  regressions: []
prohibitions:
  - plan: 193-01
    statement: "MUST NOT add a new fail() error code, i18n key, or 400 rejection for an invalid member colour — normalise to #6B7280 instead."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff adds no fail( call (only a comment naming 'never a fail()'); NV3 source pin asserts no fail( in the helper; i18n pins green in the 212-test run."
  - plan: 193-01
    statement: "MUST NOT inject a c key into members that omit it on either funnel."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "'c' in m guard at server.js:1682; NV3 absent-c preservation test passes (stored and served member has no c key)."
  - plan: 193-01
    statement: "MUST NOT fix only one funnel (read or write); both normalizeDoc and docFromClient must normalise."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "normalizeDoc call server.js:1734, docFromClient call :6148, updateDoc belt-and-braces :6373; source pin asserts both; write/read-heal tests pass."
  - plan: 193-01
    statement: "MUST NOT add new data-a/data-v markup or English literals to src/ui/helpers.js, or change avStack()."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "helpers.js diff adds only HEX_COLOR regex, hex literals, comment and name/esc(ini) wiring; avStack() byte-identical; i18n-shell 634 data-a / 96 data-v counts green."
  - plan: 193-01
    statement: "MUST NOT touch adjacent raw team-colour sinks in src/pages/members.js, non-admin membership write semantics, or add dependencies."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "git diff base..HEAD touches neither src/pages/members.js nor package.json; non-admin membership branch server.js:6068-6069 semantics unchanged."
  - plan: 193-02
    statement: "MUST NOT modify the WR-04 MAILER boot gate block or insert the OIDC gate before it or inside its 800-character keyword window."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff has no removed/changed WR-04 lines; OIDC gate at :17548 after the MAILER block ending :17542; NV8 gate placement pin and notif-email-link WR-04 pin pass."
  - plan: 193-02
    statement: "MUST NOT add APP_URL to BASE_ENV in test/helpers/server.mjs or otherwise let the gate pass silently under test env."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "test/helpers/server.mjs zero diff since base (grep APP_URL empty); boot-gate test passes with APP_URL unset."
  - plan: 193-02
    statement: "MUST NOT add a new OIDC_* variable, or change OIDC crypto, flow-cookie, or createOidc behaviour."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "server.js diff only NV3 normaliser/guards/calls + NV8 gate; docs added lines name only existing OIDC_ENABLED; OIDC suites pass."
  - plan: 193-02
    statement: "MUST NOT refuse only at the /api/auth/oidc/start route instead of failing closed at boot, and MUST NOT edit docker-compose.yml (already forwards APP_URL)."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "gate in main() at server.js:17548 before server.listen; start route keeps only its existing !OIDC.enabled guard; docker-compose.yml zero diff and still forwards APP_URL: ${APP_URL:-} at :50."
  - plan: 193-03
    statement: "MUST NOT reword or rewrap the pinned .env.example OIDC comment block (lines 178-193), the docs/DEPLOY.md §5 pinned phrases, or the four recipe bodies."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: ".env.example diff adds only lines 16-20 and 198-200; pinned OIDC block untouched; DEPLOY diff only the APP_URL/section-5 lead additions; oidc-docs pins pass."
  - plan: 193-03
    statement: "MUST NOT add a new OIDC_* env variable name anywhere in .env.example, docs/DEPLOY.md, or the wiki pages."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "added-lines grep over .env.example, docs/DEPLOY.md and docs/wiki yields only the existing OIDC_ENABLED."
  - plan: 193-03
    statement: "MUST NOT edit only one language of the wiki twin; every EN edit must be mirrored in the FR page with the same technical content and U+2019 apostrophes."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "EN :80-83, :91-92 and FR :83-87, :96-98 both carry the rule with U+2019 apostrophes; doc pins assert EN+FR parity; wiki suites pass (75/75)."
  - plan: 193-03
    statement: "MUST NOT change docker-compose.yml or production code in this plan, and MUST NOT add wording that discloses the OIDC mode in the UI."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "193-03 commits dad3ed69/421ee9b4/30d1c70d touch only .env.example, docs/DEPLOY.md, wiki twins and test/oidc-docs.test.mjs; compose zero diff; wiki fence/validation tests pass."
  - plan: 193-04
    statement: "MUST NOT drop, coerce or rewrite non-object roster entries on the READ funnel (normalizeDoc/normalizeMemberColors) — a directly stored malformed roster is served unchanged; dropping non-object entries applies ONLY to the persisted write roster in docFromClient."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "normalizeMemberColors/normalizeDoc unchanged from 193-01; NV3 malformed read test asserts [null,'x',7] and 'not-an-array' served unchanged on GET; write-side drop only in docFromClient:6078."
  - plan: 193-04
    statement: "MUST NOT add a new fail() error code, i18n key, or 400 rejection for a malformed member roster — tolerate/clamp instead."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "193-04 diff adds no fail( or 400 rejection; malformed PUTs return 200; i18n pins green."
  - plan: 193-04
    statement: "MUST NOT add new data-a/data-v markup or user-facing English literals to src/ui/helpers.js or src/core/store.js, or change avStack() output."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "store.js diff adds only the guarded mem() expression; helpers.js adds only name coercion/filter(Boolean)/esc(name) with existing hex literals; avStack() unchanged; i18n helper/shell pins green."
  - plan: 193-04
    statement: "MUST NOT change object-member role-gate/pinning semantics, absent-c preservation, or the present-invalid-c normalisation rule, and MUST NOT touch src/pages/members.js or adjacent team-colour sinks or add dependencies."
    status: unresolved
    flagged: true
    judge_verdict: compliant
    evidence: "docFromClient role gates/self-tz/pinning unchanged; absent-c and boundary tests pass; git diff base..HEAD touches neither src/pages/members.js nor package.json."
human_verification:
  - test: "Human review of unresolved prohibition 193-01 #1 — no new fail() error code, i18n key, or 400 rejection for invalid member colours"
    expected: "Confirm invalid member colours normalise to #6B7280 instead of erroring (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — fail-closed disposition requires human resolution before treating the phase verdict as fully green."
  - test: "Human review of unresolved prohibition 193-01 #2 — absent c never injected on either funnel"
    expected: "Confirm members without c keep no c key (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-01 #3 — both doc funnels normalise member colours"
    expected: "Confirm normalizeDoc and docFromClient both normalise (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-01 #4 — no new data-a/data-v markup or English literals in helpers.js, avStack unchanged"
    expected: "Confirm i18n counts and avStack output unchanged (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-01 #5 — no touch to members.js team-colour sinks, non-admin membership semantics, or dependencies"
    expected: "Confirm zero diff on those surfaces (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-02 #1 — WR-04 MAILER boot gate block untouched and OIDC gate inserted after it"
    expected: "Confirm WR-04 block byte-identical and gate ordering (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-02 #2 — APP_URL not added to BASE_ENV"
    expected: "Confirm test/helpers/server.mjs BASE_ENV unchanged (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-02 #3 — no new OIDC_* variable or OIDC crypto/flow/createOidc behaviour change"
    expected: "Confirm OIDC contract unchanged (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-02 #4 — fail-closed at boot (not route-only), docker-compose.yml untouched"
    expected: "Confirm gate placement and compose zero diff (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-03 #1 — pinned .env.example OIDC block, DEPLOY §5 phrases and recipe bodies untouched"
    expected: "Confirm only additive doc hunks (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-03 #2 — no new OIDC_* env variable name in docs surfaces"
    expected: "Confirm added lines name only existing OIDC_ENABLED (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-03 #3 — EN/FR wiki twin parity with U+2019 apostrophes"
    expected: "Confirm both language pages updated with matching technical content (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-03 #4 — no compose/production changes in 193-03 and no mode-disclosure-in-UI wording"
    expected: "Confirm doc/test-only commits and fence phrases intact (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-04 #1 — read funnel passes malformed entries through unchanged; drop is write-only"
    expected: "Confirm read pass-through and write-only drop (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-04 #2 — no new fail() code, i18n key, or 400 for malformed rosters"
    expected: "Confirm tolerate/clamp behaviour (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-04 #3 — no new data-a/data-v markup or English literals in helpers.js/store.js, avStack unchanged"
    expected: "Confirm i18n pins green and avStack unchanged (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
  - test: "Human review of unresolved prohibition 193-04 #4 — role-gate/pinning/absent-c/present-invalid-c rules unchanged; members.js and deps untouched"
    expected: "Confirm locked 193-01 behaviour preserved (LLM-judge verdict: compliant)"
    why_human: "Plan prohibition is unresolved/descriptor-less — non-authoritative LLM-judge verdict only."
advisory: []
---

# Phase 193: Client & OIDC Surfaces Verification Report

**Phase Goal:** NV3 (member-color avatar style injection) and NV8 (OIDC redirect_uri derivation when APP_URL is unset)
**Verified:** 2026-12-18T19:05:46Z
**Status:** human_needed (automated checks all pass; 17 unresolved plan prohibitions require human resolution — see Prohibitions and Human Verification Required)
**Re-verification:** Yes — after gap-closure plan 193-04 (NV3 malformed roster tolerance) and its code-review remediation (CR-01, WR-02, WR-03)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | NV3 server write (193-01): admin doc PUT with malicious member `c` stores safe 6-hex `#6B7280`; next GET serves the same safe colour; payload never stored/served | ✓ VERIFIED | `server.js:6148` `normalizeMemberColors(next.data.members)` in `docFromClient` + `:6373` belt-and-braces in `updateDoc`; `NV3 server write…` test passes |
| 2 | NV3 server read-heal (193-01): DB-seeded pre-poisoned stored doc healed on GET, served `#6B7280`, no payload | ✓ VERIFIED | `server.js:1734` call in `normalizeDoc`; `NV3 server read-heal…` test passes |
| 3 | NV3 normalisation boundary (193-01): valid hex passes unchanged; present invalid values (5-hex, non-hex, number/object/null) → `#6B7280`; absent `c` gets no `c` key | ✓ VERIFIED | `server.js:1677-1684` (`isHexColor`, `'c' in m` guard); `NV3 boundaries…` and `NV3 absent-c preservation…` tests pass |
| 4 | NV3 client (193-01): `av(id)` validates `m.c` against `/^#[0-9a-f]{6}$/i`, falls back to `#6B7280`, wraps initials in `esc()`; no breakout/markup; escaped HTML-bearing initials | ✓ VERIFIED | `src/ui/helpers.js:12-26` (`HEX_COLOR`, fallback `#6B7280`, `esc(ini)`); `NV3 client…` and `NV3 client av()…` tests pass |
| 5 | NV3 both-funnel protection (193-01): malicious `c` cleaned on write and healed on GET; invalid colour never an API error (no new `fail()`/i18n key) | ✓ VERIFIED | Both funnel calls above + `updateDoc`; `NV3 server write`, `NV3 server read-heal`, `NV3 non-admin write` pass; source pin asserts no `fail(` |
| 6 | NV3 client i18n surface unchanged (193-01): no new English string or `data-a`/`data-v` sites; i18n pins stay green | ✓ VERIFIED | helpers diff only regex/hex/comment/wiring; `avStack()` unchanged; `i18n-ui-helpers` + `i18n-shell` pass (634/96 counts green) |
| 7 | NV3 malformed-shape edge (193-01, backstop): `normalizeMemberColors` and `av()` tolerate non-array `members`, null/primitive entries, non-object members without throwing; malformed entries pass through unchanged; present invalid `c` on object members still rewritten | ✓ VERIFIED (gap closed by 193-04) | Server half: `server.js:1679-1684` + read pass-through test. Client half: guarded `mem()` `src/core/store.js:496-501` + name-coerced `av()` `src/ui/helpers.js:17-25`; `NV3 malformed client av()…` and `NV3 malformed read…` tests pass. Previously failed truth now closed |
| 8 | NV8 boot refusal (193-02): OIDC enabled + complete config + empty/unset `APP_URL` → exit 1 before listening; stderr names both variables; named test red on unfixed tree | ✓ VERIFIED | `server.js:17548-17554` gate before `server.listen`; `test/nv8-oidc-redirect.test.mjs` `NV8 boot gate…` passes; prior pass recorded independent RED at base + spawnSync exit 1 |
| 9 | NV8 positive control (193-02): `APP_URL` set + `TRUST_PROXY=true` + forged `x-forwarded-host` → 302 `redirect_uri=https://app.test/api/auth/oidc/callback`, no `evil.example` | ✓ VERIFIED | `NV8 positive control…` test passes; `appBase(req)` → `APP_URL` pin (`server.js:7696, 8325`); prior concurrency probe confirmed |
| 10 | NV8 boot-gate ordering (193-02): refusal before port bind; WR-04 MAILER block untouched; no fire when OIDC disabled/incomplete | ✓ VERIFIED | `server.js:17536` MAILER then `:17548` OIDC gate; `NV8 gate placement…` + `NV8 gate does not fire…` tests pass; `test/notif-email-link.test.mjs` WR-04 pin green |
| 11 | NV8 existing flows (193-02): every OIDC-enabled boot in `oidc-sso` (incl. `FSV_ENV`), `domain-admission-sso`, `groups-sso` carries `APP_URL: 'https://app.test'`; redirect_uri assertion updated; disabled rows and `BASE_ENV` unchanged | ✓ VERIFIED | 19 `APP_URL` sites (16+1+2); `test/oidc-sso.test.mjs:73` expects `https://app.test/api/auth/oidc/callback`; `test/helpers/server.mjs` zero diff; SSO suites pass |
| 12 | NV8 concurrency edge (193-02, backstop): gate synchronous before listen; boot-frozen `OIDC.enabled`/`APP_URL` constants → concurrent starts build same pinned redirect_uri | ✓ VERIFIED | Prior pass direct concurrency probe (2 concurrent boots both exit 1; 6 concurrent start requests all pinned, `evil:false`); constants unchanged this round; gate remains before listen |
| 13 | `.env.example` APP_URL/OIDC notes (193-03): mandatory under `SMTP_HOST` or `OIDC_ENABLED=true`; redirect note states `${APP_URL}/api/auth/oidc/callback` + boot refusal | ✓ VERIFIED | `.env.example:16-21, 198-200` read; `oidc-docs` pin passes |
| 14 | `.env.example` pinned OIDC block byte-identical; no new `OIDC_*` name in `.env.example`/`docs/DEPLOY.md` | ✓ VERIFIED | Diff adds only lines 16-20 and 198-200; pinned block untouched; added-lines grep yields only existing `OIDC_ENABLED` |
| 15 | `docs/DEPLOY.md` APP_URL OIDC paragraph + §5 recipe lead (mandatory + exact callback); recipe bodies untouched | ✓ VERIFIED | `docs/DEPLOY.md:343-348, 675-676` read; diff only additive; `docs/DEPLOY.md pins…` test passes |
| 16 | Wiki EN + FR document APP_URL mandatory rule in boot validation + Azure Portal registration, parity, fence phrases/OIDC_* names/AADSTS intact, U+2019 in FR, no mode-in-UI wording | ✓ VERIFIED | `docs/wiki/en/deploy-sso-oidc.md:80-83, 91-92`; `docs/wiki/fr/deploy-sso-oidc.md:83-87, 96-98`; wiki suites + doc pins pass (75/75) |
| 17 | `test/oidc-docs.test.mjs` pins new APP_URL claims across four surfaces; full doc-pin gate + lint + format pass | ✓ VERIFIED | 3 new pins pass in 212-test targeted run; `oidc-docs` suite green; lint/format/build exit 0 |
| 18 | NV8 documentation consistency edge (193-03, backstop): mandatory rule/callback form/boot-refusal wording agree across four surfaces; `docker-compose.yml` still forwards `APP_URL: ${APP_URL:-}` | ✓ VERIFIED | All four surfaces read; pins assert; `docker-compose.yml:50` intact, zero diff |
| 19 | ROADMAP SC1: NV3 terminal verdict — member colour payload normalised server-side and client avatar validates/escapes; no breakout/injected markup | ✓ VERIFIED | Truths 1-7 verified by code, tests and RED-first history |
| 20 | ROADMAP SC2: NV8 terminal verdict — `APP_URL` unset cannot yield forged redirect_uri (fail-closed boot refusal + pinned base) | ✓ VERIFIED | Truths 8-12 verified by code, tests and prior independent RED/concurrency probes |
| 21 | ROADMAP SC3: every fixed lead ships a named regression test failing without the fix, red-then-green recorded in phase summaries | ✓ VERIFIED | NV3 RED commit `6982081c` precedes fix `0a5ccdc2`; NV8 RED `1a7b04b6` precedes fix `13c6042c`; 193-04 RED `52c470df`/`e606049c` precede fixes `0d88ad7c`/`285d963f`; RED outputs recorded in summaries |
| 22 | ROADMAP SC4: `npm test`, `npm run lint`, `npm run format:check`, `npm run build` exit 0; no lead remains `needs-validation` | ✓ VERIFIED (phase scope) | Lint 0, format 0, build 0; targeted suites 212/212 + 75/75 pass; full `npm test` pre-existing phase-unrelated `test/release-identity.test.mjs` failure (documented, tracked since phase 191, untouched by phase) |
| 23 | NV3 malformed-shape client tolerance (193-04): `mem(id)` returns `undefined` for non-array `members`/null/primitive/id-less lookups and matches only object entries; `av(id)` never throws for non-array, `[null,'x',7]`, nameless records; empty-avatar markup for null/x/undefined lookups; nameless avatar valid hex/empty initials/no literal `undefined` | ✓ VERIFIED | `src/core/store.js:496-501` (`id === undefined/null` guard, `Array.isArray`, object + `!Array.isArray(m)` match); `src/ui/helpers.js:14-26` (name coercion, `.filter(Boolean)`, fallback); `NV3 malformed client av()…` test passes incl. id-less object cell and `av(undefined)` |
| 24 | NV3 malformed-shape server read pass-through (193-04): stored non-array `members` (`'not-an-array'`) or `[null,'x',7]` served 200 unchanged; `normalizeMemberColors` non-array no-op and leaves null/primitive untouched; object present invalid `c` still rewritten; absent `c` no key | ✓ VERIFIED | `normalizeMemberColors` `server.js:1679-1684` unchanged; `NV3 malformed read…` test asserts `[null,'x',7]` deep-equal malformed subset and `'not-an-array'` served as-is on 200 GET |
| 25 | NV3 malformed-shape server write tolerance (193-04 WR-02 reconciliation): junk-member PUT returns 200 and persists no non-object entries; directly stored null/primitive or non-array roster no longer 500s next admin PUT (200) and persisted roster objects-only; role-gate/pinning/doc-only `{...m, tz}`/post-gate normaliser unchanged | ✓ VERIFIED | `server.js:6061, 6073-6102` guards + `mergeClientDoc` `Array.isArray` guards `:2508, :2941-2944` (CR-01); `NV3 malformed write…` test covers stored `[null,'x',7]`, junk PUT, stored `'not-an-array'`, incoming `'not-an-array'`, stored `{}` — all 200, objects only |
| 26 | NV3 malformed-shape behavioral coverage (193-04): named tests fail on unfixed tree and pass after fix (client malformed + server stored-null/junk PUT); red-then-green recorded in 193-04-SUMMARY | ✓ VERIFIED | Tests present and passing; RED evidence recorded verbatim (`52c470df`: 2 fail; `e606049c`: 2 fail), green after `0d88ad7c`/`285d963f` (12 tests in NV3 file now; full targeted run 212/212) |
| 27 | NV3 locked-surface preservation (193-04): no new `fail()`/i18n key/400; no new `data-a`/`data-v` markup or English literals in helpers.js/store.js; `avStack()` unchanged; i18n pins green | ✓ VERIFIED | Diff adds none of those; `avStack()` byte-identical; `i18n-ui-helpers` + `i18n-shell` pass in 212/212 run |

**Score:** 27/27 truths verified (0 behavior-unverified)

### Deferred Items

None — all 22 prior must-haves and all 5 gap-closure must-haves are verified. The residual `me()`/`notifyMembers()`/`fmtComment()` malformed-roster crashes are explicitly out of scope per plan 193-04's scope boundary and prohibition 4 (recorded as follow-up observations below, not claimed by this phase).

### Advisory (New Scope, Unevidenced)

None — re-verification ran; no new-scope Step 7 blockers were found (0 debt markers, 0 stubs, 0 hollow wiring in the phase diff).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | NV3 `MEMBER_COLOR_FALLBACK`/`isHexColor`/`normalizeMemberColors` at read/write/updateDoc funnels; malformed-roster guards in `mergeClientDoc` + `docFromClient`; NV8 boot gate after WR-04 block before `server.listen` | ✓ VERIFIED | Lines 1677-1684, 1734, 2508, 2941-2944, 6061, 6073-6102, 6148, 6373, 17548-17554; all wired and exercised by passing tests |
| `src/core/store.js` | Guarded `mem(id)` (non-array → undefined, object-only match, null/undefined id → undefined); `me()` unchanged; no literals/markup | ✓ VERIFIED | Lines 496-501; diff only the mem declaration; exercised by client malformed test |
| `src/ui/helpers.js` | `HEX_COLOR`, `av()` name coercion + hex validation + `#6B7280` fallback + `esc(ini)`, `avStack()` unchanged | ✓ VERIFIED | Lines 12-26; diff adds name coercion/`.filter(Boolean)`/`esc(name)`/`esc(ini)` only; data flows from store to `style`/tooltip |
| `test/nv3-member-color.test.mjs` | 9 original + 2 red-first malformed tests + read pass-through + extended source pin (12 tests) | ✓ VERIFIED | 544 lines; all 12 tests present and pass; no `.skip`/`.todo`; every client test restores `store.S.data` |
| `test/nv8-oidc-redirect.test.mjs` | 4 named NV8 tests (boot gate, positive control, gate placement, no-fire) | ✓ VERIFIED | All 4 present and pass in 212-test run |
| `test/oidc-docs.test.mjs` | 3 new APP_URL-mandatory doc pins | ✓ VERIFIED | Pins pass in 212-test run |
| `test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs` | `APP_URL: 'https://app.test'` on every OIDC-enabled boot; redirect_uri assertion | ✓ VERIFIED | 16+1+2 sites; `oidc-sso.test.mjs:73` assertion; suites green |
| `.env.example` | APP_URL mandatory-under-OIDC wording; redirect note; pinned block untouched | ✓ VERIFIED | Lines 16-21, 198-200; diff additive only outside pinned block |
| `docs/DEPLOY.md` | APP_URL mandatory-under-OIDC paragraph; §5 recipe lead; recipe bodies untouched | ✓ VERIFIED | Lines 343-348, 675-676; diff additive only |
| `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` | APP_URL mandatory rule in boot validation + Azure Portal step; EN/FR parity; U+2019 FR | ✓ VERIFIED | EN 80-83, 91-92; FR 83-87, 96-98; wiki suites green |
| `docker-compose.yml` (unchanged context) | forwards `APP_URL: ${APP_URL:-}` | ✓ VERIFIED | Line 50 present; zero diff |
| `test/helpers/server.mjs` (unchanged context) | `BASE_ENV` must not set `APP_URL` | ✓ VERIFIED | Zero diff; grep APP_URL empty |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| admin doc PUT `/api/workspaces/:slug` | persisted `workspaces.doc` | `mergeClientDoc` guarded roster → `docFromClient` `docFromClient` roster filters → `normalizeMemberColors(next.data.members)` → `normalizeProjects` | ✓ WIRED | `server.js:6061-6102, 6148`; write/junk/non-array PUT tests pass |
| stored `workspaces.doc` | served GET doc | `docForClient` → `normalizeDoc` → `normalizeMemberColors(out.data.members)` | ✓ WIRED | `server.js:1734`; read-heal + malformed read pass-through tests pass |
| served member `c`/`name` | avatar HTML | `store.S.data.members` → guarded `mem(id)` → `av(id)` hex validation + `esc(ini)` | ✓ WIRED | `src/core/store.js:496-501`, `src/ui/helpers.js:12-26`; client tests pass incl. malformed cells |
| `src/ui/helpers.js`/`src/core/store.js` literals/markup | i18n scanner + shell count pins | `scanSource` + tree-wide `data-a`/`data-v` counts | ✓ WIRED | Both suites green in 212-test run |
| malformed stored roster | next admin PUT | `mergeClientDoc` `Array.isArray` guards `:2508, :2941` → `docFromClient` `storedMembers` guard `:6061` | ✓ WIRED | `NV3 malformed write…` covers stored `'not-an-array'`, `{}`, `[null,'x',7]`, incoming `'not-an-array'` — all 200 |
| env `OIDC_ENABLED` + selector/client id | `process.exit(1)` before `server.listen` | `createOidc` → `OIDC.enabled` → `main()` gate `:17548` | ✓ WIRED | Boot-gate, placement and no-fire tests pass; prior spawnSync/probe evidence |
| env `APP_URL` | authorize/token `redirect_uri` | `APP_URL` const → `appBase(req)` `:7696` → start route `:8325` → `flow.redirectUri` → exchange `:8367` | ✓ WIRED | Positive control test passes; `oidc-sso.test.mjs:73` assertion |
| `APP_URL: 'https://app.test'` pins | shared OIDC test helpers | `FSV_ENV`, `oidcEnv`, `oidcEntraEnv` + per-test envs | ✓ WIRED | 19 sites; SSO suites pass |
| `test/notif-email-link.test.mjs` WR-04 pin | gate ordering after MAILER block | keyword window/ordering assertions | ✓ WIRED | Pin passes in 75/75 docs run |
| `.env.example` APP_URL | operator env → `APP_URL` const → NV8 gate | `docker-compose.yml:50` | ✓ WIRED | Compose forwards APP_URL; compose unchanged |
| `docs/DEPLOY.md` + `.env.example` | EN/FR wiki twins | mirrored guidance + wiki parity tests | ✓ WIRED | Both wiki pages carry rule; wiki suites pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `src/ui/helpers.js` `av()` | `m.c`, `m.name` | `store.S.data.members` ← GET `/api/workspaces/:slug` ← `normalizeDoc`/`docForClient` ← `workspaces.doc` | Yes — validated `c`/`name`/`ini` interpolated into rendered HTML | ✓ FLOWING |
| `server.js` `mem` consumers (`mem()` client) | `members` roster | `store.S.data.members` populated from server doc; guarded lookup returns real entry or undefined | Yes — real member entries rendered; malformed entries yield empty avatar | ✓ FLOWING |
| `server.js` boot gate | `OIDC.enabled`, `APP_URL` | `process.env` via `createOidc(process.env)` and `APP_URL` const | Yes — drives `process.exit(1)` vs `server.listen` | ✓ FLOWING |
| `server.js` `/api/auth/oidc/start` | `redirectUri` | `appBase(req)` = `APP_URL || publicBase(req)`; gate guarantees `APP_URL` | Yes — 302 Location query `redirect_uri` | ✓ FLOWING |
| docs surfaces (`.env.example`, `DEPLOY.md`, wiki) | static text | static files read by operator and doc-pin tests | N/A (no dynamic render) | N/A |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Phase targeted suite | `node --test test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs test/oidc-docs.test.mjs test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/client-surfaces.test.mjs test/self-visibility.test.mjs` | 212 tests / 212 pass / 0 fail / 0 skipped, exit 0 | ✓ PASS |
| Wiki + doc-pin + WR-04 + boot suite | `node --test test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/notif-email-link.test.mjs test/server-boot.test.mjs` | 75 tests / 75 pass / 0 fail, exit 0 | ✓ PASS |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) | ✓ PASS |
| Build | `npm run build` | exit 0 (`✓ built in 366ms`; pre-existing unrelated INEFFECTIVE_DYNAMIC_IMPORT notice on `src/core/download.js`) | ✓ PASS |
| Debt-marker scan | `grep -nE "TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER"` over all phase-changed impl/test/doc files | 0 matches | ✓ PASS |
| Forbidden-surface diff check | `git diff --name-only base..HEAD -- src/pages/members.js package.json docker-compose.yml test/helpers/server.mjs test/helpers/oidc-idp.mjs` | empty | ✓ PASS |
| Added `fail(` / new `OIDC_*` docs names / 193-03 commit scope | diff/grep inspection | no added `fail(`; only existing `OIDC_ENABLED`; 193-03 commits touch docs + `test/oidc-docs.test.mjs` only | ✓ PASS |
| Prior-pass independent evidence carried forward | RED run at base `c0ba8290` (10 named failures), NV3 client malformed probe, NV8 concurrency probe (2 boot spawns / 6 concurrent starts) | Recorded in previous 193-VERIFICATION.md; production code for those behaviours unchanged since | ✓ PASS (carried forward) |
| Known pre-existing failure (out of scope) | `test/release-identity.test.mjs` | Fails on three CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` — tracked since phase 191, unchanged, untouched by phase 193 | Not a phase regression |

**Test Quality Audit:** no `.skip`/`.todo`/commented-out tests across the phase test files; named tests assert concrete values (exact `#6B7280`/`#ABCDEF` colours, exact `https://app.test/api/auth/oidc/callback`, exit 1 + both variable names, decoded GET bodies, rendered HTML substrings, persisted SQLite row shapes). Source pins read real source slices. Red-first ordering verified in git history (test commits precede fix commits for both leads and both gap-closure rounds).

### Probe Execution

No probe scripts declared or present — Step 7c SKIPPED. Targeted `node --test` suites above serve as deterministic evidence.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| NV3 | 193-01, 193-04 | A stored workspace member color cannot break out of the avatar `style` attribute or inject markup — server-side validation/normalisation plus safe client attribute handling — pinned by a named regression test failing without the fix | ✓ SATISFIED | `server.js:1677-1684, 1734, 6148, 6373`; `src/core/store.js:496-501`; `src/ui/helpers.js:12-26`; NV3 suite (12 tests) passes; prior independent RED at base; malformed-roster closing truth closed by 193-04 |
| NV8 | 193-02, 193-03 | OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start), pinned by a named regression test failing without the fix | ✓ SATISFIED | `server.js:17548-17554` boot gate + `:7696, 8325` pinned base; NV8 suite (4 tests) passes; docs surfaces + `test/oidc-docs.test.mjs` pins pass; prior independent RED at base |

No orphaned requirements: `REQUIREMENTS.md` maps only NV3 and NV8 to Phase 193; both are claimed by plan frontmatter (193-01 → NV3; 193-02, 193-03 → NV8; 193-04 → NV3). Note: `REQUIREMENTS.md` currently shows NV3/NV8 unchecked with Traceability "Gaps Found" from commit `2ae79469` (premature-completion revert after the previous gap report); the verifier does not edit REQUIREMENTS.md — status sync is the orchestrator's step after this report.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None found (0 `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` across all phase-changed files; no stub returns, no hardcoded empty data, no console-only handlers in diff additions) | — | — |

### Prohibitions (Unresolved — Flagged)

All 17 plan prohibitions (5 in 193-01, 4 in 193-02, 4 in 193-03, 4 in 193-04) are `status: unresolved`, descriptor-less (no `verification` tier, no wired enforcement evidence). Per the fail-closed disposition (ADR-550 D5d), none may be silently green: each is flagged **`unverified-prohibition — human review recommended`**. The LLM-judge inspection verdicts below are non-authoritative and recorded for human review only.

| # | Plan | Prohibition | Inspection verdict | Evidence | Flag |
| - | ---- | ----------- | ------------------ | -------- | ---- |
| 1 | 193-01 | MUST NOT add a new `fail()` error code, i18n key, or 400 rejection for an invalid member colour | compliant | server.js diff adds no `fail(`; source pin asserts none in helper; i18n pins green | unverified-prohibition — human review recommended |
| 2 | 193-01 | MUST NOT inject a `c` key into members that omit it | compliant | `'c' in m` guard; absent-c preservation test passes | unverified-prohibition — human review recommended |
| 3 | 193-01 | MUST NOT fix only one funnel; both `normalizeDoc` and `docFromClient` must normalise | compliant | Calls at `:1734`, `:6148`, `:6373`; source pin asserts both | unverified-prohibition — human review recommended |
| 4 | 193-01 | MUST NOT add new `data-a`/`data-v` markup or English literals to `helpers.js`, or change `avStack()` | compliant | helpers diff only regex/hex/comment/wiring; `avStack` unchanged; 634/96 counts green | unverified-prohibition — human review recommended |
| 5 | 193-01 | MUST NOT touch team-colour sinks in `members.js`, non-admin write semantics, or add dependencies | compliant | zero diff on `src/pages/members.js` and `package.json`; non-admin branch unchanged | unverified-prohibition — human review recommended |
| 6 | 193-02 | MUST NOT modify the WR-04 MAILER boot gate block or insert the OIDC gate before/inside its 800-char window | compliant | WR-04 block unchanged; OIDC gate after it; placement + notif-email-link pins pass | unverified-prohibition — human review recommended |
| 7 | 193-02 | MUST NOT add `APP_URL` to `BASE_ENV` or let the gate pass silently under test env | compliant | `test/helpers/server.mjs` zero diff; boot-gate test passes with APP_URL unset | unverified-prohibition — human review recommended |
| 8 | 193-02 | MUST NOT add a new `OIDC_*` variable or change OIDC crypto/flow-cookie/`createOidc` behaviour | compliant | server diff only NV3 + NV8 gate; docs name only existing `OIDC_ENABLED`; OIDC suites pass | unverified-prohibition — human review recommended |
| 9 | 193-02 | MUST NOT refuse only at the route instead of failing closed at boot, and MUST NOT edit `docker-compose.yml` | compliant | gate in `main()` before listen; start route unchanged; compose zero diff | unverified-prohibition — human review recommended |
| 10 | 193-03 | MUST NOT reword/rewrap pinned `.env.example` OIDC block, DEPLOY §5 pinned phrases, or four recipe bodies | compliant | `.env.example` diff additive outside pinned block; DEPLOY diff only two additions; oidc-docs pins pass | unverified-prohibition — human review recommended |
| 11 | 193-03 | MUST NOT add a new `OIDC_*` env variable name in docs surfaces | compliant | added-lines grep yields only existing `OIDC_ENABLED` | unverified-prohibition — human review recommended |
| 12 | 193-03 | MUST NOT edit only one wiki language; EN/FR parity with U+2019 apostrophes | compliant | EN + FR both updated; pins assert parity; wiki suites green | unverified-prohibition — human review recommended |
| 13 | 193-03 | MUST NOT change `docker-compose.yml`/production code in this plan, and no mode-disclosure-in-UI wording | compliant | 193-03 commits touch docs + test only; compose zero diff; wiki fence tests pass | unverified-prohibition — human review recommended |
| 14 | 193-04 | MUST NOT drop/coerce/rewrite non-object entries on the READ funnel; drop applies only to write roster in `docFromClient` | compliant | read funnel unchanged; read pass-through test passes; write drop only at `:6078` | unverified-prohibition — human review recommended |
| 15 | 193-04 | MUST NOT add a new `fail()` error code, i18n key, or 400 rejection for a malformed roster | compliant | 193-04 diff adds none; malformed PUTs 200; i18n pins green | unverified-prohibition — human review recommended |
| 16 | 193-04 | MUST NOT add new `data-a`/`data-v` markup or English literals to `helpers.js`/`store.js`, or change `avStack()` | compliant | store diff only mem guard; helpers only name coercion/wiring; avStack unchanged; i18n pins green | unverified-prohibition — human review recommended |
| 17 | 193-04 | MUST NOT change role-gate/pinning/absent-c/present-invalid-c rules; no touch to `members.js`, team-colour sinks or deps | compliant | role gates unchanged; boundary/absent-c tests pass; forbidden files zero diff | unverified-prohibition — human review recommended |

### Human Verification Required

All automated must-haves pass (27/27) with no failing tests or gaps. The only items requiring human input are the **17 unresolved plan prohibitions** above (`unverified-prohibition — human review recommended`). Each item is listed in the frontmatter `human_verification:` array; the non-authoritative LLM-judge inspection found all 17 compliant (evidence in the table), but per ADR-550 D5d these judgment-tier/unresolved prohibitions require explicit human resolution and must not be read as passed silently.

### Observations (Out of Scope — not claimed by this phase)

- **Residual malformed-roster crashes (193-04 scope boundary / review WR-01 deferred):** `me()` (`src/core/store.js:495`), `notifyMembers()` (`:550`), and `fmtComment()` (`src/ui/helpers.js:105`) still index roster entries unguarded, and `src/pages/members.js` `pageMembers()` indexes roster entries directly. A stored `[null,'x',7]` roster — served unchanged by the read funnel by design — therefore still breaks those paths. Plan 193-04 explicitly declares `me()`/`pageMembers()` out of scope (prohibition 4 forbids touching `src/pages/members.js`); these are follow-up observations for the Phase 196 ledger.
- **`test/settings-tz.test.mjs` 5-hex fixture observation (193-01):** member fixture palette at `test/settings-tz.test.mjs:86` carries a 5-hex value `'#8B5F6'`; the suite passes (13/13) but a future doc round-trip would rewrite it to `#6B7280`. Left untouched per plan output contract.
- **Pre-existing failure (out of scope):** `test/release-identity.test.mjs` fails on three CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` (tracked since phase 191, reproduced at base `c0ba8290`, untouched by phase 193).

### Gaps Summary

**No gaps found.** The prior verification's single failed truth (#7, NV3 malformed-shape backstop) is closed by plan 193-04 and its code-review remediation:
- Client: `mem()` guards null/undefined ids, non-array rosters and array/non-object entries; `av()` coerces non-string names and never throws on malformed rosters (`src/core/store.js:496-501`, `src/ui/helpers.js:17-25`, exercised by `NV3 malformed client av()…`).
- Server read: `normalizeMemberColors` / read funnel unchanged, malformed entries passed through unchanged (`NV3 malformed read…`).
- Server write: `docFromClient` filters persisted roster to objects, and CR-01 remediation guarded both `mergeClientDoc` roster dereferences (`server.js:2508, 2941-2944`), so stored or incoming non-array rosters no longer 500 the next admin PUT (`NV3 malformed write…` covers `'not-an-array'`, `{}`, `[null,'x',7]`).
- Body of evidence: targeted suite 212/212, wiki/doc-pin/boot suite 75/75, lint 0, format 0, build 0; 0 debt markers; forbidden surfaces zero diff.

**Status rationale:** `human_needed` rather than `passed` solely because 17 unresolved descriptor-less plan prohibitions are flagged `unverified-prohibition — human review recommended`. Their non-authoritative LLM-judge inspection is compliant for all 17 (evidence recorded), and no must-have truth, artifact, or key link failed. Once a human resolves those flagged prohibitions, the phase can be marked passed.

---

_Verified: 2026-12-18T19:05:46Z_
_Verifier: the agent (gsd-verifier)_
