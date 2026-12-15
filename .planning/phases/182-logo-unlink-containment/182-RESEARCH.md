# Phase 182: Logo Unlink Containment — Research

**Researched:** 2026-12-14
**Domain:** Zero-dependency Node HTTP server (`server.js`) — client-writable `logo.file` vs. `LOGOS_DIR` confinement at four `fs.unlink` sites
**Confidence:** HIGH — every claim below was read out of the live tree this session with `Read`/`sed` at the cited lines. No external packages, no web sources. `LOGOS_DIR` def, all four unlink sites, the doc-PUT funnel, and the containment helpers were read verbatim; quoted lines are exact.
**Requirement:** SEC-05 · findings `server.js:handleLogoDelete.logo-unlink-uncontained` + `projects-studio/server.js:logo-file-unlink-path-injection`

---

<user_constraints>
## User Constraints (from CONTEXT.md)

No `*-CONTEXT.md` exists in `.planning/phases/182-logo-unlink-containment/` (directory verified empty this session). The locked decisions are the ROADMAP §182 goal + SC1–SC4 and REQUIREMENTS.md SEC-05, quoted here:

### Locked Decisions (from ROADMAP.md § Phase 182)

- One contained resolver shared by every consumer; no client-writable `logo.file` value can make the server unlink a path outside `LOGOS_DIR` at any of the four unlink sites.
- SC1: a sentinel outside `logos/` survives the logo delete, a logo replace, the owner workspace deletion and the operator governance delete, when a member plants a `../`-style `logo.file` through a doc PUT.
- SC2: normal logo lifecycle unchanged — upload serves, delete removes the blob inside `LOGOS_DIR`, replace cleans the previous blob, both deletion paths clean up their workspace logo.
- SC3: a client doc-PUT can no longer introduce or re-point `data.logo` — the stored logo is server-owned on the write path (only the logo routes write it).
- SC4: a named regression test fails against the pre-fix unlink sites and passes post-fix.

### the agent's Discretion

- Resolver shape (regex shape-gate vs join+dirname containment vs both), its name and signature.
- Whether the GET route's existing dirname check is unified onto the same resolver.
- Exact plan split (research recommends the 180 two-wave shape below).

### Deferred Ideas (OUT OF SCOPE)

- Phase 183 (restore read-path containment) — separate phase, already planned in ROADMAP.
- The audit's other SEC findings; only SEC-05 is in scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SEC-05 | No `logo.file` value can make the server unlink a path outside `LOGOS_DIR` at any unlink site (delete route, upload replace, workspace deletion, governance delete) | The four site locations with line evidence (§Finding), the doc-PUT injection path (§Finding 2), the resolver design (§Pattern 1), the SC3 pin requirement (§Pitfall 1), the red/green replay recipe (§Validation Architecture) |
</phase_requirements>

## Summary

The defect is again a **missing predicate at the consumption seam**, exactly like Phase 180 — but spread over **four** unlink sites instead of two copy sites. Logo file names are server-generated (`uid()` at `server.js:15612`), so blobs written by the upload route are safe by construction. The hole is the **stored document**: `data.logo` rides the workspace `doc` JSON column, and the client doc-PUT funnel (`PUT /api/workspaces/:slug`, `server.js:13574`) accepts a whole-document object whose `data.logo` is **never stripped, pinned, or validated** — `mergeClientDoc` (`server.js:2103`) deep-clones the incoming doc wholesale (`const next = ... JSON.parse(JSON.stringify(incoming))`), and `docFromClient` (`server.js:5527`) pins `members`, `plan`, `sessions`, `tfa`, `notifPrefs`… but never touches `data.logo`. Any workspace **member** (the PUT is gated `'member'`, `server.js:13575`) can plant `data.logo = { file: '../../victim', ext: 'png', uploaded_at: 1 }`, and `docLogo()` (`server.js:15589-15594`) then hands that raw string to four unchecked `fs.unlink(path.join(LOGOS_DIR, logo.file))` calls.

