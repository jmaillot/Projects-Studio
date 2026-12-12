# Phase 178: Gate Re-Freeze & Close - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-12
**Phase:** 178-Gate Re-Freeze & Close
**Areas discussed:** Gate recipe & prediction, Failure branches, Baseline rewrite scope, Tag & release mechanics, Plans & ordering, Exit state on negative, Milestone closure record

---

## Gate recipe & prediction

### Recipe du gate

| Option | Description | Selected |
|--------|-------------|----------|
| Réplique exacte de 175 | lint/format/build/test + skip reconciliation + D-06 + arbre evidence scellé | ✓ |
| Gate allégé (test seul) | npm test avec prédiction de la quadruple uniquement | |
| Complète sans evidence tree | receipts dans un record unique | |

**User's choice:** Réplique exacte de 175
**Notes:** la contrainte « no gate-mechanism rewrite » suggère exactement ça.

### Périmètre de la prédiction

| Option | Description | Selected |
|--------|-------------|----------|
| Chiffres exacts dérivés | 4 chiffres + exit 0 + digest attendu (dérivables des ajouts 176) | ✓ |
| Prédiction partielle | invariants seuls, tests/pass laissés ouverts | |
| Chiffres + durées | rend le match exact fragile | |

**User's choice:** Chiffres exacts dérivés

### Définition du candidat

| Option | Description | Selected |
|--------|-------------|----------|
| HEAD courant épinglé | SHA épinglé dans la prédeclaration avant le run | ✓ |
| SHA dédié désigné | dernier commit 176/177 verrouillé | |

**User's choice:** HEAD courant épinglé

### Preuve d'antériorité de la prédiction

| Option | Description | Selected |
|--------|-------------|----------|
| Fichier timestampé avant run | même discipline que 177 D-11 | ✓ |
| Prédeclaration via commit | la date de commit sert de preuve | |

**User's choice:** Fichier timestampé avant run

### Evidence tree

| Option | Description | Selected |
|--------|-------------|----------|
| Arbre 178-evidence/ | gate-raw/<SHA>/, skip-allowance.txt, manifests sha256 (append-only) | ✓ |
| Record unique sans arbre | receipts dans 178-GATE.md uniquement | |

**User's choice:** Arbre 178-evidence/

### Skip multiset prédit

| Option | Description | Selected |
|--------|-------------|----------|
| Multiset dérivé du code | 176 a remplacé 1 cas pg (89-02) par 2 (163-05) → 34, digest changé, allowance nommée | ✓ |
| Digest entrant inchangé | prédirait `7b68e6aa…` — probablement faux après 176 | |

**User's choice:** Multiset dérivé du code

---

## Failure branches

### Verdict en cas de mismatch

| Option | Description | Selected |
|--------|-------------|----------|
| Binaire + owner checkpoint | match → proceed ; mismatch → stop, owner décide (diagnostic / re-run / report) | ✓ |
| Un re-run autorisé | second run définitif quoi qu'il arrive | |
| Close avec divergence notée | affaiblit SC1 « matches exactly » | |

**User's choice:** Binaire + owner checkpoint

### Échec d'une commande (exit ≠ 0)

| Option | Description | Selected |
|--------|-------------|----------|
| Toute commande = binaire | mismatch → stop + owner checkpoint, pas de fix à chaud | ✓ |
| Fix à chaud autorisé | re-déplace des bytes, multiplie les runs | |

**User's choice:** Toute commande = binaire

### Attestation D-06 (flake)

| Option | Description | Selected |
|--------|-------------|----------|
| Réplique 175 | zéro failure marks/cancellations → attestation vide ; sinon honest negative | ✓ |
| Tolérance au bruit | affaiblit l'attestation | |

**User's choice:** Réplique 175

### Record du verdict

| Option | Description | Selected |
|--------|-------------|----------|
| 178-GATE.md unique | même shape que 175, verdict dans les deux branches, timestampé | ✓ |
| Deux records | receipt + verdict séparés | |

**User's choice:** 178-GATE.md unique

---

## Baseline rewrite scope

### Records recevant la nouvelle quadruple

| Option | Description | Selected |
|--------|-------------|----------|
| STATE + GATE + ROADMAP | un seul endroit canonique par rôle, pas de duplication | ✓ |
| Sweep exhaustif | PROJECT.md, RETROSPECTIVE, v3.27-INTEGRATION-CHECK aussi — plus de risque d'incohérence | |

