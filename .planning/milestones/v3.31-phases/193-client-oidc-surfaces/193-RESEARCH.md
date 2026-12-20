# Phase 193: Client & OIDC Surfaces - Research

**Researched:** 2026-12-18
**Domain:** Stored-document member colour validation + avatar attribute rendering (server.js + browser helpers) and OIDC `redirect_uri` base derivation (Node HTTP server + operator docs)
**Confidence:** HIGH for every in-repo claim (read verbatim with the Read tool this session; line ranges cited); design choices and rollout impact are logged in the Assumptions Log.

## Summary

Phase 193 closes two `needs-validation` leads from `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (read-only evidence, never modify; lines 81-116 and 279-317 read verbatim this session):

- **NV3** (`helpers.js:av.member-color-raw-style`) — `av()` interpolates the stored member colour `m.c` **raw** into `style="--c:${m.c}"` (`src/ui/helpers.js:16`) and inserts the initials `ini` unescaped, while `m.name` in the same span is escaped. On the server, a workspace admin doc PUT stores any member `c` string verbatim: doc-only members pass through `{ ...m, tz: ... }` (`server.js:6055`), account-backed members spread `...m` and pin only `id`/`userId`/`email`/`role`/`status`/`tz` (`server.js:6059-6070`), and neither `normalizeDoc` (`server.js:1672-1729`) nor `syncProfiles` (`server.js:6240-6278`) touches `c`. No server-side validator for member `c` exists — the only hex invariant in the repo is the workspace colour one at `server.js:14639`.
- **NV8** (`server.js:oidcStart.redirectUri-request-derived`) — `/api/auth/oidc/start` builds the authorize `redirect_uri` from `appBase(req)` (`server.js:8287`), where `appBase` is `APP_URL || publicBase(req)` (`server.js:7658-7660`) and `publicBase` composes `proto(req)` with `x-forwarded-host` (under `TRUST_PROXY`) or the raw `Host` header (`server.js:7643-7655`). When `APP_URL` is unset (the shipped default, `.env.example:19`), a forged `Host`/`x-forwarded-host` drives the `redirect_uri` embedded in the authorize URL and stored on the flow (`server.js:8292-8298`) and later posted byte-verbatim to the token endpoint by `exchangeCode` (`server.js:8329`, `oidc.js:647`). The existing boot gate only covers `MAILER.enabled && !APP_URL` (`server.js:17498-17504`).

**Primary recommendation:**
- **NV3:** Add a server-side member-colour normaliser (same hex invariant as `server.js:14639`, fallback `'#6B7280'` — the client's existing default colour at `src/actions/actions.js:2678`) and call it at **both** funnels: the write funnel `docFromClient` (after the role gates + self-tz carve-out) and the read funnel `normalizeDoc` (which `docForClient` calls on every served doc). Add defence-in-depth in `av()`: validate `m.c` against `/^#[0-9a-f]{6}$/i` with the same fallback, and wrap `ini` in `esc()`. No new `fail()` error code, no new `data-a`/`data-v` site, no English literal in `helpers.js`.
- **NV8:** Add a fail-closed **boot gate** immediately after the existing WR-04 block (`server.js:17504`, inside `main()` and before `server.listen` at `:17553`): `if (OIDC.enabled && !APP_URL) { logError(...); process.exit(1); }`, naming `OIDC_ENABLED` and `APP_URL` and the redirect_uri/Host rationale. Update `.env.example`, `docs/DEPLOY.md`, and the EN/FR `deploy-sso-oidc` wiki pages to make `APP_URL` mandatory whenever `OIDC_ENABLED=true`. Update every existing OIDC test boot to supply `APP_URL` (fixed `https://app.test` is sufficient — the mock IdP does not validate `redirect_uri`).
- Ship two new named red-first tests (`test/nv3-member-color.test.mjs`, `test/nv8-oidc-redirect.test.mjs`), demonstrated RED on HEAD before the fixes, recorded in the phase SUMMARY.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Member colour validation / normalisation (`members[].c`) | **API / Backend** (`server.js` `normalizeDoc` read funnel + `docFromClient` write funnel) | Browser / Client (`src/ui/helpers.js` `av()` validation) | The document is server-authoritative and shared across every co-member; the server owns the storage invariant exactly as it does for workspace colour (`server.js:14639`) and timezone (`resolveTz` funnel at `server.js:6055`, `:6069`, `:6090`). The client validates defensively so no render path can emit a broken-out attribute even if a doc slipped through. |
| Avatar HTML rendering (`av` / `avStack`) | **Browser / Client** (`src/ui/helpers.js`) | — | Pure render helper; all escaping (`escHtml` → `esc`) and attribute construction live here. |
| OIDC `redirect_uri` base selection | **API / Backend** (boot config: `APP_URL` const + boot gate; route: `/api/auth/oidc/start`) | — | The redirect URI must be a server-pinned value; the request `Host`/`x-forwarded-host` is attacker-influenced by definition (and `sameOrigin` passes on absent `Origin`, `server.js:7719-7724`). |
| OIDC token redemption (`redirect_uri` echo) | **API / Backend** (`oidc.js` `exchangeCode`, `server.js:8329`) | — | Already redeems the exact `flow.redirectUri` stored by start; with a pinned base it inherits the fix with no change. |
| Operator deployment guidance (`APP_URL` mandatory under OIDC) | **Docs / Operator** (`.env.example`, `docs/DEPLOY.md`, `docs/wiki/{en,fr}/deploy-sso-oidc.md`) | — | The boot refusal is only operable if the docs state the rule and how to satisfy it. |

## Project Constraints (from AGENTS.md)

From `/home/jmaillot/Projects/Projects-Studio/AGENTS.md` and the global `/home/jmaillot/.config/opencode/AGENTS.md`:

1. **Release tagging.** Code-bearing pushes to `main` require a release tag (explicit SHA, never `HEAD~1`; `package.json` version in sync; confirm `docker-publish` via `gh run list --repo jmaillot/Projects-Studio --limit 1`). Latest tag is `v3.30.2`, `package.json` version `3.30.2`. **This milestone's release tag is deferred to Phase 196** — `.planning/STATE.md:116` records "local commits ahead of `origin/main` (unpushed; no release tag yet — milestone release is Phase 196)". Phase 193 is code-bearing (server, client, tests, docs), so do **not** create a tag in Phase 193; note the release obligation for Phase 196.
2. **Zero new runtime dependencies.** `test/wiki-phase-gate.test.mjs:622-626` pins `package.json` `dependencies` byte-equal to HEAD (`@office-kit/xlsx`, `pg`, `web-push` only — read at `package.json` this session: `{"@office-kit/xlsx":"0.27.0","pg":"^8.23.1","web-push":"4.0.0"}`). No packages are added in this phase.
3. **Full gate.** `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), `npm run lint`, `npm run format:check`, `npm run build` must exit 0. One pre-existing unrelated failure exists at HEAD: `test/release-identity.test.mjs` (CHANGELOG link test, `.planning/STATE.md:108`, `:116`); record it as pre-existing, do not "fix" it here.
4. **Docs updated at phase end.** Docs (`docs/`, `README.md`, `.env.example`) are `.prettierignore`d; JS/prettier applies to source/test (`printWidth: 160`, `singleQuote: true`). Wiki pages are bilingual (EN + FR twins) — `deploy-sso-oidc.md` edits must land in both languages.
5. **No opportunistic fixes.** Observations found during research are logged below (Other Observations) and must not be fixed in this phase: non-admin doc-PUT discarding member edits except self-tz, adjacent raw team-colour sinks in `src/pages/members.js`, the 5-hex fixture typo in `test/settings-tz.test.mjs:86`, and the `mcp.js writeDoc` revision observation queued in STATE for Phase 196.
6. **Audit reminder (global AGENTS.md).** This phase touches the security surface (`server.js` OIDC start/boot, client HTML rendering). Remind the user once at session end that a one-shot semgrep audit is recommended (`npx semgrep --config auto`) — do not run it automatically.
7. **Verification evidence.** Every verification command run must be cited with its result; re-read the diff before declaring done. Red-first regression tests must be observed failing on HEAD before the fix and passing after, recorded in the SUMMARY (house convention from phases 191/192).
8. **MCP/research tooling (global AGENTS.md).** Use `context7`/`searxng` MCP for external docs; this phase's evidence is in-repo plus one RFC citation (see Sources).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NV3 | (`helpers.js:av.member-color-raw-style`): a stored workspace member color cannot break out of the avatar `style` attribute or inject markup — server-side validation/normalisation plus safe client attribute handling — pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale. (`REQUIREMENTS.md:23`, read this session) | Verified write funnels (`server.js:6013-6117`, PUT transaction `server.js:14461-14499`), read funnels (`normalizeDoc` `server.js:1672-1729`, `docForClient` `server.js:3909-3926`, `syncProfiles` `server.js:6240-6278`, `memberProfile` `server.js:7448-7464`), existing hex invariant precedent (`server.js:14639`, `:6784`), sink (`src/ui/helpers.js:8-17`), escaping primitive (`src/core/i18n.js:163-165`, re-export `src/core/utils.js:15`), client store (`src/core/store.js:386-396`, `:496`), UI palette/default (`src/pages/settings.js:627`, `src/actions/actions.js:2678`, `:3732-3736`). Test harness patterns: doc-PUT helper (`test/client-surfaces.test.mjs:26-38`), browser-module import harness (`test/i18n-search.test.mjs:20-53`), scanner exemption for hex literals (`scripts/i18n-scan.mjs:654-656`), helpers zero-findings pin (`test/i18n-ui-helpers.test.mjs:188-194`). |
| NV8 | (`server.js:oidcStart.redirectUri-request-derived`): OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start), pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale. (`REQUIREMENTS.md:24`, read this session) | Verified base/derivation (`server.js:252-254`, `:7643-7660`, `:8279-8304`), flow storage (`server.js:8292-8298`), callback exchange (`server.js:8307-8330`, `oidc.js:612-628`, `:634-648`), `sameOrigin` absent-Origin pass (`server.js:7719-7724`), boot-gate precedent and placement (`server.js:17494-17504`, `server.js:17553` listen), boot-gate pin (`test/server-boot.test.mjs:47-97`), MAILER guard pin (`test/notif-email-link.test.mjs:68-74`), docs to update (`.env.example:13-19`, `:178-196`; `docs/DEPLOY.md:331-341`, `:667-670`; wiki EN/FR `deploy-sso-oidc.md`), existing OIDC test boots needing `APP_URL` (`test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs:53`, `test/groups-sso.test.mjs:47`, `:55-63`), mock IdP `redirect_uri` non-validation (`test/helpers/oidc-idp.mjs:209`). |

## Standard Stack

### Core

| Library / Tool | Version (verified this session) | Purpose | Why Standard |
|----------------|----------------------------------|---------|--------------|
| Node.js built-in `node:test` + `node:assert/strict` | Node `v24.21.0` (`node --version`); script `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json`) | New regression suites + full gate | Project's only test runner; no framework install. |
| Node.js built-in `node:child_process` (`spawnSync`) | Node `v24.21.0` | Capture exit code + stderr of the real boot for the NV8 gate test | Existing pattern `test/server-boot.test.mjs:57-80`. |
| Existing `test/helpers/server.mjs` (`startServer`, `login`, `withDb`, `ADMIN`, `freePort`) | read this session (lines 1-139, 220-244) | Boot isolated server + login + raw DB seed/assert | `ADMIN = Object.freeze({ email: 'owner@test.local', password: 'owner-password-1', name: 'Owner' })` (`test/helpers/server.mjs:13`); `startServer({ dataDir, env, port, seedOperator })` (`:57`); `login(base, email, password)` (`:224-228`). |
| Existing `server.js` helpers: `resolveTz` funnel pattern, `/^#[0-9a-f]{6}$/i` invariant | `server.js:3527` (`import { localParts, resolveTz } from './tz.js';`), `:14639`, `:6784` | Model the member-colour normaliser on the house funnel style | No dependency; same invariant already used for workspace colour. |
| Existing client escape `esc` (`escHtml`) | `src/core/i18n.js:163-165`, re-exported `src/core/utils.js:15` | Escape `ini` (and any client validation path) | One escaping table for the whole client (`src/core/i18n.js:160-161`). |
| Prettier config | `printWidth: 160`, `singleQuote: true` (project convention; `.prettierrc.json`) | Format edits | `npm run format:check` is a phase gate. |