I verified each site and its flow this session:

| # | Site | Capture | Unlink | Gating today |
|---|------|---------|--------|--------------|
| 1 | Delete route `handleLogoDelete` | `docLogo(ctx.ws)` `server.js:15678` | `fs.unlink(path.join(LOGOS_DIR, logo.file), () => {})` **`server.js:15683`** | none (admin role gate only) |
| 2 | Upload replace `handleLogoUpload` | `previous = docLogo(ctx.ws)?.file` `server.js:15621` | `if (previous) fs.unlink(path.join(LOGOS_DIR, previous), () => {})` **`server.js:15626`** | none |
| 3 | Owner workspace `DELETE /api/workspaces/:slug` | `deletedLogo = docLogo(ctx.ws)?.file` `server.js:13762` | `if (deletedLogo) fs.unlink(path.join(LOGOS_DIR, deletedLogo), () => {})` **`server.js:13765`** | none (owner gate) |
| 4 | Governance delete `POST /api/auth/operator/workspaces/:id/delete` (route match `server.js:10171`) | `deletedLogo = docLogo(ws)?.file` `server.js:10236` | `if (deletedLogo) fs.unlink(path.join(LOGOS_DIR, deletedLogo), () => {})` **`server.js:10287`** | none (operator gate) |

The GET/serve route **is already contained** — `path.dirname(file) !== LOGOS_DIR` at `server.js:15643-15644` blocks `..` and absolute forms — which is both a reusable in-file precedent and an inconsistency: the read path defends, the four write (unlink) paths do not. There is also an in-file shape-gated unlink precedent for the files/ system: the doc-PUT file diff unlinks only ids matching `/^[A-Za-z0-9_-]+$/` (`server.js:13702`).

**Primary recommendation:** add one module-private `containedLogoPath(file)` beside `docLogo`/`logoShape` (server.js:15589-15601) that returns the absolute path **only** when `file` is a flat uid shape (reuse the house single-allow-list regex family, `export/restore.js:86-87` pattern: `/^[A-Za-z0-9_-]{1,64}$/`) AND `path.dirname(path.join(LOGOS_DIR, file)) === LOGOS_DIR`, returning `null` otherwise; call it at all four unlink sites (skip the unlink when null). In the same pass, close the injection at its source: pin `next.data.logo = stored?.data?.logo` in `docFromClient` (the members-pinning precedent at `server.js:5576-5607`) so a client PUT can neither introduce nor re-point it — **pin, never just strip** (§Pitfall 1: stripping alone would let ordinary syncs wipe legitimately uploaded logos, breaking SC2).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Decide whether a stored `logo.file` is admissible for unlinking | API/Backend — `server.js` logo module | — | The server is the only component that holds the stored doc and computes the unlink path |
| Preventing client introduction of `data.logo` | API/Backend — doc-PUT funnel (`docFromClient`/`mergeClientDoc`) | — | SC3's server-ownership contract lives on the write path, not the client |
| Logo upload/serve/delete routes | API/Backend — `server.js:15603-15685` | — | Already role-gated (admin); only the unlink containment changes |
| Workspace deletion cleanup (owner + governance) | API/Backend — the two delete routes | — | Unchanged semantics; contained unlink |
| Regression pins and the SC4 replay | Test suite (`test/`) + recorded transcript | — | 180's two-wave pattern: pins in Wave 1, replay in Wave 2 |

## Standard Stack

**No new packages, no new modules, no DDL.** Zero-dependency house standard; the change is one resolver + four call-site edits + one doc-PUT pin, all inside `server.js`. Node >= 24 (`package.json:29`), test runner is `node --test` (`package.json:21`).

## Package Legitimacy Audit

Not applicable — this phase installs no external packages.

## Architecture Patterns

### System Architecture Diagram

