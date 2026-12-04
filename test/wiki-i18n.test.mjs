/* WIKI-09 bilingual fidelity (135-05): the same-slug language switcher with
   the locked missing-slug behavior (disabled — never a silent redirect) and
   a mechanical FR chrome-fidelity check against docs/i18n-fr-glossary.md.

   Chrome labels live in wiki-site.js's per-language dict (the wiki chrome
   must not couple to the SPA locale registry) — this file pins that dict to
   the glossary and proves every rendered page is chrome-pure in its language. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { chromeLabels, renderPage, shell, buildNav, switcherTarget } from '../src/core/wiki-site.js';
import { renderDocument } from '../src/core/wiki-md.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];

/* Load one language's corpus the way the server does (renderDocument), so the
   corpus tests exercise the real page objects, not fixtures. */
function loadCorpus(lang) {
  const dir = path.join(WIKI, lang);
  const pages = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const doc = renderDocument(fs.readFileSync(path.join(dir, f), 'utf8'), { lang });
    if (doc) pages.push(doc);
  }
  return pages;
}

/* --- Task 1: switcherTarget + switcher markup + labels ---------------- */

test('switcherTarget returns the same slug in the other language when present', () => {
  const other = { index: {}, 'user-guide/index': {} };
  assert.equal(switcherTarget('index', 'en', other), '/wiki/fr/index');
  assert.equal(switcherTarget('user-guide/index', 'fr', other), '/wiki/en/user-guide/index');
});

test('switcherTarget returns null when the slug is missing — never a redirect', () => {
  assert.equal(switcherTarget('missing', 'en', { index: {} }), null);
  assert.equal(switcherTarget('missing', 'fr', {}), null);
  assert.equal(switcherTarget('missing', 'en', null), null);
  assert.equal(switcherTarget('missing', 'en', undefined), null);
});

test('switcherTarget is tolerant of corpus-shaped maps (slug-keyed page objects)', () => {
  const other = { somePage: { slug: 'somePage' } };
  assert.equal(switcherTarget('somePage', 'en', other), '/wiki/fr/somePage');
  assert.equal(switcherTarget('nope', 'en', other), null);
});

test('renderPage emits a link to the twin slug when the target exists', () => {
  const html = renderPage(
    { title: 'T', section: 'user-guide', html: '<p>x</p>' },
    {
      lang: 'en',
      slug: 'index',
      nav: buildNav([{ slug: 'index', title: 'T', section: 'user-guide', order: 1, lang: 'en' }], 'en'),
      langSwitchTarget: '/wiki/fr/index',
    },
  );
  assert.match(html, /<a class="wiki-lang-switch" href="\/wiki\/fr\/index" hreflang="fr">Français<\/a>/);
});

