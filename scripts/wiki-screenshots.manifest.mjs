/* Wiki screenshot manifest (136-02, D-06).
 *
 * PURE DATA — this module has zero imports and zero side effects on purpose:
 * `npm test` imports it (test/wiki-screenshots.test.mjs, and later the phase
 * gate) and must never pull Playwright or a browser into the unit-test path
 * (D-08). Anything executable belongs in scripts/wiki-screenshots.mjs.
 *
 * Entry contract:
 *   lang    capture language key (D-07). Every entry this phase is 'en'.
 *   slug    wiki page slug AND asset basename, kebab-case (D-16). The PNG is
 *           docs/wiki/assets/<slug>.png, served flat by /wiki/assets/*.
 *   route   app route with the literal {slug} placeholder for the workspace
 *           slug. It is substituted at run time from GET /api/auth/me — never
 *           hardcoded — and project routes use the project KEY (WEB), never
 *           the id (p1).
 *   steps   declarative UI steps, in order: { click, waitFor? } or
 *           { fill, value, waitFor? }. No code, no callbacks; the orchestrator
 *           owns every Playwright call.
 *   waitFor selector proving the screen is settled before measuring.
 *   targets ordered { selector, n, label } entries. `n` is the badge drawn in
 *           the PNG and must match the legend number in the corpus (D-05).
 */

export const VIEWPORT = Object.freeze({ width: 1440, height: 900, deviceScaleFactor: 2 });

export const SHOTS = Object.freeze([
  Object.freeze({
    lang: 'en',
    slug: 'projects-and-views',
    route: '/w/{slug}/project/WEB',
    steps: Object.freeze([]),
    waitFor: '[data-tab="board"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-tab="board"]', n: 1, label: 'View tabs' }),
      Object.freeze({ selector: '[data-a="editProject"]', n: 2, label: 'Project settings' }),
      Object.freeze({ selector: '.kcard', n: 3, label: 'A task card — drag it between columns' }),
    ]),
  }),
]);
