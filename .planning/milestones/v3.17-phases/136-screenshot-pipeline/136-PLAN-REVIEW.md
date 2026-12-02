# Phase 136 — Plan Review (pre-execution)

**Verdict: BLOCK** — 2 blockers, 3 high, 3 medium, 7 low.
**Phase goal:** *Re-runnable annotated screenshots of the real app illustrate the wiki, generated deterministically from DOM geometry* (ROADMAP §136).
**Plans checked:** 136-01 … 136-06 (6 plans, 18 tasks).
**Method:** goal-backward. Every requirement (WIKI-10/11/12) and every locked decision (D-01…D-16) traced to a task; every `<verify><automated>` command checked for runnability against the filesystem; every manifest selector resolved against `src/`; the throwaway-instance recipe in 136-03 reproduced empirically against `server.js`.

Two claims were tested by running the exact recipe the plan specifies (fresh `mkdtemp` `DATA_DIR`/`DB_PATH`, `ADMIN_EMAIL=hello@projectsstudio.com`, no `SEED_DATA`): the operator's member identity and the seeded notifications. The result contradicts 136-03 and confirms `136-RESEARCH.md` Pitfall 1.

---

## Goal-backward answer: which truth does no task produce?

| Truth the phase must make true | Producing task | Status |
|---|---|---|
| One command boots a cold seeded instance and writes 12 PNGs | 136-03 T1–T3 | **NOT PRODUCED** — the `notifications-inbox` capture cannot succeed (B1) |
| Every legend sentence is true of the element its badge boxes | — (none) | **NOT PRODUCED** — three legends are false and 136-06 forbids correcting them (B2) |
| Every PNG's box sits on the control its legend names | 136-06 T1–T3 | Produced only as an *observation*; the only permitted correction is the manifest (B2) |
| Renderer emits `<figure>`/`<figcaption>`, refuses hostile srcs | 136-01 T1–T3 | Produced |
| 12 pages × 2 languages carry one figure each with matching arity | 136-05 T1–T3 | Produced (arity only) |
| `.gitkeep` fence replaced by a strictly stronger fence, same commit | 136-04 T3 | Produced |
| Overlay from `boundingBox()`, CSP-safe injection, no image library | 136-04 T1–T2 | Produced |

---

## Findings

