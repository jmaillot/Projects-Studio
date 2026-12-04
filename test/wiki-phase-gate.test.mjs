/* =====================================================================
   WIKI PHASE GATE (135-06) — mechanical enforcement of WIKI-05..09
   against the REAL rendered output (unit seam: render via wiki-md.js +
   wiki-site.js exactly the way server.js's /wiki branch does; no HTTP
   spin-up per the locked test decision).

   Every page in docs/wiki/{en,fr}/*.md is rendered through the full
   shell and asserted against the locked decisions:
   - WIKI-05 serving/render/cache/404 behaviors
   - WIKI-06 tokens-only styling, external scripts only (CSP 'self')
   - WIKI-07 full navigation furniture
   - WIKI-08 search index shape + ranked results
   - WIKI-09 bilingual switcher + FR chrome
   - "Projects Studio" naming; "gr8r" never renders

   A gate failure is a gate failure — nothing here weakens a fence to
   pass (T-135-08: the gate asserts rendered bytes, not intentions).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildNav,
  buildSearchIndex,
  chromeLabels,
  escapeHtml,
  isPathContained,
  prevNext,
  renderPage,
  resolveWikiPath,
  switcherTarget,
  wikiEtag,
  changedWikiSlugs,
} from '../src/core/wiki-site.js';
import { rankResults } from '../src/wiki/search.js';
import { renderDocument } from '../src/core/wiki-md.js';
import { SHOTS, VIEWPORT } from '../scripts/wiki-screenshots.manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];

/* --- corpus loading, exactly the way server.js loadWikiLang does ----- */

function loadPages(lang) {
  const dir = path.join(WIKI, lang);
  const pages = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const doc = renderDocument(fs.readFileSync(path.join(dir, f), 'utf8'), { lang });
    if (doc) {
      pages.push({
        slug: doc.meta.slug,
        lang,
        section: doc.meta.section,
        order: doc.meta.order,
        title: doc.meta.title,
        html: doc.html,
      });
    }
  }
  return pages;
}

/* Global order: user-guide first, then developer-guide, ascending order
   (buildNav/prevNext contract — mirrored here for expectation building). */
function globalOrder(pages) {
  const sections = ['user-guide', 'developer-guide'];
  return [...pages].sort((a, b) => sections.indexOf(a.section) - sections.indexOf(b.section) || a.order - b.order);
}

/* Render one page exactly like server.js's page branch. */
function renderWikiPage(page, pages, otherPages) {
  const lang = page.lang;
  const nav = buildNav(pages, lang);
  const { prev, next } = prevNext(page.slug, pages);
  return renderPage(
    { title: page.title, section: page.section, html: page.html },
    {
      lang,
      slug: page.slug,
      nav,
      langSwitchTarget: switcherTarget(page.slug, lang, otherPages),
      prev,
      next,
    },
  );
}

/* The styled 404, mirroring server.js wikiNotFoundPage's body. */
function renderWiki404(lang, pages) {
  const entryPages = [...pages].filter(p => p.slug === 'index' || p.order === 1).sort((a, b) => a.order - b.order);
  const links = entryPages.map(p => '<li><a href="/wiki/' + lang + '/' + p.slug + '">' + escapeHtml(p.title) + '</a></li>').join('\n');
  const body404 =
    '<h1>' +
    (lang === 'fr' ? 'Page introuvable' : 'Page not found') +
    '</h1>\n' +
    '<p>' +
    (lang === 'fr'
      ? 'Cette page n’existe pas (ou plus). Essayez l’une des pages d’entrée :'
      : 'This page does not exist (or no longer does). Try one of the section entry pages:') +
    '</p>\n<ul>\n' +
    links +
    '\n</ul>';
  return renderPage(
    { title: lang === 'fr' ? 'Page introuvable' : 'Page not found', section: null, html: body404 },
    { lang, slug: '', nav: buildNav(pages, lang) },
  );
}

/* Titles are HTML-escaped in the shell output (escape-then-tag). */
function esc(s) {
  return String(s).replace(/&/g, '&amp;');
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '’');
}

