# Phase 137 — UI Review

**Audited:** 2026-12-02
**Baseline:** Abstract 6-pillar standards + `src/styles/tokens.css` as the de-facto design contract (no UI-SPEC.md exists for phases 134–137)
**Screenshots:** Captured — 94 files in `/tmp/opencode/wiki-audit/shots/` (desktop 1440×900 light + dark, mobile 390×844 light + dark, mobile menu open, mobile 404, search populated / empty / FR, 404 EN + FR, iPad landscape 1024×768, table pages, code-heavy pages, figure crops at 1× and upscaled, committed PNG inspection)
**Interaction captures:** `off` (no `<config>` block supplied) — interaction states were driven directly with Playwright instead (menu open/close + Escape, search typing / ArrowDown / Tab / Escape, 35-stop tab-order walk, focus-ring measurement, theme + accent matrix). All interaction findings below are live-DOM derived, not inferred from CSS.

**Scope:** phases 134 (content) – 137 (discovery). Surface = `/wiki/{en,fr}/*` plus the Help & Resources popover entry. Booted a throwaway instance per run (`SEED_DATA=false`, `mkdtemp` DATA_DIR, random admin password, free loopback port); every instance killed and every temp DATA_DIR deleted. No repo file was modified (`git status --porcelain` empty).

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Labels, 404 copy and the translatable figure legend are genuinely good; but the 404 breadcrumb renders an **empty anchor** (`" / Page not found"`) and a zero-hit search shows **no message at all** |
| 2. Visuals | 2/4 | Clear h1 focal point and clean dark parity, but the **pager spans 876px against a 736px text column** (next card floats 140px past the content edge) and the **numbered badges are illegible at 1×** |
| 3. Color | 2/4 | Zero hardcoded colors, perfect token discipline — but **accent-as-link-text collapses to 1.21–2.17:1 against body text** in dark mode and the graphite accent, and the focus ring is **1.15:1** |
| 4. Typography | 2/4 | **h3 and h4 are byte-identical in style** (16.8px/600, same margins, no rule) so `####` headings vanish into `###`; measure runs to **99 characters per line** |
| 5. Spacing | 2/4 | Padding/margins are fully tokenised (`var(--s-*)`), but **8 of 62 pages scroll horizontally at 390px** (docW up to 928) and the header ignores the 1200px layout grid |
| 6. Experience Design | 2/4 | **No skip link — 35 tab stops before the article**; search has **no combobox semantics**, no ArrowDown/Escape handling, no empty state, and pushes the nav 961px off-screen |

**Overall: 13/24**

---

## Top 3 Priority Fixes

1. **In-content links are invisible in dark mode and with the graphite accent** — `.wiki-content a` inherits `a { color: var(--accent); text-decoration: none }` (`src/wiki/wiki.css:33-37`), so the only affordance is hue. Measured link-vs-body contrast: **light 3.05:1 (marginal), dark 2.17:1 (fail), graphite light 1.35:1 (fail), graphite dark 1.21:1 (fail)**. A dark-mode or graphite user cannot tell a link from body text until they hover. Fix: underline content links at rest — `.wiki-content a { text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); text-underline-offset: 2px }` — and clamp the graphite accent's *text* use (its `--acc-l: #34332f` / `--acc-d: #d9d6cf` are surface colours, not text colours).
2. **Mobile horizontal overflow on 8 of 62 pages** — at a 390px viewport `document.documentElement.scrollWidth` reaches **928px** (`deploy-key-custody-totp`), 608px (`mcp-command-manual`), 575px (`deploy-first-run-accounts`), 508px (`deploy-sso-oidc`), in both languages. Culprits are wide `<table>`s with no scroll container (`deploy-sso-oidc` table = 492px in a 390px viewport) and unbreakable inline `code` (a 2136px-wide code run on the MCP manual). Fix: wrap tables in `display:block; overflow-x:auto` (or `table { display:block; overflow-x:auto }`) and add `overflow-wrap: anywhere` to `.wiki-content code:not(pre code)`.
3. **The pager is not constrained to the text measure** — `.wiki-pager` (`src/wiki/wiki.css:452`) sits inside `.wiki-main` (900px) while `.wiki-content` is capped at `46rem` (`:312`). Measured: content 424→1160, pager 424→1300, next card 1146→1300. The top divider and the "Next" card overhang the article column by 140px. Fix: `.wiki-pager { max-width: 46rem }`, and give `.wiki-header`'s inner row the same `max-width: 1200px; margin: 0 auto` as `.wiki-layout` (`:84`) so "Home" (x=20) and "Français" (x=1420) stop sitting outside the 140→1300 grid.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)

