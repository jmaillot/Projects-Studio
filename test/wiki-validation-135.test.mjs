/* =====================================================================
   NYQUIST VALIDATION (phase 135) — behavioural gaps the phase suites left
   unproven. Every test here asserts an OBSERVABLE behaviour of the shipped
   artifacts, not the shape of a helper:

   WIKI-05  the served article text comes from the markdown ON DISK (HTTP),
            and the wiki runtime modules import only relative paths / node:
            builtins (the "zero new runtime npm dependencies" invariant at
            the code level, not just a package.json diff vs HEAD).
   WIKI-06  boot.js actually flips data-theme from the stored prefs (vm),
            and every token wiki.css consumes is DEFINED in tokens.css with
            the dark blocks redefining the surface/text set — the dark-mode
            cascade resolves instead of silently falling back to inherited
            values.
   WIKI-07  the sidebar is rendered before the article and is the first
            grid column (the "left sidebar" contract, not just its labels).
   WIKI-08  every page is reachable by searching its own title (both
            languages), and the client wiring fetches the page-language
            index ONCE and renders ranked hits with textContent only.
   WIKI-09  the LIVE switcher maps the same slug in both directions, and
            the one chrome term the glossary actually defines (breadcrumb)
            is the term the FR chrome uses.

   Existing suites are read-only; this file is additive. No server is
   imported — the HTTP tests boot the shared isolated harness instead. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ADMIN, login, startServer } from './helpers/server.mjs';
import { buildSearchIndex, chromeLabels } from '../src/core/wiki-site.js';
import { renderDocument } from '../src/core/wiki-md.js';
import { rankResults, initSearch } from '../src/wiki/search.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];

/* ------------------------------------------------------------------ *
 * Corpus helpers                                                      *
 * ------------------------------------------------------------------ */

function corpusPages(lang) {
  const dir = path.join(WIKI, lang);
  const pages = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const doc = renderDocument(fs.readFileSync(path.join(dir, f), 'utf8'), { lang });
    assert.ok(doc, `${lang}/${f}: front-matter schema must pass`);
    pages.push({
      slug: doc.meta.slug,
      title: doc.meta.title,
      section: doc.meta.section,
      order: doc.meta.order,
      lang,
      html: doc.html,
    });
  }
  return pages;
}

/* First prose paragraph of a corpus file, reduced to its first 8 words.
   Used to prove the served page carries the file's text, not a bundled or
   synthesised copy. */
function proseProbe(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  const body = raw.slice(raw.indexOf('\n---', 4) + 4);
  const para = body
    .split('\n\n')
    .map(s => s.trim())
    .find(
      s => s.length > 80 && !s.startsWith('#') && !s.startsWith('|') && !s.startsWith('-') && !s.startsWith('>') && !s.startsWith('```') && !/^\d+\./.test(s),
    );
  assert.ok(para, `${file}: a prose paragraph exists to probe`);
  const plain = para
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const probe = plain.split(' ').slice(0, 8).join(' ');
  assert.ok(probe.length > 20, `${file}: probe is long enough to be distinctive`);
  return probe;
}

function htmlToText(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '’')
    .replace(/\s+/g, ' ');
}

/* ------------------------------------------------------------------ *
 * Live-server fixtures (shared with the HTTP assertions)              *
 * ------------------------------------------------------------------ */

let server;
let cookie;

before(async () => {
  server = await startServer({});
  const admin = await login(server.base, ADMIN.email, ADMIN.password);
  assert.equal(admin.status, 200, 'the admin signs in');
  cookie = admin.client.cookie();
});

after(async () => {
  await server?.stop();
});

function get(pathname) {
  return fetch(server.base + pathname, { headers: { cookie } });
}

/* ================================================================== *
 * WIKI-05 — markdown read from disk, rendered server-side            *
 * ================================================================== */

