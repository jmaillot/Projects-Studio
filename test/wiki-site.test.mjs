/* Wiki engine unit suite (135-01): the pure renderer (wiki-md.js) and
   site logic (wiki-site.js) pinned without any server. Task 1 covers the
   constructs and helpers; Task 2 renders the REAL corpus — every page in
   docs/wiki/{en,fr}/ must parse, render non-empty HTML, resolve every
   in-page anchor against the generated heading ids, and contain no
   "gr8r" (owner naming ruling). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parseWikiDoc, renderMarkdown, renderDocument, escapeHtml } from '../src/core/wiki-md.js';
import {
  slugifyHeading,
  resolveWikiPath,
  redirectTarget,
  buildNav,
  prevNext,
  buildSearchIndex,
  renderPage,
  shell,
  textFromHtml,
  wikiEtag,
  isPathContained,
  changedWikiSlugs,
} from '../src/core/wiki-site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');

const DOC = [
  '---',
  'title: Tasks',
  'section: user-guide',
  'order: 4',
  'lang: en',
  'slug: tasks',
  '---',
  '',
  '# Tasks',
  '',
  'Body with a <your-host> placeholder and **bold**, _italic_ and `code`.',
  '',
  '<!-- Derived from docs/DEPLOY.md; canonical lives there. -->',
  '',
  '## Labels — Writing',
  '',
  'See [Équipes](#équipes) and [Getting Started](getting-started.md).',
  '',
  '| id | Column |',
  '| ---------- | ----------- |',
  '| `backlog` | Backlog |',
  '',
  '```sh',
  'curl https://<your-host>/api/config',
  '```',
  '',
  '- one',
  '  - nested',
  '- two',
  '',
  '> A quoted line.',
  '',
  '---',
  '',
  '1. first',
  '2. second',
].join('\n');

test('escapeHtml escapes everything, including angle placeholders', () => {
  assert.equal(escapeHtml('<your-host>'), '&lt;your-host&gt;');
  assert.equal(escapeHtml('a & b'), 'a &amp; b');
});

test('parseWikiDoc: locked schema enforced, naive parser discipline', () => {
  const doc = parseWikiDoc(DOC);
  assert.ok(doc);
  assert.equal(doc.title, 'Tasks');
  assert.equal(doc.order, 4);
  assert.equal(doc.slug, 'tasks');
  assert.ok(doc.body.replace(/^\n+/, '').startsWith('# Tasks'));

  for (const mutation of [
    d => d.replace('title: Tasks\n', ''),
    d => d.replace('order: 4', 'order: four'),
    d => d.replace('slug: tasks', 'slug: Tasks!'),
    d => d.replace('lang: en\nslug: tasks', 'lang: en\nslug: tasks\nlang: fr'),
    d => d.replace('---\n', 'x\n'),
  ]) {
    assert.equal(parseWikiDoc(mutation(DOC)), null, 'schema breach must yield null');
  }
});

test('renderMarkdown: smoke — headings, escape-then-tag, comments, tables, fences', () => {
  const html = renderMarkdown(parseWikiDoc(DOC).body, { lang: 'en' });

  assert.match(html, /<h1 id="tasks">Tasks<\/h1>/);
  /* GitHub-compatible anchor from "Labels — Writing" */
  assert.match(html, /<h2 id="labels--writing">/);

  /* escape-then-tag: the literal placeholder survives as text, never a tag */
  assert.ok(html.includes('&lt;your-host&gt;'), 'literal <your-host> must be escaped text');
  assert.ok(!/<your-host>/.test(html), 'raw <your-host> must never survive as a tag');

  /* inline styles */
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<em>italic<\/em>/);
  assert.match(html, /<code>code<\/code>/);

  /* HTML comments stripped (outside fences) */
  assert.ok(!html.includes('Derived from'), 'provenance comments must be stripped');

  /* tables */
  assert.match(html, /<table>\s*<thead>\s*<tr><th[^>]*>id<\/th><th[^>]*>Column<\/th>/);
  assert.match(html, /<td[^>]*><code>backlog<\/code><\/td>/);

  /* fences: content escaped, language class, no highlighting */
  assert.match(html, /<pre><code class="lang-sh">curl https:\/\/&lt;your-host&gt;\/api\/config<\/code><\/pre>/);

  /* lists, nesting, blockquote, hr */
  assert.match(html, /<ul>\s*<li>one\s*<ul>\s*<li>nested<\/li>\s*<\/ul>\s*<\/li>\s*<li>two<\/li>\s*<\/ul>/);
  assert.match(html, /<blockquote>[\s\S]*A quoted line\./);
  assert.match(html, /<hr>/);
  assert.match(html, /<ol>\s*<li>first<\/li>\s*<li>second<\/li>\s*<\/ol>/);

  /* links: in-page anchors unchanged, sibling .md rewrites into /wiki/en/ */
  assert.match(html, /<a href="#équipes">Équipes<\/a>/);
  assert.match(html, /<a href="\/wiki\/en\/getting-started">Getting Started<\/a>/);
});

