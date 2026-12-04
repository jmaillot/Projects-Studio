/* =====================================================================
   test: time i18n — the frozen five-locale inventory (143-04, D-21).
   =====================================================================
   The catalogues were written ONCE by 143-01 (committed ahead of every
   consumer); this suite AUDITS them without writing another wave's
   files:

     1. the whole inventory — every key in test/helpers/time-keys.mjs
        resolves in ALL FIVE locales with a nonblank value and exactly
        the frozen interpolation parameters;
     2. the reused export errors (04's failures ride the existing
        err.export* keys — no duplicates);
     3. the 04 module pin — this plan's files reference the agreed
        sheet keys, and never an invented one;
     4. MERGED mode (TIME_PHASE_MERGED=1, run by the orchestrator after
        the wave's branches combine): the planned sibling modules must
        EXIST and carry their agreed keys and delegated hook sites —
        absence is a failure, never silent coverage. Dynamic keys
        (task.status.* / task.label.* built from stored ids) are covered
        by the inventory mappings, not by per-call-site literals.

   Normal invocation (no env flag) exercises checks 1–3 on 04 alone.
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import en from '../src/locales/en.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };
import es from '../src/locales/es.json' with { type: 'json' };
import de from '../src/locales/de.json' with { type: 'json' };
import nl from '../src/locales/nl.json' with { type: 'json' };
import { TIME_KEYS, TIME_EXPORT_REUSED_KEYS, TIME_PRESET_MINUTES } from './helpers/time-keys.mjs';
import { TIME_ACTIONS } from './helpers/time-machine-pins.mjs';

const CATALOGUES = { en, fr, es, de, nl };
const LOCALE_CODES = Object.keys(CATALOGUES);
const TEST_DIR = import.meta.dirname;
const read = rel => fs.readFileSync(path.resolve(TEST_DIR, '..', rel), 'utf8');

/* The sorted {var} names a template string interpolates. */
const varsOf = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
const frozenVars = Object.entries(TIME_KEYS).map(([k, v]) => [k, [...v].sort()]);

/* ---------- 1. the whole inventory ---------- */

test('every frozen time key resolves nonblank in all five locales', () => {
  for (const key of Object.keys(TIME_KEYS)) {
    for (const code of LOCALE_CODES) {
      const value = CATALOGUES[code][key];
      assert.ok(typeof value === 'string' && value.trim().length > 0, `${key} is a nonblank string in ${code}`);
    }
  }
});

test('every locale interpolates exactly the frozen parameters', () => {
  for (const [key, params] of frozenVars) {
    for (const code of LOCALE_CODES) {
      assert.deepEqual(varsOf(CATALOGUES[code][key]), params, `${key} parameters match the frozen list in ${code}`);
    }
  }
});

test('the English oracle carries exactly the frozen key set for the time family', () => {
  /* no drift in either direction: the frozen list IS the en catalogue's
     time slice — an extra key would be an unwritten-wave orphan.
     `timeline` is explicitly excluded: page.timeline.* predates this
     phase and merely shares the page.time prefix. */
  const timeFamily = Object.keys(en).filter(k =>
    /^(page\.time\.|popover\.logtime\.|a11y\.(logTime|editTimeEntry|deleteTimeEntry|timeChip|timeTotal|timeRange)|page\.field\.logTime|page\.project\.tab\.time(?!line)|page\.columns\.time|act\.verb\.(loggedTimeOn|editedTimeOn|removedTimeOn)|act\.extra\.timeSet|err\.timeEntry)/.test(
      k,
    ),
  );
  assert.deepEqual(timeFamily.sort(), Object.keys(TIME_KEYS).sort());
});

test('the preset ladder renders through fmtMinutes — no per-minute preset keys', () => {
  /* D-21: the ONLY preset vocabulary is the frozen row label
     ('popover.logtime.presets' — "Quick pick"); the minute VALUES have
     no catalogue keys in any locale, they render through fmtMinutes. */
  assert.deepEqual(
    Object.keys(en).filter(k => /preset/i.test(k) && /time|log/i.test(k)),
    ['popover.logtime.presets'],
    'the presets row label is the only preset key (frozen inventory)',
  );
  assert.deepEqual(TIME_PRESET_MINUTES, [15, 30, 60, 120]);
});

/* ---------- 2. the reused export errors ---------- */

test('the export errors 04 reuses exist in all five locales (no duplicates written)', () => {
  for (const key of TIME_EXPORT_REUSED_KEYS) {
    for (const code of LOCALE_CODES) {
      const value = CATALOGUES[code][key];
      assert.ok(typeof value === 'string' && value.trim().length > 0, `${key} nonblank in ${code}`);
    }
  }
  /* and the sheet did NOT mint its own err.* duplicates */
  assert.ok(!Object.keys(en).some(k => /^err\.timeExport/.test(k)), 'no err.timeExport* duplicates');
});

/* ---------- 3. the 04 module pin ---------- */

const FOUR_BLOCK = Object.keys(TIME_KEYS).filter(k =>
  [
    'page.project.tab.time',
    'page.time.title',
    'page.time.emptyTitle',
    'page.time.emptyBody',
    'page.time.export',
    'page.time.unlabeled',
    'page.time.col.',
    'page.time.group.',
    'page.time.range.',
    'a11y.timeRange',
  ].some(p => k === p || k.startsWith(p)),
);

