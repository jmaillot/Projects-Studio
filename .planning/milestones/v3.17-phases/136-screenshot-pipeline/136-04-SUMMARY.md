---
phase: 136-screenshot-pipeline
plan: 04
subsystem: tooling
tags: [playwright, screenshots, wiki, svg, overlay, csp, png, fence]

# Dependency graph
requires:
  - phase: 136-screenshot-pipeline
    plan: 02
    provides: scripts/wiki-screenshots.manifest.mjs — VIEWPORT (1440×900 @2x) and the frozen twelve-entry SHOTS inventory with numbered targets
  - phase: 136-screenshot-pipeline
    plan: 03
    provides: scripts/wiki-screenshots.mjs — the orchestrator that boots, seeds, logs in, walks the manifest and writes verified PNGs
  - phase: 135
    provides: the wiki phase gate whose `.gitkeep`-only fence this plan retires, and the `/wiki/assets/*` route that serves the output
provides:
  - scripts/wiki-screenshot-overlay.mjs — pure geometry (overlayShapes), the CSP-safe SVG mount/remove, and the pixel-delta guard
  - Twelve annotated 2880×1800 PNGs committed in docs/wiki/assets/ (3.9 MB total), one per manifest slug
  - test/wiki-screenshot-overlay.test.mjs — twelve-case geometry matrix, no browser
  - A manifest-completeness fence replacing the phase-135 `.gitkeep` fence
affects: [136-05, 136-06, 137]

actuals:
  # chars/4 over the realized text diff (25,824 chars); the twelve PNGs are
  # binary and are accounted for by size, not by this scale.
  tokens: 6456
  tasks: 3
  commits: 4
  plan_head_before: 8d516f296a26a32d4a75e605a063cb8f77270dd8
  # last TASK commit; the plan-metadata commit follows it (136-03 convention)
  plan_head_after: c8cf10d9e9be5beab80b6aa20c5d67fdf7e5be9b

tech-stack:
  added: []
  patterns:
    - Fixed-position, viewport-sized SVG overlay injected with page.evaluate — boundingBox() returns main-frame viewport coordinates, so a fixed layer agrees with them while an absolute one would drift by scrollY
    - Pure geometry in an import-free module, so npm test polices the annotation arithmetic without loading Playwright
    - Two-part pixel-delta guard — the frame AND a crop over the first target must both change, so ink that landed elsewhere cannot pass as an annotation
    - Fence replacement in the same commit as the first asset, so the suite is never red in between

key-files:
  created:
    - scripts/wiki-screenshot-overlay.mjs
    - test/wiki-screenshot-overlay.test.mjs
    - docs/wiki/assets/<slug>.png (twelve files)
  modified:
    - scripts/wiki-screenshots.mjs
    - scripts/wiki-screenshots.manifest.mjs
    - test/wiki-phase-gate.test.mjs

key-decisions:
  - "overlayShapes throws rather than skipping: a non-finite coordinate, a zero-size target, or a box the 1440×900 frame cannot contain is a failed run, because a silently skipped target ships a picture that looks annotated and teaches nothing (T-136-14)."
  - "The pixel-delta guard asserts locality as well as difference: the full frame changing could be an unrelated repaint, so the crop over the FIRST target must change too. Both comparisons live in assertOverlayDrew, which takes Buffers only — that is what lets the unit suite prove both failures are real."
  - "Three manifest selectors were scoped to the panel they name (drawer, teams page), never nudged by coordinate: the app renders `[data-a=\"toggleDone\"]` inside a hover-only `.kcard .hacts`, `[data-a=\"newTeam\"]` in both the sidebar and the page header, and `[data-r=\"team\"]` in the sidebar too."
  - "The tasks shot's third target became the drawer's properties grid, not the comment box: the comment box sits ~56 px below the fold inside the drawer's own scroll area, and an off-frame target is a hard failure by design."
  - "The retired `.gitkeep` fence was replaced with strictly stronger assertions (signature, IHDR 2880×1800, exact coverage both directions, size ceiling, `.gitkeep` retained) in the same commit as the first PNG, so `npm test` was never red in between (Pitfall 4)."
  - "wiki-phase-gate.test.mjs is left byte-identical outside the new fence: it was already not prettier-clean at HEAD, and reformatting the whole file is out of scope. Only the new block is prettier-conformant."

