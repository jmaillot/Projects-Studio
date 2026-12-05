/* =====================================================================
   SEARCH (135-04) — the wiki's client-side full-text search, served at
   /wiki/search.js through plan 02's generalized chrome route (src/wiki/
   containment-guarded, .js/.css only). Loaded as an EXTERNAL module
   (<script src="/wiki/search.js" type="module">) — CSP script-src 'self'
   forbids inline scripts.

   Locked UX (135-CONTEXT): sidebar search box with live ranked results
   as you type; ranking title > headings > body; AND semantics for
   multi-word queries; top-8 cap; {slug,title,snippet} results; no
   modal, no in-page highlight. One fetch of the per-language index
   (/wiki/{lang}/search-index.json, plan 02 route), language derived
   from the page's data-lang.

   T-135-06 (Tampering): the results list is built with
   createElement/textContent ONLY — the user query and index text never
   pass through innerHTML. The pure functions (matchEntry, topN,
   rankResults, findLanguage) are DOM-free so node --test pins every
   behavior without a browser.
   ===================================================================== */

/* Case-insensitive substring tier: 0 title, 1 headings, 2 body, -1 miss. */
export function matchEntry(entry, word) {
  const needle = String(word || '').toLowerCase();
  if (!needle) return -1;
  if (
    String(entry.title || '')
      .toLowerCase()
      .includes(needle)
  )
    return 0;
  if (
    (entry.headings || []).some(h =>
      String(h || '')
        .toLowerCase()
        .includes(needle),
    )
  )
    return 1;
  if (
    String(entry.text || '')
      .toLowerCase()
      .includes(needle)
  )
    return 2;
  return -1;
}

/* Pure truncate (never mutates the input). */
export function topN(results, n) {
  return (results || []).slice(0, Math.max(0, n));
}

/* Plain-text snippet around the first match of `word` in `text` — no
   tags ever reach it (the index text is already tag-stripped), and it is
   rendered with textContent downstream (T-135-06). */
function snippetFor(text, word, radius = 60) {
  const hay = String(text || '');
  const i = hay.toLowerCase().indexOf(String(word || '').toLowerCase());
  if (i < 0) return hay.slice(0, radius * 2).trim();
  const start = Math.max(0, i - radius);
  const end = Math.min(hay.length, i + word.length + radius);
  return (start > 0 ? '…' : '') + hay.slice(start, end).trim() + (end < hay.length ? '…' : '');
}

/* rankResults(query, index): AND semantics — every whitespace-separated
   word must match somewhere in the entry (title, headings or body). An
   entry's tier is the WORST field any of its words matched, so a title
   hit is dragged down by a second word that only matched the body —
   ranking stays honest for multi-word queries. Ties break on index
   order (front-matter `order`). Returns top-8 {slug,title,snippet}. */
export function rankResults(query, index, limit = 8) {
  const words = String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];
  const scored = [];
  for (let i = 0; i < (index || []).length; i++) {
    const entry = index[i];
    let tier = 0;
    let ok = true;
    for (const w of words) {
      const t = matchEntry(entry, w);
      if (t < 0) {
        ok = false;
        break;
      }
      if (t > tier) tier = t;
    }
    if (ok) scored.push({ entry, tier, pos: i });
  }
  scored.sort((a, b) => a.tier - b.tier || a.pos - b.pos);
  return topN(scored, limit).map(({ entry, tier }) => ({
    slug: entry.slug,
    title: entry.title,
    snippet: snippetFor(entry.text, words.find(w => matchEntry(entry, w) === 2) || words[0]),
    tier,
  }));
}

/* The page's language: the shell stamps data-lang on <body> (135-01/04).
   Accepts an HTML string (testable without a DOM) or a document/root.
   Supported languages only, else html lang, else 'en'. */
export function findLanguage(root) {
  const SUPPORTED = ['en', 'fr'];
  let raw = null;
  if (typeof root === 'string') {
    const m = /data-lang="(en|fr)"/.exec(root);
    raw = m ? m[1] : /lang="(en|fr)"/.exec(root) ? RegExp.$1 : null;
  } else if (root && typeof root.querySelector === 'function') {
    const el = root.querySelector('[data-lang]') || (root.documentElement && root.documentElement.lang ? root.documentElement : null);
    raw = el ? el.getAttribute('data-lang') || el.getAttribute('lang') : null;
  }
  return SUPPORTED.includes(raw) ? raw : 'en';
}

/* The wiki's client-side search copy — an in-file {en, fr} catalogue, the
   same discipline as wiki-site.js's chromeLabels: the wiki is decoupled
   from the SPA locale registry on purpose (the no-French-byte gate), so
   the catalogue lives in-file and is pinned by test/wiki-search.test.mjs.
   {q} is replaced with the query via .replace — the query itself rides
   textContent only (T-135-06), never innerHTML. */