test('renderPage emits a DISABLED control when the twin slug is missing — never a link', () => {
  const html = renderPage(
    { title: 'T', section: 'user-guide', html: '<p>x</p>' },
    {
      lang: 'en',
      slug: 'index',
      langSwitchTarget: null,
    },
  );
  assert.match(html, /<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true"/);
  assert.ok(!/wiki-lang-switch" href/.test(html), 'no switcher <a> link when target is null');
});

test('switcher labels swap direction: EN page offers Français, FR page offers English', () => {
  const en = renderPage({ title: 'T', section: null, html: '' }, { lang: 'en', slug: 'index', langSwitchTarget: '/wiki/fr/index' });
  assert.ok(en.includes('>Français<'), 'EN page switcher says Français');
  const fr = renderPage({ title: 'T', section: null, html: '' }, { lang: 'fr', slug: 'index', langSwitchTarget: '/wiki/en/index' });
  assert.ok(fr.includes('>English<'), 'FR page switcher says English');
});

/* Glossary pin: docs/i18n-fr-glossary.md fixes the FR chrome terms.
   "Guide utilisateur" / "Guide développeur" are the binding names. */
test('FR chrome dict matches the glossary terminology exactly', () => {
  const fr = chromeLabels('fr');
  assert.equal(fr['user-guide'], 'Guide utilisateur');
  assert.equal(fr['developer-guide'], 'Guide développeur');
  assert.equal(fr.home, 'Accueil');
  assert.equal(fr.prev, 'Précédent');
  assert.equal(fr.next, 'Suivant');
  assert.equal(fr.search, 'Rechercher dans le wiki');
  assert.equal(fr.searchLabel, 'Rechercher dans le wiki');
  assert.equal(fr.crumbsAria, 'Fil d’Ariane');
  assert.equal(fr.navAria, 'Navigation du wiki');
  assert.equal(fr.byProject, 'Projects Studio');
  /* French typographic rules (glossary D-04): U+2019 apostrophes, no ASCII '. */
  for (const [k, v] of Object.entries(fr)) {
    assert.ok(!v.includes("'"), `fr.${k} must use U+2019, not U+0027: ${v}`);
  }
});

test('EN chrome dict is unchanged English; naming is Projects Studio everywhere', () => {
  const en = chromeLabels('en');
  assert.equal(en['user-guide'], 'User Guide');
  assert.equal(en['developer-guide'], 'Developer Guide');
  for (const lang of LANGS) {
    assert.equal(chromeLabels(lang).byProject, 'Projects Studio');
  }
  const sample = renderPage({ title: 'T', section: null, html: '' }, { lang: 'en', slug: '' });
  assert.ok(!/gr8r/i.test(sample), '"gr8r" never appears in rendered chrome');
});

/* --- Task 2 corpus tests follow in the 135-05 Task 2 commit ------------- */

test('shell alias is renderPage', () => {
  assert.equal(shell, renderPage);
});

/* --- Task 2: corpus-wide bilingual fidelity ---------------------------- */

const EN_LEAKS = ['User Guide', 'Developer Guide', 'Search the wiki', 'Previous', 'Next', 'Home', 'Breadcrumb', 'Wiki navigation', 'Page not found'];
const FR_LEAKS = [
  'Guide utilisateur',
  'Guide développeur',
  'Rechercher dans le wiki',
  'Précédent',
  'Suivant',
  'Accueil',
  'Fil d’Ariane',
  'Navigation du wiki',
  'Page introuvable',
];

/* Note: 'Previous'/'Next'/'Home' are substring-safe FR-wise; French chrome
   uses 'Précédent'/'Suivant'/'Accueil', which share no EN strings above. */

test('corpus: every FR page renders with fully FR chrome — zero EN label leaks', () => {
  const pages = loadCorpus('fr');
  const otherMap = Object.fromEntries(loadCorpus('en').map(p => [p.meta.slug, p]));
  assert.ok(pages.length >= 31, `FR corpus has ${pages.length} pages (expected ≥31)`);
  const nav = buildNav(
    pages.map(p => ({ ...p.meta, html: p.html })),
    'fr',
  );
  for (const doc of pages) {
    const target = switcherTarget(doc.meta.slug, 'fr', otherMap);
    const html = renderPage(doc, {
      lang: 'fr',
      slug: doc.meta.slug,
      nav,
      langSwitchTarget: target,
    });
    for (const leak of EN_LEAKS) {
      assert.ok(!html.includes(leak), `FR page ${doc.meta.slug}: EN label leaked: "${leak}"`);
    }
    assert.match(html, /<html lang="fr">/);
    assert.match(html, /data-lang="fr"/);
    assert.match(html, /Guide utilisateur/);
    assert.match(html, /Guide développeur/);
    /* Switcher points at the twin slug (pairing pinned by wiki-structure). */
    assert.match(html, /class="wiki-lang-switch" href="\/wiki\/en\//);
  }
});

test('corpus: every EN page renders with fully EN chrome — zero FR label leaks', () => {
  const pages = loadCorpus('en');
  const otherMap = Object.fromEntries(loadCorpus('fr').map(p => [p.meta.slug, p]));
  assert.ok(pages.length >= 31, `EN corpus has ${pages.length} pages (expected ≥31)`);
  const nav = buildNav(
    pages.map(p => ({ ...p.meta, html: p.html })),
    'en',
  );
  for (const doc of pages) {
    const target = switcherTarget(doc.meta.slug, 'en', otherMap);
    const html = renderPage(doc, {
      lang: 'en',
      slug: doc.meta.slug,
      nav,
      langSwitchTarget: target,
    });
    for (const leak of FR_LEAKS) {
      assert.ok(!html.includes(leak), `EN page ${doc.meta.slug}: FR label leaked: "${leak}"`);
    }
    assert.match(html, /<html lang="en">/);
    assert.match(html, /data-lang="en"/);
    assert.match(html, /User Guide/);
    assert.match(html, /Developer Guide/);
    assert.match(html, /class="wiki-lang-switch" href="\/wiki\/fr\//);
  }
});

test('corpus: every paired page gets a live switcher target (no disabled states expected)', () => {
  for (const lang of LANGS) {
    const other = lang === 'fr' ? 'en' : 'fr';
    const otherMap = Object.fromEntries(loadCorpus(other).map(p => [p.meta.slug, p]));
    for (const doc of loadCorpus(lang)) {
      const target = switcherTarget(doc.meta.slug, lang, otherMap);
      assert.equal(target, `/wiki/${other}/${doc.meta.slug}`, `${lang}/${doc.meta.slug}: twin slug must exist in ${other} (1:1 pairing)`);
    }
  }
});

test('corpus: disabled-path smoke — an unpaired slug renders the greyed control', () => {
  const otherMap = Object.fromEntries(loadCorpus('en').map(p => [p.meta.slug, p]));
  const html = renderPage(
    { title: 'Orpheline', section: 'user-guide', html: '<p>x</p>' },
    {
      lang: 'fr',
      slug: 'page-sans-jumelle',
      nav: buildNav([], 'fr'),
      langSwitchTarget: switcherTarget('page-sans-jumelle', 'fr', otherMap),
    },
  );
  assert.match(html, /wiki-lang-switch--disabled" aria-disabled="true"/);
  assert.ok(!/wiki-lang-switch" href/.test(html));
});
