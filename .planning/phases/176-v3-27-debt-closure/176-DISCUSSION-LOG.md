# Phase 176: v3.27 Debt Closure - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-12
**Phase:** 176-v3.27 Debt Closure
**Areas discussed:** CHANGELOG wording (WR-01/02), eslint exemption pin (WR-03/04), routeWindow gap tests (W-3/W-4), Timer flows route (DEBT-03)

---

## CHANGELOG wording (WR-01/02)

| Option | Description | Selected |
|--------|-------------|----------|
| Rewrite in place | Correct line 14 to say exactly what happened; record becomes true in place, no errata section | ✓ |
| Append corrigendum | Keep original text, add dated correction paragraph — entry self-contradicts | |
| Rewrite + correction note | Rewrite in place plus a dated footnote pointing at 175-REVIEW-DISPOSITION | |

| Option | Description | Selected |
|--------|-------------|----------|
| Evidence-derived wording | Reconstruct exact facts from 175 evidence files (cmp output, gate logs) | ✓ |
| Lock exact sentence now | Fix the corrected sentence in CONTEXT.md | |
| Lock claims, flexible wording | Lock required claims, planner assembles the sentence | |

| Option | Description | Selected |
|--------|-------------|----------|
| In-place, same date | Edit stays inside the existing [3.27.0] — 2026-12-12 block | ✓ |
| In-place + dated note | Edit plus inline *(wording corrected 2026-12-XX)* breadcrumb | |
| Move to 3.28 entry | Corrected facts into the future 3.28 entry, delete from 3.27 | |

| Option | Description | Selected |
|--------|-------------|----------|
| WR rows only | Touch only the two sentences WR-01/02 name; no audit of other claims | ✓ |
| Correct + flag extras | May flag other shaky sentences (recorded, not edited) | |
| Audit whole entry | Full honesty audit of the 3.27 entry | |

| Option | Description | Selected |
|--------|-------------|----------|
| Ledger row + proof | WR rows flip to resolved in 175-REVIEW-DISPOSITION.md with proof lines | ✓ |
| New 176 evidence file | Fresh evidence file under the 176 phase dir, cited from the ledger | |

**User's choice:** Rewrite in place; evidence-derived wording; same block/date; WR rows only; ledger row + proof.
**Notes:** release-identity test pins version equality only, so the in-place CHANGELOG edit does not trip it.

---

## eslint exemption pin (WR-03/04)

| Option | Description | Selected |
|--------|-------------|----------|
| Assertion suite | Test asserts ignores entries + parse-breaking fixtures + prettier-ignore status per file | ✓ |
| Premise-only pin | Pin only that the ignores entries exist | |
| Comment fix only | No test; contradicts the success criterion's "pinned by assertion" | |

| Option | Description | Selected |
|--------|-------------|----------|
| New pin suite | Standalone e.g. test/eslint-config.test.mjs (oidc-gates pattern) | ✓ |
| Existing suite | Bury the pin in compose-config or similar | |
| Gate instrument only | Assert in scripts/qualify gate, not npm test | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fix comment too | Rewrite the eslint.config.js comment so every claim is true | ✓ |
| Comment untouched | Pin asserts reality; false statement knowingly left on the tree | |
| Minimal rewrite | One line pointing at the pin suite | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fixtures only | Pin only the two fixture entries | ✓ |
| Full ignores array | Assert all 4 entries incl. dist/, playwright-report/ | |

| Option | Description | Selected |
|--------|-------------|----------|
| Full claim coverage | ignores entries + unparseable fixtures + per-file prettier status | ✓ |
| Skip prettier assertion | Comment states it but nothing tests it | |
| + end-to-end eslint run | Also run `npx eslint <fixture>` asserting zero output | |

**User's choice:** Assertion suite; new standalone suite; fix comment too; fixtures only; full claim coverage.
**Notes:** Ground truth verified during discussion — wrapped.mjs has the prettier-ignore marker (line 16), weakened.mjs does not (WR-04 confirmed).

---

## routeWindow gap tests (W-3/W-4)

| Option | Description | Selected |
|--------|-------------|----------|
| Contract-pin tests | Pin current contract: match-shape limitation as documented throw + oidc-clock window case; no slicer change | ✓ |
| Extend the slicer | routeWindow also slices pathname.match shapes — changes contract, contradicts DEBT-02 | |
| Extend + amend wording | Both extension and DEBT-02 wording amendment | |

| Option | Description | Selected |
|--------|-------------|----------|
| Pass-token suite | Append to test/pass-token.test.mjs where routeWindow lives | ✓ |
| New dedicated suite | Extract slicer pins into test/route-window.test.mjs | |
| Split by feature | oidc-clock case to oidc-sso, throw case to pass-token | |

| Option | Description | Selected |
|--------|-------------|----------|
| Two named cases | One per gap; suite 3648 → 3650 | ✓ |
| Three cases (W-3 pair) | Also assert every current passTokenOk site is ===-shaped | |
| Sweep all 7 gates | Parameterized non-empty-window assertion across all gates | |

| Option | Description | Selected |
|--------|-------------|----------|
| Ledger rows | W-3/W-4 flip to resolved with proof lines citing test names + count | ✓ |
| New evidence file | 176 evidence file cited from the ledger | |

**User's choice:** Contract-pin tests; pass-token suite; two named cases; ledger rows.
**Notes:** W-3/W-4 definitions read from .planning/v3.27-INTEGRATION-CHECK.md findings table during discussion.

---

## Timer flows route (DEBT-03)

| Option | Description | Selected |
|--------|-------------|----------|
| Playwright e2e pin | Real browser against booted server; converts human items to executable truth | ✓ |
| Manual run, recorded | Execute flows against running instance, record observation | |
| Event-simulation unit pins | Fake timers + dispatched events in client suite | |

| Option | Description | Selected |
|--------|-------------|----------|
| E2e + documented limit | Automatable flows + resume path; document.hidden pause recorded as platform limitation (await-access precedent) | ✓ |
| E2e + manual hidden-tab | Plus one recorded manual pass for the true pause | |
| CDP visibility override | Force document.hidden via DevTools protocol — fragile | |

| Option | Description | Selected |
|--------|-------------|----------|
| One new spec | e2e/time-timer-flows.spec.mjs in main config | ✓ |
| Extend deep-link spec | Add timer section there | |

| Option | Description | Selected |
|--------|-------------|----------|
| Compressed tick | Monotonicity + DOM churn scope, no 90 s wait | ✓ |
| Real 90s wait | Faithful reproduction, minutes of runtime | |

| Option | Description | Selected |
|--------|-------------|----------|
| Flip 172 record | 172-02-02 status flipped in 172-VERIFICATION.md with proof + limitation note | ✓ |
| 176 record only | 172 file untouched; residual status stays visible as stale | |

| Option | Description | Selected |
|--------|-------------|----------|
| Existing fixtures | e2e/server.mjs + tenancy fixtures + throwaway signup account | ✓ |
| New timer fixture | Pre-seeded open timer/project rows | |

| Option | Description | Selected |
|--------|-------------|----------|
| Run + record | Outcome in 176 phase record; spec is the reproducible artifact | ✓ |
| + archived report | Also archive Playwright trace/HTML report as evidence | |

**User's choice:** Playwright e2e pin; e2e + documented platform limit; one new spec; compressed tick; flip 172 record; existing fixtures; run + record.
**Notes:** Playwright document.hidden limitation verified against e2e/await-access.spec.mjs:24-27 during discussion.

---

## the agent's Discretion

None — all gray areas were decided explicitly by the user.

## Deferred Ideas

None — discussion stayed within phase scope.
