# Phase 121 — Discussion Log

**Date:** 2026-11-29
**Mode:** default (interactive)

## Areas selected by user

Granularité archivage · Lieu des verdicts parcs · Forme des commits REL · Séquençage interne

## Questions and answers

### Granularité archivage
| # | Question | Options presented | Selected |
|---|---|---|---|
| 1 | Les 13 `git mv` — granularité de commits ? | Par opération / Par milestone / Tout en un | **Par opération** — 1 commit mv + 1 commit delete 101–105 + 1 commit lock |
| 2 | Où vivent les preuves (`diff -rq`, `R100`) ? | Phase dir / Phase dir + note par dossier | **Phase dir** |

### Lieu des verdicts parcs
| # | Question | Options presented | Selected |
|---|---|---|---|
| 3 | Où vit le classement PARK-01 ? | Phase dir + en-têtes KNOWN FLAKE / Phase dir seulement / Tout de suite partout | **Phase dir + en-têtes** — coordonnées corrigées + verdict d'une ligne dans les 3 fichiers de test ; WINDOWS.md attend la Phase 125 |
| 4 | Format de chaque verdict ? | Chemin + disposition / Chemin + extraits de code | **Chemin + disposition** |

### Forme des commits REL
| # | Question | Options presented | Selected |
|---|---|---|---|
| 5 | Découpe de commits REL-01..04 ? | Tout en 1 + test séparé / 3 commits / 1 commit unique | **3 commits** — (1) CHANGELOG + bump, (2) test release-identity, (3) annotation tag/version |
| 6 | Mécanique du bump ? | `npm version 3.13.0 --no-git-tag-version` / Édition manuelle | **npm version** |

### Séquençage interne
| # | Question | Options presented | Selected |
|---|---|---|---|
| 7 | Ordre des 4 opérations ? | REL → archive → purge → parcs / Parcs d'abord | **REL → archive → purge → parcs** |

## Wrap-up
- "D'autres zones grises ?" → **Prêt pour le contexte**

## Deferred ideas
- WINDOWS.md closure rows → Phase 125 (PARK-04)
- 6 e2e failures pré-existants + 2 transients connus → hors phase
- Sérialisation runner → R-20, parked

## the agent's discretion
- Rédaction de l'entrée CHANGELOG depuis MILESTONES.md + PROJECT.md §v3.13
- Placement de l'annotation dans v3.13-ROADMAP.md
- Structure interne du rapport de classement (verdict `chemin + disposition` obligatoire)
