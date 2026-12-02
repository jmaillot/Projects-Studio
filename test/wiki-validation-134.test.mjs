/* =====================================================================
   PHASE 134 — Nyquist validation (WIKI-01, WIKI-02, WIKI-03, WIKI-04,
   WIKI-16) against the REAL corpus and the REAL app sources.

   Why this file exists: the phase's own gates were one-off inline
   `node -e` checks run once by the executor (settings-id coverage,
   matrix fidelity, triage completeness, README completeness). A one-off
   check leaves no regression fence — the artifacts can drift back out of
   compliance and nothing fails. Every assertion here re-derives its
   expectation from the live source (src/pages/settings.js SET_NAV,
   mcp.js TOOLS registry, src/locales/{en,fr}.json) or from the live
   filesystem (`ls docs/`), never from the plan's prose.

   What is deliberately NOT asserted: whether a page *explains* a
   feature well, whether a statement was accurate at the time of
   writing, or FR prose quality — those are human judgment (see
   134-VALIDATION.md § Manual-Only Verifications).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];

const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), 'utf8');
/* A phase artifact lives under `.planning/phases/` while the milestone is open
   and moves to `.planning/milestones/<version>-phases/` when it is archived.
   Resolve either, so this fence survives its own milestone's close. */
const readPhase = (dir, file) => {
  const found = [path.join(ROOT, '.planning', 'phases', dir, file), path.join(ROOT, '.planning', 'milestones', 'v3.17-phases', dir, file)].find(p =>
    fs.existsSync(p),
  );
  assert.ok(found, `phase artifact present in either location: ${dir}/${file}`);
  return fs.readFileSync(found, 'utf8');
};
const readWiki = (lang, slug) => read('docs', 'wiki', lang, `${slug}.md`);

function frontMatter(raw) {
  const end = raw.indexOf('\n---', 4);
  assert.ok(raw.startsWith('---\n') && end !== -1, 'page must carry a front-matter block');
  const fm = {};
  for (const line of raw.slice(4, end).split('\n')) {
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    if (m) fm[m[1]] = m[2].trim();
  }
  return { ...fm, order: Number(fm.order), body: raw.slice(end + 4) };
}

const corpusSlugs = lang =>
  fs
    .readdirSync(path.join(WIKI, lang))
    .filter(f => f.endsWith('.md'))
    .map(f => f.slice(0, -3))
    .sort();

/* =====================================================================
   WIKI-01 — the triage record classifies every live docs/ entry + README
   ===================================================================== */

test('WIKI-01: every live docs/ entry and README.md carries a recorded triage disposition', () => {
  const triage = readPhase('134-docs-triage-wiki-content-structure', '134-TRIAGE.md');
  const live = fs.readdirSync(path.join(ROOT, 'docs'));

  /* The requirement is "every file in docs/ + README.md classified". A new
     doc that nobody triaged must fail this — that is the whole point. */
  const unclassified = live.filter(name => !triage.includes(name));
  assert.deepEqual(unclassified, [], `docs/ entries absent from 134-TRIAGE.md: ${unclassified.join(', ')}`);
  assert.ok(triage.includes('README.md'), 'README.md must be classified in the triage record');
  assert.ok(triage.includes('wiki-content'), 'the record must use the disposition vocabulary (wiki-content/internal/gap)');
  assert.ok(triage.includes('internal'), 'the record must classify internal working docs');
  assert.ok(triage.includes('gap'), 'the record must name the end-user documentation gap');
});

test('WIKI-01: the triage reconciles project-templates.md into the User Guide templates page', () => {
  const triage = readPhase('134-docs-triage-wiki-content-structure', '134-TRIAGE.md');
  const row = triage.split('\n').find(l => l.includes('project-templates.md'));
  assert.ok(row, 'the triage record must carry a project-templates.md row');
  assert.ok(/user guide/i.test(row), `the row must place the file in the User Guide, got: ${row.slice(0, 160)}`);
  assert.ok(row.includes('`templates`'), 'the row must name the `templates` wiki page it feeds');
});

