---
title: Notes de déploiement PWA
section: developer-guide
order: 13
lang: fr
slug: deploy-pwa
---

<!-- Dérivé de docs/DEPLOY.md §18 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Notes de déploiement PWA

projects-studio embarque un manifeste d’application web et s’installe comme application
autonome sur les navigateurs Chromium (Chrome/Edge de bureau, Chrome Android). Cette
page documente la posture de déploiement et ses contraintes — il n’y a pas de service
worker personnalisé au-delà du service worker push existant, et c’est délibéré.

## Déploiement réservé à la racine du domaine

Le `start_url`, le `scope` et le `id` du manifeste sont tous figés à `/`. L’application
doit être servie à la racine du domaine. Déployer sous un sous-chemin (par exemple
`https://example.com/projects-studio/`) brisera l’installabilité : les chemins du
manifeste sont absolus et le service worker s’enregistre uniquement à la portée
racine. Les déploiements multi-locataires à la `/w/:slug` sont hors de la portée du
manifeste par conception — voir le relevé des décisions de jalon pour la rationale.

## Limitations iOS

Safari sur iOS ne déclenche jamais `beforeinstallprompt`, donc aucune invite
d’installation ou bannière n’y apparaît. L’installation est manuelle : Partager →
Ajouter à l’écran d’accueil. Une fois lancée depuis l’écran d’accueil, l’application
tourne en mode autonome, qui n’a **pas de bouton retour** — c’est une posture
documentée et acceptée, pas un bug. Attendez-vous à ce que les utilisateurs naviguent
avec les contrôles de l’application uniquement.

## Strictement en ligne / pas de cache

L’application exige la connectivité. Il n’y a **aucun cache hors ligne** — c’est une
décision de jalon, pas un oubli : aucun gestionnaire cache-d’abord, aucune page de
secours hors ligne, aucun second service worker. Si le réseau tombe, l’application est
indisponible comme n’importe quelle page web ordinaire.

## Pourquoi pas de service worker personnalisé

Le service worker push existant (`public/sw.js`, enregistré à la portée racine et servi
sans cache) satisfait déjà les critères d’installabilité de Chromium. Chrome a retiré
l’exigence de gestionnaire fetch pour l’installabilité en Chrome 108 (mobile) et 112
(bureau), donc un service worker « installation » séparé n’ajouterait rien sinon du
risque. Par conséquent, `public/sw.js` est épinglé par `test/sw-contract.test.mjs`
(haché de contenu sha256 + épingles structurelles) : **toute différence sur ce fichier
est un événement STOP-et-justifiez** — mettez à jour l’épingle seulement après avoir
documenté pourquoi le changement est nécessaire.

## Diagnostic Lighthouse

Pour vérifier l’installabilité d’un déploiement, lancez Lighthouse (Chrome DevTools →
Lighthouse → catégorie « PWA ») sur l’URL racine déployée. Si l’audit d’installabilité
échoue, vérifiez dans l’ordre : le manifeste (`manifest.webmanifest`) est servi avec le
type MIME `application/manifest+json` et des en-têtes no-cache ; toutes les icônes du
manifeste se résolvent sur le réseau (200, pas de 404) ; et le service worker
s’enregistre avec succès à la portée racine (`/sw.js`, no-cache). Corrigez celui des
trois qui échoue — le code de l’application lui-même ne requiert aucun changement.

Pour l’expérience d’installation côté utilisateur (bannière d’installation, flux des
navigateurs), voir [Installer comme application (PWA)](pwa-install.md) dans le Guide
utilisateur.