test('WIKI-05: the served article carries the markdown text that is on disk (en + fr)', async () => {
  for (const lang of LANGS) {
    const probe = proseProbe(path.join(WIKI, lang, 'index.md'));
    const res = await get(`/wiki/${lang}/`);
    assert.equal(res.status, 200, `${lang}: index page answers 200`);
    const html = await res.text();
    assert.ok(html.includes('<article class="wiki-content">'), `${lang}: a rendered article, not the SPA shell`);
    assert.ok(
      htmlToText(html).includes(probe),
      `${lang}: the served page must contain the on-disk prose "${probe}" — proving docs/wiki/${lang}/index.md is read and rendered server-side`,
    );
  }
});

test('WIKI-05: wiki runtime modules import only relative paths or node: builtins', () => {
  const MODULES = ['src/core/wiki-md.js', 'src/core/wiki-site.js', 'src/wiki/boot.js', 'src/wiki/search.js', 'src/wiki/nav.js'];
  for (const rel of MODULES) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const specifiers = [];
    for (const m of src.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) specifiers.push(m[1]);
    for (const m of src.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]/g)) specifiers.push(m[1]);
    for (const m of src.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]/g)) specifiers.push(m[1]);
    for (const m of src.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) specifiers.push(m[1]);
    for (const spec of specifiers) {
      assert.ok(
        spec.startsWith('.') || spec.startsWith('node:'),
        `${rel}: "${spec}" is not relative or a node: builtin — the wiki must not gain a runtime npm dependency`,
      );
    }
  }
});

/* ================================================================== *
 * WIKI-06 — dark mode: the stored choice is applied, and the tokens  *
 *           the stylesheet consumes actually resolve in dark.        *
 * ================================================================== */

const BOOT_SRC = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'boot.js'), 'utf8');

function runBoot(storedValue) {
  const attrs = new Map();
  const sandbox = {
    localStorage: { getItem: key => (key === 'projects.v2' ? storedValue : null) },
    document: {
      documentElement: {
        setAttribute: (k, v) => attrs.set(k, String(v)),
        removeAttribute: k => attrs.delete(k),
      },
    },
  };
  vm.runInNewContext(BOOT_SRC, sandbox, { timeout: 1000 });
  return attrs;
}

test('WIKI-06: boot.js applies the stored theme to data-theme (and falls back to the OS only when unset/system)', () => {
  const dark = runBoot(JSON.stringify({ prefs: { theme: 'dark' } }));
  assert.equal(dark.get('data-theme'), 'dark', 'stored dark → data-theme=dark');

  const light = runBoot(JSON.stringify({ prefs: { theme: 'light' } }));
  assert.equal(light.get('data-theme'), 'light', 'explicit light overrides a dark OS preference');

  /* 'system' / unset must REMOVE the attribute so tokens.css's
     :root:not([data-theme='light']) prefers-color-scheme rule decides. */
  const system = runBoot(JSON.stringify({ prefs: { theme: 'system' } }));
  assert.equal(system.has('data-theme'), false, 'theme=system defers to prefers-color-scheme');
  const unset = runBoot(JSON.stringify({ prefs: {} }));
  assert.equal(unset.has('data-theme'), false, 'no stored theme defers to prefers-color-scheme');

  /* Malformed storage must never throw or leave a half-applied theme. */
  const broken = runBoot('{not json');
  assert.equal(broken.size, 0, 'invalid JSON is swallowed');
  const empty = runBoot(null);
  assert.equal(empty.size, 0, 'no storage entry is a no-op');

  /* Visual parity with the app's applyPrefs. */
  const extras = runBoot(JSON.stringify({ prefs: { theme: 'dark', accent: 'rose', density: 'compact', motion: 'reduce' } }));
  assert.equal(extras.get('data-accent'), 'rose');
  assert.equal(extras.get('data-density'), 'compact');
  assert.equal(extras.get('data-motion'), 'reduce');
  const indigo = runBoot(JSON.stringify({ prefs: { theme: 'dark', accent: 'indigo' } }));
  assert.equal(indigo.has('data-accent'), false, 'indigo is the default — no attribute needed');
});

