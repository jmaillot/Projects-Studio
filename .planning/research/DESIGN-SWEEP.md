# v3.11 Design-Language Sweep — Research

**Researched:** 2026-11-29 (post-v3.10 tree, baseline 2836/0)
**Scope:** Surface census of all `src/pages/*.js`, drift assessment vs the v3.7–v3.9 perm-t design language, payload check, pin inventory, phased recommendation.
**Confidence:** HIGH — every page file read in full this session (20 files, 4330 lines total); line anchors verified. Zero ecosystem research needed (zero-dependency house SPA).

## Stack / Architecture Status

| Aspect | Status |
|---|---|
| Stack | Unchanged: zero-dep Node server + hand-rolled ES-module SPA. **Zero server/API changes required for the whole milestone** (Q3 — payload check passed for every candidate). |
| Design language | Canonical idiom = BACKUP-SETTINGS-REFRESH.md §Q3 11-point checklist: `perm-t` table in `panel overflow-x:auto`, first th `padding-left:14px`, trailing empty gutter th, explicit min-width decision, faint When column, keyed empty states, esc() everywhere, badge vocabulary, staged inline-confirm, ×5 keys same commit, same-commit pin annotations, teardown. |
| Idiom references | mappings.js (3 perm-t tables), governance.js (v3.8 conversion), backup.js + settings.js (v3.9). |
| Pins today | verbs **86** (test/i18n-core-features.test.mjs:171) · data-a **635** (test/i18n-shell.test.mjs:349) · data-v **94** (:350) · data-r **64** (:351). All annotated D-12 style. |

---

## Q1 — Surface census (line-verified, all of src/pages/*.js)

### Already on the design language (v3.7–v3.9, do not touch)

| File | Surface | Anchor | Status |
|---|---|---|---|
| mappings.js | Mappings / Dead mappings / Usage log | 3 perm-t tables | ✅ reference idiom |
| governance.js | roster, candidates, activity trail, backup/restore tabs | perm-t ×4+ | ✅ v3.8 converted |
| backup.js | task table, unified run history | perm-t 880 ×2 | ✅ v3.9 superset headers |
| settings.js | 6 data lists | perm-t ×6 | ✅ v3.9 (R-14); preference rows srow per R-17 |

### Pages with perm-t tables already — but with detailing drift

| File | Surface | Anchor | Drift |
|---|---|---|---|
| projects.js | Projects **table view** | :56–64 | `perm-t min-width:860` (:56) ≠ 880 standard. 12 headers incl. two trailing gutter ths (:56 end `…lastActivity</th><th></th><th></th>`) — gutter present ✅. esc() ✅ (:61). Otherwise compliant. **Drift = one number.** |
| members.js | Members directory | :72–121 | `perm-t min-width:880` (:74), first-th padding :74, gutter th :74 (trailing `<th></th>`), When-like Last-active column :108 with `—` fallback, status badges :109, staged inline-confirm revoke trio :110–115, keyed empty state :120. **Fully compliant — cite as the second in-page reference.** |
| members.js | Roles permission matrix | :146–157 | `perm-t min-width:560` (:146), first-th padding, no gutter th. Static reference table (not a data list — no payload rows, no actions). Narrow-table precedent says the decision must be explicit; recommend document-as-exempt (R-17 class) rather than convert. |
| overview.js | Portfolio table | :34–43 | `perm-t min-width:600` (:34), first-th padding ✅, **no trailing gutter th** — last header is a real column (Due, :34 end). Rows end on a data td (:40). 7 named columns. esc() ✅. |
| home.js | Project-progress table | :69–77 | `perm-t min-width:560` (:69), first-th padding ✅, **no gutter th** — last header (Team) is right-aligned `padding-right:14px` (:69 end), rows end on the avStack td (:74). 5 named columns. esc() ✅. |

### Pages with data-bearing surfaces in NON-table shapes

