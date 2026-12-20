# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.1 — Multitenant

**Shipped:** 2026-10-22
**Phases:** 4 | **Plans:** 7 | **Tasks:** 10 | **Commits:** 54 | **Working days:** 2 (2026-10-21 → 2026-10-22)

### What Was Built

- A workspace became a real tenant: a row with a unique slug, its own JSON document, its own
  URL (`/w/:slug`) and a real membership list. An account can belong to several workspaces
  with a different role in each.
- The membership table became the single source of truth for access. Roles, status, removal,
  leave, invites, plan and workspace deletion all go through dedicated endpoints; the browser
  never rewrites the roster into the document.
- Private projects became server-enforced. The document a member receives omits a private
  project and every row that references it, and a redacted write cannot delete or rewrite
  what it cannot see.
- The milestone shipped with a real test suite: 44 `node:test` cases against real
  `server.js` processes and real SQLite databases, a Chromium two-tenant UAT, CI wiring and
  a release (1.1.0, Node 24, Keep a Changelog notes, full upgrade and rollback path).

### What Worked

- **One harness for every suite.** `test/helpers/server.mjs` spawns a real server on an
  ephemeral port with its own `mkdtemp` database. Adding a suite costs a file, not a
  boilerplate block, and no test mocks HTTP or SQLite.
- **A migration test built from the real old schema.** `test/helpers/legacy-fixture.mjs`
  reproduces the exact pre-tenancy database instead of a mock of it, so the migration is
  proven against the shape it actually has to read. It found a real bug: legacy invites were
  never scoped.
- **Verification as a separate mind from execution.** The post-execution code review
  (1 Critical + 9 Warnings + 2 Info) was disposed item by item, and every fix was a separate
  commit. The Critical finding — that a redacted write could delete hidden projects — is the
  reason the privacy suite exists.

### What Was Inefficient

- **The milestone shipped without a verification artifact for three of its four phases.** The
  milestone was run in spec → discuss → plan → execute mode, which produces a SUMMARY but no
  VERIFICATION. The audit had to backfill all three, and phase 4's report went stale within a
  day because the code it covered changed.
- **No test changed a role and then kept editing.** The revision handshake between the phase-1
  concurrency control and the phase-2 document-mutating endpoints was broken for the whole
  milestone: after an owner changed one role, the workspace silently stopped accepting
  writes and the UI still announced the edit. It was found by a milestone audit, not by the
  suite — the one gap in an otherwise strong test story.
- **The browser URL is still write-only.** `go()` never updates the address bar and nothing
  handles `popstate`, so back/forward and reload lose the current page. It was noticed during
  the audit and left for the next milestone.

### Patterns Established

- **A document write is a whole-document write.** The client holds the document and sends it
  whole; the server owns the merge rules. Every server-side edit therefore has to move the
  revision *and* report it, or the next client write is rejected.
- **Server-side redaction, not UI filtering.** A hidden row is absent from the document the
  browser ever sees, and the write path restores it from storage. The browser filter
  (`canSee()`) is a convenience for demo mode, never the boundary.
- **Fixtures through the API, assertions only in the browser.** The e2e helper creates
  accounts, workspaces and projects through the real API; every visibility claim is asserted
  with role/label/text selectors in Chromium.

### Key Lessons

1. **A milestone without a verification artifact per phase will pay for it at close time.**
   The audit is the last chance to catch a phase that only ever produced a SUMMARY.
2. **Test the sequence, not the endpoint.** Every endpoint was correct; the *order* of a role
   change followed by an ordinary edit was broken. A test that changes a role and then saves
   would have caught it in phase 2.
3. **A contract change in one phase breaks the contract of another.** The revision counter
   was phase 1's concurrency control; phase 2 added endpoints that edited the same row.
   Whoever adds a document-mutating endpoint owes the client a revision.
4. **Audit the shipped milestone, not just the plan.** The audit found a blocker that four
   phases of green tests had missed.

### Cost Observations

- Model mix: the milestone was executed with one model; the audit and verification used
  subagents for the independent checks.
- Notable: 54 commits over two working days, but three of the four phases shipped with no
  verification artifact. Speed is not the constraint — the verification step was skipped.

---

## Milestone: v1.2 — Localization

**Shipped:** 2026-10-25
**Phases:** 8 | **Plans:** 50 | **Tasks:** 68 | **Commits:** ~197 | **Working days:** 2 (2026-10-24 → 2026-10-25)

### What Was Built

- The interface stopped lying about languages: a dependency-free `t()` layer over 1 538-key
  JSON catalogues (EN/FR), locale-aware dates, numbers and CLDR plurals, accent-insensitive
  search ("elodie" finds "Élodie"), and every stored-vocabulary display routed through the
  catalogue while documents keep their English wire values.
- The locale became a per-user preference (new column + lossless migration) with an honest
  selector — the language switches without a reload and no English flash survives.
- The whole journey is browser-proven in both locales: the 8 previously untested flows now
  have Chromium coverage, plus a 21-route French sweep and a demo-mode spec against the built
  artifact with the API dead.
- The guarantee is enforced: `scripts/i18n-scan.mjs` fails the build on any new uncatalogued
  literal, the French catalogue ships as its own chunk (an English build carries none of its
  bytes), and a `docker-build` CI job proves the shipped image speaks French.
- Files became real: raw-body streaming uploads under `DATA_DIR/files/` with a size cap and a
  stable 413 code, byte-only `/w/:slug/file/:id` serving with ranges and a fixed
  inline/attachment mime policy, PDF/image previews in a wide modal, and anonymous file
  navigations landing on a path-preserving login redirect.

### What Worked

- **Contract-first i18n.** The catalogue contract (escaping, key shapes, placeholder parity,
  CLDR plurals) was pinned by tests *before* a single string moved, so 3 000+ extraction
  edits across 50 plans never had to argue about shape — and the per-change ledger test
  (1 532 → 1 538) made catalogue growth deliberate.
- **Behaviour-preserving waves with byte-identical acceptance.** English extraction was
  structured so every wave proved its output byte-identical to the original, which is why a
  ~600-edit refactor produced no visual regressions to chase.
- **The scanner as a build gate from day one.** Because `i18n-scan` gated every prebuild, the
  four raw-English splice sites the milestone deferred were found immediately at close and
  closed in one commit (2a75275) — the gate made the debt visible and bounded.
- **Re-verification with fresh evidence.** When the close-out commits staled all 8 covered
  digests, re-dispatching the verifier per phase regenerated every report against the current
  tree — and surfaced two real findings (CR-01, the probe-race test-isolation defect) in the
  process. The digests that could be repaired were repaired with the official
  `verification.fingerprint` CLI verb; the ones over genuinely drifted files were re-earned.

### What Was Inefficient

- **Digest staleness whack-a-mole at close time.** Post-phase close-out commits (lint, i18n
  splice fixes, prettier) staled every covered digest, forcing a full re-verification round
  during the milestone close. Two of those rounds happened only because verifier sessions
  hand-rolled `covered_digest` instead of copying the CLI verb's output — one even invented a
  `v3:` version the parser refuses. Next milestone: the digest line is copy-paste, not
  computation.
- **A test-isolation defect cost three sessions time.** `test/i18n-scan.test.mjs:353` mutates
  the real `src/views/table.js` in place with no lock; two concurrent `npm test` runs
  double-appended the probe and crashed unrelated suites. Only one verifier may run at a time
  until that test writes to a temp copy (backlog candidate).
- **The auth zone was stubbed deeper than the milestone could see.** UAT outside phase 12's
  perimeter found "disconnect other sessions" inert, password change not actually taking
  effect, and a fake 2FA QR code. Honest carry-over: backlog phases 999.1–999.3, one
  investigation phase for the whole zone.

### Advice for the Next Milestone

1. Never hand-write `covered_digest` — run `gsd_run query verification.fingerprint` and copy
   the output. A wrong digest reads as drift and costs a full verifier round.
2. Do not run two `npm test` suites concurrently against this repo until the probe test is
   de-raced; verify phases serially.
3. The auth zone (sessions, password change, 2FA) smells stubbed end-to-end — make it the
   first candidate when scoping v1.3.

---

## Milestone: v1.3 — Auth Hardening

**Shipped:** 2026-10-28
**Phases:** 6 | **Plans:** 19 (+2 gap closures) | **Tasks:** 29

### What Was Built
- Canonical decisions doc (13-DECISIONS.md, D-01…D-17) pinning every auth contract before any build work
- Real session ground truth: additive migration (sessions columns, login_challenges, dormant two_fa_* columns), doc-field strip, three /api/auth/sessions endpoints, sessions tab rewire
- Central mid-session 401 intercept routing every revocation through one honest signOutRevoked teardown
- Password change end-to-end: verify-inside-transaction, atomic rehash + revoke-others, honest copy with a substring-level honesty regression guard
- TOTP core: fixture-verified totp.js (replay guard, ±1 window), vendored QR encoder, verify-before-enable, hashed burn-once recovery codes
- Login second factor: pending2fa + projects_tfa_challenge cookie, structurally anonymous until verified; dual-shape client '2fa' card
- Closing proof: login_challenges schema parity, doc auth-key walk, Chromium e2e EN+FR, real-device UAT 3/3, 526/526 green gate

### What Worked
- Investigation-first phase (13) paid off: every later phase cites D-01…D-17 instead of re-litigating; zero mid-build design surprises on the auth surface.
- One revocation primitive reused three times (SESS-02, PASS-02, teardown) — built once in 14-03/14-05, consumed verbatim.
- The central 401 intercept (gap-closure plan 14-05) replaced per-site branches — one honest teardown, latch + re-arm, and no stacked toasts downstream.

### What Was Inefficient
- Verification digests staled again: phases 14–17 touched shared files (server.js, api.js) after their verifiers ran; the close accepted overrides rather than re-running execute-phase ×4.
- SUMMARY frontmatter skipped requirements-completed for 14–17 — evidence had to be pulled from VERIFICATION tables during the milestone audit.
- validate-phase never ran during execution: all 6 VALIDATION.md files stayed draft through ship.

### Patterns Established
- Gap-closure plans (13-02, 14-05) as a first-class wave rather than reopen-and-pray.
- Honest-copy rule enforced by regression tests (password-copy-honesty.test.mjs), not review.
- Vendored third-party source (qrcode-generator) with upstream license header, excluded from i18n scan.

### Key Lessons
1. Pin shared-file contracts before parallel phases: when every phase edits server.js, digest staleness at close is structural — either re-verify the last phase only and audit the final tree, or serialize the verifier.
2. A single server-side invariant (pending sign-in is anonymous) is best proven structurally (cookie never read by currentUser) rather than by endpoint-by-endpoint tests.

### Cost Observations
- 2 days elapsed (2026-10-26 → 2026-10-28), 21 plans; longest: 17-01 (115 min), 16-02/03 (~45–50 min each).
- Notable: Phase 18 closing gate (9/9) plus the integration check made stale 14–17 digests cheap to accept.

---

## Milestone: v1.5 — Reliability & Rotation

**Shipped:** 2026-11-01
**Phases:** 5 | **Plans:** 17

### What Was Built
- Email deep links: `APP_URL + /w/:slug/task/:key` lands on the task drawer (logged-out carry via `?next=`), team deep links, per-view URL mirror with popstate, creator auto-watching, authority-row email bylines
- Operator audit trail + workspace-admin revocation tier: same-transaction append-only audit rows, tier-scoped keyset read endpoint, owner Settings trail
- Keyring & version-aware envelopes: generic `/^v\d+:/` boot filter, frozen `v2:<key-id>:<iv>:<tag>:<ct>` format, two-key keyring, fail-closed decrypt dispatch
- Re-wrap MASTER_KEY rotation: one reboot converges all old envelopes, no 2FA re-enrollment; DEPLOY.md §14 custody runbook pinned by parity tests
- Due-date reminder scheduler: clock-injectable `runReminderPass()`, transactional exactly-once dedup in `reminders_sent`, boot catch-up, three notifPrefs toggles, inbox chips EN+FR

