---
title: Reverse proxy, DNS et domaines
section: developer-guide
order: 2
lang: fr
slug: deploy-proxy-dns
---

<!-- Dérivé de docs/DEPLOY.md §1–§5 et de l’annexe « minimal Traefik » ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Reverse proxy, DNS et domaines

Cette page couvre la mise en place du code sur le serveur et son exposition derrière un
reverse proxy (Traefik, Caddy ou Nginx) : DNS, Docker, pare-feu, clés de déploiement et
les variables d’environnement qui contrôlent l’accès. La configuration SSO / OIDC de la
section §5 du guide canonique a sa propre page :
[SSO / OIDC (guide opérateur trois modes)](deploy-sso-oidc.md).

## Pointer le DNS vers le serveur

Chez votre fournisseur DNS :

```
Type  A     Name  projects    Value  <SERVER_IP>
Type  AAAA  Name  projects    Value  <SERVER_IPv6>   # only if you have IPv6
```

Vérifiez avant de démarrer le conteneur — Let’s Encrypt valide via HTTP/TLS :

```sh
dig +short projects.example.com
```

## Installer Docker

Ignorez cette étape si `docker compose version` fonctionne déjà.

```sh
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
docker compose version
```

Sur Debian, remplacez `linux/ubuntu` par `linux/debian` dans l’URL du dépôt.

## Reverse proxy : Traefik, Caddy ou Nginx

Le `docker-compose.yml` fourni vise Traefik : le conteneur rejoint le réseau externe
`traefik`, ne publie aucun port hôte et porte des labels Traefik. C’est une
configuration qui fonctionne, pas une obligation — l’application est un simple serveur
HTTP sur le port 8080, et n’importe quel proxy qui termine le TLS et relaie vers lui
convient, à trois conditions :

- il atteint le port 8080 à l’intérieur du conteneur (ou un port publié sur la boucle
  locale) ;
- il envoie `X-Forwarded-Proto` et `X-Forwarded-Host`, **ajoute** l’adresse de son pair
  à `X-Forwarded-For` (Nginx le fait avec `$proxy_add_x_forwarded_for` ; Traefik et
  Caddy l’ajoutent par défaut — ne transmettez jamais telles quelles des valeurs
  fournies par le client), et vous posez `TRUST_PROXY=true` et `TRUST_PROXY_HOPS` dans
  `.env`. Sans eux, le cookie de session perd `Secure` et le limiteur de connexion
  compte l’adresse du proxy. Avec eux, l’application prend l’adresse du client
  `TRUST_PROXY_HOPS` sauts (défaut `1` — le nombre de proxies qui ajoutent devant)
  depuis la droite de `X-Forwarded-For`, validée comme littéral IP avec repli sur le
  pair de la socket — si bien que les entrées de gauche fournies par le client ne
  peuvent pas usurper les limites **à condition que `TRUST_PROXY_HOPS` ne dépasse
  jamais le nombre de proxies qui ajoutent réellement** : un sur-comptage permet à un
  client d’allonger son propre `X-Forwarded-For` pour que la sélection tombe sur une
  entrée fournie par le client, tandis qu’un sous-comptage reste sûr (il retombe sur
  l’adresse du proxy le plus proche, un budget partagé). Les en-têtes transférés sont
  aussi filtrés par pair de socket via `TRUST_PROXY_IPS` (IP/CIDR séparés par des
  virgules ; vide = boucle locale uniquement) — sur le réseau Docker partagé `traefik`,
  listez l’IP/le sous-réseau du conteneur Traefik, sinon des conteneurs co-attachés
  pourraient usurper `X-Forwarded-*`. Le proxy doit écraser `X-Forwarded-Host` et
  `X-Forwarded-Proto` (non les ajouter) — l’application lit leur première valeur ;
- il ne tamponne pas `GET /mcp` quand le client demande `text/event-stream` — ce flux
  reste ouvert pour pousser les notifications MCP, et un proxy qui tamponne le bloque.

