---
phase: "136"
slug: "screenshot-pipeline"
status: verified
# threats_open = count of OPEN threats at or above workflow.security.block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 136 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

The largest register in the milestone — 20 numbered threats plus the recurring
supply-chain row — because this is the only phase that *spawns a server*,
*generates credentials* and *captures pixels that ship to users*. The audit
verified each mitigation at the boundary it claims to protect: the child-process
environment, the port binding, the CSP, the committed images themselves.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| orchestrator → child server | A throwaway instance is spawned per run | env vars (credentials), port, temp paths |
| child server → filesystem | The instance persists to a temp directory only | SQLite DB, uploaded assets |
| browser automation → app page | Playwright drives the real UI and injects an overlay | selectors, evaluated JS, DOM |
| app pixels → published corpus | 12 PNGs are committed and served by `/wiki/assets/*` | UI state, account data, key prefixes |
| manifest → `page.locator()` | Repo-owned data becomes a CSS selector | routes, selectors, fill values |
| legend text → the image it describes | The numbered caption must match the boxed element | markdown ordered lists |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-136-01 | Tampering | `wiki-md.js` image alt text | **high** | mitigate | `altText()` escapes on the block path (`src/core/wiki-md.js:204`); the inline path escapes once at `:81` and injects the alt un-re-escaped at `:108-111`. Single-escape and a hostile alt (`<img onerror>`) asserted at `test/wiki-images.test.mjs:52-59` — no `&amp;amp;`. | closed |
| T-136-02 | Tampering | `imageSrc()` href resolution | medium | mitigate | Only `assets/…` and `/wiki/assets/…` with a lower-case raster basename (`wiki-md.js:186-197`). Traversal, nesting and `.svg` rejected; matrix at `test/wiki-images.test.mjs:43-51`. | closed |
| T-136-03 | Information Disclosure | foreign image src | low | mitigate | `https:`, `data:`, `//` and `.svg` return `null` before emission — rejected outright rather than left to CSP, because an emitted-but-blocked src still discloses the request in some UAs, and `img-src 'self' data:` would permit an inline SVG payload. `test/wiki-images.test.mjs:33-42`. | closed |
| T-136-04 | Tampering | manifest selectors reaching `page.locator()` | low | mitigate | The manifest is import-free data (asserted at `test/wiki-screenshots.test.mjs:123-128`); selectors pass a positive attribute whitelist (`:37-48`) and reach `page.locator()` only as a CSS string. | closed |
| T-136-05 | Information Disclosure | credentials or tokens in the manifest | low | mitigate | Exactly two `fill` values — `'Bug report'` and `'https://hooks.example.com/projects-studio'` (`manifest:102,171`). `test/wiki-validation-136.test.mjs:161-177` additionally rejects baked credentials, `psk_live_` keys, home paths and non-`@projectsstudio.com` emails. | closed |
| T-136-06 | Spoofing | a stale route silently screenshotting an error page | medium | mitigate | Routes are pinned to `{slug}` plus the project KEY (`manifest:42,54`, asserted `test/wiki-screenshots.test.mjs:77-82`); a missing `waitFor` throws (`wiki-screenshots.mjs:340-346,365`), so "Project not found" can never be captured silently. | closed |
| T-136-07 | Spoofing | port 4319 preflight | medium | mitigate | `assertPortFree()` probes by **binding** `net.createServer({exclusive:true})` (`:100-106`), called at `:549` **before** `mkdtemp` and spawn. A squatter gets nothing usable: `HOST='127.0.0.1'`, a per-run random password, and `waitForHealth` fails on a dead child before `login()`. | closed |
| T-136-08 | Information Disclosure | secrets in the child env / logs | **high** | mitigate | `ADMIN_PASSWORD` and `MASTER_KEY` are generated in-process (`:51-52`) and passed **only** via the child env (`:146-167`); no `console.*` site prints either (all 11 enumerated). The child-side leak is closed structurally: `server.js:5202` logs the password only when it generated one, and `ADMIN_PASSWORD` is always supplied. The API-key plaintext and webhook secret are discarded — `apiPost` awaits `res.arrayBuffer()` and never inspects it. | closed |
| T-136-09 | Tampering | throwaway instance reaching real data | **high** | mitigate | `mkdtempSync` (`:553`); `DATA_DIR` and `DB_PATH` forced inside it (`:149,153`); `DB_URL: ''` neutralises the higher-priority Postgres path (`:158`, matching `db-adapter.mjs:974`). The child env is an **allowlist** `['PATH','HOME','TMPDIR']` — no `...process.env` (`:131,143-145`, asserted `test/wiki-validation-136.test.mjs:154-155`). Removed in `finally` (`:474`) with `exit`, SIGINT and SIGTERM backstops. | closed |
| T-136-09b | Spoofing | an unseeded instance producing authoritative-looking screenshots | medium | mitigate | `assertSeedFile()` runs before any spawn (`:550`); post-login `assertSeededWorkspace()` throws unless `projects >= 5` and `members >= 8` with visible notifications (`:296-311`). An empty workspace aborts rather than shipping twelve blank screens. | closed |
| T-136-10 | Information Disclosure | screenshots of real data | medium | mitigate | The only source is the app's cold seed — invented people and projects (`src/data/seed.js:9-93`). One seed address (`diego@freelance.io`) is fiction but not on the demo domain; it is disclosed in `136-VISUAL-REVIEW.md:252` and corresponds to no real person. | closed |
| T-136-11 | Elevation of Privilege | overlay injection mechanism | medium | mitigate | `mountOverlay()` uses `page.evaluate` only (`wiki-screenshot-overlay.mjs:99-175`); `addScriptTag` appears only inside a comment. No CSP relaxation — `server.js:13879` still `script-src 'self'`, and the phase diff touches no CSP line. | closed |
| T-136-12 | Information Disclosure | pixels captured from the live app | **high** | mitigate | Verified against the committed PNGs: `mcp-connect-agent.png` shows `psk_live_efKUDnVc…` — prefix plus ellipsis, where a full key is prefix + 43 chars; `deploy-key-custody-totp.png` is the OFF state with no QR, secret or recovery code; `deploy-webhooks.png` shows `hooks.example.com` and no signing secret. No manifest step fills a password field. | closed |
| T-136-13 | Tampering | the phase-135 fence being weakened to pass | **high** | mitigate | Commit `c8cf10d9` **deletes** the `.gitkeep`-only fence (`grep "contains only .gitkeep" test/` → no match) and replaces it with signature, IHDR 2880×1800, set equality **both directions**, `.gitkeep` retention, an 8 MB ceiling and a 60 KB floor (`test/wiki-phase-gate.test.mjs:473-511`). Strictly stronger; a pixel-level red-ink assertion was added on top. | closed |
| T-136-14 | Repudiation | a box that silently points at nothing | medium | mitigate | `boundingBox() === null` throws naming the selector (`wiki-screenshots.mjs:379-383`); `overlayShapes` throws on zero-size, non-finite and off-frame boxes; `assertOverlayDrew` fails on an unchanged full frame **and** an unchanged first-target crop. Exercised at `test/wiki-screenshot-overlay.test.mjs:56-141`. | closed |
| T-136-15 | Spoofing | legend text vs the boxes in the PNG | **high** | mitigate | Legend arity is machine-asserted against the manifest in EN **and** FR with FR == EN (`test/wiki-figures.test.mjs:113-125`), plus item-by-item leading-phrase binding to `targets[].label` (`:127-140`) — the WR-07 fix that makes a swapped sentence fail the suite. | closed |
| T-136-16 | Tampering | corpus markdown reaching the DOM | medium | mitigate | Figures are plain image lines and ordered lists; `test/wiki-figures.test.mjs:180-182` asserts no `<script`, no `onclick`/lightbox, no inline `style` on the figure, and corpus links carry no query or fragment. | closed |
| T-136-17 | Information Disclosure | the committed PNG | **high** | mitigate | Produced from seeded data and gated by the capture preconditions; `136-VISUAL-REVIEW.md` records `inspected: 12 / fail: 0` with a per-slug privacy sweep. Independently re-read during this audit: no real data. | closed |
| T-136-18 | Repudiation | "verified" without looking | **high** | mitigate | `136-VISUAL-REVIEW.md:32` carries a filled `badge → element actually boxed` column for all twelve rows, so a claim with no named element is visibly empty; `test/wiki-validation-136.test.mjs:217-257` enforces coverage, counts and the verdict line. | closed |
| T-136-19 | Information Disclosure | a key, secret or password in frame | **critical** | mitigate | Structural: the API-keys panel renders `${esc(k.prefix)}…` only (`src/pages/settings.js:840`) and the server never returns plaintext on GET (`server.js:8690-8714`); the TFA section renders the OFF row (`settings.js:825`). Confirmed in the committed pixels and by the per-slug sweep. | closed |
| T-136-20 | Tampering | legend rewritten to match a wrong image | **high** | mitigate | Both picture-wrong corrections went manifest → re-shot in one commit (`08352217` touches the manifest and both PNGs together). `git log --diff-filter=M -- docs/wiki/assets/*.png` returns only that commit and the initial publish — no PNG was hand-edited without a manifest change, and `test/wiki-figures.test.mjs:127-140` keeps the legend bound to the manifest label. | closed |
| T-136-SC | Tampering | package installs (supply chain) | **high** | mitigate | `test/wiki-phase-gate.test.mjs:616-620` asserts `dependencies` byte-equal; the empirical diff over `f6f8ee44..HEAD` on `package.json` shows only a version bump and the `wiki:screenshots` script. `@playwright/test` was already a devDependency at the phase base. | closed |

