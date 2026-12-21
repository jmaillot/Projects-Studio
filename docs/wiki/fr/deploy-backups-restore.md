---
title: Sauvegardes et restauration
section: developer-guide
order: 5
lang: fr
slug: deploy-backups-restore
---

<!-- Dérivé de docs/DEPLOY.md §9 et §19 (sauvegardes, restauration, emplacement/volume des archives) ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Sauvegardes et restauration

## Sauvegardes

![La console Sauvegarde, avec trois annotations numérotées](assets/deploy-backups-restore.png)

1. **Portée** — instance, espace de travail ou projet.
2. **Lancer la sauvegarde** — démarre immédiatement une sauvegarde de cette portée.
3. **Historique** — les exécutions passées avec leur statut, qui les a lancées et quand.

Un volume Docker n’**est pas** une sauvegarde. `docker compose down -v`, une panne de
disque ou une mauvaise version l’emportent avec lui.

La commande `--backup` ne couvre que la **base SQLite**. Les binaires des fichiers
téléversés vivent sous `DATA_DIR/files/` — incluez ce répertoire dans votre ensemble de
sauvegarde lui aussi (il est dans le même volume `/data`, donc une copie complète du
volume couvre les deux ; le script à base de `docker cp` ci-dessous **ne** le couvre
**pas**).

Créez `/opt/projects/backup.sh` :

```sh
#!/usr/bin/env bash
set -euo pipefail
cd /opt/projects

STAMP=$(date +%F-%H%M)
NAME="backup-$STAMP.db"

docker compose exec -T projects node server.js --backup "/data/$NAME"
install -d -m 700 /var/backups/projects
docker cp "projects-studio:/data/$NAME" "/var/backups/projects/$NAME"
docker compose exec -T projects rm -f "/data/$NAME"

# keep 14 days locally
find /var/backups/projects -name 'backup-*.db' -mtime +14 -delete
```

```sh
chmod +x /opt/projects/backup.sh
/opt/projects/backup.sh
ls -lh /var/backups/projects
```

Programmez-le :

```sh
crontab -e
```

```cron
15 3 * * * /opt/projects/backup.sh >> /var/log/projects-backup.log 2>&1
```

Copiez les instantanés **hors du serveur** (autre hôte, stockage objet, restic/rclone) :

```sh
rsync -a /var/backups/projects/ backup@other-host:/srv/backups/projects/
```

La base contient des hachages de mots de passe et des tokens de session : chiffrez les
sauvegardes ou restreignez leur accès. Testez au moins une fois une restauration sur une
copie de staging.

### Restauration

```sh
cd /opt/projects
docker compose stop projects
docker cp /var/backups/projects/backup-2026-10-21-0315.db projects-studio:/data/projects.db

VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm --user root --entrypoint sh -v "$VOL":/data projects-studio:1.1.1 \
  -c 'rm -f /data/projects.db-wal /data/projects.db-shm'

docker compose start projects
docker compose logs --tail=20 projects
```

`docker cp` préserve le propriétaire de l’instantané. L’entrypoint exécute `chown` sur
`/data` avant de descendre vers `PUID:PGID`, si bien qu’une sauvegarde écrite par root est
utilisable sans étapes supplémentaires.

### Les deux moteurs de sauvegarde : projects-studio backup v1 (dans l’application) contre le CLI historique `--backup`

Deux moteurs sont livrés avec l’application. Le parcours `--backup` ci-dessus est le
**historique**.

**projects-studio backup v1 (dans l’application — le moteur principal)** construit des
archives `tar.gz` qui portent le dump de base **et** les fichiers/logos téléversés, pas
seulement la base. Chaque archive porte un `manifest.json`, et l’intégrité est vérifiée
par sha256 à trois niveaux — chaque entrée sur le tuyau, le manifest, et l’archive entière
(enregistré sur la ligne de run et dans un sidecar `.sha256` à côté de l’archive). Les
tâches sont configurées dans l’application par un admin d’instance : un cron à 5 champs
plus un fuseau IANA par tâche, une rétention GFS par tâche (daily/weekly/monthly/yearly), une
destination S3 distante optionnelle (chaque téléversement est vérifié en relisant l’objet
et en comparant les digests avant d’être jugé fiable), un historique de runs avec
taille/checksum/emplacement par run, des e-mails de notification aux opérateurs de
sauvegarde quand un run échoue, et une restauration disaster-recovery qui remplace les
tables de données de l’instance depuis une archive choisie après un instantané
pré-restauration — cette restauration révoque toutes les sessions, si bien que tous les
utilisateurs (l’opérateur déclencheur inclus) se reconnectent. Le moteur interne est le
**seul** qui prend en charge le backend Postgres. Voir
[Destinations de sauvegarde distantes](deploy-backup-destinations.md) pour l’emplacement
des archives, un volume séparé et les destinations S3/FTP/FTPS/SMB.

