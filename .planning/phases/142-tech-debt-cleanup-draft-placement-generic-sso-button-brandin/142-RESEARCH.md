# Phase 142: Tech-Debt Cleanup (W1–W3) - Research

**Researched:** 2026-12-03
**Domain:** In-repo cleanup — doc placement (git mv), server.js security gate (OIDC groups pass), UI render branch + i18n (5 locales), Nyquist backfill (4 VALIDATION.md files)
**Confidence:** HIGH (all claims verified against live source this session; no external packages involved)

## Summary

Phase 142 is a small, fully-decided cleanup phase closing the three non-blocking warnings from `.planning/v3.18-MILESTONE-AUDIT.md` plus the Nyquist process debt. All implementation decisions are already locked in CONTEXT.md (D-01..D-16); the research below maps each decision to the exact code/doc touchpoints, verified by reading the files this session. There are **no external packages, no new state, no schema changes** — every W-item is an edit to an existing file plus pin-test updates.

- **W1** is a `git mv docs/draft-sso-generic-idp.md → .planning/research/` (the destination directory exists and holds sibling planning docs) plus reference updates. Critically, the file is currently **untracked** — so it is a plain `mv` + `git add` of the new path, *not* `git mv` (nothing to move in git). The WIKI-01 gate (`test/wiki-validation-134.test.mjs:64-77`) reads `fs.readdirSync(ROOT/docs)` and diffs against `134-TRIAGE.md`; removing the file from `docs/` turns it green by absence with **zero test edits**. The suite baseline in STATE.md must be re-based (D-15).
- **W2** inserts a structural `idp === 'entra'` gate in `server.js` at the callback's group pass (the `resolveGroupsClaim(claims)` call at `server.js:7044`, inside the mapped else-branch of the callback) and adds two pin vectors to `test/groups-sso.test.mjs`: generic + GUID-shaped claim → no grant (unmapped outcome), entra + same claim → grant (control). The gate source value is `OIDC.config.idp` — already boot-frozen and typed `'entra' | 'generic'` at `oidc.js:292` (`const idp = issuerRaw ? 'generic' : 'entra'`) and exposed in the config object at `oidc.js:345`.
- **W3** mirrors the existing `oidcMode` echo pattern (`server.js:6875`: `oidcMode: OIDC.enabled ? OIDC.config.mode : null`) to add `oidcIdp: OIDC.enabled ? OIDC.config.idp : null` in the same `/api/config` payload, then branches `ssoBtn()` (`src/pages/auth.js:73-76`) on `api.oidcIdp` for per-provider label/icon. A **key pitfall found**: `test/i18n-pages.test.mjs:43` pins `['page.auth.continueMicrosoft', undefined, 'Continue with Microsoft']` inside an English-oracle TABLES array, and the file also runs `scanSource` over `src/pages/auth.js` (WAVE_FILES, `test/i18n-pages.test.mjs:12`) — adding `page.auth.continueGeneric` to auth.js **requires adding the key to the en.json oracle table in the same commit** or i18n tests go red. Locale key sites verified: `src/locales/{en,fr,de,es,nl}.json:981`.
- **Nyquist** backfill is a planning-artifact pass: all four VALIDATION.md files verified `status: draft` (`138-VALIDATION.md:6`, `139-VALIDATION.md:6`, `140-VALIDATION.md:6`, `141-VALIDATION.md:4`), matching the audit's `not_validated_phases: [138, 139, 140, 141]`.

**Primary recommendation:** One plan, four ordered tasks (W1 → W2 → W3 → Nyquist), one commit per task (D-13/D-14). W1 first because it re-bases the suite baseline the other tasks verify against.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Implementation Decisions (locked — planner MUST honor)

**W1 — draft placement**
- **D-01:** `docs/draft-sso-generic-idp.md` is **moved** (git mv, history preserved) to `.planning/research/draft-sso-generic-idp.md`. Reversible — a single move back; nothing compiles against the path.
- **D-02:** References updated, not just the file: STATE.md, `.planning/v3.18-MILESTONE-AUDIT.md`, and 141 summaries/decisions naming the old `docs/` path get a pointer to the new location; the file gains a one-line header note stating its new home and why. Any test/grep referencing the old path (doc-contract tests) updated in the same commit.