### Supporting

| Tool | Purpose | When to Use |
|------|---------|-------------|
| `test/helpers/virtual-icons-loader.mjs` + global stubs (`document`, `navigator`, `localStorage`, `matchMedia`, `addEventListener`) | Import real browser modules (`src/ui/helpers.js`) in Node | New NV3 client-side assertion; copy the harness header from `test/i18n-search.test.mjs:1-53`. |
| `test/helpers/oidc-idp.mjs` (`startMockIdp`) | Optional mock IdP for a full NV8 flow | Not required for the boot-gate + forged-Host positive control if Entra mode is used (no discovery network — see Code Examples). |
| `scripts/i18n-scan.mjs` (`scanSource`) | Proves `helpers.js` stays i18n-clean | `test/i18n-ui-helpers.test.mjs:188-194` scans `helpers.js` and requires zero findings. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Server normalisation (invalid `c` → fallback hex) | Server rejection (`fail(res, 400, 'invalidColor', ...)`) | `invalidColor` already exists in the error catalogue (used at `server.js:14639`, so no locale additions needed), but a whole-doc PUT 400 for one member field would break the unrelated concurrent-edit merge (the doc is a single blob; `createRefusals` exists precisely to avoid whole-PUT failures — `server.js:14452-14454`). Normalising mirrors `resolveTz` and read-side healing. Requirement explicitly allows "rejected or normalised". |
| Server normalisation | Client-only validation in `av()` | Leaves the stored doc and every API consumer (exports, MCP, other clients) carrying the raw payload; NV3 requires server-side validation/normalisation **plus** safe client handling. |
| NV8 boot gate (`OIDC.enabled && !APP_URL` → exit 1) | Refuse only `/api/auth/oidc/start` (e.g. 404/503) | Softer for existing deployments with OIDC + unset `APP_URL` + correct host headers, but SSO silently stops working at sign-in time instead of failing loudly at boot; also risks diverging from the no-oracle route contract (`server.js:8276-8280`). The boot gate mirrors WR-04 exactly. |
| NV8 boot gate | Pin a new `OIDC_REDIRECT_URI` / derive from issuer host | Issuer host ≠ app host for generic providers (Google/Okta/Keycloak), so issuer derivation is wrong; a new env var adds config surface and needs its own no-oracle/boot validation. `APP_URL` already exists as the pinned public base (`server.js:252-254`, `:7658-7660`). |
| NV8 boot gate | Accepted-risk with observed rationale | The audit evidence shows request-derived `redirect_uri` when `APP_URL` unset; `APP_URL` is empty by default (`.env.example:19`), a common supported deployment, and the IdP allowlist is an external property (NEEDS-VALIDATION lines 303-308). Not a credible accepted-risk when a one-line boot gate closes it. |

**Installation:** none — zero new packages.

## Package Legitimacy Audit

Not applicable: this phase installs **no external packages** (zero new runtime dependencies; no devDependency changes; `test/wiki-phase-gate.test.mjs:622-626` pins `dependencies` byte-equal to HEAD). No `gsd_run query package-legitimacy check` or registry verification is required.

## Architecture Patterns

### System Architecture Diagram

**NV3 — member colour path (write → store → read → render):**

```
Admin/owner doc PUT
  PUT /api/workspaces/:slug  (server.js:14436-14499, requireWorkspace 'member' + sameOrigin)
        │ body.doc.data.members[].c = attacker string
        ▼
  db.tx ─► docFromClient(doc, storedDoc, row, role, membership)   server.js:6013-6117
        │    ├─ mergeClientDoc(incoming, stored, ...)               server.js:2173+
        │    ├─ role gate: role < admin  ─► next.data.members = storedMembers      :6042-6043
        │    │              admin/owner ─► doc-only {...m, tz}     :6051-6056
        │    │                           ─► account-backed {...m, pinned…, tz} :6058-6070
        │    ├─ self-tz carve-out (one field, own member only)      :6088-6091
        │    └─ normalizeProjects(next)                            :6115
        │    [FIX POINT A: normalize members[].c here — covers every role branch]
        ▼
  UPDATE workspaces SET doc = ? (JSON.stringify(next))             server.js:14494-14499
        ▼
  workspaces.doc (persisted)
        │
        ▼
  GET /api/workspaces/:slug  (server.js:14425-14434)
        ▼
  docForClient(doc, ws, membership)                               server.js:3909-3926
        ├─ normalizeDoc(JSON.parse(JSON.stringify(doc)), meta)    server.js:1672-1729
        │    [FIX POINT B: normalize members[].c here — server-authoritative read heal]
        ├─ normalizeProjects(out)                                 :3911
        ├─ healTimeEntriesData                                   :3914
        ├─ syncProfiles(out, ws.id)                               :3915 / :6240-6278
        │    (overlays id/role/teams/status/last; adds memberProfile() with palette c :7459; never rewrites c)
        ├─ normalizeAssigneesData                                 :3919
        └─ redactDoc (per membership)                             :3925
        ▼
  JSON doc → client applyDoc(doc) → S.data = doc.data               src/core/store.js:386-396
        ▼
  mem(id) → D().members.find(...)                                   src/core/store.js:494-496
        ▼
  av(id) / avStack(ids)                                             src/ui/helpers.js:8-38
        ├─ [FIX POINT C: validate m.c hex, fallback; esc(ini)]
        └─ returns <span class="av …" style="--c:…" …>…</span> → innerHTML (src/shell/render.js)
```

**NV8 — OIDC redirect_uri derivation:**

```
Boot
  env: OIDC_ENABLED + one selector (OIDC_TENANT_ID | OIDC_ISSUER_URL) + optional APP_URL
        │
        ▼
  createOidc(process.env, { log }) → OIDC.enabled / OIDC.config      server.js:455; oidc.js
        │
        ▼
  main() ─► … ─► WR-04 gate: if (MAILER.enabled && !APP_URL) exit 1  server.js:17498-17504
        │    [FIX POINT D: if (OIDC.enabled && !APP_URL) exit 1 — placed right after :17504]
        ▼
  server.listen(PORT, HOST, …)                                      server.js:17553

Request
  GET /api/auth/oidc/start  (no Origin: sameOrigin passes)          server.js:8279-8304
        ├─ !OIDC.enabled → 404 notFound (no-oracle)                 :8280
        ├─ !sameOrigin → 403                                        :8281
        ├─ tooMany(`oidc|${clientIp(req)}`) → 429                   :8282
        ├─ redirectUri = `${appBase(req)}/api/auth/oidc/callback`   :8287
        │      appBase(req) = APP_URL || publicBase(req)            :7658-7660
        │      publicBase(req) = ${proto(req)}://${x-forwarded-host | Host | localhost}   :7643-7655
        ├─ OIDC_FLOWS.set(flowKey, { stateHash, nonce, verifier, redirectUri, createdAt }) :8292-8298
        ├─ Set-Cookie flowKey (HttpOnly; SameSite=Lax)              :8301-8302
        └─ 302 Location: OIDC.buildAuthUrl(redirectUri, …)          :8303 → oidc.js:612-628 (redirect_uri echoed :618)

Callback
  GET /api/auth/oidc/callback  → flow looked up & deleted           server.js:8307-8323
        ├─ state hash timingSafeHex check                           :8327
        ├─ OIDC.exchangeCode(code, flow.verifier, flow.redirectUri) :8329 → oidc.js:634-648 (redirect_uri posted :647)
        └─ id_token verify → session cookie (no RP-side redirect_uri check; relies on flow.redirectUri)
```

### Recommended Project Structure

```
server.js                                   # NV3 normaliser + read/write funnel calls; NV8 boot gate
src/ui/helpers.js                           # av(): validate hex m.c, esc(ini); stays i18n-clean
test/nv3-member-color.test.mjs              # NEW — named red-first regression (server + client)
test/nv8-oidc-redirect.test.mjs             # NEW — named red-first regression (boot gate + forged Host)
test/oidc-sso.test.mjs                      # add APP_URL to every OIDC-enabled boot; update :70 assertion
test/domain-admission-sso.test.mjs          # oidcEnv helper (:53) gains APP_URL
test/groups-sso.test.mjs                    # oidcEnv (:47) + oidcEntraEnv (:55-63) gain APP_URL
.env.example                                # APP_URL block (:13-19) + OIDC redirect note (:194-195)
docs/DEPLOY.md                              # APP_URL mandatory rules (:331-341) + redirect note (:667-670)
docs/wiki/en/deploy-sso-oidc.md             # derived guidance (EN)
docs/wiki/fr/deploy-sso-oidc.md             # derived guidance (FR, parity)
```

### Pattern 1: NV3 — Normalise member colour at both server funnels, validate defensively in `av()`

**What:** The member colour is a stored field of a shared workspace document, so the server owns the invariant. Two independent funnels mirror the house D-30 read/write-strip pattern (`server.js:6092-6095` comment: "Both the read path (normalizeDoc) and this write path strip independently ... so a stored document is cleaned on the first load and stays clean after every save"):

**Verified facts (read verbatim this session):**

- Sink (`src/ui/helpers.js:8-17`):
  ```js
  export function av(id, cls = '', tip = true) {
    const m = mem(id);
    if (!m) return `<span class="av empty ${cls}" ${tip ? `data-tip="${t('common.unassigned')}"` : ''}>${ic('user', 11)}</span>`;
    const ini = m.name
      .split(' ')
      .map(x => x[0])
      .join('')
      .slice(0, 2);
    return `<span class="av ${cls}" style="--c:${m.c}" ${tip ? `data-tip="${esc(m.name)}"` : ''} aria-label="${esc(m.name)}">${ini}</span>`;
  }
  ```
  `m.c` is raw in the `style` attribute (`src/ui/helpers.js:16`); `ini` is raw in element text; `m.name` is escaped. `esc` is imported at `src/ui/helpers.js:2` (`import { TODAY, diffD, esc, foldForSearch, parse, relDate } from '../core/utils.js';`) and is the single escaping table (`src/core/i18n.js:163-165`):
  ```js
  export function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  ```
