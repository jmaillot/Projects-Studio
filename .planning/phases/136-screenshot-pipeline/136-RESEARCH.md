# Phase 136: Screenshot Pipeline - Research

**Researched:** 2026-12-01
**Domain:** Headless-browser screenshot capture + annotation baking + wiki markdown figure rendering (Node 24, Playwright 1.65, zero new runtime deps)
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Screenshot inventory
- **D-01:** Capture **only pages that describe visible UI** — roughly eight user-guide pages (projects & views, tasks, settings, search & command palette, templates, members & roles, teams, notifications & inbox) — rather than one shot per user-guide page. Pages whose content is text or CLI stay text-only. — **Reversibility:** reversible — adding a manifest entry adds a shot.
- **D-02:** The three operator pages that genuinely have a UI are captured too (webhooks settings panel, backup console, API-key/TOTP surface); the rest of the developer guide stays text-only. The exact three are confirmed against the real screens during research — the decision is the **policy** (UI-bearing operator pages only), not a frozen list.
- **D-03:** Exactly **one image per page** — no step sequences, no element crops. A page that walks through a flow gets a single annotated view of the screen that flow lives on.

#### Annotation
- **D-04:** Annotations are **baked into the PNG** by injecting an absolutely-positioned SVG overlay into the page before capture, with every box/arrow/badge coordinate derived from `locator.boundingBox()` on the target element. No post-processing and no image library — Node has none built in and new dependencies are off the table.
- **D-05:** The PNG carries a **red box plus a numbered badge** per annotated control; the **numbered legend lives in the markdown caption** below the image. The legend is therefore translated, searchable, screen-reader accessible, and editable without re-running the pipeline. No legend text is rasterised.
- **D-06:** Annotation targets are declared in a **manifest file next to the script**, mapping page slug → route, UI state to establish, and `{ selector, n, label }` entries. The corpus stays pure content; the pipeline is the single place to audit what each image claims to show.

#### Capture language
- **D-07:** **English-UI captures only** for now. The manifest schema is keyed by language from day one so French captures are a data addition later, not a redesign. French wiki pages display an English UI in screenshots — a documented, deliberate gap for this phase. — **Reversibility:** reversible — per-language capture is additive.

#### Reproducibility
- **D-08:** The pipeline is a **standalone script** — `scripts/wiki-screenshots.mjs`, run via `npm run wiki:screenshots` — that owns its throwaway instance. It is **never part of `npm test`** (a browser download and a full app boot do not belong in the unit-test path).
- **D-09:** A capture is defined as **light theme, 1440×900 viewport, `deviceScaleFactor: 2`, English UI**. Crisp on retina and in the wiki content column; dark mode is a documented gap, not a capture target.
- **D-10:** Demo data is the **app's own seed** (`SEED_DATA` default — fictional `@projectsstudio.com` people, projects, boards, tasks, relative timestamps computed at seed time so re-runs match), plus **minimal API-created fixtures** only where a screen needs state the seed lacks (a webhook, an API key).
- **D-11:** In the page, a screenshot renders as a **`<figure>` with a `<figcaption>` holding the numbered legend**, at `max-width: 100%` of the content column, with the image wrapped in a link to the full-resolution PNG so a click opens it natively in the browser. No lightbox, no new client JS.
- **D-12:** WIKI-12 is discharged by an **agent vision pass plus a committed review record**: after a run, every PNG is opened and each numbered box checked against the control its legend names; the manifest is corrected and the script re-run until clean; a per-image record of expected vs observed is committed. "Visually verified" therefore has evidence behind it, not an assertion.

### the agent's Discretion
- The exact three operator pages, once the real screens are inspected.
- Asset file naming and directory layout under `docs/wiki/assets/` (flat vs per-language subdirs).
- The manifest file's format and schema shape.
- Overlay visual details — stroke width, badge geometry, arrowheads, contrast handling on light backgrounds.
- How `src/core/wiki-md.js` emits the figure (new block rule vs an extension of the existing link handling).
- How the throwaway instance is booted (mirroring `e2e/server.mjs` vs a leaner spawn of its own).
- How the manifest-completeness fence replaces the phase-135 `.gitkeep` fence.

### Deferred Ideas (OUT OF SCOPE)
- **French-UI captures** — manifest is language-keyed so this is a data addition; deferred until the English pipeline is proven.
- **Dark-mode captures** — light theme only this phase; dark screenshots would double the run and the visual-verification loop.
- **Step sequences and element crops** — one hero shot per page now; multi-image flows are a later enhancement.
- **In-page lightbox** — click-to-open-full-size covers zoom with zero JS; a lightbox module is a future nicety.
- **A freshness e2e test** that fails when committed images drift from the manifest — useful guard, but it belongs with Phase 137's integration wave rather than the pipeline phase.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WIKI-10 | Re-runnable screenshot script (in `scripts/`) captures wiki screenshots via Playwright against a throwaway gr8r instance seeded with realistic demo data (projects, boards, tasks — no private info) | §Throwaway-instance pattern (verified end-to-end: fresh `DATA_DIR` → 6 projects, 48 tasks, 8 members, 0 fixture code); §Auth via `POST /api/auth/login` + cookie injection; §Determinism settings |
| WIKI-11 | Annotations drawn programmatically from DOM bounding boxes (`locator.boundingBox()`) — red boxes, arrows, numbered callouts pointing at the exact UI element described; never eyeballed coordinates | §Overlay injection under CSP (empirically proven: `page.evaluate` mounts the SVG and it lands in the PNG; `addScriptTag` is blocked); §Overlay geometry rules; §Stable-selector inventory with file:line |
| WIKI-12 | Every generated screenshot visually verified and iterated until annotations land correctly; vision-heavy subtasks may be delegated to DeepSeek V4.1 Flash Images (`inferhub/cb/deepseek-v4.1-flash-sg`) — GLM 5.3 Flash stays the default for all non-vision work | §Verification artifact shape (modelled on `135-UAT.md`); §Validation Architecture (manifest fence is the machine half, the vision pass is the human half) |
</phase_requirements>

## Summary

Phase 136 adds the last missing layer of the wiki milestone: pictures. Three things must be built and they are separable — (1) **image rendering** in `src/core/wiki-md.js`, which today emits *zero* images (an `![alt](src)` line currently renders as literal `!` followed by a dead-link `<span>`), (2) a **standalone capture script** that boots a throwaway instance, drives it with Playwright, and bakes red boxes + numbered badges into a 2880×1800 PNG, and (3) the **corpus + fence work** that puts 11 figures into 22 pages (EN + FR) and retires the phase-135 `.gitkeep` fence in favour of a manifest-completeness fence.