### What Worked
- The research-derived build order (deep links → audit → keyring filter → rotation → scheduler last) meant each phase consumed finished prerequisites — zero cross-phase rework.
- Decision docs (D-K1…D-K13) frozen at plan time with user checkpoints (envelope format) avoided any mid-build format churn.
- Clock injection via a test-only internal route made the scheduler testable without waiting on real time; 13 new scheduler tests landed in the core plan.

### What Was Inefficient
- Verification digests staled for phases 23–26 yet again (shared server.js) — the close accepted overrides with final-tree evidence, per the v1.3 lesson. The lesson is now confirmed structural: stop re-litigating, verify the last phase + audit the final tree.
- VALIDATION.md files stayed draft for phases 23, 24, 26, 27 (Nyquist partial-coverage) — validate-phase still never ran during execution.
- Two debug sessions were left in `unknown` state (admin-revoke-only-own-session, login-broken-after-rotation) and had to be acknowledged blind at close.

### Patterns Established
- Version-tagged envelope format (`v<n>:…`) as the general shape for secret-at-rest evolution.
- Env-only key-custody operations (never argv), pinned by doc-parsing parity tests against DEPLOY.md.
- `reminders_sent`-style transactional dedup tables as the exactly-once pattern for background sends.

### Key Lessons
1. The zero-dependency ground rule is still cheap to honor: an in-process interval + boot catch-up covered scheduling, dedup tables covered restart safety.
2. The `?next=` path-only carry validator from v1.1 (four-clause) was reusable verbatim for task deep links — investing in one pinned redirect guard keeps paying off.

### Cost Observations
- 2 days elapsed in the phase range (2026-10-30 → 2026-11-01), 17 plans; longest: 25-02 (~75 min), 23-06 (~50 min).
- Notable: full suite grew 526 → 649 across the milestone with zero new runtime dependencies.

---

## Milestone: v1.7 — Team Visibility & Hardening

**Shipped:** 2026-11-04
**Phases:** 4 | **Plans:** 12

### What Was Built
- Team-derived project visibility: `project.teams ∩ member.teams ≠ ∅` rides the single `hiddenFor()` funnel through one shared `memberCanReadProject` helper, adopted by the reminder pass and email mirror — D-03 grant inversion and byte-identical 404s survive (VIS-01..03)
- Membership-surface hardening: sameOrigin first on invite-accept, shared `firstForwardedValue()`, silent `{name,email,password}` whitelist with spoof pins, fail-closed `firstWorkspace()` twins, link-only admin invites extinct (HARD-01..05)
- Per-user notification preferences as real SQLite rows: single accessor, 17-key whitelist GET/PUT, dual strip + boot sweep, guarded one-time backfill in a pre-backup-transaction (SETTINGS-01..03)
- Recent-search redaction rebuilt on a tokenized NFC+lowercase matcher replacing substring `includes` (SEARCH-01)
- Honest delTeam undo: awaited `pushNow()` with shared mutex + 5s deadline, fail-closed `!pushed.ok` gate, union replay of purged memberships (UNDO-01/02); `MASTER_KEY_PREVIOUS` forwarded in compose (DEPLOY-01)

### What Worked
- The v1.3/v1.5 lesson finally paid: the close re-ran the verifier on all four phases (parallel subagents) and realigned digests mechanically instead of debating overrides — the refresh was honest (each verdict re-checked must-haves against current code) and fast.
- Reusing proven recipes beat inventing: the notif-prefs migration cloned the `migrateTeamMembership` recipe; the undo path reused the D-68 challenge/step-up discipline. Zero migration surprises.
- Code-review fixes (WR-01..03 on phase 35) landed as small single-purpose commits, which made the post-fix re-verification a 10-minute check instead of an audit.

### What Was Inefficient
- The covered_digest mechanics bit again: a verifier-computed digest over a file list can disagree with a locally recomputed one (source-only vs full-list), and `verification status` gives no diff detail — 5 tool round-trips per phase to realign. The digest workflow needs a single canonical command.
- The milestone audit was run mid-milestone (status `in_progress`) and archived as-is; a final-tree audit would have been cleaner, though every fact it needed was already covered by per-phase verifications.

### Patterns Established
- "One helper, one funnel": send-time and read-time visibility surfaces must consume the same predicate (`memberCanReadProject`/`hiddenFor`) — never a second pipeline.
- Bounded wait loops around shared mutexes (`pushNow()` 5s deadline returning `{ok:false,status:0}`) as the standard for client-initiated pushes with fail-closed gates.
- Per-user prefs as rows keyed (workspace_id, user_id) with a single accessor — doc fields are never the store for per-user state.

### Key Lessons
1. The v1.3 lesson inverted: with disciplined single-purpose fixes and parallel verifier subagents, digest refresh at close is now cheap — but only because fixes never strayed outside covered files.
2. Recipe cloning (Team membership migration → notif-prefs migration) is the project's most reliable quality lever; new mechanisms should always ask "what shipped recipe is closest?"

### Cost Observations
- 2 days elapsed (2026-11-02 → 2026-11-04), 116 commits, 96 files, +11 390/−162.
- Notable: full suite grew 803 → 896 across the milestone; zero new runtime dependencies throughout.

---

## Milestone: v1.8 — Notification Sanity

**Shipped:** 2026-11-05
**Phases:** 4 | **Plans:** 12

### What Was Built
- Server notification i18n: locale-parameterized `tFor()` over the shared EN/FR catalogue, per-recipient `u.locale` on the authority query, fully rendered `buildNotifMessage` frame, keyed reminder rows (`key` + send-time `vars`) localized per viewer in the inbox — with the build gate extended to the server `notif.*` namespace and EN⇄FR parity (I18N-01..04)
- Reminder cadence rework: at most two due-date notifications per task ("due today" morning-of + "past due" the next morning), `day_before` removed deploy-safely (orphaned dedup rows inert, no migration), `push_due` pref retired end-to-end with PUT → 400 (REM-01..04)
- Opt-in daily digest: localized 09:00 workspace-local email listing due-today + overdue tasks, exactly-once via a disjoint claim ledger, recipient-scoped task filter closing the CR-01 confidentiality leak (proven red-before/green-after), type-scoped suppression of reminder emails only (DIGEST-01..03)
- Full notification audit doc (`docs/notification-audit.md`, 25 cited rows, RFC 8058 decision with the DKIM one-click split) shipping doc-only under the D-05 owner gate — every trim recommendation `proposed` (AUDIT-01/02)

### What Worked
- The research-derived build order held: i18n as leaf infrastructure first meant the cadence and digest phases never touched a rendering path twice — zero cross-phase rework for the third milestone running.
- Red-before/green-after discipline caught a real confidentiality leak (WR-01 multi-member digest pin failed at the base commit before the CR-01 gate landed), the strongest possible evidence shape for a security-adjacent fix.
- The doc-only phase worked exactly as designed: the audit shipped with zero behavior change, the D-05 gate kept all 25 rows `proposed`, and the epigraph turned inevitable line-number drift into a designed code-drift signal instead of a defect.

