---
phase: 136-screenshot-pipeline
reviewed_at: 2026-12-01T23:54:32Z
depth: standard
files_reviewed: 35
findings_critical: 1
findings_warning: 8
findings_info: 5
findings:
  critical: 1
  warning: 8
  info: 5
  total: 14
status: issues_found
files_reviewed_list:
  - src/core/wiki-md.js
  - src/wiki/wiki.css
  - scripts/wiki-screenshots.manifest.mjs
  - scripts/wiki-screenshots.mjs
  - scripts/wiki-screenshot-overlay.mjs
  - test/wiki-images.test.mjs
  - test/wiki-screenshots.test.mjs
  - test/wiki-screenshot-overlay.test.mjs
  - test/wiki-figures.test.mjs
  - test/wiki-phase-gate.test.mjs
  - package.json
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/en/deploy-key-custody-totp.md
  - docs/wiki/en/deploy-webhooks.md
  - docs/wiki/en/mcp-connect-agent.md
  - docs/wiki/en/members-roles.md
  - docs/wiki/en/notifications-inbox.md
  - docs/wiki/en/projects-and-views.md
  - docs/wiki/en/search-command-palette.md
  - docs/wiki/en/settings.md
  - docs/wiki/en/tasks.md
  - docs/wiki/en/teams.md
  - docs/wiki/en/templates.md
  - docs/wiki/fr/deploy-backups-restore.md
  - docs/wiki/fr/deploy-key-custody-totp.md
  - docs/wiki/fr/deploy-webhooks.md
  - docs/wiki/fr/mcp-connect-agent.md
  - docs/wiki/fr/members-roles.md
  - docs/wiki/fr/notifications-inbox.md
  - docs/wiki/fr/projects-and-views.md
  - docs/wiki/fr/search-command-palette.md
  - docs/wiki/fr/settings.md
  - docs/wiki/fr/tasks.md
  - docs/wiki/fr/teams.md
  - docs/wiki/fr/templates.md
---

# Phase 136: Code Review Report

**Reviewed:** 2026-12-01T23:54:32Z
**Depth:** standard
**Files Reviewed:** 35
**Status:** issues_found

## Summary

Phase 136 delivers four things: a `<figure>`/`<figcaption>` block rule plus an inline image rule in the wiki renderer (`src/core/wiki-md.js`), a pure-data capture manifest, a Playwright orchestrator that boots a throwaway instance and writes twelve annotated PNGs, and a CSP-safe SVG overlay measured from `boundingBox()`. The corpus work (24 pages, 12 EN + 12 FR) is consistent: every figure has an image line, a blank line, and an ordered legend whose item count matches the manifest's `targets.length`, and the manifest labels agree with the published legend sentences on all twelve pages.

The renderer work is the strongest part of the phase. The image whitelist in `imageSrc()` is genuinely closed: `IMG_NAME_RE` is `^`- and `$`-anchored, so `..`, `/`, `\`, `%`, query and fragment never survive; `.svg` is rejected; foreign schemes are rejected; alt text is escaped exactly once on both the block and the inline path. `mountOverlay` passes its payload through Playwright's structured serialisation and writes badge numbers with `textContent`, so there is no string-interpolation channel into the page at all — the `</script>` / quote-break-out class of bug is not present.

The capture orchestrator carries one real hazard and several robustness defects. The headline finding (BL-01) is that the "throwaway" instance inherits the operator's whole environment, and `DB_URL` — the one variable that redirects the app to Postgres — is not neutralised, so a `postgres://` value in the shell routes the capture run at a real database and `createFixtures()` writes into it. The remaining warnings are a rendering defect in the new inline image rule, a five-second process linger on every successful run, an incomplete port-squatter guard, and a set of test gaps where the suite would stay green if a guard were deleted.

Verified clean and not reported as findings: no `data-testid` anywhere in the manifest; zero hardcoded colours in the new `src/wiki/wiki.css` block; the out-of-frame target check is fail-closed (`overlayShapes` throws, `boundingBox() === null` throws, `waitForSelector` throws); no time-, locale-, network- or ordering-dependence in the new unit suites; the three new script modules lint clean (`npx eslint scripts/wiki-*.mjs` → 0 problems; the 27 repo errors are the pre-existing ones); full `npm test` → 3098 tests, 3066 pass, 0 fail, 32 skipped, matching the stated baseline.

