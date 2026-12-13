# Récapitulatif des tests — PromptPack

## Vue d'ensemble

| Couche | Nombre de fichiers | Nombre de tests | Framework |
|--------|-------------------|-----------------|-----------|
| Backend (Java) | 11 | ~60 | JUnit 5 + Spring Boot Test (MockMvc) |
| Frontend (Angular) | 1 | 2 | Jasmine / Karma |
| Script manuel (Python) | 1 | 1 scénario E2E | `requests` |

Base de test : **H2 en mémoire** (`jdbc:h2:mem:testdb`), profil `test`, MCP désactivé (sauf `McpServerTest` qui le réactive explicitement).

---

## Nature des tests : intégration, pas unitaires isolés

Tous les tests backend utilisent `@SpringBootTest` + `@AutoConfigureMockMvc` : ils chargent **tout le contexte Spring** (vraie base H2, vrais services, vrais repositories). Aucun mock. Ce sont donc des **tests d'intégration**, pas des tests de modules isolés.

### Interactions entre modules explicitement testées

| Test | Modules impliqués | Ce qui est vérifié |
|------|-------------------|--------------------|
| `PackDeletionClearsNotificationLinksTest` | **pack → notification** | Supprimer un pack nettoie l'`actionUrl` des notifications pointant vers lui, sans supprimer la notification ni altérer le compteur de non-lues |
| `AdminReviewReplyControllerTest.adminCanReplyAndAuthorIsNotified` | **review → notification** | Quand l'admin répond à un avis, l'auteur reçoit une notification de type `REVIEW_REPLY` |
| `ReplyIsNotReviewTest` | **review-comment → review stats** | Une réponse à un avis ne compte pas dans la note moyenne / le nombre d'avis, et n'empêche pas son auteur de publier son propre avis |
| `OrderControllerTest.payThenListAndDownload` | **order → pack** | Après paiement d'une commande, le téléchargement du pack concerné est autorisé |
| `McpServerTest.buyPackThenMyPacksThenDownload` | **mcp → order → pack** | Cycle complet via MCP : `buy_pack` → `my_packs` → `download_pack` |
| `MessageControllerTest.conversationsListAndUnreadCount` | **messaging entre 2 users** | Les conversations agrègent les messages des deux côtés avec le bon compteur de non-lus |

### Limites de couverture

- **Pas de scénario long multi-modules** (ex: achat → avis → réponse admin → notification → messagerie enchaînés)
- **Pas de test de cascade de suppression** (ex: supprimer un utilisateur → que deviennent ses avis, commandes, messages, notifications ?)
- **Frontend** : seulement 2 tests cosmétiques, aucune couverture des appels API réels

---

## Backend — Tests par domaine

### 1. Démarrage de l'application
**`PromptPackApplicationTests.java`**
- `contextLoads` — vérifie que le contexte Spring démarre sans erreur.

### 2. Authentification (`auth/`)
**`AuthControllerTest.java`** — 6 tests

| Test | Description |
|------|-------------|
| `registerReturnsToken` | Inscription réussie → retourne un token JWT, email, rôle USER |
| `registerDuplicateEmailReturns409` | Email déjà utilisé → 409 Conflict |
| `registerInvalidEmailReturns400` | Email malformé → 400 Bad Request |
| `loginReturnsToken` | Connexion avec bons identifiants → token JWT |
| `loginWrongPasswordReturns401` | Mauvais mot de passe → 401 Unauthorized |
| `protectedEndpointWithoutTokenReturns401` | Endpoint protégé sans token → 401 |

### 3. Packs (`pack/`)
**`PackControllerTest.java`** — 8 tests

| Test | Description |
|------|-------------|
| `listReturnsSeededPacks` | Liste les 6 packs seedés, `contentPath` non exposé |
| `listFiltersByQuery` | Filtre par query (`sql` → 1 résultat) |
| `listFiltersByTag` | Filtre par tag (`java` → ≥2 résultats) |
| `listSortsByPriceAscending` | Tri par prix croissant → premier = 0.0 |
| `detailReturnsPack` | Détail d'un pack connu, sans `contentPath` |
| `detailUnknownSlugReturns404` | Slug inconnu → 404 |
| `adminEndpointForbiddenForUser` | USER ne peut pas créer de pack (403) |
| `adminCanCreatePack` | ADMIN crée un pack → 201 Created |
| `adminCreateDuplicateSlugReturns409` | Slug dupliqué → 409 |

**`PackDeletionClearsNotificationLinksTest.java`** — 1 test