- Client store applies the served doc wholesale (`src/core/store.js:396`): `if (doc.data) S.data = doc.data;` and `mem` reads members (`src/core/store.js:496`): `export const mem = id => D().members.find(m => m.id === id);`.
- Write funnel (`server.js:6013-6117`): `docFromClient(incoming, stored, ws, role, membership, refusals, timeAck)` is called from the single PUT transaction (`server.js:14473`):
  ```js
  const next = await docFromClient(doc, storedDoc, row, ctx.membership.role, ctx.membership, createRefusals, timeAck);
  ```
  Role branches on members:
  - Non-admin (`server.js:6042-6043`): `if (ROLE_RANK[role] < ROLE_RANK.admin) { next.data.members = storedMembers; }`
  - Admin doc-only member (`server.js:6055`): `return { ...m, tz: typeof m?.tz === 'string' && m.tz.trim() === '' ? '' : resolveTz(m.tz) };` — `c` persists verbatim.
  - Admin account-backed member (`server.js:6059-6070`): spread `...m` then pins `id`, `userId`, `email`, `role`, `status`, `tz` — `c` persists verbatim.
  - Kept stored profiles for unknown account members (`server.js:6076-6079`): `.push(m)`.
  - Self-tz carve-out (`server.js:6088-6091`) touches only `tz` on the requester's own member.
  - `normalizeProjects(next)` (`server.js:6115`) and the persisted write (`server.js:14494-14499`) do nothing to `c`.
- Read funnel (`server.js:3909-3926`): `docForClient` calls `normalizeDoc(JSON.parse(JSON.stringify(doc || {})), { name: ws.name, slug: ws.slug, color: ws.color || '#1D1C1A' })` (`server.js:3910`), then `syncProfiles(out, ws.id)` (`server.js:3915`). `normalizeDoc` (`server.js:1672-1729`) normalises `savedViews`, `recentSearches`, `ws`, strips `workspaces`/`sessions`/`tfa`/`notifPrefs`/`views`, heals assignees/subtasks/templates — **no member `c` normalisation**. `syncProfiles` (`server.js:6240-6278`) overlays `id`, `role`, `teams`, `status`, `last` on account-backed profiles and appends missing profiles from `memberProfile(row, index)` (`server.js:6274`), whose `c` is a palette hex: `c: ['#5A67D8', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'][index % 6],` (`server.js:7459`). `syncProfiles` never rewrites an existing profile's `c`.
- Existing hex invariant precedents (same shape to reuse):
  - Workspace colour write validation (`server.js:14638-14641`):
    ```js
    if (body?.color !== undefined) {
      if (!/^#[0-9a-f]{6}$/i.test(String(body.color))) return fail(res, 400, 'invalidColor', 'Use a hex color like #1D1C1A');
      color = String(body.color);
    }
    ```
  - Legacy workspace colour heal (`server.js:6784`): `const color = /^#[0-9a-f]{6}$/i.test(meta.c || '') ? meta.c : '#1D1C1A';`
- Client default colour precedent (`src/actions/actions.js:2678`): `c: existing?.c || '#6B7280',` — the canonical fallback value to reuse for members.
- Client palette intended invariant (`src/pages/settings.js:627`): `['#5A67D8', '#C54B78', '#3B82C4', '#23918A', '#C48A1E', '#8662C9']` rendered as `data-a="avColor" data-v="${c}"` swatch buttons; handler (`src/actions/actions.js:3732-3736`):
  ```js
  A.avColor = el => {
    me()?.c && (me().c = el.dataset.v);
    save();
    render();
  };
  ```

**When to use:** always for this phase — both fixes are small and independent.

**Recommended shape (flags for planning):**

1. **Server helper** in `server.js` (name suggestion `normalizeMemberColor` / `normalizeMemberColors`), placed near the other doc normalisers:
   ```js
   const MEMBER_COLOR_FALLBACK = '#6B7280';
   const isHexColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
   function normalizeMemberColors(members) {
     if (!Array.isArray(members)) return;
     for (const m of members) {
       if (!m || typeof m !== 'object') continue;
       /* Only rewrite a `c` that is PRESENT and invalid (keeps fixtures that omit
          `c` byte-stable). Remove/absent stays absent; av() falls back client-side. */
       if ('c' in m && !isHexColor(m.c)) m.c = MEMBER_COLOR_FALLBACK;
     }
   }
   ```
   **Important detail:** only rewrite when `'c' in m` — injecting `c` into fixtures that omit it (e.g. seeded members `{ id: 'm_admin', name: 'Andy Admin', role: 'admin' }` seen in test fixtures) can change `deepEqual` expectations elsewhere. Absence is harmless: `style="--c:undefined"` is an invalid declaration, not a breakout, and the client falls back.
2. **Call sites (read + write):**
   - **Write:** in `docFromClient`, call `normalizeMemberColors(next.data.members)` **after** the role gates and the self-tz carve-out (`server.js:6080-6091`), before `normalizeProjects(next)` (`server.js:6115`). This covers every branch: non-admin `storedMembers` reuse (heals poisoned stored values even on a non-admin PUT), admin doc-only spread, admin account-backed pin, and kept stored profiles. Also covers writes from `updateDoc`-based routes indirectly? No — `updateDoc` (`server.js:6331-6350`) edits the doc directly server-side (member/invite routes) and does not call `docFromClient`; those server routes create members via `memberProfile` (valid palette) or `ensureMember` — but for belt-and-braces, applying `normalizeMemberColors(doc.data.members)` inside `updateDoc` before serialising is cheap and harmless (optional; note it in the plan). Check `updateDoc` callers for any member edits: it is the server-side member-edit funnel (comments at `:6326-6330`), so a single normalisation there hardens server-created mutations too.
   - **Read:** inside `normalizeDoc` (`server.js:1672-1729`), right before `normalizeAssigneesData` (e.g. after the `teams`/`notifPrefs` stripping block) call `normalizeMemberColors(out.data.members)`. All read callers (`docForClient`, plus any `normalizeDoc` callers such as workspace bootstrap) get the heal. Because `docForClient` then runs `syncProfiles`, which does not touch existing `c` and appends palette-valid `memberProfile`s, the post-sync roster is safe without a second pass; adding one after `syncProfiles` is optional defence (the newly added profiles are always palette hex at `server.js:7459`).
3. **Client `av()`** (`src/ui/helpers.js:8-17`): validate the value before interpolation and escape `ini`:
   ```js
   const HEX = /^#[0-9a-f]{6}$/i;
   export function av(id, cls = '', tip = true) {
     const m = mem(id);
     if (!m) return `<span class="av empty ${cls}" ${tip ? `data-tip="${t('common.unassigned')}"` : ''}>${ic('user', 11)}</span>`;
     const ini = m.name
       .split(' ')
       .map(x => x[0])
       .join('')
       .slice(0, 2);
     const c = HEX.test(String(m.c ?? '')) ? m.c : '#6B7280';
     return `<span class="av ${cls}" style="--c:${c}" ${tip ? `data-tip="${esc(m.name)}"` : ''} aria-label="${esc(m.name)}">${esc(ini)}</span>`;
   }
   ```
   - Both literals (`'#6B7280'` and the regex) are i18n-scan clean: `scripts/i18n-scan.mjs:654` exempts strings starting with `#` (`if (/^[${<#/]/.test(text)) return true; // markup, a path, a fragment`) and `:656` exempts 6-hex (`if (/^[0-9a-f]{6}$/i.test(text)) return true; // a hex colour`). Do **not** add any English string or comment-in-code literal that trips `scanSource` — `test/i18n-ui-helpers.test.mjs:188-194` requires zero findings for `helpers.js`.
   - No `data-a`/`data-v` markup is added — `test/i18n-shell.test.mjs:355-356` pin tree-wide counts (`assert.equal(a, 634, 'data-a sites')` / `assert.equal(v, 96, 'data-v sites')`).
   - `avStack()` (`src/ui/helpers.js:23-38`) delegates to `av()` and hardcodes `style="--c:var(--gray)"` — no change needed.
4. **Red-first named regression test `test/nv3-member-color.test.mjs`:**
   - **Server write test:** boot server with `startServer({})` (BASE_ENV seeds `ADMIN` owner `owner@test.local` / `owner-password-1`, workspace `acme`), `login(server.base, ADMIN.email, ADMIN.password)`, GET `/api/workspaces/acme` (returns `{ revision, doc }` — route `server.js:14425-14434`), set a member's `c` to the audit payload `red"><img src=x onerror=window.__xss=1>` (or `red" autofocus onfocus="window.__xss=1`), PUT `/api/workspaces/acme` with the current revision (pattern `test/client-surfaces.test.mjs:29-38`), then assert the stored doc via `withDb(server.dbPath, db => JSON.parse(db.prepare('select doc from workspaces where id = ?').get(...).doc))` and the served GET carry a 6-hex `c` (fallback), and the raw payload appears nowhere in the stored doc string. **RED on HEAD:** stored `c` equals the payload.
   - **Server read-heal test (pre-poisoned DB):** directly `withDb` update `workspaces.doc` setting a member `c` to the payload (simulates a pre-fix database), then GET the workspace doc as the admin/owner; assert the served member `c` is 6-hex and the payload is absent. **RED on HEAD:** read funnel emits the payload.
   - **Client `av()` test:** copy the browser-module harness header from `test/i18n-search.test.mjs:1-53` (register `virtual-icons-loader.mjs`; stub `document`/`navigator`/`localStorage`/`matchMedia`/`addEventListener`; `const helpers = await import('../src/ui/helpers.js')`; `const store = await import('../src/core/store.js')`), seed `store.S.data = { members: [{ id: 'm_x', name: 'Mallory Eve', c: 'red"><img src=x onerror=window.__xss=1>' }, { id: 'm_y', name: '<b> Evil', c: '#5A67D8' }] }`, then assert `helpers.av('m_x')` contains `style="--c:#6B7280"` and no `<img`, no raw `onerror=`, no attribute breakout; and `av('m_y')` escapes the initials (`&lt;` present, no raw `<b>` tag from `ini`). **RED on HEAD:** `av('m_x')` emits the raw payload and `<img` markup.
   - Also assert a valid palette hex (`#5A67D8`) passes through unchanged (no over-normalisation).

### Pattern 2: NV8 — Boot-refuse OIDC when `APP_URL` is unset (mirror WR-04)

**What:** The authorize `redirect_uri` must never derive from a request-controlled base. The repo already solved the identical problem for email links with a fail-closed boot gate (`server.js:17494-17504`) and a boot test (`test/server-boot.test.mjs:47-97`). Extend the same rule to `OIDC.enabled`.

**Verified facts (read verbatim this session):**

- Env const (`server.js:251-254`):
  ```js
  /* Public base URL (no trailing slash). Empty means "use the request host". */
  const APP_URL = String(process.env.APP_URL || '')
    .trim()
    .replace(/\/+$/, '');
  ```