Every mechanism was verified empirically against the real app, not inferred. A throwaway instance booted with only `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`ADMIN_NAME`/`MASTER_KEY` over an empty `DATA_DIR` produced the full demo workspace (6 projects, 48 tasks, 8 members, boards populated) with **no seeding code of our own** — `SEED_DATA` defaults to on and only fires on a cold database. The CSP that guards `/wiki/*` (`script-src 'self'`) blocks `page.addScriptTag` outright, but `page.evaluate` and `page.addStyleTag` both work, so the annotation overlay can be created exactly as D-04 requires. A `position: fixed` SVG at `inset: 0` receives the same viewport coordinates `locator.boundingBox()` returns, and the probe proved the injected overlay's pixels actually reach the encoded PNG (a 44×44 clip grows by 963 bytes; the full frame by 1819). At DPR 2, `page.screenshot()` yields 2880×1800 and 218–424 KB per shot — **≈3.6 MB total for the 11 captures**, which is the number the planner needs for the "is this acceptable to commit" decision.

Two findings change what the plan must say. First, **`/wiki/assets/*` rejects any path containing `/`** (`server.js:14159`), so the "flat vs per-language subdirs" discretion item is closed: the layout is flat and filenames must be slug-derived. Second, the operator identity matters more than it looks: boot the admin as the **seeded owner** (`hello@projectsstudio.com` / `Tanjim Islam`) so the Members page renders one clean row marked "(you)" instead of a ninth stranger — and be aware that the raw `GET /api/workspaces/:slug` doc *does* carry a duplicate owner profile, which the Members page correctly ignores because it reads the authority endpoint instead. Nothing needs "fixing" there, but a manifest keyed on `me.memberId` would break: that value is a computed `m_<uuid8>`, not the doc's `m1`.

**Primary recommendation:** Build it as three pieces — a pure-data manifest module (`scripts/wiki-screenshots.manifest.mjs`) importable by the test suite, a single orchestrator (`scripts/wiki-screenshots.mjs`) that owns boot → auth → fixtures → capture → write, and a block-level image rule in `wiki-md.js` that emits `<figure><a><img></a><figcaption><ol>…</ol></figcaption></figure>` from an image line followed by an ordered list. Keep the fence in `test/wiki-phase-gate.test.mjs` (it already owns rendered-bytes assertions) and let it import the manifest.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Image → `<figure>`/`<figcaption>` HTML | Server (SSR, `src/core/wiki-md.js`) | Static (`src/wiki/wiki.css` styling) | The wiki renders server-side from disk; the client receives finished HTML. Adding client JS would violate CSP and D-11. |
| Annotation geometry (boxes/badges) | Capture tool (Playwright script, out-of-band) | — | Coordinates come from the live DOM via `locator.boundingBox()`; nothing about them belongs in the app or the corpus. |
| PNG production | Capture tool (`page.screenshot`) | — | Browser-side rasterisation only; no Node image library (D-04). |
| Serving the PNG | API/Backend (`server.js` `/wiki/assets/*`) | CDN/Static (`immutable` cache header) | Route already exists, containment-guarded; no server change. |
| Demo dataset | Backend (`src/data/seed.js` at cold boot) | Capture tool (API-created fixtures) | Seed is the app's own; fixtures only fill gaps the seed lacks (webhook, API key). |
| Legend text | Content (`docs/wiki/{en,fr}/*.md`) | — | D-05: translated, searchable, editable without re-running the pipeline. |
| Manifest completeness check | Test (`test/wiki-phase-gate.test.mjs`) | — | Same file already asserts rendered bytes; keeps one gate, not two. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | 24.21.0 `[VERIFIED: node -v]` | Runs the script, the server, and `node --test` | `package.json` `engines`/`node >=24`; the whole repo is ESM `.mjs`/`.js`. |
| `@playwright/test` | 1.65.1 `[VERIFIED: node_modules/@playwright/test/package.json]` | Headless Chromium, `boundingBox()`, `screenshot()` | Already a devDependency (`^1.65.1`); D-08 sanctions it as *the* capture tool; zero new deps. |
| Chromium (Playwright build) | `chromium-1255` present in `~/.cache/ms-playwright` `[VERIFIED: ls ~/.cache/ms-playwright]` | The renderer | Installed; `npx playwright install chromium` is the recovery path if absent. |
| `node:child_process` + `node:fs` + `node:os` | built-in | Spawn `server.js`, `mkdtemp` the `DATA_DIR`, clean up | Same primitives `e2e/server.mjs` uses; no dependency. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `node:crypto` | built-in | Recompute the `dist/.vite/build-stamp.json` sha256 for the stale-build guard | Mirrors `e2e/server.mjs:44`. |
| `fetch` (global) | Node 24 built-in | Login, workspace read, fixture creation (API key, webhook) | Never from the page — Node-side calls carry no `Origin`, so `sameOrigin()` passes. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Baked SVG overlay in the page | `sharp`/`canvas` post-processing in Node | **Rejected**: new dependency, and D-04 forbids it. |
| `page.screenshot()` per shot | `locator.screenshot()` per element | Rejected: D-03 forbids crops; a locator screenshot defaults to `scale: 'device'` and would crop away the surrounding UI that makes the shot legible. |
| WebP output | PNG output | WebP at `quality: 90` is ~58% smaller (1.54 MB vs 3.70 MB for the eleven) but D-11 names the click-through artifact "the full-resolution PNG" and D-04 bakes into "the PNG". One artifact per page (D-03) ⇒ PNG. WebP is a deferred optimisation that would need a second file. |
| Fixed overlay port | Ephemeral port (`PORT=0`) | `server.js` logs the configured `PORT` variable, not `server.address().port`, so an ephemeral port cannot be discovered from the log. Use a fixed port with an env override and a free-port preflight. |

**Installation:**

```bash
# Nothing to install. Verify the two prerequisites instead:
node -v                                  # >= 24
npx playwright install chromium          # no-op when already cached
```

**Version verification:**

```bash
node -e "console.log(require('./node_modules/@playwright/test/package.json').version)"   # 1.65.1
npm view @playwright/test version                                                        # registry check
```

## Package Legitimacy Audit

**No package is installed by this phase.** `@playwright/test` is a pre-existing devDependency already present in `node_modules` and pinned in `package.json`; the phase adds no `dependencies` entry, which the phase-135 gate continues to assert byte-equal to HEAD (`test/wiki-phase-gate.test.mjs:419-423`).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `@playwright/test` | npm (pre-existing devDependency, `^1.65.1`) | mature (Microsoft) | very high | `github.com/microsoft/playwright` | OK | Already installed — no action |

**Packages removed due to [SLOP] verdict:** none — no package was proposed.
**Packages flagged as suspicious [SUS]:** none.

*No package name in this research originated from WebSearch or training data; the only third-party name used is the one already pinned in `package.json`.*

## Architecture Patterns

### System Architecture Diagram

```
                      npm run wiki:screenshots
                                │
                                ▼
              ┌──────────────────────────────────┐
              │ scripts/wiki-screenshots.mjs     │
              │  (orchestrator, no side effects  │
              │   on src/ or docs/ until write)  │
              └──────────────────────────────────┘
                    │                    │
        (1) preflight│                    │(2) spawn
                    ▼                    ▼
      ┌────────────────────┐   ┌─────────────────────────────┐
      │ dist/.vite/        │   │ node server.js              │
      │  build-stamp.json  │   │  PORT=4319 HOST=127.0.0.1   │
      │  + manifest.json   │   │  DATA_DIR=$(mkdtemp)        │
      │ sha256 recompute   │   │  DB_PATH=$DATA_DIR/p.db     │
      │ ── mismatch → exit │   │  SEED_DATA (default: on)    │
      └────────────────────┘   │  ADMIN_EMAIL/PASSWORD/NAME  │
                                │  MASTER_KEY, TZ=UTC         │
                                └─────────────────────────────┘
                                             │ cold boot
                                             ▼
                                ┌─────────────────────────────┐
                                │ seed.js → 6 projects,       │
                                │ 48 tasks, 8 members, teams  │
                                └─────────────────────────────┘
                                             │
        (3) POST /api/auth/login ────────────┤ → Set-Cookie projects_session
                                             │
        (4) fixtures (only where needed) ────┤
             POST /api/keys                  │  → API-key row for the
                                             │    Settings → API keys shot
             POST /api/workspaces/:s/        │  → hook row for the
               projects/p1/webhooks          │    Webhooks tab shot
                                             ▼
                              ┌──────────────────────────────┐
                              │ Playwright context           │
                              │  viewport 1440×900           │
                              │  deviceScaleFactor 2         │
                              │  reducedMotion 'reduce'      │
                              │  colorScheme 'light'         │
                              │  locale en-US, tz UTC        │
                              │  serviceWorkers 'block'      │
                              │  route: abort fonts.*        │
                              └──────────────────────────────┘
                                             │ per manifest entry
                                             ▼
              ┌──────────────────────────────────────────────────┐
              │ goto(route) → run declarative steps (click/wait) │
              │ → waitForSelector → fonts.ready → settle         │
              │ → for each {selector,n}: locator.boundingBox()   │
              │ → page.evaluate(mount fixed <svg> overlay)       │
              │ → page.screenshot({animations:'disabled',        │
              │                    caret:'hide'})  → 2880×1800   │
              │ → remove overlay                                 │
              └──────────────────────────────────────────────────┘
                                             │
                                             ▼
                        docs/wiki/assets/<slug>.png   (flat dir)
                                             │
                                             ▼
                        /wiki/assets/<slug>.png  (existing route,
                        containment-guarded, immutable cache)
                                             │
                                             ▼
                        wiki-md.js → <figure><a><img></a>
                                     <figcaption><ol>…</ol></figcaption></figure>
                                             │
                                             ▼
                        test/wiki-phase-gate.test.mjs
                        (manifest ↔ asset ↔ page reference fence)
```

### Recommended Project Structure

```
scripts/
├── wiki-screenshots.mjs            # orchestrator: preflight, boot, auth, fixtures, capture, write, shutdown
└── wiki-screenshots.manifest.mjs   # PURE DATA: SHOTS[], no imports — importable by node --test
docs/wiki/
├── assets/
│   ├── .gitkeep                    # stays (dir must exist before the first run)
│   ├── projects-and-views.png      # 2880×1800, ~400 KB
│   ├── tasks.png
│   ├── settings.png
│   ├── search-command-palette.png
│   ├── templates.png
│   ├── members-roles.png
│   ├── teams.png
│   ├── notifications-inbox.png
│   ├── deploy-webhooks.png
│   ├── deploy-backups-restore.png
│   └── mcp-connect-agent.png
├── en/<slug>.md                    # gains the figure + EN legend
└── fr/<slug>.md                    # gains the SAME image + FR legend
src/core/wiki-md.js                 # gains the image block rule
src/wiki/wiki.css                   # gains figure/figcaption rules (tokens only)
test/wiki-phase-gate.test.mjs       # .gitkeep fence → manifest-completeness fence
```

### Pattern 1: Throwaway instance owned by the script

**What:** `mkdtemp` a `DATA_DIR`, spawn `server.js` as a child with an explicit env, poll `/api/health`, and always `SIGTERM` + `rm -rf` in a `finally`.

**When to use:** every run. This is the only way to get a cold database, which is the only way `seed.js` fires.

**Evidence it works with zero seeding code** `[VERIFIED: empirical probe, /tmp/opencode/probe7.mjs]`: a single cold boot with only `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `MASTER_KEY` produced

```
memberId: m_bc03a1ae
members: 9
projects: 6  p1:WEB:Website Redesign | p2:MOB:Mobile App | p3:MKT:Marketing Campaign |
             p4:LCH:Product Launch | p5:DS:Design System | p7:MW:Marketing Website
tasks: 48
```

**The env block** — copy `e2e/server.mjs`'s shape, but flip the two seed-related values:

```js
const env = {
  ...process.env,
  PORT: String(PORT),                 // 4319 (e2e owns 4317)
  HOST: '127.0.0.1',
  DATA_DIR: dataDir,                  // mkdtemp
  DB_PATH: path.join(dataDir, 'projects.db'), // DB_PATH wins over DATA_DIR — force it
  // SEED_DATA intentionally NOT set: server.js treats anything but 'false' as on.
  // The operator IS the seeded owner — one clean persona in every screenshot.
  ADMIN_EMAIL: 'hello@projectsstudio.com',
  ADMIN_PASSWORD: 'wiki-shots-not-a-secret',
  ADMIN_NAME: 'Tanjim Islam',
  MASTER_KEY: 'a'.repeat(64),         // 64 hex chars; required for TOTP-at-rest paths
  TZ: 'UTC',                          // server-side date rendering
};
```

**The stale-build guard is mandatory, not optional.** The app screens are served from `dist/` (`STATIC_DIR` defaults to `dist/`), and `e2e/server.mjs:21-55` already proves the failure mode: a missing or stale `dist/` produces misleading screenshot failures. Reuse the guard verbatim:

```js
/* Source: e2e/server.mjs:21-55 (fail-closed, no auto-rebuild, no opt-out) */
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) { /* exit 1, name the fix */ }
const recompute = createHash('sha256').update(fs.readFileSync(manifestPath)).digest('hex');
if (!stamp || stamp.hash !== recompute) { /* exit 1, 'dist/ stale — run `npm run build`' */ }
```

**Do not run `npm run build` from inside the script.** `prebuild` runs `node scripts/i18n-scan.mjs`, which touches locale sources — a screenshot run must not dirty the tree. Verify `dist/` and fail with the exact command instead.

**Graceful shutdown** `[VERIFIED: e2e/server.mjs pattern]`:

```js
child.kill('SIGTERM');
await new Promise(r => child.once('exit', r));
fs.rmSync(dataDir, { recursive: true, force: true });
```

### Pattern 2: Fixed SVG overlay driven by `boundingBox()`

**What:** after the page settles, for each manifest target call `locator.boundingBox()`, then mount ONE `<svg>` via `page.evaluate`, then screenshot.

**Why `page.evaluate` and not `addScriptTag`** `[VERIFIED: empirical probe, /tmp/opencode/csp-probe.mjs]`:

| Mechanism | Result under `/wiki/*` CSP `script-src 'self'` |
|-----------|-----------------------------------------------|
| `page.evaluate(...)` | `"evaluate": "ok"` — runs through the automation channel, not a page script |
| `page.addStyleTag({content})` | `"addStyleTag": "3px"` — allowed by `style-src 'self' 'unsafe-inline'` |
| `page.addScriptTag({content})` | **THREW**: `Executing inline script violates the following Content Security Policy directive 'script-src 'self''` |

**The CSP header, verbatim** `[VERIFIED: server.js:13878-13879]`:

```js
'Content-Security-Policy':
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
```

Note `img-src 'self' data:` — a `/wiki/assets/<slug>.png` `<img>` is `'self'` and therefore allowed; no CSP change is needed to display the screenshots.

**Geometry rules (all empirically confirmed):**

| Rule | Evidence |
|------|----------|
| Overlay must be `position: fixed; left:0; top:0` sized to the **viewport**, not `absolute` | `svgBox` after `window.scrollTo(0,100)` stayed `{x:0,y:0,width:1440,height:900}` while the target's `boundingBox().y` moved `300 → 200` `[VERIFIED: /tmp/opencode/probe8.mjs]` |
| `viewBox` must be `0 0 innerWidth innerHeight` | Set dynamically at mount; a hardcoded `0 0 1440 900` breaks the moment the viewport constant changes |
| `boundingBox()` is viewport-relative and includes borders | A `240×48` element with `1px` borders reported `width: 242, height: 50` `[VERIFIED: /tmp/opencode/probe8.mjs]` |
| Measure and shoot at the **same scroll offset** | `boundingBox()` moves with scroll; the overlay does not |
| The overlay's pixels really do reach the PNG | A 44×44 clip grew by **963 bytes** and the full frame by **1819 bytes** when the overlay was added; `before.equals(after)` was `false` for both `[VERIFIED: /tmp/opencode/probe8.mjs]` |

**Mount sketch:**

```js
/* Source: verified in /tmp/opencode/probe8.mjs — mounts and is captured */
await page.evaluate(targets => {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(window.innerWidth));
  svg.setAttribute('height', String(window.innerHeight));
  svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
  svg.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:2147483647';
  for (const t of targets) {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', String(t.x - 2));
    r.setAttribute('y', String(t.y - 2));
    r.setAttribute('width', String(t.w + 4));
    r.setAttribute('height', String(t.h + 4));
    r.setAttribute('rx', '4');
    r.setAttribute('fill', 'none');
    r.setAttribute('stroke', '#fff');        // halo first…
    r.setAttribute('stroke-width', '5');
    svg.appendChild(r);
    const inner = r.cloneNode();
    inner.setAttribute('stroke', '#e11d2a'); // …then the red line on top
    inner.setAttribute('stroke-width', '2.5');
    svg.appendChild(inner);
    /* badge + number omitted for brevity */
  }
  document.body.appendChild(svg);
}, boxes);
```

**Removal:** `await page.evaluate(() => document.querySelectorAll('svg[data-shot-overlay]').forEach(e => e.remove()))` before navigating to the next route, or simply reuse a fresh `page` per shot. Prefer removal — a fresh page costs ~1.4 s of re-hydration per shot (measured: 1401–1641 ms per `goto`+settle).

### Pattern 3: `<figure>` emission in `wiki-md.js`

**What:** a block-level image rule in `blocks()`, plus an inline image rule in `inlinePass()` so prose images degrade gracefully instead of rendering as `!<span class="wiki-bad-link">`.

**Current behaviour, verbatim from the renderer** `[VERIFIED: empirical — `renderMarkdown` called directly]`:

```
"![Board view](assets/board.png)" => "<p>!<span class=\"wiki-bad-link\">Board view</span></p>"
"See ![inline](assets/i.png) mid-sentence." => "<p>See !<span class=\"wiki-bad-link\">inline</span> mid-sentence.</p>"
```

So today an image is not merely unstyled — it is actively mangled, and the `!` leaks as text.

**Why the link rule cannot be extended in place** `[VERIFIED: src/core/wiki-md.js:89-100]`:

```js
s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, href) => {
```

`inlinePass` produces *inline* HTML, and `<figure>` is flow content — emitting it inside the `<p>` that `flushPara()` builds would be invalid nesting. **The figure must be a block rule.**

**Recommended block rule (image line, then an immediately-following ordered list as the legend):**

```js
/* In blocks(), before the LIST_RE branch. An image line opens a figure; an
   ordered list on the very next line becomes the figcaption. No list → no
   figcaption (a bare figure is legal). */
const IMG_RE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const img = IMG_RE.exec(line);
if (img) {
  flushPara();
  const [, alt, href] = img;
  const safe = /^(https?:\/\/|\/|assets\/)/i.test(href);   // scheme + path whitelist
  const src = safe ? href.replace(/^assets\//, '/wiki/assets/') : null;
  let caption = '';
  if (src && i + 1 < lines.length && /^\s*\d+\.\s+/.test(lines[i + 1])) {
    /* Sketch: hoist the existing LIST_RE collector loop (currently inline in
       the `const li = LIST_RE.exec(line)` branch below) into a helper that
       returns the items[] array, then reuse renderList() on it. Do NOT write a
       second list parser — nesting + level normalisation live there. */
    const items = collectListItems(lines, i);   // helper to extract from the existing branch
    i = items.end;
    caption = '<figcaption>' + renderList(items.list.map(it => ({ ...it, text: inlinePass(it.text, lang) })), lang) + '</figcaption>';
  }
  html.push(
    src
      ? '<figure><a href="' + src + '"><img src="' + src + '" alt="' + escapeHtml(alt) + '" loading="lazy"></a>' + caption + '</figure>'
      : '<span class="wiki-bad-link">' + escapeHtml(alt) + '</span>',
  );
  continue;
}
```

Two decisions worth locking before implementation:

1. **`assets/` → `/wiki/assets/` rewriting.** The corpus writes `assets/board.png` (portable, readable in a markdown preview); the renderer rewrites to the served path. This mirrors the existing `.md` sibling-link rewrite at `wiki-md.js:92` (`url = '/wiki/' + lang + '/' + url.slice(0, -3).toLowerCase()`).
2. **Absolute `/wiki/assets/…` is also accepted** so a future page can point at a shared image without the `assets/` prefix.

**Also add a minimal inline image rule** in `inlinePass`, before the link rule at `:89`. Without it, a mid-sentence `![x](assets/y.png)` keeps rendering as literal `!` + a dead-link span — the current, verified behaviour. The inline rule emits the same `<img>` (escaped alt, whitelisted src) but no `<figure>`:

```js
/* before the [text](url) rule at wiki-md.js:89 */
s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, href) => {
  const src = /^(https?:\/\/|\/|assets\/)/i.test(href) ? href.replace(/^assets\//, '/wiki/assets/') : null;
  return src ? keep('<img src="' + src + '" alt="' + alt + '">') : keep('<span class="wiki-bad-link">' + alt + '</span>');
});
```

Note `alt` is already escaped (it came through `escapeHtml(raw)` at `:74`) and `keep()` is the token escape hatch the surrounding rules already use. The block rule runs first, so a standalone image line never reaches `inlinePass`.

**`figcaption` text is searchable for free** `[VERIFIED: src/core/wiki-site.js:148-159]`: `textFromHtml` is `.replace(/<[^>]+>/g, ' ')` — the caption text lands in the search index, and `headingsFromHtml` only looks at `<h1>`–`<h4>`, so a `<figure>` cannot pollute the heading list.

**Styling** — `src/wiki/wiki.css` already has the `img` rule at line 351 but **no `figure`/`figcaption`** `[VERIFIED: src/wiki/wiki.css:351-355 + `grep -n "figure\|figcaption"` → no hits]`:

```css
.wiki-content img {
  max-width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r);
}
```

Add (tokens only — `--border`, `--text-2`, `--r`, `--s-2`, `--s-4`, `--fs-sm` all exist in `src/styles/tokens.css`):

```css
.wiki-content figure { margin: 0 0 var(--s-5); }
.wiki-content figure a { display: block; }
.wiki-content figcaption {
  margin-top: var(--s-2);
  font-size: var(--fs-sm);
  color: var(--text-2);
}
.wiki-content figcaption ol { margin: 0; padding-left: 1.25rem; }
```

### Pattern 4: Manifest as pure data, fence as its consumer

**What:** `scripts/wiki-screenshots.manifest.mjs` exports a frozen array with **no imports at all** — no Playwright, no `fs`. The orchestrator imports it to drive capture; `test/wiki-phase-gate.test.mjs` imports it to assert completeness. `npm test` therefore never touches a browser.

**Shape (recommended):**

```js
export const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

