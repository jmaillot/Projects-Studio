# Notification audit — v2 (Phase 61)

> Rebuilt from the real post-Phase-60 code (server.js + src/ + mailer.js, 2026-11-13).
> Replaces the Phase 39 doc (removed by `b16010f`, retrievable at `85785a2`) — **input, not gospel**:
> every line is re-derived and every quote re-verified against today's code. A quote
> that no longer matches signals code drift, not document drift.

## Major changes since the Phase 39 audit

1. **Push is alive** (Phase 59): `sendPushFor` (server.js:1798) + `PUSH_NOTIF_KIND`
   (server.js:1780-1785) consume `push_mention` / `push_assign` / `push_comment` / `push_due`.   The push rows are no longer inert — the Phase 39 "trim push" recommendations are
   **obsolete**: these keys now have a reader and a deliberate `true` default.
2. **`push_due` is restored and alive** (Phase 59 D-09): `due_reminder`/`past_due` notifs
   now push (server.js:1784-1785), toggle present in Settings › Push (settings.js:610).
   The Phase 37 removal precedent is reversed.
3. **Dead toggles no longer render** (owner cleanup `projectsstudio#18`):
   `mention_ws`, `assign_status`, `assign_over` have disappeared from the settings UI;
   `assign_self` no longer has a toggle either. **D-04 applied (Phase 61, 2026-11-13)**:
   the 4 keys are **removed from both whitelists** (server.js:1585-1599 ;
   src/core/notifPrefs.js:41-45) and `assign_self` no longer carries a default — a PUT
   carrying a removed key receives `400 unknownPrefKey`; legacy rows are absorbed
   at read time (whitelist filter `getStoredNotifPrefs` / `sanitize`), without migration.
4. **RFC 8058 implemented**: `List-Unsubscribe` + `List-Unsubscribe-Post: One-Click` on
   digests (mailer.js:754), signed tokens + an unsubscribe endpoint that re-merges
   `email_digest=false` (server.js:7421-7468). Both Phase 39 rows are **resolved** — out
   of ruling scope.
5. **Push fan-out mirrors email** (Phase 59 D-11): self-skip → pref → `memberCanReadProject`
   at send time; never any digest suppression on the push side (D-10).

## Validation convention (owner gate — D-05)

Each recommendation row carries a **Status** cell:

- **`proposed`** — recommendation issued, no decision made. **Nothing is codeable in this state.**
- **`validated`** — the owner ruled in favor; a `validated-by: <owner>, <date>` line is
  added, and the decision is copied into `.planning/STATE.md` → Recent Decisions.
- **`rejected`** — the owner refuses; the recommendation must never be coded.

At the delivery of this doc (Phase 61, before plan-phase), **all rows are `proposed`** —
rulings are collected in session (D-02) and cells updated before `/gsd-plan-phase 61`.

---

## Mentions

@member and @team mentions are emitted client-side by `emitMentions`
(src/actions/actions.js:155-186): `mention_all` gates the member fan-out (actions.js:159),
`mention_team` gates the team fan-out (actions.js:160). Emails go through `NOTIF_EMAIL_KIND`
→ `email_mention` (server.js:1870-1876, gate :1919-1921), pushes through `PUSH_NOTIF_KIND` →
`push_mention` (server.js:1780-1785).

| Channel | Pref key | Current default | Live ? (consumed by) | Trim recommendation | Status | Source |
|---------|----------|-----------------|----------------------|---------------------|--------|--------|
| Email | `email_mention` | `true` (server.js:1625) | yes — mention emails | **keep** (primary channel) | proposed | server.js:1870-1876, :1917 |
| Push | `push_mention` | `true` (server.js:1631) | **yes since Phase 59** — mention push | **keep** (deliberate true default, Phase 59) | proposed | server.js:1780-1785 ; src/core/push.js:29 |
| Inbox | `mention_all` | `true` (server.js:1635) | yes — gates member fan-out | **keep** | proposed | src/actions/actions.js:159 |
| Inbox | `mention_team` | undefined-falsy = ON (server.js:1572-1584) | yes — gates @team fan-out | **keep** (gate reads `!== false`) | proposed | src/actions/actions.js:160 |
| Inbox | `mention_ws` | ~~undefined-falsy~~ — **removed 2026-11-13** | ~~no~~ — key deleted (D-04 applied ; PUT → 400 unknownPrefKey) | **ruling D-04**: full removal — **applied** · validated-by: owner, 2026-11-13 | **validated** — full removal (option A) · validated-by: owner, 2026-11-13 | ex server.js:1594 / notifPrefs.js:45 (removed) ; grep 2026-11-13 |