| Severity | Plan | Task | Issue | Required fix |
|---|---|---|---|---|
| **BLOCKER** | 136-02 / 136-03 | 136-02 T2 (`notifications-inbox`), 136-03 T1–T2 | The operator is **not** the seed profile `m1` on a cold boot, so the notifications page renders its empty state and `waitFor: '.nrow'` times out. 136-03 line 78 asserts the opposite. | Make `memberships.member_id` resolve to `m1` before capture, and fail closed on zero visible notifications. See **B1**. |
| **BLOCKER** | 136-05 / 136-06 | 136-05 T1/T2, 136-06 T2 | Three legend sentences are false about the app, and no task may correct a legend (136-06 line 97: “never edit the legend”). Arity is asserted; truth is not. | Correct the three strings and give 136-06 authority to fix a legend that is false about the UI. See **B2**. |
| **HIGH** | 136-01 | T3 | `npx prettier --check src/core/wiki-md.js` **fails today** (34 lines, `arrowParens` drift) while the same task forbids reformatting. The verify cannot go green as written. | Narrow the check or own the normalisation. See **H1**. |
| **HIGH** | 136-06 | T3 | `npm test 2>&1 \| tail -12` exits with `tail`'s status (0). The final regression gate cannot fail. | Drop the pipe or use `set -o pipefail`. See **H2**. |
| **HIGH** | 136-02 / 136-03 / 136-06 | 136-02 T2 (`deploy-backups-restore`), 136-03 T2, 136-06 T2 | The history panel is empty on a cold instance (no backup run is ever created), yet the legend says “past runs … status, initiator and size” and 136-06 requires “not an empty-state placeholder”. No size column exists. | Add a backup-run fixture (D-10 permits it) or retarget + reword. See **H3**. |
| **MEDIUM** | 136-05 | T3 | The FR anchor list maps `projects-and-views` to `## Créer et organiser des projets`; the EN figure goes under `## The six views`, whose FR twin is `## Les six vues` (line 36). EN and FR figures land under different prose. | Use `## Les six vues`. |
| **MEDIUM** | 136-01 | T3 | `type: auto` with `<files></files>` empty — no `auto` task may omit `<files>`. | Reclassify as a checkpoint/verification task or name the three files it may touch. |
| **MEDIUM** | 136-05 | T3 | “no `<script` beyond the **two** external wiki scripts” — `renderPage` emits **three** (`/wiki/boot.js`, `/wiki/search.js`, `/wiki/nav.js`, `src/core/wiki-site.js:248-250`). Implemented literally, the assertion fails on every page. | Say “three”, or assert against the known external set. |
| LOW | 136-03 | T1 | Cites `server.js:5158` as `SEED_FILE = path.join(HERE,'seed.json')`; `SEED_FILE` is declared at `:177`, `:5158` is `seedDoc()`. Substance is correct. | Fix the citation. |
| LOW | 136-01 | T1 | CSP cited at `server.js:13878`; it is at `:13879`. | Fix the citation. |
| LOW | 136-04 | T1 | D-04 says “**absolutely**-positioned” SVG; the plan uses `position: fixed` with a measured justification (correct choice). | Record the deviation explicitly as a refinement of D-04. |
| LOW | 136-04 | T1–T2 | ROADMAP success criterion 2 names “arrows”; D-05 (later, locked) defines box + badge only. No arrows are planned. | Note in the SUMMARY that D-05 narrows the ROADMAP wording. |
| LOW | 136-03 | T1 | `seed.json` is gitignored (`.gitignore:10`, untracked): a fresh clone cannot run the pipeline until `npm run seed:json`. Fail-closed with a named fix — acceptable, but unstated in ROADMAP terms. | State the prerequisite in the plan's objective. |
| LOW | 136-04 | T1 | The before/after `Buffer.equals` guard can be satisfied by any unrelated repaint (relative timestamps in the header) even if the overlay drew nothing. | Prefer a clip-region delta or compare the same frame twice. |
| LOW | 136-03/04 | — | `estimate.tokens` 95k / 105k with `confidence: low` (<3 calibrated phases). Advisory only, never a gate. | — |

---

## Blockers — exact corrections

### B1 — The operator is not `m1`, so the notifications shot cannot be taken

**Required property:** before the `notifications-inbox` capture, the identity the client uses (`S.data.me`, sourced from `workspacePayload().memberId` = `memberships.member_id`) equals the seed profile that owns the seeded notifications, and the run fails closed if zero notifications are visible to it.

**Evidence (measured, this session).** Booting `server.js` with 136-03's exact env on a fresh `DATA_DIR`:

```
memberId  m_cc68d1e1      role owner
notifs    16  tos = [m1, m3, m4]      visible to me: 0
members   9   m1..m8 (doc-only, no userId) + m_cc68d1e1 (LINKED)
```

`addMembership()` calls `memberIdFor()`, which returns `m_<uid8>` — the email match in `ensureMember()` never runs on the first boot (`ensureAdmin` runs *after* `backfillMemberships`). The client then filters `myNotifs()` by `m_cc68d1e1` and finds nothing; `src/pages/notifications.js:38-45` renders the empty state, which contains no `.nrow`.

Booting the **same** `DATA_DIR` a second time makes `backfillMemberships()` re-link the membership to `m1` (email match):

```
memberId  m1      visible notifications: 13
```

This is exactly `136-RESEARCH.md` Pitfall 1 (“`me.user.workspaces[0].memberId` … does **not** equal the doc profile id `m1`”). 136-03 line 78 asserts the opposite and cites `ensureMember`, which is not on that path. The preflight (`projects >= 5`, `members >= 8`) passes (6 and 9) and therefore cannot catch it.