test('renderMarkdown: plain-text <instance>-style placeholders never become tags', () => {
  const html = renderMarkdown('See the archive <instance>-ws-acme-2026-01-01.tar.gz file.');
  assert.ok(html.includes('&lt;instance&gt;'));
  assert.ok(!/<instance>/.test(html));
});

test('renderMarkdown: comments inside ```markdown fences survive', () => {
  const html = renderMarkdown('```markdown\n<!-- AGENTS.md at the repo root -->\n```\n');
  assert.match(html, /<code class="lang-markdown">&lt;!-- AGENTS\.md at the repo root --&gt;<\/code>/);
});

test('renderMarkdown: a hostile fence info string cannot break out of the class attribute', () => {
  /* The info string is the one token that reaches markup unescaped, so it is
     reduced to [A-Za-z0-9_+-]. Without that, a committed ```x><img onerror=…
     fence would break the attribute and inject an element — CSP would block the
     handler, but the escape-then-tag invariant would be broken. */
  const html = renderMarkdown('```x><img/src=x/onerror=alert(1)>\ncode\n```\n');
  assert.ok(!html.includes('<img'), 'no element smuggled out of the info string');
  assert.ok(!/class="[^"]*[<>]/.test(html), 'no angle bracket inside the class attribute');
  assert.match(html, /<code class="lang-ximgsrcxonerroralert1">code<\/code>/, 'the info string is reduced to safe characters');
  /* the vocabulary the corpus actually uses must survive unchanged */
  assert.match(renderMarkdown('```bash\nls\n```\n'), /<code class="lang-bash">/);
  assert.match(renderMarkdown('```c++\nint x;\n```\n'), /<code class="lang-c\+\+">/);
  /* and an unclosed fence at EOF takes the same path */
  assert.ok(!renderMarkdown('```x><img/src=x/onerror=alert(1)>\ncode').includes('<img'), 'unclosed fence at EOF is sanitised too');
});

test('slugifyHeading: GitHub algorithm against the corpus anchor set', () => {
  const cases = [
    ['Labels — Writing', 'labels--writing'],
    ['Backups & Governance', 'backups--governance'],
    ['Équipes', 'équipes'],
    ['Erreurs (Errors)', 'erreurs-errors'],
    ['Sous-tâches & dépendances', 'sous-tâches--dépendances'],
    ['Notes d’implémentation (Implementation notes)', 'notes-dimplémentation-implementation-notes'],
    ['MCP — Connect an Agent', 'mcp--connect-an-agent'],
    ['`whoami`', 'whoami'],
    ['Navigate — `G` then a key', 'navigate--g-then-a-key'],
  ];
  for (const [text, expected] of cases) {
    assert.equal(slugifyHeading(text), expected, text);
  }
});

