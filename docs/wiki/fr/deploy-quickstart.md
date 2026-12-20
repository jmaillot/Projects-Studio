---
title: Auto-hébergement : démarrage rapide
section: developer-guide
order: 1
lang: fr
slug: deploy-quickstart
---

<!-- Dérivé de docs/DEPLOY.md §0 et §6 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Auto-hébergement : démarrage rapide

Cette page fait passer un serveur Ubuntu/Debian neuf à une instance HTTPS fonctionnelle
derrière Traefik. Pour le développement local, voir la page
[Développement et contribution](development.md). L’application tourne comme **un seul
conteneur** : un processus Node 24 sert la SPA compilée et une API JSON, et stocke tout
dans SQLite sur un volume Docker. Pas de base de données externe et aucune dépendance npm
à l’exécution.

```
browser ──HTTPS──> Traefik ──> projects-studio container :8080
                                   ├── dist/          static SPA
                                   └── /api/*         Node + node:sqlite
                                                    └── /data/projects.db
```

> Cette page est une copie dérivée du guide de déploiement canonique (`docs/DEPLOY.md`).
> Pages associées : [Reverse proxy, DNS et domaines](deploy-proxy-dns.md),
> [SSO / OIDC](deploy-sso-oidc.md), [Premier démarrage et comptes](deploy-first-run-accounts.md),
> [Sauvegardes et restauration](deploy-backups-restore.md),
> [Destinations de sauvegarde distantes](deploy-backup-destinations.md).

## Ce qu’il vous faut

- Un VPS avec Docker Engine 24+ et Compose v2 (environ 1 Go de RAM suffit).
- Un enregistrement DNS pour le hostname pointant vers le serveur.
- Les ports **80** et **443** joignables depuis Internet.
- Traefik avec :
  - un réseau Docker externe nommé `traefik`,
  - les entrypoints `web` et `websecure`,
  - un résolveur de certificats nommé `letsencrypt`.

Si votre Traefik utilise d’autres noms, adaptez les labels de `docker-compose.yml`. Si vous
n’avez pas encore Traefik, voir la page [Reverse proxy, DNS et domaines](deploy-proxy-dns.md)
(annexe Traefik minimal).

## Récupérer le code et configurer

La procédure complète de clé de déploiement et de clone figure sur la page
[Reverse proxy, DNS et domaines](deploy-proxy-dns.md). En résumé, clonez le dépôt dans
`/opt/projects`, puis :

```sh
cd /opt/projects
cp .env.example .env
chmod 600 .env
nano .env
```

Définissez au minimum :

```dotenv
PRJSTUDIO_HOST=projects.example.com
APP_URL=
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<long unique password>
ADMIN_NAME=Your Name
WORKSPACE_NAME=Projects Studio
WORKSPACE_SLUG=projects-studio
PUID=1000
PGID=1000
ALLOW_SIGNUP=false
# Garde de création d’espaces de travail : 'true' | 'false'. Absente = false
# (opérateurs uniquement).
WORKSPACE_CREATION=true
# Garde de super-access : 'true' | 'false'. Absente = true (l’admin d’instance
# peut entrer dans n’importe quel espace de travail avec les droits d’un
# propriétaire ; 'false' ferme l’entrée étrangère).
SUPER_ACCESS=
# Portes d’admission optionnelles. Listes de domaines e-mail séparés par des virgules.
ALLOW_SIGNUP_DOMAINS=
ALLOW_INVITE_DOMAINS=
SEED_DATA=true
SESSION_DAYS=30
SECURE_COOKIE=auto
# Derrière Traefik, cette valeur doit être true, sinon l’application ne voit
# jamais X-Forwarded-Proto : les cookies perdent Secure et chaque requête
# semble venir du proxy. Le docker-compose fourni active TRUST_PROXY=false
# par défaut : true ici est un opt-in explicite dans .env derrière Traefik.
TRUST_PROXY=true
# Nombre de proxies qui ajoutent X-Forwarded-For devant l’application
# (défaut 1 ; entier de 1 à 10). Voir Reverse Proxy, DNS & Domains.
TRUST_PROXY_HOPS=1
# Pairs de socket autorisés à fournir X-Forwarded-* (IP/CIDR séparés par des
# virgules ; vide = boucle locale uniquement — listez l’IP/le sous-réseau du
# conteneur Traefik derrière Docker).
TRUST_PROXY_IPS=
MAX_BODY_BYTES=8388608
MAX_UPLOAD_MB=25
# La 2FA et les clés API MCP restent indisponibles tant que cette valeur est
# vide. À générer avec openssl rand -base64 32, et à conserver : la perdre
# rend indéchiffrables les secrets 2FA déjà enrôlés. Voir Garde des clés et
# rotation TOTP.
MASTER_KEY=
```

`PUID`/`PGID` sont l’utilisateur et le groupe sous lesquels l’application tourne —
trouvez les vôtres avec `id -u` et `id -g`. La sémantique de chaque variable (garde de
création d’espaces de travail, super-access, portes d’admission, `TRUST_PROXY`, limites
de corps/téléversement, règles d’`APP_URL`, données de démo) est documentée sur la page
[Reverse proxy, DNS et domaines](deploy-proxy-dns.md).

## Démarrer

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f projects
```

La première compilation prend une minute ou deux. Cherchez :

```
bootstrap account: you@example.com
Projects Studio listening on http://0.0.0.0:8080
```

Si `ADMIN_PASSWORD` était vide, un mot de passe généré est affiché **une seule fois**
ici. Enregistrez-le. `Ctrl+C` arrête le suivi des logs ; le conteneur continue de tourner.

Vérifiez à travers Traefik :

```sh
curl -fsS https://projects.example.com/api/health
# {"ok":true,...}
```

Ouvrez ensuite `https://projects.example.com` et connectez-vous.

## Étapes suivantes

1. [Premier démarrage et comptes](deploy-first-run-accounts.md) — vérifications
   post-démarrage, création de comptes et d’espaces de travail, SMTP.
2. [Sauvegardes et restauration](deploy-backups-restore.md) — configurez les sauvegardes
   **avant** la mise en production ; un volume Docker n’est pas une sauvegarde.
3. [SSO / OIDC](deploy-sso-oidc.md) — authentification unique optionnelle (Microsoft
   Entra ou tout fournisseur OIDC standard).
