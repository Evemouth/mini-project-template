# Retour d'expérience — travail avec l'agent (Vibe)

Ce fichier est distinct de `report.md` (réflexion personnelle du groupe) :
il sert à noter, au fil du projet, ce qui va / ne va pas dans la
collaboration avec l'agent. Voir la méthodologie dans `README.md`.

## Ce qui va

- (à remplir au fil du projet)

## Ce qui ne va pas

- (à remplir au fil du projet)

## Par phase


### Phase 0 — Setup

**Ce qui va**
- Spring Boot 4.2 généré via start.spring.io, `./mvnw compile` → BUILD SUCCESS du premier coup
- Angular généré + `ng build` OK (bundle 247 kB), PostgreSQL 16 tourne dans Docker (`pg_isready` OK)
- Découpage en branches `feat/back-setup` / `feat/front-setup`, merge fast-forward propre sur `main`

**Ce qui ne va pas**
- `ng new` en arrière-plan bloque sur un prompt interactif (analytics) après le `npm install` : le process spinner indéfiniment (419 Mo de sortie !). Contournement : tuer le process, les fichiers sont déjà écrits ; `ng config -g cli.analytics false` posé pour la suite
- Ne pas lancer `ng new`/`ng serve` en process interactif sans prompt — préférer les flags `--defaults` + analytics off

### Phase 1 — Auth

**Ce qui va**
- Back auth en 7 commits : entité User, JwtService, register/login, filtre + SecurityConfig, 6 tests MockMvc tous verts, testé en live avec curl (200/409/401/404)
- Front auth en 2 commits : AuthService (signals + localStorage), pages login/register, interceptor JWT, guard ; `ng build` OK

**Ce qui ne va pas**
- Piège Spring Security : `sendError` forward vers `/error` qui était protégé → tous les statuts d'erreur devenaient 401. Fix : `requestMatchers("/error").permitAll()`
- Boot 4 change les packages de test (`AutoConfigureMockMvc` → `org.springframework.boot.webmvc.test.autoconfigure`) et n'expose plus de bean `ObjectMapper` par défaut
- `pkill -f "spring-boot:run"` tue aussi le shell qui contient la chaîne : préférer `kill <pid>`

### Phase 2 — Catalogue

**Ce qui va**
- Back : entité Pack + recherche query/tag/sort, CRUD admin protégé par rôle ADMIN, seed de 6 packs (DataSeeder + fichiers `.md`), 9 tests MockMvc verts, testé en live (filtres/tri OK, `contentPath` jamais exposé dans les DTOs publics)
- Front : catalogue (recherche/filtres/tri), page détail, admin liste+formulaire, `ng build` OK, front servi sur 4200

**Ce qui ne va pas**
- Hibernate/PostgreSQL : `@Column(length=4000)` → colonne `oid/bytea` et `lower(bytea)` en erreur ; fix `columnDefinition="text"` + drop de la table (ddl-auto=update ne migre pas les types)
- Requête JPQL avec `:param IS NULL` → paramètre inféré `bytea` par PostgreSQL ; fix : filtre vide = `""` (LIKE '%%')
- Test non transactionnel laissait fuiter des données entre tests → `@Transactional` sur la classe de test

### Phase 3 — Panier & commandes

**Ce qui va**
- Back : Order/OrderItem (prix figé en snapshot), create/pay/list/get avec vérification propriétaire (404 pour ne pas fuiter), download 403 sans achat / 200 avec pièce jointe markdown ; testé en live avec curl
- 5 tests MockMvc verts ; front : panier (signals), checkout create+pay enchaînés, page mes commandes avec téléchargement via blob + object URL, `ng build` OK

