---
title: MCP — Concepts
section: developer-guide
order: 15
lang: fr
slug: mcp-concepts
---

<!-- Dérivé de docs/MCP.md §3–§4 (moitié française) ; le canonique vit là-bas, toute divergence est un défaut de cette page. -->

# MCP — Concepts

Comment le serveur MCP modélise vos données, ce que voit un agent, et
comment lier un dossier local à un projet. Pour l'installation, voir
[MCP — Connecter un agent](mcp-connect-agent.md) ; pour la référence
complète des outils, voir le
[manuel des commandes](mcp-command-manual.md).

## Lier un dossier local à un projet

Le serveur MCP ne voit pas votre système de fichiers. La correspondance
dossier → projet vit dans le repo, là où l'agent la lit à chaque
session (c'est l'équivalent de l'URL git que Kanzo stocke dans ses
réglages) :

```markdown
<!-- AGENTS.md à la racine du repo -->

## Projects Studio

Le MCP `projects-studio` est connecté à l'espace « Acme ».
Toute tâche de ce repo vit dans le projet `KAN` (Kanban).
```

Les outils acceptent **le préfixe de clé** partout où un projet est
attendu (`create_task {"project": "KAN"}`), et `whoami` renvoie la
carte des projets — pas besoin d'ids internes ni d'aller-retours.

## Statuts de tâche (colonnes du tableau)

| id         | Colonne   |
| ---------- | --------- |
| `backlog`  | Backlog   |
| `todo`     | À faire   |
| `progress` | En cours  |
| `review`   | À valider |
| `done`     | Terminé   |

**Priorités** : `urgent`, `high`, `medium`, `low`.
**Statuts de projet** : `planning`, `active`, `risk`, `hold`,
`complete`.
**Dates** : toujours `YYYY-MM-DD`. **Estimation** : chaîne libre, ex.
`2d`, `4h`.

## Visibilité

Un agent voit exactement ce que voit son propriétaire dans le
navigateur — projets publics, projets privés dont il est membre ou
partagés à ses équipes. Une tâche d'un projet invisible répond
« not found » (pas d'oracle d'existence). Un `viewer` ne peut pas
écrire, même avec une clé `write`.

## Références

Les paramètres `project` acceptent l'id interne **ou** le préfixe de
clé (`KAN`) ; `assignee` accepte l'id de membre, **l'email** ou le
**nom exact**. Les réponses sont du JSON dans `content[0].text`.

## Concurrence

Chaque écriture passe par la même transaction immédiate que les
synchronisations navigateur (lecture de la ligne courante, édition,
`revision + 1`) — jamais d'écrasement aveugle.
