---
phase: 134-docs-triage-wiki-content-structure
reviewed: 2026-12-01T14:32:19Z
depth: quick
scope: git diff 5ae699e1..HEAD excluding .planning/
files_reviewed: 64
files_reviewed_list:
  - test/wiki-structure.test.mjs
  - test/oidc-docs.test.mjs
  - README.md
  - docs/DEPLOY.md
  - docs/DEVELOPMENT.md
  - docs/MCP.md
  - docs/MCP-IDEAS.md
  - docs/MCP-TEMPLATE-PROMPT.md
  - docs/wiki/en/*.md (31 files)
  - docs/wiki/fr/*.md (31 files)
  - docs/wiki/assets/.gitkeep
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
status: issues_found
---

# Phase 134: Code Review Report

**Reviewed:** 2026-12-01T14:32:19Z
**Depth:** quick (docs-only phase; wiki-structure.test.mjs reviewed line-by-line as the only real code)
**Files Reviewed:** 64
**Status:** issues_found (info only — no critical, no warning)

## Summary

Verified and executed: `node --test test/wiki-structure.test.mjs test/oidc-docs.test.mjs` — 21/21 pass, 0 skipped (coverage gate is armed via the `134-COVERAGE-GATE` sentinel and passes with the full corpus).

Focused checks per the review scope:

1. **wiki-structure.test.mjs** — Front-matter parser is strict-but-correct: requires `---\n` opener, finds the first `\n---` closer (body-first `---` cannot shadow it since the closer appears earlier), rejects duplicate keys, validates all 5 required keys, enforces integer `order`. EN↔FR pairing is a sorted deepEqual of slug sets plus an adjacent-duplicate scan after sort — correct. Sentinel gating verified live: without the sentinel the test returns `t.skip`; with it (current state) it hard-fails listing exact missing slugs, checked per-section AND per-language (catches a slug present in both langs but assigned the wrong section). SSO fence is gated to `section === 'user-guide'` in both languages only — it correctly does NOT scan developer-guide/deploy pages — and uses literal `includes()`, so quoted/obfuscated occurrences ARE caught, not missed.
2. **oidc-docs.test.mjs pin-regex updates** — diff touches exactly two lines, both substituting `gr8r` → `Projects Studio` inside existing assertions; message strings and all other assertions unchanged. Both anchor strings confirmed present verbatim in `docs/DEPLOY.md` (`Projects Studio surfaces **no** IdP error detail anywhere`, `never occur with Projects Studio's freshly generated S256 pair`), and the AADSTS table test passes.
3. **Wiki content sampling** — Front-matter consistency confirmed across all 62 pages (the schema/order/lang tests exercise every page and pass). Mechanical sweep across the full corpus: zero `github.com` occurrences (D-01 respected); zero SSO operator markers (`OIDC_CLIENT_SECRET_FILE`, `private_key_jwt`, `AADSTS`, `x5t#S256`) in user-guide pages — the only hits are dev-guide `deploy-*` pages (D-08 fence holds). Every internal relative link (`x.md` sibling links and `../../DEPLOY.md`, `../../POSTGRES.md`, `../../project-templates.md`) resolves against the filesystem — zero broken targets. Sole external link is `https://lucide.dev` (legitimate icon reference, not GitHub).

No critical or warning findings. Prose quality explicitly out of scope per instructions.

## Info

### IN-01: SSO fence scans body only, not front-matter

**File:** `test/wiki-structure.test.mjs:122-125`
**Issue:** The D-08 fence checks `fm.body` only; a marker string placed in the front-matter (e.g. `title`) would pass. Theoretical — titles are human-written labels and none of the four markers plausibly belongs in a title.
**Suggestion:** Optionally scan `raw` instead of `fm.body` for zero-cost completeness.

### IN-02: CRLF page files would fail front-matter parsing with an opaque message

**File:** `test/wiki-structure.test.mjs:22-25`
**Issue:** Parser requires `---\n` and splits on `\n`; a CRLF-written page fails the opener assertion (or leaves `\r` trailing values, which `.trim()` happens to absorb for values but not for the opener check). All current files are LF, and editors/git normalization make this unlikely.
**Suggestion:** Acceptable as-is given the contract is checked in-repo; normalize to LF if it ever fires.

### IN-03: Armed coverage gate can list the same missing slug twice

**File:** `test/wiki-structure.test.mjs:173-184`
**Issue:** When the sentinel is armed and a slug is missing, it is appended once from the section check (line 174/177) and again from the per-language check (line 183), producing duplicated entries in the failure message. Cosmetic; failure still fires correctly and hard.
**Suggestion:** Deduplicate `missing` before asserting, or drop the per-language loop (the section loop already fails when either language is missing via the pairing test — actually the per-language loop is what enforces *both* languages when a slug exists in one lang under the right section; keep the loop, just dedupe).

## REVIEW COMPLETE