export const SHOTS = Object.freeze([
  {
    lang: 'en',                       // D-07: keyed by language from day one
    slug: 'projects-and-views',       // == filename in docs/wiki/{en,fr}/ and the asset name
    route: '/w/{slug}/project/WEB',   // {slug} = workspace slug, resolved at run time
    steps: [],                        // board is the default tab — nothing to click
    waitFor: '[data-tab="board"]',
    targets: [
      { selector: '[data-tab="board"]', n: 1, label: 'View tabs' },
      { selector: '[data-a="editProject"]', n: 2, label: 'Project settings' },
      { selector: '.kcard', n: 3, label: 'A task card — drag between columns' },
    ],
  },
  // …10 more
]);
```

`steps` is declarative (`click` / `waitFor` / optional `fill`) so the manifest stays serialisable and the Playwright code stays in the orchestrator. This covers every state the phase needs: palette (`click '[data-a="openPalette"]'`), webhooks tab (`click '[data-a="editProject"]'` → `click '[data-v="webhooks"]'`), API keys (`click '[data-sec="apikeys"]'`), templates (`click '[data-sec="templates"]'`), task drawer (`goto /w/{slug}/task/WEB-103`).

**The fence replacing `.gitkeep`** — current text, verbatim `[VERIFIED: test/wiki-phase-gate.test.mjs:410-413]`:

```js
test('FENCE: docs/wiki/assets/ contains only .gitkeep (screenshots are phase 136)', () => {
  const entries = fs.readdirSync(path.join(ROOT, 'docs', 'wiki', 'assets')).filter((f) => f !== '.gitkeep');
  assert.deepEqual(entries, [], `assets dir must hold only .gitkeep, found: ${entries.join(', ')}`);
});
```

Replacement (four assertions, all cheap, all in `npm test`):

1. Every `SHOTS` entry has `docs/wiki/assets/<slug>.png` on disk (and it is a real PNG — first 8 bytes `89 50 4E 47 0D 0A 1A 0A`).
2. Every `*.png` in `docs/wiki/assets/` is claimed by some `SHOTS` entry (no orphans).
3. Every `SHOTS` entry is referenced by **both** `docs/wiki/en/<slug>.md` and `docs/wiki/fr/<slug>.md` via `assets/<slug>.png`.
4. Every referenced `assets/<slug>.png` in the corpus exists on disk (catches a typo in a page).

Assertion 4 is the one that catches the realistic mistake; assertion 3 is the one that keeps FR from silently shipping without a figure.

### Anti-Patterns to Avoid

- **`page.addScriptTag` for the overlay.** Blocked by CSP — proven to throw. Use `page.evaluate`.
- **`fullPage: true`.** D-03/D-09 define a viewport shot; `fullPage` would produce 2880×N and push the overlay's fixed geometry out of alignment (the overlay is sized to the viewport).
- **Screenshotting a `locator`.** Crops the surrounding UI, defaults to `scale: 'device'`, and defeats the annotation context.
- **Rebuilding `dist/` inside the script.** `prebuild` runs `i18n-scan` and can dirty the tree.
- **Reading the workspace slug from a constant.** It comes from `GET /api/auth/me` → `user.workspaces[0].slug` (`'projects-studio'` in a default boot), and `{slug}` in manifest routes must be substituted from it.
- **Assuming `me.memberId` equals a doc profile id.** It does not — it is a computed `m_<uuid8>` while the doc profile is `m1`. See Pitfall 1.
- **Putting the legend only in the PNG.** D-05 forbids it: no rasterised legend text.
- **Emitting `<figure>` from `inlinePass`.** Invalid nesting inside `<p>`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Element geometry | Manual `getBoundingClientRect` maths through `page.evaluate` | `locator.boundingBox()` | Already viewport-relative, already waits for the element, already handles borders/transforms. |
| Rasterisation | A PNG encoder in Node | `page.screenshot()` | No image library is available and D-04 forbids adding one. |
| Deterministic time | A `Date.now` monkey-patch injected as a page script | `page.clock.install()` (Playwright) *if* you need it; otherwise document the drift | `clock.install` fakes `Date`, `setTimeout`, `requestAnimationFrame`, `performance` — reimplementing it is strictly worse. |
| Font readiness | `waitForTimeout(1000)` | `page.screenshot()` already waits for fonts (observed log line `waiting for fonts to load... fonts loaded`) plus `await page.evaluate(() => document.fonts.ready)` | Playwright waits internally; the explicit call is belt-and-braces, not a substitute. |
| Animation settling | `waitForTimeout(500)` everywhere | `page.screenshot({ animations: 'disabled' })` + `reducedMotion: 'reduce'` in the context | CSS animations are fast-forwarded to their end state; the remaining waits are for network/render, not motion. |
| Throwaway instance | A bespoke boot sequence | Mirror `e2e/server.mjs` | It already encodes the `DB_PATH`-wins-over-`DATA_DIR` trap and the fail-closed build guard. |
| Markdown list rendering for the legend | A second list renderer | The existing `LIST_RE` collector + `renderList()` in `wiki-md.js` | Nesting, indentation normalisation and ordered/unordered detection are already solved there. |
| HTTP session handling | Cookie parsing by hand | `response.headers.getSetCookie()` (Node 24) + `context.addCookies` | `getSetCookie()` returns the array form; splitting `set-cookie` on commas breaks on `Expires=`. |

**Key insight:** every hard part of this phase already has a solved implementation in the repo or in Playwright. The genuinely new code is ~120 lines of SVG construction and ~40 lines of markdown block parsing.

## Runtime State Inventory

> Not a rename/refactor phase. Included anyway because the phase *writes files into a served directory* and *mutates a throwaway database* — both have runtime state worth enumerating.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | The throwaway `DATA_DIR` (mkdtemp) holds `projects.db` + any uploaded logos. Destroyed on exit. **No production datastore is touched** — `DB_PATH` is forced into the temp dir precisely so an exported `DB_PATH` cannot leak in (`e2e/server.mjs:62-63`). | None — cleanup in `finally`. |
| Live service config | None. The spawned server binds `127.0.0.1:4319` only; `ALLOW_SIGNUP` is left at its default (`false`) because the admin is env-bootstrapped, not signed up. | None. |
| OS-registered state | None. No service, no cron, no launchd. | None. |
| Secrets/env vars | The script invents `ADMIN_PASSWORD` and `MASTER_KEY` at run time in the child env only; neither is written to disk or logged. `MASTER_KEY` must be 64 hex chars or the TOTP-at-rest path logs a deferral. | None — but never commit a real `MASTER_KEY` into the script. |
| Build artifacts | `dist/` is **read**, never written. `docs/wiki/assets/*.png` are the real output artifacts, and they are committed. | `npm run build` must have been run at least once; the guard fails closed otherwise. |

**Nothing found in any category that survives the run except `docs/wiki/assets/*.png` — verified by reading the spawn env and the cleanup path.**

## Common Pitfalls

### Pitfall 1: The workspace *doc* carries a duplicate owner — but the Members page does not, so don't "fix" it

**What goes wrong (if you trust the wrong payload):** you read `GET /api/workspaces/:slug` to decide the operator's identity, see **9** members with `Tanjim Islam` twice, and start planning a doc rewrite. The Members page in fact renders **8** clean rows with the operator merged onto the seeded owner — so the "fix" would be wasted work, and a doc rewrite would be reverted on the next read anyway.

**Why it happens** `[VERIFIED: empirical probeA/probe9 + server.js:12789-12799]`:

`GET /api/workspaces/:slug` returns the document after `syncProfiles()` (`server.js:5023-5065`), which only touches profiles that carry a `userId`:

```
m1 | Tanjim Islam   | userId -        ← the seed's doc-only profile
…
m8 | Diego Alvarez  | userId -
m_19d15287 | Tanjim Islam | userId LINKED   ← the bootstrapped admin's profile
```

`m1` has no `userId`, so `syncProfiles` never rewrites it; the admin gets its own profile whose id is `memberIdFor()`'s `m_<uuid8>`. **But the Members page does not read that array.** It calls `GET /api/workspaces/:slug/members`, which returns the **authority rows** (`membersOf(wsId)`) mapped through `memberPayload(row, doc, userId)` — one row per account, matched onto the doc profile by email. The rendered result `[VERIFIED: probe9]`:

```
subtitle: "8 people in Projects Studio · 0 pending"
rowCount: 8
row 1:  "Tanjim Islam (you)  hello@projectsstudio.com"
row 2:  Sarah Chen, row 3: John Carter, … row 8: Diego Alvarez
```

**How to avoid:** boot the operator as the **seeded owner** — `ADMIN_EMAIL: 'hello@projectsstudio.com'`, `ADMIN_NAME: 'Tanjim Islam'`. That is the persona the corpus was written around, it yields one clean row marked "(you)", and every project's lead/roster already references `m1`. Do **not** invent a distinct operator identity; a stranger would appear as a 9th member and make the screenshots look like an unseeded instance.

**The real trap this exposes:** `me.user.workspaces[0].memberId` is `m_19d15287` — a **computed** id (`memberIdFor` falls back to `m_<uuid8>`) that does **not** equal the doc profile id `m1`. Anything in the manifest keyed on a member id must use ids read from the members payload (`/api/workspaces/:slug/members` → `members[].id`), never `me.memberId`.

**Warning signs:** a Members screenshot with two "Tanjim Islam" rows (you used a name that is not a seed member, or you captured the raw doc instead of the page); or a `/w/:slug/member/<me.memberId>` deep link landing on an empty profile.

### Pitfall 2: `page.goto(..., { waitUntil: 'load' })` times out on the app shell

**What goes wrong:** every navigation hangs for the full timeout and the run produces nothing.

**Why it happens** `[VERIFIED: empirical — first probe failed with `page.goto: Timeout 20000ms exceeded … waiting until "load"`]`: `index.html` links Google Fonts. In an offline or slow-DNS environment the `load` event never fires.

**How to avoid:** use `waitUntil: 'domcontentloaded'` **and** abort the font hosts at the context level *before* the first navigation:

```js
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
```

This also serves determinism: with the font hosts blocked, the app falls back to `ui-sans-serif` (`--font` in `src/styles/tokens.css:72` names Geist first, then the system stack), so glyph metrics are identical on every machine. **Trade-off:** the wiki shell's own CSS also requests Geist — its screenshots are of the *app*, not the wiki, so this only matters if the phase ever captures a wiki page. It does not (D-01/D-02 are app screens).

**Alternative if brand fidelity matters:** pre-warm the font cache once and let them load, accepting that the run then requires network. The research recommendation is to block them: a screenshot pipeline that fails offline is worse than one that renders in the fallback face.

### Pitfall 3: `boundingBox()` scrolls out from under a fixed overlay

**What goes wrong:** the red box lands above or below the control.

**Why it happens:** `boundingBox()` returns **main-frame-viewport** coordinates — it subtracts `scrollY`. A `position: fixed` SVG at `top: 0` uses the same origin, so the two agree *only while the scroll offset is unchanged between measuring and shooting*.

**How to avoid:** measure, mount, shoot with no intervening scroll; and assert `window.scrollY === 0` before measuring (the app's routed views set `.content`'s `scrollTop`, not the window, so `window.scrollY` is 0 on every route — `src/shell/render.js` scrolls `$('.content')`). If a target lives inside a scrolled container, `boundingBox()` still returns the right viewport rect, so no translation is needed; only *window* scroll breaks alignment.

**Warning signs:** the box is offset by exactly the amount you scrolled.

### Pitfall 4: The `.gitkeep` fence and the corpus fence fight each other

**What goes wrong:** the manifest fence is added, the assets are written, and `test/wiki-phase-gate.test.mjs:410` still fails because `docs/wiki/assets/` no longer holds *only* `.gitkeep`.

**Why it happens:** the fence is a deep-equal against `[]`. It must be **replaced**, not supplemented, in the same commit that first writes a PNG. A two-commit sequence (add assets, then fix the fence) leaves `npm test` red in between.

**How to avoid:** one atomic change — new fence + assets + corpus edits together. Also keep `.gitkeep`: `test/wiki-structure.test.mjs:51-55` asserts `docs/wiki/assets` **exists**, and a fresh clone with a fence but no PNGs must still pass that.

**Warning signs:** `assets dir must hold only .gitkeep, found: projects-and-views.png`.

### Pitfall 5: `/wiki/assets/*` is flat-only — a subdirectory 404s

**What goes wrong:** per-language layout (`assets/en/…`) works locally in a markdown preview but every image is a broken link in the wiki.

**Why it happens** `[VERIFIED: server.js:14151-14168]`:

```js
if (rel.includes('/') || rel.includes('\\') || rel.includes('\0')) return notFound(res);
```

The route decodes the path after `/wiki/assets/` and rejects **any** `/`. There is no nested lookup.

**How to avoid:** flat filenames derived from the slug (`projects-and-views.png`). This closes the CONTEXT.md discretion item "flat vs per-language subdirs" — it is flat, and the FR page points at the same English-UI image (which is exactly what D-07 documents).

**Warning signs:** `GET /wiki/assets/en/projects-and-views.png` → 404 while the file exists on disk.

### Pitfall 6: The webhook fixture must target a project **id**, not a key

**What goes wrong:** `POST /api/workspaces/:slug/projects/WEB/webhooks` returns **404 `projectNotFound`** even though the project exists and the caller is owner.

**Why it happens** `[VERIFIED: empirical — probe6 returned `"webhookCreate": 404`; probe7 with `p1` returned `201`]`: `webhookProjectFor` (`server.js:8862-8867`) resolves through `docForClient(...)` and matches `p.id === projectId`. The route pattern accepts `[A-Za-z0-9_-]{1,64}` (so `WEB` passes the regex) but the lookup is by **id**.

**How to avoid:** create the hook against `p1` (or read the id from the workspace doc and use that). Same for any other fixture.

**Warning signs:** a 404 whose body says `Project not found` on a project you can see in the UI.

### Pitfall 7: The webhooks panel is a modal tab, not a route

**What goes wrong:** a `goto('/w/:slug/webhooks')` 404s, or a screenshot of project settings shows the General tab with no hook list.

**Why it happens** `[VERIFIED: src/overlays/modals.js:374-382 + src/actions/actions.js:1948-1954]`: the tab is `S.ui.settingsTab`, seeded by `A.settingsTab` from `el.dataset.v`, and the Webhooks tab **renders only when `canManage`**. The hook list is loaded lazily by `import('../overlays/webhooks-settings.js')` on first entry.

**How to avoid:** drive it with two clicks and wait for the lazy chunk:

```js
await page.locator('[data-a="editProject"]').first().click();
await page.waitForSelector('[data-v="webhooks"]', { timeout: 15000 });
await page.locator('[data-v="webhooks"]').first().click();
await page.waitForSelector('[data-in="whUrl"]', { timeout: 15000 });  // lazy chunk loaded
```

`[VERIFIED: empirical — probe6 `webhookSelectors: ["whSave"]` with `whUrl` present, shot 366 563 bytes]`.

**Warning signs:** the tab bar has two tabs instead of three (means `canManage` is false — wrong role), or the panel is empty (means `loadHooks()` has not resolved).

### Pitfall 8: `data-testid` does not exist in this codebase

**What goes wrong:** the manifest is written against `[data-testid="..."]` and every selector misses.

**Why it happens** `[VERIFIED: `grep -rn "data-testid" src/` → zero hits]`. The established vocabulary is `data-a` (action), `data-in` (input), `data-r` (route), `data-id`, `data-tab`, `data-v`, `data-sec`, plus element ids (`#pal-in`, `#wh-url`).

**How to avoid:** use the inventory in §Stable-selector inventory below. Where a control has no stable hook, prefer an accessible role/name query (`page.getByRole('button', { name: 'New project' })`) over a CSS-class selector — but note the UI is English in captures (D-07), so the name is stable.

### Pitfall 9: Timestamps make re-runs differ, and that is *acceptable* but must be documented

**What goes wrong:** two runs produce different PNG bytes and the reviewer wonders whether the pipeline is broken.

**Why it happens** `[VERIFIED: src/core/utils.js:150-153]`: `ago(ts)` formats a relative time, and `seed.js` builds every timestamp with `minsAgo(...)` / `dOff(...)` relative to `Date.now()` **at seed time**. So "2 hours ago" is stable in *wording* but the underlying instants differ; and the header clock/date renders today's date.

**How to avoid:** do **not** fight it with `page.clock.install()`. Faking `Date` inside the app would desynchronise the client from the server (the server's `now()` is real), and the seed's relative offsets are what make the demo data look alive. Instead:
- capture once and commit; re-runs are allowed to differ by the date strip only;
- if byte-stability ever becomes a requirement, `page.clock.setFixedTime()` at a date *before* the seed run is the lever — but that requires seeding with the same fake clock, which the script cannot do (seeding happens server-side at boot).

**Document it in the review record** so a future reviewer does not treat a diff as drift.

**Warning signs:** the "Last active" column and the relative dates differ between two runs — expected.

### Pitfall 10: `animations: 'disabled'` does not stop CSS transitions on the *overlay you inject after*

**What goes wrong:** the annotation boxes are captured mid-fade or with an opacity ramp.

**Why it happens:** `animations: 'disabled'` fast-forwards animations **at screenshot time**, and it applies to the whole page — so this is actually fine for the overlay too. The real risk is a *Web Animation* started by the overlay code itself. Don't animate the overlay: set final attribute values directly, no `transition`, no `animate()`.

**How to avoid:** mount the SVG with final attributes only. Keep `reducedMotion: 'reduce'` in the context as a second belt (`src/styles/*.css` honours it via media queries).

### Pitfall 11: `?tab=` in the URL is ignored — the project tab must be clicked

**What goes wrong:** `goto('/w/:slug/project/WEB?tab=overview')` renders the **board** anyway, and the screenshot annotates controls that are not on screen.

**Why it happens** `[VERIFIED: src/main.js:209-232 + `grep -n "location.search" src/main.js` → only the `sso` check at line 386]`: `applyDeepLink(rest)` splits `rest` into `[seg, key]` and calls `go('project', { id })` — no `tab` is read from the query string. `src/pages/project.js:44` then falls back to `S.ui.params.tab || 'board'`.

**How to avoid:** navigate to the project, then click the tab:

```js
await page.goto(`${BASE}/w/${slug}/project/WEB`, { waitUntil: 'domcontentloaded' });
await page.locator('[data-tab="overview"]').first().click();
```

Same shape for any other `data-tab` target.

**Warning signs:** the shot's h1 is right but the tab bar shows Board highlighted while your legend describes the Overview panel.

### Pitfall 12: The project key is not the project id

**What goes wrong:** `/w/:slug/project/p1` renders **"Project not found"** — a clean, plausible-looking error page that screenshots beautifully and says nothing.

**Why it happens** `[VERIFIED: empirical — probe3 captured `h1: "Project not found"` for `/project/p1`, 179 617 bytes; probe2 captured `h1: "Website Redesign"` for `/project/WEB`]`. The seed has both: `p1` is the **id**, `WEB` is the **key**. `applyDeepLink` matches on `key` (`src/main.js:214`: `find(data.projects || [], 'key')`).

**How to avoid:** manifest routes use **keys** (`WEB`, `MOB`, `MKT`, `LCH`, `DS`, `MW`); API fixture URLs use **ids** (`p1`). They are different namespaces and the swap fails silently in both directions.

**Warning signs:** a screenshot whose h1 is "Project not found" — the probe found three of these before the key/id mix-up was fixed.

## Code Examples

### Example 1: Full boot → auth → capture loop (the orchestrator's skeleton)

```js
/* Source: assembled from e2e/server.mjs (boot/guard/shutdown) and verified
   empirically in /tmp/opencode/shots-probe2.mjs + probe6.mjs */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { SHOTS, VIEWPORT } from './wiki-screenshots.manifest.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.WIKI_SHOTS_PORT || 4319);