---

## Critical Issues

### CR-01: The "throwaway" instance inherits `DB_URL` — a capture run can write into a real Postgres database

**File:** `scripts/wiki-screenshots.mjs:130-147` (env), consequence at `scripts/wiki-screenshots.mjs:295-305`

**What is wrong.** `spawnServer()` builds the child env as `{ ...process.env, PORT, HOST, DATA_DIR, DB_PATH, ADMIN_*, MASTER_KEY, TZ }`. The comment at `:136-138` states the intent precisely — "DB_PATH wins over DATA_DIR in server.js; force it so an exported DB_PATH in the operator's shell cannot pull in a real database (T-136-09)" — but the adjacent and *stronger* redirect is not neutralised. In `server.js:184-194`:

```js
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(DATA_DIR, 'projects.db'));
const DB_URL = process.env.DB_URL ? (() => { … return process.env.DB_URL; })() : '';
```

and `db-adapter.mjs:974` gives `DB_URL` priority over `DB_PATH`:

```js
const dbUrl = opts.dbUrl !== undefined ? opts.dbUrl : process.env.DB_URL;
if (dbUrl && dbUrl.startsWith('postgres://')) { … }
```

So forcing `DB_PATH` into the temp dir does nothing when `DB_URL` is set. Everything the script believes it is doing to a scratch SQLite file then happens to a live Postgres database instead.

**Why it matters.** This is not a cosmetic inheritance problem; it is the exact failure mode the surrounding comments claim to have closed:

1. `assertSeededWorkspace()` (`:269-284`) reads `GET /api/workspaces/{slug}` — it would validate *production* data and, if the production workspace happens to be seeded from the same `seed.json` (very common on a developer machine with a Postgres dev database), it passes.
2. `createFixtures()` (`:295-305`) then `POST`s an API key (`OpenCode — laptop`, write scope, 90 days) and a webhook (`https://hooks.example.com/…`) **into that database**. Two permanent rows in a real store, created by a command documented as safe to run.
3. The twelve PNGs are written to `docs/wiki/assets/` — the committed, published wiki — showing whatever the real database contains. The data-exposure path is the whole point of D-12's vision pass, and the vision pass would be reviewing production screenshots.

