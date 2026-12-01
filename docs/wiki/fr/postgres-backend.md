---
title: Backend Postgres
section: developer-guide
order: 10
lang: fr
slug: postgres-backend
---

<!-- Dérivé de docs/DEPLOY.md §14 + docs/POSTGRES.md (page fusionnée unique — aucune page postgres dupliquée) ; les versions canoniques s’y trouvent, dérive vérifiée à la phase 137. -->

# Backend Postgres

Par défaut, l’application stocke tout dans SQLite sur le volume `/data`. Depuis la
phase 45, le serveur peut aussi tourner sur **Postgres** : quand la variable
d’environnement `DB_URL` contient une URL `postgres://`, le processus se connecte via
le pilote `pg` au démarrage ; quand `DB_URL` est absente ou vide, le comportement est
identique à l’octet près à l’avant — `node:sqlite` pur, zéro dépendance à l’exécution.
`docker-compose.yml` transmet déjà `DB_URL` depuis `.env`, donc basculer se réduit à
une édition de `.env` plus une recréation, rien d’autre.

Choisissez Postgres quand une instance managée, une base que vous pouvez photographier
indépendamment du conteneur, ou une meilleure concurrence valent une dépendance npm
(`pg`, chargée seulement quand `DB_URL` est définie). Restez sur SQLite sinon — il
reste le défaut et le chemin sans dépendance.

## Démarrage en échec fermé

Le démarrage est **fail-closed** : si `DB_URL` est définie mais que Postgres est
injoignable (identifiants erronés, hôte hors service), le serveur refuse de démarrer
avec une erreur claire. Il ne retombe jamais silencieusement sur SQLite, et n’affiche
jamais la chaîne de connexion dans la sortie d’erreur.

## Initialisation du schéma et migrations automatiques

Aucune étape de schéma manuelle n’existe. À chaque démarrage, le serveur :

1. **crée le schéma complet sur une base vide** — chaque `create table if not exists`
   s’exécute sur les deux backends (l’adaptateur réécrit le dialecte SQLite pour
   Postgres : collations `nocase` retirées, colonnes en millisecondes d’époque élargies
   à `bigint`) ;
2. **applique les migrations additives** — les nouvelles colonnes sont ajoutées quand
   elles manquent (`ensureColumn`, sondé via `information_schema` sur Postgres),
   idempotemment, à chaque démarrage.

Donc « définir `DB_URL`, démarrer, c’est fini » : pointer l’application vers une base
Postgres **neuve et vide** l’initialise au premier démarrage. Il n’y a aucun moteur de
migrations versionnées à surveiller — les changements de schéma arrivent sous forme
d’appels additifs `ensureColumn` plus la définition de schéma partagée.

Pour initialiser ou migrer **sans démarrer le serveur** (vérification CI, sonde de
premier déploiement, ou pour échouer vite sur une mauvaise `DB_URL` avant de basculer
le trafic), exécutez le même chemin openDb() que le démarrage :

```sh
npm run db:init                                          # from a checkout
docker compose exec projects node server.js --db-init    # inside the container
```

Il se connecte, crée le schéma si la base est vide, applique les migrations additives,
et sort avec une confirmation d’une ligne (`schema ready: Postgres initialized`). Même
comportement fail-closed : une mauvaise `DB_URL` sort avec un code non nul et le code
d’erreur.

## Démarrage rapide avec Docker

Le `docker-compose.yml` fourni embarque un conteneur Postgres optionnel pour la
configuration la plus simple — activez le profil, définissez les deux variables dans
`.env`, et démarrez :

```sh
# .env
POSTGRES_PASSWORD=<long unique password>
DB_URL=postgres://projects:<same password>@db:5432/projects?sslmode=disable

docker compose --profile postgres up -d
```

Le conteneur stocke ses données sur le volume `projects-studio-pg` ; l’application le
rejoint comme hôte `db` sur le réseau Docker partagé (pas de TLS nécessaire — le trafic
ne quitte jamais l’hôte Docker). `docker compose up -d` sans le profil garde le défaut
SQLite et ne démarre jamais le conteneur de base. Pour un Postgres hors Docker,
ignorez le profil et utilisez l’une des configurations `sslmode` ci-dessous.

## La chaîne de connexion est un secret

`DB_URL` embarque le mot de passe de la base. Traitez-la comme `MASTER_KEY` :

- gardez-la uniquement dans `/opt/projects/.env` (mode `600`, jamais committé) ;
- ne la mettez jamais sur une ligne de commande (les arguments sont visibles via `ps`)
  et ne l’affichez jamais ;
- le serveur et le script de copie ne la journalisent jamais — si vous voyez un jour
  un DSN dans une sortie, c’est un bug à signaler.

## Quel TLS pour Postgres ?

| Où tourne Postgres                                               | `sslmode` dans `DB_URL`         | Pourquoi                                                                 |
| ---------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| Même réseau privé / réseau Docker / VPC                          | `disable`                       | Le trafic ne quitte jamais le réseau de confiance ; TLS n’apporte rien   |
| Hôte distant avec TLS auto-signé ou du fournisseur               | `require`                       | Chiffre le lien ; le certificat du serveur est accepté sans vérification |
| Point de terminaison managé par Internet public (RDS, Neon, Supabase…) | `verify-full` (+ `sslrootcert`) | Chiffre **et** authentifie le serveur — bloque l’homme du milieu         |

