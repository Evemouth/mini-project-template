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
| POST | `/api/orders` | Créer une commande PENDING. Deux corps acceptés (exactement un des deux, sinon 400) : ancien `{packSlugs: ["a","b"]}` (quantité 1 par slug) ou nouveau `{items: [{slug, quantity}]}` avec `1 ≤ quantity ≤ 10` (les slugs dupliqués sont fusionnés). `total = Σ prix_unitaire × quantité` | Oui |
| POST | `/api/orders/{id}/pay` | Payer (fictif) → commande PAID | Oui (propriétaire) |
| GET | `/api/orders` | Historique des commandes | Oui |
| GET | `/api/orders/{id}` | Détail d'une commande | Oui (propriétaire) |
| GET | `/api/orders/has-purchased?slug=` | Vérifier si un pack a été acheté | Oui |

Chaque ligne de commande (`items[]` dans `OrderView` et `AdminOrderView`) expose désormais :
`{id, packSlug, packName, prix, quantity, subtotal}` où `prix` est le **prix unitaire** snapshot et `subtotal = prix × quantity`.

## Messages privés

| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | `/api/messages` | Envoyer `{recipientUserId, content}` (content 1–2000, seule forme acceptée depuis M3). Auto-message → 400, destinataire inconnu → 404, blocage → 403, > 20 msg/min → 429 | Oui |
| GET | `/api/messages/conversations` | Conversations de l'utilisateur : autre participant en `{otherUserId, otherUserName}` (jamais d'email), aperçu du dernier message, date, `unreadCount`, `blocked`. Tri par dernier message | Oui |
| GET | `/api/messages/conversations/{userId}` | Fil complet avec cet utilisateur, ordre chrono, marques les reçus comme lus. Uniquement ses propres échanges | Oui |
| POST | `/api/messages/block/{userId}` | Bloquer un utilisateur (envoi refusé dans les deux sens) | Oui |
| DELETE | `/api/messages/block/{userId}` | Débloquer | Oui |
| GET | `/api/messages/inbox` | Boîte de réception (historique, par email) | Oui |
| GET | `/api/messages/sent` | Messages envoyés | Oui |
| GET | `/api/messages/unread/count` | Nombre de non lus | Oui |
| GET | `/api/messages/unread/has` | A-t-on des non lus ? | Oui |
| PUT | `/api/messages/{id}/read` | Marquer comme lu | Oui |
| DELETE | `/api/messages/{id}` | Supprimer un message | Oui |