test('resolveWikiPath: the locked URL scheme', () => {
  assert.deepEqual(resolveWikiPath('/wiki'), { lang: null, slug: null });
  assert.deepEqual(resolveWikiPath('/wiki/'), { lang: null, slug: null });
  assert.deepEqual(resolveWikiPath('/wiki/en'), { lang: 'en', slug: 'index' });
  assert.deepEqual(resolveWikiPath('/wiki/fr/'), { lang: 'fr', slug: 'index' });
  assert.deepEqual(resolveWikiPath('/wiki/en/tasks'), { lang: 'en', slug: 'tasks' });
  assert.equal(resolveWikiPath('/wiki/de/tasks'), null);
  assert.equal(resolveWikiPath('/wiki/en/tasks/extra'), null);
  assert.equal(resolveWikiPath('/wiki/en/tasks/'), null);
  assert.equal(resolveWikiPath('/foo'), null);
});

test('redirectTarget: Accept-Language FIRST, then userLocale, then en', () => {
  assert.equal(redirectTarget('fr-CA,fr;q=0.9,en;q=0.8', 'en'), 'fr');
  assert.equal(redirectTarget('en-US,en;q=0.9', 'fr'), 'en');
  assert.equal(redirectTarget('de-DE,de;q=0.9', 'fr'), 'fr');
  assert.equal(redirectTarget(undefined, 'fr'), 'fr');
  assert.equal(redirectTarget('de-DE,de', undefined), 'en');
  assert.equal(redirectTarget('', ''), 'en');
});

const PAGES = [
  { title: 'Tasks', section: 'user-guide', order: 4, lang: 'en', slug: 'tasks' },
  { title: 'Getting Started', section: 'user-guide', order: 1, lang: 'en', slug: 'getting-started' },
  { title: 'Postgres Backend', section: 'developer-guide', order: 1, lang: 'en', slug: 'postgres-backend' },
  { title: 'Tâches', section: 'user-guide', order: 4, lang: 'fr', slug: 'tasks' },
];

test('buildNav: section labels per language, pages ordered by front-matter order', () => {
  const en = buildNav(
    PAGES.filter(p => p.lang === 'en'),
    'en',
  );
  assert.deepEqual(
    en.map(s => s.label),
    ['User Guide', 'Developer Guide'],
  );
  assert.deepEqual(
    en[0].pages.map(p => p.slug),
    ['getting-started', 'tasks'],
  );

  const fr = buildNav(
    PAGES.filter(p => p.lang === 'fr'),
    'fr',
  );
  assert.deepEqual(
    fr.map(s => s.label),
    ['Guide utilisateur'],
  );
});

test('prevNext: global order (user-guide then developer-guide)', () => {
  const en = PAGES.filter(p => p.lang === 'en');
  const { prev, next } = prevNext('getting-started', en);
  assert.equal(prev, null);
  assert.equal(next.slug, 'tasks');
  const jump = prevNext('tasks', en);
  assert.equal(jump.prev.slug, 'getting-started');
  assert.equal(jump.next.slug, 'postgres-backend');
});

test('buildSearchIndex: per-language entries with headings and stripped text', () => {
  const pages = PAGES.map(p => ({
    ...p,
    html: p.slug === 'tasks' ? '<h2 id="labels--writing">Labels — Writing</h2><p>Body &amp; <code>more</code></p>' : '<p>hello</p>',
  }));
  const idx = buildSearchIndex(pages);
  assert.deepEqual(Object.keys(idx).sort(), ['en', 'fr']);
  const entry = idx.en.find(e => e.slug === 'tasks');
  assert.ok(entry);
  assert.deepEqual(
    { slug: entry.slug, title: entry.title, section: entry.section, order: entry.order },
    { slug: 'tasks', title: 'Tasks', section: 'user-guide', order: 4 },
  );
  assert.deepEqual(entry.headings, ['Labels — Writing']);
  assert.ok(!/[<>]/.test(entry.text), 'index text must carry no tags');
  assert.ok(!/&amp;|&lt;|&gt;/.test(entry.text), 'index text must be entity-decoded');
  assert.ok(entry.text.includes('Body & more'));
});

test('textFromHtml decodes entities without double-decoding hazards', () => {
  assert.equal(textFromHtml('<p>a &lt; b &amp; c</p>'), 'a < b & c');
});

