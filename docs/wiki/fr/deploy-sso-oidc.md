---
title: SSO / OIDC (guide opérateur trois modes)
section: developer-guide
order: 3
lang: fr
slug: deploy-sso-oidc
---

<!-- Dérivé de docs/DEPLOY.md §5 (SSO, surface opérateur OIDC, mapping de groupes Entra) ; la version canonique s’y trouve, toute divergence est un défaut de cette page. -->

# SSO / OIDC (guide opérateur trois modes)

L’application peut déléguer la connexion à un tenant Microsoft Entra (Azure AD) **ou
tout fournisseur OIDC standard** via OpenID Connect. Les utilisateurs cliquent alors sur **Continue with Microsoft** (Entra) ou sur le **Continuer avec SSO** neutre et localisé (tout fournisseur générique) sur la
page de connexion et toute surface d’invitation ; le bouton n’apparaît que lorsque la
configuration serveur ci-dessous est complète — rien n’est rendu depuis une supposition
côté client. Cette divulgation de mode vit dans la documentation et le log de boot
uniquement — jamais dans l’interface.

![La carte de connexion avec le bouton Microsoft, avec deux annotations numérotées](assets/deploy-sso-oidc.png)

1. **Continuer avec Microsoft** — la porte SSO. Elle n’est rendue que lorsque
   `OIDC_ENABLED` et un sélecteur d’identité complet sont présents ; une
   configuration partielle laisse la page exactement telle qu’elle était.
2. **Se connecter** — la porte mot de passe. Sous `OIDC_SSO_ONLY=true` elle
   disparaît entièrement, avec les champs au-dessus, et le bouton Microsoft
   devient le seul moyen d’entrer.

## Choisir un mode

L’authentification au token endpoint s’exécute dans exactement un des trois modes
mutuellement exclusifs, résolu une seule fois au boot depuis l’environnement (`oidc.js`
`readConfig()` — résolu et figé au boot ; tout changement exige un redémarrage) :

- **`pkce` — le défaut documenté pour les auto-hébergeurs.** Aucun identifiant : pas de
  secret, pas de certificat, rien à faire tourner ni à fuiter. L’application Entra est
  enregistrée comme client public et l’allowlist des URIs de redirection devient la
  frontière de sécurité principale.
  ⚠️ **Avertissement tenant réel (confirmé en direct, 2026-12-01) :** pkce-only n’est
  **pas garanti de fonctionner sur chaque tenant Entra**. Certains tenants rejettent la
  redemption sans identifiant avec `AADSTS7000218` même avec *Allow public client flows*
  = Yes — p. ex. quand l’URI de redirection est enregistrée sous la plateforme **Web**
  (ce qui force la redemption confidentielle ; les URIs `https://` personnalisées ne
  peuvent pas passer sur la plateforme Mobile/desktop), ou quand la politique du tenant
  exige simplement un identifiant. Les logs de connexion Entra peuvent encore enregistrer
  la branche interactive comme un succès pendant que le POST de token échoue. **Si
  7000218 persiste après avoir vérifié le toggle, revenez au mode `secret` ou `cert`** —
  les deux envoient un identifiant et ne sont pas affectés. Les garanties invariantes de
  pkce (aucune matière d’identifiant, verifier neuf à chaque tentative) restent
  entièrement testées contre l’IdP mock, indépendamment.
- **`secret`** — pour les déploiements confidential-client qui préfèrent un secret client.
- **`cert`** — pour les déploiements dont la politique de sécurité impose des identifiants
  par certificat (`private_key_jwt` : Projects Studio signe l’assertion client avec la clé privée).

La variable d’environnement d’identifiant ne fait que **sélectionner** le mode — elle
n’est jamais requise pour activer le SSO.

## Règle d’activation