> Messagerie **privée entre clients** : aucune route `/api/admin/**` ne lit ou liste les messages ;
> chaque utilisateur ne voit que les siens (filtrés par l'email du JWT).

Avis publics (`ReviewView`) et réponses (`ReviewCommentView`) : exposent uniquement `authorId` (id public)
et `authorName` (partie avant le @) — **jamais d'email**. Les réponses à un avis ne comptent pas dans la
note moyenne ni le nombre d'avis, et n'empêchent pas leur auteur de publier son propre avis.
`AdminReviewView` (admin) conserve l'email de l'auteur.

## Notifications (auth requise)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/notifications?page=&size=` | Liste paginée de SES notifications |
| GET | `/api/notifications/unread` | Non lues seules |
| GET | `/api/notifications/count-unread` | Compteur de non lues (cloche) |
| PUT | `/api/notifications/{id}/read` | Marquer une notification lue |
| PUT | `/api/notifications/mark-all-read` | Tout marquer lu |
| DELETE | `/api/notifications/{id}` | Supprimer une notification |

Champ `actionUrl` : lien de redirection au clic. Il vaut **`null`** quand l'entité liée a été
supprimée (ex. pack supprimé par l'admin via `DELETE /api/admin/packs/{id}`) : aucune
notification ne pointe vers un lien cassé, et la notification reste comptabilisée dans le
compteur de non lues.

## Admin (rôle ADMIN requis)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/admin/packs` | Liste tous les packs (avec contentPath) |
| POST | `/api/admin/packs` | Créer un pack |
| PUT | `/api/admin/packs/{id}` | Modifier un pack |
| DELETE | `/api/admin/packs/{id}` | Supprimer un pack (nettoie aussi l'`actionUrl` des notifications pointant vers `/packs/{slug}` : la notification est conservée, le compteur de non lues est inchangé, aucun lien cassé) |
| GET | `/api/admin/orders` | Toutes les commandes (avec email client) |
| GET | `/api/admin/reviews` | Avis avec filtres/pagination (voir détail ci-dessous) |
| PUT | `/api/admin/reviews/{id}/reply` | Répondre à un avis (notifie l'auteur) |
| POST | `/api/admin/reviews/{id}/reply` | Alias de PUT (compat front) |
| DELETE | `/api/admin/reviews/{id}/reply` | Supprimer la réponse admin |
| DELETE | `/api/admin/reviews/{id}` | Supprimer n'importe quel avis |
| GET | `/api/admin/stats?period=7d\|30d\|12m` | **Statistiques dashboard** (voir détail ci-dessous) |

### GET /api/admin/reviews

**Description** : Liste les avis pour la modération admin. Réponse : tableau JSON trié par date décroissante par défaut. Le total avant pagination est exposé dans l'en-tête `X-Total-Count`.

**Paramètres (tous optionnels)** :
- `unanswered=true|false` : `true` = avis sans réponse admin, `false` = avec réponse
- `maxRating` : note maximale incluse (ex: `maxRating=3`)
- `packId` : filtre par pack
- `sort` : `createdAt,desc` (défaut) | `createdAt,asc` | `rating,asc` | `rating,desc`
- `page` (défaut `0`) et `size` (défaut `0` = tout renvoyer) : pagination

**Réponse (200 OK)** : tableau d'objets `{ id, userId, userEmail, packId, packSlug, packName, rating, comment, createdAt, adminReply, adminReplyAt, repliedAt }` (`repliedAt` = alias de `adminReplyAt`). Aucune entité JPA n'est exposée.

### PUT /api/admin/reviews/{id}/reply

**Description** : Ajoute ou modifie la réponse admin à un avis. Si l'avis n'avait pas encore de réponse, une notification de type `REVIEW_REPLY` est créée pour l'auteur de l'avis.

**Corps** :
```json
{ "reply": "Merci pour votre avis !" }
```
- `reply` : texte non vide, max 1000 caractères

**Réponses** : `200 OK` (l'avis mis à jour) · `400 Bad Request` (texte vide ou > 1000 caractères) · `401 Unauthorized` · `403 Forbidden` (rôle non ADMIN) · `404 Not Found` (avis inconnu)

### DELETE /api/admin/reviews/{id}/reply

**Description** : Supprime la réponse admin d'un avis (l'avis est conservé). `204 No Content` · `404 Not Found` (avis inconnu).

### GET /api/admin/stats

**Description** : Récupère les statistiques du dashboard admin avec des données réelles agrégées depuis la base.

**Paramètres** :
- `period` (query param, optionnel, défaut: `30d`) : Période pour les statistiques. Valeurs acceptées : `7d`, `30d`, `12m`.

**Réponse (200 OK)** :
```json
{
  "totalRevenue": 2470,
  "totalOrders": 15,
  "totalUsers": 100,
  "totalPacks": 20,
  "previousPeriod": {
    "revenue": 1800,
    "orders": 10
  },
  "series": [
    {"label": "2026-11-01", "revenue": 500, "orders": 2},
    {"label": "2026-11-02", "revenue": 1000, "orders": 5},
    {"label": "2026-11-03", "revenue": 0, "orders": 0}
  ],
  "topPacks": [
    {"packId": 1, "name": "Skill revue de code", "salesCount": 8, "revenue": 7920},
    {"packId": 2, "name": "Pack prompts emails", "salesCount": 5, "revenue": 2450}
  ]
}
```

**Règles de calcul** :
- `totalRevenue` et `totalOrders` : **uniquement** les commandes avec statut `PAID` sont comptées.
- `series` : Un point par jour pour `7d` et `30d`, un point par mois pour `12m`. Les périodes sans vente apparaissent avec `0`.
- `previousPeriod` : Période de même durée juste avant la période demandée (ex: pour `30d`, `previousPeriod` couvre les 30 jours précédents).
- `topPacks` : Top 5 packs les plus vendus (selon `OrderItem` des commandes `PAID`), triés par nombre de ventes décroissant.

**Erreurs** :
- `401 Unauthorized` : Pas de token JWT
- `403 Forbidden` : Token valide mais rôle `USER` (nécessite `ADMIN`)
- `400 Bad Request` : Paramètre `period` invalide (n'est pas `7d`, `30d` ou `12m`)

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
