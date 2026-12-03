# Phase 142: Tech-Debt Cleanup (W1–W3) - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Close the three non-blocking warnings from `.planning/v3.18-MILESTONE-AUDIT.md` plus the audit's Nyquist process debt, as one small cleanup phase at the end of the v3.18 milestone:

- **W1** — resolve `docs/draft-sso-generic-idp.md` placement (trips the WIKI-01 triage gate)
- **W2** — make the groups-claim pass structurally Entra-only + pin tests
- **W3** — make the login SSO button generic-IdP aware (per-provider label/icon)
- **Nyquist backfill** — run validate-phase retroactively on phases 138–141

No new capabilities. Everything here is bounded by the audit findings; anything new that surfaces belongs in a deferred idea.

</domain>

<decisions>
## Implementation Decisions

### W1 — draft placement
- **D-01:** `docs/draft-sso-generic-idp.md` is **moved** (git mv, history preserved) to `.planning/research/draft-sso-generic-idp.md`. Rationale: it is a design/planning document, `.planning/` is its siblings' home, and the WIKI-01 gate reads `docs/` directory membership — only moving it out turns the accepted red green. **Reversibility:** reversible — a single `git mv` back; nothing compiles against the path.
- **D-02:** References are updated, not just the file: STATE.md, `.planning/v3.18-MILESTONE-AUDIT.md`, and 141 summaries/decisions that name the old `docs/` path get a pointer to the new location; the file itself gains a one-line header note stating its new home and why. Any test/grep referencing the old path (doc-contract tests) is updated in the same commit.

### W3 — generic-IdP-aware SSO button
- **D-03:** Expose a **boot-frozen `oidcIdp`** field (`'entra' | 'generic'`, explicit `null` when SSO disabled) in the `/api/config` echo, mirroring the existing `oidcMode` pattern (boot-frozen enum, never credential content, D-130-9 style). Source value: `OIDC.config.idp` from `readConfig` (oidc.js:346). **Reversibility:** costly — it is a public wire field; once shipped, clients may rely on it, so removal/renaming needs a deprecation cycle.
- **D-04:** Per-provider rendering in `ssoBtn()` (src/pages/auth.js:74): `entra` → unchanged Microsoft four-square logo + "Continue with Microsoft"; `generic` → new i18n key `page.auth.continueGeneric` ("Continue with SSO" + 4 translations) with a neutral key/globe icon, no Microsoft colors. **Reversibility:** reversible — pure render branch.
- **D-05:** Scope is the **login card only**. `ssoBtn`'s other potential call sites stay untouched (they never rendered the button); smallest blast radius.
- **D-06:** Gates updated in the same commit as the code: `oidcIdp` pinned deepEqual-style in the config tests (boot-frozen, null-when-disabled, mirroring `oidcMode` pins), plus a **doc-contract pin** updating the D-133-3 "no UI disclosure" rule wording — mode disclosure stays boot-log/docs-only; the button label may reflect the selector enum only. DEPLOY.md gets that one-line wording tweak; wiki EN/FR mirror it 1:1 (summary-level, pointers unchanged).
- **D-07:** The wiki screenshot `deploy-sso-oidc.png` is **kept as-is** — it documents the Entra case, which is byte-identical after this phase. A one-sentence caption note is added to the wiki page (EN+FR) stating generic IdPs show a neutral button.

