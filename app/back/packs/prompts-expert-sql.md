# Pack : Prompts expert SQL

## Prompts inclus
1. **OptimiseCetteRequete** : analyse EXPLAIN, propose index et réécriture
2. **ExpliqueCetteRequete** : explication pas à pas pour débutant
3. **GenereDonneesTest** : génère un jeu de données cohérent pour tester
4. **RequeteWindow** : quand utiliser ROW_NUMBER / RANK / LAG

## Checklist EXPLAIN
- `Seq Scan` sur grosse table → index ?
- `cost=... rows=...` : rows estimées vs réelles (stats à jour ? `ANALYZE`)
- Jointures : ordre des jointures, type de jointure adapté
- `Sort Method: external merge` → mémoire insuffisante, index ?
