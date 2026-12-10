# Tests automatiques NEXORA (aucune publication)

Les tests sont installés sur la branche de développement `develop-ai-core`.
Le workflow `.github/workflows/nexora-tests.yml` est conçu pour se lancer lors des modifications du code de développement, à condition que GitHub Actions soit autorisé sur le dépôt.

## Ce qui est testé
- `node --test` : tests de logique du moteur et du contrôle des droits (avec adaptateurs simulés).
- `@playwright/test` : navigateur Chromium sur PC et écran Android émulé, réponses du modèle simulées, refus d'actions, liens réels entre les pages, mise en page.
- Serveur local Python sur `127.0.0.1:4179` créé uniquement pour les tests. Aucun site n'est déployé.
- Les dépendances Supabase externes sont bloquées par les tests navigateur : **ils ne testent pas de vraie connexion Supabase**.
- Aucun mot de passe, jeton secret ou véritable dossier client n'est utilisé.
- `@playwright/test` est fixé en version `1.65.2`. Le workflow installe sans enregistrer de lockfile dans le dépôt ; ajouter un `package-lock.json` versionné lors d'une prochaine mise à niveau contrôlée.

## Étapes de contrôle
1. Code source récupéré sur la branche `develop-ai-core`.
2. Tests unitaires Node.
3. Téléchargement de Chromium.
4. Tests des pages sur deux tailles d'écran.
5. Rapport d'erreur GitHub Actions si échec.

Les tests sont **déclarés** et pas automatiquement considérés « réussis » avant lecture de la preuve d'exécution GitHub Actions.

## Exécution sur un PC de développement
Installer Node.js 22, Python 3, puis depuis la racine du projet :
```bash
npm install
npx playwright install chromium
npm run test:unit
npm run test:browser
```

Pour des tests serveur/BDD authentifiés de bout en bout, il faudra un environnement isolé, deux comptes d'essai légitimes et des procédures de création/nettoyage. Ne pas détourner les comptes réels.
