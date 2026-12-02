---
title: Clés Web Push (VAPID)
section: developer-guide
order: 11
lang: fr
slug: deploy-vapid-push
---

<!-- Dérivé de docs/DEPLOY.md §16 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Clés Web Push (VAPID)

Les notifications push du navigateur sont signées avec une paire de clés VAPID
(RFC 8292). Le serveur en assure la garde au démarrage — aucune étape CLI n’est
requise pour activer les notifications push.

## Comment les clés sont créées

Au premier démarrage sans clés configurées, le serveur génère une paire de clés avec
`web-push` et l’écrit dans :

```
/data/vapid-keys.json        # chmod 0600, JSON { publicKey, privateKey }
```

La génération est journalisée bruyamment :

```
WARN push: generated a new VAPID keypair — persisted to vapid-keys.json in DATA_DIR
WARN push: keep that file (or pin VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY): losing the keys orphans every existing subscription
```

**Ne supprimez et ne régénérez jamais ce fichier sur une instance en production.**
Un abonnement est lié à la clé publique du serveur ; une nouvelle paire de clés
invalide silencieusement chaque abonnement existant (le service push rejette les
requêtes). Les membres devraient se réabonner depuis les Paramètres.

## Comportement au redémarrage

Chaque démarrage suivant charge le même fichier (`source: file` dans le journal de
démarrage) — les redémarrages n’abandonnent jamais les abonnements. Le fichier n’est
écrit que lorsqu’il est absent.

## Dérogation par l’environnement

Définir les deux variables l’emporte entièrement sur le fichier (rotation sur place,
gestionnaires de secrets, multi-instance avec environnement partagé) :

| Variable           | Signification                                                                 |
| ------------------ | ----------------------------------------------------------------------------- |
| `VAPID_PUBLIC_KEY` | clé publique base64url (appariée à la clé privée)                             |
| `VAPID_PRIVATE_KEY`| clé privée base64url — **secrète** : ne la journalisez jamais, ne la commitez jamais |
| `VAPID_SUBJECT`    | contact optionnel `mailto:` envoyé avec chaque notification push ; par défaut `mailto:operator@<APP_URL host>` |

Quand la paire d’variables d’environnement est définie, `vapid-keys.json` est ignoré
(pas supprimé).

## Échec absent

Si ni l’environnement ni un fichier persistable ne sont disponibles (`DATA_DIR` en
lecture seule ou défaillant), le serveur démarre normalement et les notifications
push sont simplement **absentes** : le client reçoit un 404 de `/api/me/push-config`
et masque la surface de réglages Push. Pas d’échec de démarrage, pas de boucle
d’erreur.

![Paramètres › Notifications › Push, avec trois annotations numérotées](assets/deploy-vapid-push.png)

1. **Notifications push** — l’onglet Notifications sous lequel vit la surface.
   Il disparaît entièrement quand le push est absent.
2. **Push sur cet appareil** — l’interrupteur principal pour *ce* navigateur :
   il demande l’autorisation de notification et enregistre un abonnement
   contre la clé publique du serveur.
3. **Vos appareils** — une ligne par abonnement enregistré, avec un envoi de
   test et une suppression par ligne. C’est la paire de clés qui rend ces
   lignes joignables.

## Rotation

Rotation = basculer vers une nouvelle paire de clés (nouveau fichier ou nouvel
environnement). Tous les abonnements existants deviennent indélivrables ; les membres
se réabonnent depuis Paramètres › Notifications › Push. Le balayage 404/410 élimine
les lignes mortes au prochain passage d’envoi.

## Instance unique uniquement

La garde par fichier de clés suppose le déploiement mono-instance documenté : deux
instances de serveur démarrant simultanément sur un même `/data` pourraient se
concourir lors de la génération de clés initiale. Déployez exactement une instance par
volume `/data`, comme pour la base SQLite elle-même.