test('renderPage: full shell — title, chrome, external boot script, no inline script, no gr8r', () => {
  const nav = buildNav(PAGES, 'en');
  const html = renderPage(
    { title: 'Tasks', section: 'user-guide', html: '<h1 id="tasks">Tasks</h1>' },
    { lang: 'en', slug: 'tasks', nav, langSwitchTarget: null, prev: { slug: 'getting-started', title: 'Getting Started' }, next: null },
  );
  assert.ok(html.startsWith('<!doctype html>'));
  assert.match(html, /<title>Tasks — Projects Studio<\/title>/);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<link rel="stylesheet" href="\/wiki\/tokens.css">/);
  assert.match(html, /<link rel="stylesheet" href="\/wiki\/wiki.css">/);
  assert.match(html, /<script src="\/wiki\/boot\.js" defer><\/script>/);
  assert.ok(!/<script(?![^>]*src=)/.test(html), 'CSP: no inline <script> anywhere in the shell');
  assert.match(html, /fonts\.googleapis\.com/);
  assert.match(html, /<a class="wiki-pager-link wiki-pager-prev" href="\/wiki\/en\/getting-started"/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /class="wiki-lang-switch wiki-lang-switch--disabled"/);
  assert.match(html, /<h1 id="tasks">Tasks<\/h1>/);
  assert.ok(!/gr8r/i.test(html), 'owner ruling: no "gr8r" in chrome or rendered output');
});

test('renderPage: language switcher links when the slug exists in the other language', () => {
  const html = renderPage({ title: 'Tasks', section: 'user-guide', html: '' }, { lang: 'en', slug: 'tasks', nav: [], langSwitchTarget: '/wiki/fr/tasks' });
  assert.match(html, /<a class="wiki-lang-switch" href="\/wiki\/fr\/tasks" hreflang="fr">Français<\/a>/);
});

/* WR-02 (145 review): langSwitchTarget is the only caller-controlled href —
   it must be HTML-escaped like every other dynamic attribute. Legitimate
   /wiki/... paths pass through escapeHtml unchanged. */
test('renderPage: language switcher href is HTML-escaped (WR-02)', () => {
  const html = renderPage({ title: 'T', section: null, html: '' }, { lang: 'en', slug: 'tasks', nav: [], langSwitchTarget: '/wiki/fr/a"b<c>' });
  assert.match(html, /href="\/wiki\/fr\/a&quot;b&lt;c&gt;"/);
  assert.ok(!/href="\/wiki\/fr\/a"/.test(html), 'the raw caller value must never reach the attribute');
});

test('renderPage: French chrome labels per the FR glossary', () => {
  const html = renderPage(
    { title: 'Tâches', section: 'user-guide', html: '' },
    { lang: 'fr', slug: 'tasks', nav: buildNav(PAGES, 'fr'), langSwitchTarget: null },
  );
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /Guide utilisateur/);
  assert.match(html, /Rechercher dans le wiki/);
  assert.ok(!/gr8r/i.test(html));
});

test('shell is the same function as renderPage', () => {
  assert.equal(shell, renderPage);
});

/* WUX-02 (D-12): the 404 crumb is a named same-language home anchor plus a
   localized non-link tail — pinned as literal substrings, both languages.
   crumbHomeLabel is an EXPLICIT opt: the leak-contrast pin below proves a
   section-less renderPage call WITHOUT the opt keeps the old empty anchor. */
test('renderPage: 404 breadcrumb names the home anchor (D-12, EN + FR)', () => {
  for (const [lang, home, tail] of [
    ['en', 'Home', 'Page not found'],
    ['fr', 'Accueil', 'Page introuvable'],
  ]) {
    const html = renderPage({ title: tail, section: null, html: '<h1>' + tail + '</h1>' }, { lang, slug: '', nav: [], crumbHomeLabel: home });
    assert.ok(
      html.includes('<a href="/wiki/' + lang + '/">' + home + '</a>'),
      lang + ': the crumb home anchor is named and targets the language root',
    );
    assert.ok(html.includes('<span>' + tail + '</span>'), lang + ': the localized not-found tail is a non-link span');
    assert.ok(!html.includes('<h1>' + home + '</h1>'), lang + ': the home label never becomes the page title');
  }
});