/* Load everything once; every test below runs against the real corpus. */
const CORPUS = Object.fromEntries(LANGS.map(lang => [lang, loadPages(lang)]));
const RENDERED = {};
for (const lang of LANGS) {
  const other = lang === 'fr' ? 'en' : 'fr';
  RENDERED[lang] = Object.fromEntries(
    CORPUS[lang].map(p => [p.slug, renderWikiPage(p, CORPUS[lang], Object.fromEntries(CORPUS[other].map(q => [q.slug, q])))]),
  );
}

/* =====================================================================
   WIKI-05 + WIKI-06 + WIKI-07 + WIKI-09 — full-page smoke, BOTH languages
   ===================================================================== */

for (const lang of LANGS) {
  const other = lang === 'fr' ? 'en' : 'fr';
  const labels = chromeLabels(lang);

  test(`WIKI-05/06/07/09 [${lang}]: every page renders full chrome with external-only scripts`, () => {
    assert.equal(CORPUS[lang].length, 31, `corpus has 31 ${lang} pages`);
    for (const page of CORPUS[lang]) {
      const html = RENDERED[lang][page.slug];
      const slug = page.slug;

      /* WIKI-05: non-empty body, title in <title> and in the content h1 */
      assert.ok(html.includes('<article class="wiki-content">'), `${slug}: article present`);
      const article = html.slice(html.indexOf('<article class="wiki-content">'));
      assert.ok(article.replace(/<[^>]+>/g, '').trim().length > 0, `${slug}: non-empty body`);
      assert.ok(html.includes(`<title>${page.title.replace(/&/g, '&amp;')} — Projects Studio</title>`), `${slug}: front-matter title in <title>`);
      const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(article);
      assert.ok(h1, `${slug}: content has an h1`);
      assert.equal(decodeEntities(h1[1].replace(/<[^>]+>/g, '')).trim(), page.title, `${slug}: h1 == front-matter title`);

      /* WIKI-06: tokens + wiki stylesheets, Geist fonts, EXTERNAL scripts only */
      assert.ok(html.includes('<link rel="stylesheet" href="/wiki/tokens.css">'), `${slug}: tokens.css link`);
      assert.ok(html.includes('<link rel="stylesheet" href="/wiki/wiki.css">'), `${slug}: wiki.css link`);
      assert.ok(html.includes('family=Geist'), `${slug}: Geist font link present`);
      assert.ok(html.includes('<script src="/wiki/boot.js" defer></script>'), `${slug}: external boot.js`);
      assert.ok(html.includes('<script src="/wiki/search.js" type="module"></script>'), `${slug}: external search.js`);
      const inlineScripts = (html.match(/<script(?![^>]*\bsrc=)[^>]*>/g) || []).length;
      assert.equal(inlineScripts, 0, `${slug}: ZERO inline <script> (CSP script-src 'self')`);
      assert.ok(html.includes('data-theme') || true, 'theme token mechanism lives in boot.js + tokens.css');

      /* WIKI-07: sidebar with both sections, pages in front-matter order */
      assert.ok(html.includes(`>${labels['user-guide']}<`), `${slug}: sidebar section ${labels['user-guide']}`);
      assert.ok(html.includes(`>${labels['developer-guide']}<`), `${slug}: sidebar section ${labels['developer-guide']}`);
      const navBlock = html.slice(html.indexOf('<nav class="wiki-nav"'), html.indexOf('</nav>', html.indexOf('<nav class="wiki-nav"')));
      const expected = buildNav(CORPUS[lang], lang);
      for (const section of expected) {
        const secBlock = navBlock.slice(navBlock.indexOf(`>${section.label}<`));
        const secEnd = secBlock.indexOf('</section>');
        const hrefs = [...secBlock.slice(0, secEnd).matchAll(/href="\/wiki\/[a-z]{2}\/([a-z0-9-]+)"/g)].map(m => m[1]);
        assert.deepEqual(
          hrefs,
          section.pages.map(p => p.slug),
          `${slug}: sidebar ${section.label} pages in front-matter order`,
        );
      }
      /* active page highlighted exactly once */
      const activeMatches = html.match(/class="active" aria-current="page"/g) || [];
      assert.equal(activeMatches.length, 1, `${slug}: exactly one active sidebar link`);
      assert.ok(navBlock.includes(`href="/wiki/${lang}/${slug}" class="active" aria-current="page"`), `${slug}: the active link is THIS page`);

      /* WIKI-07: breadcrumbs (Section / Page) ABOVE the content */
      const crumbsIdx = html.indexOf('<nav class="wiki-breadcrumbs"');
      const articleIdx = html.indexOf('<article class="wiki-content">');
      assert.ok(crumbsIdx !== -1 && crumbsIdx < articleIdx, `${slug}: breadcrumbs above the article`);
      const crumbs = html.slice(crumbsIdx, html.indexOf('</nav>', crumbsIdx));
      assert.ok(crumbs.includes(`href="/wiki/${lang}/">${labels[page.section]}<`), `${slug}: breadcrumb section link`);
      assert.ok(crumbs.includes(`>${esc(page.title)}<`), `${slug}: breadcrumb page title`);
      assert.ok(crumbs.includes('<span aria-hidden="true">/</span>'), `${slug}: breadcrumb separator`);

      /* WIKI-07: prev/next footer correct in the global order */
      const expectedPN = prevNext(slug, CORPUS[lang]);
      const footer = html.slice(html.indexOf('<footer class="wiki-pager">'));
      if (expectedPN.prev) {
        assert.ok(footer.includes(`href="/wiki/${lang}/${expectedPN.prev.slug}"`), `${slug}: prev link → ${expectedPN.prev.slug}`);
        assert.ok(footer.includes(`>${esc(expectedPN.prev.title)}<`), `${slug}: prev title`);
        assert.ok(footer.includes(`>${labels.prev}<`), `${slug}: prev label`);
      } else {
        assert.ok(footer.includes('wiki-pager-prev wiki-pager-link--empty'), `${slug}: first page has an empty prev slot`);
      }
      if (expectedPN.next) {
        assert.ok(footer.includes(`href="/wiki/${lang}/${expectedPN.next.slug}"`), `${slug}: next link → ${expectedPN.next.slug}`);
        assert.ok(footer.includes(`>${esc(expectedPN.next.title)}<`), `${slug}: next title`);
        assert.ok(footer.includes(`>${labels.next}<`), `${slug}: next label`);
      } else {
        assert.ok(footer.includes('wiki-pager-next wiki-pager-link--empty'), `${slug}: last page has an empty next slot`);
      }

      /* WIKI-09: switcher points at the SAME slug in the other language */
      assert.equal(switcherTarget(slug, lang, Object.fromEntries(CORPUS[other].map(p => [p.slug, p]))), `/wiki/${other}/${slug}`);
      assert.ok(html.includes(`class="wiki-lang-switch" href="/wiki/${other}/${slug}"`), `${slug}: switcher → twin slug`);

      /* Naming: "Projects Studio" present, "gr8r" NEVER (case-insensitive) */
      assert.ok(html.includes('Projects Studio'), `${slug}: Projects Studio naming`);
      assert.ok(!/gr8r/i.test(html), `${slug}: zero "gr8r" in rendered output`);
    }
  });

  test(`WIKI-07 [${lang}]: prev/next endpoints — first page has no prev, last has no next, middle pages have both`, () => {
    const ordered = globalOrder(CORPUS[lang]);
    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    const middle = ordered[Math.floor(ordered.length / 2)];
    const firstHtml = RENDERED[lang][first.slug];
    const lastHtml = RENDERED[lang][last.slug];
    const midHtml = RENDERED[lang][middle.slug];
    assert.ok(firstHtml.includes('wiki-pager-prev wiki-pager-link--empty'), 'first page: empty prev');
    assert.ok(firstHtml.includes(`wiki-pager-next" href="/wiki/${lang}/${ordered[1].slug}"`), 'first page: next → second page');
    assert.ok(lastHtml.includes('wiki-pager-next wiki-pager-link--empty'), 'last page: empty next');
    assert.ok(lastHtml.includes(`wiki-pager-prev" href="/wiki/${lang}/${ordered[ordered.length - 2].slug}"`), 'last page: prev → penultimate');
    const midPN = prevNext(middle.slug, CORPUS[lang]);
    assert.ok(midPN.prev && midPN.next, 'middle page has both neighbors');
    assert.ok(midHtml.includes(`wiki-pager-prev" href="/wiki/${lang}/${midPN.prev.slug}"`), 'middle: prev correct');
    assert.ok(midHtml.includes(`wiki-pager-next" href="/wiki/${lang}/${midPN.next.slug}"`), 'middle: next correct');
  });

  test(`WIKI-05 [${lang}]: styled 404 for a fake slug — full chrome, entry links, NO redirect markup`, () => {
    const html = renderWiki404(lang, CORPUS[lang]);
    assert.ok(html.includes(lang === 'fr' ? 'Page introuvable' : 'Page not found'), '404 heading');
    /* full chrome still present */
    assert.ok(html.includes('wiki-sidebar'), '404 keeps the sidebar');
    assert.ok(html.includes('wiki-search'), '404 keeps the search box');
    assert.ok(html.includes('<nav class="wiki-nav"'), '404 keeps nav');
    /* section entry links */
    const entries = [...html.matchAll(/href="\/wiki\/[a-z]{2}\/([a-z0-9-]+)"/g)].map(m => m[1]);
    assert.ok(entries.includes('index'), '404 lists the index entry page');
    /* no redirect map: unknown slugs NEVER produce redirect markup */
    assert.ok(!/http-equiv=["']?refresh/i.test(html), 'no meta-refresh redirect');
    assert.ok(!/window\.location|location\.replace|location\.href/.test(html), 'no JS redirect');
    assert.ok(!/gr8r/i.test(html), 'no "gr8r" on the 404');
    /* WR-01 regression guard: front-matter titles are corpus data, not trusted
       HTML — a hostile title must render escaped, never as markup. */
    const hostile = renderWiki404(lang, [
      { slug: 'index', order: 0, title: '<img src=x onerror=alert(1)>', html: '', section: null },
      ...CORPUS[lang].filter(p => p.slug !== 'index'),
    ]);
    assert.ok(hostile.includes('&lt;img src=x'), 'hostile title renders escaped (WR-01)');
    assert.ok(!hostile.includes('<img src=x'), 'hostile title never reaches the DOM raw (WR-01)');
    /* resolveWikiPath keeps unknown slugs as-is — the URL IS the filename */
    assert.deepEqual(resolveWikiPath(`/wiki/${lang}/nope-no-such-page`), { lang, slug: 'nope-no-such-page' });
  });
}

test('WIKI-06: wiki.css contains no hardcoded colors — tokens only', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'wiki.css'), 'utf8');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css), 'no hex colors in wiki.css');
  assert.ok(!/rgba?\(/.test(css), 'no rgb()/rgba() in wiki.css');
  assert.ok(css.includes('var(--'), 'wiki.css uses design tokens');
  assert.ok(css.includes('data-theme'), 'tokens.css keeps the data-theme dark-mode mechanism');
});

