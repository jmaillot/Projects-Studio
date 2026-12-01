/* Wiki screenshot manifest (136-02, D-06).
 *
 * PURE DATA — this module has zero imports and zero side effects on purpose:
 * `npm test` loads it (test/wiki-screenshots.test.mjs, and later the phase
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
 *
 * Every selector below was read from the app source (136-RESEARCH §Selector
 * citations). This codebase emits data-a / data-in / data-r / data-sec /
 * data-tab / data-v / data-k / data-id and element ids — never a test-id
 * attribute. Correct a drifted selector HERE, never in the corpus or the
 * script, and record the change in the 136-06 review record.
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
  Object.freeze({
    lang: 'en',
    slug: 'tasks',
    route: '/w/{slug}/task/WEB-103',
    steps: Object.freeze([]),
    waitFor: '.drawer',
    targets: Object.freeze([
      Object.freeze({ selector: '.drawer', n: 1, label: 'The task drawer' }),
      /* Scoped to `.drawer`: the board renders behind the drawer and every
         `.kcard` carries a `[data-a="toggleDone"]` inside `.hacts`, which is
         `display:none` until hover — an unscoped `.first()` matched that
         hidden button and `boundingBox()` returned null (136-04). */
      Object.freeze({ selector: '.drawer [data-a="toggleDone"]', n: 2, label: 'Mark the task complete' }),
      /* The comment box sits ~56 px below the 900 px fold inside the drawer's
         own scroll area, and an off-frame target is a hard failure (136-04).
         The properties grid is what the page's "What a task carries" section
         describes, and it is fully in frame. */
      Object.freeze({ selector: '.drawer .kv', n: 3, label: 'Task properties — status, priority, assignee and dates' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'settings',
    route: '/w/{slug}/settings',
    steps: Object.freeze([]),
    waitFor: '[data-sec="workspace"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="workspace"]', n: 1, label: 'Workspace settings' }),
      Object.freeze({ selector: '[data-sec="appearance"]', n: 2, label: 'Appearance' }),
      Object.freeze({ selector: '[data-sec="language"]', n: 3, label: 'Language' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'search-command-palette',
    route: '/w/{slug}/projects',
    steps: Object.freeze([Object.freeze({ click: '.topsearch', waitFor: '#pal-in' })]),
    waitFor: '#pal-in',
    targets: Object.freeze([
      Object.freeze({ selector: '.palette', n: 1, label: 'The command palette' }),
      Object.freeze({ selector: '#pal-in', n: 2, label: 'Search or type a command' }),
      Object.freeze({ selector: '#pal-list', n: 3, label: 'Results, grouped by type' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'templates',
    route: '/w/{slug}/settings',
    steps: Object.freeze([
      Object.freeze({ click: '[data-sec="templates"]', waitFor: '[data-a="tplNew"]' }),
      Object.freeze({ click: '[data-a="tplNew"]', waitFor: '#tpl-title' }),
      Object.freeze({ fill: '#tpl-title', value: 'Bug report' }),
      Object.freeze({ click: '[data-a="tplSave"]', waitFor: '[data-a="tplEdit"]' }),
    ]),
    waitFor: '[data-a="tplEdit"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="templates"]', n: 1, label: 'Templates section' }),
      Object.freeze({ selector: '[data-a="tplNew"]', n: 2, label: 'New template' }),
      /* The row, not its pencil: the legend's subject is "An existing
         template" and its sentence covers the pencil, the star and the bin,
         so boxing only the pencil left two of the three named affordances
         outside the box (136-06). `:has()` keeps the target pinned to the
         template row — the Templates section also renders an `.srow` for the
         "hide built-in starters" switch, which has no edit button. */
      Object.freeze({ selector: '.srow:has([data-a="tplEdit"])', n: 3, label: 'An existing template' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'members-roles',
    route: '/w/{slug}/members',
    steps: Object.freeze([]),
    waitFor: '.perm-t tbody tr',
    targets: Object.freeze([
      Object.freeze({ selector: '.perm-t tbody tr', n: 1, label: 'A member row — you are marked "(you)"' }),
      Object.freeze({ selector: '[data-a="set"][data-k="membersTab"]', n: 2, label: 'Members, teams and roles tabs' }),
      Object.freeze({ selector: '[data-a="set"][data-k="memRole"]', n: 3, label: 'Filter by role' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'teams',
    route: '/w/{slug}/teams',
    steps: Object.freeze([]),
    waitFor: '[data-r="team"]',
    targets: Object.freeze([
      /* Scoped to `.pcard`: the sidebar renders every team with
         `data-r="team"` too (src/shell/layout.js:146 via sItem), so an
         unscoped selector boxed a nav row at the bottom of the viewport
         instead of the card the legend names (136-04). */
      Object.freeze({ selector: '.pcard[data-r="team"]', n: 1, label: 'A team card' }),
      /* The page header's button, not the sidebar's `+` (same data-a). */
      Object.freeze({ selector: '.page .acts [data-a="newTeam"]', n: 2, label: 'New team' }),
      Object.freeze({ selector: '.pcard[data-r="team"] .foot', n: 3, label: 'Member and project counts' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'notifications-inbox',
    route: '/w/{slug}/notifications',
    steps: Object.freeze([]),
    waitFor: '.nrow',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-a="set"][data-k="notifFilter"]', n: 1, label: 'All and unread filters' }),
      Object.freeze({ selector: '[data-a="markAllRead"]', n: 2, label: 'Mark all as read' }),
      Object.freeze({ selector: '.nrow', n: 3, label: 'A notification row' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-webhooks',
    route: '/w/{slug}/project/WEB',
    steps: Object.freeze([
      Object.freeze({ click: '[data-a="editProject"]', waitFor: '[data-v="webhooks"]' }),
      Object.freeze({ click: '[data-v="webhooks"]', waitFor: '[data-in="whUrl"]' }),
      /* Badge 2 is the endpoint-URL field and its legend says the field holds
         an `https` webhook URL, so the form is filled before the shot: the
         capture of an empty box illustrated nothing (136-06). `IN.whUrl`
         stores the value without re-rendering, so the typed text survives to
         the screenshot. */
      Object.freeze({ fill: '[data-in="whUrl"]', value: 'https://hooks.example.com/projects-studio' }),
    ]),
    waitFor: '[data-in="whUrl"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-v="webhooks"]', n: 1, label: 'Webhooks tab' }),
      Object.freeze({ selector: '[data-in="whUrl"]', n: 2, label: 'The endpoint URL' }),
      Object.freeze({ selector: '[data-a="whSave"]', n: 3, label: 'Save the hook' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-backups-restore',
    route: '/w/{slug}/backup',
    steps: Object.freeze([]),
    waitFor: '[data-a="backupRunNow"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-in="backupScopeKind"]', n: 1, label: 'The backup scope' }),
      Object.freeze({ selector: '[data-a="backupRunNow"]', n: 2, label: 'Run a backup now' }),
      Object.freeze({ selector: '#backupHistorySblock', n: 3, label: 'The run history' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'mcp-connect-agent',
    route: '/w/{slug}/settings',
    steps: Object.freeze([Object.freeze({ click: '[data-sec="apikeys"]', waitFor: '[data-a="apiKeyAskCreate"]' })]),
    waitFor: '[data-a="apiKeyAskCreate"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="apikeys"]', n: 1, label: 'API keys section' }),
      Object.freeze({ selector: '[data-a="apiKeyAskCreate"]', n: 2, label: 'Create a key' }),
      Object.freeze({ selector: '.perm-t tbody tr', n: 3, label: 'An existing key — only its prefix is shown' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-key-custody-totp',
    route: '/w/{slug}/settings',
    steps: Object.freeze([Object.freeze({ click: '[data-sec="tfa"]', waitFor: '[data-a="tfaStart"]' })]),
    waitFor: '[data-a="tfaStart"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="tfa"]', n: 1, label: 'Two-factor section' }),
      Object.freeze({ selector: '[data-a="tfaStart"]', n: 2, label: 'Turn on two-factor' }),
    ]),
  }),
]);