### What Was Inefficient
- The v1.7 lesson regressed on one axis: an out-of-phase commit (Kanzo #9 LOG_LEVEL, `7a7a423`) landed mid-milestone, staling the 36–38 verification digests AND introducing a `logLine`→`logInfo` recursion that took 441 test failures to red territory before being fixed. Out-of-phase work should either re-run the affected verifiers immediately or wait for a milestone boundary.
- The Phase 37 UAT checkpoint (digest subject workspace/project naming) was deferred to a backlog phase (999.1) mid-close again — small, but it is now the second milestone carrying a deferred UAT follow-up across a close.
- Nyquist VALIDATION.md files were seeded as `draft` for 3 of 4 phases and never reconciled — the standing gap noted in v1.5 persists.

### Patterns Established
- "One catalogue, two renderers": emails (`buildNotifMessage`, `buildDigestMessage`) and inbox rows must resolve through the same `tFor` + locale JSON the client ships — a forked server catalogue is a build-gate failure, not a style choice.
- Disjoint claim-key namespaces in a shared ledger (`ws:task:member:offset:due` vs `ws:user:digest:date`) as the standard for exactly-once scheduling that must not double-send or suppress each other.
- Suppression gates are type-scoped and email-only: a digest suppresses `email_reminder` fan-out AFTER the row claim commits, so inbox/push state is never lost to an email preference.
- Owner-gated docs: behavior-changing recommendations ship as documentation with an explicit validation-status column (`proposed`/`validated`/`rejected`) — no code moves against an unruled row.

### Key Lessons
1. Out-of-phase work is the residual verification risk: shared-file drift from a same-day side commit cost a 441-failure regression and three stale digests. Land out-of-phase changes at milestone boundaries or re-verify immediately.
2. The digest fingerprint lesson from v1.7 holds, with a caveat: parallel verifier re-runs remain cheap, but they only help when the drift is intra-milestone. External drift (side commits) needs the same immediate response.

### Cost Observations
- 2 days elapsed (2026-11-04 → 2026-11-05), 147 commits, 106 files, +11 768/−951.
- Notable: full suite grew 896 → 943 across the milestone; zero new runtime dependencies throughout.

---

## Milestone: v1.10 — Extensions & Adapters

**Shipped:** 2026-11-07
**Phases:** 4 (45-48) | **Plans:** 9 + 2 branch deliveries

### What Was Built
- Database adapter (DBA-01..04): async `db-adapter.mjs` facade, `DB_URL` selects `pg` (first runtime dependency, D-12 amended), SQLite byte-identical default, pg schema/migrations/seed, one-shot copy script, `POSTGRES_TEST_URL` matrix (7 tests, exposed and closed 3 real pg-only bugs)
- MCP server (MCP-01..04): 35-tool authenticated workspace-scoped surface at `/mcp`, hand-rolled JSON-RPC 2.0, personal `psk_live_` API keys, permission-funnel parity with UI/API, `MCP.md` + `DEPLOY.md` §15 (branch feat/mcp, e541e45)
- Real browser push & toasts (PUSH-01..03): minimal service worker + per-user/workspace seen-set, exactly-one feedback per gated event, derived blocked-permission UX, zero deps (Phase 48)
- Two-letter G shortcuts in the command palette (FIX-01): shared `gPending` GO_MAP, query-typing guard, initials-across-words filter behaviorally pinned (branch fix/commands, 62b1826)

### What Worked
- The POSTGRES_TEST_URL matrix caught three genuine pg-only defects (two SQL rewrites + int8 typing) that the SQLite suite could never see — opt-in matrix tests are how a dual-backend promise stays honest.
- Branch-delivered phases were reconciled at close with retrospective SUMMARY + fresh verifier runs (2/2, 4/4) instead of being waved through — the audit passed because the evidence was rebuilt, not assumed.
- The 45-05 flake deferred item was resolved by running the full suite firsthand at close (1133 tests, 0 fail) before acknowledging it — one verification killed the ambiguity.

### What Was Inefficient
- Phases 46/47 landed without the standard artifact chain (no plans, no SUMMARY, no verification at merge time), so the close backfilled everything: two SUMMARYs, two verifier runs, one inline gap fix (missing palette regression tests + a wrong 31/31 evidence figure). Branch delivery skips the discipline that makes closes cheap.
- Verification digests staled repeatedly during the close itself (covered-file edits after verification); recomputing covered_digest via `verification.fingerprint` is the correct tool, but it cost several cycles to learn that the list must match covered_files exactly.

### Patterns Established
- Dual-backend discipline: dialect branches owned by the adapter, `sqliteOnly` gating for SQLite-specific ops, fail-closed pg boot that never leaks the DSN.
- MCP permission parity: every tool call resolves through the same membership funnel as UI/API — an external surface is never a second permission system.
- `psk_live_` personal API keys with hash-only storage, revocation and expiry as the credential shape for machine access.

### Key Lessons
1. If work is delivered on a branch, land its planning artifacts with it — the close-time backfill cost more than writing the SUMMARY at merge time.
2. A matrix test suite gated on an env var (all-skip when unset) is the cheapest way to keep a second backend provably working without burdening every developer.
3. Evidence figures in traceability bullets must be measured, not remembered — the "31/31" claim was wrong in two documents before the verifier checked.

### Cost Observations
- 1 day (2026-11-07), ~160 commits in range, 174 files, +13 898/−1 082.
- Notable: suite grew 1042 → 1133; first runtime dependency (`pg`) added under the amended D-12.

---

## Milestone: v2.0 — Project-level Permissions & Invitations

**Shipped:** 2026-11-09
**Phases:** 4 | **Plans:** 17

### What Was Built

- Visibility collapsed to boolean-private ∨ access list through one live funnel
  (`memberCanReadProject`) mirrored across server, reminder/email fanout and MCP.
- Strict invite hierarchy (owner-only owner grants), post-invite editability, one guest
  concept (viewer + exactly one project), per-project members-may-invite-guests toggle.
- Live team→project links (D-50-5): joining/leaving a linked team grants/revokes access on
  the very next request — replacing Phase 49's materialization sweep mid-milestone.
- Settings > Permissions page removed end-to-end; permCreate became a real server-enforced
  setting with a keyed refusal; lead-on-create; honest not-found epoch.
- Admin transparency view of any member's exact access with reason labels (Phase 52).

### What Worked

- The mid-milestone design pivot (snapshot → live team links) was cheap because the funnel
  was already single-entry: deleting the sweep was safer than keeping both models.
- The dead-key i18n detector (Phase 51) turned the standing EN+FR invariant into a build
  gate that self-cleaned 17 orphaned keys.
- Hand-derived visibility oracle fixture (13 cells) kept parity claims testable, not asserted.

### What Was Inefficient

- Shared-file digest churn again: closing the milestone left 3 of 4 phase digests stale
  (server.js edits in later phases); close proceeded as override_closeout backed by the
  milestone audit re-running the full suite + 6/6 E2E flows at HEAD.
- UI review findings arrived after UAT, requiring a second fix round on Phase 52.

### Patterns Established

- Keyed refusals riding a 200 (e.g. `projectCreateForbidden`) with localized toast +
  optimistic revert — the client-never-lies error shape for preference-gated actions.
- `data-in` binding + `IN.*` handler as the required pattern for modal inputs that must
  survive a full re-render.

### Key Lessons

- Verify-then-edit ordering matters less than auditing the final tree: the audit's
  fresh full-suite + integration pass is what actually carried the close.
- Design pivots are safe when the access decision has exactly one doorway.

## Milestone: v2.2 — Notifications, Search & Delivery

**Shipped:** 2026-11-14
**Phases:** 6 | **Plans:** 19

### What Was Built

- Delivery infrastructure (56): e2e dist staleness guard (content-hash manifest, fail-closed), Vite code-splitting under the D-02 500 kB gate (entry 606 kB → 498 kB), i18n-ready locale registry.
- Views/columns/General-Access (57): saved views in a server `saved_views` table, column toggles, `prefs.defaultPrivate`, access granularity beyond private/public.
- Full-text search (58): FTS5 + pg dialect-complete index (byte-identical parity suite), membership-gated `/search` route, Ctrl-K hybrid palette merge, /search page.
- Browser push (59): `push_subscriptions` SQLite+pg, /data VAPID custody, `sendPushFor()` mirroring the email gate order, service-worker deep links, owner UAT 6/6 on production.
- Admin dashboard & self-view (60): power-admin four-panel aggregate, byte-level-redacted member self-view.
- Notification trim (61): audit v2 with D-04/D-05/D-06 rulings, dead prefs keys removed, inbox burst coalescing (render-only), UAT 7/7 with live browse-MCP evidence.

### What Worked

- Live UAT via browse MCP: server-truth checks through the authenticated page (`/api/workspaces/prod` notif diff) turned a false "major issue" (test 3) into a 5-minute diagnosis — the pre-existing `notifyMembers` dedupe was starving mono-author bursts, not a Phase 61 regression.
- Research-derived phase ordering (56 first: dist guard + split build under every later phase's e2e) held with zero rework.
- Standing gates (chunk 500 kB, i18n scan, lint) kept every phase honest; the 56-02 e2e baseline comparison pattern ("same 9 specs fail at baseline and HEAD") resolved a potential false regression instantly.

### What Was Inefficient

- Digest staleness again: init.manager reported phases 56-60 `open/stale` at close while STATE.md said 6/6 Complete — the close ran as override_closeout (same lesson as v1.3/v2.0; shared-file churn is structural).
- The Phase 58 UAT cmd-mode gap was diagnosed (debug session) but only fixed in 58-04; the session file stayed `diagnosed` for a day and had to be closed at milestone time.
- The 2 pre-existing lint errors from Phase 60 sat through Phase 61 and were only fixed at close (`0ca7ff1`).

### Patterns Established

- Notif rows are diff-by-id on the server: refreshing a row in place never re-fires e-mail/push — the safe shape for future notification changes (post-61 owner ruling).
- Inbox coalescing is render-only (`groupBursts` transform at render time), so all read-state mutations keep operating on individual rows.
- Postgres feature parity proven by a byte-for-byte behavior suite ("elodie" finds "Élodie" on both backends) before the feature ships.

### Key Lessons

1. UAT failures are diagnostic gold when you can diff server truth against the UI live — instrument the authenticated session first.
2. Owner rulings mid-execution (D-05) unblocked Phase 61 same-day; ask early, record in the audit doc, mirror in STATE.md.
3. Closeout bookkeeping (STATE.md phase table freshness) is the recurring milestone tax — keep the table updated per phase, not at close.

### Cost Observations

- Model mix: not tracked this milestone.
- Sessions: ~8 substantive sessions over 3 days (2026-11-12 → 11-14).
- Notable: 1524-test suite stayed green through all 6 phases; only post-close additions were the notifyMembers refresh fix + lint cleanup.

## Milestone: v2.4 — Automation & Productivity

**Shipped:** 2026-11-16
**Phases:** 4 | **Plans:** 17

### What Was Built

- Subtask tree (65): multi-level `{id, parentId, position}` trees; cycle/depth rejected at the mergeClientDoc funnel; completion cascade + leaf-only rollups; tree survives views, FTS, exports, MCP writeDoc.
- Templates (66): workspace-wide task/project templates with `dueOffsetDays`, pure `instantiateTemplate` builder on the normal doc-PUT, lazy-chunk picker/editor UI.
- Webhooks (67): 8-event vocabulary, claim-once delivery, SSRF-guarded HMAC-signed pinned fetch, 5-strike Retry-After retry, Teams adaptive/messagecard/raw-json under 28 KB, AAD mentions from `users.oid`.
- Backlog polish (68): mobile hidden[] card fields (cols popover ≤900px), email claim-then-deliver on the webhook machinery, WR-01 CSS scoping, 64-VALIDATION reconciliation.

### What Worked

- Parallel verifier subagents at close re-verified phases 66–68 fresh against the 54827ed audit-fix commit (3 stale digests → all passed, no override needed): the v1.7 recipe held.
- Milestone audit BEFORE close (12/12 requirements, 5/5 seams, 4/4 flows) surfaced CR-01/WR-01/WR-05 while they were still cheap to fix.
- Lazy-chunk discipline absorbed three new UI surfaces (templates, webhooks settings) without breaching the 500 kB entry gate.

### What Was Inefficient

- Digest fingerprinting is still tool-clunky: subagents hand-wrote `v4:` digests (unknown version → fail-closed `stale`/`missing`); close had to recompute via `verification.fingerprint` and patch the stored digests to `v2:`.
- A resolved-in-66-03 deferred item (chunk gate) lingered as an open audit item until close.
- Post-verification commit 54827ed staled 3 of 4 phase verifications — final fixes should land before per-phase verification, or verification should run last.

### Patterns Established

- Claim-then-deliver is the house pattern for async outbound (webhooks and now email share one backoff/dead/purge shape).
- Server-side funnel diffing (`diffWebhookEvents(storedDoc, next)`) is the single emission point for event vocabularies.
- Lazy prewarm registries (`S.ui.*Mod`) are the standard way to add heavy UI without entry-gate cost.

### Key Lessons

1. Re-verify with fresh subagents at close instead of overriding: it turned a would-be `override_closeout` into `verified_closeout` in one round.
2. Never hand-write a `covered_digest` — recompute it with `verification.fingerprint <phaseDir> <files...>` and store the CLI's exact `v2:` output.
3. Run the milestone audit early enough that its tech-debt fixes precede final verification.

### Cost Observations

- Model mix: not tracked this milestone.
- Sessions: ~10 substantive sessions over 2 days (2026-11-15 → 11-16).
- Notable: 1707 tests, 1694 pass / 13 env skips / 0 fail at HEAD; full suite re-run twice at close.

## Milestone: v2.6 — Exports Verification (Test 11)

**Shipped:** 2026-11-18
**Phases:** 3 (69–71) | **Plans:** 9

### What Was Built

- Exports verification (69): A1 closed — real MS Project round-trip proven (MSPDI re-UAT round 5, 18/18 rows exact, 3-level Gantt preserved); xlsx/CSV recorded non-applicable per owner; automated 3-level pre-screen in the existing node:test suites.
- Subtasks in Timeline & Board XLSX (70): DFS child bars under parents (real-depth indent, per-bar status), flat dotted-key child cards in Board lanes, model-wide due inheritance fix, Excel repair-prompt blocker fixed at the drawing-anchor level.
- Subtask columns in List view (71): opt-in `columns` meta (status chip, assignees, priority, due) aligned to the parent column grid; four cosmetic gaps (G-71-1..4) closed with e2e pins on List + My Tasks + depth-2.

### What Worked

- The v2.4 recipe held again: milestone audit BEFORE close (PASSED — gates re-run during audit, not trusted from SUMMARYs) turned verification staleness into a pre-close checklist instead of a close-time override.
- Owner UAT verdicts recorded per format with verbatim evidence (repair dialog = benign, hierarchy-survival is the criterion) — no relitigating at close.
- Frozen-file discipline: Phase 70 proved 2-level export behavior unchanged via empty frozen-file diffs.

### What Was Inefficient

- Two VERIFICATION.md files (69, 70) existed since 2026-11-17 but lacked frontmatter, so init.manager read them `missing` until milestone close added it — the verifier contract (frontmatter `status:`) should be part of the report template, not retrofitted.
- 70-UAT.md and the g-71-3 debug session were resolved in reality (all gaps fixed, owner re-tested PASS) but their file statuses stayed `testing`/`investigating` — the audit flagged both at close.
- Lint baseline drifted 15 → 16 between planning and execution (webhook-ssrf.js no-undef predates the phase) — plans assumed a stale number.

### Patterns Established

- Frontmatter contract for every `*-VERIFICATION.md`: `phase`, `verified`, `status`, `score` — machine-readable at close.
- Drawing-anchor EMU guard: every Timeline rowOff pinned ≤ 190500 EMU by test (the Excel repair-prompt class of bug is now structurally prevented).
- `.pillbtn` visual contract (padding/height/radius) is the alignment unit for List-view cells — subrow content inherits it, never hand-pads.

### Key Lessons

1. Verification reports must carry YAML frontmatter — a human-readable verdict alone is invisible to the tooling.
2. Close artifacts (UAT status, debug-session resolution) at the moment the owner confirms, not "later" — staleness compounds into close-time decisions.
3. Re-derive baselines (lint, test counts) from the tree at plan time instead of copying from a previous milestone's docs.

### Cost Observations

- Model mix: not tracked this milestone.
- Sessions: 2 days (2026-11-17 → 11-18), 48 commits, 64 files (+5915/−115).
- Notable: unit 1737/0, e2e 140 (+1 pre-existing env flake), chunk ≤500 kB, zero new deps.

## Milestone: v2.7 — Installable App (PWA)

**Shipped:** 2026-11-19
**Phases:** 3 | **Plans:** 7

### What Was Built

- Phase 72 — manifest.webmanifest + head tags + five-PNG icon set, contract tests + live e2e header check
- Phase 73 — honest install banner as a lazy chunk, with the pre-hydration `beforeinstallprompt` race closed by a bounded rAF retry
- Phase 74 — SW installability proven with ZERO production code changes (sha256 pin), DEPLOY.md §18, 4/4 real-device UAT, milestone accepted

### What Worked

- The verification-only phase design (74): pinning existing behavior with hash + call-site
  contract tests gave the milestone an honest end-to-end proof at near-zero risk.
- The one-JSON-file-one-locale registry (built in 56) paid off: adding nl/de/es was three
  catalogue files, no code, with the scan gate validating parity mechanically.
- The contract-test layer (icon IHDR bytes, manifest fields, banner DOM) caught every
  dependency-upgrade regression the vite 8 / eslint 10 / lucide 1.76 bumps introduced.

### What Was Inefficient

- Post-ship owner feedback (transparent icon corners, banner CTA styling) staled all three
  phase verification digests right before close — cosmetic edits in covered files carry the
  same digest cost as feature edits; refresh digests immediately before close, not before ship.
- Vite 6→8 changed chunking shape (base catalogue own chunk, template-literal icon values),
  requiring three test-contract migrations; the build contract tests were written against
  minifier output shape, which is not a stable API.

### Patterns Established

- Post-milestone owner feedback loop: ship → real-device look → immediate polish commit,
  recorded in PROJECT.md as owner rulings outside the milestone scope.
- Transparent `any` icons + opaque maskable/apple-touch as the frozen icon contract.

### Key Lessons

- Pin behavior, not bundler output: tests asserting minifier serialization shape (icon
  entry regex, marker escaping) break on every toolchain bump. Pin semantics instead where
  possible; where output shape is the contract, centralize the matcher in one helper.
- The digest-staleness lesson repeated: recompute via `verification.fingerprint` over the
  exact covered_files list immediately before `phase.complete`/close.

### Cost Observations

- 2 sessions, 1 day (2026-11-18 → 2026-11-19)
- 1809 node:test at close (1796 pass / 0 fail / 13 skipped); zero new dependencies in the
  milestone itself; post-milestone maintenance bumped the toolchain (vite 8, eslint 10) with
  the suite held green at every step.

## Milestone: v3.1 — Workspace Governance

**Shipped:** 2026-11-20
**Phases:** 2 | **Plans:** 5

### What Was Built

- Phase 78 — `WORKSPACE_CREATION` strict-token boot gate (unset=false fail-closed, boot-refuse
  otherwise), operator-only closed mode, `/api/config` exposure, console-managed multi-seat
  operator promote/demote with last-operator 409, gate-aware client with the "await access"
  auto-poll page (WSG-01..06, 10, 11)
- Phase 79 — Governance Surface: operator-only /governance page listing EVERY workspace with
  filter/segments, archive/unarchive (amber badge, type-to-confirm), empty-only delete with the
  per-member orphan disposition modal (reassign destination+role / release), keyed toasts, and
  the Operators section relocated from Settings as the single operator surface
  (WSG-07, 08, 09)

### What Worked

- Recipe continuity: the Phase 75/76 tri-state env-parse pattern cloned verbatim for the gate
  (boot-frozen consts, strict tokens) produced zero parse bugs and an instantly familiar review.
- Server-first waves (78-01/79-01 server suites before client phases) meant the client phases
  wired against proven endpoints — no cross-wave endpoint churn.
- The orphan-disposition modal's fail-closed design (Delete disabled until EVERY member carries
  a disposition, server re-checks regardless) survived review and UAT without a rework cycle.

### What Was Inefficient

- The digest-staleness loop repeated a third milestone running: shared locale catalogues
  staled BOTH phases' verifications twice (post-UAT owner polish + the operator-search
  follow-up). Recurring cost of any commit touching en/fr/nl/de/es catalogues.