The risk is reachable from a shell that has `DB_URL` exported (the repo's own `docker-compose.yml` and the deploy docs set it for the app), and from `docker compose run app npm run wiki:screenshots`, where it is inherited unconditionally. The mitigation is one line, and its absence is a correctness hole in a control the file asserts it has.

**Fix.** Neutralise the variable the same way `DB_PATH` is neutralised, and stop spreading the whole environment:

```js
  /* DB_URL takes priority over DB_PATH in db-adapter.mjs:974 — an exported
     postgres:// URL would route the "throwaway" instance at a real database
     and createFixtures() would write two permanent rows into it. Empty string
     is falsy at server.js:188, so the SQLite path wins. */
  DB_URL: '',
```

The stronger fix is an allowlist instead of `{ ...process.env }`, so no future app-level variable (`STATIC_DIR`, `OIDC_ENABLED`, `SUPER_ACCESS`, `MAILER`, `WORKSPACE_CREATION`) can silently change a committed capture:

```js
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR,
  PORT: String(PORT),
  HOST,
  DATA_DIR: dataDir,
  DB_PATH: path.join(dataDir, 'projects.db'),
  DB_URL: '',
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_NAME,
  MASTER_KEY,
  TZ: 'UTC',
};
```

A preflight assertion that costs nothing and catches the container case: `if (process.env.DB_URL) die('DB_URL is set — unset it (or run with DB_URL=) so the capture cannot touch a real database.');` before the spawn.

---

## Warnings

### WR-01: Inline image alt text leaks a raw `\u0000N\u0000` token sentinel into the attribute

**File:** `src/core/wiki-md.js:89-93`

**What is wrong.** The inline image rule runs on text that has already been through the code/bold/italic passes, so the alt capture can contain a `keep()` sentinel. The sentinel is copied verbatim into the new `<img … alt="…">` token, and the final restore at `:109` is a single `String.replace` pass — it never rescans the string it just substituted. Measured:

```
renderMarkdown('See ![**bold** alt](assets/a.png) here.')
→ <p>See <img src="/wiki/assets/a.png" alt="\u00000\u0000 alt"> here.</p>

renderMarkdown('See ![`x` y](assets/a.png) here.')
→ <p>See <img src="/wiki/assets/a.png" alt="\u00000\u0000 y"> here.</p>
```

The browser replaces U+0000 with U+FFFD when parsing, so the published page renders `alt="�0� alt"` — visible garbage in the caption/alt, and an invalid character inside an HTML attribute. The same root cause already affects link text (`[**bold**](…)` → `<a …>\u00000\u0000</a>`, phase 135), but this phase adds a new surface to it.

**Why it matters.** It is a correctness bug on the exact path the phase introduced, and the fix is shared: a real markdown `![**Screenshot** of the board](assets/x.png)` is a plausible corpus input once the wiki becomes owner-editable, and it ships mojibake. It is *not* currently exploitable: tokens created before the image pass (`<code>`, `<strong>`, `<em>`) contain no quote, so the sentinel cannot break out of `alt="…"`; and the sentinel in a `href` (which *could* reference a quote-bearing `<img>` token) is never rescanned, so it stays literal garbage rather than injecting markup. Worth fixing before the token set grows.

**Fix.** Render alt text through a plain-text pass that strips markup and sentinels instead of reusing the tokenised string:

```js
const plainAlt = (s) => s.replace(/\u0000\d+\u0000/g, '').replace(/[`*_]/g, '');
s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, href) => {
  const src = imageSrc(href);
  const text = plainAlt(alt);
  if (!src) return keep('<span class="wiki-bad-link">' + text + '</span>');
  return keep('<img src="' + src + '" alt="' + text + '">');
});
```

and make the restore loop until stable (or restore from the inside out) so a nested token can never survive, which fixes the pre-existing link-text instance at the same time.

---

### WR-02: Every successful run lingers five seconds before exiting — an uncleared `setTimeout`

**File:** `scripts/wiki-screenshots.mjs:422`

**What is wrong.** `runCleanup()` bounds the browser close with `Promise.race([runtime.browser.close().catch(() => {}), delay(5000)])`. `delay()` is `new Promise(r => setTimeout(r, ms))` (`:67`) with no `clearTimeout` and no `unref`. `Promise.race` settles when the *first* promise settles, but the loser's timer stays live and keeps the event loop open. On the normal path (`finally { await cleanup(); }` at `:587-588`, then module evaluation ends) Node has nothing left to do except wait out that timer, so the process sits idle for five seconds after printing `captured 12/12 …`.

**Why it matters.** The script's own header sells it as a one-command pipeline. A five-second silent hang at the end reads as a stuck process to the operator and to CI, and it is trivially avoided. Note the contrast with `stopServer()` (`:180-196`), where the same pattern is done correctly: `done()` calls `clearTimeout(timer)`, so that path does not linger.

**Fix.**

```js
  if (runtime.browser) {
    const browser = runtime.browser;
    let timer;
    try {
      await Promise.race([
        browser.close().catch(() => {}),
        new Promise(resolve => { timer = setTimeout(resolve, 5000); }),
      ]);
    } catch {
      /* nothing to close */
    } finally {
      clearTimeout(timer);
    }
    runtime.browser = null;
  }
