# FleetTrackPRO — Frontend

Interface React/Vite pour l’API FleetTrackPRO. Le versionnement GitHub reste celui du backend; le frontend est livré dans `fleettrack-front` sans release ni tag frontend.

## Démarrage local

Prérequis : Node.js/npm, MongoDB et les dépendances de l’API.

Terminal 1 — API, depuis la racine du dépôt :

```bash
npm install
node server.js
```

L’API écoute par défaut sur `http://localhost:5000`. Configurez son `.env` suivant le README de la racine (MongoDB, Redis et services optionnels selon l’environnement). Ne copiez aucun secret dans le frontend.

Terminal 2 — React :

```bash
cd fleettrack-front
npm install
copy .env.example .env.local
npm run dev
```

Sous macOS/Linux, remplacez `copy` par `cp`. Ouvrez l’adresse Vite affichée (par défaut `http://localhost:5173`). `VITE_API_URL` doit être l’URL de base qui se termine par `/api`; redémarrez Vite après modification.

## Scripts

| Commande | Résultat |
| --- | --- |
| `npm run dev` | serveur de développement Vite |
| `npm run lint` | ESLint |
| `npm run build` | build de production dans `dist/` |
| `npm run test:integration` | Vitest + React Testing Library + MSW en DOM jsdom |
| `npm test` | mêmes tests en mode run |

## Architecture frontend

- `src/routes` protège les espaces ADMIN et CHAUFFEUR et définit les routes React.
- `src/app` contient les providers stables, Redux Toolkit, le QueryClient et les query keys privées.
- Redux contient la préférence d’interface partagée (densité des tableaux). TanStack Query gère les données serveur; les clés privées incluent un scope de session distinct.
- `src/services/api.js` transmet l’AbortSignal, ajoute le bearer token en mémoire, normalise les erreurs HTTP et lit `Retry-After`. Les requêtes ne retentent pas les erreurs 400/401/403/404/409/429.
- À la déconnexion ou au 401, les requêtes de la session sont annulées et son cache est supprimé. Le token n’est pas écrit dans Redux, `localStorage` ou `sessionStorage`.
- Le PDF est demandé uniquement au clic et son URL signée n’est ni conservée dans l’état React ni dans le cache; le navigateur ouvre le lien temporaire directement.

### Répartition d’état

| Donnée | Emplacement | Raison |
| --- | --- | --- |
| Densité des tableaux | Redux UI slice | Préférence partagée entre les écrans |
| Trajets, pneus, alertes, rapports | TanStack Query, clé privée par session | Cache serveur annulable et isolé par compte |
| Formulaires et filtres locaux | état React / `useReducer` | État temporaire propre à l’écran |
| JWT | mémoire de session | Ne pas persister un credential dans le navigateur |
| URL signée PDF | variable locale à la requête puis navigation navigateur | URL temporaire, jamais mise en cache |

`useMemo` calcule les listes filtrées des ressources et alertes. `useCallback` stabilise le callback de sélection des alertes utilisé par la liste memoized. Ces optimisations visent les listes filtrées et les lignes d’alerte, pas tous les composants.

## Contrat observé et couverture

URL effective = `VITE_API_URL` + chemin ci-dessous. Les routes v1 sont définies dans `src/routes`; ordre signé dans `routes/tripRoutesV2.js`. Les rôles sont confirmés dans les middlewares backend. Les shapes de succès indiquées sont les envelopes retournées par les contrôleurs (`data.<ressource>`), sauf indication contraire.

