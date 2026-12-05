/* =====================================================================
   WIKI-SITE (135-01) — the wiki site logic, pure and DOM-free: slug
   resolution, language negotiation, nav assembly, search-index build
   and the standalone page shell. No server wiring lives here (the /wiki
   branch in server.js is a later plan); everything is exported so
   node --test can pin every behavior without spinning up HTTP.

   Locked decisions honored:
   - URL scheme /wiki/{en,fr}/{slug} (135-CONTEXT §Implementation Decisions)
   - Bare /wiki redirects: Accept-Language FIRST, then the user's locale,
     then 'en' — the unusual ordering is locked verbatim
   - Chrome labels are a per-language dict HERE, not src/locales imports
     (the wiki chrome must not couple to the SPA locale registry);
     FR terms per docs/i18n-fr-glossary.md
   - The project is "Projects Studio"; "gr8r" never appears in chrome or
     rendered output (owner ruling 2026-12-01)
   - CSP: script-src 'self' forbids inline scripts — the theme boot is
     an EXTERNAL <script src="/wiki/boot.js" defer>; inline <style> is
     fine (style-src 'unsafe-inline') but the wiki ships stylesheets
   ===================================================================== */

import { escapeHtml } from './wiki-md.js';
import { createHash } from 'node:crypto';
import path from 'node:path';

export { escapeHtml, slugifyHeading, parseWikiDoc, renderMarkdown, renderDocument } from './wiki-md.js';

const LANGS = ['en', 'fr'];
const SECTIONS = ['user-guide', 'developer-guide'];

/* ~10 labels × 2 languages, per docs/i18n-fr-glossary.md. Sentence case,
   « vous » form, U+2019 apostrophes where French needs them. */
const CHROME = {
  en: {
    'user-guide': 'User Guide',
    'developer-guide': 'Developer Guide',
    search: 'Search the wiki',
    searchLabel: 'Search the wiki',
    prev: 'Previous',
    next: 'Next',
    home: 'Home',
    otherLang: 'Français',
    menu: 'Menu',
    menuAria: 'Show the wiki navigation',
    crumbsAria: 'Breadcrumb',
    navAria: 'Wiki navigation',
    byProject: 'Projects Studio',
  },
  fr: {
    'user-guide': 'Guide utilisateur',
    'developer-guide': 'Guide développeur',
    search: 'Rechercher dans le wiki',
    searchLabel: 'Rechercher dans le wiki',
    prev: 'Précédent',
    next: 'Suivant',
    home: 'Accueil',
    otherLang: 'English',
    menu: 'Menu',
    menuAria: 'Afficher la navigation du wiki',
    crumbsAria: 'Fil d’Ariane',
    navAria: 'Navigation du wiki',
    byProject: 'Projects Studio',
  },
};

export function chromeLabels(lang) {
  return CHROME[lang] || CHROME.en;
}

/* Same-slug language switcher target: /wiki/{other}/{slug} when the slug
   exists in the other language's page map, null when missing. The locked
   missing-slug behavior is "disabled/greyed — never a silent redirect", so
   a null target MUST render a disabled control, never a fallback link.
   pagesOtherLang is the server's slug-keyed page map ({slug: page}) or any
   object that has the slug as a key. */
export function switcherTarget(slug, fromLang, pagesOtherLang) {
  const other = fromLang === 'fr' ? 'en' : 'fr';
  const pages = pagesOtherLang || {};
  if (!(slug && Object.prototype.hasOwnProperty.call(pages, slug))) return null;
  return '/wiki/' + other + '/' + slug;
}

/* /wiki, /wiki/, /wiki/{en,fr}, /wiki/{lang}/{slug} → {lang, slug} or null.
   Bare /wiki (no language) returns {lang:null, slug:null} — the redirect
   case; explicit /wiki/en/ normalizes to the index page. Anything beyond
   one slug segment (query strings handled by the caller) is null. */
