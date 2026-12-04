/* MOBILE MENU (135 follow-up) — the wiki's sidebar collapses behind a
   burger on phones so a reader lands on the article instead of scrolling
   past ~1000px of navigation.

   Three things are pinned here:
   1. the shell markup (toggle + panel + external nav.js, still zero inline
      scripts under CSP script-src 'self');
   2. the chrome labels in both languages;
   3. the STYLESHEET ORDER contract — the responsive block must stay after
      the base .wiki-sidebar/.wiki-main rules. It used to sit above them,
      and since both selectors share specificity (0,1,0) source order let
      the base rules win: the nav stayed sticky, viewport-tall and painted
      over the article on every phone. That regression is what test 3
      exists to make impossible. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { chromeLabels, renderPage, buildNav } from '../src/core/wiki-site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CSS = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'wiki.css'), 'utf8');
const NAV_JS = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'nav.js'), 'utf8');

const NAV = buildNav(
  [
    { slug: 'index', title: 'Wiki', section: 'user-guide', order: 1, lang: 'en' },
    { slug: 'tasks', title: 'Tasks', section: 'user-guide', order: 2, lang: 'en' },
  ],
  'en',
);

function page(opts = {}) {
  return renderPage(
    { title: 'Tasks', section: 'user-guide', html: '<h1>Tasks</h1>' },
    {
      lang: 'en',
      slug: 'tasks',
      nav: NAV,
      ...opts,
    },
  );
}

/* --- 1. shell markup --------------------------------------------------- */

test('shell: burger toggle is wired to the panel it collapses', () => {
  const html = page();
  assert.match(
    html,
    /<button class="wiki-menu-toggle" type="button" aria-expanded="false" aria-controls="wiki-sidebar-panel" aria-label="Show the wiki navigation" hidden>/,
    'toggle declares its state and its target, and ships hidden (JS reveals it)',
  );
  assert.match(html, /<div class="wiki-sidebar-panel" id="wiki-sidebar-panel">/, 'panel id matches aria-controls');
  assert.match(html, /<span class="wiki-menu-icon" aria-hidden="true"><\/span>/, 'decorative icon is hidden from AT');
});

test('shell: search box and nav live INSIDE the collapsible panel', () => {
  const html = page();
  const panelStart = html.indexOf('<div class="wiki-sidebar-panel"');
  const panelEnd = html.indexOf('</aside>');
  assert.ok(panelStart !== -1 && panelEnd > panelStart, 'panel is rendered before </aside>');
  const panel = html.slice(panelStart, panelEnd);
  assert.ok(panel.includes('id="wiki-search"'), 'search input is inside the panel');
  assert.ok(panel.includes('class="wiki-nav"'), 'nav is inside the panel');
});

test('shell: nav.js is external and the page still has ZERO inline scripts', () => {
  const html = page();
  assert.ok(html.includes('<script src="/wiki/nav.js" type="module"></script>'), 'external nav.js module');
  const inlineScripts = (html.match(/<script(?![^>]*\bsrc=)[^>]*>/g) || []).length;
  assert.equal(inlineScripts, 0, "CSP script-src 'self' forbids inline scripts");
});

test('shell: the toggle label is per-language and FR uses U+2019', () => {
  const en = chromeLabels('en');
  const fr = chromeLabels('fr');
  assert.equal(en.menu, 'Menu');
  assert.equal(fr.menu, 'Menu');
  assert.equal(en.menuAria, 'Show the wiki navigation');
  assert.equal(fr.menuAria, 'Afficher la navigation du wiki');
  for (const [k, v] of Object.entries(fr)) {
    assert.ok(!v.includes("'"), `fr.${k} must use U+2019, not U+0027: ${v}`);
  }
  const frHtml = page({ lang: 'fr', langSwitchTarget: '/wiki/en/tasks' });
  assert.ok(frHtml.includes('aria-label="Afficher la navigation du wiki"'), 'FR toggle aria-label');
});

/* --- 2. stylesheet order contract (the regression that broke mobile) --- */

test('css: the responsive block comes AFTER the base sidebar rules it overrides', () => {
  const stickyAt = CSS.indexOf('position: sticky');
  const mainPadAt = CSS.indexOf('.wiki-main {');
  const mediaAt = CSS.lastIndexOf('@media (max-width: 900px)');
  assert.ok(stickyAt !== -1, 'base .wiki-sidebar keeps the desktop sticky rule');
  assert.ok(mediaAt !== -1, 'the mobile media block exists');
  assert.ok(mediaAt > stickyAt, 'the (max-width: 900px) block MUST come after .wiki-sidebar — same specificity, so only source order wins');
  assert.ok(mediaAt > mainPadAt, 'and after .wiki-main for the same reason');
});

test('css: the mobile block resets the sticky scroll trap, not just the height', () => {
  const mediaBlock = CSS.slice(CSS.lastIndexOf('@media (max-width: 900px)'));
  assert.match(mediaBlock, /\.wiki-sidebar \{[^}]*position: static/, 'sidebar un-sticks on phones');
  assert.match(mediaBlock, /max-height: none/, 'no viewport-height cap');
  assert.match(mediaBlock, /overflow-y: visible/, 'max-height alone would leave overflow-y:auto behind');
  assert.match(mediaBlock, /border-right: none/, 'the desktop divider goes away in the single-column layout');
});

test('css: mobile ergonomics — 16px search (no iOS zoom) and 44px tap targets', () => {
  const mediaBlock = CSS.slice(CSS.lastIndexOf('@media (max-width: 900px)'));
  assert.match(mediaBlock, /\.wiki-search \{[^}]*font-size: 16px/, 'iOS zooms the page for inputs under 16px');
  assert.match(mediaBlock, /\.wiki-nav li a \{[^}]*min-height: 44px/, 'nav links are 44px tap targets');
  assert.match(CSS, /padding-top: calc\(var\(--s-3\) \+ env\(safe-area-inset-top, 0px\)\)/, 'header clears the notch');
});

test('css: the menu is gated on nav.js and honors reduced motion', () => {
  assert.match(CSS, /\.wiki-nav-js \.wiki-menu-toggle:not\(\[hidden\]\)/, 'inert button stays invisible without the module');
  assert.match(CSS, /\.wiki-nav-js \.wiki-sidebar:not\(\.wiki-sidebar--open\) \.wiki-sidebar-panel \{\s*display: none/, 'collapsed by default');
  assert.match(CSS, /prefers-reduced-motion: reduce/, 'OS reduce-motion honored');
  assert.match(CSS, /\[data-motion='reduce'\]/, 'the stored in-app reduce choice honored too');
});

/* --- 3. the script's contract ----------------------------------------- */

test('nav.js: external module, textContent-only, collapse gated on its own class', () => {
  assert.ok(NAV_JS.includes("document.documentElement.classList.add('wiki-nav-js')"), 'sets the gate class itself');
  assert.ok(NAV_JS.includes("'(max-width: 900px)'"), 'breakpoint matches the stylesheet');
  assert.ok(NAV_JS.includes("setAttribute('aria-expanded'"), 'keeps aria-expanded in sync');
  assert.ok(NAV_JS.includes('Escape'), 'Escape closes the menu');
  assert.ok(NAV_JS.includes('pageshow'), 'bfcache restore re-syncs the open state');
  assert.ok(!/innerHTML/.test(NAV_JS), 'no innerHTML (T-135-06)');
  assert.ok(!/localStorage|sessionStorage/.test(NAV_JS), 'no state persisted — every page starts collapsed');
});