/* Strip JS comments before scanning call sites — a prose mention of a
   key in a doc comment is not a call site. */
const stripComments = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('04 renders its block: every sheet key the plan assigned appears at a call site', () => {
  const sources = ['src/views/project-time.js', 'src/actions/project-time.js', 'src/pages/project.js'].map(read).map(stripComments).join('\n');
  const used = new Set(
    [...sources.matchAll(/\b((?:page|a11y|err|popover|act)\.[A-Za-z][\w.]*time[\w.]*|\ba11y\.timeRange\b)/g)].map(m => m[1]).filter(k => k in TIME_KEYS),
  );
  for (const key of FOUR_BLOCK) {
    assert.ok(used.has(key) || sources.includes(`'${key}'`), `04 call site uses ${key}`);
  }
});

test('04 never references an invented time-family key', () => {
  const sources = ['src/views/project-time.js', 'src/actions/project-time.js', 'src/pages/project.js'].map(read).map(stripComments).join('\n');
  const referenced = [...sources.matchAll(/\b(?:page|a11y|err)\.(?:time(?!line)|project\.tab\.time(?!line))[\w.]*/g)].map(m => m[0]);
  for (const key of referenced) {
    assert.ok(key in TIME_KEYS || key === 'err.exportFailed', `${key} is frozen inventory, not an invention`);
  }
});

/* ---------- 4. merged-tree mode (TIME_PHASE_MERGED=1) ---------- */

if (process.env.TIME_PHASE_MERGED === '1') {
  const srcRoot = path.resolve(TEST_DIR, '..', 'src');

  const PLANNED_SIBLINGS = [
    /* 01 — the policy, the rollups and the seam's client mirror */
    'core/time-entry-policy.js',
    'core/subtree.js',
    /* 02 — the drawer time section + the log-time popover */
    'overlays/drawer.js',
    'overlays/popovers.js',
    /* 03 — the board/table time column */
    'views/board.js',
    'views/table.js',
    /* 04 — the per-project sheet */
    'views/project-time.js',
    'actions/project-time.js',
    'core/project-time.js',
  ];

  test('merged: every planned sibling module exists — absence is a failure, not coverage', () => {
    for (const rel of PLANNED_SIBLINGS) {
      assert.ok(fs.existsSync(path.join(srcRoot, rel)), `planned sibling ${rel} is missing from the merged tree`);
    }
  });

  test('merged: every delegated time hook id has a live site in src', () => {
    const sources = [];
    const walk = dir =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : /\.js$/.test(e.name) ? [p] : [];
      });
    for (const file of walk(srcRoot)) sources.push([file, fs.readFileSync(file, 'utf8')]);
    const ids = new Set([...TIME_ACTIONS, 'timeRange', 'timeSubmit', 'timeDraft']);
    const found = new Set();
    for (const [, src] of sources) {
      for (const m of src.matchAll(/data-(?:a|in|submit)="([A-Za-z]+)"/g)) found.add(m[1]);
    }
    for (const id of ids) {
      assert.ok(found.has(id), `frozen hook id ${id} has no markup site in the merged tree`);
    }
  });

  test('merged: the sibling modules carry their agreed catalogue keys', () => {
    /* 143 merged audit: the drawer/popover time markup lives in
       src/features/time-drawer.js (drawer.js imports logtimeHtml from it and
       popovers.js renders it for the 'logtime' case), so the keys are pinned
       there rather than textually inside the two overlay modules. */
    const features = read('src/features/time-drawer.js');
    assert.ok(
      features.includes('page.time.section') && features.includes('popover.logtime.title'),
      'the drawer time feature carries the section + popover vocabulary',
    );
    const drawer = read('src/overlays/drawer.js');
    assert.ok(drawer.includes('time-drawer.js'), 'the drawer imports the time feature');
    const board = read('src/views/board.js') + read('src/views/table.js');
    assert.ok(/page\.columns\.time|a11y\.timeChip/.test(board), 'the board/table carries the time column');
    const view = read('src/views/project-time.js');
    assert.ok(view.includes('page.time.title') && view.includes('a11y.timeRange'), 'the sheet carries its keys');
  });

  test('merged: no source file references an unfrozen time-family key', () => {
    const walk = dir =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : /\.js$/.test(e.name) ? [p] : [];
      });
    const dynamicPrefixes = ['task.status.', 'task.label.', 'project.template.', 'kanban.section.', 'page.members.visReason.'];
    for (const file of walk(srcRoot)) {
      const src = fs.readFileSync(file, 'utf8');
      for (const m of src.matchAll(
        /['"`]((?:page\.time(?!line)|popover\.logtime|a11y\.logTime|a11y\.editTimeEntry|a11y\.deleteTimeEntry|a11y\.timeChip|a11y\.timeTotal|a11y\.timeRange|page\.field\.logTime|page\.columns\.time|act\.verb\.loggedTimeOn|act\.verb\.editedTimeOn|act\.verb\.removedTimeOn|act\.extra\.timeSet|err\.timeEntry)[\w.]*)['"`]/g,
      )) {
        const key = m[1];
        const dynamic = dynamicPrefixes.some(p => key.startsWith(p));
        if (dynamic) continue;
        assert.ok(key in TIME_KEYS, `${path.relative(srcRoot, file)} references ${key} — not in the frozen inventory`);
      }
    }
  });
}