Le SSO s’active uniquement quand `OIDC_ENABLED=true` **et** qu’exactement un sélecteur
d’identité est défini — `OIDC_TENANT_ID` (Microsoft Entra) ou `OIDC_ISSUER_URL` (tout
fournisseur OIDC standard). Les deux définis → refus au boot avec une erreur nommée
`oidc:` (fail-closed) ; aucun → SSO désactivé. `OIDC_CLIENT_SECRET` ne fait PAS partie de
l’ensemble d’activation : avec un sélecteur valide seul, l’application tourne en mode
`pkce`. Un sélecteur partiel est traité exactement comme un SSO désactivé — les routes
répondent un 404 simple et ne révèlent rien (fail-closed, no-oracle). `OIDC_CLIENT_ID`
est requis dans tous les modes.

## Validation au boot (fail-closed)

Une configuration ambiguë arrête le boot avec une erreur nommée `oidc:` avant que le
moindre trafic soit servi — le log de boot est la surface de validation :

- `OIDC_CLIENT_SECRET` et `OIDC_CLIENT_CERT` tous deux définis → `oidc: ambiguous config — …
  exactly one credential mode allowed`
- `OIDC_CLIENT_CERT` défini sans `OIDC_CLIENT_KEY` → `oidc: ambiguous config — … the
  client-assertion pair is incomplete`
- une variable inline et sa variante `_FILE` toutes deux définies → `oidc: ambiguous config — … exactly
  one credential source allowed`
- un fichier de clé `_FILE` non owner-only (mode 0600), une cible `_FILE` illisible ou
  vide, ou une paire cert/key invalide (certificat expiré, clé non RSA ou <2048 bits,
  cert/key incompatibles) → refusé avec une raison nommée ; le boot sort
- `OIDC_ENABLED=true` avec un `APP_URL` vide → refus au boot avec une erreur nommée
  `oidc:` citant `OIDC_ENABLED` et `APP_URL` (exit 1, avant que le moindre trafic soit
  servi) : le `redirect_uri` OIDC est construit à partir d’`APP_URL`, qui doit donc
  être non vide ; le callback à enregistrer à l’IdP est la chaîne exacte
  `${APP_URL}/api/auth/oidc/callback`

## Enregistrement de l’application dans le portail Azure (commun à chaque mode)

Entra admin center → Applications → App registrations → New registration :

1. Nommez l’application, choisissez _Accounts in this organizational directory only_
   (tenant unique).
2. Plateforme **Web**, URI de redirection : `https://<your-host>/api/auth/oidc/callback`
   — ce chemin exact, HTTPS, sans slash final. Quand `APP_URL` est défini, l’URI de
   redirection à enregistrer est la chaîne exacte `${APP_URL}/api/auth/oidc/callback` ;
   `APP_URL` est obligatoire dès que le SSO OIDC est activé (le boot refuse de démarrer
   sans elle). **Remarque :** la plateforme Web est la
   seule qui accepte une URI `https://` personnalisée (Mobile/desktop la rejette) — voir
   l’avertissement pkce ci-dessus pour ce que cela implique sur les tenants stricts.
3. Copiez le Directory (tenant) ID et l’Application (client) ID de la page d’aperçu dans
   `OIDC_TENANT_ID` / `OIDC_CLIENT_ID`.

Puis l’étape propre au mode :

**Mode pkce :** App registration → Authentication → **Allow public client flows** =
**Yes**. Avec un client public il n’y a pas de secret partagé à protéger, donc
**l’allowlist des URIs de redirection est la frontière principale** — enregistrez
uniquement l’URL de callback exacte ci-dessus et supprimez toute URI de redirection
inutilisée. Ne posez aucune variable d’identifiant dans `.env`.

**Mode secret :** Certificates & secrets → New client secret → copiez la **valeur** (pas
le secret ID) dans `OIDC_CLIENT_SECRET`.

