---
title: Premier démarrage et comptes
section: developer-guide
order: 4
lang: fr
slug: deploy-first-run-accounts
---

<!-- Dérivé de docs/DEPLOY.md §7 et §8 (vérifications de premier démarrage, comptes/espaces de travail, SMTP) ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Premier démarrage et comptes

## Vérifications au premier démarrage

- Le certificat est valide et le navigateur n’affiche aucun avertissement.
- La connexion fonctionne et un rafraîchissement de page vous garde connecté.
- Dans DevTools → Application → Cookies, `projects_session` est **HttpOnly**, **Secure**
  et **SameSite=Lax**.
- Le processus tourne sous votre `PUID` et `/data` lui appartient :
  ```sh
  docker top projects-studio -o user | tail -1
  docker compose exec projects ls -ldn /data
  ```
- Faites une modification, rechargez, confirmez qu’elle a persisté.
- `docker compose logs projects` ne montre aucune erreur.

Si vous avez utilisé un mot de passe admin généré, changez-le maintenant :

```sh
docker compose exec -e USER_PASSWORD='a new long password' \
  projects node server.js --set-password you@example.com
```

Les sessions existantes sont révoquées ; reconnectez-vous.

## Créer des comptes et des espaces de travail

Les inscriptions restent désactivées avec `ALLOW_SIGNUP=false`.

```sh
# prints a generated password unless USER_PASSWORD is set
docker compose exec projects node server.js --add-user alice@example.com "Alice"

# or choose the password yourself
docker compose exec -e USER_PASSWORD='another long password' \
  projects node server.js --add-user bob@example.com "Bob"

# add someone straight into a second workspace
docker compose exec projects node server.js --add-user carol@example.com "Carol" acme
```

Les comptes créés ainsi reçoivent le rôle `member` dans l’espace de travail que vous
nommez (le premier par défaut). Sans slug, le CLI ajoute le compte au plus ancien espace
de travail.

### Espaces de travail

Chaque espace de travail a sa propre URL : `https://<PROJECTS_HOST>/w/<slug>`. Le slug
vient de `WORKSPACE_SLUG` ou du nom de l’espace de travail à la première création de la
base — un espace de travail existant garde le slug avec lequel il a été migré, si bien
que changer `WORKSPACE_SLUG` plus tard n’a aucun effet.

Il n’y a qu’un espace de travail après une installation neuve. Avec
`WORKSPACE_CREATION=true`, tout utilisateur connecté peut en créer depuis le menu d’espace
de travail ; avec `WORKSPACE_CREATION=false` (le défaut quand la variable n’est pas
définie), seuls les opérateurs d’instance le peuvent. Le créateur devient dans tous les
cas propriétaire de l’espace de travail. Les opérateurs d’instance se gèrent dans la
console opérateur (Settings → instance operators) : un opérateur peut y promouvoir ou
rétrograder d’autres utilisateurs, et la rétrogradation du dernier opérateur restant est
refusée.

#### Brise-glace : restaurer l’accès opérateur sans la console

La console opérateur est le mécanisme sanctionné pour promouvoir et rétrograder des
opérateurs. Si elle devenait injoignable (p. ex. le seul compte opérateur est verrouillé),
une mise à jour SQLite manuelle restaure l’accès — brise-glace uniquement :

```sql
sqlite3 /data/projects.db "UPDATE users SET is_instance_admin = 1 WHERE email = 'you@example.com'"
```

(Rétrogradez avec `= 0` de la même façon, mais ne rétrogradez jamais le dernier
opérateur.) Redémarrez l’application ensuite.

Les données sont isolées par espace de travail : les membres ne reçoivent que le document
d’un espace de travail auquel ils appartiennent, et une requête vers tout autre slug
répond `404`. Dans un espace de travail, un **projet privé** est expurgé côté serveur pour
quiconque n’est pas sur sa liste d’accès — son projet, ses tâches, commentaires, fichiers,
activité, notifications et vues enregistrées sont absents du document servi. Les écritures
sont fusionnées avec le document stocké, si bien qu’une copie expurgée ne peut pas
supprimer ni réécrire un projet qu’elle ne voit pas. Le responsable du projet, un admin ou
le propriétaire peut changer qui y a accès. Les rôles sont appliqués par le serveur :

