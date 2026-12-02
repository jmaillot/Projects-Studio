/* The wiki structure contract: every page under docs/wiki/{en,fr}/ carries the locked
   front-matter schema, the two languages are 1:1 paired by slug, and ordering stays
   unambiguous. This test REPORTS breaches; it never rewrites a page. It is tolerant of
   a partial corpus — it validates whatever pages exist, so later plans can add pages
   (and coverage assertions) without touching this file's core checks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];
const SECTIONS = ['user-guide', 'developer-guide'];
const REQUIRED_KEYS = ['title', 'section', 'order', 'lang', 'slug'];

/* Flat, `---`-delimited key-value block. No nested YAML, no arrays — the phase-135
   server parses this with ~10 lines of dependency-free JS, so the format itself is
   part of the contract: anything a naive parser could not read must fail here. */
function parseFrontMatter(raw, file) {
  assert.ok(raw.startsWith('---\n'), `${file}: page must start with a --- front-matter block`);
  const end = raw.indexOf('\n---', 4);
  assert.ok(end !== -1, `${file}: front-matter block is never closed`);
  const block = raw.slice(4, end);
  const fm = {};
  for (const line of block.split('\n')) {
    if (line.trim() === '') continue;
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    assert.ok(m, `${file}: front-matter line is not a flat "key: value" pair: ${JSON.stringify(line)}`);
    assert.ok(!(m[1] in fm), `${file}: duplicate front-matter key ${m[1]}`);
    fm[m[1]] = m[2].trim();
  }
  for (const key of REQUIRED_KEYS) {
    assert.ok(fm[key] !== undefined && fm[key] !== '', `${file}: front-matter key missing or empty: ${key}`);
  }
  assert.ok(/^\d+$/.test(fm.order), `${file}: order must be an integer, got ${JSON.stringify(fm.order)}`);
  return { ...fm, order: Number(fm.order), body: raw.slice(end + 4) };
}

function listPages(lang) {
  const dir = path.join(WIKI, lang);
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    if (name.endsWith('.md')) out.push(path.join(lang, name));
  }
  return out.sort();
}

test('wiki scaffold: en/, fr/ and assets/ directories exist', () => {
  for (const dir of [...LANGS.map(l => path.join(WIKI, l)), path.join(WIKI, 'assets')]) {
    assert.ok(fs.existsSync(dir), `missing wiki directory: ${path.relative(ROOT, dir)}`);
  }
});

test('every wiki page carries the full front-matter schema', () => {
  for (const lang of LANGS) {
    for (const rel of listPages(lang)) {
      const raw = fs.readFileSync(path.join(WIKI, rel), 'utf8');
      const fm = parseFrontMatter(raw, rel);
      assert.ok(SECTIONS.includes(fm.section), `${rel}: section must be one of ${SECTIONS.join('|')}, got ${fm.section}`);
      assert.equal(fm.lang, lang, `${rel}: lang (${fm.lang}) must match its directory (${lang})`);
      assert.match(fm.slug, /^[a-z0-9-]+$/, `${rel}: slug must be kebab-case, got ${fm.slug}`);
    }
  }
});

test('EN and FR slug sets are 1:1 paired', () => {
  const slugs = {};
  for (const lang of LANGS) {
    slugs[lang] = listPages(lang)
      .map(rel => parseFrontMatter(fs.readFileSync(path.join(WIKI, rel), 'utf8'), rel).slug)
      .sort();
  }
  assert.deepEqual(slugs.fr, slugs.en, 'EN and FR must expose exactly the same slug set');
  for (const lang of LANGS) {
    const dup = slugs[lang].find((s, i) => i > 0 && s === slugs[lang][i - 1]);
    assert.ok(!dup, `${lang}: duplicate slug ${dup}`);
  }
});

test('order is unique within (section, lang)', () => {
  for (const lang of LANGS) {
    const seen = new Map();
    for (const rel of listPages(lang)) {
      const fm = parseFrontMatter(fs.readFileSync(path.join(WIKI, rel), 'utf8'), rel);
      const key = `${fm.section}#${fm.order}`;
      assert.ok(!seen.has(key), `${rel}: order ${fm.order} already used in ${fm.section} (${lang}) by ${seen.get(key)}`);
      seen.set(key, rel);
    }
  }
});

/* D-01: the repo may move — nothing in the wiki corpus may hardcode the current
   GitHub URL. Pages link to each other and to canonical docs/ files by path. */
test('no page hardcodes a GitHub URL', () => {
  for (const lang of LANGS) {
    for (const rel of listPages(lang)) {
      const raw = fs.readFileSync(path.join(WIKI, rel), 'utf8');
      assert.ok(!/github\.com/i.test(raw), `${rel}: must not hardcode a GitHub URL (D-01)`);
    }
  }
});