**W3 — generic-IdP-aware SSO button**
- **D-03:** Expose a **boot-frozen `oidcIdp`** field (`'entra' | 'generic'`, explicit `null` when SSO disabled) in the `/api/config` echo, mirroring the existing `oidcMode` pattern (boot-frozen enum, never credential content, D-130-9 style). Source value: `OIDC.config.idp` from `readConfig` (oidc.js:346). Reversibility: costly — public wire field.
- **D-04:** Per-provider rendering in `ssoBtn()` (src/pages/auth.js:74): `entra` → unchanged Microsoft four-square logo + "Continue with Microsoft"; `generic` → new i18n key `page.auth.continueGeneric` ("Continue with SSO" + 4 translations) with a neutral key/globe icon, no Microsoft colors.
- **D-05:** Scope is the **login card only**; `ssoBtn`'s other potential call sites stay untouched.
- **D-06:** Gates updated in the same commit as the code: `oidcIdp` pinned deepEqual-style in the config tests (boot-frozen, null-when-disabled, mirroring `oidcMode` pins), plus a **doc-contract pin** updating the D-133-3 "no UI disclosure" rule wording — mode disclosure stays boot-log/docs-only; the button label may reflect the selector enum only. DEPLOY.md one-line wording tweak; wiki EN/FR mirror 1:1.
- **D-07:** Wiki screenshot `deploy-sso-oidc.png` kept as-is; one-sentence caption note added to the wiki page (EN+FR) that generic IdPs show a neutral button.

**W2 — groups-claim structural gate**
- **D-08:** Add a **structural `idp === 'entra'` gate** at the group-mapping pass (callback site server.js:~7044): generic mode skips the pass entirely and records the documented "unmapped" outcome — independent of claim shape. Entra path byte-identical. Locked v3.18+ contract (security-relevant, fail-closed).
- **D-09:** Pin tests cover **both branches** in `test/groups-sso.test.mjs`: generic + GUID-shaped claim matching a stored mapping → no grant, unmapped outcome; entra + same claim → grant (control). Existing suite stays green.
- **D-10:** DEPLOY.md generic section + wiki EN/FR strengthen the UNMAPPED wording to say groups are **structurally gated (idp-enum), not shape-dependent**; doc-contract pin updated in the same commit.

**Nyquist backfill**
- **D-11:** `/gsd-validate-phase` runs for **all four** phases 138–141 inside Phase 142 as its own plan task, clearing every `status: draft` VALIDATION.md and the audit's `not_validated_phases` line.
- **D-12:** Validation-surfaced coverage gaps are **fixed inside 142** (added tests), not deferred.

**Phase mechanics**
- **D-13:** **One plan, four ordered tasks** (W1 → W2 → W3 → Nyquist).
- **D-14:** **One commit per task** (atomic, bisectable).
- **D-15:** After W1 the suite becomes **3174 pass / 0 fail / 32 skipped**. STATE.md's baseline line and any test/doc asserting "1 accepted red (WIKI-01)" updated in the W1 commit. WIKI-01 must pass for the right reason (file no longer under `docs/`), never by weakening the gate.
- **D-16:** The **12 Entra pins, the D-141-14 compares (oidc.js:464/:555), and the claim-literal `email_verified` rule stay byte-identical.** Only the D-133-3 wording tweak is excepted (D-06).

### the agent's Discretion
- Exact wording of the `page.auth.continueGeneric` translations (en/fr/de/es/nl) — native-quality, no literal back-translations.
- The neutral icon choice (key vs globe vs shield) — anything reading as generic SSO, no vendor colors.
- Where in `.planning/` the draft lands if `research/` doesn't exist yet (`research/` preferred; it DOES exist — verified — so `research/` it is).
- Order of W2 vs W3 tasks inside the plan (both after W1).

