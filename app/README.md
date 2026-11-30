# PromptPack — marketplace de skills & prompts pour agents IA

Le projet consiste à développer une application web de e-commerce.

On demandera à Vibe de construire l'application avec **Angular**, **Spring Boot** et **Java**.

## Concept

**PromptPack** est une boutique en ligne qui vend des **packs de skills et de prompts**
pour agents LLM (fichiers `SKILL.md`, templates de prompts, configurations d'agent,
packs de règles métier). Le client type est un développeur — ou directement un agent IA.

Originalité : en plus de l'interface web, l'application expose un **serveur MCP** qui
permet à un agent d'utiliser la boutique sans navigateur (chercher un pack, l'acheter,
télécharger son contenu). Cela répond au critère "application utilisable par un agent".

## Stack

- **Front** : Angular (catalogue, fiche produit, panier, espace client, back-office admin)
- **Back** : Spring Boot (Java) — API REST + serveur MCP (Spring AI MCP server)
- **Base de données** : PostgreSQL (conteneur Docker local via `docker-compose.yml`, voir ci-dessous)
- **Auth** : JWT (rôles `USER` et `ADMIN`)
- **Paiement** : fictif (validation de commande simulée)
- **Stockage des packs** : fichiers (Markdown/JSON) servis uniquement après achat

## Lancer l'application

Trois terminaux, depuis la racine du repo :

```bash
# 1. Base de données PostgreSQL (localhost:5432)
cd app && docker compose up -d

# 2. Back Spring Boot — API sur http://localhost:8080
cd app/back && ./mvnw spring-boot:run

# 3. Front Angular — UI sur http://localhost:4200
cd app/front && ng serve
```

- Front : http://localhost:4200 (dev server Angular, rechargement à chaud)
- Back : http://localhost:8080 — renvoie 401 tant que la sécurité JWT n'est pas configurée (phase 1), c'est normal
- Arrêter proprement : `docker compose down` dans `app/`, `Ctrl+C` dans les deux autres terminaux

Configuration Spring Boot prévue (`application.properties`) :

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/promptpack
spring.datasource.username=promptpack
spring.datasource.password=promptpack
spring.jpa.hibernate.ddl-auto=update
```

## Fonctionnalités

### Côté humain (interface web Angular)
- Inscription / connexion (JWT)
- Catalogue de packs avec recherche, filtres par tag, tri (prix, date, popularité)
- Fiche produit : description, extrait du contenu, prix, note moyenne, avis
- Panier et passation de commande (paiement fictif)
- Espace client : historique des commandes, liens de téléchargement des packs achetés
- Avis et notes sur les packs achetés
- Back-office admin : CRUD des packs, gestion des commandes, modération des avis

### Côté agent (serveur MCP)
Le serveur MCP (Streamable-HTTP) est exposé sur **`POST /mcp`** et nécessite un JWT (header `Authorization: Bearer <token>`).

Outils exposés :
- `search_packs(query, tag, sort)` — rechercher dans le catalogue (retourne liste JSON de packs)
- `get_pack(slug)` — fiche détaillée d'un pack (description, prix, note, avis)
- `buy_pack(slug)` — acheter un pack (crée une commande et la marque PAID — paiement fictif)
- `download_pack(slug)` — télécharger le contenu markdown du pack (achat PAID requis)
- `my_packs()` — lister les packs déjà achetés par l'utilisateur authentifié

Configuration (`application.properties`) :
```properties
spring.ai.mcp.server.protocol=STREAMABLE
spring.ai.mcp.server.name=promptpack
spring.ai.mcp.server.version=1.0.0
spring.ai.mcp.server.type=SYNC
```

Exemple d'appel avec curl :
```bash
# 1. Obtenir un token
TOKEN=$(curl -s -X POST localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"agent@mcp.com","password":"password123"}' | jq -r .token)

# 2. Initialize (récupère le Mcp-Session-Id dans les headers)
curl -D - -X POST localhost:8080/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"agent","version":"1.0"}}}'

# 3. Lister les outils (avec le session ID)
curl -X POST localhost:8080/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H "Mcp-Session-Id: <session-id>" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

## Modèle de données

- `User` : id, email, passwordHash, role (USER/ADMIN), createdAt
- `Pack` : id, name, slug, description, extrait, prix, tags, fichier de contenu, version, createdAt
- `Order` : id, userId, status (PENDING/PAID), total, createdAt
- `OrderItem` : id, orderId, packId, prixAuMomentDeLAchat
- `Review` : id, packId, userId, note (1-5), commentaire, createdAt
- `Purchase` : accès dérivé (order PAID + item) donnant droit au téléchargement