requirements-completed: [WIKI-11, WIKI-12]

coverage:
  - id: D1
    description: "Every red box and numbered badge is derived from locator.boundingBox() on the declared element — no coordinate typed by hand"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-screenshot-overlay.test.mjs#overlay geometry: a box is padded by 3 px on every side"
        status: pass
      - kind: integration
        ref: "node scripts/wiki-screenshots.mjs (twelve-shot run, every box measured live)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The overlay is injected with page.evaluate, never addScriptTag, so the wiki CSP `script-src 'self'` is untouched"
    requirement: WIKI-11
    verification:
      - kind: integration
        ref: "node scripts/wiki-screenshots.mjs — twelve shots captured with no CSP error"
        status: pass
      - kind: unit
        ref: "test/wiki-screenshot-overlay.test.mjs#overlay module is import-free, so npm test never loads Playwright"
        status: pass
    human_judgment: false
  - id: D3
    description: "A shot whose overlay changed no pixel fails the run, and so does one whose ink landed outside the first target"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-screenshot-overlay.test.mjs#pixel-delta guard: an overlay that changed nothing fails the run"
        status: pass
      - kind: unit
        ref: "test/wiki-screenshot-overlay.test.mjs#pixel-delta guard: ink that landed outside the first target fails the run"
        status: pass
    human_judgment: false
  - id: D4
    description: "A target measured outside the 1440×900 frame fails the run instead of drawing an invisible box with a floating badge"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-screenshot-overlay.test.mjs#overlay geometry: a box the 1440×900 frame cannot contain throws"
        status: pass
      - kind: integration
        ref: "observed live: the tasks shot's comment box at y=956 aborted the run with the frame message"
        status: pass
    human_judgment: false
  - id: D5
    description: "docs/wiki/assets/ holds exactly one real 2880×1800 PNG per manifest entry, no orphans, .gitkeep retained"
    requirement: WIKI-12
    verification:
      - kind: unit
        ref: "test/wiki-phase-gate.test.mjs#FENCE: docs/wiki/assets/ holds exactly one real PNG per manifest shot"
        status: pass
      - kind: other
        ref: "ls docs/wiki/assets/*.png | wc -l → 12; every IHDR reads 2880×1800"
        status: pass
    human_judgment: false
  - id: D6
    description: "The twelve images actually show what their numbered legends claim"
    requirement: WIKI-12
    verification: []
    human_judgment: true
    rationale: "The automated guards prove a box was drawn inside the frame, not that it surrounds the control the legend names. D-12 discharges that with the agent vision pass and the committed per-image record, which is 136-06's job."

# Metrics
metrics:
  duration: "~40 min"
  completed: 2026-12-01
  tasks: 3
  files_changed: 17
  lines_added: 425
  commits: 3

status: complete
---

# Phase 136 Plan 04: Annotated Captures Summary

**Twelve annotated 2880×1800 PNGs committed to `docs/wiki/assets/`, every box and badge measured from the live DOM through a `page.evaluate`-mounted fixed SVG, with a pixel-delta guard that fails the run when a shot drew nothing and a manifest-completeness fence replacing the phase-135 `.gitkeep` fence in the same commit.**

## Performance

- **Duration:** ~40 min
- **Tasks:** 3/3
- **Commits:** 3 task commits + 1 plan-metadata commit, no fix-up commits
- **Capture time:** 9.9 s for 12/12 shots once the instance is up (2.5 s of that is the two extra screenshots per shot the delta guard takes)
- **Output:** 12 PNGs, 229–438 KB each, 3.9 MB total, all 2880×1800

## Accomplishments