test('renderPage: WITHOUT crumbHomeLabel a section-less page keeps the empty-anchor crumb (leak contrast)', () => {
  const html = renderPage({ title: 'Page not found', section: null, html: '' }, { lang: 'en', slug: '', nav: [] });
  assert.ok(html.includes('<a href="/wiki/en/"></a>'), 'the default chain stays \u201C\u201D — no Home leaks onto other callers');
});

/* T-148-03 seam (unit side): renderPage itself must never see the slug as
   the crumb — the caller passes section:null + title 'Page not found', so
   the tail span is static. The escapeHtml of the slug is covered by the
   server contract tests; here we pin that escapeHtml is applied to the
   tail text (a title carrying markup renders escaped). */
test('renderPage: the crumb tail is HTML-escaped', () => {
  const html = renderPage({ title: 'a"b<c>', section: null, html: '' }, { lang: 'en', slug: '', nav: [], crumbHomeLabel: 'Home' });
  assert.ok(html.includes('<span>a&quot;b&lt;c&gt;</span>'), 'the tail passes escapeHtml');
});

test('renderDocument: front matter + body in one call', () => {
  const doc = renderDocument(DOC, { lang: 'en' });
  assert.equal(doc.meta.slug, 'tasks');
  assert.match(doc.html, /<h1 id="tasks">/);
});

/* ------------------------------------------------------------------ *
 * Task 2 — the corpus is the fixture: render every real page and
 * verify anchors, non-empty output and the naming ruling.            *
 * ------------------------------------------------------------------ */

function corpusFiles(lang) {
  return fs
    .readdirSync(path.join(WIKI, lang))
    .filter(n => n.endsWith('.md'))
    .sort()
    .map(n => path.join(WIKI, lang, n));
}

function renderCorpusPage(file, lang) {
  const raw = fs.readFileSync(file, 'utf8');
  const doc = parseWikiDoc(raw);
  assert.ok(doc, `${path.relative(ROOT, file)}: front-matter schema must pass`);
  const html = renderMarkdown(doc.body, { lang });
  assert.ok(html.trim().length > 0, `${file}: rendered HTML must be non-empty`);
  return { doc, html };
}