- Base derivation (`server.js:7643-7660`):
  ```js
  function proto(req) {
    if (TRUST_PROXY && firstForwardedValue(req, 'x-forwarded-proto')) return firstForwardedValue(req, 'x-forwarded-proto');
    return req.socket.encrypted ? 'https' : 'http';
  }

  function publicBase(req) {
    const forwarded = TRUST_PROXY
      ? String(req.headers['x-forwarded-host'] || '')
          .split(',')[0]
          .trim()
      : '';
    return `${proto(req)}://${forwarded || req.headers.host || 'localhost'}`;
  }

  /* Absolute base for links shown to users: APP_URL when set, else the request host. */
  function appBase(req) {
    return APP_URL || publicBase(req);
  }
  ```
- `sameOrigin` admits non-browser clients with no `Origin` header (`server.js:7719-7724`):
  ```js
  function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true; // curl / non-browser clients; CSRF needs a browser
    const host = (TRUST_PROXY && firstForwardedValue(req, 'x-forwarded-host')) || req.headers.host;
    return origin === `${proto(req)}://${host}`;
  }
  ```
- Start route (`server.js:8279-8304`): `if (!OIDC.enabled) return fail(res, 404, 'notFound', 'Not found');` (`:8280`), `if (!sameOrigin(req)) ... 403` (`:8281`), throttle (`:8282`), then:
  ```js
  const redirectUri = `${appBase(req)}/api/auth/oidc/callback`;
  ```
  (`server.js:8287`), stored on the flow (`:8292-8298`, field `redirectUri` at `:8296`), and embedded in the 302:
  ```js
  res.writeHead(302, { Location: await OIDC.buildAuthUrl(redirectUri, { state, nonce, challenge }) });
  ```
  (`server.js:8303`).
- `oidc.js` echoes the argument verbatim: `redirect_uri: redirectUri,` in `buildAuthUrl` (`oidc.js:618`) and `params.set('redirect_uri', redirectUri);` in `exchangeCode` (`oidc.js:647`). Callback redeems the stored value (`server.js:8329`):
  ```js
  const tokenSet = await OIDC.exchangeCode(code, flow.verifier, flow.redirectUri);
  ```
- WR-04 boot gate precedent (`server.js:17494-17504`), inside `main()` (`server.js:17351`), before `server.listen(PORT, HOST, ...)` (`server.js:17553`):
  ```js
  /* Invite + notification links are absolute URLs built from APP_URL; without it
     appBase() falls back to the request's Host header, so a hostile Host would email
     invitation or notification links pointing at the attacker's domain. Fail loudly
     at boot instead of at the first email. */
  if (MAILER.enabled && !APP_URL) {
    logError('invite email: refusing to start — SMTP_HOST is set but APP_URL is empty.');
    logError(
      "Invitation and notification links are built from APP_URL; without it a request host header could point those emails at an attacker's domain. Set APP_URL (e.g. https://projects.example.com) or unset SMTP_HOST to disable email invitations.",
    );
    process.exit(1);
  }
  ```
- `OIDC` is resolved once at module load from env (`server.js:455`): `const OIDC = createOidc(process.env, { log: logInfo });` — so `OIDC.enabled` is boot-frozen and available in `main()`.
- `APP_URL` also feeds other surfaces (`mailto:operator@${new URL(APP_URL).host}` for VAPID at `server.js:3267` inside try/catch; email links at `:3354`, `:3487`; `url: appBase(req)` in `/api/config` at `:8244`), so pinning it for OIDC is consistent.
- **External standard:** RFC 6749 §3.1.2.3 requires the authorization server to compare the presented `redirect_uri` against the registered one "using simple string comparison as defined in [RFC3986] Section 6.2.1" — fetched this session (`[CITED: https://www.rfc-editor.org/rfc/rfc6749.txt]`, §3.1.2.3 lines 1138-1140 of the txt). Consequence: the exact origin string is security-load-bearing, and a request-derived origin produces a different registered-URI string or an attacker-controlled one if the IdP allowlist is loose. Projects Studio's own docs already state the exact-match rule (`docs/DEPLOY.md:667-670`).

**When to use:** always — the boot gate is the phase's NV8 fix.

**Recommended shape:**

1. **Boot gate** immediately **after** the WR-04 block (`server.js:17504`), before any listener or background tick setup:
   ```js
   /* NV8 (Phase 193): the OIDC authorize redirect_uri and token-POST redirect_uri
      are built from appBase(req); without APP_URL that base is the request Host /
      x-forwarded-host — a request-controlled value. Fail closed at boot, mirroring
      the SMTP_HOST gate above. */
   if (OIDC.enabled && !APP_URL) {
     logError('oidc: refusing to start — OIDC_ENABLED is set but APP_URL is empty.');
     logError(
       "The OIDC redirect_uri is built from APP_URL; without it a request Host or x-forwarded-host header could point the callback at an attacker's domain. Set APP_URL (e.g. https://projects.example.com) or disable OIDC.",
     );
     process.exit(1);
   }
   ```
   - **Placement constraints:** do **not** modify the existing WR-04 block or its message ordering — `test/notif-email-link.test.mjs:68-74` pins the substring `if (MAILER.enabled && !APP_URL)` and checks `notification`/`invitation` within the following 800 chars. Inserting the new gate *after* the WR-04 block leaves that window intact. Must stay before `server.listen` (`server.js:17553`) so the process exits 1 before opening a port (same proof as WR-04).
   - Use the `oidc:` prefix (matches the existing `oidc:` family, e.g. `server.js:461` `logInfo('oidc: flow state in-memory (single-process)')` and `oidc.js` refusal naming). The message must name both `OIDC_ENABLED` and `APP_URL` so the new test can assert both grep-ably.
   - When OIDC is disabled or misconfigured (partial selector → `OIDC.enabled === false`), the gate does not fire — existing gating rows stay green (`test/oidc-sso.test.mjs:846-876`).
2. **Docs (all three surfaces, EN + FR parity):**
   - `.env.example:13-19` — currently:
     ```dotenv
     # Absolute URL users see in share links, invite links and the workspace URL
     # field, e.g. https://projects.example.com. Leave empty to use the request host,
     # which is correct for most single-domain deployments.
     # MANDATORY when SMTP_HOST is set: invite emails are built from APP_URL, and
     # without it a hostile Host header could email invitation links pointing at
     # an attacker's domain. The server refuses to start in that configuration.
     APP_URL=
     ```
     Extend the MANDATORY line/paragraph to also cover `OIDC_ENABLED=true` (OIDC `redirect_uri` is built from `APP_URL`; the server refuses to start when it is empty).
   - `.env.example:194-195` — currently:
     ```
     # Redirect URI to register in the IdP console:
     #   https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
     ```
     Add that the callback is `${APP_URL}/api/auth/oidc/callback` when `APP_URL` is set and that `APP_URL` is mandatory whenever `OIDC_ENABLED=true`. **Do not rewrap** the pinned OIDC comment block at `.env.example:179-190` — `test/oidc-docs.test.mjs:247-276` regex-pins that exact multi-line text (`SSO turns on only when OIDC_ENABLED=true AND exactly one identity\n# selector is set...`, `the key file must be owner-only 0600`, etc.). Do **not** introduce a new `OIDC_*` variable name anywhere in `DEPLOY.md` — `test/wiki-validation-134.test.mjs:210-229` derives the canonical `OIDC_*` list from `DEPLOY.md` and requires every `OIDC_*` there to appear in both wiki SSO pages (and no invented `OIDC_*` in the wiki).
   - `docs/DEPLOY.md:331-341` — currently:
     ```
     `APP_URL` is the absolute URL the app prints in share and invite links and shows in the
     workspace URL fields, e.g. `https://projects.example.com`. Leave it empty when the browser
     requests the same hostname users should see: the app then uses the request host (honouring
     `X-Forwarded-Host`/`X-Forwarded-Proto`). Set it explicitly when a proxy, tunnel or alternate
     domain makes the request host differ from the public address.

     `APP_URL` becomes **mandatory** as soon as `SMTP_HOST` is configured: invitation emails
     contain absolute `/join/<token>` links, and without `APP_URL` those links would be built
     from the request's Host header — a hostile Host header would email invites pointing at the
     attacker's domain. The server refuses to start in that configuration (exit 1, a message
     naming both variables); set `APP_URL` or unset `SMTP_HOST`.
     ```
     Add a third paragraph (or extend the mandatory paragraph) for `OIDC_ENABLED=true`: the OIDC `redirect_uri` is `${APP_URL}/api/auth/oidc/callback`; without `APP_URL` the base would come from the request's `Host`/`X-Forwarded-Host`; the server refuses to start with exit 1 naming `OIDC_ENABLED` and `APP_URL`.
   - `docs/DEPLOY.md:667-670` — currently:
     ```
     Each recipe below follows the same six steps. The redirect URI is always the exact
     origin you type plus `/api/auth/oidc/callback`; `http://localhost:<port>` and
     `http://127.0.0.1:<port>` are **different** allowlist strings, and `APP_URL` overrides
     the request host (`appBase`) when set.
     ```
     Update to state that `APP_URL` is mandatory when `OIDC_ENABLED=true` (boot refuses without it), and that the redirect URI must be the exact `${APP_URL}/api/auth/oidc/callback` when set. Keep the six-lead recipe bodies untouched (`test/oidc-docs.test.mjs:362-369` pins `**Client.**`, `**Redirect URI.**`, etc. in each of the four recipes).
   - `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` — the derived developer-guide twin (`# Derived from docs/DEPLOY.md §5`). Add the `APP_URL` mandatory rule to the Boot-time validation section (EN lines 66-79; FR twin) and/or the Azure Portal registration step (`docs/wiki/en/deploy-sso-oidc.md:86-89`), keeping EN/FR parity. Must keep the existing fence phrases (`test/wiki-phase-gate.test.mjs:550-561`: EN "mode disclosure lives in the documentation and the boot log only" / "never in the UI"; FR "divulgation de mode vit dans la documentation et le log de boot" / `jamais dans l'interface`), all `OIDC_*` names, and the `AADSTS` table (`test/wiki-validation-134.test.mjs:212-242`). Do not add any sentence matching the mode-in-UI probes (`test/wiki-phase-gate.test.mjs:565-578`).
   - `docker-compose.yml:50` (`APP_URL: ${APP_URL:-}`) and `:92` (`OIDC_ENABLED: ${OIDC_ENABLED:-false}`) already pass the env through; no compose change needed.
3. **Update existing OIDC test boots** (see Existing Pins/Claims Requiring Update for the full list). Recommended strategy: fixed `APP_URL: 'https://app.test'` constant added to each OIDC-enabled env object (and to the shared helpers `FSV_ENV` / `oidcEnv` / `oidcEntraEnv`); update the single `redirect_uri` assertion at `test/oidc-sso.test.mjs:70` from `` `${server.base}/api/auth/oidc/callback` `` to `'https://app.test/api/auth/oidc/callback'`. This works because:
   - The mock IdP does not validate `redirect_uri` — its token check is `grant_type` + `code` + `verifierOk` + `secretOk` + `assertionOk` (`test/helpers/oidc-idp.mjs:209`).
   - `runFlow` (`test/oidc-sso.test.mjs:140-160`) navigates the callback at `target.base` directly, not at the `redirect_uri` host, and `freshVerifierLogin` (`:1218-1236`) fetches the authorize Location from the mock IdP (`idp.base`), never from `APP_URL`.
   - The byte-equality check `form1.get('redirect_uri') === azQ1.redirect_uri` (`test/oidc-sso.test.mjs:1261`) still holds because both legs read the stored `flow.redirectUri`.
   - Alternative (acceptable, higher churn): derive per-server `APP_URL` from `freePort()` + explicit `port` — `startServer` accepts `port` (`test/helpers/server.mjs:57-66`), so `const port = await freePort(); ... startServer({ port, env: { ..., APP_URL: \`http://127.0.0.1:${port}\` } })` keeps `redirect_uri === server.base` without changing line 70. Use this form in the new NV8 positive control if you want exact-base equality; the fixed constant is simpler for the existing suite.
   - Do **not** add `APP_URL` to `BASE_ENV` in `test/helpers/server.mjs` — that would mask the unset state the boot gate test must exercise and could change `/api/config` `url` assertions in unrelated suites.
