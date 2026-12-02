---
phase: "135"
slug: "wiki-site-at-wiki"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 135 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

This is the phase with the milestone's real attack surface: a server route that
reads files from disk, renders markdown to HTML, and is gated by auth. The
register was authored at plan time (all six plans carry `<threat_model>`) and the
audit verified each declared mitigation behaviourally — against a live server
where possible, not by quoting a comment.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| anonymous client → `/wiki/*` | **Public since the owner decision of 2026-12-02** (T-135-03 accepted, R-135-01): every wiki route, page, asset, chrome module and search index is readable without a session. The boundary that matters is corpus → viewer, and it carries no viewer-dependent data | URL path, `Accept-Language` |
| authenticated client → corpus on disk | Markdown read per request from `docs/wiki/`; no build step | page source, rendered HTML, ETag |
| markdown corpus → rendered HTML | Repo-controlled content rendered by `wiki-md.js`; escape-then-tag discipline | inline HTML constructs, link targets, image srcs |
| browser → `/wiki/<lang>/search-index.json` | Per-language search payload, built from page text | headings, stripped body text, slugs |
| request path → filesystem | `/wiki/assets/*` and the `/wiki/<name>` chrome route resolve a name to a file | path segments, decoded name |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-135-01 | Tampering | `wiki-md.js` inline pass (XSS) | medium | mitigate | Escape-then-tag: `escapeHtml` at `src/core/wiki-md.js:28-30`, the whole run escaped at `:81` before only allow-listed tags are re-inserted; link scheme whitelist `:121` (WR-02); image src validated `:194-198`. Behaviour: `[x](javascript:alert(1))` and the entity-encoded variant both render a dead `wiki-bad-link` span; raw `<img …>` renders escaped. | closed |
| T-135-02 | Information Disclosure | login `next` parameter | medium | mitigate | `next` built from `url.pathname` only (`server.js:14104`, `encodeURIComponent`); the consumer re-validates path-only (`src/actions/actions.js:4178-4180`: leading `/`, not `//`, no `\`, no `://`). Live: `/wiki/en/index?x=1` → `302 /login?next=%2Fwiki%2Fen%2Findex` — the query never enters `next`. | closed |
| T-135-03 | Information Disclosure | `/wiki/*` without a session | **high** | accept | **Reversed by owner decision (2026-12-02).** The gate was removed: the wiki is documentation and must be readable before sign-in, so a developer can follow the hosting guide without an account. This is safe because the page is a function of the corpus, not of the viewer — `renderPage` takes no user parameter, no per-user or per-tenant data is rendered, and the corpus was audited clean of secrets, private hostnames and real addresses. See Accepted Risks Log R-135-01. | closed (accepted) |
| T-135-04 | Elevation of Privilege | `/wiki/assets/*` file serving | **high** | mitigate | `server.js:14156-14173`: single `decodeURIComponent`, rejects `/`, `\` and NUL post-decode, then `path.resolve` + `isPathContained` (separator-aware `root + path.sep`, `src/core/wiki-site.js:295-300`). Probed live with 15 forms — `..%2F`, `%2e%2e%2f`, double-encoded `..%252F`, `..%5C`, `//etc/passwd`, `%2Fetc%2Fpasswd`, `%00`, `....//`, `..%2fserver.js`, `%c0%ae` overlong — all 404 with no source leak; control `tasks.png` → 200 `image/png`. | closed |
| T-135-05 | Tampering | corpus link rewrites | low | mitigate | `grep -rEn '\]\(\.\./\.\./' docs/wiki/` → **0**; D-01 anchor-resolution fence plus the D-08 fence in `test/wiki-structure.test.mjs` (7/7). | closed |
| T-135-06 | Tampering | `search.js` results rendering | medium | mitigate | Results built with `createElement` + `textContent` (`src/wiki/search.js:114-129`); the link href uses the server-validated `[a-z0-9-]+` slug. `grep innerHTML\|outerHTML\|insertAdjacentHTML\|document.write` over `src/wiki/` and the wiki modules → comments only. `test/wiki-search.test.mjs` 15/15 including the innerHTML-trap test. | closed |
| T-135-07 | Tampering | language switcher same-slug mapping | low | mitigate | `switcherTarget` returns null when the twin is absent (`src/core/wiki-site.js:76-81`); null renders `<span aria-disabled="true">`, never an anchor and never a redirect (`:206-209`). `test/wiki-i18n.test.mjs` 13/13, both directions plus the unpaired disabled path. | closed |
| T-135-08 | Repudiation | phase gate vs actual behaviour | medium | mitigate | `test/wiki-phase-gate.test.mjs` asserts rendered bytes for all 31×2 pages, the index payloads, the chrome files, the 404 body, absence of redirect markup, and hostile-title escaping — against artifacts, not helper mocks. 21/21 standalone, 33/33 with the validation suite. | closed |
| T-135-SC | Tampering | package installs (supply chain) | **high** | mitigate | `dependencies` byte-identical at the milestone base and HEAD (`@office-kit/xlsx`, `pg`, `web-push`); lockfile diff is version-bump only; no install commits. The phase-gate fence asserts it. | closed |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| R-135-01 | T-135-03 | **The wiki is public by owner decision (2026-12-02).** It is the product's documentation; requiring an account to read the hosting guide is backwards, because the guide is what tells a developer how to get an account. The gate was the only thing between an anonymous reader and the corpus. Removing it is safe because the rendered page is a function of the repository corpus alone: `renderPage(doc, {lang, slug, nav, langSwitchTarget, prev, next})` takes no user parameter, so there is no per-user or per-tenant branch to leak. The corpus was swept for credential shapes, private hostnames, private IPs and real addresses (see 134-SECURITY.md) and carries none. Two residual exposures are accepted knowingly: the deploy/SSO/TOTP pages describe the operator architecture, and the corpus becomes enumerable without a session — both are documentation a self-hoster needs, and neither grants access to an instance. | owner | 2026-12-02 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 9 | 9 | 0 | gsd-security-auditor |

---

## Unregistered Flags (found during the audit, not in the register)

One finding was raised outside the plan-time register and **fixed** rather than
accepted:

- **Fence info-string → `class="lang-…"` was interpolated unescaped**
  (`src/core/wiki-md.js:288` and `:419`). Reproduced: a fence opened as
  ```` ```x><img/src=x/onerror=alert(1)> ```` produced
  `<pre><code class="lang-x><img/src=x/onerror=alert(1)>">` — an attribute
  breakout. CSP `script-src 'self'` blocked the inline handler and the construct
  is only reachable by committing a hostile `.md` to the repo corpus, so it was
  never remotely exploitable; it did break the escape-then-tag invariant, which
  is the property the phase claims. **Fixed in `87e8a153`**: the info string is
  reduced to `[A-Za-z0-9_+-]`, which covers every fence the corpus uses (bash,
  cron, dotenv, json, markdown, sh, sql, yaml). A regression fence in
  `test/wiki-site.test.mjs` pins it, including the unclosed-fence-at-EOF path.

Two observations with no verdict impact:

- `isPathContained` does not resolve symlinks, so a symlink committed under
  `docs/wiki/assets/` would be followed. No symlinks exist (`find … -type l` →
  none) and the directory is repo-controlled; the declared mitigation
  (separator-aware containment) is present.
- `test/wiki-phase-gate.test.mjs:173` contains a vacuous `assert.ok(… || true)`.
  The dark-mode mechanism it claims to check is nonetheless proven for real by
  `test/wiki-validation-135.test.mjs`, which executes `boot.js` in a `vm`.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer) — T-135-03 is `accept`
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
