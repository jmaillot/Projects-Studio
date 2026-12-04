/* =====================================================================
   WIKI ROUTE CONTRACT (137-02, WIKI-14) — the /wiki/* HTTP surface.

   Every other wiki suite renders in-process through wiki-md.js +
   wiki-site.js, so nothing there can prove a status code, a redirect, a
   cache header or a containment decision: the renderer suites stay green
   while the server answers the wrong thing. This suite boots ONE real
   server and asserts what a browser or a script actually observes.

   The corpus is read from the repository's docs/wiki/ (the server anchors
   the path on server.js), so the throwaway DATA_DIR is irrelevant to
   content — only the account used for the auth gate lives there.

   Redirects are measured with `redirect: 'manual'`: the shared client in
   test/helpers/server.mjs follows redirects, so a 302 cell measured
   through it would silently report the destination's status instead.
   ===================================================================== */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { ADMIN, login, startServer } from './helpers/server.mjs';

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

/* Signed-in request, redirects NOT followed. */
function raw(pathname, init = {}) {
  return fetch(server.base + pathname, {
    redirect: 'manual',
    ...init,
    headers: { cookie, ...(init.headers || {}) },
  });
}

/* Signed-out request — the gate cells. */
function anon(pathname, headers = {}) {
  return fetch(server.base + pathname, { redirect: 'manual', headers });
}

/* ---------------------------------------------------------------------
   Auth gate + one rendered page (the vertical slice)
   --------------------------------------------------------------------- */

/* ---------------------------------------------------------------------
   Public surface (owner decision 2026-12-02) — the wiki is documentation
   and is readable before sign-in, so a developer can follow the hosting
   guide without an account. This replaces the phase-135 auth gate
   (T-135-03 / T-137-05, now accepted risks): the corpus carries no
   per-user data and `renderPage` takes no user parameter, so there is
   nothing to gate. Both request shapes are covered because the old gate
   branched on `Sec-Fetch-Dest`.
   --------------------------------------------------------------------- */

test('public access: signed-out requests read the wiki in both request shapes', async () => {
  for (const headers of [{}, { 'sec-fetch-dest': 'document' }, { 'sec-fetch-dest': 'empty' }]) {
    const res = await anon('/wiki/en/', headers);
    assert.equal(res.status, 200, `no cookie + ${JSON.stringify(headers)} → 200, never a redirect to login`);
    assert.ok(res.headers.get('content-type').startsWith('text/html'), 'the article is served');
    const html = await res.text();
    assert.ok(html.includes('<article class="wiki-content">'), 'a real article, not the SPA fallback');
    assert.ok(html.includes('wiki-sidebar'), 'full chrome for an anonymous reader');
  }

  /* The search index is public too — the search box would be dead otherwise. */
  const index = await anon('/wiki/en/search-index.json', { 'sec-fetch-dest': 'empty' });
  assert.equal(index.status, 200, 'the search index is public');
  assert.ok(Array.isArray(await index.json()), 'and returns the index payload');
});

test('public access: bare /wiki negotiates language without a session', async () => {
  /* Accept-Language still wins; with no session there is no stored locale to
     fall back to, so 'en' is the terminal default. */
  const fr = await anon('/wiki', { 'accept-language': 'fr-FR,fr;q=0.9' });
  assert.equal(fr.status, 302, 'bare /wiki redirects');
  assert.equal(fr.headers.get('location'), '/wiki/fr/', 'Accept-Language wins without a session');

  const none = await anon('/wiki/');
  assert.equal(none.status, 302, 'bare /wiki/ redirects');
  assert.equal(none.headers.get('location'), '/wiki/en/', 'no session → en');

  const de = await anon('/wiki', { 'accept-language': 'de-DE,de;q=0.9' });
  assert.equal(de.headers.get('location'), '/wiki/en/', 'an unsupported language falls through to en');
});

test('public access: no per-user or per-tenant data reaches an anonymous reader', async () => {
  /* The reason the gate could be removed safely: the page is a function of the
     corpus, not of the viewer. Two anonymous requests must be byte-identical,
     and the rendered page must not carry a session identity. */
  const a = await (await anon('/wiki/en/')).text();
  const b = await (await anon('/wiki/en/')).text();
  assert.equal(a, b, 'the same corpus renders identically for two anonymous readers');
  assert.ok(!/Tan[jj]im|hello@projectsstudio\.com/.test(a), 'no seeded operator identity in the page');
  assert.ok(!/projects_session/.test(a), 'no session cookie echoed into the document');
});

