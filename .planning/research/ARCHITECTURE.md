# Architecture Patterns — SSO Generic-IdP Extension (v3.18) Integration Map

**Domain:** Integration of the owner-locked generic-OIDC design (`docs/draft-sso-generic-idp.md`) into the existing hand-rolled OIDC stack
**Researched:** 2026-12-02 (milestone-start research, code-read verified — all file:line from working tree)
**Mode:** Architecture (integration focus — new vs modified explicit, build order respecting golden discipline)
**Confidence:** HIGH for code mapping (every claim traced to a line); MEDIUM for two flagged integration gaps the locked design does not resolve (§E below)

---

## Recommended Architecture (the integration, mapped precisely)

The codebase is already ~90% IdP-agnostic. The generic mode lands as **five localized changes**: one selector branch in `readConfig` (oidc.js), one async + discovery change in `buildAuthUrl` (oidc.js), one injected dep on `buildClientAssertion` (oidc.js), one mode branch in the callback policy (server.js), and one test-harness migration (mock IdP + 4 test files + docs). Nothing else moves — `oidc_identities`, `verifyIdToken`, the credential pipeline, and all three credential modes are untouched (draft §7 verified true against the code).

### Component Boundaries (current ground truth)

| Component | Location | Role | Changes? |
|---|---|---|---|
| `readConfig` | oidc.js:191–249 | boot-frozen config resolution, fail-closed throws | **MODIFIED** — selector branch inserted |
| `buildClientAssertion` | oidc.js:278–300 (exported, pure) | PS256 private_key_jwt assertion | **MODIFIED** — `aud` becomes an injected dep |
| `buildAuthUrl` | oidc.js:450–466 (method on enabled client) | authorize URL from issuer shape | **MODIFIED** — async, discovery-driven in generic mode |
| `ensureDisco` | oidc.js:421–428 | discovery fetch + issuer pin + completeness | **MODIFIED** — `authorization_endpoint` required in generic mode |
| `exchangeCode` cert branch | oidc.js:496–509 | injects `now`/`jti`, calls `buildClientAssertion` | **MODIFIED** — injects `aud` |
| Boot log | oidc.js:406 | `oidc: mode=${config.mode}` | **MODIFIED** — extended enum template `idp=entra\|generic` |
| Callback policy | server.js:6956–7007 | tid pin, guestShape, trustTenantEmail, linking/JIT gates | **MODIFIED** — entra-only branch (a few lines) |
| `/api/auth/oidc/start` route | server.js:6892–6918 (`buildAuthUrl` call at :6916) | flow state, 302 to authorize | **MODIFIED** — one token (`await`) |
| OIDC env doc block | server.js:45 | `OIDC_ISSUER_OVERRIDE` TEST-ONLY note | **DELETED** (replaced by `OIDC_ISSUER_URL` note) |
| Mock IdP harness | test/helpers/oidc-idp.mjs | discovery/JWKS/token/authorize node:http server | **MODIFIED** — issuer shape + `authorization_endpoint` |
| Golden suites | test/oidc-assertion.test.mjs, test/oidc-byte-pin.test.mjs | byte-frozen wire contracts | **MODIFIED (assertion) / UNCHANGED (byte-pin bodies)** — see §C/§E |
| Everything else | — | verifyIdToken, JWKS rotation, db-adapter.mjs `oidc_identities` (issuer+subject keyed), group claims, linking funnel | **UNCHANGED** (draft §7 confirmed) |

---

## (a) `readConfig` branching order — exactly where the selector inserts

**Current pinned order (oidc.js:191–249):**

1. `:192` — `OIDC_ENABLED` gate → `null`
2. `:193–195` — `tenantId`/`clientId` both read; either missing → `null` (D-130-2 no-oracle)
3. `:202–222` — credential presence judging: inline+_FILE ambiguity throws → secret+cert throw → cert-without-key throw
4. `:223` — mode derivation (`secret`/`cert`/`pkce`)
5. `:224–231` — credential loading + cert `validateCertPair` pipeline → `x5tS256`
6. `:232` — issuer: `text(env.OIDC_ISSUER_OVERRIDE) || https://login.microsoftonline.com/${tenantId}/v2.0`
7. `:233–248` — config object return (incl. `trustTenantEmail` at `:246`, `mode` at `:247`)

