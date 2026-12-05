/* Wiki client search suite (135-04): the pure rank/filter logic in
   src/wiki/search.js (served at /wiki/search.js via plan 02's generalized
   chrome route) and the shell wiring in src/core/wiki-site.js.

   Locked UX (135-CONTEXT): sidebar search box, live ranked results as you
   type — title > headings > body — AND semantics for multi-word queries,
   top-8 cap, {slug,title,snippet} results, no modal, no in-page highlight.
   CSP discipline: results rendered with createElement/textContent only
   (T-135-06), the shell ships the script as an EXTERNAL reference. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { rankResults, matchEntry, topN, findLanguage, initSearch } from '../src/wiki/search.js';
import { buildSearchIndex, renderPage, parseWikiDoc, renderMarkdown } from '../src/core/wiki-site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');

/* ------------------------------------------------------------------ *
 * Task 1 — pure rank/filter logic                                     *
 * ------------------------------------------------------------------ */

const IDX = [
  {
    slug: 'tasks',
    title: 'Tasks',
    section: 'user-guide',
    order: 4,
    headings: ['Statuses', 'Subtasks'],
    text: 'The tasks view lists everything. Sort and group the work.',
  },
  {
    slug: 'filters',
    title: 'Filters and views',
    section: 'user-guide',
    order: 5,
    headings: ['Saved filters'],
    text: 'Filters narrow the tasks list to what matters.',
  },
  {
    slug: 'api',
    title: 'REST API',
    section: 'developer-guide',
    order: 10,
    headings: ['Endpoints'],
    text: 'Everything is reachable over HTTP with a session cookie.',
  },
];

test('rankResults: title match outranks headings match outranks body match', () => {
  const results = rankResults('tasks', IDX);
  assert.ok(results.length >= 2);
  assert.equal(results[0].slug, 'tasks', 'title hit must rank first');
  assert.equal(results[1].slug, 'filters', 'body hit must rank below the title hit');
});

test('rankResults: headings match ranks between title and body', () => {
  const idx = [
    { slug: 'a', title: 'Alpha', headings: ['Teams'], text: 'nothing relevant', order: 1 },
    { slug: 'b', title: 'Teams guide', headings: ['Intro'], text: 'teams of teams', order: 2 },
    { slug: 'c', title: 'Beta', headings: ['Other'], text: 'plain text', order: 3 },
  ];
  const results = rankResults('teams', idx);
  assert.equal(results[0].slug, 'b', 'title hit first');
  assert.equal(results[1].slug, 'a', 'headings hit second');
});

test('rankResults: case-insensitive matching', () => {
  const results = rankResults('REST', IDX);
  assert.equal(results[0].slug, 'api');
  const fr = rankResults('tasks', IDX);
  assert.ok(fr.length > 0);
});

test('rankResults: empty or whitespace-only query returns empty results', () => {
  assert.deepEqual(rankResults('', IDX), []);
  assert.deepEqual(rankResults('   ', IDX), []);
  assert.deepEqual(rankResults('\t\n', IDX), []);
});

test('rankResults: multi-word queries use AND semantics — all words must match somewhere', () => {
  /* "tasks" matches entry 1 (title) and entry 2 (body); "narrow" only
     matches entry 2 — so AND leaves only entry 2. */
  const results = rankResults('tasks narrow', IDX);
  assert.equal(results.length, 1);
  assert.equal(results[0].slug, 'filters');

  /* no entry contains both words of a misspelled pair */
  assert.deepEqual(rankResults('tasks zzzznope', IDX), []);
});

test('rankResults: results capped at 8, each carries {slug,title,snippet}', () => {
  const big = Array.from({ length: 20 }, (_, i) => ({
    slug: 'p' + i,
    title: 'Page ' + i,
    section: 'user-guide',
    order: i,
    headings: [],
    text: 'needle in page ' + i,
  }));
  const results = rankResults('needle', big);
  assert.equal(results.length, 8, 'top-8 cap');
  for (const r of results) {
    assert.ok(typeof r.slug === 'string' && r.slug.length > 0);
    assert.ok(typeof r.title === 'string' && r.title.length > 0);
    assert.ok(typeof r.snippet === 'string', 'snippet must be present');
  }
  /* stable tiebreak: index order among equal-tier hits */
  assert.deepEqual(
    results.map(r => r.slug),
    big.slice(0, 8).map(p => p.slug),
  );
});