/* CSS block extraction: from the selector's opening brace to its match. */
function cssBlockAt(css, selectorIndex) {
  const open = css.indexOf('{', selectorIndex);
  assert.ok(open !== -1, 'selector has an opening brace');
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error('unbalanced CSS block');
}

function tokenNames(block) {
  return new Set([...block.matchAll(/--([a-z0-9-]+)\s*:/g)].map(m => m[1]));
}

test('WIKI-06: every token wiki.css consumes is defined, and the dark blocks redefine the surface/text set', () => {
  const tokens = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'tokens.css'), 'utf8');
  const wikiCss = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'wiki.css'), 'utf8');

  const rootIndex = tokens.indexOf(':root {');
  assert.ok(rootIndex !== -1, 'tokens.css has a :root block');
  const rootDefs = tokenNames(cssBlockAt(tokens, rootIndex));

  const used = [...new Set([...wikiCss.matchAll(/var\(--([a-z0-9-]+)/g)].map(m => m[1]))];
  assert.ok(used.length >= 20, 'wiki.css consumes the shared token set');
  const undefinedTokens = used.filter(t => !rootDefs.has(t));
  assert.deepEqual(undefinedTokens, [], 'a var(--x) with no :root definition resolves to nothing — the wiki would silently lose that style');

  /* The dark palette must redefine every COLOUR token wiki.css consumes;
     the remaining tokens are sizes/fonts/radii that legitimately do not
     flip. If a new colour token is used by wiki.css it must be added here
     (and to the dark blocks). */
  const COLOUR_TOKENS = ['bg', 'surface', 'surface-2', 'surface-3', 'sunken', 'border', 'divider', 'text', 'text-2', 'text-3', 'text-4', 'accent'];
  for (const token of COLOUR_TOKENS) {
    assert.ok(used.includes(token), `wiki.css uses --${token} (keeps this list honest)`);
  }

  const darkIndex = tokens.indexOf(":root[data-theme='dark']");
  assert.ok(darkIndex !== -1, 'the explicit dark theme selector exists');
  const darkBlock = cssBlockAt(tokens, darkIndex);
  const darkDefs = tokenNames(darkBlock);
  assert.match(darkBlock, /color-scheme:\s*dark/, 'the explicit dark block declares color-scheme: dark');

  const mediaIndex = tokens.indexOf('@media (prefers-color-scheme: dark)');
  assert.ok(mediaIndex !== -1, 'the OS-preference fallback media query exists');
  const mediaBlock = cssBlockAt(tokens, mediaIndex);
  assert.ok(mediaBlock.includes(":root:not([data-theme='light'])"), 'the OS fallback must yield to an explicit light choice');
  const osDarkDefs = tokenNames(mediaBlock);
  assert.match(mediaBlock, /color-scheme:\s*dark/, 'the OS fallback declares color-scheme: dark');

  for (const token of COLOUR_TOKENS) {
    assert.ok(darkDefs.has(token), `:root[data-theme='dark'] redefines --${token}`);
    assert.ok(osDarkDefs.has(token), `the prefers-color-scheme block redefines --${token}`);
  }
});

/* ================================================================== *
 * WIKI-07 — the sidebar is on the LEFT: before the article in the    *
 *           DOM and the first grid column.                           *
 * ================================================================== */

test('WIKI-07: the served sidebar precedes the article and is the layout grid’s first column', async () => {
  const html = await (await get('/wiki/en/')).text();
  const aside = html.indexOf('<aside class="wiki-sidebar">');
  const main = html.indexOf('<main class="wiki-main">');
  assert.ok(aside !== -1, 'the sidebar is rendered');
  assert.ok(main !== -1, 'the article column is rendered');
  assert.ok(aside < main, 'the sidebar comes before the main column in document order');

  const css = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'wiki.css'), 'utf8');
  assert.match(
    css,
    /\.wiki-layout \{[^}]*grid-template-columns:\s*260px minmax\(0, 1fr\)/,
    'the first grid track is the 260px sidebar, so it renders on the left',
  );
});

/* ================================================================== *
 * WIKI-08 — search across ALL pages, and the client actually wires   *
 * ================================================================== */