| Rôle     | Lire | Écrire projets/tâches | Modifier les membres | Modifier l’espace de travail (nom, slug, couleur) | Inviter des personnes |
| -------- | ---- | --------------------- | -------------------- | ------------------------------------------------- | --------------------- |
| `owner`  | oui  | oui                   | oui                  | oui                                               | oui                   |
| `admin`  | oui  | oui                   | oui                  | oui                                               | oui                   |
| `member` | oui  | oui                   | non                  | non                                               | non                   |
| `viewer` | oui  | non                   | non                  | non                                               | non                   |

`viewer` est l’identifiant de rôle utilisé par l’API et la base de données ;
l’interface l’affiche comme **Invité**.

Changer d’espace de travail se fait dans le menu d’espace de travail de la barre
latérale, ou avec la palette de commandes (`Ctrl/Cmd+K`, puis **Workspaces**).

Se connecter sans espace de travail — un compte neuf, ou une invitation vers un espace de
travail pas encore accepté — montre soit l’assistant de création d’espace de travail, soit
une page demandant de solliciter une invitation, selon la politique ci-dessus.

### Membres, rôles et départ

**Members** liste tout le monde dans l’espace de travail avec le rôle conservé dans la
table des adhésions, pas dans le document de l’espace de travail. Les propriétaires
peuvent promouvoir qui que ce soit owner ou admin ; les admins peuvent modifier membres
et invités mais ne peuvent pas toucher un autre admin ni un owner. Personne ne
peut changer son propre rôle ni se retirer de la liste des membres — utilisez plutôt
**Settings → Workspace → Leave workspace**. Le dernier owner ne peut être rétrogradé,
retiré ni partir tant qu’un autre owner n’existe pas.

Retirer un membre ou partir prend effet immédiatement : son adhésion est supprimée, ses
tâches et sous-tâches sont désassignées, il est retiré des adhésions aux projets et aux
équipes, et son profil disparaît de l’espace de travail. La prochaine requête de ce compte
répond `404`.

Les owners peuvent changer le nom, l’URL et la couleur de l’espace de travail, et
supprimer l’espace de travail entier depuis **Settings → Workspace**. La
suppression demande l’URL de l’espace de travail comme confirmation, retire toutes les
adhésions et ramène le navigateur vers son espace de travail suivant ou l’écran de
configuration. Les admins voient **Leave workspace** mais pas **Delete workspace**.

Les invitations par adresse apparaissent sous **Members → Pending invites** pour admins
et owners, où elles peuvent être renvoyées (un lien et une expiration neufs) ou révoquées.
Les liens révoqués et expirés répondent respectivement `404` et `410`.

### Liens d’invitation et e-mail

Les admins et owners peuvent inviter des personnes depuis **Members → Invite**. Posez
`SMTP_HOST` pour que le serveur envoie automatiquement chaque invitation liée à une
adresse ; sans lui, le serveur crée quand même les liens et vous les copiez vous-même.

![La fenêtre d’invitation, avec trois annotations numérotées](assets/deploy-first-run-accounts.png)

1. **Adresses e-mail** — une adresse par personne, séparées par des virgules.
2. **Rôle** — le rôle attribué à l’arrivée ; il peut être changé ensuite
   depuis la page Membres.
3. **Copier le lien d’invitation** — crée le lien réutilisable avec le rôle
   choisi, à copier et à transmettre vous-même.

- Les liens expirent après `INVITE_DAYS` (défaut 7).
- Une invitation créée pour une adresse spécifique est à usage unique, et seule cette
  adresse peut l’accepter.
- **Copy invite link** crée un lien d’espace de travail réutilisable avec le rôle choisi
  dans la fenêtre ; quiconque le détient peut rejoindre jusqu’à expiration. Il n’est
  jamais envoyé automatiquement par e-mail.
- Les inscriptions restent désactivées. Les liens d’invitation sont la seule façon de
  créer des comptes en dehors du CLI.
- Si un e-mail ne peut être délivré, l’invitation existe toujours. La fenêtre montre
  **Not sent** et le lien copiable, pour réessayer avec **Resend invite** ou l’envoyer
  vous-même.