4. **Red-first named regression test `test/nv8-oidc-redirect.test.mjs`:**
   - **Negative (boot refusal):** `await assert.rejects(startServer({ env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', APP_URL: undefined } }), /did not start|APP_URL/)` (helper strips `undefined` keys — `test/helpers/server.mjs:74-77`), plus a `spawnSync(process.execPath, ['server.js'], ...)` capture mirroring `test/server-boot.test.mjs:57-80` with `APP_URL: ''`, asserting `status === 1`, stderr matches `/OIDC_ENABLED/` and `/APP_URL/`. **RED on HEAD:** the server boots (startServer resolves) instead of rejecting.
   - **Positive (pinned base ignores forged Host):** boot with `{ OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', APP_URL: 'https://app.test' }` (use Entra tenant selector — `buildAuthUrl` for Entra builds the authorize URL locally from `${issuer}/oauth2/v2.0/authorize` without a discovery fetch; generic `OIDC_ISSUER_URL` would call `ensureDisco()` at start — `oidc.js:612-613`). Request `GET ${server.base}/api/auth/oidc/start` with `headers: { host: 'evil.example', 'x-forwarded-host': 'evil.example' }` (Node `fetch` normally forbids overriding `host`; use `node:http` request or `fetch` with the `Host` header may be ignored — safer to assert via raw `http.request({ host: '127.0.0.1', port, path: '/api/auth/oidc/start', headers: { Host: 'evil.example', 'X-Forwarded-Host': 'evil.example' } })`, or set `TRUST_PROXY: 'true'` so the `x-forwarded-host` header path is exercised via plain fetch). Assert `status === 302` and `new URL(location).searchParams.get('redirect_uri') === 'https://app.test/api/auth/oidc/callback'`, not containing `evil.example`. Also assert no `Origin` header is required for the start (mirrors NEEDS-VALIDATION bounded plan, line 312).
   - **Forge-without-APP_URL on HEAD:** the second half of the RED proof is the audit's own bounded check — on HEAD, boot with `OIDC_ENABLED` + tenant + client id and `APP_URL` unset, send `GET /api/auth/oidc/start` with `X-Forwarded-Host: evil.example` (and `TRUST_PROXY: 'true'` or `Host: evil.example`), observe `redirect_uri` containing `evil.example`. On HEAD this shows the vulnerable behavior; after the fix the same boot is refused (exit 1). Capture whichever half is cleaner for the SUMMARY; the boot-refusal assertion alone already fails on HEAD.
   - Beware: `Host` header override in undici/`fetch` is restricted; `node:http` is the reliable client for a forged `Host` header. `x-forwarded-host` under `TRUST_PROXY: 'true'` is honoured by `proto`/`publicBase` (`server.js:7644`, `:7650`) and can be sent with plain fetch.

### Anti-Patterns to Avoid

- **Fixing only the client (`av()`):** leaves the stored doc, API payloads, exports and MCP consumers carrying the raw payload; NV3 explicitly requires server-side validation/normalisation **plus** safe client handling.
- **Fixing only the server:** read paths exist for pre-poisoned docs (already stored before the fix), and the client is the HTML sink; keep `av()` defensive.
- **Rejecting the whole doc PUT with 400 for one member colour:** breaks unrelated concurrent edits (doc is one blob; whole-PUT refusals are avoided deliberately — `server.js:14452-14454`), and diverges from the `resolveTz`/normalise house style.
- **Adding a new `fail()` error code or new i18n keys:** triggers `test/error-codes.test.mjs` (error catalogue × 5 locales) and other i18n pins; unnecessary when normalising to a fallback.
- **Adding `data-a`/`data-v` markup or English literals to `helpers.js`:** breaks the tree-wide counts (`test/i18n-shell.test.mjs:355-356`) or the scanner zero-findings pin (`test/i18n-ui-helpers.test.mjs:188-194`).
- **Moving or rewording the WR-04 MAILER boot gate:** breaks `test/notif-email-link.test.mjs:68-74` (pins the exact substring and message keywords within 800 chars).
- **Route-level-only NV8 refusal:** silently degrades SSO at login time instead of failing loudly at boot; also leaves the request-derived `appBase` available for future callers.
- **Adding `APP_URL` to `test/helpers/server.mjs` `BASE_ENV`:** masks the unset-`APP_URL` state and can alter unrelated `/api/config` URL assertions.
- **Rewrapping `.env.example` OIDC comment block or `docs/DEPLOY.md` §5 pinned phrases:** breaks `test/oidc-docs.test.mjs` regex pins (see Existing Pins below).
- **Introducing a new `OIDC_*` env var name in `DEPLOY.md` without adding it to both wiki SSO pages (EN/FR):** breaks `test/wiki-validation-134.test.mjs:212-229` bidirectional fidelity. (Not needed for this fix — `APP_URL` is not `OIDC_*`.)

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hex colour validation | A custom parser / regex variant | The existing invariant `/^#[0-9a-f]{6}$/i` used at `server.js:14639`, `:6784` | Same colour grammar everywhere; already battle-tested against the workspace colour. |
| HTML escaping in `helpers.js` | `replace` chains or manual entity map | `esc()` (`escHtml`, `src/core/i18n.js:163-165`, re-exported `src/core/utils.js:15`) | One escaping table for the whole client (IN-02 rule in `src/core/i18n.js:160-161`). |
| Boot-refusal pattern | A new config-validation framework or inline route checks | The WR-04 gate shape at `server.js:17498-17504` + test shape `test/server-boot.test.mjs:51-81` | House pattern: `logError` lines naming variables + `process.exit(1)` before `listen`; already pinned and understood. |
| Browser-module test harness | A fake re-implementation of `helpers.js` | The real module import harness from `test/i18n-search.test.mjs:20-53` (`virtual-icons-loader.mjs` + global stubs) | Tests the shipped code, not a copy (`test/i18n-search.test.mjs:15-18`). |
| Doc-PUT client for tests | Hand-rolled fetch + cookie management | `login` + `client` from `test/helpers/server.mjs:200-228` and the `docPutAs` pattern (`test/client-surfaces.test.mjs:29-38`) | Cookie jar, JSON helpers, readiness gate already handled. |
| OIDC discovery in tests | Real network fetch to an issuer | Tenant-selector (Entra) mode for the local authorize-URL assertion, or `startMockIdp` (`test/helpers/oidc-idp.mjs`) | `buildAuthUrl` for generic mode calls `ensureDisco()` (`oidc.js:613`), which needs a reachable `.well-known`; Entra mode needs no network. |

## Existing Pins / Claims Requiring Update

| Location | Current content (read this session) | Action |
|----------|--------------------------------------|--------|
| `test/oidc-sso.test.mjs:38-45`, `:134-136`, `:416`, `:563-569`, `:709-710`, `:885-887`, `:908-912`, `:941-942`, `:973+`, `:992+`, `:1025+`, `:1057+`, `:1078+`, `:1127+`, `:1208-1211` (`FSV_ENV`), `:1280`, `:1327`, `:1371`, `:1408` | OIDC-enabled `startServer` envs without `APP_URL` | Add `APP_URL: 'https://app.test'` to every OIDC-enabled env block and to `FSV_ENV` (`:1208-1211`). Rows with `env: {}` (`:907`, `:940`) and `GATING_ROWS` (`:846-852`) are OIDC-disabled → leave untouched. Verify each `startServer` call individually (some at `:973+`/`:992+`/`:1025+`/`:1057+`/`:1078+`/`:1127+` are SSO-only config rows — add `APP_URL` wherever `OIDC_ENABLED: 'true'` is present). |
| `test/oidc-sso.test.mjs:70` | ``assert.equal(q.get('redirect_uri'), `${server.base}/api/auth/oidc/callback`);`` | Update to the fixed `APP_URL` value (`'https://app.test/api/auth/oidc/callback'`), or derive `APP_URL` from a pre-allocated `freePort()` + `startServer({ port })`. |
| `test/domain-admission-sso.test.mjs:53` | `const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer });` | Add `APP_URL: 'https://app.test'` to the helper (covers every `startServer` call in the file, lines 70-567). |
| `test/groups-sso.test.mjs:47`, `:55-63` | `oidcEnv` and `oidcEntraEnv` helpers have no `APP_URL` | Add `APP_URL: 'https://app.test'` to both helpers (covers `:69`, `:147`, `:216`, `:392`, `:428`, `:459`, `:568`, `:1535`, `:1542`, `:1555`). |
| `test/oidc-config.test.mjs`, `test/oidc-byte-pin.test.mjs` | Unit tests of `createOidc` directly, no server boot; fixed `https://app.example.com` redirect_uri in the golden | No change — not affected by the boot gate. |
| `test/oidc-docs.test.mjs` | Pins `docs/DEPLOY.md` §5 and `.env.example` OIDC comments: activation block at `:179-190` (`.env.example` regex `:247-252`), mode-selection comment `:253-254`, pkce default `:254`, `_FILE` variants `:255-257`, `0600` note `:258`, boot-refusal note `:259`, stale-comment negative `:260-264`, issuer examples `:265-275`; DEPLOY pins for three-mode framing, ambiguity refusals, per-mode checklists, env matrix, PKCE rationale, AADSTS table, rotation, generic-section rules/limits/quirk, recipe six-lead shape (`:362-369`), trailing-slash note (`:387-392`) | Do not reword any pinned text; only append/extend the `APP_URL` paragraphs at `.env.example:13-19`, `.env.example:194-195`, `docs/DEPLOY.md:331-341`, `docs/DEPLOY.md:667-670`. Re-run `node --test test/oidc-docs.test.mjs` after edits. |
| `test/wiki-validation-134.test.mjs:210-229` | `OIDC_VARS` derived from `DEPLOY.md`; every wiki `deploy-sso-oidc` (EN/FR) must contain all of them and no invented `OIDC_*`; `:231-242` AADSTS codes + `client_assertion` + `x5t#S256` + rotation wording | Editing `DEPLOY.md` without adding a new `OIDC_*` name is safe; add `APP_URL` prose to both wiki pages and keep parity; re-run the suite. |
| `test/wiki-phase-gate.test.mjs:550-561`, `:565-620` | SSO pages fence phrases (EN/FR) and mode-in-UI probes | Keep the fence sentences verbatim when editing the SSO pages. |
| `test/notif-email-link.test.mjs:68-74` | Pins `if (MAILER.enabled && !APP_URL)` present and `notification`/`invitation` within the following 800 chars | Place the new OIDC gate **after** the WR-04 block; do not edit the WR-04 block. |
| `test/server-boot.test.mjs:47-97` | WR-04 boot gate test + positive control (`/api/config` `data.url === 'https://projects.example.net'`) | Leave untouched; mirror its shape for the new NV8 test. |
| `test/i18n-shell.test.mjs:355-356` | `assert.equal(a, 634, 'data-a sites')` / `assert.equal(v, 96, 'data-v sites')` | No new `data-a`/`data-v` markup in this phase. |
| `test/i18n-ui-helpers.test.mjs:188-194` | `scanSource(src, file)` must return `[]` for `helpers.js` (and three other helper files) | Keep the `av()` edit literal-clean (hex fallback exempt per `scripts/i18n-scan.mjs:654`, `:656`). Re-run the suite (also `test/i18n-shell.test.mjs:324-330` scans the wave files including `src/ui/helpers.js`). |
| `test/settings-tz.test.mjs:80-91` | Fixture seeds `c: ['#5A67D8', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5F6'][i % 6],` (`:86` — 5-hex typo `'#8B5F6'`) | **Observation only, do not fix:** the new server read normaliser will heal this fixture value on read; no assertion in this suite asserts on `c` (checked). Note in SUMMARY as healed incidental. |
| `docs/DEPLOY.md:187` | Sample env line `APP_URL=` (in the quickstart block) | Optionally add an inline comment; no test pins it. |
| `docker-compose.yml:50`, `:92` | `APP_URL: ${APP_URL:-}`, `OIDC_ENABLED: ${OIDC_ENABLED:-false}` | No change required; compose already forwards both. |

