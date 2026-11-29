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

## Lancer la base de données

```bash
cd app
docker compose up -d        # PostgreSQL sur localhost:5432
```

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
Outils exposés :
- `search_packs(query, tags)` — rechercher dans le catalogue
- `get_pack(slug)` — fiche détaillée d'un pack
- `buy_pack(slug)` — acheter un pack (crée une commande fictive)
- `download_pack(slug)` — télécharger le contenu du pack (achat requis)
- `my_packs()` — lister les packs déjà achetés

## Modèle de données

- `User` : id, email, passwordHash, role (USER/ADMIN), createdAt
- `Pack` : id, name, slug, description, extrait, prix, tags, fichier de contenu, version, createdAt
- `Order` : id, userId, status (PENDING/PAID), total, createdAt
- `OrderItem` : id, orderId, packId, prixAuMomentDeLAchat
- `Review` : id, packId, userId, note (1-5), commentaire, createdAt
- `Purchase` : accès dérivé (order PAID + item) donnant droit au téléchargement

## API REST (principaux endpoints)

- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/packs?query=&tag=&sort=` — catalogue
- `GET /api/packs/{slug}` — fiche produit
- `POST /api/packs/{slug}/reviews` — avis (achat requis)
- `POST /api/orders` — créer une commande depuis le panier
- `GET /api/orders`, `GET /api/orders/{id}` — historique
- `GET /api/packs/{slug}/download` — téléchargement (auth + achat requis)
- Admin : `POST/PUT/DELETE /api/admin/packs`, `GET /api/admin/orders`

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
