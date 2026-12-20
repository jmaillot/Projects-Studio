---
title: Diagnostic et limites opérationnelles
section: developer-guide
order: 8
lang: fr
slug: deploy-troubleshooting-limits
---

<!-- Dérivé de docs/DEPLOY.md §11–§12 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Diagnostic et limites opérationnelles

## Tableau des symptômes

| Symptôme                                  | Vérification                                                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `set ADMIN_EMAIL in .env` au `compose up` | Vous n’êtes pas dans `/opt/projects`, ou `.env` est absent.                                                                             |
| Traefik renvoie 404                       | Le conteneur n’est pas sur le réseau `traefik`, ou le label `Host(...)` ne correspond pas au DNS. Essayez `docker network inspect traefik`. |
| 502 Bad Gateway                           | Le conteneur est arrêté ou défaillant : `docker compose ps`, `docker compose logs projects`.                                            |
| Pas de certificat                         | DNS non propagé, ports 80/443 bloqués, ou le résolveur ne s’appelle pas `letsencrypt`. Consultez les journaux Traefik.                   |
| Le retour au login renvoie au formulaire  | Le cookie a été rejeté. Vérifiez HTTPS, que Traefik transmet `X-Forwarded-Proto`, et essayez `SECURE_COOKIE=true`.                       |
| « Impossible de joindre le serveur » dans l’interface | `/api` n’est pas routé. Testez `https://host/api/health`.                                                                    |
| Mot de passe admin oublié                 | `docker compose exec -e USER_PASSWORD='...' projects node server.js --set-password you@example.com`                                     |
| Quels comptes existent ?                  | Voir la commande ci-dessous.                                                                                                            |
| Les données ont disparu                   | Quelqu’un a lancé `docker compose down -v`, ce qui supprime le volume. Restaurez depuis une sauvegarde.                                  |
| `unable to open database file` au démarrage | `/data` n’est pas inscriptible par le `PUID` configuré (1000 par défaut). Généralement une ancienne image, ou un `user:` manuel. Voir le correctif ci-dessous. |
| Échec du montage lié `./data:/data`       | L’entrypoint devrait faire le chown au démarrage. Reconstruisez ; si vous redéfinissez `user:`, faites le chown vous-même.               |

Les symptômes liés à la restauration (archives manquantes, dispositions de volumes)
accompagnent le moteur de sauvegarde : voir
[Sauvegardes et restauration](deploy-backups-restore.md) — y compris l’emplacement des
archives et la configuration à volume séparé (DEPLOY §19).

## Corriger `unable to open database file`

C’est une erreur de permissions, pas un chemin manquant : `/data`, `projects.db` ou un
fichier WAL n’est pas inscriptible par l’utilisateur sous lequel tourne le serveur
(`PUID`, 1000 par défaut).

Commencez par vérifier que l’image actuelle tourne — l’entrypoint fait le chown de
`/data` à chaque démarrage :

```sh
cd /opt/projects
docker compose up -d --build
docker compose logs --tail=30 projects
```

Si l’échec persiste, inspectez le montage :

```sh
docker inspect projects-studio --format '{{json .Mounts}}'
```

S’il s’agit d’un **montage lié** (un chemin de l’hôte apparaît comme `Source`), et que
vous redéfinissez vous-même l’utilisateur du conteneur, donnez-lui la propriété.
Remplacez `1026:1026` par votre `PUID:PGID` :

```sh
docker compose down
sudo chown -R 1026:1026 /path/to/data
docker compose up -d
```

S’il s’agit d’un **volume nommé** :

```sh
VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker compose down
docker run --rm --user root -v "$VOL":/data alpine:3.21 \
  sh -c 'chown -R 1026:1026 /data && ls -ldn /data'
docker compose up -d
```

Ne corrigez pas cela en lançant l’application en root, et ne stockez pas la base de
données dans le dépôt : le volume nommé est l’emplacement prévu.

Lister les comptes :

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(db.prepare('select email, name from users').all())"
```

## Limites opérationnelles

- **Un document JSON par espace de travail.** Les enregistrements portent un entier
  `revision` ; une écriture périmée reçoit `409` au lieu d’écraser le travail d’autrui,
  et le client vous demande de recharger. Ce n’est pas de la collaboration temps réel —
  les modifications apparaissent après un enregistrement ou un rechargement.
- **Un seul processus Node, SQLite en WAL.** Suffisant pour une petite équipe. Les
  écritures concurrentes se sérialisent ; si vous dépassez ce stade, la couche de
  stockage est isolée dans `server.js` et peut passer à Postgres
  (voir [Backend Postgres](postgres-backend.md)).
- **Les sessions** sont des tokens aléatoires opaques stockés hachés, envoyés dans un
  cookie httpOnly `SameSite=Lax`. Les mots de passe sont hachés avec scrypt.
- **L’entrypoint** démarre en root uniquement le temps de rendre `/data` inscriptible,
  puis descend vers `PUID:PGID` avec `su-exec`. Comme l’image n’a pas de `USER` par
  défaut, `docker compose exec` tourne en root ; utilisez-le pour les commandes CLI
  documentées, rien d’autre.
- **`TRUST_PROXY`** vaut `false` par défaut dans le code et doit être activé
  explicitement — le fichier compose fourni l’active aussi à `false` par défaut, si bien
  que `TRUST_PROXY=true` est un opt-in explicite dans `.env` derrière Traefik : `true`
  fait confiance aux en-têtes `X-Forwarded-*` à l’application. Gardez le conteneur
  derrière Traefik avec `TRUST_PROXY=true` ; une exposition directe permettrait aux
  clients d’usurper leur IP pour le throttling — avec la valeur par défaut désactivée,
  la rotation des en-têtes ne le peut pas. `TRUST_PROXY_HOPS` (défaut `1`) doit
  correspondre au nombre de proxies qui ajoutent `X-Forwarded-For` devant le
  conteneur ; l’application résout l’adresse du client depuis la droite de cette
  chaîne et replie sur le pair de la socket quand la chaîne est courte ou invalide.
  `TRUST_PROXY_IPS` (IP/CIDR séparés par des virgules, vide = boucle locale
  uniquement) filtre en plus les pairs de socket autorisés à fournir les en-têtes
  transférés.
- **La limitation de débit** est en mémoire et réinitialisée au redémarrage du
  conteneur.
- **Les téléversements de fichiers sont réels.** Les binaires téléversés sont stockés
  sur le disque sous `DATA_DIR/files/`, plafonnés par `MAX_UPLOAD_MB` ; supprimer une
  fiche de fichier retire le binaire dans la même mutation. Ce sont des fichiers
  ordinaires sur le disque, pas des lignes du document d’espace de travail — incluez
  `DATA_DIR/files/` dans votre stratégie de sauvegarde à côté de la base SQLite.
- **L’e-mail est optionnel.** Sans `SMTP_HOST`, le serveur crée quand même des liens
  d’invitation à copier ; il n’y a ni réinitialisation de mot de passe en
  libre-service ni vérification d’e-mail dans tous les cas.
- **Pas de récupération de compte en libre-service.** Les admins réinitialisent les
  mots de passe avec la CLI.
- **La CSP autorise Google Fonts.** Pour un déploiement hermétique, hébergez les
  polices vous-même et resserrez `Content-Security-Policy` dans `server.js`.
