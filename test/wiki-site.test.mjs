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

import {
  parseWikiDoc,
  renderMarkdown,
  renderDocument,
  escapeHtml,
} from '../src/core/wiki-md.js';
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
  chromeLabels,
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
    (d) => d.replace('title: Tasks\n', ''),
    (d) => d.replace('order: 4', 'order: four'),
    (d) => d.replace('slug: tasks', 'slug: Tasks!'),
    (d) => d.replace('lang: en\nslug: tasks', 'lang: en\nslug: tasks\nlang: fr'),
    (d) => d.replace('---\n', 'x\n'),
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
  const en = buildNav(PAGES.filter((p) => p.lang === 'en'), 'en');
  assert.deepEqual(
    en.map((s) => s.label),
    ['User Guide', 'Developer Guide'],
  );
  assert.deepEqual(en[0].pages.map((p) => p.slug), ['getting-started', 'tasks']);

  const fr = buildNav(PAGES.filter((p) => p.lang === 'fr'), 'fr');
  assert.deepEqual(fr.map((s) => s.label), ['Guide utilisateur']);
});

test('prevNext: global order (user-guide then developer-guide)', () => {
  const en = PAGES.filter((p) => p.lang === 'en');
  const { prev, next } = prevNext('getting-started', en);
  assert.equal(prev, null);
  assert.equal(next.slug, 'tasks');
  const jump = prevNext('tasks', en);
  assert.equal(jump.prev.slug, 'getting-started');
  assert.equal(jump.next.slug, 'postgres-backend');
});

test('buildSearchIndex: per-language entries with headings and stripped text', () => {
  const pages = PAGES.map((p) => ({
    ...p,
    html: p.slug === 'tasks' ? '<h2 id="labels--writing">Labels — Writing</h2><p>Body &amp; <code>more</code></p>' : '<p>hello</p>',
  }));
  const idx = buildSearchIndex(pages);
  assert.deepEqual(Object.keys(idx).sort(), ['en', 'fr']);
  const entry = idx.en.find((e) => e.slug === 'tasks');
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
  const html = renderPage(
    { title: 'Tasks', section: 'user-guide', html: '' },
    { lang: 'en', slug: 'tasks', nav: [], langSwitchTarget: 'tasks' },
  );
  assert.match(html, /<a class="wiki-lang-switch" href="\/wiki\/fr\/tasks" hreflang="fr">Français<\/a>/);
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

test('renderDocument: front matter + body in one call', () => {
  const doc = renderDocument(DOC, { lang: 'en' });
  assert.equal(doc.meta.slug, 'tasks');
  assert.match(doc.html, /<h1 id="tasks">/);
});

/* ------------------------------------------------------------------ *
 * Task 2 — the corpus is the fixture (rendered below, after the      *
 * unit-suite commit; appended by task 2 of plan 135-01).             *
 * ------------------------------------------------------------------ */

