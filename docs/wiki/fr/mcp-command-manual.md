---
title: MCP — Manuel des commandes (64 outils)
section: developer-guide
order: 16
lang: fr
slug: mcp-command-manual
---

<!-- Dérivé de docs/MCP.md §5–§7 (moitié française) ; le canonique vit là-bas, toute divergence est un défaut de cette page. -->

# MCP — Manuel des commandes (64 outils)

Pour chaque commande : les paramètres (★ = obligatoire), un exemple
d'`arguments` tel qu'envoyé dans `tools/call`, et la réponse. 64 outils
au total — 25 de lecture, 39 d'écriture. L'installation vit dans
[MCP — Connecter un agent](mcp-connect-agent.md) ; le modèle de données
dans [MCP — Concepts](mcp-concepts.md).

## Sommaire

- [Contexte](#contexte) — `whoami`, `list_projects`, `get_project`, `list_members`, `list_teams`, `list_labels`, `list_notifications`, `list_activity`, `get_prefs`, `list_invites`
- [Tâches — lecture](#tâches--lecture) — `list_tasks`, `get_task`, `search_tasks`, `search_tasks_advanced`, `list_comments`
- [Suivi du temps](#suivi-du-temps) — `task_time`, `workspace_time_report`, `log_time`
- [Tâches — écriture](#tâches--écriture) — `create_task`, `create_tasks`, `update_task`, `move_task`, `reorder_task`, `handoff_task`, `archive_task`, `restore_task`
- [Sous-tâches & dépendances](#sous-tâches--dépendances) — `add_subtask`, `toggle_subtask`, `rename_subtask`, `remove_subtask`, `set_dependencies`
- [Commentaires](#commentaires) — `add_comment`, `delete_comment`
- [Prompts](#prompts) — `daily-standup`, `triage-backlog`, `prepare-review`
- [Projets — écriture](#projets--écriture) — `create_project`, `update_project`, `add_milestone`, `remove_milestone`, `add_project_member`, `remove_project_member`, `archive_project`, `restore_project`
- [Équipes](#équipes) — `create_team`, `update_team`, `delete_team`, `add_team_member`, `remove_team_member`
- [Membres & invitations](#membres--invitations) — `invite_member`, `update_member`, `remove_member`
- [Labels — écriture](#labels--écriture) — `create_label`, `update_label`
- [Templates](#templates) — `list_templates`, `create_task_from_template`, `create_project_from_template`
- [Notifications — écriture](#notifications--écriture) — `mark_notification_read`, `send_notification`
- [Vues enregistrées](#vues-enregistrées) — `list_views`, `run_view`
- [Espace de travail](#espace-de-travail) — `update_workspace`
- [Sauvegardes & gouvernance](#sauvegardes--gouvernance) — `get_backup_status`, `list_backup_runs`, `verify_backup_checksum`, `list_group_mappings`, `list_governance_findings`
- [Erreurs (Errors)](#erreurs-errors)
- [Notes d'implémentation (Implementation notes)](#notes-dimplémentation-implementation-notes)

## Contexte

### `whoami`

Identifie la clé et l'espace — **à appeler en premier** quand on reprend
une session. Paramètres : aucun.

```json
{}
```

```json
{
  "workspace": { "id": "ws_default", "name": "Acme", "slug": "acme" },
  "user": { "id": "u1", "name": "Marie", "email": "marie@example.com" },
  "role": "Owner",
  "scope": "write",
  "keyPrefix": "psk_live_9xk2ab",
  "expiresAt": 1798761600000,
  "statuses": ["backlog", "todo", "progress", "review", "done"],
  "projects": [
    { "id": "p1", "key": "KAN", "name": "Kanban" },
    { "id": "p2", "key": "WEB", "name": "Site web" }
  ]
}
```

### `list_projects`

Liste les projets avec compteurs de tâches. Paramètres : aucun.

```json
{}
```

```json
{
  "workspace": { "id": "ws_default", "name": "Acme", "slug": "acme" },
  "statuses": ["backlog", "todo", "progress", "review", "done"],
  "projects": [{ "id": "p1", "key": "KAN", "name": "Kanban", "description": "Le board produit", "status": "active", "openTasks": 12, "totalTasks": 40 }]
}
```

### `get_project`

Le détail d'un projet.

| Param       | Type   | Notes                            |
| ----------- | ------ | -------------------------------- |
| `project` ★ | string | id **ou préfixe de clé** (`KAN`) |

```json
{ "project": "KAN" }
```

Réponse : `id`, `key`, `name`, `description`, `status`, `private`,
`lead`, `leadName`, `members[]` (`{id, name}`), `milestones[]`,
`tasksByStatus` (compteurs par statut, tâches non archivées).

### `list_members`

Les membres de l'espace — la source des `assignee`. Paramètres : aucun.

```json
{ "members": [{ "id": "m1", "name": "Marie", "email": "marie@example.com", "role": "Owner" }] }
```

### `list_teams`

Les équipes de l'espace (définitions + membres résolus). Paramètres :
aucun.

```json
{
  "teams": [
    {
      "id": "dev",
      "name": "Dév",
      "color": "#5B8DEF",
      "members": [
        { "id": "m1", "name": "Marie" },
        { "id": "m2", "name": "Karim" }
      ]
    }
  ]
}
```

### `list_labels`

Le catalogue fermé des labels du workspace, avec compteurs de tâches
non archivées. Les tâches ne stockent que ces ids dans `labels[]`.

```json
{
  "labels": [
    { "id": "design", "name": "Design", "count": 4 },
    { "id": "bug", "name": "Bug", "count": 9 }
  ],
  "other": 0
}
```

### `list_activity`

Le fil d'activité récent de l'espace, du plus récent au plus ancien,
avec les noms résolus.

| Param   | Type         | Défaut | Notes            |
| ------- | ------------ | ------ | ---------------- |
| `limit` | entier 1–100 | 30     | Nombre d'entrées |

```json
{ "limit": 5 }
```

```json
{
  "total": 5,
  "activity": [
    {
      "verb": "moved",
      "by": "m1",
      "byName": "Marie",
      "task": "t9",
      "taskTitle": "Corriger le tri",
      "project": "p1",
      "projectName": "Kanban",
      "at": 1762400000000,
      "extra": { "kind": "statusMoved", "from": "todo", "to": "progress" }
    }
  ]
}
```

Les verbes sont les mêmes que la page Activité de l'app : `created`,
`moved`, `completed`, `renamed`, `assigned`, `commentedOn`,
`addedSubtaskTo`, `completedSubtaskOn`, `reopenedSubtaskOn`, `archived`,
`restored`, `createdProject`, `projectStatusChanged`,
`changedPriorityOf`, `changedDueDateOf`, `changedStartDateOf`,
`updatedLabelsOn`, `estimated`, `updatedDependenciesOf`…

### `list_notifications`

La boîte de réception de l'espace (mentions, attributions,
déplacements), du plus récent au plus ancien, avec les noms résolus.

| Param        | Type         | Défaut  | Notes                       |
| ------------ | ------------ | ------- | --------------------------- |
| `unreadOnly` | booléen      | `false` | Ne montrer que les non-lues |
| `limit`      | entier 1–100 | 30      |                             |

```json
{ "unreadOnly": true, "limit": 10 }
```

```json
{
  "total": 1,
  "notifications": [
    {
      "id": "n7",
      "to": "m1",
      "toName": "Marie",
      "type": "assigned",
      "by": "m2",
      "byName": "Karim",
      "task": "t42",
      "taskTitle": "Ajouter le mode sombre",
      "project": "p1",
      "projectName": "Kanban",
      "snippet": "",
      "at": 1762400000000,
      "read": false
    }
  ]
}
```

### `get_prefs`

Les préférences effectives de l'espace pour cette clé (défauts du code
fusionnés avec les prefs du workspace). Lecture seule — les
préférences par utilisateur vivent côté client ; il n'existe pas
d'outil d'écriture. Paramètres : aucun.

```json
{ "prefs": { "theme": "system", "weekStart": 1, "dateFmt": "MMM d" }, "scope": "workspace", "note": "per-user overrides live client-side; these are the workspace-effective values" }
```

### `list_invites`

Les invitations de join en attente de l'espace. Réservé
**admin/owner**. Paramètres : aucun.

```json
{ "invites": [{ "email": "lea@example.com", "role": "member", "teams": [], "project": null, "createdAt": 1762400000000, "expiresAt": 1763000000000 }] }
```

## Tâches — lecture

### `list_tasks`

| Param      | Type         | Défaut | Notes                               |
| ---------- | ------------ | ------ | ----------------------------------- |
| `project`  | string       | —      | id ou préfixe de clé                |
| `status`   | enum         | —      | un des 5 statuts                    |
| `assignee` | string       | —      | id de membre (voir `list_members`)  |
| `limit`    | entier 1–200 | 50     | Triées par mise à jour décroissante |

```json
{ "project": "KAN", "status": "todo", "limit": 20 }
```

```json
{
  "total": 2,
  "tasks": [
    {
      "id": "t9",
      "key": "KAN-104",
      "title": "Corriger le tri",
      "status": "todo",
      "project": "p1",
      "projectKey": "KAN",
      "assignee": "m1",
      "assigneeName": "Marie",
      "priority": "high",
      "due": "2026-11-20",
      "labels": ["bug"],
      "subtasksTotal": 3,
      "subtasksDone": 1,
      "updated": 1762400000000
    }
  ]
}
```

### `get_task`

Une tâche en détail.

| Param  | Type   | Notes          |
| ------ | ------ | -------------- |
| `id` ★ | string | id de la tâche |

```json
{ "id": "t9" }
```

Réponse : tout de `list_tasks` plus `description` (HTML simple),
`start`, `estimate`, `dependencies` (ids), `subtasks[]`
(`{id, title, done}` — les `id` servent à `toggle_subtask`),
`projectName`, `commentsCount`.

### `search_tasks`

Recherche plein-texte (titres, descriptions, clés), insensible à la
casse et aux accents. Pour des requêtes expressives — filtres et
composition plein-texte — voir `search_tasks_advanced`.

| Param     | Type        | Défaut | Notes                |
| --------- | ----------- | ------ | -------------------- |
| `query` ★ | string      | —      | ex. `tri`, `kan-104` |
| `limit`   | entier 1–50 | 20     |                      |

```json
{ "query": "kan-104" }
```

### `search_tasks_advanced`

Recherche avancée : plein-texte (insensible à la casse et aux accents)
**composé** avec des filtres (status, assignee, labels, dueFrom/dueTo,
project). L'intersection vide renvoie un résultat vide — jamais de
repli non filtré. Classement par pertinence du match (pas par mise à
jour). Au moins une requête **ou** un filtre est requis.

| Param               | Type          | Défaut | Notes                              |
| ------------------- | ------------- | ------ | ---------------------------------- |
| `query`             | string        | —      | texte libre ; filtres seuls admis  |
| `status`            | enum          | —      | un des 5 statuts                   |
| `assignee`          | string        | —      | id, email ou nom exact             |
| `labels`            | string[] ≤ 10 | —      | ids du catalogue                   |
| `dueFrom` / `dueTo` | string        | —      | `YYYY-MM-DD` (bornes incluses)     |
| `project`           | string        | —      | id ou préfixe de clé               |
| `limit`             | entier 1–200  | 50     |                                    |

```json
{ "query": "migration", "status": "todo", "labels": ["email"] }
```

```json
{ "query": "migration", "filters": { "status": "todo", "labels": ["email"] }, "total": 1, "tasks": [{ "id": "t42", "key": "KAN-107", … }] }
```

### `list_comments`

Les commentaires d'une tâche, du plus ancien au plus récent.

| Param    | Type   | Notes          |
| -------- | ------ | -------------- |
| `task` ★ | string | id de la tâche |

```json
{
  "task": "t9",
  "total": 1,
  "comments": [{ "id": "c1", "by": "m1", "authorName": "Marie", "at": 1762400000000, "text": "Reproduit sur staging." }]
}
```

## Suivi du temps

Trois outils par-dessus le modèle du temps consigné (les minutes sont
toujours des **entiers bruts**, 0 n'est jamais une valeur). `task_time` et
`workspace_time_report` sont des outils de lecture ; `log_time` est le seul
des trois à écrire et exige une clé `write` **et** le rôle membre (les
lecteurs sont refusés). La visibilité suit l'espace : les rapports ne
couvrent que les projets visibles par le membre de la clé, et le DÉTAIL des
entrées suit les rôles — un membre voit ses propres lignes, un
admin/propriétaire voit toutes les lignes autorisées avec les noms
résolus, un lecteur obtient les totaux avec **zéro** ligne. Les totaux ne
dépendent jamais de la visibilité des entrées.

### `task_time`

Le temps consigné d'une tâche : le total du sous-arbre (entrées propres +
toutes les sous-tâches, à toute profondeur), les lignes visibles et une
carte plate `{id, title, total}` des sous-tâches. Sans borne temporelle —
utilisez `workspace_time_report` pour des plages de dates.

| Param  | Type   | Notes                                                |
| ------ | ------ | ---------------------------------------------------- |
| `task` ★ | string | id de tâche **ou** clé complète (ex. `KAN-104`), correspondance exacte |

```json
{ "task": "KAN-104" }
```

```json
{
  "total": 860,
  "entries": [{ "id": "te1", "memberId": "m1", "minutes": 90, "date": "2026-12-02", "note": "", "subtaskId": "s2", "memberName": "Marie" }],
  "subtasks": [{ "id": "s1", "title": "Design", "total": 120 }, { "id": "s2", "title": "Build", "total": 45 }]
}
```

### `workspace_time_report`

Un cumul en minutes par projet pour une plage de dates — totaux et
seaux par projet/membre uniquement (jamais les lignes d'entrées, les notes
ni les e-mails).

| Param     | Type   | Notes                                                                |
| --------- | ------ | -------------------------------------------------------------------- |
| `project` | string | optionnel — id de projet ou clé insensible à la casse ; par défaut, tous les projets visibles |
| `from`    | string | optionnel `YYYY-MM-DD`, inclusif ; omis ou vide pour une borne ouverte |
| `to`      | string | optionnel `YYYY-MM-DD`, inclusif ; omis ou vide pour une borne ouverte |

```json
{ "project": "KAN", "from": "2026-12-01", "to": "2026-12-07" }
```

```json
{
  "range": { "from": "2026-12-01", "to": "2026-12-07" },
  "totalMinutes": 945,
  "byProject": [{ "projectId": "p1", "key": "KAN", "name": "Kanban", "minutes": 945 }],
  "byMember": [{ "memberId": "m1", "name": "Marie", "minutes": 600 }, { "memberId": "m2", "name": "Alex", "minutes": 345 }]
}
```

Une plage mal formée ou inversée est refusée avec `timeRangeInvalid —
from/to must each be a real date (YYYY-MM-DD), and "from" must not be after
"to"`.

### `log_time`

Consigne **une** entrée attribuée au membre de l'espace porté par la clé —
pas d'usurpation de membre, pas de lot, pas d'édition ni de suppression via
MCP. La date par défaut vaut **aujourd'hui dans le fuseau stocké de
l'acteur** ; un `YYYY-MM-DD` passé peut être donné explicitement (jamais
une date future). Les notes acceptent une chaîne vide explicite. Chaque
succès incrémente la révision du document une fois, est audité
(`mcp.log_time`) et ajoute une ligne d'activité ; une écriture de temps
seule ne touche jamais la recherche de tâches.

| Param     | Type    | Notes                                                               |
| --------- | ------- | ------------------------------------------------------------------- |
| `task` ★  | string  | id de tâche **ou** clé complète (ex. `KAN-104`), correspondance exacte |
| `subtask` | string  | optionnel — id de sous-tâche de cette tâche (exact — pas de recherche globale) |
| `minutes` ★ | number | minutes entières, 1–1440 (aucune coercition : `"30"` ou `true` est refusé) |
| `date`    | string  | optionnel `YYYY-MM-DD`, aujourd'hui dans le fuseau de l'acteur si omis |
| `note`    | string  | optionnel, 500 caractères au maximum                                 |

```json
{ "task": "KAN-104", "subtask": "s2", "minutes": 25, "note": "Test flaky allégé" }
```

```json
{
  "entry": { "id": "te9", "memberId": "m1", "minutes": 25, "date": "2026-12-04", "note": "Test flaky allégé", "created": 1791460000000, "updated": 1791460000000 },
  "taskTotal": 885,
  "projectId": "p1"
}
```

Les refus portent des codes figés avec les textes existants :
`timeEntryMinutes` (minutes entières 1–1440), `timeEntryDate` (une vraie
date, pas dans le futur), `timeEntryNote` (500 caractères),
`timeEntryInvalid`, `timeEntryForbidden` (lecteurs, absence d'identité
membre, ou projet que vous ne pouvez pas éditer — le seuil est ≥ *Can
edit*), `timeEntryProjectArchived` (les projets archivés sont en lecture
seule).

## Tâches — écriture

Toutes ces commandes exigent une clé `write` **et** un rôle au moins
membre.

### `create_task`

| Param         | Type           | Notes                                                                                                     |
| ------------- | -------------- | --------------------------------------------------------------------------------------------------------- |
| `project` ★   | string         | id ou préfixe de clé                                                                                      |
| `title` ★     | string ≤ 200   |                                                                                                           |
| `description` | string ≤ 20000 | texte brut ou HTML simple                                                                                 |
| `status`      | enum           | défaut `todo`                                                                                             |
| `assignee`    | string         | id, **email** ou **nom exact**                                                                            |
| `priority`    | enum           | `urgent`/`high`/`medium`/`low`                                                                            |
| `due`         | string         | `YYYY-MM-DD`                                                                                              |
| `start`       | string         | `YYYY-MM-DD`                                                                                              |
| `labels`      | string[] ≤ 10  | ids du catalogue (`list_labels`)                                                                          |
| `subtasks`    | string[] ≤ 20  | titres — créées non cochées                                                                               |
| `position`    | enum           | `top`/`bottom` — défaut `bottom` (rang dans la colonne)                                                   |
| `recur`       | enum           | `Daily` / `Weekly` / `Every 2 weeks` / `Monthly` — à l'accomplissement, l'échéance glisse automatiquement |

```json
{
  "project": "KAN",
  "title": "Ajouter le mode sombre",
  "status": "backlog",
  "assignee": "marie@example.com",
  "priority": "medium",
  "due": "2026-12-01",
  "labels": ["ui"]
}
```

```json
{
  "created": true,
  "task": {
    "id": "t42",
    "key": "KAN-107",
    "title": "Ajouter le mode sombre",
    "status": "backlog",
    "assignee": "m1",
    "assigneeName": "Marie",
    "projectKey": "KAN",
    "due": "2026-12-01"
  }
}
```

La clé de tâche (`KAN-107`) est séquencée automatiquement d'après les
clés existantes du projet.

### `update_task`

Tous les paramètres sont optionnels sauf `id` ; seuls ceux fournis sont
modifiés. Champs date/`priority`/`assignee` acceptent `null` pour
effacer.

| Param           | Type           | Notes                                                                            |
| --------------- | -------------- | -------------------------------------------------------------------------------- |
| `id` ★          | string         |                                                                                  |
| `title`         | string ≤ 200   |                                                                                  |
| `description`   | string ≤ 20000 |                                                                                  |
| `due` / `start` | string \| null | `YYYY-MM-DD`, ou `null` pour effacer                                             |
| `estimate`      | string \| null | ex. `2d`, `4h`                                                                   |
| `priority`      | enum \| null   |                                                                                  |
| `labels`        | string[] ≤ 10  | remplace la liste                                                                |
| `recur`         | enum \| null   | `Daily`/`Weekly`/`Every 2 weeks`/`Monthly`, ou `null` pour arrêter la récurrence |
| `assignee`      | string \| null | id, email, nom exact — ou `null` pour désattribuer                               |

```json
{ "id": "t42", "priority": "high", "estimate": "3d", "due": null }
```

Pour changer de colonne, utiliser `move_task` (les verbes d'activité
diffèrent : `moved`/`completed` vs `changedPriorityOf` etc.).

### `move_task`

Déplace une tâche dans une colonne — toute transition est permise.

| Param      | Type   | Notes            |
| ---------- | ------ | ---------------- |
| `id` ★     | string |                  |
| `status` ★ | enum   | un des 5 statuts |

```json
{ "id": "t42", "status": "review" }
```

Aller vers `done` produit le verbe `completed` avec
`extra.statusMoved` ; les autres transitions produisent `moved`.

### `reorder_task`

Change la position d'une tâche **dans sa colonne** (projet + statut
inchangés). Fournir exactement un des quatre indicateurs de position.

| Param    | Type    | Notes                                                     |
| -------- | ------- | --------------------------------------------------------- |
| `id` ★   | string  | tâche à déplacer                                          |
| `top`    | booléen | place en tête de colonne                                  |
| `bottom` | booléen | place en fin de colonne                                   |
| `before` | string  | id de la tâche devant laquelle s'insérer (même colonne)   |
| `after`  | string  | id de la tâche derrière laquelle s'insérer (même colonne) |

```json
{ "id": "t42", "top": true }
```

```json
{ "reordered": true, "task": { "id": "t42", "order": 41.5, "columnSize": 7 } }
```

### `create_tasks`

Crée plusieurs tâches **en une transaction** (max 20) — idéal quand un
agent découpe un ticket en sous-livrables : un seul aller-retour,
atomicité garantie, clés de tâche séquencées sans collision. Chaque
élément de `tasks[]` porte les champs de `create_task` **moins**
`project`.

| Param       | Type          | Notes                                                                    |
| ----------- | ------------- | ------------------------------------------------------------------------ |
| `project` ★ | string        | id ou préfixe de clé — commun à toutes les tâches                        |
| `tasks` ★   | object[] ≤ 20 | `{title ★, description, status, assignee, priority, due, labels, recur}` |

```json
{
  "project": "KAN",
  "tasks": [
    { "title": "Écrire les tests du tri", "priority": "high", "assignee": "marie@example.com" },
    { "title": "Mettre à jour la doc", "status": "backlog" }
  ]
}
```

```json
{ "created": 2, "tasks": [ { "id": "t51", "key": "KAN-108", "title": "Écrire les tests du tri", … }, { "id": "t52", "key": "KAN-109", … } ] }
```

### `handoff_task`

Le geste de fin de travail d'un agent, **atomique** : déplace la tâche
vers `review`, réattribue optionnellement, et publie un commentaire de
synthèse — une transaction, un fil d'activité cohérent.

| Param      | Type          | Notes                                                 |
| ---------- | ------------- | ----------------------------------------------------- |
| `id` ★     | string        |                                                       |
| `summary`  | string ≤ 4000 | synthèse publiée en commentaire (vous comme auteur)   |
| `assignee` | string        | re-attribue avant le déplacement (id, email, nom)     |

```json
{ "id": "t42", "assignee": "karim@example.com", "summary": "Mode sombre livré : tokens + tests visuels passés." }
```

```json
{ "handedOff": true, "task": { "id": "t42", "status": "review", "assignee": "m2", … }, "commentId": "c9" }
```

Idempotent : rappelé sans changement, il ne duplique pas l'entrée
`moved` ; le commentaire est republié seulement si `summary` est
fourni.

### `archive_task` / `restore_task`

Archiver rend la tâche invisible partout (elle reste en base, avec
`archivedAt`) ; restaurer la ramène.

```json
{ "id": "t42" }
```

## Sous-tâches & dépendances

### `add_subtask`

| Param     | Type         | Notes          |
| --------- | ------------ | -------------- |
| `task` ★  | string       | id de la tâche |
| `title` ★ | string ≤ 200 |                |

```json
{ "task": "t42", "title": "Choisir les tokens de couleur" }
```

```json
{ "added": true, "subtask": { "id": "b7c1…", "title": "Choisir les tokens de couleur", "done": false } }
```

### `toggle_subtask`

Coche/décoche une sous-tâche. L'`id` vient de `get_task`
(`subtasks[].id`) ; à défaut, un `index` (base 0) fonctionne.

| Param     | Type       | Notes                       |
| --------- | ---------- | --------------------------- |
| `task` ★  | string     |                             |
| `subtask` | string     | id de la sous-tâche         |
| `index`   | entier ≥ 0 | utilisé si `subtask` absent |

```json
{ "task": "t42", "subtask": "b7c1…" }
```

```json
{ "toggled": true, "subtask": { "id": "b7c1…", "title": "Choisir les tokens de couleur", "done": true, "total": 4, "doneCount": 2 } }
```

### `rename_subtask` / `remove_subtask`

Renommer ou supprimer une sous-tâche. Ces deux actions n'écrivent pas
d'entrée d'activité (cohérent avec le client web).

| Param     | Type         | Notes                                                 |
| --------- | ------------ | ----------------------------------------------------- |
| `task` ★  | string       |                                                       |
| `subtask` | string       | id — obligatoire pour `rename_subtask`                |
| `index`   | entier ≥ 0   | accepté par `remove_subtask` si l'id n'est pas fourni |
| `title`   | string ≤ 200 | obligatoire pour `rename_subtask`                     |

```json
{ "task": "t42", "subtask": "b7c1…", "title": "Choisir les tokens (v2)" }
{ "task": "t42", "index": 1 }
```

```json
{ "renamed": true }
{ "removed": true, "subtask": { "id": "b8d2…", "title": "Ancienne sous-tâche" } }
```

### `set_dependencies`

Remplace **toute** la liste des dépendances blocked-by d'une tâche.

| Param    | Type          | Notes                                              |
| -------- | ------------- | -------------------------------------------------- |
| `task` ★ | string        |                                                    |
| `deps` ★ | string[] ≤ 50 | ids de tâches existantes ; auto-dépendance rejetée |

```json
{ "task": "t42", "deps": ["t9", "t12"] }
```

## Commentaires

### `add_comment`

| Param    | Type          | Notes                                          |
| -------- | ------------- | ---------------------------------------------- |
| `task` ★ | string        |                                                |
| `text` ★ | string ≤ 4000 | l'auteur affiché est le propriétaire de la clé |

```json
{ "task": "t42", "text": "Terminé côté CSS, reste les tests visuels." }
```

```json
{ "posted": true, "comment": { "id": "c8", "at": 1762400000000 } }
```

### `delete_comment`

Supprime un commentaire — **uniquement les vôtres** (ceux postés par la
clé API). N'écrit pas d'entrée d'activité.

| Param       | Type   | Notes                               |
| ----------- | ------ | ----------------------------------- |
| `comment` ★ | string | id du commentaire (`list_comments`) |

```json
{ "comment": "c8" }
```

```json
{ "deleted": true }
```

## Prompts

Le serveur expose aussi trois **prompts** MCP (commands slash des
clients), disponibles via `prompts/list` et `prompts/get` :

| Prompt           | Arguments              | Usage                                                                                                    |
| ---------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `daily-standup`  | `project` ?            | Prépare le standup : en cours, en review, bloqué — à partir des données réelles.                         |
| `triage-backlog` | `project` ★, `limit` ? | Analyse le Backlog, propose un ordre pour To-do, **attend confirmation** avant de déplacer.              |
| `prepare-review` | `task` ★, `summary` ?  | Prépare le handoff review : résumé proposé, puis (après accord) commentaire + `move_task` vers `review`. |

```json
{ "method": "prompts/get", "params": { "name": "triage-backlog", "arguments": { "project": "KAN" } } }
```

La réponse est un message `role: "user"` prêt à injecter dans la
conversation de l'agent. Les prompts à deux temps (`triage-backlog`,
`prepare-review`) demandent explicitement une confirmation humaine
avant toute écriture.

## Projets — écriture

### `create_project`

| Param           | Type           | Notes                                                                   |
| --------------- | -------------- | ----------------------------------------------------------------------- |
| `name` ★        | string ≤ 60    |                                                                         |
| `key`           | string         | préfixe `A-Z0-9` (2–8 car.) ; dérivé du nom si absent, unicité vérifiée |
| `description`   | string ≤ 2000  |                                                                         |
| `status`        | enum           | défaut `active`                                                         |
| `private`       | booléen        | défaut `false` ; si privé, vous en êtes le membre initial et le lead    |
| `start` / `due` | string \| null | `YYYY-MM-DD`                                                            |
| `icon`          | string ≤ 30    | nom [Lucide](https://lucide.dev)                                        |
| `color`         | enum           | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate`          |
| `lead`          | string         | id, email ou nom exact — défaut : vous                                  |
| `teams`         | string[] ≤ 25  | ids d'équipes (`list_teams`)                                            |

```json
{ "name": "Kanban", "description": "Le board produit", "status": "active" }
```

```json
{ "created": true, "project": { "id": "p7", "key": "KANB", "name": "Kanban", "status": "active" } }
```

### `update_project`

| Param         | Type          | Notes                                        |
| ------------- | ------------- | -------------------------------------------- |
| `project` ★   | string        | id ou préfixe de clé                         |
| `name`        | string ≤ 60   | verbe d'activité `renamed`                   |
| `description` | string ≤ 2000 |                                              |
| `status`      | enum          | `planning`/`active`/`risk`/`hold`/`complete` |

```json
{ "project": "KAN", "status": "hold" }
```

### `add_milestone` / `remove_milestone`

Les jalons (`{name, date}`) apparaissent sur la vue d'ensemble du
projet et la timeline. `remove_milestone` cible par **nom exact** ou
`index` (base 0).

| Param                       | Type            | Notes                     |
| --------------------------- | --------------- | ------------------------- |
| `project` ★                 | string          | id ou préfixe de clé      |
| `name` ★ (`add`)            | string ≤ 120    |                           |
| `date` ★ (`add`)            | string          | `YYYY-MM-DD` — date cible |
| `name` / `index` (`remove`) | string / entier | un des deux               |

```json
{ "project": "KAN", "name": "Public launch", "date": "2026-12-15" }
```

```json
{ "added": true, "milestone": { "name": "Public launch", "date": "2026-12-15" }, "total": 3 }
```

### `add_project_member` / `remove_project_member`

Gère l'accès à un projet (indispensable pour les projets **privés**).
Réservé au **lead du projet** ou à un **admin/owner** de l'espace —
même règle que le client web. `member` accepte id, email ou nom exact.

```json
{ "project": "KAN", "member": "karim@example.com" }
```

```json
{ "added": true, "member": { "id": "m2", "name": "Karim" } }
```

### `archive_project` / `restore_project`

```json
{ "project": "KAN" }
```

## Équipes

### `create_team`

Crée une équipe (définition seule — les membres s'ajoutent avec
`add_team_member`).

| Param         | Type          | Notes                                                          |
| ------------- | ------------- | -------------------------------------------------------------- |
| `name` ★      | string ≤ 60   | unique dans l'espace                                           |
| `description` | string ≤ 2000 |                                                                |
| `icon`        | string ≤ 30   | nom Lucide, défaut `users`                                     |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate` |

```json
{ "name": "Dév", "color": "blue" }
```

```json
{ "created": true, "team": { "id": "tm_x1", "name": "Dév", "color": "blue" } }
```

### `update_team`

Met à jour une définition d'équipe. `team` accepte l'id ou le nom
exact.

| Param         | Type                  | Notes           |
| ------------- | --------------------- | --------------- |
| `team` ★      | string ≤ 60           | id ou nom exact |
| `name`        | string ≤ 60           |                 |
| `description` | string ≤ 2000 \| null |                 |
| `icon`        | string ≤ 30 \| null   |                 |
| `color`       | enum \| null          |                 |

```json
{ "team": "Dév", "name": "Équipe dév" }
```

```json
{ "updated": true, "team": { "id": "tm_x1", "name": "Équipe dév" } }
```

### `delete_team`

Supprime une équipe : les membres gardent leurs comptes et projets,
mais perdent cette équipe — et l'accès aux projets porté par elle.

| Param    | Type   | Notes           |
| -------- | ------ | --------------- |
| `team` ★ | string | id ou nom exact |

```json
{ "team": "tm_x1" }
```

```json
{ "deleted": true, "team": { "id": "tm_x1", "name": "Dév" } }
```

### `add_team_member` / `remove_team_member`

Gère l'appartenance à une équipe. `member` accepte l'id, l'email ou le
nom exact.

```json
{ "team": "Dév", "member": "karim@example.com" }
```

```json
{ "added": true, "team": "tm_x1", "member": "m2" }
```

## Membres & invitations

### `invite_member`

Crée une invitation de join pour un email — renvoie l'URL à usage
unique, à transmettre vous-même (le serveur n'envoie jamais d'email).
Réservé aux **admin/owner**. Une invitation `viewer` (invité) exige un
projet accessible avec les invitations invitées activées.

| Param     | Type          | Notes                                        |
| --------- | ------------- | -------------------------------------------- |
| `email` ★ | string ≤ 200  | doit être dans les domaines autorisés        |
| `role`    | enum          | `admin`/`member`/`viewer` — défaut `member`  |
| `teams`   | string[] ≤ 25 | ids d'équipes                                |
| `project` | string ≤ 64   | requis si `role: viewer` (id ou préfixe clé) |

```json
{ "email": "lea@example.com", "role": "member", "teams": ["tm_x1"] }
```

```json
{ "invited": true, "email": "lea@example.com", "role": "member", "teams": ["tm_x1"], "project": null, "expiresAt": 1798761600000, "url": "https://…/join/tok", "joinPath": "/join/tok" }
```

### `update_member`

Change le rôle d'un membre (`owner`/`admin`/`member`/`viewer`) ou son
titre. Règles owner : seul un owner gère les admins/owners, et le
dernier owner ne peut être ni rétrogradé ni retiré.

| Param      | Type                | Notes                  |
| ---------- | ------------------- | ---------------------- |
| `member` ★ | string ≤ 200        | id, email ou nom exact |
| `role`     | enum                |                        |
| `title`    | string ≤ 60 \| null |                        |

```json
{ "member": "karim@example.com", "role": "admin" }
```

```json
{ "updated": true, "member": "m2", "role": "admin", "title": null }
```

### `remove_member`

Retire un membre de l'espace : appartenance, lignes d'équipe et profil
partent ; ses tâches restent, non assignées. Garde-fous owner
identiques.

| Param      | Type         | Notes                  |
| ---------- | ------------ | ---------------------- |
| `member` ★ | string ≤ 200 | id, email ou nom exact |

```json
{ "member": "lea@example.com" }
```

```json
{ "removed": true, "member": "m3", "email": "lea@example.com" }
```

## Labels — écriture

`create_label` / `update_label` gèrent le catalogue des labels —
réservés **admin/owner**, aucune entrée d'activité. `update_label`
accepte `newId` pour re-pointer l'id : chaque `labels[]` de tâche est
réécrit dans la même transaction. Le catalogue figé du code doit
d'abord être matérialisé (`create_label` le fait au premier appel) ;
`update_label` refuse les ids du catalogue constant tant qu'il n'est
pas matérialisé.

| Param   | Type         | Notes                                    |
| ------- | ------------ | ---------------------------------------- |
| `id` ★  | string ≤ 40  | unique ; `update_label` cible cet id     |
| `name`  | string ≤ 100 | défaut : l'id                            |
| `color` | string ≤ 9   | hex (`#C54B78`)                          |
| `newId` | string ≤ 40  | `update_label` seul — réécrit les tâches |

```json
{ "id": "ops", "name": "Opérations", "color": "#23918A" }
```

```json
{ "created": true, "label": { "id": "ops", "name": "Opérations", "color": "#23918A" } }
```

```json
{ "id": "ops", "newId": "operations" }
```

```json
{ "updated": true, "label": { "id": "operations", "name": "Opérations" }, "repointed": 5 }
```

## Templates

### `list_templates`

Les templates de l'espace (kinds `task` et `project`) avec un résumé
compact du corps — sous-tâches pour `task`, tâches/sous-tâches
embarquées pour `project`. Paramètres : aucun.

```json
{ "total": 1, "templates": [{ "id": "tpl1", "kind": "task", "name": "Rapport hebdo", "summary": "Rapport hebdo · 3 subtasks" }] }
```

### `create_task_from_template`

Instancie un template de tâche dans un projet — une transaction, une
entrée d'activité, identique au chemin UI. Les `dueOffsetDays` des
sous-tâches se résolvent contre `due` (ou aujourd'hui).

| Param        | Type   | Notes                             |
| ------------ | ------ | --------------------------------- |
| `template` ★ | string | id du template (`list_templates`) |
| `project` ★  | string | id ou préfixe de clé              |
| `due`        | string | `YYYY-MM-DD` — ancrage            |

```json
{ "template": "tpl1", "project": "KAN", "due": "2026-12-08" }
```

```json
{ "created": true, "task": { "id": "t55", "key": "KAN-110", … } }
```

### `create_project_from_template`

Instancie un template de projet : le préfixe de clé dérive exactement
comme `create_project` (ou est donné), les tâches embarquées
atterrissent avec les clés `<KEY>-201+`, une transaction, une entrée
`createdProject`.

| Param        | Type          | Notes                       |
| ------------ | ------------- | --------------------------- |
| `template` ★ | string        | id du template              |
| `name`       | string ≤ 120  | remplace le nom du template |
| `key`        | string        | préfixe `A-Z0-9` (2–8 car.) |

```json
{ "template": "tpl2", "name": "Migration mail" }
```

```json
{ "created": true, "project": { "id": "p8", "key": "MIGR", "name": "Migration mail", "status": "planning" } }
```

## Notifications — écriture

### `mark_notification_read`

Marque une de **vos** notifications comme lue — périmètre strictement
self-scope ; une notification adressée à un autre membre renvoie la
même erreur « not found » (pas d'oracle d'existence).

| Param  | Type   | Notes                     |
| ------ | ------ | ------------------------- |
| `id` ★ | string | id (`list_notifications`) |

```json
{ "id": "n7" }
```

```json
{ "updated": true }
```

### `send_notification`

Envoie une note à un membre — livraison **in-app uniquement** (pas
d'email, de push ni de webhook). L'expéditeur est toujours le
propriétaire de la clé ; on ne peut pas se notifier soi-même. Une notif
non-lue identique (destinataire, type, tâche, auteur) est rafraîchie en
place plutôt que dupliquée.

| Param       | Type          | Notes                  |
| ----------- | ------------- | ---------------------- |
| `to` ★      | string        | id, email ou nom exact |
| `type`      | enum          | `note` seul (défaut)   |
| `task`      | string        | id de tâche (contexte) |
| `project`   | string        | id de projet (contexte)|
| `snippet` ★ | string ≤ 500  | texte de la note       |

```json
{ "to": "m1", "task": "t42", "snippet": "PR prête pour la review." }
```

```json
{ "sent": true, "refreshed": false, "to": "m1" }
```

## Vues enregistrées

### `list_views`

Les vues enregistrées du **propriétaire de la clé** dans cet espace :
lignes sentinelles live (nom vide) et vues nommées, en résumés. Le blob
d'une vue est un état privé par utilisateur — seules les lignes de
cette clé sont joignables. Paramètres : aucun.

```json
{ "total": 2, "views": [{ "key": "tasks", "name": "", "kind": "live", "schemaVersion": 1 }, { "key": "tasks", "name": "Sprint en cours", "kind": "named", "schemaVersion": 1 }] }
```

### `run_view`

Renvoie une vue du propriétaire de la clé, verbatim (clés whitelistées
seulement) plus un descripteur du format. Les références de projet dans
`filters[].v` sont re-purgées contre les projets lisibles à chaque
appel — rien n'est exécuté côté serveur. Omettez `name` pour la vue
live sentinelle ; les vues nommées n'existent que pour `tasks` et
`mytasks`.

| Param   | Type          | Notes                   |
| ------- | ------------- | ----------------------- |
| `key` ★ | string ≤ 40   | table de vue (`tasks`…) |
| `name`  | string ≤ 100  | absent = vue live       |

```json
{ "key": "tasks", "name": "Sprint en cours" }
```

```json
{ "view": { "key": "tasks", "name": "Sprint en cours", "blob": { "filters": […] }, "schemaVersion": 1 }, "describe": { "blobKeys": […], "filterFields": ["status", "assignee", "priority", "due", "project", "labels", "created", "updated"], "filterOps": ["is", "not"] } }
```

## Espace de travail

### `update_workspace`

Met à jour les réglages de l'espace : nom, slug d'URL ou couleur (hex).
Réservé **admin/owner**. Changer le slug change toutes les URLs de
l'espace — les sessions ouvertes survivent par redirection, mais tout
ce qui référence l'ancienne URL casse.

| Param   | Type        | Notes                |
| ------- | ----------- | -------------------- |
| `name`  | string ≤ 60 |                      |
| `slug`  | string ≤ 40 | `a-z0-9-` (2–40 car.)|
| `color` | string ≤ 7  | hex (`#1D1C1A`)      |

```json
{ "name": "Acme Corp", "color": "#23918A" }
```

```json
{ "updated": true, "workspace": { "id": "ws_default", "name": "Acme Corp", "slug": "acme", "color": "#23918A" } }
```

## Sauvegardes & gouvernance

Lectures d'exploitation d'instance — l'accès est gouverné
par les **rôles d'instance**, pas par le scope de la clé.

### `get_backup_status` / `list_backup_runs`

L'état de la sauvegarde en cours (scope, étape, progression ; nom
d'archive et sha256 une fois terminée) et les 50 dernières exécutions,
du plus récent au plus ancien. `get_backup_status` exige le rôle
`backup_operator` ; `list_backup_runs` accepte `backup_operator` **ou**
`restore_operator` — les runs que l'appelant ne peut pas voir sont
retirés, jamais erronés.

```json
{ "stage": "idle" }
```

```json
{ "runs": [{ "id": "r12", "trigger": "schedule", "status": "done", "sha256": "…", "checksumOk": true }], "count": 1 }
```

### `verify_backup_checksum`

Re-vérifie le sha256 d'une exécution contre la copie locale de
l'archive et persiste l'état du checksum. Un mismatch est un
**résultat** (`ok: false`), jamais une erreur ; un run sans copie
locale est `unverifiable`. Rôles `backup_operator`/`restore_operator`.

| Param     | Type        | Notes          |
| --------- | ----------- | -------------- |
| `runId` ★ | string ≤ 64 | id d'exécution |

```json
{ "runId": "r12" }
```

```json
{ "runId": "r12", "filename": "projects-2026-12-01.tar", "sha256": "…", "checksumOk": true, "ok": true }
```

### `list_group_mappings` / `list_governance_findings`

Lectures de gouvernance : mappages groupe → espace de travail de
l'instance (cap 200) et anomalies dérivées des mêmes lignes (mappages
pendants ou orphelins, incohérences kind/équipe). Exigent l'admin
d'instance **et** le flag boot `SUPER_ACCESS` — délibérément plus
strict que le REST correspondant (divergence D-128-1 documentée).

```json
{ "mappings": [{ "id": "gm1", "workspaceId": "ws_default", "kind": "member", "role": "member", "liveMembers": 4 }], "count": 1 }
```

```json
{ "findings": [], "count": 0 }
```

## Erreurs (Errors)

**Erreurs HTTP** (avant tout travail de protocole) :

| Statut | Code                 | Signification                                                         |
| ------ | -------------------- | --------------------------------------------------------------------- |
| 401    | `mcpUnauthorized`    | Clé absente, inconnue, révoquée, expirée — ou session d'une autre clé |
| 401    | `mcpSessionStale`    | Les permissions de la clé ont changé — refaire `initialize`           |
| 403    | `mcpWorkspaceArchived` | L'espace de travail est archivé — les clés membres sont gelées tant qu'il n'est pas désarchivé |
| 429    | `mcpTooManyRequests` | 60 requêtes/minute dépassées                                          |
| 400    | `mcpInvalidRequest`  | Corps non JSON / trop volumineux                                      |
| 405    | `methodNotAllowed`   | Méthode autre que POST/DELETE                                         |
| 409    | `tooManyKeys`        | Création de clé : 64 clés API actives par compte dépassées (route navigateur) |

**Refus plafond de sessions** (forme distincte de `mcpTooManyRequests`) : le
33e `initialize` sur une même clé API (32 sessions actives par clé) répond
**HTTP 429** avec un **corps d'erreur JSON-RPC** et **sans en-tête
`mcp-session-id`** :

```json
{ "jsonrpc": "2.0", "id": 1, "error": { "code": -32000, "message": "Too many MCP sessions for this API key" } }
```

Fermer une session (`DELETE /mcp`) libère un créneau ; le plafond est par
clé, jamais global — une autre clé peut toujours s'initialiser.

**Erreurs métier** : en résultat d'outil avec `isError: true` et un
message lisible — tâche introuvable, clé en lecture seule (« This API
key is read-only… »), argument inconnu, préfixe de projet inconnu,
membre inconnu, clé de projet déjà prise, auto-dépendance… Chaque
erreur métier est aussi audité (`mcp.<outil>.error`).

## Notes d'implémentation (Implementation notes)

- **Endpoint** : `POST /mcp` (JSON-RPC 2.0), `DELETE /mcp` (fermeture
  de session), monté avant la chaîne `/api/` dans `server.js`.
- **Clés** : table `api_keys` (hash SHA-256, préfixe d'affichage,
  scope, expiration obligatoire, révocation douce). Routes navigateur :
  `GET/POST /api/keys`, `DELETE /api/keys/:id` — session + 2FA +
  same-origin.
- **Audit** : chaque appel écrit dans `audit_log` (`mcp.<outil>`, ou
  `mcp.<outil>.error`), visible dans la carte Journal d'audit des
  opérateurs.
- **D-12** : zéro dépendance runtime ; le protocole et les outils
  vivent dans `mcp.js`, sur les modules intégrés de Node.
- **Postgres futur** : le document d'espace reste une colonne JSON
  opaque ; la migration n'aura à remplacer que le handle `db` transmis
  par `server.js`.
