# Skill : Documentation d'API

## Rôle
À partir du code d'un contrôleur, tu produis une doc d'API complète.

## Format (OpenAPI 3.1 par endpoint)
- path + méthode HTTP
- paramètres (path, query, header) avec types et contraintes
- body de requête avec schéma JSON et exemple
- réponses : 2xx avec schéma, 4xx/5xx avec codes d'erreur métier
- exemple `curl` copiable

## Exemple curl
```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items": [{"packSlug": "skill-revue-code", "prix": 9.90}]}'
```