test('signed-in page: /wiki/en/ is the rendered article with no-cache and a weak ETag', async () => {
  const res = await raw('/wiki/en/');
  assert.equal(res.status, 200, 'the page route answers 200');
  assert.ok(res.headers.get('content-type').startsWith('text/html'), 'text/html');
  assert.equal(res.headers.get('cache-control'), 'no-cache', 'revalidated, never stale-served');
  assert.match(res.headers.get('etag'), /^W\/"[0-9a-f]{20}"$/, 'weak ETag shape');
  const html = await res.text();
  assert.ok(html.includes('<article class="wiki-content">'), 'the rendered article, not the SPA fallback');
  assert.ok(html.includes('wiki-sidebar'), 'full chrome: sidebar');
  assert.ok(html.includes('<nav class="wiki-nav"'), 'full chrome: nav');
});

/* ---------------------------------------------------------------------
   Route matrix — redirects, revalidation, not-found, index, assets, methods
   --------------------------------------------------------------------- */

test('language negotiation and trailing-slash normalization', async () => {
  const fr = await raw('/wiki', { headers: { 'accept-language': 'fr-FR,fr;q=0.9' } });
  assert.equal(fr.status, 302, 'bare /wiki redirects');
  assert.equal(fr.headers.get('location'), '/wiki/fr/', 'Accept-Language wins');

  const en = await raw('/wiki/');
  assert.equal(en.status, 302, 'bare /wiki/ redirects');
  assert.equal(en.headers.get('location'), '/wiki/en/', "the signed-in user's stored locale is en");

  const de = await raw('/wiki', { headers: { 'accept-language': 'de-DE,de;q=0.9' } });
  assert.equal(de.status, 302, 'an unsupported language still redirects');
  assert.equal(de.headers.get('location'), '/wiki/en/', 'unsupported language falls through to en');

  const noSlash = await raw('/wiki/en');
  assert.equal(noSlash.status, 302, '/wiki/en normalizes');
  assert.equal(noSlash.headers.get('location'), '/wiki/en/', 'trailing slash added');
  const noSlashFr = await raw('/wiki/fr');
  assert.equal(noSlashFr.headers.get('location'), '/wiki/fr/', 'same for fr');
});

test('revalidation: the page answers 304 on a matching If-None-Match', async () => {
  const first = await raw('/wiki/en/');
  const etag = first.headers.get('etag');
  await first.text();
  const again = await raw('/wiki/en/', { headers: { 'if-none-match': etag } });
  assert.equal(again.status, 304, 'revalidation short-circuits');
  assert.equal(again.headers.get('etag'), etag, 'the ETag is echoed');
  assert.equal(again.headers.get('cache-control'), 'no-cache', 'still no-cache');
});

