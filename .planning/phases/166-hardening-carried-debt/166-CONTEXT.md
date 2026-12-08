# Phase 166: Hardening & Carried Debt - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning

<domain>
## Phase Phase Boundary

Close the advisory hardening candidates and carried debt rows with verified contracts:
suppress-pattern removal (IN-01/HARD-01), uninitialized-read hardening (IN-02/HARD-02),
timing-safe compares on the 5 internal pass routes (HARD-03), MAIL_REPLY_TO verification +
DEPLOY.md sync + docker-compose tag fix (DEBT-01), inert `api.oidcMode` getter removal
verification (DEBT-02), and seed status reconciliation (DEBT-03).

Two items are **verify-only** per research: MAIL_REPLY_TO is already implemented
(mailer.js:278-279 reads/validates, Reply-To emitted) and the `api.oidcMode` client getter
was already removed in Phase 146. Verify, do not reimplement.

</domain>

<decisions>
## Implementation Decisions

### HARD-01 — suppress-pattern venue
- **D-01:** Edit the archived Phase 156 driver in place (`.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs`): remove the `void SERVER_PATCH_TEMPLATE;` suppress-pattern (line ~923) and keep the historical referent documented (comment or pointer to 157-HISTORICAL). "Archived driver preserved" = preserved via Git history and the pre-edit SHA receipt, not byte-frozen. — **Reversibility:** costly — the file is digest-referenced by sealed 156 calibration evidence rows; undoing means re-explaining a second driver revision to any future seal audit.
- **D-02 (guard):** Before editing, the plan MUST (a) pin the pre-edit SHA, (b) verify no live audit verb seals the archived 156 driver bytes (grep the diagnostics manifests / audit verbs for a driver digest of that path), and (c) receipt the edit as a documented, post-seal hygiene action. If a live seal is found, fall back to the doc-only removal and record an honest SC1 gap note instead of breaking the seal.

### HARD-02 — claimsEligible shape
- **D-03:** Total restructure, not a bare `= false` re-default: keep `let claimsEligible;` de-defaulted but make the variable the result of one total expression (e.g. wrap the try/catch in a small function or restructure so every path to the `if (claimsEligible)` read assigns it structurally). Behavior byte-identical (`undefined` and `false` both falsy; post-commit kick only on eligible committed outcome). Rationale: research warns a bare `= false` makes future missed assignments silently suppress the post-commit kick.

### HARD-03 — timing-safe compares
- **D-04:** Shared digest helper: one small helper in server.js (e.g. `passTokenOk(header, env)`) that SHA-256s both sides and runs `timingSafeEqual` on the fixed-size digests; all 5 routes (`reminder-pass`, `webhook-pass`, `email-pass`, `backup-scheduler-pass`, `backup-rotation-pass`) call it. No secret-dependent prechecks, no length leak (fixed-size digests), rejection behavior preserved (missing/unset token → identical 404).
- **D-05:** Leave the oidc gates untouched: the (a)/(b) whitelists pin `oidc.js` compare shapes specifically; server.js pass routes are a different file and out of the gates' scope. Verify gates still pass after the change; only touch them if they actually trip. No proactive whitelist widening.
- Scope note: `restore-probe` stays out of the named scope (owner-gated per ROADMAP); `oidc-clock` unchanged.

### DEBT-01 — MAIL_REPLY_TO + compose tag
- **D-06:** Document as implemented (do not retire): mailer.js genuinely reads/validates MAIL_REPLY_TO and emits Reply-To. DEPLOY.md §mailer gains a MAIL_REPLY_TO entry (valid address required; unset = no header; invalid = refusal) — this deliberately overturns Phase 134's "omit while inert" ruling, which no longer applies.
- **D-07:** docker-compose.yml switches to a non-staling tag convention: `image: ghcr.io/jmaillot/projects-studio:latest` with the convention documented in DEPLOY.md (deterministic per-release pinning remains available via explicit tags; compose itself stops re-staling every release). Note: REQUIREMENTS.md's "stale `1.1.1`" description is inaccurate — the file actually pins `:3.18`; plan should correct the wording in REQUIREMENTS/ledger if touched.