**Correction (one route):** in 136-03 Task 1, boot the child twice on the same `dataDir` (start → `/api/health` → `SIGTERM` → start → `/api/health`) before login; then in the seeded-state assertion, require `doc.data.notifs.filter(n => n.to === identity.memberId).length >= 1` and fail with `workspace notifications are not addressed to the operator — check seed.json and the boot backfill`. Delete 136-03 line 78's claim and replace it with Pitfall 1's finding. 136-02's entry stays as written (`.nrow`, `markAllRead`, `notifFilter` all exist).

### B2 — Legend truthfulness has no owner, and three legends are already false

**Required property:** every legend sentence is true of the element its badge boxes, and at least one task may correct a false legend before the phase closes.

**Evidence.**
- 136-05 line 72 — “Board, List, Table, Calendar, Timeline and **Gantt**”. The project tab list is `overview, board, list, table, calendar, timeline, files` (`src/pages/project.js:26-32`); there is no Gantt tab, and the page's own table (`docs/wiki/en/projects-and-views.md:33-47`) names **Files** as the sixth view.
- 136-05 line 123 — “The filter — all, unread or **mentions**”. `src/pages/notifications.js:20-25` renders exactly two filters (`all`, `unread`); no `mentions` value exists anywhere in `src/`.
- 136-05 line 135 — “History — past runs with their status, initiator and **size**”. The history table's columns are type / run / trigger / initiator / schedule / status / date (`src/pages/backup.js:332`); there is no size column.
- 136-06 line 97 forbids “edit[ing] the legend to match a wrong picture”, and line 99's only fallback is `FAIL` + stop. 136-05 Task 3 asserts `<li>` **count** only, so all three pass every machine check and ship.

**Correction (one route):** in 136-05 Task 2 —
1. `projects-and-views` item 1 → `**View tabs** — Board, List, Table, Calendar, Timeline and Files, all reading the same tasks.`
2. `notifications-inbox` item 1 → `**The filter** — all or unread.`
3. `deploy-backups-restore` item 3 → `**History** — past runs with their type, trigger, initiator and status.`
and in 136-06 Task 2, amend the prohibition to: “Never edit a legend to match a wrong **picture**. A legend that is false about the **app** is a corpus bug: correct it in the corpus, record it in the `action` column, and re-check the badge against the new sentence.”

---

## High-severity corrections

### H1 — `prettier --check src/core/wiki-md.js` is red before execution

**Required property:** every file named in a `prettier --check` verify is already clean under `.prettierrc.json`, or the task explicitly owns the normalisation.

Measured now: `npx prettier --check src/core/wiki-md.js` → `[warn] src/core/wiki-md.js`; the delta is 34 lines of pre-existing `arrowParens` drift (`(c) =>` vs `c =>`). `src/core/store.js`, `src/core/utils.js`, `src/pages/settings.js` and `src/wiki/wiki.css` are clean, so the config is in effect and this file is the outlier. 136-01 line 114 also says “never reformat an existing file wholesale”, so the task forbids the only route to green.

**Correction (one route):** change 136-01 Task 3's verify to `npx prettier --check src/wiki/wiki.css test/wiki-images.test.mjs` and add one line to the task: “`src/core/wiki-md.js` carries pre-existing `arrowParens` drift (34 lines) and is deliberately not reformatted here.” Alternatively, make the normalisation an explicit, separate, no-semantic-change step of Task 3 and say so.

### H2 — the final regression command cannot fail

**Required property:** the last verify in the phase returns non-zero when the suite fails.

`136-06` Task 3: `grep -c "WIKI-12" … && node --test … && npm test 2>&1 | tail -12`. In a POSIX shell the pipeline's status is `tail`'s, which is 0 regardless of `npm test`. The plan's own `<done>` claims “the full suite is green at baseline” — nothing enforces it.

**Correction:** `npm test` (no pipe), or `bash -o pipefail -c 'npm test 2>&1 | tail -12'`.

### H3 — the backup history frame is empty, and the review gate requires it non-empty

**Required property:** the captured frame contains the state the legend describes.

