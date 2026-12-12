/* =====================================================================
   ESLint fixture-exemption pin suite (Phase 176 plan 01 — WR-03/WR-04,
   DEBT-01, D-05..D-08). This suite executes the fixture exemption in
   eslint.config.js and the three claims its rationale comment records:
   fixture membership, unparseability, and per-file prettier status.

   The exemption's premise: the two Phase 173 pass-token fixtures are
   preserved BUG fragments lifted verbatim out of server.js, each
   carrying a top-level return outside any function, so neither can be
   parsed as a module and eslint never lints them. Every claim that
   premise rests on is a tested fact here, not a comment.

   D-06 byte-scope discipline: the build-output ignores entries are
   deliberately NOT pinned by name or by membership — adding, renaming,
   or removing a build-output directory entry can never red this suite.
   What IS pinned, by the property walk inside case 1: no exemption
   beyond the two fixtures may name a source tree, a source file, or a
   glob, so no entry that could hide lintable source can slip in.
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import vm from 'node:vm';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FIXTURES = ['test/fixtures/pass-token-gate-wrapped.mjs', 'test/fixtures/pass-token-gate-weakened.mjs'];

test("the two pass-token fixtures are the only non-build-output entries in eslint's ignores (WR-03)", async () => {
  const cfg = (await import('../eslint.config.js')).default;
  assert.ok(Array.isArray(cfg), 'eslint.config.js default-exports the flat-config array — the structural contract this pin reads');
  const ignores = cfg[0].ignores;
  assert.ok(Array.isArray(ignores), 'the first config object carries the ignores array — a shape change must be a deliberate, reviewed edit to this case');
  for (const p of FIXTURES) {
    assert.ok(
      ignores.includes(p),
      `${p} stays in the ignores array — dropping it makes eslint lint a preserved BUG fragment and fail the repo lint leg, the exact Phase 175 D-14 halt`,
    );
  }
  /* The property (WR-02 gap closure), not a hardcoded allowlist: every
     non-fixture entry must be a plain build-output directory — string,
     trailing slash, no glob, no JS extension, never a source tree — so
     adding or renaming a build-output directory stays green while any
     entry that could hide lintable source reds. */
  const nonFixture = ignores.filter(p => !FIXTURES.includes(p));
  assert.ok(nonFixture.length > 0, 'the non-fixture exemption set is non-empty — a silent ignores replacement must not let the walk pass vacuously');
  assert.equal(
    new Set(ignores).size,
    ignores.length,
    'the ignores array carries no duplicate entries — a duplicated entry must not mask a widening behind identity',
  );
  for (const p of nonFixture) {
    assert.equal(typeof p, 'string', `${p} is a string entry — a non-string ignores entry bypasses the shape contract`);
    assert.ok(p.endsWith('/'), `${p} is directory-shaped (trailing slash) — a build-output exclusion is a plain directory, never a file or a pattern`);
    assert.ok(!p.includes('*'), `${p} contains no glob — an ignore glob can hide a whole source tree by pattern`);
    assert.ok(!/\.(m|c)?js$/.test(p), `${p} does not name a JavaScript file — a file-shaped exemption can hide lintable source`);
    assert.ok(
      !/^(src|test|export|e2e|scripts|\.planning|\.github|docs)\//.test(p),
      `${p} does not name a source tree — exempting a source directory un-lints shipped code`,
    );
  }
});

test("each fixture is genuinely unparseable — the exemption's premise (WR-03)", () => {
  for (const rel of FIXTURES) {
    assert.throws(
      () => new vm.Script(read(rel), { filename: rel }),
      /Illegal return statement/,
      `${rel} cannot be parsed as a module — the top-level return is what makes the fragment non-module, which is the premise the eslint exemption rests on; if it ever parses, the ignores entry is hiding lintable code`,
    );
  }
});

test('the wrapped fixture carries its in-file prettier-ignore; the weakened one carries none (WR-04)', () => {
  assert.match(
    read('test/fixtures/pass-token-gate-wrapped.mjs'),
    /\/\* prettier-ignore \*\/\nif \(pathname === '\/api\/internal\/reminder-pass'/,
    'the directive sits immediately above the reflowed guard — the multi-line shape is the artifact under test, and a prettier pass would collapse it',
  );
  assert.doesNotMatch(
    read('test/fixtures/pass-token-gate-weakened.mjs'),
    /prettier-ignore/,
    'the weakened fixture carries no prettier-ignore directive — its single-line guard fits printWidth 160 by shape, and claiming a directive for it would be exactly the WR-04 falsehood',
  );
});

test("the comment's three fixture claims are each executed by this suite (WR-03/WR-04)", () => {
  const src = read('eslint.config.js');
  const arrayOpener = src.indexOf('export default [');
  assert.ok(arrayOpener !== -1, 'eslint.config.js still default-exports the flat array the pin reads structurally');
  const open = src.indexOf('/*', arrayOpener);
  const close = src.indexOf('*/', open);
  assert.ok(open !== -1 && close !== -1, 'the first config object still opens with a leading block comment — the human contract this suite mirrors');
  const comment = src.slice(open, close + 2).replace(/\s+/g, ' ');
  const SENTENCES = [
    'test/fixtures/pass-token-gate-wrapped.mjs keeps its multi-line guard through an in-file prettier-ignore directive',
    'test/fixtures/pass-token-gate-weakened.mjs carries no in-file prettier-ignore, because its single-line guard already fits printWidth 160',
    'the fixture exemption and its three claims (membership, unparseability, per-file prettier status) are executed by test/eslint-config.test.mjs',
    'both fixtures carry a return outside any function, so neither can be parsed as a module',
  ];
  for (const s of SENTENCES) {
    assert.ok(
      comment.includes(s),
      `the rationale comment sentence is pinned: "${s}" — the comment cannot drift from what is true without a red pin (T-176-02)`,
    );
  }
  assert.doesNotMatch(
    comment,
    /prettier never formats/,
    'the removed WR-04 falsehood (prettier never formatting a fixture by directive) stays out of the exemption comment',
  );
  for (const rel of FIXTURES) {
    assert.ok(comment.includes(rel), `the comment names ${rel} — the fixture claims are about named files, not a vague glob`);
  }
  assert.ok(
    comment.includes('test/eslint-config.test.mjs'),
    'the comment names its enforcing pin suite — the pointer stays scoped to the three fixture claims',
  );
});