### DEBT-02 / DEBT-03 — verify-only
- **D-08:** DEBT-02 is verification only: fresh census `git grep -n -w oidcMode -- src e2e test` (expect comment-only client refs + server-contract test evidence, zero executable refs), confirm `oidcEnabled`/`oidcSsoOnly`/`oidcIdp` intact, server `/api/config` field untouched. Do NOT reimplement; the removal shipped in Phase 146.
- **D-09:** DEBT-03: correct SEED-261130 frontmatter `status: planned-next` → shipped (v3.16) with links to existing shipped proof (130–133 evidence), no new feature credit; sweep `.planning/seeds/` for other stale statuses and reconcile each against MILESTONES/PROJECT.md shipped records.

### Evidence depth
- **D-10:** Proportionate discipline — this is a debt/hardening phase, not evidence-building. Verify-only items (DEBT-02, MAIL_REPLY_TO behaviors) get a fresh census command + recorded result in SUMMARY and a cheap live behavior check where feasible (configured/unset/invalid Reply-To). HARD-02 is verified by the existing named tests (`test/restore-overwrite.test.mjs` claims assertions) + lint/format. No receipts, seals, or frozen-red ceremonies except the D-02 guard around the 156 driver edit.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/ROADMAP.md` §Phase 166 — goal, 5 success criteria (SC1–SC5 wording drives HARD-01 interpretation)
- `.planning/REQUIREMENTS.md` — HARD-01/02/03, DEBT-01/02/03 rows (note DEBT-01's inaccurate "1.1.1" description)

### Research (decisions already grounded)
- `.planning/research/ARCHITECTURE.md` §IN-01, §MAIL_REPLY_TO — preserve-sealed-history guidance and mailer verification scope
- `.planning/research/PITFALLS.md` §IN-01/IN-02/MAIL_REPLY_TO/oidcMode — the anti-patterns each decision above avoids (bare `= false`, silent suppression, documenting an inert var, removing server OIDC mode selection)
- `.planning/research/STACK.md` §Other cleanup — "confirm current code before planning" (all three verify items)

### Historical decisions & evidence
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-REVIEW.md` — IN-01/IN-02 findings and recommended shapes (basis for D-03/D-04)
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-03-PLAN.md` — the sealed preflight/red-freeze discipline the D-02 guard borrows from
- `.planning/milestones/v3.21-phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-VERIFICATION.md` — the shipped oidcMode removal D-08 verifies against
- `.planning/milestones/v3.17-phases/134-docs-triage-wiki-content-structure/134-03-SUMMARY.md` — the deliberate MAIL_REPLY_TO omission D-06 overturns
- `.planning/milestones/v3.21-phases/142-*/142-CONTEXT.md` — the v3.16/v3.18 owner ruling that no UI may consume `/api/config oidcMode` (bounds D-08)

### Code seams
- `server.js:7227–7340` — the 5 pass routes + `restore-probe` (compare sites for D-04)
- `server.js:4364–4381` — `claimsEligible` try/catch + post-commit kick (D-03)
- `mailer.js:278–279` — MAIL_REPLY_TO read/validation (D-06 verify target)
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs:114,693,923` — the suppress-pattern sites (D-01)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `timingSafeEqual` from `node:crypto` is already used elsewhere in the codebase (oidc compare shapes) — the D-04 helper follows an established import/pattern.
- The claims-eligibility test coverage already exists (`test/restore-overwrite.test.mjs:960,1002–1005` asserts claim count + recipient set) — D-03's verification rides it.

### Established Patterns
- Internal pass routes all follow the reminder-pass pattern (env token + header, 404-when-unset, idempotent pass) — one helper covers all 5 uniformly.
- Client-side dead-code removals get annotate-not-rewrite treatment (Phase 146) — D-08 continues that; do not rewrite 137-SSO-AUDIT or 146 artifacts.
- Seed files carry frontmatter `status:` used by milestone audits — D-09 edits frontmatter only, links to shipped proof.

### Integration Points
- The 5 routes gate on `process.env.*_TEST_TOKEN`; unset in production they 404 — the helper must preserve the unset-→-404-before-any-compare behavior (also what keeps the timing channel test-only).
- docker-compose image tag is the only deploy-surface byte in this phase; DEPLOY.md §mailer is the doc surface.
</code_context>

<specifics>
## Specific Ideas

- DEPLOY.md MAIL_REPLY_TO entry should state the three behaviors verified: configured (Reply-To emitted), unset (no header), invalid (send refused with validation error) — mirroring mailer.js:278-279.
- REQUIREMENTS.md DEBT-01 text says compose tag is "stale `1.1.1`"; actual file pins `:3.18`. Correct the requirement text (or note the discrepancy in the ledger) rather than silently implementing the wrong description.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 166-Hardening & Carried Debt*
*Context gathered: 2026-12-08*