### W2 — groups-claim structural gate
- **D-08:** Add a **structural `idp === 'entra'` gate** at the group-mapping pass (callback site server.js:~7044): generic mode skips the pass entirely and records the documented "unmapped" outcome — independent of claim shape. The Entra path is byte-identical. This removes the implicit GUID-shape-only scoping flagged by the audit. **Reversibility:** costly — this is a security-relevant fail-closed surface; removing the gate later would change grant behavior for GUID-shaped generic claims, so it should be treated as a locked v3.18+ contract.
- **D-09:** Pin tests cover **both branches** in `test/groups-sso.test.mjs`: generic + GUID-shaped claim matching a stored mapping → no grant, unmapped outcome (the audit's exploit vector); entra + same claim → grant (control). Existing suite stays green.
- **D-10:** DEPLOY.md generic section + wiki EN/FR strengthen the UNMAPPED wording to say groups are **structurally gated (idp-enum), not shape-dependent**; doc-contract pin updated in the same commit.

### Nyquist backfill
- **D-11:** `/gsd-validate-phase` runs for **all four** phases 138–141 inside Phase 142 as its own plan task, clearing every `status: draft` VALIDATION.md and the audit's `not_validated_phases` line.
- **D-12:** If validation surfaces coverage gaps, they are **fixed inside 142** (added tests), not deferred — the user chose thoroughness over phase-size purity.

### Phase mechanics
- **D-13:** **One plan, four ordered tasks** (W1 → W2 → W3 → Nyquist) — the fixes are independent and small; one verification pass.
- **D-14:** **One commit per task** (atomic, bisectable) — matches repo convention.
- **D-15:** **Baseline re-base:** after W1 the suite becomes **3174 pass / 0 fail / 32 skipped**. STATE.md's baseline line and any test/doc asserting "1 accepted red (WIKI-01)" are updated in the W1 commit. WIKI-01 must pass for the right reason (file no longer under `docs/`), never by weakening the gate.
- **D-16:** The **12 Entra pins, the D-141-14 compares (oidc.js:464/:555), and the claim-literal `email_verified` rule stay byte-identical.** This phase touches none of them except the D-133-3 wording tweak (D-06).

### the agent's Discretion
- Exact wording of the `page.auth.continueGeneric` translations (en/fr/de/es/nl) — native-quality, no literal back-translations.
- The neutral icon choice (key vs globe vs shield) — anything that reads as generic SSO and carries no vendor colors.
- Where in `.planning/` the draft lands if `research/` doesn't exist yet (`research/` preferred; `docs/`-adjacent alternatives acceptable).
- Order of W2 vs W3 tasks inside the plan (both after W1; W1 first because it re-bases the suite baseline the other tasks' verification runs against).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Audit + findings source
- `.planning/v3.18-MILESTONE-AUDIT.md` — the three warnings (W1/W2/W3 verbatim) and the Nyquist line this phase closes; the tech_debt section is the requirements source for this phase.
- `.planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-SMOKE.md` — the redaction/verdict artifact W1 must not disturb (its "location rule" says the artifact stays in the phase directory; only the *draft* moves).

### Locked behavior contracts
- `.planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-CONTEXT.md` — D-141 decisions (claim-literal email_verified, byte-identical compares, Entra pins).
- `oidc.js` — `readConfig` idp enum (:346), assertionAud guard (:350), D-141-14 discovery-join (:560-562).
- `server.js` — `/api/config` echo (:6860-6878, `oidcMode` pattern to mirror), group-mapping pass (:7044).
- `src/pages/auth.js:70-80` — `ssoBtn()` render to branch.
- `src/locales/*.json` — `page.auth.continueMicrosoft` key sites (5 locales).
- `test/wiki-validation-134.test.mjs:64-77` — the WIKI-01 gate (reads `docs/` listing vs `134-TRIAGE.md`).
- `test/groups-sso.test.mjs` — where the D-09 pin vectors land.
- `.planning/milestones/v3.17-phases/134-docs-triage-wiki-content-structure/134-TRIAGE.md` — the triage record W1's move satisfies.
- `docs/DEPLOY.md` § "Generic OIDC providers" + `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` — wording updates (D-06/D-07/D-10) and the screenshot caption.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `oidcMode` echo in `/api/config` (server.js:~6874) — the exact template for exposing `oidcIdp`: boot-frozen, enum-only, null-when-disabled, already test-pinned.
- `OIDC.config.idp` enum (`'entra' | 'generic'`, oidc.js:346) — already exists; no new state needed anywhere.
- Existing doc-contract test file (`test/oidc-docs.test.mjs`) — extend, don't duplicate, for the D-06/D-10 pins.

### Established Patterns
- Boot-frozen config echo (D-130-9): fields resolved once at `createOidc`, never re-read per request — `oidcIdp` must follow.
- Fail-closed security surfaces get structural gates + both-branch pins (Entra control + refusal), per G-30-1 / D-81-10 lineage.
- Wiki pages are summary + inline-code pointers to DEPLOY.md; wording changes land in DEPLOY.md first, wiki mirrors 1:1.
- Atomic per-concern commits with `docs(...)`/`fix(...)` prefixes; verification gates run serial (`flock /tmp/gr8r-test.lock`).

### Integration Points
- W1 touches: git tracking, WIKI-01 test (indirectly — it passes by absence), STATE/audit/141 doc references, any doc-contract test pinning the old path.
- W2 touches: server.js callback (guard insertion point above the `resolveGroupsClaim` call), groups-sso test suite.
- W3 touches: server.js config echo, src/pages/auth.js render, 5 locale files, oidc-config/oidc-gates pins, DEPLOY.md + wiki wording, i18n scan (prebuild runs it).
- Nyquist touches: the four phase VALIDATION.md frontmatters only.

</code_context>

<specifics>
## Specific Ideas

- User explicitly chose "Move to .planning/" over triage-in-place: the design doc should live with its planning siblings, and killing the accepted red outright is preferred over papering it.
- User explicitly chose per-provider branding over a neutral-for-all button: Entra operators keep the Microsoft button; only generic IdPs get the neutral treatment.
- User explicitly chose "both branches pinned" for W2 — the Entra control vector is required, not optional.
- User explicitly chose "Fix in-phase" for Nyquist gaps — thoroughness over scope purity.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. (W2's deeper v3.19 item — real generic group-to-workspace mapping — remains the documented v3.19 candidate from DEPLOY.md; this phase only adds the structural gate, not the feature.)

</deferred>

---

*Phase: 142-tech-debt-cleanup-draft-placement-generic-sso-button-brandin*
*Context gathered: 2026-12-03*
