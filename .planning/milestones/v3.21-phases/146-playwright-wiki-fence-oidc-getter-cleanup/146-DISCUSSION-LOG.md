# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-04
**Phase:** 146-Playwright Wiki Fence + OIDC Getter Cleanup
**Areas discussed:** Playwright config placement, Stability gate wiring, oidcMode removal scope, Annotation home, WR-01 constructor page, CI job shape, Wiki config server boot, Disabled-switcher assertion, Search pin scope, Script wiring, Baseline accounting

---

## Playwright config placement

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated config | Dedicated e2e/wiki.playwright.config.mjs (demo config precedent), shared config gets testIgnore; accountless isolation | ✓ |
| Shared config | Add wiki.spec.mjs to e2e/playwright.config.mjs; inherits API-backed webServer and fixture env | |

**User's choice:** Dedicated config
**Notes:** Scout showed the repo already runs a second config (demo.playwright.config.mjs) with a testIgnore carve-out in the shared config.

---

## Stability gate wiring

| Option | Description | Selected |
|--------|-------------|----------|
| CI + verification | 10x retries=0 run in phase verification AND wired into CI | ✓ |
| Verification only + CI once | 10x once during verification; CI runs fence once at normal retries | |
| On-demand only | npm script on demand; CI untouched | |

**User's choice:** CI + verification
**Notes:** Prevents the fence becoming the 4th CI flake by catching flake at merge time.

---

## oidcMode removal scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full removal incl. ingest | Remove getter, state key, AND the api.js:243 ingest assignment; /api/config field untouched | ✓ |
| Keep ingest line | Remove getter + state but keep the now-unread assignment | |

**User's choice:** Full removal incl. ingest
**Notes:** Scout confirmed zero consumers; auth.js uses api.oidcEnabled/api.oidcIdp only.

---

## Annotation home

| Option | Description | Selected |
|--------|-------------|----------|
| api.js comment | Stale 137-SSO-AUDIT grep-count evidence annotated at the old ingest site | ✓ |
| ARCHITECTURE.md | Evidence recorded next to SSO audit notes there | |
| Both | One-line comment AND ARCHITECTURE.md line | |

**User's choice:** api.js comment
**Notes:** Evidence lives next to the code it describes (annotate-not-rewrite per roadmap).

---

## WR-01 constructor page

| Option | Description | Selected |
|--------|-------------|----------|
| Fold into fence spec | /wiki/en/constructor pinned in e2e/wiki.spec.mjs over real HTTP | ✓ |
| Corpus covers it | Leave to corpus tests; close WR-01 as no-change-needed | |

**User's choice:** Fold into fence spec
**Notes:** Origin: Phase 145 review suggestion.

---

## CI job shape

| Option | Description | Selected |
|--------|-------------|----------|
| Separate CI job | Dedicated wiki-fence job in ci.yml, parallel to e2e job | ✓ |
| Chained in e2e job | Extra steps in existing e2e job | |

**User's choice:** Separate CI job
**Notes:** A fence flake never blocks or gets masked by the main e2e suite.

---

## Wiki config server boot

| Option | Description | Selected |
|--------|-------------|----------|
| Reuse e2e/server.mjs | Same boot path as main config; proves the exact server users run | ✓ |
| Lean public boot | Public-only boot; lighter but a second path with drift risk | |

**User's choice:** Reuse e2e/server.mjs
**Notes:** Originally flagged as planner discretion; promoted to a locked decision.

---

## Disabled-switcher assertion

| Option | Description | Selected |
|--------|-------------|----------|
| aria-disabled first | Assert aria-disabled="true" + no href (template already emits it); class secondary | ✓ |
| Class-based | Assert wiki-lang-switch--disabled class | |

**User's choice:** aria-disabled first
**Notes:** Binds the fence to the accessible contract v3.17 locked ("disabled, never a silent redirect").

---

## Search pin scope

| Option | Description | Selected |
|--------|-------------|----------|
| Positive path only | Known query renders its result; no empty-state pinning | ✓ |
| Pin no-match too | Also pin today's no-match output | |

**User's choice:** Positive path only
**Notes:** Search empty state is owner-deferred to a later milestone; fence must not pin unimplemented behavior.

---

## Script wiring

| Option | Description | Selected |
|--------|-------------|----------|
| Separate script | New npm script (e2e:wiki) for the dedicated config; npm run e2e untouched | ✓ |
| Fold into main e2e | Wiki spec joins the main invocation; fence would run twice in CI | |

**User's choice:** Separate script
**Notes:** Clear ownership per suite.

---

## Baseline accounting

| Option | Description | Selected |
|--------|-------------|----------|
| No baseline impact | Playwright specs are outside the unit-suite baseline (3368/0/32) | ✓ |
| Track spec count | Add fence test count to a tracked inventory | |

**User's choice:** No baseline impact
**Notes:** The 10x retries=0 gate is the fence's own quality bar.

---

## the agent's Discretion

- Mechanics of the 10x loop inside the e2e:wiki script and its CI job steps
- Fence spec test organization, selectors beyond the aria-disabled contract, constructor-page assertion details
- Wording/placement of the api.js annotation comment
- npm script naming (e2e:wiki is a suggestion)

## Deferred Ideas

None — discussion stayed within phase scope.