Les archives de portée instance portent la base sous forme d’un `snapshot.db` cohérent plus
des dumps NDJSON des tables, et n’incluent jamais les fichiers moteur SQLite vivants
(`projects.db` et ses sidecars `-wal`/`-shm`/`-journal`) : copier des fichiers moteur
vivants depuis le processus serveur libérerait ses verrous de fichiers POSIX, permettant à
un autre processus de tronquer l’index en mémoire partagée ou de supprimer le WAL sous le
serveur en cours d’exécution. Les archives plus anciennes qui contiennent encore ces
entrées se restaurent inchangées — la porte de restauration les ignore.

Au-delà du chemin DR d’instance, le tiroir de restauration de l’interface accepte aussi
les archives de périmètre workspace et projet en **import-as-new**, et — depuis v3.4 — en
**écrasement d’un projet existant** dans tout espace de travail que l’opérateur cible. Les
permissions sont celles d’import-as-new (adhésion Restore Operator dans l’espace de
travail cible, bypass Super Admin). Un écrasement est un remplacement total du projet
cible : ses tâches, commentaires, fichiers, ordonnancement, et toute activité/notification
les référençant sont retirés et remplacés par le contenu propre de l’archive en **une
transaction** (recherche plein-texte réindexée dedans), les ids préservés à l’identique.
Un instantané pré-restauration est pris d’abord, exactement comme le chemin DR. La phrase
de confirmation doit correspondre au nom **actuel** du projet cible ; écraser avec le même
nom réussit (le scan de collision exclut la cible armée), tandis qu’un nom entrant en
collision avec un projet *différent* de l’espace de travail cible est un refus typé
(`restoreNameCollision`, les cinq langues) — jamais un suffixe automatique. Comme pour
tout déclencheur de restauration, le verrou global de restauration s’applique : une
restauration à la fois, tous déclencheurs confondus.

Les archives sont hiérarchisées par périmètre : une archive de périmètre espace de travail ou
projet ne transporte que les quatre tables classées données (`workspaces`, `memberships`,
`team_members` et `invites`) — **déchargées en entier** : les lignes de ces quatre tables de
TOUT espace de travail montent dans une archive de périmètre (y compris les autres espaces) ;
c’est la restauration qui ne recolle que le fragment du périmètre archivé dans la cible. La
famille opérationnelle et sensible (`users` avec ses hachages
de mots de passe, `totp_factors`, `recovery_codes`, `login_challenges`, `api_keys`,
`webhook_hooks` avec leurs secrets en clair, `sessions`, `instance_roles` et les autres tables
opérationnelles) n'est déchargée que dans les archives de périmètre instance, dont le
téléchargement est réservé au Super Admin — c'est pourquoi une archive de périmètre produite
par la version actuelle ne transporte aucune **table** d'identifiants ni de session (ses
tables de données restent déchargées à l'échelle de l'instance — voir ci-dessus) et que sa
restauration importe ou écrase uniquement du contenu de données. À savoir : les archives de
périmètre publiées **avant** ce changement contiennent encore ces tables. Elles sont immuables par conception — leur sha256
est enregistré sur la ligne du run et dans le fichier annexe `.sha256` — traitez donc TOUTE
archive de périmètre d’une version antérieure comme **porteuse d’identifiants** — l’historique
des runs ne distingue pas les périmètres — et traitez le partage ou la réplication de l’une
d’elles comme une décision de divulgation à prendre sciemment. La forme des identifiants de blobs n'est
validée que lorsque l'écrasement **consomme** l'archive, jamais au déchargement : une archive
dont le manifeste porte un id ou un chemin de blob qui n'est pas une entrée plate
`files/<uid>` / `logos/<uid>` se décharge et se prévisualise normalement, et son écrasement
d'espace de travail ou de projet est ensuite refusé par un échec à clé — `restoreBlobEntryRejected`
ou `restoreBlobFlagMismatch` — avant toute copie de fichier ; les archives de reprise après
sinistre d'instance sont exemptées par conception, puisque leurs manifestes portent
légitimement des ids et chemins relatifs à `DATA_DIR`.

**Le CLI historique `node server.js --backup`** — le script ci-dessus — est un dump
one-shot de base SQLite-**uniquement** (`VACUUM INTO` vers le chemin donné). Pas de
planification, pas de fichiers, pas de S3, pas d’historique. Gardez-le comme échappatoire
sur les installations SQLite historiques et pour scripter un dump rapide ; sur un
déploiement Postgres, utilisez le moteur interne.

### Posture horaire et fuseau (NTP)

Le planificateur déclenche à l’heure murale. Chaque tâche de sauvegarde stocke un cron à
5 champs plus un fuseau IANA ; le runner persiste le `next_run_at` calculé et déclenche
quand l’horloge le dépasse. Les résumés quotidiens partent à 08:00 local de l’espace de
travail — et depuis v3.4 ils sont **agrégés par utilisateur** : un utilisateur inscrit
dans N espaces de travail reçoit exactement UN e-mail de résumé par jour local, avec une
section par espace de travail dedans (les sections vides ne se rendent jamais) et tout
l’e-mail rendu dans la langue de l’*utilisateur*, pas celle de l’espace de travail. La
ligne d’outbox par utilisateur (`digest:user:<userId>:<localDate>`) est réclamée dans la
même transaction, si bien qu’un redémarrage en cours de tick ou un MAILER désactivé
recollisionne sur la clé et ne peut jamais doubler l’envoi. Le registre
`reminders_sent` par espace de travail garde ses clés de réclamation existantes, si bien
que l’historique de digest par espace de travail est inchangé. La rotation GFS range
chaque archive dans son bucket daily/weekly/monthly/yearly selon l’horodatage du run.