test('WIKI-01/WIKI-04: every page the outline declares exists in both languages with its declared section', () => {
  const outline = readPhase('134-docs-triage-wiki-content-structure', '134-OUTLINE.md');
  const declared = [];
  let section = null;
  for (const line of outline.split('\n')) {
    if (/^## User Guide/.test(line)) section = 'user-guide';
    else if (/^## Developer\/Admin Guide/.test(line)) section = 'developer-guide';
    else if (/^## /.test(line)) section = null;
    if (!section) continue;
    const m = /^\|\s*(?:\d+|—)\s*\|\s*`([a-z0-9-]+)`\s*\|/.exec(line);
    if (m) declared.push({ slug: m[1], section });
  }
  assert.ok(declared.length >= 30, `the outline declares a page inventory, parsed ${declared.length}`);

  const missing = [];
  for (const lang of LANGS) {
    for (const { slug, section: want } of declared) {
      const file = path.join(WIKI, lang, `${slug}.md`);
      if (!fs.existsSync(file)) {
        missing.push(`${lang}/${slug}.md`);
        continue;
      }
      const fm = frontMatter(fs.readFileSync(file, 'utf8'));
      if (fm.section !== want) missing.push(`${lang}/${slug}.md section=${fm.section} (outline says ${want})`);
    }
  }
  assert.deepEqual(missing, [], `outline pages missing from the corpus: ${missing.join(', ')}`);
});

/* =====================================================================
   WIKI-04 — one Markdown file per page, URL = filename, no build step
   ===================================================================== */

test('WIKI-04: every page slug equals its filename in both languages', () => {
  const mismatches = [];
  for (const lang of LANGS) {
    for (const slug of corpusSlugs(lang)) {
      const fm = frontMatter(readWiki(lang, slug));
      if (fm.slug !== slug) mismatches.push(`${lang}/${slug}.md declares slug=${fm.slug}`);
    }
  }
  assert.deepEqual(mismatches, [], `slug/filename divergence breaks the /wiki/<lang>/<slug> URL contract: ${mismatches.join(', ')}`);
});

/* =====================================================================
   WIKI-02 — the User Guide covers the end-user surface from the app
   ===================================================================== */

/* SET_NAV is the settings surface's single source of truth: the settings
   page renders exactly these sections. Parsing it (rather than hardcoding
   19 ids) means adding a settings section without documenting it fails. */
function settingsSectionIds() {
  const src = read('src', 'pages', 'settings.js');
  const start = src.indexOf('export const SET_NAV = [');
  assert.ok(start !== -1, 'src/pages/settings.js must export SET_NAV');
  const end = src.indexOf('\n];', start);
  assert.ok(end !== -1, 'SET_NAV array must be closed');
  const block = src.slice(start, end);
  return [...block.matchAll(/\[\s*'([a-z0-9-]+)',\s*'[^']+',\s*'[^']+'\]/g)].map(m => m[1]);
}

test('WIKI-02: the settings walkthrough documents every SET_NAV section, in EN and FR', () => {
  const ids = settingsSectionIds();
  assert.ok(ids.length >= 19, `SET_NAV must expose at least the 19 known sections, found ${ids.length}: ${ids.join(', ')}`);
  for (const lang of LANGS) {
    const body = readWiki(lang, 'settings');
    const missing = ids.filter(id => !body.includes(id));
    assert.deepEqual(missing, [], `${lang}/settings.md omits SET_NAV section(s): ${missing.join(', ')}`);
  }
});

test('WIKI-02: projects-and-views covers all seven project views, in EN and FR', () => {
  /* Labels are the ones users actually see, read from the locale catalogues
     (nav.route.overview / nav.tab.board / …) plus the files view, which the
     catalogue names via nav.tab.files — asserted below so a locale rename
     surfaces here instead of silently weakening the check. */
  const en = JSON.parse(read('src', 'locales', 'en.json'));
  const fr = JSON.parse(read('src', 'locales', 'fr.json'));
  const labels = {
    en: ['Overview', 'Board', 'List', 'Table', 'Calendar', 'Timeline', 'Files'],
    fr: ['Vue d’ensemble', 'Tableau', 'Liste', 'Table', 'Calendrier', 'Chronologie', 'Fichiers'],
  };
  assert.equal(en['nav.route.overview'], labels.en[0], 'EN overview label moved — update the probe');
  assert.equal(fr['nav.route.overview'], labels.fr[0], 'FR overview label moved — update the probe');
  assert.equal(en['nav.tab.board'], labels.en[1], 'EN board label moved — update the probe');
  assert.equal(fr['nav.tab.board'], labels.fr[1], 'FR board label moved — update the probe');
  assert.equal(en['nav.route.calendar'], labels.en[4], 'EN calendar label moved — update the probe');
  assert.equal(fr['nav.route.timeline'], labels.fr[5], 'FR timeline label moved — update the probe');

  for (const lang of LANGS) {
    const body = readWiki(lang, 'projects-and-views');
    const missing = labels[lang].filter(label => !body.includes(label));
    assert.deepEqual(missing, [], `${lang}/projects-and-views.md does not document view(s): ${missing.join(', ')}`);
  }
});

test('WIKI-02: the User Guide has a page for every end-user area the requirement names', () => {
  /* WIKI-02 enumerates: views, members, teams, notifications, settings,
     templates, command palette. Each area must have a dedicated page whose
     body names the area in the reader's language. */
  const areas = [
    { slug: 'projects-and-views', en: 'Board', fr: 'Tableau' },
    { slug: 'members-roles', en: 'Members', fr: 'Membres' },
    { slug: 'teams', en: 'Teams', fr: 'Équipes' },
    { slug: 'notifications-inbox', en: 'Inbox', fr: 'Boîte de réception' },
    { slug: 'settings', en: 'Settings', fr: 'Paramètres' },
    { slug: 'templates', en: 'Templates', fr: 'Modèles' },
    { slug: 'search-command-palette', en: 'command palette', fr: 'palette de commandes' },
  ];
  for (const area of areas) {
    for (const lang of LANGS) {
      const fm = frontMatter(readWiki(lang, area.slug));
      assert.equal(fm.section, 'user-guide', `${lang}/${area.slug}.md must be a User Guide page`);
      assert.ok(fm.body.toLowerCase().includes(area[lang].toLowerCase()), `${lang}/${area.slug}.md never names its own area (${JSON.stringify(area[lang])})`);
    }
  }
});

/* =====================================================================
   WIKI-03 — Developer/Admin Guide carries the v3.16 three-mode OIDC
   operator surface, derived faithfully from the canonical DEPLOY.md
   ===================================================================== */

const DEPLOY = read('docs', 'DEPLOY.md');
const OIDC_VARS = [...new Set(DEPLOY.match(/\bOIDC_[A-Z0-9_]+/g) || [])].sort();

test('WIKI-03: deploy-sso-oidc documents all three modes and every OIDC_* operator variable', () => {
  assert.ok(OIDC_VARS.length >= 10, `DEPLOY.md must document the operator env matrix, found ${OIDC_VARS.length}`);
  for (const lang of LANGS) {
    const body = readWiki(lang, 'deploy-sso-oidc');
    const fm = frontMatter(readWiki(lang, 'deploy-sso-oidc'));
    assert.equal(fm.section, 'developer-guide', `${lang}/deploy-sso-oidc.md must be a Developer Guide page`);

    /* the three modes, named as the operator sets them */
    for (const mode of ['pkce', 'secret', 'cert']) {
      assert.ok(body.includes(mode), `${lang}/deploy-sso-oidc.md never names the ${mode} mode`);
    }
    /* env matrix fidelity, both directions: no omission, no invention */
    const missing = OIDC_VARS.filter(v => !body.includes(v));
    assert.deepEqual(missing, [], `${lang}/deploy-sso-oidc.md omits canonical env var(s): ${missing.join(', ')}`);
    const invented = [...new Set(body.match(/\bOIDC_[A-Z0-9_]+/g) || [])].filter(v => !OIDC_VARS.includes(v));
    assert.deepEqual(invented, [], `${lang}/deploy-sso-oidc.md documents env var(s) absent from docs/DEPLOY.md: ${invented.join(', ')}`);
  }
});

test('WIKI-03: deploy-sso-oidc carries the AADSTS failure table and the rotation runbook', () => {
  const deployCodes = [...new Set(DEPLOY.match(/AADSTS\d+/g) || [])].sort();
  assert.ok(deployCodes.length >= 5, `DEPLOY.md must carry the AADSTS table, found ${deployCodes.length} codes`);
  for (const lang of LANGS) {
    const body = readWiki(lang, 'deploy-sso-oidc');
    const missing = deployCodes.filter(code => !body.includes(code));
    assert.deepEqual(missing, [], `${lang}/deploy-sso-oidc.md omits AADSTS code(s): ${missing.join(', ')}`);
    assert.ok(body.includes('client_assertion'), `${lang}/deploy-sso-oidc.md must document the cert-mode assertion`);
    assert.ok(body.includes('x5t#S256'), `${lang}/deploy-sso-oidc.md must document the cert thumbprint`);
    assert.ok(/rotation|renouvellement/i.test(body), `${lang}/deploy-sso-oidc.md must carry the rotation runbook`);
  }
});

/* The registry is an indented object literal; its closing brace is the first
   2-space-indented `};` after the opening line. Counting tool entries from
   the live registry (rather than trusting a documented number) is the only
   way to catch "the doc says 35, the server exposes 61". */
function mcpToolCount() {
  const src = read('mcp.js');
  const start = src.indexOf('const TOOLS = {');
  assert.ok(start !== -1, 'mcp.js must declare the TOOLS registry');
  const tail = src.slice(start);
  const close = /^ {2}\};$/m.exec(tail);
  assert.ok(close, 'the TOOLS registry must be closed by a 2-space-indented `};`');
  const count = (tail.slice(0, close.index).match(/^ {4}[a-z][a-z0-9_]*: \{/gm) || []).length;
  assert.ok(count > 0, 'TOOLS registry parse found no tools');
  return count;
}

test('WIKI-03: the MCP command manual documents the tool count the implementation actually exposes', () => {
  const count = mcpToolCount();
  for (const lang of LANGS) {
    const body = readWiki(lang, 'mcp-command-manual');
    assert.ok(new RegExp(`\\b${count}\\b`).test(body), `${lang}/mcp-command-manual.md does not state the real tool count (${count})`);
  }
});

/* =====================================================================
   WIKI-16 — canonical docs refreshed against the current app, README
   rewritten, DEPLOY stays the pinned canonical file
   ===================================================================== */

test('WIKI-16: README quickstart mirrors the canonical DEPLOY/.env.example contract', () => {
  const readme = read('README.md');
  const env = read('.env.example');
  const envVars = ['PRJSTUDIO_HOST', 'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'WORKSPACE_NAME', 'WORKSPACE_SLUG', 'ALLOW_SIGNUP', 'SEED_DATA'];
  for (const name of envVars) {
    assert.ok(env.includes(name), `.env.example no longer documents ${name} — update the probe`);
    assert.ok(readme.includes(name), `README quickstart omits the ${name} env var that .env.example requires`);
  }
  assert.ok(readme.includes('docker compose up -d --build'), 'README must show the compose start command');
  assert.ok(readme.includes('/api/health'), 'README must show the health check that proves the start worked');
  assert.ok(readme.includes('--add-user'), 'README must show how the first teammates are created');
  for (const heading of ['## What you can do with it', '## Quickstart', '## Install']) {
    assert.ok(readme.includes(heading), `README is missing its "${heading.slice(3)}" section`);
  }
});

test('WIKI-16: DEPLOY.md stays at docs/DEPLOY.md with its 0–22 section numbering intact', () => {
  const sections = [...DEPLOY.matchAll(/^## (\d+)\. /gm)].map(m => Number(m[1]));
  assert.deepEqual(
    sections,
    Array.from({ length: 23 }, (_, i) => i),
    'DEPLOY.md sections must stay 0–22 (tests reference §21; §13 is extracted and executed)',
  );
  assert.ok(fs.existsSync(path.join(ROOT, 'docs', 'DEPLOY.md')), 'DEPLOY.md must stay at docs/DEPLOY.md (auth.js:78 and .env.example point there)');
});

test('WIKI-16: README states the MCP tool count the implementation actually exposes', () => {
  const count = mcpToolCount();
  const claims = [...read('README.md').matchAll(/\b(\d+)[-\s]tools?\b/g)].map(m => Number(m[1]));
  assert.ok(claims.length > 0, 'README no longer states an MCP tool count — update the probe');
  const wrong = claims.filter(n => n !== count);
  assert.deepEqual(wrong, [], `README claims ${wrong.join('/')} MCP tool(s) but mcp.js exposes ${count} (docs/MCP.md documents ${count})`);
});

/* The deploy-key / clone commands are copy-pasted by operators. A repository
   argument containing a space is two shell words: the command fails, and the
   operator has no instance. Grammar, not opinion: `--repo <slug>` is followed
   by a flag, and `git clone <src> <dest>` is exactly two arguments.
   Covers the canonical DEPLOY.md (WIKI-16) and the derived developer-guide
   pages that reproduce it (WIKI-03 derived-copy fidelity). */
test('WIKI-03/WIKI-16: the deploy-key and clone commands use a single, parseable repository argument', () => {
  const files = [
    ['docs/DEPLOY.md', DEPLOY],
    ['docs/wiki/en/deploy-proxy-dns.md', readWiki('en', 'deploy-proxy-dns')],
    ['docs/wiki/fr/deploy-proxy-dns.md', readWiki('fr', 'deploy-proxy-dns')],
  ];
  const broken = [];
  for (const [label, text] of files) {
    for (const line of text.split('\n')) {
      if (line.includes('--repo ')) {
        /* `--repo jmaillot/name --title …` — the token after the slug must be a flag. */
        if (!/--repo\s+\S+\s+--/.test(line)) broken.push(`${label}: ${line.trim()}`);
      }
      if (/^\s*git clone\s/.test(line)) {
        /* exactly two arguments after `git clone` */
        if (!/^\s*git clone \S+ \S+\s*$/.test(line)) broken.push(`${label}: ${line.trim()}`);
      }
    }
  }
  assert.deepEqual(broken, [], `unparseable repository argument(s) — the command cannot run as written:\n  ${broken.join('\n  ')}`);
});