**Insertion point (locked §3):** the selector branch replaces step 2's *tenant half*. The base-set check becomes **clientId-only** (`OIDC_CLIENT_ID` missing → `null`), and immediately after it — **before** any credential judging (step 3) — the dual-selector decision table runs:

| # | Condition | Result | Where |
|---|---|---|---|
| 3 | `OIDC_ISSUER_URL` **and** `OIDC_TENANT_ID` both set | THROW `oidc: ambiguous config — OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed` | new code after :195 |
| 4 | `OIDC_ISSUER_URL` set but not origin-only `https://` | THROW with named reason (`oidc: issuer config — …`) | new code |
| 5 | `OIDC_ISSUER_URL` valid | **generic mode** — issuer verbatim, `tenantId: null`, `idp: 'generic'` | new code |
| 6 | only `OIDC_TENANT_ID` | **entra mode** — issuer derived byte-identical, `idp: 'entra'` | replaces :232's derivation |
| 7 | neither | `null` — SSO off (unchanged) | same shape as :195 |

Steps 3–5 (credential judging, mode derivation, cert pipeline) then run **identically in both modes — zero diff**. Step 6 (issuer) becomes selector-driven. Config object gains `idp` field; the public `config` echo at oidc.js:445 gains `idp` (and should NOT gain `tenantId: null` semantics surprises — entra keeps `tenantId`, generic omits or nulls it; pick one and pin it in oidc-config tests).

**Boot log (oidc.js:406):** `oidc: mode=${config.mode}` → `oidc: mode=${config.mode} idp=${config.idp}`. ⚠ Any test asserting the exact log line (grep `oidc: mode=` in test/) needs the suffix added — audit at plan time.

**`trustTenantEmail` (oidc.js:246):** in generic mode forced `false` (ignored + boot note) or refused (throw) — draft §5 leans refuse-for-symmetry; **plan-time decision**, do not re-litigate in discuss, just pick one there. Entra mode: `flag(env.OIDC_TRUST_TENANT_EMAIL)` unchanged.

**New test surface:** `test/oidc-config.test.mjs` gains rules 3–7 cases (ambiguity throw, each rule-4 shape rejection — no scheme, `http://`, path, query, trailing slash —, no-oracle rule 7, generic-mode config echo incl. `idp: 'generic'` + `trustTenantEmail` disposition). Existing legacy-parity test at :452–467 (asserts derived Entra issuer :464) keeps passing untouched — backward compat is free because existing envs lack `OIDC_ISSUER_URL`.

---

## (b) `buildAuthUrl` — discovery authorization_endpoint with async `ensureDisco()`

**Current:** `buildAuthUrl` (oidc.js:450–466) is **synchronous**, builds `${issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize` + fixed param set. Single caller: server.js:6916 inside the `/api/auth/oidc/start` route body, which lives inside `async function handleApi` (server.js:6734, awaited from the server dispatch at :14798) — **the route is already async-capable; adding `await` at :6916 is a one-token change, no dispatch refactor.**

**Locked decision (§4):** fetch-inside-`buildAuthUrl` in generic mode, no pre-warm. Concrete shape:

- `buildAuthUrl` becomes `async buildAuthUrl(redirectUri, { state, nonce, challenge })` in **both** modes (single surface; entra mode's body just doesn't fetch — it builds from the issuer shape exactly as today, so the entra wire contract is byte-untouched). Alternative (sync entra / async generic) was rejected: a mode-dependent return type (`string` vs `Promise<string>`) is a caller trap.
- Generic-mode body: `const { authorization_endpoint } = await ensureDisco();` then `new URL(authorization_endpoint)` + the **same param set** (client_id, response_type, redirect_uri, response_mode=query, scope, state, nonce, code_challenge S256, prompt=select_account — all IdP-standard, unchanged). The `issuer.replace(/\/v2\.0$/, '')` rewrite is entra-only.
- **`ensureDisco` completeness (oidc.js:425):** current check `!doc.jwks_uri || !doc.token_endpoint` extends to also require `authorization_endpoint` **when `config.idp === 'generic'`** (entra keeps its current check set — its authorize URL never reads discovery). Error message follows the existing `oidc discovery document incomplete` style.
- `buildAuthUrl` is async but `exchangeCode` is untouched: it already awaits `ensureDisco()` at :473; discovery caching (Pitfall 3, one fetch) is shared, so the /start fetch warms the cache the callback reuses.