| Proxy | Ce qu’il faut changer | Documentation |
| ----- | --------------------- | ------------- |
| **Traefik** | rien — utilisez les labels et le réseau fournis (ajoute `X-Forwarded-For` par défaut) | <https://doc.traefik.io/traefik/> |
| **Caddy** | retirez les blocs `labels:` et `networks:`, publiez `127.0.0.1:8080:8080`, ajoutez `flush_interval -1` (ajoute `X-Forwarded-For` par défaut) | <https://caddyserver.com/docs/caddyfile/directives/reverse_proxy> |
| **Nginx** | idem, plus `proxy_set_header` pour les trois en-têtes transmis (`X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`) et `proxy_buffering off` | <https://nginx.org/en/docs/http/ngx_http_proxy_module.html> |

Pour Caddy ou Nginx, remplacez le réseau du service dans `docker-compose.yml` par une
publication sur la boucle locale :

```yaml
services:
  projects:
    ports:
      - '127.0.0.1:8080:8080'
```

Pointez ensuite le proxy vers `127.0.0.1:8080`. Un Caddyfile minimal :

```
projects.example.com {
  reverse_proxy 127.0.0.1:8080 {
    flush_interval -1
  }
}
```

Et l’emplacement Nginx, qui a besoin des quatre directives :

```nginx
location / {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-Host  $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_buffering off;
}
```

### Si vous gardez Traefik

Vérifiez Traefik et son réseau :

```sh
docker network ls | grep traefik
docker ps --filter name=traefik
```

Si le réseau est absent mais que Traefik utilise un autre nom, créez-le :

```sh
docker network create traefik
```

…ou modifiez `traefik.docker.network` et la section `networks:` de `docker-compose.yml`.

## Pare-feu

```sh
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

N’ouvrez **pas** le 8080. Le compose fourni ne publie aucun port hôte ; seul le proxy
atteint le conteneur.

## Récupérer le code sur le serveur

Le dépôt est public : un simple clone ne demande aucun identifiant — utilisez l’URL de
clone que votre hébergeur affiche sur la page du dépôt.

```sh
mkdir -p /opt/projects
git clone https://YOUR_GIT_HOST/YOUR_ORG/YOUR_REPO.git /opt/projects
cd /opt/projects
```

Remplacez `YOUR_GIT_HOST/YOUR_ORG/YOUR_REPO` par votre fork.

Si vous partez d’un fork **privé**, utilisez plutôt une clé de déploiement en lecture
seule, et non vos identifiants de compte.

**Sur votre ordinateur :**

```sh
ssh-keygen -t ed25519 -f ~/.ssh/projects_deploy -N '' -C 'projects server deploy'
gh repo deploy-key add ~/.ssh/projects_deploy.pub \
  --repo YOUR_ORG/YOUR_REPO --title 'projects server' --allow-write=false
scp ~/.ssh/projects_deploy root@SERVER_IP:/root/.ssh/projects_deploy
```

Sans le GitHub CLI, ajoutez la clé publique sous
**Repository → Settings → Deploy keys → Add deploy key** (laissez « Allow write access »
désactivé).

**Sur le serveur :** exécutez `chmod 600 /root/.ssh/projects_deploy`, puis créez l’alias
SSH `projects-github` dans `/root/.ssh/config` exactement comme documenté dans le guide
canonique (§4 — un bloc `Host projects-github` : hostname SSH de GitHub, `User git`,
`IdentityFile /root/.ssh/projects_deploy`, `IdentitiesOnly yes`). Ensuite :

```sh
ssh -T projects-github     # attendu : "successfully authenticated" (pas de shell)