**What holds up.** Chrome labels are real, not generic: `Search the wiki`, `Previous` / `Next`, `Menu`, `Home`, `Français` / `English` (`src/core/wiki-site.js:37-62`), FR parity is complete (`/wiki/fr/keyboard-shortcuts` renders full FR chrome). The 404 copy is genuinely helpful — "This page does not exist (or no longer does). Try one of the section entry pages:" followed by three real entry links (`server.js:14073-14079`), and it is localised ("Page introuvable"). The figure legend is the best copy in the build: three numbered items rendered as **real translatable text in the `<figcaption>`**, never rasterised (`docs/wiki/en/tasks.md:23-27`, emitted by `src/core/wiki-md.js:379-407`).

**Findings.**

- **Empty breadcrumb link on every 404 (WARNING).** `src/core/wiki-site.js:269` always emits `<a href="…">sectionLabel</a>`; for a 404 `section` is `null`, so `sectionLabel` is `''` (`:203`). Live DOM: `<a href="/wiki/en/"></a> <span aria-hidden="true">/</span> <span>Page not found</span>` → the user sees **" / Page not found"** with a leading slash pointing at nothing, and a screen reader announces an **unlabelled link**. Same in FR. Fix: omit the anchor and the separator when `sectionId` is falsy, or label the anchor "Wiki home".
- **Zero-hit search renders nothing (WARNING).** `src/wiki/search.js:138-140`: on `rankResults()` returning `[]`, `render([])` sets `textContent = ''`; `.wiki-search-results:empty { display: none }` (`wiki.css:208`) hides the container. Typing `xylophone` produced `resultsHTML: ""`, `display: "none"`, input still holding the query — a **silent no-op**. There is no "No results" string anywhere in the wiki source. Fix: render one non-interactive row, "No pages match “{q}”."
- **The empty pager is invisible, not absent (minor).** On 404, `wiki-site.js:230/234` emit two `--empty` spans; `.wiki-pager-link--empty { visibility: hidden }` still reserves 2×70px and the top border, so the 404 page ends with a bare rule under the entry links. Cosmetic, but it reads as a broken footer.
- **Brand reads as a stray second label (minor).** Header renders `Home` then `Projects Studio` (`wiki-site.js:259-260`) with `.wiki-brand { flex: 1; color: var(--text-3) }`. Visually the product name sits *after* the Home link at 13px muted, so it scans as "Home / Projects Studio" breadcrumb rather than branding. It is `display: none` under 900px (`wiki.css:560`), so mobile users never see it.

### Pillar 2: Visuals (2/4)

**What holds up.** The article has one unambiguous focal point (h1 28px/600 at y=108), the sidebar reads as a distinct rail, and dark mode is a true re-theme rather than an inversion (bg `rgb(26,26,25)`, text `rgb(236,234,229)`, 14.49:1). The figure treatment — 1px border, radius, caption below, legend as text — is coherent with the app shell.

**Findings.**

- **Pager breaks the column (WARNING, see fix 3).** Pager width 876px vs content 736px; next card 1146→1300. On `fullpage-tasks.png` the divider and the "Members & Roles / Next" card visibly overhang the article's right edge by 140px. This is the single most obvious visual defect on every page with a next/prev sibling.
- **Numbered badges are illegible at rendered size (WARNING).** `docs/wiki/assets/tasks.png` is 2880×1800 and renders at 736px → **0.256 scale**. The badge discs become **~14px** with a ~7px glyph; at 1× the "1" and "2" are smudges (crops `badge1-4x.png` / `badge2-4x.png`). The white halo and 2.5px red stroke survive, the *numerals do not*. Since the legend keys the whole figure ("1. The task drawer…"), a reader has to guess which box is which. Fix: regenerate with a larger badge radius / heavier numeral for the 26% scale, or render the callouts at 1.5× the current size.
- **Header is outside the layout grid (WARNING).** Measured at 1440: `headerLeft 0`, `headerRight 1440`, `homeLeft 20`, `sidebarLeft 140`, `contentRight 1160`, `langRight 1420`. The body is a centred 1200px grid; the header is full-bleed with 24px padding. On a 1440 display "Home" floats 120px left of the search box and "Français" 120px right of the article. Aligned at ≤1200, visibly adrift above.
- **Sidebar scroll has no affordance (minor).** 31 links, `scrollHeight 1010` vs `clientHeight 900`, `overflow-y: auto`, measured scrollbar width **1px**. Four pages (MCP ×3, Development & Contributing) are below the fold with no cue that the rail scrolls.