```

(`timer.unref()` alone would also work, but then the comment's intent — "must keep the process alive until the child is gone" — is lost for the sibling case; clearing is unambiguous.)

---

### WR-03: The port-squatter guard is a 300 ms HTTP probe with no proof the child owns the port

**File:** `scripts/wiki-screenshots.mjs:96-105` and `:157-171`

**What is wrong.** `assertPortFree()` issues one `GET /api/health` with `AbortSignal.timeout(300)` and treats *any* failure — refused, timed out, reset — as "the port is ours". A listener that answers in 350 ms (loaded machine, cold JIT, a Postgres-backed instance doing its first request) is therefore classified as free. `spawn()` then fails to bind and the child exits, but `waitForHealth()` polls `${BASE}/api/health` with no reference to `runtime.child`, so it happily gets `res.ok` from the *foreign* server and the run proceeds: `login()` at `:222-228` POSTs `ADMIN_EMAIL` + `ADMIN_PASSWORD` to a server this process did not start. That is verbatim the threat the comment at `:93-95` claims to close ("never talk to a server this process did not start", T-136-07). The same missing check makes a genuinely crashed child cost a full 60 s before the log dump.

**Why it matters.** The blast radius is limited — the password is per-run and random, and the leaked cookie is worthless without the matching password — so this is not CR-01's class of problem. But the guard is the *only* control standing between a capture run and whatever else is on 4319, and it is a best-effort heuristic presented as a closed check. It also fails in the confusing direction: a squatter that is the same app answers `/api/health` 200 and the run gets 60 s of polling followed by an authentication error rather than "port 4319 already in use".

**Fix.** Probe by *binding* rather than by asking, and fail fast when the child dies:

```js
import net from 'node:net';

async function assertPortFree() {
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', (err) =>
      reject(new Error(`port ${PORT} already in use (${err.code}) — set WIKI_SHOTS_PORT`)),
    );
    probe.listen({ host: HOST, port: PORT, exclusive: true }, () => probe.close(resolve));
  });
}
```

and inside `waitForHealth(logs)`:

```js
  while (Date.now() < deadline) {
    if (runtime.child?.exitCode !== null) {
      throw new Error(`the instance exited with code ${runtime.child.exitCode} before answering /api/health`);
    }
    …
  }
```

The bind probe still leaves a TOCTOU window between close and spawn, but it shrinks it from "an HTTP round trip with a 300 ms budget" to microseconds, and the exit check makes the foreign-server outcome impossible once the child dies.

---

### WR-04: The locality guard's clip contains no box ink — it only overlaps one badge corner by 8 px

**File:** `scripts/wiki-screenshots.mjs:370-382`

**What is wrong.** `const clip = { x: boxes[0].x, y: boxes[0].y, width: boxes[0].width, height: boxes[0].height }` is the *unpadded* first target. The overlay draws every box at `rect = box - OVERLAY_PAD` (`scripts/wiki-screenshot-overlay.mjs:84`), and the strokes are centred on that path: the 2.5 px red line spans `[box.x-4.25, box.x-1.75]` and the 5 px halo spans `[box.x-5.5, box.x-0.5]` — **entirely outside** the clip on every edge. The only overlay ink that can land inside the clip is the badge circle, which is centred at `rect.x = box.x-3` with radius 11, so it straddles the clip boundary by exactly 8 px in each axis (verified for corner, centre and both edge cases: `box(0,0) → cx 11` vs clip `x 0`; `box(1430,10) → cx 1427` vs clip `x 1430`).

**Why it matters.** The guard works today, but its sensitivity rests on a single 8×8 px corner of one shape. Any future change to badge placement — moving it to the top-right, drawing it outside the box, drawing it *after* a border-radius change, or clamping it further at the right edge — silently removes the only pixel evidence that the annotation landed on the right control, and the whole-buffer comparison would still pass on any unrelated repaint. That is the "picture that looks annotated and teaches nothing" failure the check exists to prevent. The test at `test/wiki-screenshot-overlay.test.mjs:124-133` proves the guard's *logic* but cannot notice this.

**Fix.** Clip to the padded rect, so the box outline itself is inside the crop, and use the badge's own region as the second probe:

```js
  const rect0 = shapes.rects[0];
  const clip = { x: Math.max(0, rect0.x), y: Math.max(0, rect0.y), width: rect0.w, height: rect0.h };
