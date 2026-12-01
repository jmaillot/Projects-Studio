---
title: Garde des clés et rotation TOTP
section: developer-guide
order: 9
lang: fr
slug: deploy-key-custody-totp
---

<!-- Dérivé de docs/DEPLOY.md §13 (copie du manuel au octet près) ; la version canonique s’y trouve, dérive vérifiée à la phase 137. -->

# Garde des clés et rotation TOTP

Les secrets de double authentification sont chiffrés au repos avec une clé que vous
seul détenez : `MASTER_KEY` (définie dans `/opt/projects/.env`). Il n’y a pas de porte
dérrière — perdre la clé fait perdre chaque secret 2FA, et chaque utilisateur doit se
réinscrire. Cette section couvre tout le cycle de vie des clés : génération, injection,
rotation, vérification et retrait.

![La section Connexion en deux étapes des paramètres, avec deux annotations numérotées](assets/deploy-key-custody-totp.png)

1. **Connexion en deux étapes** — sous **Sécurité** dans les paramètres.
2. **Ajouter une deuxième étape** — l’enrôlement qu’un membre refait après une rotation de clé.

## Génération et injection de clé

Générez une clé de 256 bits :

```sh
openssl rand -hex 32
```

Les clés vivent dans `/opt/projects/.env` (mode `600`, jamais committé, jamais journalisé).
Pour une installation neuve, ajoutez `MASTER_KEY` avant le premier démarrage ; la clé est
injectée uniquement via l’environnement — jamais comme argument de commande (les
arguments sont visibles par chaque utilisateur local via `ps`), et jamais affichée dans
le terminal :

```dotenv
MASTER_KEY=<64 hex chars>
```

Si `MASTER_KEY` n’est pas définie et que des utilisateurs ont déjà des secrets 2FA, le
serveur journalise une ligne d’ajournement au démarrage et laisse les lignes en clair
intactes ; configurez la clé et redémarrez — la migration réessaie d’elle-même.

## Désinscription en un clic (RFC 8058)

`MASTER_KEY` a une deuxième fonction : quand elle est définie **et** que `APP_URL` est
en `https`, les e-mails de résumé portent les en-têtes `List-Unsubscribe` et
`List-Unsubscribe-Post: List-Unsubscribe=One-Click` construits sur un token HMAC
dérivé de la clé. Si l’une des conditions manque, les deux en-têtes sont totalement
omis et les e-mails retombent sur le simple lien de réglages en pied de page — qui
apparaît dans chaque résumé quel que soient les gardes. Il n’y a pas de réglage pour
forcer les en-têtes : ils apparaissent exactement quand les deux conditions ci-dessus
sont réunies, jamais autrement.

**Réserve DKIM (RFC 8058 §4).** Les clients de messagerie destinataires n’honorent
l’en-tête en un clic que sur du courrier authentifié DKIM, et la signature DKIM
n’intervient pas dans cette application — elle reste au relais SMTP de votre instance.
Vérifiez que votre relais signe le courrier sortant (et que la signature couvre les
en-têtes `List-Unsubscribe`) ; sinon, les clients de messagerie peuvent ignorer
silencieusement l’en-tête en un clic et n’afficher que le simple lien de pied de page.
C’est une expérience de délivrabilité dégradée, pas un échec de sécurité — ne déployez
qu’après avoir confirmé que votre relais signe.

**La rotation invalide les liens envoyés par e-mail.** Tourner `MASTER_KEY` (selon
_Exécuter une rotation_) invalide chaque token de désinscription déjà envoyé par
e-mail : les anciens liens en un clic cessent d’être vérifiés et le lien de pied de
page de l’e-mail devient le seul chemin de désinscription fonctionnel pour les
anciens résumés. C’est un comportement attendu, pas une perte de données — les tokens
de désinscription sont sans état (aucune table, aucune migration), donc il n’y a rien
à ré-emballer. Les destinataires qui cliquent un lien périmé doivent utiliser le lien
de réglages en pied de page. (Le point de terminaison de désinscription de la phase 42
répondra aux POST en un clic sans redirection, conformément à la RFC 8058 §3.1.)

L’instance sert désormais `GET`/`POST /unsubscribe/:token` : les POST en un clic des
clients de messagerie sont honorés côté serveur chaque fois que l’en-tête
List-Unsubscribe-Post est présent sur le courrier de résumé (c’est-à-dire chaque fois
que `MASTER_KEY` est définie — sans elle, aucun en-tête n’est émis et la route répond
à chaque token avec une page neutre générique). Tourner `MASTER_KEY` invalide les
anciens tokens — les liens périmés reçoivent la même page neutre, jamais une erreur.
La route consomme le même budget de throttling IP que `/api/auth/*` (10 tentatives /
15 minutes).