| File | Surface | Anchor | Shape | Verdict |
|---|---|---|---|---|
| members.js | Pending invites | :122–131 | `div.mini` cards :127 — email / invited-as role / expiry math (`expiresAt − Date.now()`, :127) / Resend + Revoke buttons | ⚠️ **the one true conversion candidate** — a data list (grows with invites) in cards, no headers, the When data (expiry) buried in arg-2 prose. Direct analogue of the v3.9 sessions/apikeys drift. |
| projects.js | Projects **list view** | :48–54 | `div.mini` rows :52 | ✅ exempt — sanctioned alternate view of a page that already has the table view (grid/list/table seg :83–92). Converting would delete a deliberate view. |
| members.js | Teams grid | :159–170 | `div.pcard` cards | ✅ exempt — card-grid idiom (R-17), same as Settings My-access precedent. |
| members.js | Team detail / Member detail side panels | :180–193, :220–228 | `div.mini` rows + feed | ✅ exempt — compact side-panels on a profile page, not directories. |
| dashboard.js | 4 panels (overdue/load/upcoming/activity) | :102–148 | `div.mini` rows + feed, server-aggregate only (T-60-05: renders ONLY from GET /dashboard) | ✅ exempt — D-60/D-02 deliberate panel design; converting to tables would fight the D-05 poll-swap architecture. |
| overview.js | By-status / workload / milestones | :46–67 | stat rows / stacked bars | ✅ exempt — chart rows, not data lists. |
| home.js | My-tasks list / deadlines / activity | :51–66, :84–101, :105–108 | `miniRow` / grouped rows / feed | ✅ exempt — task-row idiom (miniRow) and feed. |
| inbox.js | List + preview | :46–50, :118–151 | mail-style rows, burst rows, preview pane | ✅ exempt — correspondence idiom, not tabular. |
| notifications.js | Day-bucketed feed | :30–44 | `nrow` feed | ✅ exempt — feed idiom. |
| activity.js | Day-bucketed feed | :31–36 | `feed lined` via actHtml | ✅ exempt — feed idiom. |
| search.js | Results (tasks/projects/members/files/comments) | :35–118 | `div.mini` result rows | ✅ exempt — results/picker idiom. |
| favorites.js | Fav projects + tasks | :17–20 | `pgrid` cards + `miniRow` | ✅ exempt — reuses projects.js projectCard + task-row idiom. |
| my-tasks.js / tasks.js | Task views | :58–59 / :26–28 | view-engine listHtml/boardHtml/tableHtml | ✅ exempt — the view-engine's own table view (`views/table.js`) is a separate idiom family, out of the perm-t sweep's scope (task grids, not admin data lists). |
| project.js | Project tabs | :60–63 | view-engine + projOverview/projActivity | ✅ exempt — same view-engine family. |
| auth.js | login/join/signup/onboarding/2fa/forgot/reset | :77–277 | forms + shells, zero tables | ✅ exempt — no data lists exist. |
| errors.js | 404 / notFound / denied / failed | :7–25 | fullstates | ✅ exempt. |
| design-system.js | token/component showcase | :17–197 | showcase | ✅ exempt — it IS the design reference. |

## Q2 — Drift assessment: the real list

Only **four** concrete drifts exist; everything else is already converted or legitimately exempt:

1. **projects.js table view min-width 860 → 880** (:56) — the v3.9 min-width-drift lesson applied one more time. Mechanical.
2. **members.js pending invites → perm-t** (:122–131) — the only remaining true "data list in cards" drift in the SPA. Convert to: Invite (email/anyone-with-link) / Role / Expires (When, `fmtDate(expiresAt)` or `—`) / gutter (Resend + Revoke). Keys exist already for role labels; expiry math :127 already client-side over a served field.
3. **overview.js portfolio table gutter** (:34–43) — no trailing gutter th. Owner ruling needed: either add gutter (+ empty td per row) or ratify "narrow dashboard tables may end on a data column" as an idiom variant (the home.js table has the same shape, so the ruling covers both).
4. **home.js project-progress table gutter** (:69–77) — same shape question as #3 (right-aligned last column instead of gutter).

## Q3 — Payload check: ZERO server changes

- projects table: all columns already rendered from the client doc (:61). min-width edit touches no payload.
- pending invites: the payload already carries `email`/`roleLabel`/`expiresAt` — the expiry countdown math at members.js:127 proves the field is served today. `fmtDate(expiresAt)` needs no new field.
- overview/home: client-doc reads (:40, :74). Gutter/min-width edits touch no payload.
- **No route, no err key, no migration anywhere.** The zero-server-delta gate holds milestone-wide.

## Q4 — Pin / impact inventory (ranked by risk)

| Surface | Pin churn | i18n churn | Risk |
|---|---|---|---|
| projects.js min-width | **zero** (data-a/data-v unchanged — all buttons already counted) | **zero** | trivial |
| overview/home gutter | **zero** (gutter th is empty — no data-a, no key) | **zero** keys if the gutter variant is chosen; zero if ratified-as-variant | low — but it's a *taste ruling*, put in front of the owner at discuss |
| members pending invites → perm-t | data-a **net-zero expected** if `resendPendingInvite` + `revokeInvite` survive one-for-one (:127 → two gutter buttons); annotate if it shifts (D-12). No literal-markup regex pins found on these cards (grep of test/ — only i18n-search.test.mjs references members.js keys, not markup). | 1–3 new keys ×5 (`page.members.col.invite`-style + maybe `colExpires`; role labels reusable). **Within the ≤4/task W4 budget.** | low-moderate — the only surface that changes markup shape |

