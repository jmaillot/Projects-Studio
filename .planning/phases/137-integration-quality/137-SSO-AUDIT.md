# Phase 137 — SSO / OIDC disclosure audit (WIKI-15)

**Date:** 2026-12-02
**Corpus:** `docs/wiki/{en,fr}/*.md` — 62 files (31 pages per language)
**Ruling audited:** v3.16 owner ruling — the OIDC mode is disclosed in the boot log
(`oidc: mode=pkce|secret|cert`) and in `docs/DEPLOY.md` only. **No UI surface names the
mode**, and `/api/config oidcMode` has no UI consumer.

## Verdict

**Zero violations.** No wiki page advertises, names or hints at the OIDC mode in the UI.
The disclosure rule is stated on the SSO operator page in both languages, and every other
mention of SSO/OIDC across the corpus is an operator or navigation reference with no UI
claim.

## Method

Each command was run from the repository root; the output below is pasted verbatim.

### 1. Which pages mention SSO / OIDC

```text
$ grep -rnE "OIDC|SSO|sso-|/sso|\bsso\b" docs/wiki/en docs/wiki/fr --include="*.md" | cut -d: -f1 | sort | uniq -c | sort -k2
     11 docs/wiki/en/deploy-proxy-dns.md
      2 docs/wiki/en/deploy-quickstart.md
     45 docs/wiki/en/deploy-sso-oidc.md
      1 docs/wiki/en/development.md
      1 docs/wiki/en/index.md
     10 docs/wiki/fr/deploy-proxy-dns.md
      2 docs/wiki/fr/deploy-quickstart.md
     46 docs/wiki/fr/deploy-sso-oidc.md
      1 docs/wiki/fr/development.md
      1 docs/wiki/fr/index.md
```

The pattern is word-bounded on purpose. A bare `grep -i sso` matches French **`ci-dessous`**
("below") and **`sslmode`**, which pulled nine unrelated pages into the first pass — a
measurement artifact, not a finding. Both languages yield the same five pages.

### 2. Is there any UI consumer of the mode?

```text
$ grep -rn "oidcMode" src/
src/core/api.js:34:  oidcMode: null,
src/core/api.js:165:  get oidcMode() {
src/core/api.js:166:    return state.oidcMode;
src/core/api.js:243:    state.oidcMode = ['pkce', 'secret', 'cert'].includes(r.data?.oidcMode) ? r.data.oidcMode : null;
src/pages/auth.js:79:   only. The /api/config oidcMode field stays (boot-frozen enum, tested). */
```

Four hits are the state field, its getter and the `/api/config` assignment — a value carried
in memory with no render path. The fifth is a **comment** recording the phase-133 removal of
the mode-aware sign-in hint. Nothing reads `api.oidcMode` to build markup.

### 3. Where the ruling is actually recorded

```text
$ grep -rn "mode disclosure lives\|never in the UI\|jamais dans l" CHANGELOG.md src/pages/auth.js docs/wiki docs/DEPLOY.md
CHANGELOG.md:27:… the mode-aware sign-in UI hint was removed at owner request — mode disclosure lives in the boot log and DEPLOY.md only (`/api/config oidcMode` kept, boot-frozen and tested).
docs/wiki/fr/deploy-sso-oidc.md:18:uniquement — jamais dans l’interface.
docs/wiki/en/deploy-sso-oidc.md:16:is rendered from a client-side guess. This mode disclosure lives in the documentation and
docs/wiki/en/deploy-sso-oidc.md:17:the boot log only — never in the UI.
```

**Correction to the phase context:** `docs/DEPLOY.md` does **not** carry this sentence
(zero hits). It documents the OIDC *operator surface* — env matrix, AADSTS symptom table,
rotation runbooks — not the UI-disclosure rule. The ruling's real carriers are the v3.16
CHANGELOG bullet, the phase-133 removal comment in `src/pages/auth.js:76-79`, and the wiki
twin. The audit records that finding rather than asserting a DEPLOY.md statement the
evidence does not show.

### 4. The disclosure sentences, quoted

- **EN** — `docs/wiki/en/deploy-sso-oidc.md:16-17`:
  > This mode disclosure lives in the documentation and the boot log only — never in the UI.
- **FR** — `docs/wiki/fr/deploy-sso-oidc.md:17-18`:
  > Cette divulgation de mode vit dans la documentation et le log de boot uniquement —
  > jamais dans l’interface.

Both are hard-wrapped in the source; the fence normalises whitespace before asserting, so a
re-wrap does not break it and a deletion still does.

## Per-page verdict

Verdict vocabulary: `disclosure-compliant` (states or respects the documentation-only rule),
`passing mention` (names SSO/OIDC in an operator or navigation context with no UI claim),
`violation` (must be empty).

| Page | Why it mentions SSO/OIDC | Verdict |
|------|--------------------------|---------|
| `en/deploy-sso-oidc.md` | The three-mode operator guide; states the disclosure rule explicitly | disclosure-compliant |
| `en/deploy-proxy-dns.md` | The two access doors under SSO; JIT provisioning, invite reconciliation, audit prefixes | passing mention |
| `en/deploy-quickstart.md` | Navigation link to the SSO page | passing mention |
| `en/development.md` | Test-suite description mentioning the OIDC doc pins | passing mention |
| `en/index.md` | Section index entry naming the operator guide | passing mention |
| `fr/deploy-sso-oidc.md` | FR twin of the operator guide; states the disclosure rule explicitly | disclosure-compliant |
| `fr/deploy-proxy-dns.md` | FR twin of the access-doors page | passing mention |
| `fr/deploy-quickstart.md` | FR navigation link to the SSO page | passing mention |
| `fr/development.md` | FR test-suite description | passing mention |
| `fr/index.md` | FR section index entry | passing mention |

## Probe families

Three regex families, applied to every page with whitespace normalised. Each was validated
against synthetic violations (it must match) and against the legitimate sentences above (it
must not).

| Probe | Catches | Example violation it matches |
|-------|---------|------------------------------|
| `ui-display-mode` | a UI noun followed by a display verb followed by "mode" | "The sign-in page shows the OIDC mode." / "L’interface affiche le mode." |
| `mode-badge` | a "mode badge/chip/pill/indicator" or "badge de mode" | "A mode badge in the header names it." / "Un badge de mode apparaît." |
| `mode-visible-in-ui` | "mode" + visible/shown/displayed/affiché + UI/interface | "The SSO mode is visible in the UI." |

Measured over the 62-file corpus: **0 hits**. Measured over the six synthetic violations:
**6/6 matched**. Measured over the two legitimate disclosure sentences: **0 false
positives**.

## Residual risk

The fence is a lexical guard, not a semantic one: a page could describe the mode without
using any of the three shapes (e.g. "the login screen tells operators which credential mode
is active"). It raises the cost of reintroducing a UI hint and names the file when one
appears; it does not make the class of mistake impossible. The stronger invariant remains
the source one — no render path reads `api.oidcMode` — and that is asserted separately by
the existing `/api/config` tests.