test('rankResults: snippet is extracted body text around the match, plain text', () => {
  const results = rankResults('reachable', IDX);
  const hit = results.find(r => r.slug === 'api');
  assert.ok(hit);
  assert.match(hit.snippet, /[Rr]eachable/);
  assert.ok(!hit.snippet.includes('<'), 'snippet must be plain text, no tags');
});

test('matchEntry: tier 0 title, 1 headings, 2 body, -1 no match', () => {
  assert.equal(matchEntry(IDX[0], 'tasks'), 0);
  assert.equal(matchEntry(IDX[0], 'statuses'), 1);
  assert.equal(matchEntry(IDX[0], 'sort'), 2);
  assert.equal(matchEntry(IDX[0], 'zzzznope'), -1);
});

test('topN: truncates and never mutates the input', () => {
  const arr = [1, 2, 3];
  assert.deepEqual(topN(arr, 2), [1, 2]);
  assert.deepEqual(arr, [1, 2, 3]);
  assert.deepEqual(topN(arr, 10), [1, 2, 3]);
});

test('findLanguage: reads data-lang from an HTML string, defaults to en', () => {
  assert.equal(findLanguage('<body class="wiki" data-lang="fr">'), 'fr');
  assert.equal(findLanguage('<body data-lang="en">'), 'en');
  assert.equal(findLanguage('<html lang="fr"><body></body></html>'), 'fr', 'html lang fallback');
  assert.equal(findLanguage('<body>nothing</body>'), 'en');
  assert.equal(findLanguage('<body data-lang="de">'), 'en', 'unsupported language falls back');
});

/* ------------------------------------------------------------------ *
 * Task 1 — shell wiring (search box slot + external script tag)       *
 * ------------------------------------------------------------------ */

const DOC = parseWikiDoc(
  ['---', 'title: Tasks', 'section: user-guide', 'order: 4', 'lang: en', 'slug: tasks', '---', '', '# Tasks', '', 'Body text.', ''].join('\n'),
);

test('shell: search box, results container, external /wiki/search.js and data-lang per language', () => {
  for (const lang of ['en', 'fr']) {
    const html = renderPage(DOC, { lang, slug: 'tasks', nav: [] });
    assert.match(html, /<input class="wiki-search" id="wiki-search"/, 'search input present');
    assert.match(html, /id="wiki-search-results" aria-live="polite"/, 'results container present and a polite live region from first paint (D-09)');
    assert.match(html, /<script src="\/wiki\/search\.js" type="module"><\/script>/, 'external search script');
    assert.match(html, new RegExp('data-lang="' + lang + '"'), 'per-language data-lang');
    /* per-language labels from the chrome dict */
    assert.ok(html.includes(lang === 'fr' ? 'Rechercher dans le wiki' : 'Search the wiki'));
    /* findLanguage must resolve the shell's own language */
    assert.equal(findLanguage(html), lang);
  }
});

test('shell: no inline <script> — CSP script-src self discipline', () => {
  const html = renderPage(DOC, { lang: 'en', slug: 'tasks', nav: [] });
  const inline = [...html.matchAll(/<script\b([^>]*)>/g)].filter(m => !/\bsrc=/.test(m[1]));
  assert.deepEqual(inline, [], 'every script tag must carry src');
});

/* ------------------------------------------------------------------ *
 * 148 Task 1 — zero-hit empty state (WUX-01, D-01/D-02/D-10)          *
 * ------------------------------------------------------------------ */