**Mode cert :** Certificates & secrets → Certificates → Upload certificate :
téléversez la **partie publique** du certificat (.cer). La clé privée ne quitte jamais le
serveur — elle voyage dans `OIDC_CLIENT_KEY` (ou `OIDC_CLIENT_KEY_FILE`, qui doit être
owner-only 0600). Projects Studio envoie le thumbprint de l’assertion comme `x5t#S256` (le SHA-256
du DER du certificat) et exige une clé RSA d’au moins 2048 bits dont le digest SPKI
correspond au certificat — la validation au boot ci-dessus refuse tout le reste. Posez
`OIDC_CLIENT_CERT` et `OIDC_CLIENT_KEY` dans `.env`.

## Toutes les variables opérateur `OIDC_*`

Défauts vérifiés contre `oidc.js` `readConfig()` ; la configuration est figée au boot —
tout changement exige un redémarrage du conteneur :

| Variable | Modes | Default | Effect |
|----------|-------|---------|--------|
| `OIDC_ENABLED` | all | `false` | Master switch: `false` → SSO off, routes answer 404 |
| `OIDC_TENANT_ID` | Entra selector | — (one selector required) | Entra tenant GUID; the Entra selector. Exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL` is required — both → boot refusal, neither → SSO off (no-oracle) |
| `OIDC_ISSUER_URL` | generic selector | — (one selector required) | Generic issuer URL; the generic selector. Set **or** `OIDC_TENANT_ID`, never both (both → boot refusal) |
| `OIDC_CLIENT_ID` | all | — (required) | Application (client) ID; missing → SSO off (no-oracle) |
| `OIDC_CLIENT_SECRET` (+`_FILE`) | selects `secret` | — | Presence (trimmed non-empty) → mode `secret`; inline + `_FILE` both set → boot refusal |
| `OIDC_CLIENT_CERT` (+`_FILE`) | selects `cert` | — | Presence → mode `cert`; requires `OIDC_CLIENT_KEY` or boot refusal. `\n` escapes in single-line values are un-escaped for PEM convenience |
| `OIDC_CLIENT_KEY` (+`_FILE`) | `cert` only | — | RSA ≥2048 private key, must pair with the cert (SPKI digest); `_FILE` must be owner-only 0600; invisible (ignored) in `secret`/`pkce` modes |
| `OIDC_SSO_ONLY` | all | `false` | `true` → password sign-in path closed (`/api/auth/login` answers 404); reversible |
| `OIDC_SCOPES` | all | `openid profile email` | Overrides the requested scope string |
| `OIDC_TRUST_TENANT_EMAIL` | Entra only | `false` | `true` → pinned-tenant members substitute for `email_verified` (see the Entra linking policy); ignored in generic mode |

## Fournisseurs OIDC génériques (Google, Okta, Keycloak, Authentik)

Définissez exactement un sélecteur d’identité : `OIDC_ISSUER_URL` est le sélecteur de
tout fournisseur non-Entra. Le libellé du bouton s’adapte au fournisseur : les
fournisseurs génériques affichent le **Continuer avec SSO** neutre et localisé avec une
icône de clé (Entra conserve **Continuer avec Microsoft**) — piloté par l’enum
`oidcIdp` figé au boot depuis `/api/config` ; la divulgation de mode elle-même reste
dans la documentation et le log de boot uniquement.

- **Liaison littérale de la claim.** L’id_token doit porter `email_verified` comme
  booléen JSON `true` ; absent, `false`, la chaîne `"true"` ou `1` ne lient ni ne
  provisionnent jamais. Réparez-le à l’IdP.
- **`OIDC_TRUST_TENANT_EMAIL` n’a aucun effet** en mode générique — c’est un flag
  Entra uniquement.
- **Les groupes résolvent UNMAPPED :** le mapping groupe-à-espace de travail reste
  Entra uniquement en v3.18. La passe de mapping est conditionnée à l’énumération de
  l’IdP configuré (`idp === 'entra'`), jamais à la forme des claims — des claims
  génériques en forme de GUID ne peuvent jamais accorder d’accès (Phase 142).
- **La table AADSTS est Entra uniquement ;** un fournisseur générique ne surface aucun
  détail IdP.

Les recettes canoniques par fournisseur (type de client, URI de redirection, issuer, mode
et le mapping `email_verified` d’Authentik) vivent dans `docs/DEPLOY.md` → `Generic OIDC
providers` → les titres `##### Google`, `##### Okta`, `##### Keycloak` et
`##### Authentik`.

