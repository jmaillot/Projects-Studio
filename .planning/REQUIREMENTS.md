# Milestone v3.28 Requirements: Zero Open

**Milestone Goal:** Close without exception every remaining open or poorly-sealed point — the acknowledged v3.27 debt, the mis-filed terminal items, and one final predeclared reopen attempt on the honest negatives — so that after this milestone `audit-open` is structurally empty and no carrier survives.

## Active Requirements

### Dette v3.27 (disposition ledger 175-REVIEW + validation 172)

- [x] **DEBT-01**: Les rows WR-01..WR-04 de `175-REVIEW-DISPOSITION.md` sont chacune résolues sur l'arbre (wording CHANGELOG corrigé, exemption de fixture eslint épinglée par assertion) — ledger passé à `open: 0`
- [x] **DEBT-02**: Les gaps W-3/W-4 du slicer `routeWindow` sont couverts par des cas de test nommés (couverture élargie sans changer le contrat)
- [x] **DEBT-03**: Le task 172-02-02 (flows humains timer : tick, hidden-tab, live) est exécutable ou couvert par un pin automatisé — plus aucun `human_needed` résiduel

### Réouverture predeclared (négatifs honnêtes)

- [x] **REOPEN-01**: FLK-03 fait l'objet d'une dernière tentative de réouverture sur preuve fraîche, predeclared verdict — soit re-affirmé terminal avec preuve nouvelle, soit rouvert honnêtement
- [x] **REOPEN-02**: D89-01 reçoit sa disposition finale scellée (record-only → close définitif ou verdict de réouverture)

### Re-scellement & housekeeping

- [x] **SEAL-01**: Les 2 seeds shipped (`SEED-261203-09i`, `SEED-261130`) sont retirés proprement du dossier `seeds/` (dossier vide ou uniquement seeds vivantes)
- [x] **SEAL-02**: Le verdict wiki v3.17 (items adjudiqués en 171) est re-scellé sur preuve mesurée à HEAD — ou transformé en travail neuf si la preuve manque
- [x] **SEAL-03**: Le verdict eslint v3.18 est re-scellé sur un `npx eslint .` mesuré à HEAD — ou le sweep est fait si des erreurs réapparaissent

### Gate

- [x] **QUAL-04**: Le gate re-frozen une fois en fin de milestone — nouvelle quadruple mesurée (prédiction écrite avant), house standard mise à jour vers la baseline v3.28, tag `v*` + docker-publish confirmé

## Future Requirements

Aucun — ce milestone ne reporte rien. Tout ce qui n'est pas fermé ici doit l'être par un verdict explicite (terminal, fixé, ou waived avec raison), jamais par un carry silencieux.

## Out of Scope

- **Nouvelle fonctionnalité produit** hors dette/pins — le timer est shipped (v3.20, Phase 144), l'OIDC multi-modes est shipped (v3.16, Phases 130–133) : aucun travail de feature ne rentre ici.
- **Retag / re-release v3.27** — `v3.27.0` est scellé et publié ; les corrections de wording passent par la release v3.28.
- **Réécriture du mécanisme de gate ou du qualify instrument** — seules les baseline figures évoluent.

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DEBT-01 | Phase 176 | Complete |
| DEBT-02 | Phase 176 | Complete |
| DEBT-03 | Phase 176 | Complete |
| REOPEN-01 | Phase 177 | Complete |
| REOPEN-02 | Phase 177 | Complete |
| SEAL-01 | Phase 177 | Complete |
| SEAL-02 | Phase 177 | Complete |
| SEAL-03 | Phase 177 | Complete |
| QUAL-04 | Phase 178 | Complete |

Coverage: 9/9 requirements mapped ✓ (count = this file's own requirement bullets / traceability rows — corrected from the inherited 10/10; no orphans, no duplicates)