export function resolveWikiPath(pathname) {
  const p = String(pathname ?? '');
  if (p === '/wiki' || p === '/wiki/') return { lang: null, slug: null };
  const home = /^\/wiki\/(en|fr)\/?$/.exec(p);
  if (home) return { lang: home[1], slug: 'index' };
  const page = /^\/wiki\/(en|fr)\/([a-z0-9-]+)$/.exec(p);
  if (page) return { lang: page[1], slug: page[2] };
  return null;
}

/* Language negotiation for the bare /wiki redirect. Mirrors negotiate()
   in src/core/i18n.js: subtag-prefix match over the Accept-Language
   preference list, first supported entry wins — THEN the user's stored
   locale (locked unusual ordering), then 'en'. */
export function redirectTarget(acceptLang, userLocale) {
  for (const part of String(acceptLang ?? '').split(',')) {
    const sub = String(part).trim().split(';')[0].toLowerCase().split('-')[0];
    if (LANGS.includes(sub)) return sub;
  }
  const user = String(userLocale ?? '')
    .toLowerCase()
    .split('-')[0];
  if (LANGS.includes(user)) return user;
  return 'en';
}

/* Global page order: user-guide section first, then developer-guide,
   each ascending by front-matter order. */
function globallySorted(pages) {
  return [...(pages || [])].sort((a, b) => {
    if (a.section !== b.section) return SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section);
    return a.order - b.order;
  });
}

/* Sidebar model: [{id, label, pages:[{slug,title,order} sorted]}] for the
   sections that have pages, in locked section order. */
export function buildNav(pages, lang) {
  const labels = chromeLabels(lang);
  return SECTIONS.map(id => ({
    id,
    label: labels[id],
    pages: (pages || [])
      .filter(p => p.section === id && (!p.lang || p.lang === lang))
      .sort((a, b) => a.order - b.order)
      .map(p => ({ slug: p.slug, title: p.title, order: p.order })),
  })).filter(s => s.pages.length > 0);
}

/* Prev/next in the global order. */
export function prevNext(slug, pages) {
  const sorted = globallySorted(pages);
  const i = sorted.findIndex(p => p.slug === slug);
  const pick = p => (p ? { slug: p.slug, title: p.title } : null);
  return {
    prev: i > 0 ? pick(sorted[i - 1]) : null,
    next: i >= 0 && i < sorted.length - 1 ? pick(sorted[i + 1]) : null,
  };
}

/* Rendered HTML → plain text (tags stripped, entities decoded) and the
   heading inventory — the search index's ranking inputs (title > headings
   > body, locked). */
export function textFromHtml(html) {
  return String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '’')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function headingsFromHtml(html) {
  const out = [];
  const re = /<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/g;
  let m;
  while ((m = re.exec(String(html ?? ''))) !== null) {
    const t = textFromHtml(m[1]);
    if (t) out.push(t);
  }
  return out;
}

/* Per-language search index: { en: [...], fr: [...] }, each entry
   {slug, title, section, order, headings[], text} in global order. */
export function buildSearchIndex(pages) {
  const index = { en: [], fr: [] };
  for (const p of globallySorted(pages || [])) {
    const lang = LANGS.includes(p.lang) ? p.lang : 'en';
    index[lang].push({
      slug: p.slug,
      title: p.title,
      section: p.section,
      order: p.order,
      headings: headingsFromHtml(p.html),
      text: textFromHtml(p.html),
    });
  }
  return index;
}

/* --- page shell ------------------------------------------------------ */

/* The standalone HTML page. Full chrome: tokens + wiki stylesheets,
   Geist fonts (same hosts the app uses — already CSP-whitelisted), the
   EXTERNAL theme-boot script (never inline — CSP script-src 'self'),
   sidebar nav + search box, breadcrumbs, content, prev/next footer and
   the language switcher. `langSwitchTarget` is the switcher's destination
   as a canonical root-relative URL (/wiki/{other}/{slug}, from the tested
   switcherTarget helper) or null: null renders the greyed/disabled
   control — never a silent redirect and never a fallback link. The href
   is emitted verbatim by the caller contract — no parsing, prefixing or
   slug rewriting — and HTML-escaped on output (145 review WR-02). */
