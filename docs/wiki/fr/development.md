---
title: Développement et contribution
section: developer-guide
order: 100
lang: fr
slug: development
---

# Développement et contribution

Cette page est un guide remanié pour travailler sur le code de Projects Studio.
Pour l'auto-hébergement — un conteneur Node derrière Traefik — lisez le guide de
déploiement ([Auto-hébergement : démarrage rapide](deploy-quickstart.md)) ; pour le backend Postgres
optionnel, lisez le guide [Backend Postgres](postgres-backend.md).

## Prérequis

- Node.js 24 ou plus récent (`.nvmrc` épingle la version 24, et l'image Docker
  utilise `node:24-alpine`).
- Pas de base de données de développeur : les suites de tests démarrent de vrais
  serveurs sur des ports locaux éphémères avec des répertoires de données
  temporaires.

## Démarrage rapide

Démo locale dans le navigateur, sans API (le comportement d'origine) :

```sh
npm ci
npm run dev       # http://localhost:5173 avec rechargement à chaud
npm run build     # build de production dans dist/
npm run preview   # servir le build de production localement
npm run lint      # ESLint
npm run format    # Prettier
```

Pile complète :

```sh
npm ci
npm run build
npm run seed:json
DATA_DIR=./data ADMIN_EMAIL=vous@exemple.com ADMIN_PASSWORD='mot de passe local' \
  PORT=8080 npm start
npm run dev            # Vite redirige /api vers localhost:8080
```

`API_ORIGIN` remplace la cible du proxy. Si l'API ne tourne pas, `/api/config`
échoue et le client bascule en mode démo local.

## Tests

La suite utilise le runner de test intégré de Node — aucune dépendance de
framework de test :

```sh
node --test --test-concurrency=2 test/*.test.mjs   # ce que `npm test` exécute
npm test              # toute la suite : authentification et isolation par espace
                      # de travail, membership, vie privée, sauvegardes, épingles de
                      # docs OIDC, migrations…
npm run test:privacy  # matrice de vie privée (phase 3) seulement
```

Les suites démarrent `server.js` sur un port local éphémère avec un `DATA_DIR`
temporaire ; elles exigent Node 24 (pour `node:sqlite`), pas de base de données
de développeur et pas de `dist/` construit.

La suite navigateur exige d'abord un build de production et Chromium :

```sh
npm run build
npx playwright install chromium   # ajoutez --with-deps sur un hôte Linux neuf
npm run e2e
```

## Intégration continue

La CI (`.github/workflows/ci.yml`) exécute trois jobs :

- **build** — lint, vérification du format, build, puis toute la suite `npm test`.
- **e2e** — build, installation de Chromium, exécution de `npm run e2e` ;
  les traces Playwright sont publiées en cas d'échec.
- **docker-build** — construit l'image, démarre un conteneur jetable à partir
  d'elle, et vérifie que le morceau de catalogue français est servi avec du
  contenu français — l'image livrée est ainsi prouvée porter le catalogue
  français.
