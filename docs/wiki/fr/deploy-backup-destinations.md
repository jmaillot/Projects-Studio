---
title: Destinations de sauvegarde distantes (S3/FTP/FTPS/SMB)
section: developer-guide
order: 6
lang: fr
slug: deploy-backup-destinations
---

<!-- Dérivé de docs/DEPLOY.md §20–§22 (destinations S3, FTP/FTPS, SMB, durcissement FTPS) ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Destinations de sauvegarde distantes (S3/FTP/FTPS/SMB)

Les tâches de sauvegarde peuvent répliquer chaque archive vers une destination distante
après la publication locale réussie. Zéro configuration = copie distante désactivée ; le
comportement local-d’abord est inchangé pour les quatre destinations. Voir
[Sauvegardes et restauration](deploy-backups-restore.md) pour le moteur local, le
répertoire d’archives et le volume séparé.

## Destination S3

Les tâches de sauvegarde peuvent répliquer chaque archive vers un **stockage objet
compatible S3** (AWS S3, MinIO, Cloudflare R2, Wasabi, …) après la publication locale
réussie.

### Activer la destination

Trois variables d’environnement activent la surface (`S3_BUCKET`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_KEY`) ; l’opt-in par tâche vit ensuite dans l’interface de sauvegarde
(formulaire create/edit, « Envoyer les archives vers S3 ») :

![Le formulaire de tâche de sauvegarde avec la bascule S3, avec trois annotations numérotées](assets/deploy-backup-destinations.png)

1. **Nom de la tâche** — le libellé que la tâche porte dans la liste des
   sauvegardes.
2. **Conservation** — les quatre comptes GFS (daily, weekly, monthly, yearly) ;
   ils régissent la rotation locale seulement, jamais les copies hors site.
3. **Envoyer les archives vers S3** — l’opt-in par tâche. Il ne s’affiche que
   lorsque les trois variables ci-dessus sont posées.

| Variable | Meaning |
|----------|---------|
| `S3_ENDPOINT` | optional; full endpoint URL, e.g. `https://s3.eu-west-1.amazonaws.com` or `http://minio.internal:9000`. Leave it empty for AWS — the host is derived from `S3_REGION` (`https://s3.<region>.amazonaws.com`). **Plain `http://` triggers a probe warning** — payloads cross the network unencrypted; use TLS in production. |
| `S3_BUCKET` | existing bucket name. **The server never creates the bucket** — probing reports `s3NoBucket` (NoSuchBucket) until you create it. |
| `S3_ACCESS_KEY_ID` | access key id (secret-adjacent — it is logged nowhere) |
| `S3_SECRET_KEY` | secret key — **secret**: never log it, never commit it |
| `S3_REGION` | optional; defaults `us-east-1` (MinIO ignores it) |
| `S3_PATH_STYLE` | optional; `true` is the default (MinIO/R2/Wasabi need path-style; AWS accepts it too). `false` switches to virtual-host addressing — the bucket is prepended to the endpoint host (`<bucket>.s3.us-east-1.amazonaws.com`); an endpoint path prefix, if any, is preserved. |

Avec la paire non définie, `s3Enabled` est refusé à chaque écriture de tâche et la route de
sonde est un refus no-op — la fonctionnalité est totalement invisible pour les opérateurs.

### Préparation du bucket

1. Créez le bucket et les identifiants avec **s3:PutObject / s3:GetObject /
   s3:DeleteObject / s3:ListBucket / s3:AbortMultipartUpload** sur le bucket :
   - `s3:GetObject` — la relecture sert à la vérification d’intégrité
     post-téléversement et au chemin de restauration ;
   - `s3:DeleteObject` — la sonde écrit et supprime un objet marqueur sous
     `projects-studio-probe/*` (limitez la permission à ce préfixe si vous pouvez — sans
     lui chaque sonde finit en avertissement `deleteFailed`) ;
   - `s3:ListBucket` — la vérification `HeadBucket` de la sonde ;
   - `s3:AbortMultipartUpload` — abandon sur une transaction multipart échouée.
2. Exécutez la sonde depuis l’interface de sauvegarde avant d’activer une tâche (il n’y a
   **aucune sonde au boot** — le sondage passe par la route de sonde de l’interface et à
   l’enregistrement de la tâche quand S3 est activé) ; elle rapporte la classe d’échec
   exacte : `success`, `deleteFailed` (avertissement), `s3ClockSkew`, `s3NoBucket`,
   `badCreds`, `unreachable`.
3. **La dérive d’horloge compte** : la signature v4 rejette >15 min de dérive.
   Synchronisez l’hôte en NTP comme tout autre client S3.

### Disposition des clés et règles de cycle de vie (le travail de l’opérateur)

Les archives atterrissent sous deux préfixes :

```
backup-task-<taskId>/<original archive filename>.tar.gz (+ .sha256 sidecar)
backup-manual/<original archive filename>.tar.gz   (+ .sha256 sidecar)
```

**L’élagage est le vôtre, pas celui du serveur** — la rotation GFS locale ne supprime
jamais les objets distants. Attachez une règle de cycle de vie pour que les
téléversements ne s’accumulent pas indéfiniment :

| Local retention cadence | Recommended S3 lifecycle rule |
|--------------------------|-------------------------------|
| Daily GFS (7 daily / 4 weekly / 12 monthly) | expire `backup-task-*` after 90 days; keep it simple — the local GFS set already caps restore density |
| Weekly-ish cadence | expire after 180 days |
| Archival-only instances | expire after 365 days, or transition to a storage class (e.g. Glacier Instant) after 30 days |

Deux règles obligatoires quelle que soit la cadence :

- **AbortIncompleteMultipartUpload après 7 jours** sur tout le bucket (ou les deux
  préfixes). Un run planté peut laisser des téléversements partiels orphelins qui sinon
  se facturent pour toujours — le serveur abandonne en cas d’échec, mais un processus tué
  ne le peut pas.
- **Ne supprimez jamais `backup-manual/` automatiquement par âge** si vous traitez les
  archives Run-now comme curatées par l’opérateur — exemptez ce préfixe de toute règle
  (ou donnez-lui un horizon bien plus long).

### Ce que signifie un téléversement en échec

Le téléversement arrive APRÈS la publication locale + vérification du manifest. Si le
téléversement échoue (503, identifiants erronés, bucket disparu, dérive), le run atterrit
en **`upload_failed`** dans l’historique : l’archive locale est conservée, la ligne porte
le hachage de l’archive et une erreur tronquée à 300 caractères (jamais un secret), et
l’e-mail d’échec de sauvegarde habituel part (avec un e-mail de rétablissement quand un
run ultérieur téléverse proprement). L’historique de runs montre la progression des parts
multipart pendant qu’un téléversement est en vol.

## Destination FTP/FTPS

Les tâches de sauvegarde peuvent répliquer chaque archive vers un **serveur FTP/FTPS**
après la publication locale réussie. Zéro configuration = copie distante désactivée ; le
comportement local-d’abord est inchangé (posture identique à S3).

### Activer la destination

Deux variables d’environnement activent la surface (hôte + identifiants) ; l’opt-in par
tâche vit ensuite dans l’interface de sauvegarde (toggle FTP à côté du toggle S3 dans le
formulaire create/edit) :

| Variable | Meaning |
|----------|---------|
| `FTP_HOST` | FTP server hostname, e.g. `backup.internal`. |
| `FTP_PORT` | optional; defaults `21` (explicit TLS also starts on 21; implicit TLS would need port `990` — no env seam yet). |
| `FTP_USER` | FTP login user. |
| `FTP_PASSWORD` | secret — **never log it, never commit it**. |
| `FTP_SECURE` | `true` upgrades the control+data connections to explicit TLS (AUTH TLS). Default `false` = plain FTP — **every probe and save then carries a keyed insecure-transport warning** (same posture as the S3 plain-`http://` warning). |
| `FTP_PASV_HOST` | optional; the advertised passive-address host when the server’s NAT-advertised IP is wrong (e.g. the docker `PASV_ADDRESS`). |
| `FTP_INSECURE` | `true` accepts self-signed / untrusted-server certificates on FTPS. Default `false` = **system CA validation**; enabling it keeps the keyed warning on every probe. |

Avec `FTP_HOST` + `FTP_USER` + `FTP_PASSWORD` non définies, `ftpEnabled` est refusé à
chaque écriture de tâche et la route de sonde est un refus no-op — la fonctionnalité est
totalement invisible pour les opérateurs.

### Préparation du serveur (recette vsftpd)

La recette e2e (test/backup-ftp-e2e.test.mjs, conditionnée par `VSFTPD_TEST_URL`)
provisionne un serveur jetable avec :

```bash
docker run -d --name projects-studio-vsftpd-e2e \
  -p 2121:21 -p 21100-21110:21100-21110 \
  -e FTP_USER=projects-studiotest -e FTP_PASS=projects-studiotest-password \
  -e PASV_ADDRESS=127.0.0.1 -e PASV_MIN_PORT=21100 -e PASV_MAX_PORT=21110 \
  fauria/vsftpd
```

Mappez-le sur l’environnement projects-studio (les valeurs 127.0.0.1 sont la paire
jetable de la recette — utilisez de vrais identifiants en production) :

```bash
FTP_HOST=127.0.0.1 FTP_PORT=2121 \
FTP_USER=projects-studiotest FTP_PASSWORD=projects-studiotest-password \
PASV ports: open the passive range (21100-21110) on the firewall and set
FTP_PASV_HOST to the address clients should reach.
```

Exécutez la sonde depuis l’interface de sauvegarde avant d’activer une tâche (route de
sonde + refus dur à l’enregistrement quand le serveur est injoignable — parité « task was
not saved » avec S3) ; elle rapporte la classe d’échec exacte : `success`,
`deleteFailed` (avertissement), `badCreds`, `unreachable`, plus les classes TLS
(`ftpTlsFailed` en cas de problème de handshake).

### Disposition des clés et posture de vérification

Les archives atterrissent sous le préfixe de la tâche (les runs Run-now manuels restent
locaux uniquement) :

```
backup-task-<taskId>/<original archive filename>.tar.gz (+ .sha256 sidecar)
```

**Intégrité (écart documenté par rapport au stream-back de S3) :** le téléversement se
vérifie par **SIZE** contre le nombre d’octets publié, puis stocke un sidecar `.sha256`
portant le hachage de la ligne de run. Il n’y a AUCUNE relecture post-téléversement ;
**la restauration est la relecture** — le téléchargement single-shot `fetchToStaged` du
client sha256-vérifie chaque octet avant d’atteindre le répertoire de staging de
restauration. Une divergence de digest refuse la restauration — aucun octet non vérifié
n’est jamais importé.

**Refus dur de sonde :** un échec du marqueur `DELE` (`deleteFailed`) est un résultat de
sonde de classe refus, PAS un accepté-avec-avertissement : contrairement à la posture
d’avertissement de la sonde S3, un serveur FTP incapable de supprimer le marqueur de sonde
ne peut pas être jugé fiable pour le cycle de vie write+delete, si bien que la sonde
rapporte l’échec et la sauvegarde à l’enregistrement refuse l’enregistrement.

## Destination SMB

Les tâches de sauvegarde peuvent aussi répliquer chaque archive vers un **serveur
SMB/CIFS** après la publication locale réussie — même posture local-d’abord que FTP et
S3. Zéro configuration = copie distante désactivée ; la destination est totalement
invisible pour les opérateurs tant que les quatre variables requises ne sont pas définies.

| Variable | Meaning |
|----------|---------|
| `SMB_HOST` | SMB server hostname, e.g. `nas.internal`. |
| `SMB_PORT` | optional; defaults `445` (set it for a docker-published port or a non-default listener). |
| `SMB_SHARE` | the share name to write under (e.g. `backups`). |
| `SMB_USER` | SMB login user. |
| `SMB_PASSWORD` | secret — **never log it, never commit it**. |

**Accès invité :** un serveur SMB qui mappe des utilisateurs inconnus sur une session
invitée (samba `map to guest = Bad User`, fallback invité Windows) accepte la connexion
mais la signale comme session invitée dans la réponse SESSION_SETUP du protocole. La sonde
le présente comme un flag informationnel `guest` sur un résultat sinon réussi —
l’interface montre le flag et l’opérateur décide si un partage accessible en écriture aux
invités atteint son seuil de durabilité. Ce n’est jamais traité comme une erreur.

**Permissions de partage et ACL (le contrat d’élagage — à lire avant le premier
enregistrement) :**

- **L’élagage est un DELETE, pas un écrasement.** Quand la rotation sort une archive,
  projects-studio supprime aussi le miroir distant (le badge `pruned` de l’historique de
  runs). Le partage doit donc accorder la permission de **suppression**, pas seulement
  d’écriture. Un partage qui accepte les écritures mais refuse les suppressions ne passe
  le test de cycle de vie de la sonde que si la suppression du marqueur de sonde échoue
  aussi — c’est le cas : la sonde **refuse dur** (`deleteFailed`) et
  probe-at-save refuse l’enregistrement. Un partage qui laisse passer la sonde mais
  restreint les chemins plus profonds n’échoue qu’à la première rotation : le signal
  opérateur est la ligne d’audit `backup_prune_failed:smb`.
- **Réglages de propriété/masques.** Les partages de production ont typiquement besoin de
  `force user` (ou d’un héritage ACL équivalent) et de `create mask`/`directory mask`
  permissifs pour que l’utilisateur projects-studio puisse écraser et supprimer les
  fichiers des runs antérieurs sortis par rotation. Sur des hôtes Windows, la permission
  effective est **ACL NTFS ∩ permissions de partage** — un partage en lecture seule
  échoue à la sonde (écriture refusée) ; un partage avec suppression restreinte par ACL
  n’échoue qu’au premier élagage (`backup_prune_failed:smb` = le signal opérateur).
- **ACCESS_DENIED (0xc0000022).** Les partages restreints par ACL ou configurés avec
  `hide unreadable` font échouer le `rm` du marqueur de sonde avec ACCESS_DENIED ; le
  refus dur de la sonde l’attrape avant l’enregistrement — la tâche n’est jamais
  enregistrée contre un tel partage.
- **Disposition des clés :** reflète FTP exactement —
  `backup-task-<taskId>/<archive filename>.tar.gz` (+ sidecar `.sha256`). La restauration
  est la relecture : le `fetchSmbToStaged` du client télécharge toute l’archive et la
  sha256-vérifie **avant qu’aucun fichier de staging existe** ; une divergence refuse la
  restauration. **Garde-plancher d’élagage :** un run qui est la seule copie S3
  survivante n’est jamais élagué à distance — la garde est calculée par run dans la passe
  de rotation (audit `backup_prune_skipped:soleCopy`).

## Durcissement FTPS (plages passives + confiance de certificat)

La destination FTP a deux postures TLS ; toutes deux ont des conséquences côté opérateur
qui n’apparaissent qu’au moment où une sonde échoue ou qu’un pare-feu abat des connexions
de données.

### Ouvertures de pare-feu de la plage passive

Les connexions de données FTP utilisent la **plage passive** annoncée par le serveur — la
recette vsftpd ci-dessus ouvre `21100-21110`. Sur un pare-feu, cette plage exacte doit
être ouverte en entrée vers l’hôte FTP, et `FTP_PASV_HOST` doit être posé à une adresse
que le serveur projects-studio peut réellement joindre (l’IP annoncée par le NAT est
souvent fausse dans les déploiements docker). Symptômes d’une plage fermée/rétrécie : la
sonde ou le téléversement pend au premier transfert de données (list, STOR, download)
pendant que la connexion de contrôle fonctionne — vérifiez toujours la plage passive
avant de soupçonner les identifiants ou TLS.

### Sémantique de `FTP_INSECURE`

- Défaut `false` = **validation par les CA système**. Le certificat du serveur doit
  chaîner vers une CA que l’hôte projects-studio truste. Un certificat auto-signé ou d’une
  CA interne échoue au handshake avec un résultat de classe `ftpTlsFailed` à clé.
- `FTP_INSECURE=true` accepte les certificats auto-signés / non trustés — la connexion
  est chiffrée mais **non authentifiée** (visible d’un MITM). Chaque sonde et
  enregistrement porte alors l’avertissement de transport non sécurisé à clé, si bien que
  l’interface ne le traite jamais silencieusement comme trusté. Utilisez-le pour des
  serveurs de lab/jetables seulement ; en production, installez un certificat signé par
  une CA (p. ex. Let’s Encrypt) ou ajoutez la CA interne au magasin de confiance de
  l’hôte.

### TLS implicite contre explicite

- **TLS explicite (AUTH TLS)** — `FTP_SECURE=true`, la posture par défaut du port 21 : la
  connexion démarre en clair et bascule sur AUTH TLS. La plupart des serveurs FTPS
  (vsftpd inclus) l’utilisent. Le certificat est présenté au handshake ; la validation par
  les CA système s’applique comme ci-dessus.
- **TLS implicite** — TLS dès le premier octet, conventionnellement port 990. Il n’y a
  **pas encore de seam d’environnement pour le TLS implicite** : si votre serveur ne
  parle que le TLS implicite, activez son écoute explicite ou attendez une version
  ultérieure. Ne pointez pas `FTP_PORT` vers 990 avec `FTP_SECURE=true` — le client
  enverra un AUTH en clair sur un socket TLS uniquement et le handshake échouera.
