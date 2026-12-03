# LaTchopLaLa : contexte du projet pour les agents IA

## 1. Le projet

LaTchopLaLa est une plateforme web de commande et de livraison de repas qui met en relation clients, restaurants et livreurs : menus, commande, paiement, préparation, livraison, suivi.
Le cahier des charges l'appelle « MealGo » : le nom officiel est **LaTchopLaLa**. Utilise ce nom dans le nouveau code, l'interface et la documentation.

- Dépôt : iram2004/LaTchopLaLa
- Équipe : 3 étudiants, aidés d'agents IA
- Délai de développement : 4 jours
- Les maquettes existent déjà : respecte-les. Si tu ne les as pas, demande-les.
- Priorité : un parcours complet qui fonctionne (inscription, commande, paiement, traitement, livraison) avant d'ajouter des fonctionnalités.

## 2. Rôles utilisateurs

- Visiteur : consulte restaurants et menus, crée un compte
- Client : gère son profil, commande, paie, suit, annule, note
- Restaurateur : gère son restaurant et ses menus, accepte ou refuse les commandes, change leur statut
- Livreur : gère sa disponibilité, accepte une course, met à jour la livraison
- Administrateur : valide les comptes, suspend, supervise

## 3. Stack

- JavaScript ES2022, modules ES, **pas de TypeScript**
- Frontend : React 18, Vite, React Router, Tailwind CSS
- Backend : Node.js 20, Express 4
- PostgreSQL 16, Prisma 6.10 (schéma découpé dans backend/prisma/schema/)
- JWT (access + refresh), bcrypt, Zod
- Nodemailer, node-cron, Multer, Pino
- Tests : Jest, Supertest, React Testing Library, Cypress
- ESLint (configuration recommandée) et Prettier

## 4. Architecture et propriété des fichiers

Monorepo : `backend/`, `frontend/`, `docs/`.
Chaque module backend est dans `backend/src/modules/<nom>/` (routes.js, controller.js, service.js, schemas.js). Les routes sont chargées automatiquement.

| Membre | GitHub     | Zone                                                                           |
| ------ | ---------- | ------------------------------------------------------------------------------ |
| A      | kingrio48  | auth, restaurants, menus, cart, orders, reviews ; migrations Prisma ; rapports |
| B      | iram2004   | payments, deliveries, notifications, admin, jobs                               |
| C      | jasonkana0 | tout `frontend/`                                                               |

- Ne modifie que la zone du membre pour qui tu travailles.
- Seul A crée les migrations. B peut modifier payments.prisma et deliveries.prisma, puis demande la migration à A.
- `backend/src/core/`, `app.js`, `server.js`, `config/` sont partagés : demande avant de les modifier.
- Annonce toute nouvelle dépendance avant de l'installer.

## 5. Périmètre

### Obligatoire

- Comptes : F-01 inscription client (e-mail de confirmation), F-02 connexion et déconnexion, F-03 réinitialisation du mot de passe (lien valable 1 h, usage unique), F-04 compte restaurateur ou livreur soumis à validation
- Catalogue : F-10 liste paginée des restaurants ouverts, F-11 recherche et filtres, F-12 menu détaillé, F-13 gestion du restaurant, F-14 catégories et plats (photo JPEG/PNG, 2 Mo max)
- Commande : F-20 panier conservé après déconnexion, F-21 un seul restaurant par panier, F-22 livraison ou retrait, adresse, note, frais par zone, F-24 numéro unique et prix figés, F-25 annulation avant acceptation
- Paiement : F-30 initiation avec référence unique, F-31 webhook signé et idempotent
- Traitement : F-40 alerte restaurateur en moins de 10 s, F-41 accepter ou refuser (motif obligatoire), F-42 statuts dans l'ordre, F-43 le premier livreur qui accepte obtient la course, F-45 statuts de livraison et code à 4 chiffres, F-47 e-mails (confirmation, acceptation, départ, livraison)
- Administration : F-52 valider, suspendre, supprimer (un compte suspendu ne se connecte plus)

### Seulement si l'obligatoire est terminé

F-23 codes promo, F-32 réconciliation des paiements, F-46 suivi (historique des statuts), F-50 historique client, F-51 avis, F-54 tableau de bord restaurateur

### Hors périmètre (ne pas développer)

F-05, F-15, F-33 (écran de remboursement administrateur), F-34, F-35, F-44, F-53, F-55, F-56, carte Leaflet

### Simplifications décidées

