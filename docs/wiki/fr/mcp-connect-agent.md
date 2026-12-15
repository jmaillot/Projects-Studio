---
title: MCP — Connecter un agent
section: developer-guide
order: 14
lang: fr
slug: mcp-connect-agent
---

<!-- Dérivé de docs/MCP.md §1–§2 (moitié française) ; le canonique vit là-bas, toute divergence est un défaut de cette page. -->

# MCP — Connecter un agent

Projects Studio embarque un serveur MCP (Model Context Protocol) intégré
pour qu'un agent (OpenCode, Claude Desktop, Cursor…) puisse travailler
sur votre espace de manière programmatique.

- Transport : streamable HTTP, endpoint `https://<domaine>/mcp`
- Zéro dépendance runtime (protocole implémenté à la main dans `mcp.js`)
- Un agent = une clé API = **un espace de travail**
- Audit complet de chaque appel dans le journal d'audit (`mcp.<outil>`)
- Limite : 60 requêtes/minute par clé (HTTP 429 au-delà)
- Limite : 32 sessions MCP actives par clé API (le 33e `initialize` reçoit
  un refus JSON-RPC en HTTP 429 ; fermer une session libère un créneau)
- Limite : 64 clés API actives par compte (la 65e création reçoit un
  `409 tooManyKeys` ; révoquer une clé libère un créneau)

Le manuel complet des commandes vit dans le
[manuel des commandes](mcp-command-manual.md) ; le modèle de données et
les règles de visibilité sont décrits dans
[MCP — Concepts](mcp-concepts.md).

## Créer une clé API

![La section Clés API des paramètres, avec trois annotations numérotées](assets/mcp-connect-agent.png)

1. **Clés API** — sous **Sécurité** dans les paramètres.
2. **Nouvelle clé API** — nommez-la, choisissez l’espace de travail, les permissions et une expiration.
3. **Une clé existante** — seul son préfixe est conservé ; la clé complète n’est affichée qu’une fois, à la création.

1. Connectez-vous à Projects Studio dans le navigateur (login + 2FA).
2. **Paramètres → Clés API** → « Nouvelle clé API ».
3. Renseignez :
   - **Libellé** — ex. « OpenCode — portable » (affiché dans la liste des
     clés) ;
   - **Espace de travail** — la clé n'accédera **qu'à celui-ci**, pour
     toujours ;
   - **Permissions** — `Lecture seule` (les 22 outils de lecture) ou
     `Lecture + écriture` (les 61) ;
   - **Expiration** — 30, 90 ou 365 jours (obligatoire, pas de clé
     permanente).
4. **Copiez la clé immédiatement** : elle n'est affichée qu'une seule
   fois. Le serveur ne stocke que son hash SHA-256 ; une clé perdue se
   remplace.

La clé ressemble à `psk_live_` suivi de 43 caractères aléatoires.

Révoquer une clé (bouton « Révoquer » de la carte) coupe l'accès
immédiatement. Si les permissions d'une clé sont modifiées en base, ses
sessions MCP en cours sont closes (`401 mcpSessionStale`) — le client
refait le handshake.

## Connecter l'agent

### OpenCode

Dans `opencode.json` (global `~/.config/opencode/opencode.json`, ou par
projet) :

```json
{
  "mcp": {
    "projects-studio": {
      "type": "remote",
      "url": "https://votre-domaine.example/mcp",
      "headers": {
        "Authorization": "Bearer psk_live_…"
      }
    }
  }
}
```

### Claude Desktop / Cursor

Ces clients utilisent la même shape `mcpServers` standard :

```json
{
  "mcpServers": {
    "projects-studio": {
      "url": "https://votre-domaine.example/mcp",
      "headers": { "Authorization": "Bearer psk_live_…" }
    }
  }
}
```

Le protocole est le streamable HTTP standard : `initialize` →
`notifications/initialized` → `tools/list` / `tools/call` avec l'en-tête
`mcp-session-id` retourné par `initialize`. Le flux SSE serveur→client
(GET) n'est pas proposé — le serveur ne pousse jamais de message
spontané.

### DeepSeek harness [DSH]

1. Éditez l'endpoint par défaut dans
   `integrations/deepseek-harness/cordis.patch.yml` (ou définissez
   `PRJSTUDIO_MCP_URL` dans l'environnement de lancement).
2. Définissez `PRJSTUDIO_MCP_TOKEN=psk_live_…` dans l'environnement de
   lancement du harness.
3. Installez le bundle :
   `dsh plugin install ./integrations/deepseek-harness`
   (ou Plugins → Install dans l'application, en sélectionnant ce
   dossier).
4. Vérifiez en demandant à l'agent d'appeler
   `mcp__projects-studio__whoami`.

Détails : `integrations/deepseek-harness/README.md` dans le dépôt.

## Étapes suivantes

Une fois connecté, lisez [MCP — Concepts](mcp-concepts.md) pour le
modèle de données et la liaison d'un dossier local à un projet, puis le
[manuel des commandes](mcp-command-manual.md) pour la référence
complète des outils.
