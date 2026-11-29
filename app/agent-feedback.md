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

### Phase 2 — Catalogue

### Phase 3 — Panier & commandes

### Phase 4 — Avis

### Phase 5 — MCP

### Phase 6 — Admin & polish
