# FleetTrackPRO Frontend — recette Sprint 3

Date du relevé : 24 novembre 2026. Ce document distingue les tests locaux simulés des vérifications sur l’API réelle.

## Exécution et résultats locaux

Commandes exécutées depuis `fleettrack-front` :

```text
npm run lint                 OK
npm run build                OK — Vite a produit dist/
npm run test:integration     OK — 9 fichiers, 22 tests
```

Les tests MSW utilisent un DOM jsdom et les providers/outils de test du projet. Ils couvrent :

- kilométrage d’arrivée inférieur ou égal au départ : aucune soumission, focus sur la première erreur;
- erreurs de validation serveur : valeurs conservées et erreur associée au champ;
- succès serveur : reset du relevé avec la valeur confirmée;
- changement de trajet : formulaire réinitialisé par son identifiant;
- normalisation 400, 401, 403, 409, 429 et lecture de `Retry-After`;
- suppression du cache de la session quittée sans effacer le cache d’un autre compte.
- trajet chauffeur lu puis clôturé via la page et affiché avec les valeurs serveur après invalidation/relecture;
- création pneu sur camion avec relecture ciblée, filtre de criticité persistant dans l’URL et densité Redux conservée entre vues;
- quatre cartes analytics indépendantes, nouvel essai limité à la carte en erreur et attente `Retry-After` après 429;
- mesure React Profiler du même clic d’aide : liste memoized avec données/callback stables = 0 commit de la liste; désactiver un à la fois `useMemo`, `useCallback` ou `memo` = 1 commit observé dans le DOM de test.

Ces tests n’appellent pas un backend réel et ne démontrent pas l’authentification réelle, les autorisations côté serveur ou l’ouverture d’un ordre PDF signé. La comparaison Profiler mesure les commits de la liste pour ce scénario contrôlé; elle ne prétend pas démontrer un gain de temps sur toutes les tailles de flotte.

## Smoke test API réel déjà observé

Le backend local a été démarré pendant l’audit. Résultats sans bearer token :

| Requête | Résultat observé | Ce que ça prouve |
| --- | --- | --- |
| `GET /` | 200 | serveur HTTP répond |
| `GET /api-docs/` | 200 | documentation Swagger servie |
| `GET /api/chauffeurs`, `/camions`, `/trajets` | 401 | ces routes exigent une session |
| route mission PDF sans token | 401 | la route refuse la requête anonyme |
| `GET /api/maintenance/alertes` sans token | 401 | la route refuse la requête anonyme |
| `GET /api/v2/analytics/tires/health-matrix` sans token | 200 avec matrice vide | endpoint répond, mais contrôle d’accès backend absent lors du smoke test |

Le dernier résultat constitue un écart sécurité à corriger dans le backend. Aucun changement backend n’a été effectué dans cette livraison frontend.

## Plan de recette manuelle

Utiliser une base de test et deux comptes de démonstration autorisés fournis par le responsable du backend. Ne pas utiliser des comptes ou données de production.

### Admin

1. Se connecter, vérifier l’espace Admin et les routes protégées.
2. Charger les chauffeurs, camions, remorques et pneus; essayer recherche, détail, création/modification/archive avec données de test.
3. Affecter un pneu à un camion et vérifier la réponse réelle du serveur.
4. Ouvrir Maintenance, filtrer par texte et sévérité, relancer les alertes.
5. Ouvrir Analyses : confirmer la matrice pneus réelle et consigner le statut HTTP des autres cartes et du rapport v1.
6. Créer un trajet de test avec chauffeur et véhicules disponibles; vérifier les états métier.

### Chauffeur

1. Se connecter avec le compte chauffeur assigné et confirmer qu’il ne voit que ses trajets.
2. Démarrer un trajet avec le kilométrage de départ attendu.
3. Saisir une arrivée égale ou plus petite : l’API ne doit pas être appelée et le focus doit aller au champ fautif.
4. Soumettre une arrivée valide et du carburant; vérifier que les erreurs serveur gardent les valeurs.
5. Demander l’ordre de mission par le bouton, vérifier le PDF dans le navigateur, puis répéter avec un lien temporaire expiré.

### Sécurité, isolation et clavier

1. Dans deux sessions successives, charger des trajets sous deux comptes : aucune donnée de la première session ne doit réapparaître après logout/login.
2. Vérifier 401 (retour connexion), 403, 409 et 429 avec `Retry-After` depuis l’API ou l’environnement de test.
3. Naviguer uniquement au clavier : liens, champs, erreurs, boutons, filtres et cartes avec retry doivent être atteignables et lisibles.
4. Vérifier les états loading, vide, erreur, données précédentes et reprise ciblée de chaque carte d’analyse.

## Écarts backend/recette à documenter

- Contrat audité absent : rapports v1, éco-performance, financier/ESG, utilisation/immobilisation et gestion des règles de maintenance. Les écrans signalent l’indisponibilité au lieu de fabriquer un résultat.
- Endpoint matrice pneus répondu 200 sans authentification lors du smoke test; ajouter l’authentification/autorisation backend avant déploiement.
- La recette authentifiée réelle exige des comptes, des données de test et un accès à l’API; aucun credential n’est stocké ou inclus ici.
- La navigation PDF directe utilise le lien temporaire retourné. Le renouvellement se fait en relançant la demande; le contrat observé ne documente pas un endpoint distinct de refresh.