| Test | Description |
|------|-------------|
| `deletingPackClearsActionUrlButKeepsNotificationAndUnreadCount` | Suppression d'un pack nettoie l'`actionUrl` des notifications liées mais conserve la notification et le compteur de non-lues |

### 4. Commandes (`order/`)
**`OrderControllerTest.java`** — 9 tests

| Test | Description |
|------|-------------|
| `createOrderFromCart` | Création depuis `packSlugs`, total = 15.90, 2 items |
| `createOrderWithUnknownPackReturns404` | Pack inconnu → 404 |
| `payThenListAndDownload` | Paiement → PAID, double paiement → 409, historique, téléchargement autorisé |
| `downloadWithoutPurchaseReturns403` | Téléchargement sans achat → 403 |
| `cannotAccessSomeoneElseOrder` | Bob ne voit pas la commande d'Alice (404, pas de fuite) |
| `createOrderWithQuantities` | Forme `items` avec quantités, total = Σ prix × qté |
| `createOrderMergesDuplicateSlugs` | Slugs dupliqués fusionnés (2+3=5 × 9.90 = 49.50) |
| `createOrderRejectsInvalidQuantities` | Quantité 0 ou >10 → 400 |
| `createOrderRejectsBothOrNeitherForm` | Les deux formes ou aucune → 400 |
| `oldFormStillWorksWithQuantityOne` | Ancienne forme `packSlugs` = quantité 1 |

### 5. Avis (`review/`)
**`ReviewControllerTest.java`** — 10 tests

| Test | Description |
|------|-------------|
| `createReviewWithoutAuthReturns401` | Sans token → 401 |
| `createReviewWithoutPurchaseReturns403` | Sans achat du pack → 403 |
| `createReviewWithPurchaseReturns200` | Avec achat → 200, retourne rating, comment, authorName |
| `createReviewWithInvalidRatingReturns400` | Rating 0 → 400 |
| `createReviewWithRatingAbove5Returns400` | Rating 6 → 400 |
| `createDuplicateReviewReturns409` | Deuxième avis sur le même pack → 409 |
| `listReviewsReturnsEmptyForNewPack` | Pack sans avis → liste vide |
| `listReviewsReturnsReviews` | Liste paginée avec contenu |
| `createReviewWithUnknownPackReturns404` | Pack inconnu → 404 |
| `createReviewWithNullRatingReturns400` | Rating null → 400 |
| `listReviewsForUnknownPackReturns404` | Pack inconnu → 404 |

**`ReplyIsNotReviewTest.java`** — 1 test

| Test | Description |
|------|-------------|
| `replyDoesNotCountAsReviewAndDoesNotBlockOwnReview` | Une réponse (ReviewComment) ne compte pas comme avis, n'empêche pas l'auteur de la réponse de publier son propre avis, la note moyenne évolue correctement |

**`AdminReviewReplyControllerTest.java`** — 14 tests

| Test | Description |
|------|-------------|
| `anonymousCannotListReviews` | Anonyme → 401 |
| `anonymousCannotReply` | Anonyme → 401 |
| `userCannotReply` | USER → 403 |
| `adminCanReplyAndAuthorIsNotified` | ADMIN répond → 200 + notification créée pour l'auteur |
| `postAliasAlsoWorks` | Alias POST fonctionne aussi |
| `blankReplyReturns400` | Réponse vide ou espaces → 400 |
| `tooLongReplyReturns400` | Réponse > 1000 caractères → 400 |
| `replyToUnknownReviewReturns404` | Avis inconnu → 404 |
| `adminCanUpdateReplyWithoutDuplicateNotification` | Mise à jour de réponse → pas de notification dupliquée |
| `adminCanDeleteReply` | Suppression de réponse → 204, champs nullifiés |
| `deleteReplyOnUnknownReviewReturns404` | Avis inconnu → 404 |
| `unansweredFilter` | Filtre `unanswered=true/false` |
| `maxRatingFilter` | Filtre `maxRating=3` |
| `packIdFilter` | Filtre par `packId` |
| `paginationAndDefaultSortByDateDesc` | Pagination + tri par date desc + header `X-Total-Count` |
| `sortByRatingAsc` | Tri par rating croissant |

### 6. Administration (`admin/`)
**`AdminControllerTest.java`** — 7 tests