/* D-08 (v3.16 owner ruling): OIDC mode disclosure lives in DEPLOY.md + boot log
   only, never in the UI — so it must never leak into a User Guide wiki page either.
   A user-guide-section page carrying an operator-surface marker (a secret file env
   var, a token-auth client-assertion method, an Entra error code, or a signing
   cert thumbprint) would mean SSO operator content was invented in the end-user
   corpus. This fence makes that mechanically impossible for every page later
   plans write; the literal markers must appear here (in the test file) to be
   greppable, which is the only sanctioned place for them outside DEPLOY.md. */
const SSO_OPERATOR_MARKERS = ['OIDC_CLIENT_SECRET_FILE', 'private_key_jwt', 'AADSTS', 'x5t#S256'];

test('SSO fence: user-guide pages carry no OIDC operator content (D-08)', () => {
  for (const lang of LANGS) {
    for (const rel of listPages(lang)) {
      const fm = parseFrontMatter(fs.readFileSync(path.join(WIKI, rel), 'utf8'), rel);
      if (fm.section !== 'user-guide') continue;
      for (const marker of SSO_OPERATOR_MARKERS) {
        assert.ok(!fm.body.includes(marker), `${rel}: user-guide page must not contain SSO operator marker ${JSON.stringify(marker)} (D-08)`);
      }
    }
  }
});

/* Coverage gate (T-134-05, plan 134-05 task 2): the outline's mandatory slug list is
   enforced only once the phase gate is armed. Plans 134-06..134-10 write pages
   against the outline in 134-OUTLINE.md; until plan 134-11 creates the sentinel,
   this test must NOT fail — a partial corpus is expected mid-phase. With the
   sentinel present (134-COVERAGE-GATE), every required slug must exist in BOTH
   languages, or the suite hard-fails listing exactly what is missing. */
/* A phase artifact lives under `.planning/phases/` while the milestone is open and
   moves to `.planning/milestones/<version>-phases/` when it is archived. Resolve
   either, so this fence survives its own milestone's close. */
const PHASE_DIR = '134-docs-triage-wiki-content-structure';
const phaseArtifact = file =>
  [path.join(ROOT, '.planning', 'phases', PHASE_DIR, file), path.join(ROOT, '.planning', 'milestones', 'v3.17-phases', PHASE_DIR, file)].find(p =>
    fs.existsSync(p),
  );

const COVERAGE_GATE = phaseArtifact('134-COVERAGE-GATE');

const REQUIRED_USER_SLUGS = [
  'getting-started',
  'workspace-navigation',
  'projects-and-views',
  'tasks',
  'members-roles',
  'teams',
  'notifications-inbox',
  'search-command-palette',
  'favorites-my-tasks',
  'templates',
  'settings',
  'keyboard-shortcuts',
  'pwa-install',
];

const REQUIRED_DEV_SLUGS = [
  'deploy-quickstart',
  'deploy-proxy-dns',
  'deploy-sso-oidc',
  'deploy-first-run-accounts',
  'deploy-backups-restore',
  'deploy-backup-destinations',
  'deploy-updates-rollback',
  'deploy-troubleshooting-limits',
  'deploy-key-custody-totp',
  'postgres-backend',
  'deploy-vapid-push',
  'deploy-webhooks',
  'deploy-pwa',
  'mcp-connect-agent',
  'mcp-concepts',
  'mcp-command-manual',
  'development',
];

function corpusSlugsBySection() {
  const bySection = { 'user-guide': [], 'developer-guide': [] };
  for (const lang of LANGS) {
    for (const rel of listPages(lang)) {
      const fm = parseFrontMatter(fs.readFileSync(path.join(WIKI, rel), 'utf8'), rel);
      if (fm.section in bySection) bySection[fm.section].push(fm.slug);
    }
  }
  return bySection;
}

test('outline coverage: every required slug exists in both languages (sentinel-gated)', t => {
  if (!fs.existsSync(COVERAGE_GATE)) {
    t.skip('coverage pending — phase gate not armed (134-COVERAGE-GATE sentinel absent)');
    return;
  }
  const bySection = corpusSlugsBySection();
  const missing = [];
  for (const slug of REQUIRED_USER_SLUGS) {
    if (!bySection['user-guide'].includes(slug)) missing.push(`user-guide/${slug}.md`);
  }
  for (const slug of REQUIRED_DEV_SLUGS) {
    if (!bySection['developer-guide'].includes(slug)) missing.push(`developer-guide/${slug}.md`);
  }
  for (const lang of LANGS) {
    const slugs = listPages(lang).map(rel => parseFrontMatter(fs.readFileSync(path.join(WIKI, rel), 'utf8'), rel).slug);
    for (const slug of [...REQUIRED_USER_SLUGS, ...REQUIRED_DEV_SLUGS]) {
      if (!slugs.includes(slug)) missing.push(`${lang}/${slug}.md`);
    }
  }
  assert.ok(missing.length === 0, `coverage gate armed but ${missing.length} page(s) missing: ${missing.join(', ')}`);
});