export function renderPage(doc, opts = {}) {
  const { lang = 'en', slug = '', nav = [], langSwitchTarget = null, prev = null, next = null, crumbHomeLabel = '' } = opts;
  const labels = chromeLabels(lang);
  const other = lang === 'fr' ? 'en' : 'fr';
  const title = String(doc?.title ?? '');
  const sectionId = doc?.section;
  const sectionLabel = sectionId ? labels[sectionId] || sectionId : '';
  const sectionHome = sectionId ? '/wiki/' + lang + '/' : '/wiki/' + lang + '/';

  const switcher = langSwitchTarget
    ? '<a class="wiki-lang-switch" href="' + escapeHtml(langSwitchTarget) + '" hreflang="' + other + '">' + escapeHtml(labels.otherLang) + '</a>'
    : '<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true" title="' +
      escapeHtml(labels.otherLang) +
      '">' +
      escapeHtml(labels.otherLang) +
      '</span>';

  /* WIKI-07: sidebar sections. A section is a native <details> disclosure —
     no script needed (CSP forbids inline JS and the nav has no build step),
     and it stays usable with scripting off. A section is expanded when it
     holds the page being read; on pages that belong to no section (the
     index, the 404) every section stays expanded so the whole map is
     browsable. <h2> inside <summary> is the one heading element the spec
     allows there, so the outline and the toggle are the same control. */
  const anyActive = nav.some(section => section.pages.some(p => p.slug === slug));
  const navHtml = nav
    .map(section => {
      const open = !anyActive || section.pages.some(p => p.slug === slug);
      return (
        '<section class="wiki-nav-section">\n<details class="wiki-nav-group"' +
        (open ? ' open' : '') +
        '>\n' +
        '<summary class="wiki-nav-heading"><h2>' +
        escapeHtml(section.label) +
        '</h2></summary>\n<ul>\n' +
        section.pages
          .map(
            p =>
              '<li><a href="/wiki/' +
              lang +
              '/' +
              p.slug +
              '"' +
              (p.slug === slug ? ' class="active" aria-current="page"' : '') +
              '>' +
              escapeHtml(p.title) +
              '</a></li>',
          )
          .join('\n') +
        '\n</ul>\n</details>\n</section>'
      );
    })
    .join('\n');

  const prevHtml = prev
    ? '<a class="wiki-pager-link wiki-pager-prev" href="/wiki/' +
      lang +
      '/' +
      prev.slug +
      '"><span class="wiki-pager-label">' +
      escapeHtml(labels.prev) +
      '</span> <span class="wiki-pager-title">' +
      escapeHtml(prev.title) +
      '</span></a>'
    : '<span class="wiki-pager-link wiki-pager-prev wiki-pager-link--empty"></span>';
  const nextHtml = next
    ? '<a class="wiki-pager-link wiki-pager-next" href="/wiki/' +
      lang +
      '/' +
      next.slug +
      '"><span class="wiki-pager-title">' +
      escapeHtml(next.title) +
      '</span> <span class="wiki-pager-label">' +
      escapeHtml(labels.next) +
      '</span></a>'
    : '<span class="wiki-pager-link wiki-pager-next wiki-pager-link--empty"></span>';

  return (
    '<!doctype html>\n<html lang="' +
    lang +
    '">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    '<title>' +
    escapeHtml(title) +
    ' — Projects Studio</title>\n' +
    '<meta name="description" content="Projects Studio — documentation">\n' +
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400&display=swap">\n' +
    '<link rel="stylesheet" href="/wiki/tokens.css">\n' +
    '<link rel="stylesheet" href="/wiki/wiki.css">\n' +
    '<script src="/wiki/boot.js" defer></script>\n' +
    '<script src="/wiki/search.js" type="module"></script>\n' +
    '<script src="/wiki/nav.js" type="module"></script>\n' +
    '</head>\n<body class="wiki" data-lang="' +
    lang +
    '">\n' +
    '<header class="wiki-header">\n' +
    '<button class="wiki-menu-toggle" type="button" aria-expanded="false" aria-controls="wiki-sidebar-panel" aria-label="' +
    escapeHtml(labels.menuAria) +
    '" hidden><span class="wiki-menu-icon" aria-hidden="true"></span><span class="wiki-menu-label">' +
    escapeHtml(labels.menu) +
    '</span></button>\n' +
    '<a class="wiki-home" href="/wiki/' +
    lang +
    '/">' +
    escapeHtml(labels.home) +
    '</a>\n' +
    '<span class="wiki-brand">' +
    escapeHtml(labels.byProject) +
    '</span>\n' +
    switcher +
    '\n</header>\n' +
    '<div class="wiki-layout">\n' +
    '<aside class="wiki-sidebar">\n' +
    '<div class="wiki-sidebar-panel" id="wiki-sidebar-panel">\n' +
    '<input class="wiki-search" id="wiki-search" type="search" placeholder="' +
    escapeHtml(labels.search) +
    '" aria-label="' +
    escapeHtml(labels.searchLabel) +
    '">\n' +
    '<div class="wiki-search-results" id="wiki-search-results" aria-live="polite"></div>\n' +
    '<nav class="wiki-nav" aria-label="' +
    escapeHtml(labels.navAria) +
    '">' +
    navHtml +
    '</nav>\n' +
    '</div>\n' +
    '</aside>\n' +
    '<main class="wiki-main">\n' +
    '<nav class="wiki-breadcrumbs" aria-label="' +
    escapeHtml(labels.crumbsAria) +
    '">' +
    '<a href="' +
    sectionHome +
    '">' +
    /* crumbHomeLabel (148, WUX-02): an EXPLICIT opt — never an || fallback to
       a label — so a section-less live page's crumb keeps its empty anchor
       and only the 404 render names "Home"/"Accueil". sectionHome is already
       the language root /wiki/{lang}/ (D-08). */
    escapeHtml(sectionLabel || opts.crumbHomeLabel || '') +
    '</a> <span aria-hidden="true">/</span> <span>' +
    escapeHtml(title) +
    '</span></nav>\n' +
    '<article class="wiki-content">\n' +
    String(doc?.html ?? '') +
    '\n</article>\n' +
    '<footer class="wiki-pager">' +
    prevHtml +
    nextHtml +
    '</footer>\n' +
    '</main>\n' +
    '</div>\n</body>\n</html>\n'
  );
}