const BASE = `http://127.0.0.1:${PORT}`;

/* 1. fail-closed build guard — verbatim shape of e2e/server.mjs:21-55 */
const manifestPath = path.join(ROOT, 'dist', '.vite', 'manifest.json');
const stampPath = path.join(ROOT, 'dist', '.vite', 'build-stamp.json');
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html')) || !fs.existsSync(manifestPath)) die('dist/ missing — run `npm run build`.');
const recompute = createHash('sha256').update(fs.readFileSync(manifestPath)).digest('hex');
let stamp = null;
try { stamp = JSON.parse(fs.readFileSync(stampPath, 'utf8')); } catch {}
if (!stamp || stamp.hash !== recompute) die('dist/ stale — run `npm run build`.');

/* 2. throwaway instance */
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-shots-'));
const child = spawn(process.execPath, ['server.js'], {
  cwd: ROOT,
  env: {
    ...process.env, PORT: String(PORT), HOST: '127.0.0.1',
    DATA_DIR: dataDir, DB_PATH: path.join(dataDir, 'projects.db'),
    ADMIN_EMAIL: 'hello@projectsstudio.com',
    ADMIN_PASSWORD: 'wiki-shots-not-a-secret',
    ADMIN_NAME: 'Tanjim Islam',
    MASTER_KEY: 'a'.repeat(64), TZ: 'UTC',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForHealth();
  const session = await login();                       // POST /api/auth/login
  const { slug, wsId, memberId } = await identity(session);  // GET /api/auth/me
  await createFixtures(session, slug, wsId);           // API key + webhook

  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: VIEWPORT.width, height: VIEWPORT.height },
    deviceScaleFactor: VIEWPORT.deviceScaleFactor,
    colorScheme: 'light',          // D-09 light theme
    locale: 'en-US',               // D-07 English UI
    timezoneId: 'UTC',
    reducedMotion: 'reduce',       // determinism
    serviceWorkers: 'block',       // determinism (verified option)
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());  // offline-safe + deterministic
  await ctx.addCookies([{ name: 'projects_session', value: session, domain: '127.0.0.1', path: '/' }]);

  const page = await ctx.newPage();
  for (const shot of SHOTS) {
    const route = shot.route.replace('{slug}', slug);
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 20000 });
    for (const step of shot.steps ?? []) {
      await page.locator(step.click).first().click();
      if (step.waitFor) await page.waitForSelector(step.waitFor, { timeout: 15000 });
    }
    if (shot.waitFor) await page.waitForSelector(shot.waitFor, { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);

    const boxes = [];
    for (const t of shot.targets) {
      const b = await page.locator(t.selector).first().boundingBox();
      if (!b) throw new Error(`${shot.slug}: target ${t.selector} not visible`);
      boxes.push({ ...b, n: t.n });
    }
    await mountOverlay(page, boxes);
    const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });  // 2880×1800
    await removeOverlay(page);
    fs.writeFileSync(path.join(ROOT, 'docs', 'wiki', 'assets', `${shot.slug}.png`), png);
    console.log(`${shot.slug}.png  ${(png.length / 1024).toFixed(0)} KB  2880×1800`);
  }
  await browser.close();
} finally {
  child.kill('SIGTERM');
  await new Promise(r => child.once('exit', r));
  fs.rmSync(dataDir, { recursive: true, force: true });
}
```

### Example 2: Login + identity (Node-side `fetch`)

```js
/* Source: verified in /tmp/opencode/probe7.mjs. No Origin header is sent, so
   sameOrigin() (server.js:6454-6459) passes without a proxy. */
