/* The shared Lucide icon scan.
   It lives outside src/ so the lucideSubset() walk in vite.config.js never reads it: the
   build plugin and the test suite share one implementation, and nothing here can add an
   icon to the bundle. The name scan and the markup serialisation reproduce the plugin's
   own output byte for byte. */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { icons as lucide } from 'lucide';

const pascal = n =>
  n
    .split('-')
    .map(p => p[0].toUpperCase() + p.slice(1))
    .join('');

const walk = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    if (/\.js$/.test(e.name) && EXCLUDED_FILES.has(path.relative(REPO_ROOT, p))) return [];
    return /\.js$/.test(e.name) ? [p] : [];
  });

/* Server-only wiki modules (Phase 135) that never reach the browser bundle
   (imported only by server.js at the repo root and by tests). They carry
   machine literals — front-matter schema keys — one of which ('section')
   collides with a Lucide icon name and would otherwise silently grow the
   shipped bundle. Same false-positive class as the i18n scanner's
   EXCLUDED_FILES (scripts/i18n-scan.mjs). */
const REPO_ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const EXCLUDED_FILES = new Set(['src/core/wiki-md.js', 'src/core/wiki-site.js']);

/* The quoted lowercase kebab-case tokens of every .js file under srcDir, in sorted order. */
export function lucideIconNames(srcDir = 'src') {
  const text = walk(path.resolve(srcDir))
    .map(f => fs.readFileSync(f, 'utf8'))
    .join('\n');
  const tokens = [...text.matchAll(/['"`]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)['"`]/g)].map(m => m[1]);
  return [...new Set(tokens)].filter(n => lucide[pascal(n)]).sort();
}

/* The inline SVG markup of one icon name, exactly as the build ships it. */
export function lucideIconMarkup(name) {
  let svg = lucide[pascal(name)];
  if (!svg) return '';
  if (svg[0] === 'svg') svg = svg[2];
  return svg
    .map(
      ([t, a]) =>
        `<${t} ${Object.entries(a)
          .filter(([k]) => k !== 'key')
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('');
}
