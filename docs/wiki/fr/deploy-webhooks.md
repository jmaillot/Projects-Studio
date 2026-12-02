---
title: Webhooks
section: developer-guide
order: 12
lang: fr
slug: deploy-webhooks
---

<!-- Dérivé de docs/DEPLOY.md §17 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Webhooks

Les webhooks sortants par projet (Paramètres d’un projet, réservés au
propriétaire/admin/responsable de projet) délivrent 8 types d’événements vers les
**webhooks entrants Microsoft Teams — c’est la seule cible prise en charge
actuellement.** Créez un webhook Teams Workflows (« Poster dans un canal lorsqu’une
requête webhook est reçue »), collez l’URL, choisissez les événements et un format de
charge utile : carte adaptative Teams, MessageCard Teams, ou JSON brut (pour des
configurations avancées alimentant d’autres outils — il n’existe pas d’intégration
générique Slack/n8n prise en charge).

![L’onglet Webhooks des paramètres du projet, avec trois annotations numérotées](assets/deploy-webhooks.png)

1. **Webhooks** — l’onglet des paramètres du projet qui contient les hooks.
2. **L’URL du point de terminaison** — votre webhook Teams Workflows ; `https` uniquement, et seul son hôte est ensuite listé.
3. **Enregistrer** — choisissez les événements et le format de charge utile, puis enregistrez.

## Notes opérationnelles pour l’opérateur

- Aucune configuration d’environnement n’est requise. La configuration des hooks et
  les livraisons vivent dans des tables du serveur (`webhook_hooks`,
  `webhook_deliveries`) sous `/data`, créées automatiquement au démarrage sur SQLite
  comme sur Postgres.
- La livraison est exactement-une-fois via une table de claims, hors du chemin de la
  requête (un webhook suspendu ou mort ne retarde jamais l’enregistrement d’un
  document). Les échecs réessayent avec recul en honorant `Retry-After` pendant
  5 tentatives, puis passent en mort ; les livraisons mortes sont purgées silencieusement
  après 7 jours. La santé des hooks est visible dans les réglages de hooks du projet
  (jamais l’URL elle-même — les URLs de webhook Teams sont des secrets).
- Les POST sortants sont signés HMAC (en-tête `x-projects-studio-signature`) avec un
  secret par hook affiché exactement une fois à la création. Les charges utiles sont
  plafonnées à 28 Ko avec tronquer-puis-délivrer ; Teams impose ~4 requêtes/seconde
  par hook, ce que le recul respecte.
- Les URLs sont protégées contre le SSRF : https uniquement, avec liste de
  déni des IP résolues (loopback, plages privées, lien-local et métadonnées)
  revalidée à chaque tentative de livraison. Derrière un pare-feu de sortie strict,
  ajoutez à la liste d’autorisation les points de terminaison Power Automate / Teams
  que votre webhook Workflows utilise (généralement `*.logic.azure.com`), sinon les
  webhooks échoueront à délivrer.
- Les clients MCP ne peuvent pas gérer les webhooks — le CRUD des hooks est réservé à
  l’interface par conception.