git clone projects-github:YOUR_ORG/YOUR_REPO.git /opt/projects
cd /opt/projects
```

L’alias garde la clé de déploiement limitée à ce dépôt et laisse vos autres clés SSH
GitHub intactes.

## Configurer

```sh
cd /opt/projects
cp .env.example .env
chmod 600 .env
nano .env
```

L’ensemble minimal de variables figure sur la page [Démarrage rapide](deploy-quickstart.md).
Les variables ci-dessous ont une sémantique opérateur qui mérite d’être lue en entier.

`PUID`/`PGID` sont l’utilisateur et le groupe sous lesquels l’application tourne. Trouvez
les vôtres avec `id -u` et `id -g`. L’entrypoint corrige la propriété de `/data` au
démarrage, si bien qu’un répertoire monté en bind ou une base restaurée n’a pas besoin de
`chown` manuel. `PGID` vaut `PUID` par défaut quand il est vide.

`WORKSPACE_CREATION` contrôle qui peut créer des espaces de travail
(`POST /api/workspaces`). Il accepte **exactement** `true` ou `false` — aucun autre token
(`TRUE`, `yes`, `1`, une valeur vide) ne démarre : l’application refuse de booter avec une
erreur nommant la variable et les deux valeurs valides. **Non défini = `false` par
défaut** : la création est fermée et réservée aux opérateurs d’instance. Toute
modification exige un redémarrage (lu une seule fois au boot). Il est totalement
découplé d’`ALLOW_SIGNUP`, qui ne gouverne que la création de comptes — poser
`ALLOW_SIGNUP=true` ne permet plus aux utilisateurs de créer des espaces de travail. La
valeur résolue est loggée au boot (`workspace creation: open …` / `closed …`) et exposée
comme champ booléen `workspaceCreation` de `/api/config`.

`SUPER_ACCESS` contrôle le super-access de l’admin d’instance (entrer dans un espace de
travail dont il n’est pas membre, y agir comme propriétaire — les archivés en lecture
seule). Il accepte **exactement** `true` ou `false`, même discipline que
`WORKSPACE_CREATION` ; **non défini = `true` par défaut** (défaut ratifié — un flag de
retrait pour les instances plus strictes). `false` ferme l’entrée étrangère (`404`), le
sélecteur d’espaces de travail ne liste que les adhésions réelles, et l’action « Open » de
la gouvernance disparaît — mais les pouvoirs d’instance (create/archive/delete/rename, la
console opérateur) restent intacts. Toute modification exige un redémarrage. Exposé comme
champ booléen `superAccess` de `/api/config`.

`ALLOW_SIGNUP_DOMAINS` et `ALLOW_INVITE_DOMAINS` sont les deux portes d’admission.
Chacune prend une liste d’e-mails de domaines séparés par des virgules et est tri-état :
**non définie** = porte fermée (l’inscription se comporte comme avant, fail-open ;
`ALLOW_INVITE_DOMAINS` non définie **hérite** d’`ALLOW_SIGNUP_DOMAINS`), **définie mais
vide** = deny-all pour cette porte — un commutateur délibéré et réversible (pensez à
vider la valeur dans `.env`, une ligne commentée signifiant non définie), une **liste** =
allowlist. Les entrées sont canonisées sans casse, points finaux supprimés, et appariées
par **appartenance exacte** : `sub.example.com` n’est PAS admis quand `example.com` est
listé — les sous-domaines ne sont jamais admis implicitement, aucun appariement par
suffixe n’est effectué. Un `*` isolé (valeur entière) est l’unique exception : c’est une
wildcard explicite autorisant tous les domaines. Les entrées malformées (vides ou ne
contenant que des espaces) sont warn-and-clean : loggées au boot, l’entrée est abandonnée,
l’instance continue de tourner. Les deux variables sont lues une seule fois au boot ;
resserrer une liste prend effet au redémarrage ; le log de boot imprime une ligne résumé
par variable nommant les domaines résolus et leur source (`own` / `inherit`). Resserrer
`ALLOW_INVITE_DOMAINS` refuse aussi les invitations en attente au moment de l’acceptation
avec un refus générique localisé (non consommant — desserrer la liste les fait revivre).

**SSO et les portes.** Quand OIDC est activé, les deux mêmes portes couvrent la surface
SSO. Le provisioning JIT (un compte flambant neuf créé depuis une connexion SSO) est
contrôlé par `ALLOW_SIGNUP_DOMAINS` sur le seul chemin de provisionnement à froid, après
la vérification `email_verified` : un e-mail SSO hors liste est refusé avec la redirection
générique `?sso=error` et une ligne de log `sso signup domain refused` ne portant que le
domaine (jamais l’adresse complète). Deux propriétés importent pour l’opérateur :

- **Les utilisateurs SSO existants ne sont jamais enfermés dehors.** Une identité déjà
  liée n’est jamais revérifiée contre les listes — resserrer `ALLOW_SIGNUP_DOMAINS` ne
  casse jamais les connexions répétées des comptes existants (admission ≠
  authentification).
- **La réconciliation des invitations SSO respecte la porte d’invitation.** À la
  connexion SSO, les invitations en attente d’un tout nouveau compte SSO dont l’e-mail
  sort d’`ALLOW_INVITE_DOMAINS` sont silencieusement ignorées — elles ne sont **pas
  consommées**, et desserrer la liste les fait revivre à la prochaine connexion (même
  sémantique non consommatrice que le refus à l’acceptation).

**Lire le log de boot.** En plus des deux lignes par variable, le boot imprime une ligne
combinée `domains: door matrix` listant chaque porte avec sa liste résolue — `signup:`,
`invite-create:`, `invite-accept:`, `sso-jit:`, `sso-reconcile:` — pour lire sur une seule
ligne quelle porte admet quels domaines (`off` = variable non définie, `deny-all` =
définie mais vide, `*` = la wildcard autorisant tout, sinon la liste canonisée).

Le défaut du code est `TRUST_PROXY=false` : par défaut, l’application ne lit AUCUN
en-tête `X-Forwarded-*`, si bien qu’un client exposé directement ne peut pas usurper son
adresse ni échapper aux limites par IP. Ne posez `TRUST_PROXY=true` que lorsqu’un proxy
qui réécrit ces en-têtes (p. ex. Traefik) est devant l’application. Derrière un proxy
sans cet opt-in, la limite de connexions porte sur l’adresse du proxy (budget partagé) et
le flag `Secure` du cookie n’est plus détecté depuis les en-têtes de requête. Le fichier
docker-compose fourni active désormais `TRUST_PROXY=false` par défaut ; `TRUST_PROXY=true`
est donc un opt-in explicite dans `.env`, requis par le déploiement Traefik.

`TRUST_PROXY_IPS` est la liste blanche des pairs de socket pour la confiance aux
en-têtes transférés : littéraux IP ou CIDR (IPv4/IPv6) séparés par des virgules ;
non définie ou vide = boucle locale uniquement (`127.0.0.0/8`, `::1/128`), et toute
entrée invalide refuse le démarrage. Même avec `TRUST_PROXY=true`, une requête dont
le pair n’est pas dans cette liste voit tous ses en-têtes `X-Forwarded-*` ignorés.
Derrière le réseau Docker fourni `traefik`, le pair est l’adresse du conteneur
Traefik (pas la boucle locale) : indiquez l’IP ou le CIDR du réseau Traefik dans
`TRUST_PROXY_IPS` (p. ex. `172.18.0.2` ou `172.18.0.0/16`) ; cela empêche tout autre
conteneur co-attaché sur ce réseau externe partagé d’usurper l’identité transférée.
Préférez un réseau privé partagé uniquement entre l’application et Traefik quand
c’est possible.

`TRUST_PROXY_HOPS` (défaut `1`) nomme le nombre de proxies de confiance qui ajoutent
`X-Forwarded-For` devant le conteneur. Il accepte un entier de 1 à 10 ; toute autre
valeur refuse le démarrage. Avec `TRUST_PROXY=true`, l’application résout l’adresse du
client depuis l’entrée de `X-Forwarded-For` située à ce nombre de sauts depuis la
droite — validée avec `net.isIP`, avec repli sur le pair de la socket quand la chaîne
est plus courte ou que l’entrée choisie n’est pas un littéral IP — si bien que les
entrées de gauche, fournies par le client, ne peuvent usurper les limites **qu’à
condition que `TRUST_PROXY_HOPS` ne dépasse pas le nombre de proxies qui ajoutent
réellement**. Un sur-comptage permet à un client d’allonger son `X-Forwarded-For` pour
que la sélection atteigne une entrée fournie par le client et contourne les limites
par IP ; un sous-comptage reste sûr (il retombe sur l’adresse du proxy le plus proche,
un budget partagé). Augmentez le nombre de sauts uniquement quand autant de proxies
ajoutent l’en-tête (p. ex. un CDN devant Traefik → 2). Le proxy doit écraser
`X-Forwarded-Host` et `X-Forwarded-Proto` (non les ajouter) — l’application lit leur
première valeur.

`MAX_BODY_BYTES=8388608` (8 MiB, le défaut) plafonne la taille d’un corps de requête JSON
— un document d’espace de travail entier est enregistré à la fois. Ne l’augmentez que si
un espace de travail dépasse légitimement cette taille ; une valeur plus basse est une
garde bon marché contre les écritures surdimensionnées.

`MAX_UPLOAD_MB=25` plafonne chaque fichier téléversé en **mégaoctets** — il s’applique aux
seuls téléversements en corps brut `POST /w/:slug/files` et est **indépendant de
`MAX_BODY_BYTES`** (qui dimensionne les écritures JSON, pas les téléversements). Augmentez-le
si les utilisateurs joignent légitimement de plus gros fichiers ; une valeur plus basse est
une garde bon marché contre les binaires surdimensionnés. Le contenu des fichiers
téléversés vit sous `DATA_DIR/files/` (voir
[Sauvegardes et restauration](deploy-backups-restore.md)).

`BACKUP_UPLOAD_MB=2048` plafonne le téléversement en corps brut de la restauration (renvoyer
une archive pour une restauration manuelle) en mégaoctets. Augmentez-le quand vos archives
dépassent le défaut de 2 GiB. Indépendant de `MAX_BODY_BYTES` et `MAX_UPLOAD_MB`.

`APP_URL` est l’URL absolue que l’application imprime dans les liens de partage et
d’invitation et affiche dans les champs d’URL d’espace de travail, p. ex.
`https://projects.example.com`. Laissez-la vide quand le navigateur requiert le même
hostname que celui que les utilisateurs doivent voir : l’application utilise alors
l’hôte de la requête (en honorant `X-Forwarded-Host`/`X-Forwarded-Proto`). Posez-la
explicitement quand un proxy, un tunnel ou un domaine alternatif fait que l’hôte de la
requête diffère de l’adresse publique.