**Other observations from research (out of scope — log, do not fix):**

- **Non-admin member edits are discarded by `docFromClient`:** `server.js:6042-6043` replaces `next.data.members` with `storedMembers` for roles below admin; only the self-tz carve-out (`:6088-6091`) is re-applied. The client profile avatar-colour picker `A.avColor` (`src/actions/actions.js:3732-3736`) writes `me().c` and saves, so for non-admins the colour likely never persists server-side (pre-existing contract, D-09/D-10; NV3 does not require changing it).
- **Adjacent raw team-colour sinks:** the audit/summary flagged `src/pages/members.js:167,184` interpolating team `tm.c` raw in `style="--c:${tm.c}"` (team colour validation is absent server-side). Not part of NV3's member-avatar fingerprint — record as a follow-up observation, do not touch.
- **`test/release-identity.test.mjs` pre-existing failure** (CHANGELOG link test) and the deferred `mcp.js writeDoc` revision observation (`.planning/STATE.md:108`, `:211`) — unrelated, leave alone.

## Common Pitfalls

### Pitfall 1: Injecting `c` into members that omit it breaks unrelated `deepEqual` fixtures
**What goes wrong:** A naive normaliser that sets `m.c = fallback` for every member adds a field to seeded fixtures that omit `c` (e.g. `test/self-visibility.test.mjs:70-74` has `{ id: 'm_admin', name: 'Andy Admin', role: 'admin' }` with no `c`), and any assertion comparing stored/served member objects byte-for-byte starts failing.
**Why it happens:** Fixtures predate the palette invariant; JSON deep-equality is sensitive to added keys.
**How to avoid:** Only rewrite `c` when it is **present** and fails the hex invariant (`'c' in m && !isHexColor(m.c)`); absence passes through and `av()` falls back client-side. (Member profiles created by `memberProfile` always carry a palette hex at `server.js:7459`.)
**Warning signs:** Full-gate failures in suites asserting `deepEqual` on `members` / whole doc snapshots.

### Pitfall 2: Normalising only at the read funnel leaves stored docs poisoned
**What goes wrong:** GET heals the served copy, but the stored row still carries the payload; exports/MCP or a later write path reading the raw row could still expose it, and a rollback/older server would serve it again.
**Why it happens:** `normalizeDoc` mutates the parsed copy; `docFromClient` writes the stored doc.
**How to avoid:** Normalise in **both** `normalizeDoc` (read) and `docFromClient` (write), mirroring the D-30 read/write-strip discipline (`server.js:6092-6095`). The next ordinary PUT persists the healed value.
**Warning signs:** Read test passes but stored-doc assertion still shows the payload.

### Pitfall 3: Applying the write normaliser before the role gates misses the non-admin stored-roster branch
**What goes wrong:** If you normalise incoming members only, a non-admin PUT replaces `next.data.members = storedMembers` (`server.js:6043`) afterwards, re-introducing a pre-poisoned stored `c` into `next`.
**Why it happens:** `docFromClient` has three member branches plus the post-gate self-tz carve-out.
**How to avoid:** Call the normaliser **after** the role gates and the self-tz carve-out (between `server.js:6091` and `:6115`).
**Warning signs:** Admin write test passes, non-admin PUT with pre-poisoned DB re-persists the payload.

### Pitfall 4: New English literals or markup in `helpers.js` trip i18n pins
**What goes wrong:** `test/i18n-ui-helpers.test.mjs:188-194` asserts `scanSource(src, 'src/ui/helpers.js')` returns `[]`; `test/i18n-shell.test.mjs:355-356` asserts exact tree-wide `data-a`/`data-v` counts and `:324-330` scans the wave files.
**Why it happens:** Comments are fine, but string literals that look like UI text (or new `data-a`/`data-v` attributes) are counted/scanned.
**How to avoid:** Use only regex + hex fallback literals (exempt via `scripts/i18n-scan.mjs:654-656`); no new attributes. Run both test files.

### Pitfall 5: Adding a new `fail()` error code triggers the error-catalogue × 5-locale pin
**What goes wrong:** If the member-colour fix rejects with a new error code, `test/error-codes.test.mjs` (and the locale catalogue pins) fail because every `err.<code>` must exist in all locales.
**How to avoid:** Use normalisation (no error code). If rejection is ever chosen instead, reuse the existing `invalidColor` code (`server.js:14639`) — but normalisation is recommended (see Alternatives).
**Warning signs:** `error-codes` suite failures listing the new code across `fr`, `es`, `de`, `pt` (or whichever locales the catalogue carries).

### Pitfall 6: Boot gate ordering versus the WR-04 pin and `listen`
**What goes wrong:** Editing the WR-04 block's text or placing the OIDC gate inside its 800-char window (or after `server.listen`) either breaks `test/notif-email-link.test.mjs:68-74` or lets the listener open before exit.
**Why it happens:** `notif-email-link.test.mjs` slices 800 chars from `if (MAILER.enabled && !APP_URL)` and looks for `notification` and `invitation`; `server-boot.test.mjs:75` asserts exit 1 "before opening the listener".
**How to avoid:** Insert the new `if (OIDC.enabled && !APP_URL)` block **after** line 17504 (still well before `server.listen` at `:17553`); leave the WR-04 block byte-identical.

### Pitfall 7: Existing OIDC suites fail at boot once the gate lands
**What goes wrong:** Every `startServer` with an enabled OIDC config and no `APP_URL` (`test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`) rejects with "did not start" until `APP_URL` is added.
**Why it happens:** the gate fires before listen, so the harness readiness poll sees the child exit.
**How to avoid:** Update the three suites in the same plan/wave as the gate (see Existing Pins table). Do not special-case the gate for test env; do not add `APP_URL` to `BASE_ENV`.
**Warning signs:** `child exited with code 1 (bind failure or boot error)` in harness error output for those suites.

### Pitfall 8: `Host` header cannot be forged with plain `fetch` (undici)
**What goes wrong:** A test trying `fetch(url, { headers: { host: 'evil.example' } })` may not actually override the `Host` header (forbidden header), so the "forged Host is ignored" assertion passes vacuously.
**Why it happens:** Fetch spec forbids setting `Host`; undici sends the connection's host.
**How to avoid:** For the forged-Host leg use `node:http` (`http.request({ host: '127.0.0.1', port, path: '/api/auth/oidc/start', headers: { Host: 'evil.example' } })`) or exercise `TRUST_PROXY: 'true'` + `X-Forwarded-Host: evil.example` (allowed header) which `publicBase` honours (`server.js:7644-7653`). Assert positively that the redirect_uri equals `${APP_URL}/api/auth/oidc/callback` and does not contain the forged host.

### Pitfall 9: Generic OIDC mode makes the NV8 positive control hit the network
**What goes wrong:** Booting with `OIDC_ISSUER_URL` and hitting `/api/auth/oidc/start` calls `ensureDisco()` (`oidc.js:613`) to fetch `.well-known/openid-configuration`; without a mock IdP that fails or times out.
**How to avoid:** Use tenant-selector (Entra) mode (`OIDC_TENANT_ID: 't-1'`, `OIDC_CLIENT_ID: 'cid'`, `OIDC_ENABLED: 'true'`) for the boot-gate positive control — `buildAuthUrl` builds `${issuer}/oauth2/v2.0/authorize` locally (`oidc.js:613`) with no discovery fetch; or use `startMockIdp` from `test/helpers/oidc-idp.mjs`.

### Pitfall 10: Docs edits break pinned SSO/wiki fences
**What goes wrong:** Rewrapping `.env.example`'s OIDC comment block, changing §5 pinned headings/sentences, adding a new `OIDC_*` name, or touching the wiki fence phrases fails doc-pin suites (`test/oidc-docs.test.mjs`, `test/wiki-validation-134.test.mjs:210-242`, `test/wiki-phase-gate.test.mjs:550-620`).
**How to avoid:** Extend only the four `APP_URL`/redirect paragraphs listed above, add `APP_URL` (not `OIDC_*`) prose to both wiki SSO pages, and re-run the three doc suites.

## Code Examples

Verified patterns from this repository (read this session):

### NV3 — normaliser + funnel wiring (target shape)

```js
/* server.js — place near normalizeDoc / resolveTz funnel helpers */
const MEMBER_COLOR_FALLBACK = '#6B7280';
const isHexColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/* Rewrite a present-but-invalid `c` only; absence rides through untouched
   (fixtures that omit `c` stay byte-stable; av() falls back client-side). */
function normalizeMemberColors(members) {
  if (!Array.isArray(members)) return;
  for (const m of members) {
    if (m && typeof m === 'object' && 'c' in m && !isHexColor(m.c)) m.c = MEMBER_COLOR_FALLBACK;
  }
}
```

```js
/* server.js — normalizeDoc (read funnel), after the notifPrefs strip and before
   normalizeAssigneesData (around server.js:1703-1717) */
normalizeMemberColors(out.data.members);
```

```js
/* server.js — docFromClient (write funnel), after the self-tz carve-out block
   (server.js:6091) and before normalizeProjects(next) (server.js:6115) */
normalizeMemberColors(next.data.members);
```

```js
/* src/ui/helpers.js — av() (source: src/ui/helpers.js:8-17, existing imports line 2) */
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export function av(id, cls = '', tip = true) {
  const m = mem(id);
  if (!m) return `<span class="av empty ${cls}" ${tip ? `data-tip="${t('common.unassigned')}"` : ''}>${ic('user', 11)}</span>`;
  const ini = m.name
    .split(' ')
    .map(x => x[0])
    .join('')
    .slice(0, 2);
  const c = HEX_COLOR.test(String(m.c ?? '')) ? m.c : '#6B7280';
  return `<span class="av ${cls}" style="--c:${c}" ${tip ? `data-tip="${esc(m.name)}"` : ''} aria-label="${esc(m.name)}">${esc(ini)}</span>`;
}
```

### NV3 — test client/server skeleton (patterns from `test/client-surfaces.test.mjs` + `test/i18n-search.test.mjs`)