function fakeEl(tag) {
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

function installEmptyStateDom({ lang = 'en', fetchResponse, fetchOverride } = {}) {
  const savedDocument = globalThis.document;
  const savedFetch = globalThis.fetch;
  const state = { fetched: [], inputHandler: null };
  const input = fakeEl('input');
  input.addEventListener = (type, handler) => {
    if (type === 'input') state.inputHandler = handler;
  };
  input.removeEventListener = () => {};
  const results = fakeEl('div');
  globalThis.document = {
    createElement: fakeEl,
    addEventListener() {},
    removeEventListener() {},
    getElementById: () => null,
    querySelector: selector => (selector === '[data-lang]' ? { getAttribute: name => (name === 'data-lang' ? lang : null) } : null),
  };
  globalThis.fetch = async url => {
    state.fetched.push(String(url));
    if (fetchOverride) return fetchOverride(url);
    return fetchResponse || { ok: true, json: async () => [] };
  };
  return {
    state,
    input,
    results,
    restore() {
      if (savedDocument === undefined) delete globalThis.document;
      else globalThis.document = savedDocument;
      if (savedFetch === undefined) delete globalThis.fetch;
      else globalThis.fetch = savedFetch;
    },
  };
}

test('zero-hit query renders the localized empty state with a browse-all link (WUX-01)', async () => {
  const dom = installEmptyStateDom({ lang: 'en' });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    dom.input.value = 'zzzznope';
    dom.state.inputHandler();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(dom.state.fetched, ['/wiki/en/search-index.json'], 'the empty index is fetched once');

    assert.equal(dom.results.children.length, 2, 'message paragraph + browse-all anchor');
    const [msg, browse] = dom.results.children;
    assert.equal(msg.className, 'wiki-search-empty');
    assert.ok(msg.textContent.includes('zzzznope'), 'the message echoes the query as plain text');
    assert.ok(!/[<>]/.test(msg.textContent), 'the echoed query never carries markup');
    assert.equal(browse.tagName, 'a');
    assert.equal(browse.className, 'wiki-search-empty-browse');
    assert.equal(browse.href, '/wiki/en/', 'browse-all targets the language root (D-10: a real link)');
    assert.equal(browse.textContent, 'Browse all wiki pages');

    /* a hit query afterwards replaces the empty state with real hits */
    handle.destroy();
  } finally {
    dom.restore();
  }
});

test('zero-hit query in FR renders the FR browse-all anchor targeting /wiki/fr/', async () => {
  const dom = installEmptyStateDom({ lang: 'fr' });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'fr' });
    dom.input.value = 'aucun-sens';
    dom.state.inputHandler();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(dom.results.children[0].className, 'wiki-search-empty');
    assert.equal(dom.results.children[1].href, '/wiki/fr/');
    assert.equal(dom.results.children[1].textContent, 'Parcourir toutes les pages du wiki');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