- Paiement : interface `PaymentProvider` avec un adaptateur simulé (webhook signé HMAC). Un agrégateur réel en sandbox seulement s'il reste du temps.
- Le remboursement automatique exigé par F-25 et F-41 reste obligatoire, via `PaymentProvider`, même sans l'écran F-33.
- Adresse saisie à la commande (pas de carnet d'adresses).
- Suivi et alertes par rafraîchissement toutes les 5 s ; SSE en bonus.

## 6. Cycle de vie

Commande : En attente de paiement → Payée → Acceptée → En préparation → Prête → En livraison (ou Retirée) → Livrée.
Autres états finaux : Paiement échoué, Annulée, Refusée, Remboursée.
Transaction : Initiée → En attente → Réussie / Échouée / Expirée → Remboursée (partiellement ou totalement).
Les transitions sont vérifiées côté serveur. Utilise les constantes de `backend/src/core/constants/`, n'en invente pas d'autres.

## 6 bis. Règles métier

### Comptes

- Un e-mail ne peut servir qu'à un seul compte.
- E-mail de confirmation d'inscription reçu en moins d'une minute.
- Identifiants invalides : erreur 401. Après connexion, accès au tableau de bord du rôle.
- Un compte restaurateur ou livreur reste inactif jusqu'à validation par l'administrateur ; la décision est notifiée par e-mail.
- Un compte suspendu ne peut plus se connecter.
- Un client ne voit que ses commandes, un restaurateur que celles de ses restaurants.

### Catalogue

- La liste publique montre les restaurants ouverts, avec nom, photo, note, délai estimé et frais de livraison.
- Un restaurateur peut gérer plusieurs restaurants, mais uniquement les siens.
- Les modifications d'un restaurant sont visibles immédiatement côté client.
- Les plats sont groupés par catégorie. Un plat masqué ou indisponible ne peut pas être commandé.

### Panier et commande

- Un panier ne contient que les plats d'un seul restaurant. Ajouter un plat d'un autre restaurant demande confirmation pour vider le panier.
- Les frais de livraison dépendent de la zone et sont affichés avant validation.
- Les prix sont figés à la validation : un changement de prix ne modifie pas les commandes existantes.
- Quantité supérieure à 0 ; prix et total jamais négatifs.
- Annulation par le client seulement avant l'acceptation par le restaurant ; si la commande est payée, elle est remboursée.

### Paiement

- La commande est créée « En attente de paiement ».
- Seul le webhook vérifié (ou la vérification auprès du prestataire) confirme un paiement, jamais le retour du navigateur.
- Succès : « Payée ». Échec : « Paiement échoué ». Une notification reçue deux fois n'a aucun effet la seconde fois.

### Traitement et livraison

- Le restaurateur n'est alerté que des commandes payées.
- Refus : motif obligatoire, client notifié, remboursement déclenché.
- Aucune étape du cycle de vie ne peut être sautée.
- Seuls les livreurs disponibles de la zone sont alertés. Une course n'est attribuée qu'à un seul livreur.
- La livraison est confirmée par le code à 4 chiffres communiqué au client.

### Avis (si développé)

- Note de 1 à 5, uniquement après livraison, un seul avis par commande ; la note moyenne du restaurant est mise à jour.

### Codes promo (si développés)

- Un code expiré ou épuisé est refusé avec un message explicite.

### Points non précisés : demander avant de décider

- Calcul des zones et montant des frais de livraison
- Calcul du délai estimé
- Moment exact où les livreurs sont alertés (commande acceptée ou prête)
- Que faire si aucun livreur n'accepte
- Nombre d'essais autorisés pour le code de livraison
- Passage de « Refusée » ou « Annulée » à « Remboursée »

## 7. Données

Entités : Utilisateur, Adresse, Restaurant, Catégorie, Plat, Commande, Ligne de commande, Paiement, Livraison, Avis, Code promo, Notification, Réclamation.

- Clés primaires UUID ; `created_at` et `updated_at` sur chaque table
- Montants en entiers, devise XAF
- E-mail, numéro de commande et référence de paiement uniques
- Une livraison active par commande, un avis par commande
- Transaction SQL pour la création de commande et le webhook

## 8. API

Préfixe `/api/v1`, JSON, pagination `?page=&size=`, erreurs `{code, message, détails}`.

- POST /auth/register, /auth/login, /auth/refresh
- GET /restaurants, /restaurants/{id}/menu
- POST /restaurants/{id}/dishes ; PATCH /dishes/{id}
- PUT /cart
- POST /orders ; GET /orders/{id}
- PATCH /orders/{id}/status ; POST /orders/{id}/cancel
- POST /orders/{id}/payment ; POST /payments/webhook
- GET /deliveries/available ; POST /deliveries/{id}/accept
- POST /orders/{id}/review

Le détail est dans `docs/openapi/`. Signale tout changement de contrat à l'équipe.

## 9. Sécurité (non négociable)

- bcrypt ; 5 échecs de connexion = blocage de 15 min
- Access token 15 min ; refresh token 7 jours, révocable
- Contrôle d'accès par rôle ET par propriétaire
- Validation Zod de toutes les entrées ; Helmet ; CORS restreint
- Limitation de débit sur connexion, inscription et création de commande
- Le client ne fixe jamais un prix : total recalculé côté serveur
- Webhook : signature, idempotence, montant et devise revérifiés
- Aucune donnée bancaire stockée ni journalisée
- Aucun secret dans le code ; ne jamais commiter `.env`
- Fichiers : JPEG/PNG, 2 Mo, nom aléatoire

## 10. Git

- Une seule branche principale : `main`. Pas de branche `develop`. Jamais de push direct sur `main`.
- Une branche par tâche (`feature/...` ou `fix/...`) créée depuis `main`, puis pull request vers `main`, relue par un coéquipier.
- Commits : `feat(orders): ajout de l'annulation de commande`
- L'équipe n'utilise pas GitHub Actions pour le moment : ne crée pas de workflow. Lance `npm run lint` et `npm test` avant chaque pull request.
- Jamais de `git push --force`.
- **Git est géré par l'humain, pas par l'agent.** L'agent ne fait ni `git add`, ni `git commit`, ni `git push`, ni pull request, ni fusion. Il ne crée pas et ne change pas de branche. Il peut seulement consulter (`git status`, `git diff`, `git log`).
- Les règles Git ci-dessus s'appliquent à l'humain.
- À la fin de chaque tâche, l'agent liste les fichiers à ajouter, propose un message de commit et une description de pull request (ce qui a changé, comment tester), puis s'arrête.

## 11. Conventions et méthode

- Code en anglais ; documentation et interface en français
- Interface responsive à partir de 360 px
- Avant de coder : lis le code existant, puis propose un plan court
- Une tâche à la fois ; écris les tests des points critiques avec le code
- Toute modification de schéma passe par une migration
- À la fin : résume les fichiers modifiés, comment tester, et ce qui reste à faire
- N'annonce jamais qu'un test passe sans l'avoir lancé
- Si une information manque ou contredit ce document, demande