**Returned-object surface + callers:**
- Method return type `string` → `Promise<string>` on the enabled client object (oidc.js:442ff). The *disabled* client's throwing stub (oidc.js:391–393) can stay sync-throw or become async — keep it a throw, callers never reach it (routes gate on `OIDC.enabled`, server.js:6893).
- **Exactly one caller in production code:** server.js:6916 → `Location: await OIDC.buildAuthUrl(...)`. Grep-verified: no other `buildAuthUrl` call site in server.js or src/.
- **Test callers:** the mock IdP's authorize capture (`idp.authorizeQueries`, oidc-idp.mjs:76–148) observes the built URL via HTTP, so it survives unchanged mechanically — **but the mock must now advertise `authorization_endpoint` in its discovery doc** (oidc-idp.mjs:133 currently returns only `issuer`, `jwks_uri`, `token_endpoint`). Add `authorization_endpoint: ${idp.base}/authorize` (or keep the `/oauth2/v2.0/authorize` path — either works since generic mode takes it from discovery verbatim). This is a **required** mock change, not optional.

---

## (c) `buildClientAssertion` aud injection — signature, callers, golden touchpoints

**Signature change (oidc.js:278):** `buildClientAssertion({ key, cert, clientId, tenantId, now, jti })` → `buildClientAssertion({ key, cert, clientId, tenantId, aud, now, jti })`. Pure-function contract preserved (D-131-8): `aud` is an explicit dep exactly like `now`/`jti` — **no default, no module state, no env read** (a default that re-derives the Entra URL would silently re-hardcode; the locked decision is injection, full stop).

- Claims assembly (oidc.js:284–291): `aud: \`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token\`` → `aud` (the injected value). `tenantId` may stay in the signature for now or go — if nothing else uses it, **drop it** (dead-param lint rule, R-19 precedent) and let entra callers compose the URL string.
- **Entra injection site:** `exchangeCode` cert branch (oidc.js:496–509). Entra mode injects the current hardcode **verbatim as a string built here**: `` aud: `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token` ``. Byte-frozen golden bodies in test/oidc-assertion.test.mjs stay identical because the produced bytes are unchanged.
- **Generic injection site:** same branch — `aud` = the discovery `token_endpoint`. `exchangeCode` already awaits `ensureDisco()` at :473 and POSTs to `token_endpoint`; **reuse that exact value** for `aud` (RFC 7523 spec-correct, and the same-URL-as-POSTed pitfall P2 from PITFALLS.md is structurally impossible). Order: destructure `token_endpoint` first, pass it as both `fetchJson` URL and `aud`.
- **No other production callers** — grep-verified: `buildClientAssertion` appears only at oidc.js:278 (def) and :500 (call), test/oidc-assertion.test.mjs:27/:52.

**Golden-test touchpoints (test/oidc-assertion.test.mjs):**
- `GOLDEN_ASSERTION` literal (:38–39) — **UNCHANGED, byte-frozen.** Its payload encodes `aud: https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token`; reproducing it requires the test's `build()` helper (:51–61) to pass `aud: 'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token'` explicitly. This is the ONLY edit to the golden test's existing assertions — and it proves byte-frozen discipline in the same run (if the refactor changed any other byte, test 1 at :63 fails).
- All property tests (:75–120+) are aud-agnostic (jti diffing, exp pin, x5t, PSS negatives) — they inherit the helper's `aud` via `...overrides`; no change.
- **New generic-`aud` vectors appended** (not replacing): a build with `aud: 'https://idp.example.com/token'` pins header/payload bytes for the generic shape + the usual PSS-verify. Do NOT touch the committed Entra golden.
- **Mock IdP cert expectations:** `verifyClientAssertion` (oidc-idp.mjs:24–59) checks `claims.aud === cfg.assertionAud` (:52). In cert-mode flows through the mock (now generic mode post-migration), `idp.tokenConfig.assertionAud` must be set to the mock's `token_endpoint` (`${idp.base}/token`) — check the existing cert rows in oidc-sso.test.mjs and update the expectation value; the mechanism is unchanged.
- **Byte-pin suite (test/oidc-byte-pin.test.mjs) — UNCHANGED assertions.** Its golden token POST bodies are pkce/secret-mode (no assertion param), and the body fields (client_id, client_secret, grant_type, code, redirect_uri, code_verifier) are mode-agnostic — the goldens reproduce identically whether the server boots entra (today, via override) or generic (post-migration, via `OIDC_ISSUER_URL`), because `token_endpoint` comes from discovery in both. Only the env lines (:43, :87, :144) migrate (see §E).