- **Task 1 — the overlay and one boxed PNG.** `scripts/wiki-screenshot-overlay.mjs` has zero imports: `overlayShapes` is pure geometry (3 px padding, 22 px badge clamped into the frame, `RangeError` on non-finite, zero-size and off-frame boxes), `mountOverlay` creates the SVG inside one `page.evaluate` with a viewBox computed from `innerWidth`/`innerHeight`, and `removeOverlay` clears every `[data-shot-overlay]` node. `scripts/wiki-screenshots.mjs` now measures **every** target before mounting anything — `boundingBox()` scrolls the element into view, which would invalidate an overlay built earlier — then proves the drawing landed: the full frame must differ **and** the crop over the first target must differ.
- **Task 2 — geometry matrix and the full inventory.** `test/wiki-screenshot-overlay.test.mjs` runs twelve cases with no browser: padding, corner clamp, edge clamp, zero-size, non-finite, off-frame (both axes, plus a box flush with the edge that must *not* throw), input order, JSON round trip, module purity, and both pixel-delta failures proven to fail. The twelve-shot run then surfaced two real selector drifts, corrected in the manifest (see Deviations).
- **Task 3 — publish and retire the fence.** The pipeline ran without `WIKI_SHOTS_OUT`, so the twelve PNGs landed in `docs/wiki/assets/` with `.gitkeep` retained. In the same commit the `.gitkeep`-only fence at `test/wiki-phase-gate.test.mjs:410` became a manifest-completeness fence asserting the PNG signature, IHDR 2880×1800, the `*.png` set **exactly** equal to the manifest slugs, `.gitkeep` present, and a total under 8 MB.

## Verification evidence

Task 1 `<verify>`:

```
instance ready — workspace projects-studio, 6 projects, 8 members, 13 notifications
projects-and-views.png  2880×1800  382 KB
captured 1/12 in 1.8s → /tmp/opencode/wiki-shots-ov
annotated png ok 391369
```

Task 2 `<verify>`:

```
$ node --test test/wiki-screenshot-overlay.test.mjs
ℹ tests 12
ℹ pass 12
ℹ fail 0

$ WIKI_SHOTS_OUT=/tmp/opencode/wiki-shots-all node scripts/wiki-screenshots.mjs
projects-and-views.png  2880×1800  382 KB     teams.png                  2880×1800  224 KB
tasks.png               2880×1800  427 KB     notifications-inbox.png    2880×1800  398 KB
settings.png            2880×1800  358 KB     deploy-webhooks.png        2880×1800  365 KB
search-command-palette  2880×1800  393 KB     deploy-backups-restore.png 2880×1800  257 KB
templates.png           2880×1800  299 KB     mcp-connect-agent.png      2880×1800  292 KB
members-roles.png       2880×1800  361 KB     deploy-key-custody-totp.png 2880×1800 261 KB
captured 12/12 in 9.9s
12 annotated shots ok
```

Task 3 `<verify>`:

```
captured 12/12 in 9.9s → /home/jmaillot/Projects/gr8r/docs/wiki/assets
$ node --test test/wiki-phase-gate.test.mjs
✔ FENCE: docs/wiki/assets/ holds exactly one real PNG per manifest shot
ℹ tests 21
ℹ pass 21
ℹ fail 0

$ ls docs/wiki/assets/*.png | wc -l
12
$ du -ch docs/wiki/assets/*.png | tail -1
4.0M	total
```

Fence proven to fail, three ways (each restored immediately afterwards):

```
missing asset  → AssertionError: missing asset for manifest shot "teams" — run `npm run wiki:screenshots`
bad dimensions → AssertionError: teams.png width (IHDR bytes 16..20)
orphan file    → AssertionError: the *.png set must be EXACTLY the manifest slugs — no orphans, none missing
```

Full suite on the committed tree:

```
$ npm test
ℹ tests 3091
ℹ pass 3059
ℹ fail 0
ℹ cancelled 0
ℹ skipped 32
```

Baseline before this plan was 3079 / 3047 / 0 / 32 — the delta is exactly the twelve new overlay tests.

Also checked by hand, beyond the plan's `<verify>` lines:

- Every PNG opened and inspected: all twelve carry boxes on the controls their legend names, with the halo legible on white cards. `projects-and-views` boxes the view tabs, project settings and a task card; `tasks` boxes the drawer, Mark complete and the properties grid; `teams` boxes the card, the page's New team button and the member/project counts.
- `npm run lint` → 27 problems, the pre-existing count, none added and none fixed.
- `npx prettier --check` clean on all four new/modified files except `test/wiki-phase-gate.test.mjs`, which was **already** not prettier-clean at HEAD; the new block inside it is prettier-conformant and the rest of the file is byte-identical.
- `git diff --stat 8d516f29..HEAD` limited to the plan's paths plus the manifest.

