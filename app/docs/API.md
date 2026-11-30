# PromptPack — Documentation API

Base URL : `http://localhost:8080`

Toutes les routes (sauf `/api/auth/**` et `/error`) nécessitent un header :
```
Authorization: Bearer <token JWT>
```
Obtenu via `POST /api/auth/login` ou `POST /api/auth/register`.

---

## Auth

| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | `/api/auth/register` | Inscription `{email, password}` → `{token, email, role}` | Non |
| POST | `/api/auth/login` | Connexion `{email, password}` → `{token, email, role}` | Non |

## Packs (public, auth requise)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/packs?query=&tag=&sort=` | Catalogue. `sort`: `recent`, `prix_asc`, `prix_desc`, `note`, `populaire` |
| GET | `/api/packs/tags` | Liste de tous les tags |
| GET | `/api/packs/{slug}` | Fiche détaillée (description, prix, note moyenne, avis) |
| GET | `/api/packs/{slug}/download` | Télécharge le contenu markdown (achat PAID requis) |

## Avis (reviews)

| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | `/api/packs/{slug}/reviews` | Créer un avis `{rating: 1-5, comment?}` (achat requis, 1 avis/pack/user) | Oui |
| GET | `/api/packs/{slug}/reviews?page=&size=` | Liste paginée des avis |
| GET | `/api/packs/{slug}/reviews/all` | Tous les avis (sans pagination) |
| PUT | `/api/packs/{slug}/reviews/{id}` | Modifier son avis `{rating, comment?}` | Oui (propriétaire) |
| DELETE | `/api/packs/{slug}/reviews/{id}` | Supprimer son avis (+ commentaires + likes) | Oui (propriétaire) |

## Likes sur avis

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/packs/{slug}/reviews/{reviewId}/like` | Toggle like → `{reviewId, likeCount, likedByCurrentUser}` |
| GET | `/api/packs/{slug}/reviews/{reviewId}/like` | Statut like courant |

## Commentaires sur avis

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/packs/{slug}/reviews/{reviewId}/comments` | Ajouter un commentaire `{content}` |
| GET | `/api/packs/{slug}/reviews/{reviewId}/comments` | Lister les commentaires |
| GET | `/api/packs/{slug}/reviews/{reviewId}/comments/count` | Nombre de commentaires |
| DELETE | `/api/packs/{slug}/reviews/{reviewId}/comments/{commentId}` | Supprimer son commentaire |

## Commandes

| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | `/api/orders` | Créer `{packSlugs: [...]}` → commande PENDING | Oui |
| POST | `/api/orders/{id}/pay` | Payer (fictif) → commande PAID | Oui (propriétaire) |
| GET | `/api/orders` | Historique des commandes | Oui |
| GET | `/api/orders/{id}` | Détail d'une commande | Oui (propriétaire) |
| GET | `/api/orders/has-purchased?slug=` | Vérifier si un pack a été acheté | Oui |

## Messages privés

| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | `/api/messages` | Envoyer `{recipientEmail, content}` | Oui |
| GET | `/api/messages/inbox` | Boîte de réception | Oui |
| GET | `/api/messages/sent` | Messages envoyés | Oui |
| GET | `/api/messages/unread/count` | Nombre de non lus | Oui |
| GET | `/api/messages/unread/has` | A-t-on des non lus ? | Oui |
| PUT | `/api/messages/{id}/read` | Marquer comme lu | Oui |
| DELETE | `/api/messages/{id}` | Supprimer un message | Oui |

## Admin (rôle ADMIN requis)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/admin/packs` | Liste tous les packs (avec contentPath) |
| POST | `/api/admin/packs` | Créer un pack |
| PUT | `/api/admin/packs/{id}` | Modifier un pack |
| DELETE | `/api/admin/packs/{id}` | Supprimer un pack |
| GET | `/api/admin/orders` | Toutes les commandes (avec email client) |
| GET | `/api/admin/reviews` | Tous les avis (modération) |
| DELETE | `/api/admin/reviews/{id}` | Supprimer n'importe quel avis |

---

## MCP (Model Context Protocol)

Endpoint : `POST /mcp` — Streamable-HTTP, nécessite `Authorization: Bearer <token>`.

### Outils exposés

| Outil | Arguments | Description |
|-------|-----------|-------------|
| `search_packs` | `query`, `tag`, `sort` | Recherche dans le catalogue → liste JSON de packs |
| `get_pack` | `slug` | Fiche détaillée d'un pack (avec avis) |
| `buy_pack` | `slug` | Achète un pack (commande PAID immédiate) |
| `download_pack` | `slug` | Télécharge le contenu markdown (achat requis) |
| `my_packs` | — | Liste les packs achetés par l'utilisateur |

### Exemple de session MCP

```bash
# 1. Obtenir un token
TOKEN=$(curl -s -X POST localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"agent@mcp.com","password":"password123"}' | jq -r .token)

# 2. Initialize → récupère le Mcp-Session-Id dans les headers de réponse
curl -D headers.txt -X POST localhost:8080/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"agent","version":"1.0"}}}'

SID=$(grep -i mcp-session-id headers.txt | awk '{print $2}' | tr -d '\r')

# 3. Appeler un outil
curl -X POST localhost:8080/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H "Mcp-Session-Id: $SID" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_packs","arguments":{"query":"","tag":"","sort":"recent"}}}'
```