test('unknown slug and unsupported language answer a real 404 with the styled page in place', async () => {
  /* Before 137-02 this answered 200: wikiNotFoundPage() composed the right
     body but sendWikiHtml() hardcoded writeHead(200). The status is now 404
     while every other composed page keeps the 200 default. The ETag is
     computed from the body, so the 404 revalidates like any other page. */
  const en = await raw('/wiki/en/nope-no-such-page');
  assert.equal(en.status, 404, 'unknown slug → 404, not 200 and not a redirect');
  assert.ok(en.headers.get('content-type').startsWith('text/html'), 'still an HTML page');
  const enHtml = await en.text();
  assert.ok(enHtml.includes('Page not found'), 'EN not-found heading');
  assert.ok(enHtml.includes('wiki-sidebar'), 'the sidebar survives');
  assert.ok(enHtml.includes('<nav class="wiki-nav"'), 'the nav survives');
  assert.ok(enHtml.includes('href="/wiki/en/'), 'section entry links are listed');
  assert.ok(!/http-equiv=["']?refresh/i.test(enHtml), 'never a meta-refresh redirect');

  const fr = await raw('/wiki/fr/nope-no-such-page');
  assert.equal(fr.status, 404, 'FR unknown slug → 404');
  assert.ok((await fr.text()).includes('Page introuvable'), 'FR not-found heading');

  const badLang = await raw('/wiki/de/index');
  assert.equal(badLang.status, 404, 'an unsupported language segment resolves to no page');
});

/* WR-01 (145 review): the route grammar [a-z0-9-]+ admits exactly one
   Object.prototype member — 'constructor'. A plain bracket lookup made
   /wiki/{lang}/constructor answer 200 with an empty page (truthy inherited
   property, no .title/.html). The own-property check restores the styled
   404 for both languages. */
test('Object.prototype member slug (constructor) answers the styled 404, never a 200 empty page', async () => {
  for (const lang of ['en', 'fr']) {
    const res = await raw(`/wiki/${lang}/constructor`);
    assert.equal(res.status, 404, `/wiki/${lang}/constructor → 404`);
    const html = await res.text();
    assert.ok(html.includes(lang === 'en' ? 'Page not found' : 'Page introuvable'), `${lang}: the styled not-found page`);
    assert.ok(html.includes('wiki-sidebar'), `${lang}: full chrome, not an empty shell`);
  }
});

test('search index: no-cache JSON with an ETag, 31 entries, and 304 revalidation', async () => {
  const res = await raw('/wiki/en/search-index.json');
  assert.equal(res.status, 200, 'index answers 200');
  assert.ok(res.headers.get('content-type').startsWith('application/json'), 'application/json');
  assert.equal(res.headers.get('cache-control'), 'no-cache', 'no-cache');
  const etag = res.headers.get('etag');
  assert.ok(etag, 'an ETag is present');
  const index = await res.json();
  assert.equal(index.length, 31, 'the EN index carries every page');
  assert.deepEqual(Object.keys(index[0]).sort(), ['headings', 'order', 'section', 'slug', 'text', 'title'], 'entry shape is the search contract');

  const again = await raw('/wiki/en/search-index.json', { headers: { 'if-none-match': etag } });
  assert.equal(again.status, 304, 'index revalidation');
});

test('assets: a real capture is served immutable; traversal, nesting and misses are rejected', async () => {
  const png = await raw('/wiki/assets/tasks.png');
  assert.equal(png.status, 200, 'the capture is served');
  assert.ok(png.headers.get('content-type').startsWith('image/png'), 'image/png');
  assert.ok(png.headers.get('cache-control').includes('immutable'), 'immutable cache');
  const bytes = Buffer.from(await png.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'PNG signature');

  for (const pathname of ['/wiki/assets/..%2F..%2Fserver.js', '/wiki/assets/..%5Cserver.js', '/wiki/assets/sub/tasks.png', '/wiki/assets/no-such-shot.png']) {
    const res = await raw(pathname);
    assert.equal(res.status, 404, `${pathname} → 404`);
  }
});

test('chrome modules are served, and a traversal never reaches server source', async () => {
  const css = await raw('/wiki/wiki.css');
  assert.equal(css.status, 200, 'wiki.css');
  assert.ok(css.headers.get('content-type').startsWith('text/css'), 'text/css');
  assert.equal(css.headers.get('cache-control'), 'no-cache', 'chrome is not immutable-cached');
  const tokens = await raw('/wiki/tokens.css');
  assert.equal(tokens.status, 200, 'tokens.css is single-sourced from src/styles');

  /* The chrome route only accepts a flat [A-Za-z0-9_-]+.(js|css) name, so a
     traversal falls through to the styled not-found page: the source is never
     served, and the answer is a 404 since 137-02. */
  for (const pathname of ['/wiki/..%2F..%2Fserver.js', '/wiki/%2e%2e%2fserver.js']) {
    const res = await raw(pathname);
    assert.equal(res.status, 404, `${pathname} → 404`);
    assert.ok(res.headers.get('content-type').startsWith('text/html'), `${pathname}: the styled page, not source`);
    const body = await res.text();
    assert.ok(body.includes('Page not found'), `${pathname}: not-found body`);
    assert.ok(!body.includes('function handleWiki'), `${pathname}: server source never leaks`);
  }
});

test('methods: non-GET/HEAD answer 405 with Allow, HEAD answers headers and no body', async () => {
  for (const method of ['POST', 'PUT']) {
    const res = await raw('/wiki/en/', { method });
    assert.equal(res.status, 405, `${method} → 405`);
    const allow = res.headers.get('allow');
    assert.ok(allow.includes('GET') && allow.includes('HEAD'), `${method}: Allow lists GET and HEAD`);
  }

  const head = await raw('/wiki/en/', { method: 'HEAD' });
  assert.equal(head.status, 200, 'HEAD answers 200');
  assert.ok(Number(head.headers.get('content-length')) > 0, 'HEAD carries the real length');
  assert.equal((await head.text()).length, 0, 'HEAD has no body');

  const headIndex = await raw('/wiki/en/search-index.json', { method: 'HEAD' });
  assert.equal(headIndex.status, 200, 'HEAD on the index');
  assert.equal((await headIndex.text()).length, 0, 'HEAD on the index has no body');
});
