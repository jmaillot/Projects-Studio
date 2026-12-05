# Feature Research — Projects Studio v3.22

**Domain:** Public bilingual documentation UX and targeted reliability work in an existing self-hosted app
**Researched:** 2026-12-05
**Confidence:** MEDIUM overall: wiki behaviors and current test shapes are directly observable; the D-89 CI mechanism and adapter-level WAL cause/remedy are not established by this research.

Scope: two wiki gaps, TOTP T2, D-89 `pollDb`, and the WAL visibility finding. No new runtime dependencies, DDL, or pin moves. Preserve or improve the 3371 tests / 3339 pass / 0 fail / 32 skipped baseline; retain the independent wiki fence. Do not reopen task FTS5, wiki indexing/ranking, authentication policy, or restore UI scope.

## Feature Landscape

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---|---|---|---|
| Explicit wiki search miss | A blank list looks broken; the reader should know what was searched and how to continue. | LOW–MEDIUM | Show only when a current, non-whitespace query has successfully searched its locale's index and found zero hits. Keep the query editable and focus in the searchbox. Suggested copy: “No results for ‘{query}’. Try a shorter or different term.” / “Aucun résultat pour « {query} ». Essayez un terme plus court ou différent.” Use wiki chrome copy, not SPA account locale. Display the query as text, never markup; keep existing accent/case-folding and ranking. |
| Accessible live feedback | Sighted and screen-reader readers must get the same outcome without losing their place. | MEDIUM | Put the concise outcome in a pre-existing `role="status"` (implicitly polite; use explicit `aria-atomic="true"` for the full phrase), or equivalent `aria-live="polite"` text region. Keep result links and recovery actions outside the announcing region. Announce settled/current state, not each intermediate keystroke or stale async callback; if announcing hit counts, localize them. Keep idle, a pending index fetch, a failed fetch, and zero matches distinct; on clear/dismiss, revoke pending updates as well as clearing visible feedback. Do not hide/recreate the live-region node for each update. |
| Honest wiki 404 recovery | Broken docs links should explain what happened and offer real navigation. A blank tab stop is unusable. | LOW | `wikiNotFoundPage` already sends real HTTP 404 with localized heading and entry links. Fix the existing trail: a named Home/Accueil link to the canonical same-language wiki home, then non-link Page not found/Page introuvable. Keep localized breadcrumb landmark, decorative separator and existing language-switcher behavior. A non-link terminal may carry `aria-current="page"` but APG does not require it. Do not guess a guide from a nonexistent slug. `renderPage` currently has an empty section label for sectionless docs, so check the index too: no self-link/duplicate home crumb; deliberately scope any shared change against byte contracts. |
| Deterministic T2 replay coverage | A test named “same code” should actually verify reuse of a consumed code, not hope two wall-clock reads share a step. | MEDIUM | Prefer an independently runnable test: fixture prepares a known per-factor baseline, observes one successful redemption and then replay denial for the exact same submitted value, using a fresh normal challenge. Run both within a known valid verifier window so expiration alone cannot satisfy the denial. Keep existing rejection status/code and session/replay assertions. Use a scoped test clock only if both client and spawned verifier participate through a safe fixture mechanism; otherwise design a single captured-step flow with adequate measured headroom and an explicit timing diagnostic, not auth retries. |
| D-89 waits for the real restore milestone | A request accepted is not proof the pre-restore snapshot was created. Operators rely on that distinction. | MEDIUM–HIGH | Preserve the exact run ID/instance trigger and `pre_restore` plus snapshot-run link assertions; 200 is acceptance only. Prefer bounded observation of a committed lifecycle event or authorized history for route behavior if it exposes all required evidence. Keep persistence/visibility proven separately; do not substitute a less discriminating UI or API assertion. Preserve the refusal, zero-state-change and throttle cases. |
| Committed WAL writes visible to an independent fresh reader | SQLite consumers should see committed data without a test or another request forcing a checkpoint first. | HIGH | Prove under the Phase 147 held-upload interleaving and in a minimal adapter control. While the writer remains live, a separate process opening the same WAL DB should see committed rows with no explicit checkpoint and must not see uncommitted/rolled-back rows. Existing snapshots may intentionally remain old. Preserve scheduler/export behavior, runtime compatibility and the Postgres path. |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---|---|---|---|
| Same-language browse fallback | Readers can still find docs when their wording differs from the corpus. | LOW | One “Browse all wiki pages” / “Parcourir le wiki” link to the existing localized index/sidebar entry point if it actually supports browsing. Do not call it “See all results” for a query with zero hits. On the index, prefer “try a different term” and/or a control that clears search and reveals the existing navigation rather than reloading the same page. P2; the basic actionable hint is P1. |
| Curated bilingual suggestions | A few actual same-language docs entry points can help new readers with unfamiliar terms. | MEDIUM | Add only if observed misses justify curation. Label as browse suggestions, not matches; derive from existing public navigation and verify links in EN/FR. No auto-switch, ranking refactor, or second corpus. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---|---|---|---|
| Auto-language fallback, synthetic hits, new full search route or hosted index | Seems to solve every miss | Changes locale, scope, dependencies or privacy; misleading results for a genuinely empty query | Keep locale-specific index and honest miss copy; browse the locale's actual wiki. A true “See all results” belongs only to a future capped-preview flow with more matches and a real destination. |
| Auto-focus status, assertive announcements, visual-only notice, or live region on whole results panel | Makes the status more noticeable | Disrupts typing, triggers noisy repeated speech, or misses assistive users | Separate passive polite announcement; retain native keyboard navigation and visible text. |
| Soft 404, forced home redirect, or dummy breadcrumb | Simplifies the template | Hides the broken URL or creates useless focus targets | Keep status 404 and real localized recovery links. |
| Sleeps, blanket catch/retry, larger timeout as the only fix, serialization, wider TOTP acceptance or skipped assertions | Quieter CI | Conceals missing writes, observer errors or a broken replay assertion; can change production behavior | Fix or document the causal condition; retry only bounded read-only observation of a known transient, not the action under test. |
| Unconditional checkpoint per write or test checkpoint to make WAL proof pass | Quick recovery of visibility | Confounds diagnosis; can introduce lock waits, write amplification or latency in scheduler/export | Diagnose the adapter/runtime/path/shm condition and prove normal fresh-reader visibility without an explicit checkpoint in the test. If a checkpoint policy is proposed, independently measure contention and explain why. |