async function login() {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!res.ok) throw new Error(`login failed: ${res.status}`);
  /* getSetCookie() returns the array form — never split on commas (Expires=). */
  const pair = res.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith('projects_session='));
  if (!pair) throw new Error('no projects_session cookie');
  return pair.split('=').slice(1).join('=');
}

async function identity(session) {
  const me = await (await fetch(`${BASE}/api/auth/me`, { headers: { cookie: `projects_session=${session}` } })).json();
  const w = me.user.workspaces[0];               // { id, slug, memberId, role }
  return { slug: w.slug, wsId: w.id, memberId: w.memberId };
}
```

### Example 3: The two fixtures (only where the seed lacks state)

```js
/* API key — verified 201 in probe6/probe7. Shape pinned by server.js:8715-8745
   and mcp.js:158-159 (API_KEY_DAYS = [30, 90, 365], scopes read|write). */
await fetch(`${BASE}/api/keys`, {
  method: 'POST',
  headers: { cookie, 'content-type': 'application/json' },
  body: JSON.stringify({ label: 'OpenCode — laptop', scope: 'write', days: 90, workspaceId: wsId }),
});

/* Webhook — verified 201 with project **id** `p1`; `WEB` returns 404 (Pitfall 6).
   Events must be a non-empty subset of WEBHOOK_EVENTS (src/core/webhook-events.js:33-42). */