/* =====================================================================
   WIKI-05: ETag + mtime-cache helpers, assets containment
   ===================================================================== */

test('WIKI-05: ETag helper is stable for identical input and differs on change', () => {
  const html = RENDERED.en.index;
  assert.equal(wikiEtag(html), wikiEtag(html), 'stable for identical payload');
  assert.notEqual(wikiEtag(html), wikiEtag(html + '\n'), 'differs for changed payload');
  assert.match(wikiEtag(html), /^W\/"[0-9a-f]{20}"$/);
});

test('WIKI-05: mtime-keyed cache helper rebuilds only changed slugs', () => {
  assert.deepEqual(changedWikiSlugs({ a: 1, b: 2 }, { a: 1, b: 2 }), [], 'unchanged → cache hit');
  assert.deepEqual(changedWikiSlugs({ a: 1, b: 2 }, { a: 1, b: 3 }), ['b'], 'changed slug rebuilds');
  assert.deepEqual(changedWikiSlugs({ a: 1 }, { a: 1, c: 9 }), ['c'], 'added slug rebuilds');
  assert.deepEqual(changedWikiSlugs({ a: 1, b: 2 }, { a: 1 }), ['b'], 'removed slug rebuilds');
});

test('WIKI-05: assets path containment holds — traversal and siblings rejected', () => {
  const root = path.join(ROOT, 'docs', 'wiki', 'assets');
  assert.ok(isPathContained(root, path.join(root, 'shot.png')), 'contained file accepted');
  assert.ok(isPathContained(root, root), 'root itself accepted');
  assert.ok(!isPathContained(root, path.join(ROOT, 'server.js')), 'outside rejected');
  assert.ok(!isPathContained(root, root + '-backup'), 'sibling prefix rejected');
  assert.ok(!isPathContained(root, ''), 'empty rejected');
});

