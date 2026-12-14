---
title: Tour des paramètres
section: user-guide
order: 11
lang: fr
slug: settings
---

# Tour des paramètres

**Paramètres** est organisé en cinq groupes — Général, Espace de travail,
Personnel, Notifications, Sécurité — avec dix-neuf sections dans la
navigation de gauche. Cette page les parcourt tous ; le groupe de chaque
section suit ci-dessous.

## Général

### Espace de travail (`workspace`)

Le nom de l’espace de travail et son URL (`…/w/votre-espace`, admins
seulement ; changer l’URL casse les anciens liens), l’icône et le logo de
l’espace de travail, plus deux réglages valables pour tout l’espace : qui
peut créer des projets, et si les nouveaux projets sont privés par défaut.
Le logo est détenu par le serveur : seules les routes admin du logo écrivent
la référence stockée, et une synchronisation de document par un membre ne
peut ni l’introduire ni la re-pointer ; une référence stockée qui n’est pas
un identifiant simple de logo dans `logos/` n’est jamais utilisée pour
supprimer un fichier, et la servir répond `logoNotFound`.
Une **zone de danger** regroupe **Quitter l’espace de travail** et, pour le
propriétaire, **Supprimer l’espace de travail**.

### Apparence (`appearance`)

Couleur d’accent et densité, et l’apparence de Projects Studio sur cet
appareil (le mode sombre se bascule aussi avec `Ctrl/Cmd + Shift + L`).

### Langue (`language`)

La langue de l’interface (le sélecteur honnête ne propose que les langues que
Projects Studio livre) et un réglage de **vérification orthographique** pour
les descriptions et les commentaires.

### Date et heure (`datetime`)

Votre fuseau horaire dans une liste recherchable couvrant l’ensemble des
zones IANA (les décalages sont calculés en direct, et restent donc justes
à travers les changements d’heure) et vos formats de date et d’heure.

![La page Paramètres sur Général, avec trois annotations numérotées dans la navigation de gauche](assets/settings.png)

1. **Espace de travail** — le nom, l’URL, l’icône et les deux réglages valables pour tout l’espace.
2. **Apparence** — couleur d’accent, densité et le thème de cet appareil.
3. **Langue** — la langue de l’interface et le réglage de vérification orthographique.

## Espace de travail

### Membres (`members`)

Invitations par e-mail ou par lien, rôles, et la vue d’ensemble des rôles et
permissions ; voir [Membres et rôles](members-roles.md).

### Équipes (`teams`)

Création d’équipes, membership et pages d’équipe ; voir [Équipes](teams.md).

### Projets (`projects`)

Le répertoire des projets, y compris la restauration des projets archivés.

### Modèles (`templates`)

Le foyer des modèles : gabarits intégrés, vos modèles de tâches et de
projets, et **Importer .md** ; voir [Modèles](templates.md).

## Personnel

### Profil (`profile`)

Votre nom, votre fonction, et la façon dont vos coéquipiers vous voient.

### Préférences (`preferences`)

Comment les tâches s’ouvrent (panneau latéral ou pleine page) et si la
suppression demande une confirmation.

### Raccourcis clavier (`shortcuts`)

La liste complète des raccourcis en un seul défilement ; reproduite par
[Raccourcis clavier](keyboard-shortcuts.md).

### Mon accès (`my-access`)

Votre propre liste de projets atteignables, relue fraîchement depuis le
serveur à chaque ouverture de la section ; utile après un changement de rôle.

## Notifications

### E-mail (`notif-email`)

Quels e-mails vous recevez : mentions, assignations, commentaires, le
résumé quotidien de 08:00, les rappels du jour d’échéance et les relances de
retard ; voir [Notifications et boîte de réception](notifications-inbox.md).

### Notifications push (`notif-push`)

Abonnez cet appareil aux notifications push, nommez-le, choisissez les push
d’échéance, envoyez un test, et gérez vos appareils abonnés.

### Mentions (`notif-mentions`)

Si les `@` mentions et les mentions d’équipe vous atteignent.

## Sécurité

### Mot de passe (`password`)

Changez votre mot de passe avec un indicateur de robustesse.

### Connexion en deux étapes (`tfa`)

Activez l’authentification à deux facteurs avec une application
d’authentification : confirmez votre mot de passe, scannez le code QR (ou
copiez le secret), saisissez un code à 6 chiffres, et conservez les codes de
récupération à usage unique. Plusieurs facteurs sont pris en charge (ajouter
un facteur, en retirer avec confirmation), et les codes de récupération
peuvent être régénérés.

### Sessions (`sessions`)

Chaque appareil connecté avec sa dernière activité ; déconnectez des sessions
individuelles ou utilisez **Déconnecter les autres sessions** pour ne garder
que cet appareil.

### Clés API (`apikeys`)

Clés personnelles pour agents externes (MCP) : chaque clé est limitée à un
espace de travail, en lecture seule ou lecture+écriture, expire à date fixe,
et n’est montrée qu’une fois à la création. Sa création exige votre session
connectée protégée par 2FA.