`seed.json` has no backup runs (top-level keys: `ws, me, members, projects, tasks, comments, activity, notifs, files, events, projOrder, savedViews, recentSearches`), and 136-03's fixtures are an API key and a webhook only. `src/pages/backup.js:331-333` renders `page.backup.historyEmpty` when `merged.length === 0`. 136-06 Task 2 line 93 requires “badge 3 is on the history panel heading area, and the panel is **not** an empty-state placeholder” — so the phase closes on a FAIL row.

**Correction (one route):** add a third fixture to 136-03 Task 2 — `POST /api/backup/runs` with `{ scope: { kind: 'instance' } }` (route at `server.js:10950`, operator holds `BACKUP_MANAGE`), poll `GET /api/backup/runs/current` until it leaves `running`, and assert `GET /api/backup/runs` returns ≥1 row before the capture. If the run proves too slow for a capture pipeline, instead retarget badge 3 to the history **filter row** and reword the legend to “filter past runs by type, trigger and status” — and drop 136-06's “not an empty-state placeholder” clause for this slug.

---

## Verified as sound (no finding)

- **136-01 renderer.** `IMG_RE` placement (after the table branch `:249-274`, before `LIST_RE` `:276`) is correct and reachable; `collectListItems` matches the inlined loop at `:280-299` including the continuation rule (`:293-296`) and level normalisation (`:301-306`); the inline rule before the link rule at `:89` is correct; `inlinePass` escapes at `:74`, so “block rule escapes once, inline rule never re-escapes” is internally consistent; `escapeHtml` at `:28`. Tokens used (`--s-2`, `--s-5`, `--fs-sm`, `--text-2`) all exist. Corpus currently has **zero** image lines, so “31 pages unchanged” holds.
- **136-02 manifest.** All 23 selectors resolve: `[data-tab="board"]` (templated, `src/pages/project.js:83`), `[data-a="editProject"]`, `.drawer`, `[data-a="toggleDone"]`, `[data-a="postComment"]`, `[data-sec="workspace|appearance|language|templates|apikeys|tfa"]` (templated from `SET_NAV`), `.topsearch`, `#pal-in`, `#pal-list`, `.palette`, `[data-a="tplNew"|"tplEdit"]`, `#tpl-title`, `.perm-t tbody tr`, `[data-r="team"]`, `[data-a="newTeam"]`, `.pcard .foot`, `[data-a="set"][data-k="notifFilter"|"membersTab"|"memRole"]`, `[data-a="markAllRead"]`, `.nrow`, `[data-v="webhooks"]` (templated, manager-gated), `[data-in="whUrl"]`, `[data-a="whSave"]`, `[data-in="backupScopeKind"]`, `[data-a="backupRunNow"]`, `#backupHistorySblock`, `[data-a="apiKeyAskCreate"]`, `[data-a="tfaStart"]`. Teams render from `TEAMS_SEED` (4 cards), so `[data-r="team"]` exists without a fixture.
- **136-02/136-05 arity.** 11 slugs × 3 targets + `deploy-key-custody-totp` × 2; 136-05 writes exactly 2 items for TOTP; the Task 3 assertion is a real value comparison and can fail.
- **136-03 fixtures.** `POST /api/keys {label, scope:'write', days:90, workspaceId}` is valid (`API_KEY_DAYS=[30,90,365]`, `API_KEY_SCOPES=['read','write']`); `POST …/projects/p1/webhooks {url, format:'teams-adaptive', events:['task.created','task.completed']}` is valid (`WEBHOOK_FORMATS`, `WEBHOOK_EVENTS`); `sameOrigin()` returns true with no `Origin` header; `DB_PATH` overrides `DATA_DIR` (`server.js:184`); `?tab=`/key-vs-id pitfalls match the code.
- **136-03 seed claim.** `seedDoc()` at `server.js:5158` reads `SEED_FILE` (declared `:177`) and falls back to `emptyDoc(meta)` (`:5174`). `seed.json` is gitignored and absent from `git ls-files`. The claim is true.
- **136-04.** Task 3 replaces the fence at `test/wiki-phase-gate.test.mjs:410-413` **in the same commit**, keeps `.gitkeep` (required by `test/wiki-structure.test.mjs:51-55`), and the replacement is strictly stronger (signature, IHDR 2880×1800, exact set equality both ways, `.gitkeep`, 8 MB ceiling). `position: fixed` is correct for `boundingBox()` coordinates; `page.evaluate` bypasses `script-src 'self'` (CSP at `server.js:13879`) while `addScriptTag` does not; the flat-only route at `server.js:14151-14168` matches the renderer's whitelist.
- **136-06 honesty surface.** Task 2 forbids editing a PNG or moving a coordinate and permits only a manifest edit + `--only=<slug>` re-shot; Task 3 requires a per-slug privacy sweep and a known-non-determinism statement. The prohibition on legend edits is the defect in B2, not the intent.
- **Fences.** No plan's `files_modified` includes `src/shell/layout.js` or `README.md`. Zero installs; `package.json` `dependencies` untouched (`test/wiki-phase-gate.test.mjs:419-423`).
- **DAG.** 01/02 (wave 1) → 03 (wave 2, depends 02) → 04 (wave 3, depends 03) → 05 (wave 4, depends 01+04) → 06 (wave 5, depends 05). Acyclic, no forward references, waves consistent. No undeclared same-wave coupling: the wave-1 pair shares no file and no mutable resource.
- **All `<verify><automated>` targets exist or are created by the owning plan**: `test/wiki-images.test.mjs` (01), `test/wiki-screenshots.test.mjs` (02), `test/wiki-screenshot-overlay.test.mjs` (04), `test/wiki-figures.test.mjs` (05); `test/wiki-{site,phase-gate,structure,i18n}.test.mjs` all present and green today (65/65). `npm run seed:json` exists (`node scripts/export-seed.mjs > seed.json`).
- **Prettier config** is `printWidth: 160`, `arrowParens: "avoid"`; `.prettierignore` does not exclude `src/`, `test/` or `scripts/`.
- **Research resolution.** `136-RESEARCH.md` has no `## Open Questions` section (PASS). Its Architectural Responsibility Map matches the plans' tier assignments (renderer = SSR; geometry/PNG = capture tool; serving = existing backend route; legend = content).
- **Context compliance.** D-01/D-02/D-15 (12 captures), D-03 (one image/page), D-05 (legend in markdown), D-06 (manifest), D-07 (`lang:'en'`), D-08 (standalone, out of `npm test`), D-09 (1440×900 @2), D-11 (figure + link, no lightbox), D-13 (PNG, 8 MB ceiling), D-14 (fonts aborted), D-16 (one flat asset per slug) are all implemented. Deferred ideas (FR-UI captures, dark mode, step sequences, lightbox, freshness e2e) are absent. No scope reduction detected.