const SEARCH_COPY = {
  en: {
    emptyFor: 'No results for \u201C{q}\u201D',
    browseAll: 'Browse all wiki pages',
    unavailable: 'Search is temporarily unavailable. Try typing again.',
  },
  fr: {
    emptyFor: 'Aucun résultat pour « {q} »',
    browseAll: 'Parcourir toutes les pages du wiki',
    unavailable: 'La recherche est momentanément indisponible. Retapez pour réessayer.',
  },
};

/* DOM wiring. Fetches /wiki/{lang}/search-index.json ONCE (lazily, on
   the first non-empty query), listens to `input`, renders ranked results
   as links, clears on empty query or a pointer-down outside the results
   (a pointerdown — not click — so choosing a hit before blur wins).
   Returns a tiny handle with destroy() for tests/cleanup. */
export function initSearch({ inputEl, resultsEl, lang } = {}) {
  if (!inputEl || !resultsEl) return null;
  const language = lang || findLanguage(document);
  const copy = SEARCH_COPY[language] || SEARCH_COPY.en;
  let indexPromise = null;
  const getIndex = () => {
    if (!indexPromise) {
      indexPromise = fetch('/wiki/' + language + '/search-index.json').then(r => {
        if (!r.ok) throw new Error('search index ' + r.status);
        return r.json();
      });
    }
    return indexPromise;
  };

  const render = results => {
    /* T-135-06: createElement/textContent only — never innerHTML. */
    resultsEl.textContent = '';
    for (const r of results) {
      const a = document.createElement('a');
      a.className = 'wiki-search-hit';
      a.href = '/wiki/' + language + '/' + r.slug;
      const title = document.createElement('span');
      title.className = 'wiki-search-hit-title';
      title.textContent = r.title;
      const snippet = document.createElement('span');
      snippet.className = 'wiki-search-hit-snippet';
      snippet.textContent = r.snippet;
      a.append(title, snippet);
      resultsEl.appendChild(a);
    }
  };

  /* Zero-hit state (148, D-01/D-02): the localized "no results" message
     echoing the query, plus a real browse-all link — no fake suggestions.
     Element children are mandatory: `.wiki-search-results:empty` hides the
     container, so a bare text node would be invisible. The query rides
     textContent only (T-135-06). */
  const renderEmpty = q => {
    const p = document.createElement('p');
    p.className = 'wiki-search-empty';
    p.textContent = copy.emptyFor.replace('{q}', q);
    const browse = document.createElement('a');
    browse.className = 'wiki-search-empty-browse';
    browse.href = '/wiki/' + language + '/';
    browse.textContent = copy.browseAll;
    resultsEl.textContent = '';
    resultsEl.append(p, browse);
  };

  /* Fetch-error state (148, D-04): distinct copy and class from the
     zero-hit state — a failed index fetch is not a "no results". Element
     child again (:empty trap). No retry link, no auto-retry (D-05): the
     recovery IS the next keystroke, because the catch resets indexPromise
     so the next input refetches instead of re-awaiting the cached
     rejection. */
  const renderError = () => {
    const p = document.createElement('p');
    p.className = 'wiki-search-error';
    p.textContent = copy.unavailable;
    resultsEl.textContent = '';
    resultsEl.appendChild(p);
  };

  /* Monotonic token per dispatch: only the most recent onInput may render.
     A late-resolving promise (hit, zero-hit or error) whose token is no
     longer current discards its output, so an older fetch can never
     overwrite a newer query's state. */
  let seq = 0;

  const onInput = () => {
    const q = inputEl.value;
    const token = ++seq;
    if (!q.trim()) {
      resultsEl.textContent = '';
      return;
    }
    getIndex()
      .then(index => {
        if (token !== seq) return;
        const results = rankResults(q, index);
        if (results.length) render(results);
        else renderEmpty(q);
      })
      .catch(() => {
        if (token !== seq) return;
        indexPromise = null; /* D-05: retry on the next keystroke */
        renderError();
      });
  };

  const onDocDown = e => {
    if (e.target !== inputEl && !resultsEl.contains(e.target)) resultsEl.textContent = '';
  };

  inputEl.addEventListener('input', onInput);
  document.addEventListener('pointerdown', onDocDown);
  return {
    destroy() {
      inputEl.removeEventListener('input', onInput);
      document.removeEventListener('pointerdown', onDocDown);
      resultsEl.textContent = '';
    },
  };
}

/* Auto-start when loaded as the page module (the shell always emits the
   input + results container). Guarded so importing for tests is inert. */
if (typeof document !== 'undefined') {
  const input = document.getElementById('wiki-search');
  const results = document.getElementById('wiki-search-results');
  if (input && results) initSearch({ inputEl: input, resultsEl: results });
}