```
Client PUT /api/workspaces/:slug { revision, doc }
        │  (member gate, server.js:13574-13581)
        ▼
docFromClient (server.js:5527) ── mergeClientDoc deep-clones incoming WHOLESALE
        │                        data.logo: NOT stripped, NOT pinned   ← injection seam (SC3)
        ▼
workspaces.doc column (data.logo = { ext, file, uploaded_at })
        │
        ├─► docLogo(ws) server.js:15589-15594 → logo.file (raw string)
        │        │
        │        ├─► [1] handleLogoDelete        unlink @ 15683  ← UNCONTAINED
        │        ├─► [2] handleLogoUpload replace unlink @ 15626  ← UNCONTAINED
        │        ├─► [3] owner WS DELETE         unlink @ 13765  ← UNCONTAINED
        │        └─► [4] governance delete       unlink @ 10287  ← UNCONTAINED
        │
        └─► GET /w/:slug/logo — dirname-contained @ 15643-15644  (already safe)

Fix: docFromClient pins data.logo (SC3)  +  containedLogoPath() gate at [1]-[4] (SC1)
```

### Recommended Project Structure

No new files. Edits confined to:
```
server.js
├── ~15589-15601   docLogo / logoShape  → add containedLogoPath() beside them
├── 5527-5625      docFromClient        → pin next.data.logo (SC3)
├── 15683 / 15626 / 13765 / 10287    → route every unlink through the resolver
└── test/workspace-logo.test.mjs   → SC1/SC2/SC4 pins (new test file acceptable too)
```

### Pattern 1: The single structural gate (Phase 180 mirror)