- The verifier fabricated a `v4:` digest the fingerprint tool never emits — caught at close and
  replaced with the tool-computed `v2:` value. Lesson (again): never hand-write or trust a
  reported digest; recompute via `verification.fingerprint`.
- UAT found the Active-status em-dash asymmetry (archived rows got a badge, active rows got
  '—') — a UI-SPEC gap caught only in the browser walkthrough.

### Patterns Established

- Governance page as the single operator surface (D-01): one page, one fetch doctrine
  (render only from the server listing, never the client document).
- Operator console search + workspace filter share the govQ pattern: state in `S.ui.*`,
  client-side filter, no server pagination.

### Key Lessons

- Refresh ALL phase digests immediately before close — and after ANY post-verification commit,
  however small. The fingerprint tool is the only digest authority.
- Fail-closed destructive flows (orphan dispositions) need zero trust in the client; the
  enabled-button contract must mirror the server check exactly.

### Cost Observations

- 1 working day (2026-11-20); 69 commits; 57 files, +6286/−174
- ~2012-key catalogues × 5 locales; governance suites: 26 server + 46 client tests new

## Milestone: v3.13 — Sweep Fix & Picker Design

**Shipped:** 2026-11-29
**Phases:** 2 (119–120) | **Plans:** 2

### What Was Built

- **The sweep throw path, made honest (Phase 119).** `runBackupSchedulerPass`'s per-task
  catch was a `logWarn`-only swallow: a fire that THREW left no `backup_runs` row at all.
  It now UPDATEs the task's stale `running` row to `failed`, or INSERTs the 8-param row
  when the throw preceded the writer seam's start emit, then fires the standard
  transition-gated failure email. Both steps carry their own try/catch.
- **The D-06 race closed at the assertion (Phase 119).** `backup-scheduler.test.mjs:198`
  widened from `skipped_overlap` alone to `failed|skipped_overlap` + "a failed row carries
  its error". 20/20 isolated green — the ~9% flake was the missing code path.
- **One boxed-selection row primitive (Phase 120).** Team picker, assignee picker and
  governance role picker all adopt `.pk` + `.selbox` inside one `.panel`.
- **Three Instance Roles tabs as one family (Phase 120).** Same columns, same
  role-naming Grant button, same dialog; `super_admin` is a client-side mode tag.
- **A false permission hint found and fixed (Phase 120).** `ownerImmune` is a
  session-revocation rule, not a demotion guard; the hint and `err.ownerImmune` were wrong.
- **The inherited v3.5 verification debt paid (milestone close).** Both `human_needed`
  reports re-driven against real vsftpd and dperson/samba containers and flipped to
  `passed` with digest-verified evidence.

### What Worked

- **Research before the fix, for a fix that looked small.** `.planning/research/SWEEP-FIX.md`
  established three things up front that each changed the implementation: `failed` was
  already in the status CHECK on both engines (zero migration), it was already a label ×5
  (zero locale work), and no consumer filtered it out (zero consumer changes). A "small
  fix" that had turned out to need a migration, five locale files and four consumer edits
  would have been a different milestone.
- **Widening an assertion instead of pinning a new one.** The temptation with a ~9% flake
  is to assert the new behavior harder. Accepting BOTH honest outcomes and asserting the
  *property* (`never silent`, and a `failed` row carries its error) is what made the test
  survive the race rather than relocate it.
- **Paying verification debt with containers rather than paperwork.** The v3.5 items had
  been acknowledged twice already. Ten minutes of `docker run` produced evidence no
  document could: digest equality between the sidecar and the uploaded archive inside the
  container, an SMTP sink transcript of the actual `ok→failed` transition email, and the
  pruned archive visible in `/backups/.deleted/`.
- **Annotate-not-rewrite for park bookkeeping.** Every closure in this milestone (WINDOWS,
  PROJECT, 118-VERIFICATION, 118-01-SUMMARY) kept the original text and appended a
  resolution. The history of a park stays readable.

### What Was Inefficient

- **Two phase summaries carried wrong numbers, and nobody noticed until verification.**
  `120-01-SUMMARY` claimed `prettier --check` clean and pins 635/94; both were false
  (260 files fail prettier repo-wide, pins are 634/95). `119-01-SUMMARY` claimed baseline
  2836; it is 2829. The numbers were written from expectation, not from the run output.
- **Both phases shipped without a VERIFICATION.md.** The work was committed and green, so
  the milestone *looked* done, but the audit gate saw two open verification gaps. Writing
  them at close cost a re-derivation of evidence that was already in the transcript.
- **The verification reports initially failed their own fingerprint.** `covered_files`
  without `covered_digest` fails CLOSED to `stale` — the pair is opt-in and all-or-nothing.
  The reports read `stale` until the digest was computed with
  `query verification.fingerprint`.
- **A first attempt at fault injection poked `next_run_at` through a second sqlite
  connection.** Under WAL that write is invisible to the running server, so the "failure"
  runs kept succeeding. Driving the documented `/api/internal/backup-scheduler-pass` seam
  with an injected clock is the only sound way; the DB poke looked like a working harness
  for several rounds.

### Patterns Established

- **`.pk` as a standalone primitive.** Not `.opt` + a modifier — because `auth.css` owns
  `.opt` and would repaint the box and its check. The lesson generalizes: a shared visual
  primitive that must NOT inherit another component's cascade has to be its own class.
- **Decorative selection boxes are `aria-hidden` spans, not inputs.** A nested `<input>`
  inside a `<button>` is invalid HTML and unreachable; the aria state belongs on the row.
- **Client-side "mode tags" ride `data-v`.** `data-v="super_admin"` tells the shared dialog
  which mode to render without inventing a server role that does not exist.
- **Fingerprint pair is all-or-nothing.** Declare `covered_files` and `covered_digest`
  together or neither; a lone `covered_files` reads `stale` forever.

### Key Lessons

- **Write the number from the output, never from the expectation.** Three wrong figures
  reached committed planning docs in one milestone. A summary is evidence; if it quotes a
  test count or a pin, that count must come from the run that just happened.
- **"Implementation complete" is not "phase complete".** The audit gate is right: a phase
  with no VERIFICATION.md is an open item no matter how green the suite is.
- **When a human item has been deferred twice, the deferral is the problem.** Both v3.5
  reports said `human_needed` for one reason: the original verifier was told not to run
  docker. That instruction was reasonable per-phase and wrong per-milestone.
- **A test that passes 91% of the time is not a flaky test — it is a missing code path.**
  The A/B evidence from v3.12 plus the ×20 isolated run here proved the sweep catch was
  never exercised on the throw path at all.

### Cost Observations

- 1 working day (2026-11-29); 2 phases, 2 plans; suite 2829 / 0
- Zero new dependencies, zero new server routes, zero schema change across the milestone
- Verification cost concentrated at close (2 reports written + 3 inherited items resolved
  with 3 real containers), which is the debt pattern this milestone is explicitly about

## Milestone: v3.17 — Documentation Wiki

**Shipped:** 2026-12-02
**Phases:** 4 (134–137) | **Plans:** 27

### What Was Built

- **The corpus, written from the running app (Phase 134).** All of `docs/` + `README.md`
  refreshed against the current product with a recorded disposition per file, then 31 EN +
  31 FR wiki pages with a locked front-matter schema, paired 1:1 and owner-editable without a
  code change. The User Guide was written new (no end-user docs existed); the Developer Guide
  was derived from DEPLOY/MCP/POSTGRES/DEVELOPMENT at a language seam.
- **The site (Phase 135).** A zero-dependency markdown renderer (`src/core/wiki-md.js`) and
  site logic (`src/core/wiki-site.js`) served by the app's own server, styled from the
  existing design tokens, with a collapsible sidebar, prev/next, breadcrumbs, client-side
  search and an EN/FR switcher — under CSP `script-src 'self'` with no inline script.
