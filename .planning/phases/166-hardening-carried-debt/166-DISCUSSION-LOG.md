# Phase 166 Discussion Log — 2026-12-08

**Areas discussed:** HARD-01 venue conflict, HARD-03 compare shape (+ gate whitelist), DEBT-01 compose tag + docs, Evidence depth for verify-only items, HARD-02 shape (follow-up)

## HARD-01 venue conflict

**Options presented:** Edit archived driver in place / Doc-only removal / Maintained-copy invariant
**Selected:** Edit archived driver in place (Recommended)
**Notes:** Guard added during discussion (D-02): pre-edit SHA pin + verify no live audit verb seals the 156 driver bytes before editing; fall back to doc-only if a live seal exists.

## HARD-03 compare shape

**Options presented:** Shared digest helper / Inline per route / Decline as no-op risk
**Selected:** Shared digest helper (Recommended)
**Notes:** SHA-256 both sides + timingSafeEqual; rejection behavior preserved.

## HARD-03 gates

**Options presented:** Leave gates untouched / Extend whitelists now
**Selected:** Leave gates untouched (Recommended)
**Notes:** Whitelists pin oidc.js only; verify gates pass, touch only if they trip.

## DEBT-01 compose tag

**Options presented:** Compose: latest + doc / Pin current release / Pin major tag
**Selected:** Compose: latest + doc (Recommended)
**Notes:** REQUIREMENTS' "stale 1.1.1" wording is inaccurate (actual: :3.18) — noted for correction.

## DEBT-01 docs

**Options presented:** Document as implemented / Retire the variable
**Selected:** Document as implemented (Recommended)
**Notes:** Overturns Phase 134's deliberate omission — valid then (var inert), obsolete now (mailer reads it).

## HARD-02 shape

**Options presented:** Total restructure / Re-default = false
**Selected:** Total restructure (Recommended)
**Notes:** Avoids silently suppressing the post-commit kick on future missed assignments.

## Evidence depth

**Options presented:** Proportionate / Full 159-03 discipline
**Selected:** Proportionate (Recommended)
**Notes:** Debt/hardening phase, not evidence-building; exception = the D-02 guard on the 156 driver edit.