`sslmode` est un paramètre de `DB_URL` elle-même
(`postgres://user:pass@host:5432/db?sslmode=require`) — c’est de la configuration
d’environnement, jamais un changement de code.

**Postgres dans Docker — mode par mode :**

```sh
# Mode 1 — private network, no TLS (sslmode=disable)
#   Postgres listens without TLS; both containers share a Docker network.
docker network create projects-net
docker run -d --name projects-pg --network projects-net \
  -e POSTGRES_PASSWORD=secret \
  -e POSTGRES_DB=projects \
  -v projects-pgdata:/var/lib/postgresql/data \
  postgres:17-alpine
#   App side: DB_URL=postgres://postgres:secret@projects-pg:5432/projects?sslmode=disable

# Mode 2 — TLS enabled, certificate not verified (sslmode=require)
#   Generate a self-signed cert and start Postgres with TLS on:
openssl req -new -x509 -days 365 -nodes -subj "/CN=projects-pg" \
  -keyout server.key -out server.crt
chmod 600 server.key && chown 999:999 server.key server.crt
docker run -d --name projects-pg \
  -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=projects \
  -v projects-pgdata:/var/lib/postgresql/data \
  -v "$PWD/server.crt:/var/lib/postgresql/server.crt:ro" \
  -v "$PWD/server.key:/var/lib/postgresql/server.key:ro" \
  postgres:17-alpine \
  -c ssl=on
#   App side: DB_URL=postgres://postgres:secret@projects-pg:5432/projects?sslmode=require

# Mode 3 — public internet / managed endpoint (sslmode=verify-full)
#   Download the provider CA certificate and mount it into the APP container:
DB_URL='postgres://user:pass@db.example.com:5432/projects?sslmode=verify-full&sslrootcert=/certs/ca.crt'
docker run -d --name projects-app \
  -v /path/to/ca.crt:/certs/ca.crt:ro \
  --env-file /opt/projects/.env \
  -p 8080:8080 projects-studio
```

N’affaiblissez jamais la vérification TLS dans le code ; l’adaptateur ne fournit aucun
défaut non sécurisé.

Avec docker-compose, seul `.env` change : ajoutez `DB_URL=...` à
`/opt/projects/.env` (déjà transmis par `docker-compose.yml`) et `docker compose up -d`.
Pour revenir à SQLite, retirez `DB_URL` et recréez — l’ancien fichier `projects.db`
n’est jamais touché par le mode pg.

## Migrer une installation existante vers Postgres

La bascule est une **copie en une fois**, jamais une migration automatique. Le script
de copie transfère chaque table, vérifie les comptages de lignes par table avant de
commiter, et refuse une cible qui n’est pas vide. Le fichier SQLite n’est jamais qu’au
fil de lecture — il reste sur le disque comme votre sauvegarde de retour arrière.

Manuel :

1. **Arrêtez le serveur.** Le WAL SQLite doit être checkpointé avant la copie :

   ```sh
   docker compose stop projects
   ```

2. **Créez la base cible** (vide — le script crée le schéma lui-même) et lancez la
   copie depuis un checkout sur une machine joignant à la fois le fichier SQLite et
   Postgres :

   ```sh
   export DB_URL='postgres://user:pass@db-host:5432/projects?sslmode=require'
   node scripts/copy-sqlite-to-pg.mjs /path/to/projects.db
   ```

   Le script imprime une ligne par table avec le nombre de lignes transférées. Il sort
   avec un code non nul sans rien écrire si la cible contient déjà des lignes, et
   annule tout si un comptage par table ne correspond pas après le transfert.

3. **Démarrez sur Postgres.** Ajoutez `DB_URL` à `/opt/projects/.env` et recréez :

   ```sh
   docker compose up -d
   docker compose logs --tail=20 projects
   ```

   Connectez-vous une fois et vérifiez vos données avant d’aller plus loin.

4. **Conservez le fichier SQLite.** `projects.db` reste sur l’ancien volume intact —
   c’est l’artefact de retour arrière. Pour revenir en arrière : retirez `DB_URL` de
   `.env`, gardez `DB_PATH`/`DATA_DIR` pointés vers l’ancien volume, et
   `docker compose up -d`. Le serveur redémarre sur SQLite depuis exactement le fichier
   depuis lequel vous avez copié. Le mode pg ne touche jamais ce fichier et ne retombe
   jamais dessus lors d’une panne pg (démarrage fail-closed).

## Sauvegardes sous Postgres

La commande `server.js --backup` (SQLite `vacuum into`) et les sauvegardes
pré-migration automatiques sont **réservées à SQLite** — elles ne s’exécutent pas sous
Postgres. Les sauvegardes deviennent une tâche d’opérateur côté base de données :

```sh
pg_dump --format=custom --file=/var/backups/projects/pg-$(date +%F-%H%M).dump "$DB_URL"
```

Programmez `pg_dump` comme le [moteur de sauvegarde](deploy-backups-restore.md)
programme `--backup` (les mêmes conseils de rétention et de copie hors serveur
s’appliquent ; le dump contient des hachés de mots de passe et des tokens de session —
chiffrez ou restreignez l’accès). Les restaurations utilisent `pg_restore` vers une
cible vide. Les fichiers téléversés restent sous `DATA_DIR/files/` quel que soit le
backend — continuez de sauvegarder ce répertoire.