- **The pictures (Phase 136).** A re-runnable Playwright pipeline that boots a throwaway
  seeded instance, measures elements with `boundingBox()`, draws the annotation layer as an
  SVG overlay and publishes 19 PNGs. Nothing is eyeballed and nothing is hand-placed.
- **The seams (Phase 137).** A Help-popover anchor and README link, a real-HTTP route suite,
  an SSO-hint audit with a mutation-live fence, and the release record.

### What Worked

- **The renderer as a sibling, not an extension.** `template-md.js` stayed byte-untouched
  because the wiki got its own module. The template renderer's escaping contract was never
  widened for a second consumer, so no existing page could change behaviour.
- **Structural safety instead of a policy for a public wiki.** Making `/wiki/*` public felt
  risky until the argument was inverted: `renderPage()` takes no user parameter, so the
  document *cannot* vary by viewer. That property is asserted by comparing two anonymous
  renders byte-for-byte — stronger than any gate, because there is nothing to leak.
- **Capability-declared capture instances.** Three screens do not exist on a default install.
  Rather than boot one maximally-configured server (which would photograph every default
  screen on a server nobody runs), each manifest entry declares a capability name and the
  orchestrator boots one instance per signature. The manifest stays pure data, so `npm test`
  never loads a browser and no credential lands in a file the suite reads.
- **Reading the corpus as the test.** The read-through found 17 real defects — invented
  labels, stale claims, English controls on French screens — that every mechanical gate had
  passed. The prose test is the one that catches prose.
- **Fixing the picture, never the coordinate.** Vision review found three wrong captures. Each
  was fixed by changing the manifest selector or a step and re-shooting; no PNG was ever
  edited and no badge position was ever nudged.

### What Was Inefficient

- **A milestone that wrote code without running the formatter.** Phase 135–137 files were
  never checked against prettier, and ten new lint errors accumulated in them. Both gates run
  in CI *before* `npm test`, so the build job was red the whole time and nobody looked —
  because it had already been red at v3.16 (16 errors / 10 files), which made the extra
  violations invisible. `137-VERIFICATION.md` recorded lint as "✓ PASS" by scoping the command
  to four files. The integration checker found all 18; the close removed them.
- **A verification digest that goes stale the moment you keep working.** All four phases read
  `stale` at close because the read-through, the sidebar change and seven new captures landed
  after their verifiers ran. The reports were still true; their fingerprints were not. Stale
  is the correct signal, but it means "keep verifying" is the normal end state of a long
  milestone, not an anomaly.
- **A CHANGELOG stat line written at the wrong moment.** "142 commits, 271 files" was accurate
  when written and 24 commits wrong by the time the milestone closed. Any figure that describes
  `..HEAD` has to be written last, or not at all.
- **Two UAT files that had been `passed` for weeks but were still counted as open.** The
  scanner keys on a recorded acknowledgement, not on the file's own status, so a passed UAT
  still blocked the close until it was acknowledged. Cheap to fix, easy to misread as a real gap.

### Patterns Established

- **Prose has no test, so read it.** 17 defects survived a green suite. A mechanical pre-audit
  (links, parity, label grep) removes the half that can be automated; a human or agent reading
  the other half is the only thing that finds invented UI labels.
- **Normalise the harness, then document it.** Headless Chromium hard-denies
  `Notification.permission`, which painted a "Browser blocked" badge on a settings screen. The
  fix was to report the browser default in the capture context — the same class of
  normalisation as `colorScheme` and `reducedMotion` — and to say so in the code, because a
  screenshot that differs per machine is not documentation.
- **A capability name in data, values in code.** Manifest entries say `features: ['s3']`; the
  env values live in the orchestrator behind a frozen map that fails closed on an unknown name.
  The data stays reviewable and the secrets stay out of the test path.
- **Native `<details>` beats a scripted accordion when the CSP forbids scripts.** One markup
  element, works with scripting off, zero JS, and the `<h2>` inside `<summary>` makes the
  outline and the toggle the same control.

### Key Lessons

- **A pre-existing red gate hides every new violation of it.** CI had been failing on lint and
  format since v3.16. Adding ten more lint errors changed nothing observable, so nobody saw
  them. A gate that is already red is not a gate.
- **Scoping a verification command is a way of passing it.** "`prettier --check` on the files
  I touched" is honest per-file and false per-gate. State the scope or don't claim the gate.
- **"Public by design" needs a structural argument, not a policy.** The reason the wiki can be
  anonymous is that its renderer has no user parameter — not that the corpus happens to be
  innocuous today.
- **The last mile is bookkeeping, and it is where the record goes wrong.** Every number in
  this milestone's planning docs that was wrong was wrong because it was written from
  expectation or written too early.
- **Archiving is a code change, and the validation plan said so.** `137-VALIDATION.md:118` lists
  the mutation "remove `.planning/REQUIREMENTS.md` (a CHANGELOG link target) → 1 failure" — the
  Nyquist pass predicted this exact break weeks before the close. It still happened, because the
  close ran the suite *before* archiving and the archive then deleted the file. The fence was
  right and caught it; the fix was to point the entry at the archive. A milestone close mutates
  the repo, so the suite has to run *after* it, not only before.

### Cost Observations

- 2 working days (2026-12-01 → 2026-12-02); 4 phases, 27 plans
- Zero new runtime dependencies, zero DDL, zero pin moves
- Suite grew 3105 → 3159 tests (+54: 37 Nyquist, 10 route, 2 SSO fences, net of 2 retired)
- Verification cost concentrated at close again: 4 Nyquist passes, 4 security passes, 1 UI
  review, 1 milestone audit, 1 integration checker, and 18 lint/format violations to clear

## Milestone: v3.18 — SSO Generic-IdP Extension

**Shipped:** 2026-12-03
**Phases:** 5 (138–142) | **Plans:** 6 | **Tasks:** 11 | **Timeline:** 2026-10-22 → 2026-12-03

### What Was Built

- **Cert-mode `aud` injection (138).** The client-assertion audience derives from the discovery `token_endpoint` in generic mode; entra keeps its hardcode, golden byte-pins identical.
- **Dual-selector config (139).** `readConfig` selects Entra vs generic by the `OIDC_ISSUER_URL`/`OIDC_TENANT_ID` mutual-exclusion rule — ambiguity boot-throws, no-oracle off, enum-only boot log.
- **Generic flow integration, atomic (140).** Discovery-driven authorize URL + cert aud, `resolveEmailTrust` extracted to a pure export, claim-literal `email_verified`, and the test-only `OIDC_ISSUER_OVERRIDE` deleted everywhere in one atomic unit.
- **Operator surface + ship gate (141).** Slash-tolerant discovery join, four provider recipes + Auth0 row, EN/FR wiki parity, all pinned by the doc-contract; VERIFY-02 executed live against Authentik + Google (both PASS, `141-SMOKE.md`).
- **Tech-debt + Nyquist backfill (142).** Audit W1/W2/W3 closed; all five phases promoted to `nyquist_compliant: true`.

### What Worked

- **The owner-locked design eliminated mid-build churn.** Draft §9 froze the contract before planning; no discuss/plan round re-litigated issuer shape, selector semantics or trust policy.
- **Byte-identical Entra goldens as a paranoia contract.** The cert golden and authorize-URL byte pins meant "generic mode never touches Entra" was proven continuously, not argued once.
- **The real-IdP smoke test as a blocking ship gate worked.** Owner-run live sign-ins against Authentik + Google surfaced operator-setup friction (bootstrap password hash, Google consent testing mode) that no mock could ever reproduce — recorded in the artifact class (a), not the product.
- **The deferred UAT was paid at close, on purpose.** Phases 140+141 ran their conversational UAT as a pre-close step (6/6 + 7/7, zero issues), and the stale verifiers were re-run in parallel before closing — the v1.7/v2.4 recipe held again.

### What Was Inefficient

- **Two SUMMARY files lacked a parseable one-liner**, so the milestone-close extraction emitted dates instead of accomplishments; MILESTONES.md needed a manual rewrite.
- **Verification digests staled structurally again** (Phase 142 touched oidc.js/server.js covered by 138–141); both reports needed a parallel verifier re-run at close. The recurring lesson holds: with shared files, "stale" is the normal end state, not a defect signal.

### Patterns Established

- **Dual-selector env contract:** two mutually-exclusive env vars with a boot throw on ambiguity and SSO off when both absent — the same no-oracle pattern as v3.16's mode resolution.
- **Injected `aud` dep instead of a mode branch:** `buildClientAssertion` takes its audience as a parameter; mode-specific behavior rides dependency injection, not `if (mode === ...)`.
- **Redaction-safe smoke artifact:** `[[FILL:` cells with no pre-filled observed values, so the ship-gate record cannot leak credentials even when pasted raw.

### Key Lessons

1. **Coverage-blocked SUMMARYs pay off at UAT:** 4 of 6 phase-140 deliverables auto-passed on structured `coverage:` refs, shrinking the human pass to what actually needed judgment.
2. **A ship gate named in REQUIREMENTS is what makes it run.** VERIFY-02 could have quietly become a mock test; writing "ship gate, not optional" into the traceability row is why a real browser and two real IdPs were used.

### Cost Observations

- Sessions: spread over ~6 weeks with a long execution tail; the close itself ran in one session (UAT ×2, verifier ×2 parallel, archive).
- Zero new dependencies; suite grew 3159 → 3210 tests (3178 pass / 0 fail / 32 skip).
- Carried debt at close: 2 pre-existing items (backup-scheduler concurrency-2 flake; 4 accepted eslint errors).

## Milestone: v3.22 — Wiki UX Gaps & Flake Chase

**Shipped:** 2026-12-06
**Phases:** 6 (148-153) | **Plans:** 11

### What Was Built

- Localized (EN/FR) wiki search empty state (browse-all recovery, polite live region, stale-async guard) and the named 404 breadcrumb (Home/Accueil + escaped slug), pinned unit- and e2e-side with the sanctioned aria-live byte-parity carve-out enforced by the Phase 153 corpus gate.
- tfa-multi-factor T2 made deterministic (capture-then-replay, step-identity assert, T2b contrast) — no retry masking, no production clock override.
- D-89 diagnosed on the unchanged baseline: permanent failure-path instrumentation (error ring, evidence bundle, fork probe) + honest non-reproduction, retained-and-escalated.
- WAL-visibility refuted at app level: gated two-process trace harness, 44-row immutable evidence, STO-02 collapsed to no-adapter-change with zero product diff.
- v3.22.0 published through the checkpointed protocol (single atomic push, digest/OCI provenance, main-run D-89 red owner-adjudicated environment-class, never relabeled fixed).

### What Worked

- Freeze-before-measure: the single-SHA candidate made every later claim (suite, fences, CI, GHCR) verifiable against one immutable tree.
- The close-out gate phase (153) absorbing integration duty meant the audit could sign the release live instead of re-deriving it.
- Parallel retroactive verifiers for 148-151 at close were cheap because 153's ledger carried the expensive evidence (suite run, corpus comparison, 80/80 fence).

### What Was Inefficient

- **The D-89 probe silo (audit BLOCKER-1):** 150-01's shape-proof ran as a scratch reimplementation and never exercised the committed callables, so the instrumentation's first live firing (CI run 47635835842) errored out (`db.get is not a function`) and nobody read the capture as a capture. Three verification layers all passed over a dead test-only seam. Lesson: any induced smoke must run against the committed call sites, not a replica — and a quoted error bundle is evidence to adjudicate, not decoration.
- Phase 151's own docs misstated artifact totals (44+20 vs 24+20=44); reconciled downstream but left self-inconsistent upstream.
- Four transient CI flakes were logged out-of-scope during the wave and stacked into the next milestone's chase — a standing suite-stabilization phase would have caught them closer to their observations.

