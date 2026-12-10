# Séparation des entreprises — conception du serveur NEXORA

**Statut : code de conception et tests unitaires, non déployé.** Aucune nouvelle table SQL n'a été créée.

Le fichier `tenant-gateway.mjs` prend trois dépendances : vérification du jeton par le serveur d'authentification, lecture d'une adhésion d'entreprise active **depuis la base de données**, et contrôle des approbations enregistrées.

Les rôles prévus sont owner, admin, agent, viewer. L'identité, le rôle et l'entreprise ne sont jamais déduits des champs fournis par le navigateur.

## Intégration envisagée
1. Ajouter les tables `companies`, `company_members`, `action_approvals`, avec RLS et contrôle de référence. **Ne pas effectuer cette migration avant revue du schéma.**
2. Utiliser un serveur de confiance pour `verifyToken` (vérification Supabase Auth), `getMembership` et `isActionApproved`.
3. Toutes les requêtes sur les prospects doivent filtrer par l'entreprise autorisée, avec vérification indépendante par RLS. Le simple accord côté application n'est pas suffisant.
4. Pour les messages, consommer l'approbation une fois seulement dans la même transaction que la mise en file; gérer l'expiration, éviter les doublons et garder une trace d'audit.
5. Le chatbot public doit passer par des routes *distinctes* avec connaissance publique uniquement et limitations de débit. Aucun rôle interne par défaut.
6. Exécuter les tests : `node --test ai-core/tenant-gateway.test.mjs`. Les tests utilisent des adaptateurs simulés et ne prouvent pas la sécurité de Supabase en production.

## Principes
- Ne jamais inclure de clé `service_role` ou secrète dans le navigateur, le dépôt ou le code partagé.
- Refuser par défaut les utilisateurs inconnus, les membres inactifs et les actions non reconnues.
- Cette passerelle n'effectue **aucune action externe** et ne transmet aucune donnée privée au modèle d'IA.