await fetch(`${BASE}/api/workspaces/${slug}/projects/p1/webhooks`, {
  method: 'POST',
  headers: { cookie, 'content-type': 'application/json' },
  body: JSON.stringify({
    url: 'https://hooks.example.com/projects-studio',
    format: 'teams-adaptive',
    events: ['task.created', 'task.completed'],
  }),
});
```

`WEBHOOK_EVENTS`, verbatim `[VERIFIED: src/core/webhook-events.js:33-42]`:

```js
export const WEBHOOK_EVENTS = Object.freeze([
  'task.created', 'task.completed', 'task.assigned', 'task.deleted',
  'comment.added', 'due.reminder', 'project.completed', 'subtask.tree-changed',
]);
```

`WEBHOOK_FORMATS`, verbatim `[VERIFIED: server.js:4726]`:

```js
const WEBHOOK_FORMATS = ['teams-adaptive', 'teams-messagecard', 'raw-json'];
```

### Example 4: Asserting the overlay landed (cheap self-check)

```js
/* Source: the exact measurement from /tmp/opencode/probe8.mjs — a 44×44 clip
   grew 963 bytes when the overlay was mounted, and the full frame 1819. */
const without = await page.screenshot({ animations: 'disabled' });
await mountOverlay(page, boxes);
const withOverlay = await page.screenshot({ animations: 'disabled' });
if (withOverlay.equals(without)) throw new Error('overlay did not change a single pixel — nothing was drawn');
```

This turns "the box is invisible because the selector matched a 0×0 element" into a hard failure instead of a silent bad PNG.

## Screenshot Inventory & Stable Selectors

> D-01 and D-02 fix the *policy*; this section fixes the *list*, confirmed against the real screens. Every selector below was read in the source file named, and the resulting screen was captured during research (sizes are measured, not estimated).

### The eleven captures

| # | Wiki page slug | Route | State to establish | Targets (`selector` → what it is) | Measured PNG |
|---|----------------|-------|--------------------|-----------------------------------|--------------|
| 1 | `projects-and-views` | `/w/{slug}/project/WEB` | none (board is the default tab) | `[data-tab="board"]` the view tabs · `[data-a="editProject"]` project settings · `.kcard` a task card | 399 KB |
| 2 | `tasks` | `/w/{slug}/task/WEB-103` | drawer opens from the deep link | `.drawer` the task drawer · `[data-a="openTask"]` … | 424 KB |
| 3 | `settings` | `/w/{slug}/settings` | none (appearance is the default section) | `[data-sec="tfa"]` two-factor nav · `[data-sec="apikeys"]` API-keys nav · `[data-sec="templates"]` templates nav | 353 KB |
| 4 | `search-command-palette` | `/w/{slug}/projects` | `click '[data-a="openPalette"]'` | `#pal-in` the palette input · `.palette` the palette panel · `[data-a="openPalette"]` the toolbar entry *(before the click — see note)* | 390 KB |
| 5 | `templates` | `/w/{slug}/settings` | `click '[data-sec="templates"]'` | `[data-sec="templates"]` nav entry · the template cards | 281 KB |
| 6 | `members-roles` | `/w/{slug}/members` | none | `.perm-t tbody tr` a member row · `[data-a="set"][data-k="membersTab"]` the Members/Teams/Roles tabs · the "(you)" marker on row 1 | 356 KB (8 rows, verified) |
| 7 | `teams` | `/w/{slug}/teams` | none | `[data-r="team"]` a team card | 218 KB |
| 8 | `notifications-inbox` | `/w/{slug}/notifications` | none | `[data-a="markAllRead"]` · `[data-k="notifFilter"]` filter · `.nrow` a notification row | 394 KB |
| 9 | `deploy-webhooks` *(operator)* | `/w/{slug}/project/WEB` | `click '[data-a="editProject"]'` → `click '[data-v="webhooks"]'` → `waitFor '[data-in="whUrl"]'` | `[data-in="whUrl"]` URL field · `[data-a="whSave"]` save | 360 KB |
| 10 | `deploy-backups-restore` *(operator)* | `/w/{slug}/backup` | none | `[data-a="backupRunNow"]` run now · `[data-a="restoreUploadPick"]` upload restore | 252 KB |
| 11 | `mcp-connect-agent` *(operator)* | `/w/{slug}/settings` | `click '[data-sec="apikeys"]'` | `[data-a="apiKeyAskCreate"]` new key · `.perm-t tbody tr` the created key row | 277 KB |

**Total: ≈3.6 MB of PNG across 11 files** (measured sum of the eleven shots above, no overlay). Overlay ink adds 2–10 KB per image. That is the number to weigh against "commit binary assets to git".

**Note on #4:** the palette must be captured *open*, so `[data-a="openPalette"]` cannot be boxed in the same frame — it is behind the scrim. Either box the toolbar entry with a second, earlier frame (violates D-03), or drop it from the target list and annotate only the palette itself. **Recommendation:** annotate the palette (input, mode badge, result list) and describe the `Ctrl/Cmd + K` trigger in the legend text, which the page already teaches.

### Selector citations

| Selector | Source | Note |
|----------|--------|------|
| `[data-a="newProject"]` | `src/pages/projects.js:32` | Primary button on the projects list |
| `[data-a="openPalette"]` | `src/shell/layout.js:283` | The `.topsearch` button in the top bar |
| `#pal-in` / `.palette` | `src/overlays/palette.js:267-268` | Palette panel + input (`id="pal-in"`, `data-in="palQ"`) |
| `[data-a="editProject"]` | `src/pages/project.js:75` | The gear in the project header |
| `[data-tab="board"]` | `src/pages/project.js:83` | One per view tab; `data-tab` also carries `overview`/`files`/`activity` and `v:<viewId>` |
| `.kcard` / `[data-a="openTask"]` | `src/views/board.js:21` | `draggable`, `data-drag-card`, `data-id` |
| `.drawer` | `src/overlays/drawer.js:73` | `<aside class="drawer …" role="dialog" aria-labelledby="d-h">` |
| `[data-sec="apikeys"]` | `src/pages/settings.js:107` | Settings nav entry (`SET_NAV`, security group) |
| `[data-sec="tfa"]` | `src/pages/settings.js:105` | Settings nav entry |
| `[data-sec="templates"]` | `src/pages/settings.js:81` | Settings nav entry |
| `[data-a="apiKeyAskCreate"]` | `src/pages/settings.js:874` | Renders with a non-empty key list — create the fixture first (see note) |
| `[data-v="webhooks"]` | `src/overlays/modals.js:382` | Tab button; present only when `canManage` |
| `[data-in="whUrl"]` / `[data-a="whSave"]` | `src/overlays/webhooks-settings.js:147,151` | `id="wh-url"` |
| `[data-a="backupRunNow"]` | `src/pages/backup.js:96` | Gated by `canBackup` |
| `[data-a="restoreUploadPick"]` | `src/pages/backup.js:346` | Gated by `canRestore` — admin is owner, so both are true |
| `.perm-t tbody tr` | `src/pages/members.js:74` | Members table — 8 rows total, the operator merged onto `m1` (Pitfall 1) |
| `[data-r="team"]` | `src/pages/members.js:167` | Team cards in `teamsGrid()` |
| `[data-a="markAllRead"]` | `src/pages/notifications.js:26` | Disabled when nothing is unread |
| `[data-k="notifFilter"]` | `src/pages/notifications.js:24` | `data-v="all"` / `"unread"` |
| `.nrow` | `src/pages/notifications.js:37` | `data-a="openNotif"` |

**`[data-a="apiKeyAskCreate"]` render condition** `[VERIFIED: src/pages/settings.js:826-877 + probe6]`: with the fixture created, the shot showed `apikeyRows: 1` and `apikeyNewBtn: 1`, so the button renders alongside a non-empty list. Create the key **before** the capture or the panel renders the empty-state `settings.apikeys.off` row instead.

