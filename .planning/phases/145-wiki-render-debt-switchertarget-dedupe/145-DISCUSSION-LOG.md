# Phase 145: Wiki Render Debt — `switcherTarget` Dedupe - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-04
**Phase:** 145 — Wiki Render Debt — `switcherTarget` Dedupe
**Areas discussed:** Contract direction, Option naming, Verification scope

---

## Contract direction

| Option | Description | Selected |
|--------|-------------|----------|
| Adapt call site (Recommended) | Keep helper returning the full /wiki/{lang}/ URL; server.js adapts. Zero test churn in wiki-i18n's 13 rows. | ✓ |
| Retitle helper | Change the helper's contract to slug-or-null to match what renderPage consumes; update its unit tests accordingly. | |

Follow-up: bridge method — pass URL through renderPage (selected) vs strip prefix at call site.

| Option | Description | Selected |
|--------|-------------|----------|
| Strip prefix at call site | server.js derives the slug from the helper's URL. | |
| Pass URL through (Recommended) | renderPage accepts the URL directly; template emits it as-is. | ✓ |

Follow-up: null → disabled rule location — moves into renderPage (selected: yes, null = disabled; template's greyed rendering untouched).

**User's choice:** Adapt call site; pass URL through; null → disabled inside renderPage.
**Notes:** Matches the roadmap's research flag resolution; avoids touching wiki-i18n's 13 rows.

---

## Option naming

| Option | Description | Selected |
|--------|-------------|----------|
| Keep langSwitchTarget (Recommended) | Option still means "where the switcher points"; only the value's shape changes. | ✓ |
| Rename to langSwitchHref | Signals URL-vs-slug in the name; touches renderPage signature and callers. | |

Follow-up: doc updates — comment-only (selected) vs docs sweep.

**User's choice:** Keep `langSwitchTarget`; comment-only updates.
**Notes:** No planning/docs files change for the naming.

---

## Verification scope

| Option | Description | Selected |
|--------|-------------|----------|
| All pages + 404 (Recommended) | Diff every /wiki/{lang}/{slug} page in both languages plus index and 404 path. | ✓ |
| Index pages only | Only /wiki/{en}/ and /wiki/fr/ as literally stated in the success criteria. | |
| Fence + index smoke | Rely on corpus fence + one index render diff. | |

Follow-up: "before" render source — pre-change tree (selected) vs logical equivalent-render.

Follow-up: artifact form — re-runnable plan gate artifact (selected) vs ad-hoc noted only.

**User's choice:** All pages + 404, pre-change tree, re-runnable gate artifact.
**Notes:** Consistent with the v3.17 two-anonymous-renders pattern.

---

## the agent's Discretion

- Mechanics/location of the re-runnable render-diff script.
- Wording of updated comments/docblocks.

## Deferred Ideas

None.