## Découvrir l’identifiant d’une clé

Les enveloppes dans la base portent un identifiant de clé : les 8 premiers caractères
hexadécimaux du SHA-256 du matériel de clé, en minuscules. Pour trouver l’identifiant
de la clé actuellement dans `.env`, lisez-le depuis l’environnement — ne collez jamais
la clé dans une ligne de commande :

```sh
cd /opt/projects
set -a; source .env; set +a
node -e 'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY).digest("hex").slice(0, 8))'
```

La sortie est de 8 caractères hexadécimaux minuscules, identique à l’octet près à ce
que le serveur dérive. Ne passez pas la clé par des variantes `echo … |` : un saut de
ligne final change le haché. Si le conteneur tourne, vous pouvez lire l’identifiant
directement depuis son environnement :

```sh
docker compose exec projects node -e \
  'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY).digest("hex").slice(0, 8))'
```

## Exécuter une rotation

La rotation remplace `MASTER_KEY` par une nouvelle clé et déplace l’ancienne vers
`MASTER_KEY_PREVIOUS` pour un seul démarrage. Pas de drapeau, pas de point de
terminaison — le serveur détecte la configuration à deux clés au démarrage et
ré-embarque tout par lui-même :

**Avant de tourner — deux vérifications.** Si l’une échoue, arrêtez-vous : la rotation
ne fera rien silencieusement (le passage de ré-emballage ne s’exécute jamais) et
chaque utilisateur 2FA sera bloqué hors du login (503 `masterKeyMissing`) — le mode de
défaillance que cette vérification existe pour prévenir. Les lignes d’enveloppe
restent intactes dans ce cas ; la récupération est facile (voir la note de récupération
ci-dessous), mais l’éviter est plus simple.

1. **Actualité de l’image.** Vérifiez que l’image déployée contient réellement le
   passage de ré-emballage de la phase 26 — une image construite depuis un code plus
   ancien n’a aucun passage de ré-emballage, et tourner dessus est le blocage classique :

   ```sh
   docker compose exec projects sh -c 'grep -c migrateTotpReWrap server.js'
   ```

   Attendu : un compte ≥ 1. Une sortie `0` signifie que l’image précède le passage de
   ré-emballage — reconstruisez/tirez le code actuel **d’abord**, revérifiez, et
   seulement alors tournez.

2. **Couverture des identifiants de clé.** Confirmez que l’identifiant de clé tamponné
   sur les enveloppes dans la base se résout sous l’une des deux clés que vous vous
   apprêtez à configurer. La rotation couvre exactement une génération : une enveloppe
   `v2:` scellée sous une clé qui n’est ni la nouvelle `MASTER_KEY` ni l’ancienne
   `MASTER_KEY_PREVIOUS` ne peut pas être ré-emballée par la rotation. Lisez
   l’identifiant de l’ancienne clé depuis l’environnement du conteneur (jamais de
   matériel de clé sur la ligne de commande) :

   ```sh
   docker compose exec projects node -e \
     'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY_PREVIOUS).digest("hex").slice(0, 8))'
   ```

   Puis listez les identifiants de clé distincts tamponnés sur les lignes d’enveloppe
   (le préfixe `v2:` plus l’identifiant de 8 caractères hexadécimaux font 11 caractères).
   Si `sqlite3` est installé sur l’hôte :

   ```sh
   sqlite3 /path/to/data/projects.db "select distinct substr(two_fa_secret, 1, 11) from users where two_fa_secret like 'v2:%';"
   ```

   Sinon, utilisez la commande en une ligne dans le conteneur :

   ```sh
   docker compose exec projects node -e \
     "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(JSON.stringify(db.prepare(\"select distinct substr(two_fa_secret, 1, 11) from users where two_fa_secret like 'v2:%'\").all()))"
   ```

   Chaque identifiant tamponné doit correspondre à l’identifiant dérivé de
   `MASTER_KEY_PREVIOUS` ci-dessus — ou, dans le cas de la génération actuelle, à
   l’identifiant de la nouvelle `MASTER_KEY` (les lignes déjà `v2:<new-key-id>:` sont
   correctes ; il n’y a rien à ré-emballer). Si aucun des deux identifiants ne
   correspond à un identifiant tamponné, **arrêtez-vous** : la rotation ne peut pas
   récupérer cette enveloppe (politique d’une génération — voir _Terminer la rotation_
   ci-dessous) ; la ligne nécessite une récupération manuelle.