---

## Accepted Risks Log

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 21 | 21 | 0 | gsd-security-auditor |

---

## Unregistered Flags

One informational flag, already mapped: `136-01-SUMMARY.md` records
`threat_flag: resource-load` on the new `imageSrc()` boundary — it is the same
surface as T-136-02/T-136-03 and needs no separate entry. The other five
summaries declare no flags beyond the register.

## Observations (no verdict impact)

1. **T-136-20's wording is more absolute than the practice it describes.** The
   mitigation reads "editing a PNG or a legend is prohibited", but two legends
   *were* edited in `08352217`. That edit is authorised by the sibling plan
   (`136-06-PLAN.md:99`) and was not a wrong image being laundered: both boxes
   were already on the right controls and only the sentence about the app was
   wrong, with the manifest labels updated to match. The anti-laundering binding
   — legend changes must come with manifest changes — held. The threat vector is
   closed; only the register's absolute phrasing is imprecise.
2. **The supply-chain fence is HEAD-relative.** `wiki-phase-gate.test.mjs:617`
   compares against `git show HEAD:package.json`, so it cannot detect a
   dependency added *and* committed in the same change. Moot for this phase —
   the empirical diff shows zero dependency deltas — and `test/catalogue.test.mjs:405-430`
   is a durable absolute guard.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
