# NEXORA AI Core — chantier de développement

Objectif : une couche d'orchestration **indépendante de GPT/ChatGPT**.

## Architecture
- `core.mjs` : interface du modèle, séparation visiteur / équipe, validation des actions.
- `demo-model.mjs` : adaptateur local déterministe **sans IA générative** ni facturation.
- `core.test.mjs` : vérifications de base exécutables avec Node.js.

## Exécuter les tests
```sh
node --test ai-core/core.test.mjs
```

## Sécurité et limites
Le code est un prototype de logique métier **non raccordé** à l'application actuelle.
Les rôles, identifiants d'entreprise et autorisations ne doivent JAMAIS être considérés comme fiables lorsqu'ils proviennent du navigateur. En production, ils seront déterminés côté serveur à partir d'une session vérifiée ; les données devront être filtrées par entreprise et par utilisateur (RLS + autorisation serveur).
La valeur `approved` représente uniquement une intention pour le prototype : elle ne constitue pas une approbation authentifiée. Aucune action à effet externe n'est exécutée.
Le chatbot public n'obtient que des connaissances publiques, les outils internes doivent rester privés.
Aucune clé secrète ne doit être placée dans le HTML ou le dépôt.
L'adaptateur du modèle peut ensuite être remplacé par un modèle ouvert auto-hébergé. Les coûts d'hébergement et licences devront être évalués.
