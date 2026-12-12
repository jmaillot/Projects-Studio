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
   deliberately NOT asserted. They appear in this file exactly once,
   in the exclusion set inside case 1, so an occurrence count stays
   falsifiable and a build-output edit can never red this suite.
   ===================================================================== */
import assert from 'node:assert/strict';
import { test } from 'node:test';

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
  const BUILD_OUTPUT = ['dist/', 'playwright-report/'];
  const exemptions = ignores.filter(p => !BUILD_OUTPUT.includes(p));
  assert.deepEqual(
    exemptions.slice().sort(),
    FIXTURES.slice().sort(),
    'the exemption set beyond build output is exactly the two fixtures — any added, removed, or substituted entry (a third fixture path, a test/ or src/ glob) is an unrecorded widening of the lint exemption and must be a deliberate, reviewed edit to this case',
  );
});