**Tasks page route** `[VERIFIED: src/main.js:209-230 + `urlForView` src/shell/render.js:134-146]`: the task drawer is addressed as `/w/{slug}/task/{key}` with the key `encodeURIComponent`d; `applyDeepLink` splits the remainder on `/` and looks the task up by `key`. `WEB-103` resolves (probe2 captured it: 433 712 bytes, h1 `Website Redesign`).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `fullPage: true` for docs screenshots | viewport shot + `deviceScaleFactor` | — | Full-page shots break fixed-position overlays and produce unbounded heights. |
| Post-process with `sharp`/`jimp` | In-page SVG overlay via `page.evaluate` | — | Zero dependencies (D-04) and coordinates come from the live DOM, so they cannot drift. |
| `waitForTimeout(2000)` before shooting | `animations: 'disabled'` + `reducedMotion: 'reduce'` + font-ready | Playwright 1.20+/1.65 | Removes the main flake source without a fixed sleep. |
| `page.screenshot()` at DPR 1 and upscale | `deviceScaleFactor: 2` at capture | — | Real retina pixels; the wiki content column is 736 CSS px wide, so a DPR-1 shot would be visibly soft. |
| Rasterising the legend into the image | `<figcaption>` with a real `<ol>` | D-05 | Translated, searchable (via `textFromHtml`), screen-reader accessible, editable without re-running. |

**Deprecated/outdated:**
- **`page.addScriptTag` for annotation injection** — blocked by this app's CSP (`script-src 'self'`), proven by probe. Never use it here.
- **`data-testid`** — does not exist in this codebase; the vocabulary is `data-a`/`data-in`/`data-r`/`data-sec`/`data-tab`/`data-v`/`data-id`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The FR pages should embed the **same** English-UI PNG as the EN page, not a duplicate file. D-07 says French pages display an English UI, which implies one file per slug, referenced from both languages. | Architecture Patterns / manifest | If wrong, the FR page gets a separate `fr/`-prefixed asset — but `/wiki/assets/*` is flat, so it would be `projects-and-views.fr.png`. Low risk, cheap to change (manifest key `lang` already exists). |
| A2 | ~3.6 MB of committed PNGs is acceptable for this repo. No budget was stated in CONTEXT.md. | Screenshot Inventory | If the owner wants smaller, WebP at `quality: 90` is 1.54 MB total — but D-11 names "the full-resolution PNG", so switching formats is an owner decision, not a research one. |
| A3 | Blocking `fonts.googleapis.com` / `fonts.gstatic.com` is acceptable, so captures render in the `ui-sans-serif` fallback rather than Geist. | Pitfall 2 | If brand fidelity in screenshots is required, the run needs network and loses offline reproducibility. Present both to the owner; the recommendation is to block. |
| A4 | The operator is the **seeded owner** (`hello@projectsstudio.com` / `Tanjim Islam`), so screenshots show one persona. | Pitfall 1 | If a distinct operator is preferred, a 9th member appears and the Members shot looks unseeded. Verified: the seeded identity renders as a single "(you)" row. |
| A5 | The third operator page is `mcp-connect-agent` (the API-keys screen), not `deploy-key-custody-totp` (whose content is env/CLI with no screen). | Screenshot Inventory | D-02 lists "API-key/TOTP surface" — if the owner meant the **TOTP** screen (`[data-sec="tfa"]`), swap the route and targets; `settings` already screenshots the TFA nav entry. |
| A6 | The legend is written as an **ordered list immediately after the image line**, and the renderer treats that adjacency as the caption. | Pattern 3 | If a page needs a legend separated from its image by a blank line, the block rule must also accept a blank-line gap. Low risk; the rule can be widened. |
| A7 | `npm run build` has been run before any capture run (the guard fails closed otherwise). | Pattern 1 | The script refuses with a named fix rather than producing bad shots — safe by construction. |

**If this table is not empty:** A1–A6 each need a one-line confirmation from the owner at plan time. A7 is enforced by the guard, not a decision.

## Open Questions

1. **Should the wiki `img` rule gain a `figure`-specific reset, or is the existing `border` on `.wiki-content img` enough?**
   - What we know: `src/wiki/wiki.css:351-355` already gives `img` a `max-width:100%`, `1px solid var(--border)` border and `var(--r)` radius. A `<figure>` wrapping an `<a>` wrapping that `img` inherits all of it.
   - What's unclear: whether the border should stay on the image (current look) or move to the figure. Cosmetic only.
   - Recommendation: keep the image border, add `figure { margin: 0 0 var(--s-5) }` and the `figcaption` rules. No image-rule change.

2. **Does the FR corpus need its own legend wording reviewed against the glossary before commit?**
   - What we know: `docs/i18n-fr-glossary.md` fixes register (vouvoiement), sentence case, and France conventions; it is the source of truth for `src/locales/fr.json`.
   - What's unclear: whether wiki prose is governed by the same glossary. It is UI vocabulary ("Tableau", "barre latérale"), so consistency argues yes.
   - Recommendation: reuse the glossary's terms for the 11 legends; the wiki prose already does.

3. **Is a `--check` mode needed (capture, compare bytes, exit non-zero on drift)?**
   - What we know: CONTEXT.md defers "a freshness e2e test" to Phase 137.
   - What's unclear: whether the *script* should still support `--check` without a test wrapping it.
   - Recommendation: no. Defer entirely; `--check` on timestamp-bearing pages would fail every day for reasons that are not drift.

4. **Port 4319 vs a free-port preflight.**
   - What we know: `server.js` binds `process.env.PORT` and logs that number, so an ephemeral port cannot be discovered from the log; `e2e` owns 4317.
   - What's unclear: whether CI or a developer machine will have 4319 occupied.
   - Recommendation: default 4319 with `WIKI_SHOTS_PORT` override, and a 300 ms `fetch('/api/health')` preflight that fails with "port 4319 already in use — set WIKI_SHOTS_PORT".

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | everything | ✓ | 24.21.0 | — (>= 24 required by the repo) |
| `@playwright/test` | capture | ✓ | 1.65.1 | — |
| Chromium (Playwright build) | capture | ✓ | `chromium-1255` cached | `npx playwright install chromium` |
| `dist/` build | app screens | ✓ | stamp verified (`stamp match: true`) | `npm run build` (guard names it) |
| Port 4319 | server | ✓ (probe used 4393–4399 successfully) | — | `WIKI_SHOTS_PORT` |
| Google Fonts (network) | none — blocked on purpose | ✗ | — | `ui-sans-serif` fallback (the recommendation) |
| `git` | nothing at run time | ✓ | — | — |

**Missing dependencies with no fallback:** none.

**Missing dependencies with fallback:** Google Fonts — deliberately unavailable; the fallback stack is the intended path (A3).

**Baseline suite state** `[VERIFIED: `npm test` run this session]`: `tests 3061 · pass 3029 · fail 0 · skipped 32 · duration 285.9 s`. This is the number WIKI-14's "existing suite stays green" is measured against.

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled**.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in) + `node:assert/strict` — no external runner |
| Config file | none — the glob `test/*.test.mjs` is the config (`package.json` `scripts.test`) |
| Quick run command | `node --test test/wiki-phase-gate.test.mjs` |
| Full suite command | `npm test` (= `node --test --test-concurrency=2 test/*.test.mjs`) |
| Baseline | 3061 tests · 3029 pass · 0 fail · 32 skipped `[VERIFIED: run this session]` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| WIKI-10 | The script exists, is wired to `npm run wiki:screenshots`, and is **absent from `npm test`** | unit (static) | `node --test test/wiki-screenshots.test.mjs` — assert `package.json` has the script key, and that `scripts.test` does not contain `screenshots` | ❌ Wave 0 |
| WIKI-10 | The manifest is pure data (no imports) so the test suite can load it without a browser | unit | same file — `import { SHOTS } from '../scripts/wiki-screenshots.manifest.mjs'` and assert `SHOTS.length === 11`, every entry has `slug`/`route`/`targets` | ❌ Wave 0 |
| WIKI-11 | `![alt](assets/x.png)` renders a `<figure>` with `<a href="/wiki/assets/x.png"><img …></a>` | unit | `node --test test/wiki-images.test.mjs` | ❌ Wave 0 |
| WIKI-11 | A `javascript:`/`data:`/`http:` image src never becomes an `<img src>`; the alt survives as escaped text | unit | same — mirrors the existing link-scheme test at `test/wiki-site.test.mjs:408-424` | ❌ Wave 0 |
| WIKI-11 | Alt text is HTML-escaped (hostile `![<img onerror>](…)` never reaches the DOM raw) | unit | same — mirrors `test/wiki-phase-gate.test.mjs:263-265` | ❌ Wave 0 |
| WIKI-11 | The numbered legend renders as `<ol>` inside `<figcaption>` and its text reaches `textFromHtml` (searchable) | unit | same | ❌ Wave 0 |
| WIKI-12 | Every manifest entry has a real PNG on disk (magic bytes), every PNG is claimed, every entry is referenced from **both** `en/` and `fr/` | unit (fence) | `node --test test/wiki-phase-gate.test.mjs` — replaces the `.gitkeep` fence | ⚠️ file exists, fence must be rewritten |
| WIKI-12 | Each rendered page's `<figure>` count matches its manifest entry and every `assets/…` reference resolves | unit (gate, rendered bytes) | same file's per-page loop (`test/wiki-phase-gate.test.mjs:141+`) | ⚠️ extend the loop |
| (regression) | `test/wiki-structure.test.mjs` still passes with images in the corpus | unit | `node --test test/wiki-structure.test.mjs` | ✅ exists |
| (regression) | `docs/wiki/assets/` still exists (`.gitkeep` retained) | unit | `node --test test/wiki-structure.test.mjs` (`:51-55`) | ✅ exists |
| (regression) | No new runtime dependency | unit | `test/wiki-phase-gate.test.mjs:419-423` (byte-equal vs HEAD) | ✅ exists |

**The screenshot run itself is not a test.** D-08 forbids it joining `npm test`; the manifest fence asserts the *artifacts*, never the capture. That is the whole reason the manifest is a separate importable module.

### Sampling Rate

- **Per task commit:** `node --test test/wiki-images.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` (~2 s)
- **Per wave merge:** `npm test` (~286 s)
- **Phase gate:** full suite green **and** one manual `npm run wiki:screenshots` run **and** the vision pass recorded before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `test/wiki-images.test.mjs` — renderer unit suite for the image block rule (7 cases above). No such file exists; `grep -n "!\[" test/*.mjs` returns nothing.
- [ ] `scripts/wiki-screenshots.manifest.mjs` — must exist and be import-safe (no `import { chromium }`, no `fs`) before the fence can import it.
- [ ] `test/wiki-phase-gate.test.mjs` — rewrite the `.gitkeep` fence (`:410-413`) into the four-assertion manifest fence, in the **same commit** as the first PNG.
- [ ] `src/wiki/wiki.css` — `figure`/`figcaption` rules; `grep -n "figure\|figcaption"` currently returns zero hits.
- [ ] No framework install needed — `node:test` is built in.

