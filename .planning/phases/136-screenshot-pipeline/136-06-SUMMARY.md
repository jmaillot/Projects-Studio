---
phase: 136-screenshot-pipeline
plan: 06
subsystem: docs
tags: [wiki, screenshots, vision-review, manifest, annotations, privacy, wiki-12]

# Dependency graph
requires:
  - phase: 136-screenshot-pipeline
    provides: 136-04's twelve annotated 2880×1800 PNGs and 136-05's twelve EN/FR figures with numbered legends — the two sides this pass compares
provides:
  - 136-VISUAL-REVIEW.md — a per-image, per-badge expected-vs-observed record for all twelve captures, with a page↔image table, a privacy sweep and the non-determinism statement
  - Two manifest corrections with their re-shot PNGs (templates box 3, deploy-webhooks box 2)
  - Two corpus legend corrections in both languages (search-command-palette item 2, deploy-backups-restore item 2)
affects: [137]

actuals:
  # chars/4 over the realized text diff (35,881 chars); the two re-shot PNGs
  # are binary and accounted for by size.
  tokens: 8970
  tasks: 3
  commits: 4
  plan_head_before: 308077ca59aee0fc66c33083c1d473be32ec5ecc
  # last TASK commit; the plan-metadata commit (docs: complete the vision pass
  # plan) sits on top of it and cannot name its own hash (136-04 convention).
  plan_head_after: 7ce52507c44e807dcf88bccd418606b3ece3107d

tech-stack:
  added: []
  patterns:
    - "A vision pass is a deliverable, not an assertion: every badge is named by the element inside its box, and the legend line it should illustrate is quoted beside it"
    - "Two kinds of wrong, two fixes: a box on the wrong control is a manifest change plus a re-shot; a sentence naming a control the product does not have is a corpus change in both languages"
    - "A selector can be widened with :has() to box a whole row the legend describes, without inventing a test-id or a coordinate"

key-files:
  created:
    - .planning/phases/136-screenshot-pipeline/136-VISUAL-REVIEW.md
  modified:
    - scripts/wiki-screenshots.manifest.mjs
    - docs/wiki/assets/templates.png
    - docs/wiki/assets/deploy-webhooks.png
    - docs/wiki/en/search-command-palette.md
    - docs/wiki/fr/search-command-palette.md
    - docs/wiki/en/deploy-backups-restore.md
    - docs/wiki/fr/deploy-backups-restore.md

key-decisions:
  - "A legend that is false about the app is fixed in the corpus, not worked around in the manifest: palette.js renders the mode badge only when mode !== 'cmd', so 'the badge shows command mode' described nothing any capture could show"
  - "A legend that is true of the app but not of the picture is fixed in the manifest: the Webhooks URL field was boxed while empty, so the capture gained a fill step rather than the legend losing its claim"
  - "A row-shaped legend gets a row-shaped box: templates box 3 moved from the pencil to `.srow:has([data-a=\"tplEdit\"])`, because the sentence names the star and the bin as well"
  - "The settings shot is left on Appearance (the page's default section) because the three badges are left-nav entries under GENERAL — which is exactly what the caption says; no re-shot was warranted"
  - "A cold instance's empty backup history is the CORRECT picture: what the legend promises is that the panel rendered, and it did, with its filter row and its 'No runs yet' state legible"

requirements-completed: [WIKI-12]

coverage:
  - id: D1
    description: "All twelve committed PNGs opened and compared badge by badge with their legend sentences, recorded as expected vs observed"
    requirement: WIKI-12
    verification: []
    human_judgment: true
    rationale: "The whole deliverable is the judgement itself: whether the pixels inside a box are the control a sentence names is not assertable by any test, which is why D-12 exists. The record is the evidence."
  - id: D2
    description: "Every wrong box corrected in the manifest and the page re-shot, so the committed PNG and the committed legend agree"
    requirement: WIKI-12
    verification:
      - kind: unit
        ref: "node --test test/wiki-screenshots.test.mjs — the widened :has() selector and the new fill step pass the emitted-attribute whitelist and the step contract"
        status: pass
      - kind: other
        ref: "node scripts/wiki-screenshots.mjs --only=templates / --only=deploy-webhooks — re-shot and re-opened; boxes now enclose the row and a filled URL field"
        status: pass
    human_judgment: false
  - id: D3
    description: "No secret, password, token or private datum visible in any of the twelve frames"
    requirement: WIKI-12
    verification: []
    human_judgment: true
    rationale: "A pixel-level disclosure check. Structurally supported — the API-key row shows a prefix plus an ellipsis and the TFA shot is the OFF state — but the finding is a reading of the images, recorded per slug."
  - id: D4
    description: "Corpus, fence and manifest still agree after the corrections"
    requirement: WIKI-12
    verification:
      - kind: unit
        ref: "node --test test/wiki-figures.test.mjs test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs — 48/48 pass"
        status: pass
      - kind: other
        ref: "npm test — 3098 tests, 3066 pass, 0 fail, 32 skipped"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-01