---

## (d) `trustTenantEmail` forcing + the server.js:6980 tid pin in generic mode

**Where forcing happens:** `readConfig`, oidc.js:246 — generic mode sets `trustTenantEmail: false` on the config (or throws, per the §5 plan-time pick). Boot-frozen invariant (WR-02, :243–245 comment) is preserved: server.js never reads env per request. The boot note/throw text follows the named-reason family (`oidc: issuer config — …` or a dedicated prefix).

**server.js:6980–6994 ground truth (the pin):**

```
:6980  const isPinnedTenant = claims.tid === OIDC.config.tenantId;
:6981  const guestShape = (claims.idp && claims.idp !== OIDC.config.issuer) || claims.acct === '1';
:6982  const canLink = isPinnedTenant && !guestShape;
:6993  const trustTenantEmail = OIDC.config.trustTenantEmail === true;
:6994  const verifiedEmail = claims.email_verified === true || (trustTenantEmail && isPinnedTenant && !guestShape);
```

**Generic-mode behavior (the critical integration finding):** with `tenantId` absent in generic config, `isPinnedTenant` is trivially false — which would make `canLink` **permanently false** and kill account linking for every generic IdP. That is NOT the locked design: draft §5 says generic mode is claim-literal — *"linking/JIT requires `email_verified === true`, full stop."* So server.js needs an explicit mode branch, roughly:

- **generic:** `canLink = verifiedEmail` (the tid pin and guestShape are Entra concepts — `tid`/`acct`/`idp` claims are Entra-specific; the draft's "full stop" wording covers this). `trustTenantEmail` arm of :6994 is unreachable (config-frozen false), so :6994 collapses to the literal claim.
- **entra:** lines :6980–6994 byte-unchanged.

Diff size: ~4–6 lines of conditional around :6980–6994. **Recommendation for discuss/plan:** extract the `canLink`/`verifiedEmail` decision into an exported pure function (oidc.js or a sibling), taking `{ idp, tenantId, trustTenantEmail }` config + claims — this keeps the callback thin AND makes entra-mode policy unit-testable, which matters because §E removes the only entra-mode flow harness (mock IdP). The existing comment block :6963–6979 documents the policy; add a generic-mode paragraph beside it (annotate-not-rewrite).

**Test impact:** trustTenantEmail / tid-pin / guestShape flow tests currently in test/oidc-sso.test.mjs run against the mock via the override; post-migration they run generic-mode (claim-literal path). Their entra-mode variants need the extracted pure function (unit vectors) — see §E gap 2.

---

## (e) `OIDC_ISSUER_OVERRIDE` deletion — every consumer (grep-verified census)

**Production code:**
| Location | What | Action |
|---|---|---|
| oidc.js:232 | `text(env.OIDC_ISSUER_OVERRIDE) \|\| <entra derive>` | **DELETED** — replaced by the selector branch |
| oidc.js:46–47 | env doc block line | **DELETED**, replaced by `OIDC_ISSUER_URL` doc lines |
| server.js:45 | env doc comment | **DELETED**, replaced |

**Docs (doc-contract tests pin these):**
| Location | Action |
|---|---|
| docs/DEPLOY.md:433 (env-matrix TEST-ONLY row) | replaced by `OIDC_ISSUER_URL` row + generic section (draft §6/§10.2) |
| docs/wiki/en/deploy-sso-oidc.md:123 | same |
| docs/wiki/fr/deploy-sso-oidc.md:130 | same (FR parity — i18n discipline) |
| docs/draft-sso-generic-idp.md | the design source itself; reduced to pointer at ship |

**Test consumers (mechanical env migration `OIDC_ISSUER_OVERRIDE: idp.issuer` → `OIDC_ISSUER_URL: idp.issuer`):**
| File | Sites |
|---|---|
| test/oidc-sso.test.mjs | 16 sites: :43, :135, :442, :593, :735, :975, :995, :1029, :1062, :1080, :1133, :1210 (comment), :1286, :1333, :1377, :1414 |
| test/oidc-byte-pin.test.mjs | :43, :87, :144 (assertions unchanged — see §C) |
| test/groups-sso.test.mjs | :37 (`oidcEnv()` factory) |
| test/domain-admission-sso.test.mjs | :53 (`oidcEnv()` factory) |
| test/oidc-docs.test.mjs | :149 (env-var list) + :157 (TEST-ONLY regex) — flip to assert `OIDC_ISSUER_URL` present + OVERRIDE absent + new mutual-exclusion/email_verified doc sentences (draft §10.3) |

**Mock IdP harness changes (test/helpers/oidc-idp.mjs):**
1. :6 comment — knob name updated.
2. :133 discovery doc — **add `authorization_endpoint`** (required by §B above).
3. :229 `idp.issuer = ${idp.base}/v2.0` — the `/v2.0` suffix existed solely so the entra issuer-derivation shape matched the override; under `OIDC_ISSUER_URL` it is unnecessary. The mock issuer becomes `${idp.base}` (no path), discovery moves to `/.well-known/openid-configuration` (path check at :131), and the authorize route can simplify. **BUT see Gap 1 below — the http:// scheme conflict.**

### Integration gaps the locked design does not resolve (raise in discuss-phase, do NOT re-litigate — present as implementation questions with a recommended answer)

**Gap 1 — rule 4 vs the mock IdP's scheme.** The locked rule 4 refuses non-`https://` issuers; the mock IdP issuer is `http://127.0.0.1:<port>` (oidc-idp.mjs:228). A verbatim rule-4 implementation makes **every** flow test boot-throw. Recommended resolution: rule 4 gains an explicit, documented **loopback carve-out** (`http://127.0.0.1[:port]` / `[::1]` accepted, comment citing the test harness; still refuses path/query/trailing-slash even for loopback). Minimal, fail-closed for real misconfigurations, zero production exposure. Needs owner sign-off since §9 is locked — one-line question, not a redesign.

**Gap 2 — entra-mode flow coverage after override deletion.** Deleting the override removes the only way to drive an **entra-mode** full flow against the mock (entra issuer derivation pins discovery to login.microsoftonline.com — unreachable in tests). Behaviors that lose their flow harness: tid-pin linking, guestShape, `trustTenantEmail=true` substitution, AADSTS code surfacing (oidc-sso.test.mjs :1286–1414 region). Assessment: AADSTS surfacing is mode-agnostic (`oidcHttpError`, oidc.js:368–379 — generic-mode flow covers it). The entra-policy trio is best covered by the **pure-function extraction recommended in §(d)** + unit vectors, plus the existing config-level assertions (oidc-config.test.mjs :464 issuer-derivation pin). Byte-pin goldens survive in generic mode (§C). Recommended: accept the harness loss deliberately; pin the decision in the phase plan.

---

## Patterns to Follow

### Pattern 1: Injected-dep pure function (locked §4, D-131-8 precedent)
`aud` joins `now`/`jti` as an explicit dep on `buildClientAssertion`. No defaults, no state reads. Goldens reproduce by passing the exact current value.

### Pattern 2: Branch-don't-refactor (Pitfall 9, D-131-14/16 precedent)
The selector branch *inserts* into `readConfig`; credential judging is untouched. `buildAuthUrl` gains a mode check inside the existing method; the entra body is byte-identical. No per-mode builder classes, no config-object factory split.

### Pattern 3: Fail-closed named-reason throws at boot (D-130-6, D-131-31 precedent)
Rules 3/4 throw with `oidc: ambiguous config — ` / `oidc: issuer config — ` prefixes. `createOidc` runs at server.js module scope → the throw IS the boot exit before `listen()`.

### Pattern 4: Byte-pin first (130/131 discipline)
For `buildClientAssertion`: write/confirm the golden BEFORE the signature change lands; the first refactor commit must keep GOLDEN_ASSERTION green with only the `aud:` line added to the helper.

## Anti-Patterns to Avoid

- **Normalizing the trailing slash** (locked §3 rule 4) — refuse, never trim.
- **Re-deriving `aud` inside `buildClientAssertion`** from `tenantId` "for convenience" — re-hardcodes the Entra URL and breaks generic mode silently.
- **Mode-dependent return types** on `buildAuthUrl` (sync entra / async generic) — caller trap; make it async unconditionally.
- **Silent `tenantId` semantics in generic config echo** — pick null-or-absent and pin it in oidc-config tests.
- **Deleting the override and the mock reshape in separate commits** — the suite is red in between; migrate env + harness + oidc.js:232 atomically.

## Scalability / risk notes

| Concern | Assessment |
|---|---|
| Golden discipline | LOW risk — only one existing golden line (assertion helper `aud`) changes; byte-pin bodies are mode-agnostic and survive |
| Entra zero-behavior-change | LOW — backward compat is env-absence (draft §3); verify with the legacy-parity test (:452) plus a fresh byte-pin run |
| Biggest risk | Gap 1 + Gap 2 (test-harness reshape) — decide both in discuss-phase, then execution is mechanical |
| Real-IdP smoke | Cannot be mock-covered (draft §8) — one live Google/Keycloak check before ship; schedule as a late verification plan |

---

## Suggested Build Order (safest first) and wave shape

**Phase A — assertion `aud` injection (SMALLEST BLAST RADIUS, first).**
`buildClientAssertion` signature + entra injection in `exchangeCode` + generic `token_endpoint` aud + `build()` helper `aud:` line in test/oidc-assertion.test.mjs + new generic-aud vectors appended. Pure-function change, no config, no server.js, no harness. Byte-frozen discipline provable in the same commit. **No dependencies.**

**Phase B — `readConfig` selector branch.**
Rules 3–7 (clientId-only null check → selector table → credential judging untouched), issuer/`idp`/`trustTenantEmail` config fields, boot-log suffix, loopback carve-out (Gap 1, owner-signed). New oidc-config.test.mjs rule vectors. Touches only oidc.js:191–249 + one test file. **No dependency on Phase A** (disjoint regions of oidc.js) — but both edit oidc.js, so **sequential is the house-safe default**; a parallel wave is justifiable only if the plan checker confirms disjoint hunks (130/131 precedent: same-file phases ran sequential).

**Phase C — flow integration + override deletion (depends on A+B).**
`buildAuthUrl` async + ensureDisco completeness + server.js `await` at :6916 + callback entra-only branch (:6980–6994) + optional pure-function extraction (Gap 2) + **atomic** override deletion: oidc.js:232/:46, server.js:45, mock IdP reshape (issuer, discovery `authorization_endpoint`, comment), env migration across the 4 test files (17 sites), doc-contract test flip. This phase is the only one where the suite can go red mid-flight — hence the atomicity rule above.

**Phase D — docs & operator surface (depends on B for env names, C for behavior).**
DEPLOY.md generic section + wiki EN/FR + `.env.example` block (draft §10.1–10.2) + oidc-docs.test.mjs new assertions + CHANGELOG. Client-free, server-touch-free except none — parallelizable with C's tail only if docs don't reference not-yet-landed behavior; safest as the final wave.

**Wave shape:** A → B → C → D strictly sequential is the safe default (shared file oidc.js across A/B/C). If the roadmap wants parallelism: A ∥ D-early-docs (drafting only, no doc-contract assertions) while B runs; C and D-contract-tests strictly after. The 4-phase split maps cleanly to the draft's ~2–3 session estimate with the riskiest item (goldens) discharged first.

---

## Sources

- Code-read (HIGH): oidc.js (full, 519 lines), server.js:6734/:6880–7068, test/oidc-assertion.test.mjs:1–120, test/helpers/oidc-idp.mjs (full), test/oidc-config.test.mjs:420–499, grep census of `OIDC_ISSUER_OVERRIDE` / `buildClientAssertion` / `buildAuthUrl` / `trustTenantEmail` / `tid` across repo (57 + 66 matches reviewed)
- Design (owner-locked, MEDIUM→HIGH as constraint): docs/draft-sso-generic-idp.md §1–10, .planning/PROJECT.md v3.18 section
- Historical precedent (contextual): .planning/milestones/v3.16-phases/130-*, 131 (golden discipline), 132-02-SUMMARY (mock-IdP issuer-null pitfall), 76-01-SUMMARY (override-missing suite failure)