## Pourquoi PKCE toujours

Projects Studio envoie le `code_verifier` PKCE à chaque échange de token dans les trois modes — ce
n’est pas un quatrième mode mais une couche constante : le mode `pkce` ne porte que le
verifier, tandis que les modes `secret` et `cert` ajoutent leur identifiant par-dessus.
Un verifier neuf est généré à chaque tentative de connexion (challenge S256), ce qui
protège le code d’autorisation même s’il est intercepté — l’alignement est RFC 9700 et le
brouillon OAuth 2.1, qui exigent PKCE pour les clients authorization-code. Microsoft
recommande PKCE même quand un secret client est utilisé ; Projects Studio ne l’éteint tout
simplement jamais.

## État de flux mono-processus (limitation multi-instance)

L’état de flux OIDC est en mémoire par processus — l’état de flux de connexion est en
mémoire et mono-processus par conception (un opérateur peut le confirmer depuis la ligne
`oidc:` du boot). Les déploiements multi-instances (répliques derrière un load balancer)
doivent épingler le flux de connexion de chaque utilisateur à une seule instance — sticky
sessions ou une stratégie d’état partagé — sinon un callback qui atterrit sur une instance
différente de celle qui a émis la connexion (ou un redémarrage en cours de connexion)
échoue avec une redirection d’erreur générique vers `/login?sso=error`.

## Mode SSO uniquement (`OIDC_SSO_ONLY=true`)

Le chemin de connexion par mot de passe est fermé — `/api/auth/login` répond un 404 simple
sans explication, et la page de connexion ne montre que le bouton Microsoft. Les endpoints
2FA, logout et sessions continuent de fonctionner. Le mode est entièrement **réversible** :
videz `OIDC_SSO_ONLY` et redémarrez ; chaque compte garde son identifiant de mot de passe
intact et la connexion par mot de passe reprend sans perte de données.

Après le redémarrage du conteneur, faites une vraie connexion avec un compte d’IdP
comme test de fumée — l’aller-retour authorize → IdP → callback est la seule
vérification impossible sans le fournisseur réel.

## Politique de liaison — e-mail vérifié requis

Le SSO ne lie un compte existant, ne provisionne un nouveau (JIT) ou n’auto-accepte une
invitation en attente que si le token IdP porte `email_verified: true`. Fail closed : les
tokens sans e-mail vérifié reçoivent l’erreur SSO générique — aucun compte n’est créé,
lié ou réconcilié. Une fois une identité liée, les connexions suivantes résolvent vers le
même compte sans revérifier la claim.

**Tenants Azure AD work/school :** leurs tokens omettent couramment `email_verified`
entièrement, ce qui bloque fail-closed la liaison ET le provisioning JIT pour les vrais
membres du tenant. Posez `OIDC_TRUST_TENANT_EMAIL=true` pour substituer l’épinglage du
tenant à la claim : la substitution s’applique aux **seuls membres du tenant épinglé**
(le `tid` du token correspond à votre `OIDC_TENANT_ID` configuré, forme non invitée) et
couvre la liaison de compte comme le provisioning JIT.

**Exception des invités :** les comptes invités (Microsoft `acct=1`) et les identités
d’IdP externes (claim `idp` présente et différente de votre issuer) exigent
**toujours** la claim littérale `email_verified: true` — le flag ne s’applique jamais à
eux. Réparez les invités à l’IdP en vérifiant leur e-mail, pas avec la configuration de
l’application.

## Diagnostiquer un échange en échec