---

## Coverage summary

| Requirement | Plans | Status |
|---|---|---|
| WIKI-10 — re-runnable script, throwaway seeded instance, screenshots | 136-02, 136-03 | Covered, but the 12-shot run fails on `notifications-inbox` (B1) |
| WIKI-11 — annotations from `boundingBox()`, numbered legends | 136-01, 136-02, 136-04, 136-05 | Covered; legend truth not asserted (B2) |
| WIKI-12 — visual verification, iterated until correct | 136-04 (machine half), 136-06 (vision half) | Covered in form; the only correction route is the manifest (B2) |

## Plan summary

| Plan | Tasks | Files | Wave | Status |
|---|---|---|---|---|
| 136-01 | 3 | 3 | 1 | 1 HIGH, 1 MEDIUM, 1 LOW |
| 136-02 | 3 | 3 | 1 | 1 BLOCKER (shared) |
| 136-03 | 3 | 1 | 2 | 1 BLOCKER (shared), 1 HIGH (shared), 1 LOW |
| 136-04 | 3 | 5 | 3 | 2 LOW |
| 136-05 | 3 | 25 | 4 | 1 BLOCKER (shared), 2 MEDIUM |
| 136-06 | 3 | 2 | 5 | 1 HIGH, 1 BLOCKER (shared) |