### Patterns Established

- `asReaderApi` shim: transparent wrapper-API adapter for raw handles — probe callables stay caller-style regardless of the connection they're handed.
- Byte-parity carve-outs are now first-class: the gate enforces an exact delta multiset (66 attribute + 2 audited 404) with per-route SHA-256 accounting rather than a loose "may change".
- Owner adjudication as a recorded override (`accepted_by`/`accepted_at` in VERIFICATION frontmatter) instead of silently absorbing a red.

### Key Lessons

1. Green runs never enter failure paths — test-only diagnostics need their own induced smoke at the committed site, or they rot invisibly.
2. The first live capture of new instrumentation is itself a verification event: read the bundle, update the hypothesis table, then write the prose.
3. Verification carried by a close-out gate is real verification — but per-phase VERIFICATION.md still matters to init.manager; retroactive verification at close is the fallback, not the plan.

### Cost Observations

- Sessions: compressed — phases 148-151 executed in parallel-safe waves 2026-12-05, close-out + publication + audit + completion 2026-12-06 (two days total).
- Zero new dependencies, zero DDL, zero pin moves; suite baseline 3371 → 3384 tests (3351 pass / 0 fail / 33 skipped — the 33rd is the named default-off WAL harness).
- Carried debt at close: D-89 retained (seam repaired, awaiting next occurrence), upload isolation `isolated-result-unknown`, Phase 147 WAL watch, four routed transient flakes.

## Milestone: v3.23 — Leftovers Sweep — Transient Chase & Retained Items

**Shipped:** 2026-12-07
**Phases:** 6 (154–159) | **Plans:** 17

### What Was Built
- Eight-row disposition ledger (`159-LEDGER.md`) as pure sealed-evidence ingest: FLK-05 the sole fixed row (tx-join, red→green→20/20→gate 116/116 at `67670df1`), FLK-03/04/06 owner keep-open with verbatim triggers, D89-01 environment-class NOT fixed (SC1 explicitly UNMET by design), WAL-02 permanent bounded non-fix with standing watch ACTIVE.
- Owner-directed hygiene repair (159-03): 625 lint errors → 0 source-only; candidate `7a6eb2a4` requalified on the unchanged gate (A2 full clean 3384/3351/0/33, 530 s, skip multiset exact, proof 20/20).
- One attributable owner decision per gate: `flag-items` (159-02) → repairs → `confirm-close` (UAT joint review), receipts append-only in the ledger.
- UPL-01 closed via D-15 negative path (30/30 isolated, zero reds); D-06 attestation EMPTY — zero new flake signatures across the milestone.

### What Worked
- Sealed-evidence discipline (D-21 ingest): the ledger was built read-only from sealed upstream records, so the close had a single review packet instead of six scattered evidence sets.
- Receipt-only appends: every owner decision mutated the ledger by insertion only (verifiable via numstat), keeping reviewed revisions byte-intact.
- Parallel verifier re-runs at close refreshed all four stale digests honestly (CLI fingerprint verb), matching the v3.22/v1.7 recipe.

### What Was Inefficient
- The P9 archive-collision preflight (154 same-slug destination) blocked the default archive route — caught read-only before any damage, but the collision existed because phase slugs collide between active and archived trees; a naming convention would avoid the special route.
- Verifier subagents still cannot be trusted with digest computation — one stored a wrong digest (caught by recomputing with `verification.fingerprint`); the CLI verb remains the only authority.

### Patterns Established
- Manifest reseal protocol: driver fixes land under a versioned `reseal` block preserving the prior seal identity; historical ledger rows stay attributed to their launch-time driver.
- Deferred-item resolution requires an explicit `status: resolved` field for the audit scanner — narrative resolution alone stays "open".

### Key Lessons
- Keep-open is a legitimate terminal state: three of ten requirements closed as owner keep-open with recorded triggers, and that is the honest verdict — not a gap to force.
- Budget stop-rules (first full clean exit-0 ends the series) kept the gate cheap: both integrated qualifications ran exactly one attempt.

### Cost Observations
- Sessions: 2 days (2026-12-06 → 2026-12-07)
- Notable: 138 commits in the milestone window, nearly all `.planning` evidence; product diff was server.js + 8 diagnostic modules (hygiene-only).

## Milestone: v3.26 — Fix the Candidates

**Shipped:** 2026-12-10
**Phases:** 3 (168–170) | **Plans:** 13 (5/2/6)

### What Was Built
- Phase 168 — qualify-instrument review fixes: 35 findings triaged and closed (CR-03, WR-11..19, IN-01..13 + 16 carried rows); the six REVIEW-01..06 fixes (dead knob, redaction honest-stop, fd leak, spawn timeouts, witness vocabulary, fail-fast parse) each landed with a named regression case; suite grew 55 → 84 cases; UAT 7/7.
- Phase 169 — webhook `/test` token gate swapped to the shared timing-safe `passTokenOk` helper (SHA-256 both sides + `crypto.timingSafeEqual`), pinned by MJ-01 + HARD-01 cases (23/23 across the two suites); broken-windows adjudication closed the 19 open ledger rows (13 fixed / 6 waived) → `0 open / 20 rows`.
- Phase 170 — integrated qualification re-freeze: skip-allowance copied forward reconciles unchanged (`ok: true`, +2/−1), gate row at candidate `d7421c67…` measured **3576/3542/0/34, exit 0** — observed equalled predicted exactly; sealed 167 evidence proven byte-identical (1,273 files); the stale `122 cases` figure corrected with its derivation kept on record (`170-DECISION-Q1.md`); release v3.26.0 tagged, docker-publish success; post-release v3.26.1 carried the 170-REVIEW IN-01/IN-02 fixes (coarse-count backstop on the HARD-01 pin).

### What Worked
- Strictly sequential single-plan waves matched the dependency chain (each plan depended on the previous) — zero merge friction, zero intra-wave overlap concerns.
- Re-freeze honesty discipline: stale figures (`122`, `3528/3494`) were annotated, never erased, with derivations preserved in the decision record — the correction is auditable.
- The pre-close audit-first path (owner choice) surfaced a clean bill before any archive mutation; integration checker verified 5/5 seams against the live tree, not the summaries.
- Verification re-runs after the post-release patch caught the real staleness honestly rather than closing on a stale digest.

### What Was Inefficient
- The v3.26.1 post-release fix staled both the 169 and 170 verification digests, forcing two re-verification subagent rounds mid-close — the known shared-file/recent-commit staleness pattern again.
- One re-verifier hand-rolled the covered digest under a non-standard scheme (`v2:<hex>` without the `sha256:` marker, because `gsd_run` was "unavailable" to it) and a second stored a digest that didn't reproduce — both caught by recomputing with `verification fingerprint`, which remains the only digest authority (third consecutive milestone with this failure mode).
- The 170-06 tag-message template named the release-plan commit (`45c398a8`) instead of the gate candidate (`d7421c67`); AC-5 no-retag forced prose-only traceability closure.

### Patterns Established
- Audit-before-close as the default for multi-phase milestones (owner-selected this time; matches v3.21/v3.24 precedent).
- Post-release review fixes ride a patch tag (v3.26.1) with all four identity surfaces bumped via `npm version` — the D-121-5 mechanics holding under a mid-milestone patch.

### Key Lessons
- Verify AFTER the last code touch, not before: any post-verification commit (even a review-fix patch) re-stales every covered digest downstream of it.
- The gate's predicted quadruple matching the observed one exactly (3576/3542/0/34) is what an honest re-freeze looks like — predict, run, compare, record.
- `npm run format:check` is the gate's format witness; a scoped `prettier --check <file>` is not equivalent (RESEARCH Pitfall 6, proven in 170-01).

### Cost Observations
- Sessions: 1 day (2026-12-10), three executor waves of delegation + two verifier re-runs
- Notable: 55+ phase-scoped commits, nearly all `.planning` evidence in the close; the only product-adjacent code diffs were test pins and version surfaces — the milestone was deliberately a closure milestone.

## Milestone: v3.27 — Everything Carried

**Shipped:** 2026-12-12
**Phases:** 5 (171–175) | **Plans:** 22 (1/10/4/4/3)

### What Was Built
- Phase 171 — carried-work discharge with zero product bytes: release-tagging rule scoped to code-bearing pushes (AGENTS.md amendment), v3.18 eslint "accepted errors" recorded as already repaired, all v3.17 wiki-debt items adjudicated against the tree (dead `switcherTarget` pinned, not deleted), admission evidence walk seed discharged, MAIL_REPLY_TO implemented in the mailer.
- Phase 172 — the milestone's only product code: server-authoritative workspace timer ({running, abandoned} GET, guarded start/stop/switch with over-cap keep/discard modal, abandoned-row retirement) plus the admission-policy read with the tri-state fix (unset fail-open truthfully `{allowed: true, domains: []}` vs deny-all `{allowed: false, domains: []}`).
- Phase 173 — every `passTokenOk` route pinned with named window-shaped regression cases (19 source-tier + 7 live-tier), including a proven-to-falsify precheck-dropped fixture and a reflow-wrapped prettier witness — test-only, `server.js` byte-identical.
- Phase 174 — FLK-03 reopen attempt at the sealed candidate: 13 predeclared cells re-run into a fresh ledger, all exits 0 — **terminal bounded negative re-affirmed**; D89-01 closed record-only with the join disclosed. Byte-neutrality proven vs candidate pin.
- Phase 175 — integrated gate re-freeze: run 1 red on lint/format (D-14 halt, owner-authorized fix batch `da66fe9e`), run 2 green — **3648/3614/0/34 == prediction**, digest `7b68e6aa…`, D-06 EMPTY, sealed tree byte-identical (1,273 files). Release v3.27.0 tagged, docker-publish success.
- Milestone close: Nyquist retroactive audit 4/5 compliant + 1 partial acknowledged (172-02-02 human-flow backstop); audit-first path; all debt rows acknowledged at close — nothing open after the seal.

### What Worked
- Seal economics as the organizing principle: the byte-stability ladder (no product bytes → all product bytes → test counts → evidence → one gate run) kept exactly one gate re-freeze for the whole milestone.
- Audit-first close (third consecutive milestone): the tech-debt verdict landed before any archive mutation.
- The D-14 halt at the gate's first red run — halt, owner authorization, one fix batch, one re-run — resolved lint/format hygiene without masking and without weakening a single assertion.
- Retroactive Nyquist validation of all 5 phases by parallel auditors honoring the byte freeze (classify-only, no test generation) turned the standing `VALIDATION.md drafts` gap into a filled record.

### What Was Inefficient
- The gate's first run was red on lint/format — the hygiene gate could have been run cheaply at plan time before the instrumented run.
- Phase 172 needed 10 plans (the largest phase of recent milestones); the timer scope grew through review-fix folds (WR/IN rows) mid-phase.
- 171/172 verification statuses read `stale` at close (covered source moved after their verifications) — accepted via the 175 full-suite gate at the shipped bytes rather than re-verification rounds.

### Patterns Established
- Seal economics: order phases by bytes-moved, not by feature grouping — one gate run per milestone.
- D-14 halt protocol: gate red → append-only halt record → owner-authorized fix batch → single re-run. No masking, no retag.
- Retroactive Nyquist with byte-freeze constraint: gaps classified manual-only, never test-generated post-seal.

### Key Lessons
- Predicted == observed (3648/3614/0/34) is the honest re-freeze signature — same proof as v3.26, now twice consecutive.
- A sealed tree is an asset worth protecting: every post-seal need (Nyquist, audit refresh, close edits) was served by `.planning`-only edits, zero product bytes moved after the tag.
- Closing with "nothing open" is achievable when every debt row gets an explicit disposition (acknowledged, deferred with owner routing, or fixed) rather than silence.

