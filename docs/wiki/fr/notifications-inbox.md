---
title: Notifications et boîte de réception
section: user-guide
order: 7
lang: fr
slug: notifications-inbox
---

# Notifications et boîte de réception

Projects Studio vous prévient quand le travail réclame votre attention — dans
l’application, par e-mail, et en notifications push web sur vos appareils.
Cette page couvre les trois canaux et les réglages qui les accordent.

## Boîte de réception

La **Boîte de réception** est l’endroit où les notifications attendent une
action :

- Les notifications arrivent groupées par catégorie, avec un filtre
  **Non lues** et **Tout marquer comme lu** pour le grand ménage.
- Sélectionner une notification ouvre la **conversation** sur place — lisez
  le fil et **répondez** (utilisez `@` pour mentionner) sans quitter la boîte
  de réception ; `Ctrl/Cmd + Entrée` envoie.
- Chaque notification peut être marquée lue ou non lue à nouveau, ou vous
  emmener directement à la tâche (**Ouvrir la tâche**).

## Page Notifications

La route **Notifications** est le flux d’activité plus large — tout ce qui
s’est passé autour de vous, pas seulement ce qui attend une réponse.

![La page Notifications, avec trois annotations numérotées](assets/notifications-inbox.png)

1. **Le filtre** — tout ou non lues.
2. **Tout marquer comme lu** — efface le badge des non lues en un clic.
3. **Une notification** — cliquez dessus pour rejoindre la tâche ou la page concernée.

## Notifications par e-mail

**Paramètres → Notifications → E-mail** choisit quels e-mails vous recevez :

- **Mentions** — quand quelqu’un vous @mentionne.
- **Assignations** — quand une tâche vous est assignée.
- **Commentaires** — sur les tâches que vous avez créées ou qui vous sont
  assignées.
- **Résumé quotidien** — un e-mail à 08:00 avec les tâches à échéance
  aujourd’hui et en retard, à la place des e-mails de rappel individuels.
- **E-mails de rappel** — rappels d’échéance et de retard : un **rappel le
  jour de l’échéance** au matin où une tâche est due, et des **relances de
  retard** le matin suivant.

L’expéditeur d’une notification est toujours déterminé par le serveur à
partir de l’auteur authentifié : une écriture de document côté client ne
peut pas falsifier l’expéditeur — ni le nom de l’auteur affiché dans les
e-mails de notification ni celui des notifications push. Et modifier une
notification existante par le canal document ne peut que basculer
son état de lecture : son contenu et son expéditeur restent figés côté serveur.

Chaque e-mail de notification porte un lien de désabonnement, pour renoncer à
ce type d’e-mail sans ouvrir les paramètres.

## Notifications push

**Paramètres → Notifications → Notifications push** abonne ce navigateur ou
cet appareil aux notifications d’ordinateur et de mobile :

- **Push sur cet appareil** demande la permission au navigateur et abonne
  l’appareil ; nommez-le (par exemple « Portable du bureau ») pour le
  reconnaître plus tard.
- **Push d’échéance** envoie une notification système quand une tâche arrive
  à échéance ou passe en retard.
- Vos appareils abonnés sont listés avec un bouton **Envoyer un test** ;
  retirez un appareil dont vous ne vous servez plus.

Si le navigateur affiche « Navigateur bloqué », réautorisez les notifications
pour ce site dans les réglages du navigateur, puis réactivez.

## Réglages de mention

**Paramètres → Notifications → Mentions** décide quelles mentions vous
atteignent : les `@` mentions de votre nom dans les commentaires et les
descriptions, et les **mentions d’équipe** quand l’une de vos équipes est
mentionnée.