`APP_URL` devient **obligatoire** dès que `SMTP_HOST` est configuré : les e-mails
d’invitation contiennent des liens absolus `/join/<token>`, et sans `APP_URL` ces liens
seraient construits depuis l’en-tête Host de la requête — un en-tête Host hostile enverrait
des invitations pointant vers le domaine de l’attaquant. Le serveur refuse de démarrer dans
cette configuration (exit 1, un message nommant les deux variables) ; posez `APP_URL` ou
désactivez `SMTP_HOST`.

`SEED_DATA=false` crée un espace de travail sans projets, tâches, commentaires ni activité
d’exemple — juste votre compte admin (les catégories d’équipe par défaut sont créées au
premier usage). Cela ne s’applique qu’à la première création de la base ; sur une
installation existante :

```sh
# keep a copy first if you might want the current data back
docker compose exec projects node server.js --backup /data/pre-reset.db
docker cp projects-studio:/data/pre-reset.db ./pre-reset.db
# set SEED_DATA=false in .env, then:
docker compose down -v
docker compose up -d --build
```

`down -v` supprime le volume, comptes et base compris. Le compte admin est recréé depuis
`.env` au démarrage suivant.

Pour générer un mot de passe fort :

```sh
openssl rand -base64 24
```

Le compte admin n’est créé que **si la base est vide**. Changer `ADMIN_*` après le premier
démarrage n’a aucun effet ; utilisez `--set-password` (voir
[Premier démarrage et comptes](deploy-first-run-accounts.md)).

