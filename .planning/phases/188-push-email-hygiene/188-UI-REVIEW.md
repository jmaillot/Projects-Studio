# Phase 188 — UI Review

**Audited:** 2026-12-16
**Baseline:** Abstract 6-pillar standards (no UI-SPEC.md exists)
**Screenshots:** not captured (no dev server on :3000/:5173/:8080)
**Interaction captures:** off (`workflow.ui_interaction_capture` is false)

**Scope note:** This is a server-hardening phase. The only client-facing surface is in `src/actions/actions.js` (IN-01 keyed `/test` error toast; D-03 `deviceLimit` branch), `src/core/push.js` (D-03 code mapping + WR-06 unsubscribe-on-refusal), and the 5 locale catalogues (IN-02 + `err.pushDeviceLimit` parity). The realized client diff is **30 insertions across 7 files** (`git diff 9dace55e..98636afa -- src/`); the remaining surface (server.js, webhook-ssrf.js, tests) is audited only where user-visible strings and flows are affected.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | Keyed-toast chain verified end-to-end; all 5 registers consistent; IN-02 formal-register fix confirmed |
| 2. Visuals | 4/4 | No new visual surface; error toasts reuse the established icon/color/role pattern |
| 3. Color | 4/4 | Zero color classes or hardcoded values added; existing `bad` semantic token reused |
| 4. Typography | 4/4 | Zero font-size/weight classes added |
| 5. Spacing | 4/4 | Zero spacing classes added |
| 6. Experience Design | 3/4 | Pending-state gap: no in-flight disabled state on pushTest/pushEnable while the new budget makes rapid clicks silently costly |

**Overall: 22/24**

---

## Top 3 Priority Fixes

1. **No in-flight pending state on the "Test send" / enable buttons** — a `/test` send can now run up to 10 s (D-02 deadline) and the button stays enabled during the await; rapid re-clicks silently burn the new 10/15-min budget (D-01) until the user starts seeing 429 toasts. The phase introduced the budget that makes this state user-visible without adding the affordance. Concrete fix: in `A.pushTest` (src/actions/actions.js:2775) and `A.pushEnableConfirm` (src/actions/actions.js:2747), disable the originating button (`el.disabled = true; el.setAttribute('aria-busy','true')`) and restore it in a `finally` — matching the existing `aria-busy` loading pattern used elsewhere in settings.js.
2. **Device list goes stale after a test send to a dead endpoint** — `sendPushFor` deletes rows server-side on 404/410, but `A.pushTest` (src/actions/actions.js:2775-2781) never calls `refreshPushState()`, unlike its siblings `pushEnableConfirm`/`pushDisable`/`pushUnsub` which all do. The user keeps seeing a device row the server no longer holds. Concrete fix: append `await refreshPushState();` after the toast in `A.pushTest`.
3. **WR-06 unsubscribe fires on every `!r.ok`, including transient failures** — a 500 or network hiccup on the registration POST now destroys a valid browser PushManager subscription (src/core/push.js:246-249), forcing a fresh permission/subscribe round-trip. Plan-conformant as shipped (`on !r.ok` was the locked wording), but polish-level: consider narrowing to the refusal codes that mandate cleanup (`deviceLimit`, `subscribe` with non-retryable statuses), or document the teardown-on-any-failure choice beside the try/catch.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

The strongest pillar for this phase, verified end-to-end rather than by "the string exists":