Projects Studio ne expose **aucun** détail d’erreur IdP nulle part — chaque échec converge vers le
marqueur générique `/login?sso=error` et l’interface ne montre que
« Sign-in with Microsoft failed ». Les codes AADSTS ci-dessous n’apparaissent donc que
côté IdP / dans les logs serveur ; cherchez-en un (avec son trace/correlation ID) à
`https://login.microsoftonline.com/error?code=<code>`. Sémantique selon la référence
officielle des codes d’erreur de Microsoft Learn ; ordonnés par point d’échec (boot →
échange → liaison).

| Symptom | Cause | Fix |
|---------|-------|-----|
| Boot refuses to start with `oidc: ambiguous config — …` | Two credential modes at once (`SECRET` + `CERT`), `CERT` without `KEY`, or an inline var + its `_FILE` both set | Keep exactly one credential mode in `.env`, restart |
| AADSTS7000218 — request body must contain `client_assertion` or `client_secret`, in `pkce` mode | The Entra app registration is not a public client — Entra expects a credential Projects Studio deliberately does not send (mode mismatch) | Set **Allow public client flows** = Yes on the app registration |
| AADSTS700025 — client is public, so neither `client_assertion` nor `client_secret` should be presented | A public client is presenting a credential: a stale `OIDC_CLIENT_SECRET` still set in `pkce` mode, or the wrong public-client setting in `secret` mode | Remove the stale credential from `.env` and restart, or fix the Entra public-client setting |
| AADSTS50148 — `code_verifier` doesn’t match `code_challenge` (PKCE) | PKCE mismatch — this should never occur with Projects Studio’s freshly generated S256 pair | Treat as a bug symptom: file an issue with the trace ID |
| AADSTS7000215 — invalid client secret provided | The wrong secret **value** was copied (copying the Secret-ID instead of the value is the classic error) | Copy the secret’s **value** into `OIDC_CLIENT_SECRET`, restart |
| AADSTS7000222 — the provided client secret keys are expired | The Entra client secret expired | Rotate the secret (runbook below) |
| AADSTS700027 — client assertion failed signature validation | `cert` mode: the assertion signature is invalid — cert/key mismatch or the wrong certificate uploaded to Entra | Verify the uploaded Entra certificate is the pair of the key in `OIDC_CLIENT_KEY`, restart |
| « Sign-in with Microsoft failed » (erreur générique) pour un utilisateur du tenant réel | Le token Azure AD work/school omet `email_verified` | Posez `OIDC_TRUST_TENANT_EMAIL=true` (tenant épinglé, non invité) |
| La connexion d’un invité échoue avec l’erreur générique | Les invités/identités d’IdP externes exigent toujours la claim littérale `email_verified: true` | Vérifiez l’e-mail de l’invité à l’IdP — le flag ne couvre pas les invités |
| Toujours en échec avec le flag activé | Épinglage issuer/tenant incohérent (`tid` ≠ `OIDC_TENANT_ID`, ou claim `idp` externe de forme invitée) | Vérifiez que `OIDC_TENANT_ID` correspond au `tid` du token ; assurez-vous qu’aucune claim `idp` ne rend l’identité de forme invitée |
| Un utilisateur échoue là où un autre réussit | Azure AD omet la claim optionnelle `email` pour le token de cet utilisateur, la liaison `email_verified` échoue fail-closed | Portail Azure → App registration → Token configuration → Add optional claim → `email` |

**AADSTS7000218 peut survivre au toggle.** La ligne ci-dessus dit de mettre **Allow
public client flows** = Yes, et cela ne suffit parfois pas. Quand l’URI de redirection
est enregistrée sous la plateforme **Web**, Entra traite la redemption comme
confidentielle quel que soit le toggle, et sa branche interactive logue encore
« success » pendant que le POST de token échoue. Constaté en direct le 2026-12-01 : le
callback a loggé `AADSTS7000218 (invalid_client)` alors que le toggle était déjà activé.

Si le toggle est déjà Yes et que vous voyez toujours 7000218 :

1. Rouvrez Authentication et vérifiez que le toggle a bien été enregistré.
2. Laissez quelques minutes à la propagation.
3. S’il persiste, le tenant impose la redemption confidentielle pour cette application —
   revenez au mode `secret` ou `cert`, qui envoient un identifiant et ne sont pas
   affectés.