```js
/* test/nv3-member-color.test.mjs (shape) */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';
import { ADMIN, login, startServer, withDb } from './helpers/server.mjs';
import { ROOT } from './helpers/server.mjs';

register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, addEventListener: () => {}, body: {}, title: '' };
Object.defineProperty(globalThis, 'navigator', { value: { platform: 'Linux', userAgent: 'node' }, configurable: true, writable: true });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};
const store = await import('../src/core/store.js');
const { av } = await import('../src/ui/helpers.js');

const PAYLOAD = 'red"><img src=x onerror=window.__xss=1>';

test('NV3 server write: admin doc PUT with malicious member c stores a safe hex colour', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(s.status, 200);
    const get = await s.client.get('/api/workspaces/acme');
    assert.equal(get.status, 200);
    /* GET /api/workspaces/:slug spreads workspacePayload (id at server.js:1633) + revision + doc (server.js:14428-14433) */
    const doc = JSON.parse(JSON.stringify(get.data.doc));
    const m = doc.data.members[0];
    m.c = PAYLOAD;
    const put = await s.client.put('/api/workspaces/acme', { revision: get.data.revision, doc });
    assert.equal(put.status, 200);
    const stored = withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(get.data.id));
    const storedDoc = JSON.parse(stored.doc);
    assert.match(storedDoc.data.members[0].c, /^#[0-9a-f]{6}$/i, 'stored member colour is normalised to 6-hex');
    assert.ok(!JSON.stringify(storedDoc).includes('onerror'), 'payload never persisted');
    const served = await s.client.get('/api/workspaces/acme');
    assert.match(served.data.doc.data.members[0].c, /^#[0-9a-f]{6}$/i, 'served member colour is normalised');
  } finally {
    await server.stop();
  }
});

test('NV3 server read-heal: a pre-poisoned stored doc is healed on GET', async () => {
  const server = await startServer({});
  try {
    const s = await login(server.base, ADMIN.email, ADMIN.password);
    const get = await s.client.get('/api/workspaces/acme');
    const id = get.data.id;
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc, revision from workspaces where id = ?').get(id);
      const d = JSON.parse(row.doc);
      d.data.members[0].c = PAYLOAD;
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), id);
    });
    const served = await s.client.get('/api/workspaces/acme');
    assert.match(served.data.doc.data.members[0].c, /^#[0-9a-f]{6}$/i, 'read funnel heals the stored payload');
    assert.ok(!JSON.stringify(served.data.doc).includes('onerror'));
  } finally {
    await server.stop();
  }
});

test('NV3 client: av() never breaks out of style or injects markup', () => {
  store.S.data = { members: [{ id: 'm_x', name: 'Mallory Eve', c: PAYLOAD }] };
  const html = av('m_x');
  assert.match(html, /style="--c:#6B7280"/);
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('onerror='));
});
```