**User's choice:** STATE + GATE + ROADMAP

### Scellement du nouveau skip multiset

| Option | Description | Selected |
|--------|-------------|----------|
| Allowance 175-style | skip-allowance.txt dans 178-evidence/, ADDED/REMOVED nommés, digest scellé v3.28 | ✓ |
| Texte seul | delta documenté dans 178-GATE.md sans fichier ni digest | |

**User's choice:** Allowance 175-style

### Référence scellée du skip multiset

| Option | Description | Selected |
|--------|-------------|----------|
| Référence v3.28 dans 178 | la référence 33-cases de 160 reste historique, inchangée | ✓ |
| Mettre à jour 160 en place | toucherait un arbre scellé antérieur — à éviter | |

**User's choice:** Référence v3.28 dans 178

### Matérialisation de « audit-open structuralement vide » (SC4)

| Option | Description | Selected |
|--------|-------------|----------|
| Vérif enregistrée dans GATE | grep/count sur les ledgers existants, résultat dans 178-GATE.md | ✓ |
| Record séparé 178-AUDIT-OPEN.md | disposition item par item | |

**User's choice:** Vérif enregistrée dans GATE

---

## Tag & release mechanics

### Schéma de tag

| Option | Description | Selected |
|--------|-------------|----------|
| v3.28.0 | minor bump, cohérent avec v3.27.0 et la convention repo | ✓ |
| v3.28 sans patch | casserait la convention des tags existants | |

**User's choice:** v3.28.0

### Commit taggé

| Option | Description | Selected |
|--------|-------------|----------|
| Commit candidat | le HEAD mesuré par le gate — bytes publiés = bytes mesurés | ✓ |
| Dernier commit | le SHA taggé divergerait du SHA mesuré | |

**User's choice:** Commit candidat

### Timing du bump package.json

| Option | Description | Selected |
|--------|-------------|----------|
| Avant le gate | dans le commit candidat — candidat cohérent, zéro byte après le run | ✓ |
| Après le gate | violerait « nothing moves bytes after this phase » | |

**User's choice:** Avant le gate

### Confirmation docker-publish (SC3)

| Option | Description | Selected |
|--------|-------------|----------|
| Verdict verbatim dans GATE | gh run list → run id + conclusion enregistrés verbatim | ✓ |
| Sans record | ne satisfait pas SC3 « recorded verbatim » | |

**User's choice:** Verdict verbatim dans GATE

### Ordre des commits records vs tag

| Option | Description | Selected |
|--------|-------------|----------|
| Records après tag | exemptés par la règle de tagging ; verdict docker-publish logiquement post-tag | ✓ |
| Tout avant le tag | logiquement impossible pour le verdict | |

**User's choice:** Records après tag

---

## Plans & ordering

### Découpage en plans

| Option | Description | Selected |
|--------|-------------|----------|
| 2 plans séquentiels | 178-01 (prédeclaration + gate + verdict) → 178-02 (baseline + tag + close) | ✓ |
| 1 plan unique | plus dur à vérifier et reprendre | |

**User's choice:** 2 plans séquentiels

### Point d'arrêt owner

| Option | Description | Selected |
|--------|-------------|----------|
| UAT après gate | owner voit la quadruple mesurée avant le tag | ✓ |
| Sans arrêt | verdict binaire seul | |

**User's choice:** UAT après gate

---

## Exit state on negative

| Option | Description | Selected |
|--------|-------------|----------|
| STATE blocked + owner | status « blocked », stopped-at explicite, reprise via décision owner | ✓ |
| Rester in_progress | moins explicite sur le blocage réel | |

**User's choice:** STATE blocked + owner

---

## Milestone closure record

| Option | Description | Selected |
|--------|-------------|----------|
| Dans 178-02 | v3.28-CLOSURE-RECORD.md même shape que v3.27 ; la close EST le livrable de 178 | ✓ |
| Pas de record | rompt la convention v3.27 | |

**User's choice:** Dans 178-02

---

## Agent's Discretion

- Wording de 178-PREDECLARATION.md au-delà des champs requis
- Layout interne de 178-evidence/ au-delà des artefacts nommés
- Commandes gh exactes pour le verdict docker-publish (résultat verbatim requis, mécanisme libre)
- Découpage en tâches à l'intérieur de 178-01 / 178-02

## Deferred Ideas

None — discussion stayed within phase scope.