## Task Commits

Each task was committed atomically:

1. **Task 1: End-to-end annotation — one measured box becomes one boxed PNG** — `8be99bcc` (feat)
2. **Task 2: Geometry unit matrix and the full twelve annotated captures** — `67a8806b` (feat)
3. **Task 3: Publish the twelve PNGs and retire the .gitkeep fence in one commit** — `c8cf10d9` (feat)

**Plan metadata:** the `docs(136-04): complete annotated captures plan` commit that follows the three task commits

Task 3 is a single commit on purpose: the twelve PNGs and the fence rewrite had to land together, because the phase-135 fence was a deep-equal against an empty list and `npm test` would have been red in between (Pitfall 4).

## Files Created/Modified
- `scripts/wiki-screenshot-overlay.mjs` — new: `overlayShapes` (pure geometry), `mountOverlay`/`removeOverlay` (one `page.evaluate` each), `assertOverlayDrew` (Buffer-only pixel-delta guard)
- `test/wiki-screenshot-overlay.test.mjs` — new: twelve-case geometry and guard matrix, imports only the overlay module
- `scripts/wiki-screenshots.mjs` — measures all targets first, mounts, shoots the crop and the frame, removes, then asserts both changed
- `scripts/wiki-screenshots.manifest.mjs` — three selectors scoped to the panel they name; the tasks shot's third target moved to the properties grid
- `test/wiki-phase-gate.test.mjs` — the `.gitkeep`-only fence replaced by the manifest-completeness fence
- `docs/wiki/assets/*.png` — the twelve annotated captures

## Decisions Made

- **Throw, never skip.** A zero-size target, a non-finite coordinate or a box the frame cannot contain is a failed run. Skipping is how a picture that looks annotated and teaches nothing ships.
- **Locality is part of the guard.** A whole-frame inequality also passes on an unrelated repaint, so the crop over the first target must change too. `assertOverlayDrew` takes Buffers only, which is what makes both failures provable in `npm test`.
- **Measure everything, then mount.** `boundingBox()` scrolls the element into view; interleaving measurement and mounting would leave the earlier boxes misaligned.
- **Selectors are scoped, coordinates are never nudged.** All three drifts were fixed in the manifest by naming the panel (`[data-a="newTeam"]` exists in the sidebar *and* the page header; `[data-r="team"]` likewise; `[data-a="toggleDone"]` first matched a hover-only card button).
- **The fence is replaced, not supplemented**, in the same commit as the first PNG — and with strictly stronger assertions, so the swap is a quality increase rather than a concession (T-136-13).
- **`wiki-phase-gate.test.mjs` is not reformatted.** It was not prettier-clean at HEAD; only the new block conforms.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `tasks` shot: the first `[data-a="toggleDone"]` match is a hover-only button**
- **Found during:** Task 2 (full inventory run)
- **Issue:** `page.locator('[data-a="toggleDone"]').first()` matched the button inside a `.kcard`'s `.hacts`, which is `display:none` until the card is hovered (`src/styles/views/board.css:121-133`). `boundingBox()` returned `null` and the run aborted with `tasks: target [data-a="toggleDone"] is not visible`.
- **Fix:** scoped the selector to `.drawer [data-a="toggleDone"]` — the drawer is the subject of the shot, and the card's button is not on screen.
- **Files modified:** `scripts/wiki-screenshots.manifest.mjs`
- **Verification:** `--only=tasks` captures; the box lands on the drawer header's Mark-complete button.
- **Committed in:** `67a8806b` (Task 2 commit)

**2. [Rule 1 - Bug] `tasks` shot: the comment box sits below the 900 px fold**
- **Found during:** Task 2 (full inventory run, after fix 1)
- **Issue:** `.drawer [data-a="postComment"]` measured at `y = 956` — inside the drawer's own scroll area, below the viewport. The new off-frame rule (correctly) aborted the run: `boxes[2] (1334.7,956.2 70.3×26) is outside the 1440×900 frame`.
- **Fix:** the third target became `.drawer .kv`, the properties grid (status, priority, assignee, dates) — fully in frame and exactly what the page's "What a task carries" section describes. No coordinate was adjusted; the manifest target changed.
- **Files modified:** `scripts/wiki-screenshots.manifest.mjs`
- **Verification:** `--only=tasks` captures with three boxes, all inside the frame.
- **Committed in:** `67a8806b` (Task 2 commit)