*(Planner note: the seeded operator's workspace membership role must be admin/owner for the write-path assertion to exercise the admin branch of `docFromClient` (`server.js:6044-6080`) — assert `get.data.role` is `Owner`/`Admin` or seed via `createVisibilityFixtureDb` like `test/client-surfaces.test.mjs:40-49` if the default operator is not admin.)*

### NV8 — boot gate (target shape) and test skeleton

```js
/* server.js — immediately after the WR-04 block (server.js:17504), before server.listen */
if (OIDC.enabled && !APP_URL) {
  logError('oidc: refusing to start — OIDC_ENABLED is set but APP_URL is empty.');
  logError(
    "The OIDC redirect_uri is built from APP_URL; without it a request Host or x-forwarded-host header could point the callback at an attacker's domain. Set APP_URL (e.g. https://projects.example.com) or disable OIDC.",
  );
  process.exit(1);
}
```

```js
/* test/nv8-oidc-redirect.test.mjs (shape) — mirror test/server-boot.test.mjs:51-97 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { test } from 'node:test';
import { ROOT, startServer } from './helpers/server.mjs';

const OIDC_BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

test('boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables', async () => {
  await assert.rejects(
    startServer({ env: { ...OIDC_BASE, APP_URL: undefined } }),
    /did not start|APP_URL/,
    'an OIDC-enabled boot without APP_URL must abort before listening',
  );
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'projects-oidc-gate-'));
  try {
    const result = spawnSync(process.execPath, ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '47193', DATA_DIR: dir, ...OIDC_BASE, APP_URL: '' },
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(result.status, 1, 'exits 1 before opening the listener');
    assert.match(result.stderr, /OIDC_ENABLED/, 'message names OIDC_ENABLED');
    assert.match(result.stderr, /APP_URL/, 'message names APP_URL');
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
});

test('positive control: APP_URL pins redirect_uri and ignores a forged x-forwarded-host', async () => {
  /* TRUST_PROXY=true so publicBase WOULD honour x-forwarded-host (server.js:7644-7653);
     APP_URL must still win (appBase = APP_URL || publicBase, server.js:7658-7660). */
  const server = await startServer({ env: { ...OIDC_BASE, APP_URL: 'https://app.test', TRUST_PROXY: 'true' } });
  try {
    const res = await fetch(`${server.base}/api/auth/oidc/start`, {
      redirect: 'manual',
      headers: { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' },
    });
    assert.equal(res.status, 302);
    const location = res.headers.get('location');
    const redirectUri = new URL(location).searchParams.get('redirect_uri');
    assert.equal(redirectUri, 'https://app.test/api/auth/oidc/callback');
    assert.ok(!location.includes('evil.example'));
  } finally {
    await server.stop();
  }
});
```

*(Planner note: Node fetch sends no `Origin` header by default, which mirrors the audit's non-browser-client path (`sameOrigin` returns true on absent Origin — `server.js:7721`). For a forged `Host` (not `x-forwarded-host`) leg, use `node:http` — `Host` is a forbidden header in fetch.)*

### RFC citation (redirect_uri exact match)

> "If the client registration included the full redirection URI, the authorization server MUST compare the two URIs using simple string comparison as defined in [RFC3986] Section 6.2.1." — RFC 6749 §3.1.2.3 (`[CITED: https://www.rfc-editor.org/rfc/rfc6749.txt]`, fetched this session)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Unvalidated member `c` in workspace doc; raw interpolation in `av()` (`src/ui/helpers.js:16`) | Server-side hex normalisation at read+write funnels + client `av()` validation/escaping | Phase 193 (this phase) | Stored XSS vector closed at both layers; stored docs self-heal on read and next write. |
| OIDC `redirect_uri` from `appBase(req)` without requiring `APP_URL` | Boot refusal when `OIDC.enabled && !APP_URL`; `APP_URL` documented mandatory under OIDC | Phase 193 (this phase) | redirect_uri is always pinned to operator config; matches the WR-04 email-link posture (`server.js:17498-17504`). |
| `APP_URL` optional unless `SMTP_HOST` set | `APP_URL` optional unless `SMTP_HOST` **or** `OIDC_ENABLED=true` | Phase 193 (this phase) | Operators enabling OIDC must set `APP_URL`; the bundled compose forwards it already (`docker-compose.yml:50`). |

**Deprecated/outdated:** none introduced.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A fail-closed boot refusal (`OIDC.enabled && !APP_URL` → exit 1) is the preferred NV8 resolution (vs route-level refusal or accepted-risk); operators currently running OIDC with `APP_URL` unset and correct host headers will need to set `APP_URL` after upgrade (breaking config change). | Summary / Pattern 2 / Alternatives | Existing OIDC deployments fail to start after upgrade until `APP_URL` is set; the boot message names both vars so remediation is clear, but docs/CHANGELOG should call it out. If the user prefers a soft route refusal, the boot gate design must be revisited. |
| A2 | Normalising an invalid present `c` to `'#6B7280'` (rather than 400-rejecting the PUT) satisfies NV3's "rejected or normalised" and is acceptable silently; the value matches the client's existing default (`src/actions/actions.js:2678`). | Pattern 1 / Alternatives | A scripted client sending a custom non-hex colour loses it silently (UI palette only emits 6-hex anyway); if a rejection contract is wanted, reuse existing `invalidColor` code and accept whole-PUT 400 semantics. |
| A3 | Docs scope is `.env.example` + `docs/DEPLOY.md` + EN/FR `deploy-sso-oidc.md`; other wiki pages (`deploy-quickstart.md`, `deploy-proxy-dns.md`, `deploy-troubleshooting-limits.md`) do not need edits for this fix. | Pattern 2 (docs) | Operators reading only quickstart/proxy pages may miss the new `APP_URL` requirement; low risk since the boot refusal is explicit and `deploy-sso-oidc.md` is the canonical SSO guide. |
| A4 | Adding a fixed `APP_URL: 'https://app.test'` to the existing OIDC suites does not perturb their assertions (verified no `data.url` assertions; mock IdP ignores `redirect_uri`; callbacks are navigated on `server.base`), with only `test/oidc-sso.test.mjs:70` needing an updated expected value. | Pattern 2 (tests) / Existing Pins | If a hidden assertion depends on `appBase(req)` returning `server.base`, that test fails after the env addition; fix by switching that suite (or the specific test) to the `freePort()` + `port` derived `APP_URL` strategy. |
| A5 | `updateDoc`-driven server member routes do not accept an arbitrary member `c` from clients (grep showed only `memberProfile` at `server.js:7459` seeds member `c`; no member-route `c:` assignment exists in `server.js`). | Pattern 1 | A server-side route that copies client-supplied `c` into a member would bypass the `docFromClient` write funnel; adding `normalizeMemberColors(doc.data.members)` inside `updateDoc` before serialising is a cheap belt-and-braces call the plan can include. |

**Re-verification at plan time:** the planner should re-read the current line numbers before writing task actions (HEAD `3eebb942`, clean tree at research time).

## Open Questions (RESOLVED)

1. **Should the client `av()` fallback be `'#6B7280'` or `var(--gray)`?** — RESOLVED: use `'#6B7280'` for both the server normaliser and the client fallback (adopted in 193-01), so healed members match the existing default member colour (`src/actions/actions.js:2678`).
   - What we know: the client default colour for members is `'#6B7280'` (`src/actions/actions.js:2678`); `avStack`'s overflow chip uses `var(--gray)` (`src/ui/helpers.js:35`).
   - What's unclear: purely cosmetic; either renders a valid CSS value with no breakout.
   - Recommendation: use `'#6B7280'` for both server normaliser and client fallback so healed members match the existing default member colour.
2. **Should the write funnel reject or normalise?** — RESOLVED: normalise to `#6B7280` at both `normalizeDoc` and `docFromClient` (adopted in 193-01); no new 400 rejection or `fail()` error code.
   - What we know: requirement permits either; normalisation mirrors `resolveTz` and avoids whole-PUT 400s (`server.js:14452-14454`); `invalidColor` exists if rejection is wanted.
   - Recommendation: normalise (A2). The red-first test asserts the stored/served value is a safe hex and the payload is absent — it fails on HEAD and passes after either fix; the test wording does not need to prescribe 400.
3. **Should `docFromClient` heal non-admin stored members at write time too?** — RESOLVED: yes — 193-01 places `normalizeMemberColors` after the role gates and self-tz carve-out so the stored-roster branch is healed too, and pins the non-admin/pre-poisoned path as an expansion assertion.
   - What we know: non-admin PUT copies `storedMembers` into `next.data.members` (`server.js:6042-6043`).
   - Recommendation: yes — placing the normaliser after the carve-out covers it; the plan's non-admin/pre-poisoned path is optional as an extra assertion.
4. **Is a wiki `deploy-sso-oidc` (EN+FR) edit required by the milestone loop?** — RESOLVED: yes — 193-03 updates both `docs/wiki/en/deploy-sso-oidc.md` and `docs/wiki/fr/deploy-sso-oidc.md` with EN/FR parity alongside `.env.example` and `docs/DEPLOY.md`.
   - What we know: AGENTS.md requires docs updated at phase end and wiki EN/FR parity; the wiki SSO page is the operator guide derived from DEPLOY §5 and has boot-validation prose (`docs/wiki/en/deploy-sso-oidc.md:66-79`).
   - Recommendation: update both pages; no test forces it, but docs parity is a project rule.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | server, `node:test` suites | ✓ | `v24.21.0` | — |
| npm | `npm test`, `lint`, `format:check`, `build` | ✓ | `11.19.0` | — |
| git | diff/commit/tag (commit handled by GSD; tag deferred to Phase 196) | ✓ | repo at `3eebb942` (main, clean) | — |
| External network / IdP | NV8 positive control | not needed if Entra tenant mode used | — | Use `OIDC_TENANT_ID` mode (no discovery fetch) or `startMockIdp` (`test/helpers/oidc-idp.mjs`) |
| Docker | none | not required by this phase | — | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

`workflow.nyquist_validation` is absent from `.planning/config.json` (read lines 1-30; `workflow` has `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout` only) → treat as enabled.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (Node `v24.21.0`) |
| Config file | none — script `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json`) |
| Quick run command | `node --test test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs` |
| Full suite command | `npm test` (plus `npm run lint`, `npm run format:check`, `npm run build`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| NV3 | Admin doc PUT with malicious member `c` stores/serves a safe hex colour; payload absent from stored doc | integration (real server + SQLite) | `node --test test/nv3-member-color.test.mjs` | ❌ Wave 0 |
| NV3 | Pre-poisoned stored doc is healed on GET (read funnel) | integration (raw DB seed + GET) | `node --test test/nv3-member-color.test.mjs` | ❌ Wave 0 |
| NV3 | Client `av()` emits no attribute breakout/markup for malicious `c` and escapes initials | unit (real browser module import) | `node --test test/nv3-member-color.test.mjs` | ❌ Wave 0 |
| NV8 | `OIDC_ENABLED=true` without `APP_URL` refuses boot (exit 1, stderr names both vars) | integration (spawnSync + harness reject) | `node --test test/nv8-oidc-redirect.test.mjs` | ❌ Wave 0 |
| NV8 | With `APP_URL` set, forged `Host`/`x-forwarded-host` does not appear in authorize `redirect_uri` | integration (real server, Entra tenant mode) | `node --test test/nv8-oidc-redirect.test.mjs` | ❌ Wave 0 |
| NV8 | Existing OIDC flows stay green with `APP_URL` set | integration (existing suites) | `node --test test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs` | ✅ (update env) |
| NV3/NV8 docs fidelity | `.env.example` + `DEPLOY.md` + wiki pins still pass after docs edits | doc pins | `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/notif-email-link.test.mjs` | ✅ |
| NV3/NV8 i18n pins | `helpers.js` stays i18n-clean; no new `data-a`/`data-v` sites | unit pins | `node --test test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs` | ✅ |
| NV3/NV8 full gate | All suites + lint + format + build exit 0 (1 known pre-existing `test/release-identity.test.mjs` failure noted) | full gate | `npm test && npm run lint && npm run format:check && npm run build` | ✅ |

### Sampling Rate
- **Per task commit:** the focused named test file(s) for the task (`node --test test/nv3-member-color.test.mjs` / `node --test test/nv8-oidc-redirect.test.mjs`) plus any touched existing suite.
- **Per wave merge:** `node --test test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/oidc-docs.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/notif-email-link.test.mjs`.
- **Phase gate:** full `npm test`, `npm run lint`, `npm run format:check`, `npm run build` green before `/gsd-verify-work` (baseline at HEAD: `npm test` 3871 tests / 3829 pass / 1 pre-existing fail `test/release-identity.test.mjs` / 41 skipped — per `.planning/STATE.md:116`).

### Wave 0 Gaps
- [ ] `test/nv3-member-color.test.mjs` — covers NV3 server write, server read-heal and client `av()` assertions (must be RED on HEAD).
- [ ] `test/nv8-oidc-redirect.test.mjs` — covers NV8 boot refusal + forged-host positive control (must be RED on HEAD).
- [ ] Existing OIDC suites (`test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`) need `APP_URL` in their env helpers in the same wave as the boot gate (not a new framework — just env additions).
- [ ] No framework install needed; no shared fixture changes expected.

## Security Domain

`security_enforcement` is not disabled in `.planning/config.json` → enabled.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | OIDC start/callback flow untouched except the redirect_uri source; boot gate forces `APP_URL` before OIDC is served (`server.js:17498-17504` precedent; new gate). No session/auth logic changes. |
| V3 Session Management | yes | Flow cookie (`OIDC_FLOW_COOKIE`, HttpOnly; SameSite=Lax; Secure under https — `server.js:8301-8302`) and session cookies unchanged; redirect_uri pinned so the code/flow binding cannot be steered by a forged Host. |
| V4 Access Control | yes | `docFromClient` role gates unchanged (`server.js:6042-6043`); member colour normalisation runs after them, so non-admin write restrictions still hold. |
| V5 Input Validation (incl. Output Encoding) | yes | Server member colour constrained to `/^#[0-9a-f]{6}$/i` with fallback at read+write; client `av()` validates `m.c` before attribute interpolation and escapes `ini` via `esc()` (`src/core/i18n.js:163-165`). `APP_URL` pinned base replaces request-derived redirect_uri. |
| V6 Cryptography | no | No changes to PKCE, state hashing (`sha256`, `timingSafeHex`), JWT verification or token exchange crypto. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Stored XSS via member colour breaking out of `style="--c:${m.c}"` (`src/ui/helpers.js:16`), auto-executing `<img onerror=…>` through `innerHTML` | Tampering (stored data), Elevation of Privilege / Spoofing (script execution in a co-member's session) | Server normalises `members[].c` to 6-hex at read and write (`normalizeDoc` + `docFromClient`); client `av()` validates the hex before interpolation and escapes `ini`; both layers tested. |
| Attribute breakout via unescaped initials `ini` in element text/attributes | Tampering / XSS | Wrap `ini` in `esc()` (single escaping table `src/core/i18n.js:163-165`). |
| OIDC `redirect_uri` poisoning via forged `Host` / `x-forwarded-host` when `APP_URL` unset (`server.js:8287`, `:7658-7660`) | Spoofing / Tampering (authorize redirect to attacker-controlled origin; possible code interception if IdP allowlist is loose) | Fail-closed boot refusal when `OIDC_ENABLED` is active and `APP_URL` empty; when set, `appBase` returns `APP_URL` and ignores request headers (`server.js:7658-7660`). RFC 6749 §3.1.2.3 simple-string comparison means the registered URI must match exactly. |
| Host header poisoning of emailed links (already mitigated by WR-04) | Spoofing | Existing `MAILER.enabled && !APP_URL` gate (`server.js:17498-17504`) — left intact, pinned by `test/notif-email-link.test.mjs:68-74`. |
| Open redirect via `errorRedirect` / redirect target from request | Tampering | Existing callback uses a fixed `/login?sso=error` (`server.js:8311-8315`); untouched. |

## Sources

### Primary (HIGH confidence — in-repo, read verbatim with the Read tool this session)
- `src/ui/helpers.js:1-40` (av sink `:16`, `ini` `:11-15`, `avStack` `:23-38`)
- `src/core/i18n.js:160-165` (`escHtml`), `src/core/utils.js:12-15` (re-export)
- `src/core/store.js:98-137`, `:386-401` (`applyDoc`), `:490-499` (`mem`, `D`)
- `src/actions/actions.js:2665-2690` (`refreshMembers` default `'#6B7280'`), `:3728-3743` (`A.avColor`)
- `src/pages/settings.js:622-633` (avatar colour palette)
- `server.js:248-259` (`APP_URL`, `TRUST_PROXY`), `:3524-3533` (`resolveTz` import), `:455` (`OIDC`), `:1670-1739` (`normalizeDoc`), `:2173-2235` (`mergeClientDoc`), `:3905-3934` (`docForClient`), `:6013-6122` (`docFromClient`), `:6236-6285` (`syncProfiles`), `:6326-6357` (`updateDoc`), `:6778-6791` (legacy ws colour heal), `:7444-7468` (`memberProfile`), `:7640-7667` (`proto`/`publicBase`/`appBase`), `:7719-7740` (`sameOrigin`), `:8240-8270` (`/api/config`), `:8275-8346` (OIDC start/callback), `:14425-14504` (GET/PUT workspace doc), `:14634-14645` (workspace colour validation), `:17440-17610` (`main()` tail, WR-04 gate, `server.listen`)
- `oidc.js:610-651` (`buildAuthUrl`, `exchangeCode`)
- `scripts/i18n-scan.mjs:642-665` (machine lexical exemptions `#`/6-hex)
- `test/helpers/server.mjs:1-139`, `:220-243` (`ADMIN`, `BASE_ENV`, `freePort`, `startServer`, `login`), `test/helpers/oidc-idp.mjs:200-222` (no `redirect_uri` validation)
- `test/server-boot.test.mjs:1-97` (WR-04 pattern), `test/notif-email-link.test.mjs:58-81` (MAILER guard pin)
- `test/oidc-sso.test.mjs:28-82`, `:132-166`, `:840-905`, `:1203-1242`, `:1248-1270`
- `test/domain-admission-sso.test.mjs:40-80`, `test/groups-sso.test.mjs:38-70`
- `test/oidc-docs.test.mjs:1-393` (pins)
- `test/wiki-validation-134.test.mjs:205-330` (SSO wiki env/AADSTS pins, WIKI-16), `test/wiki-phase-gate.test.mjs:544-626` (fence + zero-deps pin)
- `test/i18n-search.test.mjs:1-62` (browser module harness), `test/i18n-ui-helpers.test.mjs:170-199`, `test/i18n-shell.test.mjs:344-365`
- `test/client-surfaces.test.mjs:1-80` (doc-PUT helper pattern), `test/settings-tz.test.mjs:80-92` (fixture `c` typo `:86`)
- `.env.example:10-23`, `:176-203`; `docs/DEPLOY.md:328-345`, `:655-675`; `docs/wiki/en/deploy-sso-oidc.md:35-119`; `docs/wiki/fr/deploy-sso-oidc.md:35-60`
- `.planning/REQUIREMENTS.md:18-31`, `.planning/ROADMAP.md:72-101`, `.planning/STATE.md:108-127`, `.planning/config.json:1-30`
- `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md:81-120` (NV3), `:279-317` (NV8) — read-only evidence
- `docker-compose.yml:50`, `:92-97` (`APP_URL`/`OIDC_*` pass-through, grepped)

### Secondary (MEDIUM confidence — external fetched this session)
- `[CITED: https://www.rfc-editor.org/rfc/rfc6749.txt]` — RFC 6749 §3.1.2.3 simple string comparison of `redirect_uri` (lines 1138-1140 of the text fetched via `curl` this session).

### Tertiary (LOW confidence)
- none.

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — no new packages; Node 24/npm 11 versions checked this session; existing scripts/config read from `package.json`.
- Architecture: **HIGH** — both data flows traced end-to-end from source lines read verbatim this session (write funnel, read funnel, sink; boot gate, start route, callback exchange).
- Pitfalls: **HIGH** — each pitfall corresponds to a concrete pin or branch read in source/tests this session; design-choice risks are in the Assumptions Log.

**Research date:** 2026-12-18
**Valid until:** 2026-12-25 (7 days — branch is active; line numbers will drift as Phases 193-196 land; planner should re-read cited line ranges before writing task actions).