```

then keep the existing `clipBefore`/`clipAfter` comparison — the red and white strokes now occupy the clip's full perimeter, so the guard no longer depends on the badge. (Cheap belt-and-braces: also assert `await page.locator('[data-shot-overlay] rect').count() === shapes.rects.length * 2` between mount and the screenshot, which fails closed on an empty payload without any pixel work.)

---

### WR-05: The badge-clamp test asserts the *unclamped* value and never exercises the `cy` clamp

**File:** `test/wiki-screenshot-overlay.test.mjs:36-52`

**What is wrong.** The test is named "a badge past the right/bottom edge clamps to width-11 / height-11" but its only assertion is

```js
assert.deepEqual(badges, [{ cx: 1397, cy: 857, n: 1 }], 'clamped to width-11 / height-11');
```

`width - BADGE_RADIUS` is 1429 and `height - BADGE_RADIUS` is 889; 1397 and 857 are the raw `rect.x`/`rect.y` values, i.e. the clamp **did not engage**. The later `forced` case (`box(1437, 10, 2, 2)`) does force the `cx` clamp, but nothing anywhere in the file forces `cy`: to reach `rect.y > 889` you need `box.y > 892`, and the deepest box used is `box(1400, 860, …) → rect.y 857`.

**Why it matters.** Deleting the `cy` half of `overlayShapes`'s clamp (`Math.min(Math.max(rect.y, BADGE_RADIUS), viewport.height - BADGE_RADIUS)` → `rect.y`) leaves all 37 overlay tests green, and the consequence is a badge clipped off the bottom of a committed PNG. The assertion label also actively misleads a reader into believing both axes are covered.

**Fix.**

```js
test('overlay geometry: a badge past the right/bottom edge clamps to width-11 / height-11', () => {
  /* Force BOTH clamps: rect top-left past width-11 / height-11. */
  const forced = overlayShapes([box(1437, 893, 2, 2)], VIEWPORT);
  assert.deepEqual(forced.badges, [{ cx: VIEWPORT.width - 11, cy: VIEWPORT.height - 11, n: 1 }]);

  /* A rect corner that is still in frame is used as-is, not clamped. */
  const inside = overlayShapes([box(1400, 860, 40, 40)], VIEWPORT);
  assert.deepEqual(inside.badges, [{ cx: 1397, cy: 857, n: 1 }], 'no clamp while the corner is in frame');
});
```

---

### WR-06: The asset fence proves a PNG's header, not that it has content

**File:** `test/wiki-phase-gate.test.mjs:421-447`

**What is wrong.** The replacement fence checks signature (`:436`), `png.length > 24` (`:435`), IHDR width/height (`:438-439`), exact slug coverage (`:443-446`) and a total size ceiling (`:447`). Nothing checks that a pixel was ever drawn. A pure white 2880×1800 PNG — the output of a capture that loaded a blank page, or of a re-shot run whose `waitFor` matched a skeleton — is ~8 KB, passes `png.length > 24`, passes the dimensions, passes coverage, and passes the 8 MB total ceiling. The only thing standing between that and `main` is `assertOverlayDrew()`, which runs *during* capture and leaves no trace in the committed artefact.

**Why it matters.** The fence is the durable, machine-checkable half of WIKI-12 — the part that is supposed to catch a bad re-shot months later, after the vision pass is a memory. As written it cannot distinguish a screenshot from a blank canvas. The committed files are 229-438 KB each, so a floor has three orders of magnitude of headroom.

**Fix.** Add a content floor per file (and keep the ceiling):

```js
    assert.ok(
      png.length > 60 * 1024,
      `${shot.slug}.png is only ${(png.length / 1024).toFixed(0)} KB — a 2880×1800 capture of a real screen is ≥200 KB; this looks blank or truncated`,
    );
