---
title: Membres et rôles
section: user-guide
order: 5
lang: fr
slug: members-roles
---

# Membres et rôles

Les personnes rejoignent un espace de travail sur invitation, et ce qu’elles
peuvent faire est défini par leur rôle. Les deux vivent sous
**Paramètres → Membres**.

## Inviter des personnes

Deux façons d’inviter, toutes deux depuis la page Membres :

- **Invitations par e-mail** — saisissez des adresses ; Projects Studio
  envoie à chaque personne une invitation par e-mail.
- **Liens d’invitation** — créez un lien partageable (y compris les
  invitations **toute personne ayant le lien**) ; toute personne qui l’ouvre
  voit un écran Rejoindre pour votre espace de travail et y crée son compte.

Les invitations en attente sont listées avec leur expiration ; vous pouvez
**Renvoyer l’invitation**, recopier le lien, ou retirer l’invitation.

![La page Membres, avec trois annotations numérotées](assets/members-roles.png)

1. **Une ligne de membre** — une ligne par personne ; la vôtre porte la mention **(vous)**.
2. **Onglets** — Membres, Équipes et Rôles et autorisations répartissent la page en trois registres.
3. **Le filtre de rôle** — restreint la liste à un seul rôle.

## Les rôles

Chaque membre porte l’un des quatre rôles :

| Rôle | Ce qu’il signifie |
| ---- | ----------------- |
| **Propriétaire** | Contrôle total, y compris la suppression de l’espace de travail. |
| **Admin** | Gère les membres, les paramètres et tous les projets. |
| **Membre** | Crée des projets et travaille sur les tâches. |
| **Invité** | Ne voit que l’unique projet auquel il est invité — un invité est toujours limité à exactement un projet, sur tous les chemins d’écriture, y compris la synchronisation du document. |

Une option par projet, **« les membres peuvent inviter des invités »** (`allowInviteGuests`), existe pour les invités : elle est réservée aux admins/propriétaires et **désactivée par défaut** — un simple membre, même responsable de projet, ou un membre qui crée un projet ne peut pas l’activer par une écriture de document. De même, une synchronisation de document ne peut ni élargir le périmètre d’un invité à un second projet ni le réduire à zéro : le serveur refuse la modification et conserve le périmètre stocké.

Changez un rôle depuis le menu du membre (**Changer de rôle…**). La page
Membres montre aussi la dernière activité de chaque personne, ses invitations
en attente et — via la fenêtre du membre — les projets qu’elle peut atteindre
et pourquoi (tout le monde, responsable, membre ou équipe).

## Retirer un accès

**Retirer de l’espace de travail** supprime l’accès immédiatement : les
assignations ouvertes de la personne sont désassignées, et elle perd l’accès
aux projets, aux tâches et aux fichiers de l’espace de travail.

## Mon accès

**Paramètres → Mon accès** est votre propre vision : la liste des projets que
vous pouvez atteindre actuellement, relue fraîchement depuis le serveur à
chaque ouverture de la section. Utilisez-la pour vérifier ce que vous voyez —
par exemple après un changement de rôle — sans demander à un admin.

## Gouvernance

Pour les propriétaires et les admins de l’espace de travail, la page
**Gouvernance** enregistre les actions sensibles admin et attribue des rôles
opérateur élevés (comme Opérateur de sauvegarde ou de restauration) à des
utilisateurs précis — voir le guide développeur pour le versant opérateur de
ces rôles.