### Pillar 3: Color (2/4)

**What holds up.** `grep -nE "#[0-9a-fA-F]{3,8}|rgba?\(|hsl\(" src/wiki/wiki.css` → **no matches**. Every colour is a token. Accent is used sparingly and correctly (nav active pill, links, focus, lang switch) — nowhere near the >10-element overuse threshold. Dark mode resolves every token. The 60/30/10 split is sane: `--bg` field, `--surface` panels, accent on ≤3 elements per screen.

**Findings.**

- **Accent-as-text fails identification (BLOCKER, see fix 1).** Because `a { text-decoration: none }` (`wiki.css:33`), colour is the *only* differentiator. Measured link-vs-body contrast: light 3.05:1, **dark 2.17:1**, **graphite light 1.35:1**, **graphite dark 1.21:1**. WCAG 1.4.1 requires 3:1 against surrounding text for colour-only differentiation; dark and both graphite modes fail outright. The graphite variant is a shipped, selectable accent (`tokens.css:197-200`), so this is reachable by any user who picks it.
- **Focus ring is 1.15:1 (WARNING).** `.wiki-search:focus` (`wiki.css:196-200`) sets `box-shadow: 0 0 0 3px var(--accent-soft)` where `--accent-soft` = accent at 10%. Composited on `#fbfaf8` that is `#e9eaf5` → **1.15:1**; the border goes to `--accent-line` (38%) → **1.74:1**. Dark is worse in absolute terms (`#26272f` on `#1a1a19`, 1.17:1). Both are far below the 3:1 non-text contrast floor, so the only focus cue on the search input is barely perceptible.
- **Input boundary is 1.18:1 (WARNING).** `.wiki-search` border is `--border` `#e9e7e2` on `--bg` `#fbfaf8` → **1.18:1** (1.24:1 on `--surface`). The search box in `desktop-index.png` reads as a whisper of a rectangle. WCAG 1.4.11 wants 3:1 for the control boundary unless the control is identified another way.
- **Disabled language switch sits at 3.38:1 (minor).** `--text-4 #8c8880` on `#fbfaf8` (`wiki.css:77-80`). Disabled controls are exempt, so this is a note, not a failure — but the 404's "Français" is the only disabled control in the wiki and it is the least legible text on the page.

### Pillar 4: Typography (2/4)

**What holds up.** Sizes are mostly tokenised (`--fs-md`, `--fs-sm` ×9, `--fs-xs` ×4) and weights are limited to 400/500/600 (three values, within budget). `Geist` + `Geist Mono` render correctly; `line-height: 1.6` on body is comfortable; `-webkit-font-smoothing: antialiased` is set.

**Findings.**

- **h3 and h4 are indistinguishable (WARNING).** `wiki.css:330-334` styles both with `font-size: 1.05rem; font-weight: 600; margin: var(--s-6) 0 var(--s-2)` — same size, weight, colour, margins, and `border-bottom: 0px none`. Live measurement on `/wiki/en/deploy-first-run-accounts`: H3 "Workspaces" 16.8px/600/mt 24/mb 8, H4 "Break-glass: restoring operator access without the console" 16.8px/600/mt 24/mb 8. The H4 sits directly under an H3 at the *same* visual level, so the document outline is flattened exactly where a long operator page needs it. Fix: differentiate — h4 → `0.95rem`, `color: var(--text-2)`, `margin-top: var(--s-5)`, or add a 2px left rule.
- **Measure runs to 99 characters (WARNING).** `document.createRange()` walk on `/wiki/en/`: first visual line = **99 characters** at 736px / 14.5px. The 45–75 CPL guidance for long-form prose is exceeded by ~30%. Body copy at 14.5px in a docs site is also on the small side (the app shell uses the same scale, so this is inherited rather than chosen). Fix: `max-width: 40rem` (≈86 CPL) or `font-size: 15.5px` at 46rem.
- **Heading scale is coarse (minor).** 1.75 / 1.3 / 1.05 / 1.05 rem — a 1.93× jump from body to h1 then a 1.35× step to h2 and a 1.24× step to h3. Only four sizes for five levels, and `#####` (h5) is never styled at all (0 occurrences in the corpus, so latent, not live).
- **Inline code is unbreakable (feeds Pillar 5).** `.wiki-content code` (`wiki.css:407`) sets no `overflow-wrap`, so a long inline command refuses to wrap and widens the page rather than the line box.