```

A stronger, still dependency-free check: assert the IDAT payload is not a single repeated run by requiring at least two distinct bytes in the first 4 KB of compressed data, or simply pin a per-slug minimum derived from the committed sizes.

---

### WR-07: `targets[].label` is dead data — nothing compares it to the legend it claims to mirror

**File:** `scripts/wiki-screenshots.manifest.mjs:20-21`; test gap at `test/wiki-figures.test.mjs:113-125`

**What is wrong.** The manifest header says `label` is the "legend number in the corpus (D-05)", and every entry carries one. `scripts/wiki-screenshots.mjs` never reads it (the only `label` in the file is the fixture API key's own label at `:296`), and `test/wiki-screenshots.test.mjs:93` only asserts it is non-empty. `test/wiki-figures.test.mjs` — whose header claims to pin "corpus markdown ↔ the manifest's targets[].n ↔ the committed asset" — asserts arity (`counts[lang] === shot.targets.length`) and FR/EN parity, but never that legend item *n* says what `targets[n-1].label` says.

**Why it matters.** The failure the suite says it prevents is spelled out at `test/wiki-figures.test.mjs:10`: *"the PNG shows box 3 labelled 'Save' while the caption says 'History'"*. That exact failure passes: swap two legend sentences in `docs/wiki/en/templates.md` and every test stays green, because the manifest labels are never consulted. The correspondence was established once by hand in `136-VISUAL-REVIEW.md` (which is excellent work) but it is not a regression guard. The labels currently agree with the corpus — I checked all twelve — so this is a coverage gap, not a live defect.

**Fix.** In `test/wiki-figures.test.mjs`, for English only (French legends are translated), assert that the legend item's leading words match the manifest label's leading words:

```js
test('legend text tracks the manifest label, item by item (EN)', () => {
  for (const shot of SHOTS) {
    const label = `en/${shot.slug}`;
    const items = legendItems(figcaptionOf(onlyFigure(renderPageBody('en', shot.slug), label), label));
    shot.targets.forEach((target, i) => {
      const head = target.label.split(/[ —-]+/)[0].toLowerCase();
      assert.ok(
        textFromHtml(items[i]).toLowerCase().includes(head),
        `${label} #${target.n}: legend says "${textFromHtml(items[i]).slice(0, 60)}" but the manifest label leads with "${head}"`,
      );
    });
  }
});
```

If that proves too brittle for editorial rewriting, the alternative is to delete `label` from the manifest so no reader believes it is enforced.

---

### WR-08: Nothing proves `capture()` still calls its guards — deleting `assertPng` or `assertOverlayDrew` leaves the suite green

**File:** `scripts/wiki-screenshots.mjs:363-385`

**What is wrong.** The guards that make a bad capture impossible are all *call sites*: `overlayShapes` (`:369`), `mountOverlay` (`:373`), `assertOverlayDrew` (`:382`), `assertPng` (`:383`), the `window.scrollY === 0` check (`:357-358`), the null-`boundingBox` throw (`:366`) and the empty-`targets` throw (`:359`). The pure halves are tested; the wiring is not, and cannot be, because the module imports Playwright at load time. Remove any of those lines and `npm test` still reports 3066/3066.

**Why it matters.** This is the "test passes with the feature removed" case in its purest form. `assertPng` in particular is a pure function with zero coverage — a wrong constant there would let a mis-sized capture through, and the phase-gate fence would not notice because it reads the committed files independently.

**Fix.** Move the two pure helpers into the import-free overlay module (or a new `scripts/wiki-screenshot-pure.mjs`) and test them directly:

```js
// scripts/wiki-screenshot-overlay.mjs — already import-free
export function assertPng(buffer, viewport) { … }
```

with `test/wiki-screenshot-overlay.test.mjs` covering a non-PNG buffer, a 1440×900 buffer at DPR 2, and a wrong-size buffer. For the wiring itself, add a source-shape assertion in the same style the manifest purity test already uses:

```js
test('the capture loop wires every guard', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'wiki-screenshots.mjs'), 'utf8');
  for (const call of ['overlayShapes(', 'mountOverlay(', 'removeOverlay(', 'assertOverlayDrew(', 'assertPng(']) {
    assert.ok(src.includes(call), `capture() must still call ${call}`);
  }
});
```

---

## Info

### IN-01: The image-name whitelist is case-insensitive although the contract says kebab-case

**File:** `src/core/wiki-md.js:158`

`IMG_NAME_RE = /^[a-z0-9][a-z0-9-]*\.(png|webp|jpe?g|gif)$/i` carries the `i` flag, so `assets/Board.PNG` and `assets/x.Jpg` are accepted even though the comment at `:161-162` promises "a flat kebab-case basename". On a case-sensitive filesystem the result is `/wiki/assets/Board.PNG` → 404 → a broken image in the page, where the dead-link path would at least have been visible text. (The `i` flag without `u` also admits Unicode case-fold characters such as `ſ` (U+017F) and `K` (U+212A); all of them dead-end at a 404 — there is no traversal consequence, since the server route does its own containment check.)

**Fix.** Drop the `i` flag, or widen the character class to `[a-zA-Z0-9]` if mixed case is genuinely wanted; either way make the comment and the regex agree.

### IN-02: The block path and the inline path render the same alt text differently

**File:** `src/core/wiki-md.js:360` vs `:92`

The block rule uses the raw alt (`![**bold** alt](assets/a.png)` → `alt="**bold** alt"`), the inline rule uses the tokenised alt (`alt="\u00000\u0000 alt"`, see WR-01). Neither is right. **Fix:** route both through the same plain-text helper so one source line renders identically wherever it sits.

### IN-03: `var(--fs-sm)` without the file's fallback convention

**File:** `src/wiki/wiki.css:370`

Every other `--fs-sm` use in this stylesheet is `var(--fs-sm, 13px)` (`:69, :73, :115, :193, :272, :299, :385, :427`); the new `figcaption` rule omits the fallback. The token is defined (`src/styles/tokens.css:76`, `12.5px`) and `/wiki/tokens.css` is loaded first, so this is cosmetic — but the sibling fallback is itself wrong (`13px` vs the real `12.5px`), so the convention is worth fixing rather than copying. **Fix:** use `var(--fs-sm, 12.5px)` in the new rule, or drop the fallbacks everywhere.

### IN-04: An alt containing `]` silently degrades the whole image to literal markdown

**File:** `src/core/wiki-md.js:157` and `:89`

`![a [b] c](assets/x.png)` matches neither `IMG_RE` (`([^\]]*)` stops at the first `]`) nor the inline regex, so the page publishes the raw source text `![a [b] c](assets/x.png)` — worse than the visible `wiki-bad-link` fallback used for a rejected *source*. Bracket-bearing alt text ("`[Beta]` board view") is plausible prose. **Fix:** either accept a nested-bracket alt (`((?:[^\[\]]|\[[^\]]*\])*)`) or add a corpus lint that rejects `![` lines which do not render as a figure.

### IN-05: Two of the three fences derive their expected set from the manifest they are guarding

**File:** `test/wiki-phase-gate.test.mjs:443-446`, `test/wiki-figures.test.mjs:32`

Both build their expected slug list from `SHOTS`, so a manifest edit that drops a capture weakens them in lockstep. The triangle still holds because `test/wiki-screenshots.test.mjs:19-32` pins the twelve slugs as an explicit literal, but that single array is now load-bearing for three suites. **Fix:** none required; note it so the literal is never "cleaned up" into a derived value.

---

## Verdict

**Not ready to ship as-is — one blocker.**

CR-01 must be fixed before this phase is called done: a command whose entire premise is "it never touches a developer database" routes at `DB_URL` and creates two permanent rows plus a set of screenshots of real data when that variable is set. The fix is one line plus an optional allowlist, and the reasoning in the file's own comment already anticipated the class of bug.

Everything else is quality work that is one notch short of its own claims. The renderer whitelist and escaping are genuinely sound (the one defect, WR-01, is a rendering bug on a path the tests skip, not an injection). The overlay injection is clean. The fail-closed checks the plan required — out-of-frame target, null `boundingBox`, missing selector, unchanged pixels — are all implemented and genuinely throw, though WR-04 shows the locality probe rests on a thinner reed than its comment implies.

The test suite is the weakest link: WR-05 (a clamp with no test), WR-06 (a fence that cannot tell a screenshot from a blank canvas), WR-07 (a documented invariant that is never compared) and WR-08 (guards whose call sites are untested) are four independent places where the suite would stay green through a real regression. Each is a few lines to close.

Suggested order: CR-01 → WR-02 (five-second hang, trivial) → WR-01 → WR-03 → WR-05/WR-06/WR-07/WR-08 → WR-04 → INFO items.

---

_Reviewed: 2026-12-01T23:54:32Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
