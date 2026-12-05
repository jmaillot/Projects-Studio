# Phase 148 Discussion Log

**Date:** 2026-12-05 · **Mode:** default (interactive) · **Phase:** 148 — Wiki UX — Search Empty State & 404 Breadcrumb

## Areas Discussed

### Empty-state content & placement
| Q | Options presented | Decision |
|---|---|---|
| Placement | Results zone / Dedicated block | Results zone (existing `#wiki-search-results`) |
| Content | Query + browse-all / Message only / With suggestions | Query + browse-all |
| Styling | Sibling class / Reuse hit style / Inline styles | Sibling class |

### Error-path behavior
| Q | Options presented | Decision |
|---|---|---|
| Failure display | Distinct error msg / Stay silent / You decide | Distinct "search unavailable" message |
| Recovery | Retry on input / Retry link / No retry | Retry on next input (existing lazy promise reset) |

### 404 breadcrumb shape
| Q | Options presented | Decision |
|---|---|---|
| Crumb tail | Home / Not Found / Home / {slug} / You decide | Localized "Page not found" tail, no slug in crumb |
| Slug anywhere | Slug in body / No slug anywhere / You decide | Slug (escaped) in body copy |
| Home link target | /wiki/{lang}/ / Site root / You decide | Language root |

### Accessibility contract
| Q | Options presented | Decision |
|---|---|---|
| Announcement | polite live region / role=status / You decide | aria-live="polite" (byte-parity interaction flagged for planning) |
| Message aria | Match switcher pattern / Minimal DOM / You decide | aria-disabled + no-href pattern, browse-all stays a real link |

### FR copy validation
| Q | Options presented | Decision |
|---|---|---|
| FR validation | UAT review / Pre-plan review / You decide | Owner reviews FR strings at UAT (v3.17 precedent) |

### 404 pin strategy
| Q | Options presented | Decision |
|---|---|---|
| Corpus pin | Pin 404 render / Case tests only | 404 body becomes pinned third corpus render |

### Missing-slug interplay
| Q | Options presented | Decision |
|---|---|---|
| Fence case | Extend fence case / Separate case | Extend missing-slug e2e case with breadcrumb assertions |

## Notes

- All four initially-selected areas plus three user-added areas (FR copy, pin strategy, missing-slug interplay) discussed to completion; two "explore more" rounds requested by user.
- Scope creep: none proposed.
- Key risk flagged during discussion: the `aria-live` attribute lives in the server shell HTML — potential conflict with the "only two 404 breadcrumbs may change" byte-parity constraint; deferred to planning with options (carve-out or client-rendered live region).

## Deferred Ideas

- None.