Namespaces that can churn: `page.members.*` only (en.json `page.members.col.*` already exists for member/role). `page.projects.*` / `page.overview.*` / `page.home.*` untouched.

Test files touched: i18n-shell (pins, likely unchanged), i18n-core-features (verbs, unchanged), i18n-pages parity gate (new keys ×5 same commit), build-locales. No client test pins pending-invite card markup (verified by grep).

## Q5 — Recommendation: phased plan shape

**Two phases, ordered by risk ascending — this is a small milestone:**

1. **Phase A — Table detailing sweep** (projects 860→880; overview/home gutter ruling executed). Zero new keys expected, zero pin movement, zero payload. The only real decision is the gutter-owner-ruling (add gutter vs ratify right-aligned-last-column variant) — resolve at discuss-phase, do not improvise mid-execution.
2. **Phase B — Members pending-invites perm-t** (:122–131). 1–3 new keys ×5 same commit, net-zero pins with same-commit annotation if shifted. Reuse members.js:72–121 (the directory table in the same file) as the in-file idiom reference.

**Explicitly exempt (record in the roadmap so the sweep has a hard edge):** dashboard.js (D-60 panels), inbox/notifications/activity (feed idioms), search/favorites (results/cards), my-tasks/tasks/project (view-engine family — a separate idiom, deliberately out of scope), auth/errors/design-system (no data lists), teams grid + member/team detail panels (R-17 card-grid precedent), members.js roles matrix (static reference table), projects.js list view (deliberate alternate view).

**Key budget vs W4 lesson:** Phase A = 0 new keys; Phase B ≤3 (well under the ≤4/task budget that 109 breached at 5). No cross-page key borrowing (109's W4 lesson — new keys go in `page.members.*`, never borrow `settings.*` or `page.backup.*` header words).

**Anti-goal:** converting feed/card/task-view surfaces. Over-conversion is the #1 taste risk (v3.9 pitfall 3 restated) — R-17's "design language = data lists only" is the standing ruling.

## Pitfalls

1. **Over-conversion** — dashboard/inbox/search/task-views look data-heavy but are deliberate non-table idioms with their own pinned decisions (D-60, 61-02 burst coalescing, T-60-05 server-truth rendering). Touching them breaks architecture contracts, not just markup.
2. **The overview/home gutter question is a ruling, not a fix** — adding a gutter to a table that ends on a real right-aligned column changes the visual rhythm of both dashboard pages; ratify-or-apply at discuss-phase.
3. **Pending-invites expiry** — the card today shows a *countdown* ("invited as X, n days"); a perm-t When column shows a *date*. Both derive from the same served `expiresAt`; decide the display (countdown cell vs date vs `—` past-expiry) before converting, keep the i18n interpolation honest.
4. **Pins annotate same-commit** — if the pending-invites conversion moves any data-a count (it shouldn't: 2 buttons → 2 gutter buttons), bump-with-annotation at i18n-shell.test.mjs:349–351 / i18n-core-features.test.mjs:171 in the same commit (D-12).
5. **esc() at every new cell** — incl. the email and the When cell (T-79-10). Current cards already esc correctly; keep it through the conversion.
6. **Empty state** — the invites panel currently renders only when `pending.length && isAdmin` (:123); a perm-t needs the keyed empty discipline applied to the same conditional, not a new always-on table.
7. **Chunk gate** — members.js is in the entry/lazy-split per D-02; markup edits won't move the 500 kB gate but the gate run stays mandatory per phase.

## Assumptions Log

| # | Claim | Risk if wrong |
|---|---|---|
| A1 | The four drifts in Q2 are the complete set (all 20 page files read in full) | A missed surface surfaces in UAT; cheap to fold in |
| A2 | Gutter ruling may resolve as "variant ratified" (zero edits) or "add gutter" (mechanical) | Owner taste; either is a one-line plan |
| A3 | Pending-invites conversion keeps data-a net-zero | Any shift → routine annotated bump (D-12) |
| A4 | `expiresAt` on pending invites is served (proven by the countdown math at :127) | If wrong → drop the When column, never add server code |
| A5 | View-engine table views (views/table.js) stay out of scope | If the owner wants them swept, that's a separate milestone — different idiom family, heavy pins |

## Sources

- src/pages/*.js — all 20 files read in full this session (anchors inline above)
- .planning/research/BACKUP-SETTINGS-REFRESH.md §Q3 — the 11-point checklist (canonical idiom)
- .planning/PROJECT.md — v3.7–v3.10 shipped records, R-17 data-lists-only ruling, W4 key-budget lesson
- test/i18n-shell.test.mjs:349–351, test/i18n-core-features.test.mjs:171 — pins (635/94/64/86)
- grep of test/ for members/projects/overview/dashboard markup pins — no literal-markup pins on the candidates