## Annexe : Traefik minimal

Si vous ne faites pas déjà tourner Traefik, utilisez `/opt/traefik/docker-compose.yml`,
remplacez l’e-mail et démarrez-le avant Projects Studio :

```yaml
services:
  traefik:
    image: traefik:v3.6
    restart: unless-stopped
    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --entrypoints.web.http.redirections.entrypoint.to=websecure
      - --entrypoints.web.http.redirections.entrypoint.scheme=https
      - --certificatesresolvers.letsencrypt.acme.email=you@example.com
      - --certificatesresolvers.letsencrypt.acme.storage=/letsencrypt/acme.json
      - --certificatesresolvers.letsencrypt.acme.tlschallenge=true
    ports:
      - '80:80'
      - '443:443'
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - traefik-letsencrypt:/letsencrypt
    networks:
      - traefik

volumes:
  traefik-letsencrypt:

networks:
  traefik:
    name: traefik
```

```sh
cd /opt/traefik
docker compose up -d
docker compose logs -f traefik
```

Épinglez **v3.6** ou plus récent ; Traefik 3.3 échoue contre les versions récentes de
Docker avec une erreur client API 1.24.

Remarques :

- Le socket Docker est puissant même en lecture seule ; seuls des conteneurs de confiance
  doivent y accéder.
- Si un autre service occupe déjà 80/443, arrêtez-le ou intégrez ce proxy autrement.
- `tlschallenge` exige le port 443 joignable. Utilisez `httpchallenge` sinon.