3. Générez la nouvelle clé (ci-dessus), puis éditez `/opt/projects/.env` :

   ```dotenv
   MASTER_KEY=<new key>
   MASTER_KEY_PREVIOUS=<old key>
   ```

4. Recréez le conteneur pour que Compose reprenne le nouvel environnement :

   ```sh
   cd /opt/projects
   docker compose up -d
   docker compose logs --tail=40 projects
   ```

5. Attendez-vous à ces lignes de journal au démarrage :

   ```
     pre-migration backup: /data/projects-preenvelope-<timestamp>.db
     TOTP re-wrap: N row(s) re-sealed to v2:<current-key-id>, 0 undecryptable left as-is, 0 seal failure(s).
   ```

   La ligne de sauvegarde est écrite **avant** toute modification — c’est l’artefact de
   retour arrière (voir _Sauvegarde avant rotation / retour arrière_ ci-dessous). Deux
   lignes `pre-migration backup:` en un seul démarrage sont normales : le passage de
   scellement en clair et le passage de ré-emballage créent chacun le leur quand les
   deux ont du travail. Si une ligne ne déchiffre sous aucune clé, un avertissement
   nomme l’identifiant utilisateur et laisse la ligne identique à l’octet près
   (`… decrypts under neither keyring key …`) — ces lignes nécessitent une récupération
   manuelle, pas un simple redémarrage.

6. Les utilisateurs ne remarquent rien : les appareils 2FA continuent de fonctionner,
   aucune réinscription n’est nécessaire.

## Si le démarrage de rotation a journalisé une ligne de version non reconnue mais aucune ligne de ré-emballage

Si les journaux de démarrage montrent la ligne de balayage D-K7

```
  TOTP encryption: N row(s) carry unrecognized secret envelope version(s) (v2) — left as-is; decryption attempts fail closed (D-K7).
```

et **aucune** ligne `TOTP re-wrap:` nulle part (ni le résumé, ni un avertissement D-K9
indéchiffrable, ni l’incitation de rotation terminée), le passage de ré-emballage ne
s’est jamais exécuté : l’ancienne clé était absente de l’environnement effectif du
conteneur (mauvaise configuration env/compose, mauvais fichier `.env`, conteneur non
recréé) ou l’image précède le passage de ré-emballage (précondition 1). Les lignes
d’enveloppe sont identiques à l’octet près — il n’y a **aucune perte de données**.
Récupération :

1. **Rétablissez d’abord le login.** Remettez l’ancienne clé comme `MASTER_KEY`
   (supprimez `MASTER_KEY_PREVIOUS`) dans `/opt/projects/.env` et recréez :

   ```sh
   cd /opt/projects
   docker compose up -d
   ```

   L’identifiant de clé de la ligne se résout à nouveau sous la seule ancienne clé et
   le login fonctionne.

2. **Corrigez le déploiement.** Vérifiez la precondition d’actualité de l’image (la
   vérification `grep -c migrateTotpReWrap server.js` ci-dessus), corrigez env/compose
   pour que l’ancienne clé atteigne réellement le conteneur, et confirmez avec la
   precondition de couverture des identifiants de clé — puis relancez _Exécuter une
   rotation_ depuis les deux vérifications.

Cette note ne s’applique qu’à la signature D-K7-sans-ligne-de-ré-emballage ci-dessus.
Si au contraire une ligne `TOTP re-wrap:` s’est exécutée et a averti qu’une ligne
`decrypts under neither keyring key`, cette ligne nécessite le chemin de récupération
manuelle décrit à l’étape 3 d’_Exécuter une rotation_ — redémarrer ne la récupérera pas.

## Utilisateurs de Compose : aucune étape supplémentaire

`docker-compose.yml` transmet déjà `MASTER_KEY_PREVIOUS` de `.env` vers le conteneur
(la ligne `MASTER_KEY_PREVIOUS: ${MASTER_KEY_PREVIOUS:-}` à côté de `MASTER_KEY` —
c’est là que la transmission se produit). Les utilisateurs de Compose n’ont besoin
d’aucune étape supplémentaire au-delà de définir la variable : la démarche ci-dessus
est la procédure entière, dans le même idiome `.env`. La valeur par défaut `:-` vide
du fichier signifie que les installations neuves sans la variable démarrent sans
changement — ne la définissez que pour tourner.