### Deferred Ideas (OUT OF SCOPE)
None. (W2's deeper v3.19 item — real generic group-to-workspace mapping — remains the documented v3.19 candidate; this phase only adds the structural gate.)
</user_constraints>

## Phase Requirements

No requirement IDs mapped to this phase (TBD per roadmap). The tech_debt section of `.planning/v3.18-MILESTONE-AUDIT.md` is the requirements source: W1, W2, W3, plus the Nyquist `not_validated_phases: [138, 139, 140, 141]` line.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| W1 draft placement | Planning artifacts (`.planning/`, `docs/`) | — | Pure file placement; WIKI-01 gate passes by absence, no code change |
| W2 groups gate | API/Backend (`server.js` callback) | Database (no schema change) | Security-relevant fail-closed surface lives server-side, after identity resolution |
| W3 config echo | API/Backend (`server.js` `/api/config`) | — | Boot-frozen enum disclosure, mirrors `oidcMode` |
| W3 button render | Browser/Client (`src/pages/auth.js`) | i18n (5 locales) | Pure render branch off client-held config |
| Nyquist backfill | Planning artifacts (VALIDATION.md ×4) | — | Status frontmatter promotion via validate-phase |

## Standard Stack

Not applicable — **no external packages**. Package Legitimacy Audit: **not applicable — no external packages** (no installs in this phase).

Existing stack touched (all verified in-repo):
- Node `node:test` runner — `package.json` `"test": "node --test --test-concurrency=2 test/*.test.mjs"` [VERIFIED: package.json:20]. Serial sanctioned gate uses `flock /tmp/gr8r-test.lock` per repo convention (documented in CONTEXT.md code_context).
- Git only for W1 (plain `mv` + `git add` — the draft is **untracked**, verified via `git status` semantics in 140-01-SUMMARY: "remains untracked"; `git mv` is impossible on an untracked file — D-01's "git mv, history preserved" intent resolves to: move the file, then `git add .planning/research/draft-sso-generic-idp.md`; there is no history to preserve).

## Architecture Patterns

### Pattern 1: Boot-frozen config echo (template for `oidcIdp`)
**Verified template** [VERIFIED: server.js:6875]:
```js
oidcMode: OIDC.enabled ? OIDC.config.mode : null,
```
The `oidcIdp` sibling goes in the same payload object (between `oidcMode` and `s3Enabled`), with a comment mirroring the D-133-3/D-133-4 comment block above it (enum-only, boot-frozen per D-130-9, explicit null when disabled).

### Pattern 2: `idp` enum source
`OIDC.config.idp` is set at [VERIFIED: oidc.js:292]:
```js
const idp = issuerRaw ? 'generic' : 'entra';
```
and echoed into the config object at [VERIFIED: oidc.js:345]:
```js
idp,
```
The boot log already prints it [VERIFIED: oidc.js:530]: `log(\`oidc: mode=${config.mode} idp=${config.idp}\`)`. W3 introduces **no new readConfig state** — it only surfaces the existing field on the wire.

### Pattern 3: W2 gate insertion point
The groups pass in the callback [VERIFIED: server.js:7044]:
```js
const claimState = resolveGroupsClaim(claims);
if (claimState.state === 'unmapped') {
  if (claimState.reason === 'overage') logWarn('sso groups claim overage — treating as unmapped');
} else {
  const mappings = await db.all('select group_guid, workspace_id, role, kind, team_id from group_mappings');
  const { grants, operatorFlag } = resolve(claimState.groups, mappings);
  ...
```
D-08's gate wraps this: when `OIDC.config.idp !== 'entra'`, skip the entire pass and land in the unmapped path (no grant, no removals — the SC5/D-82-4 semantics already handled by the unmapped branch). The gate must sit **above** the `resolveGroupsClaim` call (or short-circuit into the unmapped branch) so generic logins never reach `resolve(...)` regardless of claim shape. The whole pass already lives inside the callback's try — any throw funnels to `errorRedirect` fail-closed (D-81-11); keep the gate inside the same try.

### Pattern 4: Fail-closed surface gets both-branch pins
`test/groups-sso.test.mjs` runs real start → authorize → callback flows against a mock IdP helper (`test/helpers/oidc-idp.mjs`), with `runFlow`-style helpers already present and an existing regression pin at :382 ("mapped-shape claim with no matching mapping is byte-identical"). D-09's two vectors follow the existing test idioms: one flow with a generic-mode env (`OIDC_ISSUER_URL` set to the mock issuer — note `oidc.js:292` derives `idp='generic'` from `issuerRaw`, so a generic-mode test env is simply an issuer-bearing env) + GUID-shaped claim matching a stored `group_mappings` row → assert zero grant writes; one Entra-control flow (existing mock-Entra env) + same claim → assert the grant lands.

### Pattern 5: Doc-contract pins live in `test/oidc-docs.test.mjs`
D-06/D-10 wording pins extend this file (do not duplicate). Note: pre-existing lint errors at `oidc-docs.test.mjs:219/:225` are accepted (audit) — don't reformat the file.

### Pattern 6: Wiki mirrors DEPLOY 1:1
Wording changes land in `docs/DEPLOY.md` § "Generic OIDC providers" (the UNMAPPED sentence is at DEPLOY.md ~:620-621: "A `groups` claim resolves **UNMAPPED** in generic mode: group-to-workspace mapping stays Entra-only in v3.18 (v3.19 candidate)."), then `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` mirror summary-level with pointers.

### Recommended task structure (D-13)
```
W1 → git ops (mv+add), doc reference updates, STATE.md baseline re-base, WIKI-01 green
W2 → server.js gate + groups-sso.test.mjs pins + DEPLOY/wiki wording + doc-contract pin
W3 → server.js oidcIdp echo + auth.js ssoBtn branch + 5 locales + i18n-oracle pin + config-test pins + DEPLOY/wiki wording/caption + doc-contract pin
Nyquist → validate-phase ×4 (138/139/140/141) + fix any surfaced gaps in-phase
```

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Validation promotion | Hand-editing VALIDATION.md status lines without running the workflow | `/gsd-validate-phase <N>` per D-11 | validate-phase owns the frontmatter lifecycle (`draft → validated`, per the comment in 138-VALIDATION.md:4-5) and Nyquist coverage checks |
| Group-claim resolution | Re-implementing GUID canonicalization in the gate | `OIDC.config.idp` enum check | The whole point of W2 is to remove shape-based scoping — the gate must be enum-based, not `GUID_SHAPE`-based |
| Generic-mode test IdP | New mock server | Existing `test/helpers/oidc-idp.mjs` mock + issuer-bearing env | `idp='generic'` derives from `issuerRaw` (oidc.js:292); existing suites already construct both modes |

## Runtime State Inventory

> Rename/move phase (W1 moves a file; W3 adds a wire field). All 5 categories answered explicitly.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — no DB rows, collections, or keys reference the draft path or an idp-dependent button label. `oidcIdp` is derived at boot from env, not stored. | None — verified by reading the W2/W3 touchpoints; no migration |
| Live service config | None — the draft doc is not referenced by any running service config; grep across repo shows references only in `.planning/` artifacts (STATE.md:23/:36, 140-RESEARCH.md, 140-01-PLAN.md, 140-01-SUMMARY.md, 140-PATTERNS.md, 141-PLAN-CHECK.md:163) and ROADMAP.md:97 | Code/doc edit only (D-02 reference sweep; .planning historical plans 140-* may keep old-path mentions as history — D-02 names STATE.md, audit, 141 summaries/decisions; planner decides whether 140 artifacts are history (leave) or pointers (update). Recommendation: update STATE.md + audit + 141 references; leave 140 phase artifacts as historical record) |
| OS-registered state | None — no cron/pm2/launchd/systemd registrations reference these paths [VERIFIED: no hits in repo grep] | None |
| Secrets/env vars | None — no env var name changes; `oidcIdp` reads the existing boot-frozen `OIDC.config.idp` | None |
| Build artifacts | None — no compiled/built artifact embeds the draft path. The prebuild i18n scan (`scripts/i18n-scan.mjs`, run over src/ via `scanSource` in i18n-pages test) scans source keys, not doc paths | None |

**Key nuance for W1:** the file is **untracked** (multiple phase-140 artifacts state "untracked; WIKI-01 is the accepted red" [VERIFIED: 140-PATTERNS.md:754]). So: plain filesystem `mv`, then `git add` the new path. Verify with `git status --porcelain docs/` before and after.

## Common Pitfalls

### Pitfall 1: `git mv` on an untracked file fails
**What goes wrong:** D-01 says "git mv" but `docs/draft-sso-generic-idp.md` is untracked — `git mv` errors "not under version control".
**Why it happens:** The file was deliberately left untracked through phase 140 (D-140-L4 accepted-red lineage).
**How to avoid:** Plain `mv` + `git add .planning/research/draft-sso-generic-idp.md`. There is no git history to preserve because git never tracked the file.
**Warning signs:** `git mv` fatal error at task start.

### Pitfall 2: i18n English-oracle table + source scan break on the new key
**What goes wrong:** Adding `t('page.auth.continueGeneric')` to `ssoBtn()` without updating `test/i18n-pages.test.mjs` makes i18n tests red (missing oracle row) or the scan flags the new key.
**Why it happens:** The test pins the full auth-page English oracle [VERIFIED: test/i18n-pages.test.mjs:43 — `['page.auth.continueMicrosoft', undefined, 'Continue with Microsoft']`] and scans `src/pages/auth.js` (WAVE_FILES, :12).
**How to avoid:** In the W3 commit: add the key to all 5 locale JSONs (verified key line: `src/locales/*.json:981` for `continueMicrosoft`), add the oracle row to the TABLES array, and ensure translations are native-quality (user discretion).
**Warning signs:** i18n-pages failures in the W3 verify run.

### Pitfall 3: W2 gate placed below `resolveGroupsClaim` or outside the try
**What goes wrong:** Gate after the resolve call still runs `resolve()` for generic mode on the mapped-shape path; or a gate placed outside the callback's try breaks the fail-closed funnel.
**How to avoid:** Insert the guard immediately above `const claimState = resolveGroupsClaim(claims);` (server.js:7044) inside the existing try; generic mode short-circuits into the unmapped semantics (no grant, no removals — SC5/D-82-4 already live in the unmapped branch).
**Warning signs:** generic-mode pin test (D-09 vector 1) shows grant writes.

### Pitfall 4: Baseline assertions scattered in docs/tests
**What goes wrong:** After W1, docs/tests still asserting "1 accepted red" or the old post-141 numbers (3206/3173/1/32) look stale in review.
**How to avoid:** D-15's W1 commit updates STATE.md baseline line(s) [VERIFIED: STATE.md:35-36] and any doc-contract assertions of the WIKI-01 red. Grep for "accepted red" and "3173" during the W1 task.
**Warning signs:** doc-contract test failures or stale audit wording after W1.

### Pitfall 5: Doc-contract pins pin exact wording
**What goes wrong:** D-06/D-10 wording tweaks in DEPLOY.md/wiki break existing `test/oidc-docs.test.mjs` pins that assert the current sentences (e.g. the no-UI-disclosure rule, wiki en:18 "the boot log only — never in the UI").
**How to avoid:** Grep `oidc-docs.test.mjs` for the exact sentences being edited; update pin + prose in the same commit (D-06/D-10 mandate this).
**Warning signs:** doc-contract test failures after W2/W3 doc edits.

### Pitfall 6: `oidcIdp` null-semantics mismatch
**What goes wrong:** Forgetting the explicit `null` when OIDC disabled (mirroring `oidcMode`'s OQ1 contract), or exposing credential-adjacent content.
**How to avoid:** `oidcIdp: OIDC.enabled ? OIDC.config.idp : null` — enum string only, boot-frozen. Pin deepEqual-style in `test/oidc-sso.test.mjs` next to the existing `oidcMode` pin (:907-928: null-when-disabled, `'pkce'|'secret'|'cert'` enum check — mirror for `'entra'|'generic'`).
**Warning signs:** config-pin test failure; D-03 reversibility warning (public wire field).

## Code Examples

### W3 — config echo (mirror of verified template)
```js
// server.js, inside the /api/config payload, after oidcMode:
oidcMode: OIDC.enabled ? OIDC.config.mode : null,
/* Phase 142 (D-03): the IdP selector enum — 'entra' | 'generic' (oidc.js:345),
   boot-frozen per D-130-9, explicit null when disabled (OQ1 twin). Enum only,
   never credential or URL content. */
oidcIdp: OIDC.enabled ? OIDC.config.idp : null,
```

### W3 — ssoBtn branch (current byte-verified render, auth.js:73-76)
```js
// Current [VERIFIED: src/pages/auth.js:73-76]:
export const ssoBtn = () =>
  api.oidcEnabled
    ? `<div class="social"><a class="btn btn-secondary btn-lg" href="/api/auth/oidc/start"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect width="6.4" height="6.4" fill="#F25022"/>...` // 4 rects, Microsoft colors
      + `${t('page.auth.continueMicrosoft')}</a></div>`
    : '';
// W3: api.oidcIdp === 'entra' → identical markup; api.oidcIdp === 'generic' →
// neutral icon (no vendor colors) + t('page.auth.continueGeneric').
```

### W2 — gate sketch
```js
// server.js callback, immediately above the resolveGroupsClaim call (:7044):
if (OIDC.config.idp !== 'entra') {
  /* Phase 142 (D-08): structural gate — generic mode skips the groups pass
     regardless of claim shape; groups stay Entra-only in v3.18. Recorded as
     the documented unmapped outcome (no grant, no removals). */
} else {
  const claimState = resolveGroupsClaim(claims);
  ...
}
```
(Exact shape — guard-branch vs ternary into unmapped semantics — is the planner's call; the contract is: generic never reaches `resolve()`, Entra path byte-identical.)

## State of the Art

Not applicable — no library/framework version movement in this phase; all patterns are repo-internal and current as of v3.18 (audit 2026-12-03, SHIP-READY verdict).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | D-01's "git mv, history preserved" resolves to plain mv + add (file untracked, no git history exists) | Summary / Pitfall 1 | None material — outcome identical; planner may verify `git log` on the path shows no history |
| A2 | 140 phase artifacts (140-RESEARCH/PLAN/SUMMARY/PATTERNS) referencing the old path are historical records, left untouched; only STATE.md + audit + 141 artifacts get pointers | Runtime State Inventory | Cosmetic — extra/missing pointer updates in old phase dirs |
| A3 | Generic-mode test env derives `idp='generic'` purely from `issuerRaw` (OIDC_ISSUER_URL set), so the D-09 generic vector needs no new helper env plumbing beyond what oidc-sso suites already do | Pattern 4 | Low — if generic mode needs more env (e.g. discovery endpoints), the existing 140 generic-flow tests show the recipe |
| A4 | `logWarn` on the generic-unmapped skip: D-08 says "records the documented unmapped outcome" — whether a log line is wanted (and its wording, fixed-message discipline per D-81-10) is planner-level detail | Pattern 3 / W2 sketch | Low — cosmetic log semantics |

## Open Questions

1. **141 artifact reference sweep breadth (D-02)**
   - What we know: old path appears in STATE.md:23/:36, audit, 140-* artifacts, ROADMAP.md:97, 141-PLAN-CHECK.md:163.
   - What's unclear: whether ROADMAP.md and 140 phase artifacts count as "141 summaries/decisions that name the old path" (D-02 names STATE.md, audit, 141; ROADMAP's mention is the phase description itself).
   - Recommendation: update STATE.md + audit in W1; update ROADMAP.md's W1 line only if it asserts the file lives in `docs/`; leave 140-* as history. Cheap to adjust at execute time.

## Environment Availability

Not applicable — no external dependencies; all work is in-repo code/doc/test edits with node + git already in use.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (node built-in) |
| Config file | none — CLI flags; `package.json` test script [VERIFIED: package.json:20] |
| Quick run command | `node --test test/groups-sso.test.mjs` (per-suite during W2); `node --test test/oidc-sso.test.mjs test/i18n-pages.test.mjs` (W3) |
| Full suite command | serial sanctioned gate: `flock /tmp/gr8r-test.lock npm test` (repo convention; serial form avoids the documented backup-scheduler /tmp flake) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| W1 | WIKI-01 passes (no unclassified docs/ entry); suite baseline 3174/0/32 | integration | `node --test test/wiki-validation-134.test.mjs` | ✅ |
| W2 | generic + GUID-shaped mapped claim → no grant; entra control → grant | integration | `node --test test/groups-sso.test.mjs` | ✅ (extend) |
| W2 | DEPLOY/wiki UNMAPPED wording strengthened | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (extend) |
| W3 | `/api/config` carries `oidcIdp` enum/null, no credential content | integration | `node --test test/oidc-sso.test.mjs` | ✅ (extend :907-928 pin block) |
| W3 | ssoBtn render branch + new i18n key in 5 locales + en oracle | unit/integration | `node --test test/i18n-pages.test.mjs` | ✅ (extend TABLES) |
| Nyquist | 4 VALIDATION.md promoted from draft | process | `/gsd-validate-phase 138..141` | ✅ (files exist, status: draft verified) |

### Sampling Rate
- **Per task commit:** suite(s) named in the task + `node --test` on touched files
- **Per wave merge:** serial full gate `flock /tmp/gr8r-test.lock npm test`
- **Phase gate:** full serial suite green (expected 3174+ pass / 0 fail after W1) before `/gsd-verify-work`

### Wave 0 Gaps
- None — all test files exist; W2/W3 extensions land inside their own tasks per D-09/D-06.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V4 Access Control | yes (W2) | Structural `idp === 'entra'` gate — fail-closed, generic mode never reaches `resolve()`; both-branch pins |
| V5 Input Validation | yes (W2) | Existing `resolveGroupsClaim`/`GUID_SHAPE` canonicalization unchanged; gate is enum-based, upstream of shape logic |
| V1 Disclosure Control | yes (W3) | `/api/config` exposes enum only, never credential/URL content; D-133-3 wording rule preserved (boot-log/docs-only for mode) |
| V2/V3/V6 | no | No auth mechanism, session, or crypto changes in this phase |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| GUID-shaped generic claim matching a stored mapping → unintended grant (the audit's W2 exploit vector) | Elevation of Privilege | D-08 structural gate + D-09 both-branch pins (exploit vector pinned as refusal) |
| Wire-field over-disclosure on `/api/config` | Information Disclosure | Enum-string-only field, boot-frozen, explicit null when disabled; doc-contract pin on the disclosure rule (D-06) |

## Sources

### Primary (HIGH confidence)
- All `[VERIFIED]` claims: direct Read/grep of repo files this session — oidc.js:292/:345/:350/:530, server.js:6875/:7044, src/pages/auth.js:73-76, test/wiki-validation-134.test.mjs:64-77, test/groups-sso.test.mjs (structure + :382 pin), test/i18n-pages.test.mjs:12/:43, test/oidc-sso.test.mjs:907-928, package.json:20, src/locales/*.json:981, docs/DEPLOY.md:611-630, docs/wiki/en/deploy-sso-oidc.md:18, STATE.md:35-36, .planning/v3.18-MILESTONE-AUDIT.md (frontmatter + tech_debt + nyquist sections), VALIDATION.md ×4 frontmatter, 140-* artifacts (untracked-file lineage), 141-PLAN-CHECK.md:163

### Secondary (MEDIUM confidence)
- `.planning/phases/142-.../142-CONTEXT.md` — locked decisions D-01..D-16 (user authority, not external source)

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Touchpoint mapping: HIGH — every insertion point read verbatim this session
- Pitfalls: HIGH — all six grounded in verified file content (esp. untracked-file W1 and i18n-oracle W3)
- Security gate semantics: HIGH — D-08 contract is explicit in CONTEXT.md and the surrounding callback code was read

**Research date:** 2026-12-03
**Valid until:** 2027-01-02 (repo-internal, stable)