## Feature Dependencies

```text
Wiki miss → CHROME/renderPage (locale copy, stable markup) + src/wiki/search.js (async state)
Wiki 404 → wikiNotFoundPage + renderPage (sectionless breadcrumb, same-language home)
Both wiki changes → existing wiki unit/HTTP/doc-contract fences + e2e/wiki.spec.mjs
T2 → test/tfa-multi-factor fixture + real verifier and per-factor replay guard
D-89 → trace producer and observer → deterministic wait or producer/adapter fix, as evidence warrants
WAL → Phase 147 held-upload reproduction + minimal adapter test → scheduler/export/restore regressions
```

### Dependency Notes

- **Wiki:** `src/core/wiki-site.js` owns the labels and shell; `src/wiki/search.js` already lazily fetches `/wiki/{lang}/search-index.json` and uses text nodes. Its promise currently may render after clear or outside dismissal. Verify latest-query ownership and clear/dismiss behavior when the first fetch is in flight. Use the existing external same-origin script and public viewer-independent render; no inline JS, private data, or index change. Confirm which bytes are actually pinned before deciding how to expose copy/status markup; keep unaffected byte pins and doc contracts unchanged. Extend the real-HTTP Playwright fence with role/name locators and arm-before-input index observation. Cover both locales, hit → miss → hit/clear, whitespace idle, failed/pending index not called a miss, keyboard focus and link recovery, and a real 404 with a nonempty breadcrumb link that resolves. A DOM assertion checks semantics, not actual screen-reader output; do one manual announcement smoke check if available.
- **T2:** Source shows T1 and T2 each call `totpAt` on a separate `Date.now()` and T2 relies on prior state. That supports the boundary hypothesis, not a claim of a newly reproduced CI red. Trace generated step, matched step and safe status/phase only; never log codes or secrets. A fail-first controlled contrast separates two freshly generated steps from the captured consumed step; preserve coverage of a genuinely fresh code. Fake time in only the parent process or allowing a previously consumed test OTP to expire before replay can still yield false confidence. Keep test fixture setup local and independently selectable.
- **D-89:** The named red was `test/restore-instance.test.mjs:540` on CI run 47521563470. `pollDb` currently catches all reader errors, samples every 40 ms and at the failing call allows 60 s. Trace one trigger, its ID, child identity/exit, snapshot stages, authoritative write/commit, and independent read state or sanitized error identity. Distinguish never written, terminal failure, wrong run/DB, delayed but observable completion, and committed-but-not-visible. Use one monotonic total deadline, bounded probes with no overlapping reads, last observed row/status/stage/error in the failure, immediate rejection of unexpected errors and terminal-impossible states, and teardown on all paths. An existing authorized `/api/backup/restore/runs` read exposes snapshot fields and is a reasonable candidate for route semantics **if** cross-connection visibility is separately tested; no new operator endpoint or product UI change to green this test. Establish evidence before assuming D-89 shares the WAL mechanism.
- **WAL:** Phase 147 observed writer/reader divergence (reader `log:0`, writer `log:4`, visible after writer checkpoint) during an intentional upload hold. SQLite's documented distinction is commit vs checkpoint vs an old read transaction; checkpoint dependence is an observed anomaly, not normal SQLite behavior. Verify actual file identity, read transaction/statement lifetime, connection flags, `-wal`/`-shm` accessibility and overlap with backup/snapshot operations on the supported runtime; no mechanism is selected yet. Gate against the manual overlap oracle (one refusal history row, schedule advancement), scheduled success/failure, export capture/integrity and restore snapshot/refusal behavior plus adapter transaction and Postgres parity. Include bounded contention/latency evidence if changing locking/checkpoint policy.