**3. [Rule 1 - Bug] `teams` shot boxed the sidebar instead of the page**
- **Found during:** Task 2 (visual check of the twelve captures)
- **Issue:** the run passed its guards, but the image showed box 1 on the sidebar's Settings row and box 2 on the sidebar's Help row: `[data-r="team"]` and `[data-a="newTeam"]` are both rendered by `sItem` in `src/shell/layout.js:146` and by the teams sidebar group, so `.first()` matched the nav. A guard can prove ink landed; only opening the image proves it landed on the right control.
- **Fix:** `.pcard[data-r="team"]`, `.page .acts [data-a="newTeam"]`, `.pcard[data-r="team"] .foot`.
- **Files modified:** `scripts/wiki-screenshots.manifest.mjs`
- **Verification:** re-captured; boxes now sit on the Design card, the page's New team button and the card's counts row.
- **Committed in:** `67a8806b` (Task 2 commit)

**4. [Rule 3 - Blocking] `test/wiki-phase-gate.test.mjs` is not prettier-clean at HEAD**
- **Found during:** Task 3 verification
- **Issue:** `npx prettier --check test/wiki-phase-gate.test.mjs` fails — and fails identically on the HEAD version of the file (`prettier --stdin-filepath` exit 1). The file predates this plan and was never formatted.
- **Fix:** left the rest of the file byte-identical; only the new fence block was written in prettier's shape (one member chain wrapped). Reformatting the whole file would be an out-of-scope rewrite of a phase-135 gate.
- **Files modified:** `test/wiki-phase-gate.test.mjs`
- **Verification:** the new block diffs clean against `prettier`'s output for that region; the remaining diff is the pre-existing one.
- **Committed in:** `c8cf10d9` (Task 3 commit)

---

**Total deviations:** 4 auto-fixed (3 bugs, 1 blocking)
**Impact on plan:** All four were necessary for correctness. Fixes 1–3 are the plan's own instruction ("fix the manifest where a target misses … never adjust coordinates"), and they are the 136-06 review record's first entries. Fix 4 kept an out-of-scope reformat out of a gate file.

## Issues Encountered

The off-frame rule earned its keep on its first real run: it converted what would have been a PNG with a box drawn 56 px below the visible area and a badge floating at the bottom edge into a hard, self-explaining failure. The same is true of the visibility rule — the hover-only card button would have produced a clean-looking screenshot with two boxes instead of three.

## Auth gates

None. The pipeline generates its own admin credentials per run and logs in over HTTP (136-03).

## Known stubs

None. Every capture is a real render of a seeded instance with annotations measured from that render; no placeholder text, no empty data sources.

## Deferred issues

- `npm run lint` remains red with the 27 pre-existing errors. Out of scope — none added, none fixed.
- `test/wiki-phase-gate.test.mjs` remains not prettier-clean (pre-existing; see deviation 4).
- Arrows are out of scope by D-05; the overlay draws boxes and badges only.

## Threat surface

No new surface. The overlay is created through the automation channel (`page.evaluate`), so no inline script reaches the page and the CSP is untouched (T-136-11). The captured pixels stay within D-12's disclosure rules: the API-keys screen shows the key prefix only (136-03 discards the plaintext unread), the two-factor shot captures the OFF state, and no password field is filled (T-136-12). The retired fence was replaced with strictly stronger assertions in the same commit, and `.gitkeep` retention is now asserted (T-136-13). No install of any kind (T-136-SC).

## Self-Check: PASSED

- `scripts/wiki-screenshot-overlay.mjs` exists (201 lines); `test/wiki-screenshot-overlay.test.mjs` exists (139 lines)
- Twelve PNGs in `docs/wiki/assets/`, each IHDR 2880×1800, plus `.gitkeep`
- Commits verified in `git log`: `8be99bcc`, `67a8806b`, `c8cf10d9` (task commits), plus the metadata commit on top
- Commits measured from the ledger, not narrated: `git rev-list --count 8d516f29..HEAD` = 4 (3 tasks + metadata)
