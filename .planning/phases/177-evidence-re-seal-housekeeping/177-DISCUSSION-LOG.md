# Phase 177: Evidence, Re-Seal & Housekeeping - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-12
**Phase:** 177-Evidence, Re-Seal & Housekeeping
**Areas discussed:** FLK-03 run (REOPEN-01), D89-01 disposition (REOPEN-02), Retrait seeds (SEAL-01), Re-scellements wiki/eslint (SEAL-02/03)

---

## FLK-03 run (REOPEN-01)

| Option | Description | Selected |
|--------|-------------|----------|
| Réplique 174 intégrale | Même structure que 174-02 : prédeclaration avant, 13 cells (2 loaded + 11 isolates), ledger jsonl, verdict avant interprétation | ✓ |
| Version allégée | 1 loaded + 3-4 isolates ciblés | |
| Loaded seul | Un seul run full-suite avec watch signature | |

| Option | Description | Selected |
|--------|-------------|----------|
| Predeclared binaire | 0 red → terminal re-affirmé ; ≥1 red → réouverture honnête | ✓ |
| Binaire + branche ambiguë | Trois branches, owner décide sur résultat ambigu | |

| Option | Description | Selected |
|--------|-------------|----------|
| HEAD courant, SHA pinné | HEAD au moment de la phase = candidat de facto | ✓ |
| Candidat désigné explicitement | SHA précis désigné avant la run | |

| Option | Description | Selected |
|--------|-------------|----------|
| Evidence dir 177 | Arborescence 177-evidence/ + manifest jsonl append-only | ✓ |
| Record unique inline | Digests inline dans un seul record | |

**User's choice:** Réplique 174 intégrale, verdict binaire, HEAD pinné, evidence dir dédié.
**Notes:** Evidence strength chosen over cost savings.

---

## D89-01 disposition (REOPEN-02)

| Option | Description | Selected |
|--------|-------------|----------|
| Close définitif, record-only | Record citant décision owner 2026-12-10 + trigger consommé, aucune tentative fabriquée | ✓ |
| Réouverture autorisée | Nouveau run CI discriminating — nécessiterait nouvelle autorisation, contraire à 2026-12-10 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Record dédié cross-linké | 177-D89-01-CLOSURE.md cross-linkant 167/165/174 + décision owner | ✓ |
| Section dans le record FLK-03 | Plus compact mais mélange deux exigences | |

**User's choice:** Close définitif record-only, record dédié cross-linké.
**Notes:** —

---

## Retrait seeds (SEAL-01)

| Option | Description | Selected |
|--------|-------------|----------|
| Tout le shipped/implemented | Les 6 fichiers retirés, dossier vide — SC3 strictement satisfait | ✓ |
| Les 2 nommées seulement | SC3 lu comme « les 2 nommées retirées » — interprétation fragile | |
| 4 SEED-* shipped | Les 2 seeds v3.3 gardées comme archives | |

| Option | Description | Selected |
|--------|-------------|----------|
| Suppression + record dédié | Fichiers supprimés, disposition enregistrée (git garde l'historique) | ✓ |
| Archive en sous-dossier | seeds/retired/ — arborescence conservée | |

**User's choice:** Périmètre complet (6 fichiers), suppression + record de disposition.
**Notes:** —

---

## Re-scellements wiki/eslint (SEAL-02/03)

| Option | Description | Selected |
|--------|-------------|----------|
| Re-check 4 items à HEAD | Checks file:line frais + SHA ; casse → owner checkpoint | ✓ |
| Citation sans re-mesure | Verdict 171 recopié — ne satisfait pas SC4 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Run mesuré frais | npx eslint . frais, exit code + SHA ; erreurs → owner décide | ✓ |
| Run + halt si erreurs | Checkpoint owner strict avant toute action | |

| Option | Description | Selected |
|--------|-------------|----------|
| Record unique 2 sections | 177-RESEAL-RECORD.md (wiki + eslint), timestamps prédeclaration | ✓ |
| Deux records séparés | 177-WIKI-RESEAL.md + 177-ESLINT-RESEAL.md | |

**User's choice:** Re-check wiki à HEAD, run eslint frais mesuré, record unique.
**Notes:** Prédeclaration horodatée avant les runs pour SC5.

---

## the agent's Discretion

- Ordre interne des plans (D89-01/seeds indépendants ; FLK-03 avant la mise à jour du ledger de fin de phase)
- Adaptation mécanique des recettes de cells à l'arbre courant (structure 13/2+11 inchangée)
- Wording des records au-delà des citations owner verbatim

## Deferred Ideas

None — discussion stayed within phase scope.