## Assignments

Assignment notifs are sent at creation of an already-assigned task (actions.js:114) and on
assignee change (actions.js:249). Emails via `email_assign`, pushes via `push_assign`.

| Channel | Pref key | Current default | Live ? | Trim recommendation | Status | Source |
|---------|----------|-----------------|--------|---------------------|--------|--------|
| Email | `email_assign` | `true` (server.js:1626) | yes | **keep** | proposed | server.js:1870-1876, :1917 |
| Push | `push_assign` | `true` (server.js:1632) | **yes since Phase 59** | **keep** | proposed | server.js:1780-1785 |
| Inbox | `assign_self` | ~~`true`~~ — **default removed 2026-11-13** | ~~no~~ — key deleted (D-04 applied) | **ruling D-04**: full removal — **applied** (both whitelists + default) · validated-by: owner, 2026-11-13 | **validated** — full removal (option A) · validated-by: owner, 2026-11-13 | ex server.js:1583-1601, :1635 / notifPrefs.js:35, :47 (removed) ; grep 2026-11-13 |
| Inbox | `assign_status` | ~~undefined-falsy~~ — **removed 2026-11-13** | ~~no~~ — key deleted (D-04 applied) ; the `update` type (section below) remains the real channel for status changes | **ruling D-04**: full removal — **applied** · validated-by: owner, 2026-11-13 | **validated** — full removal (option A) · validated-by: owner, 2026-11-13 | ex server.js:1596 / notifPrefs.js:46 (removed) |
| Inbox | `assign_over` | ~~undefined-falsy~~ — **removed 2026-11-13** | ~~no~~ — key deleted (D-04 applied) ; overdue = `past_due`, which reads `prefs.past_due` (server.js:2075) | **ruling D-04**: full removal — **applied** · validated-by: owner, 2026-11-13 | **validated** — full removal (option A) · validated-by: owner, 2026-11-13 | ex server.js:1597 / notifPrefs.js:47 (removed) |

## Comments

A comment first notifies @mentioned people (actions.js:1263), then the remaining watchers
(actions.js:1265) — type `comment`, 70-char snippet.

| Channel | Pref key | Current default | Live ? | Trim recommendation | Status | Source |
|---------|----------|-----------------|--------|---------------------|--------|--------|
| Email | `email_comment` | **`false`** (server.js:1627) — the ONLY false default | yes | **keep** (deliberate opt-in for a noisy channel) | proposed | server.js:1872, :1917 |
| Push | `push_comment` | `true` (server.js:1633) | **yes since Phase 59** | **keep** | proposed | server.js:1782 ; src/core/push.js:29 |
| Inbox | — (no key) | — | yes — `comment` rows with no pref gate | n/a (no key) ; **burst candidate NOTIF-03** (see Burst section) | proposed | src/actions/actions.js:1263-1265 |

## Updates (update) — gating recommendation (D-06)

The `update` type notifies watchers (assignee(s), creator, commenters — actions.js:184-192)
on **every** status change (actions.js:213-220). **In-app only**, **no pref key**
gates it, absent from `NOTIF_EMAIL_KIND` (server.js:1870-1876 → `if (!prefKey) continue`) and
from `PUSH_NOTIF_KIND` — never emailed nor pushed.

| Channel | Pref key | Current default | Live ? | Trim recommendation | Status | Source |
|---------|----------|-----------------|--------|---------------------|--------|--------|
| Inbox | — (no pref key) | — | yes — emitted on every status change to watchers, ungated | **ruling D-06**: (a) leave as is, (b) **gate behind a new pref** (e.g. `notify_updates`, default true — additive, Phase 34 recipe), (c) remove the type. NB: it is also the **biggest burst candidate** alongside comments | **validated** — (a) leave as is ; burst handled by NOTIF-03 · validated-by: owner, 2026-11-13 | src/actions/actions.js:213-220 ; server.js:1870-1876, :1911-1912 |

