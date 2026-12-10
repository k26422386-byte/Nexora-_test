# NEXORA — état du module multi-entreprises (10 décembre 2026)

## Réalisé sur Supabase
Projet : `dwgnlhralcunrgcvipgc`.

Migrations exécutées : `nexora_multi_company_isolation_v1`, puis `nexora_fix_company_policy_recursion`.

Quatre tables ajoutées :
- `public.nexora_companies` : entreprise, nom, identifiant du propriétaire ;
- `public.nexora_company_members` : utilisateur / entreprise, rôle, statut ;
- `public.nexora_company_leads` : prospect propre à une entreprise ;
- `public.nexora_action_approvals` : approbations réservées au futur serveur (aucune permission de lecture ou écriture attribuée au navigateur).

RLS activée sur toutes ces tables. Les 6 tables préexistantes sont restées intactes.

## Tests exécutés
Tests SQL dans `BEGIN ... ROLLBACK`, avec deux identités d'utilisateurs existantes simulées comme rôle `authenticated`.
Résultat :
- A voit 1 prospect de A, 0 de B ;
- B voit 1 prospect de B, 0 de A ;
- A modifie 0 prospect de B ;
- après ROLLBACK, 0 entreprise, 0 adhésion, 0 prospect et 0 approbation fictifs persistés ;
- 3 comptes et 3 profils existants conservés.

## Limites
- Ces tests simulent les claims JWT côté SQL : ce ne sont pas encore des tests HTTP/REST avec deux navigateurs et deux connexions réelles.
- `nexora_companies` est consultable uniquement par le propriétaire dans cette version afin d'éviter une récursion RLS ; la consultation des détails par agents devra être ajoutée via une règle non récursive revue.
- Les rôles admin/agent/viewer sont déclarés mais l'invitation et l'administration des membres ne sont pas encore implémentées. Seule la création de sa propre adhésion propriétaire est autorisée par le navigateur.
- Les tables `nexora_agent_items` et `nexora_business` restent basées sur `user_id`, pas encore sur `company_id`. Aucune migration forcée n'a été effectuée.
- La table `nexora_action_approvals` a RLS sans politique, intentionnellement inaccessible via le client.
- Alerte Supabase restante : protection contre les mots de passe compromis désactivée.
- Les tests de `ai-core/tenant-gateway.test.mjs` ne sont pas encore confirmés comme exécutés.

## Prochaine étape
Connecter les endpoints serveur aux membres de l'entreprise et créer un test bout-en-bout avec de vraies sessions Supabase, en conservant Jarvis et le chatbot isolés.