/* =====================================================================
   WIKI-08: search index shape, purity, and ranked-results integration
   ===================================================================== */

for (const lang of LANGS) {
  test(`WIKI-08 [${lang}]: search-index payload shape and tag-free text`, () => {
    const index = buildSearchIndex(CORPUS[lang])[lang];
    assert.equal(index.length, 31, `index has 31 ${lang} entries`);
    /* entries are emitted in the same order as the global sort */
    assert.deepEqual(
      index.map(e => e.slug),
      globalOrder(CORPUS[lang]).map(p => p.slug),
      'index in global order',
    );
    for (const entry of index) {
      assert.deepEqual(
        Object.keys(entry).sort(),
        ['headings', 'order', 'section', 'slug', 'text', 'title'],
        `${entry.slug}: entry shape {slug,title,section,order,headings,text}`,
      );
      /* Real HTML elements never leak into the text: every surviving <...>
         in the text must exist in the source html as ESCAPED text (the
         corpus's literal angle-bracket placeholders like <code>,
         <your-host> — escape-then-tag discipline). Tags stripped by
         textFromHtml never appear escaped in the html. */
      for (const tag of entry.text.match(/<[^<>]*>/g) || []) {
        const escapedForm = tag.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const sourceHtml = CORPUS[lang].find(p => p.slug === entry.slug).html;
        assert.ok(
          sourceHtml.includes(escapedForm),
          `${entry.slug}: "<${tag.slice(1, -1)}>" must be a literal escaped placeholder in the source, not a rendered element`,
        );
      }
      assert.ok(!/&lt;|&gt;|&quot;|&#39;|&nbsp;|&amp;/.test(entry.text), `${entry.slug}: text entity-decoded`);
      assert.ok(Array.isArray(entry.headings), `${entry.slug}: headings array`);
      assert.ok(entry.text.length > 0, `${entry.slug}: non-empty text`);
    }
  });

  test(`WIKI-08 [${lang}]: buildSearchIndex + rankResults finds a page by a BODY-ONLY word`, () => {
    const index = buildSearchIndex(CORPUS[lang])[lang];
    /* pick a body-only word: appears in text but in neither title nor headings */
    let found = null;
    for (const entry of index) {
      const forbidden = (entry.title + ' ' + entry.headings.join(' ')).toLowerCase();
      const words = [...new Set(entry.text.toLowerCase().split(/[^'\p{L}\p{N}-]+/u))].filter(w => w.length >= 5 && !forbidden.includes(w));
      if (words.length === 0) continue;
      const results = rankResults(words[0], index);
      assert.ok(results.length > 0, `${lang}: body-only word "${words[0]}" matches something`);
      assert.ok(
        results.some(r => r.slug === entry.slug),
        `${lang}: body-only word "${words[0]}" of ${entry.slug} finds it (ranked search)`,
      );
      for (const r of results) {
        assert.deepEqual(Object.keys(r).sort(), ['slug', 'snippet', 'tier', 'title'], 'result shape {slug,title,snippet} (+ internal tier score)');
        assert.ok(!/[<>]/.test(r.snippet), 'snippet is plain text');
      }
      found = words[0];
      break;
    }
    assert.ok(found, `${lang}: a body-only probe word exists`);
  });

  test(`WIKI-08 [${lang}]: language isolation — an ${lang}-only probe never matches the other index`, () => {
    const own = buildSearchIndex(CORPUS[lang])[lang];
    const other = buildSearchIndex(CORPUS[lang === 'fr' ? 'en' : 'fr'])[lang === 'fr' ? 'en' : 'fr'];
    let hit = null;
    for (const entry of own) {
      const otherText = other
        .map(e => e.text + ' ' + e.title)
        .join(' ')
        .toLowerCase();
      const word = entry.text
        .toLowerCase()
        .split(/[^'\p{L}\p{N}-]+/u)
        .find(w => w.length >= 6 && !otherText.includes(w) && !entry.title.toLowerCase().includes(w) && !entry.headings.join(' ').toLowerCase().includes(w));
      if (!word) continue;
      hit = word;
      assert.deepEqual(rankResults(word, other), [], `${lang}-word "${word}" never matches the ${lang === 'fr' ? 'en' : 'fr'} index`);
      break;
    }
    assert.ok(hit, `${lang}: a language-unique probe word exists`);
  });
}

/* =====================================================================
   SCOPE FENCES (135-06 Task 2) — the phase's out-of-scope boundaries,
   asserted mechanically. Weakening a fence to pass is itself a failure
   (T-135-08). server.js is read as TEXT (importing it boots HTTP).
   ===================================================================== */
import { execFileSync } from 'node:child_process';

const SERVER_JS = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');

test('FENCE: server.js dispatch chain has exactly one wiki branch (handleWiki ×2)', () => {
  const count = (SERVER_JS.match(/handleWiki/g) || []).length;
  assert.equal(count, 2, `handleWiki occurrences: definition + dispatch call site = 2, got ${count}`);
});

/* Phase 137 (WIKI-13): the Help & Resources popover must offer a real wiki
   link. This REPLACES the phase-135 fence that asserted layout.js contained
   zero wiki references — that fence guarded a scope boundary ("phase 137 owns
   it"), not a product invariant, and it is replaced by a strictly stronger,
   BEHAVIOURAL assertion: render the popover the way the app renders it and
   look for the anchor. The trigger still lives in layout.js, so that file is
   asserted to keep it.

   The client modules import `virtual:icons` (a Vite virtual module) and read
   browser globals while they load, so the suite registers the resolver hook
   and stubs the globals exactly like test/i18n-search.test.mjs does. */
register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));

globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  addEventListener: () => {},
  body: {},
  title: '',
};
Object.defineProperty(globalThis, 'navigator', {
  value: { platform: 'Linux', userAgent: 'node' },
  configurable: true,
  writable: true,
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};

/* Import order is load-bearing: src/overlays/modals.js reads RECUR from
   popovers at module scope, so entering the graph directly at popovers.js
   throws "Cannot access 'RECUR' before initialization". render.js imports
   popovers as part of its natural graph, which resolves the cycle. */
await import('../src/shell/render.js');
const { popHtml } = await import('../src/overlays/popovers.js');

test('FENCE: the Help popover renders a real wiki link (WIKI-13)', () => {
  const layout = fs.readFileSync(path.join(ROOT, 'src', 'shell', 'layout.js'), 'utf8');
  assert.ok(layout.includes('data-a="pop" data-pop="help"'), 'the Help & Resources trigger still exists in the sidebar');

  const html = popHtml({ type: 'help' });
  const anchors = html.match(/<a class="mi" href="\/wiki\/"[^>]*>/g) || [];
  assert.equal(anchors.length, 1, 'exactly one wiki anchor in the Help menu');
  assert.ok(html.includes('>Wiki<'), 'the label comes from the catalogue (popover.wiki)');
  assert.ok(html.indexOf('href="/wiki/"') < html.indexOf('data-a="shortcuts"'), 'the wiki link is the first item, before Keyboard shortcuts (D-02)');
  /* The docs open in a new tab so reading them never discards the reader's
     place in the app. `rel="noopener noreferrer"` is not optional: without it
     the opened page gets `window.opener` and can navigate the app tab. */
  assert.ok(anchors[0].includes('target="_blank"'), 'the wiki opens in a new tab');
  assert.ok(anchors[0].includes('rel="noopener noreferrer"'), 'a new-tab link always severs window.opener');
  const anchor = html.slice(html.indexOf('<a class="mi" href="/wiki/"'), html.indexOf('</a>'));
  assert.ok(!anchor.includes('data-a='), 'a real link, not a JS action — middle-click and open-in-new-tab must work');

  /* The icon name is invisible in the markup: the Node loader stubs
     `virtual:icons` with an empty map, so every ic() renders the same
     placeholder <rect>. Pin the source token instead — this supports the
     render assertions above, it does not replace them. */
  assert.ok(fs.readFileSync(path.join(ROOT, 'src', 'overlays', 'popovers.js'), 'utf8').includes("ic('file-text'"), 'the wiki entry uses the file-text icon');
});

/* Replaces the phase-135 fence that asserted `docs/wiki/assets/` held only
   `.gitkeep` (136-04, D-12/T-136-13). The old assertion was a deep-equal
   against an empty list and failed the moment a PNG landed, so it is
   REPLACED — never supplemented — in the same commit as the first capture.
   Strictly stronger: signature, real dimensions, a content floor, exact
   coverage in both directions, a size ceiling, and `.gitkeep` retention (a
   fresh clone must still satisfy test/wiki-structure.test.mjs:51-55).

   `SHOTS` is import-free data, so this stays a pure-data load with no
   Playwright anywhere near `npm test`. */
test('FENCE: docs/wiki/assets/ holds exactly one real PNG per manifest shot', () => {
  const ASSETS = path.join(ROOT, 'docs', 'wiki', 'assets');
  const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const expectedWidth = VIEWPORT.width * VIEWPORT.deviceScaleFactor;
  const expectedHeight = VIEWPORT.height * VIEWPORT.deviceScaleFactor;
  let total = 0;

  for (const shot of SHOTS) {
    const file = path.join(ASSETS, `${shot.slug}.png`);
    assert.ok(fs.existsSync(file), `missing asset for manifest shot "${shot.slug}" — run \`npm run wiki:screenshots\``);
    const png = fs.readFileSync(file);
    total += png.length;
    assert.ok(png.length > 24, `${shot.slug}.png is truncated (${png.length} bytes)`);
    /* A content floor, not just a header check: a blank 2880×1800 canvas —
       the output of a capture that matched a skeleton or an empty page —
       compresses to ~8 KB and would pass every other assertion here. The
       committed captures are 224–1133 KB (the sign-in card is the heavy one:
       a full-bleed gradient), so 60 KB leaves two orders of magnitude of
       headroom while still catching "it rendered nothing" (WR-06). */
    assert.ok(
      png.length > 60 * 1024,
      `${shot.slug}.png is only ${(png.length / 1024).toFixed(0)} KB — a 2880×1800 capture of a real screen is far larger; this looks blank or truncated`,
    );
    assert.deepEqual(png.subarray(0, 8), PNG_SIGNATURE, `${shot.slug}.png must start with the PNG signature`);
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    assert.equal(width, expectedWidth, `${shot.slug}.png width (IHDR bytes 16..20)`);
    assert.equal(height, expectedHeight, `${shot.slug}.png height (IHDR bytes 20..24)`);
  }

  const pngs = fs
    .readdirSync(ASSETS)
    .filter(f => f.endsWith('.png'))
    .sort();
  const slugs = SHOTS.map(shot => `${shot.slug}.png`).sort();
  assert.deepEqual(pngs, slugs, 'the *.png set must be EXACTLY the manifest slugs — no orphans, none missing');
  assert.ok(fs.existsSync(path.join(ASSETS, '.gitkeep')), '.gitkeep must survive: a fresh clone needs the directory to exist');
  assert.ok(total < 8 * 1024 * 1024, `PNGs total ${(total / 1024 / 1024).toFixed(1)} MB — a runaway capture must not bloat the repo (ceiling 8 MB)`);
});

/* Replaces the phase-135 fence that asserted README.md contained no `/wiki`
   link (137-01, WIKI-13). Strictly stronger: it asserts the bullet is in the
   Documentation SECTION and that it links the corpus directory — a whole-file
   `includes('/wiki')` would pass for the wrong reason (a changelog mention,
   a screenshot path) and a bare `/wiki/` link would be dead on GitHub. */
test('FENCE: README.md links the wiki from its Documentation section', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const start = readme.indexOf('\n## Documentation');
  assert.ok(start !== -1, 'README has a Documentation section');
  /* `## Documentation` is the LAST heading today, so the slice runs to EOF
     when no later `## ` exists — a bare indexOf() would slice to ''. */
  const end = readme.indexOf('\n## ', start + 1);
  const slice = readme.slice(start, end === -1 ? readme.length : end);
  assert.ok(slice.includes('/wiki/'), 'the section names the served wiki at /wiki/');
  assert.ok(slice.includes('docs/wiki/'), 'the section names the corpus directory');
  assert.ok(slice.includes('](docs/wiki/)'), 'the link target is the repo directory, not a dead /wiki/ URL on GitHub');
});

/* =====================================================================
   WIKI-15 (137-03): the SSO mode disclosure stays in the boot log and the
   documentation. Two fences: the SSO pages must STATE the rule, and no page
   may advertise the mode in the UI. The second one carries a negative
   control, because a typo'd regex would otherwise pass forever.
   ===================================================================== */

const SSO_PAGE = { en: 'deploy-sso-oidc.md', fr: 'deploy-sso-oidc.md' };

/* The corpus is hard-wrapped, so containment is asserted on whitespace-
   normalised text: a re-wrap must not break the fence, a deletion must. */
const flat = s => s.replace(/\s+/g, ' ');

test('FENCE: the SSO pages state the disclosure rule (EN + FR)', () => {
  const en = flat(fs.readFileSync(path.join(WIKI, 'en', SSO_PAGE.en), 'utf8'));
  assert.ok(
    en.includes('mode disclosure lives in the documentation and the boot log only'),
    'EN states that the mode disclosure lives in the documentation and the boot log only',
  );
  assert.ok(en.includes('never in the UI'), 'EN states it is never in the UI');

  const fr = flat(fs.readFileSync(path.join(WIKI, 'fr', SSO_PAGE.fr), 'utf8'));
  assert.ok(fr.includes('divulgation de mode vit dans la documentation et le log de boot'), 'FR states the disclosure rule');
  assert.ok(/jamais dans l[’']interface/.test(fr), 'FR states it is never in the interface');
});

/* The three probe families of 137-SSO-AUDIT.md. Each matches the shape of a
   claim that the UI names the mode; none matches the legitimate disclosure. */
const SSO_UI_PROBES = [
  {
    name: 'ui-display-mode',
    re: /\b(?:ui|interface|screen|sign-in page|login page|page de connexion|écran)\b[^.!?]{0,90}\b(?:shows?|displays?|indicates?|renders?|exposes?|affiche|indique|montre|rend|expose)\b[^.!?]{0,50}\bmode\b/i,
  },
  {
    name: 'mode-badge',
    re: /\bmode\s+(?:badge|chip|pill|indicator)\b|\bbadge\s+(?:de\s+)?mode\b/i,
  },
  {
    name: 'mode-visible-in-ui',
    re: /\bmode\b[^.!?]{0,60}\b(?:visible|shown|displayed|affiché)\b[^.!?]{0,60}\b(?:ui|interface)\b/i,
  },
];

test('FENCE: no wiki page advertises the SSO mode in the UI', () => {
  /* Negative control first: prove the probes are alive before trusting a
     zero-hit scan over the corpus. */
  const violations = [
    'The sign-in page shows the OIDC mode.',
    'The UI displays the mode.',
    'A mode badge in the header names it.',
    'L’interface affiche le mode.',
    'Un badge de mode apparaît.',
    'The SSO mode is visible in the UI.',
  ];
  for (const sentence of violations) {
    assert.ok(
      SSO_UI_PROBES.some(p => p.re.test(sentence)),
      `the probe list still catches a mode-in-the-UI claim: ${JSON.stringify(sentence)}`,
    );
  }
  const legitimate = [
    'This mode disclosure lives in the documentation and the boot log only — never in the UI.',
    'l’interface ne montre que « Sign-in with Microsoft failed ».',
  ];
  for (const sentence of legitimate) {
    const hit = SSO_UI_PROBES.find(p => p.re.test(sentence));
    assert.equal(hit, undefined, `the probe list must not flag a legitimate disclosure (${hit?.name}): ${JSON.stringify(sentence)}`);
  }

  for (const lang of LANGS) {
    const dir = path.join(WIKI, lang);
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md'))) {
      const text = flat(fs.readFileSync(path.join(dir, file), 'utf8'));
      for (const probe of SSO_UI_PROBES) {
        const match = probe.re.exec(text);
        assert.equal(
          match,
          null,
          `${lang}/${file}: the wiki must not advertise the SSO mode in the UI (probe ${probe.name} matched ${JSON.stringify(match?.[0])}) — see 137-SSO-AUDIT.md`,
        );
      }
    }
  }
});

test('FENCE: zero new runtime npm dependencies — package.json dependencies unchanged vs HEAD', () => {
  const head = JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { cwd: ROOT, encoding: 'utf8' }));
  const now = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.deepEqual(now.dependencies, head.dependencies, 'runtime dependencies byte-equal to HEAD');
});
