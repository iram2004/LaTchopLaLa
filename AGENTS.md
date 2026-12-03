# AGENTS.md : consignes pour les agents IA (Claude Code, Copilot, Cursor, etc.)

Tu travailles sur **LaTchopLaLa**, plateforme web de livraison de repas (clients, restaurateurs, livreurs, administrateur).
Équipe de 3 étudiants, **4 jours**, développement itératif. Le cahier des charges fait foi ; le plan est dans `docs/PLAN.md`.

## Stack (ne pas en changer)

- Frontend : React 18 + Vite, React Router, Tailwind CSS (JavaScript ES2022, **pas de TypeScript**).
- Backend : Node.js 20 + Express 4, API REST `/api/v1`, JSON, pagination `?page=&size=`.
- Base : PostgreSQL 16 via **Prisma** (schéma multi-fichiers dans `backend/prisma/schema/`).
- Validation : **Zod** (entrées serveur). Auth : JWT (access 15 min, refresh 7 jours) + bcrypt.
- Tests : Jest + Supertest (backend). Logs : Pino. E-mails : Nodemailer.

## Règle n°1 : propriété des dossiers

Tu ne modifies QUE les fichiers de la zone du membre pour lequel tu travailles. Si tu dois modifier autre chose, **arrête-toi et signale-le** au lieu de le faire.

| Zone          | Propriétaire | Chemins                                                                                                     |
| ------------- | ------------ | ----------------------------------------------------------------------------------------------------------- |
| A             | @kingrio48   | `backend/prisma/` (migrations incluses), `backend/src/modules/{auth,restaurants,menus,cart,orders,reviews}` |
| B             | @iram2004    | `backend/src/modules/{payments,deliveries,notifications,admin}`, `backend/src/jobs/`, `.github/`            |
| C             | @jasonkana0  | `frontend/`                                                                                                 |
| Partagé, figé | A + B        | `backend/src/{app.js,server.js,config,core}` (modification = PR à 2 relecteurs)                             |

- Seul A crée des migrations Prisma (`prisma migrate dev`). B modifie ses fichiers `payments.prisma` / `deliveries.prisma` puis demande la migration à A.
- Ajouter un module = créer `backend/src/modules/<nom>/routes.js` (chargé automatiquement). Ne pas éditer de fichier central de routes.
- Une PR = une seule zone, petite, liée à une issue (`Closes #N`).

## Architecture backend

Par module : `routes.js` (chemins complets, ex. `router.post('/auth/login', ...)`), `controller.js` (HTTP), `service.js` (logique métier + Prisma), `schemas.js` (Zod). Pas de logique métier dans les contrôleurs.
Middlewares dans `src/core/middlewares/` : `authenticate`, `authorize(...roles)`, `validate({body,query,params})`, `strictLimiter`, `uploadImage`.
Erreurs : lever `AppError` (voir `src/core/errors.js`). Format de réponse d'erreur : `{ code, message, details }`.

## Règles métier et sécurité (non négociables)

1. **Le client ne fixe jamais les prix** : le total est recalculé côté serveur à partir de la base. Les prix sont figés dans `OrderItem.unitPrice` à la création de la commande.
2. Montants = **entiers** (plus petite unité monétaire, XAF). Jamais de flottants.
3. Cycle de vie d'une commande : uniquement les transitions de `src/core/constants/orderStatus.js`, vérifiées côté serveur (409 sinon).
4. **Aucune donnée bancaire** n'est stockée ni journalisée. Le paiement passe par l'interface `PaymentProvider` (adaptateur `mock` par défaut).
5. Webhook de paiement : signature HMAC vérifiée sur le corps brut (`req.rawBody`), traitement **idempotent**, montant et devise revérifiés côté serveur, opérations multi-tables dans une transaction SQL.
6. Contrôle d'accès par rôle ET par propriétaire (un client ne voit que ses commandes, un restaurateur que les siennes).
7. Un compte `SUSPENDED` ne peut plus se connecter ; un compte professionnel `PENDING` reste inactif.
8. Aucun secret dans le code : variables d'environnement via `src/config/env.js` ; `.env` jamais commité.
9. Une livraison n'est attribuée qu'à un seul livreur (verrou/transaction : « le premier qui accepte »).

## Conventions

- Code et identifiants en **anglais** ; interface utilisateur et documentation en **français** (messages d'erreur destinés à l'utilisateur en français).
- ESLint + Prettier (pre-commit Husky). Commits : Conventional Commits, ex. `feat(orders): ajout de l'annulation de commande`.
- Branches : `feature/<module>-<sujet>`, `fix/<sujet>` depuis `develop`.
- Chaque endpoint est d'abord décrit dans `docs/openapi/paths/<module>.yaml` (le frontend s'appuie dessus).
- Écris les tests avec le code. Priorité : transitions de statut, calcul des totaux, idempotence du webhook, auth.

## Frontend

Les maquettes Figma de l'équipe font foi pour l'interface. Une route par rôle dans `src/app/routes/`, un dossier par fonctionnalité dans `src/features/`. Tous les appels passent par `src/shared/api/client.js`. Utiliser `src/mocks/` tant que l'API n'est pas prête. Responsive dès 360 px, contrastes suffisants, navigation clavier sur les parcours principaux.

## Avant de proposer une PR

`npm run lint` et `npm test` (dans `backend/`), `npm run lint` et `npm run build` (dans `frontend/`). Décris dans la PR l'exigence couverte (F-xx) et comment tester.
