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
 *   features  optional capability names (e.g. ['s3']) the screen needs on the
 *           server. NEVER an env var and never a secret: the orchestrator maps
 *           a name to its own fixed values and boots a dedicated throwaway
 *           instance for that signature (FEATURE_ENV in wiki-screenshots.mjs).
 *   anonymous  optional; true when the screen only exists signed out. The
 *           capture then runs in a cookie-less context.
 *   targets ordered { selector, n, label } entries. `n` is the badge drawn in
 *           the PNG and must match the legend number in the corpus (D-05).
 *           `label` is the legend item's LEADING PHRASE, verbatim: the
 *           English legend for target n must start with it. That is what
 *           test/wiki-figures.test.mjs enforces, so a swapped legend sentence
 *           fails the suite instead of shipping a picture whose caption
 *           describes a different control (WR-07). Keep it short — the
 *           sentence that follows lives in the corpus.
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
      Object.freeze({ selector: '.kcard', n: 3, label: 'A task card' }),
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
      Object.freeze({ selector: '.drawer [data-a="toggleDone"]', n: 2, label: 'Done' }),
      /* The comment box sits ~56 px below the 900 px fold inside the drawer's
         own scroll area, and an off-frame target is a hard failure (136-04).
         The properties grid is what the page's "What a task carries" section
         describes, and it is fully in frame. */
      Object.freeze({ selector: '.drawer .kv', n: 3, label: 'Task properties' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'settings',
    route: '/w/{slug}/settings',
    steps: Object.freeze([]),
    waitFor: '[data-sec="workspace"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="workspace"]', n: 1, label: 'Workspace' }),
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
      Object.freeze({ selector: '.palette', n: 1, label: 'The palette' }),
      Object.freeze({ selector: '#pal-in', n: 2, label: 'The query box' }),
      Object.freeze({ selector: '#pal-list', n: 3, label: 'The results' }),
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
      Object.freeze({ selector: '[data-sec="templates"]', n: 1, label: 'Templates' }),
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
      Object.freeze({ selector: '.perm-t tbody tr', n: 1, label: 'A member row' }),
      Object.freeze({ selector: '[data-a="set"][data-k="membersTab"]', n: 2, label: 'Tabs' }),
      Object.freeze({ selector: '[data-a="set"][data-k="memRole"]', n: 3, label: 'The role filter' }),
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
      Object.freeze({ selector: '.pcard[data-r="team"] .foot', n: 3, label: 'Counts' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'notifications-inbox',
    route: '/w/{slug}/notifications',
    steps: Object.freeze([]),
    waitFor: '.nrow',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-a="set"][data-k="notifFilter"]', n: 1, label: 'The filter' }),
      Object.freeze({ selector: '[data-a="markAllRead"]', n: 2, label: 'Mark all as read' }),
      Object.freeze({ selector: '.nrow', n: 3, label: 'A notification' }),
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
      Object.freeze({ selector: '[data-v="webhooks"]', n: 1, label: 'Webhooks' }),
      Object.freeze({ selector: '[data-in="whUrl"]', n: 2, label: 'The endpoint URL' }),
      Object.freeze({ selector: '[data-a="whSave"]', n: 3, label: 'Save' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-backups-restore',
    route: '/w/{slug}/backup',
    steps: Object.freeze([]),
    waitFor: '[data-a="backupRunNow"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-in="backupScopeKind"]', n: 1, label: 'Scope' }),
      Object.freeze({ selector: '[data-a="backupRunNow"]', n: 2, label: 'Run backup' }),
      Object.freeze({ selector: '#backupHistorySblock', n: 3, label: 'History' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'mcp-connect-agent',
    route: '/w/{slug}/settings',
    steps: Object.freeze([Object.freeze({ click: '[data-sec="apikeys"]', waitFor: '[data-a="apiKeyAskCreate"]' })]),
    waitFor: '[data-a="apiKeyAskCreate"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="apikeys"]', n: 1, label: 'API keys' }),
      Object.freeze({ selector: '[data-a="apiKeyAskCreate"]', n: 2, label: 'New API key' }),
      Object.freeze({ selector: '.perm-t tbody tr', n: 3, label: 'An existing key' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-key-custody-totp',
    route: '/w/{slug}/settings',
    steps: Object.freeze([Object.freeze({ click: '[data-sec="tfa"]', waitFor: '[data-a="tfaStart"]' })]),
    waitFor: '[data-a="tfaStart"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="tfa"]', n: 1, label: 'Two-step sign-in' }),
      Object.freeze({ selector: '[data-a="tfaStart"]', n: 2, label: 'Add a second step' }),
    ]),
  }),
  /* ---- Round 2 (2026-12-02): the pages the read-through left unillustrated.
     `features` is a capability name, never an env var — the values live in
     scripts/wiki-screenshots.mjs (FEATURE_ENV) and each signature boots its
     own throwaway instance, so a default screen is never photographed on a
     maximally-configured server. ---- */
  Object.freeze({
    lang: 'en',
    slug: 'workspace-navigation',
    route: '/w/{slug}/home',
    steps: Object.freeze([]),
    /* Deliberately NOT the whole `.side-scroll` column: its box ends at the
       viewport edge, and overlayShapes refuses a target that is not strictly
       inside the frame. Small, unambiguous boxes only. */
    waitFor: '.side-top',
    targets: Object.freeze([
      Object.freeze({ selector: '.side-top', n: 1, label: 'The workspace switcher' }),
      Object.freeze({ selector: '.sgroup', n: 2, label: 'A sidebar group' }),
      Object.freeze({ selector: '.topsearch', n: 3, label: 'Search' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'keyboard-shortcuts',
    route: '/w/{slug}/settings',
    steps: Object.freeze([Object.freeze({ click: '[data-sec="shortcuts"]', waitFor: '.sblock kbd' })]),
    waitFor: '.sblock kbd',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="shortcuts"]', n: 1, label: 'Keyboard shortcuts' }),
      Object.freeze({ selector: '.sblock h2', n: 2, label: 'A shortcut group' }),
      /* The row, not a single `<kbd>`: the first keycap of a two-key chord is
         "MOD" and boxing it alone leaves the "K" it pairs with outside the
         frame, so the picture showed half a shortcut. Row 5 of the General
         group is "Toggle dark mode" — a three-key chord, and far enough down
         the list that badge 3 does not sit on badge 2. */
      Object.freeze({ selector: '.sblock .srow:nth-of-type(5)', n: 3, label: 'A shortcut row' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'favorites-my-tasks',
    route: '/w/{slug}/mytasks',
    steps: Object.freeze([]),
    waitFor: '.tlist .trow',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-a="set"][data-k="myView"]', n: 1, label: 'List or calendar' }),
      Object.freeze({ selector: '.grp', n: 2, label: 'A task group' }),
      Object.freeze({ selector: '.tlist .trow', n: 3, label: 'A task' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-first-run-accounts',
    route: '/w/{slug}/members',
    steps: Object.freeze([Object.freeze({ click: '[data-a="invite"]', waitFor: '#inv-emails' })]),
    waitFor: '#inv-emails',
    targets: Object.freeze([
      Object.freeze({ selector: '#inv-emails', n: 1, label: 'Email addresses' }),
      Object.freeze({ selector: '#inv-role', n: 2, label: 'The role' }),
      /* The footer's reusable-link button, not the submit: with no SMTP the
         submit reads "Create links" and this is the one control the page's
         "you copy them yourself" sentence is about. */
      Object.freeze({ selector: '[data-a="copyInviteLink"]', n: 3, label: 'Copy invite link' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-backup-destinations',
    route: '/w/{slug}/backup',
    features: Object.freeze(['s3']),
    steps: Object.freeze([Object.freeze({ click: '[data-a="backupTaskNew"]', waitFor: '[data-in="backupTaskS3"]' })]),
    waitFor: '[data-in="backupTaskS3"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-in="backupTaskName"]', n: 1, label: 'The task name' }),
      /* The whole retention row, not one input: the legend's sentence is about
         the four GFS counts together. `[data-in]` is the only attribute here
         that is in the emitted vocabulary, and `:has()` keeps the box on the
         row rather than on the panel. */
      Object.freeze({ selector: '.row:has([data-in="backupTaskRetention"])', n: 2, label: 'Retention' }),
      Object.freeze({ selector: '[data-in="backupTaskS3"]', n: 3, label: 'Upload archives to S3' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-vapid-push',
    route: '/w/{slug}/settings',
    /* No feature gate: the server generates and persists a VAPID keypair on
       the first boot, so push is configured on any writable DATA_DIR. */
    steps: Object.freeze([Object.freeze({ click: '[data-sec="notif-push"]', waitFor: '[data-a="pushEnable"]' })]),
    waitFor: '[data-a="pushEnable"]',
    targets: Object.freeze([
      Object.freeze({ selector: '[data-sec="notif-push"]', n: 1, label: 'Push' }),
      Object.freeze({ selector: '[data-a="pushEnable"]', n: 2, label: 'Enable' }),
      Object.freeze({ selector: '.sblock h2', n: 3, label: 'Your devices' }),
    ]),
  }),
  Object.freeze({
    lang: 'en',
    slug: 'deploy-sso-oidc',
    /* Signed out on purpose: the claim the page makes is about the sign-in
       card. The deep link is rewritten to /login before the first paint, so
       the {slug} route keeps every entry on the same route discipline. */
    route: '/w/{slug}/home',
    anonymous: true,
    features: Object.freeze(['oidc']),
    steps: Object.freeze([]),
    waitFor: '.social',
    targets: Object.freeze([
      Object.freeze({ selector: '.social', n: 1, label: 'Continue with Microsoft' }),
      Object.freeze({ selector: '#login-btn', n: 2, label: 'Sign in' }),
    ]),
  }),
]);