## MVP Definition

### Launch With (v3.22)

- [ ] Localized, actionable, accessible zero-hit state; no new query engine or route.
- [ ] Localized, functional 404 breadcrumb preserving real status and the existing recovery chrome.
- [ ] T2 and D-89: bounded red tracing or a labeled deterministic control matching the actual mechanism; fixes preserve assertion intent and test independence. Record SHA, selectors, timings, and all outcomes; per Phase 147 precedent aim for 20 fresh targeted runs per case (no retries, verify the named case ran), then existing concurrency and an undisturbed full-suite run. If no causal reproduction within budget, retain evidence and escalate/document as unresolved; don't relabel incidental greens as fixed.
- [ ] Adapter regression and smallest supported fix with sweep/export/restore blast-radius evidence; verify visibility independently rather than grandfathering Phase 147's server-view workaround as proof.

### Add After Validation (v3.22.x)

- [ ] Consider the existing-index browse link if the copy-only recovery still feels like a dead end, or include it now if it is genuinely one low-cost existing route with no contract change.

### Future Consideration

- [ ] Revisit curated terms or typo assistance only after recurring query friction is demonstrated; defer cross-language or full search expansion to a separately scoped milestone.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---|---|---|---|
| Wiki zero-hit + polite feedback | HIGH | MEDIUM | P1 |
| Functional localized 404 breadcrumb | MEDIUM | LOW | P1 |
| T2 deterministic replay assertion | HIGH (release confidence) | MEDIUM | P1 |
| D-89 snapshot observation | HIGH (release confidence) | MEDIUM–HIGH | P1 |
| WAL adapter visibility | HIGH (correct data observation) | HIGH | P1 |
| Existing-index browse fallback / curated suggestions | MEDIUM | LOW / MEDIUM | P2 / P3 |

## Competitor Feature Analysis

| Feature | Documentation/design-system precedent | Accessibility precedent | Our Approach |
|---|---|---|---|
| Search miss and localization | Algolia DocSearch separates translated start/error/no-results screens; IBM Carbon treats a search miss as action feedback with guidance. | W3C WCAG 2.2 SC 4.1.3 distinguishes live status text from result links. | Localized query echo, one next step, stable polite status; reuse the current locale's index. |
| 404 trail | GOV.UK Design System recommends no breadcrumb on a generic 404 and clear recovery guidance; breadcrumbs are not universal on error pages. | WAI APG specifies a labeled breadcrumb landmark with real hierarchical links and optional current marker for non-links. | Retain the existing full-chrome wiki contract, with a meaningful same-language Home/Accueil parent, not fictional hierarchy. |

## Sources

- [Algolia DocSearch v5 — translation states](https://docsearch.algolia.com/docs/packages/react/api-reference#translations); [IBM Carbon Design System — user action empty states](https://carbondesignsystem.com/building-blocks/core/patterns/empty-states#user-action-empty-states).
- [W3C WCAG 2.2 — Understanding Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html); [WAI APG Breadcrumb Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/); [GOV.UK Page not found pages](https://design-system.service.gov.uk/patterns/page-not-found-pages/).
- [RFC 6238 §§4–5](https://www.rfc-editor.org/rfc/rfc6238.html#section-5.2); [SQLite isolation](https://www.sqlite.org/isolation.html); [Playwright assertions](https://playwright.dev/docs/test-assertions).
- Project evidence: `PROJECT.md` v3.22, v3.12/v3.13 and Phase 146; [Phase 147 backup trace](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md) and [retained red CI evidence](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md); checked against `src/core/wiki-site.js`, `src/wiki/search.js`, `server.js`, `e2e/wiki.spec.mjs`, `test/tfa-multi-factor.test.mjs`, and `test/restore-instance.test.mjs`. Provider cache grades for direct web fetch are LOW; external guidance here is cross-checked against named primary publications and locally observed contracts. No product or test changes, and no new test runs performed in this research pass.

---
*Feature research for: Projects Studio v3.22 Wiki UX Gaps & Flake Chase*

*Researched: 2026-12-05*
