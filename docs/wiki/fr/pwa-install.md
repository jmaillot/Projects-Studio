---
title: Installer comme application (PWA)
section: user-guide
order: 13
lang: fr
slug: pwa-install
---

# Installer comme application (PWA)

Projects Studio est une application web installable (PWA) : une fois
installée, elle s’ouvre dans sa propre fenêtre, sans l’habillage du
navigateur, et apparaît dans votre lanceur d’applications et votre
sélecteur de tâches comme une application native.

## La bannière d’installation

Sur un navigateur Chromium (Chrome, Edge, Brave), quand le navigateur juge
l’application installable, une bannière glisse :

> Installez l’application pour un accès en un geste — **Installer
> l’application**

Cliquez sur **Installer l’application** et confirmez l’invite du navigateur.
Le navigateur ne propose l’installation qu’une fois par chargement de page :
la bannière n’est donc pas insistante, et la fermer avec le ✕ la tient à
l’écart pendant 14 jours sur cet appareil.

## iOS et Safari

Safari n’affiche pas de bannière d’installation. À la place : ouvrez le menu
Partager et choisissez **Sur l’écran d’accueil** — l’astuce que Projects
Studio affiche sur iOS.

## Autres navigateurs

- **Firefox (bureau)** : utilisez l’entrée « Installer l’application web » /
  « Installer ce site comme application » du navigateur quand elle existe.
- **Android (Chrome)** : menu → **Ajouter à l’écran d’accueil** →
  **Installer**.

## Après l’installation

- Lancez Projects Studio depuis le lanceur / le dock — il s’ouvre dans sa
  propre fenêtre en mode d’affichage autonome.
- Les notifications push web continuent de fonctionner dans l’application
  installée ; gérez-les dans **Paramètres → Notifications → Notifications
  push**.
- L’application est toujours servie par votre serveur — connectez-vous avec
  le même compte et tout se synchronise.

La désinstallation fonctionne comme pour toute application : désinstallez
depuis le lanceur, ou sur iOS appuyez longuement sur l’icône et supprimez.