/* ------------------------------------------------------------------ *
 * 148 Task 2 — fetch-error state + retry + stale guard (D-04/D-05)    *
 * ------------------------------------------------------------------ */

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test('fetch rejection renders the distinct error state, not the empty state (D-04)', async () => {
  const dom = installEmptyStateDom({ lang: 'en', fetchOverride: () => Promise.reject(new TypeError('Failed to fetch')) });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    dom.input.value = 'anything';
    dom.state.inputHandler();
    await tick();
    await tick();
    assert.equal(dom.results.children.length, 1, 'a child node is present (never :empty — the CSS trap)');
    const err = dom.results.children[0];
    assert.equal(err.className, 'wiki-search-error', 'the error class, NOT wiki-search-empty');
    assert.ok(err.textContent.includes('temporarily unavailable'), 'localized "search unavailable" copy');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

test('non-OK index response (r.ok false) routes through the same error state (D-04)', async () => {
  const dom = installEmptyStateDom({ lang: 'en', fetchResponse: { ok: false, status: 404, json: async () => [] } });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    dom.input.value = 'anything';
    dom.state.inputHandler();
    await tick();
    await tick();
    assert.equal(dom.results.children.length, 1);
    assert.equal(dom.results.children[0].className, 'wiki-search-error');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

test('after an error the NEXT input event issues a NEW fetch — indexPromise reset (D-05)', async () => {
  let calls = 0;
  const dom = installEmptyStateDom({
    lang: 'en',
    fetchOverride: () => {
      calls++;
      return Promise.reject(new TypeError('down'));
    },
  });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    dom.input.value = 'first';
    dom.state.inputHandler();
    await tick();
    await tick();
    assert.equal(dom.results.children[0].className, 'wiki-search-error');
    assert.equal(calls, 1);

    dom.input.value = 'second';
    dom.state.inputHandler();
    await tick();
    await tick();
    assert.equal(calls, 2, 'the next keystroke refetches — no cached rejected promise');
    assert.equal(dom.results.children[0].className, 'wiki-search-error', 'still the error state (index still down)');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

test('a stale in-flight render never overwrites a newer query output (hit → miss → hit stays honest)', async () => {
  let resolveIndex;
  const dom = installEmptyStateDom({
    lang: 'en',
    fetchOverride: () =>
      new Promise(res => {
        resolveIndex = res;
      }),
  });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    /* first dispatch: slow index fetch in flight for query "alpha" */
    dom.input.value = 'alpha';
    dom.state.inputHandler();
    await tick();
    assert.equal(dom.state.fetched.length, 1);

    /* newer query typed while the older dispatch is still pending */
    dom.input.value = 'beta';
    dom.state.inputHandler();
    await tick();

    /* the index resolves once; BOTH dispatches see it — only the newest
       may render */
    resolveIndex({
      ok: true,
      json: async () => [
        { slug: 'alpha-page', title: 'Alpha page', headings: [], text: 'alpha alpha alpha', order: 1 },
        { slug: 'beta-page', title: 'Beta page', headings: [], text: 'beta beta beta', order: 2 },
      ],
    });
    await tick();
    await tick();

    const slugs = dom.results.children.map(c => c.href);
    assert.ok(
      slugs.some(h => h.endsWith('/beta-page')),
      "the newest query's hits are rendered",
    );
    assert.ok(!slugs.some(h => h.endsWith('/alpha-page')), 'the older dispatch never overwrites the newer render');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

test('clearing the input clears resultsEl including any error/empty state', async () => {
  const dom = installEmptyStateDom({ lang: 'en', fetchResponse: { ok: false, status: 500, json: async () => [] } });
  try {
    const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang: 'en' });
    dom.input.value = 'boom';
    dom.state.inputHandler();
    await tick();
    await tick();
    assert.equal(dom.results.children.length, 1, 'error state rendered');
    dom.input.value = '';
    dom.state.inputHandler();
    assert.equal(dom.results.children.length, 0, 'empty query clears everything');
    handle.destroy();
  } finally {
    dom.restore();
  }
});

/* ------------------------------------------------------------------ *
 * 148 — SEARCH_COPY catalogue (wiki in-file {en,fr} discipline)       *
 * ------------------------------------------------------------------ */

test('SEARCH_COPY catalogue: both languages carry the full copy set, mutually distinct', async () => {
  /* The copy lives in src/wiki/search.js — verify by importing with the
     DOM shim absent (the module tail is guarded) and rendering both
     states per language through a shimmed initSearch. */
  for (const lang of ['en', 'fr']) {
    let failing = true;
    const dom = installEmptyStateDom({
      lang,
      fetchOverride: () => (failing ? { ok: false, status: 503, json: async () => [] } : { ok: true, json: async () => [] }),
    });
    try {
      const handle = initSearch({ inputEl: dom.input, resultsEl: dom.results, lang });
      dom.input.value = 'qqq';
      dom.state.inputHandler();
      await new Promise(resolve => setTimeout(resolve, 0));
      await new Promise(resolve => setTimeout(resolve, 0));
      const errText = dom.results.children[0].textContent;
      assert.ok(errText.length > 10, `${lang}: error copy is real prose, not a key`);
      failing = false; /* the next keystroke refetches (D-05) and now hits an empty index */
      dom.state.inputHandler();
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(dom.results.children.length, 2, `${lang}: empty state has message + browse link`);
      assert.notEqual(dom.results.children[0].textContent, errText, `${lang}: empty and error copy differ (D-04)`);
      handle.destroy();
    } finally {
      dom.restore();
    }
  }
});

/* ------------------------------------------------------------------ *
 * Task 2 — index-shape integration (real corpus, no server)           *
 * ------------------------------------------------------------------ */

function corpusPages(lang) {
  return fs
    .readdirSync(path.join(WIKI, lang))
    .filter(n => n.endsWith('.md'))
    .sort()
    .map(n => {
      const raw = fs.readFileSync(path.join(WIKI, lang, n), 'utf8');
      const doc = parseWikiDoc(raw);
      assert.ok(doc, n + ': schema must pass');
      return {
        slug: doc.slug,
        title: doc.title,
        section: doc.section,
        order: doc.order,
        lang,
        html: renderMarkdown(doc.body, { lang }),
      };
    });
}

test('search-index over the real corpus: a body-only word finds the right page (en + fr)', () => {
  for (const lang of ['en', 'fr']) {
    const pages = corpusPages(lang);
    const index = buildSearchIndex(pages);
    assert.ok(index[lang].length >= 30, 'per-language index covers the corpus');

    /* find a word that appears ONLY in one page's body (never in any
       title or heading) — then the search must return exactly that page. */
    const titlesAndHeadings = new Set();
    for (const e of index[lang]) {
      for (const w of e.title.toLowerCase().split(/\W+/)) titlesAndHeadings.add(w);
      for (const h of e.headings) for (const w of h.toLowerCase().split(/\W+/)) titlesAndHeadings.add(w);
    }
    let target = null;
    let bodyWord = null;
    for (const e of index[lang]) {
      const words = [
        ...new Set(
          e.text
            .toLowerCase()
            .split(/\s+/)
            .map(w => w.replace(/\W+/g, '')),
        ),
      ].filter(w => w.length >= 6 && !titlesAndHeadings.has(w));
      for (const w of words) {
        const hits = index[lang].filter(x => x.text.toLowerCase().includes(w));
        if (hits.length === 1) {
          target = e;
          bodyWord = w;
          break;
        }
      }
      if (target) break;
    }
    assert.ok(target && bodyWord, `found a body-only word in ${lang}`);

    const results = rankResults(bodyWord, index[lang]);
    assert.ok(results.length >= 1);
    assert.equal(results[0].slug, target.slug, `${lang}: body word "${bodyWord}" must find "${target.slug}"`);

    /* the fetch path the client derives must match the served route */
    const html = renderPage(DOC, { lang, slug: 'tasks', nav: [] });
    assert.match(html, new RegExp('data-lang="' + lang + '"'));
    /* search.js fetches /wiki/{lang}/search-index.json — the served route */
    const fetchPath = '/wiki/' + findLanguage(html) + '/search-index.json';
    assert.equal(fetchPath, '/wiki/' + lang + '/search-index.json');
  }
});

test('search-index shape: entries carry the locked {slug,title,section,order,headings,text}', () => {
  const index = buildSearchIndex(corpusPages('en'));
  for (const e of index.en) {
    assert.ok(typeof e.slug === 'string');
    assert.ok(typeof e.title === 'string');
    assert.ok(['user-guide', 'developer-guide'].includes(e.section));
    assert.ok(Number.isInteger(e.order));
    assert.ok(Array.isArray(e.headings));
    assert.ok(typeof e.text === 'string');
  }
});

test('integration: language isolation — an FR word never matches the EN index and vice versa', () => {
  const en = buildSearchIndex(corpusPages('en'));
  const fr = buildSearchIndex(corpusPages('fr'));

  /* pick a real FR body word that does not exist in the EN corpus text */
  const enAll = en.en.map(e => e.text.toLowerCase()).join(' ');
  let frWord = null;
  outer: for (const e of fr.fr) {
    for (const w of [
      ...new Set(
        e.text
          .toLowerCase()
          .split(/\s+/)
          .map(x => x.replace(/\W+/g, '')),
      ),
    ]) {
      if (w.length >= 7 && !enAll.includes(w)) {
        frWord = w;
        break outer;
      }
    }
  }
  assert.ok(frWord, 'found an FR-only word');
  assert.deepEqual(rankResults(frWord, en.en), [], 'FR word must not leak into EN results');
  const frHits = rankResults(frWord, fr.fr);
  assert.ok(frHits.length >= 1, 'FR word must hit its own index');
  assert.ok(
    fr.fr.some(e => e.slug === frHits[0].slug),
    'hit resolves to an FR slug',
  );

  /* the shell's data-lang drives the fetch path per language */
  for (const lang of ['en', 'fr']) {
    const html = renderPage(DOC, { lang, slug: 'tasks', nav: [] });
    assert.equal(findLanguage(html), lang);
    assert.ok(html.includes('/wiki/search.js'), 'external script reference per page');
    assert.ok(!/<script(?![^>]*src=)/.test(html), 'no inline script in shell output');
  }
});