test('full corpus: every page parses, renders non-empty HTML, anchors resolve, no "gr8r"', () => {
  let count = 0;
  for (const lang of ['en', 'fr']) {
    for (const file of corpusFiles(lang)) {
      count++;
      const { html } = renderCorpusPage(file, lang);

      /* every in-page anchor link must hit a generated heading id */
      const ids = new Set([...html.matchAll(/<h[1-6] id="([^"]+)"/g)].map(m => m[1]));
      const anchors = [...html.matchAll(/<a href="#([^"]+)"/g)].map(m => m[1]);
      for (const anchor of anchors) {
        assert.ok(ids.has(anchor), `${path.relative(ROOT, file)}: in-page anchor #${anchor} does not resolve to a heading id`);
      }

      /* owner ruling: the rendered page must never contain the old name */
      assert.ok(!/gr8r/i.test(html), `${path.relative(ROOT, file)}: rendered output contains "gr8r"`);
    }
  }
  assert.ok(count >= 62, `expected the 62-file corpus, found ${count}`);
});

test('full corpus: the verified construct set renders through the real pages', () => {
  /* tables exist and render as tables (corpus: 26 table files) */
  let tableFiles = 0;
  let fenceFiles = 0;
  let fenceLangs = new Set();
  let unicodeAnchors = 0;
  for (const lang of ['en', 'fr']) {
    for (const file of corpusFiles(lang)) {
      const { html } = renderCorpusPage(file, lang);
      if (/<table>/.test(html)) tableFiles++;
      const langClass = [...html.matchAll(/<code class="lang-([\w-]+)">/g)].map(m => m[1]);
      if (/<pre><code/.test(html)) fenceFiles++;
      fenceLangs = new Set([...fenceLangs, ...langClass]);
      if (/<a href="#[^"]*[éèàçô][^"]*"/.test(html)) unicodeAnchors++;
    }
  }
  assert.ok(tableFiles >= 26, `expected ≥26 table-bearing pages across both languages, got ${tableFiles}`);
  assert.ok(fenceFiles >= 30, `expected ≥30 fenced pages across both languages, got ${fenceFiles}`);
  for (const lang of ['json', 'sh', 'bash', 'dotenv', 'yaml', 'sql', 'markdown', 'cron']) {
    assert.ok(fenceLangs.has(lang), `fence language missing from rendered corpus: ${lang}`);
  }
  assert.ok(unicodeAnchors > 0, 'unicode FR anchors must exist in the rendered corpus');
});

test('full corpus: literal <placeholders> survive as escaped text everywhere', () => {
  for (const lang of ['en', 'fr']) {
    for (const file of corpusFiles(lang)) {
      const { html } = renderCorpusPage(file, lang);
      const raw = fs.readFileSync(file, 'utf8');
      for (const ph of [...raw.matchAll(/<([a-zA-Z][\w.-]*(?:-[\w.-]+)+)>/g)].map(m => m[0])) {
        assert.ok(html.includes(escapeHtml(ph)), `${path.relative(ROOT, file)}: placeholder ${ph} must render escaped`);
        assert.ok(!new RegExp('<' + ph.slice(1, -1) + '[^a-zA-Z0-9.-]').test(html), `${path.relative(ROOT, file)}: placeholder ${ph} leaked as a tag`);
      }
    }
  }
});

/* --- 135-02: server-glue helpers (Task 3) --------------------------------
   Pure unit tests for the helpers the /wiki branch in server.js delegates
   to — no HTTP e2e, no server spin-up (locked test decision). */

test('wikiEtag: stable for identical html, differs for changed html', () => {
  const html = '<!doctype html><html><body>page</body></html>';
  const etag1 = wikiEtag(html);
  assert.equal(wikiEtag(html), etag1, 'identical payload must produce an identical etag');
  assert.equal(wikiEtag(html + '\n'), wikiEtag(html + '\n'), 'repeat of the changed payload stays stable');
  assert.notEqual(wikiEtag(html), wikiEtag(html + '\n'), 'changed payload must produce a different etag');
  assert.match(etag1, /^W\/"[0-9a-f]+"$/, 'etag must be a weak validator');
  assert.equal(wikiEtag(''), wikiEtag(null), 'empty and null normalize to the same etag');
});

const ASSETS_ROOT = path.join(path.sep, 'srv', 'projects-studio-docs', 'wiki', 'assets');

test('isPathContained: accepts paths under the assets root, rejects traversal', () => {
  assert.ok(isPathContained(ASSETS_ROOT, path.join(ASSETS_ROOT, 'setup-wizard.png')), 'plain file inside the root is accepted');
  assert.ok(isPathContained(ASSETS_ROOT, ASSETS_ROOT), 'the root itself is accepted (serveStatic parity)');
  assert.ok(!isPathContained(ASSETS_ROOT, path.join(ASSETS_ROOT, '..', 'en', 'index.md')), 'simple ../ traversal is rejected');
  assert.ok(!isPathContained(ASSETS_ROOT, path.resolve(ASSETS_ROOT, '..')), 'resolving to the parent directory is rejected');
  /* The classic startsWith bug: a sibling directory sharing the root's
     string prefix must NOT pass. */
  const sibling = path.join(path.sep, 'srv', 'projects-studio-docs', 'wiki', 'assets-backup');
  assert.ok(!isPathContained(ASSETS_ROOT, path.join(sibling, 'x.png')), 'sibling with shared string prefix is rejected');
  assert.ok(!isPathContained(ASSETS_ROOT, ''), 'empty path is rejected');
  assert.ok(!isPathContained('', path.join(ASSETS_ROOT, 'x.png')), 'empty root is rejected');
});

test('changedWikiSlugs: changed mtime → rebuild, unchanged → cached (empty diff)', () => {
  const before = { index: 1000, teams: 2000, 'two-word-slug': 3000 };
  assert.deepEqual(changedWikiSlugs(before, { index: 1000, teams: 2000, 'two-word-slug': 3000 }), [], 'identical mtimes → nothing to rebuild (cache hit)');
  assert.deepEqual(changedWikiSlugs(before, { index: 1000, teams: 2001, 'two-word-slug': 3000 }), ['teams'], 'changed mtime → that slug rebuilds');
  assert.deepEqual(changedWikiSlugs(before, { index: 1000, teams: 2000, 'two-word-slug': 3000, 'new-page': 4000 }), ['new-page'], 'added slug → rebuilds');
  assert.deepEqual(changedWikiSlugs(before, { index: 1000, teams: 2000 }), ['two-word-slug'], 'removed slug → listed for cleanup');
  assert.deepEqual(
    changedWikiSlugs(before, { index: 1000, teams: 2000, 'two-word-slug': 3000, 'a-new': 1, 'b-new': 2 }),
    ['a-new', 'b-new'],
    'multiple changes come back sorted',
  );
});

test('renderMarkdown link scheme whitelist (WR-02)', () => {
  const render = md => renderMarkdown(md, { lang: 'en' });
  /* javascript:/data: and other non-http schemes must NOT become hrefs — the
     link text survives as dead text inside a span, never as an anchor. */
  const js = render('[click](javascript:alert(1))');
  assert.ok(!js.includes('<a href="javascript:'), 'javascript: href never emitted');
  assert.ok(js.includes('click'), 'link text preserved as dead text');
  const data = render('[x](data:text/html;base64,PHNjcmlwdD4=)');
  assert.ok(!data.includes('<a href="data:'), 'data: href never emitted');
  const vbs = render('[x](vbscript:msgbox)');
  assert.ok(!vbs.includes('vbscript:'), 'non-whitelisted scheme dropped entirely');
  /* whitelisted schemes still work */
  assert.ok(render('[ok](https://example.com)').includes('<a href="https://example.com"'), 'https: passes');
  assert.ok(render('[ok](mailto:a@b.c)').includes('<a href="mailto:a@b.c"'), 'mailto: passes');
  assert.ok(render('[ok](/relative)').includes('<a href="/relative"'), 'root-relative passes');
  assert.ok(render('[ok](#anchor)').includes('<a href="#anchor"'), 'anchors pass');
});

test('mobile layout: wide tables and long inline code cannot push the page sideways', () => {
  /* 8 of 62 pages scrolled horizontally at 390px because <table> and inline
     <code> had no overflow handling while <pre> did. Tables now sit in a
     scroll wrapper and inline code breaks. The CSS declares both, and the
     token-only fence (no hex, no rgb()) still holds. */
  const wide = renderMarkdown('| a | b | c | d |\n| --- | --- | --- | --- |\n| 1 | 2 | 3 | 4 |\n', { lang: 'en' });
  assert.match(wide, /<div class="wiki-table-wrap"><table>/, 'tables are wrapped in a scroll container');
  assert.match(wide, /<\/table><\/div>/, 'the wrapper is closed');
  assert.match(wide, /<table>\s*<thead>/, 'the table itself is untouched inside the wrapper');

  const css = fs.readFileSync(path.join(ROOT, 'src', 'wiki', 'wiki.css'), 'utf8');
  assert.match(css, /\.wiki-table-wrap\s*\{[^}]*overflow-x:\s*auto/, 'the table wrapper scrolls');
  assert.match(css, /\.wiki-content :not\(pre\) > code\s*\{[^}]*overflow-wrap:\s*anywhere/, 'inline code can break');
  /* `pre code` must NOT break — it scrolls inside its own box */
  assert.ok(!/\.wiki-content pre code\s*\{[^}]*overflow-wrap/.test(css), 'fenced code is excluded from wrapping');
  /* content links carry a non-colour affordance (graphite accent is 1.2:1) */
  assert.match(css, /\.wiki-content a\s*\{[^}]*text-decoration:\s*underline/, 'content links are underlined at rest');
});