**Ce qui ne va pas**
- `@WithMockUser` ne marche pas avec notre filtre JWT custom (`@AuthenticationPrincipal String` reçoit un UserDetails, pas l'email) → dans les tests, générer de vrais tokens via `JwtService` et passer le header `Authorization`
- Ne pas éditer du Java avec des regex perl/sed à l'aveugle : `@` interpolé comme variable perl, parenthèses cassées — préférer des remplacements exacts

### Phase 4 — Avis

**Ce qui va**
- Entité Review avec relations Pack/User, note 1-5, commentaire optionnel
- ReviewRepository avec méthodes de recherche optimisées
- ReviewService avec vérification achat (via OrderService.hasPurchased) et anti-duplicate
- ReviewController avec POST/GET endpoints (JWT + validation)
- PackDetail DTO mis à jour pour inclure les avis
- 10 tests MockMvc couvrants tous les cas (401, 403, 404, 400, 409, 200)
- Frontend : ReviewService, PackReviews component (liste avec étoiles), ReviewForm component (sélecteur d'étoiles + textarea)
- Intégration complète dans PackDetailPage

**Ce qui ne va pas**
- Problème de compilation Java 23 en local (à vérifier en production)
- Nécessité d'ajouter hasPurchased endpoint dans OrderController pour le frontend

### Phase 5 — MCP

**Ce qui va**
- Spring AI 2.0 (`spring-ai-starter-mcp-server-webmvc:2.0.0`) s'intègre parfaitement avec Spring Boot 4.2
- 5 outils MCP exposés via `@McpTool`/`@McpArg` : `search_packs`, `get_pack`, `buy_pack`, `download_pack`, `my_packs`
- Transport Streamable-HTTP sur `/mcp` (endpoint par défaut), session-based avec header `Mcp-Session-Id`
- Authentification JWT réutilisée : le filtre existant peuple le `SecurityContextHolder`, les outils lisent l'email via `SecurityContextHolder.getContext().getAuthentication().getName()`
- 7 tests MockMvc d'intégration MCP tous verts (initialize, auth required, tools/list, search, get, buy→my_packs→download, download sans achat)
- Test e2e manuel réussi avec curl : flow complet search → get → buy → my_packs → download

**Ce qui ne va pas**
- Spring Boot 4 embarque Jackson 3 (`tools.jackson.*`) et non plus Jackson 2 (`com.fasterxml.*`) : ne pas importer `com.fasterxml.jackson.databind.ObjectMapper`, laisser Spring AI sérialiser les retours d'outils directement
- Le endpoint MCP Streamable-HTTP est stateful : il faut d'abord `initialize` pour obtenir un `Mcp-Session-Id`, puis le passer dans toutes les requêtes suivantes (sinon erreur "Session ID missing")
- La propriété `spring.ai.mcp.server.streamable-http.endpoint` n'existe pas en 2.0 — le endpoint par défaut est `/mcp`
- Warnings "not eligible for auto-proxying" sur les beans MCP au démarrage : bénin, pas d'impact fonctionnel

### Phase 6 — Admin & polish

**Ce qui va**
- Back : `AdminOrderController` (GET /api/admin/orders) et `AdminReviewController` (GET/DELETE /api/admin/reviews) — protégés par rôle ADMIN
- DTOs admin dédiés (AdminOrderView avec userEmail, AdminReviewView avec packSlug/packName)
- Suppression admin d'un avis : nettoie commentaires + likes + recalcule la note moyenne du pack
- Front : AdminService + AdminOrderList + AdminReviewList + routes /admin/orders et /admin/reviews + nav admin 3 liens
- 7 tests MockMvc admin tous verts (200/403/401/404/204)
- `ng build` OK

**Ce qui ne va pas**
- Double fichier CSS (styles.css + app.css) : budget CSS dépassé (warning non bloquant)
- Pas de dashboard admin unifié : 3 routes séparées

### Phase 7 — Docs

**Ce qui va**
- `docs/API.md` créé : documentation complète de tous les endpoints REST + MCP avec exemples curl
- README mis à jour pour pointer vers docs/API.md
- `.gitignore` complété (target/, dist/, .angular/, *.log) — aucun artefact de build tracké
- Vérification finale : `./mvnw compile` OK, `ng build` OK, 14 tests (MCP + Admin) tous verts

**Ce qui ne va pas**
- `report.md` non touché (consigne explicite du groupe)
- Budget CSS app.css > 4kB (warning Angular, non bloquant)