## Due-date reminders (due_reminder / past_due)

Cadence of two offsets (Phase 37): `morning_of` on the due day (server.js:2073) and `past_due`
beyond it (server.js:2075), exactly-once via the `reminders_sent` claim (server.js:2099). Each offset
now produces **one inbox row + one email (`email_reminder`) + one push (`push_due`)** — up to
6 emissions per overdue task (2 inbox + 2 emails + 2 pushes).

| Channel | Pref key | Current default | Live ? | Trim recommendation | Status | Source |
|---------|----------|-----------------|--------|---------------------|--------|--------|
| Inbox | `due_reminder` | `true` (server.js:1629) | yes — morning_of offset (gate `!== false`, server.js:2073) | **keep** | proposed | server.js:2073 |
| Inbox | `past_due` | `true` (server.js:1630) | yes — past_due offset (server.js:2075) | **keep** | proposed | server.js:2075 |
| Email | `email_reminder` | `true` (server.js:1628) | yes — both offsets map to `email_reminder` ; **removed if digest opt-in** (stored `email_digest === true`, server.js:1929) | **keep** | proposed | server.js:1874-1875, :1917, :1929 |
| Push | `push_due` | `true` (server.js:1634) | **yes since Phase 59** — both offsets (server.js:1784-1785) | **keep** (restored Phase 59 D-09, toggle Settings › Push settings.js:610). NB: the push reminder has **no** digest-suppression branch (D-10: push never suppressed) | proposed | server.js:1780-1785, :1784-1785 ; src/core/notifPrefs.js:12-14 |

## Digest

The digest writes no notif rows: direct email post-commit, opt-in **strictly on the stored
value** `email_digest === true` (server.js:2169), never the merged defaults. The digest
wins over `email_reminder` regardless of its value (server.js:1929). One-click unsubscribe
implemented (mailer.js:754 ; endpoint server.js:7421-7468) — **resolved, out of ruling**.

| Channel | Pref key | Current default | Live ? | Trim recommendation | Status | Source |
|---------|----------|-----------------|--------|---------------------|--------|--------|
| Email (direct) | `email_digest` | undefined-falsy = OFF (real opt-in, Phase 38 D-14) | yes — gates digest + suppresses reminder emails | **keep** | proposed | server.js:1929, :2169 ; mailer.js:754 |

---

## Burst candidates (D-05 — feeds NOTIF-03, coalescing inbox render-only)

The locked grouping trigger in context: **same task + same type among unread**
(D-11 context), inbox only, zero server change. Burst-prone classes:

| Class | Mechanism | Burst profile | Coalescing recommendation | Status | Source |
|-------|-----------|---------------|---------------------------|--------|--------|
| Comment storm | each comment → 1 `comment` row + 1 `mention` row per mentioned person (actions.js:1263-1265) | N comments on an active task = 2N rows for a watcher who is mentioned | **coalesce** (summary "N new comments — KEY Title") | **validated** — coalesce · validated-by: owner, 2026-11-13 | src/actions/actions.js:1263-1265 |
| `update` burst | 1 row per status change, ungated (actions.js:213-220) | moving a task between columns = 1 row per move, watchers included | **coalesce** (same trigger as comments) | **validated** — coalesce · validated-by: owner, 2026-11-13 | src/actions/actions.js:213-220 |
| Reminder stack | 2 offsets × 3 channels per overdue task (server.js:2073-2075, 1874-1875, 1784-1785) | max 2 inbox rows per task — moderate burst, bounded by the exactly-once claim | recommendation: **do not coalesce** | **validated** — **coalesce anyway** (owner ruling, overriding the recommendation) · validated-by: owner, 2026-11-13 | server.js:2073-2075, :2099 |
| Mention burst | `emitMentions` per description/comment (actions.js:155-186, :961, :978, :1263) | importing/pasting a doc with N mentions = N rows | **coalesce** (same trigger) — whole-doc mention rare but real | **validated** — coalesce · validated-by: owner, 2026-11-13 | src/actions/actions.js:961, :978 |

---

*Phase 61 — Notification Trim. Audit rebuilt 2026-11-13 ; rulings D-05 to collect in session before plan-phase (D-02).*