## API REST (principaux endpoints)

Voir la documentation complète dans **[docs/API.md](docs/API.md)** — tous les endpoints REST (auth, packs, avis, likes, commentaires, commandes, messages, admin) et le serveur MCP y sont documentés avec exemples.

Résumé :
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/packs?query=&tag=&sort=` — catalogue
- `GET /api/packs/{slug}` — fiche produit
- `POST /api/packs/{slug}/reviews` — avis (achat requis)
- `POST /api/orders` — créer une commande depuis le panier
- `GET /api/orders`, `GET /api/orders/{id}` — historique
- `GET /api/packs/{slug}/download` — téléchargement (auth + achat requis)
- Admin : `POST/PUT/DELETE /api/admin/packs`, `GET /api/admin/orders`, `GET/DELETE /api/admin/reviews`
- MCP : `POST /mcp` — 5 outils agent (search_packs, get_pack, buy_pack, download_pack, my_packs)

## Découpage sur les 2 semaines

**Semaine 1**
- Setup projet Angular + Spring Boot, connexion BDD
- Auth JWT (register/login, guards côté front)
- CRUD packs (admin) + catalogue Angular avec recherche/filtres
- Panier côté front

**Semaine 2**
- Commandes, paiement fictif, espace client avec téléchargements
- Avis et notes
- Serveur MCP + outils agent
- Back-office admin complet, polish UI
- Rédaction de `report.md` (retour d'expérience)

## Organisation des commits (~50 commits)

**Règles**
- Convention **Conventional Commits** : `feat(back): ...`, `feat(front): ...`, `fix:`, `docs:`, `chore:`, `build:`, `test:`, `refactor:`
- Un commit = une unité logique petite, qui compile, réversible (pas de "WIP", pas de fichiers mélangés)
- Branches courtes par fonctionnalité (`feat/back-auth`, `feat/front-catalog`...), merge sur `main` ; `main` doit toujours build
- Ne jamais committer de secrets ni le volume Docker (`app_promptpack-data`)

**Découpage prévu**

| Phase | Contenu | ~commits |
|-------|---------|----------|
| 0. Setup | README, docker-compose, init Spring Boot + config datasource, init Angular, .gitignore | 6 |
| 1. Auth | User entity, register, login + JWT, filtre JWT + security config, tests, pages login/register front, guard + interceptor | 8 |
| 2. Catalogue | Pack entity, CRUD admin, liste publique (recherche/filtres/tri), seed data, page catalogue + cartes, barre de recherche, page détail, admin packs | 9 |
| 3. Panier & commandes | Order/OrderItem, création commande (prix figé), paiement fictif, historique + vérification propriétaire, téléchargement si achat, panier front, checkout, page commandes | 9 |
| 4. Avis | Review entity, endpoints (création si achat, liste), note moyenne, form + liste avis front | 5 |
| 5. MCP | dépendance Spring AI MCP, outils `search_packs`/`get_pack`, outils `buy_pack`/`download_pack`/`my_packs`, tests, doc d'usage | 6 |
| 6. Admin & polish | dashboard admin (commandes, modération avis), corrections, style | 5 |
| 7. Docs | doc API, `report.md`, nettoyage final | 3 |

Total : ~51 commits.

## Méthodologie de travail avec l'agent (Vibe)

Le README sert de **contrat/spec vivante** : avant chaque phase, on y précise les endpoints et composants prévus, et l'agent s'y tient.

1. **Une feature = une boucle plan → code → test → commit** : découpage en todos, implémentation par couche (entity → repository → service → controller → test → page front), un commit par couche. Après chaque couche, le back passe `./mvnw test` et le front `ng build` ; on corrige avant d'avancer.
2. **Parallélisation par sous-agents** sur des périmètres disjoints et des branches séparées (back / front / MCP+tests+doc), avec merge coordonné.
3. **Dogfooding du MCP** : dès que le serveur MCP tourne, on l'utilise pour valider le parcours agent (`search_packs` → `buy_pack` → `download_pack`) — test e2e réel et preuve du critère "utilisable par un agent".
4. **Tâches répétitives scriptées** (seed data, fixtures, vérifications) plutôt que faites à la main.
5. **Traçabilité** : sessions courtes et commitées (le hook `events/` enregistre tout).
6. **Ce que l'agent ne fait pas** : générer beaucoup de code d'un coup sans le faire compiler, ignorer les conventions de ce README, avancer sans tests.

Le retour d'expérience sur cette méthodologie (ce qui va / ne va pas) est tenu à jour dans **`agent-feedback.md`** (séparé de `report.md`, qui reste la réflexion personnelle du groupe).