Le format d’échange pkce est lui-même épinglé octet par octet et vérifié contre un IdP
mock : l’échec est côté environnement, pas un bug de Projects Studio.

## Rotation des identifiants

La configuration est figée au boot — chaque changement ci-dessous exige un redémarrage
du conteneur (`docker compose up -d`), et Entra autorise les identifiants superposés
pendant la fenêtre, si bien que la rotation est sans interruption de service dans cet
ordre.

### Rotation du secret

1. Dans Entra (Certificates & secrets → New client secret), créez un nouveau secret et
   copiez sa **valeur**.
2. Mettez à jour `OIDC_CLIENT_SECRET` dans `.env` et redémarrez le conteneur.
3. Seulement après une vraie connexion réussie, supprimez l’ancien secret dans Entra
   (ou laissez-le expirer).

Entra accepte les deux secrets pendant la superposition et Projects Studio n’utilise que
celui de `.env`, si bien que les utilisateurs ne subissent aucune interruption.

### Rotation du certificat

1. Générez une nouvelle paire cert/key RSA ≥2048 et téléversez la partie publique du
   nouveau certificat dans Entra.
2. Mettez à jour `OIDC_CLIENT_CERT` / `OIDC_CLIENT_KEY` (ou leurs chemins `_FILE`) et
   redémarrez.
3. Après une vraie connexion réussie, supprimez l’ancien certificat dans Entra.

Projects Studio valide la nouvelle paire au boot, si bien qu’une mauvaise paire refuse
le boot plutôt que de causer une panne en journée.

### Mode pkce

Rien à faire tourner — c’est tout l’intérêt du défaut.

## Liste de contrôle smoke-test

D’une configuration vide à une connexion fonctionnelle :

1. `cp .env.example .env` (ou éditez votre `.env` existant) et remplissez un sélecteur
   d’identité (`OIDC_TENANT_ID` ou `OIDC_ISSUER_URL`) et `OIDC_CLIENT_ID` ; posez
   `OIDC_ENABLED=true`. Ajoutez
   l’identifiant du mode choisi (`OIDC_CLIENT_SECRET`, ou `OIDC_CLIENT_CERT` +
   `OIDC_CLIENT_KEY`) — ou laissez toutes les variables d’identifiant non définies pour
   le mode `pkce`. Laissez `OIDC_SSO_ONLY=false` pour le premier test afin que la
   connexion par mot de passe reste un recours.
2. Dans la console de votre fournisseur d’identité, assurez-vous que l’URI de
   redirection `https://<your-host>/api/auth/oidc/callback` est enregistrée.
3. Rebuild et redémarrage — l’image doit contenir le nouveau module `oidc.js` :

   ```sh
   docker compose up -d --build
   ```

4. Vérifications avant connexion :
   - `docker compose logs projects` — le serveur doit booter **sans**
     `ERR_MODULE_NOT_FOUND` pour `oidc.js` (cette erreur signifie que l’image d’exécution
     précède le correctif ou que le cache de build est périmé :
     `docker compose build --no-cache projects`).
   - `curl -s https://<your-host>/api/config | grep oidc` — doit montrer
     `"oidcEnabled":true`.
5. Ouvrez `https://<your-host>/login` — le bouton **Continuer avec SSO** doit être
   visible. Cliquez-le : vous devriez être redirigé vers la page de connexion de votre
   fournisseur d’identité, vous connecter avec un compte d’IdP et revenir dans
   l’application connecté.
6. Contrôle négatif : avec `OIDC_ENABLED=false` (ou le sélecteur d’identité vide —
   `OIDC_TENANT_ID` pour Entra, `OIDC_ISSUER_URL` sinon), le bouton doit disparaître et
   `/api/auth/oidc/start` doit répondre 404 après un redémarrage.

## Mapping de groupes Entra