*(Not a gap: `docs/wiki/assets/.gitkeep` — keep it; `test/wiki-structure.test.mjs:51-55` requires the directory.)*

## Security Domain

> `security_enforcement` is absent from config → **enabled**.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | The script authenticates with `POST /api/auth/login` using an env-bootstrapped admin; the password is generated per run and lives only in the child's env. No credential is committed. |
| V3 Session Management | yes | The session cookie is read from `getSetCookie()` and injected into the Playwright context; it never leaves the process, is never logged, and dies with the throwaway instance. |
| V4 Access Control | yes | The operator is the workspace **owner** — required because the Webhooks tab renders only when `canManageProject()` and the backup console only when `canBackup`/`canRestore`. Using a lesser role silently produces empty screens (Pitfall 7). |
| V5 Input Validation | yes | **This is where the phase's real risk sits** (see below). |
| V6 Cryptography | no | No crypto is written by this phase. `MASTER_KEY` is a fixed 64-hex-char dummy used only to satisfy the TOTP-at-rest code path. `node:crypto` is used for the existing sha256 build-stamp check, unchanged. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| **XSS via image alt/src in the wiki renderer** | Tampering / Elevation | The renderer escapes **before** tagging (`escapeHtml` first, then token substitution — `wiki-md.js:74`). The image rule must follow the same order and must apply a **scheme whitelist** to the src, exactly as the link rule does at `:89-100`. An `![x](javascript:alert(1))` must render as dead text, never as `<img src>`. Also reject `data:` — `img-src 'self' data:` would otherwise permit an inline SVG payload. |
| **Path traversal through the src** | Tampering | The renderer only ever emits `/wiki/assets/<name>`; the server's own route rejects `/`, `\`, `\0` and re-checks `isPathContained` (`server.js:14151-14168`). The renderer must **not** pass a raw `../` through — normalise to a basename or reject. |
| **Secret leakage from the throwaway instance** | Information Disclosure | `MASTER_KEY` and `ADMIN_PASSWORD` are dummies generated in-process; the webhook fixture's `secret` (returned once by `POST …/webhooks`) must be **discarded**, never written into a PNG, a legend, or the console log. |
| **Screenshots capturing real data** | Information Disclosure | The `DATA_DIR` is a fresh `mkdtemp` and `SEED_DATA` is the app's own fictional corpus — `@projectsstudio.com` people, invented projects. `DB_PATH` is forced into the temp dir so an exported `DB_PATH` cannot pull in a real database (`e2e/server.mjs:62-63`). |
| **Committed binaries carrying metadata** | Information Disclosure | PNGs from `page.screenshot()` carry no EXIF (Chromium writes none). The vision-pass review record must not embed the operator password. |
| **A screenshot of a live 2FA screen** | Spoofing | Not captured: the `tfa` *nav entry* is boxed, not the TOTP enrolment QR. Never capture an actual secret-bearing surface — no API key plaintext (the create response returns it once; the list shows only the prefix), no webhook signing secret. |

**Renderer security note (the one new attack surface):** the image rule is the first place user-editable markdown can emit an `<img src>`. The wiki corpus is repo-owned, but `docs/wiki/**` is deliberately owner-editable at runtime (WIKI-04), so the renderer must be safe against a hostile page even though no hostile page exists today. Reuse the link rule's exact whitelist discipline; add `assets/` as the only allowed *relative* prefix.

## Sources

### Primary (HIGH confidence)

- **Playwright official docs via Context7** (`/websites/playwright_dev`) — `page.screenshot` options (`animations`, `caret`, `type`, `quality`, `scale`, `mask`), `locator.boundingBox()` semantics (main-frame viewport relative, scroll-affected), `browser.newContext` options (`deviceScaleFactor`, `viewport`, `reducedMotion`, `serviceWorkers`), `clock.install`, `page.addStyleTag`, `bypassCSP`.
- **Empirical probes run this session against the real app** — `/tmp/opencode/csp-probe.mjs`, `probe7.mjs`, `probe8.mjs`, `shots-probe2.mjs`, `probe6.mjs`. Each booted `server.js` on loopback with a fresh `DATA_DIR` and drove it with Playwright 1.65.1. Findings quoted verbatim in this document (CSP results, PNG dimensions and byte counts, member-id minting, webhook 404 vs 201, overlay pixel delta).
- **`npm test` full run this session** — `tests 3061 · pass 3029 · fail 0 · skipped 32 · duration 285 885 ms`.

### In-repo source read this session (HIGH confidence)

- `src/core/wiki-md.js` — full file (337 lines): `inlinePass` link rule at `:89-100`, `blocks()` at `:173-322`, `renderList` at `:157-171`, exports at `:326-337`.
- `src/core/wiki-site.js` — `textFromHtml` at `:148-159`, `headingsFromHtml` at `:161-170`, `buildSearchIndex` at `:174-188`, `renderPage` at `:198+`.
- `src/wiki/wiki.css` — `img` rule at `:351-355`; zero `figure`/`figcaption`.
- `server.js` — CSP at `:13872-13880`; `MIME` at `:13848-13868` (`.png`, `.webp`, `.gif`, `.md` present); `/wiki/assets/*` route at `:14151-14168`; `WIKI_ASSETS_DIR` at `:13998`; `ensureAdmin` at `:5188-5206`; `stampInstanceAdmin` at `:5211-5219`; `memberIdFor` at `:6227-6232`; `ensureMember` at `:6234-6251`; `webhookProjectFor` at `:8862-8867`; webhook POST at `:8869-8917`; `sameOrigin` at `:6454-6459`; `WEBHOOK_FORMATS` at `:4726`; `/api/keys` POST at `:8715-8745`.
- `src/core/webhook-events.js` — `WEBHOOK_EVENTS` at `:33-42`.
- `mcp.js` — `API_KEY_DAYS = [30, 90, 365]` at `:158`, `API_KEY_SCOPES = ['read','write']` at `:159`.
- `e2e/server.mjs` — boot/guard/shutdown at `:1-138` (guard `:21-55`, env `:57-98`).
- `src/pages/settings.js` — `SET_NAV` at `:61-105` (`templates` `:81`, `tfa` `:105`, `apikeys` `:107`), `pageSettings` at `:245-266`, `apikeys` case at `:828-877`, `apiKeyAskCreate` at `:874`.
- `src/overlays/modals.js` — tab resolution at `:374-382`.
- `src/actions/actions.js` — `A.settingsTab` at `:1948-1954`.
- `src/overlays/webhooks-settings.js` — `whUrl` at `:147`, `whSave` at `:151`.
- `src/pages/backup.js` — `backupRunNow` at `:96`, `restoreUploadPick` at `:346`.
- `src/pages/project.js` — tab default at `:44`, tab bar at `:83`, `editProject` at `:75`.
- `src/pages/projects.js` — `newProject` at `:32`.
- `src/pages/members.js` — members table at `:74`, team cards at `:167`.
- `src/pages/notifications.js` — `markAllRead` at `:26`, `notifFilter` at `:24`, `nrow` at `:37`.
- `src/overlays/palette.js` — `.palette` at `:267`, `#pal-in` at `:268`.
- `src/overlays/drawer.js` — `.drawer` at `:73`.
- `src/shell/layout.js` — `openPalette` at `:283`.
- `src/views/board.js` — `.kcard` + `openTask` at `:21`.
- `src/main.js` — `applyDeepLink` at `:209-232`; the only `location.search` read at `:386`.
- `src/shell/render.js` — `urlForView` at `:134-146`.
- `src/core/utils.js` — `ago` at `:150-152`, `minsAgo` at `:153`.
- `src/styles/tokens.css` — `--font` at `:72`, `--mono` at `:73`.
- `test/wiki-phase-gate.test.mjs` — `.gitkeep` fence at `:410-413`, deps fence at `:419-423`, hostile-title assertions at `:263-265`, per-page loop from `:141`.
- `test/wiki-structure.test.mjs` — scaffold test at `:51-55`.
- `test/wiki-site.test.mjs` — link-scheme whitelist at `:408-424`.
- `scripts/export-seed.mjs` — the `document`/`navigator` stub trick (not needed by this phase; the server seeds itself).
- `.planning/phases/136-screenshot-pipeline/136-CONTEXT.md`, `.planning/REQUIREMENTS.md:28-30`, `.planning/config.json`, `package.json`, `.prettierrc.json`, `.prettierignore`.
- `.planning/phases/135-wiki-site-at-wiki/135-UAT.md` — the review-record shape modelled for WIKI-12.

### Secondary (MEDIUM confidence)

- `docs/i18n-fr-glossary.md` — register (vouvoiement), sentence case, France date/number conventions; used to argue that wiki legends should follow the same vocabulary.
- `docs/wiki/en/*.md` — the 31-page corpus; read for front-matter shape, the blockquote usage (6 provenance notes), and the absence of any existing `![` image syntax.

### Tertiary (LOW confidence)

- None. Every claim in this document is either tool-verified, source-read this session, or explicitly listed in the Assumptions Log.

## Metadata

**Confidence breakdown:**

- **Standard stack: HIGH** — versions read from `node_modules` and `node -v`; `@playwright/test` 1.65.1 is already installed; no new dependency is proposed.
- **Architecture: HIGH** — the boot/seed/auth/fixture/capture chain was executed end-to-end five times against the real `server.js`, and the overlay's pixels were proven to reach the PNG by byte comparison.
- **Pitfalls: HIGH** — nine of the twelve were *encountered* during research (the `load`-event timeout, the `p1`-vs-`WEB` key mix-up, the webhook 404, the duplicate admin profile, the ignored `?tab=`), not theorised.
- **Renderer design: MEDIUM** — the block-rule shape is a recommendation; the constraint (must be block-level, not inline) is HIGH, but the exact regex and the "legend = adjacent ordered list" convention are design choices the planner may refine.

**Research date:** 2026-12-01
**Valid until:** 2026-12-31 (30 days for the Playwright API surface and the server's bootstrap/seed logic; the app's CSS/selectors are stable but a UI refactor could invalidate the selector inventory sooner — re-run `grep` on the selectors table if `src/pages/*` changes).