**What:** One predicate beside the existing logo helpers, returning a contained path or `null`; every unlink consumer inherits containment by construction (180's D-06 "fewer mechanisms" posture).

**The Phase 180 precedent to mirror** (`export/restore.js`, read this session):
- `FILE_ENTRY_RE = /^files\/([A-Za-z0-9_-]{1,64})$/`, `LOGO_ENTRY_RE = /^logos\/([A-Za-z0-9_-]{1,64})$/` — `export/restore.js:86-87` (flat uid shape, the house single allow-list).
- `blobRowShape(row)` — one structural predicate at `export/restore.js:103`, called **before the flag filter** at both blob-plan builders (`:1819/1831` and `:2408/2417`).
- `contained(realPath, rootReal)` — the realpath discipline at `export/restore.js:531` (symlink-class defense).

**In-file precedents inside server.js itself:**
- The GET route's `path.dirname(file) !== LOGOS_DIR` (`server.js:15644`) — join+dirname containment.
- The doc-PUT file-diff unlink: `if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId)) continue;` (`server.js:13702`) — a shape-gated unlink, the closest existing analog to what the four logo sites need.

**Recommended resolver** (decision area — planner may adjust):
```js
/* SEC-05: the ONLY sanctioned way to turn a stored logo.file into an unlinkable
   path. Flat uid shape (the house allow-list) + join/dirname containment; null
   means "refuse to unlink" — the doc field is cleared by the caller as today. */
const LOGO_FILE_RE = /^[A-Za-z0-9_-]{1,64}$/;
function containedLogoPath(file) {
  if (typeof file !== 'string' || !LOGO_FILE_RE.test(file)) return null;
  const p = path.join(LOGOS_DIR, file);
  return path.dirname(p) === LOGOS_DIR ? p : null;
}
```
Each site becomes: resolve once from the captured logo; `if (p) fs.unlink(p, () => {})`. uid() itself is `[VERIFIED: server.js:15612]` used as the blob name — verify its alphabet matches `[A-Za-z0-9_-]` during planning (grep the `function uid` definition) so legitimate blobs never fail the gate.

### Pattern 2: The pinned-field write path (SC3)

**What:** `docFromClient` already has the exact pattern for server-owned fields: role-pinned `members` (`server.js:5576-5607`), deleted `plan`/`invoices`/`sessions`/`tfa` (`server.js:5618-5623` region). `data.logo` needs the **pin** variant, not the **delete** variant, because clients never receive `data.logo` (see Pitfall 1):

```js
/* SEC-05 SC3: the logo reference is server-owned — only the /w/:slug/logo
   routes write it. A client PUT neither introduces nor re-points it, and a
   client snapshot that omits it keeps the stored value. */
next.data.logo = stored?.data?.logo || undefined;
```
(plus `if (!next.data.logo) delete next.data.logo;` if key-absence matters to doc-shape pins.)

### Anti-Patterns to Avoid

- **Strip-only in the write path** (deleting incoming `data.logo` without pinning the stored value): silently destroys legitimately uploaded logos on the next ordinary client sync — breaks SC2 (§Pitfall 1).
- **Four separate per-site checks** (inline regexes at each unlink): 180's D-06 lesson — one resolver, consumers inherit; per-site checks drift.
- **Moving the gate into `docLogo()`**: `docLogo` feeds legitimate readers too (`logoShape`, digest at `server.js:3461`) — a rejecting reader would blank logos for shape-hostile-but-benign legacy docs; gate the unlink consumers and the write path, not the reader.
- **Making the SC4 replay a CI step**: forbidden by 180-02 precedent — the transcript is the artifact; `server.js` must end byte-identical (sha256).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Containment predicate | Custom per-site `indexOf('..')` string checks | Shape regex + join/dirname (Pattern 1) | String sniffing misses encodings; the shape gate rejects *everything* non-flat by construction |
| E2E test server | Hand-spun HTTP fixture | `test/helpers/server.mjs` (`startServer`, temp `DATA_DIR`, real `server.js` spawn) | Already drives every logo/delete/governance suite |
| Pre-fix revision resolution | `git log -1 -- parent of fix commit` | Content-resolved walk per 180-02 (`git log --format=%H -- server.js` + `grep -c`) | Adjacent-commit resolution lands on a fixed tree (180-02's T-180-11 failure mode) |

## Runtime State Inventory

Not a rename/refactor phase — but one stored-data note applies: `workspaces.doc` rows in `projects.db` (and any Postgres twin via `DB_URL`) may already carry attacker- or legacy-shaped `data.logo` values. The fix is **forward-only**: the resolver refuses them at unlink time and `docFromClient`'s pin overwrites them on the next write. No data migration needed — state this explicitly in the plan.

## Common Pitfalls

### Pitfall 1: Stripping `data.logo` in the write path would WIPE legitimate logos (breaks SC2)
**What goes wrong:** `docForClient` (`server.js:3550-3568`, read this session) never sends `data.logo` to clients — the logo rides `workspacePayload` (`server.js:1567-1575`) separately. Client docs therefore never contain it, and `mergeClientDoc` (`server.js:2103`) replaces the stored doc with the incoming one wholesale. A delete-only fix (`delete incoming.data.logo`) makes the *stored* logo vanish on the very next ordinary client PUT.
**Why it happens:** the logo lives in the doc column but outside the doc sync contract.
**How to avoid:** pin (`next.data.logo = stored?.data?.logo`), never just strip. Note this pin also fixes a latent logo-loss bug as a side effect — mention it in the SUMMARY, don't scope-claim it.
**Warning signs:** a SC2 test that uploads → performs a benign client PUT → asserts the blob still exists would catch it; include one.

### Pitfall 2: `path.join` with an absolute path discards the base
**What goes wrong:** `path.join(LOGOS_DIR, '/etc/passwd')` → `/etc/passwd`. A prefix *string* check (`startsWith(LOGOS_DIR)`) would also be fooled by `LOGOS_DIR + '/../x'`.
**How to avoid:** the shape regex rejects absolute forms before any join; the dirname check after join is the belt-and-braces second half (mirrors the GET route's existing pair).

### Pitfall 3: Symlinks inside `logos/`
**What goes wrong:** a flat-shaped name pointing at a symlinked blob would pass regex+dirname but unlink through the link.
**Why it's acceptable here:** `logos/` is server-owned (`fs.mkdirSync(LOGOS_DIR)` at `server.js:1083`), only the upload route writes into it with server-generated uid names, and the threat model is *client-writable `logo.file`* — planting a symlink requires local filesystem access, a different (out-of-scope) threat class. 180 needed `contained()` realpath because *archive bytes* were extracted attacker-named; here names are server-issued.
**How to avoid (optional hardening):** `fs.realpathSync` on the resolved path against `LOGOS_DIR` real path before unlink — cheap, but document it as beyond SC1's requirement if added.

### Pitfall 4: TOCTOU between check and unlink
**What goes wrong:** theoretically a value swapped between resolve and unlink. **Reality:** the resolver resolves from the same captured `logo` object the doc field carried; no re-read happens in between; the doc column can only change through server routes. Accept and document; do not build a lock.

### Pitfall 5: Empty / missing / malformed `logo.file`
**What goes wrong:** `docLogo` already try/catches malformed JSON → `null` (`server.js:15589-15594`); the deletion sites guard `if (deletedLogo)`. But a *present, non-string* `file` (number, object) passes those guards and reaches `path.join`, which throws on non-strings (`server.js:15683` — unhandled rejection in a fire-and-forget callback).
**How to avoid:** the resolver's `typeof file === 'string'` check closes the crash channel too — the four sites become throw-proof.

### Pitfall 6: Workspaces without logos / governance delete with `dispositions: []`
**What goes wrong:** none — covered today by `workspace-logo.test.mjs:175` ("workspace delete with no logo still works — cleanup is a no-op") and `governance.test.mjs:190/206/218` (dispositions flow). Keep them green (SC2).

### Pitfall 7: Backslash and traversal encodings
**What goes wrong:** nothing on Linux — `\` is a legal filename byte, and the shape regex rejects it anyway (`A-Za-z0-9_-` only). `%2e%2e` etc. never reach the server decoded inside the JSON doc body. The shape gate kills all forms at once; do not enumerate them.

### Pitfall 8: The upload route's own invalid-sniff unlink is NOT a site
`server.js:15615` unlinks the freshly-written server-generated `id` — safe by construction. Do not route it through the resolver (it cannot fail), but leaving it untouched keeps the diff minimal; unify only if the planner prefers symmetry.

## Code Examples

### The injection, end to end (verified line flow)
```
PUT /api/workspaces/acme  { revision: N, doc: { data: { ..., logo: { ext:'png',
    file: '../victim.txt', uploaded_at: 1 } } } }
  → server.js:13574 wsMatch PUT, ctx gate 'member' (13575)
  → server.js:13590 docFromClient(doc, storedDoc, ...)      — data.logo passes through
  → server.js:2103 mergeClientDoc deep-clones incoming      — data.logo passes through
  → server.js:13640 update workspaces set doc = next        — planted
Later:  DELETE /w/acme/logo (any admin) | logo upload (replace) | owner WS DELETE |
        operator governance delete
  → docLogo(ws).file = '../victim.txt'                      — server.js:15589-15594
  → fs.unlink(path.join(LOGOS_DIR, '../victim.txt'))        — outside LOGOS_DIR
```

### Legitimate lifecycle today (SC2 baseline, all read this session)
- Upload: `handleLogoUpload` `server.js:15603` — admin gate, `uploadBinary` to `path.join(LOGOS_DIR, uid())` (`:15611-15612`), magic-byte sniff (`sniffLogoExt` `:15566`), invalid → unlink the fresh file (`:15615`), doc write (`:15622-15625`), previous-blob unlink (`:15626`).
- Serve: `handleLogoGet` `server.js:15634` — public, contained, mime from stored ext, svg CSP sandbox.
- Delete: `handleLogoDelete` `server.js:15672` — clears doc field, unlinks (`:15680-15683`).
- Workspace deletion: owner route `server.js:13754-13767`, governance route `server.js:10171→10287` — logo captured pre-tx, unlinked post-commit.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Per-consumer path trust (doc PUT file diff has a regex; logo unlinks don't) | One structural gate all consumers inherit (`blobRowShape`, Phase 180) | Phase 180 (2026-12-14) | This phase applies the same doctrine to the logo surface |
| Trusting the stored doc as server-curated | Treat doc-PUT incoming fields as attacker input; pin server-owned fields | Phases 44/143 precedents | `data.logo` is the remaining unpinned field — SC3 closes it |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `uid()` produces only `[A-Za-z0-9_-]` characters so the proposed `LOGO_FILE_RE` never rejects a legitimate blob name | Pattern 1 | SC2 breaks (legit delete/replace refuses to unlink) — **verify `function uid` in server.js during planning before locking the regex** |
| A2 | Symlink planting inside `logos/` is out of the threat model (server-only dir) | Pitfall 3 | If the user wants realpath hardening, add one `realpathSync` comparison — cheap either way |
| A3 | No stored `data.logo` in the wild currently has a non-flat shape (fix is forward-only, no migration) | Runtime State Inventory | A hostile already-stored value is still refused at unlink time — impact nil |

## Open Questions

1. **Unify the GET route onto the resolver?**
   - What we know: GET already dirname-checks (`server.js:15644`); the resolver supersedes it.
   - Recommendation: unify (one predicate, one doctrine) but keep GET's behavior byte-identical for flat ids — it's a SC2 assertion.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | server + tests | ✓ | v24.21.0 | — |
| git | SC4 pre-fix revision resolution | ✓ | repo | — |

Nothing missing; no blockers.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node --test` (Node 24 built-in), concurrency 2, timeout 120s (`package.json:21`) |
| Config file | none — harness in `test/helpers/server.mjs` (spawns real `server.js`, ephemeral port, temp `DATA_DIR`) |
| Quick run command | `node --test test/workspace-logo.test.mjs test/governance.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SEC-05 SC1 | sentinel outside `LOGOS_DIR` survives all four sites against a planted `../` logo.file | e2e (real server) | `node --test test/workspace-logo.test.mjs` (+ governance cases) | ❌ Wave 0 |
| SEC-05 SC2 | legit upload/serve/delete/replace/workspace-delete unchanged | e2e | `node --test test/workspace-logo.test.mjs` | ✅ (existing tests at lines 48/189/211/175/241) |
| SEC-05 SC3 | doc-PUT cannot introduce or re-point `data.logo`; benign sync preserves stored logo | e2e + unit | new cases in Wave 0 file | ❌ Wave 0 |
| SEC-05 SC4 | named regression red on pre-fix tree, green post-fix | recorded replay | transcript artifact (not CI) | ❌ Wave 1 |

Fixtures that exist: `test/workspace-logo.test.mjs` (PNG/SVG/HTML byte constants, `postLogo` helper, `inviteMember` helper), `test/governance.test.mjs` (operator delete flows incl. dispositions), `test/helpers/server.mjs` (`startServer`, `login`, `client`, `ADMIN`). Model the SC1 sentinel on `test/restore-containment.test.mjs:62,412-431` (sentinel planted outside the confined dir, byte-identity sha256 assert).

### Sampling Rate
- **Per task commit:** quick run command
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] New containment suite (suggest `test/logo-containment.test.mjs`, mirroring `restore-containment.test.mjs` naming): SC1 four-site sentinel cases, SC3 pin cases, SC2 benign-sync-preserves-logo case
- [ ] No framework install needed (node:test + existing harness)

## Recommended Plan Split (Waves)

**Wave 1 — 182-01: the resolver, the four sites, and the SC3 pin (all code + all pins)**
1. Add `containedLogoPath()` beside `docLogo`/`logoShape` (`server.js:~15601`); verify `uid()`'s alphabet first (A1).
2. Route the four unlinks (`15683`, `15626`, `13765`, `10287`) through it; null → skip unlink (doc-field clearing semantics unchanged, so 404/OK responses are byte-identical — SC2).
3. Pin `next.data.logo` in `docFromClient` (SC3) — pin, not strip (Pitfall 1).
4. Optional unification of GET's dirname check.
5. Write the Wave-0 containment suite: SC1 four-site sentinels (plant via a member doc-PUT exactly as the injection path above), SC3 introduce/re-point/preserve cases, keep the five existing SC2 tests green.

**Wave 2 — 182-02: SC4 recorded red/green replay + docs + integrated gate (mirror 180-02 exactly)**
1. Content-resolved pre-fix revision of `server.js`: walk `git log --format=%H -- server.js` newest-first, pick the first commit whose `server.js` does **not** declare the resolver (`git show <sha>:server.js | grep -c 'function containedLogoPath'` = 0); confirm the **newer (child) neighbour** declares it (non-zero). Never commit-adjacency; never `~1` (180-02 step 1, verbatim discipline).
2. Fixed tree green first → checkout pre-fix `server.js` → re-assert grep `0` → suite runs red (SC1 sentinel deleted; the `ok`/sentinel assertion bites) → restore from HEAD → sha256 byte-identity + clean `git status --porcelain -- server.js` → green again.
3. `## SC4 replay` SUMMARY section with three `### transcript` sub-headings and the equal sha256 pair — no CI step.
4. DEPLOY.md/CHANGELOG sentence + EN/FR wiki mirrors per the 180 house order, and the release bullet (project AGENTS.md: code-bearing push to `main` needs a release tag with `package.json` version sync).

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | yes | shape regex allow-list (`LOGO_FILE_RE`) + dirname containment — the house single-allow-list doctrine |
| V4 Access Control | yes | unchanged role gates (admin for logo routes, owner/operator for deletes) — precondition, not fix |
| V1 File/Path safety | yes | `path.join` + `path.dirname` equivalence check (never string `startsWith`) |

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal via stored reference | Tampering/Elevation | flat-shape gate before any path construction |
| Arbitrary file deletion | Tampering | contained resolver at all four unlink sites |
| Non-string crash injection | DoS | `typeof` check in the resolver (Pitfall 5) |

## Sources

### Primary (HIGH confidence)
- `server.js` — read this session: `LOGOS_DIR` (:195), doc PUT funnel (:13574-13710), `docFromClient`/`mergeClientDoc` (:5527/:2103), `docLogo`/`logoShape`/logo routes (:15550-15685), owner WS DELETE (:13754-13767), governance delete (:10171, :10236, :10287), files-diff gated unlink (:13702), GET containment (:15643-15644)
- `export/restore.js` — Phase 180 gate structure: `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` (:86-87), `blobRowShape` (:103), call sites (:1819/1831, :2408/2417), `contained()` (:531)
- `test/workspace-logo.test.mjs`, `test/governance.test.mjs`, `test/helpers/server.mjs`, `test/restore-containment.test.mjs` — fixtures and sentinel pattern
- `.planning/phases/180-restore-containment/180-02-PLAN.md` — SC4 replay protocol (content-resolved revision, three transcripts, sha256 byte-identity)

### Secondary (MEDIUM confidence)
- `.planning/ROADMAP.md` §182, `.planning/REQUIREMENTS.md` SEC-05, `.planning/PROJECT.md` LOGO-SEC — scope statements

### Tertiary (LOW confidence)
- None — no web sources used.

## Metadata

**Confidence breakdown:**
- Site map & injection path: HIGH — every line read and quoted this session
- Resolver design: HIGH — mirrors two verified in-repo precedents (180 gate, :13702 shape-gated unlink)
- SC4 replay protocol: HIGH — 180-02 plan followed verbatim, adapted to `server.js`
- Open assumption: `uid()` alphabet (A1) — one grep during planning

**Research date:** 2026-12-14
**Valid until:** stable (repo-internal; no expiry concern)