/* The shell, named as the plan's export list knows it. */
export const shell = renderPage;

/* --- server-glue helpers (135-02) ---------------------------------------
   Pure, DOM-free, dependency-free helpers the /wiki branch in server.js
   delegates to — exported here so node --test can pin them without any
   server spin-up. */

/* Weak ETag from a payload string (composed wiki HTML, search-index JSON).
   Stable for identical input, differs for changed input. */
export function wikiEtag(payload) {
  const hex = createHash('sha1')
    .update(String(payload ?? ''))
    .digest('hex');
  return 'W/"' + hex.slice(0, 20) + '"';
}

/* Containment guard mirroring serveStatic's (server.js:13925): the resolved
   path must BE the root or start with root + separator — siblings that
   merely share a string prefix are rejected (the classic startsWith bug). */
export function isPathContained(rootDir, resolvedPath) {
  const root = String(rootDir ?? '');
  const p = String(resolvedPath ?? '');
  if (!root || !p) return false;
  return p === root || p.startsWith(root + path.sep);
}

/* mtime-cache invalidation: given the previous and current {slug: mtime}
   maps for one language, return the slugs to rebuild (added, changed, or
   removed), sorted. Empty array → every page unchanged → serve the cache. */
export function changedWikiSlugs(prevMtimes, nextMtimes) {
  const prev = prevMtimes || {};
  const next = nextMtimes || {};
  const out = [];
  for (const slug of Object.keys(next)) if (prev[slug] !== next[slug]) out.push(slug);
  for (const slug of Object.keys(prev)) if (!(slug in next)) out.push(slug);
  return out.sort();
}