| Méthode et chemin | Accès | Paramètres / corps | Succès observé/documenté | Erreurs et headers |
| --- | --- | --- | --- | --- |
| `POST /api/auth/login` | Public | `{ email, password }` | 200: `{ token, data: { user } }` | 400, 401, 500; JSON |
| `GET /api/chauffeurs` | Admin + JWT | Aucun | 200: `data.chauffeurs[]` | 401, 403, 500 |
| `POST /api/chauffeurs`; `PUT /api/chauffeurs/:id`; `PATCH /api/chauffeurs/:id/suspendre`; `DELETE /api/chauffeurs/:id` | Admin + JWT | Corps selon schéma chauffeur; ID Mongo dans URL | 201/200 avec `data.chauffeur` ou message de confirmation | 400, 401, 403, 404/409 selon opération, 500 |
| `GET/POST /api/camions`; `PUT/DELETE /api/camions/:id` | Admin + JWT | Camion: immatriculation, marque, modèle, kilométrage, statut selon schéma; ID dans URL | Liste `data.camions[]`; création/mise à jour `data.camion`; DELETE archive | 400, 401, 403, 404/409 selon opération, 500 |
| `GET/POST /api/remorques`; `PUT/DELETE /api/remorques/:id` | Admin + JWT | Remorque: immatriculation, type, capacité et statut selon schéma | Liste `data.remorques[]`; ressource `data.remorque` | 400, 401, 403, 404/409 selon opération, 500 |
| `GET/POST /api/pneus`; `PUT /api/pneus/:id`; `PUT /api/pneus/:id/assigner`; `DELETE /api/pneus/:id` | Admin + JWT | Pneu: `numeroSerie`, `position`, `kilometrageActuel`, `seuilUsureKm`, `alerteRemplacement`, `camion`; affectation `{ camionId, position }` | Liste `data.pneus[]`; ressource `data.pneu`; DELETE archive et retire l’affectation | 400, 401, 403, 404, 409 sur affectation/positions, 500 |
| `GET /api/trajets` | Admin + JWT | Aucun | Liste `data.trajets[]` | 401, 403, 500 |
| `GET /api/trajets/mes-trajets` | Chauffeur + JWT | Aucun; l’utilisateur vient du token | Liste `data.trajets[]` | 401, 500 |
| `GET /api/trajets/:id` | JWT | ID Mongo du trajet | Détail `data.trajet` si la lecture aboutit | 401, 404, 500; le contrôleur actuel ne transmet pas l’utilisateur au service qui doit filtrer le propriétaire |
| `POST /api/trajets`; `PATCH /api/trajets/:id/demarrer`; `PATCH /api/trajets/:id/terminer` | Création Admin; transitions Chauffeur assigné + JWT | Création: trajet et affectations; démarrage `{ kilometrageDepart }`; fin `{ kilometrageArrivee, volumeGasoilConsommeLitres, remarquesChauffeur }` | `data.trajet`; fin calcule coût carburant côté serveur | 400, 401, 403/404 selon service, 409 si fourni par API, 500 |
| `GET /api/v2/trips/:id/mission-order-url` | Admin ou chauffeur assigné + JWT | ID Mongo du trajet | `{ success, downloadUrl, expiresInSeconds: 900, s3Key }` selon OpenAPI | 401, 403, 404, 500; réponse PDF stockage objet après navigation |
| `GET /api/trajets/:id/ordre-mission` (v1 direct) | JWT | ID Mongo du trajet | `application/pdf`, `Content-Disposition: attachment` | Le contrôleur ne vérifie pas explicitement Admin/assignation; non utilisé par le frontend |
| `GET /api/maintenance/alertes` | Utilisateur authentifié + JWT (route ne restreint pas explicitement au rôle Admin) | Aucun | `data.totalAlertes`, `data.camions`, `data.pneus` | 401, 500 |
| `GET /api/v2/analytics/tires/health-matrix` | L’implémentation actuelle n’applique pas `protect` | Aucun | 200: `{ success: true, data }` | Erreur interne; l’OpenAPI ne documente pas cette route v2 |
| Rapports v1, éco-performance, financier/ESG, utilisation/immobilisation, règles et traitement de maintenance | Aucun endpoint correspondant trouvé dans routes backend actuelles | — | Non disponible | Les cartes montrent l’absence/erreur et ne fabriquent pas de mesures |

Headers côté frontend : `Authorization: Bearer <JWT>` pour les routes protégées et `Content-Type: application/json` pour les corps JSON. L’OpenAPI ne documente pas `Retry-After` ni `X-Request-Id`; le client les lit si un proxy ou le serveur les renvoie. Les codes 429 ne sont pas uniformément spécifiés dans l’OpenAPI.

Les erreurs sont généralement des objets JSON `{ status, message }`; le contrat backend actuel ne garantit pas `fieldErrors`. Le client affiche les erreurs champ par champ lorsqu’elles sont fournies, sinon garde le brouillon et affiche le message global. Le middleware/proxy doit fournir `Retry-After` pour que le compte à rebours 429 soit disponible.

### Routes frontend

| URL | Rôle | Écran |
| --- | --- | --- |
| `/chauffeur/trajets/:id` et alias `/driver/trips/:id` | Chauffeur | Détail, relevé final et ordre PDF |
| `/admin/trajets/:id` et `/admin/trajets` | Admin | Détail trajet / liste et planification |
| `/admin/camions/:id/pneus` | Admin | Pneus du camion, création, édition et archivage |
| `/admin/maintenance` | Admin dans la navigation | Alertes, recherche, sévérité en query string et lien ressource |
| `/admin/rapports`, `/admin/analytics` | Admin | Quatre cartes indépendantes et état explicite des endpoints absents |

Les rôles UI ne remplacent pas les permissions backend. Pendant le smoke test sans authentification, les routes métier protégées ont répondu 401. L’endpoint de matrice pneus a répondu 200 sans token lors de l’audit; c’est une limite de sécurité backend à corriger dans son dépôt. Le frontend ne modifie pas le backend.

## Recette et limites

Voir [`docs/SPRINT3-RECETTE.md`](docs/SPRINT3-RECETTE.md) pour les résultats, le plan manuel Admin/Chauffeur et les écarts. La suite MSW prouve les comportements du frontend avec des réponses contrôlées; elle ne prouve pas les opérations contre une base réelle. Aucun compte/secret de recette n’a été fourni, donc la connexion réelle, les mutations CRUD et l’ouverture d’un PDF réel restent à faire avec des comptes autorisés.
