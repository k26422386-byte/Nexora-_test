# NEXORA — lecture multi-entreprises depuis Jarvis, sans déploiement

## Ce qui est préparé
- `tenant-data.ts` expose un gestionnaire de requêtes **lecture seule**.
- `index.ts` prépare une future Edge Function Supabase, **mais rien n'a été déployé**.
- La vérification utilise `supabase.auth.getUser(token)` sur le serveur et une requête `nexora_company_members` avec le JWT de l'utilisateur (RLS).
- L'accès est refusé si l'utilisateur n'est pas membre actif de l'entreprise sélectionnée.
- `read_leads` limite à 30 prospects et ne transmet ni notes ni contacts confidentiels.
- Le rôle viewer peut lire ; aucune modification ou envoi n'est exposé.

## Contraintes et limites de sécurité
- Aucune entreprise ni adhésion n'est encore créée durablement dans Supabase (contrôlé au démarrage).
- Ce module n'est PAS encore raccordé à l'interface Jarvis ; pas de test HTTP réel possible sans sessions distinctes.
- `read_company` retourne `company:null` aux membres qui ne sont pas propriétaires à cause de la politique SQL actuelle. À corriger avant usage.
- Pas de CORS public ni de requête `OPTIONS` : configure une liste stricte d'origines au moment du déploiement.
- Pour les clés Supabase nouvelles générations, vérifier le support `verify_jwt`, conserver la validation `getUser`, et effectuer un test complet avec JWT réels.
- Ne jamais exposer `service_role` ni transmettre le token au fournisseur IA.
- Un endpoint déployé est accessible sur internet, même si l'interface n'est pas publiée : attendre l'autorisation de mise en service.
- Pour ajouter une véritable intelligence générative plus tard, utiliser un adaptateur côté serveur qui respecte les droits et le consentement.

## Test de bout en bout futur
Avec deux comptes authentifiés et deux entreprises persistées, vérifier :
1. A peut lire les prospects de A.
2. A reçoit 403 pour la société B.
3. B peut lire B et reçoit 403 pour A.
4. Aucune lecture sans jeton.
5. Aucun prospect d'autrui n'est renvoyé, même si le demandeur fournit le mauvais companyId.

## Suivi
Prêt à être testé statiquement et localement. Non activé sur Supabase. Aucun paiement et aucun service IA externe.