### Pillar 5: Spacing (2/4)

**What holds up.** Spacing is genuinely systematic: `--s-1` ×2, `--s-2` ×15, `--s-3` ×9, `--s-4` ×14, `--s-5` ×10, `--s-6` ×3, `--s-8` ×3, `--s-10` ×3 — 59 token uses against 8 raw values (`0`, `2px`, `1.25rem`, `1.5rem`). Vertical rhythm between blocks is consistent and the 260px sidebar / 46rem content split is stable from 901px up.

**Findings.**

- **Horizontal page scroll on 8/62 pages at 390px (BLOCKER, see fix 2).** Swept every EN and FR page at `width: 390` (desktop engine, `clientWidth` 390): `deploy-key-custody-totp` **928px**, `mcp-command-manual` **608px**, `deploy-first-run-accounts` **575px**, `deploy-sso-oidc` **508px** — in both languages. Culprits are unclipped: a 492px `<table>` in a 390px column (`deploy-sso-oidc`), a 559px table (`deploy-first-run-accounts`), and inline `<code>` at 912–2136px with no wrapping. `pre` blocks are correctly `overflow-x: auto` and stay contained; the failure is tables and inline code. The user must pan the whole document sideways, header included.
- **Pager width mismatch (WARNING, see fix 3).** 876px footer inside a 736px measure — a spacing-scale problem, not a colour one: the footer uses `.wiki-main`'s width while the article is capped.
- **Header ignores the layout grid (WARNING).** `padding: var(--s-3) var(--s-5)` on a full-bleed header (`wiki.css:44-53`) vs `max-width: 1200px; margin: 0 auto; padding: 0 var(--s-5)` on `.wiki-layout` (`:84`). 120px of drift per side at 1440.
- **Search results have no height cap (WARNING).** 8 hits measure **961px** tall; the results box is in normal flow above `.wiki-nav`, so a query pushes the nav from `top 109` to `top 1095` — the entire navigation leaves the viewport and the sidebar's `scrollHeight` grows to 1978px. Fix: `max-height: min(60vh, 420px); overflow-y: auto` on `.wiki-search-results`.

### Pillar 6: Experience Design (2/4)

**What holds up.** Mobile is no longer broken: burger `display:flex` at 44×44, `mainTop 61`, `scrollWidth === 390` on clean pages, search input 16px (iOS zoom guard, `wiki.css:535`), nav rows 44px, Escape closes the menu and returns focus to the toggle, a nav click navigates *and* collapses, `pageshow` re-syncs state, and a `prefers-reduced-motion` block disables both transitions (`wiki.css:576-588`). Dark mode, accent and density all come through `boot.js` before first paint. 404 now returns a real **HTTP 404** with a styled body and the right `<title>`.

**Findings.**

- **No skip link — 35 tab stops before the article (WARNING).** Tab walk on `/wiki/en/tasks`: 1 Home → 2 Français → 3 search → 4–34 all 31 sidebar links → 35 "User Guide" heading → 36 first content element. `a[href="#main"], a[href="#content"], .skip-link` → none. A keyboard user re-traverses the entire nav on every page.
- **Search is not a combobox (WARNING).** `role`, `aria-expanded`, `aria-controls`, `aria-autocomplete` on the input: all `null`. Results container: no `role`, no `aria-live`. Hits: no `role="option"`. `ArrowDown` from the input leaves focus on the input (`activeElement` unchanged) — the documented "live ranked results" are pointer-only. `Escape` does not clear results either (`nav.js:62` handles Escape only for the mobile panel). `Tab` *does* reach the first hit (good), but there is no announcement of result count.
- **No empty and no loading state (WARNING).** See Pillar 1. A failed index fetch is swallowed by `.catch(() => { resultsEl.textContent = '' })` (`search.js:143`) — network failure and "no matches" are both silent.
- **Focus indication is inconsistent and faint (WARNING).** Search and the burger get a custom ring (1.15:1, Pillar 3). Everything else — 31 nav links, the lang switch, every in-content link — falls back to the UA default: `outline: 1px auto rgb(16,16,16)` light / `rgb(238,238,238)` dark. It is *visible*, but it is a 1px hairline that changes shape between themes and disappears on the active nav pill's tinted background.
- **Mobile header targets below 44px (WARNING).** Measured at 390: burger 44×44 ✓, **Home 41×23**, **Français 50×20**. The burger honours the 44px rule the nav rows follow; the two header links do not.
- **`.wiki-bad-link` has no styles (minor, latent).** `src/core/wiki-md.js:110, 122, 389` emit `<span class="wiki-bad-link">` for dead links and unresolvable images; `grep -c wiki-bad-link src/wiki/wiki.css` → **0**. Today no page triggers it, so the failure is invisible — but the moment a `docs/wiki` link rots, the reader sees plain body text with no signal that the link is dead.
- **404 has no way back into the wiki except three bullets (minor).** Sidebar renders with **no active item** (`sidebarActive: []`), pager is two hidden spans, breadcrumb is broken (Pillar 1). The three entry links are the only exit — adequate, but the shell around them is visibly in a "no page" state.

