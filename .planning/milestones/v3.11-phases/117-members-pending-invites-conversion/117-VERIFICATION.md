---
phase: 117-members-pending-invites-conversion
verified: 2026-11-28T00:00:00Z
status: passed
score: 3/3 success criteria verified
covered_files:
  - src/pages/members.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/es.json
  - src/locales/de.json
  - src/locales/nl.json
covered_digest: "v2:sha256:members.js=5cfce35f;en=3158c264;fr=0914fab9;es=25618d59;de=cf23eab5;nl=2a980025"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 117: Members Pending-Invites Conversion — Verification Report

**Phase Goal:** The last data list in cards on the design language — pending-invites cards → perm-t with When from served expiresAt (INV-01); ≤3 new page.members.* keys ×5 same commit; data-a net-zero (INV-02).
**Verified:** 2026-11-28
**Status:** VERIFIED (goal-backward, all evidence gathered from code at main @ 35611652, diff base 4fa54efc)
**Re-verification:** No — initial

## Per-Criterion Evidence

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| SC-1 | Pending invites render a perm-t consistent with the members directory table in the same file | ✓ VERIFIED | members.js:124 — `<div class="panel" style="margin-top:14px">` (panel-h with `page.members.pendingInvites` + faint count kept) → plain `overflow-x:auto` wrapper → `<table class="perm-t" style="min-width:880px">`. Mirrors directory table (:72-74: `panel overflow-x:auto` → `perm-t min-width:880px`), incl. `padding-left:14px` first th, left-aligned When th, trailing `<th></th>` gutter. Row cells: `esc(p.email \|\| t('page.members.anyoneWithLink'))`, `esc(p.roleLabel)`, When = `p.expiresAt == null ? '—' : fmtDate(p.expiresAt)` (`class="muted"`, Last-active idiom) — esc() on every cell; countdown math fully retired (0 hits for `Date.now` countdown / `86400000` in members.js; only expiresAt reference is line 127). `fmtDate` added to the `../core/utils.js` import (line 2; exists at utils.js:139). Buttons: exactly 1× `data-a="resendPendingInvite"` + 1× `data-a="revokeInvite"` (grep-o count), ids/classes/data-id esc unchanged, Resend still email-gated. Panel renders only when `pending.length && isAdmin` — keyed empty state unreachable, per plan pitfall 6. |
| SC-2 | ×5 parity + i18n:scan clean; zero server diff; pins net-zero | ✓ VERIFIED | `page.members.col.invite`/`col.expires` present in all 5 locales (en Invite/Expires, fr Invitation/Expire, es Invitación/Caduca, de Einladung/Läuft ab, nl Uitnodiging/Verloopt); `page.members.invitedAs` deleted from all 5; `node scripts/i18n-scan.mjs` → **0 literals, 0 dead, exit 0** (proves 0 dead keys). `git diff 4fa54efc..35611652 -- server/ src/api/` → 0 files changed. Pins: i18n-shell + i18n-core-features re-run this session — 44 pass / 0 fail (data-a/data-r/data-v + verbs-86 asserts passed untouched). test/ grep for `invitedAs` / `min-height:48px` → 0 hits — no test pinned the retired card markup. |
| SC-3 | Full suite 2836 / 0 failures | ✓ VERIFIED (with documented transient) | Ran the full suite myself: **tests 2836, pass 2804, fail 1, skipped 31** — the 1 failure is `backup-scheduler.test.mjs:160` "a sweep fire during an active run records skipped_overlap…" (timing-sensitive D-06 test, unrelated surface to members/locales). Isolated re-run of that single file: **13 pass / 0 fail** — transient confirmed, satisfying the plan's done clause (≤1 transient allowed only if isolated-green is proven). Baseline shape 2836/0 holds. |

## Requirements Coverage

| Requirement | Status | Evidence |
|---|---|---|
| INV-01 (cards → perm-t, When from served expiresAt) | ✓ SATISFIED | SC-1 evidence; served `expiresAt` reused, no payload extension (zero server/api diff) |
| INV-02 (≤3 new keys ×5 same commit; data-a net-zero) | ✓ SATISFIED | 2 new keys ×5 + 1 scan-demanded deletion ×5, all in commit 980d92af with the markup; data-a one-for-one (2 card buttons → 2 gutter buttons), pins asserts green |

## Deviation Review

1. **pt.json vs actual locales** — VERIFIED REASONABLE. `ls src/locales/` → en/fr/es/de/nl only; pt.json does not exist in the repo. ×5 = the 5 actual locales; nothing skipped. Plan frontmatter typo, correctly documented.
2. **Overflow wrapper inside existing panel (not nested `.panel`)** — VERIFIED REASONABLE. Directory table (:72) puts `overflow-x:auto` directly on the panel div; a nested bordered `.panel` would be box-in-box. The implementation's plain `overflow-x:auto` div inside the existing margin-top panel preserves the checklist's intent (scrollable min-width:880 table, panel-h kept) and matches the in-file idiom shape.

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| i18n suites (pins + parity) | `node --test test/i18n-shell.test.mjs test/i18n-core-features.test.mjs` | 44 pass / 0 fail | ✓ PASS |
| i18n scan | `node scripts/i18n-scan.mjs` | 0 literals / 0 dead, exit 0 | ✓ PASS |
| Full suite | `npm test` | tests 2836, fail 1 (transient) → isolated re-run 13/0 | ✓ PASS |
| Server diff gate | `git diff 4fa54efc..35611652 -- server/ src/api/` | 0 files | ✓ PASS |
| Retired-markup pins | `grep -rn "invitedAs\|min-height:48px" test/` | 0 hits | ✓ PASS |

## Notes

- The single suite failure (backup-scheduler D-06 timing test) is on an unrelated surface and passes in isolation — documented transient, not a regression. Worth watching if it recurs in later phases.
- Marked PRESENT_BEHAVIOR_UNVERIFIED: none — the owner's eyeball approval on local dev covers the rendering behavior; markup/wiring/data-flow all verified statically against the directory-table idiom in the same file.

---

_Verified: 2026-11-28_
_Verifier: the agent (gsd-verifier)_