Dans les termes de la démarche : (a) ajoutez `MASTER_KEY_PREVIOUS=<old key>` à
`/opt/projects/.env` ; (b) recréez le conteneur avec `docker compose up -d` (la même
étape que l’étape 2 d’_Exécuter une rotation_) ; (c) vérifiez la ligne
`TOTP re-wrap:` du journal de démarrage et les identifiants de clé tamponnés exactement
comme le manuel le prescrit — les deux vérifications pré-rotation et la requête
d’enveloppes périmées nulles s’appliquent tel quel ; (d) retirez selon _Terminer la
rotation_ : supprimez la ligne de l’ancienne clé de `.env` et redémarrez. La
precondition d’actualité de l’image gouverne comme avant — une image précédant le
passage de ré-emballage signifie toujours STOP (voir la vérification 1 d’_Exécuter une
rotation_).

## Vérifier zéro enveloppe périmée

Après le démarrage de rotation, confirmez que rien n’a été manqué. Substituez
l’identifiant de clé découvert ci-dessus à `<CURRENT_KEY_ID>` (ou lisez-le d’abord
depuis le conteneur en cours). Si `sqlite3` n’est pas installé sur l’hôte, utilisez la
commande en une ligne du conteneur ci-dessous :

```sh
sqlite3 /path/to/data/projects.db "select count(*) from users where two_fa_secret is not null and two_fa_secret != '' and two_fa_secret not like 'v2:<CURRENT_KEY_ID>:%';"
```

La sortie attendue est `0`. La requête est délibérément plus stricte que le propre
test de complétude du serveur — elle compte aussi les lignes que le serveur n’a pas pu
déchiffrer, ce qui est le côté sûr : un résultat non nul mérite toujours un examen des
avertissements du journal de démarrage, jamais une boucle de réessai silencieuse.

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(db.prepare(\"select count(*) from users where two_fa_secret is not null and two_fa_secret != '' and two_fa_secret not like 'v2:<CURRENT_KEY_ID>:%'\").get())"
```

## Sauvegarde avant rotation / retour arrière

La sauvegarde `projects-preenvelope-<timestamp>.db` créée avant le ré-emballage **est**
l’artefact de retour arrière ; les plus récentes sont conservées sous `/data` (les plus
anciennes sont élaguées automatiquement). Si la rotation s’est mal passée, restaurez-la :

```sh
cd /opt/projects
docker compose stop projects
docker cp projects-studio:/data/projects-preenvelope-<timestamp>.db projects-studio:/data/projects.db
VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm --user root -v "$VOL":/data alpine:3.21 \
  sh -c 'rm -f /data/projects.db-wal /data/projects.db-shm'
```

Puis remettez l’**ancienne** clé dans `.env` (`MASTER_KEY=<old key>`, et supprimez
`MASTER_KEY_PREVIOUS` sauf si vous gardez les deux délibérément) et démarrez le serveur
à nouveau :

```sh
docker compose start projects
docker compose logs --tail=20 projects
```

## Terminer la rotation

Une fois un démarrage de rotation vérifié — la requête ci-dessus renvoie `0` — retirez
l’ancienne clé : supprimez `MASTER_KEY_PREVIOUS` de `.env` et redémarrez. Le trousseau
converge vers une seule clé. Redéfinir `MASTER_KEY_PREVIOUS` plus tard lance simplement
une autre rotation.

**Tournez une génération à la fois.** Il y a exactement deux emplacements de clé
(actuelle + précédente) ; aucune chaîne de clés n’existe et aucune n’est prévue. Si
deux rotations se superposent, menez la première à terme (vérifiez `0`, supprimez
`MASTER_KEY_PREVIOUS`, redémarrez) avant de commencer la suivante.

## Si une clé est compromise — la rotation seule ne suffit pas

**Lisez ceci avant de vous tourner vers la section rotation.** La rotation ne répond
PAS à une clé compromise. Une clé compromise doit être considérée comme ayant exporté
chaque secret 2FA qu’elle a jamais scellé — resceller ces secrets avec une nouvelle clé
ne bloque que les _anciennes_ copies de l’attaquant ; l’attaquant a déjà le texte en
clair. La réponse honnête est :

1. Désactivez la 2FA pour tous les utilisateurs concernés (ou tout l’espace de
   travail).
2. Faites **réinscrire la 2FA à chaque utilisateur** avec des secrets d’appareil
   neufs, chiffrés sous une `MASTER_KEY` fraîchement générée.
3. Enquêtez sur la fuite de la clé — permissions de `.env`, historique shell, chiffrement
   des sauvegardes, accès à l’hôte — avant de faire confiance à la nouvelle clé.

`MASTER_KEY_PREVIOUS` et la rotation existent pour l’hygiène de clés _planifiée_, jamais
pour la réponse aux incidents.