- Les invitations par adresse en attente sont listées sous **Members → Pending invites** ;
  renvoyer remplace l’ancien lien, et révoquer invalide le lien immédiatement. Retirer un
  membre met fin à son accès immédiatement mais laisse ses invitations en attente à
  révoquer séparément.

#### Configurer SMTP

Ajoutez ces valeurs à `/opt/projects/.env` (le fichier est déjà git-ignored ; gardez-le en
mode `600`) :

```dotenv
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=notifications@example.com
SMTP_PASS=your-app-password
MAIL_FROM=notifications@example.com
MAIL_FROM_NAME=Projects Studio
```

- Utilisez le port **587** avec `SMTP_SECURE=false` pour STARTTLS (le choix habituel), ou
  le port **465** avec `SMTP_SECURE=true` pour TLS implicite. Laissez `SMTP_SECURE` vide
  pour l’inférer du port.
- `SMTP_USER`/`SMTP_PASS` sont optionnels pour un relais de confiance. Quand ils sont
  définis, l’application s’authentifie avec AUTH PLAIN ou LOGIN. Utilisez un mot de passe
  d’application, pas celui de votre compte principal.
- `MAIL_FROM` doit être une adresse que le serveur SMTP vous autorise à envoyer. Certains
  fournisseurs exigent qu’elle corresponde à `SMTP_USER`.
- `MAIL_REPLY_TO` (optionnel) définit l’en-tête Reply-To des e-mails sortants. Trois
  comportements, vérifiés dans `test/email-outbox.test.mjs` : une **adresse valide** est
  exigée — une valeur invalide désactive le mailer au démarrage (l’erreur de configuration
  est `MAIL_REPLY_TO must be a valid email address`), l’e-mail d’invitation n’est pas
  envoyé, et les notifications et alertes par e-mail sont silencieusement ignorées plutôt
  que levées en erreur, chaque chemin de mise en file étant conditionné à `MAILER.enabled`.
  Une adresse **configurée** émet `Reply-To` sur chaque e-mail sortant, et **non définie**
  (défaut) n’ajoute aucun en-tête Reply-To. À définir quand les réponses doivent rejoindre
  une boîte humaine plutôt que l’adresse d’envoi.
- `SMTP_REJECT_UNAUTHORIZED=true` (défaut) vérifie le certificat du serveur. Ne le mettez
  à `false` que pour un serveur de test auto-signé.
- `SMTP_REQUIRE_TLS=true` (défaut) refuse d’envoyer si le serveur n’offre ni STARTTLS ni
  TLS implicite, pour que les liens d’invitation ne soient pas exposés en transit. Ne le
  mettez à `false` que pour un relais de confiance sur un réseau privé.
- `SMTP_ALLOW_INSECURE_AUTH` n’est que pour un puits SMTP local sans TLS. Ne l’activez
  jamais avec de vrais identifiants.

Recréez le conteneur pour que Compose prenne le nouvel environnement, puis vérifiez le log
de démarrage :

```sh
docker compose up -d
docker compose logs --tail=30 projects
# expect: invite email: enabled via smtp.example.com:587 as notifications@example.com
```

Invitez une adresse de test pour essayer. Si le log dit `invite email: disabled`,
`SMTP_HOST` manque ou `MAIL_FROM` est invalide. Les erreurs de délivrance sont loggées
sans identifiants ni contenu de message. Pour une délivrance fiable en boîte de réception,
configurez SPF et DKIM pour le domaine d’envoi auprès de votre fournisseur ; sinon les
messages peuvent atterrir en spam.

Pour révoquer une invitation en attente, utilisez le bouton **Revoke** à côté d’elle sous
**Members → Pending invites** ; le lien cesse de fonctionner immédiatement. Pour invalider
_tous_ les liens en attente d’un coup — par exemple après une fuite — supprimez-les de la
base :

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');db.exec('delete from invites');console.log('pending invites cleared')"
```

Réinitialisation de mot de passe (révoque aussi les sessions de cet utilisateur) :

```sh
docker compose exec -e USER_PASSWORD='the new password' \
  projects node server.js --set-password alice@example.com
```