test('WIKI-08: every page is reachable by searching its own title (en + fr)', () => {
  for (const lang of LANGS) {
    const pages = corpusPages(lang);
    const index = buildSearchIndex(pages)[lang];
    assert.equal(index.length, pages.length, `${lang}: the index covers every page`);

    const unreachable = [];
    for (const page of pages) {
      const hits = rankResults(page.title, index);
      if (!hits.some(h => h.slug === page.slug)) unreachable.push(`${page.slug} ("${page.title}")`);
    }
    assert.deepEqual(unreachable, [], `${lang}: these pages cannot be found by their own title — full-text search does not cover the corpus`);
  }
});

/* Minimal DOM fakes: enough for initSearch, and an innerHTML trap so a
   regression to HTML-string rendering fails loudly (T-135-06). */
function fakeElement(tag) {
  return {
    tagName: tag,
    className: '',
    href: '',
    children: [],
    _text: '',
    get textContent() {
      return this._text;
    },
    set textContent(value) {
      this._text = String(value);
      if (this._text === '') this.children = [];
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    appendChild(node) {
      this.children.push(node);
      return node;
    },
    contains() {
      return false;
    },
    get innerHTML() {
      throw new Error('innerHTML must never be used — results are textContent-only');
    },
    set innerHTML(_value) {
      throw new Error('innerHTML must never be used — results are textContent-only');
    },
  };
}

const SEARCH_INDEX = [
  {
    slug: 'taches',
    title: 'Tâches',
    section: 'user-guide',
    order: 2,
    headings: ['Statuts'],
    text: 'les tâches de votre espace de travail',
  },
  {
    slug: 'equipes',
    title: 'Équipes',
    section: 'user-guide',
    order: 3,
    headings: [],
    text: 'assigner des tâches aux équipes',
  },
];

function installSearchDom() {
  const state = { fetched: [], inputHandler: null, docListeners: {} };
  const input = {
    value: '',
    addEventListener(type, handler) {
      if (type === 'input') state.inputHandler = handler;
    },
    removeEventListener() {},
  };
  const results = fakeElement('div');
  globalThis.document = {
    createElement: fakeElement,
    addEventListener(type, handler) {
      state.docListeners[type] = handler;
    },
    removeEventListener() {},
    getElementById: () => null,
  };
  globalThis.fetch = async url => {
    state.fetched.push(String(url));
    return { ok: true, json: async () => SEARCH_INDEX };
  };
  return { state, input, results };
}

test('WIKI-08: the client fetches the page-language index once and renders ranked hits without innerHTML', async () => {
  const savedDocument = globalThis.document;
  const savedFetch = globalThis.fetch;
  try {
    const { state, input, results } = installSearchDom();
    const handle = initSearch({ inputEl: input, resultsEl: results, lang: 'fr' });
    assert.ok(handle, 'initSearch returns a handle when both elements exist');

    input.value = 'tâches';
    state.inputHandler();
    await new Promise(resolve => setTimeout(resolve, 0));

    assert.deepEqual(state.fetched, ['/wiki/fr/search-index.json'], 'one fetch, from the page’s own language');

    assert.equal(results.children.length, 2, 'ranked hits are rendered');
    const [first, second] = results.children;
    assert.equal(first.tagName, 'a', 'a hit is a link');
    assert.equal(first.href, '/wiki/fr/taches', 'the title hit navigates to its page');
    assert.equal(first.children[0].textContent, 'Tâches', 'the hit title is plain text');
    assert.equal(second.href, '/wiki/fr/equipes', 'the body hit follows the title hit');
    assert.ok(second.children[1].textContent.length > 0, 'the hit carries a snippet');
    assert.ok(!/[<>]/.test(second.children[1].textContent), 'the snippet is plain text');

    /* A second query must reuse the fetched index — no refetch per keystroke. */
    input.value = 'équipes';
    state.inputHandler();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.fetched.length, 1, 'the index is fetched once per page load');
    assert.equal(results.children.length, 1);
    assert.equal(results.children[0].href, '/wiki/fr/equipes');

    /* Empty query clears the list (no stale hits left on screen). */
    input.value = '   ';
    state.inputHandler();
    assert.equal(results.children.length, 0, 'an empty query clears the results');

    handle.destroy();
  } finally {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
    if (savedFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = savedFetch;
  }
});

test('WIKI-08: loading search.js on a page auto-wires the search box and derives the language from data-lang', async () => {
  const savedDocument = globalThis.document;
  const savedFetch = globalThis.fetch;
  try {
    const state = { fetched: [], inputHandler: null };
    const input = {
      value: '',
      addEventListener(type, handler) {
        if (type === 'input') state.inputHandler = handler;
      },
      removeEventListener() {},
    };
    const results = fakeElement('div');
    globalThis.document = {
      createElement: fakeElement,
      addEventListener() {},
      removeEventListener() {},
      getElementById: id => (id === 'wiki-search' ? input : id === 'wiki-search-results' ? results : null),
      /* findLanguage(document) reads [data-lang] from the page. */
      querySelector: selector => (selector === '[data-lang]' ? { getAttribute: name => (name === 'data-lang' ? 'fr' : null) } : null),
    };
    globalThis.fetch = async url => {
      state.fetched.push(String(url));
      return { ok: true, json: async () => SEARCH_INDEX };
    };

    /* A distinct URL bypasses the module cache so the auto-start tail runs
       against the fake page — exactly what a browser does on page load. */
    const mod = await import('../src/wiki/search.js?autostart-validation');
    assert.equal(typeof mod.initSearch, 'function');
    assert.ok(state.inputHandler, 'the page load wired an input listener');

    input.value = 'tâches';
    state.inputHandler();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(state.fetched, ['/wiki/fr/search-index.json'], 'the fetch follows the page’s data-lang');
    assert.equal(results.children[0].href, '/wiki/fr/taches');
  } finally {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
    if (savedFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = savedFetch;
  }
});

/* ================================================================== *
 * WIKI-09 — the LIVE switcher maps the same slug both ways, and the  *
 *           glossary’s own term is the one the FR chrome uses.       *
 * ================================================================== */

test('WIKI-09: the served switcher maps the same slug in both directions', async () => {
  const en = await (await get('/wiki/en/tasks')).text();
  assert.ok(en.includes('class="wiki-lang-switch" href="/wiki/fr/tasks" hreflang="fr"'), 'EN page links to the same slug in FR');

  const fr = await (await get('/wiki/fr/tasks')).text();
  assert.ok(fr.includes('class="wiki-lang-switch" href="/wiki/en/tasks" hreflang="en"'), 'FR page links to the same slug in EN');
  assert.ok(fr.includes('<html lang="fr">'), 'the served FR page declares its language');
  assert.ok(fr.includes('Guide utilisateur') && fr.includes('Guide développeur'), 'served FR chrome labels');
  assert.ok(!fr.includes('User Guide') && !fr.includes('Developer Guide'), 'no EN label leaks into the served FR page');
});

test('WIKI-09: the glossary’s defined term for “breadcrumb” is the term the FR chrome uses', () => {
  const glossary = fs.readFileSync(path.join(ROOT, 'docs', 'i18n-fr-glossary.md'), 'utf8');
  const row = /^\|\s*breadcrumb\s*\|\s*([^|]+?)\s*\|/im.exec(glossary);
  assert.ok(row, 'the glossary defines a FR term for "breadcrumb"');
  const frTerm = row[1].trim();
  assert.ok(frTerm.length > 0, 'the glossary row is not empty');

  const labels = chromeLabels('fr');
  assert.ok(labels.crumbsAria.toLowerCase().includes(frTerm.toLowerCase()), `FR chrome must use the glossary term "${frTerm}" (got "${labels.crumbsAria}")`);
  assert.ok(chromeLabels('en').crumbsAria.toLowerCase().includes('breadcrumb'), 'the EN chrome uses the glossary’s English term');
});