Tout cela exige une horloge synchronisée. Lancez un client NTP — chrony est le choix
habituel — **sur l’hôte** : les conteneurs partagent l’horloge noyau de l’hôte, donc
synchroniser l’hôte synchronise la pile.

```sh
apt install chrony
chronyc tracking    # expect: Leap status Normal, stratum 4 or lower
timedatectl         # alternative: NTP service: active, synchronized: yes
```

Quelques secondes de dérive suffisent à désordonner les choses : une horloge lente retarde
chaque déclenchement planifié, une horloge rapide déclenche une tâche avant l’heure murale
prévue et range l’archive dans le mauvais bucket de rotation GFS. Gardez la dérive sous la
seconde et enquêtez sur tout dépassement avant d’accuser le planificateur. L’affichage du
fuseau s’ajuste avec `TZ`, mais la planification elle-même suit le fuseau IANA par tâche —
l’évaluateur cron gère explicitement l’heure d’été : une tâche quotidienne à 02:30 ne se
déclenche pas les jours de passage à l’heure d’été (l’heure murale inexistante est sautée
— le déclenchement suivant est le lendemain 02:30, jamais 03:30), et aux jours de retour
à l’heure normale elle se déclenche à la première des deux occurrences.
`test/dst-cron-boundaries.test.mjs` épingle ce contrat pour les zones EU et US.

## Archives des tâches de sauvegarde : emplacement et volume séparé

Les archives des tâches de sauvegarde planifiées (et les Run-now manuels) atterrissent
dans le **répertoire d’archives de sauvegarde**. Le défaut est `DATA_DIR/backups` — zéro
configuration pour les déploiements existants.

### Volume séparé (recommandé)

Gardez les archives HORS du volume de données : un volume de données en échec ou recréé
ne doit jamais emporter les sauvegardes avec lui. Dans `docker-compose.yml` :

```yaml
    environment:
      BACKUPS_DIR: /backups
    volumes:
      - projects-studio-data:/data
      - /volume1/docker/projectsstudio/backups:/backups
```

Les deux variables doivent concorder : **le staging vit SUR le système de fichiers des
sauvegardes** (`<BACKUPS_DIR>/.backup-staging/`) car l’étape de publication est un
`fs.rename` atomique du staging vers le répertoire d’archives — à travers deux systèmes de
fichiers, chaque run échouerait avec `EXDEV`. Le fichier compose livre ce couplage en
commentaire ; le défaut de bind-mount (`./data-backups:/backups`) exige
`BACKUPS_DIR=/backups` dans `.env` pour prendre effet.

| Variable | Meaning |
|----------|---------|
| `BACKUPS_DIR` | absolute path of the archive directory; default `DATA_DIR/backups` |

### Nommage des archives (v3.4) et disposition sur disque

Depuis v3.4, les noms de fichiers d’archives **et** les libellés d’historique de runs
partagent un schéma : `<instance>-<scope>-<name-slug>-<gfs>-<YYYY-MM-DD>.tar.gz`. Le
segment instance vient de `PROJECTS_STUDIO_INSTANCE_NAME` (hostname de la machine en
recours), le token de périmètre est `instance`, `ws` ou `project`, et le nom de
l’espace de travail/projet est résolu côté serveur au moment du run (date UTC). Seuls les
runs planifiés portent le marqueur GFS (`daily`/`weekly`/`monthly`/`yearly`) ; les runs
Run-now manuels omettent entièrement ce segment. Les noms sont fixés à la création et ne
sont jamais renommés ensuite — une collision de nom reçoit un suffixe `-2`, `-3` …, et le
sidecar `.sha256` est écrit depuis le nom **final** (unifié).

```
$BACKUPS_DIR/
  <instance>-instance-<YYYY-MM-DD>.tar.gz                    # instance-scope archives
  <instance>-ws-<workspace>-<gfs>-<YYYY-MM-DD>.tar.gz        # scheduled workspace archives (GFS-pruned)
  <instance>-project-<project>-<gfs>-<YYYY-MM-DD>.tar.gz     # scheduled project archives (GFS-pruned)
  <instance>-ws-<workspace>-<YYYY-MM-DD>.tar.gz              # manual Run-now archives (no GFS marker, never rotated)
  *.tar.gz.sha256                                            # sidecar per archive, deleted BEFORE the archive
  .backup-staging/                                           # crash-swept at boot (boot sweep D-13)
```

Le balayage de boot collecte aussi encore les débris historiques `DATA_DIR/tmp/backup-*`
des runs d’avant amendement, si bien que les mises à niveau s’auto-nettoient.
