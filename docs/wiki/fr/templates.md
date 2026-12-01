---
title: Modèles
section: user-guide
order: 10
lang: fr
slug: templates
---

# Modèles

Les modèles transforment des configurations répétitives en un clic : un jeu
de tâches de démarrage pour un nouveau projet, ou une liste réutilisable
pour une tâche.

## Où vivent les modèles

![La section Modèles des paramètres, avec trois annotations numérotées](assets/templates.png)

1. **Modèles** — la section des paramètres qui contient tous les gabarits.
2. **Nouveau modèle** — ouvre l’éditeur sur un modèle vierge.
3. **Un modèle existant** — le crayon le modifie ; l’étoile le met en favori, la corbeille le supprime.

**Paramètres → Modèles** est le foyer des modèles. Il liste les modèles de
**tâches** et de **projets** avec un aperçu de leurs tâches et sous-tâches,
une étoile **Favori**, et un éditeur complet (**Nouveau modèle**, ou
modifiez-en un existant) : nom, icône, couleur, et l’arbre de tâches avec des
décalages d’échéance optionnels.

## Gabarits intégrés

Un nouveau projet peut démarrer de l’un des **six gabarits projet thématiques**
livrés avec Projects Studio, ou d’un projet vierge. Si les gabarits gênent, le
bouton **Masquer les gabarits intégrés** dans Paramètres → Modèles les retire
du modal de création (Projet vierge reste visible).

## Enregistrer les vôtres

- **Enregistrer comme modèle** depuis une tâche ou un projet existant —
  l’éditeur de modèle s’ouvre avec tout pré-rempli ; ajustez et enregistrez.
- Les tâches et projets déjà créés depuis un modèle ne sont pas affectés
  quand vous modifiez ou supprimez le modèle plus tard.
- Les modèles favoris sont épinglés sous **Favoris** dans le sélecteur de
  modèles.

## Décalages d’échéance

Les tâches d’un modèle peuvent porter des **décalages d’échéance** — un
nombre de jours relatifs au jour où le modèle est instancié. « 3 » signifie
« à échéance trois jours après la création ». Laissez le décalage vide pour
pas d’échéance. Le modèle reste ainsi intemporel : instanciez « Lancement
produit » aujourd’hui et chaque tâche tombe au bon jour à compter d’aujourd’hui.

## Importer depuis Markdown

**Importer .md** lit un fichier Markdown et le transforme en brouillon de
modèle — le brouillon s’ouvre dans l’éditeur ordinaire, pour **vérifier avant
d’enregistrer** ; un fichier cassé n’importe rien.

Le format :

```
---
kind: task | project
name: Rapport hebdomadaire
icon: clipboard          # nom d'icône Lucide optionnel
color: blue              # clé de palette optionnelle
priority: high           # modèles de tâches seulement, optionnel
---

Texte de notes ou de description.

## +3d Corriger la connexion   # une tâche (type projet) ou sous-tâche racine (type tâche)
### +4d Reproduire le plantage # une sous-tâche du titre précédent
  notes de la sous-tâche       # les lignes indentées deviennent les notes de la sous-tâche
```

- `kind` choisit un modèle de tâche ou de projet ; `name` est obligatoire.
- Les titres `##` sont des tâches ; les `###` s’imbriquent sous le `##`
  précédent ; les modèles de projet acceptent un troisième niveau avec `####`.
- Les décalages du style `+3d` / `-2d` sont des jours relatifs, ancrés au
  moment de l’instanciation ; un titre sans décalage n’a pas d’échéance.
- Des exemples téléchargeables (« Exemple : tâche » et « Exemple : projet »)
  sont proposés dans la fenêtre d’import comme points de départ.

Pour les détails du format côté éditeur, voir la section d’import de modèles
de la page [Modèles](templates.md).