status: complete
---

# Phase 136 Plan 06: The Vision Pass Summary

**All twelve captures opened and read one by one against their legend sentences, which corrected two boxes (a template's pencil-only box, a Webhooks URL field boxed while empty) and two sentences that named controls the app does not render — committed as a per-badge expected-vs-observed record with a privacy sweep.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-01T23:22:33Z
- **Completed:** 2026-12-01T23:39:33Z
- **Tasks:** 3
- **Files:** 8 (1 record created, 1 manifest, 2 PNGs re-shot, 4 corpus pages)
- **Commits:** 4 measured from the ledger (`308077ca..ce5e7edd`) — three task commits plus the plan-metadata commit

## Accomplishments

- **`136-VISUAL-REVIEW.md`** — the discharge of WIKI-12 per D-12: the method, a twelve-row summary table, and a badge-by-badge detail block per slug giving, for every numbered box, the element actually enclosed and the legend sentence it is meant to illustrate, as expected vs observed. Plus a page↔image table (twelve rows, one line each), a per-slug privacy sweep, the known-non-determinism statement and the verdict line.
- **Two boxes corrected and re-shot.** `templates` box 3 was on the pencil alone while its sentence names the star and the bin as well — widened to `.srow:has([data-a="tplEdit"])` and re-shot. `deploy-webhooks` box 2 enclosed an empty URL field while its legend says the field holds an `https` webhook URL — a `fill` step now types `https://hooks.example.com/projects-studio` (the URL the run's own fixture posts) and the page was re-shot.
- **Two sentences corrected in both languages.** `search-command-palette` item 2 claimed "the badge shows command mode or search mode"; `src/overlays/palette.js:268` emits the badge only when `mode !== 'cmd'`, and the frame is command mode, so the sentence described nothing any capture could show. `deploy-backups-restore` item 2 said "**Run now**", which is the section heading, while the boxed button reads "**Run backup**" (`page.backup.runAction`).
- **Eight pages verified clean, no change** — `projects-and-views`, `tasks`, `settings`, `members-roles`, `teams`, `notifications-inbox`, `mcp-connect-agent`, `deploy-key-custody-totp`.

## Verification evidence

```
$ node --test test/wiki-figures.test.mjs test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs
ℹ tests 48   ℹ pass 48   ℹ fail 0   ℹ skipped 0

$ npm test
ℹ tests 3098   ℹ pass 3066   ℹ fail 0   ℹ skipped 32
```

Suite exit 0. The full run is at the plan's stated baseline; this plan added no tests.

## Task Commits

1. **Task 1: open the first capture and record badge by badge** — `eb36c045` (docs)
2. **Task 2: the other eleven, correcting the manifest where a box is wrong** — `08352217` (fix)
3. **Task 3: close the record with the page↔image, privacy and verification sections** — `7ce52507` (docs)
4. **Plan metadata: SUMMARY + STATE + ROADMAP** — `ce5e7edd` (docs)

## Files Created/Modified

- `.planning/phases/136-screenshot-pipeline/136-VISUAL-REVIEW.md` — created; the record
- `scripts/wiki-screenshots.manifest.mjs` — `templates` box 3 selector, `deploy-webhooks` fill step
- `docs/wiki/assets/templates.png` — re-shot (box 3 on the row)
- `docs/wiki/assets/deploy-webhooks.png` — re-shot (URL field filled)
- `docs/wiki/{en,fr}/search-command-palette.md` — legend item 2 rewritten
- `docs/wiki/{en,fr}/deploy-backups-restore.md` — legend item 2 names the button

## Decisions Made

- **The kind of wrong decides where the fix goes.** A box on the wrong control is a manifest change plus a re-shot; a sentence naming a control the product does not have is a corpus change in both languages. Four corrections, split two and two, each recorded with its selector or its sentence before and after.
- **A row-shaped legend gets a row-shaped box.** `:has()` was chosen over a bare `.srow` because the Templates section renders another `.srow` for the "Hide built-in starters" switch, which has no edit button.
- **A missing state is a manifest problem, not a legend problem.** The Webhooks field was empty; the legend's claim was true of the app, so the capture gained a `fill` step rather than the legend losing its sentence.
- **`settings` was left alone.** The content pane shows Appearance (the page's default section) while the three boxes are left-nav entries under GENERAL — which is what the caption says. Re-shooting onto Workspace was tried, re-read, and reverted: it changed nothing the record would have gained.
- **A cold instance's empty backup history is the correct picture.** The legend promises that the panel shows past runs; the panel rendered with its filter row and its "No runs yet" state legible, which is what a fresh instance should show.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `templates` box 3 boxed the pencil, not the row its legend describes**
- **Found during:** Task 2
- **Issue:** The manifest targeted `[data-a="tplEdit"]`, so the box enclosed the pencil while the legend says "the pencil edits it; the star favourites it, the bin deletes it" — two of the three named affordances sat outside the box.
- **Fix:** `[data-a="tplEdit"]` → `.srow:has([data-a="tplEdit"])`, scoped with `:has()` because the section renders a second `.srow` (the "Hide built-in starters" switch) that has no edit button. Page re-shot.
- **Files modified:** `scripts/wiki-screenshots.manifest.mjs`, `docs/wiki/assets/templates.png`
- **Verification:** `node --test test/wiki-screenshots.test.mjs` 8/8 (the selector passes the emitted-attribute whitelist); the new PNG re-opened — box 3 now encloses name, Task badge, "0 subtasks", star, pencil and bin.
- **Committed in:** `08352217`

**2. [Rule 1 - Bug] `deploy-webhooks` box 2 enclosed an empty URL field**
- **Found during:** Task 2
- **Issue:** The manifest opened the Webhooks tab but never typed into it, so the box the legend calls "The endpoint URL — your Teams Workflows webhook; `https` only" surrounded a blank input. A picture that illustrates nothing, with an air of authority.
- **Fix:** added `{ fill: '[data-in="whUrl"]', value: 'https://hooks.example.com/projects-studio' }` to the shot's steps — the same URL the run's own webhook fixture posts; `IN.whUrl` stores the value without re-rendering, so it survives to the shot. Page re-shot.
- **Files modified:** `scripts/wiki-screenshots.manifest.mjs`, `docs/wiki/assets/deploy-webhooks.png`
- **Verification:** re-shot with `--only=deploy-webhooks`; the new PNG re-opened — the field shows the URL above the "https only" hint, box still on the field.
- **Committed in:** `08352217`

**3. [Rule 1 - Bug] `search-command-palette` item 2 named a mode badge command mode does not render**
- **Found during:** Task 2
- **Issue:** "the badge shows command mode or search mode" — false about the app. `src/overlays/palette.js:268` emits the badge only when `mode !== 'cmd'`; command mode has none, and the capture is command mode. No screenshot could have made the sentence true.
- **Fix:** item 2 rewritten in EN and FR to "type to filter; **Tab** switches to search mode, where a badge names the scope" — true of the frame (input, footer Tab hint) and of the product (scope badge appears in search mode).
- **Files modified:** `docs/wiki/en/search-command-palette.md`, `docs/wiki/fr/search-command-palette.md`
- **Verification:** `node --test test/wiki-figures.test.mjs` — arity and figure contract unchanged; the rendered caption re-read in both languages.
- **Committed in:** `08352217`

**4. [Rule 1 - Bug] `deploy-backups-restore` item 2 named the section heading instead of the button**
- **Found during:** Task 2
- **Issue:** The legend said "**Run now**", which is the heading "Run a backup now"; the button inside the box reads "**Run backup**" (`page.backup.runAction`, FR "Lancer la sauvegarde").
- **Fix:** item 2 rewritten to "**Run backup**" in EN and "**Lancer la sauvegarde**" in FR.
- **Files modified:** `docs/wiki/en/deploy-backups-restore.md`, `docs/wiki/fr/deploy-backups-restore.md`
- **Verification:** `node -e` against `src/locales/{en,fr}.json` confirms `page.backup.runAction` is "Run backup" / "Lancer la sauvegarde"; the committed PNG was re-opened and its button re-read.
- **Committed in:** `08352217`

---

**Total deviations:** 4 auto-fixed (4 bugs — two pictures, two sentences)
**Impact on plan:** Correctness only. Each fix makes a committed legend describe the committed pixels; no legend was weakened, no PNG was edited, no coordinate was nudged, and no test was relaxed.

## Issues Encountered

- Captures are not byte-stable: the seeded relative timestamps and the header date move between runs, and this run's two-phase boot resolved 10 visible notifications against 13 on the 136-04 run, so sidebar counters differ (Inbox 4 / Notifications 6 here against 7 / 9 there). Both are valid seeded states; the record states this as expected and names the three invariants that do hold (filenames, dimensions, box geometry).
- A re-shot of `settings` onto the Workspace section was produced, re-read and reverted: the original shot already says what the caption says, and re-shooting would have churned a PNG for no gain.

## User Setup Required

None.

## Next Phase Readiness

- WIKI-12 is discharged with evidence: twelve images inspected, four corrections landed with their re-shots, eight verified clean, privacy sweep clean, suite green at baseline.
- Phase 136's remaining work is 137's integration wave (README + Help-popover links, the milestone-end audit). The manifest is now the audited artefact: any later selector change should re-run `--only=<slug>` and extend the record.

---

*Phase: 136-screenshot-pipeline*
*Completed: 2026-12-01*

## Self-Check: PASSED

- FOUND: .planning/phases/136-screenshot-pipeline/136-VISUAL-REVIEW.md
- FOUND: scripts/wiki-screenshots.manifest.mjs
- FOUND: docs/wiki/assets/templates.png
- FOUND: docs/wiki/assets/deploy-webhooks.png
- FOUND: eb36c045, 08352217, 7ce52507