| Test | Description |
|------|-------------|
| `adminCanListAllOrders` | ADMIN voit toutes les commandes |
| `userCannotAccessAdminOrders` | USER → 403 |
| `anonymousCannotAccessAdminOrders` | Anonyme → 401 |
| `adminCanListAllReviews` | ADMIN voit tous les avis |
| `adminCanDeleteAnyReview` | ADMIN supprime un avis → 204 |
| `userCannotAccessAdminReviews` | USER → 403 |
| `adminDeleteNonExistentReviewReturns404` | Avis inexistant → 404 |

**`AdminStatsControllerTest.java`** — 10 tests

| Test | Description |
|------|-------------|
| `adminCanAccessStatsWith30dPeriod` | Stats période 30 jours |
| `adminCanAccessStatsWith7dPeriod` | Stats période 7 jours |
| `adminCanAccessStatsWith12mPeriod` | Stats période 12 mois |
| `adminCanAccessStatsWithDefaultPeriod` | Période par défaut = 30d |
| `anonymousCannotAccessStats` | Anonyme → 401 |
| `userCannotAccessStats` | USER → 403 |
| `invalidPeriodReturns400` | Période invalide → 400 |
| `statsOnlyCountPaidOrders` | Seules les commandes PAID sont comptées (3 PAID, 2 PENDING ignorées) |
| `seriesIncludesDaysWithZeroSales` | Les jours sans vente apparaissent avec 0 |
| `topPacksAreSortedBySalesCount` | Top packs triés par nombre de ventes |

### 7. Messagerie (`messaging/`)
**`MessageControllerTest.java`** — 10 tests

| Test | Description |
|------|-------------|
| `sendByUserId` | Envoi par `recipientUserId` → 200 |
| `legacyEmailFormRejected` | Forme `recipientEmail` rejetée → 400 |
| `selfMessageRejected` | Message à soi-même → 400 |
| `unknownRecipientReturns404` | Destinataire inconnu → 404 |
| `conversationsListAndUnreadCount` | Liste des conversations avec compteur non lus, tri par dernier message, pas d'email exposé |
| `threadIsChronologicalAndMarksAsRead` | Fil chronologique, marque comme lu après lecture |
| `usersOnlySeeTheirOwnThreads` | Carol ne voit pas les échanges Alice-Bob |
| `blockingWorksBothDirections` | Blocage bidirectionnel + déblocage |
| `rateLimitReturns429` | >20 messages → 429 Too Many Requests |
| `adminHasNoAccessToMessagesContent` | ADMIN n'a pas accès au contenu des messages des autres |
| `publicReviewExposesAuthorIdAndName` | Avis public expose `authorId`/`authorName`, pas d'email |

### 8. Serveur MCP (`mcp/`)
**`McpServerTest.java`** — 7 tests (MCP réactivé via properties)

| Test | Description |
|------|-------------|
| `initializeReturnsServerInfo` | Handshake `initialize` → serverInfo + session ID |
| `mcpEndpointRequiresAuthentication` | Sans token → 401 |
| `toolsListContainsAllFiveTools` | `tools/list` retourne les 5 outils (search_packs, get_pack, buy_pack, download_pack, my_packs) |
| `searchPacksReturnsCatalog` | `search_packs` retourne le catalogue |
| `getPackReturnsDetail` | `get_pack` retourne le détail |
| `buyPackThenMyPacksThenDownload` | Cycle complet : achat → my_packs → téléchargement |
| `downloadPackWithoutPurchaseReturnsError` | Téléchargement sans achat → erreur dans la réponse |

---

## Frontend — Tests Angular

**`app/front/src/app/app.spec.ts`** — 2 tests

| Test | Description |
|------|-------------|
| `should create the app` | Le composant racine s'instancie correctement |
| `should render title` | Le titre "Hello, front" est rendu dans le `<h1>` |

---

## Script de test manuel (E2E)

**`test_delete_review.py`** — 1 scénario

| Étape | Action |
|-------|--------|
| 1 | Inscription d'un utilisateur de test |
| 2 | Achat du pack `skill-revue-code` |
| 3 | Paiement de la commande |
| 4 | Création d'un avis (4★) |
| 5 | Liste des avis avant suppression |
| 6 | Suppression de l'avis via `DELETE` |
| 7 | Liste des avis après suppression (vérification) |

---

## Configuration de test

- **Base de données** : H2 en mémoire (`jdbc:h2:mem:testdb`), `ddl-auto=create-drop`
- **Profil** : `test`
- **JWT** : secret partagé avec dev, expiration 24h
- **MCP** : désactivé par défaut (`spring.ai.mcp.server.enabled=false`), réactivé uniquement dans `McpServerTest`
- **Stockage packs** : répertoire `packs-test`
- **Transactions** : chaque test est `@Transactional` (rollback automatique)