### Cost Observations
- Sessions: ~3 days (2026-12-10 → 12-12), five executor waves via delegation (isolation degraded to `none` on fork-base divergence — plans ran sequentially by choice, not conflict).
- Notable: 22 plans, one gate run (two executions for the D-14 fix), zero product bytes after Phase 172.

## Milestone: v3.30 — SEC-06+ Medium/Low Campaign

**Shipped:** 2026-12-17 (releases v3.30.0, v3.30.1, v3.30.2)
**Phases:** 6 (185–190) | **Plans:** 34 | **Tasks:** 52

### What Was Built

- Closed the 20 remaining confirmed medium/low findings of security audit `projects-studio-run-1` (10 audit-medium + 10 audit-low, audit-severity corrected with stable IDs): MCP residual gates (SEC-06), doc-PUT/merge integrity (SEC-07), auth surfaces (SEC-08), push/email hygiene (SEC-09), upload retention + timer gate (SEC-10) — each fixed red-first with named regression tests.
- Phase 190 Campaign Close: 20-row disposition ledger 20/20 `fixed`, F15 in-transaction last-owner guards, F17 shared fail-closed per-run backup visibility predicate, 185/186/187 VALIDATION flipped to `validated`, whole-repo semgrep re-sweep triaged, integrated gate and releases.
- Post-ship verification and two code-review rounds raised 7 findings (v3.30.1) and 8 findings (v3.30.2); all 15 fixed red-first by plans 190-09..190-18. Disposition ledger closed 0 open / 15 fixed.
- Releases: annotated tags `v3.30.0`, `v3.30.1`, `v3.30.2` by explicit SHA; `docker-publish` success confirmed for each (run-level e2e cancellations/failures recorded verbatim).

### What Worked

- Red-first regression cells for every finding (and for every review round-2 finding) kept fixes falsifiable and made the disposition ledger auditable cell-by-cell.
- Verification-then-review-then-gap-closure loop caught real defects after v3.30.0 and v3.30.1; re-shipping as new patch tags (never moving old tags) preserved an honest release history.
- Explicit-SHA tagging plus the re-runnable release verify script (`v3.30.2 release verified`) kept release identity and package/lock/CHANGELOG/pin in lockstep.
- Whole-repo semgrep triage (0 fixed / 26 accepted-risk / 65 false-positive, zero on touched surfaces) and knip one-shot audit gave a bounded, documented close.

### What Was Inefficient

- Three release cuts for one milestone (v3.30.0, v3.30.1, v3.30.2) — the first close was premature (190-VERIFICATION returned 33/36 gaps_found and 8 review rounds followed). Running the verifier and code review before cutting the first release would have saved two release cycles.
- Full `npm test` gate takes ~10 minutes and produced transient port-collision/stream-timing flakes; each red required targeted reruns to prove transience before re-running the gate.
- Phase 185–189 verification digests staled through later shared-file edits, forcing an override closeout over phases that were verified passed at execution time.

### Patterns Established

- 20-row disposition ledger + mapping-note doctrine: audit severity lives in the ledger, requirement IDs never renumbered.
- Round-2 review dispositions cite fixing plan, real short SHA, test file and exact regression cell.
- Release sequence: release-identity red-first commit → one integrated gate at candidate → `.planning`-only seal commit → push main → explicit-SHA annotated tag → `docker-publish` confirmation.
- Pre-close audit (`audit-open`) + knip/semgrep one-shot audits triaged with zero actionable items.

### Key Lessons

- Verify and review BEFORE the release commit: v3.30.0 was tagged on a tree that verification then found 3 must-have gaps in, and two review rounds followed.
- `.planning`-only closure-record pushes are exempt from retagging; never retag/reuse an existing version to carry late fixes — cut a new patch tag.
- With shared `server.js`/`mcp.js`, per-phase verification digests stale structurally — verify the final phase and audit the final tree, or record the override explicitly at close.
- Disposition ledgers must stay at zero open rows before closing a milestone; the fresh review surfaces new line ranges when files move.

### Cost Observations

- Model mix: planner/reviewer on deepseek (combo/deepseek-v4-1), executor waves on glm (inferhub/combo/glm-5-3-flash) per hybrid GSD × T3 mapping; waves executed sequentially on `main` (no worktrees).
- Sessions: 2026-12-15 → 2026-12-17 (~3 days across execution, two review rounds, release waves, and milestone close).
- Notable: 34 plans + 3 releases + 2 review rounds; final gate at v3.30.2 candidate 6e8b208c = 3840 tests / 3806 pass / 0 fail / 34 skipped, exit 0; lint/format/build exit 0.

## Milestone: v3.31 — Needs-Validation Verdicts

**Shipped:** 2026-12-19 (releases v3.31.0, v3.31.1, v3.31.2; archived 2026-12-20)
**Phases:** 6 (191–196) | **Plans:** 26 | **Tasks:** 35

### What Was Built

- Gave all 8 needs-validation leads NV1–NV8 a terminal `fixed` verdict with named red-first regression tests: NV1/NV6 PostgreSQL transaction semantics (ambient `AsyncLocalStorage` tx client + conditional revision guard, validated against a disposable `postgres:17-alpine` container with a reusable `test/helpers/pg-live.mjs` harness and 14/14 live cells); NV2/NV5 compose `TRUST_PROXY` opt-in default + hop-aware `clientIp` + per-account 2FA companion budgets; NV3/NV8 member-color normalisation/escaping + malformed-roster guards + OIDC boot refusal without `APP_URL`; NV4/NV7 qualification-gate sealed-candidate tree binding + webhook delivery serialization.
- Phase 195 pinned all 26 GitHub Actions `uses:` references in `.github/workflows/{ci,d89-proof,pages}.yml` to 10 verified 40-hex commit SHAs with a red-first zero-dependency guard suite, and closed the 26 archived semgrep accepted-risk rows in an additive record.
- Phase 196 closed the 8-row verdict ledger (`ledger_rows: 8`, all fixed, none needs-validation), fixed all 195/196 review findings red-first to 0 open (including the YAML `uses`-key scanner spellings), and shipped three explicit-SHA annotated releases — v3.31.0 (`07c4569c`), v3.31.1 (`c2f78eeb`, review gap closure) and v3.31.2 (`62378ea6`, WR-04 gap closure) — with `docker-publish` confirmed success on each.
- Post-audit residual debt pass (2026-12-20): owner chose A + B (everything) after the audit verdict `tech_debt`; all 11 actionable residual debt items fixed red-first in commits `8553b16c`, `2d0ef347`, `9635ab32`, `60a91491`, `25e5dcb9`, `872f210c`, `6b58a9bc` (192 2FA throttle ordering/budgets/eviction, 193 malformed-roster guards, 191 five live-PG backstop cells + cross-writer revision predicate, 194 archive-guard scope/index-flag policy + sibling asserted-string sites, 196 flow-mapping scanner) and explicit owner dispositions recorded for 73 plan prohibitions, 5 phase-191 backstop edges (resolved by live-PG cells) and 3 CLOSE-01 assumptions — `milestones/v3.31-RESIDUAL-DISPOSITIONS.md` 0 open.
- Archived record: `.planning/milestones/v3.31-MILESTONE-AUDIT.md` (8 rows preserved byte-identical), `v3.31-RESIDUAL-DISPOSITIONS.md`, `v3.31-REQUIREMENTS.md`, `v3.31-ROADMAP.md` and `v3.31-phases/`; closeout `override_closeout` (all 6 phases stale at close after the debt pass, owner proceed-anyway; 1 newly acknowledged / 51 carried forward).

### What Worked

- Red-first regression cells for every lead and every review finding kept fixes falsifiable and made the 8-row verdict ledger and disposition records auditable cell-by-cell.
- The live disposable Postgres harness (`PG_LIVE=1`, default suite keeps zero live-PG dependency) turned the deployment-sensitive pg transaction leads into repeatable local proof, including five previously manual backstop edges.
- Explicit-SHA annotated tagging plus one integrated gate per release candidate preserved an honest release history across three releases (v3.31.0/.1/.2), never moving an existing tag.
- The audit-first debt pass with owner A + B disposition closed every flagged prohibition/edge/assumption explicitly instead of leaving debt accepted; one deferral (pre-existing CHANGELOG link failure) was acknowledged with evidence and healed at close.
- Additive archived evidence (v3.30 triage byte-identical, `ledger_rows: 8` NV rows preserved) held the no-rewrite discipline across archive operations.

### What Was Inefficient

- Three release cuts for one milestone again (v3.31.0/.1/.2): post-ship 196-VERIFICATION found gaps and two review rounds followed; running verification + code review before the first release cut would have saved two release cycles.
- The milestone audit surfaced 73 plan-level prohibitions plus 5 backstop edges and 3 assumptions requiring a full owner disposition pass and an 11-item debt pass after the milestone was declared closed — budget for a post-audit debt round when plans are prohibition-heavy.
- The 196 pin-guard scanner needed two follow-up rounds (block-scalar/comment/split-uses forms, then whitespace/quoted/flow-mapping forms) — YAML spelling edge cases could have been enumerated in the original guard test.
- Full `npm test` runs take ~11 minutes each; multiple gate/targeted reruns dominated wall time.

### Patterns Established

- Verdict ledger with real RED/fix commit SHAs + named passing test cells as the milestone close contract; red-first evidence gaps are closed by re-observation against the pre-fix commit recorded verbatim, never by claiming a non-existent RED commit.
- Live-PG opt-in harness pattern (`test/helpers/pg-live.mjs`): disposable `postgres:17-alpine` container on loopback or `POSTGRES_TEST_URL`, default suite stays environment-independent.
- Explicit owner disposition record (`*-RESIDUAL-DISPOSITIONS.md`) with disposition vocabulary (resolved / owner-accepted / owner-overridden), count checks and archive-time obligations.
- Release sequence: release-identity red-first commit → one integrated gate at candidate → push main → explicit-SHA annotated tag → `docker-publish` confirmation; patch releases for post-ship review fixes, never retagging.
- Archive close: `milestone.complete --confirm`, archival of the disposition record alongside audit/requirements/roadmap/phases, CHANGELOG archive-link repointing (enforced by `test/release-identity.test.mjs`), ROADMAP collapse, PROJECT/RETROSPECTIVE/STATE evolution.

### Key Lessons

- Verify and review BEFORE cutting the release tag: post-ship verification + review rounds forced two patch releases (v3.31.1, v3.31.2) after v3.31.0.
- A milestone audit verdict of `tech_debt` is actionable: an owner-disposition record plus a small red-first debt pass can close every flagged prohibition/backstop edge to 0 open rather than carrying accepted debt.
- Plan-level prohibitions and backstop edges accumulate silently when verification judges run non-authoritatively — budget a post-audit disposition record or reduce prohibition count in plans.
- Archive time is the right moment to repoint CHANGELOG links and delete the root REQUIREMENTS.md; do both in the same close so `release-identity.test.mjs` stays green.
- With shared `server.js`/`db-adapter.mjs`, post-close debt fixes stale all phase digests — re-verify on the settled tree and record `override_closeout` honestly.

### Cost Observations

- Model mix: planner/reviewer on deepseek (combo/deepseek-v4-1), executor waves on infer glm (inferhub/combo/glm-5-3-flash) per hybrid GSD × T3 mapping; waves executed sequentially on `main` (no worktrees).
- Sessions: 2026-12-17 → 2026-12-20 (~4 days across execution, review rounds, three release waves, audit debt pass and archive close).
- Notable: 26 plans + 3 releases + 2 review rounds + 11-item residual debt pass; release gate at v3.31.2 candidate `62378ea6` = 3922 tests / 3881 pass / 0 fail / 41 skipped, exit 0; settled tree after debt fixes = 3936 tests / 3888 pass / 0 fail / 48 skipped, exit 0; lint/format/build exit 0.

## Cross-Milestone Trends


### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v3.31 Needs-Validation Verdicts | ~4 days | 6 | override_closeout (all 6 phases stale at close after the post-audit debt pass; owner proceed-anyway after settled-tree re-verification; 1 newly acknowledged, 51 carried forward). All 8 NV leads terminal fixed with red-first tests (live-PG NV1/NV6), 26 CI actions pinned to SHAs, 3 gap-closure releases v3.31.0/.1/.2; audit verdict tech_debt closed by owner A+B: 11 residual debt items fixed red-first + 73 prohibitions/5 backstop edges/3 assumptions dispositioned (0 open). Release gate 3922/3881/0/41 at 62378ea6; settled tree 3936/3888/0/48. |
| v3.30 SEC-06+ Medium/Low Campaign | ~3 days | 6 | override_closeout (185–189 digests stale at close; 190 verified 15/15 at v3.30.2, owner proceed-anyway; 0 newly acknowledged, 51 carried forward). Closed 20/20 audit ledger findings + 15/15 review dispositions across v3.30.0/.1/.2 (three release cycles prompted by post-ship verification + 2 review rounds). Final gate 3840/3806/0/34 at 6e8b208c. |
| v3.27 Everything Carried | ~3 days | 5 | Audit-first closeout (tech_debt verdict, 0 blockers) + retroactive Nyquist 4/5 compliant with byte-freeze honored. Seal-economics ladder kept the milestone to one gate re-freeze (one D-14 halt + fix batch). Gate green at predicted==observed 3648/3614/0/34. All debt rows acknowledged at close — nothing open after the seal. |
| v3.26 Fix the Candidates | 1 day | 3 | Verified closeout with audit-first path (5/5 seams, 4/4 reqs); post-release patch (v3.26.1) staled 2 digests → re-verified honestly at close; two verifier digest-computation failures caught by the `verification.fingerprint` verb (third consecutive milestone). Gate re-frozen at observed==predicted 3576/3542/0/34. |
| v3.22 Wiki UX Gaps & Flake Chase | 2 days | 6 | Verified closeout — the four verification-carried phases (148-151) were retroactively verified by parallel verifiers at close after the owner chose verify-first over override; all six passed with tool-computed digests. Audit found one real test-only defect (the D-89 fork-probe silo) — repaired, smoke-proven against committed call sites, and recorded verdict-preservingly in three VERIFICATION files. First milestone with an owner adjudication recorded as a structured VERIFICATION override (the main-run D-89 red). |
| v3.13 Sweep Fix & Picker Design | 1 day | 2 | Verified closeout after the fact — both phases shipped green with no VERIFICATION.md, so the close wrote them from transcript evidence. Two of the three audit items were inherited `human_needed` reports from v3.5, resolved with real vsftpd/samba containers rather than another acknowledgment. First milestone where the fingerprint pair (`covered_files` + `covered_digest`) was computed with `verification.fingerprint` at write time — a lone `covered_files` reads `stale` forever. |
| v3.1 Workspace Governance | 1 day | 2 | Verified closeout — both phases re-verified at HEAD after shared-catalogue edits staled digests twice; a verifier-fabricated `v4:` digest was caught at close and replaced with the tool-computed `v2:` value (fingerprint tool remains the only digest authority). Fail-closed orphan-disposition modal shipped with no rework. |
| v2.7 Installable App (PWA) | 1 day | 3 | Verified closeout — all 3 phases passed at close after mechanical `verification.fingerprint` refresh (digests staled twice: once pre-UAT, once from post-ship owner polish). Verification-only phase design (hash + call-site pins) proved installability at zero risk. Recurring lesson: refresh digests immediately before close, not before ship. |
| v2.6 Exports Verification (Test 11) | 2 days | 3 | Verified closeout with a PASSED pre-close audit (8/8 requirements, 14 surfaces, 7/7 flows). New lesson: VERIFICATION.md files without YAML frontmatter read `missing` to init.manager even when the verdict is written — the frontmatter contract is now explicit. Close also cleaned 2 stale-but-resolved artifacts (70-UAT.md, g-71-3 debug session). |
| v2.4 Automation & Productivity | 2 days | 4 | First fully verified closeout at HEAD: parallel verifier subagents refreshed 3 stale digests after the audit-fix commit (54827ed), audit run BEFORE close let tech debt land early. Recurring lesson again: hand-written covered digests (v4:) fail closed — always recompute via verification.fingerprint. |
| v2.2 Notifications, Search & Delivery | 3 days | 6 | Override closeout again over stale bookkeeping (56-60 `open/stale` vs STATE.md 6/6 Complete); live browse-MCP UAT diffed server truth against the UI and turned a false major issue into a pre-existing-bug diagnosis. Lesson confirmed: keep the STATE.md phase table fresh per phase; closeout verification overrides are now the expected shape with shared server.js. |
| v1.1 Multitenant | 2 days | 4 | Phase verification was produced for phase 4 only; the audit backfilled phases 1–3. Next milestone: verify every phase before it closes. |
| v1.2 Localization | 2 days | 8 | Every phase verified before close (50/50 plans); the close still re-verified all 8 after close-out commits staled the digests. Next milestone: finish close-out edits BEFORE running verifiers, and never hand-write a covered digest. |
| v1.3 Auth Hardening | 2 days | 6 | All 6 phases verified before close, but shared-file edits across phases staled 4 of 6 digests anyway; the close accepted overrides with final-tree evidence (Phase 18 + integration check). Lesson refined: with a shared server.js, per-phase digests cannot all stay fresh — verify the last phase and audit the final tree instead. |
| v1.5 Reliability & Rotation | 2 days | 5 | The v1.3 lesson applied as-is: digests for 23–26 staled (shared server.js) and the close accepted overrides with Phase 27 final-tree evidence + milestone audit, without debate. Research-derived build order eliminated cross-phase rework; VALIDATION.md drafts remain the standing gap. |
| v1.7 Team Visibility & Hardening | 2 days | 4 | The v1.3 lesson finally inverted: parallel verifier subagents + mechanical digest realignment refreshed all 4 verifications honestly at close, no overrides. Recipe cloning (membership migration → notif-prefs migration) eliminated migration risk. Digest fingerprinting remains tool-clunky (no canonical recompute command). |
| v1.8 Notification Sanity | 2 days | 4 | Research-derived build order (i18n leaf first) produced zero cross-phase rework. One out-of-phase side commit (Kanzo #9) staled 3 digests + caused a 441-failure recursion regression; close ran as override_closeout with 1 newly acknowledged + 9 carried-forward deferred items, backed by a passed milestone audit (13/13 requirements, 11/11 wiring, 4/4 flows re-verified at HEAD). |
| v1.10 Extensions & Adapters | 1 day | 4 | Two phases were branch-delivered without artifacts; the close backfilled SUMMARYs and re-verified everything honestly (all 4 passed, no overrides beyond 1 resolved deferred item). Lesson: land planning artifacts WITH the branch. Fingerprint staleness during close resolved via `verification.fingerprint` recompute over the exact covered_files list. |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v3.31 Needs-Validation Verdicts | 3936 node:test after debt fixes (was 3840; release gate v3.31.2 3922/3881/0/41) | live-PG NV1/NV6 suite (14 cells incl. 5 backstop + cross-writer), hop-aware clientIp + 2FA companion budgets, NV3 malformed-roster/colour guards, NV4 gate tree binding + index-flag drift, NV7 webhook serialization, 26-action SHA pin guard, 196 review/flow-mapping cells, residual debt regressions (2FA throttle ordering/eviction, archive guard, flow-mapping scanner), archived audit ledger_rows: 8 | 0 |
| v3.30 SEC-06+ Medium/Low Campaign | 3840 node:test (was 3721) | 20-finding disposition ledger + F15/F17 race/visibility pins, MCP residual gates, doc-PUT/merge integrity, two-stage login throttle, push/email hygiene, upload retention + timer gate, review round-1/2 regression cells (15 findings), semgrep triage evidence | 0 |
| v3.27 Everything Carried | 3648 node:test (was 3576) | server-authoritative timer suite (guarded start/stop/switch, abandoned retirement, admission-policy tri-state read), per-route token-gate pins (19 source + 7 live, falsifying fixture + prettier reflow witness), FLK-03 13-cell fresh evidence ledger, byte-identity seals (1,273 files) | 0 |
| v3.13 Sweep Fix & Picker Design | 2829 node:test | sweep throw path (UPDATE-then-INSERT both windows, guarded record + guarded notify), D-06 overlap ×20 isolated, picker aria/keyboard contract, `.pk` cascade guards in both themes, three-tab column parity | 0 |
| v2.7 Installable App (PWA) | 1809 node:test + e2e (banner matrix) | sw.js sha256 + call-site contract pins, PNG IHDR dimension/alpha contract, manifest field freeze, banner DOM/cooldown/boundary suite (real-build entry-delta gate), fixture-locale auto-ship proof | 0 |
| v2.6 Exports Verification (Test 11) | 1737 node:test + 140 e2e | 3-level export fixture suite (MSPDI OutlineLevel/Summary/DFS, xlsx/CSV), Timeline rowOff EMU guard (≤190500), inner-chip-content alignment e2e (List/My Tasks/depth-2), frozen-file 2-level regression diffs | 0 |
| v2.2 Notifications, Search & Delivery | 1524 node:test + 111 e2e | chunk-size gate (11/11 real-build), dist staleness spawn test, FTS pg parity suite (byte-identical), push payload budget + sweep, burst coalescing suite, burst UAT 7/7 live | 1 (runtime: `web-push@4.0.0`, owner-approved) |
| v1.1 Multitenant | 48 node:test + 5 Chromium | server contract, migration, privacy matrix, browser tenancy | 1 (dev only: `@playwright/test`) |
| v1.2 Localization | 446 node:test + 45 Chromium e2e | catalogue contract (23 pins), locale selector, 21-route fr sweep + build gate, uploads/previews byte-serving | 0 (runtime) / 1 (dev only: `@playwright/test`) |
| v1.3 Auth Hardening | 526 node:test + 55 Chromium e2e | TOTP fixtures (RFC 4226/6238), migration second-boot parity, 401 anonymity matrix, honest-copy guards, i18n-scan build gate | 0 (runtime; vendored qrcode-generator source, no package) |
| v1.5 Reliability & Rotation | 649 node:test (e2e extended in v1.4 window) | deep-link resolver + redirect-guard pins, audit same-transaction rollback tests, envelope seed matrix + rotation idempotence, scheduler dedup/caught-up/off-hour tests, doc-parsing parity for DEPLOY.md §14 | 0 (runtime) |
| v1.7 Team Visibility & Hardening | 896 node:test | team-intersect visibility matrix (doc-get/file/reminder/fanout/doc-put), hardening pins (sameOrigin order, spoof whitelist, fail-closed twins), 17-key prefs whitelist + migration second-boot parity, 22-row tokenized-matcher table suite, undo mutex/deadline pins, compose-config parse test | 0 (runtime) |
| v1.8 Notification Sanity | 943 node:test | server-side i18n build gate (server notif.* key set + EN⇄FR parity), two-offset cadence suite (21 due-reminder tests incl. pre-09:00 purity + catch-up), digest integration suite (send idempotence, suppression matrix, CR-01 multi-member leak pin), prefs round-trip pins (retired push_due → 400) | 0 (runtime) |
| v1.10 Extensions & Adapters | 1133 node:test | dual-backend suite (pg matrix via POSTGRES_TEST_URL, static-audit gate on db callsites), MCP suite (25 tests: surface freeze, auth, scoping, permission parity), palette-filter behavioral contract (7 tests), browser-push suite (18 tests) | 1 (runtime: `pg`, D-12 amended) |

### Top Lessons (Verified Across Milestones)

1. **Verify at the phase boundary, not at the milestone boundary.** One milestone is not a
   pattern yet, but the cost of backfilling three verifications at close time is the argument.
2. **The server is the only boundary that counts.** Redaction, membership and authorisation
   all worked when they lived on the server; the UI-only versions of the same features were
   the ones that had to be replaced.