Le mapping groupe-à-espace de travail se configure **dans l’application**, pas via des
variables d’environnement : les opérateurs gèrent la table de mapping sur la page
**/governance**. Chaque ligne lie un groupe Entra à un espace de travail et un rôle. La
validation à l’enregistrement refuse les GUID malformés, les IDs d’espace de travail
inconnus et les tokens de rôle invalides avec une erreur à clé — rien de semi-valide
n’atteint jamais la base de données.

**Prérequis de claim ApplicationGroup.** Le côté Entra doit être configuré avant que le
moindre mapping puisse correspondre :

- Posez la propriété de manifest `groupMembershipClaims` à `"ApplicationGroup"`
  (Entra admin center → App registrations → votre app → Manifest). Dans ce mode, la claim
  `groups` ne porte que les groupes explicitement assignés à l’application (Enterprise
  applications → votre app → Users and groups → Add user/group).
- La claim arrive en **GUID d’Object-ID**. L’application apparie les mappings par GUID,
  jamais par le nom d’affichage du groupe — un label d’affichage est opaque et n’est
  jamais deviné côté client.
- **Copiez le GUID du groupe pour le formulaire de mapping :** Entra admin center →
  Identity → Groups → votre groupe → Overview → copiez **Object ID**. Ce GUID est
  exactement la valeur à coller dans le formulaire de mapping de /governance.
- L’appartenance ApplicationGroup est **directe** : la claim liste les groupes assignés à
  l’application, sans résolution d’imbrication côté app. Un utilisateur membre d’un groupe
  contenant un groupe assigné n’hérite pas du mapping. Si vous voulez l’appartenance
  transitive, l’alternative est `groupMembershipClaims = "SecurityGroup"` — mais elle
  émet tous les groupes de l’utilisateur et rend la limite d’overage ci-dessous bien plus
  facile à atteindre.

**Quand la claim de groupes est trop grande (overage).** Un token porte au plus ~200 GUID
de groupes. Au-delà, Microsoft Entra omet entièrement la claim `groups` et la remplace par
un pointeur d’overage `_claim_names`. L’application le détecte et traite la connexion
comme **non mappée** : aucun octroi, aucune suppression, la connexion réussit, et un
avertissement est loggé. L’utilisateur garde les adhésions et rôles qu’il avait déjà.

Résoudre l’overage côté serveur exige un fallback Microsoft Graph (`getMemberObjects` via
client-credentials). Une recette existe dans `.planning/research/STACK.md` (§ claims
ingestion / overage) ; elle est **documentaire uniquement** — le fallback n’est pas
implémenté, et le mode ApplicationGroup est la posture recommandée précisément parce
qu’il contourne la limite.

**Mappings morts — runbook.** Un mapping devient mort quand le groupe Entra visé est
supprimé, ou quand l’ID d’espace de travail ciblé disparaît. Les lignes mortes ne cassent
pas la connexion ; elles apparaissent à deux endroits :

1. La page **/governance** montre une section d’avertissement listant chaque mapping mort
   (la section disparaît entièrement quand il n’y en a aucun).
2. Le log de boot imprime un avertissement nommant les mêmes lignes.

La carte d’avertissement est d’affichage seul. Le nettoyage se fait là où vivent les
mappings : ouvrez l’éditeur de mapping de groupe sur /governance et supprimez la ligne
morte, ou repointez-la vers le bon espace de travail si la cible a simplement déménagé.

**Anciennes URL après renommage de slug.** Renommer le slug d’un espace de travail
(page gouvernance → edit → save ; un changement de slug est destructif et exige une
confirmation explicite) change son URL. L’ancienne adresse
`https://<host>/w/<old-slug>` répond alors **404 définitivement — aucune redirection**.
Les utilisateurs rejoignent l’espace de travail renommé via le nouveau slug, que chaque
opérateur peut consulter sur la page /governance. Favoris et liens vers l’ancien slug
restent morts par conception ; rien n’est rendu depuis une supposition côté client sur
l’endroit où l’ancien slug « voulait » aller.
