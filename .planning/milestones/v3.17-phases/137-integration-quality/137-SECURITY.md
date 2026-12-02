---
phase: "137"
slug: "integration-quality"
status: verified
# threats_open = count of OPEN threats at or above workflow.security.block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 137 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

Phase 137 adds the discovery links, the HTTP contract suite, and the milestone
record. Its security relevance is mostly *negative space*: the tests it adds must
not weaken the containment and auth guarantees phases 135–136 established, and
the one production change — a defaulted status on `sendWikiHtml` — must not open
an existence oracle.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| anonymous client → `/wiki/*` | **Public since 2026-12-02** (R-137-02): the document must not vary by viewer, which is the property the tests assert | URL path, `Accept-Language` |
| request path → filesystem | `/wiki/assets/*` and the `/wiki/<name>` chrome route resolve a name to a file | decoded path segments |
| catalogue value → popover markup | `popover.wiki` is interpolated into rendered HTML | translated string |
| repository → release record | `package.json`, lockfile and CHANGELOG must agree | version strings |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-137-01 | Tampering | `popover.wiki` value → Help popover markup | medium | mitigate | `href="/wiki/"` is a static literal and the label comes from `tMsg('popover.wiki')` (`src/overlays/popovers.js:292`). All five catalogues carry `"Wiki"` — no `<`, `>`, `"`. `test/catalogue.test.mjs:28-32` defines the three forbidden characters, `:110-119` applies them to every value and plural member, and `:435-438` runs `lintAll()` over every file in `src/locales`. | closed |
| T-137-02 | Spoofing | Help popover anchor href | low | mitigate | Same-origin relative href, no `javascript:`. **Updated 2026-12-02:** the anchor now opens in a new tab (`target="_blank"`) at the owner's request, so the reader's place in the app survives reading the docs. That is safe only with `rel="noopener noreferrer"`, which severs `window.opener` — without it the opened page could navigate the app tab. Both attributes are asserted in `test/wiki-phase-gate.test.mjs` (FENCE: the Help popover renders a real wiki link), so a future edit cannot add `target` without the `rel`. The auth gate referenced here has since been removed (see R-137-02). | closed |
| T-137-03 | Information Disclosure | README bullet link target | low | accept | The bullet links the repository directory `docs/wiki/`, never a served URL, and carries no environment data. **Acceptance rationale:** a README is published with the source; naming the corpus directory discloses nothing an `ls` would not. Recorded in the Accepted Risks Log below. | closed (accepted) |
| T-137-04 | Tampering | `/wiki/assets/*` and `/wiki/<name>` path resolution | **high** | mitigate | Assets: decode → reject `/`, `\`, NUL → `path.resolve` → `isPathContained` (`server.js:14156-14174`). Chrome: regex `^\/wiki\/([A-Za-z0-9_-]+\.(?:js\|css))$` plus a containment re-check, with `tokens.css` on a fixed path (`:14181-14206`). Page slugs are `[a-z0-9-]+` (`src/core/wiki-site.js:92`); containment is separator-aware (`:295-300`). Live probe, 31 adversarial requests: `..%2F..%2Fserver.js`, `..%5Cserver.js`, `sub/tasks.png`, double-encoded forms and absent files → 404; `/wiki/server.js`, `/wiki/..%2F..%2Fserver.js`, `/wiki/%2e%2e%2fserver.js`, `/wiki/..%2F..%2Fpackage.json.js` → 404 with no `function handleWiki` in the body. | closed |
| T-137-05 | Spoofing | `/wiki/*` auth gate | **high** | accept | **Reversed by owner decision (2026-12-02)**, together with T-135-03: the wiki is public documentation. The route suite now asserts the opposite contract — anonymous page, assets, chrome and index all answer 200 with no session (`test/wiki-route.test.mjs`, "public access" cases), and two anonymous readers receive byte-identical documents. Accepted because `renderPage` takes no user parameter, so no viewer-dependent branch exists. See Accepted Risks Log R-137-02. | closed (accepted) |
| T-137-06 | Information Disclosure | `/wiki/<lang>/search-index.json` | medium | accept | Public with the rest of the wiki — a search box that cannot read its index would be dead for an anonymous reader. The payload is derived from page text only (headings, stripped body, slugs) and carries exactly the `headings/order/section/slug/text/title` shape, so it discloses the corpus the reader can already open. Asserted at `test/wiki-route.test.mjs` ("public access" cases). See R-137-02. | closed (accepted) |
| T-137-07 | Tampering | revalidation headers | low | mitigate | Weak content-hash ETag (`src/core/wiki-site.js:287-290`); 304 short-circuits on both the page and the index (`server.js:14046-14051`, `:14138-14141`). Live: 304 on a matching `If-None-Match` with the ETag echoed and `no-cache` retained. | closed |
| T-137-08 | Information Disclosure | `137-SSO-AUDIT.md` evidence blocks | **high** | mitigate | The artifact records paths, line numbers and phrases only. A grep for GUIDs, `client_secret=`, `password=`, `BEGIN … PRIVATE`, JWT, `sk_live` and `api_key=` returns nothing, and there are no `=…{16,}` env-shaped values. Commands 1 and 2 were re-run and reproduce the recorded output exactly. | closed |
| T-137-09 | Repudiation | CHANGELOG ↔ package.json ↔ lockfile | **high** | mitigate | All four surfaces at 3.17.0 (`package.json:3`, lock root, `lock.packages[""]`, `CHANGELOG.md:10`); `node --test test/release-identity.test.mjs` 1/1. The milestone diff on `package.json` is the version line plus the `wiki:screenshots` script — no dependency line. No runtime consumer of `pkg.version` exists, so no user-controlled path reaches a version surface. | closed |
| T-137-10 | Tampering | the SSO fence itself | **high** | mitigate | The negative control runs **before** the corpus scan (`test/wiki-phase-gate.test.mjs:574-598`). Evaluated individually: `ui-display-mode` matches 3 of 6 synthetic violations, `mode-badge` 2 of 6, `mode-visible-in-ui` 1 of 6, with 0 of 2 false positives on the legitimate sentences. Every synthetic violation is matched, and each probe is load-bearing — removing any one leaves a violation uncaught. | closed |
| T-137-11 | Tampering | documentation drift after the audit | medium | mitigate | The fence scans every `.md` in `docs/wiki/{en,fr}` (62 files) with whitespace normalisation, and the three probe names appear in both `137-SSO-AUDIT.md:108-112` and `test/wiki-validation-137.test.mjs:243-249`, so the audit and the fence cannot diverge silently. | closed |
| T-137-12 | Information Disclosure | not-found status on `/wiki/*` | low | mitigate | `sendWikiHtml(req, res, html, status = 200)`; the 304 branch precedes `writeHead(status)`; `404` is passed from the `sendWikiHtml` call inside `wikiNotFoundPage`. Live: unknown slug → 404 with an ETag, revalidated 404 → 304, `/wiki/en/` still 200. **No existence oracle:** anonymous requests are answered by the gate before any lookup, and every signed-in user can read every wiki page, so the 404/200 distinction reveals nothing to anyone who can observe it. | closed |
| T-137-SC | Tampering | package installs (supply chain) | **high** | mitigate | `dependencies` and `devDependencies` deep-equal the milestone base `d52342cf`; lockfile package count unchanged at 166; the lock diff is version lines only. Fence `test/wiki-phase-gate.test.mjs:616-620` plus the absolute pin in `test/catalogue.test.mjs:405-430`. | closed |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| R-137-02 | T-137-05, T-137-06 | **The wiki is public by owner decision (2026-12-02).** Documentation that requires an account to read cannot serve the developer who needs it to obtain an account. The auth gate was removed from `handleWiki`; the session is now resolved only where it still has a use (the bare `/wiki` language negotiation, falling back to Accept-Language, and the 404 chrome). Safety rests on a structural property rather than a policy: `renderPage` takes no user parameter, so the document cannot vary by viewer — asserted by comparing two anonymous renders byte-for-byte. The search index follows the pages it indexes. Accepted knowingly: the corpus is enumerable without a session. | owner | 2026-12-02 |
| R-137-01 | T-137-03 | The README bullet links `docs/wiki/` — a directory in the same repository. A README is published alongside the source, so naming a source directory discloses nothing that listing the repo would not. No served URL, no environment detail, no internal hostname. | owner | 2026-12-02 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 13 | 13 | 0 | gsd-security-auditor |

---

## Unregistered Flags

None. No `## Threat Flags` section exists in any of the three 137 summaries.

## Observations (no verdict impact)

1. **The dependencies fence is no longer phase-discriminating.** It compares `package.json` to `HEAD`, and HEAD now contains the phase's own manifest. The threat is still closed factually — dependencies are byte-equal to the milestone base — and `test/catalogue.test.mjs:405-430` is a durable absolute guard that does not depend on HEAD.
2. One probe returned `302` rather than `404`: `/wiki/en/..` is normalised by the WHATWG URL parser to `/wiki/en/` before the request reaches the server. `/wiki/en/%2e%2e` behaves the same way, while `/wiki/en/%2e%2e%2fserver.js` → 404 with no source. Client-side normalisation, not a traversal path.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer) — T-137-05/T-137-06 are `accept`
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