---

## Registry Safety

Registry audit: skipped — `components.json` absent (`NO_SHADCN`), and no UI-SPEC.md declares third-party registries.

---

## Files Audited

**Rendered (live instance):** `/wiki/en/`, `/wiki/en/tasks`, `/wiki/en/projects-and-views`, `/wiki/en/settings`, `/wiki/en/members-roles`, `/wiki/en/keyboard-shortcuts`, `/wiki/en/mcp-command-manual`, `/wiki/en/deploy-proxy-dns`, `/wiki/en/deploy-sso-oidc`, `/wiki/en/deploy-first-run-accounts`, `/wiki/en/deploy-key-custody-totp`, `/wiki/en/deploy-backup-destinations`, `/wiki/en/deploy-troubleshooting-limits`, `/wiki/en/nope` (404), `/wiki/fr/`, `/wiki/fr/tasks`, `/wiki/fr/keyboard-shortcuts`, `/wiki/fr/deploy-sso-oidc`, `/wiki/fr/mcp-command-manual`, `/wiki/fr/nope` (404), plus a 62-page EN+FR sweep at 390px, the app shell `/` with the Help & Resources popover open.

**Source read:** `src/wiki/wiki.css`, `src/styles/tokens.css`, `src/core/wiki-site.js`, `src/core/wiki-md.js`, `src/wiki/search.js`, `src/wiki/nav.js`, `src/wiki/boot.js`, `src/overlays/popovers.js`, `server.js` (`wikiNotFoundPage`, `handleWiki`), `docs/wiki/en/tasks.md`, `docs/wiki/en/index.md`, `docs/wiki/fr/index.md`, `docs/wiki/fr/tasks.md`, `docs/wiki/assets/tasks.png`, `scripts/wiki-screenshot-overlay.mjs`.

**Planning read:** `137-CONTEXT.md`, `137-VERIFICATION.md`, `135-CONTEXT.md`, `135-VERIFICATION.md`, `136-CONTEXT.md`, `136-VISUAL-REVIEW.md`.

**Commands run (all from `/home/jmaillot/Projects/gr8r`):**

| Command | Outcome |
|---|---|
| `.gitignore` gate | `.planning/ui-reviews/.gitignore` present with `*.png … interaction/` |
| `node /tmp/opencode/wiki-audit/boot.mjs` | 20 captures, all succeeded; server killed, DATA_DIR removed |
| `node …/probe.mjs` | `contrast.json`: 15 elements × 2 themes (6 selectors absent on that page) |
| `node …/probe2..probe17.mjs` | pager geometry, heading inventory, table metrics, h3/h4 collapse, mobile figure, code overflow, accent matrix, tab order, focus rings, search a11y, 404 markup, 62-page sweep |
| `node …/sweep.mjs` | **8 of 62 pages** horizontally overflow at 390px |
| `grep -nE "#[0-9a-fA-F]{3,8}\|rgba?\(\|hsl\(" src/wiki/wiki.css` | no matches (0 hardcoded colours) |
| `grep -c wiki-bad-link src/wiki/wiki.css` | `0` (class emitted by `wiki-md.js`, never styled) |
| `ls components.json` | `NO_SHADCN` → registry audit skipped |
| `git status --porcelain` | empty — no repo file modified |
| `kill -9` on 7 audit PIDs + `rm -rf /tmp/wiki-audit*` | all audit servers gone, all temp DATA_DIRs deleted |
