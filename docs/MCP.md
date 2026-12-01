# Projects Studio — Serveur MCP

> Ce document est bilingue — la version anglaise se trouve plus bas (section « English version »). / This document is bilingual — the French version is above.

Guide complet du serveur MCP (Model Context Protocol) de Projects Studio :
installation, connexion d'un agent (OpenCode, Claude Desktop, Cursor…), et
**le manuel d'utilisation de chacune des 61 commandes** (22 de lecture, 39
d'écriture), avec paramètres et
exemples d'appels/réponses.

- Transport : streamable HTTP, endpoint `https://<domaine>/mcp`
- Zéro dépendance runtime (protocole implémenté à la main dans `mcp.js`)
- Un agent = une clé API = **un espace de travail**
- Audit complet de chaque appel dans le journal d'audit (`mcp.<outil>`)
- Limite : 60 requêtes/minute par clé (HTTP 429 au-delà)

---

## Sommaire

1. [Créer une clé API](#1-créer-une-clé-api)
2. [Connecter l'agent](#2-connecter-lagent)
3. [Lier un dossier local à un projet](#3-lier-un-dossier-local-à-un-projet)
4. [Concepts](#4-concepts)
5. [Manuel des commandes](#5-manuel-des-commandes)
   - [Contexte](#contexte) — `whoami`, `list_projects`, `get_project`, `list_members`, `list_teams`, `list_labels`, `list_notifications`, `list_activity`, `get_prefs`, `list_invites`
   - [Tâches — lecture](#tâches--lecture) — `list_tasks`, `get_task`, `search_tasks`, `search_tasks_advanced`, `list_comments`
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
6. [Erreurs](#6-erreurs)
7. [Notes d'implémentation](#7-notes-dimplémentation)

---

## 1. Créer une clé API

1. Connectez-vous à Projects Studio dans le navigateur (login + 2FA).
2. **Paramètres → Clés API** → « Nouvelle clé API ».
3. Renseignez :
   - **Libellé** — ex. « OpenCode — portable » (affiché dans la liste des clés) ;
   - **Espace de travail** — la clé n'accédera **qu'à celui-ci**, pour toujours ;
   - **Permissions** — `Lecture seule` (les 22 outils de lecture) ou `Lecture + écriture` (les 61) ;
   - **Expiration** — 30, 90 ou 365 jours (obligatoire, pas de clé permanente).
4. **Copiez la clé immédiatement** : elle n'est affichée qu'une seule fois. Le
   serveur ne stocke que son hash SHA-256 ; une clé perdue se remplace.

La clé ressemble à `psk_live_` suivi de 43 caractères aléatoires.

Révoquer une clé (bouton « Révoquer » de la carte) coupe l'accès immédiatement.
Si les permissions d'une clé sont modifiées en base, ses sessions MCP en cours
sont closes (`401 mcpSessionStale`) — le client refait le handshake.

## 2. Connecter l'agent

### OpenCode

Dans `opencode.json` (global `~/.config/opencode/opencode.json`, ou par projet) :

```json
{
  "mcp": {
    "projects-studio": {
      "type": "remote",
      "url": "https://votre-domaine.example/mcp",
      "headers": {
        "Authorization": "Bearer psk_live_…"
      }
    }
  }
}
```

### Claude Desktop / Cursor

Ces clients utilisent la même shape `mcpServers` standard :

```json
{
  "mcpServers": {
    "projects-studio": {
      "url": "https://votre-domaine.example/mcp",
      "headers": { "Authorization": "Bearer psk_live_…" }
    }
  }
}
```

Le protocole est le streamable HTTP standard : `initialize` →
`notifications/initialized` → `tools/list` / `tools/call` avec l'en-tête
`mcp-session-id` retourné par `initialize`. Le flux SSE serveur→client (GET)
n'est pas proposé — le serveur ne pousse jamais de message spontané.

### DeepSeek harness [DSH]

1. Éditez l'endpoint par défaut dans
   `integrations/deepseek-harness/cordis.patch.yml` (ou définissez
   `PRJSTUDIO_MCP_URL` dans l'environnement de lancement).
2. Définissez `PRJSTUDIO_MCP_TOKEN=psk_live_…` dans l'environnement de
   lancement du harness.
3. Installez le bundle :
   `dsh plugin install ./integrations/deepseek-harness`
   (ou Plugins → Install dans l'application, en sélectionnant ce dossier).
4. Vérifiez en demandant à l'agent d'appeler `mcp__projects-studio__whoami`.

Détails : [`integrations/deepseek-harness/README.md`](../integrations/deepseek-harness/README.md).

## 3. Lier un dossier local à un projet

Le serveur MCP ne voit pas votre système de fichiers. La correspondance
dossier → projet vit dans le repo, là où l'agent la lit à chaque session
(c'est l'équivalent de l'URL git que Kanzo stocke dans ses réglages) :

```markdown
<!-- AGENTS.md à la racine du repo -->

## Projects Studio

Le MCP `projects-studio` est connecté à l'espace « Acme ».
Toute tâche de ce repo vit dans le projet `KAN` (Kanban).
```

Les outils acceptent **le préfixe de clé** partout où un projet est attendu
(`create_task {"project": "KAN"}`), et `whoami` renvoie la carte des projets —
pas besoin d'ids internes ni d'aller-retours.

## 4. Concepts

**Statuts de tâche** (colonnes du tableau) :

| id         | Colonne   |
| ---------- | --------- |
| `backlog`  | Backlog   |
| `todo`     | À faire   |
| `progress` | En cours  |
| `review`   | À valider |
| `done`     | Terminé   |

**Priorités** : `urgent`, `high`, `medium`, `low`.
**Statuts de projet** : `planning`, `active`, `risk`, `hold`, `complete`.
**Dates** : toujours `YYYY-MM-DD`. **Estimation** : chaîne libre, ex. `2d`, `4h`.

**Visibilité** : un agent voit exactement ce que voit son propriétaire dans le
navigateur — projets publics, projets privés dont il est membre ou partagés à
ses équipes. Une tâche d'un projet invisible répond « not found » (pas d'oracle
d'existence). Un `viewer` ne peut pas écrire, même avec une clé `write`.

**Références** : les paramètres `project` acceptent l'id interne **ou** le
préfixe de clé (`KAN`) ; `assignee` accepte l'id de membre, **l'email** ou le
**nom exact**. Les réponses sont du JSON dans `content[0].text`.

**Concurrence** : chaque écriture passe par la même transaction immédiate que
les synchronisations navigateur (lecture de la ligne courante, édition,
`revision + 1`) — jamais d'écrasement aveugle.

---

## 5. Manuel des commandes

Pour chaque commande : les paramètres (★ = obligatoire), un exemple
d'`arguments` tel qu'envoyé dans `tools/call`, et la réponse.

### Contexte

#### `whoami`

Identifie la clé et l'espace — **à appeler en premier** quand on reprend une
session. Paramètres : aucun.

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

#### `list_projects`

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

#### `get_project`

Le détail d'un projet.

| Param       | Type   | Notes                            |
| ----------- | ------ | -------------------------------- |
| `project` ★ | string | id **ou préfixe de clé** (`KAN`) |

```json
{ "project": "KAN" }
```

Réponse : `id`, `key`, `name`, `description`, `status`, `private`, `lead`,
`leadName`, `members[]` (`{id, name}`), `milestones[]`, `tasksByStatus`
(compteurs par statut, tâches non archivées).

#### `list_members`

Les membres de l'espace — la source des `assignee`. Paramètres : aucun.

```json
{ "members": [{ "id": "m1", "name": "Marie", "email": "marie@example.com", "role": "Owner" }] }
```

#### `list_teams`

Les équipes de l'espace (définitions + membres résolus). Paramètres : aucun.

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

#### `list_labels`

Le catalogue fermé des labels du workspace, avec compteurs de tâches non
archivées. Les tâches ne stockent que ces ids dans `labels[]`.

```json
{
  "labels": [
    { "id": "design", "name": "Design", "count": 4 },
    { "id": "bug", "name": "Bug", "count": 9 }
  ],
  "other": 0
}
```

#### `list_activity`

Le fil d'activité récent de l'espace, du plus récent au plus ancien, avec les
noms résolus.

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

Les verbes sont les mêmes que la page Activité de l'app : `created`, `moved`,
`completed`, `renamed`, `assigned`, `commentedOn`, `addedSubtaskTo`,
`completedSubtaskOn`, `reopenedSubtaskOn`, `archived`, `restored`,
`createdProject`, `projectStatusChanged`, `changedPriorityOf`,
`changedDueDateOf`, `changedStartDateOf`, `updatedLabelsOn`, `estimated`,
`updatedDependenciesOf`…

#### `list_notifications`

La boîte de réception de l'espace (mentions, attributions, déplacements),
du plus récent au plus ancien, avec les noms résolus.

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

#### `get_prefs`

Les préférences effectives de l'espace pour cette clé (défauts du code
fusionnés avec les prefs du workspace). Lecture seule — les préférences par
utilisateur vivent côté client ; il n'existe pas d'outil d'écriture.
Paramètres : aucun.

```json
{ "prefs": { "theme": "system", "weekStart": 1, "dateFmt": "MMM d" }, "scope": "workspace", "note": "per-user overrides live client-side; these are the workspace-effective values" }
```

#### `list_invites`

Les invitations de join en attente de l'espace. Réservé **admin/owner**.
Paramètres : aucun.

```json
{ "invites": [{ "email": "lea@example.com", "role": "member", "teams": [], "project": null, "createdAt": 1762400000000, "expiresAt": 1763000000000 }] }
```

### Tâches — lecture

#### `list_tasks`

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

#### `get_task`

Une tâche en détail.

| Param  | Type   | Notes          |
| ------ | ------ | -------------- |
| `id` ★ | string | id de la tâche |

```json
{ "id": "t9" }
```

Réponse : tout de `list_tasks` plus `description` (HTML simple), `start`,
`estimate`, `dependencies` (ids), `subtasks[]` (`{id, title, done}` — les `id`
servent à `toggle_subtask`), `projectName`, `commentsCount`.

#### `search_tasks`

Recherche plein-texte (titres, descriptions, clés), insensible à la casse et
aux accents. Pour des requêtes expressives — filtres et composition
plein-texte — voir `search_tasks_advanced`.

| Param     | Type        | Défaut | Notes                |
| --------- | ----------- | ------ | -------------------- |
| `query` ★ | string      | —      | ex. `tri`, `kan-104` |
| `limit`   | entier 1–50 | 20     |                      |

```json
{ "query": "kan-104" }
```

#### `search_tasks_advanced`

Recherche avancée : plein-texte (insensible à la casse et aux accents)
**composé** avec des filtres (status, assignee, labels, dueFrom/dueTo,
project). L'intersection vide renvoie un résultat vide — jamais de repli non
filtré. Classement par pertinence du match (pas par mise à jour). Au moins
une requête **ou** un filtre est requis.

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

#### `list_comments`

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

### Tâches — écriture

Toutes ces commandes exigent une clé `write` **et** un rôle au moins membre.

#### `create_task`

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

La clé de tâche (`KAN-107`) est séquencée automatiquement d'après les clés
existantes du projet.

#### `update_task`

Tous les paramètres sont optionnels sauf `id` ; seuls ceux fournis sont
modifiés. Champs date/`priority`/`assignee` acceptent `null` pour effacer.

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

Pour changer de colonne, utiliser `move_task` (les verbes d'activité diffèrent :
`moved`/`completed` vs `changedPriorityOf` etc.).

#### `move_task`

Déplace une tâche dans une colonne — toute transition est permise.

| Param      | Type   | Notes            |
| ---------- | ------ | ---------------- |
| `id` ★     | string |                  |
| `status` ★ | enum   | un des 5 statuts |

```json
{ "id": "t42", "status": "review" }
```

Aller vers `done` produit le verbe `completed` avec `extra.statusMoved` ;
les autres transitions produisent `moved`.

#### `reorder_task`

Change la position d'une tâche **dans sa colonne** (projet + statut inchangés).
Fournir exactement un des quatre indicateurs de position.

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

#### `create_tasks`

Crée plusieurs tâches **en une transaction** (max 20) — idéal quand un agent
découpe un ticket en sous-livrables : un seul aller-retour, atomicité garantie,
clés de tâche séquencées sans collision. Chaque élément de `tasks[]` porte les
champs de `create_task` **moins** `project`.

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

#### `handoff_task`

Le geste de fin de travail d'un agent, **atomique** : déplace la tâche vers
`review`, réattribue optionnellement, et publie un commentaire de synthèse —
une transaction, un fil d'activité cohérent.

| Param      | Type          | Notes                                               |
| ---------- | ------------- | --------------------------------------------------- |
| `id` ★     | string        |                                                     |
| `summary`  | string ≤ 4000 | synthèse publiée en commentaire (vous comme auteur) |
| `assignee` | string        | re-attribue avant le déplacement (id, email, nom)   |

```json
{ "id": "t42", "assignee": "karim@example.com", "summary": "Mode sombre livré : tokens + tests visuels passés." }
```

```json
{ "handedOff": true, "task": { "id": "t42", "status": "review", "assignee": "m2", … }, "commentId": "c9" }
```

Idempotent : rappelé sans changement, il ne duplique pas l'entrée `moved` ;
le commentaire est republié seulement si `summary` est fourni.

#### `archive_task` / `restore_task`

Archiver rend la tâche invisible partout (elle reste en base, avec
`archivedAt`) ; restaurer la ramène.

```json
{ "id": "t42" }
```

### Sous-tâches & dépendances

#### `add_subtask`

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

#### `toggle_subtask`

Coche/décoche une sous-tâche. L'`id` vient de `get_task` (`subtasks[].id`) ;
à défaut, un `index` (base 0) fonctionne.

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

#### `rename_subtask` / `remove_subtask`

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

#### `set_dependencies`

Remplace **toute** la liste des dépendances blocked-by d'une tâche.

| Param    | Type          | Notes                                              |
| -------- | ------------- | -------------------------------------------------- |
| `task` ★ | string        |                                                    |
| `deps` ★ | string[] ≤ 50 | ids de tâches existantes ; auto-dépendance rejetée |

```json
{ "task": "t42", "deps": ["t9", "t12"] }
```

### Commentaires

#### `add_comment`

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

#### `delete_comment`

Supprime un commentaire — **uniquement les vôtres** (ceux postés par la clé
API). N'écrit pas d'entrée d'activité.

| Param       | Type   | Notes                               |
| ----------- | ------ | ----------------------------------- |
| `comment` ★ | string | id du commentaire (`list_comments`) |

```json
{ "comment": "c8" }
```

```json
{ "deleted": true }
```

### Prompts

Le serveur expose aussi trois **prompts** MCP (commands slash des clients),
disponibles via `prompts/list` et `prompts/get` :

| Prompt           | Arguments              | Usage                                                                                                    |
| ---------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `daily-standup`  | `project` ?            | Prépare le standup : en cours, en review, bloqué — à partir des données réelles.                         |
| `triage-backlog` | `project` ★, `limit` ? | Analyse le Backlog, propose un ordre pour To-do, **attend confirmation** avant de déplacer.              |
| `prepare-review` | `task` ★, `summary` ?  | Prépare le handoff review : résumé proposé, puis (après accord) commentaire + `move_task` vers `review`. |

```json
{ "method": "prompts/get", "params": { "name": "triage-backlog", "arguments": { "project": "KAN" } } }
```

La réponse est un message `role: "user"` prêt à injecter dans la conversation
de l'agent. Les prompts à deux temps (`triage-backlog`, `prepare-review`)
demandent explicitement une confirmation humaine avant toute écriture.

### Projets — écriture

#### `create_project`

| Param         | Type          | Notes                                                                   |
| ------------- | ------------- | ----------------------------------------------------------------------- |
| `name` ★      | string ≤ 60   |                                                                         |
| `key`         | string        | préfixe `A-Z0-9` (2–8 car.) ; dérivé du nom si absent, unicité vérifiée |
| `description` | string ≤ 2000 |                                                                         |
| `status`      | enum          | défaut `active`                                                         |
| `private`     | booléen       | défaut `false` ; si privé, vous en êtes le membre initial et le lead    |
| `start` / `due` | string \| null | `YYYY-MM-DD`                                                          |
| `icon`        | string ≤ 30   | nom [Lucide](https://lucide.dev)                                        |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate`          |
| `lead`        | string        | id, email ou nom exact — défaut : vous                                  |
| `teams`       | string[] ≤ 25 | ids d'équipes (`list_teams`)                                            |

```json
{ "name": "Kanban", "description": "Le board produit", "status": "active" }
```

```json
{ "created": true, "project": { "id": "p7", "key": "KANB", "name": "Kanban", "status": "active" } }
```

#### `update_project`

| Param         | Type          | Notes                                        |
| ------------- | ------------- | -------------------------------------------- |
| `project` ★   | string        | id ou préfixe de clé                         |
| `name`        | string ≤ 60   | verbe d'activité `renamed`                   |
| `description` | string ≤ 2000 |                                              |
| `status`      | enum          | `planning`/`active`/`risk`/`hold`/`complete` |

```json
{ "project": "KAN", "status": "hold" }
```

#### `add_milestone` / `remove_milestone`

Les jalons (`{name, date}`) apparaissent sur la vue d'ensemble du projet et la
timeline. `remove_milestone` cible par **nom exact** ou `index` (base 0).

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

#### `add_project_member` / `remove_project_member`

Gère l'accès à un projet (indispensable pour les projets **privés**). Réservé
au **lead du projet** ou à un **admin/owner** de l'espace — même règle que le
client web. `member` accepte id, email ou nom exact.

```json
{ "project": "KAN", "member": "karim@example.com" }
```

```json
{ "added": true, "member": { "id": "m2", "name": "Karim" } }
```

#### `archive_project` / `restore_project`

```json
{ "project": "KAN" }
```

### Équipes

#### `create_team`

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

#### `update_team`

Met à jour une définition d'équipe. `team` accepte l'id ou le nom exact.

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

#### `delete_team`

Supprime une équipe : les membres gardent leurs comptes et projets, mais
perdent cette équipe — et l'accès aux projets porté par elle.

| Param    | Type   | Notes           |
| -------- | ------ | --------------- |
| `team` ★ | string | id ou nom exact |

```json
{ "team": "tm_x1" }
```

```json
{ "deleted": true, "team": { "id": "tm_x1", "name": "Dév" } }
```

#### `add_team_member` / `remove_team_member`

Gère l'appartenance à une équipe. `member` accepte l'id, l'email ou le nom
exact.

```json
{ "team": "Dév", "member": "karim@example.com" }
```

```json
{ "added": true, "team": "tm_x1", "member": "m2" }
```

### Membres & invitations

#### `invite_member`

Crée une invitation de join pour un email — renvoie l'URL à usage unique, à
transmettre vous-même (le serveur n'envoie jamais d'email). Réservé aux
**admin/owner**. Une invitation `viewer` (invité) exige un projet accessible
avec les invitations invitées activées.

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

#### `update_member`

Change le rôle d'un membre (`owner`/`admin`/`member`/`viewer`) ou son titre.
Règles owner : seul un owner gère les admins/owners, et le dernier owner ne
peut être ni rétrogradé ni retiré.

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

#### `remove_member`

Retire un membre de l'espace : appartenance, lignes d'équipe et profil
partent ; ses tâches restent, non assignées. Garde-fous owner identiques.

| Param      | Type         | Notes                  |
| ---------- | ------------ | ---------------------- |
| `member` ★ | string ≤ 200 | id, email ou nom exact |

```json
{ "member": "lea@example.com" }
```

```json
{ "removed": true, "member": "m3", "email": "lea@example.com" }
```

### Labels — écriture

`create_label` / `update_label` gèrent le catalogue des labels — réservés
**admin/owner**, aucune entrée d'activité. `update_label` accepte `newId`
pour re-pointer l'id : chaque `labels[]` de tâche est réécrit dans la même
transaction. Le catalogue figé du code doit d'abord être matérialisé
(`create_label` le fait au premier appel) ; `update_label` refuse les ids du
catalogue constant tant qu'il n'est pas matérialisé.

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

### Templates

#### `list_templates`

Les templates de l'espace (kinds `task` et `project`) avec un résumé compact
du corps — sous-tâches pour `task`, tâches/sous-tâches embarquées pour
`project`. Paramètres : aucun.

```json
{ "total": 1, "templates": [{ "id": "tpl1", "kind": "task", "name": "Rapport hebdo", "summary": "Rapport hebdo · 3 subtasks" }] }
```

#### `create_task_from_template`

Instancie un template de tâche dans un projet — une transaction, une entrée
d'activité, identique au chemin UI. Les `dueOffsetDays` des sous-tâches se
résolvent contre `due` (ou aujourd'hui).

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

#### `create_project_from_template`

Instancie un template de projet : le préfixe de clé dérive exactement comme
`create_project` (ou est donné), les tâches embarquées atterrissent avec les
clés `<KEY>-201+`, une transaction, une entrée `createdProject`.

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

### Notifications — écriture

#### `mark_notification_read`

Marque une de **vos** notifications comme lue — périmètre strictement
self-scope ; une notification adressée à un autre membre renvoie la même
erreur « not found » (pas d'oracle d'existence).

| Param  | Type   | Notes                     |
| ------ | ------ | ------------------------- |
| `id` ★ | string | id (`list_notifications`) |

```json
{ "id": "n7" }
```

```json
{ "updated": true }
```

#### `send_notification`

Envoie une note à un membre — livraison **in-app uniquement** (pas d'email,
de push ni de webhook). L'expéditeur est toujours le propriétaire de la clé ;
on ne peut pas se notifier soi-même. Une notif non-lue identique
(destinataire, type, tâche, auteur) est rafraîchie en place plutôt que
dupliquée.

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

### Vues enregistrées

#### `list_views`

Les vues enregistrées du **propriétaire de la clé** dans cet espace : lignes
sentinelles live (nom vide) et vues nommées, en résumés. Le blob d'une vue
est un état privé par utilisateur — seules les lignes de cette clé sont
joignables. Paramètres : aucun.

```json
{ "total": 2, "views": [{ "key": "tasks", "name": "", "kind": "live", "schemaVersion": 1 }, { "key": "tasks", "name": "Sprint en cours", "kind": "named", "schemaVersion": 1 }] }
```

#### `run_view`

Renvoie une vue du propriétaire de la clé, verbatim (clés whitelistées
seulement) plus un descripteur du format. Les références de projet dans
`filters[].v` sont re-purgées contre les projets lisibles à chaque appel —
rien n'est exécuté côté serveur. Omettez `name` pour la vue live sentinelle ;
les vues nommées n'existent que pour `tasks` et `mytasks`.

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

### Espace de travail

#### `update_workspace`

Met à jour les réglages de l'espace : nom, slug d'URL ou couleur (hex).
Réservé **admin/owner**. Changer le slug change toutes les URLs de l'espace —
les sessions ouvertes survivent par redirection, mais tout ce qui référence
l'ancienne URL casse.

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

### Sauvegardes & gouvernance

Lectures d'exploitation d'instance (Phase 128) — l'accès est gouverné par les
**rôles d'instance**, pas par le scope de la clé.

#### `get_backup_status` / `list_backup_runs`

L'état de la sauvegarde en cours (scope, étape, progression ; nom d'archive et
sha256 une fois terminée) et les 50 dernières exécutions, du plus récent au
plus ancien. `get_backup_status` exige le rôle `backup_operator` ;
`list_backup_runs` accepte `backup_operator` **ou** `restore_operator` — les
runs que l'appelant ne peut pas voir sont retirés, jamais erronés.

```json
{ "stage": "idle" }
```

```json
{ "runs": [{ "id": "r12", "trigger": "schedule", "status": "done", "sha256": "…", "checksumOk": true }], "count": 1 }
```

#### `verify_backup_checksum`

Re-vérifie le sha256 d'une exécution contre la copie locale de l'archive et
persiste l'état du checksum. Un mismatch est un **résultat** (`ok: false`),
jamais une erreur ; un run sans copie locale est `unverifiable`. Rôles
`backup_operator`/`restore_operator`.

| Param     | Type        | Notes          |
| --------- | ----------- | -------------- |
| `runId` ★ | string ≤ 64 | id d'exécution |

```json
{ "runId": "r12" }
```

```json
{ "runId": "r12", "filename": "projects-2026-12-01.tar", "sha256": "…", "checksumOk": true, "ok": true }
```

#### `list_group_mappings` / `list_governance_findings`

Lectures de gouvernance : mappages groupe → espace de travail de l'instance
(cap 200) et anomalies dérivées des mêmes lignes (mappages pendants ou
orphelins, incohérences kind/équipe). Exigent l'admin d'instance **et** le
flag boot `SUPER_ACCESS` — délibérément plus strict que le REST correspondant
(divergence D-128-1 documentée).

```json
{ "mappings": [{ "id": "gm1", "workspaceId": "ws_default", "kind": "member", "role": "member", "liveMembers": 4 }], "count": 1 }
```

```json
{ "findings": [], "count": 0 }
```

---

## 6. Erreurs

**Erreurs HTTP** (avant tout travail de protocole) :

| Statut | Code                 | Signification                                                         |
| ------ | -------------------- | --------------------------------------------------------------------- |
| 401    | `mcpUnauthorized`    | Clé absente, inconnue, révoquée, expirée — ou session d'une autre clé |
| 401    | `mcpSessionStale`    | Les permissions de la clé ont changé — refaire `initialize`           |
| 429    | `mcpTooManyRequests` | 60 requêtes/minute dépassées                                          |
| 400    | `mcpInvalidRequest`  | Corps non JSON / trop volumineux                                      |
| 405    | `methodNotAllowed`   | Méthode autre que POST/DELETE                                         |

**Erreurs métier** : en résultat d'outil avec `isError: true` et un message
lisible — tâche introuvable, clé en lecture seule (« This API key is
read-only… »), argument inconnu, préfixe de projet inconnu, membre inconnu,
clé de projet déjà prise, auto-dépendance… Chaque erreur métier est aussi
audité (`mcp.<outil>.error`).

## 7. Notes d'implémentation

- **Endpoint** : `POST /mcp` (JSON-RPC 2.0), `DELETE /mcp` (fermeture de
  session), monté avant la chaîne `/api/` dans `server.js`.
- **Clés** : table `api_keys` (hash SHA-256, préfixe d'affichage, scope,
  expiration obligatoire, révocation douce). Routes navigateur :
  `GET/POST /api/keys`, `DELETE /api/keys/:id` — session + 2FA + same-origin.
- **Audit** : chaque appel écrit dans `audit_log` (`mcp.<outil>`, ou
  `mcp.<outil>.error`), visible dans la carte Journal d'audit des opérateurs.
- **D-12** : zéro dépendance runtime ; le protocole et les outils vivent dans
  `mcp.js`, sur les modules intégrés de Node.
- **Postgres futur** : le document d'espace reste une colonne JSON opaque ;
  la migration n'aura à remplacer que le handle `db` transmis par `server.js`.

---

# Projects Studio — MCP Server (English)

Complete guide to the Projects Studio MCP (Model Context Protocol) server:
installation, connecting an agent (OpenCode, Claude Desktop, Cursor…), and
**the usage manual for each of the 61 commands** (22 read, 39 write), with
parameters and
example calls/responses.

- Transport: streamable HTTP, endpoint `https://<domain>/mcp`
- Zero runtime dependencies (protocol implemented by hand in `mcp.js`)
- One agent = one API key = **one workspace**
- Full audit of every call in the audit log (`mcp.<tool>`)
- Limit: 60 requests/minute per key (HTTP 429 beyond that)

---

## Table of contents

1. [Create an API key](#1-create-an-api-key)
2. [Connect the agent](#2-connect-the-agent)
3. [Link a local folder to a project](#3-link-a-local-folder-to-a-project)
4. [Concepts](#4-concepts)
5. [Command manual](#5-command-manual)
   - [Context](#context) — `whoami`, `list_projects`, `get_project`, `list_members`, `list_teams`, `list_labels`, `list_notifications`, `list_activity`, `get_prefs`, `list_invites`
   - [Tasks — reading](#tasks--reading) — `list_tasks`, `get_task`, `search_tasks`, `search_tasks_advanced`, `list_comments`
   - [Tasks — writing](#tasks--writing) — `create_task`, `create_tasks`, `update_task`, `move_task`, `reorder_task`, `handoff_task`, `archive_task`, `restore_task`
   - [Subtasks & dependencies](#subtasks--dependencies) — `add_subtask`, `toggle_subtask`, `rename_subtask`, `remove_subtask`, `set_dependencies`
   - [Comments](#comments) — `add_comment`, `delete_comment`
   - [Prompts](#prompts) — `daily-standup`, `triage-backlog`, `prepare-review`
   - [Projects — writing](#projects--writing) — `create_project`, `update_project`, `add_milestone`, `remove_milestone`, `add_project_member`, `remove_project_member`, `archive_project`, `restore_project`
   - [Teams](#teams) — `create_team`, `update_team`, `delete_team`, `add_team_member`, `remove_team_member`
   - [Members & invitations](#members--invitations) — `invite_member`, `update_member`, `remove_member`
   - [Labels — writing](#labels--writing) — `create_label`, `update_label`
   - [Templates](#templates-1) — `list_templates`, `create_task_from_template`, `create_project_from_template`
   - [Notifications — writing](#notifications--writing) — `mark_notification_read`, `send_notification`
   - [Saved views](#saved-views) — `list_views`, `run_view`
   - [Workspace](#workspace) — `update_workspace`
   - [Backups & governance](#backups--governance) — `get_backup_status`, `list_backup_runs`, `verify_backup_checksum`, `list_group_mappings`, `list_governance_findings`
6. [Errors](#6-errors)
7. [Implementation notes](#7-implementation-notes)

---

## 1. Create an API key

1. Log in to Projects Studio in the browser (login + 2FA).
2. **Settings → API keys** → "New API key".
3. Fill in:
   - **Label** — e.g. "OpenCode — laptop" (shown in the key list);
   - **Workspace** — the key will **only ever** access that one;
   - **Permissions** — `Read-only` (the 22 read tools) or `Read + write` (all 61);
   - **Expiration** — 30, 90 or 365 days (mandatory, no permanent keys).
4. **Copy the key immediately**: it is displayed only once. The server stores
   only its SHA-256 hash; a lost key must be replaced.

The key looks like `psk_live_` followed by 43 random characters.

Revoking a key (the "Revoke" button on its card) cuts access immediately.
If a key's permissions are changed in the database, its current MCP sessions
are closed (`401 mcpSessionStale`) — the client redoes the handshake.

## 2. Connect the agent

### OpenCode

In `opencode.json` (global `~/.config/opencode/opencode.json`, or per project):

```json
{
  "mcp": {
    "projects-studio": {
      "type": "remote",
      "url": "https://your-domain.example/mcp",
      "headers": {
        "Authorization": "Bearer psk_live_…"
      }
    }
  }
}
```

### Claude Desktop / Cursor

These clients use the same standard `mcpServers` shape:

```json
{
  "mcpServers": {
    "projects-studio": {
      "url": "https://your-domain.example/mcp",
      "headers": { "Authorization": "Bearer psk_live_…" }
    }
  }
}
```

The protocol is the standard streamable HTTP: `initialize` →
`notifications/initialized` → `tools/list` / `tools/call` with the
`mcp-session-id` header returned by `initialize`. The server→client SSE stream
(GET) is not offered — the server never pushes unsolicited messages.

### DeepSeek harness [DSH]

1. Edit the endpoint default in
   `integrations/deepseek-harness/cordis.patch.yml` (or set
   `PRJSTUDIO_MCP_URL` in the launch environment).
2. Set `PRJSTUDIO_MCP_TOKEN=psk_live_…` in the harness launch environment.
3. Install the bundle:
   `dsh plugin install ./integrations/deepseek-harness`
   (or Plugins → Install in the app, selecting this folder).
4. Verify by asking the agent to call `mcp__projects-studio__whoami`.

Details: [`integrations/deepseek-harness/README.md`](../integrations/deepseek-harness/README.md).

## 3. Link a local folder to a project

The MCP server cannot see your filesystem. The folder → project mapping lives
in the repo, where the agent reads it at each session (equivalent to the git
URL that Kanzo stores in its settings):

```markdown
<!-- AGENTS.md at the repo root -->

## Projects Studio

The `projects-studio` MCP is connected to the "Acme" workspace.
Every task in this repo lives in the `KAN` (Kanban) project.
```

The tools accept **the key prefix** everywhere a project is expected
(`create_task {"project": "KAN"}`), and `whoami` returns the project map —
no internal ids or round-trips needed.

## 4. Concepts

**Task statuses** (board columns):

| id         | Column      |
| ---------- | ----------- |
| `backlog`  | Backlog     |
| `todo`     | To do       |
| `progress` | In progress |
| `review`   | To validate |
| `done`     | Done        |

**Priorities**: `urgent`, `high`, `medium`, `low`.
**Project statuses**: `planning`, `active`, `risk`, `hold`, `complete`.
**Dates**: always `YYYY-MM-DD`. **Estimate**: free-form string, e.g. `2d`, `4h`.

**Visibility**: an agent sees exactly what its owner sees in the browser —
public projects, private projects it is a member of or shared to its teams.
A task in an invisible project answers "not found" (no existence oracle).
A `viewer` cannot write, even with a `write` key.

**References**: the `project` parameters accept the internal id **or** the key
prefix (`KAN`); `assignee` accepts the member id, **the email** or the
**exact name**. Responses are JSON inside `content[0].text`.

**Concurrency**: every write goes through the same immediate transaction as
browser synchronizations (read current row, edit, `revision + 1`) — never a
blind overwrite.

---

## 5. Command manual

For each command: the parameters (★ = required), an example `arguments`
payload as sent in `tools/call`, and the response.

### Context

#### `whoami`

Identifies the key and workspace — **call it first** when resuming a session.
Parameters: none.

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

#### `list_projects`

Lists the projects with task counters. Parameters: none.

```json
{}
```

```json
{
  "workspace": { "id": "ws_default", "name": "Acme", "slug": "acme" },
  "statuses": ["backlog", "todo", "progress", "review", "done"],
  "projects": [{ "id": "p1", "key": "KAN", "name": "Kanban", "description": "The product board", "status": "active", "openTasks": 12, "totalTasks": 40 }]
}
```

#### `get_project`

The detail of a project.

| Param       | Type   | Notes                        |
| ----------- | ------ | ---------------------------- |
| `project` ★ | string | id **or key prefix** (`KAN`) |

```json
{ "project": "KAN" }
```

Response: `id`, `key`, `name`, `description`, `status`, `private`, `lead`,
`leadName`, `members[]` (`{id, name}`), `milestones[]`, `tasksByStatus`
(counters per status, non-archived tasks).

#### `list_members`

The workspace members — the source of `assignee`. Parameters: none.

```json
{ "members": [{ "id": "m1", "name": "Marie", "email": "marie@example.com", "role": "Owner" }] }
```

#### `list_teams`

The workspace teams (definitions + resolved members). Parameters: none.

```json
{
  "teams": [
    {
      "id": "dev",
      "name": "Dev",
      "color": "#5B8DEF",
      "members": [
        { "id": "m1", "name": "Marie" },
        { "id": "m2", "name": "Karim" }
      ]
    }
  ]
}
```

#### `list_labels`

The closed catalogue of workspace labels, with counters of non-archived
tasks. Tasks store only these ids in `labels[]`.

```json
{
  "labels": [
    { "id": "design", "name": "Design", "count": 4 },
    { "id": "bug", "name": "Bug", "count": 9 }
  ],
  "other": 0
}
```

#### `list_activity`

The workspace's recent activity feed, newest to oldest, with resolved names.

| Param   | Type          | Default | Notes             |
| ------- | ------------- | ------- | ----------------- |
| `limit` | integer 1–100 | 30      | Number of entries |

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
      "taskTitle": "Fix the sorting",
      "project": "p1",
      "projectName": "Kanban",
      "at": 1762400000000,
      "extra": { "kind": "statusMoved", "from": "todo", "to": "progress" }
    }
  ]
}
```

The verbs are the same as the app's Activity page: `created`, `moved`,
`completed`, `renamed`, `assigned`, `commentedOn`, `addedSubtaskTo`,
`completedSubtaskOn`, `reopenedSubtaskOn`, `archived`, `restored`,
`createdProject`, `projectStatusChanged`, `changedPriorityOf`,
`changedDueDateOf`, `changedStartDateOf`, `updatedLabelsOn`, `estimated`,
`updatedDependenciesOf`…

#### `list_notifications`

The workspace inbox (mentions, assignments, moves), newest to oldest, with
resolved names.

| Param        | Type          | Default | Notes                 |
| ------------ | ------------- | ------- | --------------------- |
| `unreadOnly` | boolean       | `false` | Show only unread ones |
| `limit`      | integer 1–100 | 30      |                       |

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
      "taskTitle": "Add dark mode",
      "project": "p1",
      "projectName": "Kanban",
      "snippet": "",
      "at": 1762400000000,
      "read": false
    }
  ]
}
```

#### `get_prefs`

The workspace-effective preferences for this API key (code defaults merged
with the workspace doc prefs). Read-only — per-user overrides live
client-side; there is no write-shaped prefs tool. Parameters: none.

```json
{ "prefs": { "theme": "system", "weekStart": 1, "dateFmt": "MMM d" }, "scope": "workspace", "note": "per-user overrides live client-side; these are the workspace-effective values" }
```

#### `list_invites`

Pending join invites for the workspace. Admin/owner only. Parameters: none.

```json
{ "invites": [{ "email": "lea@example.com", "role": "member", "teams": [], "project": null, "createdAt": 1762400000000, "expiresAt": 1763000000000 }] }
```

### Tasks — reading

#### `list_tasks`

| Param      | Type          | Default | Notes                          |
| ---------- | ------------- | ------- | ------------------------------ |
| `project`  | string        | —       | id or key prefix               |
| `status`   | enum          | —       | one of the 5 statuses          |
| `assignee` | string        | —       | member id (see `list_members`) |
| `limit`    | integer 1–200 | 50      | Sorted by most recent update   |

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
      "title": "Fix the sorting",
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

#### `get_task`

A task in detail.

| Param  | Type   | Notes   |
| ------ | ------ | ------- |
| `id` ★ | string | task id |

```json
{ "id": "t9" }
```

Response: everything from `list_tasks` plus `description` (simple HTML), `start`,
`estimate`, `dependencies` (ids), `subtasks[]` (`{id, title, done}` — the `id`s
are used by `toggle_subtask`), `projectName`, `commentsCount`.

#### `search_tasks`

Full-text search (titles, descriptions, keys), case- and accent-insensitive.
For expressive queries — filters and full-text composition — see
`search_tasks_advanced`.

| Param     | Type         | Default | Notes                  |
| --------- | ------------ | ------- | ---------------------- |
| `query` ★ | string       | —       | e.g. `sort`, `kan-104` |
| `limit`   | integer 1–50 | 20      |                        |

```json
{ "query": "kan-104" }
```

#### `search_tasks_advanced`

Advanced search: accent-folded full-text match **composed** with filters
(status, assignee, labels, dueFrom/dueTo, project). An empty intersection
returns an empty result — never unfiltered matches. Results are ranked by
text-match rank (not last-updated). A query **or** at least one filter is
required.

| Param               | Type          | Default | Notes                            |
| ------------------- | ------------- | ------- | -------------------------------- |
| `query`             | string        | —       | free text; filters alone allowed |
| `status`            | enum          | —       | one of the 5 statuses            |
| `assignee`          | string        | —       | id, email or exact name          |
| `labels`            | string[] ≤ 10 | —       | ids from the catalogue           |
| `dueFrom` / `dueTo` | string        | —       | `YYYY-MM-DD` (inclusive bounds)  |
| `project`           | string        | —       | id or key prefix                 |
| `limit`             | integer 1–200 | 50      |                                  |

```json
{ "query": "migration", "status": "todo", "labels": ["email"] }
```

```json
{ "query": "migration", "filters": { "status": "todo", "labels": ["email"] }, "total": 1, "tasks": [{ "id": "t42", "key": "KAN-107", … }] }
```

#### `list_comments`

A task's comments, oldest to newest.

| Param    | Type   | Notes   |
| -------- | ------ | ------- |
| `task` ★ | string | task id |

```json
{
  "task": "t9",
  "total": 1,
  "comments": [{ "id": "c1", "by": "m1", "authorName": "Marie", "at": 1762400000000, "text": "Reproduced on staging." }]
}
```

### Tasks — writing

All these commands require a `write` key **and** at least a member role.

#### `create_task`

| Param         | Type           | Notes                                                                                                      |
| ------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `project` ★   | string         | id or key prefix                                                                                           |
| `title` ★     | string ≤ 200   |                                                                                                            |
| `description` | string ≤ 20000 | plain text or simple HTML                                                                                  |
| `status`      | enum           | default `todo`                                                                                             |
| `assignee`    | string         | id, **email** or **exact name**                                                                            |
| `priority`    | enum           | `urgent`/`high`/`medium`/`low`                                                                             |
| `due`         | string         | `YYYY-MM-DD`                                                                                               |
| `start`       | string         | `YYYY-MM-DD`                                                                                               |
| `labels`      | string[] ≤ 10  | ids from the catalogue (`list_labels`)                                                                     |
| `subtasks`    | string[] ≤ 20  | titles — created unchecked                                                                                 |
| `position`    | enum           | `top`/`bottom` — default `bottom` (rank within the column)                                                 |
| `recur`       | enum           | `Daily` / `Weekly` / `Every 2 weeks` / `Monthly` — on completion, the due date rolls forward automatically |

```json
{
  "project": "KAN",
  "title": "Add dark mode",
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
    "title": "Add dark mode",
    "status": "backlog",
    "assignee": "m1",
    "assigneeName": "Marie",
    "projectKey": "KAN",
    "due": "2026-12-01"
  }
}
```

The task key (`KAN-107`) is sequenced automatically from the project's
existing keys.

#### `update_task`

All parameters are optional except `id`; only the ones provided are changed.
Date fields/`priority`/`assignee` accept `null` to clear.

| Param           | Type           | Notes                                                                    |
| --------------- | -------------- | ------------------------------------------------------------------------ |
| `id` ★          | string         |                                                                          |
| `title`         | string ≤ 200   |                                                                          |
| `description`   | string ≤ 20000 |                                                                          |
| `due` / `start` | string \| null | `YYYY-MM-DD`, or `null` to clear                                         |
| `estimate`      | string \| null | e.g. `2d`, `4h`                                                          |
| `priority`      | enum \| null   |                                                                          |
| `labels`        | string[] ≤ 10  | replaces the list                                                        |
| `recur`         | enum \| null   | `Daily`/`Weekly`/`Every 2 weeks`/`Monthly`, or `null` to stop recurrence |
| `assignee`      | string \| null | id, email, exact name — or `null` to unassign                            |

```json
{ "id": "t42", "priority": "high", "estimate": "3d", "due": null }
```

To change column, use `move_task` (the activity verbs differ:
`moved`/`completed` vs `changedPriorityOf` etc.).

#### `move_task`

Moves a task to a column — any transition is allowed.

| Param      | Type   | Notes                 |
| ---------- | ------ | --------------------- |
| `id` ★     | string |                       |
| `status` ★ | enum   | one of the 5 statuses |

```json
{ "id": "t42", "status": "review" }
```

Moving to `done` produces the `completed` verb with `extra.statusMoved`;
other transitions produce `moved`.

#### `reorder_task`

Changes a task's position **within its column** (project + status unchanged).
Provide exactly one of the four position indicators.

| Param    | Type    | Notes                                         |
| -------- | ------- | --------------------------------------------- |
| `id` ★   | string  | task to move                                  |
| `top`    | boolean | place at the top of the column                |
| `bottom` | boolean | place at the bottom of the column             |
| `before` | string  | id of the task to insert before (same column) |
| `after`  | string  | id of the task to insert after (same column)  |

```json
{ "id": "t42", "top": true }
```

```json
{ "reordered": true, "task": { "id": "t42", "order": 41.5, "columnSize": 7 } }
```

#### `create_tasks`

Creates several tasks **in one transaction** (max 20) — ideal when an agent
splits a ticket into sub-deliverables: a single round-trip, guaranteed
atomicity, task keys sequenced without collision. Each element of `tasks[]`
carries the fields of `create_task` **minus** `project`.

| Param       | Type          | Notes                                                                    |
| ----------- | ------------- | ------------------------------------------------------------------------ |
| `project` ★ | string        | id or key prefix — common to all tasks                                   |
| `tasks` ★   | object[] ≤ 20 | `{title ★, description, status, assignee, priority, due, labels, recur}` |

```json
{
  "project": "KAN",
  "tasks": [
    { "title": "Write the sorting tests", "priority": "high", "assignee": "marie@example.com" },
    { "title": "Update the docs", "status": "backlog" }
  ]
}
```

```json
{ "created": 2, "tasks": [ { "id": "t51", "key": "KAN-108", "title": "Write the sorting tests", … }, { "id": "t52", "key": "KAN-109", … } ] }
```

#### `handoff_task`

An agent's end-of-work gesture, **atomic**: moves the task to `review`,
optionally reassigns it, and posts a summary comment — one transaction, one
coherent activity feed.

| Param      | Type          | Notes                                       |
| ---------- | ------------- | ------------------------------------------- |
| `id` ★     | string        |                                             |
| `summary`  | string ≤ 4000 | summary posted as a comment (you as author) |
| `assignee` | string        | re-assign before moving (id, email, name)   |

```json
{ "id": "t42", "assignee": "karim@example.com", "summary": "Dark mode delivered: tokens + visual tests passing." }
```

```json
{ "handedOff": true, "task": { "id": "t42", "status": "review", "assignee": "m2", … }, "commentId": "c9" }
```

Idempotent: called again with no changes, it does not duplicate the `moved`
entry; the comment is re-posted only if `summary` is provided.

#### `archive_task` / `restore_task`

Archiving makes the task invisible everywhere (it stays in the database, with
`archivedAt`); restoring brings it back.

```json
{ "id": "t42" }
```

### Subtasks & dependencies

#### `add_subtask`

| Param     | Type         | Notes   |
| --------- | ------------ | ------- |
| `task` ★  | string       | task id |
| `title` ★ | string ≤ 200 |         |

```json
{ "task": "t42", "title": "Pick the color tokens" }
```

```json
{ "added": true, "subtask": { "id": "b7c1…", "title": "Pick the color tokens", "done": false } }
```

#### `toggle_subtask`

Checks/unchecks a subtask. The `id` comes from `get_task` (`subtasks[].id`);
failing that, an `index` (0-based) works.

| Param     | Type        | Notes                       |
| --------- | ----------- | --------------------------- |
| `task` ★  | string      |                             |
| `subtask` | string      | subtask id                  |
| `index`   | integer ≥ 0 | used if `subtask` is absent |

```json
{ "task": "t42", "subtask": "b7c1…" }
```

```json
{ "toggled": true, "subtask": { "id": "b7c1…", "title": "Pick the color tokens", "done": true, "total": 4, "doneCount": 2 } }
```

#### `rename_subtask` / `remove_subtask`

Rename or delete a subtask. These two actions do not write an activity entry
(consistent with the web client).

| Param     | Type         | Notes                                                  |
| --------- | ------------ | ------------------------------------------------------ |
| `task` ★  | string       |                                                        |
| `subtask` | string       | id — required for `rename_subtask`                     |
| `index`   | integer ≥ 0  | accepted by `remove_subtask` if the id is not provided |
| `title`   | string ≤ 200 | required for `rename_subtask`                          |

```json
{ "task": "t42", "subtask": "b7c1…", "title": "Pick the tokens (v2)" }
{ "task": "t42", "index": 1 }
```

```json
{ "renamed": true }
{ "removed": true, "subtask": { "id": "b8d2…", "title": "Old subtask" } }
```

#### `set_dependencies`

Replaces **the entire** blocked-by dependency list of a task.

| Param    | Type          | Notes                                           |
| -------- | ------------- | ----------------------------------------------- |
| `task` ★ | string        |                                                 |
| `deps` ★ | string[] ≤ 50 | ids of existing tasks; self-dependency rejected |

```json
{ "task": "t42", "deps": ["t9", "t12"] }
```

### Comments

#### `add_comment`

| Param    | Type          | Notes                                   |
| -------- | ------------- | --------------------------------------- |
| `task` ★ | string        |                                         |
| `text` ★ | string ≤ 4000 | the displayed author is the key's owner |

```json
{ "task": "t42", "text": "Done on the CSS side, visual tests remain." }
```

```json
{ "posted": true, "comment": { "id": "c8", "at": 1762400000000 } }
```

#### `delete_comment`

Deletes a comment — **only yours** (those posted by the API key). Does not
write an activity entry.

| Param       | Type   | Notes                        |
| ----------- | ------ | ---------------------------- |
| `comment` ★ | string | comment id (`list_comments`) |

```json
{ "comment": "c8" }
```

```json
{ "deleted": true }
```

### Prompts

The server also exposes three MCP **prompts** (client slash commands),
available via `prompts/list` and `prompts/get`:

| Prompt           | Arguments              | Usage                                                                                                    |
| ---------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `daily-standup`  | `project` ?            | Prepares the standup: in progress, in review, blocked — from real data.                                  |
| `triage-backlog` | `project` ★, `limit` ? | Analyzes the Backlog, proposes an order for To-do, **waits for confirmation** before moving.             |
| `prepare-review` | `task` ★, `summary` ?  | Prepares the review handoff: proposed summary, then (after agreement) comment + `move_task` to `review`. |

```json
{ "method": "prompts/get", "params": { "name": "triage-backlog", "arguments": { "project": "KAN" } } }
```

The response is a `role: "user"` message ready to inject into the agent's
conversation. The two-step prompts (`triage-backlog`, `prepare-review`)
explicitly ask for human confirmation before any write.

### Projects — writing

#### `create_project`

| Param         | Type          | Notes                                                                            |
| ------------- | ------------- | -------------------------------------------------------------------------------- |
| `name` ★      | string ≤ 60   |                                                                                  |
| `key`         | string        | prefix `A-Z0-9` (2–8 chars); derived from the name if absent, uniqueness checked |
| `description` | string ≤ 2000 |                                                                                  |
| `status`      | enum          | default `active`                                                                 |
| `private`     | boolean       | default `false`; if private, you are the initial member and lead                 |
| `start` / `due` | string \| null | `YYYY-MM-DD`                                                                   |
| `icon`        | string ≤ 30   | a [Lucide](https://lucide.dev) name                                              |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate`                   |
| `lead`        | string        | id, email or exact name — default: you                                           |
| `teams`       | string[] ≤ 25 | team ids (`list_teams`)                                                          |

```json
{ "name": "Kanban", "description": "The product board", "status": "active" }
```

```json
{ "created": true, "project": { "id": "p7", "key": "KANB", "name": "Kanban", "status": "active" } }
```

#### `update_project`

| Param         | Type          | Notes                                        |
| ------------- | ------------- | -------------------------------------------- |
| `project` ★   | string        | id or key prefix                             |
| `name`        | string ≤ 60   | activity verb `renamed`                      |
| `description` | string ≤ 2000 |                                              |
| `status`      | enum          | `planning`/`active`/`risk`/`hold`/`complete` |

```json
{ "project": "KAN", "status": "hold" }
```

#### `add_milestone` / `remove_milestone`

Milestones (`{name, date}`) appear on the project overview and the timeline.
`remove_milestone` targets by **exact name** or `index` (0-based).

| Param                       | Type             | Notes                      |
| --------------------------- | ---------------- | -------------------------- |
| `project` ★                 | string           | id or key prefix           |
| `name` ★ (`add`)            | string ≤ 120     |                            |
| `date` ★ (`add`)            | string           | `YYYY-MM-DD` — target date |
| `name` / `index` (`remove`) | string / integer | one of the two             |

```json
{ "project": "KAN", "name": "Public launch", "date": "2026-12-15" }
```

```json
{ "added": true, "milestone": { "name": "Public launch", "date": "2026-12-15" }, "total": 3 }
```

#### `add_project_member` / `remove_project_member`

Manages access to a project (essential for **private** projects). Reserved for
the **project lead** or a workspace **admin/owner** — same rule as the web
client. `member` accepts id, email or exact name.

```json
{ "project": "KAN", "member": "karim@example.com" }
```

```json
{ "added": true, "member": { "id": "m2", "name": "Karim" } }
```

#### `archive_project` / `restore_project`

```json
{ "project": "KAN" }
```

### Teams

#### `create_team`

Creates a team (definition only — add members with `add_team_member`).

| Param         | Type          | Notes                                                          |
| ------------- | ------------- | -------------------------------------------------------------- |
| `name` ★      | string ≤ 60   | unique in the workspace                                        |
| `description` | string ≤ 2000 |                                                                |
| `icon`        | string ≤ 30   | Lucide name, default `users`                                   |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate` |

```json
{ "name": "Dev", "color": "blue" }
```

```json
{ "created": true, "team": { "id": "tm_x1", "name": "Dev", "color": "blue" } }
```

#### `update_team`

Updates a team definition. `team` accepts the id or the exact name.

| Param         | Type                  | Notes                    |
| ------------- | --------------------- | ------------------------ |
| `team` ★      | string ≤ 60           | id or exact name         |
| `name`        | string ≤ 60           |                          |
| `description` | string ≤ 2000 \| null |                          |
| `icon`        | string ≤ 30 \| null   |                          |
| `color`       | enum \| null          |                          |

```json
{ "team": "Dev", "name": "Dev team" }
```

```json
{ "updated": true, "team": { "id": "tm_x1", "name": "Dev team" } }
```

#### `delete_team`

Deletes a team: members keep their accounts and projects, but lose this team
— and the project access it carried.

| Param    | Type   | Notes            |
| -------- | ------ | ---------------- |
| `team` ★ | string | id or exact name |

```json
{ "team": "tm_x1" }
```

```json
{ "deleted": true, "team": { "id": "tm_x1", "name": "Dev" } }
```

#### `add_team_member` / `remove_team_member`

Manages team membership. `member` accepts the id, email or exact name.

```json
{ "team": "Dev", "member": "karim@example.com" }
```

```json
{ "added": true, "team": "tm_x1", "member": "m2" }
```

### Members & invitations

#### `invite_member`

Creates a join invite for an email address — returns the one-time URL, to
deliver yourself (this server never sends email). Admin/owner only. A
`viewer` (guest) invite requires an accessible project with guest invites
enabled.

| Param     | Type          | Notes                                        |
| --------- | ------------- | -------------------------------------------- |
| `email` ★ | string ≤ 200  | must be inside the allowed domains           |
| `role`    | enum          | `admin`/`member`/`viewer` — default `member` |
| `teams`   | string[] ≤ 25 | team ids                                     |
| `project` | string ≤ 64   | required if `role: viewer` (id or key prefix)|

```json
{ "email": "lea@example.com", "role": "member", "teams": ["tm_x1"] }
```

```json
{ "invited": true, "email": "lea@example.com", "role": "member", "teams": ["tm_x1"], "project": null, "expiresAt": 1798761600000, "url": "https://…/join/tok", "joinPath": "/join/tok" }
```

#### `update_member`

Changes a member's role (`owner`/`admin`/`member`/`viewer`) or title.
Owner-tier rules: only an owner manages admins/owners, and the last owner
cannot be demoted or removed.

| Param      | Type                | Notes                       |
| ---------- | ------------------- | --------------------------- |
| `member` ★ | string ≤ 200        | id, email or exact name     |
| `role`     | enum                |                             |
| `title`    | string ≤ 60 \| null |                             |

```json
{ "member": "karim@example.com", "role": "admin" }
```

```json
{ "updated": true, "member": "m2", "role": "admin", "title": null }
```

#### `remove_member`

Removes a member from the workspace: membership, team rows and profile go;
their tasks keep existing unassigned. Owner-tier guards apply identically.

| Param      | Type         | Notes                   |
| ---------- | ------------ | ----------------------- |
| `member` ★ | string ≤ 200 | id, email or exact name |

```json
{ "member": "lea@example.com" }
```

```json
{ "removed": true, "member": "m3", "email": "lea@example.com" }
```

### Labels — writing

`create_label` / `update_label` manage the label catalog — admin/owner only,
no activity entries. `update_label` accepts `newId` to re-point the id: every
task `labels[]` entry is rewritten in the same transaction. The code's frozen
catalog must be materialized first (`create_label` does it on the first
call); `update_label` refuses constant-catalog ids until then.

| Param   | Type         | Notes                                      |
| ------- | ------------ | ------------------------------------------ |
| `id` ★  | string ≤ 40  | unique; `update_label` targets this id     |
| `name`  | string ≤ 100 | default: the id                            |
| `color` | string ≤ 9   | hex (`#C54B78`)                            |
| `newId` | string ≤ 40  | `update_label` only — rewrites the tasks   |

```json
{ "id": "ops", "name": "Operations", "color": "#23918A" }
```

```json
{ "created": true, "label": { "id": "ops", "name": "Operations", "color": "#23918A" } }
```

```json
{ "id": "ops", "newId": "operations" }
```

```json
{ "updated": true, "label": { "id": "operations", "name": "Operations" }, "repointed": 5 }
```

### Templates

#### `list_templates`

Workspace templates (`task` and `project` kinds) with a compact body summary
— subtask counts for `task`, embedded task/subtask counts for `project`.
Parameters: none.

```json
{ "total": 1, "templates": [{ "id": "tpl1", "kind": "task", "name": "Weekly report", "summary": "Weekly report · 3 subtasks" }] }
```

#### `create_task_from_template`

Instantiates a task template into a project — one transaction, one activity
entry, identical to the UI path. Subtask `dueOffsetDays` resolve against
`due` (or today).

| Param        | Type   | Notes                             |
| ------------ | ------ | --------------------------------- |
| `template` ★ | string | template id (`list_templates`)    |
| `project` ★  | string | id or key prefix                  |
| `due`        | string | `YYYY-MM-DD` — anchoring date     |

```json
{ "template": "tpl1", "project": "KAN", "due": "2026-12-08" }
```

```json
{ "created": true, "task": { "id": "t55", "key": "KAN-110", … } }
```

#### `create_project_from_template`

Instantiates a project template: the key prefix derives exactly like
`create_project` (or is given), embedded tasks land with the `<KEY>-201+`
keys, one transaction, one `createdProject` entry.

| Param        | Type          | Notes                        |
| ------------ | ------------- | ---------------------------- |
| `template` ★ | string        | template id                  |
| `name`       | string ≤ 120  | replaces the template name   |
| `key`        | string        | prefix `A-Z0-9` (2–8 chars)  |

```json
{ "template": "tpl2", "name": "Mail migration" }
```

```json
{ "created": true, "project": { "id": "p8", "key": "MIGR", "name": "Mail migration", "status": "planning" } }
```

### Notifications — writing

#### `mark_notification_read`

Marks one of **your own** notifications as read — strictly self-scope; a
notification addressed to another member answers the same "not found" error
(no existence oracle).

| Param  | Type   | Notes                      |
| ------ | ------ | -------------------------- |
| `id` ★ | string | id (`list_notifications`)  |

```json
{ "id": "n7" }
```

```json
{ "updated": true }
```

#### `send_notification`

Sends a note notification to a member — delivered **in-app only** (no email,
push or webhook). The sender is always the API key owner; you cannot notify
yourself. An identical unread notification (recipient, type, task, author) is
refreshed in place rather than duplicated.

| Param       | Type          | Notes                |
| ----------- | ------------- | -------------------- |
| `to` ★      | string        | id, email or name    |
| `type`      | enum          | `note` only (default)|
| `task`      | string        | task id (context)    |
| `project`   | string        | project id (context) |
| `snippet` ★ | string ≤ 500  | the note text        |

```json
{ "to": "m1", "task": "t42", "snippet": "PR ready for review." }
```

```json
{ "sent": true, "refreshed": false, "to": "m1" }
```

### Saved views

#### `list_views`

The API key owner's saved views in this workspace: live sentinel rows (empty
name) and named views, as summaries. A view's blob is per-user private state
— only this key's own rows are reachable. Parameters: none.

```json
{ "total": 2, "views": [{ "key": "tasks", "name": "", "kind": "live", "schemaVersion": 1 }, { "key": "tasks", "name": "Current sprint", "kind": "named", "schemaVersion": 1 }] }
```

#### `run_view`

Returns one saved view of the API key owner, verbatim (whitelisted blob keys
only) plus a describe of the shape. Project references inside `filters[].v`
are re-redacted against readable projects on every call — nothing is executed
server-side. Omit `name` for the live sentinel view; named views exist only
for the `tasks` and `mytasks` tables.

| Param   | Type          | Notes               |
| ------- | ------------- | ------------------- |
| `key` ★ | string ≤ 40   | view table (`tasks`…) |
| `name`  | string ≤ 100  | absent = live view  |

```json
{ "key": "tasks", "name": "Current sprint" }
```

```json
{ "view": { "key": "tasks", "name": "Current sprint", "blob": { "filters": […] }, "schemaVersion": 1 }, "describe": { "blobKeys": […], "filterFields": ["status", "assignee", "priority", "due", "project", "labels", "created", "updated"], "filterOps": ["is", "not"] } }
```

### Workspace

#### `update_workspace`

Updates this workspace's settings: name, URL slug or color (hex). Admin/owner
only. Changing the slug changes every workspace URL — open sessions keep
working through redirects, but anything referencing the old URL breaks.

| Param   | Type        | Notes                    |
| ------- | ----------- | ------------------------ |
| `name`  | string ≤ 60 |                          |
| `slug`  | string ≤ 40 | `a-z0-9-` (2–40 chars)   |
| `color` | string ≤ 7  | hex (`#1D1C1A`)          |

```json
{ "name": "Acme Corp", "color": "#23918A" }
```

```json
{ "updated": true, "workspace": { "id": "ws_default", "name": "Acme Corp", "slug": "acme", "color": "#23918A" } }
```

### Backups & governance

Instance-ops reads (Phase 128) — access is governed by the **instance
roles**, not by the key's scope.

#### `get_backup_status` / `list_backup_runs`

The current backup run state (scope, stage, progress; archive filename and
sha256 once done) and the last 50 runs, newest first. `get_backup_status`
requires the `backup_operator` role; `list_backup_runs` accepts
`backup_operator` **or** `restore_operator` — runs the caller cannot see are
dropped, never error'd.

```json
{ "stage": "idle" }
```

```json
{ "runs": [{ "id": "r12", "trigger": "schedule", "status": "done", "sha256": "…", "checksumOk": true }], "count": 1 }
```

#### `verify_backup_checksum`

Re-verifies one run's sha256 against the local archive copy and persists the
checksum state. A mismatch is a **result** (`ok: false`), never an error; a
run with no local copy is `unverifiable`. Roles
`backup_operator`/`restore_operator`.

| Param     | Type        | Notes    |
| --------- | ----------- | -------- |
| `runId` ★ | string ≤ 64 | run id   |

```json
{ "runId": "r12" }
```

```json
{ "runId": "r12", "filename": "projects-2026-12-01.tar", "sha256": "…", "checksumOk": true, "ok": true }
```

#### `list_group_mappings` / `list_governance_findings`

Governance reads: all group-to-workspace mappings of the instance (cap 200)
and the anomalies derived from the same rows (dangling or orphaned mappings,
kind/team inconsistencies). Require the instance admin **and** the
`SUPER_ACCESS` boot flag — deliberately stricter than the matching REST guard
(documented D-128-1 divergence).

```json
{ "mappings": [{ "id": "gm1", "workspaceId": "ws_default", "kind": "member", "role": "member", "liveMembers": 4 }], "count": 1 }
```

```json
{ "findings": [], "count": 0 }
```

---

## 6. Errors

**HTTP errors** (before any protocol work):

| Status | Code                 | Meaning                                                                |
| ------ | -------------------- | ---------------------------------------------------------------------- |
| 401    | `mcpUnauthorized`    | Key missing, unknown, revoked, expired — or a session from another key |
| 401    | `mcpSessionStale`    | The key's permissions changed — redo `initialize`                      |
| 429    | `mcpTooManyRequests` | 60 requests/minute exceeded                                            |
| 400    | `mcpInvalidRequest`  | Body not JSON / too large                                              |
| 405    | `methodNotAllowed`   | Method other than POST/DELETE                                          |

**Business errors**: returned as tool results with `isError: true` and a
readable message — task not found, read-only key ("This API key is
read-only…"), unknown argument, unknown project prefix, unknown member,
project key already taken, self-dependency… Every business error is also
audited (`mcp.<tool>.error`).

## 7. Implementation notes

- **Endpoint**: `POST /mcp` (JSON-RPC 2.0), `DELETE /mcp` (session close),
  mounted before the `/api/` chain in `server.js`.
- **Keys**: `api_keys` table (SHA-256 hash, display prefix, scope,
  mandatory expiration, soft revocation). Browser routes:
  `GET/POST /api/keys`, `DELETE /api/keys/:id` — session + 2FA + same-origin.
- **Audit**: every call writes to `audit_log` (`mcp.<tool>`, or
  `mcp.<tool>.error`), visible in the operators' audit log card.
- **D-12**: zero runtime dependencies; the protocol and the tools live in
  `mcp.js`, on Node's built-in modules.
- **Future Postgres**: the workspace document remains an opaque JSON column;
  the migration will only have to swap the `db` handle passed by `server.js`.
