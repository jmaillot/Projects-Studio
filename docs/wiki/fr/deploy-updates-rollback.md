---
title: Mises à jour et retour arrière
section: developer-guide
order: 7
lang: fr
slug: deploy-updates-rollback
---

<!-- Dérivé de docs/DEPLOY.md §10 ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# Mises à jour et retour arrière

Mettre à jour une instance en cours d’exécution, c’est tirer, reconstruire, vérifier —
avec une sauvegarde prise au préalable :

```sh
cd /opt/projects
./backup.sh
git pull
docker compose up -d --build
docker compose ps
curl -fsS https://projects.example.com/api/health
```

Le point de terminaison de santé répond dès que le conteneur est démarré ; consultez le
journal de démarrage pour une vision complète du lancement
(`docker compose logs --tail=40 projects`).

## Retour arrière vers un commit antérieur

```sh
git log --oneline -5
git checkout <previous-sha>
docker compose up -d --build
```

Cela laisse un HEAD détaché ; revenez avec `git switch main` une fois terminé.

Les migrations de base de données sont additives, donc le volume survit aux
reconstructions — mais prenez d’abord la sauvegarde. Voir
[Sauvegardes et restauration](deploy-backups-restore.md) pour le répertoire d’archives
et le manuel de restauration, ainsi que [Limites connues des mises à jour](deploy-troubleshooting-limits.md)
sur la page de diagnostic pour les notes de versions historiques.