- **IN-01 keyed toast is genuinely keyed, not a raw-English leak.** `toast(r.error || t('toast.pushTestFailed'))` (src/actions/actions.js:2779) works because `call()` (src/core/api.js:103) maps `data.code` through `tErr(code, …)` (src/core/i18n.js:248-251), which resolves `err.<code>` in the active locale and only falls back to the raw server string when no key exists. Every code the `/test` route can emit (server.js:9141-9181: `crossOriginRejected`, `pushUnavailable`, `tooManyAttempts`, `invalidSubscription`, `workspaceNotFound`) has a key in **all 5 catalogues** (verified by grep: lines 1757/1763/1764/1767/1782 in each locale file). The `||` fallback additionally covers `err.serverUnreachable` (already localized in `call()`'s catch) and codeless bodies.
- **IN-02 formal register verified against the app-wide German register.** The new `err.pushDeviceLimit` "…entfernen Sie ein Gerät, bevor Sie ein weiteres hinzufügen." (de.json:1761) matches the adjacent formal Sie strings: `toast.pushTestSent` "prüfen Sie dieses Gerät" (de.json:239), `err.tooManyAttempts` "Versuchen Sie es später erneut" (de.json:1767), `err.pushSubscribeFailed` "versuchen Sie es erneut" (de.json:1762). The informal du-register version originally shipped by 188-01 Task 3 was correctly replaced by 188-03 IN-02 — the de.json diff carries only the formal variant.
- **es/nl/fr registers match their catalogues:** es "elimina… añadir" (tú) matches "tu navegador"/"inténtalo" (es.json:236/1762/1767); nl "verwijder… je" matches "je browserinstellingen" (nl.json:236); fr "retirez" (vous imperative) matches "réessayez" (fr.json:1762).
- **Copy quality:** the refusal copy tells the user *what happened and what to do* ("Push device limit reached — remove a device before adding another.") — matches the D-03 explicit-refusal contract (no eviction, user unregisters manually).
- **Style hygiene:** em-dash usage, typographic apostrophes in fr ("d’appareils"), and flat dotted keys all match catalogue conventions; the i18n parity suites (error-codes/catalogue/i18n-core-features, 77/77 at 188-01; full gate 3792 green at 188-03) enforce the cross-catalogue contract.

No copy defect introduced. One accepted-contract observation (not scored): `toast.pushTestSent` ("Test push sent — check this device.") fires on the uniform `200 {ok:true}` even when the endpoint was dead (D-07 removes the status oracle) — the copy can be untrue for a dead device; this is the intended LOW-05 trade-off, not a defect.

### Pillar 2: Visuals (4/4)

No new visual surface was built — the complete client diff reuses existing components:

- Error feedback rides the established toast: `kind: 'err'` renders `ic('circle-alert', 15, 'bad')` (src/ui/toast.js:14) — icon + semantic color differentiation consistent with the ok/info variants.
- `toast()` escapes message content (`esc(msg)`, src/ui/toast.js:15), so the raw-server-message path of IN-01 is XSS-safe.
- The toast dismiss button carries `aria-label="${t('a11y.dismiss')}"` (src/ui/toast.js:15); toasts are `role="status"` live regions (src/ui/toast.js:13).
- The device-list rows the actions attach to (src/pages/settings.js:598) already pair both buttons ("Test send", delete) with visible text labels — no new icon-only buttons introduced.

### Pillar 3: Color (4/4)

`git diff 9dace55e..98636afa -- src/` contains **zero** added color classes, hex literals, or `rgb()` values (grep count: 0). The only color-adjacent reuse is the pre-existing `bad` class on the error toast icon. No hardcoded colors, no accent-distribution changes.

### Pillar 4: Typography (4/4)

Zero added `text-*` size or `font-*` weight classes in the diff (grep count: 0). Toast copy renders in the existing toast typography. The only visible text changes are catalogue strings, which carry no markup (catalogue lint enforces this).

### Pillar 5: Spacing (4/4)

Zero added spacing classes (`p-*`, `gap-*`, margins) or arbitrary `[...]` values in the diff (grep count: 0). The client surface of this phase is string-and-flow only.

### Pillar 6: Experience Design (3/4)

State coverage on the touched flows:

- **Error states — complete.** Every refusal branch now has honest, localized feedback: `deviceLimit` → dedicated copy (actions.js:2762), keyed server errors on `/test` (actions.js:2779), generic `pushSubscribeFailed` fallback retained (actions.js:2765), and the 59-UAT "silent failure" regression the comment cites stays closed.
- **State consistency — WR-06 verified.** `enablePush` unsubscribes the local PushManager subscription on refusal (src/core/push.js:246-249, best-effort try/catch that cannot mask the refusal result), and `pushEnableConfirm` always calls `await refreshPushState()` after the branch chain (actions.js:2767), so the Settings UI cannot claim push is on while the server holds no row. Pinned by the regression cell at test/browser-push.test.mjs:591 (`subUnsubCalls === 1`).
- **Empty states — pre-existing and intact:** `pushNoDevices` empty-state (settings.js:601), label fallback `pushUnnamed`, `—` for missing `created_at` (settings.js:598).
- **Finding (WARNING): no pending/disabled state on the async push actions.** `A.pushTest` and the enable flow leave their buttons enabled during the await. With D-02's 10 s deadline and D-01's 10/15-min budget, this is now the longest-running button in Settings with zero in-flight affordance, and repeated clicks silently consume budget. This is why the pillar is 3, not 4.
- **Finding (minor): `A.pushTest` skips `refreshPushState()`** while its three sibling actions all call it — a test send to a dead endpoint deletes the row server-side and the list goes stale (see Priority Fix 2).
- **Observations (pre-existing, out of phase scope):** `pushUnsub` deletes a device in one click without confirmation (recoverable by re-registering); error toasts use `role="status"` rather than the more assertive `role="alert"`; WR-06 teardown-on-any-failure noted in Priority Fix 3.

---

## Registry Safety

Skipped — no `components.json` (shadcn not initialized) and no UI-SPEC registry table. No third-party UI registries exist in this project.

---

## Files Audited

- `src/actions/actions.js` (pushEnableConfirm / pushDisable / pushTest / pushUnsub, lines 2746-2790; full phase diff)
- `src/core/push.js` (enablePush refusal path 234-252, sendTestPush 293-296; full phase diff)
- `src/core/api.js` (`call()` error mapping line 103, `tErr` import; i18n chain)
- `src/core/i18n.js` (`tErr` definition, lines 248-251)
- `src/ui/toast.js` (full file — escape, role, icon, dismiss)
- `src/pages/settings.js` (push section, lines 569-601)
- `src/locales/en.json`, `src/locales/fr.json`, `src/locales/es.json`, `src/locales/de.json`, `src/locales/nl.json` (err.push* block 1757-1767, toast.push* block 233-241, workspaceNotFound 1782)
- `server.js` (push POST/DELETE//test routes, lines 9043-9195 — user-visible fail strings and flow)
- `test/browser-push.test.mjs` (WR-06 regression cell, lines 495-602)
- Phase diffs: `git diff 9dace55e..98636afa -- src/` (30 insertions, 7 files) and `git diff 9dace55e..98636afa -- src/locales/`
